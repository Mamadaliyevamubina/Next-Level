import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from './Icon.jsx';

// The clock of a duel, above its questions.
export default function DuelBar({ list, sent }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const left = Math.max(0, Math.ceil((new Date(list.ends) - now) / 1000));
  const done = list.questions.filter((q) => q.awarded !== null).length + (sent ? 1 : 0);
  const over = done >= list.questions.length || left === 0;
  return (
    <div className={`duel-bar${left < 60 && !over ? ' hurry' : ''}`} role="status">
      <Icon name="flame" size={18} />
      <b className="grow">{list.title}</b>
      <span>{Math.min(done, list.questions.length)} of {list.questions.length} answered</span>
      {over ? <Link to="/competition?tab=duels" className="btn sm primary">{left === 0 && done < list.questions.length ? 'Time is over' : 'See the duel'}</Link>
        : <b className="duel-clock">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</b>}
    </div>
  );
}
