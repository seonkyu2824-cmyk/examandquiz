"""교재 PDF에서 듣기용 본문을 뽑아 data/books/<과목>/chNN.json으로 저장한다.

교재 PDF는 HTML을 크롬으로 인쇄한 것이라 글자를 그대로 뽑을 수 있다. 다만
- 옆 여백 꼬리표(1026 강의 등), 그림 속 글자, 머리글은 작은 글씨라 뺀다.
- 줄바꿈이 낱자 단위로 일어나 띄어쓰기가 사라진다. 잘린 두 조각을 붙인 말이
  교재 전체에 나오면 붙이고, 아니면 띄운다.

쓰는 법: python3 tools/extract_book_text.py   (data/textbooks.js의 모든 교재)
필요: pip install pymupdf
"""
import json
import os
import re
import sys
import unicodedata

import pymupdf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# 글씨 크기 기준은 교재마다 본문 크기(가장 많이 쓴 크기)에 대한 비율로 정한다.
MIN_RATIO = 0.88      # 이보다 작은 글씨(여백 꼬리표·그림 글자·머리글)는 뺀다
HEAD_RATIO = 1.23     # 이보다 큰 글씨는 제목
SECTION_RATIO = 1.8   # 이보다 큰 제목에서 듣기 구간(트랙)을 나눈다
MIN_SIZE = HEAD_SIZE = SECTION_SIZE = 0


def books():
    src = open(os.path.join(ROOT, "data", "textbooks.js"), encoding="utf-8").read()
    for m in re.finditer(r'subject:\s*"([^"]+)",\s*chapter:\s*(\d+),\s*title:\s*"([^"]+)",\s*file:\s*"([^"]+)"', src):
        yield {"subject": m.group(1), "chapter": int(m.group(2)), "title": m.group(3), "file": m.group(4)}


def norm(t):
    # 수학용 기울임 글자(𝑈, 𝜌 …)를 보통 글자로. 위·아래 첨자 숫자는 그대로 둔다.
    out = []
    for ch in t:
        if 0x1D400 <= ord(ch) <= 0x1D7FF:
            out.append(unicodedata.normalize("NFKC", ch))
        elif ch in "⁡⁢⁣​­":
            continue
        else:
            out.append(ch)
    return "".join(out)


def page_lines(page):
    """본문 줄들: [글, 크기, 왼쪽, 오른쪽, 위, 아래]
    띄어쓰기는 글자 사이 실제 간격으로 다시 넣는다(글꼴이 공백 글자를 담지 않는다).
    줄에서 가장 큰 글씨가 MIN_SIZE보다 작은 줄은 뺀다. 본문 줄 안의 작은 글자(아래첨자)는 살린다."""
    lines = []
    for b in page.get_text("rawdict")["blocks"]:
        if b["type"] != 0:
            continue
        for l in b["lines"]:
            chars = [(c["c"], sp["size"], c["bbox"]) for sp in l["spans"] for c in sp["chars"]]
            if not chars:
                continue
            size = max(c[1] for c in chars if c[0].strip()) if any(c[0].strip() for c in chars) else 0
            if size < MIN_SIZE:
                continue
            out = ""
            prev = None
            for ch, sz, bb in chars:
                if prev is not None and ch != " " and not out.endswith(" "):
                    if bb[0] - prev[2] > 0.18 * max(sz, prev[3]):
                        out += " "
                out += ch
                prev = (bb[0], bb[1], bb[2], sz)
            text = norm(out).strip()
            if not text:
                continue
            x0, y0, x1, y1 = l["bbox"]
            lines.append([re.sub(r"\s+", " ", text), size, x0, x1, y0, y1])
    return lines


HANGUL = re.compile(r"[가-힣]")


def build_vocab(all_text):
    prefixes = set()
    for tok in re.findall(r"[가-힣]+", all_text):
        for k in range(2, min(len(tok), 8) + 1):
            prefixes.add(tok[:k])
    return prefixes


def join(prev, nxt, vocab):
    """잘린 줄 두 개를 붙인다."""
    if not prev:
        return nxt
    a, b = prev[-1], nxt[0]
    if HANGUL.match(a) and HANGUL.match(b):
        tail = re.search(r"[가-힣]+$", prev).group(0)
        head = re.match(r"[가-힣]+", nxt).group(0)
        # 앞 조각 끝 + 뒤 조각 머리를 붙인 말이 교재 어딘가에 나오면 한 낱말이다.
        if (tail + head)[:8] in vocab:
            return prev + nxt
        return prev + " " + nxt
    if a == "-" and re.match(r"[a-z]", b):
        return prev + nxt
    return prev + " " + nxt


def body_size(doc):
    c = {}
    for p in doc:
        for b in p.get_text("dict")["blocks"]:
            if b["type"] != 0:
                continue
            for l in b["lines"]:
                for sp in l["spans"]:
                    k = round(sp["size"], 1)
                    c[k] = c.get(k, 0) + len(sp["text"])
    return max(c, key=c.get) if c else 11.0


def clean(p):
    p = re.sub(r"\s*\[[^\[\]]*\d+s\]", "", p)            # [3905~3927s]
    p = re.sub(r"\s*\[(?:출처|필기)[^\[\]]*\]", "", p)      # [출처: …], [필기 …]
    return re.sub(r"\s+", " ", p).strip()


def extract(path):
    global MIN_SIZE, HEAD_SIZE, SECTION_SIZE
    doc = pymupdf.open(path)
    body = body_size(doc)
    MIN_SIZE, HEAD_SIZE, SECTION_SIZE = body * MIN_RATIO, body * HEAD_RATIO, body * SECTION_RATIO
    pages = [page_lines(p) for p in doc]
    rights = sorted(l[3] for pl in pages for l in pl if l[1] < HEAD_SIZE and len(l[0]) > 30)
    right = rights[int(len(rights) * 0.9)] if rights else 560
    vocab = build_vocab(" ".join(l[0] for pl in pages for l in pl))

    tracks = []  # [{title, paras}]
    cur = {"title": "시작", "paras": []}
    para = ""
    prev_line = None

    def flush():
        nonlocal para
        p = clean(para)
        no_hangul = not HANGUL.search(p)
        broken = no_hangul and (len(p) < 6 or p.count("(") != p.count(")") or p.startswith("="))
        if p and not broken and not re.fullmatch(r"[\d\s.·§()-]*", p):
            cur["paras"].append(p)
        para = ""

    for pl in pages:
        # 같은 왼쪽 여백에서 시작하는 줄들(같은 상자)의 오른쪽 끝. 좁은 상자 안의 줄도 끝까지 찼는지 알 수 있게.
        edge = {}
        for l in pl:
            k = round(l[2] / 4)
            edge[k] = max(edge.get(k, 0), l[3])
        for text, size, x0, x1, y0, y1 in pl:
            box_right = min(right, edge.get(round(x0 / 4), right))
            if re.fullmatch(r"\d{4}-\d{2}-\d{2}|C H A P T E R|\d{1,3}", text):
                continue
            if size >= HEAD_SIZE:
                flush()
                if size >= SECTION_SIZE and prev_line and prev_line[1] >= SECTION_SIZE and not cur["paras"]:
                    cur["title"] = join(cur["title"], text, vocab)  # 두 줄로 나뉜 절 제목
                elif size >= SECTION_SIZE:
                    if cur["paras"] or cur["title"] != "시작":
                        tracks.append(cur)
                    cur = {"title": text, "paras": []}
                elif cur["paras"] and cur["paras"][-1].startswith("## ") and prev_line and prev_line[1] >= HEAD_SIZE:
                    cur["paras"][-1] += " " + text  # 두 줄로 나뉜 제목
                else:
                    cur["paras"].append("## " + text)
                prev_line = (text, size, x1)
                continue
            # 긴 제목이 두 줄로 나뉜 경우(트랙 제목)
            if prev_line and prev_line[1] >= SECTION_SIZE and not cur["paras"] and not para and size >= SECTION_SIZE:
                cur["title"] += " " + text
                continue
            if re.fullmatch(r"§\s*\d+", text):
                flush()
                cur["paras"].append("## " + text.replace(" ", ""))
                prev_line = (text, size, x1)
                continue
            if para:
                para = join(para, text, vocab)
            else:
                para = text
            # 오른쪽 끝까지 차지 않은 줄은 문단(또는 식) 끝이다.
            if x1 < box_right - 25 or re.search(r"[.?!”)]$", text) and x1 < box_right - 12:
                flush()
            prev_line = (text, size, x1)
        # 쪽이 바뀌어도 문단은 이어질 수 있다.
    flush()
    tracks.append(cur)
    # 빈 트랙과 제목만 있는 트랙을 정리한다.
    out = []
    for t in tracks:
        t["title"] = re.sub(r"\s+", " ", t["title"]).strip()
        if any(not p.startswith("## ") for p in t["paras"]):
            out.append(t)
        elif out:
            out[-1]["paras"] += t["paras"]
    return out


def main():
    total = 0
    for b in books():
        src = os.path.join(ROOT, b["file"])
        if not os.path.exists(src):
            print("없음:", src, file=sys.stderr)
            continue
        tracks = extract(src)
        dst_dir = os.path.join(ROOT, "data", "books", b["subject"])
        os.makedirs(dst_dir, exist_ok=True)
        dst = os.path.join(dst_dir, "ch%02d.json" % b["chapter"])
        chars = sum(len(p) for t in tracks for p in t["paras"])
        total += chars
        json.dump({"subject": b["subject"], "chapter": b["chapter"], "title": b["title"], "tracks": tracks},
                  open(dst, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
        print("%-34s 트랙 %3d  글자 %7d" % (dst.replace(ROOT + "/", ""), len(tracks), chars))
    print("합계 글자", total)


if __name__ == "__main__":
    main()
