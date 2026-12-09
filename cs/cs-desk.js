// The desk for Computer Science (Higher Level, chapters 6 and 7). Loaded by the desk page (Geography Questions.dc.html):
// for a link like "#cs/6/2024-Q8" it puts that question's real SEC paper page on the desk and the guide (hyper-focus.js)
// goes through it part by part, as the Maths desk does (maths/maths-desk.js, which this is built from). Each part: a
// short line of what to do, "Have a go" (type the answer: one value, an explanation, one per printed prompt, or the
// table's blank cells; cs/cs-mark.js marks it the way the scheme does and shows the points earned), then "Show me how":
// a scene (maths/maths-scenes.js and cs/cs-scenes.js: bits, logic gates, the CPU and its buses, a network, a flowchart,
// an array being sorted...), lines of working or code, and a sentence per step. It ends on a model answer, what the
// marks go for and a tip. Results save per part in cs-q-<chapter>-<id>. A part you didn't get full marks on ends with
// "cover it and do it yourself" before you move on (maths/maths-desk.js fixPanel, which this follows).
(function () {
  'use strict';
  var PAGE = 'computer-science.html';
  var V = 'cs-all-15';
  var loaded = {}, current = null, started = false;
  var R = function () { return window.MathsRender; };

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function parse() {
    var m = /^#cs\/(\d+)\/(.+)$/.exec(location.hash);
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
    css('cs/cs-desk.css');
    css('cs/cs-scenes.css');
    return ['lib/katex/katex.min.js', 'maths/maths-render.js', 'maths/maths-scenes.js', 'cs/cs-scenes.js', 'cs/cs-mark.js', 'cs/papers.js', 'cs/q' + ch + '.js']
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
  function key(ch, qid) { return 'cs-q-' + ch + '-' + qid; }
  function load(ch, qid) { try { return JSON.parse(localStorage.getItem(key(ch, qid))) || { parts: {} }; } catch (e) { return { parts: {} }; } }
  function save(ch, qid, k, ok, total, got, max) {
    var s = load(ch, qid), p = s.parts[k] || {};
    if (p.first == null) { p.first = ok; p.firstGot = got; }
    p.best = p.best || ok;
    if (got != null) { p.got = Math.max(p.got || 0, got); p.max = max; }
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
  var MEMORY = 'cs-drill';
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
    var P = window.CsPapers || {}, Q = (window.CsQuestions || {})[ch];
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
  function rest() {
    unpaper();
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

  // ---------- typing into the table on the paper ----------
  // The user's list "for ALL questions": "make tables interactive: fill in the actual table". A table part whose
  // blank cells were found on its page (CsPapers parts[k].cells, from tools/cs/table_cells.py) gets a typing box over
  // each printed blank, inside the part's spotlight (the veils leave it open to clicks). They and the card's cells are
  // one answer: what's typed in either shows in the other, and Check marks both (right green, wrong red with why).
  // The card's copy of the table folds away (a button opens it), so on a phone the card has room for Check and the
  // feedback. A box's letters are 16px scaled to the cell, so a phone doesn't zoom in when one is tapped.
  function onPaper(k) {
    var v = current && current.P.parts && current.P.parts[k], p = current && current.q.parts[k];
    return Boolean(v && v.cells && v.cells.length && p && p.answer && p.answer.type === 'table');
  }
  // The walkthrough makes the whole paper inert (its card is a modal), so the boxes can't be on it: an empty slot
  // marks each blank on the paper, and its box sits in a layer over the page that follows the slot every frame
  // (through the camera's moves and zoom), between the veils and the card, and out of the way under the card.
  function paperCells(k) {
    unpaper();
    var host = document.querySelector('.geography-focus-target:not(.geography-focus-target--3b)');
    if (!onPaper(k) || !host) return;
    var cells = current.P.parts[k].cells, layer = el('div', 'cs-player');
    layer.setAttribute('data-cs-player', k);
    cells.forEach(function (b, i) {
      var s = el('div', 'cs-pslot');
      place(s, b);
      s.setAttribute('data-cs-pslot', i);
      host.parentNode.appendChild(s);
      var w = el('div', 'cs-pcell');
      w.innerHTML = '<input type="text" placeholder=" " autocomplete="off" autocapitalize="off" spellcheck="false" data-cs-pcell="' + i + '" aria-label="Blank cell ' + (i + 1) + ' of ' + cells.length + ' in the table on the paper">';
      layer.appendChild(w);
    });
    document.body.appendChild(layer);
    (function follow() {
      if (!layer.isConnected) return;
      var guide = document.querySelector('.hf-guide'), g = guide && guide.getBoundingClientRect(), pg = document.querySelector('.geography-page-image');
      // no bigger than the paper's own print (its body text is about 2% of the page's width)
      var most = pg ? pg.getBoundingClientRect().width * 0.024 : 99;
      layer.querySelectorAll('.cs-pcell').forEach(function (w, i) {
        var slot = document.querySelector('[data-cs-pslot="' + i + '"]'), r = slot && slot.getBoundingClientRect();
        if (!r || !r.width) { w.style.visibility = 'hidden'; return; }
        var key = [r.left, r.top, r.width, r.height].map(function (v) { return Math.round(v * 2) / 2; }).join(',');
        var under = g && g.width && r.bottom > g.top + 2 && r.top < g.bottom && r.right > g.left && r.left < g.right;
        w.style.visibility = under || document.body.classList.contains('hf-camera-moving') ? 'hidden' : '';
        if (w._at === key) return;
        w._at = key;
        var sc = Math.max(0.2, Math.min(r.height * 0.5, r.width * 0.5, most) / 16), inp = w.firstChild;
        w.style.cssText += ';left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px';
        inp.style.width = (r.width / sc) + 'px';
        inp.style.height = (r.height / sc) + 'px';
        inp.style.transform = 'scale(' + sc + ')';
      });
      (window.requestAnimationFrame || setTimeout)(follow, 16);
    })();
  }
  function unpaper() {
    document.querySelectorAll('.cs-player, .cs-pslot').forEach(function (n) { n.remove(); });
  }
  // What the part leans on that is printed outside its box (CsPapers parts[k].refs, from tools/cs/figures.py: the
  // figures it names, code from earlier in its group): desk-refs.js keeps it lit where it is, or puts a copy in the
  // dark beside the spotlight, or in the card on a phone.
  function keepRefs(k) {
    var v = current && current.P.parts && current.P.parts[k], host = document.querySelector('.geography-focus-target:not(.geography-focus-target--3b)');
    if (window.DeskRefs) window.DeskRefs.show(v && v.refs, v && v.img, host && host.parentNode, V);
  }
  // The card box the paper feeds: the do-it-again box while it's open, else the "Have a go" box.
  function cellBox(k) {
    var r = document.querySelector('.hf-guide [data-mx-redo="' + k + '"]');
    return r && r.offsetParent ? r : document.querySelector('.hf-guide [data-mx-try="' + k + '"]');
  }
  function paperMark(i, ok, why) {
    var c = document.querySelector('[data-cs-pcell="' + i + '"]');
    if (!c) return;
    c.parentNode.classList.remove('is-right', 'is-wrong');
    if (ok != null) c.parentNode.classList.add(ok ? 'is-right' : 'is-wrong');
    if (why) { c.parentNode.setAttribute('data-cs-why', why); c.title = why; } else { c.parentNode.removeAttribute('data-cs-why'); c.removeAttribute('title'); }
  }
  function paperClear() {
    document.querySelectorAll('[data-cs-pcell]').forEach(function (c) { c.value = ''; paperMark(+c.getAttribute('data-cs-pcell'), null, ''); });
  }

  // The answer box for one part: one value, an explanation, one box per printed prompt, a table's blank cells, or
  // options to pick; then the marks it gets and the scheme's points it made.
  function field(a, attrs, label) {
    if (a.type === 'code') return '<textarea class="mx-try__in cs-try__long cs-try__code" rows="6" spellcheck="false" autocapitalize="off" autocomplete="off" data-cs-code' + attrs +
      ' aria-label="' + esc(label || 'Your code') + '" placeholder="Write your code"></textarea>';
    var long = a.type === 'keys';
    return (long ? '<textarea class="mx-try__in cs-try__long" rows="3"' : '<input class="mx-try__in" type="text" autocomplete="off" spellcheck="false"') + attrs +
      ' aria-label="' + esc(label || 'Your answer') + '" placeholder="' + esc(long ? 'Write your answer' : a.type === 'number' ? 'e.g. 4096' : 'Your answer') + '"' + (long ? '></textarea>' : '>');
  }
  // Code with its lines numbered, the lit ones glowing (a step's code, a program, a full-marks answer in code).
  function codeHtml(code, hl, cls) {
    var hlL = (hl || []).map(Number);
    return '<pre class="cs-code' + (cls ? ' ' + cls : '') + '">' + String(code).replace(/\s+$/, '').split('\n').map(function (ln, j) {
      return '<span class="cs-code__ln' + (hlL.indexOf(j + 1) >= 0 ? ' is-hl' : '') + '"><i>' + (j + 1) + '</i>' + esc(ln) + '</span>';
    }).join('') + '</pre>';
  }
  // The program a part works on (Section C, and questions printed as a numbered listing): the part that brings it in
  // shows it open; the parts after it keep it, folded away.
  function programOf(parts, k) {
    for (var i = k; i >= 0; i--) if (parts[i] && parts[i].program) return { code: parts[i].program, fresh: i === k };
    return null;
  }
  function programHtml(parts, k) {
    var pr = programOf(parts, k);
    if (!pr) return '';
    var n = String(pr.code).replace(/\s+$/, '').split('\n').length;
    return '<details class="cs-prog" data-hf-still' + (pr.fresh ? ' open' : '') + '><summary>The program <span>' + n + ' lines</span></summary>' + codeHtml(pr.code) + '</details>';
  }
  // redo: the same box again, under the end card, once the working is covered (cover). again: the part was short and
  // isn't fixed yet, so its box, fresh with the working out of sight, is the go that fixes it.
  function tryHtml(p, k, redo) {
    var a = p.answer || { type: 'none' }, body, again = !redo && needsFix(k);
    if (a.type === 'none') return '';
    if (a.type === 'choice') body = '<div class="mx-try__choices">' + a.options.map(function (o, i) { return '<button type="button" class="mx-btn" data-mx-pick="' + i + '">' + esc(o) + '</button>'; }).join('') + '</div>';
    else if (a.type === 'fields') body = '<div class="cs-fields">' + (a.fields || []).map(function (f, i) {
      return '<label class="cs-field"><span class="cs-field__label">' + esc(f.label) + '</span>' + field(f.answer || {}, ' data-cs-field="' + i + '"', f.label) + '<span class="cs-field__mark" data-cs-fmark="' + i + '"></span><span class="cs-field__why" data-cs-fwhy="' + i + '" hidden></span></label>';
    }).join('') + '</div><div class="mx-try__row"><button type="button" class="mx-btn mx-btn--go" data-mx-check>Check</button></div>';
    else if (a.type === 'table') {
      var blanks = {}; (a.blank || []).forEach(function (rc, i) { blanks[rc[0] + ',' + rc[1]] = i; });
      var folded = onPaper(k);
      body = (folded ? '<p class="cs-onpaper">The table is on the paper above: tap a blank cell there and type. <button type="button" class="mx-hintbtn" data-cs-tabletoggle aria-expanded="false">Type here instead</button></p>' : '') +
        '<div class="cs-tablebox"' + (folded ? ' hidden' : '') + '><table class="cs-table">' + (a.head ? '<thead><tr>' + a.head.map(function (h) { return '<th>' + R().inline(h) + '</th>'; }).join('') + '</tr></thead>' : '') + '<tbody>' +
        (a.rows || []).map(function (r, ri) { return '<tr>' + r.map(function (c, ci) { var b = blanks[ri + ',' + ci]; return b == null ? '<td>' + R().inline(String(c)) + '</td>' : '<td class="is-blank"><input class="cs-cell" type="text" autocomplete="off" spellcheck="false" data-cs-cell="' + b + '" aria-label="Row ' + (ri + 1) + ', column ' + (ci + 1) + '"></td>'; }).join('') + '</tr>'; }).join('') +
        '</tbody></table></div><div class="mx-try__row"><button type="button" class="mx-btn mx-btn--go" data-mx-check>Check</button></div>';
    } else if (a.type === 'circuit') body = circHtml(a);
    else if (a.type === 'keys' || a.type === 'code') body = '<div class="cs-long">' + field(a, '', a.type === 'code' ? 'Your code' : 'Your answer') + '</div><div class="mx-try__row"><button type="button" class="mx-btn mx-btn--go" data-mx-check>Check</button></div>';
    else body = '<div class="mx-try__row">' + field(a, '', 'Your answer') + '<button type="button" class="mx-btn mx-btn--go" data-mx-check>Check</button></div>';
    var lead = a.type === 'circuit' ? 'Build the circuit: add gates, then pick what goes into each one.' : a.type === 'choice' ? 'Pick one.' : a.type === 'table' ? (onPaper(k) ? 'Fill in the table.' : 'Fill in the blank cells.') : a.type === 'fields' ? 'Fill in each box.' : a.type === 'keys' ? 'Write it as you would in the exam.' :
      a.type === 'code' ? 'Write the code you would add or change.' : 'Type your answer.';
    lead = redo ? '<b>Your turn.</b> ' + (a.type === 'keys' ? 'Write the whole answer again from memory.' : a.type === 'code' ? 'Write the code again from memory.' : a.type === 'circuit' ? 'Build the circuit again from memory.' : 'Work it out from the start. ' + lead)
      : again ? '<b>Do it yourself now.</b> You didn\'t get full marks before. ' + lead : '<b>Have a go.</b> ' + lead;
    return '<div class="mx-try' + (redo ? ' mx-redo' : '') + '"' + (redo ? ' data-mx-redo="' : ' data-hf-still data-hf-stage="Have a go" data-mx-try="') + k + '"' + (again ? ' data-mx-again-go' : '') + '><p class="mx-try__lead">' + lead + (redo || !hintsOf(p).length ? '' : ' <button type="button" class="mx-hintbtn" data-mx-hint>Hint</button>') + '</p><div class="mx-hints" hidden></div>' + body +
      '<div class="cs-points" hidden></div><p class="mx-try__say" hidden></p></div>';
  }
  // ---------- the circuit builder (answer type 'circuit') ----------
  // A part that asks you to draw a logic circuit (the user: "i cant draw or put parts together"): add gates, pick what
  // goes into each one and which gate gives each output. The circuit draws itself as you build it (the same picture
  // as the walkthrough, each gate numbered), and switching the inputs lights what it gives. A part that starts from a
  // half-drawn circuit (the sample paper's half adder) starts with its gates (answer.start). Check marks it by what it
  // does (CsMark 'circuit'). The state lives on the builder's element; a box built again starts again.
  var CIRC_TYPES = ['AND', 'OR', 'NOT', 'NAND', 'NOR', 'XOR'];
  function arr(x) { return x == null ? [] : Array.isArray(x) ? x : [x]; }
  function circHtml(a) {
    var add = (a.palette || ['AND', 'OR', 'NOT']).map(function (t) { return '<button type="button" class="mx-btn cs-circ__add" data-circ-add="' + esc(t) + '">+ ' + esc(t) + '</button>'; }).join('');
    return '<div class="cs-circ" data-cs-circ><div class="cs-circ__pic"></div><div class="cs-circ__test"></div><ol class="cs-circ__gates"></ol>' +
      '<div class="cs-circ__adds"><span class="cs-circ__hint">Add a gate:</span>' + add + '</div><div class="cs-circ__outs"></div></div>' +
      '<div class="mx-try__row"><button type="button" class="mx-btn mx-btn--go" data-mx-check>Check</button></div>';
  }
  function circPart(c) {
    var t = c.closest('.mx-try'), k = t ? t.getAttribute('data-mx-try') || t.getAttribute('data-mx-redo') : null;
    return current && k != null ? current.q.parts[+k] : null;
  }
  function circSetup(c) {
    var p = circPart(c);
    if (!p || !p.answer) return;
    var a = p.answer, s = a.start || {};
    c._st = { gates: arr(s.gates).map(function (g) { return { id: String(g.id), type: g.type, in: arr(g.in).map(function (x) { return x || ''; }) }; }),
      out: arr(a.outName).map(function (nm, j) { return arr(s.out)[j] || ''; }), vals: {}, seen: {}, seq: 0 };
    // One output, not given: it follows the last gate added till you pick it yourself.
    c._st.auto = c._st.out.length === 1 && !c._st.out[0];
    arr(a.inputs).forEach(function (x) { c._st.vals[x] = 0; });
    c.setAttribute('data-circ-ready', '');
    circDraw(c);
  }
  function circDraw(c) {
    var p = circPart(c);
    if (!p || !c._st) return;
    var a = p.answer, st = c._st, ins = arr(a.inputs), names = arr(a.outName), ids = st.gates.map(function (g) { return g.id; });
    function name(id) { var i = ids.indexOf(id); return ins.indexOf(id) >= 0 ? id : i < 0 ? '' : 'gate ' + (i + 1) + ' (' + st.gates[i].type + ')'; }
    function pick(attr, list, val, label, empty) {
      return '<select ' + attr + ' aria-label="' + esc(label) + '"' + (val ? '' : ' class="is-empty"') + '><option value="">' + esc(empty) + '</option>' +
        list.map(function (o) { return '<option value="' + esc(o) + '"' + (o === val ? ' selected' : '') + '>' + esc(name(o)) + '</option>'; }).join('') + '</select>';
    }
    c.querySelector('.cs-circ__gates').innerHTML = st.gates.map(function (g, i) {
      var from = ins.concat(ids.slice(0, i));
      return '<li class="cs-circ__gate"><span class="cs-circ__n">' + (i + 1) + '</span>' +
        '<select data-circ-type="' + i + '" aria-label="Gate ' + (i + 1) + ': which gate">' + CIRC_TYPES.map(function (t) { return '<option' + (t === g.type ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select>' +
        '<span class="cs-circ__word">takes</span>' +
        g.in.map(function (x, j) { return pick('data-circ-in="' + i + ',' + j + '"', from, x, 'Gate ' + (i + 1) + ', input ' + (j + 1), 'pick…'); }).join('<span class="cs-circ__word">and</span>') +
        '<button type="button" class="cs-circ__del" data-circ-del="' + i + '" aria-label="Remove gate ' + (i + 1) + '">✕</button></li>';
    }).join('') || '<li class="cs-circ__none">No gates yet: add one below.</li>';
    c.querySelector('.cs-circ__outs').innerHTML = names.map(function (nm, j) {
      return '<label class="cs-circ__out"><span><b>' + esc(nm) + '</b> comes from</span>' + pick('data-circ-out="' + j + '"', ids, st.out[j], nm + ' comes from', 'pick a gate…') + '</label>';
    }).join('');
    c.querySelector('.cs-circ__test').innerHTML = '<span class="cs-circ__hint">Test it, tap to switch:</span>' + ins.map(function (x) {
      return '<button type="button" class="cs-circ__bit' + (st.vals[x] ? ' is-on' : '') + '" data-circ-flip="' + esc(x) + '" aria-pressed="' + (st.vals[x] ? 'true' : 'false') + '">' + esc(x) + ' = ' + st.vals[x] + '</button>';
    }).join('');
    // The picture: the gates wired up so far (each numbered as in the list), and the outputs picked.
    var ok = {}, pg = [], po = [], pn = [];
    ins.forEach(function (x) { ok[x] = 1; });
    st.gates.forEach(function (g, i) { if (g.in.every(function (x) { return x && ok[x]; })) { ok[g.id] = 1; pg.push({ id: g.id, type: g.type, in: g.in.slice(), n: i + 1 }); } });
    st.out.forEach(function (o, j) { if (o && ok[o] && ins.indexOf(o) < 0) { po.push(o); pn.push(names[j]); } });
    var pic = c.querySelector('.cs-circ__pic');
    pic.innerHTML = '';
    c.querySelector('.cs-circ__test').hidden = !pg.length;  // nothing to test till a gate is wired
    if (!pg.length) { pic.innerHTML = '<p class="cs-circ__empty">Your circuit draws itself here as you build it.</p>'; return; }
    var vals = {};
    ins.forEach(function (x) { vals[x] = st.vals[x]; });
    var v = R().vis({ t: 'gates', inputs: vals, gates: pg, out: po, outName: pn }, st.seen);
    if (v) { pic.appendChild(v); if (v.play) v.play(); st.seen = v.keys || {}; }
  }
  function circInput(box) {
    var c = box.querySelector('[data-cs-circ]'), st = c && c._st;
    return st ? { gates: st.gates.map(function (g) { return { id: g.id, type: g.type, in: g.in.slice() }; }), out: st.out.slice() } : null;
  }
  function circEdit(e) {
    var c = e.target.closest && e.target.closest('.hf-guide [data-cs-circ]');
    if (!c || !c._st) return;
    var st = c._st, b = e.target, last = function () { if (st.auto) st.out[0] = st.gates.length ? st.gates[st.gates.length - 1].id : ''; };
    if (e.type === 'click') {
      if ((b = e.target.closest('[data-circ-add]'))) {
        var t = b.getAttribute('data-circ-add');
        st.gates.push({ id: 'u' + (++st.seq), type: t, in: t === 'NOT' ? [''] : ['', ''] });
        last();
      } else if ((b = e.target.closest('[data-circ-del]'))) {
        var gone = st.gates.splice(+b.getAttribute('data-circ-del'), 1)[0].id;
        st.gates.forEach(function (g) { g.in = g.in.map(function (x) { return x === gone ? '' : x; }); });
        st.out = st.out.map(function (o) { return o === gone ? '' : o; });
        last();
      } else if ((b = e.target.closest('[data-circ-flip]'))) {
        var x = b.getAttribute('data-circ-flip');
        st.vals[x] = st.vals[x] ? 0 : 1;
      } else return;
    } else {
      var v = b.value;
      if (b.hasAttribute('data-circ-type')) { var g = st.gates[+b.getAttribute('data-circ-type')]; g.type = v; g.in = v === 'NOT' ? [g.in[0] || ''] : [g.in[0] || '', g.in[1] || '']; }
      else if (b.hasAttribute('data-circ-in')) { var ij = b.getAttribute('data-circ-in').split(','); st.gates[+ij[0]].in[+ij[1]] = v; }
      else if (b.hasAttribute('data-circ-out')) { st.out[+b.getAttribute('data-circ-out')] = v; st.auto = false; }
      else return;
    }
    circDraw(c);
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
    if (out.length < 2) { var w = marksWant(p); if (w) out.push('<b>What the marks want:</b> ' + w); }
    return out;
  }
  // A first step that already gives part of the answer isn't a hint: it would earn marks if typed in as the answer
  // (cs-mark.js), or it names a value the answer is.
  function leaks(p, s) {
    var a = p.answer || {}, M = window.CsMark, flat = String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ');
    function has(v) { v = String(v == null ? '' : v).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); return v && (' ' + flat + ' ').indexOf(' ' + v + ' ') >= 0; }
    try {
      if (a.type === 'keys' || a.type === 'code') return M.check(a, s).got > 0;
      if (a.type === 'fields') return (a.fields || []).some(function (f) { var x = f.answer || {}; return x.type === 'keys' || x.type === 'code' ? M.check(x, s).got > 0 : has(x.value) || (x.accept || []).some(has); });
      if (a.type === 'table') return (a.blank || []).some(function (rc) { return has(a.rows[rc[0]][rc[1]]); });
      if (a.type === 'choice') return has(a.options[a.value]);
      if (a.type === 'text' || a.type === 'number') return has(a.value) || (a.accept || []).some(has);
    } catch (e) { return true; }
    return false;
  }
  // What the scheme gives the marks for, without saying what the points are: how many, and for a comparison, that
  // each one is said about the right thing.
  function marksWant(p) {
    var a = p.answer || {}, m = p.marks ? p.marks + ' marks for ' : '';
    function keysWant(x) { var n = x.need || (x.points || []).length; return n ? n + ' separate point' + (n > 1 ? 's' : '') : ''; }
    if (a.type === 'keys' && keysWant(a)) return m + keysWant(a) + '.' + (a.subjects ? ' Name the thing each point is about, so it is clear which one does what.' : '');
    if (a.type === 'fields' && (a.fields || []).length) return 'one answer in each of the ' + a.fields.length + ' boxes' + (p.marks ? ', ' + p.marks + ' marks in all' : '') + '. Keep each one to what its label asks.';
    if (a.type === 'code') return m + keysWant(a).replace('point', 'thing') + ' in the code. Write only the lines asked for.';
    if (a.type === 'table') return m + 'filling in the ' + (a.blank || []).length + ' blank cells. Work them out one row at a time.';
    return '';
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
      var ans = p.model || a.show || (a.type === 'choice' ? a.options[a.value] : a.value != null ? String(a.value) : '');
      // The sample paper has no marking scheme: its points follow the real schemes, and it says so.
      var schemeHead = q.official === false ? '<b>The marks would go for</b> (the sample paper has no official scheme; these follow the real ones):' : '<b>The marks go for:</b>';
      var end = '<div class="mx-end" data-hf-still data-hf-gate="The answer" data-hf-stage="The answer" data-mx-end="' + k + '">' +
        (p.marks ? '<span class="mx-end__marks">' + p.marks + ' marks</span>' : '') +
        (a.type === 'code' && ans ? '<div class="mx-end__ans cs-end__code"><span class="cs-end__label">A full-marks answer</span>' + codeHtml(ans) + '</div>'
          : '<p class="mx-end__ans">' + (ans ? '<span class="cs-end__label">A full-marks answer</span>' + R().inline(ans) : 'Model answer') + '</p>') +
        (p.scheme ? '<p class="mx-end__scheme">' + schemeHead + ' ' + R().inline(p.scheme) + '</p>' : '') +
        (p.tip ? '<p class="mx-end__tip"><b>Tip:</b> ' + R().inline(p.tip) + '</p>' : '') + '<div class="mx-fix" data-mx-fix="' + k + '" hidden></div></div>';
      var step = {
        id: 'question-maths-' + k, target: 'question-maths', focus: current.P.parts && current.P.parts[k] ? 'question-maths-p' + k : null,
        // Built again each time the part opens: a part still to fix gets its answer box as "do it yourself now".
        enter: function () { part(k); current.at = k; current.ended[k] = current.nudged[k] = false; this.visual = visual(); paperCells(k); keepRefs(k); },
        motion: '.geography-page-shell', kicker: '', title: q.topic || 'Question ' + q.q, summary: 'Part ' + p.l, label: 'Part ' + p.l, summaryStill: true, spotlight: true, voice: [], prose: '', points: [],
        visual: ''
      };
      // What you have to do, in one plain line (the question itself is on the paper beside it, lit up); a part
      // without its short line shows the question as printed.
      function visual() {
        return (p.ask ? '<div class="mx-q mx-q--ask" data-hf-still>' + R().inline(p.ask) + (p.marks ? ' <span class="mx-q__marks">' + p.marks + ' marks</span>' : '') + '</div>'
          : '<div class="mx-q" data-hf-still>' + R().inline(p.q) + (p.marks ? ' <b>(' + p.marks + ')</b>' : '') + '</div>') + programHtml(parts, k) + tryHtml(p, k) +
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
    if (s.code) {
      // Code or pseudocode the step talks about, its lines numbered; the ones it's about (codeHl) glow.
      var hlL = (s.codeHl || []).map(Number), pre = el('pre', 'cs-code');
      pre.innerHTML = String(s.code).replace(/\s+$/, '').split('\n').map(function (ln, j) { return '<span class="cs-code__ln' + (hlL.indexOf(j + 1) >= 0 ? ' is-hl' : '') + '"><i>' + (j + 1) + '</i>' + esc(ln) + '</span>'; }).join('');
      // Long lines (Section C) get smaller letters so a line fits the board (down to 60%; past that it scrolls).
      var widest = Math.max.apply(null, String(s.code).split('\n').map(function (ln) { return ln.replace(/\s+$/, '').length + 3; }));
      if (widest > 38) pre.style.fontSize = 'calc(15px * var(--hf-s, 1) * ' + Math.max(.6, 38 / widest).toFixed(3) + ')';
      stage.board.host.appendChild(pre);
      // On a narrow screen, measure: still too wide, the letters shrink to fit (not below 9px; past that it scrolls).
      (window.requestAnimationFrame || setTimeout)(function () {
        var cw = pre.clientWidth, sw = pre.scrollWidth;
        if (cw > 0 && sw > cw + 2) { var fs = parseFloat(getComputedStyle(pre).fontSize) || 15; pre.style.fontSize = Math.max(9, fs * (cw - 4) / sw).toFixed(2) + 'px'; }
      });
      if (pre.animate && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) pre.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 380, fill: 'backwards' });
    }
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
    var input;
    if (pick != null) input = pick;
    else if (a.type === 'fields') input = Array.prototype.map.call(box.querySelectorAll('[data-cs-field]'), function (n) { return n.value; });
    else if (a.type === 'table') { input = []; box.querySelectorAll('[data-cs-cell]').forEach(function (n) { input[+n.getAttribute('data-cs-cell')] = n.value; }); }
    else if (a.type === 'circuit') input = circInput(box);
    else { var inp = box.querySelector('.mx-try__in'); input = inp && inp.value; }
    var res = window.CsMark.check(a, input, p.marks);
    if (res.error) { say.hidden = false; say.innerHTML = esc(res.error); return; }
    if (res.ok == null) return;
    if (redo) { markBoxes(box, a, res); redone(box, k, res); return; }
    // Short of full marks: the part waits to be fixed. Full marks in a fresh box while it waits (you came back to
    // it): that's the fix.
    var fixedNow = res.ok && box.hasAttribute('data-mx-again-go') && needsFix(k);
    if (!res.ok && a.type !== 'choice') current.short[k] = true;
    if (fixedNow) current.fixed[k] = true;
    save(current.ch, current.qid, k, res.ok, current.q.parts.length, res.got, res.max);
    remember(current.qid, p.l, k, res.ok);
    box.classList.add('is-done');
    box.classList.toggle('is-right', !!res.ok);
    if (a.type === 'choice') box.querySelectorAll('[data-mx-pick]').forEach(function (b) {
      var i = +b.getAttribute('data-mx-pick');
      b.classList.toggle('is-right', i === a.value);
      b.classList.toggle('is-wrong', i === pick && i !== a.value);
    });
    // What the marker found: the scheme's points made (or each box, each cell).
    var pts = box.querySelector('.cs-points'), html = '';
    // Under a point it missed, what went wrong (CsMark: said about the other one, said with a "not", nearly made).
    if (a.type === 'keys' || a.type === 'code') html = (a.points || []).map(function (pt, i) { return '<li class="' + (res.points[i] ? 'is-hit' : '') + '">' + (res.points[i] ? '✓ ' : '') + R().inline(pt.text || '') + (!res.points[i] && res.why && res.why[i] ? '<span class="cs-why">' + esc(res.why[i]) + '</span>' : '') + '</li>'; }).join('');
    markBoxes(box, a, res);
    if (html) { pts.hidden = false; pts.innerHTML = '<p>The scheme\'s points' + ((a.need || 0) < (a.points || []).length ? ' (any ' + a.need + ')' : '') + ':</p><ul>' + html + '</ul>'; }
    say.hidden = false;
    var score = res.max ? ' <span class="cs-score">' + res.got + ' / ' + res.max + ' marks</span>' : '';
    say.innerHTML = res.ok ? '<b class="is-right">' + (box._hints ? 'Right, with a hint!' : 'Right!') + '</b>' + score + (res.tip ? ' ' + esc(res.tip) : '') + (fixedNow ? ' <b class="is-right">✓ Fixed: you did it yourself.</b>' : '') + ' Press Next to see why, step by step.'
      : '<b class="is-wrong">Not quite.</b>' + score + ' ' + esc(res.note || '') + ' Press Next and follow it step by step.';
    if (window.ExamHyperFocus && window.ExamHyperFocus.follow) window.ExamHyperFocus.follow(say);
  }

  // Each box or cell right or not.
  function markBoxes(box, a, res) {
    if (a.type === 'fields') (res.fields || []).forEach(function (r, i) {
      var m = box.querySelector('[data-cs-fmark="' + i + '"]');
      if (m) { m.textContent = r.ok ? '✓' : '✗'; m.className = 'cs-field__mark ' + (r.ok ? 'is-right' : 'is-wrong'); }
      // Why a box is wrong (or a tip on a right one), under it. Only the counts for a written answer, so the fix box
      // gives nothing of the scheme away.
      var w = box.querySelector('[data-cs-fwhy="' + i + '"]'), say = r.ok ? r.tip : r.note;
      if (w) { w.hidden = !say; w.textContent = say || ''; w.className = 'cs-field__why ' + (r.ok ? 'is-right' : 'is-wrong'); }
    });
    if (a.type === 'table') (res.cells || []).forEach(function (ok, i) {
      var c = box.querySelector('[data-cs-cell="' + i + '"]'), why = !ok && res.cellWhy && res.cellWhy[i];
      if (!c) return;
      c.parentNode.classList.remove('is-right', 'is-wrong');
      c.parentNode.classList.add(ok ? 'is-right' : 'is-wrong');
      if (why) { c.parentNode.setAttribute('data-cs-why', why); c.title = why; } else { c.parentNode.removeAttribute('data-cs-why'); c.removeAttribute('title'); }
      if (onPaper(current.at) && cellBox(current.at) === box) paperMark(i, ok, why);
    });
  }

  // ---------- fix it before you move on ----------
  // As on the Maths desk (maths/maths-desk.js; the user: "i dont feel confident just moving on to the next question
  // after i got it wrong"). A part short of full marks (not a pick-one) ends, under the answer, with "cover it and do it yourself": the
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
    if (onPaper(k)) paperClear();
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
    // How far off, not which points: the scheme stays covered till you ask to see it again.
    say.hidden = false;
    say.innerHTML = '<b class="is-wrong">Not yet.</b>' + (res.max ? ' <span class="cs-score">' + res.got + ' / ' + res.max + ' marks from memory</span>' : '') + ' ' + esc(res.note || '') + ' Look at the working again, or try once more.' +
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
      (next ? '<a class="mx-btn' + (left.length ? '' : ' mx-btn--go') + '" href="#cs/' + current.ch + '/' + encodeURIComponent(next.id) + '">' + (left.length ? 'Move on anyway' : 'Next question') + '</a>'
        : '<a class="mx-btn' + (left.length ? '' : ' mx-btn--go') + '" href="' + PAGE + '#ch' + current.ch + '">Back to the chapter</a>') + '</div>';
    document.body.appendChild(card);
  }
  function show(ch, qid) {
    var P = (window.CsPapers || {})[ch + '/' + qid], Q = (window.CsQuestions || {})[ch];
    var q = Q && Q.questions.filter(function (x) { return x.id === qid; })[0];
    if (!P || !q) { location.href = PAGE + '#ch' + ch; return; }
    var dc = document.querySelector('.mx-donecard');
    if (dc) dc.remove();
    var img = document.querySelector('.geography-page-image');
    current = { ch: ch, qid: qid, q: q, P: P, short: {}, fixed: {}, ended: {}, nudged: {}, at: null };
    if (window.ExamHyperFocus) window.ExamHyperFocus.exit();
    document.body.classList.add('maths-desk');
    document.title = 'Computer Science ' + (q.sample ? 'sample paper' : q.year) + ' Q' + q.q + ' | Leaving Cert revision';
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
    var Q = (window.CsQuestions || {})[ch], q = list[at];
    var b = el('div', 'bio-deskbar mx-deskbar');
    b.innerHTML = '<a class="bio-deskbar__back" href="' + PAGE + '#ch' + ch + '">' + esc(Q ? Q.title : 'Chapter ' + ch) + '</a>' +
      '<span class="bio-deskbar__where">' + (q ? (q.sample ? 'Sample' : q.year) + ' Q' + q.q + ' · ' : '') + (at + 1) + ' of ' + list.length + '</span>' +
      (prev ? '<a class="bio-deskbar__btn" href="#cs/' + ch + '/' + encodeURIComponent(prev.id) + '" aria-label="Previous question">‹</a>' : '') +
      (next ? '<a class="bio-deskbar__btn" href="#cs/' + ch + '/' + encodeURIComponent(next.id) + '" aria-label="Next question">›</a>' : '') +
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
      if (current && e.key === 'ArrowRight' && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && !e.altKey && !e.ctrlKey && !e.metaKey && hold()) { e.preventDefault(); e.stopImmediatePropagation(); }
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
    // The circuit builder: its buttons and dropdowns, and each builder set up when its box appears (a part opens, or
    // its box comes back to do again).
    document.addEventListener('click', circEdit);
    document.addEventListener('change', circEdit);
    new MutationObserver(function () {
      document.querySelectorAll('.hf-guide [data-cs-circ]:not([data-circ-ready])').forEach(circSetup);
    }).observe(document.body, { childList: true, subtree: true });
    // The table on the paper and the card's table are one answer (paperCells).
    document.addEventListener('input', function (e) {
      if (!current || !e.target.getAttribute) return;
      var i = e.target.getAttribute('data-cs-pcell'), box;
      if (i != null) {
        box = cellBox(current.at);
        var c = box && box.querySelector('[data-cs-cell="' + i + '"]');
        if (c) c.value = e.target.value;
        return;
      }
      var j = e.target.getAttribute('data-cs-cell');
      if (j != null && onPaper(current.at) && e.target.closest('.mx-try') === cellBox(current.at)) {
        var pc = document.querySelector('[data-cs-pcell="' + j + '"]');
        if (pc) pc.value = e.target.value;
      }
    });
    // On the paper: Enter (or Tab) goes to the next cell; Enter in the last one checks. No key reaches the guide.
    document.addEventListener('keydown', function (e) {
      var i = e.target.getAttribute && e.target.getAttribute('data-cs-pcell');
      if (i == null || !current) return;
      e.stopPropagation();
      if (e.key !== 'Enter') return;
      e.preventDefault();
      var next = document.querySelector('[data-cs-pcell="' + (+i + 1) + '"]');
      if (next) next.focus({ preventScroll: true }); else { var box = cellBox(current.at); if (box) check(box); }
    }, true);
    document.addEventListener('click', function (e) {
      var tg = e.target.closest && e.target.closest('[data-cs-tabletoggle]');
      if (!tg) return;
      var tb = tg.closest('.mx-try').querySelector('.cs-tablebox'), open = tb.hidden;
      tb.hidden = !open;
      tg.setAttribute('aria-expanded', open ? 'true' : 'false');
      tg.textContent = open ? 'Hide this copy' : 'Type here instead';
    });
    // Typing an answer: Enter checks it, and no key reaches the guide's own shortcuts (nor from a dropdown).
    document.addEventListener('keydown', function (e) {
      if (e.target.closest && e.target.closest('.hf-guide .mx-try select')) { e.stopPropagation(); return; }
      var input = e.target.closest && e.target.closest('.mx-try__in');
      if (!input) return;
      e.stopPropagation();
      if (e.key === 'Enter' && (input.tagName !== 'TEXTAREA' || e.ctrlKey || e.metaKey)) { e.preventDefault(); check(input.closest('.mx-try')); }
    }, true);
  }
  window.CsDesk = { show: show };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
