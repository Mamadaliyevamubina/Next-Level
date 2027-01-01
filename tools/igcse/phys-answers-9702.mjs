// Reads the final answer of a 9702 mark scheme ("v = 6.25 × 0.80 or 0.80 / 0.16 = 5.0 m s⁻¹") into the accept list that
// numbers.js checks. The paper prints the unit beside the answer line, so the value is changed into that unit (0.18 GW → MW).
// Returns null when it is not plainly one number: the question then keeps an ordinary answer box and the AI marks it.
import { readUnit } from '../../client/src/lib/numbers.js';

const UP = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-' };
const NUM = /^(\(?[–−-]\)?|\(?±\)?)?\s*(\d[\d ]*(?:\.\d+)?)(?:\s*×\s*10([⁻⁰¹²³⁴-⁹]+))?\s*(.*)$/;
const same = (a, b) => a.dim && b.dim && a.dim.every((v, i) => Math.abs(v - b.dim[i]) < 1e-9);
const flat = (s) => s.replace(/\s+/g, '');

export function parseNumber(piece, printed = '') {
  const m = piece.trim().replace(/^\(\+\)\s*/, '').replace(/˚/g, '°').replace(/\s*\((?:given|allow|to|from|as|away|upwards?|downwards?|because|since)\b[^)]*\)\s*$/i, '').replace(/[.;]$/, '').match(NUM);
  if (!m) return null;
  const [, sign, digits, power, rest] = m;
  const exp = power ? Number([...power].map((c) => UP[c]).join('')) : 0;
  const mantissa = digits.replace(/ /g, '');
  let u = rest.trim();
  const whole = u.match(/^\((.*)\)$/);
  if (whole) u = whole[1].trim();
  const minus = /[–−-]/.test(sign || '');
  const optional = /[(±]/.test(sign || '');
  const value = (e) => ({ v: `${minus && !optional ? '-' : ''}${mantissa}${e ? `e${e}` : ''}`, ...(optional && { sign: true }) });
  if (!u) return { ...value(exp), u: printed };
  if (printed && flat(u) === flat(printed)) return { ...value(exp), u: printed };
  const given = readUnit(u);
  if (!given) return null;
  if (!printed) return given.dim ? { ...value(exp), u } : null;
  const want = readUnit(printed);
  if (!want || !same(given, want)) return null;
  const shift = Math.log10(given.size / want.size);
  if (Math.abs(shift - Math.round(shift)) > 1e-6) return null;
  return { ...value(exp + Math.round(shift)), u: printed };
}

export function parseFinal(raw, printed = '') {
  const text = raw.replace(/^Final answer:\s*/, '').replace(/\s+/g, ' ').trim();
  // Two results in one line: "x_G = 0.39 mm and x_H = 0.29 mm".
  if (/=[^=]*\band\b[^=]*=/.test(text)) return null;
  const out = [];
  for (const way of text.split(/\s+(?:or|OR)\s+/)) {
    const pieces = way.split(/[=≈]/);
    const got = parseNumber(pieces[pieces.length - 1], printed);
    if (got && !out.some((o) => o.v === got.v)) out.push(got);
  }
  return out.length ? out : null;
}

// An answer the scheme itself rounds to one figure (8 N for 8.2 N): every number that rounds to it is right.
export function oneFigure(accept) {
  return accept.map((a) => {
    const m = a.v?.match(/^(-?)(0\.0*[1-9]|[1-9])(e-?\d+)?$/);
    if (!m || m[1] || a.sign || !a.u) return a;
    const half = 0.5 * 10 ** -(m[2].split('.')[1]?.length || 0);
    const at = (d) => Number(`${Number((Number(m[2]) + d).toPrecision(6))}${m[3] || ''}`);
    return { min: at(-half), max: at(half * 0.9999), u: a.u };
  });
}

// Checked by hand against the mark scheme.
const one = (name, unit, ...accept) => ({ name, unit, accept: accept.map((a) => (typeof a === 'string' ? { v: a, u: unit } : { u: unit, ...a })) });
const full = (...boxes) => ({ full: true, boxes });
const TRITIUM = full(one('number of protons', '', '1'), one('number of neutrons', '', '2'), one('number of electrons', '', '1'));
export const FIXED = {
  'ap-m23-22-5ai': full(one('time-base setting', 's cm⁻¹', '5.0e-5')), // exact, not rounded
  'ap-w23-22-4b': full(one('speed', 'm s⁻¹', '8.0')), // exact, not rounded
  'ap-s23-21-4c': full(one('density', 'kg m⁻³', { min: 755, max: 775 })),
  'ap-s23-22-8b': full(one('charge', 'e', '1')),
  'ap-s24-22-1bii': full(one('percentage uncertainty', '%', { min: 3.5, max: 4.4999 })),
  'ap-s24-22-2aii': full(one('acceleration', 'm s⁻²', { min: 0.9, max: 1.1 })),
  'ap-s24-23-3d': full(one('work done', 'J', { min: 0.8, max: 1.2 })),
  'ap-s25-21-7bi': full(one('charge', 'e', '1')),
  'ap-s25-22-7bi': full(one('p', '', '6')),
  'ap-w25-22-3cii': full(one('ratio', '', '2.0')),
  'ap-w23-22-4aii': full(one('m_Z', 'kg', '0.11')),
  'ap-w23-22-7b': full(one('number of α-particles', '', '6'), one('number of β⁻ particles', '', '4')),
  'ap-w23-23-4bi': full(one('x_G', 'mm', '0.39'), one('x_H', 'mm', '0.29')),
  'ap-w24-21-1bii': full(one('percentage uncertainty', '%', '1.3', '1')),
  'ap-w24-21-3ciii': full(one('efficiency', '', '0.67', { v: '67', u: '%' })),
  'ap-w24-22-5bvi': full(one('efficiency', '%', '75', '74')),
  'ap-w25-21-6ai': TRITIUM,
  'ap-w25-22-1c': full(one('absolute uncertainty', '', { min: 0.25, max: 0.34999 })),
  'ap-w25-23-6ai': TRITIUM,
  'ap-m23-42-5c': full(one('energy', 'J', '1.1e-4')),
  'ap-m23-42-10cii': full(one('distance', 'm', '9.1e23')),
  'ap-s24-41-9c': full(one('nucleon number', '', '11')),
  'ap-s25-41-2bi': full(one('charge', 'e', '2')),
  'ap-s25-41-6bi': full({ name: 'A', unit: '', accept: [{ v: '12', u: 'V' }] }, one('B', 'rad s⁻¹', '310')),
  'ap-w24-41-2bii': full(one('specific heat capacity', 'J kg⁻¹K⁻¹', '390')),
  'ap-w25-41-8bi': full(one('mass', 'u', { min: 237.9195, max: 237.9205 })), // the decimals are the point of the question
  'ap-w25-42-2cii': full(one('average separation', 'm', { min: 2.5e-9, max: 3.4999e-9 })),
};
