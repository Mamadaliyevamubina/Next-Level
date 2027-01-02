import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { useGame } from '../../lib/quiz.js';
import { clock, percentOf, useLeft } from '../../lib/classTest.js';
import { count } from '../../lib/arena.js';
import PageBar from '../../components/PageBar.jsx';
import Popup from '../../components/Popup.jsx';
import { askYes } from '../../components/Ask.jsx';

const WORDS = { absent: 'Not here', ready: 'Ready', writing: 'Writing', sent: 'Handed in', time: 'Time is over' };

function MoreTime({ v, student, onGive, onClose }) {
  const back = student && student.status !== 'writing'; // somebody who was not there gets the whole time
  const [minutes, setMinutes] = useState(student?.status === 'absent' ? v.minutes : 5);
  const list = [...new Set([1, 2, 5, 10, 15, v.minutes])].filter((m) => m <= 90).sort((a, b) => a - b);
  return (
    <Popup title={student ? `Time for ${student.name}` : 'More time for everybody'} onClose={onClose} ok="Cancel" actions={<button type="button" className="btn primary" onClick={() => onGive(minutes)}>Give {count(minutes, 'minute')}</button>}>
      <div className="stack">
        <label>Minutes<select value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>{list.map((m) => <option key={m} value={m}>{m}{m === v.minutes ? ' (the whole test)' : ''}</option>)}</select></label>
        {back && <p className="muted small">The clock starts now. {student.status === 'absent' ? 'They find the test on top of their page.' : 'Their answers so far are kept.'}</p>}
      </div>
    </Popup>
  );
}

// One test: who is there, who is writing, and afterwards the results.
export default function ClassTest() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { v, error, offline, put } = useGame(`/teacher/tests/${id}`);
  const [problem, setProblem] = useState('');
  const [time, setTime] = useState(null); // { student? }
  const left = useLeft(v?.at, v?.state === 'running' ? v.ends_in : NaN);
  if (error) return <div className="panel"><p>{error}</p><Link to="/tests" className="btn">All tests</Link></div>;
  if (!v) return <p className="muted">Loading…</p>;
  const act = async (what, body = {}) => { setProblem(''); try { put(await api(`/teacher/tests/${id}/${what}`, { method: 'POST', body })); } catch (e) { setProblem(e.message); } };
  const here = v.students.filter((s) => s.status !== 'absent');
  const writing = v.students.filter((s) => s.status === 'writing').length;
  const remove = async () => {
    if (!(await askYes(v.state === 'waiting' ? 'Close this test? Nobody has written anything.' : `Delete this test with all its results? This cannot be undone.`))) return;
    try { await api(`/teacher/tests/${id}`, { method: 'DELETE' }); navigate('/tests'); } catch (e) { setProblem(e.message); }
  };
  const share = async () => (await askYes('Share the results? Every student sees their score and the right answers. Nobody can write this test afterwards.')) && act('share');
  const end = async () => (await askYes(writing ? `${count(writing, 'student')} still writing. End the test for everybody now? Their answers so far are handed in.` : 'End the test now?')) && act('end');
  const over = v.state === 'over';
  const average = over && here.length ? Math.round(here.reduce((n, s) => n + percentOf(s), 0) / here.length) : null;
  const rows = over ? [...v.students].sort((a, b) => (a.status === 'absent') - (b.status === 'absent') || (b.right || 0) - (a.right || 0) || a.name.localeCompare(b.name)) : v.students;
  return (
    <div className="board">
      <PageBar title={v.title}>
        <Link to="/tests">All tests</Link>
        {v.state === 'waiting' && <button type="button" className="btn primary" disabled={!here.length} onClick={() => act('start')}>Start the test</button>}
        {v.state === 'running' && left > 0 && <button type="button" className="btn" onClick={() => setTime({})}>More time</button>}
        {v.state === 'running' && <button type="button" className="btn primary" onClick={end}>End the test</button>}
        {over && !v.shared && <button type="button" className="btn primary" onClick={share}>Share the results</button>}
      </PageBar>
      {(problem || offline) && <p className="error" role="alert">{problem || 'No internet. Trying again…'}</p>}
      <div className="panel test-head">
        {v.state === 'running' && left > 0 && <b className={`test-big${left < 60000 ? ' low' : ''}`} role="timer">{clock(left)}</b>}
        {average !== null && <b className="test-big">{average}%</b>}
        <p>
          {v.state === 'waiting' && <><b>{here.length} of {v.students.length} are ready.</b> Your students press “Write the test” on top of their own page. Start when everybody is there: the time begins for all at the same moment.</>}
          {v.state === 'running' && <><b>{writing} writing, {v.students.filter((s) => s.status === 'sent').length} handed in.</b> Scores are not shown yet, so this page can be on the big screen.</>}
          {over && <><b>{average !== null ? 'is the average. ' : 'Nobody wrote this test. '}</b>{v.shared ? 'The results are shared with the class.' : 'Your students do not see anything yet. Look at the questions first: one with a mistake in it can be taken out for everybody.'}</>}
          <small className="muted"> Class {v.class_name} · {count(v.total, 'question')} · {v.minutes} minutes</small>
        </p>
      </div>
      <div className="panel">
        <h2>Students</h2>
        <div className="table-wrap"><table className="sk-results">
          <thead><tr><th scope="col">Student</th>{over ? <><th scope="col" className="num">Right</th><th scope="col" className="num">Percent</th></> : <th scope="col">Now</th>}{v.state !== 'waiting' && <th scope="col" className="num">Answered</th>}{v.state !== 'waiting' && !v.shared && <th scope="col"><span className="sr-only">Time</span></th>}</tr></thead>
          <tbody>{rows.map((s) => (
            <tr key={s.id}>
              <th scope="row">{s.name}</th>
              {over ? (s.status === 'absent' ? <td className="num muted" colSpan={2}>Not here</td> : <><td className="num">{s.right} of {s.total}</td><td className="num"><b>{percentOf(s)}%</b></td></>)
                : <td className={s.status === 'absent' ? 'muted' : ''}>{WORDS[s.status]}{s.status === 'writing' && s.extra > 0 && ' (more time)'}</td>}
              {v.state !== 'waiting' && <td className="num">{s.status === 'absent' ? '–' : `${s.answered} of ${v.total}`}</td>}
              {v.state !== 'waiting' && !v.shared && <td className="num"><button type="button" className="link" onClick={() => setTime({ student: s })}>{s.status === 'absent' ? 'Let them write' : 'Give time'}</button></td>}
            </tr>))}</tbody>
        </table></div>
      </div>
      {over && here.length > 0 && (
        <div className="panel">
          <h2>Questions</h2>
          <ul className="plain quiz-report">{v.questions.map((q, i) => {
            const p = Math.round((100 * q.chose[q.right]) / here.length);
            const others = q.options.map((o, k) => ({ o, n: k === q.right ? 0 : q.chose[k] })).filter((x) => x.n).sort((a, b) => b.n - a.n);
            return (
              <li key={i} className={q.cancelled ? 'off' : ''}>
                <span className={`quiz-pct${!q.cancelled && p < 50 ? ' low' : ''}`}>{p}%</span>
                <div className="grow"><b>{i + 1}. {q.text}</b><small>{q.cancelled && 'Does not count. '}Right: {q.options[q.right]}{others.length > 0 && ` · Others chose: ${others.map((x) => `${x.o} (${x.n})`).join(', ')}`}</small></div>
                <button type="button" className="link" onClick={() => act('cancel', { question: i, cancelled: !q.cancelled })}>{q.cancelled ? 'Count it again' : 'Take it out'}</button>
              </li>);
          })}</ul>
          <p className="muted small">The percent is how many students had it right. Under 50% is red: teach it once more, or check if the question is clear.</p>
        </div>
      )}
      {v.state !== 'running' && <p><button type="button" className="link" onClick={remove}>{v.state === 'waiting' ? 'Close this test' : 'Delete this test'}</button></p>}
      {time && <MoreTime v={v} student={time.student} onClose={() => setTime(null)} onGive={(minutes) => { setTime(null); act('time', { minutes, ...(time.student && { student: time.student.id }) }); }} />}
    </div>
  );
}
