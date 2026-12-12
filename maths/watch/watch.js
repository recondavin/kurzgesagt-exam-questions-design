// maths-watch.html?q=<question id>: one exam question explained as a short film, one idea a screen. The user showed a
// 60-second calculus explainer and asked for "one question in this style that he did": a dark screen, a coloured serif
// title, a plain question on top, one big picture where the motion makes the point (a dot sliding along the curve with
// its tangent and a live number), one line of maths, a short caption. It keeps the user's "try first, then explain":
// a screen can stop and ask before it shows.
//
// A film is data: maths/watch/films/<id>.js sets window.MathsFilm = { id, ch, label, screens: [...] }. A screen is
// { part, title, q, graph, dur, voice, layout, acts: [...] }; acts are timed (at, dur in seconds) and everything on
// screen is drawn from the screen's clock, so pausing, going back and replaying are exact. Act kinds: curve, ride,
// pt, drop, hline, vline, span, tex, cap, read, sign, ask, minis. See tools/maths/MODEL.md ("Films").
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var COL = { cyan: '#67E8F9', violet: '#A99CF7', pink: '#F07AB0', gold: '#F6D08B', white: '#ECECF4' };
  var W = 400, H = 300, PL = 46, PR = 18, PT = 18, PB = 30;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NARRATION_VERSION = '5', NARRATION_VOLUME = 0.55;

  function col(c) { return COL[c] || c || COL.cyan; }
  function fx(n, d) { if (d == null) d = 2; var v = Math.abs(n) < Math.pow(10, -d) / 2 ? 0 : n; return v.toFixed(d).replace('-', '−'); }
  function el(tag, cls, html) { var n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; }
  function sv(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { if (attrs[k] != null) n.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(n);
    return n;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function tex(s, display) { try { return window.katex.renderToString(s, { throwOnError: false, displayMode: !!display }); } catch (e) { return esc(s); } }
  // Words with bits of maths in $...$.
  function words(s) { return String(s || '').split('$').map(function (bit, i) { return i % 2 ? tex(bit) : esc(bit); }).join(''); }
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function prog(a, t, dflt) { var d = a.dur != null ? a.dur : (dflt || 0); if (d <= 0 || reduce) return t >= a.at ? 1 : 0; return clamp((t - a.at) / d); }
  function io(p) { return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; }
  function back(p) { var c1 = 1.70158, c3 = c1 + 1; return p <= 0 ? 0 : 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); }
  function slope(f, x) { var h = 1e-4; return (f(x + h) - f(x - h)) / (2 * h); }

  var film = null, stage, partEl, titleEl, qEl, graphBox, texBox, readEl, signEl, capBox, askEl, layer, progEl, countEl, labelEl, hintEl, pausedEl, soundBtn, pauseBtn;
  var cur = -1, clock = 0, playing = true, asking = null, ctx = null, last = 0, versions = {}, voiceOn = true, audio = null, voiceDone = true;

  // ---------- the picture ----------
  function makeGraph(g) {
    graphBox.innerHTML = '';
    var svg = sv('svg', { viewBox: '0 0 ' + W + ' ' + H, preserveAspectRatio: 'xMidYMid meet', 'aria-hidden': 'true' }, graphBox);
    var defs = sv('defs', {}, svg);
    var glow = sv('filter', { id: 'mw-glow', x: '-20%', y: '-20%', width: '140%', height: '140%' }, defs);
    sv('feGaussianBlur', { stdDeviation: '2.4', result: 'b' }, glow);
    var m = sv('feMerge', {}, glow); sv('feMergeNode', { in: 'b' }, m); sv('feMergeNode', { in: 'SourceGraphic' }, m);
    var clip = sv('clipPath', { id: 'mw-plot' }, defs);
    sv('rect', { x: PL - 6, y: PT - 10, width: W - PL - PR + 12, height: H - PT - PB + 10 }, clip);
    var x0 = g.x[0], x1 = g.x[1], y0 = g.y[0], y1 = g.y[1];
    var kx = (W - PL - PR) / (x1 - x0), ky = (H - PT - PB) / (y1 - y0);
    var G = { g: g, svg: svg, kx: kx, ky: ky,
      sx: function (x) { return PL + (x - x0) * kx; }, sy: function (y) { return H - PB - (y - y0) * ky; } };
    var tx = (g.ticks || {}).x || 1, ty = (g.ticks || {}).y || 1, i, v;
    var grid = sv('g', {}, svg);
    for (i = Math.ceil(y0 / ty); (v = i * ty) <= y1 + 1e-9; i++) {
      if (Math.abs(v) > 1e-9) sv('line', { x1: PL, x2: W - PR, y1: G.sy(v), y2: G.sy(v), stroke: '#1f2136', 'stroke-width': 1 }, grid);
      if (Math.abs(v) > 1e-9) sv('text', { x: G.sx(Math.max(x0, 0)) - 8, y: G.sy(v) + 3.5, 'text-anchor': 'end', 'font-size': 10, fill: '#6c7088' }, grid).textContent = +v.toFixed(2);
    }
    for (i = Math.ceil(x0 / tx); (v = i * tx) <= x1 + 1e-9; i++) {
      if (Math.abs(v) > 1e-9) sv('line', { x1: G.sx(v), x2: G.sx(v), y1: PT, y2: H - PB, stroke: '#191b2d', 'stroke-width': 1 }, grid);
      sv('text', { x: G.sx(v), y: G.sy(Math.max(y0, 0)) + 15, 'text-anchor': 'middle', 'font-size': 10, fill: '#6c7088' }, grid).textContent = +v.toFixed(2);
    }
    var ax = G.sy(Math.max(y0, 0)), ay = G.sx(Math.max(x0, 0));
    sv('line', { x1: PL - 4, x2: W - PR, y1: ax, y2: ax, stroke: '#4b4f68', 'stroke-width': 1.3 }, svg);
    sv('line', { x1: ay, x2: ay, y1: PT - 6, y2: H - PB + 4, stroke: '#4b4f68', 'stroke-width': 1.3 }, svg);
    if (g.xlab) sv('text', { x: W - PR, y: ax - 7, 'text-anchor': 'end', 'font-size': 12, fill: '#8a8ea6', class: 'mw-lab' }, svg).textContent = g.xlab;
    if (g.ylab) sv('text', { x: ay + 7, y: PT - 4, 'font-size': 12, fill: '#8a8ea6', class: 'mw-lab' }, svg).textContent = g.ylab;
    G.under = sv('g', { 'clip-path': 'url(#mw-plot)' }, svg);
    G.mid = sv('g', {}, svg);
    G.over = sv('g', {}, svg);
    return G;
  }
  function pathFor(G, f, a, b) {
    if (b <= a) return 'M' + G.sx(a) + ' ' + G.sy(f(a));
    var n = 160, d = '';
    for (var i = 0; i <= n; i++) { var x = a + (b - a) * i / n; d += (i ? 'L' : 'M') + G.sx(x).toFixed(2) + ' ' + G.sy(f(x)).toFixed(2); }
    return d;
  }
  function label(G, parent, x, y, s, c, pos) {
    var dx = { r: 10, l: -10, t: 0, b: 0 }[pos || 'r'], dy = { r: -8, l: -8, t: -13, b: 20 }[pos || 'r'];
    var t = sv('text', { x: x + dx, y: y + dy, 'text-anchor': pos === 'l' ? 'end' : pos === 't' || pos === 'b' ? 'middle' : 'start', 'font-size': 12.5, fill: c, class: 'mw-lab' }, parent);
    t.textContent = s;
    return t;
  }

  // ---------- act kinds: each builds its pieces and returns an update(t) ----------
  var KINDS = {
    curve: function (a, c) {
      var G = c.G, p = sv('path', { d: pathFor(G, a.f, a.from, a.to), fill: 'none', stroke: col(a.c), 'stroke-width': 2.6, 'stroke-linecap': 'round', filter: 'url(#mw-glow)', opacity: a.faint ? 0.35 : null }, G.under);
      var L = p.getTotalLength() || 1;
      p.style.strokeDasharray = L + ' ' + L;
      return function (t) { var k = prog(a, t, 0); p.style.visibility = t >= a.at ? 'visible' : 'hidden'; p.style.strokeDashoffset = L * (1 - (a.dur ? io(k) : k)); };
    },
    // A dot sliding along the curve: its tangent, the ball's height on the upright axis, the line it draws behind it.
    ride: function (a, c) {
      var G = c.G, g = sv('g', {}, G.mid), cc = col(a.c);
      var trace = a.trace ? sv('path', { fill: 'none', stroke: cc, 'stroke-width': 2.6, 'stroke-linecap': 'round', filter: 'url(#mw-glow)' }, G.under) : null;
      var link = a.ball ? sv('line', { stroke: COL.gold, 'stroke-width': 1.2, 'stroke-dasharray': '2 4', opacity: 0.55 }, g) : null;
      var ball = a.ball ? sv('g', {}, g) : null;
      if (ball) { sv('circle', { r: 6.5, fill: '#F4F4F8', filter: 'url(#mw-glow)' }, ball); sv('path', { d: 'M-4.2 -3.6 Q0 0 -4.2 3.6 M4.2 -3.6 Q0 0 4.2 3.6', fill: 'none', stroke: '#9aa0b8', 'stroke-width': 1 }, ball); }
      var tan = a.tangent ? sv('line', { stroke: COL.gold, 'stroke-width': 2.2, 'stroke-linecap': 'round', filter: 'url(#mw-glow)' }, g) : null;
      var dot = sv('circle', { r: 5.5, fill: cc, stroke: '#0b0b14', 'stroke-width': 2 }, g);
      a.cur = { x: a.from, y: a.f(a.from), m: slope(a.f, a.from) };
      c.rides.push(a);
      return function (t) {
        var on = t >= a.at && !c.rides.some(function (r) { return r !== a && r.at > a.at && t >= r.at; });
        g.style.visibility = on ? 'visible' : 'hidden';
        if (trace) trace.style.visibility = t >= a.at ? 'visible' : 'hidden';
        if (t < a.at) return;
        var k = prog(a, t, 0), e = a.ease === 'io' ? io(k) : k, x = a.from + (a.to - a.from) * e, y = a.f(x), m = slope(a.f, x);
        a.cur = { x: x, y: y, m: m };
        var X = G.sx(x), Y = G.sy(y);
        dot.setAttribute('cx', X); dot.setAttribute('cy', Y);
        if (trace) trace.setAttribute('d', pathFor(G, a.f, a.from, x));
        if (tan) {
          var ux = G.kx, uy = -G.ky * m, n = Math.sqrt(ux * ux + uy * uy), r = a.tlen || 46;
          tan.setAttribute('x1', X - ux / n * r); tan.setAttribute('y1', Y - uy / n * r); tan.setAttribute('x2', X + ux / n * r); tan.setAttribute('y2', Y + uy / n * r);
        }
        if (ball) {
          var bx = G.sx(Math.max(G.g.x[0], 0));
          ball.setAttribute('transform', 'translate(' + bx + ' ' + Y + ')');
          link.setAttribute('x1', bx); link.setAttribute('x2', X); link.setAttribute('y1', Y); link.setAttribute('y2', Y);
        }
      };
    },
    pt: function (a, c) {
      var G = c.G, cc = col(a.c), X = G.sx(a.x), Y = G.sy(a.y), g = sv('g', {}, G.over);
      var ring = a.ring ? sv('circle', { cx: X, cy: Y, r: 12, fill: 'none', stroke: cc, 'stroke-width': 1.8 }, g) : null;
      var dot = sv('circle', { cx: X, cy: Y, r: 0, fill: cc, stroke: '#0b0b14', 'stroke-width': 2, filter: 'url(#mw-glow)' }, g);
      var lab = a.label ? label(G, g, X, Y, a.label, cc, a.pos) : null;
      return function (t) {
        var k = prog(a, t, 0.4);
        g.style.visibility = t >= a.at ? 'visible' : 'hidden';
        dot.setAttribute('r', 5.2 * back(k));
        if (lab) lab.style.opacity = k;
        if (ring) { var s = (t - a.at) % 1.6 / 1.6; ring.setAttribute('r', 9 + 7 * s); ring.style.opacity = t >= a.at ? 0.9 * (1 - s) : 0; }
      };
    },
    // Dashed lines from a point down to the time axis and across to the height axis, with the values in gold.
    drop: function (a, c) {
      var G = c.G, X = G.sx(a.x), Y = G.sy(a.y), bx = G.sx(Math.max(G.g.x[0], 0)), by = G.sy(Math.max(G.g.y[0], 0)), g = sv('g', {}, G.mid);
      var st = { stroke: COL.gold, 'stroke-width': 1.3, 'stroke-dasharray': '3 4', opacity: 0.8 };
      var v = sv('line', Object.assign({ x1: X, y1: Y, x2: X, y2: Y }, st), g), h = sv('line', Object.assign({ x1: X, y1: Y, x2: X, y2: Y }, st), g);
      var xl = a.xl != null ? sv('text', { x: X, y: by + 29, 'text-anchor': 'middle', 'font-size': 12, fill: COL.gold }, g) : null;
      var yl = a.yl != null ? sv('text', { x: bx + 6, y: Y - 6, 'font-size': 12, fill: COL.gold }, g) : null;
      if (xl) xl.textContent = a.xl;
      if (yl) yl.textContent = a.yl;
      return function (t) {
        var k = io(prog(a, t, 0.8));
        g.style.visibility = t >= a.at ? 'visible' : 'hidden';
        v.setAttribute('y2', Y + (by - Y) * k); h.setAttribute('x2', X + (bx - X) * k);
        if (xl) xl.style.opacity = k; if (yl) yl.style.opacity = k;
      };
    },
    hline: function (a, c) {
      var G = c.G, Y = G.sy(a.y), x0 = PL, x1 = W - PR, cc = col(a.c), g = sv('g', {}, G.mid);
      var l = sv('line', { x1: x0, y1: Y, x2: x0, y2: Y, stroke: cc, 'stroke-width': 1.6, opacity: 0.9 }, g);
      var lab = a.label ? sv('text', { x: x1, y: Y + 17, 'text-anchor': 'end', 'font-size': 12.5, fill: cc, class: 'mw-lab' }, g) : null;
      if (lab) lab.textContent = a.label;
      return function (t) { var k = io(prog(a, t, 1)); g.style.visibility = t >= a.at ? 'visible' : 'hidden'; l.setAttribute('x2', x0 + (x1 - x0) * k); if (lab) lab.style.opacity = k; };
    },
    vline: function (a, c) {
      var G = c.G, X = G.sx(a.x), y0 = G.sy(Math.max(G.g.y[0], 0)), cc = col(a.c), g = sv('g', {}, G.mid);
      var l = sv('line', { x1: X, y1: y0, x2: X, y2: y0, stroke: cc, 'stroke-width': 1.5, 'stroke-dasharray': '5 5', opacity: 0.85 }, g);
      var lab = a.label ? sv('text', { x: X + 7, y: PT + 4, 'font-size': 12.5, fill: cc, class: 'mw-lab' }, g) : null;
      if (lab) lab.textContent = a.label;
      return function (t) { var k = io(prog(a, t, 0.8)); g.style.visibility = t >= a.at ? 'visible' : 'hidden'; l.setAttribute('y2', y0 + (PT - y0) * k); if (lab) lab.style.opacity = k; };
    },
    // Two equal stretches either side of a line (the mirror): "2 s | 2 s", and a dot travelling across.
    span: function (a, c) {
      var G = c.G, Y = G.sy(a.y), A = G.sx(a.x0), M = G.sx(a.mid), B = G.sx(a.x1), cc = col(a.c), g = sv('g', {}, G.mid);
      var l1 = sv('line', { x1: M, y1: Y, x2: M, y2: Y, stroke: cc, 'stroke-width': 1.5 }, g), l2 = sv('line', { x1: M, y1: Y, x2: M, y2: Y, stroke: cc, 'stroke-width': 1.5 }, g);
      var t1 = sv('text', { x: (A + M) / 2, y: Y + 17, 'text-anchor': 'middle', 'font-size': 12, fill: cc }, g), t2 = sv('text', { x: (M + B) / 2, y: Y + 17, 'text-anchor': 'middle', 'font-size': 12, fill: cc }, g);
      t1.textContent = (a.labels || [])[0] || ''; t2.textContent = (a.labels || [])[1] || '';
      var ghost = sv('circle', { r: 5, fill: 'none', stroke: cc, 'stroke-width': 1.6, cx: A, cy: Y }, g);
      return function (t) {
        var k = prog(a, t, 1.8), k1 = io(clamp(k / 0.45)), k2 = io(clamp((k - 0.45) / 0.55));
        g.style.visibility = t >= a.at ? 'visible' : 'hidden';
        l1.setAttribute('x2', M + (A - M) * k1); l2.setAttribute('x2', M + (B - M) * k1);
        t1.style.opacity = t2.style.opacity = k1;
        ghost.setAttribute('cx', A + (B - A) * k2); ghost.style.opacity = k > 0.45 && k < 1 ? 1 : 0;
      };
    },
    tex: function (a, c) { var n = el('div', '', tex(a.s, true)); texBox.appendChild(n); c.texs.push({ at: a.at, n: n }); return null; },
    cap: function (a, c) { var n = el('div', '', words(a.s)); capBox.appendChild(n); c.caps.push({ at: a.at, n: n }); return null; },
    read: function (a, c) { c.reads.push({ at: a.at, text: function () { return a.s; } }); return null; },
    sign: function (a, c) {
      signEl.hidden = false;
      var w = a.words || ['positive', 'zero', 'negative'], cs = [COL.cyan, COL.gold, COL.violet];
      signEl.innerHTML = w.map(function (s, i) { return '<span style="color:' + cs[i] + '">' + esc(s) + '</span>'; }).join('');
      c.sign = a;
      return null;
    },
    ask: function (a, c) { a.done = null; c.asks.push(a); return null; },
    // The small pictures on the first and last screens, drawn in one after another, each with its word.
    minis: function (a) {
      var row = el('div', 'mw-minis'), ups = [];
      a.items.forEach(function (it, i) {
        var box = el('div', 'mw-mini'), cc = col(it.c), svg = sv('svg', { viewBox: '0 0 84 54' }, box), p = el('p', '', esc(it.word));
        p.style.color = cc;
        box.appendChild(p); row.appendChild(box);
        sv('line', { x1: 8, y1: 48, x2: 80, y2: 48, stroke: '#3d4058', 'stroke-width': 1.2 }, svg);
        sv('line', { x1: 10, y1: 4, x2: 10, y2: 50, stroke: '#3d4058', 'stroke-width': 1.2 }, svg);
        var crv = sv('path', { d: 'M12 46 Q44 -22 76 46', fill: 'none', stroke: cc, 'stroke-width': 2.2, 'stroke-linecap': 'round', filter: 'url(#mw-glow-m' + i + ')' }, svg);
        var f = sv('filter', { id: 'mw-glow-m' + i, x: '-30%', y: '-30%', width: '160%', height: '160%' }, sv('defs', {}, svg));
        sv('feGaussianBlur', { stdDeviation: '1.6', result: 'b' }, f);
        var mg = sv('feMerge', {}, f); sv('feMergeNode', { in: 'b' }, mg); sv('feMergeNode', { in: 'SourceGraphic' }, mg);
        var L = 120;
        crv.style.strokeDasharray = L + ' ' + L;
        var bez = function (u) { return [(1 - u) * (1 - u) * 12 + 2 * (1 - u) * u * 44 + u * u * 76, (1 - u) * (1 - u) * 46 + 2 * (1 - u) * u * -22 + u * u * 46]; };
        var at = function (y, left) { var lo = left ? 0 : 0.5, hi = left ? 0.5 : 1; for (var k = 0; k < 40; k++) { var md = (lo + hi) / 2, up = bez(md)[1] > y; if (left === up) lo = md; else hi = md; } return bez((lo + hi) / 2); };
        var extra = [], dots = [];
        if (it.kind === 'start') { dots.push([12, 46]); }
        if (it.kind === 'two') { extra.push(sv('line', { x1: 8, y1: 24, x2: 80, y2: 24, stroke: COL.violet, 'stroke-width': 1.4 }, svg)); dots.push(at(24, true), at(24, false)); }
        if (it.kind === 'top') { extra.push(sv('line', { x1: 30, y1: 12, x2: 58, y2: 12, stroke: COL.gold, 'stroke-width': 2, 'stroke-linecap': 'round' }, svg)); dots.push([44, 12]); }
        if (it.kind === 'mirror') { extra.push(sv('line', { x1: 44, y1: 6, x2: 44, y2: 48, stroke: COL.gold, 'stroke-width': 1.3, 'stroke-dasharray': '3 3' }, svg)); dots.push(at(34, true), at(34, false)); }
        dots = dots.map(function (d) { return sv('circle', { cx: d[0], cy: d[1], r: 0, fill: COL.gold, stroke: '#0b0b14', 'stroke-width': 1.4 }, svg); });
        var t0 = a.at + i * (a.gap || 0.5);
        ups.push(function (t) {
          var k = reduce ? (t >= t0 ? 1 : 0) : clamp((t - t0) / 0.8), k2 = reduce ? k : clamp((t - t0 - 0.7) / 0.4);
          crv.style.strokeDashoffset = L * (1 - io(k));
          extra.forEach(function (x) { x.style.opacity = k2; });
          dots.forEach(function (d) { d.setAttribute('r', 3.4 * back(k2)); });
          p.classList.toggle('on', k2 > 0);
          svg.style.opacity = t >= t0 ? 1 : 0;
        });
      });
      layer.appendChild(row);
      return function (t) { ups.forEach(function (u) { u(t); }); };
    }
  };

  // ---------- screens ----------
  function build(i) {
    var sc = film.screens[i];
    stage.classList.toggle('is-title', sc.layout === 'title');
    stage.classList.toggle('is-long', (sc.title || '').length > 18);
    partEl.textContent = sc.part || '';
    titleEl.textContent = sc.title || '';
    qEl.innerHTML = words(sc.q || '');
    texBox.innerHTML = ''; capBox.innerHTML = ''; readEl.textContent = ''; layer.innerHTML = '';
    signEl.hidden = true; signEl.innerHTML = '';
    askEl.className = 'mw-ask'; askEl.innerHTML = '';
    graphBox.hidden = !sc.graph;
    var c = { sc: sc, G: sc.graph ? makeGraph(sc.graph) : null, ups: [], rides: [], texs: [], caps: [], reads: [], asks: [], sign: null };
    if (!sc.graph) graphBox.innerHTML = '';
    (sc.acts || []).forEach(function (a) { var up = KINDS[a.k] && KINDS[a.k](a, c); if (up) c.ups.push(up); });
    c.asks.sort(function (x, y) { return x.at - y.at; });
    if (sc.end) {
      var end = el('div', 'mw-end');
      end.innerHTML = '<a class="mw-end__go" href="Geography Questions.dc.html#maths/' + film.ch + '/' + encodeURIComponent(film.id) + '">Now try it on the paper</a>' +
        '<button type="button" data-mw-again>Watch it again</button>' +
        '<a href="maths.html#ch' + film.ch + '">Back to ' + esc(film.chapter || 'the chapter') + '</a>';
      layer.appendChild(end);
      c.end = end;
    }
    return c;
  }
  function render(t) {
    ctx.ups.forEach(function (u) { u(t); });
    var pick = function (list) { var best = null; list.forEach(function (x) { if (x.at <= t && (!best || x.at >= best.at)) best = x; }); return best; };
    var tb = pick(ctx.texs), cb = pick(ctx.caps);
    ctx.texs.forEach(function (x) { x.n.classList.toggle('on', x === tb); });
    ctx.caps.forEach(function (x) { x.n.classList.toggle('on', x === cb); });
    // The live number: the latest of the fixed readouts and the sliding dots.
    var rides = ctx.rides.filter(function (r) { return r.read; }).map(function (r) { return { at: r.at, text: function () { return r.read(r.cur.x, r.cur.y, r.cur.m, fx); } }; });
    var rb = pick(ctx.reads.concat(rides));
    var txt = rb ? rb.text() : '';
    if (readEl.textContent !== txt) readEl.textContent = txt;
    if (ctx.sign) {
      var r = pick(ctx.rides), m = r ? r.cur.m : null, on = t >= ctx.sign.at && m != null ? (Math.abs(m) < 0.12 ? 1 : m > 0 ? 0 : 2) : -1;
      Array.prototype.forEach.call(signEl.children, function (s, i) { s.classList.toggle('on', i === on); });
    }
    if (ctx.end) ctx.end.classList.toggle('on', t >= Math.min(ctx.sc.dur, 2.5));
    var segs = progEl.children;
    for (var i = 0; i < segs.length; i++) segs[i].firstChild.style.width = (i < cur ? 100 : i > cur ? 0 : Math.min(100, t / ctx.sc.dur * 100)) + '%';
  }

  // ---------- a question to try first ----------
  function showAsk(a) {
    asking = a;
    askEl.innerHTML = '<p class="mw-ask__q">' + words(a.q) + '</p><div class="mw-ask__opts">' +
      a.options.map(function (o, j) { return '<button type="button" class="mw-opt" data-mw-opt="' + j + '">' + words(o) + '</button>'; }).join('') + '</div>';
    askEl.className = 'mw-ask on';
    if (audio && !audio.paused && a.hush !== false) { /* the voice carries on: it asks the same question */ }
  }
  function answer(j) {
    var a = asking;
    if (!a || a.done != null) return;
    a.done = j;
    var ok = j === a.a;
    askEl.querySelectorAll('[data-mw-opt]').forEach(function (b) {
      var n = +b.getAttribute('data-mw-opt');
      b.disabled = true;
      b.classList.toggle('is-right', n === a.a);
      b.classList.toggle('is-wrong', n === j && !ok);
      b.classList.toggle('is-off', n !== a.a && n !== j);
    });
    askEl.querySelector('.mw-ask__q').innerHTML = j == null ? words(a.right || '') : ok ? '<b>Yes.</b> ' + words(a.right || '') : '<b class="is-no">Not quite.</b> ' + words(a.wrong || a.right || '');
    var id = cur;
    setTimeout(function () { if (cur === id && asking === a) { asking = null; askEl.classList.add('is-done'); } }, j == null || ok ? 1300 : 2600);
  }

  // ---------- the voice (your own narration clips, when they're made) ----------
  function clipId(i) { return 'mw-' + film.id.toLowerCase().replace(/[^a-z0-9]/g, '') + '-' + i; }
  function stopVoice() { if (audio) { audio.pause(); audio = null; } voiceDone = true; }
  function startVoice() {
    stopVoice();
    var id = clipId(cur);
    if (!voiceOn || !versions[id]) return;
    var a = new Audio('assets/narration/' + id + '.mp3?v=' + versions[id] + '.' + NARRATION_VERSION);
    a.volume = NARRATION_VOLUME;
    audio = a; voiceDone = false;
    var done = function () { if (audio === a) voiceDone = true; };
    a.addEventListener('ended', done); a.addEventListener('error', done);
    if (playing) { var p = a.play(); if (p && p.catch) p.catch(done); }
  }
  function hasVoice() { return film.screens.some(function (s, i) { return !!versions[clipId(i)]; }); }

  // ---------- going round ----------
  function go(i) {
    if (i < 0 || i >= film.screens.length) return;
    cur = i; clock = 0; asking = null;
    ctx = build(i);
    countEl.textContent = (i + 1 < 10 ? '0' : '') + (i + 1) + ' / ' + (film.screens.length < 10 ? '0' : '') + film.screens.length;
    hintEl.hidden = i > 0;
    render(0);
    startVoice();
  }
  function next() { if (asking) { if (asking.done == null) answer(null); return; } if (cur < film.screens.length - 1) go(cur + 1); }
  function prev() { if (clock > 1.5) go(cur); else go(Math.max(0, cur - 1)); }
  function setPlaying(on) {
    playing = on;
    pausedEl.hidden = on;
    pauseBtn.innerHTML = on ? ICON.pause : ICON.play;
    pauseBtn.setAttribute('aria-label', on ? 'Pause' : 'Play');
    if (audio) { if (on && !voiceDone) { var p = audio.play(); if (p && p.catch) p.catch(function () {}); } else audio.pause(); }
  }
  function tick(now) {
    var dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    if (ctx && playing && !asking) {
      var nt = clock + dt;
      var due = ctx.asks.filter(function (a) { return a.done == null && a.at <= nt; })[0];
      if (due) { clock = due.at; showAsk(due); } else clock = nt;
      if (clock >= ctx.sc.dur && voiceDone && cur < film.screens.length - 1) go(cur + 1);
    }
    if (ctx) render(Math.min(clock, ctx.sc.dur + 60));
    requestAnimationFrame(tick);
  }

  var ICON = {
    pause: '<svg viewBox="0 0 24 24"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z" fill="currentColor"/></svg>',
    sound: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    mute: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
  };

  function start() {
    film = window.MathsFilm;
    document.body.className = 'mw';
    if (!film || !film.screens) {
      document.body.innerHTML = '<p class="mw-none">There isn\'t a film for this question yet. <a href="maths.html">Back to Maths</a></p>';
      return;
    }
    document.title = (film.title || film.id) + ' | Leaving Cert Maths';
    stage = el('div', 'mw-stage');
    stage.setAttribute('role', 'region');
    stage.setAttribute('aria-label', (film.title || '') + ': tap to go on, space to pause');
    stage.innerHTML =
      '<div class="mw-prog">' + film.screens.map(function () { return '<i><b></b></i>'; }).join('') + '</div>' +
      '<div class="mw-btns"><button type="button" class="mw-btn" data-mw-sound hidden aria-label="Voice on">' + ICON.sound + '</button>' +
      '<button type="button" class="mw-btn" data-mw-pause aria-label="Pause">' + ICON.pause + '</button>' +
      '<a class="mw-btn" href="maths.html#ch' + film.ch + '" aria-label="Close">' + ICON.close + '</a></div>' +
      '<p class="mw-part" aria-live="polite"></p><div class="mw-head"><h1 class="mw-title"></h1></div><p class="mw-q"></p>' +
      '<div class="mw-graph"></div><div class="mw-layer"></div>' +
      '<div class="mw-low"><div class="mw-tex"></div><div class="mw-read"></div><div class="mw-sign" hidden></div><div class="mw-cap"></div><div class="mw-ask"></div></div>' +
      '<p class="mw-hint">tap to go on · tap the left side to go back · space to pause</p>' +
      '<div class="mw-foot"><span class="mw-label"></span><span class="mw-count"></span></div><p class="mw-paused" hidden>paused</p>';
    document.body.innerHTML = '';
    document.body.appendChild(stage);
    var q = function (s) { return stage.querySelector(s); };
    progEl = q('.mw-prog'); partEl = q('.mw-part'); titleEl = q('.mw-title'); qEl = q('.mw-q'); graphBox = q('.mw-graph'); layer = q('.mw-layer');
    texBox = q('.mw-tex'); readEl = q('.mw-read'); signEl = q('.mw-sign'); capBox = q('.mw-cap'); askEl = q('.mw-ask');
    countEl = q('.mw-count'); labelEl = q('.mw-label'); hintEl = q('.mw-hint'); pausedEl = q('.mw-paused');
    soundBtn = q('[data-mw-sound]'); pauseBtn = q('[data-mw-pause]');
    labelEl.textContent = film.label || '';
    try { voiceOn = window.localStorage.getItem('hf-narration') !== 'off'; } catch (e) {}
    var setSound = function () { soundBtn.innerHTML = voiceOn ? ICON.sound : ICON.mute; soundBtn.setAttribute('aria-label', voiceOn ? 'Voice off' : 'Voice on'); };
    setSound();
    try {
      fetch('assets/narration/manifest.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : {}; }).then(function (v) {
        versions = v || {};
        soundBtn.hidden = !hasVoice();
        if (cur >= 0 && clock < 1) startVoice();
      }).catch(function () {});
    } catch (e) {}

    stage.addEventListener('click', function (e) {
      var opt = e.target.closest('[data-mw-opt]');
      if (opt) { if (!opt.disabled) answer(+opt.getAttribute('data-mw-opt')); return; }
      if (e.target.closest('[data-mw-pause]')) { setPlaying(!playing); return; }
      if (e.target.closest('[data-mw-sound]')) {
        voiceOn = !voiceOn; setSound();
        try { window.localStorage.setItem('hf-narration', voiceOn ? 'on' : 'off'); } catch (err) {}
        if (voiceOn) startVoice(); else stopVoice();
        return;
      }
      if (e.target.closest('[data-mw-again]')) { go(0); return; }
      if (e.target.closest('a, button')) return;
      var r = stage.getBoundingClientRect();
      if (e.clientX - r.left < r.width * 0.3) prev(); else next();
    });
    document.addEventListener('keydown', function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === ' ' || e.key === 'k') { e.preventDefault(); setPlaying(!playing); }
      else if (e.key === 'ArrowRight' || e.key === 'l') { e.preventDefault(); next(); }
      else if (e.key === 'ArrowLeft' || e.key === 'j') { e.preventDefault(); prev(); }
      else if (asking && asking.done == null && /^[1-4]$/.test(e.key) && +e.key <= asking.options.length) answer(+e.key - 1);
      else if (e.key === 'Escape') location.href = 'maths.html#ch' + film.ch;
    });
    window.MathsWatch = { go: go, next: next, prev: prev, answer: answer, pause: function () { setPlaying(false); }, play: function () { setPlaying(true); },
      seek: function (t) { clock = t; }, state: function () { return { screen: cur, clock: clock, asking: !!asking, playing: playing }; } };
    var s = /[?&]s=(\d+)/.exec(location.search);
    go(s ? Math.min(+s[1], film.screens.length - 1) : 0);
    requestAnimationFrame(tick);
  }

  // The film for ?q=<question id> (maths/watch/films/<id>.js), then start.
  var m = /[?&]q=([0-9A-Za-z-]+)/.exec(location.search), id = m ? m[1] : '2022-P1-Q10';
  var sc = document.createElement('script');
  sc.src = 'maths/watch/films/' + id + '.js?v=' + (window.MW_V || '1');
  sc.onload = start;
  sc.onerror = start;
  document.head.appendChild(sc);
})();
