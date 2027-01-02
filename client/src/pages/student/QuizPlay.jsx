import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { LETTERS, useGame, useTimes } from '../../lib/quiz.js';
import { ordinal } from '../../lib/format.js';
import { useAuth } from '../../lib/auth.jsx';
import { count } from '../../lib/arena.js';
import Icon from '../../components/Icon.jsx';
import { Podium } from '../teacher/QuizHost.jsx';

// A student's side of the live quiz: read, choose once, and see how it went when the question closes.
export default function QuizPlay() {
  const { id } = useParams();
  const { user } = useAuth();
  const { v, error, offline, put } = useGame(`/quiz/${id}`);
  const { opens, closes } = useTimes(v);
  const [chosen, setChosen] = useState(null); // shown at once, before the server has answered
  const [problem, setProblem] = useState('');
  const run = async (path, body) => { setProblem(''); try { put(await api(`/quiz/${id}/${path}`, { method: 'POST', body })); return true; } catch (e) { setProblem(e.message); return false; } };
  useEffect(() => { setChosen(null); setProblem(''); }, [v?.state, v?.current]);
  // Opening the page is joining.
  const joined = v?.joined;
  const state = v?.state;
  useEffect(() => { if (joined === false && state !== 'over') run('join', {}); }, [joined, state]); // eslint-disable-line react-hooks/exhaustive-deps

  if (error) return <div className="panel"><p>{error}</p><Link to="/" className="btn">Back to my page</Link></div>;
  if (!v || (!joined && state !== 'over')) return <p className="muted">{problem || 'Loading…'}</p>;
  const mine = v.choice ?? chosen;
  const choose = async (i) => { setChosen(i); if (!(await run('answer', { question: v.current, choice: i }))) setChosen(null); };
  const r = v.result;
  return (
    <div className="quiz-play">
      <header><b>{v.title}</b>{v.me && state !== 'lobby' && <span>{v.me.score} points{v.me.score > 0 && ` · ${ordinal(v.me.place)} of ${v.players}`}</span>}</header>
      {offline && <p className="error">No internet. Trying again…</p>}{problem && <p className="error" role="alert">{problem}</p>}

      {state === 'lobby' && <div className="quiz-card"><h1>You are in, {user.name}</h1><p>Wait until {v.teacher} starts. Each question can be answered once.{v.speed && ' A faster right answer gives more points.'}</p></div>}

      {state === 'question' && (
        <>
          <p className="muted small">Question {v.current + 1} of {v.total}</p>
          <h1 className="quiz-question">{v.question.text}</h1>
          {opens > 0 ? <p className="quiz-read">Read the question. Answers open in <b>{Math.ceil(opens / 1000)}</b></p> : (
            <>
              <div className="quiz-meter"><b role="timer">{Math.ceil(closes / 1000)}</b><span className="track"><i style={{ width: `${closes / (v.question.seconds * 10)}%` }} /></span></div>
              <div className="quiz-tiles">{v.question.options.map((o, i) => (
                <button key={i} type="button" className={`bare t${i}${mine === i ? ' mine' : mine !== null && mine !== undefined ? ' off' : ''}`} disabled={(mine !== null && mine !== undefined) || closes <= 0} onClick={() => choose(i)}><b>{LETTERS[i]}</b><span>{o}</span></button>))}</div>
              {mine !== null && mine !== undefined && <p role="status">Your answer is sent. Wait for the others.</p>}
            </>
          )}
        </>
      )}

      {state === 'reveal' && (
        <div className={`quiz-card ${r.correct ? 'good' : 'bad'}`} role="status">
          <h1><Icon name={r.correct ? 'check' : 'x'} size={30} /> {r.correct ? `Right! +${r.points}` : r.choice === null ? 'No answer this time' : 'Not this time'}</h1>
          <p className="quiz-text">{v.question.text}</p>
          {!r.correct && r.choice !== null && <p>You chose: {v.question.options[r.choice]}</p>}
          <p>Right answer: <b>{v.question.options[r.right]}</b></p>
          {r.why && <p>{r.why}</p>}
          <p className="muted">{v.me.score > 0 && `You are ${ordinal(v.me.place)} of ${v.players}. `}Look at the big screen.</p>
        </div>
      )}

      {state === 'over' && (v.me ? (
        <>
          <div className="quiz-card"><h1>{v.me.place <= 3 && v.me.score > 0 ? `Well done! You are ${ordinal(v.me.place)}` : v.me.score > 0 ? `You are ${ordinal(v.me.place)} of ${v.players}` : 'The quiz is over'}</h1><p>{count(v.me.right, 'right answer')}, {v.me.score} points.</p></div>
          <Podium top={v.top} />
          {v.mistakes.length > 0 && <section><h2>Look at these again</h2><ul className="plain quiz-report">{v.mistakes.map((m, i) => <li key={i}><div><b>{m.text}</b><small>{m.chose ? `You chose: ${m.chose}. ` : 'You did not answer. '}Right: <b>{m.right}</b>{m.why && ` · ${m.why}`}</small></div></li>)}</ul></section>}
          <Link to="/" className="btn">Back to my page</Link>
        </>
      ) : <div className="quiz-card"><p>This quiz is over.</p><Link to="/" className="btn">Back to my page</Link></div>)}
    </div>
  );
}
