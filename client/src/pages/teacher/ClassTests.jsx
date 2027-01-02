import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { count } from '../../lib/arena.js';
import PageBar from '../../components/PageBar.jsx';
import Popup from '../../components/Popup.jsx';

const when = (d) => new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const STATE = (t) => (t.state === 'waiting' ? 'Not started' : t.state === 'running' ? 'Running now' : t.shared ? 'Results shared' : 'Results not shared yet');

function New({ d, onClose }) {
  const navigate = useNavigate();
  const ready = d.quizzes.filter((q) => q.questions);
  const [quiz, setQuiz] = useState(ready[0]?.id);
  const [cls, setCls] = useState(() => { const last = localStorage.getItem('nl-quiz-class'); return d.classes.some((c) => c.name === last) ? last : d.classes[0]?.name || ''; });
  const [minutes, setMinutes] = useState(20);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const open = async () => {
    setBusy(true);
    try {
      const t = await api('/teacher/tests', { method: 'POST', body: { quiz, class_name: cls, minutes } });
      localStorage.setItem('nl-quiz-class', cls);
      navigate(`/tests/${t.id}`);
    } catch (e) { setError(e.message); setBusy(false); }
  };
  return (
    <Popup title="New test" onClose={onClose} ok="Cancel" actions={<button type="button" className="btn primary" disabled={busy || !quiz || !cls} onClick={open}>Open the test</button>}>
      <div className="stack">
        {ready.length ? <label>Questions<select value={quiz} onChange={(e) => setQuiz(Number(e.target.value))}>{ready.map((q) => <option key={q.id} value={q.id}>{q.title} ({count(q.questions, 'question')})</option>)}</select></label>
          : <p>A test uses the questions of a quiz. <Link to="/quiz/edit/new">Write a quiz</Link> first, or <Link to="/quiz?tab=ready">copy a ready one</Link>.</p>}
        {d.classes.length ? <label>Class<select value={cls} onChange={(e) => setCls(e.target.value)}>{d.classes.map((c) => <option key={c.name} value={c.name}>{c.name} ({count(c.students, 'student')})</option>)}</select></label> : <p className="error">You have no class yet.</p>}
        <label>Time<select value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>{d.minutes.map((m) => <option key={m} value={m}>{m} minutes</option>)}</select></label>
        <p className="muted small">The clock does not start yet. First your students come in, then you press Start.</p>
        {error && <p className="error" role="alert">{error}</p>}
      </div>
    </Popup>
  );
}

export default function ClassTests() {
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);
  useEffect(() => { api('/teacher/tests').then(setD).catch((e) => setError(e.message)); }, []);
  return (
    <div className="board">
      <PageBar title="Tests"><button type="button" className="btn primary" disabled={!d} onClick={() => setAdding(true)}>New test</button></PageBar>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="panel">
        {!d ? <p className="muted">Loading…</p> : d.tests.length === 0 ? (
          <div className="stack">
            <p><b>An official test for a class.</b> Everybody has the same questions and the same time.</p>
            <ul className="test-rules">
              <li>Each student has their own order of questions and answers, so looking at a neighbour does not help.</li>
              <li>The right answers are not on the students’ devices. Nobody sees a result before you share it.</li>
              <li>While the class writes, its students cannot send messages in the class chat.</li>
            </ul>
          </div>
        ) : (
          <div className="table-wrap"><table className="sk-results">
            <thead><tr><th scope="col">Test</th><th scope="col">Class</th><th scope="col">Date</th><th scope="col" className="num">Students</th><th scope="col">Now</th></tr></thead>
            <tbody>{d.tests.map((t) => <tr key={t.id} className="row-link"><th scope="row"><Link to={`/tests/${t.id}`}>{t.title}</Link></th><td>{t.class_name}</td><td>{when(t.starts_at || t.created_at)}</td><td className="num">{t.students}</td><td>{STATE(t)}</td></tr>)}</tbody>
          </table></div>
        )}
      </div>
      {adding && <New d={d} onClose={() => setAdding(false)} />}
    </div>
  );
}
