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
  var books = (Array.isArray(window.EXAM_TEXTBOOKS) ? window.EXAM_TEXTBOOKS : []).filter(function (b) {
    return b && b.subject === subject.id && b.file;
  });
  var subParts = [];
  if (sets.length || !books.length) subParts.push("세트 " + sets.length + "개");
  if (books.length) subParts.push("교재 " + books.length + "권");
  if (subject.examDate)
    subParts.push("시험 " + +subject.examDate.split("-")[1] + "월 " + +subject.examDate.split("-")[2] + "일");
  document.getElementById("sub").textContent = subParts.join(" · ");

  if (!sets.length && !books.length && !(window.EXAM_DOCS || []).some(function (d) { return d.subject === subject.id; })) {
    main.appendChild(el("p", "notice", "아직 올라온 문제 세트가 없습니다."));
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

  // ---------- 자료 (data/docs.js): 과목 팀이 준 PDF·마크다운 자료 ----------
  var docs = (Array.isArray(window.EXAM_DOCS) ? window.EXAM_DOCS : []).filter(function (d) {
    return d && d.subject === subject.id && d.file;
  });
  if (docs.length) {
    var dsec = el("section", "group docs");
    dsec.appendChild(el("h2", "group-title", "자료"));
    var dul = el("ul", "sets");
    docs.forEach(function (d) {
      var li = el("li");
      var a = el("a", "card set-card");
      if (d.kind === "md") a.href = "doc.html?s=" + encodeURIComponent(subject.id) + "&d=" + encodeURIComponent(d.file);
      else {
        a.href = d.file + (d.v ? "?v=" + encodeURIComponent(d.v) : "");
        a.target = "_blank";
        a.rel = "noopener";
      }
      a.appendChild(el("h3", null, d.title));
      if (d.note) a.appendChild(el("p", "note", d.note));
      var meta = el("p", "meta");
      meta.appendChild(el("span", "count", (d.kind === "pdf" ? "PDF · " : "") + (d.sizeKB || 0) + " KB"));
      a.appendChild(meta);
      li.appendChild(a);
      dul.appendChild(li);
    });
    dsec.appendChild(dul);
    main.appendChild(dsec);
  }

  // ---------- 교재 PDF (문항형식.md "교재 PDF") ----------
  if (books.length) {
    books = books.slice().sort(function (a, b) {
      return (a.chapter || 0) - (b.chapter || 0);
    });
    var sec = el("section", "group books");
    var h = el("h2", "group-title", "교재");
    sec.appendChild(h);
    sec.appendChild(el("p", "hint", "PDF 파일입니다. 누르면 새 탭에서 열립니다. 휴대전화 데이터로 열 때는 크기를 보세요. 🎧 듣기를 누르면 본문을 소리로 읽어 줍니다."));
    var ul = el("ul", "sets book-list");
    books.forEach(function (b) {
      var li = el("li");
      var a = el("a", "card book-card");
      a.href = b.file + (b.v ? "?v=" + encodeURIComponent(b.v) : "");
      a.target = "_blank";
      a.rel = "noopener";
      var main_ = el("div", "book-main");
      main_.appendChild(el("h3", null, b.title || b.file));
      if (b.updated) main_.appendChild(el("p", "meta book-date", "고친 날 " + b.updated));
      a.appendChild(main_);
      if (typeof b.sizeMB === "number") {
        var size = el("span", "book-size" + (b.sizeMB >= 10 ? " big" : ""), b.sizeMB.toFixed(1) + " MB");
        a.appendChild(size);
      }
      a.setAttribute("aria-label", (b.title || "교재") + " PDF" + (typeof b.sizeMB === "number" ? ", " + b.sizeMB.toFixed(1) + "메가바이트" : "") + ", 새 탭에서 열림");
      li.appendChild(a);
      // 교재 듣기(book.html): PDF에서 뽑은 본문을 음성으로 읽는다.
      var listen = el("a", "btn small book-listen", "🎧 듣기");
      listen.href = "book.html?s=" + encodeURIComponent(subject.id) + "&ch=" + encodeURIComponent(b.chapter);
      listen.setAttribute("aria-label", (b.title || "교재") + " 듣기");
      li.appendChild(listen);
      ul.appendChild(li);
    });
    sec.appendChild(ul);
    main.appendChild(sec);
  }
})();
