# Where a table part's blank cells are on the printed paper, so the desk can put a typing box over each one (the
# user's list "for ALL questions": "make tables interactive: fill in the actual table"). For a part whose answer is a
# table (tools/cs/BRIEF.md "Answers"), the PDF's own grid lines (pdfplumber's find_tables) on the question's pages
# are matched to the part's rows: the run of printed rows with one cell per column whose text best matches the cells
# the paper prints (the ones that aren't blank). It counts only when every printed cell matches (or all but one in a
# big table); otherwise the part keeps its table in the card only.
#   cells_for(pdf, pages, answer) -> {'page': N, 'cells': [[left, top, width, height] in % of the page, one per blank]}
#                                    or None
# build_cs.py calls it for every table part. Run alone, it reports every table part:
#   python3 tools/cs/table_cells.py <dir with the papers' PDFs>
import glob, io, json, os, re, subprocess, sys

import numpy
import pdfplumber
from PIL import Image
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__))


def norm(s):
    s = re.sub(r'\$|\\[a-z]+', '', str(s if s is not None else ''))
    return re.sub(r'[^0-9a-z]+', '', s.lower())


def text_in(page, box):
    x0, top, x1, bottom = box
    try:
        return page.crop((x0 + 0.5, top + 0.5, x1 - 0.5, bottom - 0.5)).extract_text() or ''
    except ValueError:
        return ''


def page_rows(page):
    """Every row of every grid the page draws, top to bottom: its cells left to right."""
    out = []
    for t in page.find_tables():
        for r in t.rows:
            cs = sorted([c for c in r.cells if c is not None], key=lambda c: c[0])
            if cs:
                out.append(cs)
    out.sort(key=lambda cs: (round(cs[0][1]), cs[0][0]))
    return out


def same(want, got):
    w, g = norm(want), norm(got)
    return bool(w) and (g == w or (len(g) >= 2 and (g in w or w in g)))


def cells_for(pdf_path, pages, answer, cache=None):
    """Matches the part's rows to rows of the printed grids. A row on the paper has one cell per column, or one fewer
    when its label is printed outside the grid ("After pass 1:" next to a strip of boxes). A printed cell that has no
    text (a drawing) neither counts for nor against; the header (answer.head), when the row above matches it, counts for."""
    rows = answer.get('rows') or []
    blank = answer.get('blank') or []
    if not rows or not blank:
        return None
    ncol = len(rows[0])
    if any(len(r) != ncol for r in rows):
        return None
    blanks = {(r, c) for r, c in blank}
    head = answer.get('head')
    pdf = (cache or {}).get(pdf_path) or pdfplumber.open(pdf_path)
    if cache is not None:
        cache[pdf_path] = pdf
    best = None
    for pg in pages:
        if pg < 1 or pg > len(pdf.pages):
            continue
        page = pdf.pages[pg - 1]
        allrows = page_rows(page)
        for skip in (0, 1):
            if skip and any((r, 0) in blanks for r in range(len(rows))):
                continue
            n = ncol - skip
            if n < 1:
                continue
            cand = [cs for cs in allrows if len(cs) == n]
            texts = [[text_in(page, c) for c in cs] for cs in cand]
            for start in range(0, len(cand) - len(rows) + 1):
                hit = miss = pic = 0
                ok = True
                for r, row in enumerate(rows):
                    for c in range(skip, ncol):
                        got = texts[start + r][c - skip]
                        if (r, c) in blanks:
                            if norm(got):
                                ok = False   # a cell to fill in is empty on the paper
                            continue
                        if same(row[c], got):
                            hit += 1
                        elif not norm(got) and norm(row[c]):
                            pic += 1
                        elif norm(row[c]) or norm(got):
                            miss += 1
                if not ok:
                    continue
                hh = 0
                if head and start > 0 and len(head) == ncol:
                    hh = sum(1 for c in range(skip, ncol) if same(head[c], texts[start - 1][c - skip]))
                # the rows must sit one under another (not scattered over the page)
                tops = [cand[start + r][0][1] for r in range(len(rows))]
                if any(b < a for a, b in zip(tops, tops[1:])):
                    continue
                score = (hit + hh - 2 * miss, -pic, -skip)
                if best is None or score > best[0]:
                    best = (score, pg, page, cand[start:start + len(rows)], hit + hh, miss, pic, skip)
    if not best:
        return boxes_for(pdf_path, pdf, pages, answer) or anchors_for(pdf, pages, answer)
    _, pg, page, win, hit, miss, pic, skip = best
    printed = sum(1 for r, row in enumerate(rows) for c, v in enumerate(row) if (r, c) not in blanks and norm(v) and c >= skip)
    if miss > (1 if printed >= 12 else 0) or hit == 0 or (printed and hit < (printed - pic) * 0.8):
        return boxes_for(pdf_path, pdf, pages, answer) or anchors_for(pdf, pages, answer)
    W, H = float(page.width), float(page.height)
    cells = []
    for r, c in blank:
        x0, top, x1, bottom = win[r][c - skip]
        cells.append([round(x0 / W * 100, 3), round(top / H * 100, 3), round((x1 - x0) / W * 100, 3), round((bottom - top) / H * 100, 3)])
    return {'page': pg, 'cells': cells, 'hit': hit, 'miss': miss, 'pic': pic, 'skip': skip}


def pct(page, box):
    x0, top, x1, bottom = box
    W, H = float(page.width), float(page.height)
    return [round(x0 / W * 100, 3), round(top / H * 100, 3), round((x1 - x0) / W * 100, 3), round((bottom - top) / H * 100, 3)]


def words_left_of(words, cy, h, x):
    """The words on a line, left of x, joined."""
    ws = sorted([w for w in words if abs((w['top'] + w['bottom']) / 2 - cy) < max(4, h * 0.45) and w['x1'] <= x + 2], key=lambda w: w['x0'])
    return ' '.join(w['text'] for w in ws)


def box_runs(pdf_path, pg):
    """Rows of empty squares drawn on the page (boxes that are curves or a picture, not a grid pdfplumber finds): each
    box is a white space shut in by its border, found on the page rendered at 2 pixels a point."""
    png = subprocess.run(['pdftoppm', '-f', str(pg), '-l', str(pg), '-r', '144', '-gray', '-png', pdf_path], capture_output=True).stdout
    a = numpy.asarray(Image.open(io.BytesIO(png)).convert('L'))
    lab, n = ndimage.label(a > 170)
    boxes = []
    for i, sl in enumerate(ndimage.find_objects(lab)):
        if sl is None:
            continue
        y, x = sl
        h, w = (y.stop - y.start) / 2.0, (x.stop - x.start) / 2.0
        if y.start == 0 or x.start == 0 or y.stop >= a.shape[0] or x.stop >= a.shape[1]:
            continue
        if not (8 <= w <= 60 and 8 <= h <= 60 and 0.5 <= w / h <= 2):
            continue
        if (lab[sl] == i + 1).sum() < 0.72 * (y.stop - y.start) * (x.stop - x.start):
            continue
        boxes.append([x.start / 2.0 - 1, y.start / 2.0 - 1, x.stop / 2.0 + 1, y.stop / 2.0 + 1])
    boxes.sort(key=lambda b: ((b[1] + b[3]) / 2, b[0]))
    rows = []
    for b in boxes:
        cy, h = (b[1] + b[3]) / 2, b[3] - b[1]
        for r in rows:
            if abs(r['cy'] - cy) < 0.35 * h:
                r['b'].append(b)
                break
        else:
            rows.append({'cy': cy, 'b': [b]})
    runs = []
    for r in rows:
        bs = sorted(r['b'], key=lambda b: b[0])
        cur = [bs[0]]
        for b in bs[1:]:
            if b[0] - cur[-1][2] > (cur[-1][2] - cur[-1][0]) * 1.6:
                runs.append(cur)
                cur = [b]
            else:
                cur.append(b)
        runs.append(cur)
    return runs


def boxes_for(pdf_path, pdf, pages, answer):
    """Rows of boxes with their label printed beside them ("After Pass #3:", "Step 1:"): every row with a blank to
    fill must be found, by its label, as a run of one box per column after the label."""
    rows, blank, ncol = answer['rows'], answer['blank'], len(answer['rows'][0])
    blanks = {(r, c) for r, c in blank}
    need = sorted({r for r, c in blank})
    if any((r, 0) in blanks or not norm(rows[r][0]) for r in need):
        return None
    for pg in pages:
        if pg < 1 or pg > len(pdf.pages):
            continue
        page = pdf.pages[pg - 1]
        words = page.extract_words()
        runs = [rn for rn in box_runs(pdf_path, pg) if len(rn) == ncol - 1]
        found = {}
        for r in need:
            for rn in runs:
                h = rn[0][3] - rn[0][1]
                if same(rows[r][0], words_left_of(words, (rn[0][1] + rn[0][3]) / 2, h, rn[0][0])) and id(rn) not in [id(v) for v in found.values()]:
                    found[r] = rn
                    break
        if len(found) != len(need):
            continue
        bad = 0
        for r in need:
            for c in range(1, ncol):
                got = norm(text_in(page, found[r][c - 1]))
                if (r, c) in blanks and got:
                    bad += 1
                if (r, c) not in blanks and norm(rows[r][c]) and got and got != norm(rows[r][c]):
                    bad += 1
        if bad:
            continue
        return {'page': pg, 'cells': [pct(page, found[r][c - 1]) for r, c in blank], 'hit': len(need), 'miss': 0, 'pic': 0, 'skip': 1, 'how': 'boxes'}
    return None


def anchors_for(pdf, pages, answer):
    """A table drawn with only some of its lines (the matchsticks table): the columns where the heading's words are,
    the rows where their labels are, and every printed cell checked to be there."""
    rows, blank, head, ncol = answer['rows'], answer['blank'], answer.get('head'), len(answer['rows'][0])
    blanks = {(r, c) for r, c in blank}
    if not head or len(head) != ncol or not norm(head[0]) or any(not norm(r[0]) or (i, 0) in blanks for i, r in enumerate(rows)):
        return None
    for pg in pages:
        if pg < 1 or pg > len(pdf.pages):
            continue
        page = pdf.pages[pg - 1]
        words = page.extract_words()
        for m in page.search(head[0], regex=False, case=False):
            y = (m['top'] + m['bottom']) / 2
            line = sorted([w for w in words if abs((w['top'] + w['bottom']) / 2 - y) < 4 and w['x0'] > m['x1'] - 1], key=lambda w: w['x0'])
            cx, at = [None], m['x1']
            for c in range(1, ncol):
                w = next((w for w in line if w['x0'] >= at - 1 and norm(w['text']) == norm(head[c])), None)
                if not w:
                    break
                cx.append((w['x0'] + w['x1']) / 2)
                at = w['x1']
            if len(cx) != ncol:
                continue
            ry = []
            for r in rows:
                hits = [s for s in page.search(r[0], regex=False, case=False) if s['top'] > m['top']]
                if not hits:
                    break
                ry.append(((hits[0]['top'] + hits[0]['bottom']) / 2, hits[0]['bottom'] - hits[0]['top']))
            if len(ry) != len(rows):
                continue
            cw = min(b - a for a, b in zip(cx[1:], cx[2:])) if ncol > 2 else 30
            hit = miss = 0
            for r, row in enumerate(rows):
                for c in range(1, ncol):
                    near = [w for w in words if abs((w['top'] + w['bottom']) / 2 - ry[r][0]) < 4 and abs((w['x0'] + w['x1']) / 2 - cx[c]) < cw / 2]
                    got = norm(' '.join(w['text'] for w in near))
                    if (r, c) in blanks:
                        miss += bool(got)
                    elif norm(row[c]):
                        if got == norm(row[c]):
                            hit += 1
                        else:
                            miss += 1
            if miss or not hit:
                continue
            gap = min(ry[0][0] - y, ry[0][1] * 2.2)
            cells = [pct(page, [cx[c] - cw / 2, ry[r][0] - gap / 2, cx[c] + cw / 2, ry[r][0] + gap / 2]) for r, c in blank]
            return {'page': pg, 'cells': cells, 'hit': hit, 'miss': 0, 'pic': 0, 'skip': 0, 'how': 'anchors'}
    return None


def paper_of(q):
    f = q.get('pdf') or '%d-hl-qp.pdf' % q['year']
    return f


def main():
    pdf_dir = sys.argv[1]
    cache, found, total = {}, 0, 0
    for path in sorted(glob.glob(os.path.join(HERE, 'questions', 'ch*.json'))):
        data = json.load(open(path, encoding='utf-8'))
        for q in data['questions']:
            for k, p in enumerate(q.get('parts', [])):
                a = p.get('answer') or {}
                if a.get('type') != 'table':
                    continue
                total += 1
                pages = sorted(set(q['pages']) | {max(q['pages']) + 1})
                res = cells_for(os.path.join(pdf_dir, paper_of(q)), pages, a, cache)
                found += bool(res)
                print('%-8s %-14s %-9s %s' % ('ch%d' % data['chapter'], q['id'], p.get('l') or '(whole)',
                      'page %d, %d cells (%s: %d match, %d not, %d drawings, label outside: %d)' % (res['page'], len(res['cells']), res.get('how', 'grid'), res['hit'], res['miss'], res['pic'], res['skip']) if res else 'NOT FOUND'))
    print('%d of %d table parts placed on the paper' % (found, total))


if __name__ == '__main__':
    main()
