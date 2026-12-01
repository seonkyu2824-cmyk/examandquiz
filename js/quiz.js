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
    return it.type === "multi" || it.type === "single" || it.type === "ox";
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
      if (want.length !== got.length) return false;
      for (var i = 0; i < want.length; i++) if (want[i] !== got[i]) return false;
      return true;
    }
    if (it.type === "single") return a != null && (it.answer || []).length === 1 && it.answer[0] === a;
    if (it.type === "ox") return a != null && a === it.answer;
    return "shown";
  }

  // ---------- 문항 그리기 ----------

  function renderItem(it) {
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
      if (it.type === "multi") form.appendChild(el("p", "hint", "알맞은 것을 모두 고르세요."));
      (it.choices || []).forEach(function (text, idx) {
        var n = idx + 1;
        var lab = el("label", "choice");
        lab.dataset.n = n;
        var inp = el("input");
        inp.type = it.type === "multi" ? "checkbox" : "radio";
        inp.name = name;
        inp.value = n;
        inp.checked = it.type === "multi" ? (saved || []).indexOf(n) !== -1 : saved === n;
        inp.addEventListener("change", function () {
          if (it.type === "multi") {
            var arr = [];
            form.querySelectorAll("input:checked").forEach(function (x) {
              arr.push(+x.value);
            });
            state.answers[it.no] = arr;
          } else state.answers[it.no] = n;
          save();
        });
        lab.appendChild(inp);
        lab.appendChild(el("span", "choice-no", EQ.circled(n)));
        var t = el("span", "choice-text");
        EQ.renderInline(text, t);
        lab.appendChild(t);
        form.appendChild(lab);
      });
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
        lab.appendChild(el("span", "choice-text", v));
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
    li.querySelectorAll("input, textarea").forEach(function (x) {
      x.disabled = true;
    });
    var btnRow = li.querySelector(".q-actions");
    if (btnRow) btnRow.remove();

    var sol = el("div", "sol");
    if (res === true) {
      li.classList.add("right");
      sol.appendChild(el("p", "verdict ok", "정답입니다"));
    } else if (res === false) {
      li.classList.add("wrong");
      var a = state.answers[it.no];
      var none = a == null || (Array.isArray(a) && !a.length);
      sol.appendChild(el("p", "verdict ng", none ? "답을 고르지 않았습니다" : "틀렸습니다"));
    }

    if (it.type === "multi" || it.type === "single") {
      var ans = it.answer || [];
      sol.appendChild(el("p", "answer", "정답: " + ans.map(EQ.circled).join(", ")));
      li.querySelectorAll(".choice").forEach(function (lab) {
        var n = +lab.dataset.n;
        var picked = lab.querySelector("input").checked;
        if (ans.indexOf(n) !== -1) lab.classList.add("is-answer");
        else if (picked) lab.classList.add("is-wrong");
      });
      section(sol, "해설", it.explanation);
    } else if (it.type === "ox") {
      sol.appendChild(el("p", "answer", "정답: " + it.answer));
      li.querySelectorAll(".choice").forEach(function (lab) {
        var picked = lab.querySelector("input").checked;
        if (lab.dataset.v === it.answer) lab.classList.add("is-answer");
        else if (picked) lab.classList.add("is-wrong");
      });
      section(sol, "해설", it.explanation);
    } else {
      section(sol, "모범답안", it.modelAnswer);
      section(sol, "채점 핵심", it.gradingPoints);
    }
    section(sol, "근거", it.basis);
    if (it.category) {
      var c = el("p", "category");
      c.appendChild(el("span", "label", "분류 "));
      EQ.renderInline(it.category, c);
      sol.appendChild(c);
    }
    li.appendChild(sol);
  }

  // ---------- 점수와 단추 ----------

  function updateSummary() {
    summary.innerHTML = "";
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
    if (obj.length) {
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
    updateSummary();
  }

  document.getElementById("grade-all").addEventListener("click", function () {
    visibleItems().forEach(function (it) {
      var li = document.getElementById("q-" + it.no);
      if (li) reveal(it, li);
    });
    save();
    updateSummary();
    summary.scrollIntoView({ block: "center" });
  });

  document.getElementById("retry-wrong").addEventListener("click", function () {
    var wrong = items
      .filter(function (it) {
        return isObjective(it) && state.graded[it.no] === false;
      })
      .map(function (it) {
        return it.no;
      });
    if (!wrong.length) {
      summary.innerHTML = "";
      summary.appendChild(el("p", "hint", "채점해서 틀린 객관식 문항이 없습니다."));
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
      footer.hidden = false;
      renderAll();
    })
    .catch(function (e) {
      fail("문제 파일을 불러오지 못했습니다 (" + e.message + "). 주소를 확인하거나 잠시 뒤 다시 열어 보세요.");
    });
})();
