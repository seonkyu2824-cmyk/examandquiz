// 자료 보기 화면. data/docs.js의 마크다운 자료(kind "md")를 읽어 본문 글 규칙(EQ.renderRich)으로 그린다.
// 제목 줄(#, ##, ###)과 가로줄(---)만 여기서 따로 처리한다. 글자는 파일 그대로다.
(function () {
  var el = EQ.el;
  var subjectId = EQ.param("s");
  var file = new URLSearchParams(location.search).get("d");
  var subject = subjectId && EQ.findSubject(subjectId);
  var titleEl = document.getElementById("title");
  var box = document.getElementById("doc");
  if (subject) {
    var back = document.getElementById("back");
    back.href = "subject.html?s=" + encodeURIComponent(subjectId);
    back.textContent = "← " + subject.name;
  }
  // 목록에 있는 파일만 연다(주소에 다른 경로를 넣어도 읽지 않는다).
  var doc = (window.EXAM_DOCS || []).filter(function (d) {
    return d.subject === subjectId && d.file === file && d.kind === "md";
  })[0];
  if (!doc) {
    titleEl.textContent = "자료를 열 수 없습니다";
    box.appendChild(el("p", "notice", "주소가 잘못되었거나 없는 자료입니다."));
    return;
  }
  document.title = doc.title + " · 시험 문제 풀이";
  titleEl.textContent = doc.title;
  document.getElementById("sub").textContent = (doc.note || "") + (doc.updated ? " · 고친 날 " + doc.updated : "");
  fetch(doc.file + (doc.v ? "?v=" + encodeURIComponent(doc.v) : ""))
    .then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.text();
    })
    .then(function (text) {
      var lines = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").split("\n");
      var buf = [];
      var inFence = false;
      function flush() {
        if (buf.join("").trim()) EQ.renderRich(buf.join("\n"), box);
        buf = [];
      }
      lines.forEach(function (ln) {
        if (/^\s*`{3,}/.test(ln)) inFence = !inFence;
        var h = !inFence && ln.match(/^(#{1,4}) +(.*)$/);
        if (h) {
          flush();
          var hd = el("h" + Math.min(h[1].length + 1, 5), "doc-h doc-h" + h[1].length);
          EQ.renderInline(h[2], hd);
          box.appendChild(hd);
        } else if (!inFence && /^---+\s*$/.test(ln)) {
          flush();
          box.appendChild(document.createElement("hr"));
        } else buf.push(ln);
      });
      flush();
      if (EQ.math) EQ.math(box);
    })
    .catch(function (e) {
      box.appendChild(el("p", "notice", "자료를 불러오지 못했습니다. (" + e.message + ")"));
    });
})();
