/* Prototype 3: Blueprint.
   The method's steps lie shuffled on a navy drafting sheet. The student orders them into a six-slot plan
   (two decoys are mixed in). When the plan holds, the blueprint develops into the cream answer sheet: each
   step shrinks into a margin label and a blank line opens beside it, which the student fills in alone. */
(function () {
  'use strict';
  const L = window.Lab;
  const h = L.h;

  const STRIPS = [
    { id: 'diff', t: 'Differentiate Q(x)', l: 'Differentiate Q(x)' },
    { id: 'zero', t: 'Set Q′(x) equal to 0', l: 'Set Q′(x) equal to 0' },
    { id: 'solve', t: 'Solve for x', l: 'Solve for x' },
    { id: 'range', t: 'Check x is between 0 and 7', l: 'Check <span class="nw">0 ≤ x ≤ 7</span>' },
    { id: 'sub', t: 'Put x back into Q(x)', l: 'Put x back into Q(x)' },
    { id: 'say', t: 'Say it in € millions', l: 'Say it in € millions' },
    { id: 'd1', t: 'Set Q(x) equal to 0', decoy: true },
    { id: 'd2', t: 'Put x into Q′(x)', decoy: true }
  ];
  const BY = {}; STRIPS.forEach((s) => { BY[s.id] = s; });
  // What each step needs done before it, and where it can sit in a working plan
  const DEPS = { diff: [], zero: ['diff'], solve: ['zero'], range: ['solve'], sub: ['solve'], say: ['sub'] };
  const ALLOWED = { diff: [0], zero: [1], solve: [2], range: [3, 4], sub: [3, 4], say: [5] };
  const WHY = {
    d1: 'Q(x) = 0 finds where the profit is zero, not the top.',
    d2: 'Put x into Q′(x)? That only gives the slope there.',
    zero: 'Set Q′(x) to 0? You don’t have Q′(x) yet.',
    solve: 'Solve for x… solve what? You need an equation first.',
    range: 'Check which x? You haven’t found it yet.',
    sub: 'Put which x back? Find it first.',
    say: 'Say what in € millions? You need the profit first.',
    sayLast: 'This is the last thing you write.'
  };
  const SHUFFLE = ['solve', 'd1', 'say', 'diff', 'range', 'd2', 'sub', 'zero'];
  const TILT = { solve: -2.2, d1: 1.6, say: -1.1, diff: 2.3, range: -1.6, d2: 0.9, sub: 1.8, zero: -2.6 };
  const NS = 'http://www.w3.org/2000/svg';

  L.register({
    id: 'blueprint', n: 3, name: 'Blueprint', short: 'Blueprint',
    about: 'Put the steps of the method in order on the blueprint. Two of them are traps. When the plan holds, it turns into your answer sheet: each step becomes a line you fill in yourself.',
    mount
  });

  function mount(root) {
    const S = {
      mode: 'plan', slots: [null, null, null, null, null, null], pile: SHUFFLE.slice(),
      locked: new Set(), flags: new Map(), why: null, drag: null,
      blocks: [], act: null, steps: new Set(), x: null, v: null, free: false, done: false
    };
    let dead = false;
    const timers = [];
    const later = (fn, ms) => { const t = setTimeout(() => { if (!dead) fn(); }, ms); timers.push(t); return t; };

    /* ---------- the question ---------- */
    const qwrap = h('div', 'bp-q');
    root.appendChild(qwrap);
    let base = ['fn', 'qi', 'qii'];
    let open = false;
    const paper = L.paper(qwrap, { paras: base, font: 15, pad: [10, 12], onLayout: () => placeSheet() });
    const fold = h('button', 'bp-fold', '<span>Whole question</span><svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>');
    fold.type = 'button';
    fold.setAttribute('aria-expanded', 'false');
    qwrap.appendChild(fold);
    const markHost = h('div', 'bp-mark');
    qwrap.appendChild(markHost);
    const marks = L.marks(markHost);
    fold.addEventListener('click', () => setOpen(!open));
    function setOpen(v) {
      open = v;
      qwrap.classList.toggle('open', open);
      fold.setAttribute('aria-expanded', open);
      fold.querySelector('span').textContent = open ? 'Fold it' : 'Whole question';
      paper.show(open ? ['b', 'fn', 'where', 'qi', 'qii'] : base);
    }
    const outside = (e) => { if (open && !qwrap.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', outside, true);
    let baseH = 0;
    function placeSheet() {
      if (!open) baseH = paper.height;
      sheet.style.top = (8 + baseH + 18) + 'px';
    }
    function setBase(p) {
      if (p.join() === base.join()) return;
      base = p;
      if (!open) paper.show(base);
    }

    /* ---------- the blueprint ---------- */
    const sheet = h('div', 'bp-sheet');
    root.appendChild(sheet);
    const cream = h('div', 'bp-cream');
    sheet.appendChild(cream);
    const frame = h('div', 'bp-frame');
    sheet.appendChild(frame);
    const head = h('div', 'bp-head', '<span class="bp-tl">Plan</span><span class="bp-tl2">the steps you’d take, in order</span>');
    sheet.appendChild(head);
    const skip = h('button', 'bp-skip', 'skip the plan');
    skip.type = 'button';
    head.appendChild(skip);
    const tb = h('div', 'bp-tb', '<span>Q8 (b)</span><span>Plan</span><span>2025 · P1</span><span>Sheet 1/1</span>');
    sheet.appendChild(tb);
    const checkBtn = h('button', 'bp-check', 'Check the plan');
    checkBtn.type = 'button';
    sheet.appendChild(checkBtn);
    const ink = L.ink.layer(sheet, 'bp-ink');

    const slotEls = S.slots.map((_, i) => {
      const s = h('div', 'bp-slot', '<button type="button" class="bp-ball" tabindex="-1">' + (i + 1) + '</button><span class="bp-frm"></span>');
      s.querySelector('.bp-ball').addEventListener('click', () => {
        const id = S.slots[i];
        if (id && S.flags.has(id)) { showWhy(id); }
      });
      sheet.appendChild(s);
      return s;
    });
    const whyEl = h('div', 'bp-why');
    sheet.appendChild(whyEl);

    const strips = {};
    STRIPS.forEach((d) => {
      const el = h('div', 'bp-strip', '<span class="st">' + d.t + '</span><span class="lt">' + (d.l || d.t) + '</span>');
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      el.setAttribute('aria-label', d.t);
      el.dataset.id = d.id;
      sheet.appendChild(el);
      strips[d.id] = { id: d.id, el, x: 0, y: 0, r: TILT[d.id] || 0 };
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tapStrip(d.id); } });
      L.drag(el, {
        start: () => { if (S.mode !== 'plan' || S.locked.has(d.id)) return false; },
        move: (e, p, dd, moved) => { if (moved) dragMove(d.id, p, dd); },
        end: (e, p, dd, moved, cancel) => { if (!moved) { if (!cancel) tapStrip(d.id); } else dragEnd(d.id, p, cancel); }
      });
    });

    let G = null; // the last plan geometry
    function geometry(arr) {
      const W = sheet.clientWidth, H = sheet.clientHeight;
      const HEAD = 34, FOOT = 52;
      const pileN = STRIPS.length - arr.filter(Boolean).length;
      // choose a slot height that leaves the pile room
      let slotH = 46, gap = 8;
      if (S.why) whyEl.style.width = (W - 38 - 16) + 'px';
      const whyH = S.why ? whyEl.offsetHeight + 8 : 0;
      const foot = pileN > 4 ? 14 : FOOT;
      const need = (sh, gp) => HEAD + 6 * sh + 5 * gp + whyH + 12 + (pileN ? Math.ceil(pileN / 2) * 36 : 0) + foot;
      while (slotH > 30 && need(slotH, gap) > H) { slotH -= 1; if (gap > 4) gap -= 0.25; }
      const g = { W, H, HEAD, FOOT, slotH, gap, sx: 8, fx: 38, slotY: [] };
      let y = HEAD;
      for (let i = 0; i < 6; i++) {
        g.slotY.push(y);
        y += slotH;
        if (S.why && arr[i] === S.why) { g.whyY = y + 4; y += whyH; }
        y += gap;
      }
      g.slotsBottom = y;
      return g;
    }
    function setT(st, x, y, r, extra) {
      st.x = x; st.y = y;
      st.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) rotate(' + (r || 0) + 'deg)' + (extra || '');
    }

    // Lay out slots, placed strips and the pile. preview: {id, to} while a strip is dragged over slot `to`
    function layoutPlan(preview) {
      if (S.mode !== 'plan' || !sheet.clientWidth) return;
      let arr = S.slots.slice();
      let pile = S.pile.slice();
      if (preview) {
        const from = arr.indexOf(preview.id);
        if (preview.to === 'pile') { if (from >= 0) arr[from] = null; }
        else if (preview.to != null && !S.locked.has(arr[preview.to])) {
          const occ = arr[preview.to];
          if (from >= 0) { arr[from] = occ; arr[preview.to] = preview.id; }
          else { if (occ) pile.push(occ); arr[preview.to] = preview.id; pile = pile.filter((p) => p !== preview.id); }
        }
      }
      const g = G = geometry(arr);
      sheet.style.setProperty('--sh', (g.slotH - 6) + 'px');
      slotEls.forEach((s, i) => {
        s.style.transform = 'translate(' + g.sx + 'px,' + g.slotY[i] + 'px)';
        s.style.width = (g.W - g.sx - 10) + 'px';
        s.style.height = g.slotH + 'px';
        s.classList.toggle('hot', !!preview && preview.to === i);
        const id = arr[i];
        s.classList.toggle('bad', !!id && S.flags.has(id));
        s.classList.toggle('full', !!id);
      });
      if (S.why) {
        whyEl.style.transform = 'translate(' + (g.fx + 4) + 'px,' + g.whyY + 'px)';
        whyEl.style.width = (g.W - g.fx - 16) + 'px';
      }
      arr.forEach((id, i) => {
        if (!id || (S.drag && S.drag.id === id)) return;
        const st = strips[id];
        st.el.classList.add('placed');
        st.el.classList.toggle('bad', S.flags.has(id));
        setT(st, g.fx + 3, g.slotY[i] + 3, 0);
      });
      // the pile: rows of strips, a little scattered; the title block gives way when the pile is crowded
      const pileTop = g.slotsBottom + 8;
      const PW = g.W - 20;
      const items = [];
      pile.forEach((id) => {
        const st = strips[id];
        if (S.drag && S.drag.id === id) return;
        st.el.classList.remove('placed', 'bad');
        items.push({ st, w: st.el.offsetWidth });
      });
      const pack = (list) => {
        const rows = [];
        list.forEach((it) => {
          let row = rows.find((r) => r.w + 8 + it.w <= PW);
          if (!row) { row = { w: -8, items: [] }; rows.push(row); }
          row.items.push(it); row.w += 8 + it.w;
        });
        return rows;
      };
      let rows = pack(items);
      const tight = pack(items.slice().sort((a, b) => b.w - a.w));
      if (tight.length < rows.length) {
        rows = tight;
        rows.forEach((r) => r.items.sort((a, b) => items.indexOf(a) - items.indexOf(b)));
      }
      const crowded = rows.length > 3 || rows.length * 36 > (g.H - g.FOOT) - pileTop;
      tb.classList.toggle('hide', crowded);
      const pileBot = g.H - (crowded ? 12 : g.FOOT);
      const pitch = rows.length ? Math.max(30, Math.min(44, (pileBot - pileTop) / rows.length)) : 0;
      rows.forEach((r, k) => {
        let x = 10 + Math.max(0, (PW - r.w) / 2) * (k % 2 ? 0.8 : 0.3);
        r.items.forEach((it, j) => {
          const jy = ((j + k) % 3 - 1) * 2;
          setT(it.st, x, pileTop + k * pitch + jy + Math.max(0, (pitch - g.slotH) / 2), it.st.r);
          x += it.w + 8;
        });
      });
      const full = S.slots.every(Boolean);
      checkBtn.classList.toggle('on', full && !S.checking);
      checkBtn.tabIndex = full ? 0 : -1;
      // stamps follow their slot
      sheet.querySelectorAll('.bp-stamp').forEach((sp) => {
        const i = +sp.dataset.i;
        sp.style.transform = 'translate(' + (g.W - 40) + 'px,' + (g.slotY[i] + g.slotH / 2 - 14) + 'px) rotate(-14deg)';
      });
    }

    function tapStrip(id) {
      if (S.mode !== 'plan' || S.locked.has(id)) return;
      const i = S.slots.indexOf(id);
      if (i >= 0) {
        S.slots[i] = null; S.pile.push(id);
        unflag(id);
        L.sound('tick');
      } else {
        const free = S.slots.indexOf(null);
        if (free < 0) { nudge(id); return; }
        S.slots[free] = id; S.pile = S.pile.filter((p) => p !== id);
        L.sound('snap'); L.buzz(8);
      }
      layoutPlan();
    }
    function nudge(id) {
      const el = strips[id].el;
      el.classList.remove('nope'); void el.offsetWidth; el.classList.add('nope');
      L.sound('bad');
    }
    function unflag(id) {
      if (S.flags.has(id)) S.flags.delete(id);
      if (S.why === id) hideWhy();
    }

    function hoverTarget(p) {
      const r = sheet.getBoundingClientRect();
      const y = p.y - r.top, x = p.x - r.left;
      if (x < -20 || x > r.width + 20) return 'pile';
      const g = G;
      for (let i = 0; i < 6; i++) {
        if (y >= g.slotY[i] - g.gap && y < g.slotY[i] + g.slotH + g.gap) return S.locked.has(S.slots[i]) ? null : i;
      }
      if (y > g.slotsBottom) return 'pile';
      return null;
    }
    function dragMove(id, p, d) {
      const st = strips[id];
      if (!S.drag) {
        S.drag = { id, x0: st.x, y0: st.y, to: null };
        st.el.classList.add('drag');
        sheet.classList.add('dragging');
        L.buzz(5);
      }
      setT(st, S.drag.x0 + d.x, S.drag.y0 + d.y, 0, ' scale(1.05)');
      const to = hoverTarget(p);
      if (to !== S.drag.to) { S.drag.to = to; layoutPlan({ id, to }); }
    }
    function dragEnd(id, p, cancel) {
      const st = strips[id];
      const to = cancel ? null : S.drag && S.drag.to;
      st.el.classList.remove('drag');
      sheet.classList.remove('dragging');
      S.drag = null;
      const from = S.slots.indexOf(id);
      if (to === 'pile') {
        if (from >= 0) { S.slots[from] = null; S.pile.push(id); unflag(id); L.sound('tick'); }
      } else if (to != null && !S.locked.has(S.slots[to])) {
        const occ = S.slots[to];
        if (from >= 0) { S.slots[from] = occ; S.slots[to] = id; if (occ) unflag(occ); }
        else { if (occ) { S.pile.push(occ); unflag(occ); } S.slots[to] = id; S.pile = S.pile.filter((q) => q !== id); }
        unflag(id);
        L.sound('snap'); L.buzz(8);
      }
      layoutPlan();
    }

    /* ---------- checking the plan ---------- */
    checkBtn.addEventListener('click', check);
    function showWhy(id) {
      S.why = id;
      whyEl.innerHTML = '';
      whyEl.appendChild(L.prof(24));
      const t = h('span', 'bp-why-t');
      whyEl.appendChild(t);
      whyEl.classList.add('on');
      L.ink.write(t, S.flags.get(id), { cps: 40, pen: false });
      layoutPlan();
    }
    function hideWhy() { S.why = null; whyEl.classList.remove('on'); whyEl.innerHTML = ''; }
    function stamp(i) {
      const sp = h('div', 'bp-stamp', '<svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true"><circle cx="14" cy="14" r="11.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="3 1.2 6 1.4"/><path d="M8.5 14.5l3.6 3.6 7.6-8.2" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>');
      sp.dataset.i = i;
      sheet.appendChild(sp);
    }
    function check() {
      if (!S.slots.every(Boolean) || S.mode !== 'plan') return;
      S.flags.clear(); hideWhy();
      const newly = [];
      S.slots.forEach((id, i) => {
        const s = BY[id];
        if (s.decoy) { S.flags.set(id, WHY[id]); return; }
        const before = S.slots.slice(0, i);
        if (!DEPS[id].every((d) => before.includes(d))) { S.flags.set(id, WHY[id]); return; }
        if (id === 'say' && i !== 5) { S.flags.set(id, WHY.sayLast); return; }
        if (ALLOWED[id].includes(i) && !S.locked.has(id)) newly.push([id, i]);
      });
      newly.forEach(([id, i], k) => {
        S.locked.add(id);
        later(() => { strips[id].el.classList.add('lock'); stamp(i); layoutPlan(); L.sound('pen'); }, 120 * k);
      });
      if (S.locked.size === 6) {
        S.checking = true; layoutPlan();
        later(() => develop(S.slots.slice()), 120 * newly.length + 650);
        return;
      }
      // dependents that are in place but not yet locked just wait; the first trap or slip gets the reason
      const first = S.slots.find((id) => S.flags.has(id));
      layoutPlan();
      if (first) later(() => { showWhy(first); L.sound('bad'); }, 120 * newly.length + 80);
    }

    /* ---------- the plan develops into the answer sheet ---------- */
    skip.addEventListener('click', () => { if (S.mode === 'plan') develop(null); });
    let work = null;
    function develop(order) {
      S.mode = 'dev';
      S.free = !order;
      hideWhy();
      L.keypad.close();
      sheet.classList.add('dev');
      // build the answer sheet first so its labels can be measured
      work = h('div', 'bp-work' + (S.free ? ' free' : ''));
      sheet.appendChild(work);
      const whead = h('div', 'bp-whead', '<span class="bp-wt">Answer</span>');
      whead.appendChild(markHost);
      work.appendChild(whead);
      const list = order || [null];
      S.blocks = list.map((id, k) => makeBlock(id, k));
      if (S.free) for (let k = 0; k < 5; k++) addRow(S.blocks[0], 'type');
      const sr = sheet.getBoundingClientRect();
      const moves = [];
      S.blocks.forEach((b) => {
        if (!b.id) return;
        const r = b.lab.getBoundingClientRect();
        moves.push({ st: strips[b.id], x: r.left - sr.left, y: r.top - sr.top, w: r.width, h: r.height });
      });
      // strips that aren't in the plan fall off the sheet
      Object.keys(strips).forEach((id, k) => {
        if (order && order.includes(id)) return;
        const st = strips[id];
        st.el.classList.add('fall');
        setT(st, st.x + (k % 2 ? 30 : -30), st.y + 160, st.r * 6);
      });
      sheet.querySelectorAll('.bp-stamp').forEach((sp) => sp.classList.add('gone'));
      moves.forEach((m, k) => {
        later(() => {
          const el = m.st.el;
          el.style.width = el.offsetWidth + 'px';
          el.style.height = el.offsetHeight + 'px';
          void el.offsetWidth;
          el.classList.add('morph');
          el.style.width = m.w + 'px';
          el.style.height = m.h + 'px';
          setT(m.st, m.x, m.y, 0);
        }, L.reduce ? 0 : 180 + k * 110);
      });
      // the lines open beside their labels, in order
      later(() => {
        work.classList.add('on');
        Object.keys(strips).forEach((id) => strips[id].el.classList.add('gone'));
        S.mode = 'work';
        S.blocks.forEach((b, k) => later(() => b.el.classList.add('open'), L.reduce ? 0 : k * 90));
        later(() => {
          const first = S.blocks[0];
          activate(first, first.rows[0]);
          markHost.classList.add('on');
        }, L.reduce ? 0 : S.blocks.length * 90 + 250);
      }, L.reduce ? 0 : 180 + moves.length * 110 + 760);
      syncPaper();
    }

    function makeBlock(id, k) {
      const b = { id, k, rows: [], done: false };
      b.el = h('div', 'bp-blk');
      if (id) b.el.dataset.id = id;
      b.lab = h('div', 'bp-lab', id ? '<span class="bp-ln">' + (k + 1) + '</span><span>' + (BY[id].l || BY[id].t) + '</span>' : '');
      b.rowsEl = h('div', 'bp-rows');
      b.el.appendChild(b.lab);
      b.el.appendChild(b.rowsEl);
      work.appendChild(b.el);
      const kind = id === 'range' ? 'range' : id === 'say' ? 'say' : 'type';
      addRow(b, kind);
      return b;
    }
    function addRow(b, kind) {
      const r = { b, kind, text: '', state: 'empty' };
      r.el = h('div', 'bp-row bp-row--' + kind);
      r.txt = h('span', 'bp-txt');
      r.mk = h('span', 'bp-mk');
      r.el.appendChild(r.txt);
      r.el.appendChild(r.mk);
      r.note = h('div', 'bp-note');
      b.rowsEl.appendChild(r.el);
      b.rowsEl.appendChild(r.note);
      b.rows.push(r);
      r.el.addEventListener('click', (e) => {
        if (S.mode !== 'work' || r.state === 'done' || e.target.closest('.bp-yn')) return;
        activate(b, r);
      });
      if (b.el.classList.contains('open')) r.el.classList.add('open');
      if (kind === 'range') paintRange(r);
      if (kind === 'say') paintSay(r);
      return r;
    }

    /* ---------- answering ---------- */
    // Typed maths shown in handwriting: breaks only between terms, and long lines get smaller
    function disp(str) {
      const parts = []; let cur = '';
      for (let i = 0; i < str.length; i++) {
        const c = str[i], prev = str[i - 1];
        const cut = c === '=' || c === '+' || (c === '−' && prev && /[0-9x)²]/.test(prev));
        if (cut && cur) { parts.push(cur); cur = ''; }
        cur += c;
      }
      if (cur) parts.push(cur);
      return parts.map((q) => '<span class="nw">' + L.fmt(q) + '</span>').join('\u200B');
    }
    function show(r, caret) {
      const t = r.text || '';
      r.txt.style.fontSize = t.length > 16 ? Math.max(19, Math.round(25 * 16 / t.length)) + 'px' : '';
      r.txt.innerHTML = disp(t) + (caret ? '<span class="caret"></span>' : '');
    }
    function activate(b, r) {
      if (S.done || !r || r.state === 'done') return;
      if (S.act && S.act.r !== r) S.act.r.el.classList.remove('on');
      S.act = { b, r };
      r.el.classList.add('on');
      syncPaper();
      if (r.kind === 'type') {
        L.keypad.open({
          value: r.text,
          onChange: (v) => { r.text = v; show(r, true); },
          onEnter: (v) => submit(r, v),
          onClose: () => { r.el.classList.remove('on'); if (r.state !== 'done' && r.state !== 'mid') show(r, false); }
        });
      } else {
        L.keypad.close();
        r.el.classList.add('on');
        if (r.kind === 'range') paintRange(r);
        if (r.kind === 'say') paintSay(r);
      }
      later(() => r.el.scrollIntoView({ block: 'nearest', behavior: L.reduce ? 'auto' : 'smooth' }), 320);
    }
    function prevText(r) {
      const rows = S.blocks.flatMap((b) => b.rows);
      const i = rows.indexOf(r);
      for (let k = i - 1; k >= 0; k--) if (rows[k].kind === 'type' && rows[k].text && rows[k].state !== 'empty') return rows[k].text;
      return '';
    }
    function note(r, text) {
      r.note.classList.add('on');
      L.ink.write(r.note, text, { cps: 44, pen: false });
      later(() => r.note.scrollIntoView({ block: 'nearest', behavior: L.reduce ? 'auto' : 'smooth' }), 60);
    }
    function clearNote(r) { r.note.classList.remove('on'); r.note.innerHTML = ''; }
    function tick(r, kind) {
      r.mk.innerHTML = '';
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', '0 0 30 26'); svg.setAttribute('width', '30'); svg.setAttribute('height', '26');
      r.mk.appendChild(svg);
      L.ink.path(svg, 'M5 13 L11 20 L26 4', { color: kind === 'pencil' ? 'var(--ink3)' : 'var(--red)', w: kind === 'pencil' ? 2 : 3, dur: 300 });
    }
    function credit(step) {
      if (!['diff', 'zero', 'solve', 'value'].includes(step) || S.steps.has(step)) return;
      S.steps.add(step);
      marks.set(L.math.marksFor(S.steps));
    }
    const EXPECT = { diff: ['diff'], zero: ['zero'], solve: ['solve'], sub: ['value'] };
    const MID = { diff: ['given'], solve: ['zero'] };
    const ELSEWHERE = {
      diff: 'Right, but that belongs further down. What is Q′(x)?',
      zero: 'Right, but write the equation you’re solving first.',
      solve: 'That’s a different line of the plan. Find x here.',
      sub: 'That belongs higher up. Put your x into Q(x) here.'
    };
    function submit(r, v) {
      const raw = String(v || '').trim();
      if (!raw) return;
      const full = raw[0] === '=' ? (prevText(r) + raw) : raw;
      const j = L.math.judge(full);
      clearNote(r);
      const id = r.b.id;
      if (S.free) {
        if (!j.ok) { reject(r, j.note); return; }
        const marked = ['diff', 'zero', 'solve', 'value'].includes(j.step);
        const fresh = marked && !S.steps.has(j.step);
        commit(r, marked ? 'done' : 'mid', marked ? 'red' : 'pencil');
        if (j.kind === 'subst') L.calc(r.txt, j.value);
        if (marked) credit(j.step);
        if (fresh) {
          // the examiner names the step in the margin, as on a marked script
          const mg = h('span', 'bp-mg');
          r.el.appendChild(mg);
          L.ink.write(mg, L.MARKS.stepName[j.step], { cps: 30, pen: false });
        }
        if (j.step === 'solve') S.x = 3.2;
        if (j.step === 'value') S.v = 11.86;
        if (S.steps.size === 4) return finish();
        const nxt = r.b.rows[r.b.rows.indexOf(r) + 1] || addRow(r.b, 'type');
        activate(r.b, nxt);
        return;
      }
      if (j.ok && EXPECT[id].includes(j.step)) {
        commit(r, 'done', 'red');
        if (j.kind === 'subst') L.calc(r.txt, j.value);   // the calculator works the substitution out
        credit(j.step);
        if (j.step === 'solve') S.x = 3.2;
        if (j.step === 'value') S.v = 11.86;
        blockDone(r.b);
        return;
      }
      if (j.ok && MID[id] && MID[id].includes(j.step)) {
        commit(r, 'mid', 'pencil');
        const nxt = addRow(r.b, 'type');
        nxt.el.classList.add('open');
        activate(r.b, nxt);
        return;
      }
      if (j.ok) { reject(r, ELSEWHERE[id] || 'Right, but not what this line asks for.'); return; }
      reject(r, j.note || 'Not quite. Check that line again.');
    }
    function reject(r, text) {
      r.el.classList.remove('shake'); void r.el.offsetWidth; r.el.classList.add('shake');
      note(r, text);
      L.sound('bad'); L.buzz(20);
    }
    function commit(r, state, mk) {
      r.state = state;
      r.el.classList.remove('on');
      r.el.classList.add(state);
      show(r, false);
      tick(r, mk);
      if (mk === 'red') { L.sound('good'); L.buzz(12); }
    }
    function blockDone(b) {
      b.done = true;
      b.el.classList.add('done');
      const nxt = S.blocks.find((q) => !q.done);
      if (!nxt) return finish();
      const r = nxt.rows.find((q) => q.state !== 'done' && q.state !== 'mid') || nxt.rows[nxt.rows.length - 1];
      activate(nxt, r);
      // a range or say line waiting on something earlier stays put; the next writable line opens instead
      S.blocks.forEach((q) => { q.rows.forEach((rr) => { if (rr.kind === 'range') paintRange(rr); if (rr.kind === 'say') paintSay(rr); }); });
    }

    // Line: check 0 ≤ x ≤ 7, answered yes or no in hand
    function paintRange(r) {
      if (r.state === 'done') return;
      if (S.x == null) { r.txt.innerHTML = '<span class="bp-wait">find x first</span>'; return; }
      r.txt.innerHTML = '<span>0 ≤ 3.2 ≤ 7 ?</span> <span class="bp-yn"><button type="button" data-a="y">yes</button><button type="button" data-a="n">no</button></span>';
      r.txt.querySelectorAll('button').forEach((bt) => bt.addEventListener('click', (e) => {
        e.stopPropagation();
        if (S.act && S.act.r !== r) S.act.r.el.classList.remove('on');
        S.act = { b: r.b, r };
        clearNote(r);
        if (bt.dataset.a === 'y') {
          r.text = '0 ≤ 3.2 ≤ 7';
          r.state = 'done'; r.el.classList.add('done'); r.el.classList.remove('on');
          r.txt.innerHTML = L.fmt('0 ≤ 3.2 ≤ 7');
          tick(r, 'red'); L.sound('good');
          blockDone(r.b);
        } else {
          reject(r, 'Look again: is 3.2 more than 0, and less than 7?');
        }
      }));
    }
    // Line: say it in € millions — the unit is picked off the question itself
    function paintSay(r) {
      if (r.state === 'done') return;
      if (S.v == null) { r.txt.innerHTML = '<span class="bp-wait">find the profit first</span>'; return; }
      r.txt.innerHTML = L.fmt('Max profit = €11.86') + ' <span class="bp-gap"></span><span class="bp-wait bp-pick">tap the unit on the question</span>';
    }
    paper.el.addEventListener('click', (e) => {
      if (!S.act || S.act.r.kind !== 'say' || S.v == null || S.act.r.state === 'done') return;
      const w = e.target.closest('.qw');
      if (!w) return;
      const r = S.act.r;
      clearNote(r);
      const tag = w.dataset.tag;
      if (tag === 'eur') {
        r.text = 'Max profit = €11.86 million';
        r.state = 'done'; r.el.classList.add('done'); r.el.classList.remove('on');
        r.txt.innerHTML = L.fmt('Max profit = €11.86') + ' <span class="bp-unit">million</span>';
        const u = r.txt.querySelector('.bp-unit');
        L.ink.write(u, 'million', { cps: 22 });
        tick(r, 'red'); L.sound('good');
        paper.byTag('eur').forEach((q) => q.el.classList.add('bp-lit'));
        later(() => paper.byTag('eur').forEach((q) => q.el.classList.remove('bp-lit')), 1600);
        blockDone(r.b);
      } else if (tag === 'tens') {
        reject(r, 'That’s the unit for x, the phones. Which words give the unit of the profit?');
      } else {
        reject(r, 'Not that bit. Which words say what the profit is measured in?');
      }
    });

    function finish() {
      if (S.done) return;
      S.done = true;
      L.keypad.close();
      if (S.act) S.act.r.el.classList.remove('on');
      const end = h('div', 'bp-end');
      work.appendChild(end);
      L.note(end, S.free ? 'Full marks, no plan needed.' : 'Full marks. Built exactly to plan.', { color: 'red' });
      syncPaper();
      later(() => end.scrollIntoView({ block: 'nearest', behavior: L.reduce ? 'auto' : 'smooth' }), 650);
    }

    /* ---------- the question folds to what the line needs ---------- */
    function syncPaper() {
      if (S.mode === 'plan') { setBase(['fn', 'qi', 'qii']); return; }
      const tight = root.clientHeight < 500;
      const r = S.act && S.act.r;
      if (S.done) { setBase(root.clientHeight < 700 ? ['fn'] : ['fn', 'qi', 'qii']); return; }
      if (r && r.kind === 'say' && S.v != null) { setBase(['where', 'qii']); return; }
      const id = r && r.b.id;
      if (tight && L.keypad.isOpen) { setBase(['fn']); return; }
      if (S.free) { setBase(tight ? ['fn'] : ['fn', 'qi', 'qii']); return; }
      setBase(id === 'sub' || id === 'say' ? ['fn', 'qii'] : ['fn', 'qi']);
    }

    const ro = new ResizeObserver(() => {
      if (S.mode === 'plan') layoutPlan();
      else syncPaper();
    });
    ro.observe(root);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!dead) layoutPlan(); });
    requestAnimationFrame(() => layoutPlan());

    return {
      pause() { L.keypad.close(); setOpen(false); },
      resume() { if (S.mode === 'plan') layoutPlan(); else syncPaper(); },
      destroy() {
        dead = true;
        timers.forEach(clearTimeout);
        ro.disconnect();
        document.removeEventListener('pointerdown', outside, true);
        L.keypad.close();
      }
    };
  }
})();
