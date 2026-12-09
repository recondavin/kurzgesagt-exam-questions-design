// Checks every Computer Science question (tools/cs/questions/ch<N>.json):
//  - every bit of maths renders in KaTeX (question, ask, steps, model, scheme, tip), every picture is one the site can
//    draw (MathsRender.validate, with the CS kinds), every part has steps;
//  - the answer can be marked: the model answer earns full marks for keys answers, an answer saying nothing earns
//    none, exact answers accept their own value, table blanks accept the table's own cells.
// Run: node tools/cs/tests/check.mjs [chapter] [-v]     (CS_Q=<dir> checks another folder)
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..');
global.window = { matchMedia: null };
window.katex = require(path.join(ROOT, 'lib/katex/katex.min.js'));
require(path.join(ROOT, 'maths/maths-render.js'));
require(path.join(ROOT, 'maths/maths-scenes.js'));
global.document = undefined;
require(path.join(ROOT, 'cs/cs-scenes.js'));
require(path.join(ROOT, 'cs/cs-mark.js'));
const M = window.MathsRender, CM = window.CsMark, katex = window.katex;
const only = process.argv.find(a => /^\d+$/.test(a)), verbose = process.argv.includes('-v');
const QDIR = process.env.CS_Q || path.join(ROOT, 'tools/cs/questions');
let bad = 0, parts = 0, checked = 0, swaps = 0;
function fail(where, msg) { bad++; console.log('FAIL', where + ':', msg); }
function texOk(where, s) {
  try { katex.renderToString(s, { throwOnError: true, strict: false, macros: { '\\hl': '\\htmlClass{mx-hl}{#1}', '\\mv': '\\htmlData{mv=#1}{#2}' }, trust: () => true }); }
  catch (e) { fail(where, 'KaTeX: ' + e.message.slice(0, 120) + ' in ' + JSON.stringify(s).slice(0, 100)); }
}
function inlineOk(where, s) {
  if (s == null) return;
  const t = String(s).replace(/```[\s\S]*?```/g, '').replace(/`[^`]*`/g, '');
  if ((t.match(/\$/g) || []).length % 2) { fail(where, 'odd number of $ in ' + JSON.stringify(s).slice(0, 100)); return; }
  t.split(/(\$[^$]+\$)/).forEach(b => { if (/^\$[^$]+\$$/.test(b)) texOk(where, b.slice(1, -1)); });
}
function visOk(where, v) { if (v) M.validate(v).forEach(p => fail(where, 'picture: ' + p)); }
function answerOk(P, a, model, marks) {
  if (!a || !a.type) { fail(P, 'no answer'); return; }
  const t = a.type;
  if (t === 'none') return;
  if (t === 'keys' || t === 'code') {
    (a.points || []).forEach((p, i) => { if (!(p.alts || []).length) fail(P, 'point ' + (i + 1) + ' has no alts'); });
    if (model) {
      const r = CM.check(a, model, marks);
      checked++;
      if (!r.ok) fail(P, 'the model answer does not earn full marks (' + r.got + '/' + r.max + '; points ' + JSON.stringify(r.points) + '): ' + JSON.stringify(model).slice(0, 140));
      // A comparison: the model answer with its two sides swapped ("analogue gives two values, digital a range") is
      // wrong, so it must not earn full marks.
      const sw = t === 'keys' && CM.swapped(a, model);
      if (sw) {
        swaps++;
        const w = CM.check(a, sw, marks);
        if (w.ok) fail(P, 'the model answer with its sides swapped still earns full marks (' + w.got + '/' + w.max + '; points ' + JSON.stringify(w.points) + '): ' + sw.slice(0, 160));
      }
    }
    // Every "@side" group names one of the part's `subjects`.
    (a.points || []).forEach((p, i) => (p.alts || []).forEach(alt => [].concat(alt).forEach(g => {
      if (/^@/.test(g) && !(a.subjects && Object.prototype.hasOwnProperty.call(a.subjects, g.slice(1)))) fail(P, 'point ' + (i + 1) + ' says ' + g + ', not one of its subjects');
    })));
    const nothing = CM.check(a, 'I do not know', marks);
    if (nothing.got > 0) fail(P, '"I do not know" earns marks');
    return;
  }
  if (t === 'circuit') {
    // The builder's answer: its own circuit earns full marks; every gate is a known kind wired from an input or an
    // earlier gate; a circuit with nothing built earns nothing.
    const ins = a.inputs || [], outs = [].concat(a.out || []), names = [].concat(a.outName || []), seen = new Set(ins);
    if (!ins.length) fail(P, 'circuit has no inputs');
    if (!outs.length || outs.length !== names.length) fail(P, 'circuit: out and outName must name the same outputs');
    (a.gates || []).forEach((g, i) => {
      if (!['AND', 'OR', 'NOT', 'NAND', 'NOR', 'XOR', 'XNOR'].includes(g.type)) fail(P, 'gate ' + (i + 1) + ' is an unknown kind ' + g.type);
      (g.in || []).forEach(x => { if (!seen.has(x)) fail(P, 'gate ' + (i + 1) + ' takes ' + x + ', not an input or an earlier gate'); });
      seen.add(g.id);
    });
    outs.forEach(o => { if (!seen.has(o)) fail(P, 'output from ' + o + ', not a gate'); });
    checked++;
    const r = CM.check(a, { gates: a.gates, out: outs }, marks);
    if (!r.ok) fail(P, 'its own circuit is marked wrong: ' + (r.note || r.error));
    if (!CM.check(a, { gates: [], out: [] }, marks).error) fail(P, 'an empty circuit is not stopped');
    return;
  }
  if (t === 'text') { checked++; if (!CM.check(a, a.value, marks).ok) fail(P, 'its own value is marked wrong'); return; }
  if (t === 'number') { checked++; if (!CM.check(a, String(a.value), marks).ok) fail(P, 'its own value is marked wrong'); return; }
  if (t === 'choice') { if (!(a.options && a.options[a.value] != null)) fail(P, 'choice value is not an option'); return; }
  if (t === 'table') {
    const vals = (a.blank || []).map(rc => a.rows && a.rows[rc[0]] ? a.rows[rc[0]][rc[1]] : undefined);
    if (vals.some(v => v == null || v === '')) fail(P, 'a blank cell has no answer in rows');
    else { checked++; if (!CM.check(a, vals, marks).ok) fail(P, 'its own cells are marked wrong'); }
    return;
  }
  if (t === 'fields') {
    (a.fields || []).forEach((f, i) => answerOk(P + ' field ' + (i + 1), f.answer, f.model || null, f.marks || null));
    return;
  }
  fail(P, 'unknown answer type ' + t);
}
for (const f of (fs.existsSync(QDIR) ? fs.readdirSync(QDIR) : []).sort()) {
  const m = /^ch(\d+)\.json$/.exec(f);
  if (!m || (only && m[1] !== only)) continue;
  let d;
  try { d = JSON.parse(fs.readFileSync(path.join(QDIR, f), 'utf8')); } catch (e) { fail(f, 'not valid JSON: ' + e.message); continue; }
  const ids = new Set();
  for (const q of d.questions) {
    const W = 'ch' + m[1] + ' ' + q.id;
    if (ids.has(q.id)) fail(W, 'duplicate id');
    ids.add(q.id);
    if (q.id !== (q.sample ? 'sample' : q.year) + '-Q' + q.q) fail(W, 'id should be year-Qnumber (sample-Qnumber on the sample paper)');
    if (!Array.isArray(q.pages) || !q.pages.length) fail(W, 'no pages');
    inlineOk(W + ' stem', q.stem);
    (q.parts || []).forEach(p => {
      parts++;
      const P = W + ' ' + (p.l || '(whole)');
      ['q', 'ask', 'scheme', 'tip'].concat(p.answer && p.answer.type === 'code' ? [] : ['model']).forEach(k => inlineOk(P + ' ' + k, p[k]));
      if (![6, 7, 8, 9, 10, 11, 12].includes(p.chapter)) fail(P, 'chapter should be 6-12, not ' + JSON.stringify(p.chapter));
      if (p.ask && String(p.ask).length > 90) fail(P, 'ask over 90 characters');
      if (p.idea) { inlineOk(P + ' idea', p.idea.text); visOk(P + ' idea', p.idea.vis); }
      if (!p.steps || !p.steps.length) fail(P, 'no steps');
      (p.steps || []).forEach((s, i) => {
        inlineOk(P + ' step ' + (i + 1), s.say);
        (s.math || []).forEach(line => texOk(P + ' step ' + (i + 1), line));
        visOk(P + ' step ' + (i + 1), s.vis);
        const n = s.code ? String(s.code).replace(/\s+$/, '').split('\n').length : 0;
        (s.codeHl || []).forEach(l => { if (!(l >= 1 && l <= n)) fail(P + ' step ' + (i + 1), 'codeHl line ' + l + ' is not in its code'); });
      });
      answerOk(P, p.answer, p.model, p.marks);
    });
  }
}
// The marker's other ways of writing a right answer, and its notes on a wrong one (the user's list "for ALL
// questions": accept every valid answer, say why one is wrong). [answer, input, right?, a bit of the note or tip]
const FORMS = [
  [{ type: 'text', value: '01111001', accept: ['1111001'] }, 'The answer is 01111001.', true],
  [{ type: 'text', value: '00111111' }, '111111', true, 'write all 8 bits'],
  [{ type: 'text', value: '00111111' }, '0011 1111₂', true],
  [{ type: 'text', value: '00111111' }, '63', false, 'in decimal'],
  [{ type: 'text', value: '01111001' }, '10011110', false, 'reverse order'],
  [{ type: 'text', value: '01111001' }, '01111011', false, '1 bit is wrong'],
  [{ type: 'text', value: '4B', accept: ['0x4B'] }, '04b', true],
  [{ type: 'text', value: '4B' }, '75', false, 'in decimal'],
  [{ type: 'text', value: '4B' }, '4 11', false, 'A to F'],
  [{ type: 'text', value: '4B' }, '1001011', false, "That's binary"],
  [{ type: 'text', value: 'ABBA', accept: ['AAAA'] }, 'ABAB', false],
  [{ type: 'text', value: 'A C B D A' }, 'A then C then B then D then A', true],
  [{ type: 'text', value: 'A C B D A' }, 'A B C D A', false, 'wrong order'],
  [{ type: 'text', value: '30, 40, 10' }, '[30,40]', false, 'has 3 items'],
  [{ type: 'text', value: 'Linear search' }, "it's a linear search", true],
  [{ type: 'text', value: 'Linear search' }, 'not a linear search', false, '“not”'],
  [{ type: 'text', value: 'Boolean' }, 'Boolen', true, 'spelling'],
  [{ type: 'text', value: '0', accept: ['False'] }, 'True', false, 'other one'],
  [{ type: 'number', value: 16 }, '2^4', true],
  [{ type: 'number', value: 201 }, 'C9 = 12*16 + 9 = 201', true],
  [{ type: 'number', value: 3 }, 'three bits', true],
  [{ type: 'number', value: 16 }, '4', false, 'number of bits'],
  [{ type: 'number', value: 201 }, '2010', false, '10 times too big'],
  [{ type: 'table', rows: [['1', 'Even'], ['2', 'Odd']], blank: [[0, 1], [1, 1]] }, ['Even (2)', 'odd'], true],
  [{ type: 'table', rows: [['1', 'Even'], ['2', 'Odd']], blank: [[0, 1], [1, 1]] }, ['not odd', 'Odd'], false, 'check row 1'],
  [{ type: 'table', rows: [['a', 'True'], ['b', 'False']], blank: [[0, 1], [1, 1]] }, ['F', 'T'], false, 'opposite'],
  [{ type: 'table', rows: [['a', '2.5'], ['b', '7']], blank: [[0, 1], [1, 1]] }, ['2.50', '07'], true],
  [{ type: 'keys', need: 2, subjects: { digital: 'digital', analogue: 'analog|analogue' }, points: [{ text: 'digital: discrete', alts: [['@digital', 'discrete|two']] }, { text: 'analogue: range', alts: [['@analogue', 'range|continuous']] }] },
    'digital gives a continuous range, analogue gives only two values', false, 'belongs to'],
];
FORMS.forEach(([a, input, ok, bit]) => {
  const r = CM.check(a, input);
  if (!!r.ok !== ok) fail('marker', JSON.stringify(input) + ' should be marked ' + (ok ? 'right' : 'wrong'));
  if (bit && ((r.note || '') + ' ' + (r.tip || '')).indexOf(bit) < 0) fail('marker', JSON.stringify(input) + ': the note should say "' + bit + '", not "' + (r.note || r.tip || '') + '"');
});
console.log(parts + ' parts, ' + checked + ' answers checked, ' + swaps + ' comparisons swapped, ' + FORMS.length + ' marker cases, ' + bad + ' problems');
process.exit(bad ? 1 : 0);
