// 듣기 모드: 문항 글을 소리 내어 읽을 문장으로 바꾼다.
// 수식($…$, $$…$$), 위·아래 첨자, 코드, 표, 마크다운 기호를 말로 풀어 쓴다.
// 브라우저와 Node(점검 스크립트) 양쪽에서 쓴다.
(function (root) {
  var SPEAK = {};

  var GREEK = {
    alpha: "알파", beta: "베타", gamma: "감마", Gamma: "감마", delta: "델타", Delta: "델타",
    epsilon: "엡실론", varepsilon: "엡실론", zeta: "제타", eta: "에타", theta: "세타", Theta: "세타",
    vartheta: "세타", kappa: "카파", lambda: "람다", Lambda: "람다", mu: "뮤", nu: "뉴", xi: "크사이",
    pi: "파이", Pi: "파이", rho: "로", sigma: "시그마", Sigma: "시그마", tau: "타우", phi: "파이",
    varphi: "파이", Phi: "파이", chi: "카이", psi: "프사이", Psi: "프사이", omega: "오메가", Omega: "오메가"
  };
  var CMD = {
    cdot: " 곱하기 ", times: " 곱하기 ", div: " 나누기 ", pm: " 플러스마이너스 ", mp: " 마이너스플러스 ",
    approx: " 약 ", simeq: " 약 ", sim: " 약 ", cong: " 약 ", equiv: " 는 ",
    le: " 이하 ", leq: " 이하 ", ge: " 이상 ", geq: " 이상 ", ll: " 보다 훨씬 작은 ", gg: " 보다 훨씬 큰 ",
    neq: " 같지 않음 ", ne: " 같지 않음 ", propto: " 에 비례 ",
    to: " 에서 ", rightarrow: " 에서 ", Rightarrow: ", 그러므로 ", longrightarrow: " 에서 ", leftarrow: " ",
    rightleftharpoons: " 평형 ", leftrightarrow: " 와 ",
    infty: " 무한대 ", partial: " 파셜 ", nabla: " 나블라 ", ell: " 엘 ", hbar: " 에이치바 ",
    ln: " 엘엔 ", log: " 로그 ", exp: " 익스포넨셜 ", sin: " 사인 ", cos: " 코사인 ", tan: " 탄젠트 ",
    max: " 최대 ", min: " 최소 ", lim: " 극한 ",
    sum: " 시그마 ", int: " 적분 ", oint: " 적분 ", prod: " 곱 ",
    ldots: " 등 ", cdots: " 등 ", dots: " 등 ", prime: " 프라임 ", degree: " 도 ",
    quad: " ", qquad: " ", left: "", right: "", big: "", Big: "", bigg: "", Bigg: "",
    displaystyle: "", textstyle: "", limits: "", nolimits: "",
    circ: " 표준 ", ominus: " 표준 ", minus: " 마이너스 ", therefore: ", 그러므로 ", because: ", 왜냐하면 ",
    percent: " 퍼센트 ", in: " 속하는 ", forall: " 모든 ", exists: " 존재 "
  };
  // 여러 글자 아래첨자는 글자마다 끊지 않고 뜻으로 읽는다.
  var SUBWORD = {
    sur: "주위", surr: "주위", sys: "계", tot: "전체", total: "전체", rev: "가역", irrev: "비가역",
    ex: "외부", ext: "외부", vap: "기화", fus: "융해", sub: "승화", trs: "전이", mix: "혼합",
    max: "최대", min: "최소", avg: "평균", eq: "평형", in: "입구", out: "출구", atm: "대기압", abs: "절대", gage: "게이지"
  };
  var TEXTCMD = { text: 1, mathrm: 1, textrm: 1, mathit: 1, textit: 1, mathbf: 1, textbf: 1, boldsymbol: 1, bm: 1, operatorname: 1, mathsf: 1, mathcal: 1, rm: 1, mbox: 1 };

  var SUP = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "-", "⁺": "+" };
  var SUB = { "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4", "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9", "₊": "+", "₋": "-" };
  var UNI = {
    "Δ": "델타 ", "δ": "델타 ", "μ": "뮤 ", "ρ": "로 ", "π": "파이 ", "θ": "세타 ", "λ": "람다 ", "σ": "시그마 ",
    "ν": "뉴 ", "ω": "오메가 ", "Ω": "오메가 ", "α": "알파 ", "β": "베타 ", "γ": "감마 ", "ε": "엡실론 ",
    "η": "에타 ", "τ": "타우 ", "φ": "파이 ", "Φ": "파이 ", "χ": "카이 ", "ψ": "프사이 ", "κ": "카파 ", "Σ": "시그마 ",
    "×": " 곱하기 ", "÷": " 나누기 ", "·": " ", "∙": " ", "−": " 마이너스 ", "–": " ", "—": ", ",
    "≈": " 약 ", "≃": " 약 ", "∼": " 약 ", "≤": " 이하 ", "≥": " 이상 ", "≠": " 같지 않음 ", "∝": " 에 비례 ",
    "≪": " 보다 훨씬 작은 ", "≫": " 보다 훨씬 큰 ", "∂": " 파셜 ", "√": " 루트 ", "∞": " 무한대 ", "±": " 플러스마이너스 ",
    "∫": " 적분 ", "∑": " 시그마 ", "…": ", ", "⇌": " 평형 ", "⇒": ", 그러므로 ", "∴": ", 그러므로 ",
    "→": ", ", "←": ", ", "↔": " 와 ", "「": "", "」": "", "『": "", "』": "", "“": "", "”": "", "‘": "", "’": "",
    "①": " 1번 ", "②": " 2번 ", "③": " 3번 ", "④": " 4번 ", "⑤": " 5번 ", "⑥": " 6번 ", "⑦": " 7번 ", "⑧": " 8번 ", "⑨": " 9번 ", "⑩": " 10번 ",
    "℃": " 도씨 ", "Å": " 옹스트롬 ", "ℎ": "h", "ℏ": " 에이치바 ", "Π": "파이 ", "υ": "입실론 ", "ν̄": "뉴 바 ",
    "˙": " 닷 ", "\u0307": " 닷 ", "\u20d7": " 벡터 ", "ˉ": " 바 ", "\u0304": " 바 ", "∘": " 표준 ", "∗": " 스타 ",
    "⋅": " ", "∇": " 델 ", "⟹": ", 그러므로 ", "⟶": " 에서 ", "⟺": ", 곧 ", "∣": " ", "‖": " ", "½": " 2분의 1 ",
    "≡": " ", "∮": " 적분 ", "′": " 프라임 ", "″": " 더블프라임 ", "✎": " ", "⊥": " 수직 ", "∥": " 평행 ", "✓": " ", "✗": " ", "•": " ", "▶": " ", "★": " "
  };

  // 거듭제곱 읽기. baseIsDigit이면 "10의 5승"처럼 읽는다.
  function power(exp, baseIsDigit) {
    var e = String(exp).replace(/\s+/g, "").replace(/−/g, "-");
    if (/^\\?circ$|^°$/.test(e)) return baseIsDigit ? " 도 " : " 표준 ";
    if (e === "*") return " 스타 ";
    if (e === "\\prime" || e === "'") return " 프라임 ";
    if (e === "+" || e === "-") return e === "+" ? " 플러스 " : " 마이너스 ";
    var m = e.match(/^([+-]?)(\d+(?:\.\d+)?)$/);
    if (m) {
      var neg = m[1] === "-" ? "마이너스 " : "";
      if (!neg && !baseIsDigit && m[2] === "2") return " 제곱 ";
      if (!neg && !baseIsDigit && m[2] === "3") return " 세제곱 ";
      return (baseIsDigit ? "의 " : " ") + neg + m[2] + "승 ";
    }
    return "의 " + e + " 승 ";
  }
  SPEAK.power = power;

  function lastChar(s) {
    var t = s.replace(/\s+$/, "");
    return t.charAt(t.length - 1);
  }

  // LaTeX 한 덩어리를 말로.
  function tex(s) {
    s = String(s);
    var i = 0;
    var out = "";
    function skip() {
      while (i < s.length && /\s/.test(s[i])) i++;
    }
    function arg() {
      skip();
      if (s[i] === "{") {
        var d = 1, j = i + 1;
        while (j < s.length && d) {
          if (s[j] === "\\") { j += 2; continue; }
          if (s[j] === "{") d++;
          else if (s[j] === "}") d--;
          j++;
        }
        var g = s.slice(i + 1, j - 1);
        i = j;
        return g;
      }
      if (s[i] === "\\") {
        var m = s.slice(i).match(/^\\([a-zA-Z]+|.)/);
        i += m[0].length;
        return m[0];
      }
      return s[i++] || "";
    }
    function optArg() {
      skip();
      if (s[i] !== "[") return null;
      var j = s.indexOf("]", i);
      if (j < 0) return null;
      var g = s.slice(i + 1, j);
      i = j + 1;
      return g;
    }
    while (i < s.length) {
      var c = s[i];
      if (c === "\\") {
        var m = s.slice(i).match(/^\\([a-zA-Z]+|.)/);
        i += m[0].length;
        var name = m[1];
        if (name === "frac" || name === "dfrac" || name === "tfrac" || name === "cfrac") {
          var a = arg(), b = arg();
          out += " " + tex(b) + " 분의 " + tex(a) + " ";
        } else if (name === "sqrt") {
          var n = optArg();
          var r = arg();
          out += (n ? " " + tex(n) + "제곱근 " : " 루트 ") + tex(r) + " ";
        } else if (TEXTCMD[name]) {
          out += " " + plain(arg()) + " ";
        } else if (name === "overline" || name === "bar") {
          out += " " + tex(arg()) + " 바 ";
        } else if (name === "hat") {
          out += " " + tex(arg()) + " 햇 ";
        } else if (name === "dot") {
          out += " " + tex(arg()) + " 닷 ";
        } else if (name === "vec") {
          out += " 벡터 " + tex(arg()) + " ";
        } else if (name === "left" || name === "right" || /^[bB]igg?[lr]?$/.test(name)) {
          skip();
          if (s[i] === "\\") arg();
          else i++;
          out += " ";
        } else if (name === "begin" || name === "end") {
          arg();
          out += " ";
        } else if (name === "ce") {
          out += " " + plain(arg()) + " ";
        } else if (name === "int" || name === "oint" || name === "sum" || name === "prod") {
          var lo = null, hi = null;
          for (var t = 0; t < 2; t++) {
            skip();
            if (s[i] === "_") { i++; lo = arg(); }
            else if (s[i] === "^") { i++; hi = arg(); }
          }
          var word = name === "sum" ? " 시그마" : name === "prod" ? " 곱" : " 적분";
          out += lo != null || hi != null ? word + ", " + (lo != null ? tex(lo) + " 부터 " : "") + (hi != null ? tex(hi) + " 까지, " : "") : word + " ";
        } else if (GREEK[name]) {
          out += " " + GREEK[name] + " ";
        } else if (CMD[name] != null) {
          out += CMD[name];
        } else if (name === "\\") {
          out += ", ";
        } else if (name === "%") {
          out += " 퍼센트 ";
        } else if (/^[,;:! ]$/.test(name)) {
          out += " ";
        } else if (/^[{}$&#_]$/.test(name)) {
          out += " ";
        } else if (/^[a-zA-Z]+$/.test(name)) {
          out += " " + name + " ";
        }
        continue;
      }
      if (c === "^") {
        i++;
        var digitBase = /[0-9)]/.test(lastChar(out)) && !/[a-zA-Z]\s*$/.test(out);
        var e = arg();
        var e2 = e.replace(/\\circ/g, "°").replace(/\\prime/g, "'").replace(/^\\text\{(.*)\}$/, "$1");
        if (/^[+-−]?\d+(\.\d+)?$|^°$|^\*$|^'$|^[+-]$/.test(e2.replace(/\s+/g, ""))) out += power(e2, digitBase);
        else out += "의 " + tex(e) + " 승 ";
        continue;
      }
      if (c === "_") {
        i++;
        var sb = arg();
        if (/^\\[a-zA-Z]+$/.test(sb) && TEXTCMD[sb.slice(1)]) sb = arg();
        var sw = sb.replace(/^\\(?:text|mathrm|rm)\s*\{(.*)\}$/, "$1").trim();
        if (/^[a-zA-Z]{2,}$/.test(sw)) out += " " + (SUBWORD[sw] || sw) + " ";
        else out += " " + tex(sb) + " ";
        continue;
      }
      if (c === "{" || c === "}") {
        i++;
        out += " ";
        continue;
      }
      i++;
      if (/[a-zA-Z]/.test(c)) out += c + " ";
      else if (c === "=") out += " 는 ";
      else if (c === "+") out += " 플러스 ";
      else if (c === "-") out += " 마이너스 ";
      else if (c === "/") out += " 나누기 ";
      else if (c === "<") out += " 보다 작은 ";
      else if (c === ">") out += " 보다 큰 ";
      else if (c === "'") out += " 프라임 ";
      else if (c === "!") out += " 팩토리얼 ";
      else if (c === "*") out += " 곱하기 ";
      else if (c === "(" || c === ")" || c === "[" || c === "]" || c === "|" || c === "&" || c === "~") out += " ";
      else if (c === ",") out += ", ";
      else if (c === ".") out += /\d/.test(s[i] || "") && /\d/.test(lastChar(out)) ? "." : ". ";
      else out += uni(c);
    }
    return out;
  }
  SPEAK.tex = tex;

  // 유니코드 글자 하나(또는 짧은 글)를 말로.
  function uni(t) {
    return String(t).replace(/[^\x00-\x7f]/g, function (ch) {
      return UNI[ch] != null ? UNI[ch] : ch;
    });
  }

  // 수식 바깥 글: 유니코드 위·아래 첨자, 기호, 마크다운 흔적을 정리한다.
  function plain(t) {
    t = String(t);
    t = t.replace(/(\S?)([⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+)/g, function (all, prev, sup) {
      var e = sup.replace(/./g, function (ch) { return SUP[ch]; });
      return prev + power(e, /[0-9)]/.test(prev));
    });
    t = t.replace(/[₀₁₂₃₄₅₆₇₈₉₊₋]+/g, function (sub) {
      return " " + sub.replace(/./g, function (ch) { return SUB[ch]; }) + " ";
    });
    t = t.replace(/(\d)\s*[°∘]\s*C\b/g, "$1도씨").replace(/(\d)\s*[°∘]/g, "$1도 ").replace(/°/g, " 표준 ");
    t = t.replace(/([A-Za-z])\*/g, "$1 스타 ").replace(/#(\d+)/g, "$1번 ").replace(/[{}]/g, " ");
    t = t.replace(/§\s?(\d+(?:\.\d+)?)/g, " $1절 ");
    t = t.replace(/([0-9A-Za-z])\s*~\s*([0-9A-Za-z])/g, "$1에서 $2");
    t = t.replace(/_{3,}/g, " 빈칸 ");
    t = t.replace(/(^|[\s("'])\+(?=\d)/g, "$1플러스 ").replace(/(^|[\s("'])-(?=\d)/g, "$1마이너스 ");
    t = t.replace(/\s>=\s/g, " 이상 ").replace(/\s<=\s/g, " 이하 ").replace(/\s\/\/\s/g, " 몫 ").replace(/\s\*\s/g, " 곱하기 ");
    t = t.replace(/\^/g, " 의 ").replace(/\s~\s/g, " ");
    t = t.replace(/\s\+\s/g, " 플러스 ").replace(/\s=\s/g, " 는 ");
    t = t.replace(/\s<\s/g, " 보다 작은 ").replace(/\s>\s/g, " 보다 큰 ");
    return uni(t);
  }
  SPEAK.plain = plain;

  // $…$, $$…$$가 섞인 글.
  function mathText(t) {
    t = String(t);
    var out = "";
    var re = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;
    var last = 0, m;
    while ((m = re.exec(t))) {
      out += plain(t.slice(last, m.index));
      if (m[1] != null) out += ". " + tex(m[1]) + ". ";
      else out += " " + tex(m[2]) + " ";
      last = re.lastIndex;
    }
    out += plain(t.slice(last));
    return out;
  }
  SPEAK.mathText = mathText;

  // 코드 한 줄을 말로. 출력 결과 문제를 귀로 따라갈 수 있을 만큼만 기호를 읽는다.
  function code(line) {
    var s = String(line);
    var out = "";
    var i = 0;
    var OPS = [
      ["**", " 거듭제곱 "], ["//", " 몫 "], ["==", " 같은지 "], ["!=", " 다른지 "], ["<=", " 이하 "], [">=", " 이상 "],
      ["+=", " 플러스이퀄 "], ["-=", " 마이너스이퀄 "], ["*=", " 곱하기이퀄 "], ["/=", " 나누기이퀄 "], ["->", " 화살표 "]
    ];
    while (i < s.length) {
      var hit = null;
      for (var k = 0; k < OPS.length; k++) if (s.substr(i, OPS[k][0].length) === OPS[k][0]) { hit = OPS[k]; break; }
      if (hit) { out += hit[1]; i += hit[0].length; continue; }
      var c = s[i++];
      if (c === "=") out += " 이퀄 ";
      else if (c === "+") out += " 플러스 ";
      else if (c === "-") out += /\d/.test(s[i] || "") && !/[\w)\]]\s*$/.test(s.slice(0, i - 1)) ? " 마이너스" : " 마이너스 ";
      else if (c === "*") out += " 곱하기 ";
      else if (c === "/") out += " 나누기 ";
      else if (c === "%") out += " 나머지 ";
      else if (c === "(") out += " 괄호 ";
      else if (c === ")") out += " 닫고 ";
      else if (c === "[") out += " 대괄호 ";
      else if (c === "]") out += " 닫고 ";
      else if (c === "{") out += " 중괄호 ";
      else if (c === "}") out += " 닫고 ";
      else if (c === "<") out += " 작다 ";
      else if (c === ">") out += " 크다 ";
      else if (c === ":") out += " 콜론 ";
      else if (c === ",") out += ", ";
      else if (c === "_") out += " 언더바 ";
      else if (c === "#") out += " 주석 ";
      else if (c === '"' || c === "'") out += " 따옴표 ";
      else if (c === "\\") out += " 백슬래시 ";
      else if (c === "&") out += " 앤드 ";
      else if (c === "|") out += " 또는 ";
      else if (c === "@") out += " 앳 ";
      else if (c === ".") out += /\d/.test(s[i] || "") && /\d/.test(s[i - 2] || "") ? "." : " 점 ";
      else out += c;
    }
    return out;
  }
  SPEAK.code = code;

  // 인라인 마크다운: `코드`, **굵게**
  function inline(t) {
    var segs = String(t).split("`");
    if (segs.length % 2 === 0) segs = [String(t)];
    return segs
      .map(function (seg, i) {
        return i % 2 ? " " + code(seg) + " " : mathText(seg.replace(/\*\*/g, ""));
      })
      .join("");
  }
  SPEAK.inline = inline;

  // 본문 글 규칙(마크다운 비슷한 글)을 문장 배열로.
  SPEAK.rich = function (text) {
    var lines = String(text == null ? "" : text).replace(/\r\n?/g, "\n").split("\n");
    var out = [];
    var i = 0;
    while (i < lines.length) {
      var line = lines[i];
      var fence = line.match(/^\s*(`{3,})\s*([\w+#.-]*)\s*$/);
      if (fence) {
        var closeRe = new RegExp("^\\s*`{" + fence[1].length + ",}\\s*$");
        var body = [];
        i++;
        while (i < lines.length && !closeRe.test(lines[i])) body.push(lines[i++]);
        i++;
        var codeLines = body.filter(function (l) { return l.trim(); });
        if (codeLines.length) {
          out.push(fence[2] ? "코드." : "다음과 같이 나온다.");
          codeLines.forEach(function (l) { out.push(code(l.trim()) + "."); });
          out.push("코드 끝.");
        }
        continue;
      }
      if (/^\s*$/.test(line)) { i++; continue; }
      if (/^\s*\|/.test(line)) {
        var cells = line.trim().replace(/^\||\|$/g, "").split("|").map(function (c) { return c.trim(); });
        if (!cells.every(function (c) { return /^:?-+:?$/.test(c); })) out.push(cells.map(inline).join(", ") + ".");
        i++;
        continue;
      }
      var fig = line.trim().match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
      if (fig) { out.push("그림: " + fig[1] + "."); i++; continue; }
      var bare = line.replace(/^\s*(?:- |\d+\.\s)/, "");
      if (/^\s*근거\s*:/.test(bare)) { i++; continue; } // 출처 줄은 듣기에는 소음이라 건너뛴다
      out.push(inline(dropRefs(bare)));
      i++;
    }
    return out.map(tidy).filter(Boolean);
  };

  // "(카드 S15)", "5주차 p.16" 같은 출처 표기를 뺀다.
  function dropRefs(t) {
    return String(t)
      .replace(/\s*\(카드[^)]*\)/g, "")
      .replace(/\s*(?:\d+주차\s*)?(?:개요\s*)?p\.\s?\d+(?:\s*~\s*\d+)?(?:,\s*p\.\s?\d+(?:\s*~\s*\d+)?)*/g, "");
  }
  SPEAK.dropRefs = dropRefs;

  function tidy(s) {
    return String(s)
      .replace(/\s+/g, " ")
      .replace(/\s+([,.?!:;)])/g, "$1")
      .replace(/([,.])(?:\s*[,.])+/g, "$1")
      .replace(/\(\s*\)/g, "")
      .replace(/^[\s,.]+/, "")
      .trim();
  }
  SPEAK.tidy = tidy;

  // 긴 글을 TTS가 끊기지 않을 크기로 자른다(크롬 계열은 긴 발화가 중간에 멈추기도 한다).
  SPEAK.chunks = function (text, max) {
    max = max || 160;
    var parts = String(text).split(/(?<=[.?!])\s+|\n+/);
    var out = [];
    parts.forEach(function (p) {
      p = p.trim();
      if (!p) return;
      while (p.length > max) {
        var cut = p.lastIndexOf(", ", max);
        if (cut < max / 3) cut = p.lastIndexOf(" ", max);
        if (cut < max / 3) cut = max;
        out.push(p.slice(0, cut + 1).trim());
        p = p.slice(cut + 1).trim();
      }
      if (p) out.push(p);
    });
    // 아주 짧은 조각은 앞 조각에 붙인다.
    var merged = [];
    out.forEach(function (p) {
      var prev = merged[merged.length - 1];
      if (prev && prev.length + p.length + 1 <= max && (p.length < 25 || prev.length < 25)) merged[merged.length - 1] = prev + " " + p;
      else merged.push(p);
    });
    return merged;
  };

  root.SPEAK = SPEAK;
  if (typeof module !== "undefined") module.exports = SPEAK;
})(typeof window !== "undefined" ? window : globalThis);
