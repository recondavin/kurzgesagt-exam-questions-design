"""Builds Computer Science (Higher Level: every question on the 2020-2026 papers and the sample paper) from
tools/cs/questions/ch<N>.json.

  python3 tools/cs/build_cs.py --merge             first joins the extraction agents' files
                                                   (tools/cs/questions/parts/*-ch<N>.json) into ch<N>.json
  python3 tools/cs/build_cs.py <pdf dir> [--render] writes cs/q<N>.js (window.CsQuestions[N]), cs/papers.js
                                                   (window.CsPapers['<N>/<id>'] = {img, page, box, label, parts}) and
                                                   the pages, 2055 px wide, to assets/cs/papers/<year>-p<page>.webp
The PDFs are not in the repository; their folder has <year>-hl-qp.pdf, sample-hl-qp.pdf and sample-hlc-qp.pdf (a
question names its file with "pdf" when it isn't <year>-hl-qp.pdf; the sample paper's pages are sample-p<page>.webp,
its Section C's samplec-p<page>.webp). Part boxes come from the PDF's text layer,
the same way as Maths (tools/maths/build_maths.py): "Question 8" at the margin, "(a)", then "(i)". A table part
also gets where its blank cells are printed (tools/cs/table_cells.py), as `cells` on its part, when they are on the
part's own page: the desk puts a typing box over each one. And each part gets `refs`, what it leans on that is
printed outside its own box (tools/cs/figures.py): the figures it names, code printed in an earlier part of its group,
a picture "above". The desk keeps them in sight: lit where they are, or a copy in the dark beside the spotlight.
"""
import glob, io, json, os, subprocess, sys
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'tools', 'maths'))
import build_maths as B  # noqa: E402
import table_cells as T  # noqa: E402
import figures as F  # noqa: E402

B.FOOT = 775  # CS pages' footer starts at about 779 pt
OUT = os.path.join(ROOT, 'assets', 'cs', 'papers')
TITLES = {6: 'Computer systems', 7: 'Computational thinking, algorithms and data representation', 8: 'Databases',
          9: 'Programming', 10: 'Section C: programming', 11: 'Computers and society', 12: 'Design, development and testing'}


def keep_pictures(dest, qs):
    """The pictures (apply_scenes.py) live only in questions/ch<N>.json, so a re-merge copies them across onto the
    same question's same part, step by step, wherever the part still has that many steps."""
    if not os.path.exists(dest):
        return 0
    old = {q['id']: q for q in json.load(open(dest, encoding='utf-8')).get('questions', [])}
    kept = 0
    for q in qs:
        o = old.get(q['id'])
        if not o:
            continue
        for k, part in enumerate(q.get('parts') or []):
            if k >= len(o.get('parts') or []):
                break
            op = o['parts'][k]
            if op.get('l') != part.get('l'):
                continue
            hit = False
            if part.get('idea') and (op.get('idea') or {}).get('vis') and not part['idea'].get('vis'):
                part['idea']['vis'] = op['idea']['vis']
                hit = True
            ns, os_ = part.get('steps') or [], op.get('steps') or []
            if len(ns) == len(os_):
                for a, b in zip(ns, os_):
                    if b.get('vis') and not a.get('vis'):
                        a['vis'] = b['vis']
                        hit = True
            kept += hit
    return kept


def merge(skip=()):
    for ch in sorted(TITLES):
        qs, seen = [], set()
        for f in sorted(glob.glob(os.path.join(HERE, 'questions', 'parts', '*-ch%d.json' % ch))):
            if any(os.path.basename(f).startswith(x) for x in skip):
                continue
            for q in json.load(open(f, encoding='utf-8')).get('questions', []):
                if q['id'] in seen:
                    print('twice:', q['id'])
                    continue
                seen.add(q['id'])
                qs.append(q)
        if not qs:
            continue
        qs.sort(key=lambda q: (q['year'], q['q']))
        dest = os.path.join(HERE, 'questions', 'ch%d.json' % ch)
        kept = keep_pictures(dest, qs)
        if kept:
            print('ch%d: kept the pictures on %d parts' % (ch, kept))
        data = {'chapter': ch, 'title': TITLES[ch], 'questions': qs}
        with open(dest, 'w', encoding='utf-8') as fh:
            fh.write(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
        print('ch%d: %d questions, %d parts' % (ch, len(qs), sum(len(q['parts']) for q in qs)))


def paper_of(q):
    """The question's PDF and the name its pages go by."""
    f = q.get('pdf') or '%d-hl-qp.pdf' % q['year']
    tag = {'sample-hl-qp.pdf': 'sample', 'sample-hlc-qp.pdf': 'samplec'}.get(f, str(q['year']))
    return f, tag


def render(pdf, tag, pg, redo):
    name = '%s-p%02d.webp' % (tag, pg)
    out = os.path.join(OUT, name)
    if redo or not os.path.exists(out):
        png = subprocess.run(['pdftoppm', '-f', str(pg), '-l', str(pg), '-scale-to-x', str(B.WIDTH), '-scale-to-y', '-1', '-png', pdf], capture_output=True).stdout
        Image.open(io.BytesIO(png)).convert('RGB').save(out, 'WEBP', quality=72, method=6)
    return 'assets/cs/papers/' + name


def main():
    if '--merge' in sys.argv:
        # --skip a,b leaves out the parts files whose names start with a or b (one still being written)
        merge(sys.argv[sys.argv.index('--skip') + 1].split(',') if '--skip' in sys.argv else ())
        return
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    redo = '--render' in sys.argv
    pdf_dir = args[0] if args else None
    os.makedirs(OUT, exist_ok=True)
    papers, problems, cache, tcache, tables_off, plumb, n_refs = {}, [], {}, {}, [], {}, 0
    # The hub loads every chapter's file: one with no questions yet is written empty (the hub leaves it out).
    for ch in TITLES:
        if not os.path.exists(os.path.join(HERE, 'questions', 'ch%d.json' % ch)):
            with open(os.path.join(ROOT, 'cs', 'q%d.js' % ch), 'w', encoding='utf-8') as f:
                f.write('// Built by tools/cs/build_cs.py: chapter %d has no questions yet.\n' % ch)
                f.write('window.CsQuestions = window.CsQuestions || {};\n')
                f.write('window.CsQuestions[%d] = %s;\n' % (ch, json.dumps({'chapter': ch, 'title': TITLES[ch], 'questions': []}, ensure_ascii=False)))
    for path in sorted(glob.glob(os.path.join(HERE, 'questions', 'ch*.json'))):
        data = json.load(open(path, encoding='utf-8'))
        ch = data['chapter']
        with open(os.path.join(ROOT, 'cs', 'q%d.js' % ch), 'w', encoding='utf-8') as f:
            f.write('// Built by tools/cs/build_cs.py from tools/cs/questions/ch%d.json. Do not edit by hand.\n' % ch)
            f.write('window.CsQuestions = window.CsQuestions || {};\n')
            f.write('window.CsQuestions[%d] = %s;\n' % (ch, json.dumps(data, ensure_ascii=False, separators=(',', ':'))))
        if not pdf_dir:
            continue
        for q in data['questions']:
            f, tag = paper_of(q)
            pdf = os.path.join(pdf_dir, f)
            if pdf not in cache:
                cache[pdf] = B.lines_of(pdf)
            pages, sizes = cache[pdf]
            qbox, parts = B.boxes(q, pages, sizes)
            for k, p in enumerate(parts):
                if not p['found'] and q['parts'][k]['l']:
                    problems.append('%d/%s %s: label not found (uses the whole question)' % (ch, q['id'], q['parts'][k]['l']))
            label = ('Sample paper, Computer Science Higher Level, Question %d' % q['q'] if q.get('sample') else
                     'Leaving Certificate %d, Computer Science Higher Level, Question %d' % (q['year'], q['q']))
            entries = [{'img': render(pdf, tag, p['page'], redo), 'page': p['page'], 'box': p['box']} for p in parts]
            for k, part in enumerate(q['parts']):
                if (part.get('answer') or {}).get('type') != 'table':
                    continue
                cells = T.cells_for(pdf, sorted(set(q['pages']) | {max(q['pages']) + 1}), part['answer'], tcache)
                if cells and cells['page'] == entries[k]['page']:
                    entries[k]['cells'] = cells['cells']
                else:
                    tables_off.append('%d/%s %s' % (ch, q['id'], part['l'] or '(whole)') + (': on page %d, not the part\'s page %d' % (cells['page'], entries[k]['page']) if cells else ''))
            # what each part leans on that is printed outside its box (figures.py): kept in sight on the desk
            if pdf not in plumb:
                plumb[pdf] = F.pdfplumber.open(pdf)
            blks = F.blocks(plumb[pdf], q['pages'], qbox[1])
            for k, part in enumerate(q['parts']):
                rs = F.refs_for(q, k, parts, blks)
                if any(q['parts'][j].get('program') for j in range(k + 1)):
                    rs = [r for r in rs if r['kind'] != 'code']  # the card holds the program already
                if rs:
                    entries[k]['refs'] = [{'label': r['label'], 'kind': r['kind'], 'img': render(pdf, tag, r['page'], redo), 'page': r['page'],
                                           'box': [round(v, 2) for v in r['box']], 'ar': r['ar']} for r in rs]
                    n_refs += len(rs)
            papers['%d/%s' % (ch, q['id'])] = {
                'img': render(pdf, tag, q['pages'][0], redo), 'page': q['pages'][0], 'box': qbox, 'label': label, 'parts': entries}
    if pdf_dir:
        with open(os.path.join(ROOT, 'cs', 'papers.js'), 'w', encoding='utf-8') as f:
            f.write("// Built by tools/cs/build_cs.py: each question's real paper page and where it and its parts are.\n")
            f.write('window.CsPapers = %s;\n' % json.dumps(papers, separators=(',', ':')))
    for p in problems:
        print(p)
    if tables_off:
        print('tables typed in the card only (not placed on the paper): ' + '; '.join(tables_off))
    print('%d questions on the desk, %d problems, %d figures and code kept in sight' % (len(papers), len(problems), n_refs))


if __name__ == '__main__':
    main()
