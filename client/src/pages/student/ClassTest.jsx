import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { LETTERS, useGame } from '../../lib/quiz.js';
import { clock, deviceName, percentOf, useLeft } from '../../lib/classTest.js';
import { count } from '../../lib/arena.js';
import { useAuth } from '../../lib/auth.jsx';
import Icon from '../../components/Icon.jsx';

const Card = ({ title, children }) => <div className="quiz-card"><h1>{title}</h1>{children}</div>;
const Home = () => <Link to="/class-tests" className="btn">My tests</Link>;

// Writing: one question at a time, in this student's own order. Every choice is saved at once; without internet it is kept
// on the device and sent when the internet is back.
function Writing({ v, device, put }) {
  const url = `/tests/${v.id}`;
  const keep = `nl-test-${v.id}`;
  const [waiting, setWaiting] = useState(() => { try { return JSON.parse(localStorage.getItem(keep)) || {}; } catch { return {}; } }); // chosen, not yet saved
  const [saved, setSaved] = useState({});
  const [n, setN] = useState(() => Math.max(0, v.answers.findIndex((x, i) => x === null && waiting[i] === undefined)));
  const [asking, setAsking] = useState(false);
  const [problem, setProblem] = useState('');
  const left = useLeft(v.at, v.ends_in);
  const todo = useRef(waiting);
  const sending = useRef(false);
  const chosen = (i) => waiting[i] ?? saved[i] ?? v.answers[i];
  const note = (w) => { todo.current = w; setWaiting(w); if (Object.keys(w).length) localStorage.setItem(keep, JSON.stringify(w)); else localStorage.removeItem(keep); };

  const flush = useCallback(async () => {
    const list = todo.current;
    if (sending.current) return false;
    if (!Object.keys(list).length) return true;
    sending.current = true;
    try {
      await api(`${url}/answers`, { method: 'POST', body: { device, answers: list } });
      setSaved((s) => ({ ...s, ...list }));
      note(Object.fromEntries(Object.entries(todo.current).filter(([k, c]) => list[k] !== c))); // changed again meanwhile: once more
      setProblem('');
      return true;
    } catch (e) {
      if (e.status && e.status < 500 && e.status !== 429) { note({}); setProblem(e.message); } else setProblem('offline');
      return false;
    } finally { sending.current = false; }
  }, [url, device]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    flush();
    const t = setInterval(flush, 2500);
    return () => clearInterval(t);
  }, [flush]);

  const choose = (i) => { note({ ...todo.current, [n]: i }); flush(); };
  const done = v.questions.filter((_, i) => chosen(i) !== null).length;
  const missing = v.total - done;
  const handIn = async () => {
    for (let i = 0; i < 4 && Object.keys(todo.current).length; i += 1) { if (!(await flush())) await new Promise((ok) => setTimeout(ok, 400)); }
    if (Object.keys(todo.current).length) { setProblem('offline'); return; }
    try { put(await api(`${url}/submit`, { method: 'POST', body: { device } })); } catch (e) { setProblem(e.status ? e.message : 'offline'); }
  };
  const q = v.questions[n];
  return (
    <div className="quiz-play test-write">
      <header>
        <b>{v.title}</b>
        <span className={left < 60000 ? 'test-clock low' : 'test-clock'} role="timer"><Icon name="clock" size={18} /> {clock(left)}</span>
      </header>
      {problem && <p className="error" role="alert">{problem === 'offline' ? 'No internet. Your answers are kept here and sent when it is back. Do not close this page.' : problem}</p>}
      <nav className="test-steps" aria-label="Questions">{v.questions.map((_, i) => (
        <button key={i} type="button" className={`bare${chosen(i) !== null ? ' has' : ''}`} aria-current={i === n && !asking ? 'step' : undefined} aria-label={`Question ${i + 1}${chosen(i) !== null ? ', answered' : ''}`} onClick={() => { setN(i); setAsking(false); }}>{i + 1}</button>))}
      </nav>
      {asking ? (
        <Card title="Hand in your test?">
          <p>{missing ? <b>{count(missing, 'question')} without an answer. A guess costs nothing.</b> : 'You answered every question.'} You cannot change anything afterwards.</p>
          <div className="row"><button type="button" className="btn primary" onClick={handIn}>Hand in</button><button type="button" className="btn" onClick={() => setAsking(false)}>Go back</button></div>
        </Card>
      ) : (
        <>
          <h1 className="quiz-question">{q.text}</h1>
          <div className="test-options" role="radiogroup" aria-label="Answers">{q.options.map((o, i) => (
            <button key={`${n}-${i}`} type="button" role="radio" aria-checked={chosen(n) === i} className="bare" onClick={() => choose(i)}><b>{LETTERS[i]}</b><span>{o}</span></button>))}
          </div>
          <div className="row spread">
            <button type="button" className="btn" disabled={n === 0} onClick={() => setN(n - 1)}>Back</button>
            <span className="muted small">{Object.keys(waiting).length ? 'Saving…' : `${done} of ${v.total} answered and saved`}</span>
            {n + 1 < v.total ? <button type="button" className="btn primary" onClick={() => setN(n + 1)}>Next</button> : <button type="button" className="btn primary" onClick={() => setAsking(true)}>Finish</button>}
          </div>
          {n + 1 < v.total && missing === 0 && <div><button type="button" className="link" onClick={() => setAsking(true)}>Hand in now</button></div>}
        </>
      )}
    </div>
  );
}

// The official test of the class, for one student.
export default function ClassTest() {
  const { id } = useParams();
  const { user } = useAuth();
  const [device] = useState(deviceName);
  const { v, error, offline, put } = useGame(`/tests/${id}`, `device=${encodeURIComponent(device)}`);
  const [problem, setProblem] = useState('');
  const join = (take) => api(`/tests/${id}/join`, { method: 'POST', body: { device, take } }).then(put).catch((e) => setProblem(e.message));
  // Opening the page is joining. A test the teacher opened for this student alone has no device yet either.
  const enter = v && ((v.joined === false && v.state !== 'missed') || (v.taken && v.key === 'taken.'));
  useEffect(() => { if (enter) join(false); }, [enter]); // eslint-disable-line react-hooks/exhaustive-deps

  if (error) return <div className="panel"><p>{error}</p><Home /></div>;
  if (!v || enter) return <p className="muted">{problem || 'Loading…'}</p>;
  if (v.state === 'running' && !v.taken) return <Writing key={v.id} v={v} device={device} put={put} />;
  return (
    <div className="quiz-play">
      <header><b>{v.title}</b><span className="muted">{v.teacher}</span></header>
      {(problem || offline) && <p className="error" role="alert">{problem || 'No internet. Trying again…'}</p>}
      {v.state === 'waiting' && (
        <Card title={`You are in, ${user.name}`}>
          <p>Wait until {v.teacher} starts the test. Then the questions appear here by themselves.</p>
          <ul className="test-rules">
            <li><b>{count(v.total, 'question')}, {v.minutes} minutes.</b> The time is the same for everybody.</li>
            <li><b>The same questions for everybody, in a different order.</b> Number 3 of your neighbour is not your number 3.</li>
            <li>You can go back and change an answer until you hand in. Every answer is saved at once.</li>
            <li>When the time is over, the test is handed in by itself.</li>
            <li>You see your result when your teacher shares it with the whole class.</li>
          </ul>
        </Card>
      )}
      {v.taken && <Card title="Your test is open on another device"><p>You can write on one device at a time. Your answers are safe.</p><button type="button" className="btn primary" onClick={() => join(true)}>Go on here</button></Card>}
      {v.state === 'missed' && <Card title="This test is over"><p>You were not in it. Talk to your teacher: they can open it for you.</p><Home /></Card>}
      {v.state === 'done' && <Card title="Handed in"><p>{v.answered} of {count(v.total, 'question')} answered. You see your result when {v.teacher} shares it.</p><Home /></Card>}
      {v.state === 'shared' && (
        <>
          <Card title={`${v.right} of ${v.total} right`}><p>That is {percentOf(v)}%.{v.questions.some((q) => q.cancelled) && ' A question with a mistake in it was taken out for everybody.'}</p></Card>
          <ul className="plain quiz-report">{v.questions.map((q, i) => (
            <li key={i}>
              <span className={`test-mark ${q.cancelled ? '' : q.correct ? 'ok' : 'bad'}`}>{q.cancelled ? '–' : <Icon name={q.correct ? 'check' : 'x'} size={20} label={q.correct ? 'Right' : 'Wrong'} />}</span>
              <div><b>{q.text}</b><small>{q.cancelled ? 'This question does not count. ' : ''}{q.correct ? <>Your answer: <b>{q.right}</b></> : <>{q.chose ? `You chose: ${q.chose}. ` : 'You did not answer. '}Right: <b>{q.right}</b></>}{q.why && ` · ${q.why}`}</small></div>
            </li>))}
          </ul>
          <Home />
        </>
      )}
    </div>
  );
}
