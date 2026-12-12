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
// curve, ride, pt, drop, hline, vline, span, tex, cap, read, sign, ask, mark. Format: tools/maths/MODEL.md (Films).
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var COL = { cyan: '#67E8F9', violet: '#A99CF7', pink: '#F07AB0', gold: '#F6D08B', white: '#ECECF4' };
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
      '<button type="button" class="mw-replay" data-mw-replay aria-label="Play this screen again"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12a7 7 0 1 0 2.1-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M4.5 3.5v4.2h4.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>' +
      '<div class="mw-head"><p class="mw-title"></p><p class="mw-q"></p></div>' +
      '<div class="mw-graph"></div>' +
      '<div class="mw-low"><div class="mw-tex"></div><div class="mw-read"></div><div class="mw-sign" hidden></div><div class="mw-cap"></div><div class="mw-ask"></div></div>';
    var q = function (s) { return host.querySelector(s); };
    var progEl = q('.mw-prog'), titleEl = q('.mw-title'), qEl = q('.mw-q'), graphBox = q('.mw-graph'), texBox = q('.mw-tex'),
      readEl = q('.mw-read'), signEl = q('.mw-sign'), capBox = q('.mw-cap'), askEl = q('.mw-ask');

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
      var G = { g: g, svg: svg, kx: kx, ky: ky, glow: 'url(#' + id + 'g)',
        sx: function (x) { return PL + (x - x0) * kx; }, sy: function (y) { return H - PB - (y - y0) * ky; } };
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
      var c = { sc: sc, G: sc.graph ? makeGraph(sc.graph) : null, ups: [], rides: [], texs: [], caps: [], reads: [], asks: [], marks: [], sign: null };
      (sc.acts || []).forEach(function (a) { var up = KINDS[a.k] && KINDS[a.k](a, c); if (up) c.ups.push(up); });
      c.asks.sort(function (x, y) { return x.at - y.at; });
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
      if (readEl.textContent !== txt) readEl.textContent = txt;
      if (ctx.sign) {
        var r = pick(ctx.rides, t), m = r ? r.cur.m : null, on = t >= ctx.sign.at && m != null ? (Math.abs(m) < 0.12 ? 1 : m > 0 ? 0 : 2) : -1;
        Array.prototype.forEach.call(signEl.children, function (s, i) { s.classList.toggle('on', i === on); });
      }
      var mk = pick(ctx.marks, t);
      if (mk && mk.m > markShown) { markShown = mk.m; if (opts.onMark) opts.onMark({ at: mk.m, why: mk.why }); }
      var segs = progEl.children;
      for (var i = 0; i < segs.length; i++) segs[i].firstChild.style.width = (i < cur ? 100 : i > cur ? 0 : Math.min(100, t / ctx.sc.dur * 100)) + '%';
    }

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
