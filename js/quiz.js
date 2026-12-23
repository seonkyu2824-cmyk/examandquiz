// 풀기 화면. 정답·해설은 채점하거나 "풀이 보기"를 누르기 전에는 DOM에 그리지 않는다.
(function () {
  var el = EQ.el;
  var subjectId = EQ.param("s");
  var setId = EQ.param("set");
  var subject = subjectId && EQ.findSubject(subjectId);
  var titleEl = document.getElementById("title");
  var subEl = document.getElementById("sub");
  var list = document.getElementById("items");
  var footer = document.getElementById("footer");
  var summary = document.getElementById("summary");
  var modeBox = document.getElementById("mode");

  if (subjectId) document.getElementById("back").href = "subject.html?s=" + encodeURIComponent(subjectId);
  if (subject) document.getElementById("back").textContent = "← " + subject.name;

  function fail(msg) {
    titleEl.textContent = "문제 세트를 열 수 없습니다";
    list.innerHTML = "";
    list.appendChild(el("li", "notice", msg));
  }

  if (!subjectId || !setId) {
    fail("주소에 과목이나 세트가 빠져 있습니다.");
    return;
  }

  var KEY = EQ.storeKey(subjectId, setId);
  var data = null;
  var items = [];
  // state.answers[no]: multi → [번호…], single → 번호, ox → "O"|"X", essay → 글
  // state.graded[no]: true(정답) | false(오답) | "shown"(서술형 풀이 펼침)
  // state.only: 틀린 문항만 다시 풀 때 보일 문항 번호 배열, 아니면 null
  var state = { answers: {}, graded: {}, only: null, score: null };

  function save() {
    state.updated = new Date().toISOString();
    EQ.save(KEY, state);
  }

  function isObjective(it) {
    return it.type === "multi" || it.type === "single" || it.type === "ox" || it.type === "blanks";
  }

  // 빈칸형(blanks): kind가 input(직접 입력) / select(지문 속 드롭다운) / match(항목마다 보기 고르기).
  // state.answers[no]는 빈칸 순서대로의 글 배열. 빈칸 하나씩 채점한다.
  function normWord(s) {
    return String(s == null ? "" : s).trim().toLowerCase();
  }
  function blankRight(it, i) {
    var a = state.answers[it.no];
    var got = Array.isArray(a) ? a[i] : null;
    if (got == null || normWord(got) === "") return false;
    // 입력: 대소문자와 앞뒤 공백만 무시. 고르기: 보기 글과 같아야 한다.
    if (it.kind !== "input") return got === it.answer[i];
    if (normWord(got) === normWord(it.answer[i])) return true;
    // accept[i]: 정답 말고도 맞게 채점하는 표기(과목 팀이 적어 준 것만)
    return ((it.accept || [])[i] || []).some(function (w) {
      return normWord(w) === normWord(got);
    });
  }
  function blanksRight(it) {
    var n = 0;
    (it.answer || []).forEach(function (_, i) {
      if (blankRight(it, i)) n++;
    });
    return n;
  }
  // 배점(points)이 있는 세트의 얻은 점수. 빈칸형은 빈칸 수로 나눠 준다.
  function earned(it) {
    if (it.points == null || state.graded[it.no] == null) return 0;
    if (it.type === "blanks") return (it.points * blanksRight(it)) / ((it.answer || []).length || 1);
    return state.graded[it.no] === true ? it.points : 0;
  }
  function setBlank(it, i, v) {
    var a = Array.isArray(state.answers[it.no]) ? state.answers[it.no] : [];
    a[i] = v;
    state.answers[it.no] = a;
    save();
  }
  function blankField(it, i) {
    var saved = Array.isArray(state.answers[it.no]) ? state.answers[it.no][i] : null;
    var f;
    if (it.kind === "input") {
      f = el("input", "blank-field");
      f.type = "text";
      f.autocomplete = "off";
      f.spellcheck = false;
      f.setAttribute("autocapitalize", "off");
      f.setAttribute("autocorrect", "off");
      f.size = 12;
      f.value = saved || "";
      f.addEventListener("input", function () {
        setBlank(it, i, f.value);
      });
    } else {
      f = el("select", "blank-field");
      var o0 = el("option", null, "선택");
      o0.value = "";
      f.appendChild(o0);
      (it.options || []).forEach(function (opt) {
        var o = el("option", null, opt);
        o.value = opt;
        f.appendChild(o);
      });
      f.value = saved || "";
      f.addEventListener("change", function () {
        setBlank(it, i, f.value);
      });
    }
    f.dataset.i = i;
    f.setAttribute("aria-label", "빈칸 " + (i + 1));
    return f;
  }
  function renderBlanks(it, form) {
    var n = (it.answer || []).length;
    if (it.optionsNote) form.appendChild(el("p", "hint", "보기: " + it.optionsNote));
    if (it.kind === "match") {
      var ol = el("ol", "match-list");
      (it.rows || []).forEach(function (text, i) {
        var row = el("li", "match-row");
        var t = el("div", "match-text");
        EQ.renderInline(text, t);
        row.appendChild(t);
        var w = el("div", "blank");
        w.appendChild(blankField(it, i));
        row.appendChild(w);
        ol.appendChild(row);
      });
      form.appendChild(ol);
      return;
    }
    var box = el("div", "rich passage");
    String(it.passage || "").split(/\n{2,}/).forEach(function (par) {
      var p = el("p");
      par.split("\n").forEach(function (line, k) {
        if (k) p.appendChild(el("br"));
        line.split(/\((\d+)\)/).forEach(function (seg, j) {
          if (j % 2 === 0) {
            if (seg) EQ.renderInline(seg, p.appendChild(el("span")));
            return;
          }
          var i = +seg - 1;
          if (i < 0 || i >= n) {
            p.appendChild(document.createTextNode("(" + seg + ")"));
            return;
          }
          var w = el("span", "blank");
          w.appendChild(el("span", "blank-no", "(" + seg + ")"));
          w.appendChild(blankField(it, i));
          p.appendChild(w);
        });
      });
      box.appendChild(p);
    });
    form.appendChild(box);
  }

  // HTML 조각 세트(v2): 채점 대신 풀이를 본 뒤 "맞음 / 틀림"을 스스로 표시한다.
  function isHtml() {
    return !!data && data.format === "html";
  }
  // 점수에 들어가는 문항: 객관식(자동 채점) 또는 HTML 세트의 문항(스스로 채점)
  function isScored(it) {
    return isHtml() || isObjective(it);
  }
  function isMarked(no) {
    return state.graded[no] === true || state.graded[no] === false;
  }

  function visibleItems() {
    if (!state.only) return items;
    return items.filter(function (it) {
      return state.only.indexOf(it.no) !== -1;
    });
  }

  function judge(it) {
    var a = state.answers[it.no];
    if (it.type === "multi") {
      var want = (it.answer || []).slice().sort();
      var got = (a || []).slice().sort();
      if (!got.length) return false; // 아무것도 고르지 않음(정답 없음 문항도 '없음'을 골라야 정답)
      // NONE(0) = '없음'. 정답이 [](없음)일 때 '없음'만 고른 경우만 정답.
      if (got.indexOf(NONE) !== -1) return !want.length && got.length === 1;
      if (want.length !== got.length) return false;
      for (var i = 0; i < want.length; i++) if (want[i] !== got[i]) return false;
      return true;
    }
    if (it.type === "single") return a != null && (it.answer || []).length === 1 && it.answer[0] === a;
    if (it.type === "ox") return a != null && a === oxAnswer(it);
    if (it.type === "blanks") return blanksRight(it) === (it.answer || []).length;
    return "shown";
  }

  // 형식은 "O"/"X"다. 원본이 T/F라 혹시 그대로 들어와도 같은 뜻으로 읽는다.
  function oxAnswer(it) {
    var v = String(it.answer == null ? "" : it.answer).trim().toUpperCase();
    if (v === "T" || v === "TRUE") return "O";
    if (v === "F" || v === "FALSE") return "X";
    return v;
  }
  var OX_LABEL = { O: "O (참 · T)", X: "X (거짓 · F)" };

  // 세트 머리의 noneOption이 true면 모든 multi 문항에 '없음' 보기를 똑같이 붙인다
  // (어느 문항이 정답 없음인지 드러나지 않게). 기록에는 번호 0으로 남는다.
  var NONE = 0;
  var NONE_LABEL = "없음 (해당하는 것이 없다)";
  function hasNone(it) {
    return it.type === "multi" && ((!!data && data.noneOption === true) || it.noneOption === true);
  }
  function answerText(it) {
    var ans = it.answer || [];
    return ans.length ? ans.map(EQ.circled).join(", ") : "없음";
  }

  // ---------- 문항 그리기 ----------

  function renderItem(it) {
    if (isHtml()) return renderHtmlItem(it);
    var li = renderTextItem(it);
    EQ.math(li);
    return li;
  }

  function renderTextItem(it) {
    var li = el("li", "q");
    li.id = "q-" + it.no;
    var head = el("div", "q-head");
    head.appendChild(el("span", "q-no", "문항 " + it.no));
    if (it.typeLabel) head.appendChild(el("span", "q-type", it.typeLabel));
    li.appendChild(head);
    li.appendChild(EQ.renderRich(it.body, el("div", "rich q-body")));

    var form = el("div", "q-input");
    var name = "q" + it.no;
    var saved = state.answers[it.no];

    if (it.type === "multi" || it.type === "single") {
      if (it.type === "multi")
        form.appendChild(el("p", "hint", hasNone(it) ? "알맞은 것을 모두 고르세요. 알맞은 것이 없으면 '없음'을 고르세요." : "알맞은 것을 모두 고르세요."));
      var opts = (it.choices || []).slice();
      if (hasNone(it)) opts.push(null); // 마지막에 '없음'
      opts.forEach(function (text, idx) {
        var isNone = text === null;
        var n = isNone ? NONE : idx + 1;
        var lab = el("label", isNone ? "choice choice-none" : "choice");
        lab.dataset.n = n;
        var inp = el("input");
        inp.type = it.type === "multi" ? "checkbox" : "radio";
        inp.name = name;
        inp.value = n;
        inp.checked = it.type === "multi" ? (saved || []).indexOf(n) !== -1 : saved === n;
        inp.addEventListener("change", function () {
          if (it.type === "multi") {
            // '없음'과 다른 보기는 함께 고를 수 없다
            if (inp.checked && hasNone(it)) {
              form.querySelectorAll("input:checked").forEach(function (x) {
                if (x !== inp && (+x.value === NONE) !== isNone) x.checked = false;
              });
            }
            var arr = [];
            form.querySelectorAll("input:checked").forEach(function (x) {
              arr.push(+x.value);
            });
            state.answers[it.no] = arr;
          } else state.answers[it.no] = n;
          save();
        });
        lab.appendChild(inp);
        lab.appendChild(el("span", "choice-no", isNone ? "⓪" : EQ.circled(n)));
        var t;
        if (isNone) {
          t = el("span", "choice-text", NONE_LABEL);
        } else if (/\n/.test(String(text))) {
          // 여러 줄 보기(코드 블록, 출력 결과 등)는 본문 글 규칙으로 그린다.
          t = el("div", "choice-text rich");
          EQ.renderRich(text, t);
        } else {
          t = el("span", "choice-text");
          EQ.renderInline(text, t);
        }
        lab.appendChild(t);
        form.appendChild(lab);
      });
    } else if (it.type === "blanks") {
      renderBlanks(it, form);
    } else if (it.type === "ox") {
      var row = el("div", "ox-row");
      ["O", "X"].forEach(function (v) {
        var lab = el("label", "choice ox");
        lab.dataset.v = v;
        var inp = el("input");
        inp.type = "radio";
        inp.name = name;
        inp.value = v;
        inp.checked = saved === v;
        inp.addEventListener("change", function () {
          state.answers[it.no] = v;
          save();
        });
        lab.appendChild(inp);
        lab.appendChild(el("span", "choice-text", OX_LABEL[v]));
        row.appendChild(lab);
      });
      form.appendChild(row);
    } else {
      var ta = el("textarea", "essay");
      ta.rows = 5;
      ta.placeholder = "답을 적어 보세요. 서술형은 채점하지 않고, 풀이를 펼쳐 스스로 비교합니다.";
      ta.value = typeof saved === "string" ? saved : "";
      ta.addEventListener("input", function () {
        state.answers[it.no] = ta.value;
        save();
      });
      form.appendChild(ta);
    }
    li.appendChild(form);

    var btnRow = el("div", "q-actions");
    var btn = el("button", "btn", it.type === "essay" ? "풀이 보기" : "채점 · 풀이 보기");
    btn.type = "button";
    btn.addEventListener("click", function () {
      reveal(it, li);
      save();
      updateSummary();
    });
    btnRow.appendChild(btn);
    li.appendChild(btnRow);

    if (state.graded[it.no] != null) reveal(it, li);
    return li;
  }

  function section(parent, label, text) {
    if (text == null || text === "") return;
    var s = el("div", "sol-sec");
    s.appendChild(el("h4", null, label));
    s.appendChild(EQ.renderRich(text, el("div", "rich")));
    parent.appendChild(s);
  }

  // 정오와 풀이를 이때 처음 DOM에 그린다.
  function reveal(it, li) {
    if (li.querySelector(".sol")) return;
    var res = judge(it);
    state.graded[it.no] = res;
    li.classList.add("done");
    li.querySelectorAll("input, textarea, select").forEach(function (x) {
      x.disabled = true;
    });
    var btnRow = li.querySelector(".q-actions");
    if (btnRow) btnRow.remove();

    var sol = el("div", "sol");
    if (res === true) {
      li.classList.add("right");
      sol.appendChild(el("p", "verdict ok", "정답입니다"));
    } else if (res === false && it.type === "blanks") {
      li.classList.add("wrong");
      sol.appendChild(el("p", "verdict ng", (it.answer || []).length + "칸 중 " + blanksRight(it) + "칸 정답"));
    } else if (res === false) {
      li.classList.add("wrong");
      var a = state.answers[it.no];
      var none = a == null || (Array.isArray(a) && !a.length);
      sol.appendChild(el("p", "verdict ng", none ? "답을 고르지 않았습니다" : "틀렸습니다"));
    }

    if (it.type === "multi" || it.type === "single") {
      var ans = it.answer || [];
      sol.appendChild(el("p", "answer", "정답: " + answerText(it)));
      li.querySelectorAll(".choice").forEach(function (lab) {
        var n = +lab.dataset.n;
        var picked = lab.querySelector("input").checked;
        if (ans.indexOf(n) !== -1 || (n === NONE && !ans.length)) lab.classList.add("is-answer");
        else if (picked) lab.classList.add("is-wrong");
      });
      section(sol, "해설", it.explanation);
    } else if (it.type === "blanks") {
      sol.appendChild(
        el("p", "answer", "정답: " + (it.answer || []).map(function (a, i) {
          var more = (it.accept || [])[i] || [];
          return "(" + (i + 1) + ") " + a + (more.length ? " (" + more.join(", ") + "도 정답)" : "");
        }).join("  "))
      );
      li.querySelectorAll(".blank-field").forEach(function (f) {
        var i = +f.dataset.i;
        var ok = blankRight(it, i);
        f.classList.add(ok ? "is-answer" : "is-wrong");
        if (!ok) f.parentNode.appendChild(el("span", "blank-ans", "→ " + it.answer[i]));
      });
      section(sol, "해설", it.explanation);
    } else if (it.type === "ox") {
      var oxA = oxAnswer(it);
      sol.appendChild(el("p", "answer", "정답: " + (OX_LABEL[oxA] || oxA)));
      li.querySelectorAll(".choice").forEach(function (lab) {
        var picked = lab.querySelector("input").checked;
        if (lab.dataset.v === oxA) lab.classList.add("is-answer");
        else if (picked) lab.classList.add("is-wrong");
      });
      section(sol, "해설", it.explanation);
    } else {
      section(sol, "모범답안", it.modelAnswer);
      section(sol, "해설", it.explanation); // 서술형에 해설이 따로 있으면
      section(sol, it.gradingLabel || "채점 핵심", it.gradingPoints);
    }
    section(sol, "출제 의도", it.intent);
    section(sol, "근거", it.basis);
    if (it.category) {
      var c = el("p", "category");
      c.appendChild(el("span", "label", "분류 "));
      EQ.renderInline(it.category, c);
      sol.appendChild(c);
    }
    li.appendChild(sol);
    EQ.math(sol);
  }

  // ---------- HTML 조각 세트 (문항형식.md "HTML 조각 세트 (v2)") ----------

  var fragCache = {};
  function fetchText(path) {
    if (!fragCache[path]) {
      fragCache[path] = fetch(path, { cache: "no-cache" }).then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.text();
      });
      fragCache[path].catch(function () {
        delete fragCache[path];
      });
    }
    return fragCache[path];
  }

  // 조각을 <template>로 읽어(그 사이에는 그림을 내려받지 않는다) 상대 경로를 base 기준으로 고치고,
  // 그림에 loading="lazy"를 붙인 뒤 문서에 넣는다. 조각 파일 자체는 고치지 않는다.
  function fragment(html) {
    var tpl = document.createElement("template");
    tpl.innerHTML = html;
    // 조각 머리의 주석(<!-- id · 출처 · 주제 -->)은 주제 힌트가 들어 있으니 DOM에 넣지 않는다.
    var walker = document.createTreeWalker(tpl.content, NodeFilter.SHOW_COMMENT);
    var comments = [];
    while (walker.nextNode()) comments.push(walker.currentNode);
    comments.forEach(function (c) {
      c.remove();
    });
    var base = data.base || "";
    tpl.content.querySelectorAll("[src]").forEach(function (n) {
      var src = n.getAttribute("src");
      if (src && !/^(?:[a-z][a-z0-9+.-]*:|\/|#)/i.test(src)) n.setAttribute("src", base + src);
    });
    tpl.content.querySelectorAll("img").forEach(function (img) {
      if (!/^data:/i.test(img.getAttribute("src") || "")) img.setAttribute("loading", "lazy");
      img.setAttribute("decoding", "async");
    });
    return tpl.content;
  }

  var preambleDone = null;
  function ensurePreamble() {
    if (!data.preamble) return Promise.resolve();
    if (!preambleDone) {
      preambleDone = fetchText((data.base || "") + data.preamble)
        .then(function (html) {
          var box = el("div", "frag-preamble");
          box.setAttribute("aria-hidden", "true");
          box.appendChild(fragment(html));
          document.body.appendChild(box);
        })
        .catch(function () {
          preambleDone = null; // 다음 풀이를 열 때 다시 시도
        });
    }
    return preambleDone;
  }

  function examLabel(ex) {
    if (!ex) return null;
    var s = ex.year + " " + (ex.kind || "기말");
    if (ex.no != null) s += " " + ex.no + "번";
    if (ex.points != null) s += " · " + ex.points + "점";
    return s;
  }

  function renderHtmlItem(it) {
    var li = el("li", "q q-html");
    li.id = "q-" + it.no;
    var head = el("div", "q-head");
    head.appendChild(el("span", "q-no", String(it.no)));
    if (it.label) head.appendChild(el("span", "q-label", it.label));
    var ex = examLabel(it.exam);
    if (ex) head.appendChild(el("span", "badge exam-badge", ex));
    // 과목 팀이 알려 준 시험 범위 표시(있을 때만)
    if (it.scope && it.scope.text) head.appendChild(el("span", "badge " + (it.scope.in ? "scope-in" : "scope-out"), it.scope.text));
    if (it.lectured === false) head.appendChild(el("span", "badge", "강의하지 않은 범위 포함"));
    // topic은 쓸 식을 알려 주는 힌트라서 풀이를 열 때 풀이 위에 그린다(openSolution).
    li.appendChild(head);

    var body = el("div", "frag q-frag");
    body.appendChild(el("p", "hint", "문제를 불러오는 중…"));
    li.appendChild(body);
    fetchText((data.base || "") + it.bodyFile)
      .then(function (html) {
        body.innerHTML = "";
        body.appendChild(fragment(html));
        EQ.math(body);
      })
      .catch(function (e) {
        body.innerHTML = "";
        body.appendChild(el("p", "notice", "문제 파일을 불러오지 못했습니다 (" + e.message + ")."));
      });

    var sol = el("div", "sol frag s-frag");
    sol.hidden = true;
    li.appendChild(sol);

    var row = el("div", "q-actions");
    var btn = el("button", "btn", "풀이 보기");
    btn.type = "button";
    btn.setAttribute("aria-expanded", "false");
    btn.addEventListener("click", function () {
      if (!sol.hidden) {
        sol.hidden = true;
        btn.textContent = "풀이 보기";
        btn.setAttribute("aria-expanded", "false");
        return;
      }
      openSolution(it, li);
      save();
      updateSummary();
    });
    row.appendChild(btn);

    var mark = el("div", "self-mark");
    mark.appendChild(el("span", "hint", "스스로 채점"));
    [
      [true, "맞음", "ok"],
      [false, "틀림", "ng"]
    ].forEach(function (m) {
      var b = el("button", "btn small mark-" + m[2], m[1]);
      b.type = "button";
      b.addEventListener("click", function () {
        state.graded[it.no] = state.graded[it.no] === m[0] ? "shown" : m[0];
        save();
        paintMark(it, li);
        updateSummary();
      });
      mark.appendChild(b);
    });
    row.appendChild(mark);
    li.appendChild(row);

    paintMark(it, li);
    return li;
  }

  // 풀이는 이때 처음 요청한다.
  function openSolution(it, li) {
    var sol = li.querySelector(".s-frag");
    var btn = li.querySelector(".q-actions > .btn");
    if (state.graded[it.no] == null) state.graded[it.no] = "shown";
    sol.hidden = false;
    btn.textContent = "풀이 접기";
    btn.setAttribute("aria-expanded", "true");
    paintMark(it, li);
    if (sol.dataset.loaded) return;
    sol.dataset.loaded = "1";
    sol.innerHTML = "";
    sol.appendChild(el("p", "hint", "풀이를 불러오는 중…"));
    Promise.all([fetchText((data.base || "") + it.solutionFile), ensurePreamble()])
      .then(function (r) {
        sol.innerHTML = "";
        if (it.topic) {
          var tp = el("p", "sol-topic");
          tp.appendChild(el("span", "label", "주제 "));
          tp.appendChild(document.createTextNode(it.topic));
          sol.appendChild(tp);
        }
        sol.appendChild(fragment(r[0]));
        EQ.math(sol);
      })
      .catch(function (e) {
        delete sol.dataset.loaded;
        sol.innerHTML = "";
        sol.appendChild(el("p", "notice", "풀이 파일을 불러오지 못했습니다 (" + e.message + "). 다시 눌러 보세요."));
      });
  }

  function paintMark(it, li) {
    var g = state.graded[it.no];
    var markBox = li.querySelector(".self-mark");
    if (markBox) markBox.hidden = g == null; // 풀이를 한 번 연 뒤에 채점한다
    li.classList.toggle("done", g != null);
    li.classList.toggle("right", g === true);
    li.classList.toggle("wrong", g === false);
    li.querySelectorAll(".self-mark .btn").forEach(function (b) {
      var on = (b.classList.contains("mark-ok") && g === true) || (b.classList.contains("mark-ng") && g === false);
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    var a = document.querySelector('#jump a[data-no="' + it.no + '"]');
    if (a) {
      a.classList.toggle("right", g === true);
      a.classList.toggle("wrong", g === false);
      a.classList.toggle("seen", g === "shown");
    }
  }

  // 좁은 화면에서 풀이 그림은 폭에 맞게 줄어 있다. 그림을 누르면 원래 크기로 키워 그 안에서 가로로 밀어 본다.
  list.addEventListener("click", function (e) {
    var fig = e.target.closest && e.target.closest(".s-frag figure.sv");
    if (!fig) return;
    if (!fig.classList.contains("zoomed") && fig.clientWidth >= 640) return; // 넓은 화면은 이미 원래 크기
    fig.classList.toggle("zoomed");
  });

  function renderJump() {
    var nav = document.getElementById("jump");
    nav.innerHTML = "";
    var vis = visibleItems();
    if (!isHtml() || vis.length < 2) {
      nav.hidden = true;
      return;
    }
    vis.forEach(function (it) {
      var a = el("a", null, it.label || String(it.no));
      a.href = "#q-" + it.no;
      a.dataset.no = it.no;
      a.title = "문항 " + it.no;
      if (it.scope) { a.classList.add(it.scope.in ? "scope-in" : "scope-out"); a.title += " · " + it.scope.text; }
      var g = state.graded[it.no];
      if (g === true) a.classList.add("right");
      else if (g === false) a.classList.add("wrong");
      else if (g === "shown") a.classList.add("seen");
      nav.appendChild(a);
    });
    nav.hidden = false;
  }

  // ---------- 점수와 단추 ----------

  function updateHtmlSummary() {
    var vis = visibleItems();
    var marked = vis.filter(function (it) {
      return isMarked(it.no);
    });
    var right = marked.filter(function (it) {
      return state.graded[it.no] === true;
    }).length;
    var opened = vis.filter(function (it) {
      return state.graded[it.no] != null;
    }).length;
    summary.appendChild(el("p", null, "풀이 본 문항 " + opened + " / " + vis.length + " · 스스로 채점 " + marked.length + " / " + vis.length));
    if (marked.length < vis.length) {
      if (marked.length) summary.appendChild(el("p", "hint", "지금까지 맞음 " + right + " / " + marked.length));
      return;
    }
    // 보이는 문항을 모두 스스로 채점했다. 점수는 세트 전체 기준.
    var allRight = items.filter(function (it) {
      return state.graded[it.no] === true;
    }).length;
    var allMarked = items.filter(function (it) {
      return isMarked(it.no);
    }).length;
    state.score = { correct: allRight, total: allMarked, date: new Date().toISOString() };
    save();
    summary.appendChild(el("p", "score", "맞음 " + allRight + " / " + allMarked));
    if (state.only) summary.appendChild(el("p", "hint", "이번에 다시 푼 " + vis.length + "문항 중 " + right + "문항 맞음"));
  }

  function updateSummary() {
    summary.innerHTML = "";
    if (isHtml()) return updateHtmlSummary();
    var vis = visibleItems();
    var done = vis.filter(function (it) {
      return state.graded[it.no] != null;
    }).length;
    var obj = items.filter(isObjective);
    if (done < vis.length) {
      summary.appendChild(el("p", null, "채점한 문항 " + done + " / " + vis.length));
      return;
    }
    // 보이는 문항을 모두 채점했다.
    var correct = obj.filter(function (it) {
      return state.graded[it.no] === true;
    }).length;
    state.score = { correct: correct, total: obj.length, date: new Date().toISOString() };
    save();
    var withPts = items.filter(function (it) {
      return it.points != null;
    });
    if (withPts.length) {
      var got = 0, full = 0;
      withPts.forEach(function (it) {
        got += earned(it);
        full += it.points;
      });
      summary.appendChild(el("p", "score", "점수 " + Math.round(got * 100) / 100 + " / " + full + "점"));
      summary.appendChild(el("p", "hint", "모두 맞힌 문항 " + correct + " / " + obj.length));
    } else if (obj.length) {
      summary.appendChild(el("p", "score", "객관식 점수 " + correct + " / " + obj.length));
      if (state.only) {
        var vObj = vis.filter(isObjective);
        var vRight = vObj.filter(function (it) {
          return state.graded[it.no] === true;
        }).length;
        summary.appendChild(el("p", "hint", "이번에 다시 푼 " + vObj.length + "문항 중 " + vRight + "문항 정답"));
      }
    }
    var essays = items.length - obj.length;
    if (essays) summary.appendChild(el("p", "hint", "서술형 " + essays + "문항은 채점하지 않습니다. 모범답안과 비교해 보세요."));
  }

  function renderMode() {
    modeBox.innerHTML = "";
    if (!state.only) return;
    var box = el("div", "mode-bar");
    box.appendChild(el("span", null, "틀린 문항 " + state.only.length + "개만 보는 중"));
    var b = el("button", "btn small", "모든 문항 보기");
    b.type = "button";
    b.addEventListener("click", function () {
      state.only = null;
      save();
      renderAll();
    });
    box.appendChild(b);
    modeBox.appendChild(box);
  }

  function renderAll() {
    list.innerHTML = "";
    visibleItems().forEach(function (it) {
      list.appendChild(renderItem(it));
    });
    renderMode();
    renderJump();
    updateSummary();
  }

  document.getElementById("grade-all").addEventListener("click", function () {
    visibleItems().forEach(function (it) {
      var li = document.getElementById("q-" + it.no);
      if (!li) return;
      if (isHtml()) openSolution(it, li);
      else reveal(it, li);
    });
    save();
    updateSummary();
    summary.scrollIntoView({ block: "center" });
  });

  document.getElementById("retry-wrong").addEventListener("click", function () {
    var wrong = items
      .filter(function (it) {
        return isScored(it) && state.graded[it.no] === false;
      })
      .map(function (it) {
        return it.no;
      });
    if (!wrong.length) {
      summary.innerHTML = "";
      summary.appendChild(el("p", "hint", isHtml() ? "'틀림'으로 표시한 문항이 없습니다." : "채점해서 틀린 객관식 문항이 없습니다."));
      return;
    }
    wrong.forEach(function (no) {
      delete state.answers[no];
      delete state.graded[no];
    });
    state.only = wrong;
    state.score = null;
    save();
    renderAll();
    window.scrollTo(0, 0);
  });

  document.getElementById("reset").addEventListener("click", function () {
    state = { answers: {}, graded: {}, only: null, score: null };
    save();
    renderAll();
    window.scrollTo(0, 0);
  });

  // ---------- 불러오기 ----------

  fetch("data/" + subjectId + "/" + setId + ".json", { cache: "no-cache" })
    .then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    })
    .then(function (d) {
      data = d;
      items = Array.isArray(d.items) ? d.items : [];
      document.title = (d.title || setId) + " · 시험 문제 풀이";
      titleEl.textContent = d.title || setId;
      if (d.verified === false) titleEl.appendChild(el("span", "badge warn", "검증 전"));
      subEl.textContent = (subject ? subject.name + " · " : "") + items.length + "문항" + (d.note ? " · " + d.note : "");

      var rec = EQ.load(KEY);
      if (rec && typeof rec === "object") {
        state.answers = rec.answers || {};
        state.graded = rec.graded || {};
        state.only = Array.isArray(rec.only) && rec.only.length ? rec.only : null;
        state.score = rec.score || null;
      }
      if (isHtml()) {
        document.getElementById("grade-all").textContent = "풀이 모두 보기";
      }
      // 세트 앞에 한 번 보이는 안내 조각(예: 외울 식 표). 접었다 펼 수 있다.
      if (isHtml() && d.intro) {
        var det = el("details", "set-intro");
        det.open = !!d.introOpen;
        det.appendChild(el("summary", null, d.introTitle || "안내"));
        var ib = el("div", "frag");
        det.appendChild(ib);
        var listEl = document.getElementById("items");
        listEl.parentNode.insertBefore(det, listEl);
        fetchText((d.base || "") + d.intro)
          .then(function (html) {
            ib.appendChild(fragment(html));
            EQ.math(ib);
          })
          .catch(function (e) {
            ib.appendChild(el("p", "notice", "안내를 불러오지 못했습니다 (" + e.message + ")."));
          });
      }
      footer.hidden = false;
      renderAll();
      // 듣기 모드(js/listen.js)가 같은 세트를 읽을 수 있게 넘겨준다.
      EQ.quiz = { data: d, items: items, subject: subject, subjectId: subjectId, setId: setId, visibleItems: visibleItems };
      document.dispatchEvent(new CustomEvent("eq:quiz-ready"));
    })
    .catch(function (e) {
      fail("문제 파일을 불러오지 못했습니다 (" + e.message + "). 주소를 확인하거나 잠시 뒤 다시 열어 보세요.");
    });
})();
