// Builds the IGCSE Mathematics question banks from the papers that extract-maths.mjs has read.
//   node build-maths-bank.mjs <json dir> <page picture dir> [paper]     → ../../data/maths-paper2.json, maths-paper4.json
// A question is shown as text when it is plain, and as a picture when it has a formula, a table or a drawing. The words
// stay in the bank either way. The mark scheme gives the points, and answer_key for the checker (client/src/lib/maths.js).
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { layout, lines as barsIn, pick, schemeRows } from './maths-text.mjs';
import { answerKey } from './maths-answers.mjs';
import { PICTURES, PROMPTS, WORDING } from './maths-fixes.mjs';
import { PAPERS, TOPICS, classify } from './maths-syllabus-0580.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const [jsonDir, pageDir, only] = process.argv.slice(2);
const FIG = 'figures/maths';
const SOURCE = 'https://pastpapers.papacambridge.com/directories/CAIE/CAIE-pastpapers/upload/0580';
const SEASON = { m: 'Feb/March', s: 'May/June', w: 'Oct/Nov' };
const LEFT = 45; const RIGHT = 552; const TOP = 61; const BOTTOM = 804;
// Read a paper: the dotted lines of all papers get the same dots, and the small copyright notice of the last page goes.
function readPaper(file) {
  const doc = JSON.parse(fs.readFileSync(path.join(jsonDir, file)));
  for (const page of doc.pages) {
    for (const t of page.text) t[4] = t[4].replace(/\u00ad{2,}|…{2,}/g, (m) => '.'.repeat(Math.max(12, m.length))).replace(/\u00ad/g, '');
    const small = page.text.filter((t) => t[3] <= 7.5 && t[1] > 640);
    if (small.length > 12) { page.notice = Math.min(...small.map((t) => t[1])) - 4; page.text = page.text.filter((t) => !small.includes(t) && !(t[1] > page.notice + 6)); }
  }
  return doc;
}
const DOTS = /\.{5,}/;
const FURNITURE = /^(\W*|\[?Turn over\]?|©.*|.*UCLES.*|Questions? \d+( and \d+)? (is|are) (printed )?on (the next page|page \d+)\.?|Continue your answer.*|DO NOT WRITE.*|Additional page.*|BLANK PAGE|If you use the following.*|\* ?\d+ ?\*|.*0580\/\d\d.*)$/i;
const warn = [];

// ---------- question papers ----------
// Lines of all question pages in order, each with its page; formula pages and the cover are left out.
function readLines(doc) {
  const out = [];
  doc.pages.forEach((page, p) => {
    const area = [LEFT - 3, TOP, RIGHT, BOTTOM];
    const items = pick(page, area);
    const all = items.map((o) => o.s).join(' ');
    if (!p || /List of formulas|INSTRUCTIONS/i.test(all)) return;
    for (const l of layout(items, barsIn(page, area).filter((b) => !inTable(page, b)), page.art)) if (!FURNITURE.test(l.text)) out.push({ ...l, p });
  });
  return out;
}
// A line that a vertical line touches is part of a table or a grid, not the bar of a fraction.
const few = (list) => list.length > 1 && list.length < 40; // the lines of a table, not of graph paper
const inTable = (page, [x0, x1, y]) => page.v.some(([x, a, b]) => x > x0 - 2 && x < x1 + 2 && b - a > 9 && y > a - 2 && y < b + 2);
const ROMAN = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii'];
// → { '3(a)(ii)': { label, path, lines, marks } } in order, and the text above the parts of a question or a lettered part
function readParts(doc) {
  const segments = []; let at = [];
  let cur = null;
  let line = null;
  const open = (path) => { at = path; cur = { path, lines: [], marks: 0, start: { p: line.p, y: line.top } }; segments.push(cur); };
  for (line of readLines(doc)) {
    let l = { ...line };
    let first = true;
    for (;;) {
      let m; const wide = l.x0 < 60 || !first;
      const clean = l.text.replace(/^\| /, '');
      if (first && l.x0 < 58 && (m = clean.match(/^(\d{1,2})(?=\s|$)/)) && Number(m[1]) === Number(at[0] || 0) + 1) open([m[1]]);
      else if (at.length && (l.x0 < 93 || !first) && (m = clean.match(/^\(([a-k])\)/)) && (at.length < 3 || l.x0 < 93) && (m[1] === 'a' ? at.length === 1 : m[1].charCodeAt(0) === (at[1] || '').charCodeAt(0) + 1)) open([at[0], m[1]]);
      else if (at.length >= 2 && (l.x0 > 84 || !first) && (m = clean.match(/^\((i{1,3}|iv|v|vi{0,3})\)/)) && ROMAN.indexOf(m[1]) === (at[2] ? ROMAN.indexOf(at[2]) + 1 : 0)) open([at[0], at[1], m[1]]);
      else if (at.length >= 3 && (l.x0 > 100 || !first) && (m = clean.match(/^\(([a-d])\)/)) && m[1].charCodeAt(0) === (at[3] ? at[3].charCodeAt(0) + 1 : 97)) open([at[0], at[1], at[2], m[1]]);
      else break;
      l = { ...l, text: clean.slice(m[0].length).trim() }; first = false;
      if (!l.text || wide === null) break;
    }
    if (!cur) continue;
    const marks = l.text.match(/\[(\d{1,2})\]$/);
    if (marks) { cur.marks += Number(marks[1]); l.text = l.text.slice(0, marks.index).replace(/[\s|]+$/, ''); l.end = true; }
    if (l.text) cur.lines.push(l);
    if (marks) cur.done = { p: line.p, y: line.bot };
  }
  return segments;
}

// Where the drawings and table lines of a page are, without answer lines.
const shapesOf = (page, y0, y1) => [
  ...page.art.map(([x0, a, x1, b]) => [x0, a, x1, b]),
  ...page.h_.map(([x0, x1, y]) => [x0, y, x1, y]), ...page.v.map(([x, a, b]) => [x, a, x, b]),
].filter(([x0, a, x1, b]) => x0 > LEFT - 2 && x1 < RIGHT + 4 && a >= y0 && b <= y1 && b > TOP && a < BOTTOM - 4);

// ---------- pictures ----------
const jobs = new Map();
function picture(stem, p, y0, y1, name) {
  const scale = 2;
  const top = Math.max(0, Math.floor((y0 - 4) * scale)); const h = Math.ceil((y1 + 5) * scale) - top;
  const file = `${FIG}/${name}.jpg`;
  jobs.set(file, { png: path.join(pageDir, `0580_${stem}-${p + 1}.png`), crop: [String(h), String((RIGHT - LEFT + 6) * scale), '--cropOffset', String(top), String((LEFT - 3) * scale)] });
  return file;
}
const run = (args) => new Promise((ok, no) => { execFile('sips', args, { stdio: 'ignore' }, (e) => (e ? no(e) : ok())); });
async function makePictures() {
  // PICTURES_OF='w24-21-3|s24-42-5a' makes only the pictures of these questions again.
  const only = process.env.PICTURES_OF && new RegExp(`/(${process.env.PICTURES_OF})[^/]*$`);
  const list = [...jobs].filter(([file]) => !only || only.test(file));
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (list.length) {
      const [file, { png, crop }] = list.pop();
      const out = path.join(root, 'public', file); const tmp = out.replace('.jpg', '.png');
      await run(['-c', ...crop, png, '--out', tmp]);
      await run(['-s', 'format', 'jpeg', '-s', 'formatOptions', '60', '--resampleWidth', '900', tmp, '--out', out]);
      fs.rmSync(tmp);
    }
  }));
}

// ---------- one paper ----------
const plain = (t) => t.replace(/\b([fgh])⁻ ?(?=\()/g, '$1⁻¹').replace(/^\| /, '').replace(/\.{5,}/g, '…').replace(/(^|[\s(=])- ?(?=[\dA-Za-z(√])/g, '$1–').replace(/ - /g, ' – ').replace(/([A-Za-z]+ = )?\(\s*\)$/, '').replace(/\s+\|\s+/g, '   ').replace(/([a-z\d]) \.$/i, '$1.').trim();
const isAnswerLine = (l) => DOTS.test(l.text);
// A sentence with a gap ("..... is an irrational number") is part of the question, not only a place for the answer.
const isFill = (l) => isAnswerLine(l) && (!/^\s*\.{5,}/.test(l.text) || /\.{5,}\s*is\b/.test(l.text)) && (l.text.match(/[A-Za-z]{2,}/g) || []).length >= 3;
// A line that text alone cannot show well: fractions, roots, vectors, gaps, or marks above and below the line.
const odd = (l) => / \| |[√_]|\/|\^|\([^)]*;[^)]*\)|[\u0300-\u036f]/.test(l.text.replace(/\b(km|m|cm|g|kg|litres|dollars)\/\(?(h|s|cm|m|litre|hour)\b\)?/g, ''));

// Papers whose files lose the full stops and decimal points: always show the picture.
const NO_STOPS = new Set(['m23_qp_22', 'w24_qp_23']);
// A number alone on a line belongs somewhere else (a power, or the small -1 of an answer line).
const STRAY = /(^|\n)(\d{1,2}|\S{1,5}\/\S{1,5})(?=\n|$| (Find|Solve|Work)\b)/;
const tidy = (t) => t.replace(/([a-z][^\n]*)\n\n\d$/, '$1').replace(/\n\n\d (?=(Find|Solve|Work)\b)/, '\n\n');

function view(doc, stem, seg, name) {
  // A power like 3/4 is printed a little above the first line of its part, so the text above it ends with it: give it back.
  const last = seg.lines.at(-1); const { after } = seg;
  const alone = last && seg.lines.length > 1 && /^\d{1,2}$|^\d{1,2}\/\d{1,2}$/.test(last.text);
  if (alone && after?.start.p === last.p && last.y > after.start.y - 18) { after.raised = last.top; seg.lines.pop(); }
  // The small -1 above the dots of an answer line.
  else if (alone && /^\d$/.test(last.text) && seg.lines.some((l) => isAnswerLine(l) && l.p === last.p && Math.abs(l.y - last.y) < 14)) seg.lines.pop();
  // The part without its blank answer space: what to show, as text and as crops.
  const always = PICTURES.some((x) => name === x || name.startsWith(`${x}-`));
  const shown = seg.lines.filter((l) => !isAnswerLine(l) || always || isFill(l));
  const pages = [...new Set([...seg.lines.map((l) => l.p), ...(seg.start ? [seg.start.p] : [])])].sort((a, b) => a - b);
  const crops = []; let art = false;
  for (const p of pages) {
    const page = doc.pages[p];
    const from = p === seg.start?.p ? seg.start.y - 2 : TOP;
    const end = page.notice ? page.notice - 22 : BOTTOM; // above the line over the copyright notice
    const to = seg.next && seg.next.p === p ? seg.next.y - 2 : seg.next && seg.next.p < p ? 0 : end;
    const drawn = shapesOf(page, from - 6, to).filter(([x0, a, x1, b]) => x1 - x0 > 9 || b - a > 9);
    const mine = shown.filter((l) => l.p === p);
    // Fraction bars belong to the text; anything larger, or many shapes, is a drawing or a table.
    const big = drawn.filter(([x0, a, x1, b]) => b - a > 16 || (x1 - x0 > 60 && !seg.lines.some((l) => isAnswerLine(l) && Math.abs(l.y - a) < 6)));
    if (big.length) art = true;
    const ys = [...mine.flatMap((l) => [l.top, l.bot]), ...(big.length ? drawn.flatMap(([, a, , b]) => [a, b]) : [])];
    if (p === seg.start?.p) ys.push(seg.start.y, seg.start.y + 11);
    const lift = p === seg.start?.p && seg.raised ? seg.raised - 1 : Infinity;
    if (ys.length) crops.push({ p, y0: Math.min(lift, Math.max(from, Math.min(...ys))), y1: Math.min(to, Math.max(...ys)) , table: few(page.h_.filter((b) => b[2] > from && b[2] < to && b[1] - b[0] > 60)) && few(page.v.filter((b) => b[1] > from - 4 && b[2] < to + 4)), big: big.length ? [Math.min(...big.map((b) => b[1])), Math.max(...big.map((b) => b[3]))] : null });
  }
  const text = []; // lines of one paragraph are joined
  // The labels of a drawing are in its picture. A table keeps its words.
  const label = (l) => art && (/^(NOT TO|SCALE|NOT TO SCALE)( |$)/.test(l.text) || crops.some((c) => c.big && !c.table && c.p === l.p && l.y > c.big[0] - 12 && l.y < c.big[1] + 14
    && !/[a-z]{2,}.* .*[a-z]{2,}/.test(l.text)));
  for (const l of shown.filter((k) => !label(k))) {
    const prev = text.at(-1);
    const s = plain(l.text);
    if (prev && l.p === prev.p && l.y - prev.y < 14.5 && !/[.:?]$/.test(prev.s) && !/^•/.test(s)) { prev.s += ` ${s}`; prev.y = l.y; } else text.push({ s, p: l.p, y: l.y });
  }
  const whole = text.map((t) => t.s).join('\n\n');
  seg.stray = STRAY.test(whole);
  const need = art || shown.some(odd) || seg.stray || seg.raised !== undefined || NO_STOPS.has(stem) || always || shown.some(isAnswerLine);
  return {
    need, art, crops, text: tidy(whole), answers: seg.lines.filter(isAnswerLine),
    figures: () => crops.filter((c) => c.y1 - c.y0 > 8).map((c, i) => picture(stem, c.p, c.y0, c.y1, `${name}-${i}`)),
    drawing: () => crops.filter((c) => c.big).map((c, i) => picture(stem, c.p, c.y0, c.y1, `${name}-${i}`)),
  };
}

// The words of a mark scheme that students do not know.
const words = (s) => s.replace(/[,;]?\s*\b(as )?final answer\b/g, '').replace(/\s*\b(nfww|isw|www)\b/g, '').replace(/([a-z])oe\b/g, '$1 oe').replace(/\bcao\b/g, '(exactly this)').replace(/\boe\b/g, 'or equivalent').replace(/\bsoi\b/g, '(may be implied)')
  .replace(/\bFT\b/g, 'follow through:').replace(/\bdep\b/g, 'depends on the mark before').replace(/^–\s+/, '–').replace(/\s*⏎\s*/g, ' ').replace(/\s+/g, ' ').replace(/ ([,.])/g, '$1').trim();
const worth = (s) => { const m = s.match(/^([MAB]?)(\d+)/); return m ? { kind: m[1], n: Number(m[2]) } : null; };
const KIND = { M: 'method', A: 'accuracy', B: 'mark' };

function build(paper, stem) {
  const [session, , code] = stem.split('_');
  const qp = readPaper(`0580_${stem}.json`);
  const ms = schemeRows(JSON.parse(fs.readFileSync(path.join(jsonDir, `0580_${stem.replace('qp', 'ms')}.json`))));
  const year = `20${session.slice(1)}`;
  const paperCode = `0580/${code} ${SEASON[session[0]]} ${year}`;
  const segs = readParts(qp);
  segs.forEach((s, i) => { s.next = segs[i + 1]?.start; s.after = segs[i + 1]; s.label = s.path[0] + s.path.slice(1).map((x) => `(${x})`).join(''); });
  const seen = new Map(); const items = [];
  const scheme = {};
  for (const r of ms) (scheme[r.label.replace(/-.*$/, '').replace(/^(\d+)([a-h])(?=\(|$)/, '$1($2)')] ||= []).push(r);
  const used = new Set();
  let before = null; // the last drawing in this question
  for (const seg of segs) {
    const id = `${session}-${code}-${seg.label.replace(/[()]/g, '')}`;
    const isPart = seg.marks > 0;
    const v = view(qp, stem, seg, isPart ? id : `${id}-${seg.path.length === 1 ? 'stem' : 'ctx'}`);
    seen.set(seg.label, v);
    if (seg.path.length === 1) before = null;
    if (!isPart) { if (v.art) before = null; continue; }
    const rows = scheme[seg.label] || []; used.add(seg.label);
    if (!rows.length) { warn.push(`${stem} ${seg.label}: no mark scheme`); continue; }
    const total = rows.reduce((t, r) => t + (worth(r.marks)?.n || 0), 0);
    if (total !== seg.marks) warn.push(`${stem} ${seg.label}: ${seg.marks} marks, scheme ${total} (${rows.map((r) => r.marks).join()})`);
    const parents = seg.path.slice(0, -1).map((_, i) => seg.path[0] + seg.path.slice(1, i + 1).map((x) => `(${x})`).join('')).map((l) => seen.get(l)).filter((x) => x && (x.text || x.art));
    const figures = []; const asText = [];
    for (const c of parents) if (c.need) figures.push(...c.figures()); else asText.push(c.text);
    const isDrawing = !v.answers.length && !seg.lines.some((l) => /\(\s*\)$/.test(l.text)) && !/show that/i.test(v.text)
      && (/\b(draw|shade|sketch|construct|plot|complete|mark|label|show .* on|measure)\b/i.test(v.text) || !rows[0].answer.length || /^(Image|Triangle|Shape|Correct|Shading)\b/.test(rows[0].answer[0])) && !/statement/i.test(v.text);
    // "Use your graph": the graph was in an earlier part.
    const refers = /\b(your|the|this) (graph|grid|diagram|curve|line|histogram|tangent|Venn|tree)|on the (grid|diagram|graph)/i.test(v.text) && !v.art && !parents.some((c) => c.art);
    const borrowed = refers && before ? before.drawing() : [];
    const own = v.need || borrowed.length ? v.figures() : [];
    if (v.art) before = v;
    const back = v.text.match(/\bpart \(([a-h])\)|\bparts? \(([a-h])\)\((i+|iv|v)\)|^Hence/i);
    const context = parents.map((c) => c.text);
    if (back) {
      const ref = back[2] ? `${seg.path[0]}(${back[2]})(${back[3]})` : back[1] ? `${seg.path[0]}(${back[1]})` : segs[segs.indexOf(seg) - 1]?.label;
      const e = ref && ref !== seg.label && !parents.includes(seen.get(ref)) && seen.get(ref);
      if (e?.text) { const line = `Part ${ref.replace(/^\d+/, '') || ref} was: ${e.text.replace(/\n+/g, ' ')}`; context.push(line); asText.push(line); }
    }
    const partial = rows.flatMap((r) => r.partial.length ? [r.partial.join(' ⏎ ')] : []);
    const single = rows.length === 1 && /^\d+$/.test(rows[0].marks);
    const criteria = rows.map((r) => {
      const w = worth(r.marks); const n = w && w.n > 1 ? ` (${w.n} marks)` : '';
      const point = (r === rows.at(-1) && WORDING[`ma-${id}`]) || words(r.answer.join(' ⏎ ')) || 'See the mark scheme picture';
      const final = single || (r === rows.at(-1) && /^[AB]\d/.test(r.marks));
      return { point: `${final && !isDrawing ? 'Final answer: ' : w?.kind && w.kind !== 'B' ? `${KIND[w.kind][0].toUpperCase()}${KIND[w.kind].slice(1)}: ` : ''}${point}${n}`, key_terms: [] };
    });
    const pics = rows.filter((r) => r.formula || r.art || /[√_]|\/|\^|;/.test(r.answer.join(' ')));
    const answerFigures = [];
    if (pics.length || isDrawing) {
      const boxes = {};
      for (const r of rows) { const b = (boxes[r.page] ||= [Infinity, 0]); b[0] = Math.min(b[0], r.box[1]); b[1] = Math.max(b[1], r.box[3]); }
      Object.entries(boxes).forEach(([p, [a, b]], i) => { const f = picture(stem.replace('qp', 'ms'), Number(p), a, b, `${id}-ms-${i}`); jobs.get(f).crop[1] = '1130'; jobs.get(f).crop[4] = '30'; jobs.get(f).ms = rows[0].box; answerFigures.push(f); });
    }
    const key = isDrawing ? null : answerKey({ id: `ma-${id}`, rows, answers: v.answers.map((l) => l.text), prompt: v.text, vector: seg.lines.some((l) => /\(\s*\)$/.test(l.text)) });
    items.push({
      id: `ma-${id}`, session, variant: code, paper_code: paperCode, q: seg.label, marks: seg.marks,
      ...classify(v.text, context.join('\n'), rows.map((r) => r.answer.concat(r.partial).join(' ')).join(' ')),
      prompt: PROMPTS[`ma-${id}`] || v.text || (/^[^.…]{1,14}=/.test(v.answers[0]?.text || '') ? `Find ${v.answers[0].text.split('=')[0].trim()}.` : `Answer part ${seg.label}.`), context_note: context.join('\n\n'), ...(asText.length && figures.length && { context_text: asText.join('\n\n') }),
      answer_type: isDrawing ? 'drawing' : key ? 'calculation' : 'text', ...(key && { answer_key: key }), criteria,
      max_note: partial.length || rows.length > 1 ? 'Method marks count even when the final answer is wrong' : '',
      rejects: partial.map((p) => words(p)).map((p) => p.replace(/ (?=or [MB]\d for|OR |If 0 scored|SC\d)/g, ' ')),
      final_answer: WORDING[`ma-${id}`] || words((rows.findLast((r) => /^(\d+|[AB]\d)/.test(r.marks) && r.answer.length) || rows.at(-1)).answer.join(' ⏎ ')),
      confidence: 'high', figures: [...figures, ...borrowed, ...own], answer_figures: answerFigures,
    });
  }
  for (const l of Object.keys(scheme)) if (!used.has(l)) warn.push(`${stem} ${l}: in the scheme, not in the paper`);
  const sum = items.reduce((t, q) => t + q.marks, 0);
  const want = session.endsWith('25') ? 100 : paper === 2 ? 70 : 130;
  if (sum !== want) warn.push(`${stem}: ${sum} marks of ${want}`);
  return { exam: `${session}-${code}`, info: { code: paperCode, qp: `${SOURCE}_${stem}.pdf`, ms: `${SOURCE}_${stem.replace('qp', 'ms')}.pdf` }, items };
}

const ORDER = { m: 0, s: 1, w: 2 };
fs.mkdirSync(path.join(root, 'public', FIG), { recursive: true });
for (const [paper, title] of Object.entries(PAPERS).filter(([p]) => !only || p === only)) {
  const stems = fs.readdirSync(jsonDir).filter((f) => new RegExp(`_qp_${paper}\\d\\.json$`).test(f)).map((f) => f.slice(5, -5))
    .sort((a, b) => a.slice(1, 3) - b.slice(1, 3) || ORDER[a[0]] - ORDER[b[0]] || a.localeCompare(b));
  const bank = { items: [], papers: {}, skipped: [], chapters: Object.fromEntries(Object.entries(TOPICS).map(([n, [name]]) => [n, name])), title };
  for (const stem of stems) { const r = build(Number(paper), stem); bank.items.push(...r.items); bank.papers[r.exam] = r.info; }
  fs.writeFileSync(path.join(root, `data/maths-paper${paper}.json`), `${JSON.stringify(bank, null, 1)}\n`);
  const n = (f) => bank.items.filter(f).length;
  console.log(`Paper ${paper}: ${bank.items.length} questions, ${n((q) => q.answer_key)} with a checked answer (${n((q) => q.answer_key?.full)} full), ${n((q) => q.answer_type === 'drawing')} to draw, ${n((q) => q.answer_type === 'text')} in words, ${n((q) => q.figures.length)} with pictures`);
}
console.log(`${warn.length} warnings\n${warn.join('\n')}`);
if (!process.env.NO_PICTURES) { await makePictures(); console.log(`${jobs.size} pictures`); }
