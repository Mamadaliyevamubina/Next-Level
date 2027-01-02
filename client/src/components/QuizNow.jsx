import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../lib/api.js';
import Icon from './Icon.jsx';

// On every page of a student: "your class is playing a quiz now", a test to write, or a result they have not seen.
export default function QuizNow({ often }) {
  const [now, setNow] = useState({});
  const { pathname } = useLocation();
  const away = !/^\/(quiz|class-test)\//.test(pathname);
  useEffect(() => {
    if (!away) { setNow({}); return undefined; }
    let live = true;
    const load = () => !document.hidden && api('/quiz/now').then((d) => live && setNow(d)).catch(() => {});
    load();
    const t = setInterval(load, often ? 6000 : 20000);
    document.addEventListener('visibilitychange', load);
    return () => { live = false; clearInterval(t); document.removeEventListener('visibilitychange', load); };
  }, [away, often]);
  if (!away) return null;
  const { game, test } = now;
  if (test) {
    return (
      <aside className="quiz-now" role="status">
        <Icon name="clock" size={22} />
        <p className="grow"><b>{test.result ? `Your result is ready: ${test.title}` : `Your class has a test: ${test.title}`}</b><small>with {test.teacher}</small></p>
        <Link to={`/class-test/${test.id}`} className="btn primary">{test.result ? 'See it' : 'Write the test'}</Link>
      </aside>
    );
  }
  if (!game) return null;
  return (
    <aside className="quiz-now" role="status">
      <Icon name="flame" size={22} />
      <p className="grow"><b>Your class is playing a quiz now: {game.title}</b><small>with {game.teacher}</small></p>
      <Link to={`/quiz/${game.id}`} className="btn primary">Join</Link>
    </aside>
  );
}
