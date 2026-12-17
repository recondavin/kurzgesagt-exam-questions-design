/* Prototype 4: Ghost Working.
   The professor starts the working in translucent "ghost" handwriting and stops part-way; the student carries on
   with the keypad. Each line right first time, the next line gets less help (whole line, then the start, then a cue,
   then nothing). Two misses on a line and the ghost writes the next bit over it. */
(function () {
  'use strict';
  const L = window.Lab;
  const STEPS = ['diff', 'zero', 'solve', 'value'];
  // rows the ghost writes above the main line; m: part of the maths that gets judged (a line carried on)
  const VROWS = [{ t: 'Q(3.2) = −1.5(3.2)²', m: 1 }, { t: '+ 9.6(3.2) − 3.5', m: 1 }];
  const WORDS = { 0: 'None', 4: 'Four', 8: 'Eight', 10: 'Ten', 15: 'Fifteen' };
  // typed text shown the way it would be written: spaces round =, + and a minus that takes away
  function spaced(str) {
    let out = '';
    for (const c of String(str)) {
      if (c === '=' || c === '+' || c === '×' || c === '÷') { out += ' ' + c + ' '; continue; }
      if (c === '−') { const p = out.trimEnd().slice(-1); out += (!p || p === '=' || p === '(' || p === '+' || p === '×' || p === '÷') ? c : ' − '; continue; }
      out += c;
    }
    return out.replace(/ +/g, ' ').replace(/^ /, '');
  }
  function showTyped(el, str, ph) {
    el.innerHTML = str ? L.fmt(spaced(str)) + '<span class="caret"></span>' : (ph ? '<span class="ph">' + ph + '</span>' : '') + '<span class="caret"></span>';
  }
  // What the ghost gives at each level. 3: the whole line. 2: the start. 1: a cue. 0: nothing.
  // prefix is maths and is judged with what the student types after it; cue and lead are not judged.
  const HELP = {
    diff: {
      3: { rows: [{ t: 'Q′(x) = 2(−1.5)x + 9.6', m: 1 }], ghost: '= −3x + 9.6', note: 'the 2 comes down and multiplies', ring: '2(−1.5)' },
      2: { rows: [{ t: 'Q′(x) = 2(−1.5)x + 9.6', m: 1 }], prefix: '= ' },
      1: { prefix: 'Q′(x) = ' },
      0: {}
    },
    zero: {
      3: { ghost: '−3x + 9.6 = 0', note: 'the top of the hill: the slope is 0', ring: '= 0' },
      2: { prefix: '−3x + 9.6 ' },
      1: { cue: 'at the top, ' },
      0: {}
    },
    solve: {
      3: { rows: [{ t: '3x = 9.6', m: 0 }], ghost: 'x = 3.2', note: 'divide both sides by 3', ring: '3.2' },
      2: { rows: [{ t: '3x = 9.6', m: 0 }], prefix: 'x = ' },
      1: { prefix: 'x = ' },
      0: {}
    },
    value: {
      3: { rows: VROWS, ghost: '= 11.86', note: 'your x goes into Q, not Q′', ring: 'Q(3.2)' },
      2: { rows: [VROWS[0]], prefix: '+ ' },          // he starts the substitution; the calculator does the sum
      1: { prefix: 'Q(3.2) = ' },
      0: {}
    }
  };
  // Right maths, wrong line: what to say when a correct line isn't the step this line is for
  const OFFSTEP = {
    zero: { diff: 'That’s Q′(x) again. At the top, it equals what?' },
    solve: { zero: 'Still an equation. Get x on its own.', diff: 'That’s Q′(x). Now get x on its own.' },
    value: { solve: 'That’s your x. Now the profit: put it into Q.', diff: 'That’s Q′(x). Part (ii) wants the profit: Q.' },
    diff: {}
  };

  L.register({
    id: 'ghost', n: 4, name: 'Ghost Working', short: 'Ghost',
    about: 'The professor starts the working in ghostly handwriting and stops part-way, and you carry on with the keypad. Every line you get right first time, he helps less. Miss twice and he writes a little more.',
    mount(root) {
      const h = L.h;
      let gen = 0;                 // bumps on restart/destroy so old async chains stop
      let mode = null;             // 'help' | 'solo'
      let startLv = 3;             // first line's help on a helped run
      let level = 3;               // help for the next line
      let cur = null;              // the line being worked on
      let started = false, ended = false, paperFull = false, kpOn = false, unitsOn = false, sawBye = false;
      const mine = new Set(), his = new Set();
      let helped = false;           // the ghost gave a start or a cue on a line the student finished

      const wrap = h('div', 'gh');
      const qBox = h('div', 'gh-q');
      const sheet = h('div', 'gh-sheet');
      const scroll = h('div', 'gh-scroll');
      const lines = h('div', 'gh-lines');
      const fill = h('div', 'gh-fill gh-ruled');
      scroll.append(lines, fill);
      sheet.appendChild(scroll);
      wrap.append(qBox, sheet);
      root.appendChild(wrap);

      const paper = L.paper(qBox);
      paper.el.classList.add('has-fold');
      const pSvg = L.ink.layer(paper.el, 'gh-psvg');
      const crease = h('button', 'lab-fold', 'Whole question');
      crease.type = 'button';
      qBox.appendChild(crease);
      const mkHost = h('div', 'gh-mk');
      sheet.appendChild(mkHost);
      const marks = L.marks(mkHost);

      const profBox = h('div', 'gh-prof');
      profBox.dataset.lv = '3';
      const profImg = L.prof(40);
      profBox.appendChild(profImg);
      scroll.appendChild(profBox);

      /* ---------- the question: folding ---------- */
      function applyFold() {
        let paras;
        if (!started || paperFull || ended) paras = ['b', 'fn', 'where', 'qi', 'qii'];
        else if (unitsOn) paras = ['where', 'qii'];
        else if (kpOn) paras = ['fn', cur && cur.step === 'value' ? 'qii' : 'qi'];
        else paras = ['fn', 'qi', 'qii'];
        const same = paper.shown().join() === paras.join();
        if (!same) paper.show(paras);
        const all = paras.length === 5;
        crease.hidden = !started || ended || unitsOn;
        mkHost.classList.toggle('on', started);
        crease.textContent = all ? 'Fold it' : 'Whole question';
        crease.classList.toggle('up', all);
        if (!same) L.ink.clear(pSvg);
      }
      function toggleFold() { if (!started || ended) return; paperFull = !paperFull; applyFold(); L.sound('tick'); }
      crease.addEventListener('click', toggleFold);
      paper.el.addEventListener('click', (e) => {
        if (unitsOn) { const w = e.target.closest('.qw'); if (w) unitsTap(w.dataset.tag || ''); return; }
        toggleFold();
      });

      /* ---------- helpers ---------- */
      const alive = (g) => g === gen;
      function reveal(el) {
        if (!el) return;
        requestAnimationFrame(() => {
          const top = el.offsetTop - 44, bottom = el.offsetTop + el.offsetHeight + 16;
          let to = null;
          if (bottom - scroll.scrollTop > scroll.clientHeight) to = bottom - scroll.clientHeight;
          if (top < (to == null ? scroll.scrollTop : to)) to = top;
          if (to != null) scroll.scrollTo({ top: Math.max(0, to), behavior: L.reduce ? 'auto' : 'smooth' });
        });
      }
      new ResizeObserver(() => { if (cur) reveal(cur.el); }).observe(scroll);
      let profAt = null;
      function profTop() { if (profAt && profAt.isConnected) profBox.style.top = Math.max(0, profAt.offsetTop - 4) + 'px'; }
      function placeProf(el, lv) {
        profAt = el;
        profBox.dataset.lv = String(lv);
        profTop();
        requestAnimationFrame(profTop);
      }
      new ResizeObserver(profTop).observe(lines);
      function ghost(container, text, lv, cps) {
        const s = h('span', 'gh-g');
        s.dataset.lv = String(lv); s.dataset.text = text;
        container.appendChild(s);
        L.sound('pen');
        return L.ink.write(s, text, { cps: cps || 20 }).then(() => s);
      }
      function noteIn(el, text, color) {
        el.className = 'gh-note' + (color ? ' gh-note--' + color : '');
        el.hidden = false;
        return L.ink.write(el, text, { cps: 42, pen: false });
      }
      // the .ch letters of the ghost spans in a row, in order
      function letters(line) { return [...line.el.querySelectorAll('.gh-rows .gh-g .ch, .gh-row .gh-g .ch')]; }
      function ringText(line, sub) {
        const chs = letters(line);
        const text = chs.map((c) => c.textContent).join('').replace(/–/g, '−').replace(/'/g, '′');
        const want = sub.replace(/·/g, '.');
        const i = text.indexOf(want);
        if (i < 0) return;
        const r = L.union(chs.slice(i, i + want.length), line.el);
        L.ink.ring(line.svg, { left: r.left + 2, top: r.top + 4, width: r.width - 4, height: r.height - 8 }, { w: 2 });
      }

      // each written row of the student's attempt (it can wrap), relative to the line
      function eachRect(line, fn) {
        const er = line.el.getBoundingClientRect();
        const rg = document.createRange(); rg.selectNodeContents(line.you);
        [...rg.getClientRects()].filter((r) => r.width > 4).forEach((r) => fn({ left: r.left - er.left, top: r.top - er.top, width: r.width, height: r.height }));
      }
      // the examiner's tick just after the last thing written on the line
      function tickEnd(line, o) {
        const rg = document.createRange();
        rg.selectNodeContents(line.row);
        const rs = [...rg.getClientRects()].filter((r) => r.width > 0);
        const rr = line.row.getBoundingClientRect(), er = line.el.getBoundingClientRect();
        const last = rs[rs.length - 1] || rr;
        const x = Math.min(last.right - er.left + 20, rr.right - er.left - 12);
        L.ink.tick(line.svg, x, last.top - er.top + last.height / 2, o);
      }

      /* ---------- a line ---------- */
      function newLine(step, lv) {
        const el = h('div', 'gh-line');
        el.dataset.step = step;
        const lead = h('div', 'gh-rows');
        const row = h('div', 'gh-row gh-ruled hand');
        const cue = h('span', 'gh-cuebox');
        const pre = h('span', 'gh-prebox');
        const you = h('span', 'gh-you');
        row.append(cue, pre, you);
        const note = h('div', 'gh-note'); note.hidden = true;
        el.append(lead, row, note);
        lines.appendChild(el);
        const svg = L.ink.layer(el, 'gh-lsvg');
        const line = { el, lead, row, cue, pre, you, note, svg, step, lv, misses: 0, first: true, typed: '', preText: '', cueText: '', rowsKey: '', rowsMath: '' };
        row.addEventListener('click', (e) => {
          if (e.target.closest('.gh-g')) return;
          if (line === cur && line.waiting && !L.keypad.isOpen) openKeys(line);
        });
        return line;
      }
      // Bring a line's ghost help up to its level: writes only what's new
      async function giveHelp(line, lv, g) {
        const H = HELP[line.step][lv] || {};
        line.lv = lv;
        line.el.dataset.lv = lv;
        [...line.el.querySelectorAll('.gh-g')].forEach((s) => { s.dataset.lv = String(Math.max(lv, 1)); });
        const rows = H.rows || [];
        const key = rows.map((r) => r.t).join('|');
        if (key && key !== line.rowsKey) {
          line.lead.innerHTML = ''; line.rowsKey = key;
          line.rowsMath = rows.filter((r) => r.m).map((r) => r.t).join(' ');
          if (line.preText && !(lv === 3 ? H.ghost : (H.prefix || '')).startsWith(line.preText)) {
            line.pre.classList.add('gone'); await L.wait(350); line.pre.innerHTML = ''; line.pre.classList.remove('gone'); line.preText = '';
          }
          for (const r of rows) {
            const rowEl = h('div', 'gh-lead gh-ruled hand');
            line.lead.appendChild(rowEl);
            reveal(line.el);
            await ghost(rowEl, r.t, lv);
            if (!alive(g)) return;
          }
        }
        const cueText = H.cue || '';
        if (line.cueText && cueText !== line.cueText) {
          line.cue.classList.add('gone');
          await L.wait(350);
          line.cue.innerHTML = ''; line.cue.classList.remove('gone'); line.cueText = '';
        }
        if (cueText && !line.cueText) { line.cueText = cueText; await ghost(line.cue, cueText, lv); if (!alive(g)) return; }
        const want = lv === 3 ? H.ghost : (H.prefix || '');
        if (want !== line.preText) {
          if (want.startsWith(line.preText)) {
            await ghost(line.pre, want.slice(line.preText.length), lv);
          } else {
            line.pre.innerHTML = '';
            await ghost(line.pre, want, lv);
          }
          line.preText = want;
        }
      }

      async function runLine(step, lv) {
        const g = gen;
        const line = newLine(step, lv);
        cur = line;
        placeProf(line.el, lv);
        reveal(line.el);
        if (lv === 0 && mode === 'help' && !sawBye) {
          sawBye = true;
          profBox.dataset.lv = '1';
          await noteIn(line.note, 'You don’t need me for this one.', 'red');
          if (!alive(g)) return;
          await L.wait(700);
          profBox.dataset.lv = '0';
        }
        await giveHelp(line, lv, g);
        if (!alive(g)) return;
        if (lv === 3) { await byGhost(line, g); return; }
        waitFor(line);
      }
      function waitFor(line) {
        line.waiting = true;
        line.el.classList.add('wait');
        line.ph = line.lv === 0 ? (lines.querySelector('.gh-line') === line.el ? 'write your first line' : 'write the next line') : '';
        showTyped(line.you, line.typed, line.ph);
        openKeys(line);
        reveal(line.el);
      }
      function openKeys(line) {
        kpOn = true; applyFold();
        L.keypad.open({
          value: line.typed,
          onChange(v) {
            line.typed = v;
            showTyped(line.you, v, line.ph);
            line.el.classList.remove('bad');
            if (v && !line.note.hidden && line.note.dataset.kind === 'judge') line.note.classList.add('dim');
          },
          onEnter(v) { submit(line, v); },
          onClose() {
            kpOn = false;
            if (line.waiting) { line.you.innerHTML = line.typed ? L.fmt(spaced(line.typed)) : '<span class="ph">tap to write</span>'; }
            applyFold();
          }
        });
      }
      function mathOf(line) { return (line.rowsMath ? line.rowsMath + ' ' : '') + line.preText; }

      async function submit(line, v) {
        if (line !== cur || !line.waiting) return;
        if (!v.trim()) return;
        const g = gen;
        const r = L.math.judge(mathOf(line) + v);
        line.el.classList.remove('bad');
        const done = new Set([...mine, ...his]);
        let ok = false, note = '', miss = true;
        if (r.kind === 'syntax') { note = r.note; miss = false; }
        else if (r.ok && line.lv === 0 && STEPS.includes(r.step) && !done.has(r.step)) { ok = true; line.step = r.step; }
        else if (r.ok && r.step === line.step) ok = true;
        else if (r.ok && r.step === 'given') { note = 'That’s Q(x) from the paper. Keep going.'; miss = false; }
        else if (r.ok && done.has(r.step)) { note = 'You have that line already. What comes next?'; }
        else if (r.ok) { note = (OFFSTEP[line.step] || {})[r.step] || 'Right maths, but not this step.'; }
        else note = r.note || 'Not quite. Check that line.';
        // the checker's "slope at the top" note is only for a line that used Q′
        if (!r.ok && /slope at the top/.test(note) && !/Q′/.test(mathOf(line) + v)) note = 'The two sides aren’t equal. Check the arithmetic: square first, then multiply.';
        if (ok) { await byStudent(line, g, r); return; }
        L.sound(miss ? 'bad' : 'tick');
        L.buzz(miss ? 20 : 6);
        if (miss) { line.misses++; line.first = false; line.el.classList.add('bad'); }
        L.ink.clear(line.svg);
        if (miss) eachRect(line, (r) => L.ink.under(line.svg, { left: r.left, top: r.top - 8, width: r.width, height: r.height }, { w: 2 }));
        line.note.dataset.kind = 'judge';
        line.note.classList.remove('dim');
        noteIn(line.note, note, 'red');
        reveal(line.el);
        if (miss && line.misses >= 2 && line.lv < 3) {
          line.waiting = false;
          L.keypad.close();
          await L.wait(1500);
          if (!alive(g)) return;
          await help(line, g);
        }
      }
      // Two misses: strike the attempt and the ghost writes the next bit over it
      async function help(line, g) {
        eachRect(line, (r) => L.ink.strike(line.svg, { left: r.left, top: r.top - 6, width: r.width, height: r.height }, { w: 2 }));
        await L.wait(450);
        if (!alive(g)) return;
        line.you.classList.add('gone');
        line.note.classList.add('gone');
        await L.wait(380);
        if (!alive(g)) return;
        L.ink.clear(line.svg);
        line.you.classList.remove('gone'); line.note.classList.remove('gone');
        line.you.innerHTML = ''; line.typed = ''; line.note.hidden = true; line.note.innerHTML = '';
        line.misses = 0;
        const lv = line.lv + 1;
        // the ghost comes back as strong as the help he's giving
        placeProf(line.el, lv);
        await giveHelp(line, lv, g);
        if (!alive(g)) return;
        if (lv === 3) { await byGhost(line, g); return; }
        waitFor(line);
      }
      async function byGhost(line, g) {
        const H = HELP[line.step][3];
        line.waiting = false;
        line.el.classList.add('ghosted');
        if (H.ring) ringText(line, H.ring);
        await noteIn(line.note, H.note, 'red');
        if (!alive(g)) return;
        line.note.dataset.kind = 'help';
        tickEnd(line, { color: 'rgba(19,35,58,.35)', w: 2.4 });
        his.add(line.step);
        await L.wait(900);
        if (!alive(g)) return;
        next(mode === 'solo' ? 0 : 2);
      }
      async function byStudent(line, g, r) {
        line.waiting = false;
        line.el.classList.remove('wait', 'bad');
        L.keypad.close();
        line.you.innerHTML = L.fmt(spaced(line.typed));
        if (r && r.kind === 'subst') L.calc(line.you, r.value);   // a right substitution: the calculator gives the value
        line.note.hidden = true; line.note.innerHTML = '';
        L.ink.clear(line.svg);
        tickEnd(line);
        L.sound('good'); L.buzz(12);
        mine.add(line.step);
        if (line.lv > 0) helped = true;
        marks.set(L.math.marksFor(mine));
        await L.wait(650);
        if (!alive(g)) return;
        let nl;
        if (mode === 'solo') nl = 0;
        else if (line.first) nl = Math.max(0, line.lv - 1);
        else nl = line.lv;
        next(nl);
      }
      function next(lv) {
        level = lv;
        const done = new Set([...mine, ...his]);
        const step = STEPS.find((s) => !done.has(s));
        if (step) runLine(step, lv);
        else units();
      }

      /* ---------- the last line: in what? ---------- */
      let uLine = null;
      async function units() {
        const g = gen;
        const line = newLine('units', level);
        cur = line; uLine = line;
        line.el.classList.add('gh-units');
        placeProf(line.el, Math.max(level, 1));
        unitsOn = true; applyFold();
        await ghost(line.pre, 'Max profit = €11.86 ', Math.max(level, 1));
        if (!alive(g)) return;
        const slot = h('span', 'gh-slot'); line.row.appendChild(slot); line.slot = slot;
        reveal(line.el);
        await noteIn(line.note, 'In what? Tap the words on the question that say.', 'red');
        line.note.dataset.kind = 'judge';
        line.waiting = true;
      }
      async function unitsTap(tag) {
        const line = uLine; if (!line || !line.waiting) return;
        const g = gen;
        if (tag === 'eur') {
          line.waiting = false;
          paper.byTag('eur').forEach((w) => w.el.classList.add('gh-lit'));
          const r = paper.rectOf('eur');
          L.ink.ring(pSvg, r, { w: 2 });
          L.sound('good'); L.buzz(12);
          line.note.hidden = true;
          const s = h('span', 'gh-you'); line.slot.replaceWith(s);
          await L.ink.write(s, 'million', { cps: 22 });
          if (!alive(g)) return;
          tickEnd(line);
          await L.wait(900);
          if (!alive(g)) return;
          finish();
          return;
        }
        line.misses++;
        L.sound('bad'); L.buzz(18);
        const say = tag === 'tens' ? 'That one is x: the phones. Q is the profit.'
          : tag === 'range' || tag === 'real' ? 'That’s what x is allowed to be. Q is measured in…'
          : 'Look for the brackets that say what the profit is measured in.';
        noteIn(line.note, say, 'red');
        if (line.misses >= 2) {
          line.waiting = false;
          await L.wait(1200);
          if (!alive(g)) return;
          const r = paper.rectOf('eur');
          L.ink.ring(pSvg, r, { w: 2, color: 'rgba(19,35,58,.5)' });
          line.note.hidden = true;
          line.slot.remove();
          await ghost(line.pre, 'million', 2);
          if (!alive(g)) return;
          await L.wait(900);
          if (alive(g)) finish();
        }
      }

      /* ---------- the end ---------- */
      async function finish() {
        const g = gen;
        ended = true; unitsOn = false; cur = null;
        applyFold();
        const m = L.math.marksFor(mine);
        const end = h('div', 'gh-end');
        const say = h('div', 'gh-ask gh-ruled hand');
        end.appendChild(say);
        lines.appendChild(end);
        placeProf(end, 3);
        reveal(end);
        const usedHelp = his.size > 0 || helped;
        const text = m === 15 && !usedHelp ? 'All fifteen marks, and every line was yours.'
          : m === 15 ? 'All fifteen marks. Next time, try it without me.'
          : m === 0 ? 'That was all me. Again, and I’ll do less.'
            : (WORDS[m] + ' of the fifteen are yours. Again, and I’ll do less.');
        say.classList.add('gh-sayred');
        await L.ink.write(say, text, { cps: 30, pen: false });
        if (!alive(g)) return;
        const ch = h('div', 'gh-choices');
        if (usedHelp && m < 15) ch.appendChild(choice('Again, with less help', () => restart('help', Math.max(0, startLv - 1))));
        ch.appendChild(choice('Start from a blank page', () => restart('solo', 0)));
        end.appendChild(ch);
        drawChoices(ch);
        reveal(end);
      }
      function choice(label, fn) {
        const b = h('button', 'gh-choice');
        b.type = 'button';
        b.innerHTML = '<span>' + label + '</span>';
        b.addEventListener('click', () => { if (b.disabled) return; b.parentNode.querySelectorAll('button').forEach((x) => { x.disabled = true; }); pick(b); fn(); });
        return b;
      }
      function drawChoices(box) {
        [...box.querySelectorAll('.gh-choice')].forEach((b, i) => {
          b.classList.add('in');
          b.style.transitionDelay = (i * 120) + 'ms';
          const svg = L.ink.layer(b, 'gh-csvg');
          requestAnimationFrame(() => {
            const r = L.union([b.firstChild], b);
            L.ink.under(svg, r, { color: 'var(--ink)', w: 1.8, delay: 200 + i * 160 });
          });
        });
      }
      function pick(b) {
        const svg = b.querySelector('svg');
        const r = L.union([b.firstChild], b);
        L.ink.ring(svg, r, { w: 2 });
        L.sound('snap');
        [...b.parentNode.children].forEach((x) => { if (x !== b) x.classList.add('fade'); });
      }

      /* ---------- the start ---------- */
      async function intro() {
        const g = gen;
        const box = h('div', 'gh-intro');
        const ask = h('div', 'gh-ask gh-ruled hand');
        box.appendChild(ask);
        lines.appendChild(box);
        placeProf(box, 3);
        await L.wait(350);
        if (!alive(g)) return;
        await L.ink.write(ask, 'Want me to start you off?', { cps: 24 });
        if (!alive(g)) return;
        const ch = h('div', 'gh-choices');
        ch.appendChild(choice('Yes, start me off', () => begin('help', 3, box)));
        ch.appendChild(choice('No, I’ll do it myself', () => begin('solo', 0, box)));
        box.appendChild(ch);
        drawChoices(ch);
      }
      async function begin(m, lv, box) {
        const g = gen;
        mode = m; startLv = lv;
        await L.wait(650);
        if (!alive(g)) return;
        if (m === 'solo') {
          const n = h('div', 'gh-note gh-note--red');
          box.appendChild(n);
          await L.ink.write(n, 'Go on then. I’ll be here if you get stuck.', { cps: 40, pen: false });
          if (!alive(g)) return;
          await L.wait(500);
          profBox.dataset.lv = '0';
          sawBye = true;
        }
        box.classList.add('away');
        await L.wait(L.reduce ? 0 : 420);
        if (!alive(g)) return;
        box.remove();
        started = true; applyFold();
        await L.wait(300);
        if (!alive(g)) return;
        next(lv);
      }
      function restart(m, lv) {
        const g = ++gen;
        L.keypad.close();
        setTimeout(() => {
          if (g !== gen) return;
          lines.innerHTML = ''; L.ink.clear(pSvg);
          paper.words.forEach((w) => w.el.classList.remove('gh-lit'));
          mine.clear(); his.clear(); marks.set(0); helped = false;
          cur = null; uLine = null; ended = false; unitsOn = false; paperFull = false;
          sawBye = m === 'solo';
          mode = m; startLv = lv;
          started = true; applyFold();
          if (m === 'solo') profBox.dataset.lv = '0';
          scroll.scrollTo({ top: 0 });
          next(lv);
        }, 700);
      }

      // replay a ghost line by tapping it
      scroll.addEventListener('click', (e) => {
        const s = e.target.closest('.gh-g');
        if (!s || s.dataset.busy || !s.closest('.gh-line')) return;
        s.dataset.busy = '1';
        L.ink.write(s, s.dataset.text, { cps: 22 }).then(() => { delete s.dataset.busy; });
      });

      applyFold();
      intro();
      return {
        pause() { /* the keypad is closed by the selector; the line waits for a tap */ },
        resume() { if (cur && cur.waiting && cur !== uLine) { cur.you.innerHTML = cur.typed ? L.fmt(spaced(cur.typed)) : '<span class="ph">tap to write</span>'; } },
        destroy() { gen++; L.keypad.close(); }
      };
    }
  });
})();
