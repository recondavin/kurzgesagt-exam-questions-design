// maths/maths-film.js: a part's "How to do it" on the Maths desk, as animated screens. The user showed a 60-second
// calculus explainer and asked for "an actual exam question and displays something like that": the real paper stays
// lit up beside the card, and the card plays the method one idea a screen, in that style. Each screen has a coloured
// serif title, a plain question, one picture where the motion makes the point (a dot sliding along the curve with its
// tangent and a live number), one line of maths at a time, a short caption. It keeps the user's "try first, then
// explain" (a screen can stop and ask before it shows) and "show where the marks are" (mark acts fill the desk's
// marks bar).
//
// The desk mounts a player for a part that has screens: MathsFilmPlayer.mount(host, screens, opts) returns
// { next, prev, go, replay, destroy, index, count, asking }. Next moves a screen on (or shows the answer to a question
// still waiting); the desk's own Next goes to "The answer" once the last screen is reached.
// Films are data, maths/films/<question id>.js: MathsFilms[id].parts[k] = [screen, ...], k the part's index. A screen
// is { title, q, graph: {x, y, ticks, xlab, ylab}, dur, voice, voice2, acts }. Acts are timed in seconds from the
// start of the screen (at, dur), and everything is drawn from the screen's clock, so replaying is exact. Kinds:
// curve, ride, pt, drop, hline, vline, span, tex, cap, read, sign, ask, mark, probe. Format: tools/maths/MODEL.md (Films).
//
// The graphs are live, not pictures (the user: "the whole thing the graphs should be graphable and interactive"):
// - probe: once a screen's curve is drawn, drag along it (or hover, or the arrow keys) and a dot follows it with its
//   values on both axes, the tangent and the slope where the screen is about slopes, and the live number;
// - hline with drag: the line can be pulled up and down, and where it crosses the curve shows as you move it;
// - Graph it: type any formula in t and it is drawn on the same axes (the probe reads it too, and it says how many of
//   the screen's points it goes through), so a student can check their own derivative or their own curve.
// Nothing moves while a screen is asking: try first.
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var COL = { cyan: '#67E8F9', violet: '#A99CF7', pink: '#F07AB0', gold: '#F6D08B', white: '#ECECF4' };
  var YOU = '#FF9F5A'; // the student's own curve (Graph it): a colour the films never use
  var W = 400, PL = 40, PR = 14, PT = 20, PB = 28;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var uid = 0;

  function col(c) { return COL[c] || c || COL.cyan; }
  function fx(n, d) { if (d == null) d = 2; var v = Math.abs(n) < Math.pow(10, -d) / 2 ? 0 : n; return v.toFixed(d).replace('-', '−'); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function sv(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { if (attrs[k] != null) n.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(n);
    return n;
  }
  function tex(s, display) { try { return window.katex.renderToString(s, { throwOnError: false, displayMode: !!display }); } catch (e) { return esc(s); } }
  // Words with bits of maths in $...$.
  function words(s) { return String(s || '').split('$').map(function (bit, i) { return i % 2 ? tex(bit) : esc(bit); }).join(''); }
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function prog(a, t, dflt) { var d = a.dur != null ? a.dur : (dflt || 0); if (d <= 0 || reduce) return t >= a.at ? 1 : 0; return clamp((t - a.at) / d); }
  function io(p) { return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; }
  function back(p) { var c1 = 1.70158, c3 = c1 + 1; return p <= 0 ? 0 : 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); }
  function slope(f, x) { var h = 1e-4; return (f(x + h) - f(x - h)) / (2 * h); }

  function mount(host, screens, opts) {
    opts = opts || {};
    var H0 = opts.H || 210, id = 'mwf' + (++uid);
    var cur = -1, clock = 0, asking = null, ctx = null, raf = 0, last = 0, alive = true, markShown = -1;
    screens.forEach(function (sc) { (sc.acts || []).forEach(function (a) { if (a.k === 'ask') a.picked = undefined; }); });
    host.classList.add('mw-stage', 'is-embed');
    host.innerHTML =
      '<div class="mw-top"><div class="mw-prog">' + screens.map(function () { return '<i><b></b></i>'; }).join('') + '</div>' +
      '<button type="button" class="mw-fxbtn" data-mw-fx aria-expanded="false" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20 C8 20 9 4 14 4 S19 12 21 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>Graph it</button>' +
      '<button type="button" class="mw-replay" data-mw-replay aria-label="Play this screen again"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12a7 7 0 1 0 2.1-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M4.5 3.5v4.2h4.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>' +
      '<div class="mw-head"><p class="mw-title"></p><p class="mw-q"></p></div>' +
      '<div class="mw-graph"></div>' +
      '<div class="mw-fx" hidden><label class="mw-fx__lab" for="' + id + 'fx">y =</label><input id="' + id + 'fx" class="mw-fx__in" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="a formula in t, like -4t + 5">' +
      '<button type="button" class="mw-fx__x" data-mw-fxclear aria-label="Clear the formula">×</button><span class="mw-fx__say"></span></div>' +
      '<span class="mw-sr" aria-live="polite"></span>' +
      '<div class="mw-low"><div class="mw-tex"></div><div class="mw-read"></div><div class="mw-sign" hidden></div><div class="mw-cap"></div><div class="mw-ask"></div></div>';
    var q = function (s) { return host.querySelector(s); };
    var progEl = q('.mw-prog'), titleEl = q('.mw-title'), qEl = q('.mw-q'), graphBox = q('.mw-graph'), texBox = q('.mw-tex'),
      readEl = q('.mw-read'), signEl = q('.mw-sign'), capBox = q('.mw-cap'), askEl = q('.mw-ask'),
      fxBtn = q('.mw-fxbtn'), fxRow = q('.mw-fx'), fxIn = q('.mw-fx__in'), fxSay = q('.mw-fx__say'), srEl = q('.mw-sr');
    // What the student is doing with the graph (ix), and their own formula (user), kept from screen to screen.
    var ix = { px: null, show: false, drag: null, used: false, say: false }, user = { src: '', f: null };
    function blocked() { return !!asking && asking.picked === undefined; }

    // ---------- the picture ----------
    function makeGraph(g) {
      // A short screen caps the picture's height (maths-film.css): then it goes wide and short instead of small, so
      // its numbers stay the size they are.
      graphBox.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H0 + '"></svg>';
      var box = graphBox.firstChild.getBoundingClientRect(), H = H0;
      if (box.width > 0 && box.height > 0 && box.height < box.width * H0 / W - 2) H = Math.max(140, Math.round(W * box.height / box.width));
      graphBox.innerHTML = '';
      var svg = sv('svg', { viewBox: '0 0 ' + W + ' ' + H, preserveAspectRatio: 'xMidYMid meet', 'aria-hidden': 'true' }, graphBox);
      var defs = sv('defs', {}, svg);
      var glow = sv('filter', { id: id + 'g', x: '-20%', y: '-20%', width: '140%', height: '140%' }, defs);
      sv('feGaussianBlur', { stdDeviation: '2.4', result: 'b' }, glow);
      var m = sv('feMerge', {}, glow); sv('feMergeNode', { in: 'b' }, m); sv('feMergeNode', { in: 'SourceGraphic' }, m);
      var clip = sv('clipPath', { id: id + 'c' }, defs);
      sv('rect', { x: PL - 6, y: PT - 10, width: W - PL - PR + 12, height: H - PT - PB + 10 }, clip);
      var x0 = g.x[0], x1 = g.x[1], y0 = g.y[0], y1 = g.y[1];
      var kx = (W - PL - PR) / (x1 - x0), ky = (H - PT - PB) / (y1 - y0);
      var G = { g: g, svg: svg, kx: kx, ky: ky, H: H, glow: 'url(#' + id + 'g)', clip: 'url(#' + id + 'c)',
        sx: function (x) { return PL + (x - x0) * kx; }, sy: function (y) { return H - PB - (y - y0) * ky; },
        dx: function (px) { return x0 + (px - PL) / kx; }, dy: function (py) { return y0 + (H - PB - py) / ky; } };
      var tx = (g.ticks || {}).x || 1, ty = (g.ticks || {}).y || 1, i, v, grid = sv('g', {}, svg);
      for (i = Math.ceil(y0 / ty); (v = i * ty) <= y1 + 1e-9; i++) {
        if (Math.abs(v) < 1e-9) continue;
        sv('line', { x1: PL, x2: W - PR, y1: G.sy(v), y2: G.sy(v), stroke: '#22243a', 'stroke-width': 1 }, grid);
        sv('text', { x: G.sx(Math.max(x0, 0)) - 7, y: G.sy(v) + 3.5, 'text-anchor': 'end', 'font-size': 11.5, fill: '#71758d', class: 'mw-tick' }, grid).textContent = +v.toFixed(2);
      }
      for (i = Math.ceil(x0 / tx); (v = i * tx) <= x1 + 1e-9; i++) {
        if (Math.abs(v) > 1e-9) sv('line', { x1: G.sx(v), x2: G.sx(v), y1: PT, y2: H - PB, stroke: '#1b1d30', 'stroke-width': 1 }, grid);
        sv('text', { x: G.sx(v), y: G.sy(Math.max(y0, 0)) + 14, 'text-anchor': 'middle', 'font-size': 11.5, fill: '#71758d', class: 'mw-tick' }, grid).textContent = +v.toFixed(2);
      }
      var ax = G.sy(Math.max(y0, 0)), ay = G.sx(Math.max(x0, 0));
      sv('line', { x1: PL - 4, x2: W - PR, y1: ax, y2: ax, stroke: '#4d5169', 'stroke-width': 1.3 }, svg);
      sv('line', { x1: ay, x2: ay, y1: PT - 6, y2: H - PB + 4, stroke: '#4d5169', 'stroke-width': 1.3 }, svg);
      if (g.xlab) sv('text', { x: W - PR, y: ax - 7, 'text-anchor': 'end', 'font-size': 12, fill: '#8a8ea6', class: 'mw-lab' }, svg).textContent = g.xlab;
      if (g.ylab) sv('text', { x: ay + 7, y: PT - 6, 'font-size': 12, fill: '#8a8ea6', class: 'mw-lab' }, svg).textContent = g.ylab;
      G.under = sv('g', { 'clip-path': 'url(#' + id + 'c)' }, svg);
      G.user = sv('g', { 'clip-path': 'url(#' + id + 'c)' }, svg);
      G.mid = sv('g', {}, svg);
      G.over = sv('g', {}, svg);
      G.top = sv('g', {}, svg);
      G.hint = sv('text', { x: W - PR - 2, y: PT + 4, 'text-anchor': 'end', 'font-size': 12, fill: '#8a8ea6', class: 'mw-lab mw-hint' }, svg);
      return G;
    }
    function pathFor(G, f, a, b) {
      if (b <= a) return 'M' + G.sx(a) + ' ' + G.sy(f(a));
      var n = 160, d = '';
      for (var i = 0; i <= n; i++) { var x = a + (b - a) * i / n; d += (i ? 'L' : 'M') + G.sx(x).toFixed(2) + ' ' + G.sy(f(x)).toFixed(2); }
      return d;
    }
    function label(parent, x, y, s, c, pos) {
      pos = pos || 'r';
      var dx = { r: 10, l: -10, t: 0, b: 0 }[pos], dy = { r: -8, l: -8, t: -13, b: 21 }[pos];
      var t = sv('text', { x: x + dx, y: y + dy, 'text-anchor': pos === 'l' ? 'end' : pos === 'r' ? 'start' : 'middle', 'font-size': 12.5, fill: c, class: 'mw-lab' }, parent);
      t.textContent = s;
      return t;
    }

    // ---------- act kinds: each builds its pieces and returns update(t) ----------
    var KINDS = {
      curve: function (a, c) {
        var G = c.G, p = sv('path', { d: pathFor(G, a.f, a.from, a.to), fill: 'none', stroke: col(a.c), 'stroke-width': 2.6, 'stroke-linecap': 'round', filter: G.glow, opacity: a.faint ? 0.35 : null }, G.under);
        var L = p.getTotalLength() || 1;
        p.style.strokeDasharray = L + ' ' + L;
        return function (t) { var k = prog(a, t, 0); p.style.visibility = t >= a.at ? 'visible' : 'hidden'; p.style.strokeDashoffset = L * (1 - (a.dur ? io(k) : k)); };
      },
      // A dot sliding along the curve, with its tangent, the ball's height on the upright axis, its trail.
      ride: function (a, c) {
        var G = c.G, g = sv('g', {}, G.mid), cc = col(a.c);
        var trace = a.trace ? sv('path', { fill: 'none', stroke: cc, 'stroke-width': 2.6, 'stroke-linecap': 'round', filter: G.glow }, G.under) : null;
        var link = a.ball ? sv('line', { stroke: COL.gold, 'stroke-width': 1.2, 'stroke-dasharray': '2 4', opacity: 0.55 }, g) : null;
        var ball = a.ball ? sv('g', {}, g) : null;
        if (ball) { sv('circle', { r: 6.5, fill: '#F4F4F8', filter: G.glow }, ball); sv('path', { d: 'M-4.2 -3.6 Q0 0 -4.2 3.6 M4.2 -3.6 Q0 0 4.2 3.6', fill: 'none', stroke: '#9aa0b8', 'stroke-width': 1 }, ball); }
        var tan = a.tangent ? sv('line', { stroke: COL.gold, 'stroke-width': 2.2, 'stroke-linecap': 'round', filter: G.glow }, g) : null;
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
            var ux = G.kx, uy = -G.ky * m, n = Math.sqrt(ux * ux + uy * uy), r = a.tlen || 44;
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
        c.pts.push(a); c.snaps.push(a);
        var ring = a.ring ? sv('circle', { cx: X, cy: Y, r: 12, fill: 'none', stroke: cc, 'stroke-width': 1.8 }, g) : null;
        var dot = sv('circle', { cx: X, cy: Y, r: 0, fill: cc, stroke: '#0b0b14', 'stroke-width': 2, filter: G.glow }, g);
        var lab = a.label ? label(g, X, Y, a.label, cc, a.pos) : null;
        return function (t) {
          var k = prog(a, t, 0.4);
          g.style.visibility = t >= a.at ? 'visible' : 'hidden';
          dot.setAttribute('r', 5.2 * back(k));
          if (lab) lab.style.opacity = k;
          if (ring) { var s = (t - a.at) % 1.6 / 1.6; ring.setAttribute('r', 9 + 7 * s); ring.style.opacity = t >= a.at ? 0.9 * (1 - s) : 0; }
        };
      },
      // Dashed lines from a point down to the time axis and across to the height axis, the values in gold.
      drop: function (a, c) {
        var G = c.G, X = G.sx(a.x), Y = G.sy(a.y), bx = G.sx(Math.max(G.g.x[0], 0)), by = G.sy(Math.max(G.g.y[0], 0)), g = sv('g', {}, G.mid);
        c.snaps.push(a);
        var st = { stroke: COL.gold, 'stroke-width': 1.3, 'stroke-dasharray': '3 4', opacity: 0.8 };
        var v = sv('line', Object.assign({ x1: X, y1: Y, x2: X, y2: Y }, st), g), h = sv('line', Object.assign({ x1: X, y1: Y, x2: X, y2: Y }, st), g);
        var xl = a.xl != null ? sv('text', { x: X, y: by + 26, 'text-anchor': 'middle', 'font-size': 12, fill: COL.gold, class: 'mw-tick' }, g) : null;
        var yl = a.yl != null ? sv('text', { x: X - bx < 24 ? X + 11 : bx + 6, y: Y - 6, 'font-size': 12, fill: COL.gold, class: 'mw-tick' }, g) : null;
        if (xl) xl.textContent = a.xl;
        if (yl) yl.textContent = a.yl;
        return function (t) {
          var k = io(prog(a, t, 0.8));
          g.style.visibility = t >= a.at ? 'visible' : 'hidden';
          v.setAttribute('y2', Y + (by - Y) * k); h.setAttribute('x2', X + (bx - X) * k);
          if (xl) xl.style.opacity = k;
          if (yl) yl.style.opacity = k;
        };
      },
      // A level line. With drag ({ f, from, to, at, min, max, snap, name, read }): from drag.at it can be pulled up and
      // down, and where it crosses f shows as it moves.
      hline: function (a, c) {
        var G = c.G, x0 = PL, x1 = W - PR, cc = col(a.c), g = sv('g', {}, G.mid), d = a.drag;
        a.yNow = a.y; a.moved = false; a.lastY = null; a.xs = [];
        var l = sv('line', { x1: x0, y1: 0, x2: x0, y2: 0, stroke: cc, 'stroke-width': 1.6, opacity: 0.9 }, g);
        var lab = a.label ? sv('text', { x: d ? x1 - 24 : x1, y: 0, 'text-anchor': 'end', 'font-size': 12.5, fill: cc, class: 'mw-lab' }, g) : null;
        if (lab) lab.textContent = a.label;
        var rings = d ? sv('g', {}, g) : null, grip = d ? sv('g', { class: 'mw-grip' }, g) : null;
        if (d) {
          sv('circle', { r: 9, fill: '#0d0d19', stroke: cc, 'stroke-width': 1.8 }, grip);
          var vt = tagVis(g), ay = G.sx(Math.max(G.g.x[0], 0));
          vt.r.setAttribute('fill', cc);
          sv('path', { d: 'M-3.2 -2 L0 -5.2 L3.2 -2 M-3.2 2 L0 5.2 L3.2 2', fill: 'none', stroke: cc, 'stroke-width': 1.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, grip);
          c.levels.push(a);
        }
        return function (t) {
          var k = io(prog(a, t, 1)), Y = G.sy(a.yNow);
          g.style.visibility = t >= a.at ? 'visible' : 'hidden';
          l.setAttribute('y1', Y); l.setAttribute('y2', Y); l.setAttribute('x2', x0 + (x1 - x0) * k);
          if (lab) { lab.setAttribute('y', Y + 17); lab.style.opacity = a.moved ? 0 : k; }
          if (!d) return;
          vt.style.display = a.moved ? '' : 'none';
          if (a.moved) { var vs = fx(a.yNow); setTag(vt, ay - 5 - (vs.length * 7 + 9) / 2, Y, vs); }
          grip.style.display = t >= d.at && t >= a.at && !blocked() ? '' : 'none';
          grip.setAttribute('transform', 'translate(' + (x1 - 9) + ' ' + Y + ')');
          rings.style.display = a.moved ? '' : 'none';
          if (!a.moved || a.lastY === a.yNow) return;
          a.lastY = a.yNow;
          a.xs = roots(d.f, a.yNow, d.from, d.to);
          rings.innerHTML = '';
          var ax = G.sy(Math.max(G.g.y[0], 0));
          a.xs.forEach(function (x) {
            var X = G.sx(x);
            sv('line', { x1: X, y1: Y, x2: X, y2: ax, stroke: cc, 'stroke-width': 1.2, 'stroke-dasharray': '3 4', opacity: 0.8 }, rings);
            sv('circle', { cx: X, cy: Y, r: 5.5, fill: '#0d0d19', stroke: cc, 'stroke-width': 2.2 }, rings);
            sv('text', { x: X, y: ax + 26, 'text-anchor': 'middle', 'font-size': 12, fill: cc, class: 'mw-tick' }, rings).textContent = fx(x);
          });
        };
      },
      // Drag along a curve once it is drawn: { f, from, to, at, slope, read(x, y, slope, fx), c }.
      probe: function (a, c) { c.probes.push(a); return null; },
      vline: function (a, c) {
        var G = c.G, X = G.sx(a.x), y0 = G.sy(Math.max(G.g.y[0], 0)), cc = col(a.c), g = sv('g', {}, G.mid);
        var l = sv('line', { x1: X, y1: y0, x2: X, y2: y0, stroke: cc, 'stroke-width': 1.5, 'stroke-dasharray': '5 5', opacity: 0.85 }, g);
        var lab = a.label ? sv('text', { x: X + 7, y: a.ly != null ? G.sy(a.ly) : PT + 2, 'font-size': 12.5, fill: cc, class: 'mw-lab' }, g) : null;
        if (lab) lab.textContent = a.label;
        return function (t) { var k = io(prog(a, t, 0.8)); g.style.visibility = t >= a.at ? 'visible' : 'hidden'; l.setAttribute('y2', y0 + (PT - y0) * k); if (lab) lab.style.opacity = k; };
      },
      // Equal stretches either side of a line (a mirror): "2 s | 2 s", and a ring travelling across.
      span: function (a, c) {
        var G = c.G, Y = G.sy(a.y), A = G.sx(a.x0), M = G.sx(a.mid), B = G.sx(a.x1), cc = col(a.c), g = sv('g', {}, G.mid);
        var l1 = sv('line', { x1: M, y1: Y, x2: M, y2: Y, stroke: cc, 'stroke-width': 1.5 }, g), l2 = sv('line', { x1: M, y1: Y, x2: M, y2: Y, stroke: cc, 'stroke-width': 1.5 }, g);
        var t1 = sv('text', { x: (A + M) / 2, y: Y + 17, 'text-anchor': 'middle', 'font-size': 12, fill: cc, class: 'mw-tick' }, g), t2 = sv('text', { x: (M + B) / 2, y: Y + 17, 'text-anchor': 'middle', 'font-size': 12, fill: cc, class: 'mw-tick' }, g);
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
      tex: function (a, c) { var n = document.createElement('div'); n.innerHTML = tex(a.s, true); texBox.appendChild(n); c.texs.push({ at: a.at, n: n }); return null; },
      cap: function (a, c) { var n = document.createElement('div'); n.innerHTML = words(a.s); capBox.appendChild(n); c.caps.push({ at: a.at, n: n }); return null; },
      read: function (a, c) { c.reads.push({ at: a.at, text: function () { return a.s; } }); return null; },
      sign: function (a, c) {
        signEl.hidden = false;
        var w = a.words || ['positive', 'zero', 'negative'], cs = [COL.cyan, COL.gold, COL.violet];
        signEl.innerHTML = w.map(function (s, i) { return '<span style="color:' + cs[i] + '">' + esc(s) + '</span>'; }).join('');
        c.sign = a;
        return null;
      },
      ask: function (a, c) { c.asks.push(a); return null; },
      mark: function (a, c) { c.marks.push(a); return null; }
    };

    function build(i) {
      var sc = screens[i];
      titleEl.textContent = sc.title || '';
      qEl.innerHTML = words(sc.q || '');
      texBox.innerHTML = ''; capBox.innerHTML = ''; readEl.textContent = '';
      signEl.hidden = true; signEl.innerHTML = '';
      askEl.className = 'mw-ask'; askEl.innerHTML = ''; host.classList.remove('is-asking');
      graphBox.hidden = !sc.graph;
      if (!sc.graph) graphBox.innerHTML = '';
      var c = { sc: sc, G: sc.graph ? makeGraph(sc.graph) : null, ups: [], rides: [], texs: [], caps: [], reads: [], asks: [], marks: [], sign: null, pts: [], snaps: [], probes: [], levels: [] };
      (sc.acts || []).forEach(function (a) { var up = KINDS[a.k] && KINDS[a.k](a, c); if (up) c.ups.push(up); });
      c.asks.sort(function (x, y) { return x.at - y.at; });
      ix.px = null; ix.show = false; ix.drag = null;
      var live = c.G && (c.probes.length || c.levels.length);
      graphBox.classList.toggle('is-live', !!live);
      graphBox.classList.toggle('has-level', !!(c.G && c.levels.length));
      if (live) { graphBox.tabIndex = 0; graphBox.setAttribute('role', 'group'); graphBox.setAttribute('aria-label', 'Graph. Drag along the curve, or use the arrow keys' + (c.levels.length ? '; up and down move the line' : '') + '.'); }
      else { graphBox.removeAttribute('tabindex'); graphBox.removeAttribute('role'); graphBox.removeAttribute('aria-label'); }
      if (c.G && c.probes.length) c.pv = probeVis(c.G);
      fxBtn.hidden = !(c.G && window.MathsRender && window.MathsRender.compile);
      if (fxBtn.hidden) showFx(false);
      return c;
    }
    function pick(list, t) { var best = null; list.forEach(function (x) { if (x.at <= t && (!best || x.at >= best.at)) best = x; }); return best; }
    function render(t) {
      ctx.ups.forEach(function (u) { u(t); });
      var tb = pick(ctx.texs, t), cb = pick(ctx.caps, t);
      ctx.texs.forEach(function (x) { x.n.classList.toggle('on', x === tb); });
      ctx.caps.forEach(function (x) { x.n.classList.toggle('on', x === cb); });
      // The live number: the latest of the fixed readouts and the sliding dots.
      var rides = ctx.rides.filter(function (r) { return r.read; }).map(function (r) { return { at: r.at, text: function () { return r.read(r.cur.x, r.cur.y, r.cur.m, fx); } }; });
      var rb = pick(ctx.reads.concat(rides), t), txt = rb ? rb.text() : '';
      // What the student is pointing at comes first: the probe's values, or where the line they moved crosses.
      var pv = drawProbe(t), lv = ctx.levels.filter(function (l) { return l.moved; })[0];
      if (pv) txt = pv.text;
      else if (lv && t >= lv.drag.at) txt = lv.drag.read ? lv.drag.read(lv.yNow, lv.xs, fx) : (lv.drag.name || 'y') + ' = ' + fx(lv.yNow) + (lv.xs.length ? '  at  ' + lv.xs.map(function (x) { return fx(x); }).join(' and ') : '  never');
      if (readEl.textContent !== txt) readEl.textContent = txt;
      if (ix.say) { ix.say = false; srEl.textContent = txt; }
      hint(t);
      if (user.f && !fxRow.hidden) { var ps = pointsSay(t); if (ps != null && fxSay.textContent !== ps) fxSay.textContent = ps; }
      if (ctx.sign) {
        var r = pick(ctx.rides, t), m = pv && pv.pr.slope ? pv.m : r ? r.cur.m : null, on = (t >= ctx.sign.at || pv) && m != null ? (Math.abs(m) < 0.12 ? 1 : m > 0 ? 0 : 2) : -1;
        Array.prototype.forEach.call(signEl.children, function (s, i) { s.classList.toggle('on', i === on); });
      }
      var mk = pick(ctx.marks, t);
      if (mk && mk.m > markShown) { markShown = mk.m; if (opts.onMark) opts.onMark({ at: mk.m, why: mk.why }); }
      var segs = progEl.children;
      for (var i = 0; i < segs.length; i++) segs[i].firstChild.style.width = (i < cur ? 100 : i > cur ? 0 : Math.min(100, t / ctx.sc.dur * 100)) + '%';
    }

    // ---------- the graph, live ----------
    // Where f(x) = c between a and b: sign changes, and touching points (the top of a curve).
    function roots(f, c, a, b) {
      var n = 240, out = [], prev = null, px = a;
      for (var i = 0; i <= n; i++) {
        var x = a + (b - a) * i / n, v = f(x) - c;
        if (Math.abs(v) < 1e-9) out.push(x);
        else if (prev != null && prev * v < 0) {
          var lo = px, hi = x;
          for (var j = 0; j < 40; j++) { var mid = (lo + hi) / 2, vm = f(mid) - c; if ((f(lo) - c) * vm <= 0) hi = mid; else lo = mid; }
          out.push((lo + hi) / 2);
        }
        prev = v; px = x;
      }
      for (i = 1; i < n; i++) {
        var xa = a + (b - a) * (i - 1) / n, xb = a + (b - a) * i / n, xc = a + (b - a) * (i + 1) / n, va = Math.abs(f(xa) - c), vb = Math.abs(f(xb) - c), vc = Math.abs(f(xc) - c);
        if (vb <= va && vb <= vc && vb < 0.004) out.push(xb);
      }
      out.sort(function (p, q) { return p - q; });
      return out.filter(function (x, k) { return !k || x - out[k - 1] > 0.02; });
    }
    function tagVis(g) { var t = sv('g', {}, g); t.r = sv('rect', { rx: 4, height: 17, fill: COL.gold }, t); t.t = sv('text', { 'font-size': 11.5, fill: '#0b0b14', 'text-anchor': 'middle', class: 'mw-tick' }, t); return t; }
    function setTag(tg, cx, cy, s) {
      if (tg.t.textContent !== s) tg.t.textContent = s;
      var w = s.length * 7 + 9;
      tg.r.setAttribute('x', cx - w / 2); tg.r.setAttribute('y', cy - 12); tg.r.setAttribute('width', w);
      tg.t.setAttribute('x', cx); tg.t.setAttribute('y', cy + 1);
    }
    function probeVis(G) {
      var g = sv('g', { class: 'mw-probe' }, G.top), st = { stroke: COL.gold, 'stroke-width': 1.2, 'stroke-dasharray': '3 4', opacity: 0.85 };
      return { g: g, v: sv('line', st, g), h: sv('line', st, g),
        tan: sv('line', { stroke: COL.gold, 'stroke-width': 2.2, 'stroke-linecap': 'round', filter: G.glow }, g),
        udot: sv('circle', { r: 5, fill: YOU, stroke: '#0b0b14', 'stroke-width': 2 }, g),
        dot: sv('circle', { r: 6.5, fill: '#F4F4F8', stroke: COL.cyan, 'stroke-width': 2.5, filter: G.glow }, g),
        xt: tagVis(g), yt: tagVis(g) };
    }
    // The probe drawn where the student has it: a dot on the curve, its values on both axes, the tangent (on a slope
    // screen), and their own formula's value at the same time. Returns what the live number says, or null.
    function drawProbe(t) {
      var P = ctx.pv;
      if (!P) return null;
      var pr = pick(ctx.probes, t), on = !!pr && ix.show && !blocked();
      P.g.style.display = on ? '' : 'none';
      if (!on) return null;
      var G = ctx.G, x = Math.max(pr.from, Math.min(pr.to, ix.px == null ? (pr.from + pr.to) / 2 : ix.px));
      ix.px = x;
      var y = pr.f(x), m = slope(pr.f, x), X = G.sx(x), Y = G.sy(y), ax = G.sy(Math.max(G.g.y[0], 0)), ay = G.sx(Math.max(G.g.x[0], 0));
      P.dot.setAttribute('cx', X); P.dot.setAttribute('cy', Y); P.dot.setAttribute('stroke', col(pr.c));
      P.v.setAttribute('x1', X); P.v.setAttribute('x2', X); P.v.setAttribute('y1', Y); P.v.setAttribute('y2', ax);
      P.h.setAttribute('x1', X); P.h.setAttribute('x2', ay); P.h.setAttribute('y1', Y); P.h.setAttribute('y2', Y);
      setTag(P.xt, X, ax + 15, fx(x));
      var ys = fx(y);
      setTag(P.yt, ay - 5 - (ys.length * 7 + 9) / 2, Y, ys);
      P.tan.style.display = pr.slope ? '' : 'none';
      if (pr.slope) {
        var ux = G.kx, uy = -G.ky * m, n = Math.sqrt(ux * ux + uy * uy), r = 44;
        P.tan.setAttribute('x1', X - ux / n * r); P.tan.setAttribute('y1', Y - uy / n * r); P.tan.setAttribute('x2', X + ux / n * r); P.tan.setAttribute('y2', Y + uy / n * r);
      }
      var uy2 = user.f ? user.f(x) : NaN, has = isFinite(uy2) && uy2 >= G.g.y[0] - 1e-9 && uy2 <= G.g.y[1] + 1e-9;
      P.udot.style.display = has ? '' : 'none';
      if (has) { P.udot.setAttribute('cx', X); P.udot.setAttribute('cy', G.sy(uy2)); }
      var text = pr.read ? pr.read(x, y, m, fx) : 'x = ' + fx(x) + '    y = ' + fx(y) + (pr.slope ? '    slope = ' + fx(m) : '');
      if (isFinite(uy2)) text += '    yours = ' + fx(uy2);
      return { pr: pr, x: x, y: y, m: m, text: text };
    }
    // "Drag along the curve" on the graph till the student has tried it once.
    function hint(t) {
      var G = ctx.G;
      if (!G) return;
      var lv = ctx.levels.filter(function (l) { return t >= l.drag.at && t >= l.at; })[0], pr = pick(ctx.probes, t);
      var s = ix.used || blocked() ? '' : lv ? 'drag the line up or down' : pr ? 'drag along the curve' : '';
      if (G.hint.textContent !== s) G.hint.textContent = s;
    }
    function used() { ix.used = true; }
    function svgPoint(e) {
      var G = ctx && ctx.G, m = G && G.svg.getScreenCTM && G.svg.getScreenCTM();
      if (!m) return null;
      var p = G.svg.createSVGPoint();
      p.x = e.clientX; p.y = e.clientY;
      return p.matrixTransform(m.inverse());
    }
    function liveLevels() { return ctx && !blocked() ? ctx.levels.filter(function (l) { return clock >= l.drag.at && clock >= l.at; }) : []; }
    // Near enough to grab: 12 px of screen for a mouse, 24 for a finger.
    function levelAt(p, e) {
      var m = ctx.G.svg.getScreenCTM(), k = m && m.a ? m.a : 1, tol = (e && e.pointerType === 'touch' ? 24 : 12) / k;
      return liveLevels().filter(function (l) { return Math.abs(ctx.G.sy(l.yNow) - p.y) < tol && p.x > PL - 12 && p.x < W - PR + 9 + tol; })[0];
    }
    function probeOn() { return ctx && !blocked() && pick(ctx.probes, clock); }
    function inPlot(p) { return p.x >= PL - 8 && p.x <= W - PR + 8 && p.y >= PT - 12 && p.y <= ctx.G.H - PB + 8; }
    function setLevel(l, y) {
      var d = l.drag, G = ctx.G, lo = d.min != null ? d.min : G.g.y[0], hi = d.max != null ? d.max : G.g.y[1];
      y = Math.round(Math.max(lo, Math.min(hi, y)) * 20) / 20;
      (d.snap || []).forEach(function (s) { if (Math.abs(y - s) < 0.08) y = s; });
      l.yNow = y; l.moved = true;
    }
    // The probe sticks to the times the screen has marked (the top, the catch...), so the exact values can be read.
    function snapTo(x, pr, tolPx) {
      var best = x, d0 = tolPx / ctx.G.kx;
      ctx.snaps.forEach(function (s) { if (s.at <= clock && s.x >= pr.from - 1e-9 && s.x <= pr.to + 1e-9 && Math.abs(s.x - x) < d0) { d0 = Math.abs(s.x - x); best = s.x; } });
      return best;
    }
    function pointTo(p) { if (ix.drag === 'probe') ix.px = snapTo(ctx.G.dx(p.x), probeOn(), 7); else if (ix.drag) setLevel(ix.drag, ctx.G.dy(p.y)); }
    graphBox.addEventListener('pointerdown', function (e) {
      if (!ctx || !ctx.G || e.button > 0) return;
      var p = svgPoint(e);
      if (!p) return;
      var l = levelAt(p, e);
      if (l) { ix.drag = l; ix.show = false; }
      else if (probeOn() && inPlot(p)) { ix.drag = 'probe'; ix.show = true; }
      else return;
      used();
      e.preventDefault();
      try { graphBox.setPointerCapture(e.pointerId); } catch (err) {}
      pointTo(p);
    });
    graphBox.addEventListener('pointermove', function (e) {
      if (!ctx || !ctx.G) return;
      var p = svgPoint(e);
      if (!p) return;
      if (ix.drag) { e.preventDefault(); pointTo(p); return; }
      if (e.pointerType !== 'mouse') return;
      var l = levelAt(p, e), pr = probeOn(), inside = inPlot(p);
      graphBox.style.cursor = l ? 'ns-resize' : pr && inside ? 'crosshair' : '';
      if (l) ix.show = false;
      else if (pr && inside) { ix.show = true; ix.px = snapTo(ctx.G.dx(p.x), pr, 7); used(); }
    });
    function letGo() { ix.drag = null; }
    graphBox.addEventListener('pointerup', letGo);
    graphBox.addEventListener('pointercancel', letGo);
    graphBox.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && !ix.drag) ix.show = false; });
    graphBox.addEventListener('keydown', function (e) {
      if (!ctx || !ctx.G || e.altKey || e.ctrlKey || e.metaKey) return;
      var k = e.key, pr = probeOn(), l = liveLevels()[0];
      if (pr && /^(ArrowLeft|ArrowRight|Home|End)$/.test(k)) {
        var step = (pr.to - pr.from) / (e.shiftKey ? 8 : 48), x = ix.px == null ? (pr.from + pr.to) / 2 : ix.px;
        ix.show = true;
        var nx = k === 'Home' ? pr.from : k === 'End' ? pr.to : x + (k === 'ArrowLeft' ? -step : step);
        // A marked time on the way is a stop.
        if (k === 'ArrowLeft' || k === 'ArrowRight') ctx.snaps.forEach(function (s) { if (s.at <= clock && (k === 'ArrowRight' ? s.x > x + 1e-6 && s.x < nx : s.x < x - 1e-6 && s.x > nx) && Math.abs(s.x - x) < Math.abs(nx - x)) nx = s.x; });
        ix.px = nx;
      } else if (l && (k === 'ArrowUp' || k === 'ArrowDown')) setLevel(l, l.yNow + (k === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 0.5 : 0.05));
      else return;
      e.preventDefault();
      e.stopPropagation();
      used();
      ix.say = true;
    });
    graphBox.addEventListener('blur', function () { if (!ix.drag) ix.show = false; });

    // ---------- Graph it: the student's own formula on the same axes ----------
    function showFx(open) {
      fxRow.hidden = !open;
      fxBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      fxBtn.classList.toggle('is-on', open);
    }
    function setUser(src) {
      user.src = src; user.f = null;
      var s = String(src || '').trim(), say = '';
      if (s) {
        try {
          var g = window.MathsRender.compile(s.replace(/^\s*(d\s*[a-z]\s*\/\s*d\s*[a-z]|[a-z]+\s*(\(\s*[a-z]\s*\))?\s*['’]?)\s*=\s*/i, ''));
          g({ t: 1, x: 1 });
          user.f = function (x) { var v = g({ t: x, x: x }); return isFinite(v) ? v : NaN; };
        } catch (e) { say = /^var/.test(e.message) ? 'Use t for the time.' : 'Can’t read that yet.'; }
      }
      plotUser();
      fxSay.textContent = say || (user.f ? pointsSay(clock) || '' : '');
    }
    function plotUser() {
      var G = ctx && ctx.G;
      if (!G) return;
      G.user.innerHTML = '';
      if (!user.f) return;
      var a = G.g.x[0], b = G.g.x[1], n = 320, d = '', pen = false, span = G.g.y[1] - G.g.y[0];
      for (var i = 0; i <= n; i++) {
        var x = a + (b - a) * i / n, y = user.f(x);
        if (!isFinite(y) || y < G.g.y[0] - span * 3 || y > G.g.y[1] + span * 3) { pen = false; continue; }
        d += (pen ? 'L' : 'M') + G.sx(x).toFixed(2) + ' ' + G.sy(y).toFixed(2);
        pen = true;
      }
      if (d) sv('path', { d: d, fill: 'none', stroke: YOU, 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', filter: G.glow }, G.user);
    }
    // How many of the screen's points (those shown so far) the student's curve goes through.
    function pointsSay(t) {
      if (!user.f || !ctx) return null;
      var shown = ctx.pts.filter(function (p) { return p.at <= t; });
      if (!shown.length) return '';
      var hit = shown.filter(function (p) { return Math.abs(user.f(p.x) - p.y) < 0.06; }).length;
      return 'Through ' + hit + ' of the ' + shown.length + ' point' + (shown.length > 1 ? 's' : '') + (hit === shown.length ? ' ✓' : '');
    }
    fxIn.addEventListener('input', function () { setUser(fxIn.value); });
    fxIn.addEventListener('keydown', function (e) {
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); showFx(false); fxBtn.focus(); }
      if (e.key === 'Enter') { e.preventDefault(); fxIn.blur(); }
    });

    // ---------- a question to try first ----------
    function told() { if (opts.onScreen) opts.onScreen(cur, screens.length, screens[cur], !!asking && asking.picked === undefined); }
    function showAsk(a) {
      asking = a;
      askEl.innerHTML = '<p class="mw-ask__q">' + words(a.q) + '</p><div class="mw-ask__opts">' +
        a.options.map(function (o, j) { return '<button type="button" class="mw-opt" data-mw-opt="' + j + '">' + words(o) + '</button>'; }).join('') +
        '<button type="button" class="mw-opt mw-opt--skip" data-mw-opt="-1">Show me</button></div>';
      askEl.className = 'mw-ask on';
      askEl.setAttribute('data-right', a.a);
      host.classList.add('is-asking');
      told();
      if (opts.onAsk) opts.onAsk(askEl);
    }
    function answer(j) {
      var a = asking;
      if (!a || a.picked !== undefined) return;
      if (j < 0) j = null;
      a.picked = j;
      var ok = j === a.a;
      askEl.querySelectorAll('[data-mw-opt]').forEach(function (b) {
        var n = +b.getAttribute('data-mw-opt');
        b.disabled = true;
        if (n < 0) { b.remove(); return; }
        b.classList.toggle('is-right', n === a.a);
        b.classList.toggle('is-wrong', n === j && !ok);
        b.classList.toggle('is-off', n !== a.a && n !== j);
      });
      askEl.querySelector('.mw-ask__q').innerHTML = j == null ? words(a.right || '') : ok ? '<b>Yes.</b> ' + words(a.right || '') : '<b class="is-no">Not quite.</b> ' + words(a.wrong || a.right || '');
      if (opts.speak) opts.speak([j == null ? null : ok ? 'yes' : 'no', cur + ':b']);
      if (opts.onAnswer) opts.onAnswer(cur, j == null ? null : ok);
      var at = cur;
      setTimeout(function () { if (alive && cur === at && asking === a) { asking = null; askEl.classList.add('is-done'); host.classList.remove('is-asking'); told(); } }, j == null || ok ? 900 : 2200);
    }

    function go(i) {
      if (i < 0 || i >= screens.length) return;
      cur = i; clock = 0; asking = null;
      ctx = build(i);
      plotUser();
      render(0);
      told();
      if (opts.speak) opts.speak([cur + ':a']);
    }
    function tick(now) {
      if (!alive) return;
      var dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      if (ctx && !asking && clock < ctx.sc.dur) {
        var nt = clock + dt;
        var due = ctx.asks.filter(function (a) { return a.picked === undefined && a.at <= nt; })[0];
        if (due) { clock = due.at; showAsk(due); } else clock = Math.min(ctx.sc.dur, nt);
      }
      if (ctx) render(clock);
      raf = requestAnimationFrame(tick);
    }
    function onClick(e) {
      var o = e.target.closest('[data-mw-opt]');
      if (o && !o.disabled) { answer(+o.getAttribute('data-mw-opt')); return; }
      if (e.target.closest('[data-mw-replay]')) go(cur);
      if (e.target.closest('[data-mw-fx]')) { showFx(fxRow.hidden); if (!fxRow.hidden) fxIn.focus({ preventScroll: true }); }
      if (e.target.closest('[data-mw-fxclear]')) { fxIn.value = ''; setUser(''); fxIn.focus({ preventScroll: true }); }
    }
    host.addEventListener('click', onClick);
    raf = requestAnimationFrame(tick);
    go(opts.start || 0);
    return {
      // Next on the desk: a question still waiting shows its answer; otherwise the next screen. False at the end.
      next: function () {
        if (asking && asking.picked === undefined) { answer(-1); return true; }
        if (cur < screens.length - 1) { go(cur + 1); return true; }
        return false;
      },
      prev: function () { if (cur > 0) { go(cur - 1); return true; } return false; },
      go: go, replay: function () { go(cur); },
      index: function () { return cur; }, count: screens.length,
      asking: function () { return !!asking && asking.picked === undefined; },
      answer: function (j) { answer(j); },
      seek: function (t) { clock = t; },
      destroy: function () { alive = false; cancelAnimationFrame(raf); host.removeEventListener('click', onClick); host.innerHTML = ''; }
    };
  }
  window.MathsFilmPlayer = { mount: mount, fx: fx };
})();
