// Maths rendering for the revision site: KaTeX with two macros, a working board that adds a step's lines and moves the
// pieces that carry over (a morph), and the checker for what a student types (the pictures are maths-scenes.js). Used by the maths desk (maths/maths-desk.js) and the maths hub (maths.html).
//   \hl{...}      highlights the bit that matters (it glows as the line arrives)
//   \mv{key}{...} tags a piece: when the next line has the same key, that piece slides from its old place to its new
(function () {
  'use strict';
  var reduce = function () { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; };
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  // ---------- KaTeX ----------
  var MACROS = { '\\hl': '\\htmlClass{mx-hl}{#1}', '\\mv': '\\htmlData{mv=#1}{#2}' };
  function tex(s, display) {
    if (!window.katex) return '<code>' + esc(s) + '</code>';
    try {
      return window.katex.renderToString(String(s), {
        displayMode: !!display, throwOnError: false, strict: false, macros: Object.assign({}, MACROS),
        trust: function (c) { return c.command === '\\htmlClass' || c.command === '\\htmlData'; }
      });
    } catch (e) { return '<code>' + esc(s) + '</code>'; }
  }
  // Text with $...$ maths in it (the exam's own words).
  function inline(s) {
    return String(s == null ? '' : s).split(/(\$[^$]+\$)/).map(function (bit) {
      return /^\$[^$]+\$$/.test(bit) ? tex(bit.slice(1, -1)) : esc(bit).replace(/\n/g, '<br>');
    }).join('');
  }

  // ---------- expressions (graphs and answer checking) ----------
  // Accepts what students type: 3x^2, 3x², 2(x+1), −4, 36π, √2, 1/2x, ln, e^x. Returns f(vars) or throws.
  function normal(s) {
    return String(s).toLowerCase()
      .replace(/[−–—]/g, '-').replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/π/g, 'pi').replace(/√/g, 'sqrt')
      .replace(/[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, function (r) { return '^(' + r.split('').map(function (c) { return c === '⁻' ? '-' : '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c); }).join('') + ')'; })
      .replace(/\s+/g, '');
  }
  // A number as typed with its units, money signs or percent: "113.10 cm³", "€1,200", "45%".
  function stripUnits(s) {
    // Standard form as people type it: 6.7 × 10²¹, 6.7 x 10^21, 6.7e21.
    s = String(s).replace(/(\d)\s*[x×*]\s*10\s*\^/gi, '$1*10^').replace(/(\d)\s*[x×]\s*10(?=[⁻⁰¹²³⁴⁵⁶⁷⁸⁹])/gi, '$1*10').replace(/(\d)e([+-]?\d+)\b/gi, '$1*10^($2)');
    return String(s).replace(/[€£$%]/g, '').replace(/(\d),(?=\d{3}\b)/g, '$1')
      .replace(/\b(cm|mm|km|m|kg|g|ml|l|litres?|metres?|units?|seconds?|s|minutes?|hours?|days?|years?|degrees?|°)\s*(\^?\s*[23]|[²³])?(?![a-z])/gi, '')
      .replace(/°/g, '').replace(/\b(sq\.?|square|cubic|per|approx\.?|approximately)\b/gi, '')
      // Words after the number ("atoms", "people", "students per class"), but not π.
      .replace(/(\d|\))\s*(?!pi\b)[a-z][a-z\s]*$/i, '$1').trim();
  }
  function compile(src) {
    var s = normal(src), i = 0;
    function peek() { return s[i]; }
    function eat(c) { if (s[i] === c) { i++; return true; } return false; }
    function num() {
      var m = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i));
      if (!m) return null;
      i += m[0].length;
      var v = parseFloat(m[0]);
      return function () { return v; };
    }
    function atom() {
      var n = num();
      if (n) return n;
      if (eat('(')) { var e = expr(); if (!eat(')')) throw new Error('bracket'); return e; }
      var m = /^(sqrt|ln|log|exp|sin|cos|tan|pi|e|[a-z])/.exec(s.slice(i));
      if (!m) throw new Error('bad ' + s.slice(i, i + 4));
      i += m[0].length;
      var w = m[0];
      if (w === 'pi') return function () { return Math.PI; };
      if (w === 'e') return function () { return Math.E; };
      if (/^(sqrt|ln|log|exp|sin|cos|tan)$/.test(w)) {
        var arg = power();
        var fn = { sqrt: Math.sqrt, ln: Math.log, log: Math.log10, exp: Math.exp, sin: Math.sin, cos: Math.cos, tan: Math.tan }[w];
        return function (v) { return fn(arg(v)); };
      }
      return function (v) { if (!(w in v)) throw new Error('var ' + w); return v[w]; };
    }
    function power() {
      var b = atom();
      if (eat('^')) { var neg = eat('-'), ex = unary(); return function (v) { var p = ex(v); return Math.pow(b(v), neg ? -p : p); }; }
      return b;
    }
    function unary() { if (eat('-')) { var a = unary(); return function (v) { return -a(v); }; } eat('+'); return power(); }
    function term() {
      var a = unary();
      for (;;) {
        if (eat('*')) { var b = unary(); a = (function (x, y) { return function (v) { return x(v) * y(v); }; })(a, b); }
        else if (eat('/')) { var c = unary(); a = (function (x, y) { return function (v) { return x(v) / y(v); }; })(a, c); }
        else if (i < s.length && /[0-9a-z(.]/.test(peek())) { var d = power(); a = (function (x, y) { return function (v) { return x(v) * y(v); }; })(a, d); }
        else return a;
      }
    }
    function expr() {
      var a = term();
      for (;;) {
        if (eat('+')) { var b = term(); a = (function (x, y) { return function (v) { return x(v) + y(v); }; })(a, b); }
        else if (eat('-')) { var c = term(); a = (function (x, y) { return function (v) { return x(v) - y(v); }; })(a, c); }
        else return a;
      }
    }
    var f = expr();
    if (i !== s.length) throw new Error('left ' + s.slice(i));
    return function (vars) { return f(vars || {}); };
  }
  function evalNum(s) { var f = compile(s); var v = f({}); if (!isFinite(v)) throw new Error('nan'); return v; }

  // ---------- checking an answer ----------
  // Returns { ok, show } (show: the right answer, written for the student) or { error } when it can't be read.
  function close(a, b, tol) { return Math.abs(a - b) <= (tol == null ? 1e-6 : tol) + 1e-9 * Math.max(1, Math.abs(b)); }
  function numbersIn(s) {
    var bits = String(s).replace(/\bor\b|\band\b|;|\|/gi, ',').replace(/[a-z]\s*=/gi, '').split(',');
    return bits.map(function (b) { return b.trim(); }).filter(Boolean).map(evalNum);
  }
  // Why a wrong answer is wrong, without giving it away (the user's list for all questions: "explain why an answer is
  // wrong"): a sign, a power of 10 (decimal point or units), π left in or out, a square or square root, double or
  // half, off by one, rounding; else too big or too small. CS has the same in cs/cs-mark.js.
  function numWhy(v, want, tol) {
    function near(x) { return Math.abs(v - x) <= Math.max(tol || 0, 1e-6 * Math.max(1, Math.abs(x))); }
    if (want && near(-want)) return 'Right size, wrong sign.';
    if (want) for (var k = 1; k <= 6; k++) { var f = Math.pow(10, k); if (near(want * f) || near(want / f)) return 'The digits look right, but it\'s ' + f + ' times too ' + (Math.abs(v) > Math.abs(want) ? 'big' : 'small') + ': check the decimal point or the units.'; }
    if (want && Math.abs(want % Math.PI) > 1e-6 && (near(want * Math.PI) || near(want / Math.PI))) return Math.abs(v) > Math.abs(want) ? 'Check π: it looks like it\'s in there one time too many.' : 'Check π: it looks like it\'s been left out.';
    if (want && Math.abs(want) !== 1 && want > 0 && v > 0 && (near(want * want) || near(Math.sqrt(want)))) return near(want * want) ? 'Yours is the answer squared: is there a square (or a square root) too many?' : 'Yours is the square root of the answer: did a square go missing?';
    if (want && (near(want * 2) || near(want / 2))) return 'Yours is ' + (Math.abs(v) > Math.abs(want) ? 'double' : 'half') + ' the answer.';
    if (Math.round(want) === want && Math.round(v) === v && Math.abs(v - want) === 1) return 'Off by one: check whether you count the first (or the last) one.';
    if (Math.abs(v - want) <= 0.02 * Math.abs(want)) return 'Very close: check your rounding (round only at the end, to what the question asks).';
    return 'Yours is too ' + (v > want ? 'big' : 'small') + '.';
  }
  // The terms of a polynomial in one letter (up to x⁴), when both are one: which power is off.
  function terms(f, name) {
    var xs = [-2, -1, 0, 1, 2], ys = xs.map(function (x) { var o = {}; o[name] = x; return f(o); });
    if (!ys.every(isFinite)) return null;
    var n = 5, A = xs.map(function (x, i) { return [1, x, x * x, x * x * x, x * x * x * x, ys[i]]; });
    for (var c = 0; c < n; c++) {
      var piv = c; for (var r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r;
      var tmp = A[c]; A[c] = A[piv]; A[piv] = tmp;
      for (var r2 = 0; r2 < n; r2++) if (r2 !== c) { var m = A[r2][c] / A[c][c]; for (var k = c; k <= n; k++) A[r2][k] -= m * A[c][k]; }
    }
    var co = A.map(function (row, i) { return row[n] / row[i]; });
    var ok = [0.37, 2.6, -3.1].every(function (x) { var o = {}; o[name] = x; var y = f(o), g = co.reduce(function (s, a, i) { return s + a * Math.pow(x, i); }, 0); return Math.abs(y - g) <= 1e-6 * Math.max(1, Math.abs(y)); });
    return ok ? co : null;
  }
  function exprWhy(user, right, name) {
    var xs = [-2.3, -0.7, 0.4, 1.9, 3.1], d = [], r = [], i, o;
    for (i = 0; i < xs.length; i++) { o = {}; o[name] = xs[i]; var u = user(o), w = right(o); if (!isFinite(u) || !isFinite(w)) return ''; d.push(u - w); r.push(w ? u / w : null); }
    if (d.every(function (v) { return Math.abs(v - d[0]) < 1e-6 * Math.max(1, Math.abs(d[0])); })) return 'Every term with ' + name + ' is right; the number on its own is off.';
    if (r.every(function (v) { return v != null && Math.abs(v + 1) < 1e-6; })) return 'Every sign is the wrong way round.';
    if (r.every(function (v) { return v != null && Math.abs(v - r[0]) < 1e-6 * Math.max(1, Math.abs(r[0])); })) return 'It\'s ' + (Math.abs(r[0]) > 1 ? +Math.abs(r[0]).toFixed(3) + ' times too big' : 'too small, by ' + +(1 / Math.abs(r[0])).toFixed(3) + ' times') + (r[0] < 0 ? ', with the sign flipped' : '') + '.';
    var cu = terms(user, name), cr = terms(right, name);
    if (cu && cr) {
      var off = []; for (i = 0; i < 5; i++) if (Math.abs(cu[i] - cr[i]) > 1e-6 * Math.max(1, Math.abs(cr[i]))) off.push(i);
      var nm = function (k) { return k === 0 ? 'the number on its own' : 'the ' + name + (k > 1 ? '⁰¹²³⁴'[k] : '') + ' term'; };
      if (off.length && off.length < 3) return (off.length === 1 ? 'Only ' + nm(off[0]) + ' is wrong' : nm(off[0]) + ' and ' + nm(off[1]) + ' are wrong') + '; the rest is right.';
    }
    return '';
  }
  function lineOf(F) {
    var c = F({ x: 0, y: 0 }), a = F({ x: 1, y: 0 }) - c, b = F({ x: 0, y: 1 }) - c;
    var lin = [[2.5, -1.5], [-3, 4]].every(function (p) { var v = F({ x: p[0], y: p[1] }); return Math.abs(v - (a * p[0] + b * p[1] + c)) < 1e-6 * Math.max(1, Math.abs(v)); });
    return lin ? { a: a, b: b, c: c } : null;
  }
  function lineWhy(U, R) {
    var u = lineOf(U), r = lineOf(R);
    if (!u || !r || Math.abs(r.b) < 1e-9) return '';
    if (Math.abs(u.b) < 1e-9) return 'Yours is a straight up-and-down line (no y in it).';
    var mu = -u.a / u.b, mr = -r.a / r.b, close = function (p, q) { return Math.abs(p - q) < 1e-6 * Math.max(1, Math.abs(q)); };
    if (close(mu, mr)) return 'Right slope, but your line is in the wrong place: check the point you put in.';
    if (mr && close(mu, -mr)) return 'Your slope has the wrong sign.';
    if (mr && close(mu, -1 / mr)) return 'That\'s the slope of a line at right angles to the one you want.';
    if (mr && close(mu, 1 / mr)) return 'Your slope is upside down: it\'s the change in y over the change in x.';
    var cu = -u.c / u.b, cr = -r.c / r.b;
    if (close(cu, cr)) return 'It cuts the y-axis in the right place, but the slope is wrong.';
    return 'The slope is wrong (and so the line).';
  }
  // What people type that the reader below doesn't take as it is: a mixed number ("1 1/2"), a decimal comma ("2,5"),
  // ≈ or ~ in front, and a percent for a decimal (45% for 0.45, when the answer isn't a percent itself).
  function tidy(raw, comma) {
    raw = raw.replace(/^[≈~]\s*|^(about|approx\.?|approximately)\s+/i, '').replace(/(^|[^\d.])(\d+)\s+(\d+)\s*\/\s*(\d+)(?![\d.])/g, '$1($2+$3/$4)')
    return comma ? raw.replace(/(\d),(\d{1,2})(?![\d.,])/g, '$1.$2') : raw;
  }
  // A complex number typed as a + bi: [real, imaginary] (i is a letter here, so the sum must be straight in i).
  function complexOf(s) {
    var f = compile(tidy(String(s).replace(/^[a-z]\s*=\s*/i, ''), true).replace(/(\d)\s*j\b/g, '$1i'));
    var a0 = f({ i: 0 }), a1 = f({ i: 1 }), a2 = f({ i: 2.5 });
    if (!isFinite(a0) || !isFinite(a1) || Math.abs(a2 - (a0 + 2.5 * (a1 - a0))) > 1e-6 * Math.max(1, Math.abs(a2))) throw new Error('not a + bi');
    return [a0, a1 - a0];
  }
  // An inequality, a chain ("-1 < x ≤ 4") or several joined by "or"/"and": returns test(value) → true/false.
  function ineqOf(s, name) {
    var t = String(s).replace(/\\le(q)?\b|≤|=</g, '<=').replace(/\\ge(q)?\b|≥|=>/g, '>=').replace(/\$|\\/g, '');
    var ors = t.split(/\bor\b|∪/i).map(function (o) {
      return o.split(/\band\b|,/i).map(function (piece) {
        var bits = piece.split(/(<=|>=|<|>)/).map(function (b) { return b.trim(); });
        if (bits.length < 3) throw new Error('no inequality');
        var sides = [], ops = [];
        bits.forEach(function (b, j) { if (j % 2) ops.push(b); else sides.push(compile(b)); });
        return function (x) {
          var o = {}; o[name] = x;
          return ops.every(function (op, j) {
            var l = sides[j](o), r = sides[j + 1](o), eps = 1e-9 * Math.max(1, Math.abs(r));
            return op === '<' ? l < r - eps : op === '>' ? l > r + eps : op === '<=' ? l <= r + eps : l >= r - eps;
          });
        };
      });
    });
    return function (x) { return ors.some(function (ands) { return ands.every(function (f) { return f(x); }); }); };
  }
  function check(ans, input) {
    var raw = String(input == null ? '' : input).trim();
    if (!ans) return { error: 'no answer' };
    var show = ans.show || (ans.value != null ? String(ans.value) : '');
    if (ans.type === 'choice') return { ok: +input === ans.value, show: ans.options[ans.value] };
    if (!raw) return { error: 'Type your answer first.' };
    try {
      if (ans.type === 'number') {
        var t1 = tidy(raw.replace(/^[a-z]+\s*=\s*/i, ''), true), v = evalNum(stripUnits(t1.split('=').pop()));
        if (!close(v, ans.value, ans.tol) && /%\s*$/.test(t1) && ans.unit !== '%' && close(v / 100, ans.value, ans.tol)) v = v / 100;
        var okN = close(v, ans.value, ans.tol);
        return { ok: okN, show: show, note: okN ? '' : numWhy(v, ans.value, ans.tol) };
      }
      if (ans.type === 'numbers') {
        var got = numbersIn(stripUnits(tidy(raw))), want = ans.values.slice();
        if (got.length !== want.length) return { ok: false, show: show, note: 'There should be ' + want.length + ' answers; you have ' + got.length + '.' };
        var bad = got.filter(function (g) { var k = want.findIndex(function (w) { return close(g, w, ans.tol); }); if (k < 0) return true; want.splice(k, 1); return false; });
        return { ok: !bad.length, show: show, note: bad.length ? (bad.length < got.length ? (got.length - bad.length) + ' of your ' + got.length + (got.length - bad.length > 1 ? ' are' : ' is') + ' right; ' + bad.join(', ') + (bad.length > 1 ? ' aren\'t' : ' isn\'t') + '.' + (bad.length === 1 && want.length === 1 ? ' ' + numWhy(bad[0], want[0], ans.tol) : '')
          : 'None of them is right.' + (got.length === 1 ? ' ' + numWhy(got[0], want[0], ans.tol) : '')) : '' };
      }
      if (ans.type === 'point') {
        var p = numbersIn(stripUnits(tidy(raw).replace(/[()]/g, ''))), T = ans.tol || 1e-6;
        var okX = p.length === 2 && close(p[0], ans.value[0], T), okY = p.length === 2 && close(p[1], ans.value[1], T);
        var swap = p.length === 2 && close(p[0], ans.value[1], T) && close(p[1], ans.value[0], T);
        return { ok: okX && okY, show: show, note: okX && okY ? '' : p.length !== 2 ? 'A point is two numbers: (x, y).' : swap ? 'You swapped them: a point is (x, y), across then up.'
          : okX ? 'Your x is right; your y isn\'t. ' + numWhy(p[1], ans.value[1], T) : okY ? 'Your y is right; your x isn\'t. ' + numWhy(p[0], ans.value[0], T) : 'Neither the x nor the y is right.' };
      }
      if (ans.type === 'expr') {
        var name = (ans.var || 'x').toLowerCase(), user = compile(raw.replace(/^[a-z]+\s*[′'’]*\s*(\([a-z]\))?\s*=\s*/i, '').replace(/^dy\/dx\s*=\s*/i, '')), right = compile(ans.value);
        var xs = [-2.3, -0.7, 0.4, 1.9, 3.1], same = xs.every(function (x) {
          var o = {}; o[name] = x; var a = user(o), b = right(o);
          return isFinite(a) && Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b));
        });
        return { ok: same, show: show, note: same ? '' : exprWhy(user, right, name) };
      }
      if (ans.type === 'equation') {
        var side = function (e) { var h = e.split('='); if (h.length !== 2) throw new Error('='); var l = compile(h[0]), r = compile(h[1]); return function (v) { return l(v) - r(v); }; };
        var U = side(raw), R = side(ans.value), pts = [[0.3, 1.7], [-1.2, 2.5], [2.2, -0.9], [1.1, 4.3]], k = null;
        var eq = pts.every(function (p) {
          var u = U({ x: p[0], y: p[1] }), r = R({ x: p[0], y: p[1] });
          if (Math.abs(r) < 1e-9) return Math.abs(u) < 1e-9;
          var ratio = u / r; if (k === null) k = ratio; return Math.abs(ratio - k) < 1e-6 * Math.max(1, Math.abs(k)) && Math.abs(k) > 1e-9;
        });
        return { ok: eq, show: show, note: eq ? '' : lineWhy(U, R) };
      }
      if (ans.type === 'complex') {
        // value [real, imaginary]: "3 − 4i", "-4i + 3", "z = 3-4i", "i", "2i" (written as a + bi, no i² in it).
        var zc = complexOf(raw), Tz = ans.tol || 1e-6, okRe = close(zc[0], ans.value[0], Tz), okIm = close(zc[1], ans.value[1], Tz);
        return { ok: okRe && okIm, show: show, note: okRe && okIm ? '' : close(zc[0], ans.value[1], Tz) && close(zc[1], ans.value[0], Tz) ? 'You swapped them: the number on its own is the real part, the number with i the imaginary part.'
          : okRe ? 'The real part is right; the part with i isn\'t. ' + numWhy(zc[1], ans.value[1], Tz) : okIm ? 'The part with i is right; the real part isn\'t. ' + numWhy(zc[0], ans.value[0], Tz) : 'Neither the real part nor the part with i is right.' };
      }
      if (ans.type === 'ineq') {
        // value like "x<=3", "-1<x<=4", "x<-2 or x>3" (var: the letter). Right when it is true for exactly the same values.
        var vn = (ans.var || 'x').toLowerCase(), Ui = ineqOf(raw, vn), Ri = ineqOf(ans.value, vn), ends = (String(ans.value).match(/-?\d+(\.\d+)?(\/\d+)?/g) || []).map(evalNum), xs2 = [-1e4, 1e4, 0];
        ends.forEach(function (b) { xs2.push(b, b - 0.5, b + 0.5, b - 1e-3, b + 1e-3); });
        ends.forEach(function (b, j) { if (j) xs2.push((b + ends[j - 1]) / 2); });
        for (var g = -60; g <= 60; g += 0.25) xs2.push(g);
        var off = xs2.filter(function (x) { return Ui(x) !== Ri(x); });
        if (!off.length) return { ok: true, show: show, note: '' };
        var atEnds = off.every(function (x) { return ends.some(function (b) { return close(x, b, 1e-9); }); });
        var flipped = xs2.filter(function (x) { return !ends.some(function (b) { return close(x, b, 1e-9); }); }).every(function (x) { return Ui(x) !== Ri(x); });
        return { ok: false, show: show, note: atEnds ? 'Nearly: check whether the end number itself is included (< or ≤).' : flipped ? 'The inequality points the wrong way.' : 'Those aren\'t the right values of ' + vn + '.' };
      }
    } catch (e) { return { error: 'I couldn’t read that. Type just the answer, like ' + (ans.type === 'expr' ? '6x − 4' : ans.type === 'point' ? '(2, −5)' : ans.type === 'equation' ? 'y = 2x + 1' : ans.type === 'numbers' ? '1, 3' : ans.type === 'complex' ? '3 − 4i' : ans.type === 'ineq' ? 'x ≤ 3' : '12.5') + '.' }; }
    return { ok: null, show: show };
  }

  // ---------- the working board ----------
  // board.step(lines, opts): adds the lines under what's there; earlier lines dim. A piece tagged \mv{k} in the last
  // line slides from there to its place in the new line; the rest is written in left to right; \hl parts glow.
  function Board(host) {
    this.host = host;
    host.classList.add('mx-board');
  }
  Board.prototype.clear = function () { this.host.innerHTML = ''; };
  Board.prototype.step = function (lines, opts) {
    var host = this.host, prev = host.lastElementChild, motion = !reduce() && !(opts && opts.still);
    host.querySelectorAll('.mx-line.is-new').forEach(function (n) { n.classList.remove('is-new'); });
    (lines || []).forEach(function (src, k) {
      var line = document.createElement('div');
      line.className = 'mx-line is-new';
      line.innerHTML = tex(src, true);
      host.appendChild(line);
      if (!motion) return;
      var before = prev && prev.querySelectorAll ? Array.prototype.slice.call(prev.querySelectorAll('[data-mv]')) : [];
      var movers = [];
      before.forEach(function (old) {
        var key = old.getAttribute('data-mv'), now = line.querySelector('[data-mv="' + key + '"]');
        if (!now) return;
        var a = old.getBoundingClientRect(), b = now.getBoundingClientRect();
        movers.push(now);
        now.animate([{ transform: 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px)', color: '#FFC800' },
          { transform: 'none', color: '#FFC800', offset: .8 }, { transform: 'none' }],
          { duration: 900, delay: 250 + k * 700, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'backwards' });
      });
      // The rest of the line is written in left to right, a symbol at a time, once the movers have set off.
      var start = (movers.length ? 650 : 120) + k * 700, bits = [];
      line.querySelectorAll('.katex-html > .base').forEach(function (b) {
        Array.prototype.forEach.call(b.children, function (c) {
          if (!c.classList.contains('strut') && !c.matches('[data-mv]') && !c.querySelector('[data-mv]')) bits.push(c);
        });
      });
      var gap = bits.length ? Math.min(55, 900 / bits.length) : 0;
      bits.forEach(function (c, j) {
        c.animate([{ opacity: 0, filter: 'blur(4px)' }, { opacity: 1, filter: 'blur(0)' }],
          { duration: 300, delay: start + j * gap, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
      });
      movers.forEach(function (m) { m.style.position = 'relative'; m.style.zIndex = '2'; });
      line.querySelectorAll('.mx-hl').forEach(function (h) {
        h.animate([{ backgroundColor: 'rgba(255,200,0,0)' }, { backgroundColor: 'rgba(255,200,0,.5)' }, { backgroundColor: 'rgba(255,200,0,.18)' }],
          { duration: 1000, delay: start + bits.length * gap + 150, fill: 'backwards' });
      });
      prev = line;
    });
    if (opts && opts.follow) setTimeout(function () { var last = host.lastElementChild; if (last && last.scrollIntoView) last.scrollIntoView({ block: 'nearest', behavior: reduce() ? 'auto' : 'smooth' }); }, 60);
  };

  // The pictures (graphs, solids, bags, dice, spinners, trees, charts...) are in maths/maths-scenes.js, which adds
  // MathsRender.vis when it loads.
  window.MathsRender = { tex: tex, inline: inline, compile: compile, check: check, Board: Board, vis: function () { return null; }, esc: esc };
})();
