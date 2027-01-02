import { useEffect, useRef, useState } from 'react';
import { LETTERS } from '../lib/quiz.js';

// The pieces both screens of the live quiz share: the stage, the four answer signs, the clock, and paper rain.
const SIGNS = [
  'M32 4a28 28 0 1 1 0 56 28 28 0 0 1 0-56z',
  'M32 3 57 17.500v29L32 61 7 46.500v-29z',
  'M8 10h48v24c0 14-10 22-24 27C18 56 8 48 8 34z',
  'M32 5c6 0 10 4 11 9 5-1 11 1 13 6s0 10-4 12c4 3 6 8 4 13s-8 7-13 5c-1 5-5 9-11 9s-10-4-11-9c-5 2-11 0-13-5s0-10 4-13c-4-2-6-7-4-12s8-7 13-6c1-5 5-9 11-9z',
];
export const Sign = ({ i, size = 56 }) => (
  <svg className="qz-sign" viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
    <path d={SIGNS[i]} fill="#fff" /><text x="32" y="33" textAnchor="middle" dominantBaseline="central">{LETTERS[i]}</text>
  </svg>
);

// The coloured room the game happens in. It covers the whole website.
export function Stage({ tone = '', children }) {
  return (
    <div className={`qz ${tone}`}>
      <div className="qz-air" aria-hidden="true">{SIGNS.map((d, i) => <svg key={i} viewBox="0 0 64 64"><path d={d} /></svg>)}</div>
      {children}
    </div>
  );
}

export function Ring({ ms, seconds }) {
  const left = Math.ceil(ms / 1000);
  return (
    <div className={`qz-ring${left <= 5 ? ' low' : ''}`} role="timer" aria-label={`${left} seconds`}>
      <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="43" /><circle className="left" cx="50" cy="50" r="43" pathLength="100" strokeDasharray={`${Math.min(100, ms / (seconds * 10))} 100`} /></svg>
      <b key={left <= 5 ? left : 'calm'}>{left}</b>
    </div>
  );
}

const PAPER = Array.from({ length: 70 }, (_, i) => ({ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 14) * 0.13}s`, animationDuration: `${2.6 + (i % 5) * 0.4}s`, background: ['#ffc94a', '#5cc8ff', '#ff7a9c', '#7be08f', '#fff'][i % 5] }));
export const Confetti = () => <div className="qz-paper" aria-hidden="true">{PAPER.map((s, i) => <i key={i} style={s} />)}</div>;

// A number that runs up to its new value.
export function Counting({ from = 0, to }) {
  const [n, setN] = useState(from);
  const first = useRef(from);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setN(to); return undefined; }
    const start = performance.now();
    let id;
    const step = (t) => { const p = Math.max(0, Math.min(1, (t - start) / 800)); setN(Math.round(first.current + (to - first.current) * p)); if (p < 1) id = requestAnimationFrame(step); };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [to]);
  return n;
}
