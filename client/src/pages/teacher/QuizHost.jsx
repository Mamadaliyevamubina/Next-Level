import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { LETTERS, useGame, useTimes } from '../../lib/quiz.js';
import { ordinal } from '../../lib/format.js';
import { count } from '../../lib/arena.js';
import Icon from '../../components/Icon.jsx';

const percent = (q) => { const n = q.chose.reduce((a, b) => a + b, 0); return n ? Math.round((100 * q.chose[q.right]) / n) : null; };

// The first five, for the screen between questions. The others see their own place on their own device.
function Leaders({ players }) {
  const top = players.filter((p) => p.score > 0).slice(0, 5);
  if (!top.length) return <p className="muted">Nobody has points yet.</p>;
  return <ol className="plain quiz-leaders">{top.map((p) => <li key={p.id}><b>{p.place}</b><span>{p.name}</span><i style={{ width: `${(38 * p.score) / top[0].score}%` }} /><b>{p.score}</b></li>)}</ol>;
}

export function Podium({ top }) {
  if (!top.length) return null;
  return <ol className="plain quiz-podium">{top.map((p, i) => <li key={`${p.name}${i}`} className={`p${p.place}`}><small>{ordinal(p.place)}</small><b>{p.name}</b><span>{p.score} points</span></li>)}</ol>;
}

// After the game: the podium, each question, and every student.
function Results({ v }) {
  const top = v.players.filter((p) => p.place <= 3 && p.score > 0).slice(0, 5);
  const total = v.questions.length;
  if (!total) return <div className="quiz-body"><p>This quiz ended before a question was finished.</p></div>;
  return (
    <div className="quiz-body results">
      <Podium top={top} />
      <h2>Questions</h2>
      <ul className="plain quiz-report">{v.questions.map((q, i) => {
        const p = percent(q);
        return (
          <li key={i}>
            <span className={`quiz-pct${p !== null && p < 50 ? ' low' : ''}`}>{p === null ? '–' : `${p}%`}</span>
            <div><b>{i + 1}. {q.text}</b><small>Right: {q.options[q.right]}{p !== null && p < 100 && <> · Others chose: {q.options.map((o, k) => ({ o, n: k === q.right ? 0 : q.chose[k] })).filter((x) => x.n).sort((a, b) => b.n - a.n).map((x) => `${x.o} (${x.n})`).join(', ')}</>}</small></div>
          </li>);
      })}</ul>
      <p className="muted small">Under 50% is red: teach it once more.</p>
      <h2>Students</h2>
      <div className="table-wrap"><table className="sk-results">
        <thead><tr><th scope="col">Place</th><th scope="col">Student</th><th scope="col" className="num">Right answers</th><th scope="col" className="num">Points</th></tr></thead>
        <tbody>{v.players.map((p) => <tr key={p.id}><td>{p.place}</td><th scope="row">{p.name}</th><td className="num">{p.right} of {total}</td><td className="num">{p.score}</td></tr>)}</tbody>
      </table></div>
    </div>
  );
}

// The big screen: the teacher leads the quiz from here and the class looks at it. It covers the whole website.
export default function QuizHost() {
  const { id } = useParams();
  const { v, error, offline, put } = useGame(`/teacher/quizzes/games/${id}`);
  const { opens, closes } = useTimes(v);
  const [problem, setProblem] = useState('');
  const busy = useRef(false);
  const act = async (what, body) => {
    if (busy.current) return;
    busy.current = true;
    setProblem('');
    try { put(await api(`/teacher/quizzes/games/${id}/${what}`, { method: 'POST', body })); } catch (e) { setProblem(e.message); }
    busy.current = false;
  };
  const next = () => v && v.state !== 'over' && (v.state !== 'lobby' || v.players.length) && act('next', { key: v.key });
  // Space or the right arrow moves on, so a presenter's remote works too.
  const go = useRef(next);
  go.current = next;
  useEffect(() => {
    const onKey = (e) => { if ([' ', 'ArrowRight', 'PageDown'].includes(e.key) && !e.repeat && !e.target.closest?.('button, a, input')) { e.preventDefault(); go.current(); } };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  const end = () => window.confirm('End the quiz now? The results so far are saved.') && act('end', {});
  const full = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())?.catch?.(() => {});

  if (!v) return <div className="quiz-screen"><div className="quiz-body">{error ? <><p className="error">{error}</p><Link to="/quiz" className="btn">Back</Link></> : <p className="muted">Loading…</p>}</div></div>;
  const q = v.question;
  const label = { lobby: 'Start', question: 'Show the answer', reveal: v.current + 1 < v.total ? 'Next question' : 'Show the winners' }[v.state];
  return (
    <div className="quiz-screen">
      <header>
        <b>{v.title}</b><span className="muted">Class {v.class_name}{v.state === 'question' || v.state === 'reveal' ? ` · Question ${v.current + 1} of ${v.total}` : ''}</span>
        <span className="grow" />
        {offline && <span className="error">No internet. Trying again…</span>}{problem && <span className="error">{problem}</span>}
        <button type="button" className="icon-btn" aria-label="Full screen" title="Full screen" onClick={full}><Icon name="expand" /></button>
        {v.state === 'over' ? <Link to="/quiz?tab=results" className="btn">Close</Link> : <><button type="button" className="btn" onClick={end}>End</button><button type="button" className="btn primary" disabled={v.state === 'lobby' && !v.players.length} onClick={next}>{label}</button></>}
      </header>
      {v.state === 'lobby' && (
        <div className="quiz-body lobby">
          <h1>Open {window.location.host} and press “Join”</h1>
          <p className="quiz-count"><b>{v.players.length}</b> {v.players.length === 1 ? 'student is' : 'students are'} here</p>
          <ul className="plain quiz-names">{[...v.players].sort((a, b) => a.name.localeCompare(b.name)).map((p) => <li key={p.id}>{p.name}</li>)}</ul>
        </div>
      )}
      {v.state === 'question' && (
        <div className="quiz-body">
          <h1 className="quiz-question">{q.text}</h1>
          {opens > 0 ? <p className="quiz-read">Read the question. Answers open in <b>{Math.ceil(opens / 1000)}</b></p> : (
            <div className="quiz-meter"><b role="timer">{Math.ceil(closes / 1000)}</b><span className="track"><i style={{ width: `${closes / (q.seconds * 10)}%` }} /></span><span>{v.answered} of {v.players.length} answered</span></div>
          )}
          <ul className={`plain quiz-tiles${opens > 0 ? ' wait' : ''}`}>{q.options.map((o, i) => <li key={i} className={`t${i}`}><b>{LETTERS[i]}</b><span>{opens > 0 ? '' : o}</span></li>)}</ul>
        </div>
      )}
      {v.state === 'reveal' && (
        <div className="quiz-body">
          <h1 className="quiz-question small">{q.text}</h1>
          <ul className="plain quiz-tiles shown">{q.options.map((o, i) => <li key={i} className={`t${i} ${i === v.right ? 'right' : 'wrong'}`}><b>{i === v.right ? <Icon name="check" size={26} /> : LETTERS[i]}</b><span>{o}</span><em>{v.chose[i]}</em></li>)}</ul>
          {v.why && <p className="quiz-why">{v.why}</p>}
          <Leaders players={v.players} />
        </div>
      )}
      {v.state === 'over' && <Results v={v} />}
      {v.state !== 'over' && <footer className="muted small">{count(v.players.length, 'student')} · Space or → moves on</footer>}
    </div>
  );
}
