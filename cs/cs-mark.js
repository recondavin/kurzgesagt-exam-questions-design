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

  // ---------- why a point was missed ----------
  // The user's list "for ALL questions": "explain why an answer is wrong". Under each point an answer missed, what it
  // looks like went wrong: said about the other one of the two ("You said this about analogue..."), said with a "not",
  // or nearly made (every word group of one way of making it but one). The part's note keeps to counts, so the fix box
  // (scheme covered) can show it too.
  var ACR = { ram: 1, rom: 1, http: 1, https: 1, ui: 1, ui1: 1, ui2: 1, pc: 1, acc: 1, ip: 1, voip: 1, ascii: 1, agi: 1, www: 1, ssd: 1, hdd: 1, cpu: 1, ai: 1 };
  function sideName(a, key) {
    var alts = String((a.subjects || {})[key] || key).split('|'), n = alts[0];
    if (alts.indexOf(key) >= 0 && key.length > n.length) n = key;
    return n.split(' ').map(function (w) { return ACR[w] || w.length === 1 ? w.toUpperCase() : w; }).join(' ');
  }
  function firstWords(group) { return String(group).split('|')[0].trim(); }
  function sideWhy(a, alt, toks, said) {
    var gs = Array.isArray(alt) ? alt : [alt], who = null, out = null;
    gs.forEach(function (g) {
      if (/^@/.test(g)) { who = String(g).slice(1); return; }
      if (out || who == null) return;
      var phs = String(g).split('|');
      if (phs.some(function (ph) { return phraseAt(ph, toks).some(function (i) { return about(said, i) === who && !denied(toks, i); }); })) return;
      phs.forEach(function (ph) {
        phraseAt(ph, toks).forEach(function (i) {
          var k = about(said, i);
          if (k === who && denied(toks, i)) out = out || { kind: 'not', want: who };
          else if (k && k !== who && (!out || out.kind !== 'side')) out = { kind: 'side', said: k, want: who };
        });
      });
    });
    return out;
  }
  function pointWhy(a, p, toks, said, isCode, c) {
    var alts = p.alts || [], i, w;
    if (said) for (i = 0; i < alts.length; i++) {
      if (!(Array.isArray(alts[i]) ? alts[i] : [alts[i]]).some(function (g) { return /^@/.test(g); }) || !altIn(alts[i], toks, null)) continue;
      if ((w = sideWhy(a, alts[i], toks, said))) {
        w.text = w.kind === 'side' ? 'You said this about ' + sideName(a, w.said) + ', but it\'s a point about ' + sideName(a, w.want) + '.'
          : 'You said it with a “not”, so it doesn\'t count for ' + sideName(a, w.want) + '.';
        return w;
      }
    }
    for (i = 0; i < alts.length; i++) {
      var gs = (Array.isArray(alts[i]) ? alts[i] : [alts[i]]).filter(function (g) { return !/^@/.test(g); });
      if (gs.length < 2) continue;
      var miss = gs.filter(function (g) { return isCode ? !codeAlt(g, c) : !groupIn(g, toks); });
      if (miss.length === 1) return { kind: 'near', text: isCode ? 'Nearly: the code also needs “' + firstWords(miss[0]) + '”.' : 'Nearly made: it also needs “' + firstWords(miss[0]) + '”.' };
    }
    return null;
  }
  function keysNote(a, need, n, why, what) {
    if (n >= need) return '';
    var s = 'The scheme wants ' + need + ' ' + what + (need > 1 ? 's' : '') + '; you made ' + n + '.', side = why.filter(function (w) { return w && w.kind === 'side'; })[0];
    if (side) s += ' You gave a point to ' + sideName(a, side.said) + ' that belongs to ' + sideName(a, side.want) + ': say which one each point is about.';
    else if (why.some(function (w) { return w && w.kind === 'not'; })) s += ' One point is said with a “not”, which turns it round.';
    else if (why.some(function (w) { return w && w.kind === 'near'; })) s += ' ' + (why.filter(function (w) { return w && w.kind === 'near'; }).length > 1 ? 'Some points are' : 'One point is') + ' nearly made: say it in full.';
    return s;
  }
  function keys(a, input, marks) {
    var toks = words(input), pts = a.points || [], said = a.subjects ? named(a.subjects, toks) : null;
    var hits = pts.map(function (p) { return (p.alts || []).some(function (alt) { return altIn(alt, toks, said); }); });
    var need = a.need || pts.length, earned = pts.map(function (p, i) { return hits[i] ? (p.marks || 1) : 0; }).sort(function (x, y) { return y - x; });
    var per = pts.length ? pts.map(function (p) { return p.marks || 1; }).sort(function (x, y) { return y - x; }) : [];
    // Marks for the best `need` points earned, scaled to the part's marks when they're given.
    var full = per.slice(0, need).reduce(function (s, v) { return s + v; }, 0) || need, max = marks || full;
    var got = Math.round(max * Math.min(1, earned.slice(0, need).reduce(function (s, v) { return s + v; }, 0) / full) * 10) / 10;
    var n = hits.filter(Boolean).length, why = pts.map(function (p, i) { return hits[i] ? null : pointWhy(a, p, toks, said); });
    return { ok: n >= need, got: got, max: max, points: hits, why: why.map(function (w) { return w ? w.text : ''; }), note: keysNote(a, need, n, why, 'point') };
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
    var n = hits.filter(Boolean).length, why = pts.map(function (p, i) { return hits[i] ? null : pointWhy(a, p, [], null, true, c); });
    return { ok: n >= need, got: got, max: max, points: hits, why: why.map(function (w) { return w ? w.text : ''; }),
      note: n >= need ? '' : 'The scheme wants ' + need + ' thing' + (need > 1 ? 's' : '') + ' in the code; yours has ' + n + '.' + (why.some(Boolean) ? ' Some are nearly there: look at the points below.' : '') };
  }

  // ---------- one-line answers: every way of writing the right one ----------
  // (the user's list: "accept every valid answer regardless of formatting"). Before comparing: "the answer is" or "="
  // in front, a full stop after, a base written after (₂, ₁₆, "base 2"). Then, besides the scheme's own forms: binary
  // or hex with or without leading zeros (a tip says how many bits the exam wants), a list with any separators
  // ("A, C, B" = "A C B" = "A → C → B" = "[A, C, B]"), the answer's words inside a short sentence ("it's a linear
  // search") when no "not" is in it, and a one-letter slip in a long word ("Gigabite").
  function clean(s) {
    return String(s == null ? '' : s).trim().replace(/^(the\s+)?(answer|result)\s*(is|=|:)\s*/i, '').replace(/^[=:]\s*/, '')
      .replace(/[.!]+$/, '').replace(/[₀-₉]+$/, '').replace(/\s*\(\s*base\s*\d+\s*\)$|\s+(in\s+)?base\s*\d+$/i, '').trim();
  }
  // Binary: 0s and 1s (spaces between groups); hex: no spaces, and a digit with its letters ("4B", "1F44D") or a hex
  // form among the scheme's ("FFFF16", "#FFFF"), so "ABBA" (cups) and "A C B D A" (a route) aren't hex.
  function baseOf(v, a) {
    var r = String(v == null ? '' : v).trim(), s = squash(r);
    if (/^[01\s]+$/.test(r) && s.length >= 4) return 2;
    if (/^(0x|#|&)?[0-9a-f]+$/i.test(r) && /[a-f]/i.test(s) && (/\d/.test(s) || ((a && a.accept) || []).some(function (x) { return /^(0x|#|&)|(16|h)$/i.test(String(x).trim()); }))) return 16;
    return 0;
  }
  function unzero(v) { return v.replace(/^0+(?=.)/, ''); }
  function digitsOf(v, b) { v = squash(v).replace(b === 2 ? /^0b/ : /^[#&]/, ''); return (b === 2 ? /^[01]+$/ : /^[0-9a-f]+$/).test(v) ? v : null; }
  function items(s) {
    var t = low(s).replace(/[\[\]{}()]/g, ' ').trim();
    if (!/[,→;]|->|\s/.test(t)) return null;
    var xs = t.split(/\s*(?:,|;|→|->|\bthen\b|\band\b)\s*|\s+/).filter(Boolean);
    return xs.length >= 2 ? xs : null;
  }
  function sameItems(x, y) { return !!(x && y && x.length === y.length && x.every(function (v, i) { return v === y[i]; })); }
  function lev(x, y) {
    var d = [], i, j;
    for (i = 0; i <= x.length; i++) { d[i] = [i]; for (j = 1; j <= y.length; j++) d[i][j] = i ? Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1),
      i > 1 && j > 1 && x[i - 1] === y[j - 2] && x[i - 2] === y[j - 1] ? d[i - 2][j - 2] + 1 : 99) : j; }
    return d[x.length][y.length];
  }
  function hasNot(toks) { return toks.some(function (t) { return NOT[t]; }); }
  function exact(a, input) {
    var raw = clean(input), v = squash(raw), all = [a.value].concat(a.accept || []), sq = all.map(squash), b = baseOf(a.value, a);
    if (sq.indexOf(v) >= 0 || sq.indexOf(squash(String(input == null ? '' : input).trim().replace(/[.!]+$/, ''))) >= 0) return { ok: true };
    if (b) {
      var d = digitsOf(raw, b), want = squash(a.value).replace(/^[#&]/, '');
      if (d && unzero(d) === unzero(want)) return { ok: true, tip: d.length < want.length && b === 2 ? 'In the exam, write all ' + want.length + ' bits: ' + a.value + '.' : '' };
      return { ok: false };
    }
    var mine = items(raw);
    if (mine && all.some(function (x) { return sameItems(items(x), mine); })) return { ok: true };
    var toks = words(raw);
    if (!hasNot(toks)) for (var i = 0; i < all.length; i++) {
      var w = words(all[i]);
      if (!w.length || w.join('').length < 3 || !/[a-z]/.test(w.join('')) || toks.length > w.length + 5) continue;
      for (var s = 0; s + w.length <= toks.length; s++) if (w.every(function (x, j) { return nameHit(x, toks[s + j]); })) return { ok: true };
    }
    for (var k = 0; k < all.length; k++) {
      var x = squash(all[k]);
      if (/^[a-z]{6,}$/.test(x) && /^[a-z]+$/.test(v) && lev(v, x) <= (x.length >= 10 ? 2 : 1)) return { ok: true, tip: 'Watch the spelling: ' + all[k] + '.' };
    }
    return { ok: false };
  }
  function ordinal(n) { return n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'); }
  var BOOL = { 'true': 1, t: 1, yes: 1, '1': 1, 'false': 0, f: 0, no: 0, '0': 0 };
  // Why a one-line answer is wrong, without giving the answer away.
  function textWhy(a, input) {
    var raw = clean(input), v = squash(raw), want = squash(a.value), b = baseOf(a.value, a);
    if (b === 2) {
      var d = digitsOf(raw, 2), val = parseInt(want, 2);
      if (!d) {
        if (/^\d+$/.test(v) && parseInt(v, 10) === val) return 'That\'s the number in decimal. The question wants it in binary: only 0s and 1s.';
        if (/^[0-9a-f]+$/.test(v) && parseInt(v, 16) === val) return 'That\'s the number in hex. The question wants it in binary: each hex digit is 4 bits.';
        return 'Binary only uses the digits 0 and 1.';
      }
      var pad = function (s) { while (s.length < want.length) s = '0' + s; return s; }, mine = pad(d);
      if (mine.split('').reverse().join('') === want || unzero(d.split('').reverse().join('')) === unzero(want)) return 'The bits are right but in reverse order: the biggest place value goes on the left.';
      if (unzero(d).length !== unzero(want).length) return 'Yours is worth ' + parseInt(d, 2) + ' in decimal, which is too ' + (parseInt(d, 2) > val ? 'big' : 'small') + '. Check each place value.';
      if (mine.length === want.length) {
        var at = []; for (var i = 0; i < want.length; i++) if (mine[i] !== want[i]) at.push(ordinal(i + 1));
        return at.length + ' bit' + (at.length > 1 ? 's are' : ' is') + ' wrong (the ' + (at.length > 3 ? at.slice(0, 3).join(', ') + '...' : at.join(' and ')) + ' from the left).';
      }
      return 'Yours has ' + d.length + ' bits; the answer has ' + want.length + '. Check each place value.';
    }
    if (b === 16) {
      var h = digitsOf(raw, 16), hv = parseInt(want, 16);
      if (/^[01]+$/.test(v) && v.length > 4 && parseInt(v, 2) === hv) return 'That\'s binary. Split the bits into groups of 4 from the right and write each group as one hex digit.';
      if (/^\d+$/.test(v) && parseInt(v, 10) === hv) return 'That\'s the number in decimal. The question wants hex (0 to 9, then A to F).';
      var groups = raw.split(/[\s,]+/).filter(Boolean);
      if (groups.length > 1 && groups.every(function (g) { return /^\d+$/.test(g) && +g < 16; }) && groups.map(function (g) { return (+g).toString(16); }).join('') === unzero(want)) return 'In hex, 10 to 15 are written as one digit each: A to F (11 is B).';
      if (!h) return 'Hex only uses 0 to 9 and A to F.';
      if (unzero(h).split('').reverse().join('') === unzero(want)) return 'The digits are right but in reverse order.';
      if (unzero(h).length === unzero(want).length) {
        var hw = unzero(want), hh = unzero(h), n = 0; for (var j = 0; j < hw.length; j++) if (hw[j] !== hh[j]) n++;
        return n + ' digit' + (n > 1 ? 's are' : ' is') + ' wrong.';
      }
      return 'Yours has ' + unzero(h).length + ' hex digits; the answer has ' + unzero(want).length + '.';
    }
    var tk = words(raw);
    if (hasNot(tk) && exact(a, tk.filter(function (x) { return !NOT[x]; }).join(' ')).ok) return 'You wrote it with a “not”, which turns it round.';
    if (want in BOOL && v in BOOL && BOOL[want] !== BOOL[v]) return 'It\'s the other one: go through the condition again with the values given.';
    var mine2 = items(raw), best = null;
    [a.value].concat(a.accept || []).forEach(function (x) {
      var w = items(x); if (!w || !mine2) return;
      var k = 0; while (k < w.length && k < mine2.length && w[k] === mine2[k]) k++;
      if (!best || k > best.k) best = { k: k, w: w };
    });
    if (best && (best.w.length >= 3 || /[,→]|->/.test(a.value))) {
      var w2 = best.w, sorted = function (x) { return x.slice().sort().join(' '); };
      if (sorted(w2) === sorted(mine2)) return 'The right ' + (w2.length > 2 ? 'items' : 'two') + ', in the wrong order from the ' + ordinal(best.k + 1) + ' one.';
      if (w2.length !== mine2.length) return 'The answer has ' + w2.length + ' items; yours has ' + mine2.length + '.' + (best.k ? ' The first ' + best.k + ' are right.' : '');
      return best.k ? 'The first ' + (best.k > 1 ? best.k + ' are' : 'one is') + ' right; the ' + ordinal(best.k + 1) + ' isn\'t.' : 'It goes wrong from the first one.';
    }
    return '';
  }
  // A number as written: "16", "2^4", "2^4 = 16", "16 pieces", "three", "1,024".
  var NUMW = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, sixteen: 16, twenty: 20 };
  function arith(s) {
    var i = 0;
    function sp() { while (s[i] === ' ') i++; }
    function atom() { sp(); if (s[i] === '(') { i++; var v = add(); sp(); i++; return v; } if (s[i] === '-') { i++; return -atom(); } var m = /^\d+(\.\d+)?/.exec(s.slice(i)); if (!m) throw 0; i += m[0].length; return parseFloat(m[0]); }
    function pow() { var b = atom(); sp(); if (s[i] === '^') { i++; return Math.pow(b, pow()); } return b; }
    function mul() { var v = pow(); for (;;) { sp(); if (s[i] === '*') { i++; v *= pow(); } else if (s[i] === '/') { i++; v /= pow(); } else return v; } }
    function add() { var v = mul(); for (;;) { sp(); if (s[i] === '+') { i++; v += mul(); } else if (s[i] === '-') { i++; v -= mul(); } else return v; } }
    var v = add(); sp(); if (i < s.length) throw 0; return v;
  }
  function numberOf(input) {
    var s = String(input == null ? '' : input).toLowerCase().split('=').pop().replace(/,(?=\d{3})/g, '').replace(/[×x]/g, '*').replace(/\*\*/g, '^').replace(/[₀-₉]/g, '').trim();
    var w = /^[a-z]+/.exec(s); if (w && NUMW[w[0]] != null) return NUMW[w[0]];
    var e = /^[\d\s.+\-*/^()]+/.exec(s);
    if (e && /[+\-*/^]/.test(e[0].trim().slice(1))) { try { var v = arith(e[0].trim()); if (isFinite(v)) return v; } catch (er) { /* not a sum */ } }
    var x = parseFloat(s.replace(/[^\d.\-eE]+/g, ' ').trim().split(/\s+/)[0]);
    return isFinite(x) ? x : null;
  }
  function number(a, input) {
    var x = numberOf(input);
    return x != null && Math.abs(x - a.value) <= (a.tol == null ? 1e-9 : a.tol) + 1e-9;
  }
  // What a wrong number looks like it came from (the Maths desk has the same in maths-render.js).
  function numWhy(v, want, tol, cs) {
    function near(x) { return Math.abs(v - x) <= Math.max(tol || 0, 1e-9 * Math.max(1, Math.abs(x))); }
    if (v == null) return 'Type it as a number.';
    if (want && near(-want)) return 'Right size, wrong sign.';
    if (cs && want && (near(want * 8) || near(want / 8))) return 'Check bits and bytes: 8 bits make 1 byte.';
    if (cs && want && (near(want * 1.024) || near(want / 1.024) || near(want * 1024) || near(want / 1024))) return 'Check 1000 against 1024: a kilobyte here is 1024 bytes (or the other way round).';
    if (want) for (var k = 1; k <= 6; k++) { var f = Math.pow(10, k); if (near(want * f) || near(want / f)) return 'The digits look right, but it\'s ' + f + ' times too ' + (Math.abs(v) > Math.abs(want) ? 'big' : 'small') + ': check the decimal point or the units.'; }
    if (want && (near(want * 2) || near(want / 2))) return 'Yours is ' + (Math.abs(v) > Math.abs(want) ? 'double' : 'half') + ' the answer.';
    if (Math.round(want) === want && Math.round(v) === v && Math.abs(v - want) === 1) return 'Off by one: check whether you count the first (or the last) one.';
    if (cs && want > 2 && Math.log2(want) % 1 === 0 && v === Math.log2(want)) return 'That\'s the number of bits. The question wants how many values those bits give (2 to the power of the bits).';
    if (cs && v > 2 && Math.log2(v) % 1 === 0 && Math.log2(v) === want) return 'That\'s how many values; the question wants how many bits.';
    if (Math.abs(v - want) <= 0.02 * Math.abs(want)) return 'Very close: check your rounding (round only at the end).';
    return 'Yours is too ' + (v > want ? 'big' : 'small') + '.';
  }
  function one(a, input, marks) {
    var t = a.type, m = marks || 1;
    if (t === 'keys') return keys(a, input, marks);
    if (t === 'code') return code(a, input, marks);
    if (t === 'text') { var r = exact(a, input); return { ok: r.ok, got: r.ok ? m : 0, max: m, tip: r.tip || '', note: r.ok ? '' : textWhy(a, input) }; }
    if (t === 'number') { var ok2 = number(a, input); return { ok: ok2, got: ok2 ? m : 0, max: m, note: ok2 ? '' : numWhy(numberOf(input), a.value, a.tol, true) }; }
    if (t === 'choice') { var ok3 = +input === a.value; return { ok: ok3, got: ok3 ? m : 0, max: m }; }
    if (t === 'fields') {
      // A field's own marks when it has them (a prompt like "Milestone:" can be worth 0); the rest share what's left.
      var fs = a.fields || [], set = fs.filter(function (f) { return f.marks != null; });
      var left = marks ? marks - set.reduce(function (t, f) { return t + f.marks; }, 0) : null;
      var each = marks ? Math.max(0, left) / Math.max(1, fs.length - set.length) : null, got = 0, max = 0, res = [];
      fs.forEach(function (f, i) {
        var fm = f.marks != null ? f.marks : each, r = one(f.answer || {}, (input || [])[i], fm || null);
        if (fm === 0) r = { ok: r.ok, got: 0, max: 0, points: r.points, why: r.why, note: r.note, tip: r.tip };
        res.push(r); got += r.got || 0; max += r.max || 0;
      });
      var fr = res.filter(function (r) { return r.ok; }).length;
      return { ok: fr === res.length, got: Math.round(got * 10) / 10, max: Math.round(max * 10) / 10, fields: res,
        note: fr === res.length ? '' : fr + ' of ' + res.length + ' boxes right.' + (res.some(function (r) { return !r.ok && r.note; }) ? ' What went wrong is under each ✗.' : '') };
    }
    if (t === 'table') return table(a, input, marks);
    return { ok: null, got: 0, max: m };
  }
  // ---------- tables ----------
  // A cell is right as the scheme writes it, or: True/False as T/F, a number with or without a trailing .0 or leading
  // 0, a list with any spacing or brackets, or the word with something after it ("Even (2)", "W - a win") when no other
  // value of that column (or "not") is in it.
  function cellText(s) { return String(s == null ? '' : s).trim().replace(/[.!]+$/, ''); }
  function cellNum(s) { s = squash(cellText(s)); return /^-?\d+(\.\d+)?$/.test(s) ? parseFloat(s) : null; }
  function column(a, c) { var out = {}; (a.rows || []).forEach(function (r) { var w = words(r[c]); if (w.length === 1) out[w[0]] = 1; }); return Object.keys(out); }
  function cellOk(want, got, col) {
    var w = squash(cellText(want)), g = squash(cellText(got)), bw = low(cellText(want)), bg = low(cellText(got));
    if (!g) return false;
    if (g === w) return true;
    if (/^(true|false)$/.test(bw) && /^(true|false|t|f)$/.test(bg)) return BOOL[bw] === BOOL[bg];
    var nw = cellNum(want), ng = cellNum(got);
    if (nw != null && ng != null) return nw === ng;
    if (sameItems(items(cellText(want)), items(cellText(got)))) return true;
    var one = words(want), toks = words(got);
    if (one.length === 1 && /[a-z]/.test(one[0]) && toks.length <= 6 && !hasNot(toks) && toks.indexOf(one[0]) >= 0 && /^[a-z]/.test(toks[0]) && toks[0] === one[0])
      return !col.some(function (o) { return o !== one[0] && toks.indexOf(o) >= 0; });
    return false;
  }
  function cellWhy(want, got) {
    var bw = low(cellText(want)), bg = low(cellText(got));
    if (bw in BOOL && bg in BOOL && /^(true|false)$/.test(bw)) return 'flip';
    var nw = cellNum(want), ng = cellNum(got);
    if (nw != null && ng != null) return Math.abs(nw - ng) === 1 && nw % 1 === 0 ? 'one' : nw === -ng ? 'sign' : ng > nw ? 'big' : 'small';
    return '';
  }
  function table(a, input, marks) {
    var bl = a.blank || [], got = input || [];
    var cells = bl.map(function (rc, i) { return cellOk(a.rows[rc[0]][rc[1]], got[i], column(a, rc[1])); });
    var why = bl.map(function (rc, i) { return cells[i] || !String(got[i] == null ? '' : got[i]).trim() ? '' : cellWhy(a.rows[rc[0]][rc[1]], got[i]); });
    var right = cells.filter(Boolean).length, mm = marks || bl.length, note = '', isBlank = {}, groups = [], nWrong = 0;
    bl.forEach(function (rc) { isBlank[rc[0] + ',' + rc[1]] = 1; });
    // Which cells to look at, named the way the table names them: "A and C in Column D" (a row by its first cell, a
    // column by its heading without the bracket), else by number.
    function rowName(r) { var c = String((a.rows[r] || [])[0] == null ? '' : a.rows[r][0]).replace(/\$[^$]*\$/g, '').trim(); return !isBlank[r + ',0'] && /[a-z]/i.test(c) && c.length <= 14 ? c : 'row ' + (r + 1); }
    function colName(c) { var h = a.head && a.head[c] != null ? String(a.head[c]).replace(/\(.*?\)/g, '').replace(/\$[^$]*\$/g, '').trim() : ''; return h && h.length <= 24 ? h : a.head ? 'column ' + (c + 1) : ''; }
    function and(xs) { return xs.length > 1 ? xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1] : xs[0]; }
    bl.forEach(function (rc, i) {
      if (cells[i]) return;
      nWrong++;
      var g = groups.filter(function (x) { return x.c === rc[1]; })[0];
      if (!g) groups.push(g = { c: rc[1], rows: [] });
      if (g.rows.indexOf(rowName(rc[0])) < 0) g.rows.push(rowName(rc[0]));
    });
    var wrong = groups.map(function (g) { return and(g.rows) + (colName(g.c) ? ' in ' + colName(g.c) : ''); });
    if (right < bl.length) {
      var miss = bl.filter(function (rc, i) { return !cells[i]; }).length, kinds = why.filter(function (w, i) { return !cells[i]; });
      var empty = bl.filter(function (rc, i) { return !String(got[i] == null ? '' : got[i]).trim(); }).length;
      note = right + ' of ' + bl.length + ' cells right' + (right && nWrong <= 4 ? ': check ' + wrong.join('; ') : '') + '.';
      if (empty) note += ' ' + (empty > 1 ? empty + ' cells are' : '1 cell is') + ' empty.';
      if (kinds.length && kinds.every(function (k) { return k === 'flip'; })) note += ' Each wrong cell is the opposite (True for False): work out the condition again for ' + (kinds.length > 1 ? 'those rows' : 'that row') + ', one part at a time.';
      else if (kinds.length && kinds.every(function (k) { return k === 'one'; })) note += ' Each wrong cell is off by one: check where the counting starts.';
      else if (kinds.indexOf('one') >= 0) note += ' Some are off by one.';
    }
    return { ok: right === bl.length, got: Math.round(mm * right / Math.max(1, bl.length) * 10) / 10, max: mm, cells: cells,
      cellWhy: why.map(function (w) { return { flip: 'The opposite one.', one: 'Off by one.', sign: 'Wrong sign.', big: 'Too big.', small: 'Too small.' }[w] || ''; }), note: note };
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
  window.CsMark = { check: check, words: words, altIn: altIn, swapped: swapped, numWhy: numWhy };
  if (typeof module !== 'undefined') module.exports = window.CsMark;
})();
