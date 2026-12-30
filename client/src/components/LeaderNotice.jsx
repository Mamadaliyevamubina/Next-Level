import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../lib/api.js';
import Popup, { Cup } from './Popup.jsx';
import { LEADER_SEEN } from '../lib/session.js';

// Not over work: a question, a test, or an assignment with its clock. It waits for the next page.
const WORKING = /^\/(assignments|question|test)\/./;

const names = (list) => {
  const n = list.map((r) => (r.me ? 'you' : r.name));
  const text = n.length > 3 ? `${n.slice(0, 2).join(', ')} and ${n.length - 2} more` : n.join(', ').replace(/, ([^,]*)$/, ' and $1');
  return text[0].toUpperCase() + text.slice(1);
};

// Once after each login, students see who is in first place in this week's competition, in their own subject.
export default function LeaderNotice() {
  const { pathname } = useLocation();
  const [board, setBoard] = useState(null);

  useEffect(() => {
    if (sessionStorage.getItem(LEADER_SEEN)) return undefined;
    let live = true;
    api('/leaderboard?period=week').then((d) => live && setBoard(d)).catch(() => {}); // only a nicety: no error shown
    return () => { live = false; };
  }, []);

  const first = (board?.leaders || []).filter((r) => r.place === 1 && r.solved > 0);
  const show = first.length > 0 && !WORKING.test(pathname);

  useEffect(() => { if (show) sessionStorage.setItem(LEADER_SEEN, '1'); }, [show]);

  if (!show) return null;
  const alone = first.length === 1;
  const subject = board.subjects.find((s) => s.id === board.subject)?.name.replace(/\s*\(.*\)$/, '');
  // The podium: second, first, third.
  const top = board.leaders.filter((r) => r.solved > 0).slice(0, 3);
  const podium = top.length === 3 ? [top[1], top[0], top[2]] : top;
  const close = () => setBoard(null);
  return (
    <Popup art={<Cup />} title={`${names(first)} ${alone && !first[0].me ? 'is' : 'are'} in first place!`} onClose={close}
      text={`This week’s competition${subject ? ` in ${subject}` : ''}${first.some((r) => r.me) ? '. Keep going!' : ''}`}
      actions={<Link className="btn" to="/competition" onClick={close}>See the competition</Link>}>
      <ol className="top3">
        {podium.map((r) => (
          <li key={r.id ?? `${r.place}-${r.name}`} className={`place-${Math.min(r.place, 3)}`}>
            <b className="top3-name">{r.me ? 'You' : r.name}</b>
            <div className="top3-step"><span className="top3-place">{r.place}</span><span>{r.solved} solved</span></div>
          </li>
        ))}
      </ol>
    </Popup>
  );
}
