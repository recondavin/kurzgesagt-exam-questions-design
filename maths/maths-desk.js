// The desk for Maths. Loaded by the desk page (Geography Questions.dc.html): for a link like "#maths/10/2019-P1-Q7" it
// puts that question's real SEC paper page on the desk (same desk, hands and pen) and the guide (hyper-focus.js) goes
// through it part by part. Each part: its own question with the camera on it, "Have a go" (type the answer and check
// it), then "Show me how": the working builds up line by line on a board, the pieces that carry over sliding into
// place, an animated scene of the situation (maths/maths-scenes.js: a graph, a solid filling, a bag of balls, dice,
// counting boxes...) that builds up step by step, and one short sentence per step saying what to do and why.
// It ends on the answer, what the marking scheme gives the marks for, and a tip. Results save per part. A part you
// got wrong ends with "cover it and do it yourself" before you move on (see fixPanel).
(function () {
  'use strict';
  var PAGE = 'maths.html';
  var V = 'maths-17';
  var loaded = {}, current = null, started = false;
  var R = function () { return window.MathsRender; };

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function parse() {
    var m = /^#maths\/(\d+)\/(.+)$/.exec(location.hash);
    return m ? { ch: +m[1], qid: decodeURIComponent(m[2]) } : null;
  }
  function css(href) {
    if (loaded[href]) return;
    loaded[href] = true;
    var l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = href + '?v=' + V;
    document.head.appendChild(l);
  }
  function script(src) {
    return new Promise(function (done) {
      if (loaded[src]) { done(); return; }
      loaded[src] = true;
      var s = document.createElement('script');
      s.src = src + '?v=' + V;
      s.onload = s.onerror = function () { done(); };
      document.head.appendChild(s);
    });
  }
  function loadChapter(ch) {
    css('lib/katex/katex.min.css');
    css('maths/maths.css');
    css('maths/maths-desk.css');
    return ['lib/katex/katex.min.js', 'maths/maths-render.js', 'maths/maths-scenes.js', 'maths/papers.js', 'maths/q' + ch + '.js']
      .reduce(function (p, f) { return p.then(function () { return script(f); }); }, Promise.resolve());
  }
  // A question with a film (maths/films/<id>.js, played by maths/maths-film.js): the parts it covers show "How to do it"
  // as animated screens instead of the step list.
  var FILMS = ['2022-P1-Q10'];
  function loadFilm(qid) {
    if (FILMS.indexOf(qid) < 0) return Promise.resolve();
    css('maths/maths-film.css');
    return script('maths/maths-film.js').then(function () { return script('maths/films/' + qid + '.js'); });
  }
  function filmOf(k) {
    var F = current && window.MathsFilmPlayer && (window.MathsFilms || {})[current.qid];
    return (F && F.parts && F.parts[k]) || null;
  }
  function whenDeskReady() {
    return new Promise(function (done) {
      var tries = 0;
      (function check() {
        if (document.querySelector('.geography-page-image') && window.ExamHyperFocus && window.ExamHyperFocus.use) { done(); return; }
        if (++tries < 300) setTimeout(check, 100);
      })();
    });
  }

  // ---------- results, kept per part ----------
  function key(ch, qid) { return 'maths-q-' + ch + '-' + qid; }
  function load(ch, qid) { try { return JSON.parse(localStorage.getItem(key(ch, qid))) || { parts: {} }; } catch (e) { return { parts: {} }; } }
  function save(ch, qid, k, ok, total) {
    var s = load(ch, qid), p = s.parts[k] || {};
    if (p.first == null) p.first = ok;
    p.best = p.best || ok;
    p.tries = (p.tries || 0) + 1;
    s.parts[k] = p;
    s.total = total;
    s.at = Date.now();
    try { localStorage.setItem(key(ch, qid), JSON.stringify(s)); } catch (e) {}
  }

  // What you get wrong here comes first in the games (bio/bio-board.js memState; the user: "take the answers the
  // student got wrong in the exam questions or in games previously and hammer them with it in the minigames"): the
  // part's entry in their memory ('x' + question : part label), which every card made from the part takes till the
  // card's own answer is newer; it keeps coming till it's right twice. Right the first time: learnt, unless you got it
  // wrong before. Right after a wrong go (the working is showing by then) doesn't take it off.
  var MEMORY = 'maths-drill';
  function remember(qid, label, k, ok) {
    var seen = current.missed || (current.missed = {}), id = 'x' + qid + ':' + label, st;
    if (seen[k]) return;
    try { st = JSON.parse(localStorage.getItem(MEMORY) || '{}') || {}; } catch (e) { st = {}; }
    var was = st[id];
    if (ok) {
      if (was && was.s === 'box') return;
      st[id] = { s: 'done', t: Date.now() };
      if (was && was.m) st[id].m = was.m;
    } else {
      st[id] = { s: 'box', m: ((was && was.m) || 0) + 1, h: 2, x: 1, t: Date.now() };
      seen[k] = true;
    }
    try { localStorage.setItem(MEMORY, JSON.stringify(st)); } catch (e) {}
  }

  // ---------- one question on the desk ----------
  function chapterList(ch) {
    var P = window.MathsPapers || {}, Q = (window.MathsQuestions || {})[ch];
    return Q ? Q.questions.filter(function (q) { return P[ch + '/' + q.id]; }) : [];
  }
  function place(node, b) {
    node.style.left = b[0] + '%';
    node.style.top = b[1] + '%';
    node.style.width = b[2] + '%';
    node.style.height = b[3] + '%';
  }
  function part(k) {
    var v = current && current.P.parts && current.P.parts[k], img = document.querySelector('.geography-page-image');
    if (!v || !img) return;
    if (img.getAttribute('src') !== v.img + '?v=' + V) img.src = v.img + '?v=' + V;
  }
  // The diagram the part points at that is printed outside its box (MathsPapers parts[k].refs, from
  // tools/cs/figures.py): desk-refs.js keeps it lit where it is, or puts a copy in the dark beside the spotlight, or
  // in the card on a phone.
  function keepRefs(k) {
    var v = current && current.P.parts && current.P.parts[k], host = document.querySelector('.geography-focus-target:not(.geography-focus-target--3b)');
    if (window.DeskRefs) window.DeskRefs.show(v && v.refs, v && v.img, host && host.parentNode, V);
  }
  function rest() {
    stopFilm();
    if (window.DeskRefs) window.DeskRefs.hide();
    // Back on the page of the part you were on, that part marked, the Focus button carrying on there (desk-parts.js).
    if (current && window.DeskParts) { window.DeskParts.rest(current.at); return; }
    var img = document.querySelector('.geography-page-image');
    if (current && img && img.getAttribute('src') !== current.P.img + '?v=' + V) img.src = current.P.img + '?v=' + V;
  }
  function partBoxes(shell, P) {
    shell.querySelectorAll('.mx-part-focus').forEach(function (n) { n.remove(); });
    (P.parts || []).forEach(function (v, k) {
      var f = el('div', 'bio-part-focus mx-part-focus');
      f.setAttribute('data-hf-target', 'question-maths-p' + k);
      f.setAttribute('aria-hidden', 'true');
      place(f, v.box);
      shell.appendChild(f);
    });
  }

  // The answer box for one part: what the student types (or the options to pick), or writes and draws with the pen.
  // redo: the same box again, under the end card, once the working is covered (cover). again: the part was wrong and
  // isn't fixed yet, so its box, fresh with the working out of sight, is the go that fixes it.
  // T or the pen (the user: "when you fill in the box there should be a T for text and a pen symbol for draw so you
  // can draw it"): a part that's drawn (a graph, pad.check) opens on the pen and is marked against the real curve
  // (gradeGraph); any other part opens the way you answered last, and what you write with the pen you mark yourself
  // against the full-marks answer.
  function tryHtml(p, k, redo) {
    var a = p.answer || { type: 'none' }, again = !redo && needsFix(k), draws = a.type === 'none';
    if (draws && !p.pad) return '';
    var pen = a.type !== 'choice' && (draws || penMode());
    var typed = draws ? '' : a.type === 'choice'
      ? '<div class="mx-try__choices">' + a.options.map(function (o, i) { return '<button type="button" class="mx-btn" data-mx-pick="' + i + '">' + esc(o) + '</button>'; }).join('') + '</div>'
      : '<div class="mx-try__row"><input class="mx-try__in" type="text" inputmode="text" autocomplete="off" spellcheck="false" aria-label="Your answer" placeholder="' +
        esc({ expr: 'e.g. 6x − 4', point: 'e.g. (2, −5)', equation: 'e.g. y = 2x + 1', numbers: 'e.g. 1, 3', complex: 'e.g. 3 − 4i', ineq: 'e.g. x ≤ 3' }[a.type] || 'Your answer') + '"><button type="button" class="mx-btn mx-btn--go" data-mx-check>Check</button></div>';
    var how = '<span class="mx-try__how">' + (a.type === 'choice' ? 'Pick one.' : howLine(draws, pen)) + '</span>';
    var lead = redo ? '<b>Your turn.</b> Work it out from the start. ' + how
      : again ? '<b>Do it yourself now.</b> You got this wrong before. ' + how
      : '<b>Have a go.</b> ' + how;
    var modes = a.type === 'choice' ? '' : '<span class="mx-modes" role="group" aria-label="Answer by">' +
      '<button type="button" class="mx-mode" data-mx-mode="t" aria-pressed="' + !pen + '" aria-label="Type it" title="' + (draws ? 'This part is drawn: use the pen' : 'Type it') + '"' + (draws ? ' disabled' : '') + '>T</button>' +
      '<button type="button" class="mx-mode" data-mx-mode="pen" aria-pressed="' + pen + '" aria-label="Write or draw it" title="Write or draw it">' + PEN_ICON + '</button></span>';
    return '<div class="mx-try' + (redo ? ' mx-redo' : '') + (pen ? ' is-pen' : '') + '"' + (redo ? ' data-mx-redo="' : ' data-hf-still data-hf-stage="Have a go" data-mx-try="') + k + '"' + (again ? ' data-mx-again-go' : '') + '>' +
      '<div class="mx-try__top"><p class="mx-try__lead">' + lead + (redo || !hintsOf(p).length ? '' : ' <button type="button" class="mx-hintbtn" data-mx-hint>Hint</button>') + '</p>' + modes + '</div>' +
      '<div class="mx-hints" hidden></div>' + (typed ? '<div class="mx-try__typed"' + (pen ? ' hidden' : '') + '>' + typed + '</div>' : '') +
      (a.type === 'choice' ? '' : padHtml(p, k, pen)) + '<p class="mx-try__say" hidden></p></div>';
  }
  function howLine(draws, pen) { return draws ? 'Draw it with the pen, then check it.' : pen ? 'Write it with the pen, then compare.' : 'Type your answer.'; }
  function penMode() { try { return localStorage.getItem('mx-answer-mode') === 'pen'; } catch (e) { return false; } }
  // T or the pen pressed: the box shows that way of answering, and the next box opens the same way.
  function setMode(box, mode) {
    var pen = mode === 'pen', pad = box.querySelector('.mx-pad'), typed = box.querySelector('.mx-try__typed'), how = box.querySelector('.mx-try__how');
    if (!pad) return;
    box.classList.toggle('is-pen', pen);
    pad.hidden = !pen;
    if (typed) typed.hidden = pen;
    box.querySelectorAll('[data-mx-mode]').forEach(function (b) { b.setAttribute('aria-pressed', String((b.getAttribute('data-mx-mode') === 'pen') === pen)); });
    if (how) how.textContent = howLine(!typed, pen);
    try { localStorage.setItem('mx-answer-mode', pen ? 'pen' : 't'); } catch (e) {}
    if (pen) { var st = setupPad(pad); if (st) size(st); }
    else { var input = box.querySelector('.mx-try__in'); if (input) input.focus({ preventScroll: true }); }
  }

  // ---------- the pen ----------
  // A sheet to write or draw on with a mouse, a finger or a stylus: squared paper, or the paper's own axes for a
  // graph (pad.vis, drawn the same way as the steps' pictures, so the ink reads as x and y). Strokes are kept in the
  // picture's own units, so they stay put when the card changes size.
  var INK = '#1F3FA8';
  var PEN_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 19.5l1.3-4.7L16 4.6a2.1 2.1 0 0 1 3 0l.4.4a2.1 2.1 0 0 1 0 3L9.2 18.2z" fill="currentColor"/><path d="M4.5 19.5l4.7-1.3-3.4-3.4z" fill="#FFE14D"/></svg>';
  var PEN_CURSOR = 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'26\' height=\'26\'%3E%3Cpath d=\'M3 23l2.2-6.6L18 3.6l4.4 4.4L9.6 20.8z\' fill=\'%231F3FA8\' stroke=\'white\' stroke-width=\'1.6\' stroke-linejoin=\'round\'/%3E%3Cpath d=\'M3 23l2.2-6.6 4.4 4.4z\' fill=\'%23FFE14D\'/%3E%3C/svg%3E") 3 23, crosshair';
  function padHtml(p, k, pen) {
    var grade = p.pad && p.pad.check;
    return '<div class="mx-pad" data-mx-pad="' + k + '"' + (pen ? '' : ' hidden') + '><div class="mx-pad__paper"><canvas role="img" aria-label="' + (grade ? 'Draw your graph here' : 'Write your working here') + '"></canvas><span class="mx-pad__tap" aria-hidden="true">' + PEN_ICON + ' Tap to ' + (grade ? 'draw' : 'write') + '</span></div>' +
      '<div class="mx-pad__row"><button type="button" class="mx-btn mx-btn--small mx-pad__close" data-mx-padclose>Back to the card</button><button type="button" class="mx-btn mx-btn--small" data-mx-undo>Undo</button><button type="button" class="mx-btn mx-btn--small" data-mx-clear>Clear</button>' +
      '<button type="button" class="mx-btn mx-btn--go" data-mx-pendone>' + (grade ? 'Check my graph' : 'Done: compare') + '</button></div><div class="mx-pad__out" hidden></div></div>';
  }
  function armPads(root) { if (root) root.querySelectorAll('.mx-pad:not([hidden])').forEach(setupPad); }
  function setupPad(pad) {
    if (pad._st) return pad._st;
    var k = +pad.getAttribute('data-mx-pad'), p = current && current.q.parts[k];
    if (!p) return null;
    var spec = p.pad || {}, paper = pad.querySelector('.mx-pad__paper'), canvas = paper.querySelector('canvas');
    var st = pad._st = { spec: spec, strokes: [], live: null, W: 520, H: 250, frame: null, shown: null, canvas: canvas };
    var v = spec.vis && R().vis(spec.vis, {});
    if (v) {
      paper.insertBefore(v, canvas);
      var svg = v.querySelector('svg'), vb = svg && svg.viewBox.baseVal;
      if (vb) { st.W = vb.width; st.H = vb.height; }
      st.frame = (svg && svg.mxFrame) || null;
      v.play();
    } else paper.classList.add('is-squared');
    paper.style.aspectRatio = st.W + ' / ' + st.H;
    canvas._w = st.W;
    canvas._h = st.H;
    canvas.style.cursor = PEN_CURSOR;
    var at = function (e) {
      var r = canvas.getBoundingClientRect();
      return [Math.max(0, Math.min(st.W, (e.clientX - r.left) / r.width * st.W)), Math.max(0, Math.min(st.H, (e.clientY - r.top) / r.height * st.H))];
    };
    canvas.addEventListener('pointerdown', function (e) {
      if (e.button > 0) return;
      e.preventDefault();
      // On a phone the card is half the screen: the sheet opens full screen first, then you draw.
      if (narrow() && !pad.classList.contains('is-open')) { openPad(pad); return; }
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      st.live = [at(e)];
      st.strokes.push(st.live);
      st.shown = null;
      paint(st);
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!st.live) return;
      var evs = (e.getCoalescedEvents && e.getCoalescedEvents()) || [];
      (evs.length ? evs : [e]).forEach(function (ev) {
        var q = at(ev), l = st.live[st.live.length - 1];
        if (Math.abs(q[0] - l[0]) + Math.abs(q[1] - l[1]) >= 1) st.live.push(q);
      });
      paint(st);
    });
    var lift = function () { st.live = null; };
    canvas.addEventListener('pointerup', lift);
    canvas.addEventListener('pointercancel', lift);
    if (window.ResizeObserver) new ResizeObserver(function () { size(st); }).observe(paper);
    size(st);
    return st;
  }
  function narrow() { return window.matchMedia && window.matchMedia('(max-width: 819px)').matches; }
  function openPad(pad) {
    var st = setupPad(pad), paper = pad.querySelector('.mx-pad__paper');
    if (!st) return;
    pad.classList.add('is-open');
    // As wide as the screen, or as wide as fits with the buttons under it.
    paper.style.width = 'min(100%, calc((100dvh - 190px) * ' + (st.W / st.H).toFixed(3) + '))';
    requestAnimationFrame(function () { size(st); });
  }
  function closePad(pad) {
    if (!pad || !pad.classList.contains('is-open')) return;
    pad.classList.remove('is-open');
    pad.querySelector('.mx-pad__paper').style.width = '';
    if (pad._st) requestAnimationFrame(function () { size(pad._st); });
    follow(pad.closest('.mx-try').querySelector('.mx-try__say:not([hidden])') || pad);
  }
  function size(st) {
    var c = st.canvas, r = c.getBoundingClientRect();
    if (!r.width) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    paint(st);
  }
  function paint(st) {
    var c = st.canvas, ctx = c.getContext && c.getContext('2d'), s = c.width / st.W;
    if (!ctx || !c.width) return;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    var g = st.shown;
    // Checked: the right curve, dashed, under your ink.
    if (g) {
      ctx.save();
      ctx.setLineDash([8 * s, 6 * s]);
      ctx.strokeStyle = 'rgba(88, 204, 2, .9)';
      ctx.lineWidth = 2.6 * s;
      ctx.beginPath();
      for (var j = 0; j <= 140; j++) { var x = g.from + (g.to - g.from) * j / 140, P = g.S(x, g.f({ x: x })); if (j) ctx.lineTo(P[0] * s, P[1] * s); else ctx.moveTo(P[0] * s, P[1] * s); }
      ctx.stroke();
      ctx.restore();
    }
    ctx.strokeStyle = ctx.fillStyle = INK;
    ctx.lineWidth = 2.8 * s;
    st.strokes.forEach(function (p) {
      ctx.beginPath();
      if (p.length === 1) { ctx.arc(p[0][0] * s, p[0][1] * s, 1.8 * s, 0, Math.PI * 2); ctx.fill(); return; }
      ctx.moveTo(p[0][0] * s, p[0][1] * s);
      for (var i = 1; i < p.length - 1; i++) ctx.quadraticCurveTo(p[i][0] * s, p[i][1] * s, (p[i][0] + p[i + 1][0]) / 2 * s, (p[i][1] + p[i + 1][1]) / 2 * s);
      ctx.lineTo(p[p.length - 1][0] * s, p[p.length - 1][1] * s);
      ctx.stroke();
    });
    // Each point the examiner looks for: a green ring where your curve goes through it, a red one where it doesn't.
    if (g) g.pts.forEach(function (q) {
      ctx.beginPath();
      ctx.lineWidth = 2.6 * s;
      ctx.strokeStyle = q.hit ? '#58CC02' : '#FF4B4B';
      ctx.arc(q.P[0] * s, q.P[1] * s, 9 * s, 0, Math.PI * 2);
      ctx.stroke();
    });
  }
  function segDist(P, a, b) {
    var dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((P[0] - a[0]) * dx + (P[1] - a[1]) * dy) / L)) : 0;
    var x = a[0] + t * dx - P[0], y = a[1] + t * dy - P[1];
    return Math.sqrt(x * x + y * y);
  }
  function num(v) { return String(+(+v).toFixed(1)).replace('-', '−'); }
  // A drawn graph marked the way the marking scheme counts it: each point (pad.check.pts) your curve goes through
  // (within less than half a line of the paper's scale), and the curve: one unbroken line that starts and stops at
  // the ends of the domain. What's off is said in plain words, and the right curve shows dashed under yours.
  function gradeGraph(st) {
    var F = st.frame, chk = st.spec.check, f, from = +chk.from, to = +chk.to;
    try { f = R().compile(chk.f); } catch (e) { return null; }
    var pw = (F.W - F.L - F.Rm) / (F.x1 - F.x0), ph = (F.H - F.T - F.B) / (F.y1 - F.y0);
    var S = function (x, y) { return [F.L + (x - F.x0) * pw, F.T + (F.y1 - y) * ph]; };
    var Dx = function (sx) { return F.x0 + (sx - F.L) / pw; }, Dy = function (sy) { return F.y1 - (sy - F.T) / ph; };
    var line = Math.min(pw * (F.tx || 1), ph * (F.ty || 1)), tol = Math.max(7, Math.min(12, 0.4 * line));
    var segs = [];
    st.strokes.forEach(function (s) { if (s.length === 1) segs.push([s[0], s[0]]); for (var i = 1; i < s.length; i++) segs.push([s[i - 1], s[i]]); });
    if (!segs.length) return null;
    // Where the ink crosses the line x = x (the crossing nearest the height `near`), in the picture's units.
    var inkAt = function (x, near, strict) {
      var X = S(x, 0)[0], best = null;
      segs.forEach(function (g) {
        var a = g[0], b = g[1];
        if (a[0] === b[0] || (a[0] - X) * (b[0] - X) > 0) return;
        var y = a[1] + (X - a[0]) / (b[0] - a[0]) * (b[1] - a[1]);
        if (best == null || Math.abs(y - near) < Math.abs(best - near)) best = y;
      });
      // No crossing (the ink starts or stops just short of x): the nearest end of a stroke, if it's close.
      if (best == null && !strict) st.strokes.forEach(function (s) {
        [s[0], s[s.length - 1]].forEach(function (e) { if (Math.abs(e[0] - X) <= 0.3 * pw && (best == null || Math.abs(e[1] - near) < Math.abs(best - near))) best = e[1]; });
      });
      return best;
    };
    var pts = chk.pts.map(function (q) {
      var P = S(q[0], q[1]), d = 1e9;
      segs.forEach(function (g) { d = Math.min(d, segDist(P, g[0], g[1])); });
      var y = inkAt(q[0], P[1], true), y2 = y == null ? inkAt(q[0], P[1]) : y;
      return { x: q[0], y: q[1], P: P, hit: d <= tol, ink: y2 == null ? null : Dy(y2), short: y == null && y2 != null };
    });
    var lo = 1e9, hi = -1e9;
    st.strokes.forEach(function (s) { s.forEach(function (p) { var x = Dx(p[0]); lo = Math.min(lo, x); hi = Math.max(hi, x); }); });
    // A gap: somewhere between where your ink starts and stops, a stretch of a fifth of a grid square or more with no line.
    var slack = 0.3 * (F.tx || 1), step = 0.1 * (F.tx || 1), run = 0, gap = 0;
    for (var x = Math.max(from, lo) + step / 2; x < Math.min(to, hi); x += step) {
      if (inkAt(x, S(x, f({ x: x }))[1], true) == null) { run++; gap = Math.max(gap, run); } else run = 0;
    }
    var broken = gap >= 2;
    var notes = [], miss = pts.filter(function (q) { return !q.hit; });
    if (lo > from + slack) notes.push('Start at $x=' + num(from) + '$: yours starts at about $x=' + num(lo) + '$.');
    if (hi < to - slack) notes.push('Carry it on to $x=' + num(to) + '$: yours stops at about $x=' + num(hi) + '$.');
    if (lo < from - slack || hi > to + slack) notes.push('Stop at the ends: from $x=' + num(from) + '$ to $x=' + num(to) + '$, no further.');
    miss.slice(0, 3).forEach(function (q) {
      notes.push('It misses $(' + num(q.x) + ',\\ ' + num(q.y) + ')$' + (q.ink == null ? ': there\'s no curve at $x=' + num(q.x) + '$.' : q.short ? ': your curve stops just short of it.' : ': yours is at about ' + num(q.ink) + ' there.'));
    });
    if (miss.length > 3) notes.push('And ' + (miss.length - 3) + ' more point' + (miss.length > 4 ? 's' : '') + ' (the red rings).');
    if (broken) notes.push('Join it up: one unbroken curve, no gaps.');
    // The curve counts when it runs the domain, unbroken, and goes through most of the points.
    var curve = lo <= from + slack && hi >= to - slack && lo >= from - slack && hi <= to + slack && !broken && miss.length * 2 <= pts.length;
    return { ok: !miss.length && curve, hit: pts.length - miss.length, n: pts.length, curve: curve, notes: notes, pts: pts, S: S, f: f, from: from, to: to };
  }
  // Done with the pen: a graph is marked; anything else shows the full-marks answer to mark yours against.
  function penDone(box) {
    var pad = box.querySelector('.mx-pad'), st = pad && setupPad(pad), out = pad && pad.querySelector('.mx-pad__out');
    if (!st) return;
    var k = +pad.getAttribute('data-mx-pad'), p = current.q.parts[k], say = box.querySelector('.mx-try__say');
    if (!st.strokes.length) { say.hidden = false; say.innerHTML = st.spec.check ? 'Draw your graph first, then check it.' : 'Write your answer with the pen first.'; follow(say); return; }
    if (st.spec.check && st.frame) {
      var g = gradeGraph(st);
      if (!g) return;
      st.shown = g;
      paint(st);
      out.hidden = false;
      out.innerHTML = '<p class="mx-gr__score"><b>' + g.hit + ' of ' + g.n + '</b> points on your curve <span class="mx-gr__sep">·</span> the curve ' + (g.curve ? '<b class="is-right">✓</b>' : '<b class="is-wrong">not yet</b>') + '</p>' +
        (g.notes.length ? '<ul class="mx-gr__notes">' + g.notes.map(function (t) { return '<li>' + R().inline(t) + '</li>'; }).join('') + '</ul>' : '') +
        '<p class="mx-gr__key"><i></i>the right curve</p>';
      settle(box, k, g.ok, g.ok ? 'Every point is on your curve, and it runs the whole way.' : 'The red rings show what to fix. Undo or Clear, and draw it again.');
      return;
    }
    var a = p.answer || {}, key = a.show || (a.values ? a.values.join(', ') : a.value != null ? String(a.value) : '');
    out.hidden = false;
    out.innerHTML = '<p class="mx-cmp__key"><b>Full marks:</b> ' + R().inline(key) + '</p><p class="mx-cmp__ask">Does yours match?</p>' +
      '<div class="mx-fix__row"><button type="button" class="mx-btn mx-btn--go" data-mx-self="1">Yes, it matches</button><button type="button" class="mx-btn" data-mx-self="0">No, not quite</button></div>';
    follow(out);
  }
  function selfMark(box, ok) {
    var out = box.querySelector('.mx-pad__out'), k = +(box.getAttribute('data-mx-try') || box.getAttribute('data-mx-redo'));
    if (out) out.querySelectorAll('[data-mx-self]').forEach(function (b) { b.disabled = true; b.classList.toggle('is-picked', b.getAttribute('data-mx-self') === (ok ? '1' : '0')); });
    settle(box, k, ok, ok ? 'You marked it right.' : 'Check yours against it line by line.');
    closePad(box.querySelector('.mx-pad'));
  }
  // The steps of one part: the idea (when the part needs one), then the method a step at a time.
  // What Next opens on a part's card, under the word Next: the idea, a step, or the answer (one button that always
  // says Next, the user's "keep navigation consistent").
  function pageName(list, i) {
    var first = list[0] && list[0].idea ? 1 : 0, m = list.length - first;
    return list[i] && list[i].idea ? 'The idea' : 'Step ' + (i + 1 - first) + ' of ' + m;
  }
  // Hints before the walkthrough (the user: "give students a small hint before revealing the entire solution"): the
  // idea to think about, then how to start (the first step, when there are three or more, so it isn't the answer).
  function hintsOf(p) {
    var out = [], st = p.steps || [];
    if (p.hint) out.push(sayHtml(p.hint));
    if (p.idea) out.push('<b>Key idea: ' + sayHtml(p.idea.title).replace(/[.:]\s*$/, '') + '.</b> ' + sayHtml(p.idea.text));
    if ((st.length >= 3 || (!p.idea && st.length >= 2)) && !leaks(p, st[0].say)) out.push('<b>Start like this:</b> ' + sayHtml(st[0].say));
    var a = p.answer || {};
    if (!out.length && a.type === 'numbers' && (a.values || []).length) out.push('<b>What to find:</b> there ' + (a.values.length > 1 ? 'are ' + a.values.length + ' answers' : 'is one answer') + '. Write down what you know first, then the formula that links it to what you want.');
    if (!out.length && a.type !== 'choice') out.push('<b>Where to start:</b> write down what you are given and what you want, then the formula that links them. The marks are for the working too.');
    return out;
  }
  // A first step that already gives the answer (its value or what it shows) isn't a hint.
  function leaks(p, s) {
    var a = p.answer || {}, flat = String(s || '').toLowerCase().replace(/\s+|\$|\\/g, '');
    return [a.show, a.value].concat(a.values || []).some(function (v) { v = String(v == null ? '' : v).toLowerCase().replace(/\s+|\$|\\/g, ''); return v.length && flat.indexOf(v) >= 0; }) || (a.type === 'choice' && flat.indexOf(String(a.options[a.value]).toLowerCase().replace(/\s+/g, '')) >= 0);
  }
  function hint(box) {
    var k = +box.getAttribute('data-mx-try'), list = hintsOf(current.q.parts[k]), host = box.querySelector('.mx-hints'), btn = box.querySelector('[data-mx-hint]'), n = box._hints || 0;
    if (!host || n >= list.length) return;
    host.hidden = false;
    var h = el('p', 'mx-hint', '<span class="mx-hint__n">Hint ' + (n + 1) + ' of ' + list.length + '</span> ' + list[n]);
    host.appendChild(h);
    box._hints = ++n;
    if (n < list.length) btn.textContent = 'Another hint';
    else { btn.remove(); host.appendChild(el('p', 'mx-hint__end', 'That\'s every hint. Have a go now, or press Next to see it step by step.')); }
    follow(h);
  }
  function stepsOf(p) {
    var list = [];
    if (p.idea) list.push({ say: '**' + p.idea.title + '.** ' + p.idea.text, math: [], vis: p.idea.vis, idea: true, voice: p.idea.voice });
    return list.concat(p.steps || []);
  }
  function sayHtml(s) {
    // **bold** for the idea's name; $...$ maths inline.
    return R().inline(String(s || '').replace(/\*\*([^*]+)\*\*/g, '\u0001$1\u0002')).replace(/\u0001/g, '<b>').replace(/\u0002/g, '</b>');
  }

  // ---------- the teacher's voice ----------
  // The user: "i made the steve taylor narration thing with qwen so u can use that" and "Teacher talking you through".
  // A part's lines (each made into a clip by tools/narration/generate_narration.py from tools/narration/maths_lines.json,
  // which tools/maths/build_maths_narration.mjs writes from the questions): the part's start (p.voice), each step
  // (s.voice; a step that asks first says its question, s.try.say, then the step once you've answered), and how the
  // marks go at the end (p.marking.voice). The words on screen stay short; the voice explains. A line whose clip isn't
  // made yet, or with the voice off, shows as a subtitle instead.
  function clip(k, what) { return 'mx-' + current.qid.toLowerCase().replace(/[^a-z0-9]/g, '') + '-' + k + '-' + what; }
  function HF() { return window.ExamHyperFocus || {}; }
  function say(ids) { if (HF().say) HF().say(ids); }
  function subHtml(id, text) { return text ? '<p class="mx-sub" data-mx-clip="' + id + '"><span class="mx-sub__who" aria-hidden="true">' + VOICE_ICON + '</span><span class="mx-sub__t">' + sayHtml(text) + '</span></p>' : ''; }
  var VOICE_ICON = '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/></svg>';
  function refreshSubs() {
    var has = HF().hasVoice || function () { return false; };
    document.querySelectorAll('.hf-guide .mx-sub[data-mx-clip]').forEach(function (n) { n.hidden = !n.textContent.trim() || has(n.getAttribute('data-mx-clip')); });
  }
  function setSub(stage, id, text) {
    var sub = stage && stage.querySelector('.mx-stage__sub');
    if (!sub) return;
    sub.setAttribute('data-mx-clip', id || '');
    sub.classList.remove('is-open');
    sub.innerHTML = text ? '<span class="mx-sub__who" aria-hidden="true">' + VOICE_ICON + '</span><span class="mx-sub__t">' + sayHtml(text) + '</span>' : '';
    refreshSubs();
  }

  // ---------- where the marks are ----------
  // The user: "Show where the marks are". p.marking is the marking scheme's scale for the part (shared: the parts that
  // share it, from: what the parts before have earned): each level and what earns it, and the mark lost for a slip.
  // A step that earns marks (s.mark: what the part is worth now and why) moves the marks bar up with a red-pen tick, and
  // the answer card ends on the whole ladder.
  function meterHtml(p) {
    var m = p.marking;
    if (!m) return '';
    var at = m.from || 0;
    return '<div class="mx-meter" data-mx-meter data-of="' + m.of + '"><span class="mx-meter__lab">Marks' + (m.shared ? ' <small>for ' + esc(m.shared) + '</small>' : '') + '</span>' +
      '<span class="mx-meter__bar">' + m.levels.map(function (l) { return l.m > 0 && l.m < m.of ? '<i class="mx-meter__notch" style="left:' + (l.m / m.of * 100) + '%"></i>' : ''; }).join('') +
      '<span class="mx-meter__fill" style="width:' + (at / m.of * 100) + '%"></span></span><b class="mx-meter__n">' + at + '<small>/' + m.of + '</small></b><span class="mx-meter__why"></span></div>';
  }
  function setMeter(stage, mark) {
    var m = stage && stage.querySelector('[data-mx-meter]');
    if (!m || !mark) return;
    var of = +m.getAttribute('data-of'), fill = m.querySelector('.mx-meter__fill'), n = m.querySelector('.mx-meter__n'), why = m.querySelector('.mx-meter__why');
    fill.style.width = (Math.min(of, mark.at) / of * 100) + '%';
    n.innerHTML = mark.at + '<small>/' + of + '</small>';
    why.innerHTML = '<span class="mx-redtick">✓</span> ' + R().inline(mark.why || '');
    why.classList.remove('is-new');
    void why.offsetWidth;
    why.classList.add('is-new');
  }
  function ladderHtml(p) {
    var m = p.marking;
    if (!m) return '';
    return '<div class="mx-ladder"><p class="mx-ladder__t">How the marks go' + (m.shared ? ' <small>' + esc(m.shared) + ' together</small>' : '') + '</p>' +
      m.levels.slice().reverse().map(function (l) { return '<p class="mx-ladder__r' + (l.m === m.of ? ' is-full' : '') + '"><b>' + l.m + '</b><span>' + R().inline(l.for) + '</span></p>'; }).join('') +
      (m.lose ? '<p class="mx-ladder__r is-lose"><b>−1</b><span>' + R().inline(m.lose) + '</span></p>' : '') + '</div>';
  }

  function guideSteps(ch, q) {
    var parts = q.parts || [];
    return parts.map(function (p, k) {
      var list = stepsOf(p), n = list.length, a = p.answer || {}, first = list[0] && list[0].idea ? 1 : 0, film = filmOf(k);
      // Try first, then explain (the user's "Try first, then explain"): a step with a question (s.try) asks it before
      // it shows anything; pick an answer, or Show me (or Next), and the step's working, picture and words follow.
      var steps = '<ul class="hf-bullets hf-bullets--steps mx-steps">' + list.map(function (s, i) {
        var math = /\$/.test(s.say || ''), tr = s.try;
        var ask = tr ? '<span class="mx-ask"><span class="mx-ask__q">' + sayHtml(tr.q) + '</span><span class="mx-ask__opts">' + tr.options.map(function (o, j) {
          return '<button type="button" class="mx-opt" data-mx-opt="' + j + '">' + sayHtml(o) + '</button>';
        }).join('') + '<button type="button" class="mx-opt mx-opt--skip" data-mx-reveal>Show me</button></span></span>' : '';
        return '<li data-mx-step="' + i + '"' + (i ? ' data-hf-gate="' + pageName(list, i) + '"' : ' class="is-now"') + (math || tr ? ' data-hf-still' : '') + (tr ? ' data-mx-asks' : '') + '><span class="hf-bullet-dot"></span><span>' +
          (s.idea ? '' : '<b class="mx-n">' + (i + 1 - first) + '</b>') + ask + (tr ? '<span class="mx-say" hidden>' + sayHtml(s.say) + '</span>' : sayHtml(s.say)) + '</span></li>';
      }).join('') + '</ul>';
      var ans = a.show || (a.type === 'choice' ? a.options[a.value] : a.value != null ? String(a.value) : '');
      var end = '<div class="mx-end" data-hf-still data-hf-gate="The answer" data-hf-stage="The answer" data-mx-end="' + k + '">' +
        (p.marks ? '<span class="mx-end__marks">' + p.marks + ' marks</span>' : '') +
        '<p class="mx-end__ans">' + (ans ? 'Answer: ' + R().inline(ans) : 'Model answer') + '</p>' +
        (p.marking ? ladderHtml(p) + subHtml(clip(k, 'end'), p.marking.voice) : p.scheme ? '<p class="mx-end__scheme"><b>The marks go for:</b> ' + R().inline(p.scheme) + '</p>' : '') +
        (p.tip ? '<p class="mx-end__tip"><b>Tip:</b> ' + R().inline(p.tip) + '</p>' : '') + '<div class="mx-fix" data-mx-fix="' + k + '" hidden></div></div>';
      var step = {
        id: 'question-maths-' + k, target: 'question-maths', focus: current.P.parts && current.P.parts[k] ? 'question-maths-p' + k : null,
        // Built again each time the part opens: a part still to fix gets its answer box as "do it yourself now".
        enter: function () {
          stopFilm(); part(k); current.at = k; current.ended[k] = current.nudged[k] = false; this.visual = visual(); keepRefs(k);
          // The card is on the page just after this: its pen gets ready, and the teacher starts the part.
          setTimeout(function () { armPads(document.querySelector('.hf-guide')); refreshSubs(); }, 0);
          if (p.voice) setTimeout(function () { if (current && current.at === k && !document.querySelector('.hf-guide :is(.mx-stage, .mx-film):not(.hf-pending)')) say(clip(k, 'intro')); }, 900);
        },
        motion: '.geography-page-shell', kicker: '', title: q.topic || 'Question ' + q.q, summary: 'Part ' + p.l, label: 'Part ' + p.l, summaryStill: true, spotlight: true,
        // The clips the card's lines play as they come in: one per step (its question first, when it asks one).
        voice: film ? [null, null] : [null, null].concat(list.map(function (s, i) { return s.try ? (s.try.say ? clip(k, i + 'q') : null) : s.voice ? clip(k, i) : null; })),
        prose: '', points: [], visual: ''
      };
      // What you have to do, in one plain line (the question itself is on the paper beside it, lit up); a part
      // without its short line shows the question as printed.
      function visual() {
        return (p.ask ? '<div class="mx-q mx-q--ask" data-hf-still>' + R().inline(p.ask) + (p.marks ? ' <span class="mx-q__marks">' + p.marks + ' marks</span>' : '') + subHtml(clip(k, 'intro'), p.voice) + '</div>'
          : '<div class="mx-q" data-hf-still>' + R().inline(p.q) + (p.marks ? ' <b>(' + p.marks + ')</b>' : '') + subHtml(clip(k, 'intro'), p.voice) + '</div>') + tryHtml(p, k) +
          (film ? filmHtml(film, k, p) : n ? '<div class="mx-stage" data-hf-still data-hf-gate="' + pageName(list, 0) + '" data-hf-stage="How to do it" data-mx-stage="' + k + '"><div class="mx-pace">' + list.map(function (s, i) {
            return '<span class="mx-pace__seg' + (i ? '' : ' is-now') + '" data-mx-seg="' + i + '"></span>';
          }).join('') + '</div><div class="mx-visbox"></div><p class="mx-sub mx-stage__sub" hidden></p><div class="mx-boardhost"></div>' + meterHtml(p) + '</div>' + steps : '') + end;
      }
      step.visual = visual();
      if (k === parts.length - 1) step.finish = function (rect, exit) { exit(); done(); };
      return step;
    });
  }
  // ---------- "How to do it" as a film ----------
  // The user, shown a 60-second calculus explainer: "i mean it shows an actual exam question and displays something like
  // that". So the real paper stays lit up beside the card, and the card plays the method in that style: a dark panel, a
  // coloured title, one picture where the motion makes the point (a dot sliding along the curve, its tangent, a live
  // number), one line of maths at a time. It keeps try first (a screen stops and asks), the marks bar (filled as the
  // working earns marks) and the teacher (each screen's lines, clips mx-<id>-<part>-f<screen> and -f<screen>b).
  // Next moves the film on (its small line names the next screen, or Show me while a screen asks); after the last
  // screen it opens the answer card as usual.
  function filmHtml(film, k, p) {
    return '<div class="mx-film" data-hf-still data-hf-gate="' + esc(film[0].title) + '" data-hf-stage="How to do it" data-mx-film="' + k + '">' +
      meterHtml(p) + '<div class="mx-film__player"></div><p class="mx-sub mx-stage__sub" hidden></p></div>';
  }
  function startFilm(node) {
    stopFilm();
    var k = +node.getAttribute('data-mx-film'), screens = filmOf(k), host = node.querySelector('.mx-film__player');
    if (!screens || !host) return;
    var nb = document.querySelector('.hf-guide [data-hf-next]');
    var f = current.film = { k: k, live: true, gate: nb ? nb.getAttribute('data-hf-now') || '' : '' };
    document.body.classList.add('mx-film-on');
    f.player = window.MathsFilmPlayer.mount(host, screens, {
      // The teacher: a screen's line as it opens (i:a), and after its question (yes or no, then i:b). Till its clip is
      // made (or with the voice off), the line is a subtitle under the film.
      speak: function (list) {
        if (current.film !== f) return;
        var ids = [], line = null, lines = false;
        list.forEach(function (x) {
          var m = /^(\d+):([ab])$/.exec(x || '');
          if (x === 'yes' || x === 'no') ids.push('mx-' + x);
          if (!m) return;
          lines = true;
          var sc = screens[+m[1]], text = sc && (m[2] === 'b' ? sc.voice2 : sc.voice), id = clip(k, 'f' + m[1] + (m[2] === 'b' ? 'b' : ''));
          if (text) { ids.push(id); line = { id: id, text: text }; }
        });
        say(ids);
        if (lines) setSub(node, line ? line.id : '', line ? line.text : '');
      },
      onScreen: function (i, n, sc, asks) {
        if (current.film !== f || !f.live || !HF().nextWhat) return;
        HF().nextWhat(asks ? 'Show me' : i < n - 1 ? screens[i + 1].title : f.gate);
      },
      onMark: function (mk) { if (current.film === f) setMeter(node, mk); },
      onAsk: function (box) { follow(box); }
    });
    var content = node.closest('.hf-guide__content');
    if (content) content.scrollTop = Math.max(0, node.offsetTop - 8);
  }
  function stopFilm() {
    var f = current && current.film;
    if (!f) return;
    f.live = false;
    document.body.classList.remove('mx-film-on');
    if (f.player) f.player.destroy();
    current.film = null;
  }

  // A page of a part's card opens (hyper-focus.js 'hf-page'): the board shows that step.
  function stageFor(node) { var v = node.closest('.hf-guide__visual'); return v && v.querySelector('.mx-stage'); }
  function showStep(stage, i, shown) {
    if (!current || !stage) return;
    var k = +stage.getAttribute('data-mx-stage'), p = current.q.parts[k], list = stepsOf(p), s = list[i];
    if (!s) return;
    var card = stage.closest('.hf-guide__visual'), li = card.querySelector('.mx-steps > li[data-mx-step="' + i + '"]');
    card.querySelectorAll('.mx-steps > li').forEach(function (n) { n.classList.toggle('is-now', n === li); });
    stage.querySelectorAll('[data-mx-seg]').forEach(function (g) {
      var j = +g.getAttribute('data-mx-seg');
      g.classList.toggle('is-now', j === i);
      g.classList.toggle('is-done', j < i);
    });
    // A step that asks first: its question waits for an answer (the picture stays as it was, or its own, s.try.vis).
    if (li && li.hasAttribute('data-mx-asks') && !shown && !li.classList.contains('is-shown')) {
      li.classList.add('is-asking');
      // Next shows this step's answer (it doesn't skip to the step after), so it says so while the question waits.
      var was = HF().nextWhat ? HF().nextWhat('Show me') : 'Show me';
      if (was !== 'Show me') current.askWas = was;
      setSub(stage, clip(k, i + 'q'), s.try.say);
      if (s.try.vis) { var tb = stage.querySelector('.mx-visbox'), tv = R().vis(s.try.vis, stage.seen || {}); tb.innerHTML = ''; if (tv) { tb.appendChild(tv); tv.play(); stage.seen = tv.keys; } }
      return;
    }
    setSub(stage, clip(k, i), s.voice);
    if (s.mark) setMeter(stage, s.mark);
    var host = stage.querySelector('.mx-boardhost');
    if (!stage.board) { stage.board = new (R().Board)(el('div')); host.appendChild(stage.board.host); }
    stage.board.step(s.math || []);
    var vis = s.vis || null;
    // A step with no picture of its own keeps the last one shown (it's still the same graph or solid). A step's picture
    // builds on the last one: what was already there stays still and only what's new animates.
    if (vis || i === 0) {
      var box = stage.querySelector('.mx-visbox');
      box.innerHTML = '';
      var v = vis && R().vis(vis, i === 0 ? {} : stage.seen);
      if (v) { box.appendChild(v); v.play(); stage.seen = v.keys; } else stage.seen = {};
    }
    var content = card.closest('.hf-guide__content');
    if (content && i === 0) content.scrollTop = 0;
  }
  // The step's question answered (j: the option picked), or Show me / Next pressed (j null): the step shows, and the
  // teacher says whether you had it, then explains.
  function reveal(li, j) {
    if (!li || !li.classList.contains('is-asking')) return;
    var stage = stageFor(li), k = +stage.getAttribute('data-mx-stage'), i = +li.getAttribute('data-mx-step'), tr = stepsOf(current.q.parts[k])[i].try, ok = j == null ? null : j === tr.a;
    li.classList.remove('is-asking');
    li.classList.add('is-shown');
    var nb = document.querySelector('.hf-guide [data-hf-next]');
    if (nb && nb.getAttribute('data-hf-now') === 'Show me' && current.askWas != null && HF().nextWhat) HF().nextWhat(current.askWas);
    li.querySelectorAll('[data-mx-opt]').forEach(function (b) {
      var n = +b.getAttribute('data-mx-opt');
      b.disabled = true;
      b.classList.toggle('is-right', n === tr.a);
      b.classList.toggle('is-wrong', n === j && !ok);
      b.classList.toggle('is-off', n !== tr.a && n !== j);
    });
    var skip = li.querySelector('[data-mx-reveal]');
    if (skip) skip.remove();
    var sayLine = li.querySelector('.mx-say');
    if (sayLine) sayLine.hidden = false;
    showStep(stage, i, true);
    var s = stepsOf(current.q.parts[k])[i];
    say([ok === true ? 'mx-yes' : ok === false ? 'mx-no' : null, s.voice ? clip(k, i) : null]);
    follow(li);
  }
  function asking() { return document.querySelector('.hf-guide .mx-steps > li.is-asking'); }
  function check(box, pick) {
    var redo = box.hasAttribute('data-mx-redo'), k = +box.getAttribute(redo ? 'data-mx-redo' : 'data-mx-try'), p = current.q.parts[k], a = p.answer, say = box.querySelector('.mx-try__say');
    var input = box.querySelector('.mx-try__in'), res = R().check(a, pick != null ? pick : input && input.value);
    if (res.error) { say.hidden = false; say.innerHTML = esc(res.error); return; }
    if (res.ok == null) return;
    if (a.type === 'choice' && !redo) box.querySelectorAll('[data-mx-pick]').forEach(function (b) {
      var i = +b.getAttribute('data-mx-pick');
      b.classList.toggle('is-right', i === a.value);
      b.classList.toggle('is-wrong', i === pick && i !== a.value);
    });
    settle(box, k, res.ok, res.ok ? (res.show ? R().inline(res.show) + '.' : '') : esc(res.note || ''));
  }
  // A go marked, however it was answered (typed, picked, drawn, or marked yourself against the answer): it's saved,
  // the games remember it, and the box says what's next. note: what to say about it (HTML).
  function settle(box, k, ok, note) {
    var p = current.q.parts[k], a = p.answer || {}, say = box.querySelector('.mx-try__say');
    if (box.hasAttribute('data-mx-redo')) { redone(box, k, { ok: ok, note: note }); return; }
    // Wrong: the part waits to be fixed. Right in a fresh box while it waits (you came back to it): that's the fix.
    var fixedNow = ok && box.hasAttribute('data-mx-again-go') && needsFix(k);
    if (!ok && a.type !== 'choice') current.short[k] = true;
    if (fixedNow) current.fixed[k] = true;
    save(current.ch, current.qid, k, ok, current.q.parts.length);
    remember(current.qid, p.l, k, ok);
    box.classList.add('is-done');
    box.classList.toggle('is-right', !!ok);
    say.hidden = false;
    say.innerHTML = ok ? '<b class="is-right">' + (box._hints ? 'Right, with a hint!' : 'Right!') + '</b> ' + (note ? note + ' ' : '') + (fixedNow ? '<b class="is-right">✓ Fixed: you did it yourself.</b> ' : '') + 'Press Next to see the method the examiner wants.'
      : '<b class="is-wrong">Not quite.</b> ' + (note ? note + ' ' : '') + 'Press Next and follow it step by step.';
    follow(say);
  }

  // ---------- fix it before you move on ----------
  // The user, after a wrong part: "i dont feel confident just moving on to the next question after i got it wrong".
  // A part with a typed answer that was wrong ends, under the answer, with "cover it and do it yourself": the
  // working, the answer and the scheme go out of sight and the answer box comes back, till you get it right from
  // your own working ("Show me again" puts the working back). Next waits once there ("Move on anyway"), and the done
  // card lists what's still to fix. It's practice: the saved result stays your first go, and the games still bring
  // the part back (remember) till it's right twice there.
  function needsFix(k) {
    var p = current && current.q.parts[k], a = p && p.answer;
    return Boolean(a && (a.type !== 'none' || (p.pad && p.pad.check)) && a.type !== 'choice' && current.short[k] && !current.fixed[k]);
  }
  function fixBox(k) { return document.querySelector('.hf-guide [data-mx-fix="' + k + '"]'); }
  function follow(node) { if (node && window.ExamHyperFocus && window.ExamHyperFocus.follow) window.ExamHyperFocus.follow(node); }
  function fixPanel(k) {
    var box = fixBox(k);
    if (!box) return;
    box.hidden = !(current.fixed[k] || needsFix(k));
    box.classList.remove('is-nudged');
    box.innerHTML = current.fixed[k] ? '<p class="mx-fix__done">✓ Fixed. You did it yourself. It still comes back in the games, so it sticks.</p>'
      : '<p class="mx-fix__ask"><b>Not sure of it yet?</b> You got this part wrong. Before you move on, cover the working and do it yourself.</p>' +
        '<div class="mx-fix__row"><button type="button" class="mx-btn mx-btn--go" data-mx-cover>Cover it and do it myself</button></div>';
  }
  function cover(k) {
    var box = fixBox(k), card = box && box.closest('.hf-guide__visual');
    if (!card) return;
    card.classList.add('is-redo');
    box.hidden = false;
    box.classList.remove('is-nudged');
    box.innerHTML = tryHtml(current.q.parts[k], k, true);
    armPads(box);
    var content = card.closest('.hf-guide__content');
    if (content) content.scrollTop = 0;
    var first = box.querySelector('.mx-try__typed:not([hidden]) input');
    if (first) first.focus({ preventScroll: true });
  }
  function uncover(k) {
    var box = fixBox(k), card = box && box.closest('.hf-guide__visual'), stage = card && card.querySelector('.mx-stage');
    if (!card) return;
    card.classList.remove('is-redo');
    fixPanel(k);
    var content = card.closest('.hf-guide__content');
    if (content && stage) content.scrollTop = Math.max(0, stage.offsetTop - 8);
  }
  function redone(box, k, res) {
    var say = box.querySelector('.mx-try__say'), card = box.closest('.hf-guide__visual');
    if (res.ok) {
      current.fixed[k] = true;
      if (card) card.classList.remove('is-redo');
      fixPanel(k);
      unhold(k);
      follow(fixBox(k));
      return;
    }
    say.hidden = false;
    say.innerHTML = '<b class="is-wrong">Not yet.</b> ' + (res.note || '') + ' Look at the working again, or try once more.' +
      '<span class="mx-fix__row"><button type="button" class="mx-btn" data-mx-uncover>Show me again</button><button type="button" class="mx-btn mx-btn--go" data-mx-cover>Try again</button></span>';
    follow(say);
  }
  // Next (or Finish) pressed on a part still to fix: once, it takes you to the fix instead.
  function hold() {
    var k = current && current.at;
    if (k == null || !current.ended[k] || !needsFix(k) || current.nudged[k]) return false;
    var box = fixBox(k), btn = document.querySelector('.hf-guide [data-hf-next]');
    if (!box) return false;
    current.nudged[k] = true;
    if (btn) current.nextWas = window.ExamHyperFocus.nextWhat('Move on anyway');
    box.hidden = false;
    var nudge = box.querySelector('.mx-fix__nudge') || el('p', 'mx-fix__nudge');
    nudge.textContent = 'Not so fast. Do part ' + current.q.parts[k].l + ' yourself first, or press Move on anyway.';
    box.insertBefore(nudge, box.firstChild);
    box.classList.remove('is-nudged');
    void box.offsetWidth;
    box.classList.add('is-nudged');
    follow(box);
    return true;
  }
  function unhold(k) {
    var btn = document.querySelector('.hf-guide [data-hf-next]');
    if (current.nudged[k] && btn && current.nextWas != null && btn.getAttribute('data-hf-now') === 'Move on anyway') window.ExamHyperFocus.nextWhat(current.nextWas);
  }

  // The last part done: how it went, and the next question.
  function done() {
    var old = document.querySelector('.mx-donecard');
    if (old) old.remove();
    var s = load(current.ch, current.qid), n = current.q.parts.length, tried = 0, right = 0;
    Object.keys(s.parts).forEach(function (k) { tried++; if (s.parts[k].first) right++; });
    var list = chapterList(current.ch), at = list.map(function (x) { return x.id; }).indexOf(current.qid), next = list[at + 1];
    var card = el('div', 'mx-donecard');
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-label', 'Question done');
    var left = current.q.parts.map(function (p, k) { return k; }).filter(needsFix);
    card.innerHTML = '<p class="mx-donecard__title">' + (tried ? right + ' of ' + n + ' parts right first time' : 'Question explained') + '</p>' +
      (left.length ? '<p class="mx-donecard__fix">Not fixed yet: ' + left.map(function (k) { return 'part ' + current.q.parts[k].l; }).join(', ') + '. Do ' + (left.length > 1 ? 'them' : 'it') + ' yourself before you move on.</p>' : '') +
      '<div class="mx-donecard__row">' + left.map(function (k) { return '<button type="button" class="mx-btn mx-btn--go" data-mx-fixgo="' + k + '">Fix ' + esc(current.q.parts[k].l) + '</button>'; }).join('') +
      '<button type="button" class="mx-btn" data-mx-again>Go through it again</button>' +
      (next ? '<a class="mx-btn' + (left.length ? '' : ' mx-btn--go') + '" href="#maths/' + current.ch + '/' + encodeURIComponent(next.id) + '">' + (left.length ? 'Move on anyway' : 'Next question') + '</a>'
        : '<a class="mx-btn' + (left.length ? '' : ' mx-btn--go') + '" href="' + PAGE + '#ch' + current.ch + '">Back to the chapter</a>') + '</div>';
    document.body.appendChild(card);
  }
  function show(ch, qid) {
    var P = (window.MathsPapers || {})[ch + '/' + qid], Q = (window.MathsQuestions || {})[ch];
    var q = Q && Q.questions.filter(function (x) { return x.id === qid; })[0];
    if (!P || !q) { location.href = PAGE + '#ch' + ch; return; }
    var dc = document.querySelector('.mx-donecard');
    if (dc) dc.remove();
    var img = document.querySelector('.geography-page-image');
    current = { ch: ch, qid: qid, q: q, P: P, short: {}, fixed: {}, ended: {}, nudged: {}, at: null };
    if (window.ExamHyperFocus) window.ExamHyperFocus.exit();
    document.body.classList.add('maths-desk');
    document.title = 'Maths ' + (q.sitting === 'sample' ? 'sample ' : '') + q.year + ' Paper ' + q.paper + ' Q' + q.q + ' | Leaving Cert revision';
    img.src = P.img + '?v=' + V;
    img.alt = P.label;
    var target = document.querySelector('.geography-focus-target:not(.geography-focus-target--3b)');
    target.setAttribute('data-hf-target', 'question-maths');
    target.setAttribute('aria-label', P.label + ': start the guided walkthrough');
    place(target, P.box);
    partBoxes(target.parentNode, P);
    var fit = document.querySelector('[data-hf-fit]') || el('div', 'bio-fitbox');
    fit.setAttribute('data-hf-fit', '');
    fit.setAttribute('aria-hidden', 'true');
    fit.style.cssText = 'position:absolute;pointer-events:none;left:0;top:0;width:100%;height:100%';
    if (!fit.parentNode) img.parentNode.appendChild(fit);
    window.ExamHyperFocus.fit();
    var start = document.querySelector('.geography-focus-start');
    if (start) { start.setAttribute('data-hf-start', 'question-maths'); start.textContent = 'Focus on Q' + q.q; start.removeAttribute('aria-label'); }
    // Each part's box on the paper lights up under the pointer and opens the walkthrough at that part.
    if (window.DeskParts) {
      window.DeskParts.attach({ shell: target.parentNode, parts: P.parts || [], first: P.img, ver: V, start: 'question-maths',
        labels: (P.parts || []).map(function (v, k) { return (q.parts[k] && q.parts[k].l) || 'Q' + q.q; }),
        step: function (k) { return 'question-maths-' + k; } });
    }
    var acc = document.querySelector('.geography-page-accessible');
    if (acc) acc.innerHTML = '<h1>' + esc(P.label) + '</h1>' + (q.stem ? '<p>' + esc(q.stem) + '</p>' : '') + q.parts.map(function (p) { return '<p>' + esc(p.l + ' ' + p.q) + '</p>'; }).join('');
    window.ExamHyperFocus.use(guideSteps(ch, q));
    bar(ch, qid);
    var go = function () { setTimeout(function () { if (current && current.qid === qid) window.ExamHyperFocus.start('question-maths-0'); }, 1200); };
    if (img.complete && img.naturalWidth) go(); else img.addEventListener('load', go, { once: true });
  }
  function bar(ch, qid) {
    var old = document.querySelector('.bio-deskbar');
    if (old) old.remove();
    var list = chapterList(ch), at = list.map(function (q) { return q.id; }).indexOf(qid), prev = list[at - 1], next = list[at + 1];
    var Q = (window.MathsQuestions || {})[ch], q = list[at];
    var b = el('div', 'bio-deskbar mx-deskbar');
    b.innerHTML = '<a class="bio-deskbar__back" href="' + PAGE + '#ch' + ch + '">' + esc(Q ? Q.title : 'Chapter ' + ch) + '</a>' +
      '<span class="bio-deskbar__where">' + (q ? (q.sitting === 'sample' ? 'Sample ' : '') + q.year + ' P' + q.paper + ' Q' + q.q + ' · ' : '') + (at + 1) + ' of ' + list.length + '</span>' +
      (prev ? '<a class="bio-deskbar__btn" href="#maths/' + ch + '/' + encodeURIComponent(prev.id) + '" aria-label="Previous question">‹</a>' : '') +
      (next ? '<a class="bio-deskbar__btn" href="#maths/' + ch + '/' + encodeURIComponent(next.id) + '" aria-label="Next question">›</a>' : '') +
      '<button type="button" class="bio-deskbar__write" data-mx-again>Explain it</button>';
    document.body.appendChild(b);
  }

  function route() {
    var r = parse();
    if (!r) { if (started) location.reload(); return; }
    started = true;
    loadChapter(r.ch).then(function () { return loadFilm(r.qid); }).then(whenDeskReady).then(function () { show(r.ch, r.qid); });
  }
  function init() {
    route();
    window.addEventListener('hashchange', route);
    document.addEventListener('hf-exit', rest);
    document.addEventListener('hf-page', function (e) {
      if (!current) return;
      var t = e.target;
      if (!t.hasAttribute) return;
      // A new page cuts off the teacher's last line (the part's start, or a step's explanation still going).
      if (t.hasAttribute('data-mx-stage') || t.hasAttribute('data-mx-step') || t.hasAttribute('data-mx-end') || t.hasAttribute('data-mx-film')) say([]);
      // Showing the method: the answer box has done its job, so the question stays in view above the working.
      if (t.hasAttribute('data-mx-stage') || t.hasAttribute('data-mx-film')) { var vis = t.closest('.hf-guide__visual'), box = vis && vis.querySelector('.mx-try'); if (box) box.classList.add('is-put-away'); }
      if (t.hasAttribute('data-mx-stage')) showStep(t, 0);
      else if (t.hasAttribute('data-mx-film')) startFilm(t);
      else if (t.hasAttribute('data-mx-step')) showStep(stageFor(t), +t.getAttribute('data-mx-step'));
      else if (t.hasAttribute('data-mx-end')) {
        var st = stageFor(t), k = +t.getAttribute('data-mx-end'), p = current.q.parts[k];
        if (st) st.querySelectorAll('[data-mx-seg]').forEach(function (g) { g.classList.remove('is-now'); g.classList.add('is-done'); });
        current.ended[k] = true;
        if (current.film) { current.film.live = false; document.body.classList.remove('mx-film-on'); }
        fixPanel(k);
        refreshSubs();
        if (p.marking && p.marking.voice) setTimeout(function () { if (current && current.at === k) say(clip(k, 'end')); }, 250);
      }
    });
    // Next pressed (or the right arrow) on a step still asking its question: it shows the step instead (as Show me
    // does). On a part still to fix: the fix first, once.
    var nextInstead = function () {
      if (current.film && current.film.live && current.film.player && current.film.player.next()) return true;
      var li = asking();
      if (li) { reveal(li, null); return true; }
      return hold();
    };
    document.addEventListener('click', function (e) {
      if (current && e.target.closest('.hf-guide [data-hf-next]') && nextInstead()) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
    document.addEventListener('keydown', function (e) {
      // (The arrow keys on a film's graph move along the curve instead: maths-film.js.)
      if (current && e.key === 'ArrowRight' && !/INPUT|TEXTAREA/.test(e.target.tagName) && !(e.target.closest && e.target.closest('.mw-graph.is-live')) && !e.altKey && !e.ctrlKey && !e.metaKey && nextInstead()) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
    document.addEventListener('click', function (e) {
      if (!current) return;
      if (e.target.closest('[data-hf-voice]')) setTimeout(refreshSubs, 0);
      var md = e.target.closest('[data-mx-mode]');
      if (md && !md.disabled) setMode(md.closest('.mx-try'), md.getAttribute('data-mx-mode'));
      var pad = e.target.closest('.mx-pad'), st = pad && pad._st;
      if (st && e.target.closest('[data-mx-undo]')) { st.strokes.pop(); st.shown = null; paint(st); }
      if (st && e.target.closest('[data-mx-clear]')) { st.strokes = []; st.shown = null; paint(st); var o = pad.querySelector('.mx-pad__out'); o.hidden = true; o.innerHTML = ''; }
      if (pad && e.target.closest('[data-mx-pendone]')) penDone(pad.closest('.mx-try'));
      if (pad && e.target.closest('[data-mx-padclose]')) closePad(pad);
      var me = e.target.closest('[data-mx-self]');
      if (me && !me.disabled) selfMark(me.closest('.mx-try'), me.getAttribute('data-mx-self') === '1');
      var opt = e.target.closest('[data-mx-opt]');
      if (opt && !opt.disabled) reveal(opt.closest('li'), +opt.getAttribute('data-mx-opt'));
      if (e.target.closest('[data-mx-reveal]')) reveal(e.target.closest('li'), null);
      var sub = e.target.closest('.mx-sub');
      if (sub) sub.classList.toggle('is-open');
      var hb = e.target.closest('[data-mx-hint]');
      if (hb) hint(hb.closest('.mx-try'));
      var c = e.target.closest('[data-mx-check]');
      if (c) check(c.closest('.mx-try'));
      var pick = e.target.closest('[data-mx-pick]');
      if (pick && !pick.closest('.mx-try').classList.contains('is-done')) check(pick.closest('.mx-try'), +pick.getAttribute('data-mx-pick'));
      var fx = e.target.closest('[data-mx-fix]');
      if (fx && e.target.closest('[data-mx-cover]')) cover(+fx.getAttribute('data-mx-fix'));
      if (fx && e.target.closest('[data-mx-uncover]')) uncover(+fx.getAttribute('data-mx-fix'));
      var go = e.target.closest('[data-mx-fixgo]');
      if (go) {
        var d = document.querySelector('.mx-donecard');
        if (d) d.remove();
        window.ExamHyperFocus.start('question-maths-' + go.getAttribute('data-mx-fixgo'));
      }
      if (e.target.closest('[data-mx-again]')) {
        var dc = document.querySelector('.mx-donecard');
        if (dc) dc.remove();
        window.ExamHyperFocus.start('question-maths-0');
      }
    });
    // Typing an answer: Enter checks it, and no key reaches the guide's own shortcuts. Escape closes the full-screen pen.
    document.addEventListener('keydown', function (e) {
      var open = e.key === 'Escape' && document.querySelector('.hf-guide .mx-pad.is-open');
      if (open) { e.preventDefault(); e.stopPropagation(); closePad(open); return; }
      var input = e.target.closest && e.target.closest('.mx-try__in');
      if (!input) return;
      e.stopPropagation();
      if (e.key === 'Enter') { e.preventDefault(); check(input.closest('.mx-try')); }
    }, true);
  }
  window.MathsDesk = { show: show };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
