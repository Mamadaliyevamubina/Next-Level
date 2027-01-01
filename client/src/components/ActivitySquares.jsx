import { useEffect, useRef, useState } from 'react';

// One square for each day, in columns of weeks from Monday to Sunday. The more questions were answered that day, the
// stronger the colour. activity: [{ day: 'YYYY-MM-DD', attempts }], oldest first. The days still to come are outlines.
const LEVELS = [1, 5, 10, 20]; // from this many questions on
const level = (n) => LEVELS.filter((from) => n >= from).length;
const WEEKS = 18; // at least this wide, so the chart does not start as one lonely square
const utc = (day) => new Date(`${day}T00:00:00Z`);
const words = (day) => utc(day).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const amount = (n) => (n === 0 ? 'no questions' : `${n} question${n === 1 ? '' : 's'}`);

export default function ActivitySquares({ activity }) {
  const [shown, setShown] = useState(null);
  const box = useRef(null);
  useEffect(() => { if (box.current) box.current.scrollLeft = box.current.scrollWidth * (activity.length > WEEKS * 7 ? 1 : 0); }, [activity.length]);
  if (!activity.length) return null;

  const before = (utc(activity[0].day).getUTCDay() + 6) % 7; // empty places before the first day, Monday = 0
  const total = Math.max(WEEKS * 7, Math.ceil((before + activity.length) / 7) * 7);
  const answered = activity.reduce((n, d) => n + d.attempts, 0);
  const active = activity.filter((d) => d.attempts > 0).length;
  const today = activity[activity.length - 1];

  return (
    <div className="activity">
      <div className="activity-scroll" ref={box}>
        <div className="activity-days" role="img" aria-label={`${answered} questions answered on ${active} of ${activity.length} days since ${words(activity[0].day)}`}>
          {Array.from({ length: before }, (_, i) => <i key={`b${i}`} className="none" />)}
          {activity.map((d) => (
            <i key={d.day} className={`l${level(d.attempts)}${d === today ? ' today' : ''}`} title={`${words(d.day)}: ${amount(d.attempts)}`}
              onPointerEnter={() => setShown(d)} onPointerLeave={(e) => e.pointerType === 'mouse' && setShown(null)} />
          ))}
          {Array.from({ length: total - before - activity.length }, (_, i) => <i key={`a${i}`} className="later" />)}
        </div>
      </div>
      <div className="row spread small">
        <span className="muted" aria-live="polite">{shown ? `${words(shown.day)}: ${amount(shown.attempts)}` : `Since ${words(activity[0].day)}: ${amount(answered)} on ${active} day${active === 1 ? '' : 's'}`}</span>
        <span className="activity-key muted" aria-hidden="true">0 <i className="l0" /><i className="l1" /><i className="l2" /><i className="l3" /><i className="l4" /> 20+ questions</span>
      </div>
    </div>
  );
}
