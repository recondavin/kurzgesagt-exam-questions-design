// Marks what a student types for a Computer Science exam part, the way its marking scheme does
// (tools/cs/BRIEF.md "Answers"): window.CsMark.check(answer, input) -> {ok, got, max, points, note}.
//   text    one exact answer (binary, hex, a word): spaces and case don't matter; `accept` lists other forms
//   number  a value within `tol` (units and commas ignored)
//   choice  the option picked (input is its index)
//   keys    an explanation marked by the scheme's points: a point is earned when the answer has every word group of
//           one of its `alts` ("a|b" = either; words match at the start of the student's words, so "process" takes
//           "processes" and "processing"); full marks at `need` points. A part comparing two things names them in
//           `subjects` ({"digital": "digital", "analogue": "analog|analogue"}); in an alt, the groups after "@analogue"
//           count only when they are said about that one (see `about`), and not after a "not" (see `denied`)
//   fields  one answer per printed prompt ("Data in RAM:"); input is an array, one per field
//   table   the blank cells of a table; input is an array, one per blank, in order
//   code    code the student writes, marked by the scheme's points like keys, but each group is a fragment of code
//           that must appear in it (spaces, case and the kind of quotes don't matter; "a|b" either fragment)
//   circuit a logic circuit built on the desk's circuit builder: input is {gates: [{id, type, in: [ids]}], out: [an id per
//           output]}; full marks when each output (`outName`) gives what the scheme's circuit (`gates`, `out`) gives for
//           every combination of `inputs` (any circuit that works, not only the scheme's), else a share for the
//           scheme's gates and wires it has, and a note with one case it gets wrong
// `max` is the part's marks when given (check(answer, input, marks)), else the points' or fields' count.
(function () {
  'use strict';
  function low(s) { return String(s == null ? '' : s).toLowerCase(); }
  function squash(s) { return low(s).replace(/[\s_]+/g, '').replace(/^0x|h$/i, ''); }
  // Words of an answer: letters and digits, with simple word endings kept on (the match is by start of word).
  function words(s) {
    return low(s).replace(/[’']/g, '').replace(/[^a-z0-9.+\-/]+/g, ' ').replace(/(^|\s)[.\-]+|[.\-]+(\s|$)/g, ' ').trim().split(/\s+/).filter(Boolean);
  }
  // One of the scheme's words matches a student's word when the student's word starts with it (at least three
  // letters of it, or the whole of a shorter word), or the scheme's word starts with a long enough student word.
  function wordHit(sw, tw) {
    if (sw === tw) return true;
    if (sw.length >= 3 && tw.indexOf(sw) === 0) return true;
    if (tw.length >= 5 && sw.indexOf(tw) === 0) return true;
    return false;
  }
  function phraseIn(phrase, toks) {
    var p = words(phrase);
    if (!p.length) return false;
    for (var i = 0; i + p.length <= toks.length; i++) {
      var ok = true;
      for (var j = 0; j < p.length; j++) if (!wordHit(p[j], toks[i + j])) { ok = false; break; }
      if (ok) return true;
    }
    return false;
  }
  function groupIn(group, toks) { return String(group).split('|').some(function (alt) { return phraseIn(alt, toks); }); }
  // Where a phrase starts in the student's words (every place).
  function phraseAt(phrase, toks) {
    var p = words(phrase), at = [];
    for (var i = 0; p.length && i + p.length <= toks.length; i++) {
      var ok = true;
      for (var j = 0; j < p.length; j++) if (!wordHit(p[j], toks[i + j])) { ok = false; break; }
      if (ok) at.push(i);
    }
    return at;
  }
  // Comparisons (the user, of "digital sensors measure ... a range of values while an analogue sensor ... can only
  // output two results" given 4/4: "this is wrong"): each place a compared thing is named, the longest name first
  // (so "non-functional" isn't also "functional"). A name matches a word as it is or with a plural or -ing ending, not
  // as any start of a word ("app" isn't "appears", "http" isn't "https"). A name straight after "than", "unlike",
  // "with", "as", "to", "from" or "of" ("faster than RAM", "compatible with ASCII", "differs from HTTP", "a use of IP")
  // is the thing compared against, not the one being described, unless a "which" follows it.
  function nameHit(sw, tw) {
    return tw === sw || tw === sw + 's' || tw === sw + 'es' || tw === sw + 'ing' || (/e$/.test(sw) && tw === sw.slice(0, -1) + 'ing');
  }
  var AGAINST = { than: 1, unlike: 1, 'with': 1, as: 1, to: 1, from: 1, of: 1, versus: 1, vs: 1 }, REL = { which: 1, that: 1, who: 1, whose: 1 };
  function named(subjects, toks) {
    var names = [], marks = [];
    Object.keys(subjects || {}).forEach(function (key) {
      String(subjects[key]).split('|').forEach(function (ph) { var w = words(ph); if (w.length) names.push({ key: key, w: w }); });
    });
    names.sort(function (x, y) { return y.w.length - x.w.length || y.w.join(' ').length - x.w.join(' ').length; });
    for (var i = 0; i < toks.length; i++) {
      for (var s = 0; s < names.length; s++) {
        var w = names[s].w, ok = i + w.length <= toks.length;
        for (var j = 0; ok && j < w.length; j++) if (!nameHit(w[j], toks[i + j])) ok = false;
        if (ok) {
          marks.push({ i: i, key: names[s].key, against: !!AGAINST[toks[i - 1]] && !REL[toks[i + w.length]] });
          i += w.length - 1;
          break;
        }
      }
    }
    return marks;
  }
  // What words at a place are said about: the thing named nearest before them ("analogue gives a range"; "unlike ROM,
  // RAM can be changed"; "RAM is faster than ROM"), or, with nothing named before, the next one named.
  function about(marks, pos) {
    var before = null, after = null, any = null;
    marks.forEach(function (m) {
      if (m.i <= pos) { any = m; if (!m.against) before = m; } else if (!after && !m.against) after = m;
    });
    return (before || after || any || {}).key;
  }
  // "HTTPS is not secure" says nothing for HTTPS being secure: a word with not, no, never, can't, isn't, doesn't,
  // without... one or two words before it doesn't count for a side. (A point that is itself a "not" says it in its
  // own words: "cannot be changed".)
  var NOT = { not: 1, no: 1, never: 1, cannot: 1, cant: 1, isnt: 1, arent: 1, doesnt: 1, dont: 1, wont: 1, wasnt: 1, without: 1, nor: 1, neither: 1, non: 1 };
  function denied(toks, i) { return !!(NOT[toks[i - 1]] || NOT[toks[i - 2]]); }
  // An alt's groups after "@digital" are said about digital, up to the next "@..." group; groups before any "@" can be
  // anywhere in the answer.
  function altIn(alt, toks, marks) {
    var gs = Array.isArray(alt) ? alt : [alt], who = null;
    return gs.every(function (g) {
      if (/^@/.test(g)) { who = String(g).slice(1); return true; }
      if (who == null || !marks) return groupIn(g, toks);
      return String(g).split('|').some(function (ph) {
        return phraseAt(ph, toks).some(function (i) { return about(marks, i) === who && !denied(toks, i); });
      });
    });
  }
  // The same answer with the compared things swapped (two of them): the checker's test that a point is tied to its side.
  function swapped(a, text) {
    var keys = Object.keys(a.subjects || {});
    if (keys.length !== 2) return null;
    var toks = words(text), marks = named(a.subjects, toks), first = keys.map(function (k) { return words(String(a.subjects[k]).split('|')[0]).join(' '); });
    var out = [], m = 0;
    for (var i = 0; i < toks.length; i++) {
      if (m < marks.length && marks[m].i === i) {
        var names = String(a.subjects[marks[m].key]).split('|').map(words).filter(function (w) {
          return w.every(function (x, j) { return nameHit(x, toks[i + j] || ''); });
        }).sort(function (x, y) { return y.length - x.length; });
        out.push(first[1 - keys.indexOf(marks[m].key)]);
        i += (names[0] || [1]).length - 1;
        m++;
      } else out.push(toks[i]);
    }
    return out.join(' ');
  }

  function keys(a, input, marks) {
    var toks = words(input), pts = a.points || [], said = a.subjects ? named(a.subjects, toks) : null;
    var hits = pts.map(function (p) { return (p.alts || []).some(function (alt) { return altIn(alt, toks, said); }); });
    var need = a.need || pts.length, earned = pts.map(function (p, i) { return hits[i] ? (p.marks || 1) : 0; }).sort(function (x, y) { return y - x; });
    var per = pts.length ? pts.map(function (p) { return p.marks || 1; }).sort(function (x, y) { return y - x; }) : [];
    // Marks for the best `need` points earned, scaled to the part's marks when they're given.
    var full = per.slice(0, need).reduce(function (s, v) { return s + v; }, 0) || need, max = marks || full;
    var got = Math.round(max * Math.min(1, earned.slice(0, need).reduce(function (s, v) { return s + v; }, 0) / full) * 10) / 10;
    var n = hits.filter(Boolean).length;
    return { ok: n >= need, got: got, max: max, points: hits, note: n >= need ? '' : 'The scheme wants ' + need + ' point' + (need > 1 ? 's' : '') + '; you made ' + n + '.' };
  }
  // Code: compared with its spaces taken out, in lower case, every quote the same.
  function flat(s) { return low(s).replace(/[\u2018\u2019\u201c\u201d']/g, '"').replace(/\s+/g, ''); }
  function codeAlt(alt, code) {
    return (Array.isArray(alt) ? alt : [alt]).every(function (g) {
      return String(g).split('|').some(function (frag) { var f = flat(frag); return f && code.indexOf(f) >= 0; });
    });
  }
  function code(a, input, marks) {
    var c = flat(input), pts = a.points || [];
    var hits = pts.map(function (p) { return (p.alts || []).some(function (alt) { return codeAlt(alt, c); }); });
    var need = a.need || pts.length, per = pts.map(function (p) { return p.marks || 1; }).sort(function (x, y) { return y - x; });
    var earned = pts.map(function (p, i) { return hits[i] ? (p.marks || 1) : 0; }).sort(function (x, y) { return y - x; });
    var full = per.slice(0, need).reduce(function (s, v) { return s + v; }, 0) || need, max = marks || full;
    var got = Math.round(max * Math.min(1, earned.slice(0, need).reduce(function (s, v) { return s + v; }, 0) / full) * 10) / 10;
    var n = hits.filter(Boolean).length;
    return { ok: n >= need, got: got, max: max, points: hits, note: n >= need ? '' : 'The scheme wants ' + need + ' thing' + (need > 1 ? 's' : '') + ' in the code; yours has ' + n + '.' };
  }
  function exact(a, input) {
    var v = squash(input), all = [a.value].concat(a.accept || []).map(squash);
    return all.indexOf(v) >= 0;
  }
  function number(a, input) {
    var s = String(input == null ? '' : input).replace(/,(?=\d{3})/g, '').replace(/[^\d.\-eE]+/g, ' ').trim().split(/\s+/)[0];
    var x = parseFloat(s);
    return isFinite(x) && Math.abs(x - a.value) <= (a.tol == null ? 1e-9 : a.tol) + 1e-9;
  }
  function one(a, input, marks) {
    var t = a.type, m = marks || 1;
    if (t === 'keys') return keys(a, input, marks);
    if (t === 'code') return code(a, input, marks);
    if (t === 'text') { var ok = exact(a, input); return { ok: ok, got: ok ? m : 0, max: m }; }
    if (t === 'number') { var ok2 = number(a, input); return { ok: ok2, got: ok2 ? m : 0, max: m }; }
    if (t === 'choice') { var ok3 = +input === a.value; return { ok: ok3, got: ok3 ? m : 0, max: m }; }
    if (t === 'fields') {
      // A field's own marks when it has them (a prompt like "Milestone:" can be worth 0); the rest share what's left.
      var fs = a.fields || [], set = fs.filter(function (f) { return f.marks != null; });
      var left = marks ? marks - set.reduce(function (t, f) { return t + f.marks; }, 0) : null;
      var each = marks ? Math.max(0, left) / Math.max(1, fs.length - set.length) : null, got = 0, max = 0, res = [];
      fs.forEach(function (f, i) {
        var fm = f.marks != null ? f.marks : each, r = one(f.answer || {}, (input || [])[i], fm || null);
        if (fm === 0) r = { ok: r.ok, got: 0, max: 0, points: r.points };
        res.push(r); got += r.got || 0; max += r.max || 0;
      });
      return { ok: res.every(function (r) { return r.ok; }), got: Math.round(got * 10) / 10, max: Math.round(max * 10) / 10, fields: res };
    }
    if (t === 'table') {
      var bl = a.blank || [], cells = bl.map(function (rc, i) { return squash((input || [])[i]) === squash(a.rows[rc[0]][rc[1]]); });
      var right = cells.filter(Boolean).length, mm = marks || bl.length;
      return { ok: right === bl.length, got: Math.round(mm * right / Math.max(1, bl.length) * 10) / 10, max: mm, cells: cells };
    }
    return { ok: null, got: 0, max: m };
  }
  // ---------- circuits ----------
  var OPS = { AND: function (a) { return a.every(Boolean) ? 1 : 0; }, OR: function (a) { return a.some(Boolean) ? 1 : 0; }, NOT: function (a) { return a[0] ? 0 : 1; },
    NAND: function (a) { return a.every(Boolean) ? 0 : 1; }, NOR: function (a) { return a.some(Boolean) ? 0 : 1; }, XOR: function (a) { return a.filter(Boolean).length % 2; },
    XNOR: function (a) { return a.filter(Boolean).length % 2 ? 0 : 1; } };
  function arr(x) { return x == null ? [] : Array.isArray(x) ? x : [x]; }
  // Each output's value (null when it isn't wired) for one set of input values.
  function run(gates, outs, names, vals) {
    var v = {}, byId = {};
    names.forEach(function (n, i) { v[n] = vals[i]; });
    gates.forEach(function (g) { byId[g.id] = g; });
    function get(id, depth) {
      if (Object.prototype.hasOwnProperty.call(v, id)) return v[id];
      var g = byId[id];
      if (!g || !OPS[g.type] || depth > 60) return null;
      var xs = arr(g.in).map(function (x) { return get(x, depth + 1); });
      if (!xs.length || xs.some(function (x) { return x == null; })) return null;
      return (v[id] = OPS[g.type](xs));
    }
    return outs.map(function (o) { return o ? get(o, 0) : null; });
  }
  // What a marker looks for: each gate, each wire (what feeds which kind of gate) and what gives each output.
  function parts(gates, outs, outNames) {
    var byId = {}, list = [];
    gates.forEach(function (g) { byId[g.id] = g; });
    gates.forEach(function (g) {
      list.push('gate ' + g.type);
      arr(g.in).forEach(function (x) { if (x) list.push((byId[x] ? byId[x].type : String(x)) + '>' + g.type); });
    });
    outs.forEach(function (o, i) { if (byId[o]) list.push(byId[o].type + '>' + outNames[i]); });
    return list;
  }
  function shared(a, b) { var left = b.slice(), n = 0; a.forEach(function (x) { var i = left.indexOf(x); if (i >= 0) { left.splice(i, 1); n++; } }); return n; }
  function circuit(a, input, marks) {
    var ins = arr(a.inputs), want = arr(a.out), names = arr(a.outName), b = input || {}, G = arr(b.gates), outs = arr(b.out), max = marks || 1;
    if (!G.length) return { error: 'Add a gate first.' };
    for (var i = 0; i < G.length; i++) {
      var miss = arr(G[i].in).filter(function (x) { return !x; }).length;
      if (miss) return { error: 'Gate ' + (i + 1) + ' still needs ' + (miss > 1 ? 'its inputs' : 'an input') + '.' };
    }
    for (var j = 0; j < want.length; j++) if (!outs[j]) return { error: 'Pick which gate gives ' + (names[j] || 'the output') + '.' };
    var wrong = null;
    for (var r = 0; r < Math.pow(2, ins.length) && !wrong; r++) {
      var vals = ins.map(function (n, x) { return (r >> (ins.length - 1 - x)) & 1; }), mine = run(G, outs, ins, vals), ref = run(arr(a.gates), want, ins, vals);
      for (var o = 0; o < want.length; o++) if (mine[o] !== ref[o]) { wrong = { vals: vals, o: o, got: mine[o], want: ref[o] }; break; }
    }
    if (!wrong) return { ok: true, got: max, max: max };
    var refParts = parts(arr(a.gates), want, names), got = Math.min(max - 1, Math.round(max * shared(refParts, parts(G, outs, names)) / Math.max(1, refParts.length)));
    var nm = names[wrong.o] || 'the output';
    return { ok: false, got: Math.max(0, got), max: max,
      note: 'Try ' + ins.map(function (n, x) { return n + ' = ' + wrong.vals[x]; }).join(', ') + ': your circuit gives ' + nm + ' = ' + wrong.got + ', but it should be ' + wrong.want + '.' };
  }
  function check(answer, input, marks) {
    if (!answer || answer.type === 'none') return { ok: null };
    if (answer.type === 'circuit') return circuit(answer, input, marks);
    var blank = Array.isArray(input) ? input.every(function (v) { return !String(v == null ? '' : v).trim(); }) : !String(input == null ? '' : input).trim();
    if (blank && answer.type !== 'choice') return { error: 'Type your answer first.' };
    return one(answer, input, marks);
  }
  window.CsMark = { check: check, words: words, altIn: altIn, swapped: swapped };
  if (typeof module !== 'undefined') module.exports = window.CsMark;
})();
