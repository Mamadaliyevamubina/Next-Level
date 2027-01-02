// A scientific calculator, as the exams allow: no graphs, no algebra. What is typed is a list of keys, read here by the
// usual rules: brackets, powers, 2π before ×, then + and −. Nothing typed is ever run as code.
export class CalcError extends Error {}
const syntax = () => { throw new CalcError('Syntax error'); };
const math = () => { throw new CalcError('Math error'); };
const near = (x) => { if (!Number.isFinite(x)) math(); return x === 0 ? 0 : Number(x.toPrecision(15)); };
const whole = (x) => Number.isInteger(x) && x >= 0;

const TURN = { deg: 360, rad: 2 * Math.PI, grad: 400 };
// Exact at the angles everybody checks: sin 180° is 0, cos 60° is 0.5.
function sine(x, unit) {
  let t = (((x / TURN[unit]) % 1) + 1) % 1; // part of a full turn
  t = Math.round(t * 1e14) / 1e14;
  const known = { 0: 0, 0.25: 1, 0.5: 0, 0.75: -1, 1: 0 }[t];
  if (known !== undefined) return known;
  const s = Math.sin(t * 2 * Math.PI);
  return Math.abs(Math.abs(s) - 0.5) < 1e-13 ? Math.sign(s) / 2 : s;
}
const cosine = (x, unit) => sine(x + TURN[unit] / 4, unit);
const tangent = (x, unit) => { const c = cosine(x, unit); if (c === 0) math(); return sine(x, unit) / c; };
const angle = (rad, unit) => (Number.isNaN(rad) ? math() : (rad / (2 * Math.PI)) * TURN[unit]);

const ONE = {
  'sin(': sine, 'cos(': cosine, 'tan(': tangent,
  'sin⁻¹(': (x, u) => angle(Math.asin(x), u), 'cos⁻¹(': (x, u) => angle(Math.acos(x), u), 'tan⁻¹(': (x, u) => angle(Math.atan(x), u),
  'sinh(': Math.sinh, 'cosh(': Math.cosh, 'tanh(': Math.tanh, 'sinh⁻¹(': Math.asinh, 'cosh⁻¹(': Math.acosh, 'tanh⁻¹(': Math.atanh,
  'log(': (x) => (x > 0 ? Math.log10(x) : math()), 'ln(': (x) => (x > 0 ? Math.log(x) : math()),
  '√(': (x) => (x >= 0 ? Math.sqrt(x) : math()), '∛(': Math.cbrt, 'Abs(': Math.abs, '(': (x) => x,
};
const factorial = (n) => { if (!whole(n) || n > 69) math(); let r = 1; for (let i = 2; i <= n; i += 1) r *= i; return r; };
const choose = (n, r, ordered) => {
  if (!whole(n) || !whole(r) || r > n) math();
  let x = 1;
  const k = ordered ? r : Math.min(r, n - r);
  for (let i = 0; i < k; i += 1) { x *= n - i; if (!ordered) x /= i + 1; if (x > 1e100) math(); }
  return ordered ? x : Math.round(x);
};
const AFTER = { '²': (x) => x * x, '³': (x) => x ** 3, '⁻¹': (x) => (x === 0 ? math() : 1 / x), '!': factorial, '%': (x) => x / 100 };
const power = (a, b) => {
  if (a === 0 && b <= 0) math();
  if (a < 0 && !Number.isInteger(b)) { const n = Math.round(1 / b); if (n % 2 && Math.abs(1 / b - n) < 1e-10) return -((-a) ** b); math(); } // (−8)^(1÷3)
  return a ** b;
};

// keys: what was typed. unit: deg, rad or grad. values: { Ans, M }.
export function calculate(keys, unit = 'deg', values = {}) {
  let i = 0;
  const digit = (k) => /^[\d.]$/.test(k || '');
  const starts = (k) => digit(k) || k === 'π' || k === 'e' || k === 'Ans' || k === 'M' || k === 'Ran#' || k === 'logₐ(' || ONE[k];
  const close = () => { if (keys[i] === ')') i += 1; else if (i < keys.length) syntax(); }; // the last brackets may be left open

  function number() {
    let t = '';
    while (digit(keys[i])) { t += keys[i]; i += 1; }
    if (!/^(\d+\.?\d*|\.\d+)$/.test(t)) syntax();
    return Number(t);
  }
  function first() {
    const k = keys[i];
    if (digit(k) || k === '×10^') {
      const n = digit(k) ? number() : 1;
      if (keys[i] !== '×10^') return n;
      i += 1;
      let sign = '';
      while (keys[i] === '−' || keys[i] === '+') { if (keys[i] === '−') sign = sign ? '' : '-'; i += 1; }
      let t = '';
      while (/^\d$/.test(keys[i] || '')) { t += keys[i]; i += 1; }
      if (!t) syntax();
      return Number(`${n}e${sign}${t}`);
    }
    i += 1;
    if (k === 'π') return Math.PI;
    if (k === 'e') return Math.E;
    if (k === 'Ans' || k === 'M') return values[k] || 0;
    if (k === 'Ran#') return Math.floor(Math.random() * 1000) / 1000;
    if (k === 'logₐ(') {
      const base = sum();
      if (keys[i] !== ',') syntax();
      i += 1;
      const x = sum();
      close();
      if (base <= 0 || base === 1 || x <= 0) math();
      return Math.log(x) / Math.log(base);
    }
    if (!ONE[k]) syntax();
    const x = sum();
    close();
    return ONE[k](x, unit);
  }
  function after() {
    let x = first();
    while (AFTER[keys[i]]) { x = near(AFTER[keys[i]](x)); i += 1; }
    return near(x);
  }
  const signed = () => { if (keys[i] === '−') { i += 1; return -signed(); } if (keys[i] === '+') { i += 1; return signed(); } return raised(); };
  function raised() {
    const a = after();
    if (keys[i] === '^') { i += 1; return near(power(a, signed())); }
    if (keys[i] === 'ˣ√') { i += 1; const b = signed(); if (a === 0) math(); return near(b < 0 && a % 2 === 0 ? math() : power(b, 1 / a)); }
    return a;
  }
  function fraction() { let x = raised(); while (keys[i] === '⁄') { i += 1; const b = signed(); if (b === 0) math(); x = near(x / b); } return x; }
  function together() { let x = fraction(); while (starts(keys[i])) x = near(x * fraction()); return x; }
  function negative() { if (keys[i] === '−') { i += 1; return -negative(); } if (keys[i] === '+') { i += 1; return negative(); } return together(); }
  function ways() { let x = negative(); while (keys[i] === 'C' || keys[i] === 'P') { const o = keys[i] === 'P'; i += 1; x = choose(x, negative(), o); } return x; }
  function product() {
    let x = ways();
    while (keys[i] === '×' || keys[i] === '÷') { const k = keys[i]; i += 1; const b = ways(); if (k === '÷' && b === 0) math(); x = near(k === '×' ? x * b : x / b); }
    return x;
  }
  function sum() {
    let x = product();
    while (keys[i] === '+' || keys[i] === '−') {
      const k = keys[i]; i += 1; const b = product(); const r = k === '+' ? x + b : x - b;
      x = Math.abs(r) < Math.max(Math.abs(x), Math.abs(b)) * 1e-14 ? 0 : near(r); // 0.3 − 0.1 − 0.2 is 0
    }
    return x;
  }
  if (!keys.length) return 0;
  const x = sum();
  if (i < keys.length) syntax();
  if (Math.abs(x) >= 1e100) math();
  return near(x);
}

const SMALL = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const ten = (e) => `×10${[...String(e)].map((c) => SMALL[c]).join('')}`;
const tidy = (t) => (t.includes('.') ? t.replace(/\.?0+$/, '') : t).replace('-', '−');

// Ten digits, and powers of ten for very big and very small numbers.
export function show(x) {
  if (x === 0) return '0';
  const [m, e] = x.toExponential(9).split('e');
  const n = Number(e);
  if (n >= 10 || n < -9) return tidy(m) + ten(n);
  return tidy(Number(x.toPrecision(10)).toFixed(Math.min(20, Math.max(0, 9 - n))));
}
// 12 300 as 12.3×10³: the power is a multiple of three, for k, M, m, µ.
export function engineering(x) {
  if (x === 0) return '0';
  let e = Math.floor(Number(x.toExponential(9).split('e')[1]) / 3) * 3;
  const m = Number((x / 10 ** e).toPrecision(10));
  if (Math.abs(m) >= 1000) e += 3;
  return tidy(String(Math.abs(m) >= 1000 ? m / 1000 : m)) + ten(e);
}
// The same number as a fraction, or null when it is not a simple one.
export function asFraction(x) {
  if (Number.isInteger(x) || Math.abs(x) >= 1e6) return null;
  let [a, b, c, d, y] = [0, 1, 1, 0, Math.abs(x)];
  for (let k = 0; k < 20; k += 1) {
    const q = Math.floor(y);
    [a, b, c, d] = [c, d, q * c + a, q * d + b];
    if (d > 99999) return null;
    if (Math.abs(c / d - Math.abs(x)) < Math.abs(x) * 1e-13) return `${x < 0 ? '−' : ''}${c}⁄${d}`;
    y = 1 / (y - q);
  }
  return null;
}

// Cambridge allows a scientific calculator unless the paper says it must not be used. Computer Science says so, and so
// does IGCSE Mathematics Paper 2 from 2025 on. "label" is like "9702/22/M/J/23" or only "9702".
export const calculatorAllowed = (label = '') => /^(0610|0620|0625|9700|9701|9702|9609|9708|0450|0455|9709|0580(?!\/2))/.test(String(label));
