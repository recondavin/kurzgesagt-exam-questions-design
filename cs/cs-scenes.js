// Computer Science scenes for the desk, added to the maths scene engine (maths/maths-scenes.js: the same building-up
// steps, where only what's new animates). Kinds (vocabulary in tools/cs/SCENES.md, every kind in tools/cs/gallery.html):
//   bits     place values over a row of bits: the bits set one by one, the total counting up (binary, two's
//            complement, hex nibbles)
//   gates    a logic circuit: AND, OR, NOT, NAND, NOR, XOR; the signals flow through, 1s lit; its truth table
//   cpu      the von Neumann machine: control unit, ALU, registers, RAM, the address, data and control buses; a value
//            travels each step of the fetch-decode-execute cycle
//   network  computers, routers, servers and the cloud; packets travel along the links
//   flow     a flowchart; a token follows the path through it
//   array    a list in boxes: comparisons, swaps, sorted parts, search pointers (lo, mid, hi)
//   db       database tables with their keys, a foreign key's link to its primary key, a query and its result
//   code     a program running a line at a time: the line running, its variables changing, what it prints
//   cycle    the stages of a process round a loop (the software development lifecycle), or down a waterfall
//   timeline dated events along a line (the history of computing)
//   cards    ideas side by side, with an icon each (benefits and risks, kinds of test, emerging technologies)
//   browser  a web page as the browser shows it (HTML: headings, paragraphs, form fields, buttons)
(function () {
  'use strict';
  var R = window.MathsRender;
  if (!R || !R.addKind) return;
  var K = R.sceneKit, el = K.el, txt = K.txt, svgBox = K.svgBox, clamp = K.clamp, list = K.list, tween = K.tween, ease = K.ease;
  var ON = '#FFC800', OFF = '#47555C';

  // ---------- bits ----------
  function bitsOf(v) {
    var n = +v.n || 8, out = [];
    if (v.bits != null) { var b = String(v.bits).replace(/\s+/g, ''); n = b.length; for (var i = 0; i < n; i++) out.push(+b[i]); return { n: n, bits: out }; }
    var val = Math.round(+v.value || 0);
    if (val < 0) val = Math.pow(2, n) + val; // two's complement
    for (var j = n - 1; j >= 0; j--) out.push((val >> j) & 1);
    return { n: n, bits: out };
  }
  function bits(v, q) {
    var B = bitsOf(v), n = B.n, b = B.bits, W = 520, gapN = v.hex ? 14 : 0;
    var cw = Math.min(56, (W - 40 - gapN * Math.max(0, n / 4 - 1)) / n), x0 = (W - (n * cw + gapN * (Math.ceil(n / 4) - 1))) / 2, H = v.hex ? 200 : 168;
    var s = svgBox(W, H, 'mx-bits'), KK = 'bits' + n + (v.signed ? 's' : '') + ':';
    var X = function (i) { return x0 + i * cw + (v.hex ? Math.floor(i / 4) * gapN : 0); };
    var weights = [];
    for (var i = 0; i < n; i++) weights.push((v.signed && i === 0 ? -1 : 1) * Math.pow(2, n - 1 - i));
    var hl = list(v.hl).map(Number), total = 0, terms = [];
    weights.forEach(function (w, i) {
      var g = el('g', { class: 'cs-place' + (b[i] ? ' is-on' : '') + (hl.indexOf(i) >= 0 ? ' is-hl' : '') }, s);
      // Over 8 bits the place values get long: with hex each nibble shows 8 4 2 1; otherwise they shrink to fit.
      var pv = v.hex && (n > 8 || v.nibbles) ? String(Math.pow(2, 3 - i % 4)) : (w < 0 ? '−' : '') + Math.abs(w), pt = txt(g, X(i) + cw / 2, 26, pv, 'cs-placet');
      if (pv.length * 8.4 > cw - 2) pt.style.fontSize = Math.max(8, (cw - 2) / (pv.length * .6)) + 'px';
      q.fade(g, KK + 'w' + i, 25, 300);
      var c = el('g', { class: 'cs-bit' + (b[i] ? ' is-on' : '') + (hl.indexOf(i) >= 0 ? ' is-hl' : '') }, s);
      el('rect', { x: X(i) + 3, y: 38, width: cw - 6, height: cw - 6, rx: Math.min(8, (cw - 6) / 4) }, c);
      var bt = txt(c, X(i) + cw / 2, 38 + (cw - 6) / 2 + 9 * Math.min(1, cw / 40), b[i], 'cs-bitt');
      if (cw < 40) bt.style.fontSize = Math.round(cw * .55) + 'px';
      if (b[i]) { total += w; terms.push((w < 0 ? '−' : '') + Math.abs(w)); }
    });
    // The bits go on left to right, each 1 lighting its place value.
    b.forEach(function (bit, i) {
      var c = s.querySelectorAll('.cs-bit')[i];
      c.style.transformBox = 'fill-box'; c.style.transformOrigin = 'center';
      q.anim(c, KK + 'b' + i + bit, bit ? 160 : 70, [{ opacity: 0, transform: 'rotateX(90deg)' }, { opacity: 1, transform: 'none' }], { duration: 300 });
    });
    if (v.show !== false) {
      var line = v.sum || (terms.length ? terms.join(' + ').replace(/\+ −/g, '− ') + ' = ' + total : '0');
      var st = txt(s, W / 2, 38 + cw + 26, line, 'cs-sumt');
      q.rise(st, KK + 'sum' + line, 200);
    }
    if (v.hex) {
      for (var k = 0; k < n; k += 4) {
        var nib = b.slice(k, k + 4), val = parseInt(nib.join(''), 2), hx = val.toString(16).toUpperCase();
        var g2 = el('g', { class: 'cs-nib' }, s), xa = X(k) + 3, xb = X(Math.min(n, k + 4) - 1) + cw - 3;
        el('path', { d: 'M' + xa + ' ' + (H - 52) + 'V' + (H - 44) + 'H' + xb + 'V' + (H - 52), class: 'cs-brace' }, g2);
        var nt = n > 8 ? (val < 10 ? hx : val + '→' + hx) : nib.join('') + ' = ' + val + (val < 10 ? '' : ' = ' + hx);
        var nibT = txt(g2, (xa + xb) / 2, H - 20, nt, 'cs-nibt');
        if (n > 8) nibT.style.fontSize = Math.min(15, cw * .62) + 'px';
        q.rise(g2, KK + 'nib' + k + hx, 260);
      }
    }
    if (v.label) txt(s, 12, H - 6, v.label, 'mx-axlab', 'start');
    return s;
  }

  // ---------- logic gates ----------
  var OPS = { AND: function (a) { return a.every(Boolean) ? 1 : 0; }, OR: function (a) { return a.some(Boolean) ? 1 : 0; }, NOT: function (a) { return a[0] ? 0 : 1; },
    NAND: function (a) { return a.every(Boolean) ? 0 : 1; }, NOR: function (a) { return a.some(Boolean) ? 0 : 1; }, XOR: function (a) { return a.filter(Boolean).length % 2; },
    XNOR: function (a) { return a.filter(Boolean).length % 2 ? 0 : 1; } };
  function gatePath(type, x, y, w, h, k) {
    var t = type.replace(/^N(?!OT)/, '').replace(/^X/, ''), my = y + h / 2;
    if (type === 'NOT') return 'M' + x + ' ' + y + 'L' + (x + w - 10 * (k || 1)) + ' ' + my + 'L' + x + ' ' + (y + h) + 'Z';
    if (t === 'AND') return 'M' + x + ' ' + y + 'H' + (x + w * .5) + 'A' + (w * .5) + ' ' + (h / 2) + ' 0 0 1 ' + (x + w * .5) + ' ' + (y + h) + 'H' + x + 'Z';
    return 'M' + x + ' ' + y + 'Q' + (x + w * .65) + ' ' + y + ' ' + (x + w) + ' ' + my + 'Q' + (x + w * .65) + ' ' + (y + h) + ' ' + x + ' ' + (y + h) + 'Q' + (x + w * .3) + ' ' + my + ' ' + x + ' ' + y + 'Z';
  }
  function gates(v, q) {
    var ins = Array.isArray(v.inputs) ? v.inputs.map(function (n) { return [n, null]; }) : Object.keys(v.inputs || {}).map(function (n) { return [n, v.inputs[n]]; });
    var G = v.gates || [], byId = {}, col = {}, val = {};
    ins.forEach(function (p) { col[p[0]] = 0; val[p[0]] = p[1] == null ? null : +p[1]; });
    G.forEach(function (g) { byId[g.id] = g; });
    var guard = 0;
    while (G.some(function (g) { return col[g.id] == null; }) && guard++ < 50) {
      G.forEach(function (g) { if (col[g.id] == null && g.in.every(function (x) { return col[x] != null; })) { col[g.id] = 1 + Math.max.apply(null, g.in.map(function (x) { return col[x]; })); var vs = g.in.map(function (x) { return val[x]; }); val[g.id] = vs.some(function (x) { return x == null; }) ? null : OPS[g.type](vs); } });
    }
    var depth = Math.max.apply(null, G.map(function (g) { return col[g.id] || 1; }).concat([1])), tableW = v.table ? 170 : 0;
    // Room for the names: inputs on the left (their value lights after them), outputs on the right.
    var CH = 10.8, inW = Math.max(10, Math.max.apply(null, ins.map(function (p) { return String(p[0]).length; }).concat([1])) * CH), ledX = 14 + inW + 14, shift = ledX - 38;
    var outNames = list(v.outName || 'Q').map(String), outW = Math.max.apply(null, outNames.map(function (t) { return t.length * CH; }).concat([10]));
    // The gates take the room there is (the user: "the gates are too small"): a column's width, less the wires between,
    // from 46 to 110 wide, then the output's light and name. k scales every part of a gate drawn at 58 wide.
    // Gates stacked in one column share the height too (the picture stays about 300 high), not below the old 40.
    var W = 520, cw = (W - tableW - 100 - shift - outW) / (depth + .17), gw = Math.max(46, Math.min(110, cw * .62)), gh = gw * .69;
    var most = Math.max.apply(null, [1].concat(G.map(function (g) { return G.filter(function (o) { return col[o.id] === col[g.id]; }).length; })));
    gh = Math.max(Math.min(40, gh), Math.min(gh, 250 / most - 14)); gw = gh / .69;
    var k = gw / 58, H = Math.max(190, ins.length * 58 + 40, most * (gh + 14) + 50);
    var s = svgBox(W, H, 'mx-gates'), KK = 'gates' + G.map(function (g) { return g.type + g.in.join(''); }).join(',') + ':';
    var pos = {}, perCol = {};
    ins.forEach(function (p, i) { pos[p[0]] = { x: ledX - 2, y: 30 + (i + .5) * ((H - 60) / ins.length), out: [ledX + 8, 30 + (i + .5) * ((H - 60) / ins.length)] }; });
    G.forEach(function (g) { var c = col[g.id]; (perCol[c] = perCol[c] || []).push(g); });
    Object.keys(perCol).forEach(function (c) {
      perCol[c].forEach(function (g, i) {
        // A gate sits level with the middle of its inputs where it can.
        var ys = g.in.map(function (x) { return pos[x] ? pos[x].y : H / 2; }), y = ys.reduce(function (a, b) { return a + b; }, 0) / ys.length;
        if (perCol[c].length > 1) y = 30 + (i + .5) * ((H - 60) / perCol[c].length);
        var x = 60 + shift + c * cw - cw * .45, xo = /^X/.test(g.type) ? 6 * k : 0;
        var bub = g.type === 'NOT' ? x + gw - 5 * k : /^N|^XN/.test(g.type) ? x + gw + 5 * k + xo : null;
        pos[g.id] = { x: x, y: y, bub: bub, out: [bub != null ? bub + 5 * k : x + gw + xo, y] };
      });
    });
    var wires = el('g', {}, s), parts = el('g', {}, s);
    // Inputs, with their values.
    ins.forEach(function (p) {
      var g = el('g', { class: 'cs-in' + (val[p[0]] ? ' is-on' : '') }, parts);
      txt(g, 14, pos[p[0]].y + 5, p[0], 'cs-gatet', 'start');
      if (val[p[0]] != null) { el('circle', { cx: ledX, cy: pos[p[0]].y, r: 9, class: 'cs-led' }, g); txt(g, ledX, pos[p[0]].y + 5, val[p[0]], 'cs-ledt'); }
      q.fade(g, KK + 'in' + p[0] + val[p[0]], 60);
    });
    G.forEach(function (g) {
      var P = pos[g.id], h = gh, gx = P.x, gy = P.y - h / 2, xo = /^X/.test(g.type) ? 6 * k : 0, grp = el('g', { class: 'cs-gate' + (val[g.id] ? ' is-on' : '') }, parts);
      el('path', { d: gatePath(g.type, gx + xo, gy, gw, h, k), class: 'cs-gatebody' }, grp);
      if (xo) el('path', { d: 'M' + gx + ' ' + gy + 'Q' + (gx + 17 * k) + ' ' + P.y + ' ' + gx + ' ' + (gy + h), class: 'cs-gateline' }, grp);
      if (P.bub != null) el('circle', { cx: P.bub, cy: P.y, r: 5 * k, class: 'cs-gatebody' }, grp);
      var gn = txt(grp, gx + (g.type === 'NOT' ? 18 * k : 26 * k) + xo, P.y + 4 * k, g.type, 'cs-gatename');
      gn.style.fontSize = Math.min(20, 11 * k).toFixed(1) + 'px';
      // A gate's number (the circuit builder lists its gates by number).
      if (g.n != null) txt(grp, gx + xo + 2, gy - 6, g.n, 'cs-gaten', 'start');
      q.pop(grp, KK + 'g' + g.id, 140, 400);
      // Wires in: from each input's output, across and up/down to this gate's input pins.
      g.in.forEach(function (src, k) {
        var S = pos[src], pinY = g.in.length === 1 ? P.y : gy + h * (k + 1) / (g.in.length + 1), mx = (S.out[0] + gx) / 2 + k * 6;
        var w = el('path', { d: 'M' + S.out[0] + ' ' + S.out[1] + 'H' + mx + 'V' + pinY + 'H' + (gx + xo + 4 * k), class: 'cs-wire' + (val[src] ? ' is-on' : val[src] === 0 ? ' is-off' : '') }, wires);
        q.draw(w, KK + 'w' + src + '>' + g.id + val[src], 420, 120);
      });
    });
    // The output(s).
    var outs = list(v.out || (G.length ? G[G.length - 1].id : null)).filter(function (o) { return pos[o]; });
    var oX = Math.min(W - tableW - 24 - outW, Math.max.apply(null, outs.map(function (o) { return pos[o].out[0]; }).concat([0])) + 28);
    outs.forEach(function (o, i) {
      var P = pos[o], ox = Math.max(P.out[0] + 16, oX), g = el('g', { class: 'cs-in' + (val[o] ? ' is-on' : '') }, parts);
      var w = el('path', { d: 'M' + P.out[0] + ' ' + P.out[1] + 'H' + (ox - 10), class: 'cs-wire' + (val[o] ? ' is-on' : val[o] === 0 ? ' is-off' : '') }, wires);
      q.draw(w, KK + 'wo' + o + val[o], 300, 80);
      var name = (v.outName && list(v.outName)[i]) || 'Q';
      if (val[o] != null) { el('circle', { cx: ox, cy: P.y, r: 11, class: 'cs-led' }, g); txt(g, ox, P.y + 5, val[o], 'cs-ledt'); }
      txt(g, ox + 16, P.y + 5, name, 'cs-gatet', 'start');
      q.pop(g, KK + 'o' + o + val[o], 200, 480);
    });
    // The truth table: every input combination, the current one lit.
    if (v.table) {
      var names = ins.map(function (p) { return p[0]; }), rows = [], tx = W - tableW + 6, rh = Math.min(22, (H - 40) / (Math.pow(2, names.length) + 1)), colw = (tableW - 12) / (names.length + 1);
      var o = list(v.out || G[G.length - 1].id)[0], tg = el('g', { class: 'cs-tt' }, s);
      names.concat([(v.outName && list(v.outName)[0]) || 'Q']).forEach(function (nm, j) { txt(tg, tx + colw * (j + .5), 26, nm, 'cs-ttt is-head'); });
      for (var r = 0; r < Math.pow(2, names.length); r++) {
        var vv = {}, cur = true;
        names.forEach(function (nm, j) { vv[nm] = (r >> (names.length - 1 - j)) & 1; if (val[nm] != null && val[nm] !== vv[nm]) cur = false; });
        var cols = Object.keys(perCol).map(Number).sort(function (a, b) { return a - b; });
        cols.forEach(function (c) { perCol[c].forEach(function (g) { vv[g.id] = OPS[g.type](g.in.map(function (x) { return vv[x]; })); }); });
        var y = 30 + (r + 1) * rh, row = el('g', { class: 'cs-ttrow' + (cur && names.every(function (nm) { return val[nm] != null; }) ? ' is-hl' : '') }, tg);
        el('rect', { x: tx, y: y - rh + 6, width: tableW - 12, height: rh, rx: 4 }, row);
        names.concat([o]).forEach(function (nm, j) { txt(row, tx + colw * (j + .5), y + 1, vv[nm], 'cs-ttt'); });
        rows.push(row);
      }
      q.fade(tg, KK + 'tt' + names.join(''), 200, 500);
    }
    return s;
  }

  // ---------- the CPU (von Neumann) ----------
  var CPU_AT = { cu: [30, 46, 120, 56], alu: [30, 150, 120, 56], pc: [176, 34, 104, 30], mar: [176, 74, 104, 30], mdr: [176, 114, 104, 30], cir: [176, 154, 104, 30], acc: [176, 194, 104, 30],
    ram: [380, 30, 128, 210], input: [30, 268, 110, 34], output: [160, 268, 110, 34], storage: [380, 268, 128, 34], cache: [30, 106, 120, 34] };
  var CPU_NAMES = { cu: 'Control unit', alu: 'ALU', pc: 'PC', mar: 'MAR', mdr: 'MDR', cir: 'CIR', acc: 'ACC', ram: 'RAM', input: 'Input', output: 'Output', storage: 'Storage', cache: 'Cache' };
  var BUS_Y = { address: 92, data: 132, control: 172 };
  function cpu(v, q) {
    var W = 520, H = v.io ? 312 : 256, s = svgBox(W, H, 'mx-cpu'), KK = 'cpu' + (v.io ? 'io' : '') + (v.cache ? 'c' : '') + ':', regs = v.regs || {}, hl = list(v.hl).map(function (x) { return String(x).toLowerCase(); });
    var at = Object.assign({}, CPU_AT);
    var cpuBox = el('rect', { x: 14, y: 14, width: 282, height: 228, rx: 14, class: 'cs-cpubox' }, s);
    q.draw(cpuBox, KK + 'box', 700, 120);
    txt(s, 24, 32, 'CPU', 'cs-cputitle', 'start');
    // The buses between the CPU and memory.
    Object.keys(BUS_Y).forEach(function (b) {
      var y = BUS_Y[b], g = el('g', { class: 'cs-bus is-' + b + (hl.indexOf(b) >= 0 || hl.indexOf(b + ' bus') >= 0 ? ' is-hl' : '') }, s);
      el('line', { x1: 296, x2: 380, y1: y, y2: y }, g);
      txt(g, 338, y - 6, b + ' bus', 'cs-bust');
      q.draw(g.firstChild, KK + 'bus' + b, 400, 80);
    });
    var under = el('g', {}, s); // the values' trails, under the units: they show only between the boxes
    var shown = ['cu', 'alu', 'pc', 'mar', 'mdr', 'cir', 'acc', 'ram'].concat(v.cache ? ['cache'] : [], v.io ? ['input', 'output', 'storage'] : []);
    var nodes = {};
    shown.forEach(function (k) {
      var r = at[k], on = hl.indexOf(k) >= 0, g = el('g', { class: 'cs-unit is-' + k + (on ? ' is-hl' : '') }, s);
      el('rect', { x: r[0], y: r[1], width: r[2], height: r[3], rx: 9 }, g);
      var name = CPU_NAMES[k], rv = regs[k.toUpperCase()] != null ? regs[k.toUpperCase()] : regs[k];
      if (k === 'ram') {
        txt(g, r[0] + r[2] / 2, r[1] + 20, 'RAM', 'cs-unitt');
        (v.mem || []).slice(0, 8).forEach(function (m, i) {
          var y = r[1] + 34 + i * 22, row = el('g', { class: 'cs-memrow' + (hl.indexOf('mem' + i) >= 0 || hl.indexOf(String(m[0]).toLowerCase()) >= 0 ? ' is-hl' : '') }, g);
          el('rect', { x: r[0] + 8, y: y, width: r[2] - 16, height: 19, rx: 4 }, row);
          txt(row, r[0] + 14, y + 14, m[0], 'cs-memaddr', 'start');
          txt(row, r[0] + r[2] - 14, y + 14, m[1], 'cs-memval', 'end');
        });
      } else if (rv != null) {
        txt(g, r[0] + 10, r[1] + r[3] / 2 + 5, name, 'cs-unitt', 'start');
        txt(g, r[0] + r[2] - 8, r[1] + r[3] / 2 + 5, rv, 'cs-regval', 'end');
      } else txt(g, r[0] + r[2] / 2, r[1] + r[3] / 2 + 5, name, 'cs-unitt');
      q.fade(g, KK + 'u' + k, 50, 300);
      if (on) q.anim(g.firstChild, KK + 'hl' + k + hl.join(','), 0, [{ strokeWidth: 2 }, { strokeWidth: 6, offset: .5 }, { strokeWidth: 3 }], { duration: 700 });
      nodes[k] = r;
    });
    if (v.step) { var stp = txt(s, 66, 32, v.step, 'cs-cpustep', 'start'); q.pop(stp, KK + 'step' + v.step, 100); }
    // Values travelling: from one unit to the next, along a bus when there is one.
    var mid = function (k) { var r = nodes[k] || at[k]; return [r[0] + r[2] / 2, r[1] + r[3] / 2]; };
    (v.flow || []).forEach(function (f, i) {
      var a = mid(f[0]), b = mid(f[1]), bus = f[2], pts;
      if (bus && BUS_Y[bus]) { var y = BUS_Y[bus], ax = f[0] === 'ram' ? 380 : 296, bx = f[1] === 'ram' ? 380 : 296; pts = [a, [a[0] < 300 ? 296 : 380, a[1]], [ax, y], [bx === ax ? (ax === 296 ? 380 : 296) : bx, y], [b[0] < 300 ? 296 : 380, b[1]], b]; }
      else pts = [a, b];
      var path = el('path', { d: 'M' + pts.map(function (p) { return p.join(' '); }).join('L'), class: 'cs-flowpath' }, under);
      q.draw(path, KK + 'fp' + i + f.join('-'), 500, 60);
      var tok = el('g', { class: 'cs-token' }, s), lbl = f[3] || '';
      el('rect', { x: -Math.max(18, lbl.length * 4.2), y: -11, width: Math.max(36, lbl.length * 8.4), height: 22, rx: 11 }, tok);
      txt(tok, 0, 5, lbl, 'cs-tokent');
      var segs = [], tot = 0;
      for (var j = 1; j < pts.length; j++) { var d = Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]); segs.push(d); tot += d; }
      var put = function (k) {
        var want = tot * k, j = 0;
        while (j < segs.length - 1 && want > segs[j]) { want -= segs[j]; j++; }
        var t = segs[j] ? want / segs[j] : 1, x = pts[j][0] + (pts[j + 1][0] - pts[j][0]) * t, y = pts[j][1] + (pts[j + 1][1] - pts[j][1]) * t;
        tok.setAttribute('transform', 'translate(' + x + ',' + y + ')');
        tok.style.opacity = k >= 1 ? '0' : '1';
      };
      q.tw(KK + 'tok' + i + f.join('-'), 900, 1100, put, ease);
    });
    return s;
  }

  // ---------- networks ----------
  function icon(g, kind, x, y) {
    var k = kind || 'pc';
    if (k === 'router' || k === 'switch') {
      el('rect', { x: x - 26, y: y - 12, width: 52, height: 24, rx: 8, class: 'cs-dev' }, g);
      if (k === 'router') { el('line', { x1: x - 14, y1: y - 12, x2: x - 18, y2: y - 26, class: 'cs-devline' }, g); el('line', { x1: x + 14, y1: y - 12, x2: x + 18, y2: y - 26, class: 'cs-devline' }, g); }
      [-12, 0, 12].forEach(function (d) { el('circle', { cx: x + d, cy: y, r: 2.5, class: 'cs-devdot' }, g); });
    } else if (k === 'server' || k === 'dns') {
      [-20, -4, 12].forEach(function (d) { el('rect', { x: x - 20, y: y + d, width: 40, height: 14, rx: 3, class: 'cs-dev' }, g); el('circle', { cx: x + 12, cy: y + d + 7, r: 2.2, class: 'cs-devdot' }, g); });
    } else if (k === 'cloud') {
      el('path', { d: 'M' + (x - 30) + ' ' + (y + 12) + 'a12 12 0 0 1 4-23a16 16 0 0 1 30-6a13 13 0 0 1 24 12a10 10 0 0 1 2 17Z', class: 'cs-dev' }, g);
    } else if (k === 'node') {
      el('circle', { cx: x, cy: y, r: 16, class: 'cs-dev' }, g);
    } else if (k === 'phone') {
      el('rect', { x: x - 11, y: y - 20, width: 22, height: 40, rx: 5, class: 'cs-dev' }, g);
    } else if (k === 'laptop') {
      el('rect', { x: x - 22, y: y - 18, width: 44, height: 28, rx: 3, class: 'cs-dev' }, g);
      el('path', { d: 'M' + (x - 30) + ' ' + (y + 12) + 'H' + (x + 30) + 'L' + (x + 26) + ' ' + (y + 18) + 'H' + (x - 26) + 'Z', class: 'cs-dev' }, g);
    } else {
      el('rect', { x: x - 24, y: y - 22, width: 48, height: 32, rx: 4, class: 'cs-dev' }, g);
      el('path', { d: 'M' + (x - 8) + ' ' + (y + 10) + 'L' + (x - 12) + ' ' + (y + 20) + 'H' + (x + 12) + 'L' + (x + 8) + ' ' + (y + 10), class: 'cs-dev' }, g);
    }
  }
  function network(v, q) {
    var nodes = v.nodes || [], W = 520, H = v.h || 250, s = svgBox(W, H, 'mx-network'), KK = 'net' + nodes.map(function (n) { return n.id; }).join(',') + ':', at = {}, hl = list(v.hl);
    var below = Math.max.apply(null, nodes.map(function (n) { var dns = n.kind === 'dns'; return (n.ip ? (dns ? 78 : 60) : (dns ? 62 : 44)) + 6; }).concat([50]));
    nodes.forEach(function (n, i) {
      var x = n.x != null ? 56 + n.x / 100 * (W - 112) : 56 + i * (W - 112) / Math.max(1, nodes.length - 1);
      var y = n.y != null ? 34 + n.y / 100 * (H - 34 - below) : H / 2 - 10 + (i % 2 ? 22 : -22) * (nodes.length > 3 ? 1 : 0);
      at[n.id] = [x, y];
    });
    var lg = el('g', {}, s);
    // Two or more links between the same two nodes (a multigraph) bend apart; hlLinks lights links by index.
    var pairN = {}, pairK = {}, hlL = list(v.hlLinks).map(Number), pk = function (l) { return [l[0], l[1]].sort().join('\u0001'); };
    (v.links || []).forEach(function (l) { pairN[pk(l)] = (pairN[pk(l)] || 0) + 1; });
    (v.links || []).forEach(function (l, i) {
      var a = at[l[0]], b = at[l[1]];
      if (!a || !b) return;
      var key = pk(l), m = pairN[key], k = pairK[key] = (pairK[key] == null ? 0 : pairK[key] + 1), off = (k - (m - 1) / 2) * 30;
      var cls = 'cs-link' + (l[2] === 'wifi' ? ' is-wifi' : '') + (hlL.indexOf(i) >= 0 ? ' is-hl' : ''), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, ln;
      if (off) {
        // The same bend whichever way round the link is written.
        var sg = l[0] < l[1] ? 1 : -1, dx = b[0] - a[0], dy = b[1] - a[1], len = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / len * sg, ny = dx / len * sg;
        ln = el('path', { d: 'M' + a[0] + ' ' + a[1] + 'Q' + (mx + 2 * off * nx) + ' ' + (my + 2 * off * ny) + ' ' + b[0] + ' ' + b[1], class: cls, fill: 'none' }, lg);
        mx += off * nx; my += off * ny;
      } else ln = el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], class: cls }, lg);
      q.draw(ln, KK + 'l' + (m > 1 ? k + ':' : '') + l.join('-'), 400, 70);
      var lab = l[3] != null ? l[3] : l[2] != null && l[2] !== 'wifi' ? l[2] : null;
      if (lab != null && lab !== '') {
        var lgp = el('g', { class: 'cs-linklab' }, lg), lw = String(lab).length * 7.5 + 12;
        el('rect', { x: mx - lw / 2, y: my - 11, width: lw, height: 21, rx: 10 }, lgp);
        txt(lgp, mx, my + 4.5, lab, 'cs-linkt');
        q.fade(lgp, KK + 'll' + (m > 1 ? k + ':' : '') + l.join('-'), 240, 300);
      }
    });
    nodes.forEach(function (n) {
      var g = el('g', { class: 'cs-node' + (hl.indexOf(n.id) >= 0 ? ' is-hl' : '') }, s), p = at[n.id];
      icon(g, n.kind, p[0], p[1]);
      if (n.kind === 'node' && n.name != null) txt(g, p[0], p[1] + 5, n.name, 'cs-nodet is-in');
      if (n.kind === 'dns') txt(g, p[0], p[1] + 46, 'DNS', 'cs-nodet is-tag');
      // A label near the edge is kept inside the picture.
      var keep = function (t, y, cls, per) {
        var tw = String(t).length * per, a = 'middle', tx = p[0];
        if (p[0] - tw / 2 < 4) { a = 'start'; tx = 4; } else if (p[0] + tw / 2 > W - 4) { a = 'end'; tx = W - 4; }
        txt(g, tx, y, t, cls, a);
      };
      keep(n.label || '', p[1] + (n.kind === 'dns' ? 62 : n.kind === 'node' ? 36 : 44), 'cs-nodet', 7.2);
      if (n.ip) keep(n.ip, p[1] + (n.kind === 'dns' ? 78 : n.kind === 'node' ? 52 : 60), 'cs-nodeip', 7);
      q.pop(g, KK + 'n' + n.id + (hl.indexOf(n.id) >= 0 ? 'h' : ''), 110, 420);
    });
    // Packets: each goes along its path, one hop after another, with its label.
    (v.send || []).forEach(function (m, i) {
      var path = m.path || [m.from, m.to], pts = path.map(function (id) { return at[id]; }).filter(Boolean);
      if (pts.length < 2) return;
      var tok = el('g', { class: 'cs-packet' + (m.c ? ' is-' + m.c : '') }, s), lbl = m.label || '';
      el('rect', { x: -14, y: -10, width: 28, height: 20, rx: 3 }, tok);
      el('path', { d: 'M-14 -10L0 2L14 -10', class: 'cs-packetflap' }, tok);
      txt(tok, 0, -16, lbl, 'cs-packett');
      var segs = [], tot = 0;
      for (var j = 1; j < pts.length; j++) { var d = Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]); segs.push(d); tot += d; }
      var put = function (k) {
        var want = tot * k, j = 0;
        while (j < segs.length - 1 && want > segs[j]) { want -= segs[j]; j++; }
        var t = segs[j] ? want / segs[j] : 1;
        // A packet that stays (stay: true) rides above the line, so where it ends it sits over the device, not on it.
        tok.setAttribute('transform', 'translate(' + (pts[j][0] + (pts[j + 1][0] - pts[j][0]) * t) + ',' + (pts[j][1] + (pts[j + 1][1] - pts[j][1]) * t - (m.stay ? 34 : 6)) + ')');
        tok.style.opacity = k >= 1 && !m.stay ? '0' : '1';
      };
      q.tw(KK + 'p' + i + path.join('>') + lbl, 300 + pts.length * 200, 700 + pts.length * 450, put, ease);
    });
    if (v.label) txt(s, 12, H - 8, v.label, 'mx-axlab', 'start');
    return s;
  }

  // ---------- flowcharts ----------
  function flow(v, q) {
    var nodes = v.nodes || [], n = nodes.length, W = 520, rowH = Math.max(42, Math.min(62, 330 / Math.max(1, n))), H = 30 + n * rowH, cx = 200;
    var hh = Math.min(34, rowH - 18), byId = {};
    nodes.forEach(function (nd) { byId[nd.id] = nd; });
    // How far right a node's shape reaches at dy from its middle: edges start and end on it.
    var edgeX = function (id, dy) {
      var t = (byId[id] || {}).type;
      if (t === 'decision') return cx + 78 * (1 - Math.abs(dy) / (hh / 2 + 6));
      if (t === 'start' || t === 'end') return cx + 55;
      if (t === 'io') return cx + 72 - dy * (18 / hh);
      return cx + 75;
    };
    var s = svgBox(W, H, 'mx-flow'), KK = 'flow' + nodes.map(function (nd) { return nd.id; }).join(',') + ':', at = {}, idx = {};
    nodes.forEach(function (nd, i) { at[nd.id] = [cx, 20 + i * rowH + rowH / 2]; idx[nd.id] = i; });
    var eg = el('g', {}, s), side = 0;
    (v.edges || []).forEach(function (e, i) {
      var a = at[e[0]], b = at[e[1]];
      if (!a || !b) return;
      var d, la;
      if (idx[e[1]] === idx[e[0]] + 1) { d = 'M' + a[0] + ' ' + (a[1] + 16) + 'V' + (b[1] - 16); la = [a[0] + 8, (a[1] + b[1]) / 2 + 4, 'start']; }
      else {
        side++;
        var x = cx + 150 + side * 16, ya = a[1] + (idx[e[1]] > idx[e[0]] ? 0 : -5), yb = b[1] + (idx[e[1]] < idx[e[0]] ? -6 : 0);
        // A loop back into a node enters a little above its middle, so it never shares a line with an exit from it.
        if (idx[e[1]] < idx[e[0]]) yb = b[1] - 6; else ya = a[1] + 6;
        d = 'M' + edgeX(e[0], ya - a[1]) + ' ' + ya + 'H' + x + 'V' + yb + 'H' + (edgeX(e[1], yb - b[1]) + 2);
        la = [x + 6, ya - 6, 'start'];
      }
      var p = el('path', { d: d, class: 'cs-fedge', 'marker-end': 'url(#cs-arrow)' }, eg);
      q.draw(p, KK + 'e' + e.join('-'), 300, 40);
      if (e[2]) { var t = txt(eg, la[0], la[1], e[2], 'cs-fedget', la[2]); q.fade(t, KK + 'el' + e.join('-'), 0); }
    });
    var mk = el('marker', { id: 'cs-arrow', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' }, K.defs(s));
    el('path', { d: 'M0 0L10 5L0 10Z', class: 'cs-farrow' }, mk);
    var hl = list(v.hl);
    nodes.forEach(function (nd) {
      var p = at[nd.id], g = el('g', { class: 'cs-fnode is-' + (nd.type || 'process') + (hl.indexOf(nd.id) >= 0 ? ' is-hl' : '') }, s), w = 150, h = hh;
      if (nd.type === 'decision') el('path', { d: 'M' + (p[0] - 78) + ' ' + p[1] + 'L' + p[0] + ' ' + (p[1] - h / 2 - 6) + 'L' + (p[0] + 78) + ' ' + p[1] + 'L' + p[0] + ' ' + (p[1] + h / 2 + 6) + 'Z' }, g);
      else if (nd.type === 'start' || nd.type === 'end') el('rect', { x: p[0] - w / 2 + 20, y: p[1] - h / 2, width: w - 40, height: h, rx: h / 2 }, g);
      else if (nd.type === 'io') el('path', { d: 'M' + (p[0] - w / 2 + 12) + ' ' + (p[1] - h / 2) + 'H' + (p[0] + w / 2 + 6) + 'L' + (p[0] + w / 2 - 12) + ' ' + (p[1] + h / 2) + 'H' + (p[0] - w / 2 - 6) + 'Z' }, g);
      else el('rect', { x: p[0] - w / 2, y: p[1] - h / 2, width: w, height: h, rx: 5 }, g);
      // The words fit the shape: smaller, then on two lines.
      var words = String(nd.text || ''), room = nd.type === 'decision' ? 108 : nd.type === 'start' || nd.type === 'end' ? 100 : 136, fs = 12.5;
      if (words.length * 6.9 > room) fs = Math.max(10, room / (words.length * .55));
      var lines = [words];
      if (words.length * fs * .55 > room && words.indexOf(' ') > 0) {
        var cut = -1, best = 1e9;
        words.replace(/ /g, function (m0, at0) { if (Math.abs(at0 - words.length / 2) < best) { best = Math.abs(at0 - words.length / 2); cut = at0; } return m0; });
        lines = [words.slice(0, cut), words.slice(cut + 1)];
        fs = Math.max(9.5, Math.min(12.5, room / (Math.max(lines[0].length, lines[1].length) * .55)));
      }
      lines.forEach(function (ln, li) {
        var tt = txt(g, p[0], p[1] + 5 + (lines.length > 1 ? (li ? 1 : -1) * fs * .58 : 0), ln, 'cs-fnodet');
        if (fs !== 12.5) tt.style.fontSize = fs + 'px';
      });
      q.fade(g, KK + 'n' + nd.id + (hl.indexOf(nd.id) >= 0 ? 'h' : ''), 90, 300);
    });
    // A token runs along the path, stopping at each box it passes.
    if (v.path && v.path.length) {
      var pts = v.path.map(function (id) { return at[id]; }).filter(Boolean), tok = el('circle', { r: 9, class: 'cs-ftoken' }, s);
      q.tw(KK + 'path' + v.path.join('>'), 400 + pts.length * 260, 500 + pts.length * 420, function (k) {
        var f = k * (pts.length - 1), j = Math.min(pts.length - 2, Math.floor(f)), t = f - j;
        if (pts.length === 1) { j = 0; t = 0; }
        var a = pts[j], b = pts[Math.min(pts.length - 1, j + 1)];
        tok.setAttribute('cx', a[0] - 96); tok.setAttribute('cy', a[1] + (b[1] - a[1]) * t);
        tok.style.opacity = k >= 1 ? '0' : '1';
      }, K.linear);
    }
    return s;
  }

  // ---------- arrays (searching, sorting) ----------
  function array(v, q) {
    var vals = v.vals || [], n = vals.length, W = 520, bw = Math.min(52, (W - 40) / Math.max(1, n) - 6), x0 = (W - (n * (bw + 6) - 6)) / 2, H = v.ptr ? 170 : 128;
    var s = svgBox(W, H, 'mx-array'), KK = 'arr' + n + ':', X = function (i) { return x0 + i * (bw + 6); };
    var cmp = list(v.cmp).map(Number), hl = list(v.hl).map(Number), done = list(v.done).map(Number), sw = list(v.swap).map(Number);
    var dim = list(v.dim).map(Number), bad = list(v.bad).map(Number), from = v.from != null ? +v.from : 0;
    if (v.sorted) for (var d = v.sorted[0]; d <= v.sorted[1]; d++) done.push(d);
    vals.forEach(function (x, i) {
      var g = el('g', { transform: 'translate(' + X(i) + ',30)' }, s), inner = el('g', { class: 'cs-cell' + (cmp.indexOf(i) >= 0 ? ' is-cmp' : '') + (hl.indexOf(i) >= 0 ? ' is-hl' : '') + (done.indexOf(i) >= 0 ? ' is-done' : '') + (v.find != null && String(x) === String(v.find) && hl.indexOf(i) >= 0 ? ' is-found' : '') + (dim.indexOf(i) >= 0 ? ' is-dim' : '') + (bad.indexOf(i) >= 0 ? ' is-bad' : '') }, g);
      el('rect', { x: 0, y: 0, width: bw, height: bw, rx: 8 }, inner);
      var ct = txt(inner, bw / 2, bw / 2 + 6, x, 'cs-cellt'), cl = String(x).length;
      if (cl * 10.5 > bw - 6) ct.style.fontSize = Math.max(9, (bw - 6) / (cl * .62)) + 'px';
      txt(g, bw / 2, bw + 18, i + from, 'cs-idx');
      if (sw.length === 2 && sw.indexOf(i) >= 0) {
        var other = sw[0] === i ? sw[1] : sw[0], dx = X(other) - X(i);
        q.anim(inner, KK + 'sw' + sw.join('-') + i + x, 0, [{ transform: 'translate(' + dx + 'px,0)' }, { transform: 'translate(' + dx / 2 + 'px,' + (i < other ? -26 : 26) + 'px)', offset: .5 }, { transform: 'none' }], { duration: 800, easing: 'ease-in-out' });
      } else q.fade(inner, KK + 'c' + i + x, 30, 260);
      if (cmp.indexOf(i) >= 0) q.anim(inner.firstChild, KK + 'cmp' + cmp.join('-') + i, 0, [{ strokeWidth: 2 }, { strokeWidth: 7, offset: .5 }, { strokeWidth: 3.5 }], { duration: 600 });
    });
    // Pointers (named arrows under boxes, given as indices from 0); two on one box share an arrow ("mid = hi").
    var at0 = {}, order = [];
    if (v.ptr) Object.keys(v.ptr).forEach(function (k) { var i = v.ptr[k]; if (!at0[i]) { at0[i] = []; order.push(i); } at0[i].push(k); });
    order.forEach(function (i, j) {
      var k = at0[i].join(' = '), g = el('g', { class: 'cs-ptr' }, s), x = X(i) + bw / 2, y = 30 + bw + 28 + (j % 2) * 18;
      el('path', { d: 'M' + x + ' ' + (y - 4) + 'l-6 10h12z' }, g);
      txt(g, x, y + 20, k, 'cs-ptrt');
      q.anim(g, KK + 'ptr' + k + i, 60, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 400 });
    });
    if (v.label) { var lt = txt(s, W / 2, 18, v.label, 'cs-arrlabel'); q.fade(lt, KK + 'lab' + v.label, 0); }
    return s;
  }

  // ---------- databases: tables with their keys, a foreign key's link to its primary key, a query and its result ----------
  function db(v, q) {
    var T = (v.tables || []).slice(0, 3), W = 520, CH = 7.2, rowH = 21, headH = 22, nameH = 22;
    var hl = v.hl || {}, bad = v.bad || {}, KK = 'db' + T.map(function (t) { return t.name; }).join(',') + ':';
    var colW = function (t, c, j) {
      var key = (t.pk && list(t.pk).indexOf(c) >= 0) || (t.fk && t.fk[c]) ? 2.5 : 0, m = String(c).length + key;
      (t.rows || []).forEach(function (r) { m = Math.max(m, String(r[j] == null ? '' : r[j]).length); });
      return Math.max(40, m * CH + 16);
    };
    var widths = T.map(function (t) { return t.cols.map(function (c, j) { return colW(t, c, j); }); });
    var tw = widths.map(function (ws) { return ws.reduce(function (a, b) { return a + b; }, 0); });
    var gap = 26, total = tw.reduce(function (a, b) { return a + b; }, 0) + gap * Math.max(0, T.length - 1);
    var sc = Math.min(1, (W - 24) / Math.max(1, total));
    var linkBand = T.some(function (t) { return t.fk; }) && v.link !== false ? 30 : 0;
    var top = (v.query ? 34 : 8) + linkBand, maxRows = Math.max.apply(null, T.map(function (t) { return (t.rows || []).length; }).concat([0]));
    var R0 = v.result, resH = R0 ? 30 + headH + (R0.rows || []).length * rowH : 0;
    var H = Math.round(top + (nameH + headH + maxRows * rowH) * sc + (R0 ? 18 + resH : 0) + 14);
    var s = svgBox(W, H, 'mx-db');
    if (v.query) { var qt = txt(s, 14, 22, v.query, 'cs-dbquery', 'start'); q.fade(qt, KK + 'q' + v.query, 0, 300); }
    var stage = el('g', { transform: 'translate(' + ((W - total * sc) / 2) + ',' + top + ') scale(' + sc + ')' }, s);
    var colX = {}, x = 0;
    function grid(g, name, cols, rows, ws, h, b, key, pk, fk, isRes) {
      var tot = ws.reduce(function (a, c) { return a + c; }, 0);
      var head = el('g', { class: 'cs-dbt' + (isRes ? ' is-result' : '') }, g);
      el('rect', { x: 0, y: 0, width: tot, height: nameH, rx: 6, class: 'cs-dbnamebar' }, head);
      txt(head, 8, 15.5, name, 'cs-dbname', 'start');
      var cx = 0;
      cols.forEach(function (c, j) {
        var lit = list(h.cols).indexOf(c) >= 0, gg = el('g', { class: 'cs-dbcol' + (lit ? ' is-hl' : '') }, head);
        el('rect', { x: cx, y: nameH, width: ws[j], height: headH, class: 'cs-dbhead' }, gg);
        var mark = pk && list(pk).indexOf(c) >= 0 ? '🔑 ' : fk && fk[c] ? 'FK ' : '';
        txt(gg, cx + ws[j] / 2, nameH + 15, mark + c, 'cs-dbheadt' + (mark === 'FK ' ? ' is-fk' : ''));
        cx += ws[j];
      });
      q.fade(head, key + 'h', 40, 300);
      (rows || []).forEach(function (r, i) {
        var lit = list(h.rows).map(Number).indexOf(i) >= 0, rg = el('g', { class: 'cs-dbrow' + (lit ? ' is-hl' : '') }, g), rx = 0;
        cols.forEach(function (c, j) {
          var isBad = (b.cells || []).some(function (bc) { return bc[0] === i && bc[1] === j; }), colLit = list(h.cols).indexOf(c) >= 0;
          el('rect', { x: rx, y: nameH + headH + i * rowH, width: ws[j], height: rowH, class: 'cs-dbcell' + (isBad ? ' is-bad' : '') + (colLit ? ' is-col' : '') }, rg);
          txt(rg, rx + ws[j] / 2, nameH + headH + i * rowH + 14.5, r[j] == null ? '' : r[j], 'cs-dbcellt');
          rx += ws[j];
        });
        q.rise(rg, key + 'r' + i + r.join('|'), 120 + i * 60);
      });
    }
    T.forEach(function (t, k) {
      var g = el('g', { transform: 'translate(' + x + ',0)' }, stage);
      grid(g, t.name, t.cols, t.rows, widths[k], hl[t.name] || {}, bad[t.name] || {}, KK + 't' + t.name, t.pk, t.fk);
      var cx = x;
      t.cols.forEach(function (c, j) { colX[t.name + '.' + c] = cx + widths[k][j] / 2; cx += widths[k][j]; });
      x += tw[k] + gap;
    });
    // Each foreign key's line, over the top, to the primary key it points at.
    if (linkBand) T.forEach(function (t) {
      Object.keys(t.fk || {}).forEach(function (c, i) {
        var to = t.fk[c], tt = T.filter(function (u) { return u.name === to; })[0];
        if (!tt) return;
        var a = colX[t.name + '.' + c], b = colX[to + '.' + list(tt.pk)[0]], yb = -4, ya = -4, up = -linkBand / sc + 6 + i * 6;
        if (a == null || b == null) return;
        var path = el('path', { d: 'M' + a + ' ' + ya + 'V' + up + 'H' + b + 'V' + (yb - 2), class: 'cs-dblink' }, stage);
        el('path', { d: 'M' + (b - 5) + ' ' + (yb - 9) + 'L' + b + ' ' + (yb - 1) + 'L' + (b + 5) + ' ' + (yb - 9), class: 'cs-dblink' }, stage);
        q.draw(path, KK + 'fk' + t.name + c, 500, 300);
        if (v.linkLabel) { var lt = txt(stage, (a + b) / 2, up - 5, v.linkLabel, 'cs-dblinkt'); q.fade(lt, KK + 'fkl' + v.linkLabel, 500); }
      });
    });
    if (R0) {
      var ry = top + (nameH + headH + maxRows * rowH) * sc + 18;
      var rws = R0.cols.map(function (c, j) { return colW({ rows: R0.rows }, c, j); }), rt = rws.reduce(function (a, b) { return a + b; }, 0);
      var need = String(R0.name || 'Result').length * 8 + 18;
      if (rt < need) { rws[rws.length - 1] += need - rt; rt = need; } // room for the table's name
      var rg = el('g', { transform: 'translate(' + ((W - rt) / 2) + ',' + (ry + 8) + ')' }, s);
      grid(rg, R0.name || 'Result', R0.cols, R0.rows, rws, R0.hl || {}, {}, KK + 'res' + R0.cols.join(','), null, null, true);
    }
    return s;
  }


  // ---------- words in lines ----------
  function wrap(t, n) {
    var out = [], line = '';
    String(t == null ? '' : t).split(/\s+/).filter(Boolean).forEach(function (w) {
      if (line && (line + ' ' + w).length > n) { out.push(line); line = w; } else line = line ? line + ' ' + w : w;
    });
    if (line) out.push(line);
    return out;
  }
  function lines(g, x, y, t, n, lh, cls, anchor, max) {
    var ls = wrap(t, n);
    if (max && ls.length > max) { ls = ls.slice(0, max); ls[max - 1] = ls[max - 1].replace(/.{0,2}$/, '…'); }
    ls.forEach(function (l, i) { txt(g, x, y + i * lh, l, cls, anchor); });
    return ls.length;
  }

  // ---------- code: a program running a line at a time ----------
  // lines (the code), at (the line running, from 1), hl (lines lit), bad (lines with the bug), fix ({line: new text}),
  // vars ({name: value}: a value that changes pops), out (what it has printed so far: new lines type in).
  function code(v, q) {
    var L = (v.lines || []).map(String), W = 520, side = v.vars || v.out ? 190 : 0, LH = 19, top = 14;
    // from: the paper's number for the first line shown; at, hl, bad and fix then use the paper's numbers too.
    var off = Math.max(0, Math.round(+v.from || 1) - 1), fix = {};
    Object.keys(v.fix || {}).forEach(function (k) { fix[+k - off] = v.fix[k]; });
    var hl = list(v.hl).map(function (n) { return +n - off; }), bad = list(v.bad).map(function (n) { return +n - off; }), at = +v.at ? +v.at - off : 0;
    var maxLen = Math.max.apply(null, L.map(function (l, i) { return Math.max(l.length, fix[i + 1] != null ? String(fix[i + 1]).length : 0); }).concat([10]));
    // Long lines take the whole width: the variables and the output go underneath.
    // stack: true keeps one layout through a part's steps; an output line too long for the side panel stacks too.
    var maxOut = Math.max.apply(null, list(v.out).map(function (o) { return String(o).length; }).concat([0]));
    var stack = side && (v.stack || (W - side - 22 - 40) / (maxLen * .61) < 11 || maxOut > 24);
    var codeW = stack || !side ? W - 8 : W - side - 22, fs = clamp((codeW - 40) / (maxLen * .61), 8.5, 13.5);
    var shown = L.map(function (l, i) { return i; });
    if (L.length > 16) { var from = clamp((at || 1) - 8, 0, L.length - 16); shown = shown.slice(from, from + 16); }
    var nv = v.vars ? Object.keys(v.vars).length : 0, outs = list(v.out).map(String);
    // A long variable name (or a name and value too long for one row) puts every name above its value: rows of 44.
    var tall = Object.keys(v.vars || {}).some(function (n) { var val = v.vars[n]; return n.length > 10 || (n.length * 8 + 14) + String(val == null ? '' : val).length * 8 + 14 > (stack ? 160 : 186); });
    var VH = tall ? 44 : 30;
    var sideH = (v.vars ? 26 + nv * VH : 0) + (v.out ? 34 + Math.max(1, outs.length) * 19 : 0);
    var codeH = top + shown.length * LH + 16, stackH = stack ? (v.vars ? 26 + VH * Math.ceil(nv / 3) : 0) + (v.out ? 34 + Math.max(1, outs.length) * 19 : 0) + 12 : 0;
    var H = stack ? codeH + stackH : Math.max(codeH, sideH + 18, 80);
    var s = svgBox(W, H, 'mx-code'), KK = 'code' + L.length + ':';
    el('rect', { x: 4, y: 4, width: codeW, height: (stack ? codeH : H) - 8, rx: 10, class: 'cs-codebg' }, s);
    shown.forEach(function (i, row) {
      var n = i + 1, y = top + row * LH, isAt = n === at, g = el('g', { class: 'cs-codeln' + (isAt ? ' is-at' : '') + (hl.indexOf(n) >= 0 ? ' is-hl' : '') + (bad.indexOf(n) >= 0 ? ' is-bad' : '') + (fix[n] != null ? ' is-fix' : '') }, s);
      el('rect', { x: 8, y: y, width: codeW - 8, height: LH - 1, rx: 4, class: 'cs-codebar' }, g);
      txt(g, 30, y + 13.5, n + off, 'cs-codeno', 'end');
      var t = txt(g, 38, y + 13.5, fix[n] != null ? fix[n] : L[i], 'cs-codet', 'start');
      t.style.fontSize = fs + 'px';
      t.setAttribute('xml:space', 'preserve');
      q.fade(g, KK + 'l' + n + (fix[n] != null ? 'fix' + fix[n] : L[i]), 25, 260);
      if (fix[n] != null) q.pop(t, KK + 'fixed' + n + fix[n], 200);
    });
    if (at && shown.indexOf(at - 1) >= 0) {
      var ay = top + shown.indexOf(at - 1) * LH + 9.5, arrow = el('path', { d: 'M8 ' + (ay - 5) + 'L15 ' + ay + 'L8 ' + (ay + 5) + 'Z', class: 'cs-codearrow' }, s);
      q.pop(arrow, KK + 'at' + at + JSON.stringify(v.vars || {}) + outs.length, 120, 300);
    }
    if (side) {
      var sx = stack ? 8 : W - side, y0 = stack ? codeH : 12;
      if (stack) side = (W - 16 - 20) / 3 + 4;
      if (v.vars) {
        txt(s, sx, y0 + 10, 'Variables', 'cs-codehead', 'start');
        Object.keys(v.vars).forEach(function (name, i) {
          var val = v.vars[name], g = el('g', { class: 'cs-var' }, s), y = y0 + 22 + (stack ? Math.floor(i / 3) : i) * VH;
          if (stack) g.setAttribute('transform', 'translate(' + (i % 3) * (side + 6) + ',0)');
          var sv = val == null ? '' : typeof val === 'string' && v.quote ? '"' + val + '"' : val, vlen = String(sv).length, vg = el('g', {}, g), vt;
          if (tall) {
            // The name on its own line, the value's box the full width under it.
            var nt = txt(g, sx + 2, y + 11, name, 'cs-varnamet', 'start');
            if (String(name).length * 7.3 > side - 8) nt.style.fontSize = Math.max(8, (side - 8) / (String(name).length * .62)) + 'px';
            el('rect', { x: sx, y: y + 16, width: side - 4, height: 24, rx: 6, class: 'cs-varval' }, vg);
            vt = txt(vg, sx + (side - 4) / 2, y + 32.5, sv, 'cs-varvalt');
            if (vlen * 8 > side - 14) vt.style.fontSize = Math.max(8, (side - 14) / (vlen * .62)) + 'px';
          } else {
            var nameW = clamp(String(name).length * 8 + 14, 34, 96);
            el('rect', { x: sx, y: y, width: nameW, height: 24, rx: 6, class: 'cs-varname' }, g);
            txt(g, sx + nameW / 2, y + 16.5, name, 'cs-varnamet');
            el('rect', { x: sx + nameW + 4, y: y, width: side - nameW - 8, height: 24, rx: 6, class: 'cs-varval' }, vg);
            vt = txt(vg, sx + nameW + 4 + (side - nameW - 8) / 2, y + 16.5, sv, 'cs-varvalt');
            if (vlen * 8 > side - nameW - 14) vt.style.fontSize = Math.max(8, (side - nameW - 14) / (vlen * .62)) + 'px';
          }
          q.fade(g, KK + 'var' + name, 40, 260);
          q.pop(vg, KK + 'val' + name + '=' + JSON.stringify(val), 140, 420);
        });
        y0 += 26 + (stack ? Math.ceil(nv / 3) : nv) * VH + 8;
      }
      if (v.out) {
        if (stack) side = W - 12;
        txt(s, sx, y0 + 10, 'Output', 'cs-codehead', 'start');
        var oh = Math.max(1, outs.length) * 19 + 10;
        el('rect', { x: sx, y: y0 + 18, width: side - 4, height: oh, rx: 8, class: 'cs-console' }, s);
        outs.forEach(function (o, i) {
          var t = txt(s, sx + 8, y0 + 18 + 18 + i * 19, o, 'cs-consolet', 'start');
          t.setAttribute('xml:space', 'preserve');
          if (o.length * 7.6 > side - 20) t.style.fontSize = Math.max(7.5, (side - 20) / (o.length * .6)) + 'px';
          q.rise(t, KK + 'out' + i + o, 160);
        });
      }
    }
    return s;
  }

  // ---------- cycle: the stages of a process round a loop (or down a waterfall with linear: true) ----------
  function cycle(v, q) {
    var S = (v.stages || []).map(String), n = S.length, W = 520, at = v.at == null ? -1 : +v.at, done = list(v.done).map(Number);
    var KK = 'cycle' + S.join('|') + (v.linear ? 'L' : '') + ':';
    var bw = v.linear ? Math.min(150, (W - 30) / Math.max(1, n) + 40) : 128, bh = 40, H, pos = [];
    if (v.linear) {
      bw = Math.min(140, Math.max(96, (W - 20) / Math.max(1, n) + 30));
      var stepX = (W - 20 - bw) / Math.max(1, n - 1), stepY = 58;
      H = 20 + (n - 1) * stepY + bh + 20;
      S.forEach(function (t, i) { pos.push([10 + i * stepX + bw / 2, 16 + i * stepY + bh / 2]); });
    } else {
      H = v.centre ? 290 : 270;
      var cx = W / 2, cy = H / 2, rx = 182, ry = H / 2 - 36;
      S.forEach(function (t, i) { var a = -Math.PI / 2 + i * 2 * Math.PI / n; pos.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); });
    }
    var s = svgBox(W, H, 'mx-cycle'), under = el('g', {}, s);
    if (!v.linear && v.centre) { var ct = el('g', {}, s); lines(ct, W / 2, H / 2 - 4 - (Math.min(3, wrap(v.centre, 18).length) - 1) * 8.5 + 8.5, v.centre, 18, 17, 'cs-cyclecentre', 'middle', 3); q.fade(ct, KK + 'c' + v.centre, 200); }
    S.forEach(function (t, i) {
      if (v.linear && i === n - 1) return;
      var a = pos[i], b = pos[(i + 1) % n], d;
      if (v.linear) { var ax = Math.max(a[0] + 10, b[0] - bw / 2 + 18); d = 'M' + ax + ' ' + (a[1] + bh / 2 + 1) + 'V' + (b[1] - bh / 2 - 3); }
      else {
        var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, ox = (W / 2 - mx) * -.18, oy = (H / 2 - my) * -.18;
        var sh = function (p, q2, k) { return [p[0] + (q2[0] - p[0]) * k, p[1] + (q2[1] - p[1]) * k]; };
        var p1 = sh(a, b, .3), p2 = sh(b, a, .3);
        d = 'M' + p1.join(' ') + 'Q' + (mx + ox) + ' ' + (my + oy) + ' ' + p2.join(' ');
      }
      var path = el('path', { d: d, class: 'cs-cyclearrow', 'marker-end': 'url(#' + arrowHead(s) + ')' }, under);
      q.draw(path, KK + 'arr' + i, 300, 60);
    });
    S.forEach(function (t, i) {
      var g = el('g', { class: 'cs-stage' + (i === at ? ' is-at' : '') + (done.indexOf(i) >= 0 ? ' is-done' : '') }, s);
      var w = v.linear ? bw : Math.max(bw, Math.min(170, t.length * 7.4 + 20));
      el('rect', { x: pos[i][0] - w / 2, y: pos[i][1] - bh / 2, width: w, height: bh, rx: 12, class: 'cs-stagebox' }, g);
      var nl = wrap(t, 18).length;
      lines(g, pos[i][0], pos[i][1] + 5 - (Math.min(nl, 2) - 1) * 7.5, t, 18, 15, 'cs-staget', 'middle', 2);
      q.pop(g, KK + 's' + i, 110, 380);
    });
    if (at >= 0) {
      var rw = v.linear ? bw : Math.max(bw, Math.min(170, S[at].length * 7.4 + 20));
      var ring = el('rect', { x: pos[at][0] - rw / 2 - 5, y: pos[at][1] - bh / 2 - 5, width: rw + 10, height: bh + 10, rx: 15, class: 'cs-stagering' }, s);
      q.pop(ring, KK + 'ring' + at, 120, 420);
    }
    return s;
  }
  var arrowId = 0;
  function arrowHead(s) {
    var id = 'cs-ah' + (++arrowId), d = el('defs', {}, s), m = el('marker', { id: id, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, d);
    el('path', { d: 'M0 0L10 5L0 10Z', class: 'cs-ahead' }, m);
    return id;
  }

  // ---------- timeline: dated events along a line ----------
  function timeline(v, q) {
    var E = (v.events || []).slice(0, 9), n = E.length, W = 520, H = 230, mid = 118, hl = list(v.hl).map(Number);
    var s = svgBox(W, H, 'mx-timeline'), KK = 'tl:', x0 = 30, x1 = W - 30;
    var line = el('path', { d: 'M' + x0 + ' ' + mid + 'H' + x1, class: 'cs-tlline' }, s);
    q.draw(line, KK + 'line', 500, 100);
    E.forEach(function (e, i) {
      var x = n === 1 ? W / 2 : x0 + 20 + i * (x1 - x0 - 40) / (n - 1), up = i % 2 === 0, g = el('g', { class: 'cs-tlev' + (hl.indexOf(i) >= 0 ? ' is-hl' : '') }, s);
      el('circle', { cx: x, cy: mid, r: 7, class: 'cs-tldot' }, g);
      el('path', { d: 'M' + x + ' ' + (mid + (up ? -9 : 9)) + 'V' + (mid + (up ? -26 : 26)), class: 'cs-tlstem' }, g);
      txt(g, x, up ? mid - 34 : mid + 46, e[0], 'cs-tlyear');
      var gapX = n > 1 ? (x1 - x0 - 40) / (n - 1) : 400, per = Math.max(9, Math.floor(Math.min(170, 2 * gapX - 14) / 6.6));
      var wl = wrap(e[1], per), nl = Math.min(3, wl.length);
      // The first and last labels move in so they aren't cut off at the picture's edge.
      var half = Math.max.apply(null, wl.map(function (l) { return l.length; }).concat([0])) * 3.3 + 4, tx = clamp(x, 6 + half, W - 6 - half);
      lines(g, tx, up ? mid - 52 - (nl - 1) * 14 : mid + 64, e[1], per, 14, 'cs-tltext', 'middle', 3);
      q.pop(g, KK + 'e' + e[0] + e[1], 160, 420);
    });
    return s;
  }

  // ---------- cards: ideas side by side (benefits and risks, the kinds of a thing, a before and after) ----------
  // items [{icon, title, text, tone: hl | good | bad}], cols (1-4).
  function cards(v, q) {
    var I = (v.items || []).slice(0, 8), W = 520, cols = clamp(+v.cols || Math.min(I.length, I.length > 4 ? 3 : I.length) || 1, 1, 4), gap = 10;
    var cw = (W - 16 - gap * (cols - 1)) / cols, per = Math.max(12, Math.floor((cw - 22) / 6.3)), rowsOf = [];
    // A title sits beside its icon. If its longest word doesn't fit there even at 11px, the title goes under the
    // icon, across the card; its letters shrink (down to 10px) until the longest word fits.
    var fit = function (it) {
      var long = Math.max.apply(null, String(it.title || '').split(/\s+/).map(function (w) { return w.length; }).concat([1]));
      var size = function (room) { return Math.max(10, Math.min(13.5, 13.5 * room / (7.6 * long))); };
      var room = cw - (it.icon ? 42 : 12) - 8, under = false;
      if (it.icon && long * 7.6 * 11 / 13.5 > room) { under = true; room = cw - 24; }
      var fs = size(room), n = Math.max(4, Math.floor(room / (7.6 * fs / 13.5)));
      return { fs: fs, per: n, under: under, k: Math.min(2, Math.max(1, wrap(it.title || '', n).length)) };
    };
    var extra = function (it) { var f = fit(it); return (f.k - 1) + (f.under ? 1.4 : 0); };
    I.forEach(function (it, i) { var r = Math.floor(i / cols); rowsOf[r] = Math.max(rowsOf[r] || 0, Math.min(8, wrap(it.text, per).length) + extra(it)); });
    var rowH = rowsOf.map(function (k) { return 52 + k * 15 + 8; }), H = 8 + rowH.reduce(function (a, b) { return a + b + gap; }, 0);
    var s = svgBox(W, H, 'mx-cards'), KK = 'cards:', y = 8;
    I.forEach(function (it, i) {
      var r = Math.floor(i / cols), c = i % cols, x = 8 + c * (cw + gap), yy = 8 + rowH.slice(0, r).reduce(function (a, b) { return a + b + gap; }, 0);
      var g = el('g', { class: 'cs-card' + (it.tone ? ' is-' + it.tone : '') + (list(v.hl).map(Number).indexOf(i) >= 0 ? ' is-hl' : '') }, s);
      el('rect', { x: x, y: yy, width: cw, height: rowH[r], rx: 12, class: 'cs-cardbox' }, g);
      if (it.icon) txt(g, x + 22, yy + 30, it.icon, 'cs-cardicon');
      var f = fit(it), tg = el('g', {}, g), tx = it.icon && !f.under ? x + 42 : x + 12, ty = f.under ? yy + 27 + 21 : yy + 27;
      var nt = lines(tg, tx, ty, it.title || '', f.per, 15, 'cs-cardtitle', 'start', 2);
      if (f.fs < 13.5) [].forEach.call(tg.childNodes, function (t) { t.style.fontSize = f.fs + 'px'; });
      lines(g, x + 12, yy + 54 + (Math.max(1, nt) - 1) * 15 + (f.under ? 21 : 0), it.text || '', per, 15, 'cs-cardtext', 'start', 8);
      q.rise(g, KK + i + (it.title || '') + (it.text || ''), 220);
      y = Math.max(y, yy + rowH[r]);
    });
    return s;
  }

  // ---------- browser: a web page as the browser shows it ----------
  // items [[tag, text]]: h1, h2, p, a, li, img, input, radio, check, select, button, table; hl (items lit).
  function browser(v, q) {
    var I = (v.items || []).slice(0, 12), W = 520, hl = list(v.hl).map(Number), bad = list(v.bad).map(Number);
    var hOf = function (it) { return { h1: 34, h2: 28, img: 58, input: 34, select: 34, button: 36, table: 56 }[it[0]] || 24; };
    var H = 62 + I.reduce(function (a, it) { return a + hOf(it) + 6; }, 0) + 14;
    var s = svgBox(W, H, 'mx-browser'), KK = 'web' + (v.url || '') + ':';
    el('rect', { x: 6, y: 6, width: W - 12, height: H - 12, rx: 12, class: 'cs-webwin' }, s);
    el('path', { d: 'M6 44H' + (W - 6), class: 'cs-webbar' }, s);
    [0, 1, 2].forEach(function (k) { el('circle', { cx: 24 + k * 16, cy: 25, r: 5, class: 'cs-webdot' }, s); });
    el('rect', { x: 84, y: 14, width: W - 110, height: 22, rx: 11, class: 'cs-weburl' }, s);
    txt(s, 98, 29.5, v.url || 'index.html', 'cs-weburlt', 'start');
    var y = 58;
    I.forEach(function (it, i) {
      var tag = it[0], t = it[1] == null ? '' : String(it[1]), h = hOf(it), g = el('g', { class: 'cs-webitem' + (hl.indexOf(i) >= 0 ? ' is-hl' : '') + (bad.indexOf(i) >= 0 ? ' is-bad' : '') }, s);
      el('rect', { x: 18, y: y - 3, width: W - 36, height: h + 6, rx: 6, class: 'cs-webhl' }, g);
      if (tag === 'h1' || tag === 'h2') txt(g, 26, y + h - 9, t, tag === 'h1' ? 'cs-webh1' : 'cs-webh2', 'start');
      else if (tag === 'img') { el('rect', { x: 26, y: y, width: 92, height: h, rx: 6, class: 'cs-webimg' }, g); el('path', { d: 'M32 ' + (y + h - 8) + 'L54 ' + (y + 20) + 'L72 ' + (y + h - 20) + 'L84 ' + (y + h - 30) + 'L112 ' + (y + h - 8) + 'Z', class: 'cs-webimgm' }, g); txt(g, 130, y + h / 2 + 5, t, 'cs-webp', 'start'); }
      else if (tag === 'input' || tag === 'select') { var lw = Math.min(200, t.length * 7.6 + 10); txt(g, 26, y + 22, t, 'cs-webp', 'start'); el('rect', { x: 30 + lw, y: y + 4, width: 190, height: h - 8, rx: 5, class: 'cs-webfield' }, g); if (tag === 'select') txt(g, 30 + lw + 176, y + 22, '▾', 'cs-webp'); }
      else if (tag === 'radio' || tag === 'check') { if (tag === 'radio') el('circle', { cx: 34, cy: y + 12, r: 7, class: 'cs-webfield' }, g); else el('rect', { x: 27, y: y + 5, width: 14, height: 14, rx: 3, class: 'cs-webfield' }, g); txt(g, 50, y + 17, t, 'cs-webp', 'start'); }
      else if (tag === 'button') { var bw = Math.max(80, t.length * 8 + 30); el('rect', { x: 26, y: y + 2, width: bw, height: h - 4, rx: 8, class: 'cs-webbtn' }, g); txt(g, 26 + bw / 2, y + h / 2 + 5, t, 'cs-webbtnt'); }
      else if (tag === 'li') { el('circle', { cx: 34, cy: y + 12, r: 3.5, class: 'cs-webbullet' }, g); txt(g, 46, y + 17, t, 'cs-webp', 'start'); }
      else if (tag === 'table') { var cells = t.split('|'); cells.forEach(function (c, k) { var cw = (W - 60) / Math.max(1, cells.length); el('rect', { x: 26 + k * cw, y: y + 4, width: cw, height: h - 8, class: 'cs-webfield' }, g); txt(g, 26 + k * cw + cw / 2, y + h / 2 + 5, c, 'cs-webp'); }); }
      else txt(g, 26, y + 17, t, tag === 'a' ? 'cs-weba' : 'cs-webp', 'start');
      q.rise(g, KK + i + tag + t, 150);
      y += h + 6;
    });
    return s;
  }

  R.addKind('bits', bits, []);
  R.addKind('gates', gates, ['gates']);
  R.addKind('cpu', cpu, []);
  R.addKind('network', network, ['nodes']);
  R.addKind('flow', flow, ['nodes']);
  R.addKind('array', array, ['vals']);
  R.addKind('db', db, ['tables']);
  R.addKind('code', code, ['lines']);
  R.addKind('cycle', cycle, ['stages']);
  R.addKind('timeline', timeline, ['events']);
  R.addKind('cards', cards, ['items']);
  R.addKind('browser', browser, ['items']);
})();
