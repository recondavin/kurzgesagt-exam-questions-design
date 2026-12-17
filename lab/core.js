/* Question lab: shared pieces for the six prototypes of 2025 Paper 1 Q8 (b).
   Lab.paper   the real exam words, cut from the scan and re-wrapped to the phone's width
   Lab.ink     handwriting: text written in, hand-drawn circles, strikes, arrows, ticks
   Lab.keypad  a maths keypad docked under the stage (so the phone keyboard never covers the work)
   Lab.math    reads a typed line and says which of the four marked steps it is, or what went wrong
   Lab.marks   the examiner's red circled mark out of 15
   Lab.register / Lab.show  the prototype selector */
(function () {
  'use strict';
  const L = window.Lab = window.Lab || {};
  L.PAGE = 'assets/maths/papers/2025-p1-p21.webp';
  L.PW = 2055;
  L.PROF = 'assets/examiner/teacher-head.svg';
  L.DESK = 'Geography Questions.dc.html#maths/10/2025-P1-Q8';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  L.reduce = reduce;
  const wait = L.wait = (ms) => new Promise((r) => setTimeout(r, reduce ? 0 : ms));
  const h = L.h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  /* ---------- the question ---------- */
  // Word boxes on page 21 (2055 px wide): [x0, x1, text, tag or 0, glue-to-next]. y = the line's band.
  const D = L.DATA = {"b":{"y":[612,662],"w":[[197,241,"(b)",0,1],[293,354,"The",0,0],[368,458,"profit","profit",0],[470,503,"of",0,0],[512,567,"the",0,0],[580,732,"company",0,0],[742,791,"for",0,0],[800,855,"the",0,0],[867,985,"second","second",0],[997,1070,"year",0,0],[1082,1136,"can",0,0],[1151,1189,"be",0,0],[1203,1356,"modelled",0,0],[1371,1408,"by",0,0],[1418,1472,"the",0,0],[1484,1632,"function:",0,0]]},"fn":{"y":[699,755],"w":[[776,858,"Q(x)","fnQ",0],[876,901,"=","fnEq",0],[918,1041,"−1·5x²","tA",0],[1057,1082,"+","tBs",0],[1096,1172,"9·6x","tB",0],[1186,1211,"−","tCs",0],[1226,1276,"3·5","tC",0]]},"w1":{"y":[792,845],"w":[[294,398,"where",0,0],[411,493,"Q(x)","Qx",0],[508,530,"is",0,0],[541,596,"the",0,0],[609,700,"profit","profit",0],[711,759,"for",0,0],[768,823,"the",0,0],[835,951,"second","second",0],[963,1036,"year",0,0],[1048,1087,"(in","eur",1],[1102,1229,"millions","eur",1],[1241,1274,"of","eur",1],[1285,1372,"euro)","eur",0],[1386,1444,"and",0,0],[1456,1478,"x","xvar",0],[1491,1514,"is",0,0],[1524,1579,"the",0,0],[1593,1723,"number","xvar",0],[1735,1768,"of","xvar",0]]},"w2":{"y":[844,894],"w":[[296,416,"phones","xvar",0],[429,468,"(in","tens",1],[480,551,"tens","tens",1],[564,596,"of","tens",1],[605,790,"thousands)","tens",0],[804,824,"it",0,0],[838,990,"produces",0,0],[1002,1029,"in",0,0],[1041,1095,"the",0,0],[1108,1223,"second","second",0],[1237,1317,"year,",0,0],[1330,1401,"with",0,0],[1415,1434,"0","range",1],[1450,1475,"≤","range",1],[1490,1512,"x","range",1],[1528,1553,"≤","range",1],[1570,1598,"7,","range",0],[1610,1632,"x","real",1],[1647,1667,"∈","real",1],[1684,1721,"ℝ.","real",0]]},"qi":{"y":[913,968],"w":[[295,327,"(i)",0,1],[394,460,"Find","findQp",0],[475,577,"Q′(x),","findQp",0],[590,651,"and","hence",0],[666,763,"hence","hence",0],[774,837,"find",0,0],[850,904,"the","valx",0],[916,1004,"value","valx",0],[1017,1050,"of","valx",0],[1058,1081,"x","valx",0],[1092,1188,"which",0,0],[1202,1256,"will",0,0],[1269,1335,"give",0,0],[1346,1401,"the",0,0],[1415,1577,"maximum","maxQ",0],[1589,1678,"value","maxQ",0],[1691,1724,"of","maxQ",0],[1735,1828,"Q(x).","maxQ",0]]},"qii":{"y":[1619,1671],"w":[[295,337,"(ii)",0,1],[394,505,"Hence,","hence2",0],[517,580,"find",0,0],[592,646,"the",0,0],[661,822,"maximum","maxVal",0],[836,924,"value","maxVal",0],[937,970,"of","maxVal",0],[980,1073,"Q(x).","maxVal",0]]}};
  const PARAS = L.PARAS = { b: ['b'], fn: ['fn'], where: ['w1', 'w2'], qi: ['qi'], qii: ['qii'] };
  L.TEXT = {
    b: '(b) The profit of the company for the second year can be modelled by the function:',
    fn: 'Q(x) = −1·5x² + 9·6x − 3·5',
    where: 'where Q(x) is the profit for the second year (in millions of euro) and x is the number of phones (in tens of thousands) it produces in the second year, with 0 ≤ x ≤ 7, x ∈ ℝ.',
    qi: '(i) Find Q′(x), and hence find the value of x which will give the maximum value of Q(x).',
    qii: '(ii) Hence, find the maximum value of Q(x).'
  };
  L.MARKS = { total: 15, ladder: [0, 4, 8, 10, 15], steps: ['diff', 'zero', 'solve', 'value'],
    stepName: { diff: 'Differentiate', zero: 'Set it equal to zero', solve: 'Solve for x', value: 'Find the maximum value' } };

  const PAD = 4;        // page px kept either side of a word so no ink is clipped
  const PITCH = 54;     // page px from one row to the next
  const PGAP = 22;      // extra page px between paragraphs
  const EM = 41;        // the scan's 12 pt type is about 41 page px

  /* Lab.paper(host, {paras, font, minChars, onLayout})
     Builds the question from the scan. font: the size in css px the type should read at (default L.FONT).
     Returns { el, words, layout(), scale(), byTag(tag), rectOf(tag, relativeTo), show(paras) }. */
  // one question paper for all six: the same type size and the same margins
  L.FONT = 15.5;
  L.PAD = [12, 14];
  L.paper = function (host, opts) {
    opts = Object.assign({ paras: ['b', 'fn', 'where', 'qi', 'qii'], font: L.FONT, minM: 620, pad: L.PAD }, opts || {});
    const el = h('div', 'qp');
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', opts.paras.map((p) => L.TEXT[p]).join(' '));
    const inner = h('div', 'qp-in');
    el.appendChild(inner);
    const words = [];
    Object.keys(PARAS).forEach((p) => PARAS[p].forEach((ln) => {
      const band = D[ln].y;
      D[ln].w.forEach((w, i) => {
        const s = h('span', 'qw');
        s.dataset.k = ln + ':' + i;
        if (w[3]) s.dataset.tag = w[3];
        s.dataset.p = p;
        const o = { el: s, line: ln, para: p, i, x0: w[0] - PAD, x1: w[1] + PAD, y0: band[0], y1: band[1], text: w[2], tag: w[3] || null, glue: !!w[4], key: ln + ':' + i };
        words.push(o);
        inner.appendChild(s);
      });
    }));
    let shown = opts.paras.slice();
    let s = 0.4;
    host.appendChild(el);

    function units(list) {
      // glue words into unbreakable groups
      const out = []; let cur = null;
      list.forEach((w) => {
        if (!cur) { cur = [w]; } else cur.push(w);
        if (!w.glue) { out.push(cur); cur = null; }
      });
      if (cur) out.push(cur);
      return out;
    }
    function gapBetween(a, b) {
      if (a.line === b.line && b.i === a.i + 1) return (b.x0 + PAD) - (a.x1 - PAD);
      return 15;
    }
    function layout() {
      const W = el.clientWidth - opts.pad[1] * 2;
      if (W <= 0) return;
      s = Math.min(opts.font / EM, W / opts.minM);
      const M = W / s;
      let y = 0;
      const placed = new Set();
      const order = ['b', 'fn', 'where', 'qi', 'qii'].filter((p) => shown.includes(p));
      order.forEach((p, pi) => {
        const list = words.filter((w) => w.para === p);
        const disp = p === 'fn';
        if (disp) y += 10;
        let rows = [[]]; let x = 0; let prev = null;
        units(list).forEach((u) => {
          let uw = 0;
          u.forEach((w, k) => { uw += (w.x1 - w.x0) - 2 * PAD + (k ? gapBetween(u[k - 1], w) : 0); });
          const g = prev ? gapBetween(prev, u[0]) : 0;
          if (x > 0 && x + g + uw > M) { rows.push([]); x = 0; prev = null; }
          u.forEach((w, k) => {
            const gg = (rows[rows.length - 1].length ? gapBetween(prev, w) : 0);
            x += gg;
            w._x = x; rows[rows.length - 1].push(w);
            x += (w.x1 - w.x0) - 2 * PAD;
            prev = w;
          });
        });
        rows.forEach((r) => {
          const rowW = r.length ? r[r.length - 1]._x + (r[r.length - 1].x1 - r[r.length - 1].x0 - 2 * PAD) : 0;
          const off = disp ? Math.max(0, (M - rowW) / 2) : 0;
          r.forEach((w) => { w.x = w._x + off; w.y = y; placed.add(w); });
          y += disp ? 60 : PITCH;
        });
        if (disp) y += 10;
        if (pi < order.length - 1) y += PGAP;
      });
      const bs = (L.PW * s).toFixed(2) + 'px auto';
      words.forEach((w) => {
        const st = w.el.style;
        const on = placed.has(w);
        w.el.classList.toggle('off', !on);
        if (!on) return;
        st.left = (opts.pad[1] + (w.x - PAD) * s).toFixed(2) + 'px';
        st.top = (opts.pad[0] + w.y * s).toFixed(2) + 'px';
        st.width = ((w.x1 - w.x0) * s).toFixed(2) + 'px';
        st.height = ((w.y1 - w.y0) * s).toFixed(2) + 'px';
        st.backgroundSize = bs;
        st.backgroundPosition = (-w.x0 * s).toFixed(2) + 'px ' + (-w.y0 * s).toFixed(2) + 'px';
      });
      const H = opts.pad[0] * 2 + (y - PITCH + 52) * s;
      inner.style.height = H.toFixed(1) + 'px';
      api.height = H;
      if (opts.onLayout) opts.onLayout(api);
      el.dispatchEvent(new CustomEvent('layout'));
      if (!el.classList.contains('anim')) requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('anim')));
    }
    const api = {
      el, words, layout, height: 0,
      scale: () => s,
      byTag: (tag) => words.filter((w) => w.tag === tag && !w.el.classList.contains('off')),
      word: (key) => words.find((w) => w.key === key),
      rectOf(tag, rel) {
        const ws = typeof tag === 'string' ? api.byTag(tag) : tag;
        return L.union(ws.map((w) => w.el), rel || el);
      },
      show(paras) { shown = paras.slice(); layout(); },
      shown: () => shown.slice(),
      set font(v) { opts.font = v; layout(); },
      get font() { return opts.font; }
    };
    let lastW = -1;
    new ResizeObserver(() => { const w = el.clientWidth; if (w !== lastW) { lastW = w; layout(); } }).observe(el);
    requestAnimationFrame(layout);
    return api;
  };

  // Union rectangle of elements, relative to an element (left/top/width/height in css px).
  L.union = function (els, rel) {
    const R = rel.getBoundingClientRect();
    let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
    els.forEach((e) => { const q = e.getBoundingClientRect(); l = Math.min(l, q.left); t = Math.min(t, q.top); r = Math.max(r, q.right); b = Math.max(b, q.bottom); });
    if (l === Infinity) return { left: 0, top: 0, width: 0, height: 0, right: 0, bottom: 0, cx: 0, cy: 0 };
    return { left: l - R.left, top: t - R.top, width: r - l, height: b - t, right: r - R.left, bottom: b - R.top, cx: (l + r) / 2 - R.left, cy: (t + b) / 2 - R.top };
  };

  // A cut-out of the scan as its own element (for dragging a piece of the paper about).
  L.cutout = function (wordsList, scale) {
    const s = scale || 0.4;
    const box = h('span', 'qcut');
    let x = 0;
    wordsList.forEach((w, k) => {
      if (k) x += (w.line === wordsList[k - 1].line && w.i === wordsList[k - 1].i + 1) ? (w.x0 - wordsList[k - 1].x1 + 2 * PAD) : 15;
      const p = h('span', 'qw');
      const st = p.style;
      st.left = (x * s).toFixed(2) + 'px'; st.top = '0px';
      st.width = ((w.x1 - w.x0) * s).toFixed(2) + 'px';
      st.height = ((w.y1 - w.y0) * s).toFixed(2) + 'px';
      st.backgroundSize = (L.PW * s).toFixed(2) + 'px auto';
      st.backgroundPosition = (-w.x0 * s).toFixed(2) + 'px ' + (-w.y0 * s).toFixed(2) + 'px';
      box.appendChild(p);
      x += (w.x1 - w.x0);
    });
    box.style.width = (x * s).toFixed(2) + 'px';
    box.style.height = (Math.max.apply(null, wordsList.map((w) => w.y1 - w.y0)) * s).toFixed(2) + 'px';
    box.setAttribute('aria-label', wordsList.map((w) => w.text).join(' '));
    return box;
  };

  /* ---------- maths: typed lines ---------- */
  // Typed lines use: digits . x ² + − × ÷ = ( ) Q Q′
  const Qf = (x) => -1.5 * x * x + 9.6 * x - 3.5;
  const Qp = (x) => -3 * x + 9.6;
  L.Q = Qf; L.Qp = Qp;
  function tokenize(str) {
    const s = String(str).replace(/·/g, '.').replace(/\^2/g, '²').replace(/[’'ʹ]/g, '′').replace(/[–—-]/g, '−').replace(/\*/g, '×').replace(/\//g, '÷').replace(/\s+/g, '');
    const out = []; let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (/[0-9.]/.test(c)) { let j = i; while (j < s.length && /[0-9.]/.test(s[j])) j++; const n = s.slice(i, j); if ((n.match(/\./g) || []).length > 1 || n === '.') throw new Error('number'); out.push({ t: 'n', v: parseFloat(n) }); i = j; continue; }
      if (c === 'Q' || c === 'q') { if (s[i + 1] === '′') { out.push({ t: 'f', v: 'Qp' }); i += 2; } else { out.push({ t: 'f', v: 'Q' }); i++; } continue; }
      if (c === 'x' || c === 'X') { out.push({ t: 'x' }); i++; continue; }
      if ('+−×÷()²='.includes(c)) { out.push({ t: c }); i++; continue; }
      throw new Error('char ' + c);
    }
    return out;
  }
  function parse(tokens) {
    let p = 0;
    const peek = () => tokens[p], eat = (t) => { if (tokens[p] && tokens[p].t === t) return tokens[p++]; throw new Error('want ' + t); };
    const startsAtom = (k) => k && (k.t === 'n' || k.t === 'x' || k.t === 'f' || k.t === '(');
    function expr() {
      let n = term();
      while (peek() && (peek().t === '+' || peek().t === '−')) { const op = tokens[p++].t; n = { op, a: n, b: term() }; }
      return n;
    }
    function term() {
      let n = unary();
      for (;;) {
        const k = peek();
        if (k && (k.t === '×' || k.t === '÷')) { p++; n = { op: k.t, a: n, b: unary() }; }
        else if (startsAtom(k)) { n = { op: '×', a: n, b: power(), imp: true }; }
        else break;
      }
      return n;
    }
    function unary() {
      const k = peek();
      if (k && k.t === '−') { p++; return { op: 'neg', a: unary() }; }
      if (k && k.t === '+') { p++; return unary(); }
      return power();
    }
    function power() {
      let n = atom();
      while (peek() && peek().t === '²') { p++; n = { op: 'sq', a: n }; }
      return n;
    }
    function atom() {
      const k = peek();
      if (!k) throw new Error('end');
      if (k.t === 'n') { p++; return { op: 'n', v: k.v }; }
      if (k.t === 'x') { p++; return { op: 'x' }; }
      if (k.t === 'f') { p++; eat('('); const a = expr(); eat(')'); return { op: k.v, a }; }
      if (k.t === '(') { p++; const a = expr(); eat(')'); return { op: 'par', a }; }
      throw new Error('atom');
    }
    const n = expr();
    if (p !== tokens.length) throw new Error('trailing');
    return n;
  }
  function ev(n, x) {
    switch (n.op) {
      case 'n': return n.v;
      case 'x': return x;
      case 'par': return ev(n.a, x);
      case 'neg': return -ev(n.a, x);
      case 'sq': { const v = ev(n.a, x); return v * v; }
      case '+': return ev(n.a, x) + ev(n.b, x);
      case '−': return ev(n.a, x) - ev(n.b, x);
      case '×': return ev(n.a, x) * ev(n.b, x);
      case '÷': return ev(n.a, x) / ev(n.b, x);
      case 'Q': return Qf(ev(n.a, x));
      case 'Qp': return Qp(ev(n.a, x));
    }
    return NaN;
  }
  const hasX = (n) => !!n && (n.op === 'x' || hasX(n.a) || hasX(n.b));
  const isFnOfX = (n, f) => n.op === f && n.a.op === 'x';
  const SAMPLES = [0.7, 1.9, 2.6, 4.1, 5.3];
  const same = (a, b, tol) => Math.abs(a - b) <= (tol || 1e-6) * Math.max(1, Math.abs(a), Math.abs(b));
  const sameFn = (n, f) => SAMPLES.every((x) => same(ev(n, x), f(x)));
  // Coefficients of a polynomial of degree <= 2 from three samples
  function quad(f) {
    const y0 = f(0), y1 = f(1), y2 = f(2);
    const a = (y2 - 2 * y1 + y0) / 2, b = y1 - y0 - a, c = y0;
    const ok = [3, -2.5, 7.25].every((x) => same(f(x), a * x * x + b * x + c, 1e-6));
    return ok ? { a, b, c } : null;
  }
  function roots(q) {
    const e = 1e-9;
    if (Math.abs(q.a) < e) { if (Math.abs(q.b) < e) return Math.abs(q.c) < e ? 'all' : []; return [-q.c / q.b]; }
    const d = q.b * q.b - 4 * q.a * q.c;
    if (d < -e) return [];
    const r = Math.sqrt(Math.max(0, d));
    return [(-q.b - r) / (2 * q.a), (-q.b + r) / (2 * q.a)].sort((m, n) => m - n);
  }
  const fmtN = (v) => (Math.round(v * 100) / 100).toString();
  // Wrong derivatives students really write, and the note for each (never the answer itself)
  const WRONG_D = [
    { f: (x) => -1.5 * x + 9.6, note: 'The power comes down and multiplies the number in front: 2 × (−1.5).' },
    { f: (x) => -3 * x * x + 9.6, note: 'Bring the 2 down, then take one off the power: x² becomes x.' },
    { f: (x) => -3 * x * x + 9.6 * x, note: 'Bring the 2 down, then take one off the power: x² becomes x, and 9.6x becomes a number.' },
    { f: (x) => -3 * x + 9.6 - 3.5, note: 'A number on its own never changes, so its slope is 0. The −3.5 disappears.' },
    { f: (x) => -3 * x, note: '9.6x is a straight line with slope 9.6, so it leaves 9.6 behind, not 0.' },
    { f: (x) => 3 * x + 9.6, note: 'Keep the sign: 2 × (−1.5) is negative.' },
    { f: (x) => -3 * x - 3.5, note: 'The −3.5 has slope 0 and 9.6x has slope 9.6. Check both.' },
    { f: (x) => -3 * x + 9.6 * x, note: '9.6x differentiates to 9.6, a number: the x goes.' },
    { f: Qf, note: 'That is Q(x) itself. Differentiate it: each power comes down and drops by one.' }
  ];
  const WRONG_X = [
    { v: -3.2, note: 'Check the sign: put it back into −3x + 9.6 and you don’t get 0.' },
    { v: 6.4, note: 'That comes from −1.5x + 9.6 = 0. Check Q′(x) first: the 2 comes down.' },
    { v: 3 / 9.6, note: 'Upside down: 3x = 9.6 means 9.6 ÷ 3, not 3 ÷ 9.6.' },
    { v: (9.6 - Math.sqrt(71.16)) / 3, note: 'That’s where Q(x) = 0: where the profit is zero, not the top. Use Q′(x) = 0.' },
    { v: (9.6 + Math.sqrt(71.16)) / 3, note: 'That’s where Q(x) = 0: where the profit is zero, not the top. Use Q′(x) = 0.' },
    { v: 9.6 - 3, note: '3x = 9.6 means 3 times x. Divide, don’t subtract.' },
    { v: 0, note: 'x = 0 is no phones at all. Set Q′(x) = 0 and solve that.' }
  ];
  const WRONG_V = [
    { v: 0, qp: true, note: 'Q′(3.2) is the slope at the top, which is always 0. The profit is Q(3.2).' },
    { v: 50.26, note: 'Square 3.2 first, then multiply by −1.5.' },
    { v: 42.58, note: '−1.5 × 10.24 is negative.' },
    { v: 11.9, tol: 0.06, note: 'Close. Don’t round on the way: keep every digit until the end.' },
    { v: Qf(6.4), note: 'That’s Q(6.4). Find the right x first.' },
    { v: Qf(-3.2), note: 'That’s Q(−3.2). Check the sign of your x.' }
  ];

  /* Lab.math.judge(line) -> { ok, step, kind, note, value }
     step: 'diff' | 'zero' | 'solve' | 'value' | 'given' | null. ok: true when the line is right.
     note: a short reason when it's wrong, pointing at the slip without giving the answer. */
  L.math = {
    tokenize, parse, ev, sameFn, quad, roots,
    read(str) { try { const segs = String(str).split(/=/); if (segs.some((g) => !g.trim())) return null; return segs.map((g) => parse(tokenize(g))); } catch (e) { return null; } },
    judge(str) {
      const raw = String(str || '').trim();
      if (!raw) return { ok: false, step: null, kind: 'empty', note: '' };
      const segs = L.math.read(raw);
      if (!segs) return { ok: false, step: null, kind: 'syntax', note: 'I can’t read that line. Check the brackets and signs.' };
      const X = segs.map(hasX);
      // A line about Q′(x) or Q(x) itself
      if (segs.length >= 2 && isFnOfX(segs[0], 'Qp')) {
        const rest = segs.slice(1);
        if (rest.every((g) => !hasX(g))) {
          if (rest.every((g) => same(ev(g, 0), 0))) return { ok: true, step: 'zero', kind: 'set0', note: '' };
          return { ok: false, step: 'zero', kind: 'set0bad', note: 'At the top the slope is 0, so Q′(x) = 0.' };
        }
        const bad = rest.find((g) => !sameFn(g, Qp));
        if (!bad) return { ok: true, step: 'diff', kind: 'diff', note: '' };
        const w = WRONG_D.find((d) => sameFn(bad, d.f));
        return { ok: false, step: 'diff', kind: 'diffbad', note: w ? w.note : 'Differentiate each term: the power comes down in front, then drops by one.' };
      }
      if (segs.length >= 2 && isFnOfX(segs[0], 'Q')) {
        const rest = segs.slice(1);
        if (rest.every((g) => !hasX(g))) {
          return { ok: false, step: 'zero', kind: 'Qzero', note: 'Q(x) = 0 finds where the profit is zero. The top is where the slope is zero: Q′(x).' };
        }
        if (rest.every((g) => sameFn(g, Qf))) return { ok: true, step: 'given', kind: 'given', note: '' };
        return { ok: false, step: 'given', kind: 'copy', note: 'Check you copied Q(x) from the paper exactly.' };
      }
      // One expression on its own
      if (segs.length === 1) {
        const g = segs[0];
        if (hasX(g)) {
          if (sameFn(g, Qp)) return { ok: true, step: 'diff', kind: 'diff', note: '' };
          const w = WRONG_D.find((d) => sameFn(g, d.f));
          return { ok: false, step: 'diff', kind: 'diffbad', note: w ? w.note : 'Differentiate each term: the power comes down in front, then drops by one.' };
        }
        const v = ev(g, 0);
        if (same(v, 3.2, 1e-4)) return { ok: true, step: 'solve', kind: 'xbare', value: v, note: '' };
        if (same(v, 11.86, 4e-4)) return { ok: true, step: 'value', kind: 'value', value: v, note: '' };
        const wx = WRONG_X.find((d) => same(v, d.v, 1e-3));
        if (wx) return { ok: false, step: 'solve', kind: 'xbad', value: v, note: wx.note };
        const wv = WRONG_V.find((d) => !d.qp && Math.abs(v - d.v) <= (d.tol || 0.01));
        if (wv) return { ok: false, step: 'value', kind: 'vbad', value: v, note: wv.note };
        return { ok: false, step: null, kind: 'num', value: v, note: 'Where does ' + fmtN(v) + ' come from? Write the line it comes from.' };
      }
      // All numbers: a worked calculation like Q(3.2) = ... = 11.86
      if (!X.some(Boolean)) {
        const vals = segs.map((g) => ev(g, 0));
        const allSame = vals.every((v) => Math.abs(v - vals[0]) <= 0.006 + 1e-4 * Math.abs(v));
        const last = vals[vals.length - 1];
        const callQp = segs.some((g) => g.op === 'Qp');
        if (callQp && allSame) return { ok: false, step: 'value', kind: 'slope', value: last, note: WRONG_V[0].note };
        if (!allSame) {
          // the student's arithmetic slipped between two sides
          const wv = WRONG_V.find((d) => !d.qp && Math.abs(last - d.v) <= (d.tol || 0.01));
          return { ok: false, step: 'value', kind: 'arith', value: last, note: wv ? wv.note : 'The two sides aren’t equal. Check the arithmetic: square first, then multiply.' };
        }
        if (Math.abs(last - 11.86) <= 0.006) {
          const lastSeg = segs[segs.length - 1];
          const plain = lastSeg.op === 'n' || (lastSeg.op === 'neg' && lastSeg.a.op === 'n');
          if (!plain) return { ok: true, step: 'value', kind: 'subst', value: last, note: '' }; // a calculator is allowed: the right substitution is the step
          return { ok: true, step: 'value', kind: 'value', value: last, note: '' };
        }
        if (Math.abs(last - 3.2) <= 1e-4) return { ok: true, step: 'solve', kind: 'xcalc', value: last, note: '' };
        const wv = WRONG_V.find((d) => !d.qp && Math.abs(last - d.v) <= (d.tol || 0.01));
        return { ok: false, step: 'value', kind: 'vbad', value: last, note: wv ? wv.note : 'Put the x you found into Q(x), the profit.' };
      }
      // An equation in x: find what x it gives
      const xs = segs.filter((g) => hasX(g));
      const cs = segs.filter((g) => !hasX(g)).map((g) => ev(g, 0));
      if (cs.length > 1 && !cs.every((v) => Math.abs(v - cs[0]) <= 1e-6 * Math.max(1, Math.abs(v)))) {
        return { ok: false, step: 'solve', kind: 'arith', note: 'The numbers on the right aren’t equal. Check the division.' };
      }
      const A = segs[0], B = segs[segs.length - 1];
      const q = quad((x) => ev(A, x) - ev(B, x));
      if (!q) return { ok: false, step: null, kind: 'eq', note: 'I can’t solve that line. Is it the line you meant?' };
      const rs = roots(q);
      if (rs === 'all') return { ok: false, step: null, kind: 'eqall', note: 'Both sides are the same, so that line doesn’t tell you x.' };
      const bareX = segs.some((g) => g.op === 'x');
      if (rs.length === 1 && segs.length > 2) {
        // every part of a chain must agree at the x it gives (x = 9.6 ÷ 3 = 3.2, not (x) = 0x = 3.2)
        const at = segs.map((g) => ev(g, rs[0]));
        if (!at.every((v) => Math.abs(v - at[0]) <= 1e-6 * Math.max(1, Math.abs(v)))) {
          return { ok: false, step: bareX ? 'solve' : 'zero', kind: 'chain', note: 'The parts of that line aren’t all equal. Check each step.' };
        }
      }
      if (rs.length === 1 && Math.abs(rs[0] - 3.2) < 1e-6) {
        const solved = bareX && segs.filter((g) => hasX(g)).length === 1;
        return { ok: true, step: solved ? 'solve' : 'zero', kind: solved ? 'x' : 'linear', value: 3.2, note: '' };
      }
      if (rs.length === 2 && Math.abs(q.a) > 1e-9 && sameFn({ op: '−', a: A, b: B }, (x) => Qf(x) * (q.a / -1.5))) {
        return { ok: false, step: 'zero', kind: 'Qzero', note: 'Setting Q(x) to 0 finds where the profit is zero, not the top. Use Q′(x).' };
      }
      const r = rs[0];
      const wx = r != null && WRONG_X.find((d) => Math.abs(r - d.v) < 1e-3);
      return { ok: false, step: bareX ? 'solve' : 'zero', kind: 'xbad', value: r, note: wx ? wx.note : 'Put your x back into −3x + 9.6. Do you get 0?' };
    },
    // Marks for a set of steps done (15D scale)
    marksFor(set) { const n = ['diff', 'zero', 'solve', 'value'].filter((s) => set.has(s)).length; return L.MARKS.ladder[n]; }
  };

  /* The calculator's answer after a right substitution (Lab.calc(host, 11.86)): the exam allows a calculator,
     so the student writes the method and the screen works it out, shown as a calculator read-out. */
  L.calc = function (host, value) {
    const v = String(+(+value).toFixed(4));
    const c = h('span', 'calc', '<svg viewBox="0 0 12 16" width="10" height="13" aria-hidden="true"><rect x=".75" y=".75" width="10.5" height="14.5" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><rect x="2.8" y="2.8" width="6.4" height="3" rx=".6" fill="currentColor"/><circle cx="3.8" cy="9" r=".9" fill="currentColor"/><circle cx="8.2" cy="9" r=".9" fill="currentColor"/><circle cx="3.8" cy="12.4" r=".9" fill="currentColor"/><circle cx="8.2" cy="12.4" r=".9" fill="currentColor"/></svg><span>= ' + v + '</span>');
    c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'calculator: ' + v);
    host.appendChild(c);
    return c;
  };

  // Typed text -> display HTML for handwriting (Caveat): minus as a dash, superscripts kept
  L.fmt = function (str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/·/g, '.').replace(/−/g, '<span class="mn">–</span>').replace(/′/g, '<span class="pr">\'</span>')
      .replace(/×/g, '<span class="op">×</span>').replace(/÷/g, '<span class="op">÷</span>');
  };

  /* ---------- ink ---------- */
  L.ink = {
    /* Write text (or html) into el a letter at a time with a pen nib following. Returns a promise. */
    write(el, text, o) {
      o = Object.assign({ cps: 26, pen: true, html: false, delay: 0 }, o || {});
      el.classList.add('inkw');
      const html = o.html ? text : L.fmt(text);
      el.innerHTML = '';
      const tmp = h('div'); tmp.innerHTML = html;
      const chars = [];
      (function walk(src, dst) {
        src.childNodes.forEach((n) => {
          if (n.nodeType === 3) {
            for (const c of n.textContent) { const sp = h('span', 'ch'); sp.textContent = c; dst.appendChild(sp); chars.push(sp); }
          } else if (n.nodeType === 1) { const cl = n.cloneNode(false); dst.appendChild(cl); walk(n, cl); }
        });
      })(tmp, el);
      let pen = null;
      if (o.pen && !reduce) { pen = h('span', 'nib'); el.appendChild(pen); }
      if (reduce) { chars.forEach((c) => c.classList.add('on')); return Promise.resolve(); }
      return new Promise((res) => {
        let i = 0;
        const step = () => {
          if (el.dataset.stop) { chars.forEach((c) => c.classList.add('on')); if (pen) pen.remove(); res(); return; }
          if (i >= chars.length) { if (pen) { pen.classList.add('away'); setTimeout(() => pen.remove(), 300); } res(); return; }
          const c = chars[i++]; c.classList.add('on');
          if (pen) { pen.style.left = (c.offsetLeft + c.offsetWidth) + 'px'; pen.style.top = (c.offsetTop + c.offsetHeight * 0.72) + 'px'; }
          const ms = 1000 / o.cps * (c.textContent === ' ' ? 0.4 : 1) * (0.75 + Math.random() * 0.5);
          setTimeout(step, ms);
        };
        setTimeout(step, o.delay);
      });
    },
    /* An svg layer over host for hand-drawn marks. */
    layer(host, cls) {
      const NS = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('class', 'inkl' + (cls ? ' ' + cls : ''));
      host.appendChild(svg);
      return svg;
    },
    path(svg, d, o) {
      o = Object.assign({ color: 'var(--red)', w: 2.4, dur: 420, delay: 0, fill: 'none', cls: '' }, o || {});
      const NS = 'http://www.w3.org/2000/svg';
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', d); p.setAttribute('fill', o.fill); p.setAttribute('stroke', o.color);
      p.setAttribute('stroke-width', o.w); p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round');
      if (o.cls) p.setAttribute('class', o.cls);
      svg.appendChild(p);
      if (!reduce && o.dur) {
        const len = p.getTotalLength();
        p.style.strokeDasharray = len; p.style.strokeDashoffset = len;
        p.getBoundingClientRect();
        p.style.transition = 'stroke-dashoffset ' + o.dur + 'ms cubic-bezier(.5,0,.3,1) ' + o.delay + 'ms';
        requestAnimationFrame(() => { p.style.strokeDashoffset = '0'; });
      }
      return p;
    },
    // A loose hand-drawn ring around a rect {left, top, width, height}
    ring(svg, r, o) {
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const rx = r.width / 2 + 8, ry = r.height / 2 + 6;
      const pts = []; const a0 = -2.6, sweep = Math.PI * 2 + 0.5;
      for (let i = 0; i <= 18; i++) {
        const a = a0 + sweep * i / 18;
        const j = 1 + (Math.sin(i * 2.3) * 0.035) + (i > 15 ? 0.06 : 0);
        pts.push([cx + Math.cos(a) * rx * j, cy + Math.sin(a) * ry * j]);
      }
      return L.ink.path(svg, smooth(pts), Object.assign({ dur: 520 }, o));
    },
    under(svg, r, o) {
      const y = r.top + r.height + 2;
      const d = `M${r.left - 2},${y + 1} C${r.left + r.width * 0.3},${y - 1.5} ${r.left + r.width * 0.7},${y + 2.5} ${r.left + r.width + 3},${y - 0.5}`;
      return L.ink.path(svg, d, Object.assign({ dur: 300 }, o));
    },
    strike(svg, r, o) {
      const y = r.top + r.height * 0.55;
      const d = `M${r.left - 3},${y + 2} C${r.left + r.width * 0.35},${y - 3} ${r.left + r.width * 0.65},${y + 3} ${r.left + r.width + 3},${y - 2}`;
      return L.ink.path(svg, d, Object.assign({ dur: 260 }, o));
    },
    tick(svg, x, y, o) { return L.ink.path(svg, `M${x - 7},${y - 1} L${x - 2},${y + 6} L${x + 9},${y - 10}`, Object.assign({ dur: 260, w: 3 }, o)); },
    cross(svg, x, y, o) { return L.ink.path(svg, `M${x - 6},${y - 6} L${x + 6},${y + 6} M${x + 6},${y - 6} L${x - 6},${y + 6}`, Object.assign({ dur: 260, w: 3 }, o)); },
    // A curved arrow from p to q, bending by bend (px), with a head at q
    arrow(svg, p, q, o) {
      o = Object.assign({ bend: 22 }, o || {});
      const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
      const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len;
      const c = [mx + nx * o.bend, my + ny * o.bend];
      const g = L.ink.path(svg, `M${p[0]},${p[1]} Q${c[0]},${c[1]} ${q[0]},${q[1]}`, o);
      const ang = Math.atan2(q[1] - c[1], q[0] - c[0]);
      const a1 = ang + 2.6, a2 = ang - 2.6, hl = 9;
      L.ink.path(svg, `M${q[0] + Math.cos(a1) * hl},${q[1] + Math.sin(a1) * hl} L${q[0]},${q[1]} L${q[0] + Math.cos(a2) * hl},${q[1] + Math.sin(a2) * hl}`, Object.assign({}, o, { delay: (o.delay || 0) + (o.dur || 420) - 60, dur: 160 }));
      return g;
    },
    clear(svg) { while (svg.firstChild) svg.firstChild.remove(); }
  };
  function smooth(pts) {
    let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
    }
    return d;
  }
  L.smooth = smooth;

  /* ---------- the professor ---------- */
  L.prof = function (size, cls) {
    const i = h('img', 'prof' + (cls ? ' ' + cls : ''));
    i.src = L.PROF; i.alt = 'The professor'; i.width = size || 40; i.height = Math.round((size || 40) * 555 / 489);
    i.draggable = false;
    return i;
  };
  /* A note from the professor written in, beside his head. Returns {el, done}. o.color: 'red' | 'ink' | 'blue' */
  L.note = function (host, text, o) {
    o = Object.assign({ prof: true, color: 'red', cps: 34, html: false }, o || {});
    const el = h('div', 'pnote pnote--' + o.color + (o.cls ? ' ' + o.cls : ''));
    if (o.prof) el.appendChild(L.prof(o.size || 34));
    const t = h('span', 'pnote-t'); el.appendChild(t);
    host.appendChild(el);
    const done = L.ink.write(t, text, { cps: o.cps, pen: false, html: o.html });
    return { el, done };
  };

  /* ---------- the mark: the examiner's red circled score ---------- */
  L.marks = function (host) {
    const el = h('div', 'xmark');
    el.innerHTML = '<span class="xmark-n">0</span><span class="xmark-of">/15</span>';
    const svg = L.ink.layer(el, 'xmark-ring');
    host.appendChild(el);
    let cur = 0;
    const api = {
      el,
      set(m) {
        if (m === cur) return;
        const up = m > cur; cur = m;
        el.querySelector('.xmark-n').textContent = m;
        el.classList.remove('bump'); void el.offsetWidth; if (up) el.classList.add('bump');
        L.ink.clear(svg);
        if (m > 0) L.ink.ring(svg, { left: 4, top: 4, width: el.clientWidth - 8, height: el.clientHeight - 8 }, { w: 2, dur: 600 });
      },
      get: () => cur
    };
    return api;
  };

  /* ---------- the keypad ---------- */
  const KEYS = [
    ['Q(x)', 'Q′(x)', 'x', '²', '(', ')'],
    ['7', '8', '9', '+', '−', '⌫'],
    ['4', '5', '6', '×', '÷', '='],
    ['1', '2', '3', '0', '.', '↵']
  ];
  let kp = null, kopts = null, ktok = [], caretSq = false;
  function buildKeypad() {
    kp = document.getElementById('kp');
    if (!kp) { kp = h('div'); kp.id = 'kp'; document.getElementById('lab').appendChild(kp); }
    kp.setAttribute('role', 'group'); kp.setAttribute('aria-label', 'Maths keypad');
    const grid = h('div', 'kp-grid');
    KEYS.forEach((row) => row.forEach((k) => {
      const b = h('button', 'kp-k', k === '↵' ? 'Done' : k === '⌫' ? '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M9 5h11v14H9l-6-7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 9l5 6M17 9l-5 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' : L.fmt(k));
      b.type = 'button'; b.dataset.k = k;
      if (/[0-9.]/.test(k)) b.classList.add('kp-num');
      if (k === '↵') b.classList.add('kp-go');
      if (k === '⌫') { b.classList.add('kp-del'); b.setAttribute('aria-label', 'Delete'); }
      if (k === 'Q(x)' || k === 'Q′(x)') b.classList.add('kp-fn');
      grid.appendChild(b);
    }));
    kp.appendChild(grid);
    // press on pointerdown so fast typing feels instant and focus never leaves the line
    grid.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('.kp-k'); if (!b) return;
      e.preventDefault();
      b.classList.add('down'); setTimeout(() => b.classList.remove('down'), 120);
      press(b.dataset.k);
    });
    document.addEventListener('keydown', (e) => {
      if (!kopts || e.metaKey || e.ctrlKey || e.altKey) return;
      const map = { Enter: '↵', Backspace: '⌫', '-': '−', '*': '×', '/': '÷', '^': '²', "'": '′', X: 'x', q: 'Q', Escape: 'esc' };
      let k = map[e.key] || e.key;
      if (k === 'esc') { L.keypad.close(); return; }
      if (k === 'Q' || k === 'q') k = 'Q';
      if (k === '′') { // turn a trailing Q into Q′
        if (ktok[ktok.length - 1] === 'Q') { ktok[ktok.length - 1] = 'Q′'; emit(); e.preventDefault(); }
        return;
      }
      if (k === '2' && caretSq) { caretSq = false; e.preventDefault(); return; } // '^2' typed: the ² is already in
      caretSq = e.key === '^';
      if (/^[0-9.x+−×÷=()²Q↵⌫]$/.test(k) || k === '↵' || k === '⌫') { e.preventDefault(); press(k); }
    });
  }
  function emit() { if (kopts && kopts.onChange) kopts.onChange(ktok.join('')); }
  function press(k) {
    if (!kopts) return;
    L.buzz(6);
    if (k === '↵') { if (kopts.onEnter) kopts.onEnter(ktok.join('')); return; }
    if (k === '⌫') { ktok.pop(); emit(); return; }
    ktok.push(k); emit();
  }
  L.keypad = {
    /* open({value, onChange(str), onEnter(str), onClose()}) */
    open(o) {
      if (!kp) buildKeypad();
      if (kopts && kopts !== o && kopts.onClose) kopts.onClose();
      kopts = o;
      ktok = splitTokens(o.value || '');
      document.getElementById('lab').classList.add('kp-open');
      emit();
    },
    close() {
      const o = kopts; kopts = null;
      document.getElementById('lab').classList.remove('kp-open');
      if (o && o.onClose) o.onClose();
    },
    set(v) { ktok = splitTokens(v); emit(); },
    get value() { return ktok.join(''); },
    get isOpen() { return !!kopts; },
    owner: () => kopts
  };
  function splitTokens(v) {
    const out = []; const s = String(v);
    for (let i = 0; i < s.length;) {
      if (s.startsWith('Q′(x)', i)) { out.push('Q′(x)'); i += 5; continue; }
      if (s.startsWith('Q(x)', i)) { out.push('Q(x)'); i += 4; continue; }
      out.push(s[i]); i++;
    }
    return out;
  }
  // A typed line with a caret, for showing what's being typed
  L.typed = function (el, str, placeholder) {
    el.innerHTML = str ? L.fmt(str) + '<span class="caret"></span>' : '<span class="ph">' + (placeholder || '') + '</span><span class="caret"></span>';
  };

  /* ---------- feel ---------- */
  L.buzz = function (ms) { try { if (navigator.vibrate) navigator.vibrate(ms || 8); } catch (e) { /* not supported */ } };
  let actx = null;
  L.sound = function (kind) {
    try {
      if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
      const t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain();
      const f = { tick: [1800, 0.02, 0.025], snap: [520, 0.06, 0.05], good: [660, 0.05, 0.22], bad: [180, 0.05, 0.16], pen: [2600, 0.008, 0.03] }[kind] || [800, 0.03, 0.05];
      o.type = kind === 'good' ? 'sine' : 'triangle';
      o.frequency.setValueAtTime(f[0], t);
      if (kind === 'good') o.frequency.exponentialRampToValueAtTime(f[0] * 1.5, t + 0.12);
      if (kind === 'bad') o.frequency.exponentialRampToValueAtTime(f[0] * 0.7, t + 0.14);
      g.gain.setValueAtTime(f[1], t); g.gain.exponentialRampToValueAtTime(0.0001, t + f[2]);
      o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + f[2] + 0.02);
    } catch (e) { /* audio blocked */ }
  };

  /* ---------- drag helper ---------- */
  // L.drag(el, {start(e,pt), move(e,pt,d), end(e,pt,d,moved)}) using pointer events with capture; pt = client {x,y}
  L.drag = function (el, o) {
    el.style.touchAction = o.touchAction || 'none';
    el.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      const p0 = { x: e.clientX, y: e.clientY }; let moved = false; let live = true;
      if (o.start && o.start(e, p0) === false) return;
      el.setPointerCapture(e.pointerId);
      const mv = (ev) => {
        if (!live) return;
        const d = { x: ev.clientX - p0.x, y: ev.clientY - p0.y };
        if (!moved && Math.hypot(d.x, d.y) > (o.slop || 6)) moved = true;
        if (o.move) o.move(ev, { x: ev.clientX, y: ev.clientY }, d, moved);
      };
      const up = (ev) => {
        live = false;
        el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
        if (o.end) o.end(ev, { x: ev.clientX, y: ev.clientY }, { x: ev.clientX - p0.x, y: ev.clientY - p0.y }, moved, ev.type === 'pointercancel');
      };
      el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    });
  };

  /* ---------- the selector ---------- */
  const protos = []; let current = null;
  L.register = function (p) { protos.push(p); protos.sort((a, b) => a.n - b.n); };
  L.show = function (id) {
    const p = protos.find((q) => q.id === id) || protos[0];
    if (!p) return;
    if (current === p) return;
    L.keypad.close();
    const stage = document.getElementById('stage');
    if (current) { current.root.classList.remove('on'); if (current.api && current.api.pause) current.api.pause(); }
    if (!p.root) {
      p.root = h('section', 'proto proto--' + p.id);
      p.root.setAttribute('aria-label', p.name);
      stage.appendChild(p.root);
      p.api = p.mount(p.root) || {};
    } else if (p.api && p.api.resume) p.api.resume();
    p.root.classList.add('on');
    current = p;
    document.querySelectorAll('#sel .tab').forEach((t) => { const on = t.dataset.id === p.id; t.classList.toggle('on', on); t.setAttribute('aria-selected', on); });
    document.getElementById('about-t').textContent = p.about || '';
    document.getElementById('about-h').textContent = p.n + '. ' + p.name;
    if (location.hash.slice(1) !== p.id) history.replaceState(null, '', '#' + p.id);
  };
  L.reset = function () {
    const p = current; if (!p) return;
    L.keypad.close();
    if (p.api && p.api.destroy) p.api.destroy();
    p.root.remove(); p.root = null; current = null;
    L.show(p.id);
  };
  L.boot = function () {
    const sel = document.getElementById('tabs');
    protos.forEach((p) => {
      const b = h('button', 'tab', '<span class="tab-n">' + p.n + '</span><span class="tab-l">' + (p.short || p.name) + '</span>');
      b.type = 'button'; b.dataset.id = p.id; b.setAttribute('role', 'tab'); b.title = p.name;
      b.addEventListener('click', () => L.show(p.id));
      sel.appendChild(b);
    });
    const menu = document.getElementById('menu'), more = document.getElementById('more');
    more.addEventListener('click', () => { const open = menu.hidden; menu.hidden = !open; more.setAttribute('aria-expanded', open); });
    document.addEventListener('pointerdown', (e) => { if (!menu.hidden && !menu.contains(e.target) && e.target !== more && !more.contains(e.target)) { menu.hidden = true; more.setAttribute('aria-expanded', false); } });
    document.getElementById('reset').addEventListener('click', () => { menu.hidden = true; L.reset(); });
    document.addEventListener('keydown', (e) => {
      if (L.keypad.isOpen || e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^[1-6]$/.test(e.key) && document.getElementById('sel').contains(document.activeElement)) { const p = protos[+e.key - 1]; if (p) L.show(p.id); }
    });
    window.addEventListener('hashchange', () => L.show(location.hash.slice(1)));
    L.show(location.hash.slice(1) || protos[0].id);
  };
})();
