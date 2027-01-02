// Lists which questions get the drawing board (client/src/lib/needsDrawing.js), and which drawing-like ones do not.
//   node tools/check-drawing.mjs [how many examples]
import fs from 'node:fs';
import { needsDrawing } from '../client/src/lib/needsDrawing.js';

const many = Number(process.argv[2]) || 15;
const yes = []; const no = [];
for (const file of fs.readdirSync(new URL('../data/', import.meta.url)).filter((f) => /paper\d.*\.json$/.test(f))) {
  const data = JSON.parse(fs.readFileSync(new URL(`../data/${file}`, import.meta.url)));
  const list = Array.isArray(data) ? data : Object.values(data).find((v) => Array.isArray(v) && v[0]?.prompt);
  let n = 0;
  for (const q of list || []) {
    if (needsDrawing(q)) { n += 1; yes.push(q); } else if (q.answer_type !== 'multiple-choice' && /\b(draw|sketch|plot|shade|label|circle)\b/i.test(q.prompt)) no.push(q);
  }
  if (n) console.log(`${file}: ${n} of ${list.length}`);
}
for (const [name, list] of [['Drawing board', yes], ['No board, but the words are close', no]]) {
  console.log(`\n${name}: ${list.length}`);
  for (let i = 0; i < many && i < list.length; i += 1) { const q = list[Math.floor((i * list.length) / many) % list.length]; console.log(` ${q.id} (${q.answer_type}) ${q.prompt.replace(/\s+/g, ' ').slice(0, 130)}`); }
}
