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
  var V = 'maths-13';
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

  // The answer box for one part: what the student types (or the options to pick), then right or not.
  // redo: the same box again, under the end card, once the working is covered (cover). again: the part was wrong and
  // isn't fixed yet, so its box, fresh with the working out of sight, is the go that fixes it.
  function tryHtml(p, k, redo) {
    var a = p.answer || { type: 'none' }, again = !redo && needsFix(k);
    if (a.type === 'none') return '';
    var body = a.type === 'choice'
      ? '<div class="mx-try__choices">' + a.options.map(function (o, i) { return '<button type="button" class="mx-btn" data-mx-pick="' + i + '">' + esc(o) + '</button>'; }).join('') + '</div>'
      : '<div class="mx-try__row"><input class="mx-try__in" type="text" inputmode="text" autocomplete="off" spellcheck="false" aria-label="Your answer" placeholder="' +
        esc({ expr: 'e.g. 6x − 4', point: 'e.g. (2, −5)', equation: 'e.g. y = 2x + 1', numbers: 'e.g. 1, 3' }[a.type] || 'Your answer') + '"><button type="button" class="mx-btn mx-btn--go" data-mx-check>Check</button></div>';
    var lead = redo ? '<b>Your turn.</b> Work it out on paper from the start, then type your answer.'
      : again ? '<b>Do it yourself now.</b> You got this wrong before. Work it out, then type your answer.'
      : '<b>Have a go.</b> ' + (a.type === 'choice' ? 'Pick one.' : 'Type your answer.');
    return '<div class="mx-try' + (redo ? ' mx-redo' : '') + '"' + (redo ? ' data-mx-redo="' : ' data-hf-still data-hf-stage="Have a go" data-mx-try="') + k + '"' + (again ? ' data-mx-again-go' : '') + '><p class="mx-try__lead">' + lead + (redo || !hintsOf(p).length ? '' : ' <button type="button" class="mx-hintbtn" data-mx-hint>Hint</button>') + '</p><div class="mx-hints" hidden></div>' + body +
      '<p class="mx-try__say" hidden></p></div>';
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
    if (p.idea) list.push({ say: '**' + p.idea.title + '.** ' + p.idea.text, math: [], vis: p.idea.vis, idea: true });
    return list.concat(p.steps || []);
  }
  function sayHtml(s) {
    // **bold** for the idea's name; $...$ maths inline.
    return R().inline(String(s || '').replace(/\*\*([^*]+)\*\*/g, '\u0001$1\u0002')).replace(/\u0001/g, '<b>').replace(/\u0002/g, '</b>');
  }
  function guideSteps(ch, q) {
    var parts = q.parts || [];
    return parts.map(function (p, k) {
      var list = stepsOf(p), n = list.length, a = p.answer || {};
      var steps = '<ul class="hf-bullets hf-bullets--steps mx-steps">' + list.map(function (s, i) {
        var math = /\$/.test(s.say || '');
        return '<li data-mx-step="' + i + '"' + (i ? ' data-hf-gate="' + pageName(list, i) + '"' : ' class="is-now"') + (math ? ' data-hf-still' : '') + '><span class="hf-bullet-dot"></span><span>' +
          (s.idea ? '' : '<b class="mx-n">' + (i + 1 - (list[0] && list[0].idea ? 1 : 0)) + '</b>') + sayHtml(s.say) + '</span></li>';
      }).join('') + '</ul>';
      var ans = a.show || (a.type === 'choice' ? a.options[a.value] : a.value != null ? String(a.value) : '');
      var end = '<div class="mx-end" data-hf-still data-hf-gate="The answer" data-hf-stage="The answer" data-mx-end="' + k + '">' +
        (p.marks ? '<span class="mx-end__marks">' + p.marks + ' marks</span>' : '') +
        '<p class="mx-end__ans">' + (ans ? 'Answer: ' + R().inline(ans) : 'Model answer') + '</p>' +
        (p.scheme ? '<p class="mx-end__scheme"><b>The marks go for:</b> ' + R().inline(p.scheme) + '</p>' : '') +
        (p.tip ? '<p class="mx-end__tip"><b>Tip:</b> ' + R().inline(p.tip) + '</p>' : '') + '<div class="mx-fix" data-mx-fix="' + k + '" hidden></div></div>';
      var step = {
        id: 'question-maths-' + k, target: 'question-maths', focus: current.P.parts && current.P.parts[k] ? 'question-maths-p' + k : null,
        // Built again each time the part opens: a part still to fix gets its answer box as "do it yourself now".
        enter: function () { part(k); current.at = k; current.ended[k] = current.nudged[k] = false; this.visual = visual(); keepRefs(k); },
        motion: '.geography-page-shell', kicker: '', title: q.topic || 'Question ' + q.q, summary: 'Part ' + p.l, label: 'Part ' + p.l, summaryStill: true, spotlight: true, voice: [], prose: '', points: [],
        visual: ''
      };
      // What you have to do, in one plain line (the question itself is on the paper beside it, lit up); a part
      // without its short line shows the question as printed.
      function visual() {
        return (p.ask ? '<div class="mx-q mx-q--ask" data-hf-still>' + R().inline(p.ask) + (p.marks ? ' <span class="mx-q__marks">' + p.marks + ' marks</span>' : '') + '</div>'
          : '<div class="mx-q" data-hf-still>' + R().inline(p.q) + (p.marks ? ' <b>(' + p.marks + ')</b>' : '') + '</div>') + tryHtml(p, k) +
          (n ? '<div class="mx-stage" data-hf-still data-hf-gate="' + pageName(list, 0) + '" data-hf-stage="How to do it" data-mx-stage="' + k + '"><div class="mx-pace">' + list.map(function (s, i) {
            return '<span class="mx-pace__seg' + (i ? '' : ' is-now') + '" data-mx-seg="' + i + '"></span>';
          }).join('') + '</div><div class="mx-visbox"></div><div class="mx-boardhost"></div></div>' + steps : '') + end;
      }
      step.visual = visual();
      if (k === parts.length - 1) step.finish = function (rect, exit) { exit(); done(); };
      return step;
    });
  }
  // A page of a part's card opens (hyper-focus.js 'hf-page'): the board shows that step.
  function stageFor(node) { var v = node.closest('.hf-guide__visual'); return v && v.querySelector('.mx-stage'); }
  function showStep(stage, i) {
    if (!current || !stage) return;
    var k = +stage.getAttribute('data-mx-stage'), p = current.q.parts[k], list = stepsOf(p), s = list[i];
    if (!s) return;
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
    stage.querySelectorAll('[data-mx-seg]').forEach(function (g) {
      var j = +g.getAttribute('data-mx-seg');
      g.classList.toggle('is-now', j === i);
      g.classList.toggle('is-done', j < i);
    });
    var card = stage.closest('.hf-guide__visual');
    card.querySelectorAll('.mx-steps > li').forEach(function (li) { li.classList.toggle('is-now', +li.getAttribute('data-mx-step') === i); });
    var content = card.closest('.hf-guide__content');
    if (content && i === 0) content.scrollTop = 0;
  }
  function check(box, pick) {
    var redo = box.hasAttribute('data-mx-redo'), k = +box.getAttribute(redo ? 'data-mx-redo' : 'data-mx-try'), p = current.q.parts[k], a = p.answer, say = box.querySelector('.mx-try__say');
    var input = box.querySelector('.mx-try__in'), res = R().check(a, pick != null ? pick : input && input.value);
    if (res.error) { say.hidden = false; say.innerHTML = esc(res.error); return; }
    if (res.ok == null) return;
    if (redo) { redone(box, k, res); return; }
    // Wrong: the part waits to be fixed. Right in a fresh box while it waits (you came back to it): that's the fix.
    var fixedNow = res.ok && box.hasAttribute('data-mx-again-go') && needsFix(k);
    if (!res.ok && a.type !== 'choice') current.short[k] = true;
    if (fixedNow) current.fixed[k] = true;
    save(current.ch, current.qid, k, res.ok, current.q.parts.length);
    remember(current.qid, p.l, k, res.ok);
    box.classList.add('is-done');
    box.classList.toggle('is-right', !!res.ok);
    if (a.type === 'choice') box.querySelectorAll('[data-mx-pick]').forEach(function (b) {
      var i = +b.getAttribute('data-mx-pick');
      b.classList.toggle('is-right', i === a.value);
      b.classList.toggle('is-wrong', i === pick && i !== a.value);
    });
    say.hidden = false;
    say.innerHTML = res.ok ? '<b class="is-right">' + (box._hints ? 'Right, with a hint!' : 'Right!') + '</b> ' + (res.show ? R().inline(res.show) + '. ' : '') + (fixedNow ? '<b class="is-right">✓ Fixed: you did it yourself.</b> ' : '') + 'Press Next to see the method the examiner wants.'
      : '<b class="is-wrong">Not quite.</b> ' + esc(res.note || '') + ' Press Next and follow it step by step.';
    if (window.ExamHyperFocus && window.ExamHyperFocus.follow) window.ExamHyperFocus.follow(say);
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
    return Boolean(a && a.type !== 'none' && a.type !== 'choice' && current.short[k] && !current.fixed[k]);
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
    var content = card.closest('.hf-guide__content');
    if (content) content.scrollTop = 0;
    var first = box.querySelector('input, textarea');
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
    say.innerHTML = '<b class="is-wrong">Not yet.</b> ' + esc(res.note || '') + ' Look at the working again, or try once more.' +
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
    document.title = 'Maths ' + q.year + ' Paper ' + q.paper + ' Q' + q.q + ' | Leaving Cert revision';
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
      '<span class="bio-deskbar__where">' + (q ? q.year + ' P' + q.paper + ' Q' + q.q + ' · ' : '') + (at + 1) + ' of ' + list.length + '</span>' +
      (prev ? '<a class="bio-deskbar__btn" href="#maths/' + ch + '/' + encodeURIComponent(prev.id) + '" aria-label="Previous question">‹</a>' : '') +
      (next ? '<a class="bio-deskbar__btn" href="#maths/' + ch + '/' + encodeURIComponent(next.id) + '" aria-label="Next question">›</a>' : '') +
      '<button type="button" class="bio-deskbar__write" data-mx-again>Explain it</button>';
    document.body.appendChild(b);
  }

  function route() {
    var r = parse();
    if (!r) { if (started) location.reload(); return; }
    started = true;
    loadChapter(r.ch).then(whenDeskReady).then(function () { show(r.ch, r.qid); });
  }
  function init() {
    route();
    window.addEventListener('hashchange', route);
    document.addEventListener('hf-exit', rest);
    document.addEventListener('hf-page', function (e) {
      if (!current) return;
      var t = e.target;
      // Showing the method: the answer box has done its job, so the question stays in view above the working.
      if (t.hasAttribute && t.hasAttribute('data-mx-stage')) { var vis = t.closest('.hf-guide__visual'), box = vis && vis.querySelector('.mx-try'); if (box) box.classList.add('is-put-away'); showStep(t, 0); }
      else if (t.hasAttribute && t.hasAttribute('data-mx-step')) showStep(stageFor(t), +t.getAttribute('data-mx-step'));
      else if (t.hasAttribute && t.hasAttribute('data-mx-end')) {
        var st = stageFor(t), k = +t.getAttribute('data-mx-end');
        if (st) st.querySelectorAll('[data-mx-seg]').forEach(function (g) { g.classList.remove('is-now'); g.classList.add('is-done'); });
        current.ended[k] = true;
        fixPanel(k);
      }
    });
    // Next pressed (or the right arrow) on a part still to fix: the fix first, once.
    document.addEventListener('click', function (e) {
      if (current && e.target.closest('.hf-guide [data-hf-next]') && hold()) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
    document.addEventListener('keydown', function (e) {
      if (current && e.key === 'ArrowRight' && !/INPUT|TEXTAREA/.test(e.target.tagName) && !e.altKey && !e.ctrlKey && !e.metaKey && hold()) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
    document.addEventListener('click', function (e) {
      if (!current) return;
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
    // Typing an answer: Enter checks it, and no key reaches the guide's own shortcuts.
    document.addEventListener('keydown', function (e) {
      var input = e.target.closest && e.target.closest('.mx-try__in');
      if (!input) return;
      e.stopPropagation();
      if (e.key === 'Enter') { e.preventDefault(); check(input.closest('.mx-try')); }
    }, true);
  }
  window.MathsDesk = { show: show };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
