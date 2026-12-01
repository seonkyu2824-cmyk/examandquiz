(function () {
  var el = EQ.el;
  var main = document.getElementById("groups");
  var subjectId = EQ.param("s");
  var subject = subjectId && EQ.findSubject(subjectId);

  if (!subject) {
    document.getElementById("title").textContent = "과목을 찾을 수 없습니다";
    main.appendChild(el("p", "notice", "주소가 잘못되었거나 아직 올라오지 않은 과목입니다."));
    return;
  }

  document.title = subject.name + " · 시험 문제 풀이";
  document.getElementById("title").textContent = subject.name;
  var sets = subject.sets || [];
  document.getElementById("sub").textContent =
    "세트 " + sets.length + "개" + (subject.examDate
      ? " · 시험 " + +subject.examDate.split("-")[1] + "월 " + +subject.examDate.split("-")[2] + "일"
      : "");

  if (!sets.length) {
    main.appendChild(el("p", "notice", "아직 올라온 문제 세트가 없습니다."));
    return;
  }

  // group별로 묶되, 처음 나온 순서를 지킨다.
  var order = [];
  var byGroup = {};
  sets.forEach(function (st) {
    var g = st.group || "기타";
    if (!byGroup[g]) {
      byGroup[g] = [];
      order.push(g);
    }
    byGroup[g].push(st);
  });

  function lastResult(st) {
    var rec = EQ.load(EQ.storeKey(subject.id, st.id));
    if (!rec) return null;
    if (rec.score && rec.score.total) return "지난 결과 " + rec.score.correct + "/" + rec.score.total;
    if (rec.score) return "지난 풀이 완료";
    var n = Object.keys(rec.answers || {}).length + Object.keys(rec.graded || {}).length;
    if (!n) return null;
    // 채점(또는 스스로 채점)한 문항이 있으면 중간 결과를 같이 보인다.
    var g = rec.graded || {};
    var marked = 0, right = 0;
    Object.keys(g).forEach(function (k) {
      if (g[k] === true || g[k] === false) marked++;
      if (g[k] === true) right++;
    });
    return marked ? "푸는 중 · 맞음 " + right + "/" + marked : "푸는 중";
  }

  order.forEach(function (g) {
    var sec = el("section", "group");
    sec.appendChild(el("h2", "group-title", g));
    var ul = el("ul", "sets");
    byGroup[g].forEach(function (st) {
      var li = el("li");
      var a = el("a", "card set-card");
      a.href = "quiz.html?s=" + encodeURIComponent(subject.id) + "&set=" + encodeURIComponent(st.id);
      var h = el("h3", null, st.title);
      if (!st.verified) h.appendChild(el("span", "badge warn", "검증 전"));
      a.appendChild(h);
      if (st.note) a.appendChild(el("p", "note", st.note));
      var meta = el("p", "meta");
      meta.appendChild(el("span", "count", st.count + "문항"));
      var r = lastResult(st);
      if (r) meta.appendChild(el("span", "last", r));
      a.appendChild(meta);
      li.appendChild(a);
      ul.appendChild(li);
    });
    sec.appendChild(ul);
    main.appendChild(sec);
  });
})();
