// 교재 듣기 화면. tools/extract_book_text.py가 PDF에서 뽑은 본문(data/books/<과목>/chNN.json)을
// 구간(절)별로 보여 주고, 듣기 모드(js/listen.js)에 넘긴다.
(function () {
  var el = EQ.el;
  var subjectId = EQ.param("s");
  var ch = parseInt(new URLSearchParams(location.search).get("ch"), 10);
  var subject = subjectId && EQ.findSubject(subjectId);
  var titleEl = document.getElementById("title");
  var subEl = document.getElementById("sub");
  var list = document.getElementById("items");

  if (subject) {
    var back = document.getElementById("back");
    back.href = "subject.html?s=" + encodeURIComponent(subjectId);
    back.textContent = "← " + subject.name;
  }
  var book = (window.EXAM_TEXTBOOKS || []).filter(function (b) {
    return b.subject === subjectId && b.chapter === ch;
  })[0];

  function fail(msg) {
    titleEl.textContent = "교재를 열 수 없습니다";
    list.appendChild(el("li", "notice", msg));
  }
  if (!subjectId || !ch) return fail("주소에 과목이나 장이 빠져 있습니다.");

  var file = "data/books/" + subjectId + "/ch" + (ch < 10 ? "0" : "") + ch + ".json";
  fetch(file + (book && book.v ? "?v=" + encodeURIComponent(book.v) : ""))
    .then(function (r) {
      if (!r.ok) throw new Error(r.status === 404 ? "이 교재는 아직 듣기용 글을 만들지 않았습니다." : "HTTP " + r.status);
      return r.json();
    })
    .then(function (d) {
      var title = (book && book.title) || d.title;
      document.title = title + " 듣기 · 시험 문제 풀이";
      titleEl.textContent = title;
      var tracks = (d.tracks || []).map(function (t, k) {
        return { no: k + 1, title: t.title, paras: t.paras || [] };
      });
      var chars = 0;
      tracks.forEach(function (t) {
        t.paras.forEach(function (p) { chars += p.length; });
      });
      // 한국어 음성은 1배속에서 1초에 7자 안팎을 읽는다.
      var min = Math.round(chars / 7 / 60);
      subEl.textContent = tracks.length + "개 구간 · 1배속으로 약 " + (min >= 60 ? Math.floor(min / 60) + "시간 " + (min % 60) + "분" : min + "분");
      var pdf = book && book.file;
      if (pdf) {
        var p = el("p", "hint book-pdf");
        var a = el("a", null, "PDF로 보기");
        a.href = pdf + (book.v ? "?v=" + encodeURIComponent(book.v) : "");
        a.target = "_blank";
        a.rel = "noopener";
        p.appendChild(a);
        p.appendChild(document.createTextNode(" · 그림·표·식은 PDF에서 보세요. 듣기용 글은 PDF에서 본문만 뽑은 것이라 식이 어색하게 읽힐 수 있습니다."));
        subEl.after(p);
      }

      tracks.forEach(function (t) {
        var li = el("li", "q book-track");
        li.id = "q-" + t.no;
        var det = el("details");
        var sum = el("summary");
        sum.appendChild(el("span", "q-no", String(t.no)));
        sum.appendChild(el("span", "track-title", t.title));
        det.appendChild(sum);
        t.paras.forEach(function (p) {
          if (/^## /.test(p)) det.appendChild(el("h4", null, p.slice(3)));
          else det.appendChild(el("p", null, p));
        });
        li.appendChild(det);
        list.appendChild(li);
      });

      EQ.quiz = {
        kind: "book",
        data: { title: title, format: "book" },
        items: tracks,
        subject: subject,
        subjectId: subjectId,
        setId: "book-ch" + ch,
        visibleItems: function () { return tracks; }
      };
      document.dispatchEvent(new CustomEvent("eq:quiz-ready"));
    })
    .catch(function (e) {
      fail(e.message);
    });
})();
