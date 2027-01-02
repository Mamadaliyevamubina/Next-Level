import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { useGame, useTimes } from '../../lib/quiz.js';
import { ordinal } from '../../lib/format.js';
import { useAuth } from '../../lib/auth.jsx';
import { count } from '../../lib/arena.js';
import Avatar from '../../components/Avatar.jsx';
import Icon from '../../components/Icon.jsx';
import { Confetti, Counting, Ring, Sign, Stage } from '../../components/QuizStage.jsx';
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

  const closed = v?.result;
  useEffect(() => { if (closed) navigator.vibrate?.(closed.correct ? [40, 60, 40] : 120); }, [closed?.choice, v?.current, state]); // eslint-disable-line react-hooks/exhaustive-deps

  if (error) return <div className="panel"><p>{error}</p><Link to="/" className="btn">Back to my page</Link></div>;
  if (!v || (!joined && state !== 'over')) return <Stage><div className="qz-main"><p className="qz-big">{problem || 'Loading…'}</p></div></Stage>;
  const mine = v.choice ?? chosen;
  const sent = mine !== null && mine !== undefined;
  const choose = async (i) => { setChosen(i); navigator.vibrate?.(25); if (!(await run('answer', { question: v.current, choice: i }))) setChosen(null); };
  const r = v.result;
  const q = v.question;
  const won = state === 'over' && v.me?.place <= 3 && v.me.score > 0;
  return (
    <Stage tone={`phone${state === 'reveal' ? (r.correct ? ' good' : ' bad') : ''}`}>
      <header className="qz-top">
        <Avatar id={user.id} name={user.name} /><b>{user.name}</b><span className="grow" />
        {v.me && state !== 'lobby' && state !== 'over' && <b className="qz-points">{v.me.score}</b>}
        {state === 'over' ? <Link to="/" className="qz-btn">My page</Link> : <Link to="/" className="qz-icon" aria-label="Leave the quiz"><Icon name="x" /></Link>}
      </header>
      {(offline || problem) && <p className="qz-problem" role="alert">{problem || 'No internet. Trying again…'}</p>}

      {state === 'lobby' && <div className="qz-main"><div className="qz-me"><Avatar id={user.id} name={user.name} /></div><h1 className="qz-title">You are in!</h1><p className="qz-big">Do you see your name on the big screen?</p><p>One answer for each question.{v.speed && ' Fast and right gives the most points.'}</p></div>}

      {state === 'question' && opens > 0 && <div className="qz-main read" key={v.current}><p className="qz-number">Question {v.current + 1} of {v.total}</p><h1 className="qz-ask">{q.text}</h1><div className="qz-load"><i style={{ width: `${100 - opens / 40}%` }} /></div><p className="qz-big">Get ready…</p></div>}

      {state === 'question' && opens <= 0 && !sent && (
        <div className="qz-main play">
          <div className="qz-mid"><Ring ms={closes} seconds={q.seconds} /><h1 className="qz-ask">{q.text}</h1></div>
          <div className="qz-tiles">{q.options.map((o, i) => <button key={i} type="button" className={`bare t${i}`} disabled={closes <= 0} onClick={() => choose(i)}><Sign i={i} size={44} /><span>{o}</span></button>)}</div>
        </div>
      )}
      {state === 'question' && opens <= 0 && sent && <div className="qz-main wait" role="status"><div className={`qz-sent t${mine}`}><Sign i={mine} size={84} /><span>{q.options[mine]}</span></div><h1 className="qz-title">Answer sent</h1><p className="qz-big">{closes > q.seconds * 700 ? 'That was fast!' : 'Now wait for the others.'}</p></div>}

      {state === 'reveal' && (
        <div className="qz-main" role="status">
          <span className="qz-verdict"><Icon name={r.correct ? 'check' : 'x'} size={74} /></span>
          <h1 className="qz-title">{r.correct ? 'Right!' : r.choice === null ? 'Time is up' : 'Not this time'}</h1>
          {r.correct ? <p className="qz-gain">+<Counting to={r.points} /></p> : <p className="qz-big">Right answer: <b>{q.options[r.right]}</b></p>}
          {v.me.streak > 1 && <p className="qz-streak"><Icon name="flame" size={26} /> {v.me.streak} in a row</p>}
          {r.why && <p className="qz-note">{r.why}</p>}
          {v.me.score > 0 && <p className="qz-big">You are <b>{ordinal(v.me.place)}</b>{v.me.ahead && `, ${v.me.ahead.by} points behind ${v.me.ahead.name}`}</p>}
        </div>
      )}

      {state === 'over' && (v.me ? (
        <div className="qz-main over">
          {won && <Confetti />}
          <h1 className="qz-title">{won ? `${ordinal(v.me.place)} place!` : v.me.score > 0 ? `You are ${ordinal(v.me.place)} of ${v.players}` : 'Thank you for playing'}</h1>
          <p className="qz-big">{count(v.me.right, 'right answer')}, {v.me.score} points</p>
          <Podium top={v.top} />
          {v.mistakes.length > 0 && <section className="qz-again"><h2>Look at these again</h2><ul className="plain">{v.mistakes.map((m, i) => <li key={i}><b>{m.text}</b><p>{m.chose ? `You chose: ${m.chose}. ` : 'You did not answer. '}Right: <b>{m.right}</b></p>{m.why && <small>{m.why}</small>}</li>)}</ul></section>}
        </div>
      ) : <div className="qz-main"><h1 className="qz-title">This quiz is over</h1></div>)}
    </Stage>
  );
}
