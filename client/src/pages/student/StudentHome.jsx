import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { count } from '../../lib/arena.js';
import { useAuth } from '../../lib/auth.jsx';
import { ordinal, upper } from '../../lib/format.js';
import { shortPaper } from '../../lib/subjects.js';
import Launch, { Lines, Tiles, Widget } from '../../components/Launch.jsx';
import { next as moveUp } from '../../components/Standing.jsx';
import { mistakesLink } from '../../components/NextSteps.jsx';
import { dueStatus } from './MyAssignments.jsx';

const shortDay = (at) => new Date(at).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' });

// A student's start page: what to do now, where they stopped, their place, and every page as a tile.
export default function StudentHome() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { arena, homework, pages } = useOutletContext();
  const [steps, setSteps] = useState([]);
  const [due, setDue] = useState(0);
  const [last, setLast] = useState(undefined); // the newest answer; null when there is none
  const [problem, setProblem] = useState('');
  useEffect(() => {
    api('/next-steps').then((d) => setSteps(d.steps || [])).catch(() => {});
    api('/cards').then((d) => setDue((d.decks || []).reduce((t, x) => t + x.due, 0))).catch(() => {});
    api('/stats').then((d) => setLast((d.recent || []).find((r) => r.paper && !r.question_id.startsWith('up-')) || null)).catch(() => setLast(null));
  }, []);
  if (params.get('subject')) return <Navigate to={`/practise?subject=${encodeURIComponent(params.get('subject'))}`} replace />; // links from before
  if (!homework) return <p className="muted">Loading…</p>;

  const carryOn = async () => {
    try {
      const { id } = await api(`/papers/${last.paper}/next`);
      navigate(id ? `/question/${id}` : `/paper/${last.paper}`);
    } catch (e) {
      setProblem(e.message);
    }
  };
  const wrong = steps.find((s) => s.here > 0);
  const todo = [
    ...homework.map((a) => {
      const d = dueStatus(a);
      return { key: `h${a.id}`, when: a.due_at ? shortDay(a.due_at) : 'Homework', late: a.due_at && d.tone === 'bad', to: `/assignments/${a.id}`, text: a.title, more: `${a.answered} of ${a.questions} done` };
    }),
    arena?.duels_waiting > 0 && { key: 'duel', when: 'Duel', to: '/competition?tab=duels', text: `${count(arena.duels_waiting, 'duel')} waiting for you`, more: 'five questions, ten minutes' },
    wrong && !homework.length && { key: 'wrong', when: 'Mistakes', to: mistakesLink(wrong), text: `${count(wrong.here, 'question')} to do again`, more: upper(wrong.name) },
    due > 0 && { key: 'cards', when: 'Cards', to: '/flashcards', text: `${count(due, 'flashcard')} for today` },
  ].filter(Boolean);
  const showLeague = arena && user.settings.showRating !== false;

  return (
    <Launch name={user.name}>
      <Widget size="tall" icon="list" c="sky" title="To do" note={todo.length || null}>
        <Lines items={todo.slice(0, 4)} none="Nothing is waiting for you. Choose a topic and practise, or revise something you found hard." />
        {homework.length > 0 && <p className="muted small">Hand in your homework first, then practice opens again.</p>}
      </Widget>
      <Widget icon="play" c="violet" title={last ? 'Carry on' : 'Start here'}>
        {homework.length > 0 ? <p>Practice opens when your homework is handed in. You can <Link to="/revise">revise</Link> now.</p> : last ? (
          <div className="widget-row">
            <p role={problem ? 'alert' : undefined}>{problem || <><b>{upper(last.subtopic) || shortPaper(last.paper_label)}</b><br />{last.subtopic && shortPaper(last.paper_label)}</>}</p>
            <button type="button" className="btn primary" onClick={carryOn}>Carry on</button>
          </div>
        ) : <div className="widget-row"><p>{last === null && 'Choose a subject and answer your first question.'}</p><Link to="/practise" className="btn primary">Practise</Link></div>}
      </Widget>
      {showLeague && (
        <Widget icon="school" c="amber" title="The league" to="/competition" note={`${ordinal(arena.place)} of ${arena.of}`}>
          <p>{moveUp(arena)}</p>
          {arena.ahead && <div className="launch-bar" role="img" aria-label={`${arena.points} of the ${arena.ahead.points + 1} points you need to pass ${arena.ahead.name}`}><i style={{ width: `${Math.min(100, (arena.points / (arena.ahead.points + 1)) * 100)}%` }} /></div>}
        </Widget>
      )}
      <Tiles pages={pages.filter((p) => !(showLeague && p.to === '/competition'))} />
    </Launch>
  );
}
