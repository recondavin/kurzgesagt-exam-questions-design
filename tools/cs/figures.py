# What a part leans on that is printed outside its own box (so the spotlight would dim it), so the desk can keep
# it in sight (the user's list "for ALL questions": "keep relevant diagrams visible: highlight referenced
# figures/tables instead of blacking them out", and "use the dark areas for diagrams"). build_cs.py writes them on
# the part as `refs`: [{label, page, img, box: [left, top, width, height] in % of the page, ar: width over height}].
#   blocks(pdf, pages)    what is printed on the question's pages:
#                         figures: each "Figure N" caption (words that are only "Figure N", maybe with a note in
#                           brackets) and the picture over it or beside its foot: the images, or else the drawing
#                           (rects, curves, lines and the words among them);
#                         code: runs of lines set in Courier (two lines or more);
#                         pictures: the other images (no caption), stacked ones joined.
#   refs_for(...)         a part's refs:
#                         - the figures it names ("Figure 3", "Figures 4 and 5"); for "the figures above" ("the
#                           three figures above") every figure before it;
#                         - a part with no figure of its own, on the page of a figure the question's opening names,
#                           gets that figure (it's lit where it is, so it costs no room);
#                         - a part that points back at code ("the code", "the program", "line 16", "values[2:4]",
#                           "the above"...) gets the nearest code printed before it in its group (or in a group it
#                           points at: "based on the code in part (b)"), the one holding line 16 when it names a
#                           line; one that points at a picture ("the diagram", "the image", "above") gets the
#                           nearest picture before it.
# A block the part's own box already holds (it's in the spotlight) is left out, and so is Section C (Question 16):
# its program is on the computer, not the paper.
#   python3 tools/cs/figures.py <dir with the papers' PDFs>    reports every part's refs
import glob, json, os, re, sys

import pdfplumber

HERE = os.path.dirname(os.path.abspath(__file__))


def lines_of(page):
    ws = sorted(page.extract_words(extra_attrs=['size']), key=lambda w: (round(w['top']), w['x0']))
    out = []
    for w in ws:
        if out and abs(out[-1]['top'] - w['top']) < 2.5:
            out[-1]['words'].append(w)
        else:
            out.append({'top': w['top'], 'words': [w]})
    for ln in out:
        ln['x0'] = min(w['x0'] for w in ln['words'])
        ln['x1'] = max(w['x1'] for w in ln['words'])
        ln['bottom'] = max(w['bottom'] for w in ln['words'])
    return out


def tokens(words):
    """A line's words, with the pieces a PDF splits a word into ("Figu" "re") joined up again."""
    out = []
    for w in sorted(words, key=lambda w: w['x0']):
        if out and -1 < w['x0'] - out[-1]['x1'] < 1.5:
            out[-1] = dict(out[-1], text=out[-1]['text'] + w['text'], x1=w['x1'], bottom=max(out[-1]['bottom'], w['bottom']))
        else:
            out.append(dict(w))
    return out


def captions(page):
    """Each "Figure N" caption: a run of words that is only "Figure N", perhaps with a note in brackets after it
    ("Figure 1 (start state)"). Two can share a line, side by side."""
    out = []
    for ln in lines_of(page):
        ws = tokens(ln['words'])
        i = 0
        while i < len(ws) - 1:
            m = re.match(r'^(\d+)[.:]?$', ws[i + 1]['text'])
            if ws[i]['text'] == 'Figure' and m:
                j = i + 2
                if j < len(ws) and ws[j]['text'].startswith('(') and ws[j]['x0'] - ws[i + 1]['x1'] < 12:
                    while j < len(ws) and not ws[j]['text'].endswith(')'):
                        j += 1
                    j = min(j + 1, len(ws))
                last = ws[j - 1]
                before = ws[i - 1] if i else None
                after = ws[j] if j < len(ws) else None
                alone = (not before or ws[i]['x0'] - before['x1'] > 30) and (not after or after['x0'] - last['x1'] > 30)
                if alone:
                    out.append({'n': int(m.group(1)), 'x0': ws[i]['x0'], 'x1': last['x1'], 'top': ws[i]['top'], 'bottom': max(w['bottom'] for w in ws[i:j])})
                i = j
            else:
                i += 1
    return out


def clusters(page):
    """The drawn things on a page (images, rects, lines, curves) grouped where they touch (within 6 pt). Full-width
    rules and answer boxes (rects and lines across most of the page), and answer lines set as thin images, are left
    out; a wide box with ten words or more in it is kept: that is a figure's frame (an answer box holds a label or
    two at most)."""
    W, H = float(page.width), float(page.height)
    words = page.extract_words()

    def full(o):
        return sum(1 for w in words if w['x0'] >= o['x0'] and w['x1'] <= o['x1'] and w['top'] >= o['top'] and w['bottom'] <= o['bottom']) >= 10
    objs = []
    for o in page.rects + page.lines + page.curves:
        w, h = o['x1'] - o['x0'], o['bottom'] - o['top']
        if h < 0.6 * H and (w < 0.7 * W or (w < 0.9 * W and h >= 20 and full(o))):
            objs.append([o['x0'], o['top'], o['x1'], o['bottom'], 0])
    for o in page.images:
        if o['bottom'] - o['top'] >= 25 and o['x1'] - o['x0'] >= 40:
            objs.append([o['x0'], o['top'], o['x1'], o['bottom'], 1])
    parent = list(range(len(objs)))

    def root(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i
    order = sorted(range(len(objs)), key=lambda i: objs[i][1])
    for x, i in enumerate(order):
        a = objs[i]
        for j in order[x + 1:]:
            b = objs[j]
            if b[1] > a[3] + 6:
                break
            if b[0] <= a[2] + 6 and b[2] >= a[0] - 6:
                parent[root(i)] = root(j)
    groups = {}  # [x0, top, x1, bottom, how many things, how many of them images]
    for i, o in enumerate(objs):
        g = groups.setdefault(root(i), [o[0], o[1], o[2], o[3], 0, 0])
        groups[root(i)] = [min(g[0], o[0]), min(g[1], o[1]), max(g[2], o[2]), max(g[3], o[3]), g[4] + 1, g[5] + o[4]]
    return [g for g in groups.values() if g[2] - g[0] >= 30 and g[3] - g[1] >= 30]


def segments(page):
    """Runs of words on a line, split where the gap is over 15 pt (a label beside a paragraph is its own run)."""
    out = []
    for ln in lines_of(page):
        for w in tokens(ln['words']):
            if out and out[-1]['top'] == ln['top'] and w['x0'] - out[-1]['x1'] <= 15:
                out[-1].update(x1=w['x1'], bottom=max(out[-1]['bottom'], w['bottom']), text=out[-1]['text'] + ' ' + w['text'])
            else:
                out.append({'top': ln['top'], 'x0': w['x0'], 'x1': w['x1'], 'bottom': w['bottom'], 'text': w['text'], 'wtop': w['top']})
    return out


def gap(a, b):
    """The distance between two boxes [x0, top, x1, bottom] (0 when they overlap)."""
    dx = max(0, a[0] - b[2], b[0] - a[2])
    dy = max(0, a[1] - b[3], b[1] - a[3])
    return (dx * dx + dy * dy) ** 0.5


def tidy(page, box, segs, keep=()):
    """Take in the labels round a picture, then trim any line of text the edge cuts through."""
    x0, top, x1, bottom = box
    grew = True
    while grew:
        grew = False
        for sg in segs:
            if sg in keep:
                continue
            if sg['x0'] >= x0 - 30 and sg['x1'] <= x1 + 30 and sg['top'] >= top - 14 and sg['bottom'] <= bottom + 14 and \
                    not (sg['x0'] >= x0 and sg['x1'] <= x1 and sg['top'] >= top and sg['bottom'] <= bottom):
                x0, top, x1, bottom = min(x0, sg['x0']), min(top, sg['top']), max(x1, sg['x1']), max(bottom, sg['bottom'])
                grew = True
    x0, top, x1, bottom = x0 - 4, top - 4, x1 + 4, bottom + 4
    for sg in segs:
        if sg['x1'] > x0 and sg['x0'] < x1:
            if sg['top'] < top < sg['bottom']:
                top = sg['bottom'] + 0.5
            if sg['top'] < bottom < sg['bottom']:
                bottom = sg['top'] - 0.5
    return [max(0, x0), max(0, top), min(page.width, x1), min(page.height, bottom)]


def picture_over(page, cap, groups=None, segs=None):
    """The drawing nearest the caption (above it, beside it or under it, within 45 pt), with its labels and the
    caption itself."""
    groups = clusters(page) if groups is None else groups
    segs = segments(page) if segs is None else segs
    cb = [cap['x0'], cap['top'], cap['x1'], cap['bottom']]
    near = sorted((gap(cb, g), -(g[3] <= cb[1] + 4), g) for g in groups)
    near = [n for n in near if n[0] <= 45]
    if not near:
        return None
    g = near[0][2]
    box = tidy(page, [g[0], g[1], g[2], g[3]], segs)
    box = [min(box[0], cb[0] - 4), min(box[1], cb[1] - 4), max(box[2], cb[2] + 4), max(box[3], cb[3] + 4)]
    return box if box[3] - box[1] >= 30 else None


def pct(page, box):
    W, H = float(page.width), float(page.height)
    return [round(box[0] / W * 100, 3), round(box[1] / H * 100, 3), round((box[2] - box[0]) / W * 100, 3), round((box[3] - box[1]) / H * 100, 3)]


def block(kind, pg, page, box, **kw):
    return dict(kind=kind, page=pg, pt=box, box=pct(page, box), ar=round((box[2] - box[0]) / (box[3] - box[1]), 3), **kw)


MONO = ('Courier', 'Mono', 'Consolas')


def code_runs(page):
    """Lines set mostly in Courier, joined into runs where they follow on (a gap under two lines' height): two lines
    or more, or one long line ("16 if ((not test_eircode[1]..."). Each with the line numbers in its gutter."""
    rows = []
    for ch in sorted(page.chars, key=lambda c: (round(c['top']), c['x0'])):
        if ch['text'].isspace():
            continue
        if rows and abs(rows[-1]['top'] - ch['top']) < 2.5:
            rows[-1]['chars'].append(ch)
        else:
            rows.append({'top': ch['top'], 'chars': [ch]})
    lines = []
    for r in rows:
        mono = [c for c in r['chars'] if any(m in c['fontname'] for m in MONO)]
        if mono and len(mono) >= 0.7 * len(r['chars']):
            lead = re.match(r'\d+', ''.join(c['text'] for c in sorted(r['chars'], key=lambda c: c['x0'])))
            lines.append([min(c['x0'] for c in mono), min(c['top'] for c in mono), max(c['x1'] for c in mono), max(c['bottom'] for c in mono), len(mono), int(lead.group(0)) if lead else None])
    runs = []
    for ln in lines:
        h = ln[3] - ln[1]
        if runs and ln[1] - runs[-1]['box'][3] < 2 * h:
            b = runs[-1]['box']
            runs[-1]['box'] = [min(b[0], ln[0]), b[1], max(b[2], ln[2]), ln[3]]
            runs[-1]['n'] += 1
            runs[-1]['chars'] += ln[4]
            runs[-1]['nums'].append(ln[5])
        else:
            runs.append({'box': ln[:4], 'n': 1, 'chars': ln[4], 'nums': [ln[5]]})
    out = []
    for r in runs:
        b = r['box']
        # a table set in Courier (a truth table, a trace table) has rules across it between its rows: not code
        rules = [o for o in page.rects + page.lines if o['bottom'] - o['top'] <= 1.5 and o['x1'] - o['x0'] >= 40 and
                 o['x0'] >= b[0] - 30 and o['x1'] <= b[2] + 30 and b[1] - 4 <= o['top'] <= b[3] + 4]
        if (r['n'] >= 2 and r['chars'] >= 25 or r['chars'] >= 40) and len(rules) < 3:
            out.append(([b[0] - 6, b[1] - 5, b[2] + 6, b[3] + 5], [n for n in r['nums'] if n is not None]))
    return out


def loose_pictures(page, groups, segs, taken):
    """The drawings with an image in them that no caption claimed (a photo, a state diagram set as a picture)."""
    out = []
    for g in groups:
        if not g[5]:
            continue  # no image in it: a table, a grid or an answer box
        if any(g[0] >= t[0] - 2 and g[2] <= t[2] + 2 and g[1] >= t[1] - 2 and g[3] <= t[3] + 2 for t in taken):
            continue
        out.append(tidy(page, g[:4], segs))
    return out


def drawing_kind(page, g, words):
    """A drawing with no caption (Maths): 'The graph' (a grid of rules both ways), 'The table' (rules across it and
    words in its rows) or 'The diagram'."""
    x0, top, x1, bottom = g[:4]
    inside = [o for o in page.rects + page.lines if o['x0'] >= x0 - 2 and o['x1'] <= x1 + 2 and o['top'] >= top - 2 and o['bottom'] <= bottom + 2]
    across = [o for o in inside if o['bottom'] - o['top'] <= 1.5 and o['x1'] - o['x0'] >= 0.5 * (x1 - x0)]
    down = [o for o in inside if o['x1'] - o['x0'] <= 1.5 and o['bottom'] - o['top'] >= 0.5 * (bottom - top)]
    n = sum(1 for w in words if w['x0'] >= x0 and w['x1'] <= x1 and w['top'] >= top and w['bottom'] <= bottom)
    if len(across) >= 8 and len(down) >= 8:
        return 'The graph'
    if len(across) >= 2 and len(down) >= 2 and n >= 6:
        return 'The table'
    return 'The diagram'


def answer_space(page, box):
    """A sheet of graph paper or a table to fill in (Maths prints its answer spaces as drawings): little ink, but
    four lines or more right across it one way (a diagram has two or three at most: a rectangle's sides), or a fine
    grid, lines both ways all over it."""
    import numpy as np
    try:
        im = page.crop((max(0, box[0]), max(0, box[1]), min(page.width, box[2]), min(page.height, box[3]))).to_image(resolution=72).original.convert('L')
    except Exception:
        return False
    px = np.asarray(im)
    if not px.size:
        return False
    a, ink = px < 245, (px < 200).mean()  # lines (light grey ones too), and ink (a shaded heading isn't)

    def lines(full):
        # thin runs of rows (or columns) covered right across: a ruled line; a shaded shape is one thick run
        n, run = 0, 0
        for f in list(full) + [False]:
            if f:
                run += 1
            else:
                n += 1 if 0 < run <= 3 else 0
                run = 0
        return n
    rows, cols = lines(a.mean(1) >= 0.6), lines(a.mean(0) >= 0.6)
    # a fine grid is dark all over at this size, but not as dark as a photo
    return (ink < 0.3 and (rows >= 4 or cols >= 4)) or (ink < 0.6 and rows >= 8 and cols >= 8)


def blocks(pdf, pages, top=0, drawings=False):
    """Everything printed on the question's pages; on its first page only what is below `top` (% of the page, where
    the question starts), so the end of the question before it is left out. drawings (Maths): also the drawings with
    no caption and no image in them, of eight strokes or more and at least 60 by 40 pt (an answer box is three or
    four), and none of the answer spaces (graph paper, a blank table: answer_space)."""
    out = []
    for pg in pages:
        if pg < 1 or pg > len(pdf.pages):
            continue
        page = pdf.pages[pg - 1]
        taken, groups, segs = [], clusters(page), segments(page)
        for cap in captions(page):
            box = picture_over(page, cap, groups, segs)
            if box and not any(f.get('n') == cap['n'] for f in out):
                out.append(block('figure', pg, page, box, n=cap['n'], label='Figure %d' % cap['n']))
                taken.append(box)
        for box, nums in code_runs(page):
            out.append(block('code', pg, page, box, label='The code', lines=nums))
        for box in loose_pictures(page, groups, segs, taken):
            if not (drawings and answer_space(page, box)):
                out.append(block('picture', pg, page, box, label='The picture'))
        if drawings:
            words = page.extract_words()
            for g in groups:
                if g[5] or g[4] < 8 or g[2] - g[0] < 60 or g[3] - g[1] < 40:
                    continue
                if any(g[0] >= t[0] - 2 and g[2] <= t[2] + 2 and g[1] >= t[1] - 2 and g[3] <= t[3] + 2 for t in taken):
                    continue
                box = tidy(page, g[:4], segs)
                if not answer_space(page, box):
                    out.append(block('drawing', pg, page, box, label=drawing_kind(page, g, words)))
    if drawings:
        out = joined(pdf, out)
    return [b for b in out if b['page'] != pages[0] or b['box'][1] + b['box'][3] / 2 > top]


def joined(pdf, blks):
    """Maths: pictures side by side on a line (a cone, an arrow, the cone cut down) are one diagram."""
    out = []
    for b in sorted(blks, key=lambda b: (b['page'], b['pt'][0])):
        last = next((o for o in reversed(out) if o['page'] == b['page'] and o['kind'] in ('drawing', 'picture') and b['kind'] in ('drawing', 'picture')
                     and b['pt'][0] - o['pt'][2] < 80 and min(o['pt'][3], b['pt'][3]) - max(o['pt'][1], b['pt'][1]) > 0.5 * min(o['pt'][3] - o['pt'][1], b['pt'][3] - b['pt'][1])), None)
        if last:
            page = pdf.pages[b['page'] - 1]
            box = [min(last['pt'][0], b['pt'][0]), min(last['pt'][1], b['pt'][1]), max(last['pt'][2], b['pt'][2]), max(last['pt'][3], b['pt'][3])]
            out[out.index(last)] = block('drawing' if 'drawing' in (last['kind'], b['kind']) else 'picture', b['page'], page, box, label='The diagram')
        else:
            out.append(b)
    return out


def numbers(text):
    """The figure numbers a text names: "Figure 3", "Figures 4 and 5", "Figures 1, 2 and 3"."""
    ns = []
    for m in re.finditer(r'\bFigures?\s+((?:\d+\s*(?:,|and|&|or)?\s*)+)', text or ''):
        ns += [int(x) for x in re.findall(r'\d+', m.group(1))]
    return ns


def overlap(b, page, box):
    """How much of block b lies in the part's box (0 to 1)."""
    if b['page'] != page:
        return 0
    l, t, w, h = b['box']
    L, T, W, H = box
    ix = max(0, min(l + w, L + W) - max(l, L))
    iy = max(0, min(t + h, T + H) - max(t, T))
    return ix * iy / (w * h)


def before(b, page, box):
    """Block b is printed before the part starts."""
    return (b['page'], b['box'][1] + b['box'][3] / 2) < (page, box[1] + 1)


ABOVE = re.compile(r'\b(figures|diagrams)\s+(above|below)\b|\bthe (two|three|four) figures\b', re.I)
CODE = re.compile(r'\b(code|program|function|algorithm|procedure|statement|loop|variable|index|expression)\b|\bline \d+|\bthe (list|array|element|string|output)\b|\w\[[\d:]+\]|\bthe above\b|\babove (code|program|algorithm)\b', re.I)
PICTURE = re.compile(r'\bthe (diagram|image|picture|flowchart|map|graph|chart|machine)\b|\b(shown|diagram|image) above\b|\bthe above\b', re.I)


def letter(label):
    m = re.match(r'\(([a-z])\)', label or '')
    return m.group(1) if m else None


def refs_for(q, k, boxes, blks):
    """boxes: every part's {'page', 'box'} (build_maths.boxes), blks: blocks() of the question's own pages."""
    text = q['parts'][k].get('q', '') or ''
    page, box = boxes[k]['page'], boxes[k]['box']
    if q.get('q') == 16:
        return []
    # code and pictures come from this part's own group ((b)(iii) looks back over (b), (b)(i) and (b)(ii)), and from
    # a group the part or its group's opening points at ("The following questions are based on the code in part (b)")
    a = letter(q['parts'][k]['l'])
    g = next((j for j, p in enumerate(q['parts']) if a and letter(p['l']) == a), 0)
    spans = [(boxes[g]['page'], boxes[g]['box'][1])]
    for other in set(re.findall(r'\bparts? \(([a-z])\)', text + ' ' + (q['parts'][g].get('q', '') or ''))):
        j = next((j for j, p in enumerate(q['parts']) if letter(p['l']) == other), None)
        if j is not None and j < g:
            spans.append((boxes[j]['page'], boxes[j]['box'][1]))
    start = min(spans)

    def in_group(b):
        return before(b, page, box) and not before(b, start[0], [0, start[1] - 1, 0, 0])
    line_no = [int(n) for n in re.findall(r'\blines? (\d+)', text)]
    figs = [b for b in blks if b['kind'] == 'figure']
    want = []
    for n in numbers(text):
        want += [f for f in figs if f['n'] == n]
    if ABOVE.search(text):
        want += [f for f in figs if before(f, page, box)]
    if not numbers(text):
        want += [f for f in figs if f['n'] in numbers(q.get('stem', '')) and f['page'] == page]
    for kind, rx in (('code', CODE), ('picture', PICTURE)):
        if rx.search(text) and not any(b['kind'] == kind and overlap(b, page, box) > 0.5 for b in blks):
            near = sorted((b for b in blks if b['kind'] == kind and in_group(b)), key=lambda b: (b['page'], b['box'][1]))
            named = [b for b in near if line_no and set(line_no) & set(b.get('lines') or [])]
            want += (named or near)[-1:]
    out = []
    for b in want:
        if overlap(b, page, box) < 0.85 and b not in out:
            out.append(b)
    return out


# Only words that point at a picture. Not "the table" or "the graph": on the Maths papers those are nearly always the
# part's own answer space (a blank table, graph paper), and a blank grid shown again helps nobody. Not shape words
# ("the circle", "the shape of a sphere"): those are mostly a shape in words, and the nearest picture is another one.
MATHS = re.compile(r'\b(?:the|this|these) (diagram|figure|sketch|map|net|tree diagram|photograph|picture)s?\b|\b(shown)\b|\b(?:diagram|figure|shown) above\b', re.I)


def maths_refs(q, k, boxes, blks):
    """Maths: the figures a part names, and the picture it points at ("the diagram", "shown", "the diagram above";
    not "your sketch": that is the student's own): one it doesn't hold itself, the nearest before it in its group,
    else in the question."""
    text = q['parts'][k].get('q', '') or ''
    page, box = boxes[k]['page'], boxes[k]['box']
    figs = [b for b in blks if b['kind'] == 'figure']
    want = []
    for n in numbers(text):
        want += [f for f in figs if f['n'] == n]
    m = MATHS.search(re.sub(r'\byour (graph|sketch|diagram|answer)\b', '', text, flags=re.I))
    # "the diagram below", "shown on the right" ("the scatter plot below ... the diagram above"): its own picture, not
    # one before it; "shown in the table": a table
    down = re.search(r'\b(below|on the right|on the left|opposite)\b', text, re.I)
    if m and re.match(r'\s*in the table', text[m.end():], re.I):
        m = None
    if m and not down and not numbers(text):
        pics = [b for b in blks if b['kind'] in ('drawing', 'picture', 'figure') and b['label'] not in ('The graph', 'The table')]
        if not any(overlap(b, page, box) > 0.5 for b in pics):
            a = letter(q['parts'][k]['l'])
            g = next((j for j, p in enumerate(q['parts']) if a and letter(p['l']) == a), k)
            near = sorted((b for b in pics if before(b, page, box)), key=lambda b: (b['page'], b['box'][1]))
            mine = [b for b in near if not before(b, boxes[g]['page'], [0, boxes[g]['box'][1] - 1, 0, 0])]
            want += (mine or near)[-1:]
    out = []
    for b in want:
        if overlap(b, page, box) < 0.85 and b not in out:
            out.append(b)
    return out


def main():
    sys.path.insert(0, HERE)
    pdf_dir = sys.argv[1]
    import build_cs as C
    cache, n_parts, n_refs, missing = {}, 0, 0, []
    for path in sorted(glob.glob(os.path.join(HERE, 'questions', 'ch*.json'))):
        data = json.load(open(path, encoding='utf-8'))
        for q in data['questions']:
            f, tag = C.paper_of(q)
            pdf_path = os.path.join(pdf_dir, f)
            if pdf_path not in cache:
                cache[pdf_path] = (pdfplumber.open(pdf_path), C.B.lines_of(pdf_path))
            pdf, (plines, sizes) = cache[pdf_path][0], cache[pdf_path][1]
            qbox, parts = C.B.boxes(q, plines, sizes)
            blks = blocks(pdf, q['pages'], qbox[1])
            for k, p in enumerate(q['parts']):
                for n in numbers(p.get('q', '')):
                    if not any(b.get('n') == n for b in blks):
                        missing.append('%s %s Figure %d' % (q['id'], p['l'], n))
                rs = refs_for(q, k, parts, blks)
                if rs:
                    n_parts += 1
                    n_refs += len(rs)
                    print('%-10s %-9s p%-2d %s' % (q['id'], p['l'] or '(whole)', parts[k]['page'], ', '.join('%s (p%d%s)' % (r['label'], r['page'], '' if r['page'] == parts[k]['page'] else ' other page') for r in rs)))
    print('%d parts get refs, %d refs; figures named but not found: %s' % (n_parts, n_refs, '; '.join(missing) or 'none'))


if __name__ == '__main__':
    main()
