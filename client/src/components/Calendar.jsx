import { useEffect, useRef, useState } from 'react';

// The year of a student, one square for each day, like the calendar of a GitHub profile. The colour grows with the number
// of questions learned that day. counts: { 'YYYY-MM-DD': n }. It starts with the first week the school used the site and
// shows a whole year, so there is something to fill.
const START = '2026-12-21'; // a Monday
const WEEKS = 53;
const LEVELS = [1, 5, 10, 20];
const DAY = 86400000;
const at = (day) => Date.parse(`${day}T00:00:00Z`);
const key = (ms) => new Date(ms).toISOString().slice(0, 10);
const words = (ms) => new Date(ms).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const amount = (n) => (n ? `${n} question${n === 1 ? '' : 's'} learned` : 'nothing learned');

export default function Calendar({ counts, today, name }) {
  const [shown, setShown] = useState(null);
  const box = useRef(null);
  const now = at(today);
  const monday = now - ((new Date(now).getUTCDay() + 6) % 7) * DAY;
  const start = Math.max(at(START), monday - (WEEKS - 1) * 7 * DAY);
  const weeks = Array.from({ length: WEEKS }, (_, w) => start + w * 7 * DAY);
  const column = (monday - start) / (7 * DAY);
  useEffect(() => { if (box.current) box.current.scrollLeft = Math.max(0, (column - 6) * 15); }, [column]);
  const total = Object.entries(counts).reduce((t, [d, n]) => t + (at(d) >= start ? n : 0), 0);
  const active = Object.keys(counts).filter((d) => at(d) >= start).length;
  const month = (ms) => new Date(ms).toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' });
  return (
    <div className="year">
      <h2>{total} question{total === 1 ? '' : 's'} learned on {active} day{active === 1 ? '' : 's'}</h2>
      <div className="year-scroll" ref={box}>
        <div className="year-grid" role="img" aria-label={`${name}: ${total} questions learned on ${active} days since ${words(start)}`} onPointerLeave={() => setShown(null)}>
          {['', 'Mon', '', 'Wed', '', 'Fri', '', ''].map((d, i) => <span key={i} className="year-day" style={{ gridArea: `${i + 1} / 1` }}>{d && i > 0 ? ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'][i] : ''}</span>)}
          {weeks.map((w, x) => {
            // A month is named over the week with its first day.
            const first = [...Array(7)].map((_, d) => w + d * DAY).find((d) => new Date(d).getUTCDate() === 1);
            return first ? <span key={w} className="year-month" style={{ gridArea: `1 / ${x + 2} / auto / span 3` }}>{month(first)}</span> : null;
          })}
          {weeks.flatMap((w, x) => [...Array(7)].map((_, d) => {
            const day = w + d * DAY;
            const n = counts[key(day)] || 0;
            const later = day > now;
            return (
              <i key={day} style={{ gridArea: `${d + 2} / ${x + 2}` }} title={later ? undefined : `${words(day)}: ${amount(n)}`}
                className={`${later ? 'later' : `l${LEVELS.filter((l) => n >= l).length}`}${day === now ? ' today' : ''}`} onPointerEnter={() => !later && setShown(day)} />
            );
          }))}
        </div>
      </div>
      <div className="row spread small">
        <span className="muted" aria-live="polite">{shown ? `${words(shown)}: ${amount(counts[key(shown)] || 0)}` : 'A square fills when you earn marks.'}</span>
        <span className="activity activity-key muted" aria-hidden="true">Less <i className="l0" /><i className="l1" /><i className="l2" /><i className="l3" /><i className="l4" /> More</span>
      </div>
    </div>
  );
}
