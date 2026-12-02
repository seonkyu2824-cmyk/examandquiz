(function () {
  var list = document.getElementById("subjects");
  var subjects = window.EXAM_SUBJECTS || [];

  function dday(dateStr) {
    var p = dateStr.split("-");
    var exam = new Date(+p[0], +p[1] - 1, +p[2]);
    var now = new Date();
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var diff = Math.round((exam - today) / 86400000);
    var label = diff > 0 ? "D-" + diff : diff === 0 ? "D-DAY" : "종료";
    return +p[1] + "월 " + +p[2] + "일 · " + label;
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  var books = Array.isArray(window.EXAM_TEXTBOOKS) ? window.EXAM_TEXTBOOKS : [];

  subjects.forEach(function (s) {
    var count = (s.sets || []).length;
    var nBooks = books.filter(function (b) {
      return b && b.subject === s.id && b.file;
    }).length;
    var open = count || nBooks;
    var li = el("li");
    var card = el(open ? "a" : "div", "card" + (open ? "" : " empty"));
    if (open) card.href = "subject.html?s=" + encodeURIComponent(s.id);

    card.appendChild(el("h2", null, s.name));
    var meta = el("p", "meta");
    var parts = [];
    if (count) parts.push("세트 " + count + "개");
    if (nBooks) parts.push("교재 " + nBooks + "권");
    meta.appendChild(el("span", "count", parts.length ? parts.join(" · ") : "준비 중"));
    meta.appendChild(el("span", "date", s.examDate ? "시험 " + dday(s.examDate) : "시험일 미정"));
    card.appendChild(meta);

    li.appendChild(card);
    list.appendChild(li);
  });
})();
