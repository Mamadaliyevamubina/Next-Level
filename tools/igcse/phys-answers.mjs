// Turns the final answer of a Physics mark scheme ("0.077 kg OR 77 g", "46° OR 45°", "72 ⩽ half-life ⩽ 76 (h)") into the
// answer_key that numbers.js checks. Returns null when the answer is not a plain number: the question then keeps an
// ordinary answer box and the AI marks it.
import { readUnit } from '../../client/src/lib/numbers.js';

const UP = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-' };
const NUM = '(\\d[\\d ]*(?:\\(?\\.\\d*\\)?)?\\d*(?:\\(\\.?\\d+\\))?)(?:\\s*×\\s*10([⁻⁰¹²³⁴-⁹]+))?';
const number = (digits, power) => {
  const d = digits.replace(/[ ()]/g, '');
  return power ? `${d}e${[...power].map((c) => UP[c]).join('')}` : d;
};

export function parseFinal(raw) {
  let text = raw.replace(/^Final answer:\s*/, '').replace(/\s*braille:.*$/i, '').replace(/⩽/g, '≤').replace(/−/g, '–').trim();
  // "(speed =)", "resultant force =", "(ammeter reading)"
  text = text.replace(/^\([^()=]*=\s*\)\s*/, '').replace(/^[^\d=≤]{1,60}=\s*/, '').replace(/^\((ammeter reading)\)\s*/, '');
  const range = text.match(new RegExp(`^${NUM}\\s*([^≤\\d]*?)\\s*(?:≤[^≤]+≤|\\bto\\b|–)\\s*${NUM}\\s*(.*)$`));
  if (range) {
    const [, a, ap, u1, b, bp, u2] = range;
    const { unit, opt } = unitOf(u2);
    if (unit === null || (u1 && unitOf(u1).unit !== unit)) return null;
    return [{ min: Number(number(a, ap)), max: Number(number(b, bp)), u: unit, ...(opt && { opt }) }];
  }
  const out = [];
  for (const piece of text.split(/\s+(?:OR|or)\s+/)) {
    const m = piece.match(new RegExp(`^(\\(–\\)|–)?\\s*${NUM}\\s*(.*)$`));
    if (!m) return null;
    const { unit, opt } = unitOf(m[4]);
    if (unit === null) return null;
    out.push({ v: `${m[1] === '–' ? '-' : ''}${number(m[2], m[3])}`, u: unit, ...(opt && { opt }), ...(m[1] === '(–)' && { sign: true }) });
  }
  return out.length ? out : null;
}

function unitOf(s) {
  let t = s.trim().replace(/\s*\((upwards|years ago|below the horizontal|to riverbank)\)$/, '');
  if (/^\(years ago\)$/.test(s.trim())) t = '(years)';
  const whole = t.match(/^\((.*)\)$/);
  const opt = Boolean(whole);
  if (whole) t = whole[1];
  if (/^(revolutions|: 1)$/.test(t)) return { unit: '', opt };
  if (!t) return { unit: '', opt };
  const u = readUnit(t);
  return { unit: u?.dim ? t : null, opt };
}

// Checked by hand against the mark scheme: the text of the PDF is unclear, or the answer has more than one form.
const one = (name, accept, unit = '', full = true) => ({ full, boxes: [{ name, unit, accept }] });
export const FIXED = {
  'ph-m25-42-4bi': one('force', [{ v: '310000', u: 'N' }]),
  'ph-s25-42-7cii': { full: true, boxes: [
    { name: 'energy', unit: 'kW h', accept: [{ v: '5.5', u: 'kWh' }] }, { name: 'current', unit: '', accept: [{ v: '0.11', u: 'A' }] },
  ] },
  'ph-s23-41-1ai': { full: true, boxes: [
    { name: 'magnitude of velocity', unit: '', accept: [{ v: '0.90', u: 'm / s' }] },
    { name: 'direction of velocity to the riverbank', unit: '', accept: [{ v: '53', u: '°' }] },
  ] },
  'ph-m23-42-1a': { full: true, boxes: [
    { name: 'speed', unit: '', accept: [{ v: '4.3', u: 'm / s' }] },
    { name: 'direction relative to the river bank', unit: '', accept: [{ v: '54', u: '°' }, { v: '55', u: '°' }] },
  ] },
  'ph-w23-42-3b': null,
  'ph-s24-43-3aii': one('mass', [{ v: '2.9', u: 'kg' }], 'kg'),
  'ph-m24-42-6b': one('focal length', [{ v: '2.1', u: 'cm' }], '', false),
  'ph-m25-42-10a': one('number of days', [{ v: '91', u: '' }], '', false),
  'ph-s23-41-9a': one('number of neutrons', [{ v: '7', u: '' }], '', false),
  'ph-s25-41-7biii': one('ammeter reading', [{ v: '7.8', u: 'A' }], '', false),
  'ph-w25-41-7bi': one('ammeter reading', [{ v: '0.24', u: 'A' }], '', false),
  'ph-s25-42-1cii': one('deceleration', [{ min: 0.5, max: 0.7, u: 'm / s²' }], '', false),
  'ph-w24-42-1bii': one('acceleration', [{ min: 17, max: 23, u: 'm / s²' }], '', false),
  'ph-w24-43-2bii': { full: true, boxes: [
    { name: 'extension of spring Q', unit: '', accept: [{ v: '15', u: 'cm' }] }, { name: 'extension of spring R', unit: '', accept: [{ v: '110', u: 'cm' }] },
  ] },
  'ph-s23-43-6c': one('cost', [{ v: '36', u: '' }], 'dollars'),
  'ph-s23-43-1a': null, // the scheme also asks for the formula
};
