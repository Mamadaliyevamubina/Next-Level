import { useState } from 'react';

// The rating day by day, as a line. history: [{ day, rating }], oldest first.
const W = 640, H = 150, L = 42, R = 10, T = 12, B = 22;
const words = (day) => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

export default function RatingGraph({ history }) {
  const [at, setAt] = useState(null);
  if (history.length < 2) return <p className="muted small">The line starts after two days with rated answers.</p>;
  const values = history.map((h) => h.rating);
  const low = Math.floor((Math.min(...values) - 15) / 50) * 50;
  const high = Math.ceil((Math.max(...values) + 15) / 50) * 50;
  const first = Date.parse(history[0].day), span = Date.parse(history[history.length - 1].day) - first;
  const x = (h) => L + ((Date.parse(h.day) - first) / span) * (W - L - R);
  const y = (v) => T + (1 - (v - low) / (high - low)) * (H - T - B);
  const line = history.map((h, i) => `${i ? 'L' : 'M'}${x(h).toFixed(1)} ${y(h.rating).toFixed(1)}`).join('');
  const last = history.length - 1;
  const h = history[at ?? last];
  const move = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    setAt(history.reduce((best, p, i) => (Math.abs(x(p) - px) < Math.abs(x(history[best]) - px) ? i : best), 0));
  };
  return (
    <figure className="rating-graph">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Rating from ${values[0]} on ${words(history[0].day)} to ${values[last]} on ${words(history[last].day)}`} onPointerMove={move} onPointerLeave={() => setAt(null)}>
        {[low, (low + high) / 2, high].map((v) => <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className="grid" /><text x={L - 7} y={y(v) + 4} textAnchor="end">{v}</text></g>)}
        <text x={L} y={H - 4}>{words(history[0].day)}</text><text x={W - R} y={H - 4} textAnchor="end">{words(history[last].day)}</text>
        <path d={line} className="curve" />
        <line x1={x(h)} x2={x(h)} y1={T} y2={H - B} className={at === null ? 'hide' : 'grid'} />
        <circle cx={x(h)} cy={y(h.rating)} r="4.500" className="dot" />
      </svg>
      <figcaption className="small"><b>{h.rating}</b> <span className="muted">{at === null ? 'now' : words(h.day)}</span></figcaption>
    </figure>
  );
}
