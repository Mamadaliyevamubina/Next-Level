import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { useGame, useTimes } from '../../lib/quiz.js';
import { ordinal } from '../../lib/format.js';
import { play, setSound, soundOn } from '../../lib/sound.js';
import Avatar from '../../components/Avatar.jsx';
import Icon from '../../components/Icon.jsx';
import { Confetti, Counting, Ring, Sign, Stage } from '../../components/QuizStage.jsx';
import { askYes } from '../../components/Ask.jsx';

const percent = (q) => { const n = q.chose.reduce((a, b) => a + b, 0); return n ? Math.round((100 * q.chose[q.right]) / n) : null; };

// The first five. They stand as before the question, then run to their new places.
const ROW = 74;
function Leaders({ players }) {
  const [after, setAfter] = useState(false);
  useEffect(() => { const t = setTimeout(() => setAfter(true), 900); return () => clearTimeout(t); }, []);
  const top = players.filter((p) => p.score > 0).slice(0, 5);
  if (!top.length) return <p className="qz-big">Nobody has points yet. The next question is a new chance.</p>;
  const before = [...top].sort((a, b) => (b.score - b.gained) - (a.score - a.gained));
  return (
    <ol className="plain qz-leaders" style={{ height: top.length * ROW }}>{top.map((p, i) => (
      <li key={p.id} className={i === 0 && after ? 'first' : ''} style={{ transform: `translateY(${(after ? i : before.indexOf(p)) * ROW}px)` }}>
        <b className="n">{after ? p.place : ''}</b><Avatar id={p.id} name={p.name} /><span>{p.name}</span>
        {p.streak > 2 && <em title={`${p.streak} right answers in a row`}><Icon name="flame" size={20} />{p.streak}</em>}
        {p.gained > 0 && !after && <small>+{p.gained}</small>}<b>{after ? <Counting from={p.score - p.gained} to={p.score} /> : p.score - p.gained}</b>
      </li>))}
    </ol>
  );
}

// Third, second, first: the steps rise one after another.
export function Podium({ top }) {
  if (!top.length) return null;
  const at = (n) => top.filter((p) => p.place === n);
  return (
    <div className="qz-podium">{[2, 1, 3].map((n) => at(n).length > 0 && (
      <div key={n} className={`step s${n}`}>
        <div className="who">{at(n).map((p, i) => <div key={i}>{p.id && <Avatar id={p.id} name={p.name} />}<b>{p.name}</b><small>{p.score} points</small></div>)}</div>
        <span>{n}</span>
      </div>))}
    </div>
  );
}

// After the game: each question, and every student.
function Results({ v }) {
  const total = v.questions.length;
  if (!total) return <div className="quiz-body"><p>This quiz ended before a question was finished.</p></div>;
  return (
    <div className="quiz-body results">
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
  const [board, setBoard] = useState(false); // after the answer: who is in front
  const [report, setReport] = useState(false); // after the podium: the results in detail
  const [sound, setSoundOn] = useState(soundOn);
  const last = v && v.current + 1 >= v.total;
  const next = () => {
    if (!v || v.state === 'over' || (v.state === 'lobby' && !v.players.length)) return;
    if (v.state === 'reveal' && !board && !last) setBoard(true);
    else act('next', { key: v.key });
  };
  useEffect(() => { setBoard(false); }, [v?.state, v?.current]);
  // --- sounds ---
  const here = v?.state === 'lobby' ? v.players.length : 0;
  useEffect(() => { if (here) play('join'); }, [here]);
  const going = v?.state === 'question' && opens <= 0;
  useEffect(() => { if (going) play('open'); }, [going, v?.current]);
  const tick = going && closes > 0 && closes <= 5000 ? Math.ceil(closes / 1000) : 0;
  useEffect(() => { if (tick) play('tick'); }, [tick]);
  const began = useRef(null); // old results opened from the list make no noise
  useEffect(() => {
    if (!v) return;
    if (began.current && began.current !== v.state) { if (v.state === 'reveal') play('close'); if (v.state === 'over') play('win'); }
    began.current = v.state;
  }, [v]);
  // Space or the right arrow moves on, so a presenter's remote works too.
  const go = useRef(next);
  go.current = next;
  useEffect(() => {
    const onKey = (e) => { if ([' ', 'ArrowRight', 'PageDown'].includes(e.key) && !e.repeat && !e.target.closest?.('button, a, input')) { e.preventDefault(); go.current(); } };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  const end = () => askYes('End the quiz now? The results so far are saved.').then((yes) => yes && act('end', {}));
  const full = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())?.catch?.(() => {});

  if (!v) return <Stage><div className="qz-main">{error ? <><p className="qz-big">{error}</p><Link to="/quiz" className="qz-btn">Back</Link></> : <p className="qz-big">Loading…</p>}</div></Stage>;
  const q = v.question;
  const top = v.players.filter((p) => p.place <= 3 && p.score > 0).slice(0, 5);
  const label = { lobby: 'Start', question: 'Show the answer', reveal: board ? 'Next question' : last ? 'Show the winners' : 'Next' }[v.state];
  const most = v.state === 'reveal' ? Math.max(1, ...v.chose) : 1;
  const buttons = (
    <>
      <button type="button" className="bare qz-icon" aria-label={sound ? 'Sound off' : 'Sound on'} title={sound ? 'Sound off' : 'Sound on'} onClick={() => { setSound(!sound); setSoundOn(!sound); }}><Icon name={sound ? 'sound' : 'mute'} /></button>
      <button type="button" className="bare qz-icon" aria-label="Full screen" title="Full screen" onClick={full}><Icon name="expand" /></button>
    </>
  );
  if (v.state === 'over' && (report || !top.length)) {
    return (
      <div className="quiz-screen">
        <header><b>{v.title}</b><span className="muted">Class {v.class_name}</span><span className="grow" />{top.length > 0 && <button type="button" className="btn" onClick={() => setReport(false)}>Winners</button>}<Link to="/quiz?tab=results" className="btn primary">Close</Link></header>
        <Results v={v} />
      </div>
    );
  }
  return (
    <Stage>
      <header className="qz-top">
        <b>{v.title}</b><span>Class {v.class_name}{(v.state === 'question' || v.state === 'reveal') && ` · ${v.current + 1} of ${v.total}`}</span>
        <span className="grow" />
        {(offline || problem) && <span className="qz-problem" role="alert">{problem || 'No internet. Trying again…'}</span>}
        {buttons}
        {v.state === 'over' ? <><button type="button" className="bare qz-btn quiet" onClick={() => setReport(true)}>See all results</button><Link to="/quiz?tab=results" className="qz-btn">Close</Link></>
          : <><button type="button" className="bare qz-btn quiet" onClick={end}>End</button><button type="button" className="bare qz-btn" disabled={v.state === 'lobby' && !v.players.length} onClick={next}>{label}</button></>}
      </header>
      {v.state === 'lobby' && (
        <div className="qz-main lobby">
          <div className="qz-join"><p>Open <b>{window.location.host}</b> on your device and press <b>Join</b></p></div>
          <p className="qz-count" key={v.players.length}><b>{v.players.length}</b> {v.players.length === 1 ? 'player' : 'players'}</p>
          {v.players.length === 0 && <p className="qz-big">Who is first?</p>}
          <ul className={`plain qz-names${v.players.length > 18 ? ' many' : ''}`}>{v.players.map((p) => <li key={p.id}><Avatar id={p.id} name={p.name} />{p.name}</li>)}</ul>
        </div>
      )}
      {v.state === 'question' && opens > 0 && (
        <div className="qz-main read" key={v.current}>
          <p className="qz-number">Question {v.current + 1}</p>
          <h1 className="qz-ask">{q.text}</h1>
          <div className="qz-load"><i style={{ width: `${100 - opens / 40}%` }} /></div>
        </div>
      )}
      {v.state === 'question' && opens <= 0 && (
        <div className="qz-main">
          <h1 className="qz-ask">{q.text}</h1>
          <div className="qz-mid"><Ring ms={closes} seconds={q.seconds} /><span className="grow" /><p className="qz-count" key={v.answered}><b>{v.answered}</b> of {v.players.length} answered</p></div>
          <ul className="plain qz-tiles">{q.options.map((o, i) => <li key={i} className={`t${i}`}><Sign i={i} /><span>{o}</span></li>)}</ul>
        </div>
      )}
      {v.state === 'reveal' && !board && (
        <div className="qz-main">
          <h1 className="qz-ask small">{q.text}</h1>
          <div className="qz-bars" aria-hidden="true">{v.chose.map((n, i) => <div key={i} className={`t${i}${i === v.right ? ' right' : ''}`}><b>{i === v.right && <Icon name="check" size={28} />}{n}</b><i style={{ height: `${Math.max(3, (100 * n) / most)}%` }} /></div>)}</div>
          <ul className="plain qz-tiles shown">{q.options.map((o, i) => <li key={i} className={`t${i}${i === v.right ? ' right' : ' wrong'}`}><Sign i={i} size={40} /><span>{o}<span className="sr-only">: {v.chose[i]}{i === v.right && ', right'}</span></span>{i === v.right && <Icon name="check" size={34} />}</li>)}</ul>
          {v.why && <p className="qz-why">{v.why}</p>}
        </div>
      )}
      {v.state === 'reveal' && board && <div className="qz-main"><h1 className="qz-title">Who is in front?</h1><Leaders players={v.players} /></div>}
      {v.state === 'over' && <div className="qz-main win"><Confetti /><h1 className="qz-title">{v.title}</h1><Podium top={top} /></div>}
    </Stage>
  );
}
