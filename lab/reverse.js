/* Prototype 6: Reverse Classroom.
   The professor writes his answer to Q8 (b) in front of you, confidently wrong. You mark it: tap the line where
   it goes wrong, then pick what it should say from four. He redoes the rest from your fix, with his next bad
   habit in it. His real mark (15D scale) climbs as you fix him. Or write it yourself on a blank sheet. */
(function () {
  'use strict';
  const L = window.Lab;
  const h = L.h;

  // Space out a typed line for handwriting: "Q(3.2)=−1.5(3.2)²" -> "Q(3.2) = −1.5(3.2)²"
  function pretty(s) {
    return String(s).replace(/\s+/g, '')
      .replace(/=/g, ' = ').replace(/\+/g, ' + ')
      .replace(/([0-9x)²])−/g, '$1 − ')
      .replace(/\s+/g, ' ').trim();
  }
  const toks = (s) => pretty(s).split(' ');

  // What he writes. bad: the token indices that are the slip. kind: 'ok' right, 'bad' the slip, 'follow' only
  // wrong because of a slip above it. check: what to check on a right line. special: a note for one line.
  const R1 = [
    { t: ['Q′(x)', '=', '−1.5x', '+', '9.6'], kind: 'bad', bad: [2], fix: 'diff' },
    { t: ['−1.5x', '+', '9.6', '=', '0'], kind: 'follow' },
    { t: ['1.5x', '=', '9.6'], kind: 'follow' },
    { t: ['x', '=', '6.4'], kind: 'follow' },
    { t: ['Q(6.4)', '=', '−1.5(6.4)²', '+', '9.6(6.4)', '−', '3.5'], kind: 'follow' },
    { t: ['=', '−61.44', '+', '61.44', '−', '3.5', '=', '−3.5'], kind: 'follow' },
    { t: ['Max profit:', '−€3.5 million'], kind: 'follow', special: 'The same as making no phones at all? That can’t be the best. Something above is off.' }
  ];
  const r2 = (solvedAlready) => [
    { t: ['−3x', '+', '9.6', '=', '0'], kind: 'ok', check: 'At the top of the hill, what’s the slope?' },
    { t: ['−3x', '=', '9.6'], kind: 'bad', bad: [0, 2], fix: 'x' },
    { t: ['x', '=', '−3.2'], kind: 'follow', special: 'Good catch: −3.2 isn’t even in 0 ≤ x ≤ 7. Where did the sign go?', hl: 'range' },
    { t: ['Q(−3.2)', '=', '−1.5(−3.2)²', '+', '9.6(−3.2)', '−', '3.5'], kind: 'follow' },
    { t: ['=', '−15.36', '−', '30.72', '−', '3.5', '=', '−49.58'], kind: 'follow' },
    { t: ['Max profit:', '−€49.58 million'], kind: 'follow', special: 'Losing €49 million at the best point? Look higher up.' }
  ].slice(solvedAlready ? 0 : 0);
  const r3 = (skipX) => (skipX ? [] : [
    { t: ['x', '=', '3.2'], kind: 'ok', check: 'put 3.2 into −3x + 9.6. Do you get 0?' }
  ]).concat([
    { t: ['Q′(3.2)', '=', '−3(3.2)', '+', '9.6', '=', '0'], kind: 'bad', bad: [0], fix: 'value' },
    { t: ['Max profit:', '€0 million'], kind: 'follow', special: 'A best profit of nothing at all? Look higher up.' }
  ]);
  const R4 = [
    { t: ['Max profit:', '€11.86'], kind: 'bad', bad: [1], fix: 'unit' }
  ];
  // The four choices for each slip: one right, three that are wrong for a reason he says out loud.
  const OPTS = {
    diff: [
      { t: ['Q′(x)', '=', '−3x', '+', '9.6'], ok: true },
      { t: ['Q′(x)', '=', '−3x²', '+', '9.6'], note: 'Bring the power down and take one off it: x² goes to x, not x².' },
      { t: ['Q′(x)', '=', '−3x'], note: '9.6x differentiates to 9.6. It doesn’t vanish.' },
      { t: ['Q′(x)', '=', '−3x', '+', '9.6', '−', '3.5'], note: 'The −3.5 on its own differentiates to 0.' }
    ],
    x: [
      { t: ['−3x', '=', '−9.6'], ok: true },
      { t: ['3x', '=', '−9.6'], note: 'You changed one sign and not the other.' },
      { t: ['x', '=', '9.6', '−', '3'], note: 'The 3 multiplies x. Undo it by dividing, not taking away.' },
      { t: ['x', '=', '−9.6', '÷', '3'], note: 'That gives x = −3.2, and x has to be between 0 and 7.', hl: 'range' }
    ],
    value: [
      { t: ['Q(3.2)', '=', '−1.5(3.2)²', '+', '9.6(3.2)', '−', '3.5'], ok: true, calc: 11.86 },
      { t: ['Q(3.2)', '=', '−3(3.2)', '+', '9.6'], note: 'That’s still Q′, the slope, with a new name. The profit comes from Q(x).' },
      { t: ['Q(3.2)', '=', '−1.5(3.2)', '+', '9.6(3.2)', '−', '3.5'], note: 'The square went missing. It’s 3.2², not 3.2.' },
      { t: ['Q(0)', '=', '−3.5'], note: 'That’s the profit if you make no phones. The best is at x = 3.2.' }
    ],
    unit: [
      { t: ['€11.86 million'], ok: true },
      { t: ['€11,860'], note: 'Q(x) is in millions of euro. It says so in the question.', hl: 'eur' },
      { t: ['11.86 phones'], note: 'Q(x) is the profit, not phones. x counts the phones.', hl: 'eur' },
      { t: ['€11.86 thousand'], note: 'Thousands are for x, the phones. Q(x) is in millions of euro.', hl: 'eur' }
    ]
  };
  const MARK = { 1: 4, 2: 8, 3: 10, 4: 15, 5: 15 };
  const SAY_REDO = ['Ah. Fine. Let me redo the rest.', 'Hm. Alright, from there then.', 'Yes, yes. The rest follows.'];

  L.register({
    id: 'reverse', n: 6, name: 'Reverse Classroom', short: 'Reverse',
    about: 'The professor answers the question and gets it wrong. You mark him: tap the line where it goes wrong, then pick what it should say from four. He redoes the rest from your fix, with his next mistake in it.',
    mount(root) {
      let gen = 0;            // bumps on destroy so running animations stop
      let fast = false;       // tap while he writes = finish writing at once
      const st = { round: 1, phase: 'writing', folded: true, mode: 'his', busy: false };

      /* ---------- the question ---------- */
      const top = h('div', 'rv-top');
      root.appendChild(top);
      const paper = L.paper(top, { paras: ['fn', 'qi', 'qii'] });
      const fold = h('span', 'lab-fold', 'Whole question');
      paper.el.classList.add('has-fold');
      paper.el.appendChild(fold);
      paper.el.addEventListener('click', () => {
        if (L.keypad.isOpen) return;
        st.folded = !st.folded; refold();
      });
      function refold(extra) {
        let p;
        if (L.keypad.isOpen) p = ['fn'];
        else if (!st.folded) p = ['b', 'fn', 'where', 'qi', 'qii'];
        else p = ['fn', 'qi', 'qii'];
        if (extra) extra.forEach((x) => { if (!p.includes(x)) p.push(x); });
        paper.show(p);
        fold.textContent = st.folded ? 'Whole question' : 'Fold it';
        fold.classList.toggle('up', !st.folded);
        paper.el.classList.toggle('open', !st.folded);
      }
      function highlight(tag, on) {
        paper.words.forEach((w) => { if (w.tag === tag) w.el.classList.toggle('rv-hl', on); });
      }

      /* ---------- his answer sheet ---------- */
      const sheet = h('div', 'rv-sheet');
      root.appendChild(sheet);
      const his = h('div', 'rv-page rv-his');
      const head = h('div', 'rv-head');
      head.appendChild(L.prof(36));
      const title = h('div', 'rv-title');
      head.appendChild(title);
      const solo = h('button', 'rv-solo', 'Do it myself');
      solo.type = 'button';
      head.appendChild(solo);
      const markBox = h('div', 'rv-mark');
      head.appendChild(markBox);
      const mark = L.marks(markBox);
      his.appendChild(head);
      const scroller = h('div', 'rv-lines');
      const inner = h('div', 'rv-in');
      scroller.appendChild(inner);
      his.appendChild(scroller);
      const arrows = L.ink.layer(inner, 'rv-arrows');
      const pages = h('div', 'rv-pages');
      pages.appendChild(his);
      sheet.appendChild(pages);

      const foot = h('div', 'rv-foot');
      const prompt = h('span', 'rv-prompt');
      foot.appendChild(prompt);
      sheet.appendChild(foot);

      // tapping the sheet while he writes finishes his writing
      sheet.addEventListener('pointerdown', () => { if (st.phase === 'writing') fast = true; }, true);

      let hisSay = ['', ''];
      function say(text, cls, solo) {
        if (!solo) hisSay = [text, cls || ''];
        if (!solo && st.mode !== 'his') return;
        prompt.className = 'rv-prompt' + (cls ? ' ' + cls : '');
        prompt.textContent = text;
      }

      /* ---------- lines ---------- */
      const lines = []; // { el, txt, svg, spec, mine }
      let signEl = null;
      function lineEl(spec, mine) {
        const el = h('div', 'rv-line' + (mine ? ' mine' : ''));
        const txt = h('div', 'rv-txt');
        el.appendChild(txt);
        const svg = L.ink.layer(el);
        const o = { el, txt, svg, spec, mine: !!mine };
        el.addEventListener('click', () => onLineTap(o));
        return o;
      }
      function tokHtml(t) { return t.map((s, i) => '<span class="rv-tok" data-i="' + i + '">' + L.fmt(s) + '</span>').join(''); }
      async function writeLine(o, g) {
        const p = L.ink.write(o.txt, tokHtml(o.spec.t), { html: true, cps: 36 });
        if (fast) o.txt.dataset.stop = '1';
        const poll = setInterval(() => { if (fast || g !== gen) o.txt.dataset.stop = '1'; }, 60);
        await p; clearInterval(poll);
        delete o.txt.dataset.stop;
      }
      function addAfter(o, refEl) {
        if (refEl && refEl.nextSibling) inner.insertBefore(o.el, refEl.nextSibling);
        else if (refEl) inner.appendChild(o.el);
        else inner.insertBefore(o.el, signEl || null);
      }
      function scrollTo(el) {
        const top0 = el.offsetTop - 8, bot = el.offsetTop + el.offsetHeight + 8;
        if (top0 < scroller.scrollTop) scroller.scrollTo({ top: top0, behavior: L.reduce ? 'auto' : 'smooth' });
        else if (bot > scroller.scrollTop + scroller.clientHeight) scroller.scrollTo({ top: bot - scroller.clientHeight, behavior: L.reduce ? 'auto' : 'smooth' });
      }
      function collapse(el, ms) {
        return new Promise((res) => {
          if (L.reduce || !el.animate) { el.remove(); res(); return; }
          const hgt = el.offsetHeight;
          const a = el.animate([{ height: hgt + 'px', opacity: getComputedStyle(el).opacity }, { height: '0px', opacity: 0, marginTop: '0px', marginBottom: '0px', paddingTop: '0px', paddingBottom: '0px' }], { duration: ms || 320, easing: 'cubic-bezier(.3,.7,.2,1)' });
          a.onfinish = () => { el.remove(); res(); };
        });
      }
      function expand(el) {
        if (L.reduce || !el.animate) return;
        const hgt = el.offsetHeight;
        el.animate([{ height: '0px', opacity: 0 }, { height: hgt + 'px', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.3,.7,.2,1)' });
      }

      /* ---------- his notes, written beside the line they're about ---------- */
      let noteRow = null;
      async function profSays(text, after, o) {
        o = o || {};
        await dropNote();
        const row = h('div', 'rv-say' + (o.red === false ? ' ink' : ''));
        if (after && after.nextSibling) inner.insertBefore(row, after.nextSibling); else if (after) inner.appendChild(row); else inner.insertBefore(row, signEl || null);
        noteRow = row;
        const n = L.note(row, text, { color: o.color || 'red', cps: 40, size: 30 });
        expand(row);
        requestAnimationFrame(() => scrollTo(row));
        setTimeout(() => { if (row.isConnected) scrollTo(row); }, 560); // again once the paper has finished folding
        await n.done;
        return row;
      }
      async function dropNote() {
        if (!noteRow) return;
        const r = noteRow; noteRow = null;
        await collapse(r, 220);
      }

      /* ---------- the flow ---------- */
      async function writeAll(specs, after, g) {
        let ref = after;
        for (const spec of specs) {
          if (g !== gen) return;
          const o = lineEl(spec);
          addAfter(o, ref);
          lines.splice(ref ? lines.findIndex((l) => l.el === ref) + 1 : lines.length, 0, o);
          ref = o.el;
          scrollTo(o.el);
          L.sound('pen');
          await writeLine(o, g);
          if (!fast) await L.wait(110);
        }
      }
      async function signOff(g, text) {
        if (signEl) signEl.remove();
        signEl = h('div', 'rv-sign');
        const t = h('span', 'rv-sign-t');
        signEl.appendChild(t);
        inner.appendChild(signEl);
        const svg = L.ink.layer(signEl);
        const p = L.ink.write(t, text, { cps: 22 });
        if (fast) t.dataset.stop = '1';
        await p;
        if (g !== gen) return;
        const r = L.union([t], signEl);
        L.ink.path(svg, `M${r.left},${r.bottom + 2} C${r.left + r.width * .4},${r.bottom - 2} ${r.right + 10},${r.bottom + 6} ${r.right + 26},${r.bottom - 8}`, { color: 'var(--ink)', w: 2, dur: 380 });
      }

      async function start() {
        const g = gen;
        st.phase = 'writing';
        say('He’s writing his answer…', 'quiet');
        L.ink.write(title, 'My answer', { cps: 20, pen: false });
        await L.wait(350);
        await writeAll(R1, null, g);
        if (g !== gen) return;
        await signOff(g, 'Done. Easy.');
        if (g !== gen) return;
        fast = false;
        mark.set(MARK[1]); markBox.classList.add('on');
        st.phase = 'marking';
        scroller.scrollTo({ top: 0, behavior: L.reduce ? 'auto' : 'smooth' });
        say('You’re marking. Tap the line where it first goes wrong.');
      }

      /* ---------- marking: tap the wrong line, then pick what it should say ---------- */
      async function onLineTap(o) {
        if (st.mode !== 'his' || st.phase !== 'marking' || st.busy) return;
        if (o.mine) { await profSays('That’s your line. It’s right.', o.el, { color: 'blue' }); return; }
        const spec = o.spec;
        if (spec.kind === 'bad') return caught(o);
        st.busy = true;
        L.sound('tick');
        if (spec.special) {
          if (spec.hl) { refold(['where']); highlight(spec.hl, true); setTimeout(() => { highlight(spec.hl, false); refold(); }, 4200); }
          await profSays(spec.special, o.el);
          pointUp(o);
        } else if (spec.kind === 'follow') {
          await profSays('That line only follows from the one above it. The mistake is higher up.', o.el, { color: 'ink' });
          pointUp(o);
        } else {
          await profSays('That one’s right. Check: ' + spec.check, o.el, { color: 'ink' });
        }
        st.busy = false;
      }
      // a red arrow in the margin pointing up the page
      function pointUp(o) {
        let prev = o.el.previousElementSibling;
        while (prev && !prev.classList.contains('rv-line')) prev = prev.previousElementSibling;
        if (!prev) return null;
        const y = o.el.offsetTop + o.el.offsetHeight * 0.45;
        const x = inner.clientWidth - 10;
        const yy = prev.offsetTop + prev.offsetHeight * 0.55;
        const p = L.ink.arrow(arrows, [x, y], [x - 2, yy], { bend: -12, w: 2, dur: 360 });
        const all = Array.from(arrows.childNodes);
        setTimeout(() => all.forEach((n) => { n.style.transition = 'opacity .6s'; n.style.opacity = '0'; setTimeout(() => n.remove(), 700); }), 2600);
        return p;
      }
      async function caught(o) {
        st.busy = true;
        await dropNote();
        L.sound('snap'); L.buzz(14);
        o.el.classList.add('caught');
        L.ink.under(o.svg, L.union([o.txt], o.el), { w: 2.2 });
        await L.wait(280);
        st.busy = false;
        choose(o);
      }

      /* ---------- the four choices under the line you caught ---------- */
      function choose(o) {
        st.phase = 'choosing';
        say('What should this line say? Pick one.');
        const row = h('div', 'rv-opts');
        OPTS[o.spec.fix].slice().sort(() => Math.random() - 0.5).forEach((c, k) => {
          const b = h('button', 'rv-opt', '<span class="rv-optk">' + 'ABCD'[k] + '</span><span class="rv-optt">' + L.fmt(c.t.join(' ')) + '</span>');
          b.type = 'button';
          b.addEventListener('click', async () => {
            if (st.busy || b.disabled) return;
            st.busy = true;
            if (!c.ok) {
              L.sound('bad'); L.buzz(20);
              b.classList.add('x'); b.disabled = true;
              if (c.hl) { refold(['where']); highlight(c.hl, true); setTimeout(() => { highlight(c.hl, false); refold(); }, 4200); }
              await profSays('No. ' + c.note, row);
              st.busy = false;
              return;
            }
            b.classList.add('ok');
            L.sound('good'); L.buzz([10, 40, 10]);
            await dropNote();
            await L.wait(380);
            await collapse(row, 220);
            if (o.spec.fix === 'unit') fixUnit(o, c); else accept(o, c);
          });
          row.appendChild(b);
        });
        inner.insertBefore(row, o.el.nextSibling);
        expand(row);
        setTimeout(() => scrollTo(row), 300);
      }

      async function accept(o, c) {
        const g = gen;
        st.phase = 'writing';
        say('Right. He’s redoing the rest from your line…', 'quiet');
        // his line struck out, the right one takes its place
        L.ink.clear(o.svg);
        L.ink.strike(o.svg, L.union([o.txt], o.el), { w: 2.2 });
        o.el.classList.add('gone');
        const mine = lineEl({ t: c.t, kind: 'mine' }, true);
        mine.txt.innerHTML = tokHtml(c.t);
        if (c.calc != null) L.calc(mine.txt, c.calc);   // the calculator works the substitution out
        inner.insertBefore(mine.el, o.el.nextSibling);
        expand(mine.el);
        lines.splice(lines.indexOf(o) + 1, 0, mine);
        await L.wait(420);
        await collapse(o.el, 300);
        lines.splice(lines.indexOf(o), 1);
        if (g !== gen) return;
        st.round++;
        // he scribbles out what follows
        const below = lines.slice(lines.indexOf(mine) + 1);
        await profSays(SAY_REDO[(st.round - 2) % SAY_REDO.length], mine.el, { color: 'ink' });
        await L.wait(500);
        below.forEach((b, k) => setTimeout(() => { L.ink.strike(b.svg, L.union([b.txt], b.el), { color: 'var(--ink)', w: 1.8, dur: 220 }); b.el.classList.add('gone'); }, k * 90));
        if (signEl) { const sv = signEl.querySelector('svg'); L.ink.strike(sv, L.union([signEl.querySelector('.rv-sign-t')], signEl), { color: 'var(--ink)', w: 1.8, dur: 220 }); signEl.classList.add('gone'); }
        await L.wait(below.length * 90 + 420);
        await dropNote();
        await Promise.all(below.map((b) => collapse(b.el, 260)).concat(signEl ? [collapse(signEl, 260)] : []));
        signEl = null;
        below.forEach((b) => lines.splice(lines.indexOf(b), 1));
        if (g !== gen) return;
        mark.set(MARK[st.round]);
        let next = [];
        if (st.round === 2) next = r2();
        if (st.round === 3) next = r3(false);
        if (st.round === 4) next = R4;
        await writeAll(next, mine.el, g);
        if (g !== gen) return;
        await signOff(g, st.round === 4 ? 'Fifteen out of fifteen. Happy now?' : 'There. Done.');
        fast = false;
        st.busy = false; st.phase = 'marking';
        say(st.round === 4 ? 'One more. Tap the line that’s still wrong.' : 'Tap the line where it goes wrong now.');
      }

      /* ---------- the last slip: how to say it ---------- */
      async function fixUnit(o, c) {
        say('Right.', 'quiet');
        L.ink.clear(o.svg);
        const tk = o.txt.querySelector('.rv-tok[data-i="1"]');
        L.ink.strike(o.svg, L.union([tk], o.el), { w: 2.2 });
        const fixEl = h('span', 'rv-fixw');
        o.txt.appendChild(fixEl);
        await L.ink.write(fixEl, c.t.join(' '), { cps: 24 });
        mark.set(15);
        finish();
      }

      async function finish() {
        const g = gen;
        st.phase = 'done';
        if (signEl) {
          const sv = signEl.querySelector('svg');
          L.ink.strike(sv, L.union([signEl.querySelector('.rv-sign-t')], signEl), { color: 'var(--ink)', w: 1.8, dur: 220 });
          signEl.classList.add('gone');
          await L.wait(300);
          await collapse(signEl, 260); signEl = null;
        }
        if (g !== gen) return;
        const end = h('div', 'rv-end');
        inner.appendChild(end);
        const svg = L.ink.layer(end);
        L.ink.tick(svg, 22, 22, { w: 3.4, dur: 420 });
        const n = h('div', 'rv-end-n');
        n.appendChild(L.prof(34));
        const t = h('span', 'rv-end-t');
        n.appendChild(t);
        end.appendChild(n);
        expand(end);
        setTimeout(() => scrollTo(end), 200);
        await L.wait(300);
        await L.ink.write(t, 'Full marks. For you, not me.', { cps: 30, pen: false });
        say('Every slip found and fixed.', 'quiet');
        st.busy = false;
      }

      /* ---------- write it yourself ---------- */
      const mineP = h('div', 'rv-page rv-mine');
      const mHead = h('div', 'rv-head');
      const mTitle = h('div', 'rv-title mine', 'Your answer');
      mHead.appendChild(mTitle);
      const mMarkBox = h('div', 'rv-mark on');
      mHead.appendChild(mMarkBox);
      const mMark = L.marks(mMarkBox);
      mineP.appendChild(mHead);
      const mScroll = h('div', 'rv-lines');
      const mIn = h('div', 'rv-in');
      mScroll.appendChild(mIn);
      mineP.appendChild(mScroll);
      pages.appendChild(mineP);
      const done = new Set();
      function soloRow() {
        const row = h('div', 'rv-srow');
        const typed = h('div', 'rv-typed hand');
        const svg = L.ink.layer(row);
        const why = h('div', 'rv-why');
        row.appendChild(typed); row.appendChild(why);
        typed.innerHTML = '<span class="ph">Tap to write a line</span>';
        mIn.appendChild(row);
        row.addEventListener('click', () => openSolo(row, typed, why, svg));
        return row;
      }
      function openSolo(row, typed, why, svg) {
        if (row.classList.contains('set')) return;
        mIn.querySelectorAll('.rv-srow.on').forEach((r) => r.classList.remove('on'));
        row.classList.add('on');
        L.keypad.open({
          value: row.dataset.v || '',
          onChange(v) { row.dataset.v = v; L.typed(typed, v, 'Write a line'); why.textContent = ''; },
          onEnter(v) {
            if (!v.trim()) return;
            const r = L.math.judge(v);
            if (!r.ok) {
              L.sound('bad'); why.textContent = '';
              L.ink.write(why, r.note || 'Check that line again.', { cps: 50, pen: false });
              return;
            }
            row.classList.add('set'); row.classList.remove('on');
            typed.innerHTML = L.fmt(pretty(v));
            if (['diff', 'zero', 'solve', 'value'].includes(r.step) && !done.has(r.step)) {
              done.add(r.step);
              L.ink.tick(svg, -14, 20, { w: 2.6 });
              mMark.set(L.math.marksFor(done));
            }
            if (r.kind === 'subst') L.calc(typed, r.value);
            L.sound('good');
            if (L.math.marksFor(done) < 15) {
              const nx = soloRow();
              setTimeout(() => { nx.click(); mScroll.scrollTo({ top: mIn.scrollHeight, behavior: 'smooth' }); }, 60);
            } else {
              L.keypad.close();
              const end = h('div', 'rv-end-n');
              end.appendChild(L.prof(34));
              const t = h('span', 'rv-end-t'); end.appendChild(t);
              mIn.appendChild(end);
              L.ink.write(t, 'Full marks, and no help from me.', { cps: 30, pen: false });
            }
          },
          onClose() { row.classList.remove('on'); refold(); }
        });
        refold();
      }
      soloRow();

      function setMode(m) {
        L.keypad.close();
        st.mode = m;
        (m === 'mine' ? mHead : head).insertBefore(solo, m === 'mine' ? mMarkBox : markBox);
        sheet.classList.toggle('solo', m === 'mine');
        solo.textContent = m === 'mine' ? 'Mark his' : 'Do it myself';
        if (m === 'mine') say('Write it your way. Each line is checked.', '', true);
        else say(hisSay[0], hisSay[1]);
      }
      solo.addEventListener('click', () => setMode(st.mode === 'his' ? 'mine' : 'his'));

      start();
      return {
        destroy() { gen++; L.keypad.close(); },
        pause() { L.keypad.close(); },
        resume() {}
      };
    }
  });
})();
