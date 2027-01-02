import { useEffect, useRef, useState } from 'react';
import { asFraction, calculate, calculatorAllowed, engineering, show } from '../lib/calculator.js';
import Icon from './Icon.jsx';

// The button next to a question. It is only there in subjects whose exam allows a calculator. The calculator itself is one
// window for the whole website, so a sum stays there when the next question opens.
let host = null;
let buttons = 0;
export function CalculatorButton({ label }) {
  const allowed = calculatorAllowed(label);
  useEffect(() => {
    if (!allowed) return undefined;
    buttons += 1;
    return () => { buttons -= 1; setTimeout(() => { if (!buttons) host?.(false); }, 400); }; // the next question may bring its own
  }, [allowed]);
  if (!allowed) return null;
  return <button type="button" className="btn sm calc-open" onClick={() => host?.((open) => !open)}><Icon name="calculator" size={16} /> Calculator</button>;
}

// [what it types or does, its sign, the same with Shift, its sign]. "!" is an action, everything else is typed.
const TOP = [
  ['!shift', 'SHIFT'], ['!hyp', 'hyp'], ['!left', '◀'], ['!right', '▶'], ['!unit', 'DRG'], ['!fraction', 'S⇔D', '!eng', 'ENG'],
  ['⁻¹', 'x⁻¹', '!', 'x!'], ['√(', '√', '∛(', '∛'], ['²', 'x²', '³', 'x³'], ['^', 'xʸ', 'ˣ√', 'ˣ√y'], ['log(', 'log', '10^', '10ˣ'], ['ln(', 'ln', 'e^', 'eˣ'],
  ['⁄', 'a⁄b', '%', '%'], ['logₐ(', 'logₐb', 'Abs(', '|x|'], ['sin(', 'sin', 'sin⁻¹(', 'sin⁻¹'], ['cos(', 'cos', 'cos⁻¹(', 'cos⁻¹'], ['tan(', 'tan', 'tan⁻¹(', 'tan⁻¹'], ['π', 'π', 'e', 'e'],
  ['!mplus', 'M+', '!mminus', 'M−'], ['M', 'MR', '!msave', 'STO'], ['(', '('], [')', ')'], [',', ','], ['!up', '▲'],
];
const PAD = [
  ['7', '7'], ['8', '8'], ['9', '9'], ['!del', 'DEL'], ['!ac', 'AC'],
  ['4', '4'], ['5', '5'], ['6', '6'], ['×', '×', 'P', 'nPr'], ['÷', '÷', 'C', 'nCr'],
  ['1', '1'], ['2', '2'], ['3', '3'], ['+', '+'], ['−', '−'],
  ['0', '0'], ['.', '.', 'Ran#', 'Ran#'], ['×10^', '×10ˣ'], ['Ans', 'Ans'], ['!equals', '='],
];
const SAY = { '!left': 'Move left', '!right': 'Move right', '!up': 'Earlier sum', '!unit': 'Degrees, radians or gradians', '!fraction': 'Fraction or decimal', '!eng': 'Engineering notation', '!hyp': 'Hyperbolic', '!del': 'Delete', '!ac': 'Clear all', '⁄': 'Fraction', '^': 'To the power of', '⁻¹': 'One over x', '²': 'Squared', '³': 'Cubed', '√(': 'Square root', '∛(': 'Cube root', 'ˣ√': 'x-th root', '×': 'Times', '÷': 'Divided by', '−': 'Minus', '+': 'Plus', '×10^': 'Times ten to the power', '!': 'Factorial', '!shift': 'Shift', '!equals': 'Equals', 'logₐ(': 'Logarithm: base, comma, number' };
const TYPED = { '*': '×', x: '×', '/': '÷', '-': '−', '+': '+', '^': '^', '(': '(', ')': ')', ',': ',', '.': '.', '!': '!', '%': '%', p: 'π', E: '×10^', e: 'e', s: 'sin(', c: 'cos(', t: 'tan(', l: 'log(', n: 'ln(', r: '√(', a: 'Ans' };
const MOVE = { Backspace: '!del', Delete: '!ac', Enter: '!equals', '=': '!equals', ArrowLeft: '!left', ArrowRight: '!right', ArrowUp: '!up' };
const UNITS = { deg: 'DEG', rad: 'RAD', grad: 'GRAD' };
const NEXT = { deg: 'rad', rad: 'grad', grad: 'deg' };
const HYP = { 'sin(': ['sinh(', 'sinh⁻¹('], 'cos(': ['cosh(', 'cosh⁻¹('], 'tan(': ['tanh(', 'tanh⁻¹('] };
const words = (keys) => keys.join('').replaceAll('⁄', '/'); // the fraction sign would be drawn very small
const isAction = (k) => k.length > 1 && k[0] === '!';
const goesOn = (k) => ['+', '−', '×', '÷', '^', 'ˣ√', '²', '³', '⁻¹', '!', '%', 'C', 'P', '⁄', '×10^'].includes(k); // after a result: on with the answer

export default function CalculatorHost() {
  const [open, setOpen] = useState(false);
  const [keys, setKeys] = useState([]);
  const [at, setAt] = useState(0);
  const [result, setResult] = useState(null); // { value } or { error }
  const [form, setForm] = useState('number'); // number, fraction, eng
  const [shift, setShift] = useState(false);
  const [hyp, setHyp] = useState(false);
  const [unit, setUnit] = useState(() => (UNITS[localStorage.getItem('nl-calc-unit')] ? localStorage.getItem('nl-calc-unit') : 'deg'));
  const [memory, setMemory] = useState(0);
  const [ans, setAns] = useState(0);
  const [past, setPast] = useState([]);
  const [back, setBack] = useState(-1);
  const [place, setPlace] = useState(null); // where it was dragged to
  const box = useRef(null);
  const line = useRef(null);
  const drag = useRef(null);
  useEffect(() => { host = setOpen; return () => { host = null; }; }, []);
  useEffect(() => { if (open) box.current?.focus({ preventScroll: true }); }, [open]);
  useEffect(() => { line.current?.querySelector('.calc-at')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }, [keys, at, open]);
  if (!open) return null;

  const fresh = () => { setResult(null); setForm('number'); };
  const work = () => {
    try {
      const value = calculate(keys, unit, { Ans: ans, M: memory });
      setResult({ value }); setForm('number'); setAns(value); setBack(-1);
      if (keys.length) setPast((p) => [{ keys, value }, ...p].slice(0, 20));
      return value;
    } catch (e) { setResult({ error: e.message }); return null; }
  };
  const type = (k) => {
    if (result?.value !== undefined) { const start = goesOn(k) ? ['Ans', k] : [k]; setKeys(start); setAt(start.length); fresh(); return; }
    if (keys.length >= 120) return;
    setKeys([...keys.slice(0, at), k, ...keys.slice(at)]); setAt(at + 1); fresh();
  };
  const actions = {
    shift: () => setShift(!shift),
    hyp: () => setHyp(!hyp),
    unit: () => { const u = NEXT[unit]; setUnit(u); localStorage.setItem('nl-calc-unit', u); fresh(); },
    left: () => { setAt(result ? keys.length : Math.max(0, at - 1)); fresh(); }, // after a mistake: back into the sum
    right: () => { setAt(result ? 0 : Math.min(keys.length, at + 1)); fresh(); },
    up: () => { const n = back + 1; if (past[n]) { setBack(n); setKeys(past[n].keys); setAt(past[n].keys.length); fresh(); } },
    del: () => { if (result?.value !== undefined) { setAt(keys.length); fresh(); return; } if (at > 0) { setKeys([...keys.slice(0, at - 1), ...keys.slice(at)]); setAt(at - 1); } fresh(); },
    ac: () => { setKeys([]); setAt(0); setBack(-1); fresh(); },
    equals: work,
    fraction: () => setForm(form === 'fraction' ? 'number' : 'fraction'),
    eng: () => setForm(form === 'eng' ? 'number' : 'eng'),
    mplus: () => { const v = result?.value ?? work(); if (v !== null) setMemory(memory + v); },
    mminus: () => { const v = result?.value ?? work(); if (v !== null) setMemory(memory - v); },
    msave: () => { const v = result?.value ?? work(); if (v !== null) setMemory(v); },
  };
  const press = (k) => { if (isAction(k)) actions[k.slice(1)](); else type(k); if (k !== '!shift') setShift(false); if (k !== '!hyp' && k !== '!shift') setHyp(false); };
  const onKey = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Escape') { setOpen(false); return; }
    if (e.key === 'Enter' && e.target !== box.current) return; // Enter on a button presses that button
    const k = MOVE[e.key] || (/^\d$/.test(e.key) ? e.key : TYPED[e.key]);
    if (k) { e.preventDefault(); press(k); }
  };
  const key = ([a, sign, b, second], i, kind) => {
    const h = hyp && HYP[a];
    const now = h ? h[shift ? 1 : 0] : shift && b ? b : a;
    const words = h ? now.slice(0, -1) : shift && b ? second : sign;
    return (
      <button key={`${kind}${i}`} type="button" className={`bare ${kind}${a === '!shift' ? ' shift' : ''}${a === '!equals' ? ' equals' : ''}${a === '!del' || a === '!ac' ? ' clear' : ''}`} aria-label={SAY[now] || words} aria-pressed={a === '!shift' ? shift : a === '!hyp' ? hyp : undefined}
        onPointerDown={(e) => e.preventDefault()} onClick={() => press(now)}>
        {kind === 'fn' || b ? <small aria-hidden="true">{b && !shift ? second : ''}</small> : null}{words}
      </button>
    );
  };
  const start = (e) => {
    if (e.target.closest('button')) return;
    const r = box.current.getBoundingClientRect();
    drag.current = { x: e.clientX - r.left, y: e.clientY - r.top };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e) => {
    if (!drag.current) return;
    const { offsetWidth: w } = box.current;
    setPlace({ left: Math.min(window.innerWidth - 80, Math.max(80 - w, e.clientX - drag.current.x)), top: Math.min(window.innerHeight - 60, Math.max(0, e.clientY - drag.current.y)), right: 'auto', bottom: 'auto' });
  };
  const fraction = result?.value !== undefined && form === 'fraction' ? asFraction(result.value) : null;
  const shown = !result ? '' : result.error || (form === 'eng' ? engineering(result.value) : (fraction && words([fraction])) || show(result.value));
  return (
    <section ref={box} className="calc" role="dialog" aria-label="Calculator" tabIndex={-1} style={place || undefined} onKeyDown={onKey}>
      <header onPointerDown={start} onPointerMove={move} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
        <b>Calculator</b><span className="grow" />
        <button type="button" className="bare" aria-label="Close the calculator" onClick={() => setOpen(false)}><Icon name="x" size={18} /></button>
      </header>
      <div className="calc-screen">
        <p className="calc-state" aria-hidden="true"><span>{UNITS[unit]}</span>{shift && <span>SHIFT</span>}{hyp && <span>HYP</span>}{memory !== 0 && <span>M</span>}</p>
        <p className="calc-sum" ref={line}>{words(keys.slice(0, at))}{result?.value === undefined && <i className="calc-at" />}{words(keys.slice(at))}</p>
        <output className={result?.error ? 'wrong' : ''} aria-live="polite">{shown || (keys.length ? '\u00a0' : '0')}</output>
      </div>
      <div className="calc-top">{TOP.map((k, i) => key(k, i, 'fn'))}</div>
      <div className="calc-pad">{PAD.map((k, i) => key(k, i, /^[\d.]$/.test(k[0]) ? 'num' : 'op'))}</div>
    </section>
  );
}
