import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';

export const fmtClock = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
};

// Cambridge papers allow about 1.2 minutes a mark.
export const suggestedMinutes = (marks) => Math.min(300, Math.max(5, Math.round(marks * 1.2)));

// The time limit of an assignment, chosen by the teacher, with a suggestion. Empty means no timer.
export function TimeLimitInput({ value, onChange, marks, suggested = suggestedMinutes(marks) }) {
  return (
    <div className="stack-sm">
      <label>Time limit in minutes <span className="label-note">(optional)</span>
        <input type="number" min={5} max={300} value={value} placeholder="No timer" onChange={(e) => onChange(e.target.value)} />
      </label>
      {marks > 0 && String(value) !== String(suggested) && (
        <button type="button" className="btn sm" onClick={() => onChange(String(suggested))}><Icon name="clock" size={14} /> Use the suggested time: {suggested} minutes</button>
      )}
      <p className="muted small">The clock starts when a student presses Start. When time is up, their work is handed in by itself. A student who leaves the page gets a warning, and you see it. You decide what happens.</p>
    </div>
  );
}

// Counts down to the deadline by the server's clock, so a wrong clock on the student's device does not matter.
export default function ClockBar({ title, deadline, serverTime, onTimeUp, children }) {
  const offset = useRef(new Date(serverTime).getTime() - Date.now());
  const [now, setNow] = useState(Date.now() + offset.current);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now() + offset.current), 500);
    return () => clearInterval(t);
  }, []);
  const left = new Date(deadline).getTime() - now;
  useEffect(() => { if (left <= 0) onTimeUp(); }, [left <= 0]); // eslint-disable-line react-hooks/exhaustive-deps
  const tone = left <= 60000 ? 'bad' : left <= 5 * 60000 ? 'warn' : '';
  return (
    <div className={`exam-bar ${tone}`} role="timer" aria-live="off">
      <span className="exam-title">{title}</span>
      <span className="exam-clock" aria-label={`Time left ${fmtClock(left)}`}><Icon name="clock" size={18} /> <b>{fmtClock(left)}</b> left</span>
      {children}
      {tone === 'bad' && <span className="sr-only" role="alert">One minute left.</span>}
    </div>
  );
}
