/* Prototype 1: X-ray.
   Hold anywhere on the question: a lens opens just above your finger and shows the paper as an X-ray film,
   with the hidden working under each phrase (notes, arrows, little sketches) drawing itself in.
   A quick tap on a phrase keeps its note on the paper in red pen. The answer sheet sits underneath. */
(function () {
  'use strict';
  const L = window.Lab;
  if (!L) return;
  const h = L.h;
  const NS = 'http://www.w3.org/2000/svg';
  const RED = '#BF1A2C', FILM_INK = '#FFE39A', FILM_LINE = '#8FD3FF';
  const ALL = ['b', 'fn', 'where', 'qi', 'qii'];
  const FOLDED = ['fn', 'qi', 'qii'];
  const PEEK = 86;          // how much of the answer sheet shows when it's down
  const HOLD_MS = 160;      // press this long (or start dragging) to open the lens
  const LIFT = 80;          // the lens sits this far above the finger

  // What each phrase shows under the X-ray: the meaning and the method, never the results.
  const ANNO = {
    fnQ: { text: 'the profit, year two. Everything comes from this line' },
    Qx: { text: 'Q(x) = profit, in € millions' },
    tA: { text: 'minus in front: ∩ shape, a hill, so it has a top', sk: 'cap' },
    tB: { text: 'x on its own: its slope is just the number' },
    tC: { text: 'a number alone: slope 0, it vanishes when you differentiate' },
    eur: { text: 'Q = 1 means €1 million: (ii) is in € millions' },
    tens: { text: 'x = 1 means 10,000 phones' },
    range: { text: 'your x must land between 0 and 7: check it', sk: 'line' },
    real: { text: 'any decimal is allowed, like 2.5' },
    findQp: { text: 'Q′(x) = the slope of Q.<br>Bring the power down, take one off:<br>ax<sup>n</sup> → n·a·x<sup>n−1</sup>', html: true, w: 250 },
    hence: { text: 'use what you just found, don’t start again' },
    valx: { text: 'the x at the very top, where the slope is 0' },
    maxQ: { text: 'maximum = top of the hill = slope 0, so set Q′(x) = 0', sk: 'hill' },
    maxVal: { text: 'the maximum VALUE is the height at the top: put your x into Q, not Q′', sk: 'hill2', w: 250 },
    second: { text: 'just which year. Nothing to do here.', quiet: true }
  };
  const ALIAS = { tBs: 'tB', tCs: 'tC', hence2: 'maxVal' };
  // A wrong line makes the phrase that explains it glint, inviting an X-ray there
  const GLINT_FOR = { diffbad: 'findQp', set0bad: 'maxQ', Qzero: 'maxQ', xbad: 'range', slope: 'maxVal', vbad: 'maxVal', arith: 'maxVal', copy: 'fnQ' };
  // The printed labels of the real answer boxes on page 21 (page px)
  const LABELS = {
    i: { x0: 291, x1: 331, y0: 913, y1: 968, line: 'xl-i', i: 0 },
    qp: { x0: 351, x1: 465, y0: 1034, y1: 1092, line: 'xl-q', i: 0 },
    vx: { x0: 341, x1: 532, y0: 1456, y1: 1502, line: 'xl-v', i: 0 },
    ii: { x0: 291, x1: 341, y0: 1619, y1: 1671, line: 'xl-2', i: 0 }
  };

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function wordRect(w) {
    const s = w.el.style;
    return { left: parseFloat(s.left) || 0, top: parseFloat(s.top) || 0, width: parseFloat(s.width) || 0, height: parseFloat(s.height) || 0 };
  }
  function union(rs) {
    let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
    rs.forEach((q) => { l = Math.min(l, q.left); t = Math.min(t, q.top); r = Math.max(r, q.left + q.width); b = Math.max(b, q.top + q.height); });
    return { left: l, top: t, right: r, bottom: b, width: r - l, height: b - t, cx: (l + r) / 2, cy: (t + b) / 2 };
  }
  // Typed text spaced for reading: spaces round = and the + − between terms
  function pretty(str) {
    let out = '';
    for (const c of String(str)) {
      if (c === '=') { out += ' = '; continue; }
      if (c === '+' || c === '−') {
        const prev = out.replace(/\s+$/, '').slice(-1);
        out += (!prev || '=(×÷'.includes(prev)) ? c : ' ' + c + ' ';
        continue;
      }
      out += c;
    }
    return out.replace(/\s+/g, ' ').trim();
  }
  function svgEl(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    Object.keys(attrs).forEach((k) => e.setAttribute(k, attrs[k]));
    if (parent) parent.appendChild(e);
    return e;
  }
  // Little sketches drawn under a note
  function sketch(host, kind, col, delay) {
    const dims = { cap: [64, 34], hill: [118, 50], hill2: [118, 54], line: [124, 40] }[kind];
    if (!dims) return;
    const svg = svgEl('svg', { class: 'xr-sk', width: dims[0], height: dims[1], viewBox: `0 0 ${dims[0]} ${dims[1]}` }, host);
    const draw = (d, o) => L.ink.path(svg, d, Object.assign({ color: col, w: 2, dur: 420, delay }, o || {}));
    const txt = (x, y, s, size, extra) => {
      const t = svgEl('text', { x, y, fill: col, 'font-family': 'Caveat, cursive', 'font-weight': 600, 'font-size': size || 16, class: 'xr-sk-t' }, svg);
      t.textContent = s;
      t.style.animationDelay = (delay + (extra || 380)) + 'ms';
    };
    if (kind === 'cap') {
      draw('M6,30 C18,0 46,0 58,30');
      draw('M24,7.5 L40,7.5', { w: 1.4, delay: delay + 380, dur: 200 });
      txt(44, 12, 'top', 15);
    } else if (kind === 'hill') {
      draw('M6,46 C34,-6 70,-6 98,46');
      draw('M30,7 L74,7', { w: 1.6, delay: delay + 360, dur: 240 });
      draw('M52,7 L52.1,7', { w: 6, delay: delay + 560, dur: 60 });
      txt(78, 12, 'slope 0', 15, 560);
    } else if (kind === 'hill2') {
      draw('M4,50 L110,50', { w: 1.2 });
      draw('M8,50 C34,-4 68,-4 94,50', { delay: delay + 120 });
      draw('M51,48 L51,10', { w: 1.6, delay: delay + 480, dur: 240 });
      draw('M46,15 L51,9 L56,15', { w: 1.6, delay: delay + 700, dur: 120 });
      txt(57, 34, 'height = Q', 15, 640);
    } else if (kind === 'line') {
      draw('M6,20 L118,20', { w: 1.6 });
      draw('M12,13 L12,27 M110,13 L110,27', { w: 1.6, delay: delay + 260, dur: 200 });
      draw('M12,20 L110,20', { w: 5, delay: delay + 420, dur: 380, cls: 'xr-band' });
      txt(8, 39, '0', 16, 300); txt(106, 39, '7', 16, 300); txt(53, 12, 'x?', 16, 700);
    }
  }

  L.register({
    id: 'xray', n: 1, name: 'X-ray', short: 'X-ray',
    about: 'Hold anywhere on the question to see through it: a lens opens above your finger and the working hidden under each phrase draws itself in. Tap a phrase to keep its note in red. Your answer sheet slides up from below.',
    mount(root) {
      const desk = h('div', 'xr-desk');
      const wrap = h('div', 'xr-wrap');
      desk.appendChild(wrap);
      root.appendChild(desk);

      // the paper you read, and the same paper again as X-ray film for the lens
      const paper = L.paper(wrap, { font: 16.5 });
      paper.el.classList.add('xr-paper');
      const foot = h('div', 'xr-foot');
      paper.el.appendChild(foot);
      const veil = h('div', 'xr-veil');
      const fx = h('div', 'xr-fx');            // glints and the faint red underlines of phrases you've seen
      const seenSvg = L.ink.layer(fx);
      const tap = h('div', 'xr-tap');          // a note kept on the paper in red
      const tapSvg = L.ink.layer(tap);
      const film = h('div', 'xr-film');
      film.setAttribute('aria-hidden', 'true');
      const glow = h('div', 'xr-hotglow');
      film.appendChild(glow);
      const fpaper = L.paper(film, { font: 16.5 });
      const fStatic = L.ink.layer(film, 'xr-fstatic');
      const fActive = L.ink.layer(film);
      const fNotes = h('div', 'xr-fnotes');
      film.appendChild(fNotes);
      const rim = h('div', 'xr-rim');
      const reach = h('div', 'xr-reach');      // a strip of desk under the paper that also starts the lens, so the last lines can be reached
      wrap.append(veil, fx, tap, film, rim, reach);

      // the answer sheet: the real answer boxes' printed labels, typed lines, the mark
      const sheet = h('div', 'xr-sheet');
      const head = h('div', 'xr-head');
      const grab = h('div', 'xr-grab');
      const headLab = h('div', 'xr-headlab');
      head.append(grab, headLab);
      const body = h('div', 'xr-sbody');
      const box1 = h('div', 'xr-box'), sec2 = h('div', 'xr-sec'), box2 = h('div', 'xr-box'), end = h('div', 'xr-end');
      body.append(box1, sec2, box2, end);
      sheet.append(head, body);
      root.appendChild(sheet);
      const marks = L.marks(head);
      marks.el.setAttribute('aria-label', 'Your mark out of 15');

      const lines = [
        { box: box1, label: 'qp', ph: 'write here' }, { box: box1 }, { box: box1 },
        { box: box1, label: 'vx' }, { box: box2 }, { box: box2 }
      ].map((o, i) => {
        const row = h('div', 'xr-ln');
        const lab = h('span', 'xr-ln-lab');
        const t = h('div', 'xr-ln-t');
        const mk = h('div', 'xr-ln-mk');
        const svg = L.ink.layer(mk);
        const note = h('div', 'xr-ln-n');
        note.hidden = true;
        row.append(lab, t, mk);
        o.box.append(row, note);
        row.setAttribute('role', 'button');
        row.setAttribute('aria-label', 'Answer line ' + (i + 1));
        const ln = Object.assign(o, { i, row, lab, t, mk, svg, note, txt: '', res: null, judged: null });
        row.addEventListener('click', () => activate(ln));
        return ln;
      });

      let spots = [];
      let seen = new Set();
      let folded = false, footGone = false, footStage = 0;
      let firstLayout = true, timers = [];
      let lastW = 0, labelS = 0;
      let active = null, done = false;
      let sheetState = 'peek', sheetY = 0, dragging = false;
      let tapSpot = null;
      const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };

      /* ---------- spots: each tagged phrase on each line ---------- */
      function computeSpots() {
        const map = new Map();
        paper.words.forEach((w) => {
          if (!w.tag || w.el.classList.contains('off')) return;
          const t = ALIAS[w.tag] || w.tag;
          if (!ANNO[t]) return;
          const id = w.line + ':' + t;
          if (!map.has(id)) map.set(id, { id, tag: t, line: w.line, words: [] });
          map.get(id).words.push(w);
        });
        spots = [...map.values()];
        spots.forEach((s) => {
          const byRow = new Map();
          s.words.forEach((w) => { const r = wordRect(w); const k = Math.round(r.top); if (!byRow.has(k)) byRow.set(k, []); byRow.get(k).push(r); });
          s.rows = [...byRow.keys()].sort((a, b) => a - b).map((k) => union(byRow.get(k)));
          s.r = union(s.rows.map((q) => ({ left: q.left, top: q.top, width: q.width, height: q.height })));
        });
        return spots.map((q) => q.id + q.rows.map((r) => [r.left, r.top, r.width].map(Math.round).join(',')).join('|')).join(';');
      }
      function distTo(s, x, y) {
        let d = Infinity;
        s.rows.forEach((r) => { d = Math.min(d, Math.hypot(Math.max(r.left - x, 0, x - r.right), 1.4 * Math.max(r.top - y, 0, y - r.bottom))); });
        return d;
      }
      function spotAt(x, y, tol) {
        let best = null, bd = Infinity;
        spots.forEach((s) => { const d = distTo(s, x, y); if (d < bd) { bd = d; best = s; } });
        return bd <= tol ? best : null;
      }
      const shrink = (r) => ({ left: r.left + 2, top: r.top + 1, width: r.width - 4, height: r.height - 2 });

      /* ---------- a note beside a phrase (in the film, or in red on the paper) ---------- */
      function makeNote(layer, svg, spot, mode) {
        const a = ANNO[spot.tag];
        const W = wrap.clientWidth, H = wrap.clientHeight;
        const el = h('div', 'xr-n xr-n--' + mode + (a.quiet ? ' xr-n--quiet' : ''));
        const t = h('span', 'xr-n-t');
        el.appendChild(t);
        el.style.maxWidth = Math.min(W - 20, a.w || 216) + 'px';
        layer.appendChild(el);
        const film = mode === 'film';
        const cps = film ? 52 : 40;
        L.ink.write(t, a.text, { html: !!a.html, cps, pen: !film });
        const plain = a.text.replace(/<[^>]+>/g, '');
        if (a.sk) sketch(el, a.sk, film ? FILM_LINE : RED, Math.min(1100, plain.length / cps * 1000));
        // place it above the phrase if it fits, else below
        const r = spot.r, nw = el.offsetWidth, nh = el.offsetHeight, gap = 16;
        const up = r.top, down = H - r.bottom;
        const above = up >= nh + gap ? true : down >= nh + gap ? false : up > down;
        const top = clamp(above ? r.top - gap - nh : r.bottom + gap, 2, Math.max(2, H - nh - 2));
        const left = clamp(r.cx - nw / 2, 8, Math.max(8, W - nw - 8));
        el.style.left = left + 'px'; el.style.top = top + 'px';
        const nr = { left, top, width: nw, height: nh, right: left + nw, bottom: top + nh };
        const col = film ? FILM_INK : RED;
        spot.rows.forEach((rr, k) => L.ink.ring(svg, shrink(rr), { color: col, w: film ? 1.8 : 2, dur: 460, delay: k * 200 }));
        const tr = above ? spot.rows[0] : spot.rows[spot.rows.length - 1];
        const ax = clamp(tr.cx, left + 14, left + nw - 14);
        const p = above ? [ax, nr.bottom + 2] : [ax, nr.top - 2];
        const q = above ? [tr.cx + 4, tr.top - 4] : [tr.cx + 4, tr.bottom + 4];
        let arrow = null;
        if (Math.abs(q[1] - p[1]) > 8) arrow = L.ink.arrow(svg, p, q, { color: film ? FILM_LINE : RED, w: 1.6, dur: 300, delay: 200, bend: (q[0] > p[0] ? -1 : 1) * 10 });
        return { el, rect: nr, arrow };
      }

      /* ---------- the lens ---------- */
      const lens = { since: 0, on: false, closing: false, x: 0, y: 0, w: 0, h: 0, tx: 0, ty: 0, tw: 0, th: 0, raf: 0, spot: null, note: null, px: 0, py: 0 };
      function lensBase() { return { w: Math.min(wrap.clientWidth - 12, 340), h: 128 }; }
      function lensTarget() {
        const W = wrap.clientWidth, H = wrap.clientHeight;
        const b = lensBase();
        let cx = lens.px, cy = lens.py, tw = b.w, th = b.h;
        if (lens.spot && lens.note) {
          const r = lens.spot.r, n = lens.note.rect;
          const u = union([{ left: r.left, top: r.top, width: r.width, height: r.height }, n]);
          cx = cx + (u.cx - cx) * 0.8;
          cy = cy + (u.cy - cy) * 0.85;
          th = clamp(u.height + 40, 128, 280);
          tw = Math.max(tw, Math.min(W - 8, u.width + 44));
        }
        cx = tw >= W - 8 ? W / 2 : clamp(cx, tw / 2 + 4, W - tw / 2 - 4);
        cy = clamp(cy, Math.min(th / 2 - 14, H / 2), Math.max(H - th / 2 + 14, H / 2));
        lens.tx = cx; lens.ty = cy; lens.tw = tw; lens.th = th;
      }
      function applyLens() {
        const W = wrap.clientWidth, H = wrap.clientHeight;
        const l = lens.x - lens.w / 2, t = lens.y - lens.h / 2, rr = Math.min(lens.h / 2, 58);
        film.style.clipPath = `inset(${t.toFixed(1)}px ${(W - l - lens.w).toFixed(1)}px ${(H - t - lens.h).toFixed(1)}px ${l.toFixed(1)}px round ${rr.toFixed(1)}px)`;
        rim.style.transform = `translate(${l.toFixed(1)}px, ${t.toFixed(1)}px)`;
        rim.style.width = lens.w.toFixed(1) + 'px';
        rim.style.height = lens.h.toFixed(1) + 'px';
        rim.style.borderRadius = rr.toFixed(1) + 'px';
        rim.style.opacity = Math.min(1, lens.w / 80).toFixed(2);
      }
      function frame() {
        const k = L.reduce ? 1 : 0.3, ks = L.reduce ? 1 : 0.22;
        lens.x += (lens.tx - lens.x) * k;
        lens.y += (lens.ty - lens.y) * k;
        lens.w += (lens.tw - lens.w) * ks;
        lens.h += (lens.th - lens.h) * ks;
        applyLens();
        if (lens.closing && lens.w < 6) {
          lens.raf = 0; lens.closing = false;
          film.classList.remove('on'); rim.classList.remove('on');
          setSpot(null);
          return;
        }
        lens.raf = requestAnimationFrame(frame);
      }
      function openLens() {
        if (lens.on) return;
        lens.on = true; lens.closing = false;
        clearTap();
        wrap.classList.add('xr-scanning');
        film.classList.add('on'); rim.classList.add('on');
        lens.x = lens.px; lens.y = lens.py; lens.w = 30; lens.h = 30;
        pick();
        lensTarget();
        if (!lens.raf) lens.raf = requestAnimationFrame(frame);
        L.buzz(10); L.sound('tick');
      }
      function closeLens(now) {
        if (!lens.on) return;
        lens.on = false;
        wrap.classList.remove('xr-scanning');
        if (lens.spot && performance.now() - lens.since > 450) markSeen(lens.spot, true);
        if (now) {
          if (lens.raf) cancelAnimationFrame(lens.raf);
          lens.raf = 0; lens.closing = false; lens.w = lens.h = 0;
          film.classList.remove('on'); rim.classList.remove('on');
          setSpot(null);
          return;
        }
        lens.closing = true; lens.tw = 0; lens.th = 0; lens.tx = lens.x; lens.ty = lens.y;
        if (footStage === 1) hint2();
      }
      function pick() {
        let s = lens.spot && distTo(lens.spot, lens.px, lens.py) <= 12 ? lens.spot : spotAt(lens.px, lens.py, 20);
        if (!s && lens.spot && distTo(lens.spot, lens.px, lens.py) <= 26) s = lens.spot;
        setSpot(s);
      }
      function setSpot(s) {
        if (lens.spot === s) return;
        if (lens.spot) {
          lens.spot.words.forEach((w) => { const fw = fpaper.word(w.key); if (fw) fw.el.classList.remove('xr-hot'); });
          if (performance.now() - lens.since > 450) markSeen(lens.spot, true);
        }
        const old = lens.note;
        if (old) { old.el.classList.add('out'); setTimeout(() => old.el.remove(), 200); }
        L.ink.clear(fActive);
        lens.note = null;
        lens.spot = s;
        glow.classList.toggle('on', !!s);
        if (!s) return;
        lens.since = performance.now();
        s.words.forEach((w) => { const fw = fpaper.word(w.key); if (fw) fw.el.classList.add('xr-hot'); });
        const r = s.r;
        glow.style.left = (r.left - 14) + 'px'; glow.style.top = (r.top - 10) + 'px';
        glow.style.width = (r.width + 28) + 'px'; glow.style.height = (r.height + 20) + 'px';
        lens.note = makeNote(fNotes, fActive, s, 'film');
        L.sound('pen');
      }

      /* ---------- pressing the paper: hold for the lens, tap for a red note ---------- */
      let press = null;
      wrap.addEventListener('contextmenu', (e) => e.preventDefault());
      wrap.addEventListener('pointerdown', (e) => {
        if (e.button > 0 || press) return;
        const R = wrap.getBoundingClientRect();
        press = { id: e.pointerId, R, x0: e.clientX, y0: e.clientY, moved: false, timer: 0 };
        try { wrap.setPointerCapture(e.pointerId); } catch (err) { /* old browsers */ }
        aim(e.clientX, e.clientY);
        press.timer = setTimeout(() => { if (press) openLens(); }, HOLD_MS);
      });
      wrap.addEventListener('pointermove', (e) => {
        if (!press || e.pointerId !== press.id) return;
        if (!press.moved && Math.hypot(e.clientX - press.x0, e.clientY - press.y0) > 8) {
          press.moved = true;
          clearTimeout(press.timer);
          openLens();
        }
        aim(e.clientX, e.clientY);
        if (lens.on) { pick(); lensTarget(); }
      });
      const release = (e) => {
        if (!press || e.pointerId !== press.id) return;
        clearTimeout(press.timer);
        const wasLens = lens.on, moved = press.moved, R = press.R;
        press = null;
        if (wasLens) { closeLens(); return; }
        if (!moved && e.type === 'pointerup') onTap(e.clientX - R.left, e.clientY - R.top);
      };
      wrap.addEventListener('pointerup', release);
      wrap.addEventListener('pointercancel', release);
      function aim(cx, cy) {
        const R = press ? press.R : wrap.getBoundingClientRect();
        const fx0 = cx - R.left, fy0 = cy - R.top;
        const lift = clamp(fy0 - 8, 24, LIFT);   // near the top the lens comes closer, so the first line can be reached
        lens.px = fx0; lens.py = fy0 - lift;
      }

      function onTap(x, y) {
        const s = spotAt(x, y, 8);
        if (!s || (tapSpot && tapSpot.id === s.id)) { clearTap(); return; }
        clearTap();
        tapSpot = s;
        paper.el.classList.add('xr-dim');
        // light up the phrase, and any small words caught inside it (Hence, find the maximum value of Q(x).)
        paper.words.forEach((w) => {
          if (w.el.classList.contains('off')) return;
          const r = wordRect(w), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
          if (s.words.includes(w) || s.rows.some((q) => cx > q.left && cx < q.right && cy > q.top && cy < q.bottom)) w.el.classList.add('xr-on');
        });
        makeNote(tap, tapSvg, s, 'red');
        markSeen(s, true);
        L.sound('pen'); L.buzz(6);
        if (footStage === 2) { footStage = 3; later(() => hideFoot(), 1600); }
      }
      function clearTap() {
        if (!tapSpot && !tap.querySelector('.xr-n')) return;
        tapSpot = null;
        paper.el.classList.remove('xr-dim');
        paper.words.forEach((w) => w.el.classList.remove('xr-on'));
        tap.querySelectorAll('.xr-n').forEach((n) => n.remove());
        L.ink.clear(tapSvg);
      }

      function markSeen(s, animate) {
        if (seen.has(s.id) && animate) return;
        seen.add(s.id);
        s.rows.forEach((r, k) => {
          const p = L.ink.under(seenSvg, { left: r.left + 3, top: r.top - 3, width: r.width - 6, height: r.height }, { color: RED, w: 1.5, dur: animate ? 320 : 0, delay: k * 220 });
          p.classList.add('xr-seen');
        });
      }
      function redrawSeen() {
        L.ink.clear(seenSvg);
        const ids = [...seen]; seen = new Set();
        ids.forEach((id) => { const s = spots.find((q) => q.id === id); if (s) markSeen(s, false); else seen.add(id); });
      }
      function drawStatic() {
        L.ink.clear(fStatic);
        spots.forEach((s) => s.rows.forEach((r) => {
          const p = L.ink.under(fStatic, { left: r.left + 3, top: r.top - 3, width: r.width - 6, height: r.height }, { color: FILM_INK, w: 1.6, dur: 0 });
          p.style.strokeDasharray = '1 5';
          p.style.opacity = '.55';
        }));
      }

      /* ---------- glints: the first-open sweep, and pointing at the phrase that explains a slip ---------- */
      function glint(s, strong) {
        s.rows.forEach((r) => {
          const g = h('div', 'xr-glint' + (strong ? ' xr-glint--call' : ''));
          g.style.left = (r.left - 3) + 'px'; g.style.top = (r.top + 3) + 'px';
          g.style.width = (r.width + 6) + 'px'; g.style.height = Math.max(8, r.height - 6) + 'px';
          fx.appendChild(g);
          g.addEventListener('animationend', () => g.remove());
        });
      }
      function callOut(tag) {
        const s = spots.find((q) => q.tag === tag);
        if (s) glint(s, true);
      }
      function sweep() {
        if (L.reduce) { hint1(); return; }
        const H = paper.height;
        const line = h('div', 'xr-sweep');
        fx.appendChild(line);
        const dur = 1500;
        const anim = line.animate([
          { transform: 'translateY(0)', opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 1, offset: 0.92 },
          { transform: `translateY(${H}px)`, opacity: 0 }], { duration: dur, easing: 'linear' });
        anim.onfinish = () => line.remove();
        spots.forEach((s) => later(() => glint(s, false), (s.r.cy / H) * dur));
        later(hint1, dur + 150);
      }

      /* ---------- the professor's hints, written at the foot of the paper ---------- */
      function hint1() {
        if (footStage > 0) return;
        footStage = 1;
        foot.innerHTML = '';
        L.note(foot, 'Hold anywhere on the question to see through it.', { color: 'ink', size: 30, cps: 32 });
      }
      function hint2() {
        footStage = 2;
        const old = foot.firstChild;
        if (old) { old.classList.add('out'); }
        later(() => {
          foot.innerHTML = '';
          L.note(foot, 'Tap a phrase to keep its note in red.', { color: 'ink', size: 30, cps: 32 });
        }, 260);
      }
      function hideFoot() {
        footGone = true;
        foot.classList.add('gone');
        later(() => placeSheet(true), 20);
      }
      const footH = () => (folded || footGone ? 0 : 50);

      /* ---------- folding the paper while you type ---------- */
      function baseFont() { return root.clientWidth >= 380 ? 17.5 : 16.5; }
      function fold(on) {
        if (folded === on) return;
        folded = on;
        foot.classList.toggle('gone', on || footGone);
        const f = on ? 14.5 : baseFont();
        [paper, fpaper].forEach((p) => { p.font = f; p.show(on ? FOLDED : ALL); });
      }

      /* ---------- the answer sheet ---------- */
      function buildLabels() {
        const s = Math.min(baseFont() / 41, (wrap.clientWidth - 32) / 620) || 0.4;
        if (Math.abs(s - labelS) < 0.001) return;
        labelS = s;
        const cut = (k) => { const c = L.cutout([LABELS[k]], s); c.classList.add('xr-cut'); return c; };
        headLab.innerHTML = ''; headLab.appendChild(cut('i'));
        sec2.innerHTML = ''; sec2.appendChild(cut('ii'));
        lines.forEach((ln) => { ln.lab.innerHTML = ''; if (ln.label) ln.lab.appendChild(cut(ln.label)); ln.lab.hidden = !ln.label; });
      }
      function geo() {
        const H = root.clientHeight;
        const peekY = H - PEEK;
        const wrapB = 10 + paper.height + footH();
        const upY = Math.min(wrapB + 8, peekY - 40);
        return { H, peekY, upY };
      }
      function placeSheet(animate) {
        if (dragging) return;
        const g = geo();
        const y = sheetState === 'up' ? g.upY : g.peekY;
        sheet.classList.toggle('anim', !!animate && !L.reduce);
        sheet.style.height = Math.max(PEEK, g.H - Math.min(g.upY, y)) + 'px';
        sheet.style.transform = `translateY(${y.toFixed(1)}px)`;
        sheetY = y;
        sheet.classList.toggle('up', sheetState === 'up');
      }
      function setState(s) {
        sheetState = s;
        if (s === 'peek' && L.keypad.isOpen && active) L.keypad.close();
        placeSheet(true);
      }
      let dragY0 = 0;
      L.drag(head, {
        start() { dragY0 = sheetY; },
        move(e, pt, d, moved) {
          if (!moved) return;
          dragging = true;
          const g = geo();
          const y = clamp(dragY0 + d.y, g.upY - 24, g.peekY + 12);
          sheet.classList.remove('anim');
          sheet.style.height = Math.max(PEEK, g.H - Math.min(g.upY, y)) + 'px';
          sheet.style.transform = `translateY(${y.toFixed(1)}px)`;
          sheetY = y;
        },
        end(e, pt, d, moved) {
          dragging = false;
          if (!moved) { setState(sheetState === 'up' ? 'peek' : 'up'); return; }
          const g = geo();
          const goUp = d.y < -30 || (Math.abs(d.y) <= 30 && sheetY < (g.upY + g.peekY) / 2);
          setState(goUp ? 'up' : 'peek');
        }
      });

      function render(ln) {
        const on = active === ln;
        ln.t.innerHTML = (ln.txt ? L.fmt(pretty(ln.txt)) : (ln.ph && !on ? '<span class="ph">' + ln.ph + '</span>' : '')) + (on ? '<span class="caret"></span>' : '');
        // a right substitution: the calculator works it out
        if (ln.res && ln.res.ok && ln.res.kind === 'subst' && ln.judged === ln.txt) L.calc(ln.t, ln.res.value);
      }
      function activate(ln) {
        if (active === ln) return;
        if (active) deact(active);
        active = ln;
        ln.row.classList.add('on');
        sheetState = 'up';
        fold(true);
        render(ln);
        L.keypad.open({
          value: ln.txt,
          onChange(v) {
            if (v !== ln.txt) { ln.txt = v; if (ln.res && v !== ln.judged) clearRes(ln); }
            render(ln);
          },
          onEnter: (v) => enter(ln, v),
          onClose() {
            deact(ln);
            setTimeout(() => {
              if (!L.keypad.isOpen) { fold(false); placeSheet(true); }
            }, 80);
          }
        });
        placeSheet(true);
        later(() => ensureVisible(ln), 380);
      }
      function deact(ln) {
        ln.row.classList.remove('on');
        if (active === ln) active = null;
        render(ln);
      }
      function ensureVisible(ln) {
        const top = ln.row.offsetTop - 8;
        const bottom = ln.row.offsetTop + ln.row.offsetHeight + (ln.note.hidden ? 0 : ln.note.offsetHeight) + 10;
        const st = body.scrollTop, ch = body.clientHeight;
        if (bottom > st + ch) body.scrollTo({ top: bottom - ch, behavior: L.reduce ? 'auto' : 'smooth' });
        else if (top < st) body.scrollTo({ top, behavior: L.reduce ? 'auto' : 'smooth' });
      }
      function clearRes(ln) {
        ln.res = null; ln.judged = null;
        L.ink.clear(ln.svg);
        ln.note.hidden = true; ln.note.innerHTML = '';
        ln.row.classList.remove('ok', 'bad');
        rescore();
      }
      function enter(ln, v) {
        if (!v.trim()) { L.keypad.close(); return; }
        const r = L.math.judge(v);
        L.ink.clear(ln.svg);
        ln.res = r; ln.judged = v;
        render(ln);
        ln.row.classList.toggle('ok', !!r.ok);
        ln.row.classList.toggle('bad', !r.ok);
        if (r.ok) L.ink.tick(ln.svg, 16, 22, { color: RED });
        const note = r.note || (r.ok ? '' : 'Check this line again.');
        if (note) {
          ln.note.hidden = false;
          L.ink.write(ln.note, note, { cps: 44, pen: false });
        } else { ln.note.hidden = true; ln.note.innerHTML = ''; }
        rescore();
        later(() => ensureVisible(ln), 60);
        if (r.ok) {
          L.sound('good'); L.buzz(12);
          const nx = lines[ln.i + 1];
          later(() => {
            if (active !== ln) return;
            if (nx && !done) activate(nx); else L.keypad.close();
          }, r.note ? 1100 : 450);
        } else {
          L.sound('bad'); L.buzz([10, 40, 10]);
          const tag = GLINT_FOR[r.kind];
          if (tag) later(() => callOut(tag), 500);
        }
      }
      function rescore() {
        const st = new Set();
        lines.forEach((l) => { if (l.res && l.res.ok && l.res.step) st.add(l.res.step); });
        const m = L.math.marksFor(st);
        marks.set(m);
        if (m === 15 && !done) {
          done = true;
          later(() => {
            end.innerHTML = '';
            L.note(end, 'All four steps. Full marks.', { color: 'red', size: 32 });
            later(() => { if (L.keypad.isOpen && active) L.keypad.close(); }, 1600);
          }, 500);
        }
      }

      /* ---------- layout ---------- */
      let sig = '';
      function onLayout() {
        if (paper.height <= 0) return;
        const nsig = computeSpots();
        if (nsig === sig && !firstLayout) { placeSheet(true); return; }
        sig = nsig;
        clearTap();
        if (lens.on) { setSpot(null); pick(); lensTarget(); }
        drawStatic();
        redrawSeen();
        placeSheet(!firstLayout);
        if (firstLayout) {
          firstLayout = false;
          buildLabels();
          const g = geo();
          const contentH = head.offsetHeight + end.offsetTop + end.offsetHeight + 18;
          if (g.H - (10 + paper.height + footH()) - 8 >= contentH) sheetState = 'up';
          placeSheet(false);
          later(sweep, 500);
        }
      }
      paper.el.addEventListener('layout', onLayout);
      const ro = new ResizeObserver(() => {
        const W = root.clientWidth;
        if (!W) return;
        if (W !== lastW) {
          lastW = W;
          if (!folded) { const f = baseFont(); if (paper.font !== f) { paper.font = f; fpaper.font = f; } }
          if (!firstLayout) buildLabels();
        }
        placeSheet(sheet.classList.contains('anim'));
      });
      ro.observe(root);
      lines.forEach(render);

      return {
        pause() { closeLens(true); if (press) { clearTimeout(press.timer); press = null; } },
        resume() { placeSheet(false); },
        destroy() {
          closeLens(true);
          timers.forEach(clearTimeout);
          ro.disconnect();
        }
      };
    }
  });
})();
