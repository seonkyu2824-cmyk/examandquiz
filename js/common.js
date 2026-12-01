// 과목 화면과 풀기 화면이 같이 쓰는 도구.
// 문항 글은 절대 innerHTML로 넣지 않는다. 모두 텍스트 노드로 만든다.
(function () {
  var EQ = (window.EQ = {});

  EQ.el = function (tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };

  EQ.param = function (name) {
    var v = new URLSearchParams(location.search).get(name);
    return v && /^[a-z0-9-]+$/.test(v) ? v : null;
  };

  EQ.findSubject = function (id) {
    var list = window.EXAM_SUBJECTS || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  };

  // 풀이 기록: 이 브라우저의 localStorage에만 둔다.
  EQ.storeKey = function (subjectId, setId) {
    return "eq:" + subjectId + ":" + setId;
  };
  EQ.load = function (key) {
    try {
      var v = localStorage.getItem(key);
      return v ? JSON.parse(v) : null;
    } catch (e) {
      return null;
    }
  };
  EQ.save = function (key, obj) {
    try {
      localStorage.setItem(key, JSON.stringify(obj));
    } catch (e) {}
  };

  // ---------- 수식 (KaTeX auto-render, quiz.html에서 defer로 불러옴) ----------
  // KaTeX가 아직 안 왔으면 DOMContentLoaded까지 미뤘다가 그린다(defer 스크립트는 그 전에 실행된다).
  // 끝내 못 불러오면 $…$ 글자가 그대로 남는다.
  var mathQueue = [];
  var domReady = document.readyState !== "loading";
  var MATH_OPTS = {
    delimiters: [
      { left: "$$", right: "$$", display: true },
      { left: "$", right: "$", display: false }
    ],
    throwOnError: false,
    ignoredTags: ["script", "noscript", "style", "textarea", "pre", "code", "option", "svg"]
  };
  function renderMath(node) {
    if (typeof window.renderMathInElement !== "function") return;
    try {
      window.renderMathInElement(node, MATH_OPTS);
    } catch (e) {}
  }
  EQ.math = function (node) {
    if (!node) return;
    if (domReady) renderMath(node);
    else mathQueue.push(node);
  };
  if (!domReady) {
    document.addEventListener("DOMContentLoaded", function () {
      domReady = true;
      mathQueue.splice(0).forEach(renderMath);
    });
  }

  var CIRCLED =["①", "②", "③", "④", "⑤", "⑥", "⑦", "⑧", "⑨", "⑩"];
  EQ.circled = function (n) {
    return CIRCLED[n - 1] || "(" + n + ")";
  };

  // ---------- 본문 글 렌더러 (문항형식.md "본문 글 규칙") ----------

  // 수식 자리. 글은 글자 그대로 넣고, $…$·$$…$$는 quiz.js가 다 그린 뒤 EQ.math로 KaTeX를 입힌다.
  function renderTextSegment(text, parent) {
    parent.appendChild(document.createTextNode(text));
  }
  function renderDisplayMath(line) {
    return null; // null이면 보통 줄로 처리한다.
  }

  // 그림 자리: ![설명](img/<과목 id>/<파일>). 지금은 쓰는 세트가 없다.
  // 붙일 때 figure 요소를 돌려주게 고친다. null이면 글자 그대로 보인다.
  function renderFigure(alt, src) {
    return null;
  }

  // **굵게**만 해석한다. 짝이 맞지 않으면 전부 글자 그대로.
  function renderInline(text, parent) {
    var parts = String(text).split("**");
    if (parts.length % 2 === 0) {
      renderTextSegment(String(text), parent);
      return;
    }
    for (var i = 0; i < parts.length; i++) {
      if (!parts[i]) continue;
      if (i % 2 === 1) {
        var b = document.createElement("strong");
        renderTextSegment(parts[i], b);
        parent.appendChild(b);
      } else {
        renderTextSegment(parts[i], parent);
      }
    }
  }
  EQ.renderInline = renderInline;

  function splitRow(line) {
    var s = line.trim();
    if (s.charAt(0) === "|") s = s.slice(1);
    if (s.slice(-1) === "|" && s.slice(-2) !== "\\|") s = s.slice(0, -1);
    var cells = [];
    var cur = "";
    for (var k = 0; k < s.length; k++) {
      var c = s.charAt(k);
      if (c === "\\" && s.charAt(k + 1) === "|") {
        cur += "|";
        k++;
      } else if (c === "|") {
        cells.push(cur.trim());
        cur = "";
      } else cur += c;
    }
    cells.push(cur.trim());
    return cells;
  }

  function isSeparator(cells) {
    return cells.every(function (c) {
      return /^:?-+:?$/.test(c);
    });
  }

  function renderTable(lines) {
    var rows = lines.map(splitRow);
    var wrap = EQ.el("div", "table-wrap");
    var table = EQ.el("table");
    var start = 0;
    if (rows.length > 1 && isSeparator(rows[1])) {
      var thead = EQ.el("thead");
      var htr = EQ.el("tr");
      rows[0].forEach(function (c) {
        var th = EQ.el("th");
        renderInline(c, th);
        htr.appendChild(th);
      });
      thead.appendChild(htr);
      table.appendChild(thead);
      start = 2;
    }
    var tbody = EQ.el("tbody");
    for (var r = start; r < rows.length; r++) {
      var tr = EQ.el("tr");
      rows[r].forEach(function (c) {
        var td = EQ.el("td");
        renderInline(c, td);
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);
    wrap.appendChild(table);
    return wrap;
  }

  // text를 해석해 target 아래에 블록들을 붙인다.
  EQ.renderRich = function (text, target) {
    var lines = String(text == null ? "" : text).replace(/\r\n?/g, "\n").split("\n");
    var i = 0;
    var para = null;
    while (i < lines.length) {
      var line = lines[i];
      if (/^\s*$/.test(line)) {
        para = null;
        i++;
        continue;
      }
      if (/^\s*\|/.test(line)) {
        var rows = [];
        while (i < lines.length && /^\s*\|/.test(lines[i])) rows.push(lines[i++]);
        target.appendChild(renderTable(rows));
        para = null;
        continue;
      }
      if (/^\s*- /.test(line)) {
        var ul = EQ.el("ul", "rich-list");
        while (i < lines.length && /^\s*- /.test(lines[i])) {
          var li = EQ.el("li");
          renderInline(lines[i].replace(/^\s*- /, ""), li);
          ul.appendChild(li);
          i++;
        }
        target.appendChild(ul);
        para = null;
        continue;
      }
      var fig = line.trim().match(/^!\[([^\]]*)\]\((img\/[^)\s]+)\)$/);
      var block = fig ? renderFigure(fig[1], fig[2]) : /^\s*\$\$/.test(line) ? renderDisplayMath(line) : null;
      if (block) {
        target.appendChild(block);
        para = null;
        i++;
        continue;
      }
      if (para) para.appendChild(document.createElement("br"));
      else {
        para = EQ.el("p");
        target.appendChild(para);
      }
      renderInline(line, para);
      i++;
    }
    return target;
  };
})();
