import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../lib/api.js';
import Icon from './Icon.jsx';

// "Your class is playing a quiz now", on every page of a student while it runs.
export default function QuizNow({ often }) {
  const [game, setGame] = useState(null);
  const { pathname } = useLocation();
  const away = !pathname.startsWith('/quiz/');
  useEffect(() => {
    if (!away) { setGame(null); return undefined; }
    let live = true;
    const load = () => !document.hidden && api('/quiz/now').then((d) => live && setGame(d.game)).catch(() => {});
    load();
    const t = setInterval(load, often ? 6000 : 20000);
    document.addEventListener('visibilitychange', load);
    return () => { live = false; clearInterval(t); document.removeEventListener('visibilitychange', load); };
  }, [away, often]);
  if (!game || !away) return null;
  return (
    <aside className="quiz-now" role="status">
      <Icon name="flame" size={22} />
      <p className="grow"><b>Your class is playing a quiz now: {game.title}</b><small>with {game.teacher}</small></p>
      <Link to={`/quiz/${game.id}`} className="btn primary">Join</Link>
    </aside>
  );
}
