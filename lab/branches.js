/* Prototype 5: Branching Paths.
   A single ink route grows down the answer space under the real question. At each decision it forks, like a
   probability tree, into curved branches with the options written at their ends. A right choice inks the branch
   and the route carries on. A wrong one is followed: the route runs on down it and shows what that choice leads to
   (working, a small graph or a number line), hits a dead end, the professor says why in red, and the route
   retracts to the fork, leaving a crossed-out scar. Results are typed, never picked, and a wrong typed result
   becomes its own branch in the same way. At the end the route collapses into the clean working a marker sees,
   with the whole route, scars and all, kept as a map. */
(function () {
  'use strict';
  const L = window.Lab;
  const h = L.h;
  const NS = 'http://www.w3.org/2000/svg';
  const TX = 18;   // the trunk's x in every block
  const EX = 58;   // where a fork's branches end
  const CLF = 72;  // the line a wrong branch runs down, under a fork
  const CLT = 40;  // the same, under a typed line

  const sv = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    Object.keys(attrs).forEach((k) => e.setAttribute(k, attrs[k]));
    if (parent) parent.appendChild(e);
    return e;
  };
  const r2 = (v) => Math.round(v * 100) / 100;
  const num = (v) => String(r2(v)).replace('-', '−');
  // "−3x+9.6" -> "−3x + 9.6": spaces round + = and a binary minus
  function spaced(s) {
    let out = '';
    for (const c of String(s)) {
      const prev = out.trimEnd().slice(-1);
      if (c === '+' || c === '=') out = out.trimEnd() + ' ' + c + ' ';
      else if (c === '−' && prev && !'(=×÷+−'.includes(prev)) out = out.trimEnd() + ' − ';
      else out += c;
    }
    return out.trim().replace(/\s+/g, ' ');
  }
  // put a value in for x in the student's own expression: "−3x + 9.6" with 3.2 -> "−3(3.2) + 9.6"
  const subX = (expr, v) => String(expr).replace(/x/g, '(' + v + ')');
  const PH = '<span class="ph">tap to write</span>';
  // handwriting html in which a maths token (−3x, 2×(−1.5)) never breaks across lines
  const hw = (t) => String(t).split(/(\s+)/).map((k) => (!k || /^\s+$/.test(k)) ? k : (k.length > 1 && /[−=+×÷]/.test(k) ? '<span class="nw">' + L.fmt(k) + '</span>' : L.fmt(k))).join('');
  let gid = 0;

  L.register({
    id: 'branches', n: 5, name: 'Branching Paths', short: 'Branches',
    about: 'At each fork you choose the next step. A wrong turn is followed to where it really leads, so you see why it fails, then the path pulls back and you choose again. Every result you write yourself.',
    mount(root) {
      const S = { steps: new Set(), work: [], started: false, unfold: false, ringUnfold: false, part: 'i', busy: false, dead: 0, alive: true, focus: null, x: 3.2, xs: '3.2', d: '−3x + 9.6', done: false, hl: [] };
      const wait = (ms) => L.wait(ms);

      /* ---------- the sheet: question on top, answer space under it ---------- */
      const col = h('div', 'br-col'); root.appendChild(col);
      const qHost = h('div', 'br-q'); col.appendChild(qHost);
      const stageW = (document.getElementById('stage') || root).clientWidth || 360;
      const paper = L.paper(qHost, { font: stageW < 380 ? 15 : 16, pad: [12, 14] });
      const qin = paper.el.querySelector('.qp-in');
      const hlLayer = h('div', 'br-hl'); qin.insertBefore(hlLayer, qin.firstChild);
      const qInk = L.ink.layer(paper.el, 'br-qink');
      const strip = h('div', 'br-strip'); col.appendChild(strip);
      const fold = h('button', 'br-fold'); fold.type = 'button'; strip.appendChild(fold);
      const mk = L.marks(strip); mk.el.classList.add('br-mark');
      const sheet = h('div', 'br-sheet'); col.appendChild(sheet);
      const scroll = h('div', 'br-scroll'); sheet.appendChild(scroll);
      const cv = h('div', 'br-cv'); scroll.appendChild(cv);
      const blocks = [];

      /* ---------- the question folds away as the route grows ---------- */
      function fitPaper() {
        let paras;
        if (!S.started || S.unfold) paras = ['b', 'fn', 'where', 'qi', 'qii'];
        else paras = root.clientHeight < 470 ? ['fn', S.part === 'ii' ? 'qii' : 'qi'] : ['fn', 'qi', 'qii'];
        if (paras.join() !== paper.shown().join()) paper.show(paras);
        const full = paras.length === 5;
        fold.classList.toggle('is-off', !S.started);
        fold.setAttribute('aria-expanded', String(full));
        fold.innerHTML = (full ? 'Fold the question' : 'Whole question') + '<svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><path d="' + (full ? 'M2 8 L6 4 L10 8' : 'M2 4 L6 8 L10 4') + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      }
      function toggleFold() {
        if (!S.started) return;
        S.unfold = paper.shown().length !== 5; S.ringUnfold = false;
        fitPaper();
      }
      fold.addEventListener('click', toggleFold);
      qHost.addEventListener('click', toggleFold);

      /* highlighter on the paper: it follows the words when the question re-wraps */
      const hlEls = new Map();
      function placeHL() {
        const want = [];
        S.hl.forEach((t) => paper.byTag(t).forEach((w) => want.push(w)));
        const keys = new Set(want.map((w) => w.key));
        hlEls.forEach((d, k) => { if (!keys.has(k)) { d.classList.add('gone'); setTimeout(() => d.remove(), 320); hlEls.delete(k); } });
        want.forEach((w, i) => {
          let d = hlEls.get(w.key);
          if (!d) { d = h('span', 'br-hlw new'); d.style.animationDelay = (i * 60) + 'ms'; hlLayer.appendChild(d); hlEls.set(w.key, d); }
          const st = w.el.style, top = parseFloat(st.top), ht = parseFloat(st.height);
          d.style.left = (parseFloat(st.left) - 2) + 'px'; d.style.width = (parseFloat(st.width) + 4) + 'px';
          d.style.top = (top + ht * 0.2) + 'px'; d.style.height = (ht * 0.62) + 'px';
        });
      }
      function hilite(tags) { S.hl = tags || []; placeHL(); }
      paper.el.addEventListener('layout', () => { placeHL(); L.ink.clear(qInk); });
      async function ringTag(tag) {
        if (!paper.byTag(tag).length) { S.unfold = true; S.ringUnfold = true; fitPaper(); }
        await wait(560);
        if (!S.alive) return;
        const r = paper.rectOf(tag);
        if (r.width) L.ink.ring(qInk, r, { color: 'currentColor', cls: 'k-x', w: 2.2 });
      }

      /* ---------- blocks: each piece of the route draws its own stretch of ink ---------- */
      function block(cls) {
        const el = h('div', 'br-blk ' + cls);
        cv.appendChild(el);
        const svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('class', 'br-svg'); svg.setAttribute('aria-hidden', 'true');
        el.appendChild(svg);
        const b = { el, svg, draw() {} };
        blocks.push(b);
        return b;
      }
      const redrawAll = () => blocks.forEach((b) => b.draw({}));
      function geo(el, b) {
        const R = b.el.getBoundingClientRect(), q = el.getBoundingClientRect();
        return { top: q.top - R.top, bottom: q.bottom - R.top, left: q.left - R.left, right: q.right - R.left, w: q.width, h: q.height, cy: (q.top + q.bottom) / 2 - R.top };
      }
      const pth = (b, d, cls, dur, delay) => L.ink.path(b.svg, d, { color: 'currentColor', w: 2, dur: dur || 0, delay: delay || 0, cls });
      const dot = (b, x, y, cls, rad) => sv('circle', { cx: x, cy: y, r: rad || 4.2, class: 'br-dot ' + cls }, b.svg);
      function follow(el) {
        if (!el || !el.isConnected || S.mapView) return;
        const C = cv.getBoundingClientRect(), q = el.getBoundingClientRect();
        const top = q.top - C.top, bot = q.bottom - C.top, vh = scroll.clientHeight;
        let t = scroll.scrollTop;
        if (bot > t + vh - 10) t = bot - vh + 10;
        if (top < t + 4) t = Math.max(0, top - 4);
        if (Math.abs(t - scroll.scrollTop) > 1) scroll.scrollTo({ top: t, behavior: L.reduce ? 'auto' : 'smooth' });
      }
      const marks = () => mk.set(L.math.marksFor(S.steps));

      /* ---------- forks ---------- */
      function forkBlock(node) {
        const b = block('br-fork');
        b.node = node; b.locked = false;
        b.ask = h('div', 'br-ask'); b.ask.textContent = node.ask; b.el.appendChild(b.ask);
        b.list = h('div', 'br-opts'); b.el.appendChild(b.list);
        b.rows = node.opts.map((o) => mkRow(b, o, false));
        if (node.quiet) b.rows.push(mkRow(b, node.quiet, true));
        b.draw = (a) => drawFork(b, a || {});
        return b;
      }
      function mkRow(b, o, quiet) {
        const row = h('div', 'br-row' + (quiet ? ' quiet' : ''));
        const btn = h('button', 'br-opt'); btn.type = 'button';
        const t = h('span', 'br-optt'); btn.appendChild(t);
        btn.setAttribute('aria-label', o.label);
        row.appendChild(btn); b.list.appendChild(row);
        const r = { o, row, btn, t, quiet, state: 'open' };
        btn.addEventListener('click', () => choose(b, r));
        return r;
      }
      function rowCls(b) {
        b.rows.forEach((r) => {
          ['open', 'chosen', 'pencil', 'scar', 'dead'].forEach((s) => r.row.classList.toggle('is-' + s, r.state === s));
          r.btn.disabled = r.state !== 'open' || b.locked;
        });
      }
      function drawFork(b, a) {
        L.ink.clear(b.svg);
        const H = b.el.offsetHeight;
        const J = geo(b.ask, b).bottom + 6;
        pth(b, `M${TX},0 L${TX},${J}`, 'k-trunk', a.trunk ? 240 : 0);
        sv('circle', { cx: TX, cy: J, r: 3.2, class: 'br-dot d-on' }, b.svg);
        let k = 0;
        b.rows.forEach((r) => {
          const y = geo(r.row, b).cy; r.y = y;
          const d = `M${TX},${J} C${TX},${J + (y - J) * 0.62} ${TX + (EX - TX) * 0.22},${y} ${EX},${y}`;
          let cls = r.quiet ? 'k-quiet' : ({ open: 'k-branch', chosen: 'k-ink', dead: 'k-ink', pencil: 'k-pencil', scar: 'k-pencil' })[r.state];
          if (a.chosen === r) cls = 'k-branch';
          if (a.fade && r.state === 'pencil') cls += ' k-fade';
          pth(b, d, cls, a.branches && !r.quiet ? 380 : 0, a.branches ? 140 + k * 120 : 0);
          if (r.quiet && r.state !== 'chosen' && a.chosen !== r) { /* dotted already */ }
          if (a.chosen === r) pth(b, d, 'k-ink', 320, 0);
          const dc = r.quiet ? 'd-quiet' : ({ open: 'd-open', chosen: 'd-on', dead: 'd-on', pencil: 'd-pencil', scar: 'd-pencil' })[r.state];
          dot(b, EX, y, dc, r.quiet ? 3 : 4.4);
          if (r.state === 'scar') L.ink.cross(b.svg, EX, y, { color: 'currentColor', cls: 'k-x', w: 2.2, dur: a.scar === r ? 280 : 0 });
          k++;
        });
        const c = b.rows.find((r) => r.state === 'chosen');
        if (c && b.locked) pth(b, `M${EX},${c.y} C${EX - 36},${c.y + 10} ${TX},${H - 36} ${TX},${H}`, 'k-trunk', a.cont ? 420 : 0, a.cont ? 260 : 0);
        const dd = b.rows.find((r) => r.state === 'dead' && r.cons);
        b.el.classList.toggle('has-dead', !!dd);
        if (dd) drawCons(b, dd, EX, CLF, a);
      }
      function drawCons(b, r, fromX, CL, a) {
        const g = geo(r.cons, b);
        const end = r.deadAt ? geo(r.deadAt, b).top + 2 : g.bottom - 6;
        const d = `M${fromX},${r.y} C${fromX + 4},${r.y + 16} ${CL},${g.top - 8} ${CL},${g.top + 8} L${CL},${end}`;
        r.consPath = pth(b, d, r.deadShown ? 'k-dead' + (a.redden ? ' k-redden' : '') : 'k-ink', a.consPath ? 520 : 0, 0);
        r.bar = null;
        if (r.deadShown) r.bar = pth(b, `M${CL - 11},${end} L${CL + 11},${end}`, 'k-bar', a.bar ? 200 : 0, a.bar ? 120 : 0);
      }

      async function enterFork(node) {
        const b = forkBlock(node);
        b.rows.forEach((r, k) => L.ink.write(r.t, hw(r.o.label), { cps: 44, pen: false, delay: 260 + k * 130, html: true }));
        rowCls(b);
        b.draw({ trunk: true, branches: true });
        requestAnimationFrame(() => b.ask.classList.add('in'));
        S.focus = b.el; follow(b.el);
        return b;
      }

      async function choose(b, r) {
        if (b.locked || S.busy || S.done || r.state !== 'open') return;
        S.busy = true;
        L.buzz(8); L.sound('tick');
        if (!S.started) { S.started = true; fitPaper(); }
        b.rows.forEach((q) => { if (q !== r && q.state === 'open') q.state = 'pencil'; });
        const o = r.o;
        if (o.ok || o.solo) {
          r.state = 'chosen'; b.locked = true; rowCls(b);
          b.draw({ chosen: r, cont: true, fade: true });
          if (o.confirm) hilite(o.confirm);
          await wait(720);
          S.busy = false;
          if (S.alive) o.then();
          return;
        }
        r.state = 'dead'; rowCls(b);
        const cons = h('div', 'br-cons'); r.row.after(cons); r.cons = cons;
        const played = o.cons(cons);
        b.draw({ chosen: r, fade: true, consPath: true });
        S.focus = cons; setTimeout(() => follow(cons), 60);
        await played;
        if (!S.alive) return;
        S.dead++;
        await deadEnd(b, r, o.note, o.ring, 'Back to the fork');
      }

      async function deadEnd(b, r, note, ring, backLabel) {
        const nb = h('div', 'br-deadnote'); r.cons.appendChild(nb); r.deadAt = nb;
        r.deadShown = true;
        b.draw({ bar: true, redden: true });
        L.sound('bad'); L.buzz(14);
        if (ring) ringTag(ring);
        const n = L.note(nb, hw(note), { color: 'red', size: 32, cps: 40, html: true });
        S.focus = r.cons; follow(r.cons);
        await n.done;
        if (!S.alive) return;
        const back = h('button', 'br-back', '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M8 4 L3 9 L8 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M3.5 9 H12 a5 5 0 0 1 5 5 v1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' + backLabel);
        back.type = 'button';
        nb.appendChild(back);
        b.draw({});
        follow(r.cons);
        S.busy = false;
        back.addEventListener('click', () => retract(b, r), { once: true });
      }

      async function retract(b, r) {
        if (S.busy) return;
        S.busy = true;
        L.sound('tick');
        const p = r.consPath;
        if (p && !L.reduce) {
          const len = p.getTotalLength();
          p.style.transition = 'none'; p.style.strokeDasharray = len; p.style.strokeDashoffset = '0';
          p.getBoundingClientRect();
          p.style.transition = 'stroke-dashoffset .46s cubic-bezier(.5,0,.3,1)';
          p.style.strokeDashoffset = String(len);
          if (r.bar) r.bar.style.opacity = '0';
        }
        r.cons.classList.add('going');
        await wait(440);
        const cons = r.cons;
        cons.style.height = cons.offsetHeight + 'px';
        cons.getBoundingClientRect();
        cons.classList.add('shut');
        cons.style.height = '0px';
        r.cons = null; r.deadAt = null; r.deadShown = false;
        r.state = 'fading';
        if (!b.isType) b.rows.forEach((q) => { if (q.state === 'pencil') q.state = 'open'; });
        if (b.isType) lineCls(r); else rowCls(b);
        const t0 = performance.now();
        await new Promise((res) => {
          const tick = () => { if (!S.alive) return res(); b.draw({}); if (performance.now() - t0 < 400 && !L.reduce) requestAnimationFrame(tick); else res(); };
          requestAnimationFrame(tick);
        });
        cons.remove();
        r.state = 'scar';
        if (b.isType) lineCls(r); else rowCls(b);
        b.draw({ scar: r });
        if (S.ringUnfold) { S.unfold = false; S.ringUnfold = false; fitPaper(); }
        L.ink.clear(qInk);
        S.busy = false;
        if (b.isType) {
          const nr = addLine(b, r.prefix);
          b.draw({});
          L.ink.write(nr.pre, nr.prefix, { cps: 30, pen: false });
          activate(b, nr);
        } else { S.focus = b.el; follow(b.el); }
      }

      /* ---------- typed lines: the results are always the student's own ---------- */
      function typeBlock(cls, judge, onOk) {
        const b = block('br-type ' + (cls || ''));
        b.isType = true; b.rows = []; b.ok = false; b.judge = judge; b.onOk = onOk;
        b.draw = (a) => drawType(b, a || {});
        return b;
      }
      function addLine(b, prefix) {
        const row = h('div', 'br-line');
        const pre = h('span', 'br-pre');
        const ans = h('button', 'br-ans', PH); ans.type = 'button';
        ans.setAttribute('aria-label', (prefix ? prefix + ' ' : '') + 'write your answer');
        row.append(pre, ans);
        const anchor = b.foot && b.foot.isConnected ? b.foot : null;
        if (anchor) b.el.insertBefore(row, anchor); else b.el.appendChild(row);
        const r = { row, pre, ans, prefix: prefix || '', value: '', state: 'open' };
        b.rows.push(r);
        ans.addEventListener('click', () => activate(b, r));
        return r;
      }
      function lineCls(r) { ['open', 'ok', 'scar', 'dead', 'fading'].forEach((s) => r.row.classList.toggle('is-' + s, r.state === s)); }
      function drawType(b, a) {
        L.ink.clear(b.svg);
        const H = b.el.offsetHeight;
        b.rows.forEach((r) => { r.y = geo(r.ans, b).top + Math.min(24, geo(r.ans, b).h / 2); });
        const last = b.rows[b.rows.length - 1];
        const lastY = last ? last.y : 0;
        if (b.ok) {
          if (a.ext) { pth(b, `M${TX},0 L${TX},${lastY}`, 'k-trunk', 0); pth(b, `M${TX},${lastY} L${TX},${H}`, 'k-trunk', 300, 200); }
          else pth(b, `M${TX},0 L${TX},${H}`, 'k-trunk', 0);
        } else pth(b, `M${TX},0 L${TX},${lastY}`, 'k-trunk', a.trunk ? 300 : 0);
        b.rows.forEach((r) => {
          const dc = { open: 'd-open', ok: 'd-on', dead: 'd-on', scar: 'd-pencil', fading: 'd-pencil' }[r.state];
          dot(b, TX, r.y, dc);
          const g = geo(r.ans, b);
          if (r.state === 'ok') L.ink.tick(b.svg, Math.min(g.right + 16, b.el.clientWidth - 14), r.y, { color: 'currentColor', cls: 'k-tick', dur: a.tick === r ? 300 : 0 });
          if (r.state === 'scar') {
            const tg = r.ans.querySelector('.inkw') || r.ans;
            const q = geo(tg, b);
            L.ink.strike(b.svg, { left: q.left + 2, top: q.top, width: Math.max(24, q.w - 4), height: q.h }, { color: 'currentColor', cls: 'k-x', w: 2.2, dur: a.scar === r ? 300 : 0 });
          }
          if (r.state === 'dead' && r.cons) drawCons(b, r, TX, CLT, a);
        });
      }
      function clearInline(b) { b.el.querySelectorAll('.br-inote').forEach((n) => n.remove()); }
      function inlineNote(b, r, text) {
        clearInline(b);
        const n = h('div', 'br-inote'); r.row.after(n);
        L.ink.write(n, hw(text), { cps: 46, pen: false, html: true });
        b.draw({});
        setTimeout(() => follow(n), 40);
      }
      function activate(b, r) {
        if (r.state !== 'open' || S.busy || S.done) return;
        if (S.active && S.active !== r) S.active.ans.classList.remove('on');
        S.active = r; r.ans.classList.add('on');
        L.typed(r.ans, r.value, 'tap to write');
        L.keypad.open({
          value: r.value,
          onChange(v) { r.value = v; L.typed(r.ans, v, 'type it'); if (b.el.querySelector('.br-inote') && v) clearInline(b); b.draw({}); },
          onEnter(v) { submit(b, r, v); },
          onClose() { r.ans.classList.remove('on'); if (r.state === 'open') r.ans.innerHTML = r.value ? L.fmt(spaced(r.value)) : PH; if (S.active === r) S.active = null; b.draw({}); }
        });
        S.focus = r.row;
        setTimeout(() => follow(b.foot && b.foot.isConnected ? b.foot : r.row), 340);
      }
      async function submit(b, r, v) {
        if (S.busy || !String(v).trim()) return;
        const res = b.judge(v, r);
        if (res.inline) { inlineNote(b, r, res.inline); L.sound('bad'); L.buzz(12); return; }
        clearInline(b);
        L.keypad.close();
        r.ans.innerHTML = '';
        const shown = h('span', 'br-done'); shown.innerHTML = L.fmt(spaced(res.show || v)); shown.classList.add('inkw');
        r.ans.appendChild(shown);
        if (res.ok && res.calc != null) L.calc(r.ans, res.calc);   // a right substitution: the calculator gives the value
        if (res.ok) {
          r.state = 'ok'; lineCls(r);
          L.sound('good'); L.buzz(10);
          b.draw({ tick: r });
          await b.onOk(res, r, v);
          return;
        }
        S.busy = true;
        r.state = 'dead'; lineCls(r);
        const cons = h('div', 'br-cons'); r.row.after(cons); r.cons = cons;
        const played = res.cons(cons);
        b.draw({ consPath: true });
        S.focus = cons; setTimeout(() => follow(cons), 60);
        await played;
        if (!S.alive) return;
        S.dead++;
        await deadEnd(b, r, res.note, res.ring, 'Try that line again');
      }

      /* a line the route writes for the student, from what they've already produced */
      function autoLine(text) {
        const b = block('br-auto');
        const t = h('div', 'br-autot'); b.el.appendChild(t);
        b.draw = (a) => {
          L.ink.clear(b.svg);
          const H = b.el.offsetHeight, y = geo(t, b).top + 22;
          pth(b, `M${TX},0 L${TX},${H}`, 'k-trunk', a && a.trunk ? 420 : 0);
          dot(b, TX, y, 'd-on');
        };
        const p = L.ink.write(t, text, { cps: 24 });
        b.draw({ trunk: true });
        S.focus = b.el; follow(b.el);
        return p.then(() => ({ b, el: t }));
      }

      /* ---------- what a wrong choice leads to ---------- */
      function contentW(cons) { const cs = getComputedStyle(cons); return cons.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight); }
      function lines(cons, list, start) {
        let t = start || 0;
        const ps = list.map((txt) => {
          const d = h('div', 'br-cl'); cons.appendChild(d);
          const p = L.ink.write(d, hw(txt), { cps: 34, pen: false, delay: t, html: true });
          t += (txt.length / 34) * 1000 + 160;
          return p;
        });
        return { done: Promise.all(ps), t };
      }
      /* a small hand-drawn graph of Q(x). o: {yr, tangent:{x,label}, roots:[x], pts:[[x,y]], q:{x,y}, hline:{y,label}, vline:x, pt:{x,y,label}, hollow:[x,y], label} */
      function graph(cons, o, start) {
        const W = Math.max(150, Math.min(232, contentW(cons))), Hh = 104;
        const svg = sv('svg', { class: 'br-g', width: W, height: Hh, viewBox: `0 0 ${W} ${Hh}`, 'aria-hidden': 'true' });
        cons.appendChild(svg);
        const xr = [-0.5, 7.6], yr = o.yr || [-6, 15];
        const X = (x) => 8 + (x - xr[0]) / (xr[1] - xr[0]) * (W - 16);
        const Y = (y) => Hh - 6 - (y - yr[0]) / (yr[1] - yr[0]) * (Hh - 12);
        const cid = 'brg' + (++gid);
        const defs = sv('defs', {}, svg);
        sv('rect', { x: 0, y: 0, width: W, height: Hh }, sv('clipPath', { id: cid }, defs));
        const P = (d, cls, dur, dl, clip) => {
          const dashed = /g-dash|g-thin/.test(cls);
          const e = L.ink.path(svg, d, { color: 'currentColor', w: 1.8, dur: dashed ? 0 : dur, delay: start + dl, cls: cls + (dashed ? ' g-fade' : '') });
          if (dashed) e.style.animationDelay = (start + dl) + 'ms';
          if (clip) e.setAttribute('clip-path', 'url(#' + cid + ')');
          return e;
        };
        const T = (x, y, txt, dl, cls, anchor) => { const e = sv('text', { x, y, class: 'g-t ' + (cls || ''), 'text-anchor': anchor || 'start' }, svg); e.textContent = txt; e.style.animationDelay = (start + dl) + 'ms'; return e; };
        const D = (x, y, cls, dl, rad) => { const e = sv('circle', { cx: X(x), cy: Y(y), r: rad || 3.4, class: 'g-pop ' + cls }, svg); e.style.animationDelay = (start + dl) + 'ms'; return e; };
        P(`M${X(xr[0])},${Y(0)} L${X(xr[1])},${Y(0)}`, 'g-axis', 260, 0);
        P(`M${X(0)},${Y(yr[0])} L${X(0)},${Y(yr[1])}`, 'g-axis', 260, 60);
        T(X(xr[1]) - 8, Y(0) - 4, 'x', 200, 'g-ax');
        const pts = [];
        for (let x = 0; x <= 7.0001; x += 0.25) pts.push([X(x), Y(L.Q(x))]);
        P(L.smooth(pts), 'g-curve', 640, 220, true);
        const t = 900;
        if (o.roots) o.roots.forEach((rx, i) => { D(rx, 0, 'g-pt', t + i * 140); L.ink.ring(svg, { left: X(rx) - 4, top: Y(0) - 4, width: 8, height: 8 }, { color: 'currentColor', cls: 'g-ring', w: 1.5, delay: start + t + 120 + i * 140, dur: 360 }); });
        if (o.pts) o.pts.forEach((p, i) => D(p[0], p[1], 'g-blue', t + i * 110));
        if (o.q) T(X(o.q.x), Y(o.q.y), '?', t + 500, 'g-big');
        if (o.vline != null) P(`M${X(o.vline)},${Y(yr[0])} L${X(o.vline)},${Y(yr[1])}`, 'g-dash', 300, t, true);
        if (o.hline) { P(`M${X(0)},${Y(o.hline.y)} L${X(7.3)},${Y(o.hline.y)}`, 'g-dash', 360, t + 100, true); }
        if (o.hollow) D(o.hollow[0], o.hollow[1], 'g-hollow', t + 380, 3.8);
        if (o.pt) {
          D(o.pt.x, o.pt.y, 'g-pt', t + 320, 3.8);
          if (o.pt.label) {
            if (o.pt.left) T(X(o.pt.x) - 9, Math.min(Hh - 4, Y(o.pt.y) + 5), o.pt.label, t + 420, '', 'end');
            else T(Math.min(W - 60, X(o.pt.x) + 8), Math.max(14, Math.min(Hh - 4, Y(o.pt.y) + (o.pt.below ? 18 : -10))), o.pt.label, t + 420);
          }
        }
        if (o.tangent) {
          const x0 = o.tangent.x, y0 = L.Q(x0), m = L.Qp(x0), dx = 0.95;
          P(`M${X(x0 - dx)},${Y(y0 - m * dx)} L${X(x0 + dx)},${Y(y0 + m * dx)}`, 'g-tan', 360, t, true);
          D(x0, y0, 'g-pt', t + 300);
          // put the words where the tangent isn't: under it near the top of the box, else along the top
          const nearTop = Y(y0) < 40, side = m > 0.5 ? 1 : m < -0.5 ? -1 : 0;
          const lx = nearTop ? X(x0) + side * 34 : X(x0) - side * 30;
          T(Math.max(30, Math.min(W - 30, lx)), nearTop ? Y(y0) + 24 : 15, o.tangent.label, t + 380, '', 'middle');
        }
        if (o.label) T(o.label.x, o.label.y, o.label.text, t + 300);
        return t + 700;
      }
      /* a hand-drawn number line from 0 to 7 with a value on it */
      function numberLine(cons, v, start) {
        const W = Math.max(170, Math.min(240, contentW(cons))), Hh = 58;
        const svg = sv('svg', { class: 'br-g br-nl', width: W, height: Hh, viewBox: `0 0 ${W} ${Hh}`, 'aria-hidden': 'true' });
        cons.appendChild(svg);
        const lo = Math.min(-0.6, v - 0.9), hi = Math.max(7.6, v + 0.9);
        const X = (x) => 12 + (x - lo) / (hi - lo) * (W - 24), y = 30;
        const P = (d, cls, dur, dl) => L.ink.path(svg, d, { color: 'currentColor', w: 1.8, dur, delay: start + dl, cls });
        P(`M${X(lo)},${y} L${X(hi)},${y}`, 'g-axis g-thin', 300, 0);
        P(`M${X(0)},${y} L${X(7)},${y}`, 'g-curve g-thick', 380, 120);
        for (let i = 0; i <= 7; i++) P(`M${X(i)},${y - 4} L${X(i)},${y + 4}`, 'g-axis', 60, 300 + i * 30);
        [[0, '0'], [7, '7']].forEach(([x, s]) => { const e = sv('text', { x: X(x) - 4, y: y + 22, class: 'g-t g-ink' }, svg); e.textContent = s; e.style.animationDelay = (start + 420) + 'ms'; });
        const inside = v >= 0 && v <= 7;
        const c = sv('circle', { cx: X(v), cy: y, r: 5, class: 'g-pop ' + (inside ? 'g-blue' : 'g-pt') }, svg); c.style.animationDelay = (start + 700) + 'ms';
        const tl = sv('text', { x: Math.max(2, Math.min(W - 50, X(v) - 14)), y: y - 11, class: 'g-t ' + (inside ? 'g-bluet' : '') }, svg);
        tl.textContent = 'x = ' + num(v); tl.style.animationDelay = (start + 760) + 'ms';
        return start + 1000;
      }
      const after = (ms) => new Promise((res) => setTimeout(res, L.reduce ? 0 : ms));

      /* ---------- the route ---------- */
      const NODES = {
        A: () => ({
          ask: 'What do you do first?',
          opts: [
            { label: 'Set Q(x) = 0', note: 'Those are where the profit is zero, where the curve crosses the axis. Neither of them is the top.',
              cons(c) { const l = lines(c, ['−1.5x² + 9.6x − 3.5 = 0', 'x = (−9.6 ± √71.16) ÷ (−3)', 'x ≈ 0.39  or  x ≈ 6.01']); const t = graph(c, { roots: [0.39, 6.01], label: { x: 70, y: 98, text: 'profit = 0 here' } }, l.t); return Promise.all([l.done, after(t)]); } },
            { label: 'Differentiate Q(x)', ok: true, confirm: ['findQp'], then: () => go('B') },
            { label: 'Try values in a table', ring: 'hence', note: 'Close to the top, but where exactly? And “hence” on the paper means use what it told you to find first.',
              cons(c) {
                const tab = h('div', 'br-tab');
                tab.innerHTML = '<div><span>x</span><span>2</span><span>3</span><span>4</span><span>5</span></div><div><span>Q(x)</span><span>9.7</span><span>11.8</span><span>10.9</span><span>7</span></div>';
                c.appendChild(tab);
                tab.querySelectorAll('span').forEach((s, i) => { s.style.animationDelay = (i % 5) * 140 + Math.floor(i / 5) * 60 + 'ms'; });
                const t = graph(c, { pts: [[2, 9.7], [3, 11.8], [4, 10.9], [5, 7]], q: { x: 3.25, y: 14.2 } }, 700);
                return after(t);
              } }
          ],
          quiet: { label: 'or I’ll write it myself', solo: true, then: () => go('SOLO') }
        }),
        C: () => ({
          ask: 'You have the slope. Now what?',
          opts: [
            { label: 'Put x = 0 into Q′(x)', note: 'That’s the slope at the very start: still going uphill. The top isn’t at the start.',
              cons(c) { const l = lines(c, ['Q′(0) = ' + subX(S.d, 0) + ' = 9.6']); const t = graph(c, { tangent: { x: 0, label: 'uphill' } }, l.t); return Promise.all([l.done, after(t)]); } },
            { label: 'Set Q′(x) = Q(x)', note: 'That finds where the slope and the profit happen to be equal. It says nothing about the top.',
              cons(c) { const l = lines(c, [S.d + ' = −1.5x² + 9.6x − 3.5', '1.5x² − 12.6x + 13.1 = 0', 'x ≈ 1.22  or  x ≈ 7.18']); return l.done; } },
            { label: 'Set Q′(x) = 0', ok: true, confirm: ['maxQ'], then: async () => {
              const a = await autoLine(S.d + ' = 0');
              if (!S.alive) return;
              S.steps.add('zero'); marks();
              S.work.push({ text: S.d + ' = 0', el: a.el, box: 'i' });
              await wait(300); go('D');
            } }
          ]
        }),
        E: () => ({
          ask: 'Is that value allowed?',
          opts: [
            { label: 'Yes, it’s between 0 and 7', ok: true, then: () => go('F') },
            { label: 'No', ring: 'range', note: 'Look where it lands. Then read the range on the paper again.',
              cons(c) { return after(numberLine(c, S.x, 0)); } }
          ]
        }),
        F: () => ({
          ask: 'The maximum value is…',
          opts: [
            { label: 'Q′(' + S.xs + ')', note: '= 0: that’s the slope at the top. A best profit of nothing?',
              cons(c) { const l = lines(c, ['Q′(' + S.xs + ') = ' + subX(S.d, S.xs) + ' = 0']); const t = graph(c, { tangent: { x: S.x, label: 'slope 0' } }, l.t); return Promise.all([l.done, after(t)]); } },
            { label: 'Q(' + S.xs + ')', ok: true, confirm: ['maxVal'], then: () => go('G') },
            { label: 'Q(7)', note: 'x = 7 is the most phones, not the most profit. That’s a loss of 9.8 million.',
              cons(c) { const l = lines(c, ['Q(7) = −1.5(7)² + 9.6(7) − 3.5', '= −9.8']); const t = graph(c, { yr: [-12, 15], pt: { x: 7, y: -9.8, label: 'a loss', left: true } }, l.t); return Promise.all([l.done, after(t)]); } }
          ]
        }),
        H: () => ({
          ask: 'So 11.86 means…',
          opts: [
            { label: '11.86 phones', ring: 'eur', note: 'Q(x) is the profit, not the phones. Read the brackets after it on the paper.', cons(c) { return lines(c, ['the best profit is 11.86 phones?']).done; } },
            { label: '€11.86', ring: 'eur', note: 'That would buy you lunch. Read the brackets after “profit” on the paper.', cons(c) { return lines(c, ['the best profit is €11.86?']).done; } },
            { label: '€11.86 million', ok: true, confirm: ['maxVal'], then: async () => {
              const a = await autoLine('Max profit = €11.86 million');
              if (!S.alive) return;
              S.work.push({ text: 'Max profit = €11.86 million', el: a.el, box: 'ii' });
              finish();
            } }
          ]
        })
      };

      async function go(id) {
        if (!S.alive) return;
        S.cur = id;
        if (id === 'A' || id === 'C' || id === 'E' || id === 'F' || id === 'H') {
          if (id === 'F') { S.part = 'ii'; fitPaper(); }
          await enterFork(NODES[id]());
          return;
        }
        if (id === 'B') {
          const b = typeBlock('', judgeB, async (res, r) => {
            S.d = res.rhs; S.steps.add('diff'); marks();
            S.work.push({ text: 'Q′(x) = ' + S.d, el: r.row, box: 'i' });
            b.ok = true; b.draw({ ext: true });
            await wait(620); go('C');
          });
          startLine(b, 'Q′(x) =');
          return;
        }
        if (id === 'D') {
          hilite(['valx']);
          const b = typeBlock('', judgeD, async (res, r) => {
            S.x = res.value; S.xs = num(res.value); S.steps.add('solve'); marks();
            const plain = /^−?[0-9.]+$/.test(res.shown);
            S.work.push({ text: 'x = ' + spaced(res.shown) + (plain ? '' : ' = ' + S.xs), el: r.row, box: 'i' });
            b.ok = true; b.draw({ ext: true });
            await wait(620); go('E');
          });
          startLine(b, 'x =');
          return;
        }
        if (id === 'G') {
          const b = typeBlock('', judgeG, async (res, r) => {
            S.work.push({ text: (r.prefix === '=' ? '= ' : 'Q(' + S.xs + ') = ') + spaced(res.shown) + (res.calc != null ? ' = ' + String(+res.calc.toFixed(4)) : ''), el: r.row, box: 'ii' });
            if (res.more) {
              await wait(380);
              const nr = addLine(b, '=');
              b.draw({});
              L.ink.write(nr.pre, '=', { cps: 20, pen: false });
              activate(b, nr);
              return;
            }
            S.steps.add('value'); marks();
            b.ok = true; b.draw({ ext: true });
            await wait(620); go('H');
          });
          startLine(b, 'Q(' + S.xs + ') =');
          return;
        }
        if (id === 'SOLO') solo();
      }
      function startLine(b, prefix) {
        const r = addLine(b, prefix);
        L.ink.write(r.pre, prefix, { cps: 26, pen: true });
        b.draw({ trunk: true });
        S.focus = r.row; follow(b.el);
        setTimeout(() => { if (S.alive && r.state === 'open' && !S.busy) activate(b, r); }, L.reduce ? 0 : 650);
      }

      /* judging each typed result (Lab.math does the maths; this decides what a wrong one leads to) */
      const strip0 = (v, re) => String(v).replace(re, '');
      function judgeB(v) {
        const rhs = strip0(v, /^Q′\(x\)=/);
        const res = L.math.judge('Q′(x)=' + rhs);
        if (res.ok && res.step === 'diff') return { ok: true, rhs: spaced(rhs), show: rhs };
        if (res.kind === 'syntax') return { inline: res.note };
        if (res.step !== 'diff') return { inline: 'First say what Q′(x) is: differentiate each term of Q(x).' };
        const segs = L.math.read(rhs);
        const g = segs && segs[segs.length - 1];
        const q = g ? L.math.quad((x) => L.math.ev(g, x)) : null;
        const rs = q ? L.math.roots(q) : [];
        const root = Array.isArray(rs) && rs.length ? (rs.find((x) => x >= 0 && x <= 7) ?? rs[0]) : null;
        const inRange = root != null && root >= -0.3 && root <= 7.3;
        return {
          ok: false, show: rhs,
          note: res.note + (inRange ? ' At x = ' + num(root) + ' the curve isn’t flat, so it isn’t the top.' : ''),
          cons(c) {
            const ls = [spaced(rhs) + ' = 0'];
            if (root != null) ls.push('x ' + (Math.abs(root - r2(root)) > 1e-9 ? '≈ ' : '= ') + num(root));
            else ls.push('no x makes that 0');
            const l = lines(c, ls);
            if (!inRange) return l.done;
            const t = graph(c, { tangent: { x: root, label: 'not flat' } }, l.t);
            return Promise.all([l.done, after(t)]);
          }
        };
      }
      function judgeD(v) {
        const rhs = strip0(v, /^x=/);
        const res = L.math.judge('x=' + rhs);
        if (res.ok && res.step === 'solve') return { ok: true, value: res.value, shown: rhs, show: rhs };
        if (res.kind === 'syntax') return { inline: res.note };
        if (res.value == null || !isFinite(res.value)) return { inline: res.note || 'Solve ' + S.d + ' = 0 for x.' };
        const xv = res.value;
        return {
          ok: false, show: rhs, note: res.note,
          cons(c) { const l = lines(c, ['check: ' + subX(S.d, num(xv)) + ' = ' + num(L.Qp(xv))]); const t = numberLine(c, xv, l.t); return Promise.all([l.done, after(t)]); }
        };
      }
      function judgeG(v) {
        const rhs = strip0(v, /^Q\([0-9.]+\)=/);
        const res = L.math.judge('Q(' + S.xs + ')=' + rhs);
        if (res.ok && res.step === 'value') return { ok: true, shown: rhs, show: rhs, calc: res.kind === 'subst' ? res.value : null };
        if (res.kind === 'syntax') return { inline: res.note };
        if (res.kind === 'slope') return { inline: res.note };
        const val = res.value;
        if (val == null || !isFinite(val)) return { inline: res.note || 'Put ' + S.xs + ' in for x in Q(x).' };
        return {
          ok: false, show: rhs, note: res.note + ' Your point should sit on the curve.',
          cons(c) {
            const lo = Math.min(-6, val - 4), hi = Math.max(15, val + 6);
            const t = graph(c, { yr: [lo, hi], vline: S.x, hline: { y: val }, pt: { x: S.x, y: val, label: 'yours: ' + num(val), below: val < 5 }, hollow: [S.x, L.Q(S.x)] }, 0);
            return after(t);
          }
        };
      }

      /* ---------- "I'll write it myself": blank lines, judged as they come ---------- */
      function solo() {
        S.solo = true; hilite([]);
        const b = typeBlock('br-solo', (v) => {
          const res = L.math.judge(v);
          if (res.ok) return { ok: true, step: res.step, show: v, calc: res.kind === 'subst' ? res.value : null };
          return { inline: res.note || 'Not quite. Check that line again.' };
        }, async (res, r) => {
          if (['diff', 'zero', 'solve', 'value'].includes(res.step)) { S.steps.add(res.step); marks(); }
          S.work.push({ text: spaced(res.show) + (res.calc != null ? ' = ' + String(+res.calc.toFixed(4)) : ''), el: r.row, box: 'solo' });
          if (!b.foot) {
            b.foot = h('div', 'br-foot');
            const up = h('button', 'lab-btn lab-btn--ghost br-handup', 'Hand it up'); up.type = 'button';
            up.addEventListener('click', () => finish());
            b.foot.appendChild(up); b.el.appendChild(b.foot);
          }
          if (S.steps.has('value') && S.steps.size === 4) { b.ok = true; b.draw({ ext: true }); await wait(500); finish(); return; }
          await wait(260);
          const nr = addLine(b, '');
          b.draw({});
          activate(b, nr);
        });
        const head = h('div', 'br-solohead', 'Your working, checked line by line');
        b.el.appendChild(head);
        const r = addLine(b, '');
        b.draw({ trunk: true });
        S.focus = b.el; follow(b.el);
        setTimeout(() => activate(b, r), L.reduce ? 0 : 400);
      }

      /* ---------- the end: the route collapses into the working a marker sees ---------- */
      async function finish() {
        if (S.done) return;
        S.done = true;
        L.keypad.close();
        await wait(520);
        if (!S.alive) return;
        hilite([]);
        const clean = h('div', 'br-clean');
        const head = h('div', 'br-cleanh', 'What the examiner sees');
        clean.appendChild(head);
        const groups = S.solo ? [['', 'solo']] : [['(i)', 'i'], ['(ii)', 'ii']];
        const items = [];
        groups.forEach(([label, key], gi) => {
          const box = h('div', 'br-box' + (gi === 0 ? ' first' : ''));
          if (label) box.appendChild(h('div', 'br-boxl', label));
          S.work.filter((w) => w.box === key).forEach((w) => { const e = h('div', 'br-cln'); e.innerHTML = L.fmt(w.text); box.appendChild(e); items.push({ w, e }); });
          clean.appendChild(box);
        });
        const th = h('button', 'br-thumb'); th.type = 'button'; th.setAttribute('aria-label', 'Look back over your route');
        const clone = cv.cloneNode(true); clone.classList.add('br-clone'); clone.setAttribute('inert', '');
        clone.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
        th.appendChild(clone);
        const thl = h('div', 'br-thumbl', 'your route');
        clean.append(th, thl);
        const noteHost = h('div', 'br-endnote'); clean.appendChild(noteHost);
        sheet.appendChild(clean);
        const k = 76 / cv.offsetWidth;
        clone.style.width = cv.offsetWidth + 'px';
        clone.style.transform = `scale(${k})`;
        const thH = Math.min(118, Math.max(60, cv.scrollHeight * k));
        th.style.height = thH + 'px';
        thl.style.top = (10 + thH + 6) + 'px';
        // fly each line from where it was written on the route to its place in the answer box
        items.forEach(({ w, e }) => {
          const a = w.el.getBoundingClientRect(), z = e.getBoundingClientRect();
          e.style.transition = 'none';
          e.style.transform = `translate(${a.left - z.left}px, ${a.top - z.top}px)`;
        });
        clean.getBoundingClientRect();
        sheet.classList.add('is-done');
        clean.classList.add('on');
        items.forEach(({ e }, i) => {
          e.style.transition = L.reduce ? 'none' : `transform .7s cubic-bezier(.3,.7,.2,1) ${120 + i * 90}ms`;
          e.style.transform = 'none';
        });
        mk.set(L.math.marksFor(S.steps));
        if (root.clientHeight > 640) { S.unfold = true; fitPaper(); }
        await wait(900 + items.length * 90);
        if (!S.alive) return;
        const msg = S.solo ? (S.steps.size === 4 ? 'All four steps, on your own. That’s 15.' : 'Hand it up when it says everything. Steps missing cost marks.')
          : (S.dead ? S.dead + (S.dead === 1 ? ' dead end' : ' dead ends') + ' on the way. Tap your route to look back at them.' : 'Straight there. Not one dead end.');
        L.note(noteHost, hw(msg), { color: 'red', size: 32, html: true });
        th.addEventListener('click', () => openMap(true));
      }
      const mapBack = h('button', 'lab-btn br-mapback', 'Back to the working'); mapBack.type = 'button';
      sheet.appendChild(mapBack);
      mapBack.addEventListener('click', () => openMap(false));
      function openMap(on) {
        S.mapView = on;
        sheet.classList.toggle('is-map', on);
        if (on) { scroll.scrollTop = 0; L.sound('tick'); }
      }

      /* ---------- keep it right as the stage changes size ---------- */
      let lastW = 0, lastH = 0;
      const ro = new ResizeObserver(() => {
        const w = root.clientWidth, hh = root.clientHeight;
        if (!w) return;
        if (Math.abs(hh - lastH) > 1) fitPaper();
        if (lastW && Math.abs(w - lastW) > 1) redrawAll();
        lastW = w; lastH = hh;
        clearTimeout(S.ft);
        S.ft = setTimeout(() => { if (S.alive) { redrawAll(); follow(S.focus); } }, 360);
      });
      ro.observe(root);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (S.alive) redrawAll(); });
      fitPaper();
      setTimeout(() => { if (S.alive) go('A'); }, L.reduce ? 0 : 480);

      return {
        pause() { /* the selector closes the keypad itself */ },
        resume() { fitPaper(); setTimeout(redrawAll, 30); },
        destroy() { S.alive = false; ro.disconnect(); if (S.active) L.keypad.close(); }
      };
    }
  });
})();
