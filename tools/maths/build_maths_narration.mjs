// Lists every line the Maths desk's teacher says (maths/maths-desk.js: the part's start, each step, a step's question,
// how the marks go) in tools/narration/maths_lines.json, which tools/narration/generate_narration.py voices with the
// narrator's voice. The clip names are the ones the desk asks for (maths-desk.js clip()):
//   mx-<question id, letters and digits only>-<part>-intro | -<step> | -<step>q | -end, and mx-yes / mx-no.
// A step's number counts the part's idea first, when it has one. The spoken words must be plain speech: no maths
// markup or symbols the voice would read out wrong ($, \, ≤, −, €, ^, =).
// Run: node tools/maths/build_maths_narration.mjs
import fs from 'fs';
import path from 'path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const QDIR = path.join(ROOT, 'tools/maths/questions');
const OUT = path.join(ROOT, 'tools/narration/maths_lines.json');
const lines = [
  { id: 'mx-yes', text: '(a step\'s question, right)', say: "That's it." },
  { id: 'mx-no', text: '(a step\'s question, wrong)', say: 'Not quite. Watch this.' },
];
const bad = [];
const BAD = /[$\\≤≥−€^=]/;
const name = (qid, k, what) => 'mx-' + qid.toLowerCase().replace(/[^a-z0-9]/g, '') + '-' + k + '-' + what;
function add(id, text, say) {
  if (!say) return;
  if (BAD.test(say)) bad.push(id + ': ' + JSON.stringify(say.match(BAD)[0]) + ' in "' + say.slice(0, 80) + '"');
  lines.push({ id, text: String(text || '').replace(/\$/g, ''), say });
}
let questions = 0;
for (const f of fs.readdirSync(QDIR).filter(f => /^ch\d+\.json$/.test(f)).sort()) {
  const d = JSON.parse(fs.readFileSync(path.join(QDIR, f), 'utf8'));
  for (const q of d.questions) {
    let any = false;
    (q.parts || []).forEach((p, k) => {
      const list = (p.idea ? [{ say: p.idea.title + '. ' + p.idea.text, voice: p.idea.voice }] : []).concat(p.steps || []);
      if (p.voice) { add(name(q.id, k, 'intro'), p.ask || p.q, p.voice); any = true; }
      list.forEach((s, i) => {
        if (s.voice) { add(name(q.id, k, i), s.say, s.voice); any = true; }
        if (s.try && s.try.say) add(name(q.id, k, i + 'q'), s.try.q, s.try.say);
      });
      if (p.marking && p.marking.voice) add(name(q.id, k, 'end'), 'How the marks go', p.marking.voice);
    });
    if (any) questions++;
  }
}
if (bad.length) { console.log('Spoken lines with maths markup or symbols (write them as speech):\n  ' + bad.join('\n  ')); process.exit(1); }
fs.writeFileSync(OUT, JSON.stringify(lines, null, 1) + '\n');
const words = lines.reduce((n, l) => n + l.say.split(/\s+/).length, 0);
console.log(`${questions} question${questions === 1 ? '' : 's'}, ${lines.length} narrated lines (${words} words) in tools/narration/maths_lines.json`);
