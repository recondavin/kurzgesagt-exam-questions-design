/* Prototype 2: Disassembly.
   Pull the pieces you need out of the real exam paper onto a workbench. The question's own words are the tools:
   drop "Find Q′(x)" on the formula and it splits into terms to differentiate, drop "maximum" on Q′(x) to set it
   to zero, "the value of x" on the equation to solve it, x on the formula to find the profit. A pen on the bench
   lets the student just write the lines instead. */
(function () {
  'use strict';
  const L = window.Lab;
  if (!L) return;
  const ALL = ['b', 'fn', 'where', 'qi', 'qii'];
  const FOLD = ['fn', 'qi', 'qii'];
  const seq = (p, a, b) => { const o = []; for (let i = a; i <= b; i++) o.push(p + ':' + i); return o; };
  const PIECES = [
    { id: 'formula', kind: 'formula', keys: seq('fn', 0, 6) },
    { id: 'findQp', kind: 'findQp', keys: ['qi:1', 'qi:2'] },
    { id: 'maximum', kind: 'maximum', keys: ['qi:14'] },
    { id: 'valx', kind: 'valx', keys: seq('qi', 6, 9) },
    { id: 'range', kind: 'range', keys: seq('w2', 12, 16) },
    { id: 'eur', kind: 'eur', keys: seq('w1', 9, 12) },
    { id: 'tens', kind: 'tens', keys: seq('w2', 1, 4) },
    { id: 'sec1', kind: 'second', keys: ['b:8'] },
    { id: 'sec2', kind: 'second', keys: ['w1:7'] },
    { id: 'sec3', kind: 'second', keys: ['w2:9'] }
  ];
  const TOOLS = ['findQp', 'maximum', 'valx', 'range', 'eur', 'tens', 'second'];
  const QP_TEXT = 'Q′(x) = −3x + 9.6';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const SLIP = { x: 7, y: 4 }; // the slip's padding round a cut-out

  // One term of the formula, differentiated in a slot
  const TERM = {
    A: { want: (x) => -3 * x, wrong: [
      [(x) => -1.5 * x, 'The 2 comes down and multiplies: 2 × (−1.5).'],
      [(x) => -3 * x * x, 'Take one off the power: x² becomes x.'],
      [(x) => 3 * x, 'Keep the minus: 2 × (−1.5) is negative.'],
      [(x) => -1.5 * x * x, 'Differentiate it: the power comes down in front, then drops by one.'],
      [() => -3, 'x² differentiates to 2x: one x is left.'],
      [(x) => 2 * x, 'Multiply the 2 by the −1.5 in front.']
    ], other: 'Power down in front, multiply, then take one off the power.' },
    B: { want: () => 9.6, wrong: [
      [(x) => 9.6 * x, 'x is x to the power 1: the 1 comes down and the x goes.'],
      [() => 0, '9.6x is a straight line with slope 9.6. It doesn’t vanish.'],
      [() => -9.6, 'Keep the sign: it’s +9.6x.']
    ], other: 'x is x to the power 1: bring the 1 down, take one off the power.' },
    C: { want: () => 0, wrong: [], other: 'A number on its own never changes: its slope is 0.' }
  };

  // Typed working shown with room round = + − (the way it's written on paper)
  function pretty(v) {
    let out = '';
    for (const ch of String(v)) {
      const t = out.replace(/\s+$/, '');
      if (ch === '=') { out = t + ' = '; continue; }
      if ((ch === '+' || ch === '−') && /[0-9x)²]$/.test(t)) { out = t + ' ' + ch + ' '; continue; }
      out += ch;
    }
    return out.replace(/\s+$/, v.endsWith('=') ? ' ' : '');
  }

  function judgeTerm(t, v) {
    const segs = L.math.read(v);
    if (!segs || segs.length !== 1) return { ok: false, note: 'I can’t read that. Just the term, like you’d write it.' };
    const g = segs[0];
    const T = TERM[t];
    if (L.math.sameFn(g, T.want)) return { ok: true };
    const w = T.wrong.find((d) => L.math.sameFn(g, d[0]));
    return { ok: false, note: w ? w[1] : T.other };
  }

  L.register({
    id: 'disassembly', n: 2, name: 'Disassembly', short: 'Disassembly',
    about: 'Drag what you need out of the real question onto the bench. Its own words are the tools: drop “Find Q′(x)” on the formula to differentiate it, “maximum” on Q′(x), x back into the formula. Or pick up the pen and just write it.',
    mount(root) {
      const S = { steps: new Set(), comps: [], out: {}, active: null, note: null, noteT: 0, canvasH: 0, off: 0, alive: true, settled: false, hint: null, timers: [] };
      const later = (fn, ms) => { const t = setTimeout(() => { if (S.alive) fn(); }, ms); S.timers.push(t); return t; };

      const wrap = L.h('div', 'dz');
      const top = L.h('div', 'dz-top');
      const bwrap = L.h('div', 'dz-benchwrap');
      const bench = L.h('div', 'dz-bench');
      const canvas = L.h('div', 'dz-canvas');
      const fly = L.h('div', 'dz-fly');
      bench.appendChild(canvas);
      bwrap.appendChild(bench);
      wrap.append(top, bwrap);
      root.append(wrap, fly);

      const paper = L.paper(top, { font: 14.5, pad: [11, 14] });
      const cuts = L.h('div', 'dz-cuts');
      paper.el.appendChild(cuts);
      const markHost = L.h('div', 'dz-mark');
      bwrap.appendChild(markHost);
      const marks = L.marks(markHost);
      const pen = L.h('button', 'dz-pen', '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 20l1.2-4.6L16.6 4a2 2 0 012.8 0l.6.6a2 2 0 010 2.8L8.6 18.8z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M14.5 6.1l3.4 3.4" stroke="currentColor" stroke-width="1.8"/></svg><span>Write a line</span>');
      pen.type = 'button';
      pen.setAttribute('aria-label', 'Write a line of working yourself');
      bwrap.appendChild(pen);

      PIECES.forEach((p) => { p.words = p.keys.map((k) => paper.word(k)); p.cutEls = []; });
      const pieceOf = (id) => PIECES.find((p) => p.id === id);

      /* ---------- the paper: cut lines and holes ---------- */
      function rowsOf(p) {
        const rows = {};
        p.words.forEach((w) => {
          if (w.el.classList.contains('off')) return;
          const st = w.el.style;
          const t = parseFloat(st.top), l = parseFloat(st.left), wd = parseFloat(st.width), ht = parseFloat(st.height);
          if (isNaN(t)) return;
          const k = Math.round(t);
          const r = rows[k] || (rows[k] = { l: Infinity, r: -Infinity, t: Infinity, b: -Infinity });
          r.l = Math.min(r.l, l); r.r = Math.max(r.r, l + wd); r.t = Math.min(r.t, t); r.b = Math.max(r.b, t + ht);
        });
        return Object.values(rows);
      }
      function buildCuts() {
        cuts.innerHTML = '';
        PIECES.forEach((p) => {
          p.cutEls = rowsOf(p).map((r) => {
            const c = L.h('div', 'dz-cut');
            c.style.left = (r.l - 1) + 'px'; c.style.top = (r.t + 2) + 'px';
            c.style.width = (r.r - r.l + 2) + 'px'; c.style.height = (r.b - r.t - 4) + 'px';
            if (S.out[p.id]) c.classList.add('hole');
            cuts.appendChild(c);
            return c;
          });
        });
      }
      paper.el.addEventListener('layout', buildCuts);
      function pieceAt(pt) {
        const R = paper.el.getBoundingClientRect();
        const x = pt.x - R.left, y = pt.y - R.top;
        let best = null, area = Infinity;
        PIECES.forEach((p) => rowsOf(p).forEach((r) => {
          if (x >= r.l - 6 && x <= r.r + 6 && y >= r.t - 4 && y <= r.b + 4) {
            const a = (r.r - r.l) * (r.b - r.t);
            if (a < area) { area = a; best = p; }
          }
        }));
        return best;
      }
      function overPiece(p, pt) {
        const R = paper.el.getBoundingClientRect();
        const x = pt.x - R.left, y = pt.y - R.top;
        return rowsOf(p).some((r) => x >= r.l - 8 && x <= r.r + 8 && y >= r.t - 8 && y <= r.b + 8);
      }

      /* ---------- slips (pieces of the paper) ---------- */
      function makeSlip(p) {
        const el = L.h('div', 'dz-comp dz-pc');
        const slip = L.h('div', 'dz-slip');
        slip.appendChild(L.cutout(p.words, paper.scale()));
        el.appendChild(slip);
        el.style.setProperty('--r', ((Math.random() * 3 - 1.5).toFixed(2)) + 'deg');
        return el;
      }
      function rootXY(r) { const R = root.getBoundingClientRect(); return { x: r.left - R.left, y: r.top - R.top }; }
      function canvasXY(pt) { const C = canvas.getBoundingClientRect(); return { x: pt.x - C.left, y: pt.y - C.top }; }

      function liftFromPaper(p, pt) {
        const el = makeSlip(p);
        fly.appendChild(el);
        const fr = p.words.find((w) => !w.el.classList.contains('off')).el.getBoundingClientRect();
        const at = rootXY(fr);
        el.style.left = (at.x - SLIP.x) + 'px';
        el.style.top = (at.y - SLIP.y) + 'px';
        const item = { kind: p.kind, piece: p, el, comp: null, off: { x: pt.x - fr.left + SLIP.x, y: pt.y - fr.top + SLIP.y } };
        requestAnimationFrame(() => el.classList.add('up'));
        S.out[p.id] = true;
        p.words.forEach((w) => w.el.classList.add('dz-gone'));
        buildCuts();
        L.sound('tick'); L.buzz(8);
        return item;
      }
      function follow(item, pt) {
        const R = root.getBoundingClientRect();
        item.el.style.left = (pt.x - R.left - item.off.x) + 'px';
        item.el.style.top = (pt.y - R.top - item.off.y) + 'px';
        hover(targetAt(pt, item));
      }
      let hoverOn = null;
      function hover(t) {
        if (hoverOn === t) return;
        if (hoverOn) { if (hoverOn.proxy) pieceOf('formula').cutEls.forEach((c) => c.classList.remove('over')); else hoverOn.el.classList.remove('dz-over'); }
        hoverOn = t;
        if (t) { if (t.proxy) { paper.el.classList.add('dz-touch'); pieceOf('formula').cutEls.forEach((c) => c.classList.add('over')); } else t.el.classList.add('dz-over'); L.buzz(4); }
      }

      /* ---------- drag pieces out of the paper ---------- */
      let pd = null;
      L.drag(paper.el, {
        start(e, pt) {
          if (S.settled) return false;
          clearTimeout(S.touchT);
          paper.el.classList.add('dz-touch');
          pd = { p: pieceAt(pt), pt, item: null };
        },
        move(e, pt, d, moved) {
          if (!pd || !pd.p || S.out[pd.p.id]) return;
          if (moved && !pd.item) { pd.item = liftFromPaper(pd.p, pd.pt); removeHint(); }
          if (pd.item) follow(pd.item, pt);
        },
        end(e, pt, d, moved, cancel) {
          S.touchT = later(() => paper.el.classList.remove('dz-touch'), 1500);
          const cur = pd; pd = null;
          if (cur && cur.item) drop(cur.item, pt, cancel);
          else if (cur && cur.p && !moved) {
            if (S.out[cur.p.id]) { const c = S.comps.find((k) => k.piece === cur.p); if (c) wiggle(c.el); }
            else cur.p.cutEls.forEach((c) => { c.classList.remove('nudge'); void c.offsetWidth; c.classList.add('nudge'); });
          }
        }
      });

      /* ---------- bench components ---------- */
      function addComp(kind, el, extra) {
        el.classList.add('dz-comp');
        canvas.appendChild(el);
        const c = Object.assign({ kind, el, x: 0, y: 0, w: 0, h: 0, slots: [] }, extra || {});
        S.comps.push(c);
        dragComp(c);
        return c;
      }
      function measure(c) { c.w = c.el.offsetWidth; c.h = c.el.offsetHeight; }
      function place(c, x, y, glide) {
        c.x = x; c.y = y;
        c.el.classList.toggle('dz-glide', !!glide);
        c.el.style.left = x + 'px'; c.el.style.top = y + 'px';
      }
      function obstacles() {
        const o = [];
        if (markHost.offsetWidth) o.push({ x: markHost.offsetLeft, y: markHost.offsetTop, w: markHost.offsetWidth, h: markHost.offsetHeight });
        if (!S.settled) o.push({ x: pen.offsetLeft, y: pen.offsetTop + bench.scrollTop, w: pen.offsetWidth, h: pen.offsetHeight });
        return o;
      }
      function findSpot(w, h, px, py, skip, down) {
        const W = canvas.clientWidth, H = S.base || bench.clientHeight;
        const boxes = S.comps.filter((c) => c !== skip && c.el.parentNode === canvas).map((c) => ({ x: c.x, y: c.y, w: c.w, h: c.h })).concat(obstacles());
        const free = (x, y) => boxes.every((b) => x + w + 6 <= b.x || x >= b.x + b.w + 6 || y + h + 4 <= b.y || y >= b.y + b.h + 4);
        px = clamp(px, 8, Math.max(8, W - w - 8));
        py = clamp(py, 6, Math.max(6, H - h - 6));
        for (let dy = 0; py + dy + h <= H - 4; dy += 6) if (free(px, py + dy)) return [px, py + dy];
        if (down) return [px, py, true];
        for (let dy = 6; py - dy >= 4; dy += 6) if (free(px, py - dy)) return [px, py - dy];
        for (let y = 6; y + h <= H - 4; y += 8) for (let x = 8; x + w <= W - 8; x += 12) if (free(x, y)) return [x, y];
        return [px, py, true];
      }
      // No room left: close the gaps, top to bottom, keeping each piece's left edge
      function pack(skip) {
        const list = S.comps.filter((c) => c !== skip && c.el.parentNode === canvas).sort((a, b) => a.y - b.y);
        let y = 6, shift = 0;
        list.forEach((c) => { measure(c); if (c.y > y) { shift = Math.max(shift, c.y - y); place(c, c.x, y, true); } y = Math.max(y, c.y + c.h + 6); });
        return shift;
      }
      function contentBottom(skip) {
        return S.comps.filter((c) => c !== skip && c.el.parentNode === canvas).reduce((m, c) => Math.max(m, c.y + c.h), 0);
      }
      // The bench grows (and scrolls) only if the working no longer fits
      function grow() {
        const base = S.base || bench.clientHeight;
        const need = contentBottom() + 60;
        canvas.style.height = Math.max(base, need) + 'px';
      }
      // Put a new component near (px, py) and bring it in
      function settleNew(c, px, py) {
        c.el.style.visibility = 'hidden';
        measure(c);
        let [x, y, full] = findSpot(c.w, c.h, px, py, c, true);
        if (full) {
          // no room: close the gaps, then try again just below where it belongs
          const shift = pack(c);
          [x, y, full] = findSpot(c.w, c.h, px, py - shift, c, true);
          if (full) { x = clamp(px, 8, Math.max(8, canvas.clientWidth - c.w - 8)); y = contentBottom(c) + 8; }
        }
        place(c, x, y);
        c.el.style.visibility = '';
        c.el.classList.add('dz-in');
        grow();
        return c;
      }
      // Push anything overlapping c out of its way (downwards)
      function makeRoom(c) {
        measure(c);
        S.comps.forEach((o) => {
          if (o === c || o.el.parentNode !== canvas) return;
          const hit = !(o.x + o.w + 4 <= c.x || o.x >= c.x + c.w + 4 || o.y + o.h + 4 <= c.y || o.y >= c.y + c.h + 4);
          if (hit) {
            const [x, y, full] = findSpot(o.w, o.h, o.x, c.y + c.h + 8, o);
            if (full) place(o, o.x, Math.max(o.y, c.y + c.h + 8), true); else place(o, x, y, true);
          }
        });
        grow();
      }

      function dragComp(c) {
        L.drag(c.el, {
          start(e, pt) {
            if (S.settled) return false;
            c._d = { pt, item: null, slot: e.target.closest && e.target.closest('.dz-slot') };
          },
          move(e, pt, d, moved) {
            if (!c._d || !moved) return;
            if (!c._d.item) c._d.item = liftComp(c, c._d.pt);
            follow(c._d.item, pt);
          },
          end(e, pt, d, moved, cancel) {
            const cur = c._d; c._d = null;
            if (cur && cur.item) drop(cur.item, pt, cancel);
            else if (cur && !moved) {
              const sl = cur.slot && c.slots.find((x) => x.el === cur.slot && !x.done);
              if (sl) openSlot(sl); else tapComp(c);
            }
          }
        });
      }
      // Dragging a bench component: a clone flies (the original keeps the pointer)
      function liftComp(c, pt) {
        const r = c.el.getBoundingClientRect();
        const clone = c.el.cloneNode(true);
        clone.classList.remove('dz-in', 'dz-glide', 'dz-over');
        clone.style.visibility = '';
        const at = rootXY(r);
        clone.style.left = at.x + 'px'; clone.style.top = at.y + 'px';
        fly.appendChild(clone);
        c.el.style.visibility = 'hidden';
        requestAnimationFrame(() => clone.classList.add('up'));
        L.sound('tick'); L.buzz(6);
        return { kind: c.kind, piece: c.piece || null, el: clone, comp: c, off: { x: pt.x - r.left, y: pt.y - r.top } };
      }
      function wiggle(el) { el.classList.remove('dz-wig'); void el.offsetWidth; el.classList.add('dz-wig'); }

      /* ---------- dropping ---------- */
      function inBench(pt) { const r = bwrap.getBoundingClientRect(); return pt.x >= r.left && pt.x <= r.right && pt.y >= r.top && pt.y <= r.bottom; }
      function targetAt(pt, item) {
        let hit = null;
        S.comps.forEach((c) => {
          if (c === item.comp || c.el.parentNode !== canvas || c.el.style.visibility === 'hidden') return;
          const r = c.el.getBoundingClientRect();
          if (pt.x >= r.left - 10 && pt.x <= r.right + 10 && pt.y >= r.top - 10 && pt.y <= r.bottom + 10) hit = c;
        });
        if (hit) return hit;
        const fp = pieceOf('formula');
        if (item.kind !== 'formula' && !S.out.formula && overPiece(fp, pt)) return { kind: 'formula', proxy: true };
        return null;
      }
      function drop(item, pt, cancel) {
        hover(null);
        if (cancel) { back(item); return; }
        const t = targetAt(pt, item);
        if (t) { combine(item, t); return; }
        if (inBench(pt)) { placeOnBench(item, pt); return; }
        if (item.piece) goHome(item, false); else back(item);
      }
      function placeOnBench(item, pt) {
        const C = canvas.getBoundingClientRect();
        let c = item.comp;
        if (!c) {
          canvas.appendChild(item.el);
          c = addComp(item.kind, item.el, { piece: item.piece });
        } else {
          item.el.remove();
          c.el.style.visibility = '';
        }
        measure(c);
        const x = clamp(pt.x - C.left - item.off.x, 6, canvas.clientWidth - c.w - 6);
        const y = clamp(pt.y - C.top - item.off.y, 4, canvas.offsetHeight - c.h - 4);
        place(c, x, y);
        c.el.classList.remove('up');
        wiggle(c.el);
        L.sound('snap'); L.buzz(10);
        removeHint();
        if (c.kind === 'second') {
          noteAt(c, 'Just which year. It doesn’t change the maths.');
          later(() => goHome({ kind: c.kind, piece: c.piece, el: c.el, comp: c }, false), 1500);
        }
      }
      // A bench component dragged and dropped nowhere useful goes back where it was
      function back(item) {
        if (!item.comp) { if (item.piece) goHome(item, false); return; }
        const c = item.comp;
        if (item.el === c.el) return;
        const r = c.el.getBoundingClientRect();
        const at = rootXY(r);
        item.el.classList.remove('up');
        item.el.classList.add('dz-glide');
        item.el.style.left = at.x + 'px'; item.el.style.top = at.y + 'px';
        later(() => { item.el.remove(); c.el.style.visibility = ''; }, 330);
      }
      // A piece of the paper flies home (used: it did its job, so it gets a blue tick underline)
      function goHome(item, used) {
        const p = item.piece;
        let el = item.el;
        const c = item.comp;
        if (c) {
          if (el === c.el) {
            const r = c.el.getBoundingClientRect(); const at = rootXY(r);
            el = c.el.cloneNode(true); el.style.visibility = ''; el.classList.remove('dz-in', 'dz-glide', 'dz-over');
            el.style.left = at.x + 'px'; el.style.top = at.y + 'px';
            fly.appendChild(el);
          }
          c.el.remove();
          S.comps = S.comps.filter((k) => k !== c);
        }
        const vis = p.words.filter((w) => !w.el.classList.contains('off'));
        let tx, ty, fade = false;
        if (vis.length) { const at = rootXY(vis[0].el.getBoundingClientRect()); tx = at.x - SLIP.x; ty = at.y - SLIP.y; }
        else { const at = rootXY(paper.el.getBoundingClientRect()); tx = at.x + 40; ty = at.y + 8; fade = true; }
        el.classList.remove('up');
        void el.offsetWidth;
        el.classList.add('dz-home');
        el.style.left = tx + 'px'; el.style.top = ty + 'px';
        if (fade) el.style.opacity = '0';
        later(() => {
          el.remove();
          S.out[p.id] = false;
          p.words.forEach((w) => { w.el.classList.remove('dz-gone'); if (used) w.el.classList.add('dz-used'); });
          buildCuts();
        }, 470);
      }

      /* ---------- the question's words as tools ---------- */
      const has = (k) => S.comps.some((c) => c.kind === k);
      const done = (k) => S.comps.find((c) => c.kind === k && c.done);
      function combine(item, t) {
        const I = item.comp || item;          // the dragged thing (a bench component, or a fresh piece)
        const A = I.kind, B = t.kind;
        const is = (a, b) => (A === a && B === b) || (A === b && B === a);
        const one = (k) => (A === k ? I : t);
        const other = (k) => (A === k ? t : I);
        const onBench = (x) => !!x && !x.proxy && !!x.el && x.el.parentNode === canvas && x.x != null;
        const near = (...xs) => xs.find(onBench) || null;
        const pos = (x) => (onBench(x) ? { x: x.x, y: x.y, h: x.h } : null);
        const retire = (x, used) => { if (x === I) goHome(item, used); else goHome({ kind: x.kind, piece: x.piece, el: x.el, comp: x }, used); };
        const keep = () => back(item);
        const reject = (anchor, text) => { noteAt(onBench(anchor) ? anchor : near(t, I), text); back(item); L.sound('bad'); };
        removeHint();

        if (A === 'second' || B === 'second') {
          const s = one('second');
          noteAt(near(other('second'), s), 'Just which year. It doesn’t change the maths.');
          retire(s, false);
          if (s !== I) keep();
          return;
        }
        if (is('findQp', 'formula')) {
          const f = one('formula');
          if (has('deriv') || has('qp')) { reject(f, 'Q′(x) is already on your bench.'); return; }
          const at = pos(near(f, other('formula')));
          const src = f.proxy ? null : (f === I ? item.el : f.el);
          startDeriv(src, at);
          retire(one('findQp'), true);
          if (f === I) keep();
          return;
        }
        if (A === 'findQp' || B === 'findQp') { reject(other('findQp'), '“Find Q′(x)” works on Q(x). Drop it on the formula.'); return; }

        if (is('maximum', 'qp')) {
          const q = one('qp');
          if (has('eqn')) { reject(q, 'You’ve already set that up: look at your equation.'); return; }
          const at = pos(q);
          retire(one('maximum'), true);
          if (q === I) keep();
          startEqn(at);
          return;
        }
        if (is('maximum', 'formula')) { reject(one('formula'), has('qp') ? 'Use the slope: drop it on Q′(x).' : 'The top of Q is where its slope is 0. Find the slope first.'); return; }
        if (is('maximum', 'deriv')) { reject(one('deriv'), 'Finish the slope first.'); return; }
        if (A === 'maximum' || B === 'maximum') { reject(other('maximum'), '“Maximum” is about the slope. Find where Q′(x) fits.'); return; }

        if (is('valx', 'eqn')) {
          const e = one('eqn');
          if (!e.done) { reject(e, 'Finish the equation first.'); return; }
          if (has('x')) { reject(e, 'You’ve already started on x.'); return; }
          const at = pos(e);
          retire(one('valx'), true);
          if (e === I) keep();
          startX(at);
          return;
        }
        if (A === 'valx' || B === 'valx') { reject(other('valx'), 'You need an equation to solve. Where is the slope zero?'); return; }

        if (is('range', 'x')) {
          const x = one('x');
          if (!x.done) { reject(x, 'Find x first.'); return; }
          if (x.nl) { reject(x, 'Already checked: it’s inside.'); return; }
          retire(one('range'), true);
          if (x === I) keep();
          numberLine(x);
          return;
        }
        if (A === 'range' || B === 'range') { reject(other('range'), '0 ≤ x ≤ 7 is about x. Check your x with it.'); return; }

        if (is('x', 'formula')) {
          const x = one('x');
          if (!x.done) { reject(x, 'Find x first.'); return; }
          if (has('val')) { reject(x, 'It’s in already: look at Q(3.2).'); return; }
          const at = pos(near(x, one('formula')));
          keep();
          startVal(at);
          return;
        }
        if (is('x', 'qp')) { reject(one('qp'), 'Q′(3.2) is the slope there. You want the profit: Q.'); return; }
        if (is('x', 'eqn')) { reject(one('eqn'), 'That’s where x came from. Now put it into Q(x).'); return; }

        if (is('eur', 'val')) {
          const v = one('val');
          if (!v.done) { reject(v, 'Work out the profit first.'); return; }
          if (v.eur) { reject(v, 'It’s in millions already.'); return; }
          v.eur = true;
          retire(one('eur'), true);
          if (v === I) keep();
          aside(v, '= €11.86 million');
          return;
        }
        if (is('eur', 'x')) { reject(one('x'), 'x isn’t money: it counts phones.'); return; }
        if (is('tens', 'x')) {
          const x = one('x');
          if (!x.done) { reject(x, 'Find x first.'); return; }
          if (x.tens) { reject(x, 'Already done: 32,000 phones.'); return; }
          x.tens = true;
          retire(one('tens'), true);
          if (x === I) keep();
          aside(x, '→ 32,000 phones');
          return;
        }
        if (is('tens', 'val')) { reject(one('val'), 'That one’s for x, the number of phones.'); return; }
        if (TOOLS.includes(A) || TOOLS.includes(B)) { reject(TOOLS.includes(A) ? t : I, 'Those two don’t go together.'); return; }
        // two pieces of your own working: it just goes back
        L.sound('bad');
        keep();
      }

      /* ---------- differentiate: the formula splits into terms ---------- */
      function startDeriv(srcRoot, at) {
        const s = paper.scale();
        const el = L.h('div', 'dz-deriv');
        const parts = { A: ['fn:2'], B: ['fn:3', 'fn:4'], C: ['fn:5', 'fn:6'] };
        const lab = L.h('span', 'dz-lab hand');
        el.appendChild(lab);
        const terms = {};
        Object.keys(parts).forEach((k, i) => {
          const term = L.h('span', 'dz-term');
          term.style.gridColumn = i + 2;
          const slip = L.h('span', 'dz-slip dz-slip--sm');
          slip.appendChild(L.cutout(parts[k].map((key) => paper.word(key)), s));
          term.appendChild(slip);
          term.insertAdjacentHTML('beforeend', '<svg class="dz-down" viewBox="0 0 16 18" width="16" height="18" aria-hidden="true"><path d="M8 1 C7 6 9 10 8 15 M4 11 L8 16 L12 11" fill="none" stroke="var(--red)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>');
          el.appendChild(term);
          terms[k] = term;
        });
        const slots = {};
        Object.keys(parts).forEach((k, i) => {
          const sl = L.h('span', 'dz-slot hand');
          sl.style.gridColumn = i + 2;
          sl.setAttribute('role', 'button');
          sl.setAttribute('aria-label', 'Differentiate term ' + (i + 1));
          el.appendChild(sl);
          slots[k] = sl;
        });
        const c = addComp('deriv', el);
        settleNew(c, at ? at.x : 10, at ? at.y + at.h + 10 : 8);
        L.ink.write(lab, 'Q′(x) =', { cps: 24 });
        // the terms fly out of the formula they came from
        const srcEls = !srcRoot ? { A: [paper.word('fn:2').el], B: [paper.word('fn:4').el], C: [paper.word('fn:6').el] }
          : (() => { const q = srcRoot.querySelectorAll('.qw'); return { A: [q[2]], B: [q[4]], C: [q[6]] }; })();
        if (!L.reduce) Object.keys(terms).forEach((k, i) => {
          const sEl = srcEls[k][0]; if (!sEl) return;
          const a = sEl.getBoundingClientRect();
          const slip = terms[k].querySelector('.dz-slip');
          const b = slip.getBoundingClientRect();
          slip.style.transition = 'none';
          slip.style.transform = `translate(${a.left - b.left}px, ${a.top - b.top}px)`;
          void slip.offsetWidth;
          slip.style.transition = `transform .6s var(--ease) ${i * 70}ms`;
          slip.style.transform = '';
        });
        L.sound('snap');
        c.slots = Object.keys(slots).map((k) => ({
          el: slots[k], comp: c, key: k, value: '', done: false,
          judge: (v) => judgeTerm(k, v),
          onOk: () => { if (c.slots.every((x) => x.done)) later(() => fuse(c), 380); }
        }));
        later(() => openSlot(c.slots[0]), L.reduce ? 0 : 650);
      }
      function fuse(c) {
        // the three answers slide together, the 0 drops out: Q′(x) = −3x + 9.6
        const line = L.h('span', 'dz-txt hand');
        const parts = [['Q′(x) =', ''], ['−3x', 'a'], ['+ 9.6', 'b'], ['+ 0', 'z']];
        parts.forEach(([t, k]) => { const s = L.h('span', 'dz-fz' + (k ? ' dz-fz--' + k : ''), L.fmt(t)); line.appendChild(s); line.appendChild(document.createTextNode(' ')); });
        const before = c.slots.map((s) => s.el.getBoundingClientRect());
        c.el.classList.add('dz-fusing');
        const terms = c.el.querySelectorAll('.dz-term');
        terms.forEach((t, i) => { t.style.transition = `opacity .3s, transform .35s var(--ease) ${i * 40}ms`; t.style.opacity = '0'; t.style.transform = 'translateY(-10px) scale(.9)'; });
        later(() => {
          c.el.innerHTML = '';
          c.el.classList.remove('dz-deriv', 'dz-fusing');
          c.el.classList.add('dz-ink', 'dz-qp');
          c.el.appendChild(line);
          const fz = line.querySelectorAll('.dz-fz');
          [1, 2, 3].forEach((j, i) => {
            const a = before[i], b = fz[j].getBoundingClientRect();
            if (!a || L.reduce) return;
            fz[j].style.transform = `translate(${a.left - b.left}px, ${a.top - b.top}px)`;
            void fz[j].offsetWidth;
            fz[j].style.transition = 'transform .5s var(--ease)';
            fz[j].style.transform = '';
          });
          later(() => { const z = line.querySelector('.dz-fz--z'); if (z) z.classList.add('gone'); }, L.reduce ? 0 : 600);
          later(() => {
            const z = line.querySelector('.dz-fz--z'); if (z) { z.previousSibling && z.previousSibling.nodeType === 3 && z.previousSibling.remove(); z.remove(); }
            c.kind = 'qp'; c.done = true; c.text = QP_TEXT; c.slots = [];
            measure(c); makeRoom(c);
            tickOn(c);
            step('diff');
          }, L.reduce ? 0 : 1000);
          measure(c);
        }, L.reduce ? 0 : 330);
      }

      /* ---------- set it to zero, solve, substitute ---------- */
      function inkLine(lhs, slotLabel) {
        const el = L.h('div', 'dz-ink');
        const t = L.h('span', 'dz-txt hand');
        el.appendChild(t);
        const sl = L.h('span', 'dz-slot hand');
        sl.setAttribute('role', 'button');
        sl.setAttribute('aria-label', slotLabel);
        el.appendChild(document.createTextNode(' '));
        el.appendChild(sl);
        return { el, t, sl, lhs };
      }
      const below = (at, dy) => (at ? [at.x, at.y + at.h + (dy || 8)] : [12, 40]);
      function startEqn(at) {
        const o = inkLine('−3x + 9.6 =', 'Right-hand side of the equation');
        const c = addComp('eqn', o.el);
        settleNew(c, ...below(at));
        L.ink.write(o.t, o.lhs, { cps: 26 });
        slotFor(c, o.sl, (v) => {
          const r = L.math.judge('−3x+9.6=' + v);
          if (r.ok && r.step === 'zero') return { ok: true };
          return { ok: false, note: 'Maximum is the top of the hill. How steep is the very top?' };
        }, () => { c.done = true; c.text = '−3x + 9.6 = 0'; step('zero'); });
        later(() => openSlot(c.slots[0]), 500);
      }
      function startX(at) {
        const o = inkLine('x =', 'Value of x');
        const c = addComp('x', o.el);
        settleNew(c, ...below(at));
        L.ink.write(o.t, o.lhs, { cps: 24 });
        slotFor(c, o.sl, (v) => {
          const r = L.math.judge('x=' + v);
          if (r.ok && r.step === 'solve') return { ok: true, show: /^[0-9.]+$/.test(v) ? v : v + ' = 3.2' };
          return { ok: false, note: r.note || 'Put your x back into −3x + 9.6. Do you get 0?' };
        }, () => { c.done = true; step('solve'); });
        later(() => openSlot(c.slots[0]), 400);
      }
      function startVal(at) {
        const o = inkLine('Q(3.2) =', 'The maximum value of Q');
        const c = addComp('val', o.el);
        settleNew(c, ...below(at));
        L.ink.write(o.t, o.lhs, { cps: 26 });
        L.sound('snap');
        slotFor(c, o.sl, (v) => {
          const r = L.math.judge('Q(3.2)=' + v);
          if (r.ok && r.step === 'value') return { ok: true };
          if (r.ok && r.step === 'sub') return { ok: false, more: true, note: 'Right. Now work it out.' };
          return { ok: false, note: r.note || 'Put 3.2 in for every x in Q(x).' };
        }, () => { c.done = true; step('value'); });
        later(() => openSlot(c.slots[0]), 400);
      }
      function slotFor(c, el, judge, ok) {
        const sl = { el, comp: c, value: '', done: false, judge, onOk: ok };
        c.slots = [sl];
        return sl;
      }

      /* ---------- the pen: just write a line ---------- */
      function newLine() {
        if (S.settled) return;
        removeHint();
        const el = L.h('div', 'dz-ink dz-free');
        const sl = L.h('span', 'dz-slot dz-slot--wide hand');
        sl.setAttribute('role', 'button'); sl.setAttribute('aria-label', 'Your line of working');
        el.appendChild(sl);
        const c = addComp('line', el);
        settleNew(c, 12, Math.max(8, contentBottom(c) + 8));
        slotFor(c, sl, (v) => {
          const r = L.math.judge(v);
          if (r.ok && r.step === 'sub') return { ok: false, more: true, note: 'Right. Now work it out.' };
          if (r.ok && r.step === 'given') return { ok: true, plain: true };
          if (r.ok) return { ok: true, res: r };
          return { ok: false, note: r.note || 'Check that line.' };
        }, (v, out) => {
          c.done = true;
          if (out.plain) { c.kind = 'given'; noteAt(c, 'That’s Q(x) itself. Now do something with it.'); return; }
          const r = out.res;
          const map = { diff: 'qp', zero: 'eqn', solve: 'x', value: 'val' };
          c.kind = map[r.step] || 'line';
          if (c.kind === 'qp') c.text = v;
          step(r.step);
        });
        openSlot(c.slots[0]);
      }
      pen.addEventListener('click', newLine);

      /* ---------- slots and the keypad ---------- */
      function openSlot(sl) {
        if (!sl || sl.done || S.settled) return;
        if (S.active === sl && L.keypad.isOpen) return;
        clearNote();
        if (S.active) S.active.el.classList.remove('on');
        S.active = sl;
        sl.el.classList.add('on');
        sl.el.classList.remove('bad');
        L.keypad.open({
          value: sl.value,
          onChange(v) { sl.value = v; L.typed(sl.el, pretty(v), ''); measure(sl.comp); },
          onEnter(v) { submit(sl, v); },
          onClose() {
            sl.el.classList.remove('on');
            if (!sl.done) sl.el.innerHTML = sl.value ? L.fmt(pretty(sl.value)) : '';
            if (S.active === sl) S.active = null;
            if (S.alive) { paper.show(ALL); later(pan, 320); }
          }
        });
        paper.show(FOLD);
        later(pan, 60); later(pan, 340);
      }
      function submit(sl, v) {
        if (!v) return;
        const res = sl.judge(v);
        if (res.ok) {
          sl.done = true;
          sl.el.classList.remove('on', 'bad');
          sl.el.classList.add('ok');
          sl.el.innerHTML = L.fmt(pretty(res.show || v));
          measure(sl.comp);
          L.sound('good'); L.buzz(12);
          if (sl.comp.kind !== 'deriv') tickOn(sl.comp);
          else tickSlot(sl);
          clearNote();
          sl.onOk(v, res);
          const next = sl.comp.slots.find((x) => !x.done);
          if (next) openSlot(next); else L.keypad.close();
          makeRoom(sl.comp);
          return;
        }
        if (res.more) {
          noteAt(sl.comp, res.note, { prof: false, slot: sl });
          sl.value = v + '=';
          L.keypad.set(sl.value);
          return;
        }
        sl.el.classList.remove('bad'); void sl.el.offsetWidth; sl.el.classList.add('bad');
        L.sound('bad'); L.buzz(20);
        noteAt(sl.comp, res.note, { prof: sl.comp.kind === 'deriv' ? false : true, slot: sl, keep: true });
      }
      function tickOn(c) {
        const svg = L.ink.layer(c.el, 'dz-tickl');
        const t = c.el.querySelector('.dz-slot.ok, .dz-txt');
        const right = c.slots && c.slots[0] && c.slots[0].done ? c.slots[0].el.offsetLeft + c.slots[0].el.offsetWidth : (t ? t.offsetLeft + t.offsetWidth : c.el.offsetWidth);
        const mid = t ? t.offsetTop + t.offsetHeight / 2 : c.el.offsetHeight / 2;
        L.ink.tick(svg, right + 16, mid, { color: 'var(--red)', w: 2.6 });
      }
      function tickSlot(sl) {
        const svg = L.ink.layer(sl.comp.el, 'dz-tickl');
        L.ink.tick(svg, sl.el.offsetLeft + sl.el.offsetWidth - 2, sl.el.offsetTop + 4, { color: 'var(--red)', w: 2.2 });
      }

      /* ---------- marks ---------- */
      function step(s) {
        if (!s || S.steps.has(s)) return;
        S.steps.add(s);
        marks.set(L.math.marksFor(S.steps));
        if (['diff', 'zero', 'solve', 'value'].every((k) => S.steps.has(k))) later(settle, 1700);
      }

      /* ---------- extras: number line, euro, phones ---------- */
      function numberLine(c) {
        c.nl = true;
        const NS = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('class', 'dz-nl'); svg.setAttribute('viewBox', '0 0 176 40'); svg.setAttribute('width', '150'); svg.setAttribute('height', '34');
        const sl0 = c.slots[0] && c.slots[0].el;
        if (sl0 && sl0.nextSibling) c.el.insertBefore(svg, sl0.nextSibling); else c.el.appendChild(svg);
        const X = (v) => 10 + v * 20;
        L.ink.path(svg, `M${X(0) - 4},22 C60,21.2 110,22.8 ${X(7) + 4},22`, { color: 'var(--ink)', w: 1.8, dur: 380 });
        let d = '';
        for (let i = 0; i <= 7; i++) d += `M${X(i)},${i === 0 || i === 7 ? 15 : 18} L${X(i)},${i === 0 || i === 7 ? 29 : 26} `;
        L.ink.path(svg, d, { color: 'var(--ink)', w: 1.6, dur: 300, delay: 300 });
        [['0', 0], ['7', 7]].forEach(([t, v]) => { const tx = document.createElementNS(NS, 'text'); tx.setAttribute('x', X(v)); tx.setAttribute('y', 39); tx.setAttribute('class', 'dz-nlt'); tx.textContent = t; svg.appendChild(tx); });
        const dot = document.createElementNS(NS, 'circle');
        dot.setAttribute('cx', X(3.2)); dot.setAttribute('cy', 22); dot.setAttribute('r', 4.5); dot.setAttribute('class', 'dz-nld');
        svg.appendChild(dot);
        const lb = document.createElementNS(NS, 'text'); lb.setAttribute('x', X(3.2)); lb.setAttribute('y', 11); lb.setAttribute('class', 'dz-nlt dz-nlt--x'); lb.textContent = '3.2'; svg.appendChild(lb);
        later(() => L.ink.tick(svg, X(7) + 18, 20, { color: 'var(--red)', w: 2.4 }), 900);
        measure(c); makeRoom(c);
        L.sound('good');
      }
      function aside(c, text) {
        const a = L.h('div', 'dz-aside hand');
        c.el.appendChild(a);
        L.ink.write(a, text, { cps: 26 }).then(() => { measure(c); makeRoom(c); });
        measure(c); makeRoom(c);
        L.sound('good');
      }

      /* ---------- notes from the professor ---------- */
      function clearNote() {
        clearTimeout(S.noteT);
        if (S.note) { const n = S.note.el; n.classList.add('fade'); setTimeout(() => n.remove(), 400); S.note = null; }
      }
      function noteAt(anchor, text, o) {
        o = o || {};
        clearNote();
        const n = L.note(canvas, text, { color: 'red', prof: o.prof !== false, cps: 40 });
        n.el.classList.add('dz-note');
        const W = canvas.clientWidth, st = bench.scrollTop, bh = bench.clientHeight;
        let ax = 10, ay = st + 8, ah = 0;
        if (anchor && anchor.el && anchor.el.parentNode === canvas) { ax = anchor.x; ay = anchor.y; ah = anchor.h; }
        if (o.slot) ax = anchor.x + o.slot.el.offsetLeft - 6;
        const nw = n.el.offsetWidth, nh = n.el.offsetHeight;
        const boxes = S.comps.filter((c) => c.el.parentNode === canvas).map((c) => ({ x: c.x, y: c.y, w: c.w, h: c.h }));
        boxes.push({ x: markHost.offsetLeft - 6, y: st + markHost.offsetTop - 4, w: markHost.offsetWidth + 12, h: markHost.offsetHeight + 8 });
        const clear = (x, y) => boxes.every((b) => x + nw <= b.x || x >= b.x + b.w || y + nh <= b.y || y >= b.y + b.h);
        const inView = (y) => y >= st + 2 && y + nh <= st + bh - 2;
        const fitX = (x) => clamp(x, 6, Math.max(6, W - nw - 6));
        const cands = [[ax, ay + ah + 4], [ax, ay - nh - 4], [8, ay + ah + 4], [8, ay - nh - 4]];
        for (let y = ay + ah + 10; y < st + bh - nh; y += 12) cands.push([8, y]);
        let pick = cands.map(([x, y]) => [fitX(x), y]).find(([x, y]) => inView(y) && clear(x, y));
        if (!pick) {
          pick = [fitX(ax), ay + ah + 4 + nh > st + bh ? Math.max(st + 4, ay - nh - 4) : ay + ah + 4];
          n.el.classList.add('dz-note--over');
        }
        n.el.style.left = pick[0] + 'px';
        n.el.style.top = pick[1] + 'px';
        S.note = n;
        S.noteT = later(clearNote, o.keep ? 9000 : 4800);
        return n;
      }
      function removeHint() {
        if (!S.hint) return;
        const h = S.hint.el; S.hint = null;
        h.classList.add('fade'); setTimeout(() => h.remove(), 400);
      }

      /* ---------- tapping components ---------- */
      function tapComp(c) {
        const open = c.slots && c.slots.find((s) => !s.done);
        if (open) { openSlot(open); return; }
        if (c.kind === 'eqn' && c.done && !has('x')) { startX({ x: c.x, y: c.y, h: c.h }); return; }
        wiggle(c.el);
      }

      /* ---------- the end: everything settles into the exam's answer box ---------- */
      function sprite(x0, x1, y0, y1) {
        const s = paper.scale();
        const box = L.h('span', 'qcut');
        const p = L.h('span', 'qw');
        const st = p.style;
        st.left = '0px'; st.top = '0px';
        st.width = ((x1 - x0) * s).toFixed(2) + 'px'; st.height = ((y1 - y0) * s).toFixed(2) + 'px';
        st.backgroundSize = (L.PW * s).toFixed(2) + 'px auto';
        st.backgroundPosition = (-x0 * s).toFixed(2) + 'px ' + (-y0 * s).toFixed(2) + 'px';
        box.style.width = st.width; box.style.height = st.height;
        box.appendChild(p);
        return box;
      }
      function settle() {
        if (S.settled) return;
        S.settled = true;
        L.keypad.close();
        clearNote();
        bwrap.classList.add('dz-done');
        // pieces of the paper go home
        S.comps.filter((c) => c.piece).forEach((c) => goHome({ kind: c.kind, piece: c.piece, el: c.el, comp: c }, c.kind !== 'second' && c.kind !== 'formula'));
        const pick = (k) => S.comps.find((c) => c.kind === k && c.done);
        const qp = pick('qp'), eq = pick('eqn'), x = pick('x'), v = pick('val');
        const keepSet = new Set([qp, eq, x, v].filter(Boolean));
        S.comps.filter((c) => !c.piece && !keepSet.has(c)).forEach((c) => { c.el.classList.add('dz-out'); later(() => c.el.remove(), 400); });
        S.comps = S.comps.filter((c) => keepSet.has(c));
        const rows = [
          ['label', sprite(342, 468, 1030, 1092)], qp, eq,
          ['label', sprite(340, 532, 1452, 1510)], x,
          ['label', L.cutout([paper.word('qii:0')], paper.scale())], v
        ];
        let y = 8;
        rows.forEach((r, i) => {
          if (Array.isArray(r)) {
            const el = L.h('div', 'dz-label');
            el.appendChild(r[1]);
            el.style.left = '10px'; el.style.top = y + 'px';
            el.style.animationDelay = (i * 60) + 'ms';
            canvas.appendChild(el);
            y += 22;
          } else if (r) {
            r.el.querySelectorAll('.dz-tickl').forEach((t) => t.remove());
            measure(r);
            place(r, 26, y, true);
            y += r.h + 4;
          }
        });
        const H = S.base || bench.clientHeight;
        const need = y + 40;
        S.scale = need > H ? Math.max(0.74, H / need) : 1;
        canvas.style.height = Math.max(H, need) + 'px';
        canvas.style.transform = S.scale !== 1 ? `scale(${S.scale})` : '';
        bench.scrollTo({ top: 0, behavior: 'smooth' });
        later(() => {
          [qp, eq, x, v].filter(Boolean).forEach((c, i) => later(() => tickOn(c), i * 140));
          const n = L.note(canvas, 'All four steps. That’s the full 15.', { color: 'red', cps: 34 });
          n.el.classList.add('dz-note', 'dz-note--end');
          n.el.style.left = '10px';
          n.el.style.top = (y + 2) + 'px';
        }, 650);
      }

      /* ---------- pan the bench so the line you're writing stays in view ---------- */
      function pan() {
        if (!S.alive || S.settled) return;
        const a = S.active && S.active.comp;
        if (!a) return;
        const bh = bench.clientHeight, st = bench.scrollTop;
        let top = st;
        if (a.y + a.h + 56 > st + bh) top = a.y + a.h + 56 - bh;
        if (a.y - 6 < top) top = Math.max(0, a.y - 6);
        if (Math.abs(top - st) > 1) bench.scrollTo({ top, behavior: L.reduce ? 'auto' : 'smooth' });
      }
      const ro = new ResizeObserver(() => {
        if (!L.keypad.isOpen || !S.base) {
          S.base = bench.clientHeight;
          S.comps.forEach((c) => { if (c.el.parentNode !== canvas) return; measure(c); const x = clamp(c.x, 4, Math.max(4, canvas.clientWidth - c.w - 4)); if (x !== c.x) place(c, x, c.y); });
          if (!S.settled) grow();
        }
        pan();
      });
      ro.observe(bench);

      /* ---------- first time: one hint, and the cut lines show once ---------- */
      later(() => {
        S.hint = L.note(canvas, 'Pull what you need out of the question.', { color: 'red', cps: 30 });
        S.hint.el.classList.add('dz-note', 'dz-hint');
        S.hint.el.style.left = '10px'; S.hint.el.style.top = '12px';
      }, 450);
      later(() => { paper.el.classList.add('dz-flash'); later(() => paper.el.classList.remove('dz-flash'), 2600); }, 1500);

      return {
        pause() { if (S.active) L.keypad.close(); },
        resume() { pan(); },
        destroy() { S.alive = false; ro.disconnect(); S.timers.forEach(clearTimeout); clearTimeout(S.noteT); }
      };
    }
  });
})();
