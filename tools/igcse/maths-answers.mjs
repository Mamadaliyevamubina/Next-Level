// The answer boxes of a Maths question and what they accept, from the answer line on the paper ("x = ……… [2]") and the mark
// scheme ("24.9 or 24.93 to 24.94"). Returns null when the answer is a drawing, a proof or a sentence.
// Checked by client/src/lib/maths.js: see the kinds of box there.
import { read, parse } from '../../client/src/lib/maths.js';
import { FIXES } from './maths-fixes.mjs';

const FORM = /simplif|simplest|factori[sz]e|expand|standard form|lowest terms|mixed number|as a (single )?fraction|as a single power|in the form|in terms of its prime|prime factors|rationalis|surd|as a product|in its/i;
const tidyNumber = (s) => s.replace(/^\$|^£|^€/, '').replace(/(\d) (?=\d{3}\b)/g, '$1').replace(/\.?\[\.?0*…?\]/g, '').replace(/\[(\.?\d+…?)\]/g, '$1').replace(/^–\s*/, '–').trim();
const NUMBER = /^[–-]?\d+(\.\d+)?$/;
const cut = (s) => tidyNumber(s).replace(/[….]{2,}$|…$/, '');
// "24.93…" means that more figures follow.
const more = (s) => /(…|\.{2,})$/.test(s.trim());
const step = (s) => 10 ** -(s.split('.')[1] || '').length;
const val = (s) => Number(s.replace('–', '-'));
const fix = (n) => Number(n.toFixed(9));

function numberOf(s) {
  const range = s.match(/^(.+?)\s*to\s*(.+)$/);
  if (range) {
    const [a, b] = [cut(range[1]), cut(range[2])];
    if (!NUMBER.test(a) || !NUMBER.test(b)) return null;
    const list = [val(a), val(b)].sort((x, y) => x - y);
    if (more(range[2])) list[1] += step(b);
    return { min: fix(list[0]), max: fix(list[1]) };
  }
  const n = cut(s);
  if (NUMBER.test(n)) return more(s) ? (val(n) < 0 ? { min: fix(val(n) - step(n)), max: val(n) } : { min: val(n), max: fix(val(n) + step(n)) }) : { v: n.replace('–', '-') };
  return null;
}
const strip = (s) => s.replace(/([a-z])oe\b/g, '$1 oe').replace(/\b(final (?:answer|ans)s?|nfww|isw|www|cao|oe|soi|only|equivalent fraction|fraction|in any order)\b/g, ' ').replace(/\s+/g, ' ').replace(/\s+or\s*$/, '').replace(/[,;.]\s*$/, (m) => (/\.\.$/.test(s.trim()) ? m : '')).trim();

// One box from the scheme's words for it.
function boxOf(name, unit, text, form) {
  if (/their|FT|correct|error|e\.g\.|reason|because|⏎/i.test(text)) return null;
  const options = strip(text).split(/\s+or\s+|(?<=\d), (?=\d+ \d+\/\d+)/).map((s) => s.trim()).filter(Boolean);
  if (!options.length) return null;
  if (/^[a-z][a-z-]{3,}( [a-z-]{3,}){0,2}$/i.test(options[0])) return { box: { name, unit, maths: true, kind: 'words', accept: options.map((w) => ({ w })) }, sure: false };
  const base = { name, unit, maths: true };
  const numbers = options.map(numberOf);
  if (numbers[0]) return { box: { ...base, kind: 'number', accept: numbers.filter(Boolean) }, sure: numbers.every(Boolean) };
  const clean = options.map((s) => tidyNumber(s).replace(/^\[?[a-zA-Z]{1,2}(⁻¹)?(\(x\))?\s?=\s?\]\s*/, '').replace(/\/(\d+[ac-z])\b/g, '/($1)').replace(/^\[[^\]]*\]\s*|\s*\[[^\]]*\]$/g, '').trim());
  const read0 = read(clean[0]);
  if (!read0 || (read0.type === 'expression' && /^[a-z]{2,}$/i.test(clean[0]))) {
    if (/^[A-Za-z][a-z-]+( [a-z-]+){0,2}$/.test(clean[0]) || /^(\[0\])?\d\d? ?[:. ] ?\d\d( ?[ap]\.?m\.?)?$/.test(clean[0])) return { box: { ...base, kind: 'words', accept: options.map((w) => ({ w: w.replace(/[[\]]/g, '') })) }, sure: false };
    return null;
  }
  const good = clean.filter((c) => read(c));
  const value = read0.type === 'expression' && !/[a-zθ]/i.test(clean[0].replace(/π/g, ''));
  if (value && !form && !/ or /.test(text) && parse(clean[0])) return { box: { ...base, kind: 'number', accept: clean.map((c) => numberOf(c) || (parse(c) && { v: c })).filter(Boolean) }, sure: true };
  return { box: { ...base, kind: 'expression', accept: good.map((e) => ({ e })), ...(form && { form: true }) }, sure: good.length === clean.length };
}

// What stands before the dots, as the name of the box.
const nameOf = (s) => s.replace(/\s*=\s*(\{\s*)?$/, '').replace(/^\{\s*$/, '').replace(/⁻ ?(?=\()/, '⁻¹').replace(/ (?=\(x\))/, '').trim();

export function answerKey({ id, rows, answers, prompt, vector }) {
  if (id in FIXES) return FIXES[id];
  const alone = rows.length === 1 && /^\d+$/.test(rows[0].marks);
  const pair = alone && vector && rows[0].answer.join(' ').match(/^\(\s*([–-]? ?[\d.]+)\s*;\s*([–-]? ?[\d.]+)\s*\)( oe)?$/);
  if (pair) { // a column vector: two boxes
    return { full: true, ...(/B\d|SC/.test(rows[0].partial.join(' ')) && { part: true }), boxes: ['Top number', 'Bottom number'].map((name, i) => ({ name, unit: '', maths: true, kind: 'number', accept: [numberOf(pair[i + 1])] })) };
  }
  if (!answers.length || /show that|explain|give (a|one|two|three|your) (geometrical )?reasons?|describe/i.test(prompt)) return null;
  const single = rows.length === 1 && /^\d+$/.test(rows[0].marks);
  const finals = single ? rows : rows.filter((r) => /^[AB]\d/.test(r.marks));
  if (!finals.length) return null;
  const text = finals.map((r) => r.answer.join(' ⏎ ').replace(/\s*⏎\s*(?=(or|to|and|oe|cao|final|isw|nfww)\b)/g, ' ').replace(/(\b(or|to|and|=)|[+–=])\s*⏎\s*/g, '$1 ')).filter(Boolean);
  if (!text.length) return null;
  const partial = rows.map((r) => r.partial.join(' ')).join(' ');
  const form = FORM.test(prompt) || rows.some((r) => /cao|final answer/.test(r.answer.join(' ')));
  const follow = /\bFT\b|\btheir\b/.test(`${text.join(' ')} ${partial.replace(/\bM\d.*/g, '')}`);
  // Blanks of the answer lines: [before, after] of each row of dots.
  const blanks = [];
  for (const a of answers) {
    const bits = a.replace(/\s\|\s/g, ' ').split(/\.{5,}/).map((s) => s.trim());
    for (let i = 0; i + 1 < bits.length; i += 1) blanks.push([bits[i].replace(/^(or|and|,)\s*/, ''), i + 2 === bits.length ? bits[i + 1] : '']);
  }
  const whole = answers.map((a) => a.replace(/\s\|\s/g, ' ')).join(' ');
  const done = (list) => (list.every(Boolean) ? {
    full: single && list.every((b) => b.sure), ...((/\b(B\d|SC\d)/.test(partial) || follow) && { part: true }), boxes: list.map((b) => b.box),
  } : null);
  const joined = text.join(' ⏎ ');
  if (blanks.length === 1) {
    const [name, after] = blanks[0];
    const money = /[$€£]$/.test(name);
    const last = single ? text[0] : text.at(-1);
    const n = nameOf(name.replace(/[$€£]$/, '').replace(/\[?\{\[?\s*$/, ''));
    if (n.length > 14 || after.length > 24) return null;
    const label = money ? `Answer in ${name.at(-1)}` : n || 'Answer';
    const list = done([boxOf(label, after.replace(/^\s*\[?\}\]?/, '').trim(), last.replace(new RegExp(`^\\[?${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*=\\s*\\]?\\s*`), ''), form)]);
    if (list && !single) list.full = false;
    return list;
  }
  const time = whole.replace(/\.{5,}/g, '…').match(/^…\s*(h|hours?)\s*…\s*(min|minutes?)$/) && joined.match(/^(\d+) ?\[?(?:h|hours?)\]? ?(\d+) ?\[?(?:mins?|minutes?)?\]?( cao| nfww| oe)?$/);
  if (time) return { full: single, ...(/\b(B\d|SC\d)/.test(partial) && { part: true }), boxes: [['Hours', 'h'], ['Minutes', 'min']].map(([name, unit], i) => ({ name, unit, maths: true, kind: 'number', accept: [{ v: time[i + 1] }] })) };
  // Coordinates, intervals and ratios are one answer.
  const shape = whole.replace(/\.{5,}/g, '…');
  if (/^\(\s*…\s*,\s*…\s*\)$/.test(shape)) return done([boxOf('Coordinates', '', text.at(-1).replace(/^\[?[A-Z] ?=? ?\]? ?(?=\()/, ''), false)]);
  if (/^\(\s*…\s*,\s*…\s*\)\s*(and|or)?\s*\(\s*…\s*,\s*…\s*\)$/.test(shape)) return null;
  if (/^…\s*[<⩽]\s*\w+\s*[<⩽]\s*…$/.test(shape)) return done([boxOf('Interval', '', text.at(-1), false)]);
  if (/^…(\s*:\s*…)+$/.test(shape)) return done([boxOf('Ratio', '', text.at(-1), form)]);
  const names = blanks.map(([a]) => nameOf(a));
  if (names.some((n) => !n || n.length > 12)) return null;
  if (new Set(names).size === 1) { // x = … or x = …: the order does not matter
    const values = joined.replace(new RegExp(`\\[?${names[0]}\\s*=\\s*\\]?`, 'g'), ' ').replace(/ ⏎ /g, ', ').replace(/\s+and\s+/g, ', ');
    const at = values.split(/(?<=\d…?)[\s,]+(?=[–-]?\s?\d+(?:\.\d+)?…? or )|(?<=\d…?),? +(?=[–-]?\d+\.\d+ to )/).map((v) => strip(v).split(/\s+or\s+/).map((n) => numberOf(n.replace(/^,\s*/, ''))));
    if (/ to |…/.test(values) && at.length === names.length && at.flat().every(Boolean)) return done([{ box: { name: names[0], unit: '', maths: true, kind: 'number', roots: at }, sure: true }]);
    const parts = strip(values).split(/\s*,\s*|\s+or\s+/).map((s) => s.trim()).filter(Boolean);
    if (parts.length !== names.length || !parts.every((p) => parse(tidyNumber(p)))) return null;
    return done([{ box: { name: names[0], unit: '', maths: true, kind: 'number', roots: parts.map((p) => [numberOf(p.replace(/^\+/, '')) || { v: tidyNumber(p).replace(/^\+/, '').replace(/^–/, '-') }]) }, sure: true }]);
  }
  if (new Set(names).size !== names.length) return null;
  const list = names.map((n, i) => {
    const esc = n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const others = names.filter((x) => x !== n).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
    const m = joined.match(new RegExp(`(?:^|[\\s,;⏎])\\[?${esc}\\s*(?:is|=)\\s*\\]?\\s*(.+?)(?=\\s*(?:,|;|⏎|\\band\\b)?\\s*\\[?(?:${others})\\s*(?:is|=)|\\s*⏎|$)`));
    return m && boxOf(n, blanks[i][1].replace(/^(and|or)$/, ''), m[1], form);
  });
  return done(list);
}
