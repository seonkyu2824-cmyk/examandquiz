// 듣기 모드: 문제 → 생각 시간 → 알림음 → 정답(·해설) → 다음 문제를 소리로 이어 읽는다.
// 브라우저에 들어 있는 음성 합성(speechSynthesis)을 쓴다. 풀이 기록(채점 상태)은 건드리지 않는다.
(function () {
  var EQ = window.EQ;
  var SP = window.SPEAK;
  var el = EQ.el;
  var synth = window.speechSynthesis;

  var SKEY = "eq:listen:settings";
  var settings = Object.assign({ think: 10, rate: 1, sol: "full", voice: "" }, EQ.load(SKEY) || {});
  function saveSettings() {
    EQ.save(SKEY, settings);
  }

  // ---------- 소리 파일(무음·알림음)을 즉석에서 만든다 ----------
  // 기다리는 시간은 setTimeout 대신 무음 오디오의 ended로 잰다. 탭이 뒤로 가도 크롬 계열이 타이머를 늦추지 않게.
  function wav(seconds, freq) {
    var rate = 8000, n = Math.round(rate * seconds);
    var buf = new ArrayBuffer(44 + n), v = new DataView(buf);
    function str(o, s) { for (var k = 0; k < s.length; k++) v.setUint8(o + k, s.charCodeAt(k)); }
    str(0, "RIFF"); v.setUint32(4, 36 + n, true); str(8, "WAVE"); str(12, "fmt ");
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, rate, true); v.setUint32(28, rate, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
    str(36, "data"); v.setUint32(40, n, true);
    for (var k = 0; k < n; k++) {
      var s = 128;
      if (freq) {
        var env = Math.min(1, k / 200, (n - k) / 400);
        s = 128 + Math.round(50 * env * Math.sin((2 * Math.PI * freq * k) / rate));
      }
      v.setUint8(44 + k, s);
    }
    return URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
  }
  var silent1 = null, beepUrl = null, keepUrl = null;
  var pauser = new Audio(), beeper = new Audio(), keeper = new Audio();
  keeper.loop = true;
  function ensureSounds() {
    if (silent1) return;
    silent1 = wav(1);
    beepUrl = wav(0.22, 880);
    keepUrl = wav(10);
    pauser.src = silent1;
    beeper.src = beepUrl;
    keeper.src = keepUrl;
  }

  // ---------- 상태 ----------
  var P = {
    open: false, playing: false, list: [], idx: 0,
    steps: null, step: 0, chunk: 0, remain: null, token: 0, watchdog: null, utter: null
  };
  var Q = null; // quiz.js가 넘겨준 세트 정보
  var posKey = null;

  function isBook() {
    return !!Q && Q.kind === "book";
  }
  // 화면·상태 문구에 쓰는 이름: 문제 세트는 "문항 3", 교재는 절 제목.
  function itemName(it) {
    if (!it) return "";
    return isBook() ? it.title : "문항 " + it.no;
  }

  // ---------- HTML 조각을 글로 ----------
  function fragDoc(html) {
    var tpl = document.createElement("template");
    tpl.innerHTML = html;
    var w = document.createTreeWalker(tpl.content, NodeFilter.SHOW_COMMENT);
    var cs = [];
    while (w.nextNode()) cs.push(w.currentNode);
    cs.forEach(function (c) { c.remove(); });
    tpl.content.querySelectorAll("svg, figure, img, script, style, .q-orig").forEach(function (n) { n.remove(); });
    return tpl.content;
  }
  function nodeText(node) {
    var c = node.cloneNode(true);
    c.querySelectorAll("sup").forEach(function (s) {
      var prev = s.previousSibling && s.previousSibling.textContent ? s.previousSibling.textContent : "";
      s.replaceWith(document.createTextNode(SP.power(s.textContent, /[0-9)]\s*$/.test(prev))));
    });
    c.querySelectorAll("sub").forEach(function (s) { s.replaceWith(document.createTextNode(" " + s.textContent + " ")); });
    c.querySelectorAll("br").forEach(function (s) { s.replaceWith(document.createTextNode("\n")); });
    c.querySelectorAll("td, th").forEach(function (s) { s.appendChild(document.createTextNode(". ")); });
    c.querySelectorAll("p, li, tr, div, h1, h2, h3, h4, h5, h6, ol, ul, table, .bl, .sl").forEach(function (s) {
      s.appendChild(document.createTextNode("\n"));
    });
    if (c.nodeType === 11) {
      var d = document.createElement("div");
      d.appendChild(c);
      c = d;
    }
    return c.textContent;
  }
  function htmlLines(text) {
    return SP.mathText(text)
      .split(/\n+/)
      .map(SP.tidy)
      .filter(function (s) { return s && !/^[.,\s]*$/.test(s); });
  }

  var cache = {};
  function getText(path) {
    if (!cache[path]) {
      cache[path] = fetch(path).then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.text();
      });
      cache[path].catch(function () { delete cache[path]; });
    }
    return cache[path];
  }

  // ---------- 문항 하나를 읽을 순서(steps)로 ----------
  function say(lines, label) {
    var text = (Array.isArray(lines) ? lines : [lines]).join("\n");
    return { kind: "say", label: label, chunks: SP.chunks(text) };
  }
  function think() {
    return settings.think > 0 ? { kind: "wait", sec: settings.think, label: "생각 시간" } : null;
  }

  function textSteps(it) {
    var st = [];
    var head = "문항 " + it.no + ".";
    if (it.type === "ox") head += " 참 거짓 문제.";
    var q = [head].concat(SP.rich(it.body));
    if ((it.type === "multi" || it.type === "single") && it.choices) {
      if (it.type === "multi") q.push("보기. 알맞은 것을 모두 고르세요.");
      it.choices.forEach(function (c, k) {
        q.push(k + 1 + "번, " + SP.rich(c).join(" "));
      });
      // 화면과 같이 noneOption 세트의 모든 multi 문항에 '없음'을 읽는다(정답 없음 문항을 드러내지 않게)
      if (it.type === "multi" && ((Q.data && Q.data.noneOption === true) || it.noneOption === true)) q.push("또는 없음, 해당하는 것이 없다.");
    }
    st.push(say(q, "문제"));
    st.push(think());
    if (settings.sol === "off") return st;
    st.push({ kind: "beep" });
    var a = [];
    if (it.type === "multi" || it.type === "single") {
      var ans = it.answer || [];
      a.push(ans.length ? "정답은 " + ans.map(function (n) { return n + "번"; }).join(", ") + "." : "정답은 없음. 해당하는 보기가 없다.");
    } else if (it.type === "ox") {
      var v = String(it.answer || "").trim().toUpperCase();
      a.push(v === "O" || v === "T" || v === "TRUE" ? "정답은 참, 오." : "정답은 거짓, 엑스.");
    } else if (it.modelAnswer) {
      a.push("모범답안.");
      a = a.concat(SP.rich(it.modelAnswer));
    }
    var withExp = settings.sol === "full" || (it.type === "essay" && !it.modelAnswer);
    if (withExp && it.explanation) {
      a.push("해설.");
      a = a.concat(SP.rich(it.explanation));
    }
    if (a.length) st.push(say(a, settings.sol === "full" ? "정답 · 해설" : "정답"));
    return st;
  }

  function htmlSteps(it) {
    var base = (Q.data.base || "");
    return Promise.all([getText(base + it.bodyFile), getText(base + it.solutionFile)]).then(function (r) {
      var body = fragDoc(r[0]);
      var sol = fragDoc(r[1]);
      var qLines = htmlLines(nodeText(body));
      // 문제가 원문 그림뿐이면 풀이의 번역(.kr)을 문제로 읽는다.
      var kr = sol.querySelector(".kr");
      if (qLines.length < 1 && kr) {
        var krc = kr.cloneNode(true);
        var bl = krc.querySelector(".bl");
        if (bl) bl.remove();
        qLines = htmlLines(nodeText(krc));
        kr.remove();
      }
      var head = "문항 " + it.no + (it.label && it.label !== String(it.no) ? ", " + it.label.replace(/^P/, "문제 ") : "") + ".";
      var st = [say([head].concat(qLines.length ? qLines : ["이 문제는 그림으로만 되어 있어 읽을 글이 없습니다."]), "문제")];
      st.push(think());
      if (settings.sol === "off") return st;
      st.push({ kind: "beep" });
      sol.querySelectorAll(".lect-note").forEach(function (n) { n.remove(); });
      var ans = sol.querySelector(".ans");
      var a = [];
      if (ans) {
        a = a.concat(htmlLines(nodeText(ans)).map(function (s, k) { return k ? s : s.replace(/^답\s*/, "정답. "); }));
        ans.remove();
      }
      if (settings.sol === "full" || !ans) {
        var rest = htmlLines(nodeText(sol));
        if (rest.length) a = a.concat(["풀이."], rest);
      }
      if (a.length) st.push(say(a, settings.sol === "full" ? "정답 · 풀이" : "정답"));
      return st;
    });
  }

  // 교재 한 구간: 제목과 문단을 이어 읽는다. "## "로 시작하는 문단은 소제목.
  function bookSteps(it) {
    var lines = [it.title + "."];
    (it.paras || []).forEach(function (p) {
      if (/^## /.test(p)) lines.push(SP.tidy(SP.plain(p.slice(3))) + ".");
      else lines.push(SP.tidy(SP.plain(p)));
    });
    return [say(lines, "교재")];
  }

  function buildSteps(it) {
    var p = isBook() ? Promise.resolve(bookSteps(it)) : Q.data.format === "html" ? htmlSteps(it) : Promise.resolve(textSteps(it));
    return p.then(function (st) {
      st = st.filter(Boolean);
      st.push({ kind: "wait", sec: isBook() ? 1 : 2, label: isBook() ? "다음 구간으로" : "다음 문항으로" });
      return st;
    });
  }

  // ---------- 재생 엔진 ----------
  // 소리 없이 실패한 음성(크롬의 Google 온라인 음성 등). 이번 방문 동안은 다시 고르지 않는다.
  var badVoices = {};
  function pickVoice() {
    var vs = synth.getVoices();
    if (settings.voice && !badVoices[settings.voice]) {
      for (var k = 0; k < vs.length; k++) if (vs[k].voiceURI === settings.voice) return vs[k];
    }
    return bestKo(vs);
  }
  function bestKo(vs) {
    var ko = vs.filter(function (v) { return /^ko/i.test(v.lang) && !badVoices[v.voiceURI]; });
    var nice = ko.filter(function (v) { return /Natural|Online|Google|Neural/i.test(v.name); });
    return nice[0] || ko[0] || null;
  }

  function speakChunks(step, tok, done) {
    if (P.chunk >= step.chunks.length) return done();
    var text = step.chunks[P.chunk];
    var u = new SpeechSynthesisUtterance(text);
    var v = pickVoice();
    if (v) u.voice = v;
    u.lang = v ? v.lang : "ko-KR";
    u.rate = settings.rate;
    P.utter = u; // 크롬에서 발화 객체가 수거되면 onend가 오지 않는다
    var finished = false;
    var startedAt = Date.now();
    function next() {
      if (finished || tok !== P.token) return;
      finished = true;
      clearTimeout(P.watchdog);
      P.chunk++;
      speakChunks(step, tok, done);
    }
    // 이 음성이 소리를 못 냈다: 다른 음성으로 같은 조각을 다시 읽는다.
    function failed(why) {
      if (finished || tok !== P.token) return;
      finished = true;
      clearTimeout(P.watchdog);
      if (v && !badVoices[v.voiceURI]) {
        badVoices[v.voiceURI] = true;
        var alt = pickVoice();
        noteVoice(v.name + " 음성이 소리를 내지 못해 " + (alt ? alt.name : "기본 음성") + "(으)로 바꿨습니다 (" + why + ").");
        synth.cancel();
        setTimeout(function () { speakChunks(step, tok, done); }, 150);
      } else {
        P.chunk++;
        speakChunks(step, tok, done);
      }
    }
    u.onend = function () {
      // 글이 꽤 긴데 곧바로 끝났다면 실제로는 아무 소리도 나지 않은 것이다.
      if (text.length > 15 && Date.now() - startedAt < 250) return failed("바로 끝남");
      next();
    };
    u.onerror = function (e) {
      if (e.error === "interrupted" || e.error === "canceled") return;
      failed(e.error || "오류");
    };
    clearTimeout(P.watchdog);
    u.onstart = function () { started = true; };
    var started = false;
    P.watchdog = setTimeout(function () {
      if (finished || tok !== P.token) return;
      if (!started) return failed("응답 없음");
      synth.cancel();
      next();
    }, (6 + text.length * 0.3) * 1000 / settings.rate);
    synth.speak(u);
    if (synth.paused) synth.resume();
  }

  function waitSec(step, tok, done) {
    if (P.remain == null) P.remain = step.sec;
    function tick() {
      if (tok !== P.token) return;
      status(step.label + (step.sec > 2 ? " " + P.remain + "초" : ""));
      if (P.remain <= 0) {
        P.remain = null;
        return done();
      }
      pauser.onended = function () {
        if (tok !== P.token) return;
        P.remain--;
        tick();
      };
      pauser.currentTime = 0;
      pauser.play().catch(function () {
        setTimeout(function () {
          if (tok !== P.token) return;
          P.remain--;
          tick();
        }, 1000);
      });
    }
    tick();
  }

  function beep(tok, done) {
    var called = false;
    function go() {
      if (called || tok !== P.token) return;
      called = true;
      done();
    }
    beeper.onended = go;
    beeper.currentTime = 0;
    beeper.play().catch(go);
    setTimeout(go, 1500);
  }

  function loop(tok) {
    if (tok !== P.token) return;
    if (!P.list.length) return finish("읽을 문항이 없습니다.");
    if (P.idx >= P.list.length) return finish("세트를 끝까지 들었습니다.");
    var it = P.list[P.idx];
    if (!P.steps) {
      status("불러오는 중…");
      highlight();
      buildSteps(it)
        .then(function (st) {
          if (tok !== P.token) return;
          P.steps = st;
          P.step = 0;
          P.chunk = 0;
          P.remain = null;
          loop(tok);
        })
        .catch(function (e) {
          if (tok !== P.token) return;
          status(itemName(it) + "을(를) 불러오지 못해 건너뜁니다 (" + e.message + ")");
          P.idx++;
          P.steps = null;
          setTimeout(function () { loop(tok); }, 1500);
        });
      return;
    }
    if (P.step >= P.steps.length) {
      P.idx++;
      P.steps = null;
      savePos();
      return loop(tok);
    }
    var s = P.steps[P.step];
    function advance() {
      if (tok !== P.token) return;
      P.step++;
      P.chunk = 0;
      P.remain = null;
      loop(tok);
    }
    updateMeta();
    if (s.kind === "say") {
      status(s.label + " 읽는 중");
      speakChunks(s, tok, advance);
    } else if (s.kind === "wait") {
      waitSec(s, tok, advance);
    } else if (s.kind === "beep") {
      status("정답");
      beep(tok, advance);
    } else advance();
  }

  function halt() {
    P.token++;
    clearTimeout(P.watchdog);
    synth.cancel();
    pauser.pause();
    beeper.pause();
  }

  function play() {
    if (!Q) return;
    ensureSounds();
    halt();
    P.playing = true;
    keeper.play().catch(function () {});
    if ("mediaSession" in navigator) navigator.mediaSession.playbackState = "playing";
    var tok = P.token;
    paint();
    // cancel() 바로 뒤에 speak()하면 크롬 계열에서 첫 발화가 사라지기도 해서 잠깐 쉰다.
    setTimeout(function () { loop(tok); }, 120);
  }

  function pause() {
    halt();
    P.playing = false;
    keeper.pause();
    if ("mediaSession" in navigator) navigator.mediaSession.playbackState = "paused";
    status("일시정지");
    paint();
  }

  function jump(idx) {
    var was = P.playing;
    halt();
    P.idx = Math.max(0, Math.min(idx, P.list.length - 1));
    P.steps = null;
    P.step = 0;
    P.chunk = 0;
    P.remain = null;
    savePos();
    highlight();
    paint();
    if (was) play();
    else status(itemName(P.list[P.idx]) + "부터 들을 준비가 됐습니다");
  }

  function finish(msg) {
    halt();
    P.playing = false;
    P.idx = 0;
    P.steps = null;
    keeper.pause();
    savePos();
    status(msg);
    paint();
    clearHighlight();
  }

  // ---------- 위치 기억 ----------
  function savePos() {
    var it = P.list[P.idx];
    EQ.save(posKey, { no: it ? it.no : null });
  }
  function restorePos() {
    var rec = EQ.load(posKey);
    if (!rec || rec.no == null) return 0;
    for (var k = 0; k < P.list.length; k++) if (P.list[k].no === rec.no) return k;
    return 0;
  }

  // ---------- 화면 ----------
  var ui = {};

  function status(t) {
    if (!ui.status) return;
    var it = P.list[P.idx];
    ui.pos.textContent = !it ? "" : isBook() ? P.idx + 1 + " / " + P.list.length + " · " + it.title : String(it.no) === String(P.idx + 1) ? "문항 " + it.no + " / " + P.list.length : "문항 " + it.no + " · " + (P.idx + 1) + " / " + P.list.length;
    ui.status.textContent = t || "";
  }

  function paint() {
    if (!ui.play) return;
    ui.play.textContent = P.playing ? "❚❚ 일시정지" : "▶ 재생";
    ui.play.setAttribute("aria-label", P.playing ? "일시정지" : "재생");
    ui.prev.disabled = P.idx <= 0;
    ui.next.disabled = P.idx >= P.list.length - 1;
    if (ui.start) ui.start.value = String(P.idx);
  }

  function clearHighlight() {
    document.querySelectorAll(".q.listening").forEach(function (n) { n.classList.remove("listening"); });
  }
  function highlight() {
    clearHighlight();
    var it = P.list[P.idx];
    if (!it) return;
    var li = document.getElementById("q-" + it.no);
    if (!li) return;
    li.classList.add("listening");
    var det = li.querySelector("details");
    if (det) det.open = true; // 교재: 지금 읽는 구간을 펼친다
    if (document.visibilityState === "visible") li.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  function updateMeta() {
    if (!("mediaSession" in navigator) || !window.MediaMetadata) return;
    var it = P.list[P.idx];
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: it ? itemName(it) : "듣기 모드",
        artist: Q.data.title || "",
        album: Q.subject ? Q.subject.name : ""
      });
    } catch (e) {}
  }

  function bindMediaKeys() {
    if (!("mediaSession" in navigator)) return;
    var ms = navigator.mediaSession;
    var h = {
      play: play,
      pause: pause,
      stop: pause,
      nexttrack: function () { jump(P.idx + 1); },
      previoustrack: function () { jump(P.idx - 1); }
    };
    Object.keys(h).forEach(function (k) {
      try { ms.setActionHandler(k, h[k]); } catch (e) {}
    });
  }

  function selectRow(label, options, value, onChange) {
    var lab = el("label", "lp-field");
    lab.appendChild(el("span", null, label));
    var sel = el("select");
    options.forEach(function (o) {
      var op = el("option", null, o[1]);
      op.value = String(o[0]);
      sel.appendChild(op);
    });
    sel.value = String(value);
    sel.addEventListener("change", function () { onChange(sel.value); });
    lab.appendChild(sel);
    return { label: lab, select: sel };
  }

  // 설정을 바꾸면 지금 문항의 읽을 순서를 다시 만든다(현재 문항 처음부터).
  function settingsChanged() {
    saveSettings();
    if (P.steps) {
      var was = P.playing;
      halt();
      P.steps = null;
      P.step = 0;
      P.chunk = 0;
      P.remain = null;
      if (was) play();
    }
  }

  function fillVoices(sel) {
    var vs = synth.getVoices();
    sel.innerHTML = "";
    var ko = vs.filter(function (v) { return /^ko/i.test(v.lang); });
    var auto = el("option", null, "자동 (" + (bestKo(vs) ? bestKo(vs).name : "기본") + ")");
    auto.value = "";
    sel.appendChild(auto);
    ko.forEach(function (v) {
      var o = el("option", null, v.name + (v.localService === false ? " (온라인)" : ""));
      o.value = v.voiceURI;
      sel.appendChild(o);
    });
    sel.value = settings.voice;
    if (sel.value !== settings.voice) sel.value = "";
    if (!ko.length) {
      ui.voiceNote.hidden = false;
      ui.voiceNote.textContent = "이 기기에 한국어 음성이 없습니다. 윈도우 설정 → 시간 및 언어 → 음성에서 한국어 음성을 추가하세요.";
    } else ui.voiceNote.hidden = true;
  }

  function noteVoice(msg) {
    if (!ui.voiceNote) return;
    ui.voiceNote.hidden = false;
    ui.voiceNote.textContent = msg;
  }

  function testVoice() {
    halt();
    if (P.playing) { P.playing = false; keeper.pause(); paint(); }
    var u = new SpeechSynthesisUtterance("안녕하세요. 이 목소리로 문제를 읽어 드립니다.");
    var v = pickVoice();
    if (v) u.voice = v;
    u.lang = v ? v.lang : "ko-KR";
    u.rate = settings.rate;
    P.utter = u;
    var t0 = Date.now(), ok = false;
    u.onstart = function () { ok = true; };
    u.onend = function () {
      if (Date.now() - t0 < 250) noteVoice((v ? v.name : "기본 음성") + "이(가) 소리를 내지 못했습니다. 다른 목소리를 골라 보세요.");
    };
    u.onerror = function (e) {
      noteVoice((v ? v.name : "기본 음성") + " 오류: " + (e.error || "알 수 없음") + ". 다른 목소리를 골라 보세요.");
    };
    setTimeout(function () {
      if (!ok) noteVoice((v ? v.name : "기본 음성") + "이(가) 응답하지 않습니다. 다른 목소리를 골라 보세요.");
    }, 4000);
    setTimeout(function () { synth.speak(u); }, 120);
  }

  function buildPanel() {
    var panel = el("section", "listen-panel");
    panel.setAttribute("aria-label", "듣기 모드");
    panel.hidden = true;

    var top = el("div", "lp-top");
    var info = el("div", "lp-info");
    ui.pos = el("p", "lp-pos");
    ui.status = el("p", "lp-status");
    ui.status.setAttribute("aria-live", "polite");
    info.appendChild(ui.pos);
    info.appendChild(ui.status);
    top.appendChild(info);
    var close = el("button", "btn small lp-close", "닫기");
    close.type = "button";
    close.addEventListener("click", closePanel);
    top.appendChild(close);
    panel.appendChild(top);

    var ctr = el("div", "lp-ctrl");
    ui.prev = el("button", "btn", "⏮ 이전");
    ui.play = el("button", "btn primary lp-play", "▶ 재생");
    ui.next = el("button", "btn", "다음 ⏭");
    ui.again = el("button", "btn", "↻ 다시");
    [ui.prev, ui.play, ui.next, ui.again].forEach(function (b) { b.type = "button"; ctr.appendChild(b); });
    ui.prev.addEventListener("click", function () { jump(P.idx - 1); });
    ui.next.addEventListener("click", function () { jump(P.idx + 1); });
    ui.again.addEventListener("click", function () { jump(P.idx); });
    ui.play.addEventListener("click", function () { P.playing ? pause() : play(); });
    panel.appendChild(ctr);

    var det = el("details", "lp-set");
    det.appendChild(el("summary", null, "설정"));
    var grid = el("div", "lp-grid");

    var startOpts = P.list.map(function (it, k) {
      return [k, isBook() ? k + 1 + ". " + it.title : "문항 " + it.no + (it.label && it.label !== String(it.no) ? " (" + it.label + ")" : "")];
    });
    var start = selectRow(isBook() ? "시작 구간" : "시작 문항", startOpts, P.idx, function (v) { jump(+v); });
    ui.start = start.select;
    if (isBook()) start.label.classList.add("wide");
    grid.appendChild(start.label);

    if (!isBook()) grid.appendChild(selectRow("생각 시간", [[0, "없음"], [5, "5초"], [10, "10초"], [20, "20초"], [30, "30초"], [60, "1분"]], settings.think, function (v) {
      settings.think = +v;
      settingsChanged();
    }).label);

    grid.appendChild(selectRow("읽는 속도", [[0.8, "0.8배"], [1, "1배"], [1.2, "1.2배"], [1.4, "1.4배"], [1.6, "1.6배"], [2, "2배"]], settings.rate, function (v) {
      settings.rate = +v;
      saveSettings();
    }).label);

    var solLabel = Q.data.format === "html" ? "풀이" : "해설";
    if (!isBook()) grid.appendChild(selectRow("정답 읽기", [["full", "정답 + " + solLabel], ["answer", "정답만"], ["off", "문제만"]], settings.sol, function (v) {
      settings.sol = v;
      settingsChanged();
    }).label);

    var voice = selectRow("목소리", [["", "자동"]], settings.voice, function (v) {
      settings.voice = v;
      saveSettings();
    });
    grid.appendChild(voice.label);
    var tb = el("button", "btn small lp-test", "목소리 들어보기");
    tb.type = "button";
    tb.addEventListener("click", testVoice);
    var tbWrap = el("div", "lp-field");
    tbWrap.appendChild(el("span", null, "\u00a0"));
    tbWrap.appendChild(tb);
    grid.appendChild(tbWrap);
    det.appendChild(grid);
    ui.voiceNote = el("p", "hint");
    ui.voiceNote.hidden = true;
    det.appendChild(ui.voiceNote);
    det.appendChild(el("p", "hint", "탭을 뒤로 내려도 계속 읽습니다. 키보드의 미디어 키(재생·다음·이전)로도 조작할 수 있습니다. 수식은 말로 풀어 읽어서 복잡한 식은 어색할 수 있습니다."));
    panel.appendChild(det);

    fillVoices(voice.select);
    if (typeof synth.addEventListener === "function") synth.addEventListener("voiceschanged", function () { fillVoices(voice.select); });
    else synth.onvoiceschanged = function () { fillVoices(voice.select); };

    document.body.appendChild(panel);
    ui.panel = panel;
  }

  function openPanel() {
    if (!ui.panel) buildPanel();
    ui.panel.hidden = false;
    P.open = true;
    document.body.classList.add("listen-open");
    ui.openBtn.setAttribute("aria-expanded", "true");
    bindMediaKeys();
    paint();
    status(P.idx > 0 ? itemName(P.list[P.idx]) + "부터 이어서 듣습니다. 재생을 누르세요." : "재생을 누르면 처음부터 읽습니다.");
    highlight();
  }

  function closePanel() {
    pause();
    if (ui.panel) ui.panel.hidden = true;
    P.open = false;
    document.body.classList.remove("listen-open");
    ui.openBtn.setAttribute("aria-expanded", "false");
    clearHighlight();
  }

  function init() {
    Q = EQ.quiz;
    if (!Q || !Q.items || !Q.items.length) return;
    posKey = "eq:listen:pos:" + Q.subjectId + ":" + Q.setId;
    var header = document.querySelector("header.top");
    var btn = el("button", "btn small listen-open-btn", "🎧 듣기 모드");
    btn.type = "button";
    btn.setAttribute("aria-expanded", "false");
    ui.openBtn = btn;
    header.appendChild(btn);
    if (!synth || !window.SpeechSynthesisUtterance) {
      btn.disabled = true;
      btn.title = "이 브라우저는 음성 읽기를 지원하지 않습니다";
      return;
    }
    btn.addEventListener("click", function () {
      if (P.open) return closePanel();
      // 틀린 문항만 보는 중이면 그 문항만 읽는다.
      P.list = Q.visibleItems();
      if (ui.panel) {
        ui.panel.remove();
        ui.panel = null;
      }
      P.idx = restorePos();
      P.steps = null;
      openPanel();
    });
  }

  // 점검용: 읽을 문장을 미리 뽑아 볼 수 있게.
  EQ.listenSteps = function (it) { Q = Q || EQ.quiz; return buildSteps(it); };

  if (EQ.quiz) init();
  else document.addEventListener("eq:quiz-ready", init, { once: true });
})();
