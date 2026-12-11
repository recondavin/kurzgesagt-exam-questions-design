// Checks every Maths question (tools/maths/questions/ch<N>.json):
//  - every bit of maths renders in KaTeX without an error (question text, steps, answers, scheme, tips),
//  - every \mv key in a line is unique, and every picture is one the site can draw (MathsRender.validate),
//  - typing the answer as it's shown to the student ("show") is marked right, and a wrong answer isn't.
// Run: node tools/maths/tests/check.mjs [chapter] [-v]
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..');
global.window = { matchMedia: null };
window.katex = require(path.join(ROOT, 'lib/katex/katex.min.js'));
require(path.join(ROOT, 'maths/maths-render.js'));
require(path.join(ROOT, 'maths/maths-scenes.js'));
const M = window.MathsRender, katex = window.katex;
const only = process.argv.find(a => /^\d+$/.test(a)), verbose = process.argv.includes('-v');
const MACROS = { '\\hl': '\\htmlClass{mx-hl}{#1}', '\\mv': '\\htmlData{mv=#1}{#2}' };
function visOk(where, v) { if (v) M.validate(v).forEach(p => fail(where, 'picture: ' + p)); }
const QDIR = process.env.MATHS_Q || path.join(ROOT, 'tools/maths/questions');
let bad = 0, parts = 0, checked = 0;
function fail(where, msg) { bad++; console.log('FAIL', where + ':', msg); }
function texOk(where, s) {
  try { katex.renderToString(s, { throwOnError: true, strict: false, macros: { ...MACROS }, trust: () => true }); }
  catch (e) { fail(where, 'KaTeX: ' + e.message.slice(0, 140) + ' in ' + JSON.stringify(s).slice(0, 120)); }
}
function inlineOk(where, s) {
  if (s == null) return;
  const bits = String(s).split(/(\$[^$]+\$)/);
  if ((String(s).match(/\$/g) || []).length % 2) fail(where, 'odd number of $ in ' + JSON.stringify(s).slice(0, 120));
  bits.forEach(b => { if (/^\$[^$]+\$$/.test(b)) texOk(where, b.slice(1, -1)); });
}
function wrongOf(a) {
  if (a.type === 'number') return String(a.value * 1.37 + 3 + 3 * (a.tol || 0));
  if (a.type === 'numbers') return a.values.map(v => v + Math.max(7, 3 * (a.tol || 0) + 1)).join(', ');
  if (a.type === 'point') return '(' + (a.value[0] + 5) + ', ' + (a.value[1] - 3) + ')';
  if (a.type === 'expr') return a.value + '+1';
  if (a.type === 'equation') return a.value.replace('=', '=1+');
  if (a.type === 'complex') return (a.value[0] + 5) + '+' + (a.value[1] - 3) + 'i';
  if (a.type === 'ineq') return a.value.replace(/[<>]/g, c => c === '<' ? '>' : '<');
  return null;
}
// The model question's fields (maths-desk.js; tools/maths/MODEL.md): the teacher's lines (voice: plain speech), a
// step's question before it shows (try), where the marks are (marking: the scheme's scale; mark: what the part is
// worth after a step), and the pen (pad: the sheet to draw on, and check: the curve a drawing is marked against).
const SPEECH = /[$\\≤≥−€^=]/;
function speechOk(where, s) { if (s != null && (typeof s !== 'string' || SPEECH.test(s))) fail(where, 'spoken line has maths markup or a symbol the voice reads wrong: ' + JSON.stringify(String(s).slice(0, 80))); }
function modelOk(P, p) {
  speechOk(P + ' voice', p.voice);
  if (p.idea) speechOk(P + ' idea voice', p.idea.voice);
  const m = p.marking;
  if (m) {
    if (!(m.of > 0) || !Array.isArray(m.levels) || !m.levels.length) fail(P, 'marking needs of and levels');
    else {
      m.levels.forEach((l, i) => { inlineOk(P + ' marking level', l.for); if (!(l.m > 0) || (i && l.m <= m.levels[i - 1].m)) fail(P, 'marking levels go up: ' + l.m); });
      if (m.levels[m.levels.length - 1].m !== m.of) fail(P, 'the top marking level is full marks (' + m.of + ')');
      if (m.from != null && !(m.from >= 0 && m.from < m.of)) fail(P, 'marking from is below full marks');
    }
    inlineOk(P + ' marking lose', m.lose);
    speechOk(P + ' marking voice', m.voice);
  }
  let at = (m && m.from) || 0;
  (p.steps || []).forEach((s, i) => {
    const W = P + ' step ' + (i + 1);
    speechOk(W + ' voice', s.voice);
    if (s.try) {
      const t = s.try;
      inlineOk(W + ' try', t.q);
      if (!Array.isArray(t.options) || t.options.length < 2 || t.options.length > 4) fail(W, 'try has 2 to 4 options');
      else t.options.forEach(o => inlineOk(W + ' try option', o));
      if (!Number.isInteger(t.a) || !t.options || t.options[t.a] == null) fail(W, 'try a is the index of the right option');
      speechOk(W + ' try say', t.say);
      visOk(W + ' try', t.vis);
    }
    if (s.mark) {
      if (!m) fail(W, 'a step mark needs the part\'s marking');
      else if (!(s.mark.at > at && s.mark.at <= m.of)) fail(W, 'mark at goes up, to at most ' + m.of + ' (it was ' + at + ')');
      at = s.mark.at;
      inlineOk(W + ' mark', s.mark.why);
    }
  });
  if (p.pad) {
    visOk(P + ' pad', p.pad.vis);
    const c = p.pad.check;
    if (c) {
      if (!p.pad.vis || p.pad.vis.t !== 'graph') fail(P, 'a pad that marks a drawing needs a graph to draw on');
      let f = null;
      try { f = M.compile(c.f); } catch (e) { fail(P, 'pad check f does not compile: ' + c.f); }
      if (!(c.to > c.from)) fail(P, 'pad check needs from < to');
      if (f) (c.pts || []).forEach(q => { if (Math.abs(f({ x: q[0] }) - q[1]) > 1e-6) fail(P, 'pad check point (' + q + ') is not on ' + c.f); });
      if (!(c.pts || []).length) fail(P, 'pad check needs the points the examiner looks for');
    }
  }
}
for (const f of (fs.existsSync(QDIR) ? fs.readdirSync(QDIR) : []).sort()) {
  const m = /^ch(\d+)\.json$/.exec(f);
  if (!m || (only && m[1] !== only)) continue;
  let d;
  try { d = JSON.parse(fs.readFileSync(path.join(QDIR, f), 'utf8')); }
  catch (e) { fail(f, 'not valid JSON: ' + e.message); continue; }
  const ids = new Set();
  for (const q of d.questions) {
    const W = 'ch' + m[1] + ' ' + q.id;
    if (ids.has(q.id)) fail(W, 'duplicate id');
    ids.add(q.id);
    // June papers: 2019-P1-Q7; the SEC's sample papers: 2014S-P1-Q3 ("sitting": "sample"); the first schools' Project Maths papers
    // (2011-2013, "sitting": "pilot") keep the plain form.
    if (q.id !== q.year + (q.sitting === 'sample' ? 'S' : '') + '-P' + q.paper + '-Q' + q.q) fail(W, 'id should be year-Ppaper-Qnumber (year + S for a sample paper)');
    if (q.sitting != null && q.sitting !== 'sample' && q.sitting !== 'pilot') fail(W, 'sitting is sample or pilot');
    if (!Array.isArray(q.pages) || !q.pages.length) fail(W, 'no pages');
    inlineOk(W + ' stem', q.stem);
    (q.parts || []).forEach((p, k) => {
      parts++;
      const P = W + ' ' + p.l;
      inlineOk(P + ' q', p.q); inlineOk(P + ' scheme', p.scheme); inlineOk(P + ' tip', p.tip);
      if (p.ask != null) { inlineOk(P + ' ask', p.ask); if (String(p.ask).length > 90) fail(P, 'ask is over 90 characters'); }
      if (p.idea) { inlineOk(P + ' idea', p.idea.text); visOk(P + ' idea', p.idea.vis); }
      if (!p.steps || !p.steps.length) fail(P, 'no steps');
      (p.steps || []).forEach((s, i) => {
        inlineOk(P + ' step ' + (i + 1) + ' say', s.say);
        (s.math || []).forEach(line => {
          texOk(P + ' step ' + (i + 1), line);
          const keys = [...line.matchAll(/\\mv\{([^}]*)\}/g)].map(x => x[1]);
          if (new Set(keys).size !== keys.length) fail(P + ' step ' + (i + 1), 'a \\mv key is used twice in one line');
        });
        visOk(P + ' step ' + (i + 1), s.vis);
      });
      modelOk(P, p);
      const a = p.answer;
      if (!a) { fail(P, 'no answer'); return; }
      if (a.show) inlineOk(P + ' answer', a.show);
      if (a.type === 'none' || a.type === 'choice') {
        if (a.type === 'choice' && !(a.options && a.options[a.value] != null)) fail(P, 'choice value is not one of the options');
        return;
      }
      // The answer as the student is shown it should be marked right when typed (maths markup taken out).
      const typed = String(a.show || (a.values ? a.values.join(', ') : a.value)).replace(/\$/g, '').replace(/\\(text|mathrm)\{([^}]*)\}/g, '$2')
        .replace(/\\le(q)?(?![a-z])/g, '≤').replace(/\\ge(q)?(?![a-z])/g, '≥').replace(/\\pi/g, 'π').replace(/\\times/g, '×').replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '($1)/($2)').replace(/\\sqrt\{([^}]*)\}/g, 'sqrt($1)').replace(/\\[,;! ]/g, '').replace(/[{}]/g, '')
        .replace(/^[^=]*?(?:≈|\\approx)/, '');
      const r = M.check(a, a.type === 'number' && /=/.test(typed) && !/^[a-z]+\s*=/i.test(typed) ? typed.split('=').pop() : typed);
      checked++;
      if (!r.ok) {
        // Fall back to the bare value: "show" may be a sentence.
        const r2 = M.check(a, a.type === 'number' ? String(a.value) : a.type === 'numbers' ? a.values.join(', ') : a.type === 'point' ? '(' + a.value.join(', ') + ')' : a.value);
        if (!r2.ok) fail(P, 'the right answer is marked wrong: ' + JSON.stringify(a));
        else if (verbose) console.log('note', P, 'shown answer not typeable as is:', JSON.stringify(a.show));
      }
      const w = wrongOf(a);
      if (w && M.check(a, w).ok) fail(P, 'a wrong answer (' + w + ') is marked right');
    });
  }
}
// Other ways of writing a right answer, and the notes on a wrong one (the user's list "for ALL questions").
const FORMS = [
  [{ type: 'number', value: 2.5, tol: 0.01 }, '2,5', true], [{ type: 'number', value: 2.5, tol: 0.01 }, '2 1/2', true],
  [{ type: 'number', value: 0.45, tol: 0.001 }, '45%', true], [{ type: 'number', value: 27.75, tol: 0.26 }, '≈ 27.6', true],
  [{ type: 'number', value: 50, tol: 0.5 }, 'x = 2*25 = 50', true],
  [{ type: 'number', value: 76800, tol: 0.5 }, '-76800', false, 'wrong sign'], [{ type: 'number', value: 76800, tol: 0.5 }, '7680', false, '10 times too small'],
  [{ type: 'number', value: 113.1, tol: 0.05 }, '36', false, 'π'], [{ type: 'number', value: 12, tol: 0 }, '13', false, 'Off by one'],
  [{ type: 'number', value: 3.14, tol: 0.005 }, '3.2', false, 'rounding'],
  [{ type: 'numbers', values: [0.8, 5.2], tol: 0.05 }, '0.8, -5.2', false, '1 of your 2 is right'],
  [{ type: 'point', value: [3, 5] }, '(5, 3)', false, 'swapped'], [{ type: 'point', value: [3, 5] }, '(3, 6)', false, 'x is right'],
  [{ type: 'expr', value: '12*x^2-6*x+1', var: 'x' }, '12x^2-6x+5', false, 'number on its own'],
  [{ type: 'expr', value: '12*x^2-6*x+1', var: 'x' }, '12x^2+6x+1', false, 'Only the x term'],
  [{ type: 'expr', value: '-8*t+16', var: 't' }, '8t-16', false, 'sign'],
  [{ type: 'equation', value: 'y=3*x+4' }, 'y = 3x + 7', false, 'Right slope'], [{ type: 'equation', value: 'y=3*x+4' }, 'y = -x/3 + 4', false, 'right angles'],
];
FORMS.forEach(([a, input, ok, bit]) => {
  const r = M.check(a, input);
  if (!!r.ok !== ok) fail('checker', JSON.stringify(input) + ' should be marked ' + (ok ? 'right' : 'wrong') + (r.error ? ' (' + r.error + ')' : ''));
  if (bit && (r.note || '').indexOf(bit) < 0) fail('checker', JSON.stringify(input) + ': the note should say "' + bit + '", not "' + (r.note || '') + '"');
});
console.log(parts + ' parts, ' + checked + ' answers checked, ' + FORMS.length + ' checker cases, ' + bad + ' problems');
process.exit(bad ? 1 : 0);
