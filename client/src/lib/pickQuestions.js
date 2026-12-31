import { byLabel } from './pastPapers.js';

const mainOf = (q) => `${q.exam_code}|${String(q.label).match(/^\d+/)?.[0] ?? q.label}`;

function shuffle(list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Chooses `count` questions at random. The parts of one printed question, 3(a), 3(b) …, often share a story or a table,
// so they are taken together where they fit; only the last one may be cut short to reach the exact number.
export function pickQuestions(pool, count) {
  const groups = new Map();
  for (const q of pool) groups.set(mainOf(q), [...(groups.get(mainOf(q)) || []), q]);
  const chosen = [];
  const tooLong = [];
  let left = Math.min(count, pool.length);
  for (const g of shuffle([...groups.values()])) {
    if (!left) break;
    if (g.length > left) { tooLong.push(g); continue; }
    chosen.push(g);
    left -= g.length;
  }
  // Every group passed over was longer than what is still missing, so one of them fills the gap.
  if (left) chosen.push([...tooLong[0]].sort(byLabel).slice(0, left));
  return chosen.map((g) => [...g].sort(byLabel))
    .sort(([a], [b]) => a.chapter - b.chapter || String(b.exam_code).localeCompare(String(a.exam_code)) || byLabel(a, b))
    .flat();
}
