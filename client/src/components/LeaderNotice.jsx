import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../lib/api.js';
import Icon from './Icon.jsx';
import { LEADER_SEEN } from '../lib/session.js';

const SHOW_MS = 15000;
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
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (sessionStorage.getItem(LEADER_SEEN)) return undefined;
    let live = true;
    api('/leaderboard?period=week').then((d) => live && setBoard(d)).catch(() => {}); // only a nicety: no error shown
    return () => { live = false; };
  }, []);

  const first = (board?.leaders || []).filter((r) => r.place === 1 && r.solved > 0);
  const show = first.length > 0 && !WORKING.test(pathname);

  useEffect(() => {
    if (!show) return undefined;
    sessionStorage.setItem(LEADER_SEEN, '1');
    if (paused) return undefined;
    const t = setTimeout(() => setBoard(null), SHOW_MS);
    return () => clearTimeout(t);
  }, [show, paused]);

  if (!show) return null;
  const { solved } = first[0];
  const alone = first.length === 1;
  const subject = board.subjects.find((s) => s.id === board.subject)?.name.replace(/\s*\(.*\)$/, '');
  return (
    <aside className="leader-notice" role="status" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <span className="leader-cup" aria-hidden="true">🏆</span>
      <div>
        <b>{names(first)} {alone && !first[0].me ? 'is' : 'are'} in first place this week!</b>
        <p>{alone ? '' : 'Each '}{alone ? 'Solved' : 'solved'} {solved} {solved === 1 ? 'question' : 'questions'}{subject ? ` in ${subject}` : ''}.{first.some((r) => r.me) ? ' Keep going!' : ''}</p>
        <Link to="/competition" onClick={() => setBoard(null)}>See the competition</Link>
      </div>
      <button type="button" className="icon-btn" aria-label="Close" onClick={() => setBoard(null)}><Icon name="x" size={16} /></button>
    </aside>
  );
}
