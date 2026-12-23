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
  // 기울임(2026-12-23): *영문 낱말* 꼴만 기울임으로 그린다. 앞뒤가 글자·숫자면(곱셈 a*b*c 등) 건드리지 않고,
  // 수식($)이 든 조각은 통째로 글자 그대로 둔다.
  var ITALIC = /(^|[^A-Za-z0-9*)\]])\*([A-Za-z](?:[A-Za-z0-9 ,.'’\/&-]*[A-Za-z0-9.])?)\*(?![A-Za-z0-9*(])/g;
  function renderTextSegment(text, parent) {
    if (text.indexOf("$") !== -1 || text.indexOf("*") === -1) {
      parent.appendChild(document.createTextNode(text));
      return;
    }
    var last = 0, m;
    ITALIC.lastIndex = 0;
    while ((m = ITALIC.exec(text))) {
      var start = m.index + m[1].length;
      if (start > last) parent.appendChild(document.createTextNode(text.slice(last, start)));
      var em = document.createElement("em");
      em.textContent = m[2];
      parent.appendChild(em);
      last = ITALIC.lastIndex;
    }
    if (last < text.length) parent.appendChild(document.createTextNode(text.slice(last)));
  }
  function renderDisplayMath(line) {
    return null; // null이면 보통 줄로 처리한다.
  }

  // 그림 자리: ![설명](img/<과목 id>/<파일>). 지금은 쓰는 세트가 없다.
  // 붙일 때 figure 요소를 돌려주게 고친다. null이면 글자 그대로 보인다.
  function renderFigure(alt, src) {
    return null;
  }

  // 인라인 코드 `…`와 **굵게**만 해석한다.
  // 백틱 짝이 맞지 않으면 백틱은 글자 그대로, ** 짝이 맞지 않으면 **도 글자 그대로.
  // 코드 안의 글자(**, $ 등)는 해석하지 않는다(수식도 <code>는 건너뛴다).
  function renderInline(text, parent) {
    text = String(text);
    var segs = text.split("`");
    if (segs.length % 2 === 0) segs = [text]; // 백틱 짝이 안 맞음
    // 코드 바깥 조각의 ** 개수가 짝수일 때만 굵게를 해석한다.
    var stars = 0;
    for (var s = 0; s < segs.length; s += 2) stars += segs[s].split("**").length - 1;
    var useBold = stars % 2 === 0;
    var bold = null; // 지금 열린 <strong>
    for (var i = 0; i < segs.length; i++) {
      var target = bold || parent;
      if (i % 2 === 1) {
        var code = document.createElement("code");
        code.className = "inline-code";
        code.textContent = segs[i];
        target.appendChild(code);
        continue;
      }
      var parts = useBold ? segs[i].split("**") : [segs[i]];
      for (var k = 0; k < parts.length; k++) {
        if (k > 0) {
          if (bold) {
            bold = null;
          } else {
            bold = document.createElement("strong");
            parent.appendChild(bold);
          }
        }
        if (parts[k]) renderTextSegment(parts[k], bold || parent);
      }
    }
  }
  EQ.renderInline = renderInline;

  // ``` 울타리 코드 블록. 안의 글자는 공백·줄바꿈까지 그대로, 아무것도 해석하지 않는다.
  function renderCodeBlock(lines, lang) {
    var pre = EQ.el("pre", "code-block");
    var code = EQ.el("code");
    if (lang) {
      pre.dataset.lang = lang;
      code.className = "language-" + lang;
    }
    code.textContent = lines.join("\n");
    pre.appendChild(code);
    return pre;
  }

  function splitRow(line) {
    var s = line.trim();
    if (s.charAt(0) === "|") s = s.slice(1);
    if (s.slice(-1) === "|" && s.slice(-2) !== "\\|") s = s.slice(0, -1);
    var cells = [];
    var cur = "";
    var inCode = false; // `…` 안의 |는 칸 나눔이 아니다
    for (var k = 0; k < s.length; k++) {
      var c = s.charAt(k);
      if (c === "`") {
        inCode = !inCode;
        cur += c;
      } else if (inCode) {
        cur += c;
      } else if (c === "\\" && s.charAt(k + 1) === "|") {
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
      var fence = line.match(/^\s*(`{3,})\s*([\w+#.-]*)\s*$/);
      if (fence) {
        // 닫는 울타리(같은 길이 이상의 백틱만 있는 줄)까지. 없으면 글 끝까지.
        var closeRe = new RegExp("^\\s*`{" + fence[1].length + ",}\\s*$");
        var body = [];
        i++;
        while (i < lines.length && !closeRe.test(lines[i])) body.push(lines[i++]);
        i++; // 닫는 줄 건너뜀
        target.appendChild(renderCodeBlock(body, fence[2]));
        para = null;
        continue;
      }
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
      // 인용(> 로 시작하는 줄의 묶음): 지문 상자. 안의 줄은 줄바꿈 그대로, 빈 인용 줄(>)은 문단 나눔.
      if (/^\s*>( |$)/.test(line)) {
        var bq = EQ.el("blockquote", "rich-quote");
        var qp = null;
        while (i < lines.length && /^\s*>( |$)/.test(lines[i])) {
          var ql = lines[i].replace(/^\s*> ?/, "");
          if (/^\s*$/.test(ql)) qp = null;
          else {
            if (qp) qp.appendChild(document.createElement("br"));
            else { qp = EQ.el("p"); bq.appendChild(qp); }
            renderInline(ql, qp);
          }
          i++;
        }
        target.appendChild(bq);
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
