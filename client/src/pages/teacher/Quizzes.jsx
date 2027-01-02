import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { count } from '../../lib/arena.js';
import Icon from '../../components/Icon.jsx';
import PageBar from '../../components/PageBar.jsx';
import Popup from '../../components/Popup.jsx';
import { askYes } from '../../components/Ask.jsx';

const when = (d) => new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

// Before a game: with which class, and how.
function Start({ quiz, classes, onClose }) {
  const navigate = useNavigate();
  const [cls, setCls] = useState(() => { const last = localStorage.getItem('nl-quiz-class'); return classes.some((c) => c.name === last) ? last : classes[0]?.name || ''; });
  const [speed, setSpeed] = useState(true);
  const [mix, setMix] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const start = async () => {
    setBusy(true);
    try {
      const d = await api('/teacher/quizzes/games', { method: 'POST', body: { quiz: quiz.id, class_name: cls, speed, mix } });
      localStorage.setItem('nl-quiz-class', cls);
      navigate(`/quiz/play/${d.id}`);
    } catch (e) { setError(e.message); setBusy(false); }
  };
  return (
    <Popup title={`Play “${quiz.title}”`} onClose={onClose} ok="Cancel" actions={<button type="button" className="btn primary" disabled={busy || !cls} onClick={start}>Open the quiz</button>}>
      <div className="stack">
        {classes.length ? <label>Class<select value={cls} onChange={(e) => setCls(e.target.value)}>{classes.map((c) => <option key={c.name} value={c.name}>{c.name} ({count(c.students, 'student')})</option>)}</select></label> : <p className="error">You have no class yet.</p>}
        <label className="check-row"><input type="checkbox" checked={speed} onChange={(e) => setSpeed(e.target.checked)} /> Faster right answers give more points</label>
        <label className="check-row"><input type="checkbox" checked={mix} onChange={(e) => setMix(e.target.checked)} /> Put the questions in a new order</label>
        <p className="muted small">The answers of each question are always mixed. Your students see “Join” on their own screen: no code is needed.</p>
        {error && <p className="error" role="alert">{error}</p>}
      </div>
    </Popup>
  );
}

// The quizzes of a teacher: their own, ready ones to copy, and the results.
const TABS = [['mine', 'My quizzes'], ['ready', 'Ready quizzes'], ['results', 'Results']];
export default function Quizzes() {
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  const [play, setPlay] = useState(null);
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const tab = TABS.some(([k]) => k === params.get('tab')) ? params.get('tab') : 'mine';
  const load = () => api('/teacher/quizzes').then(setD).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);
  const run = async (fn) => { setError(''); try { await fn(); } catch (e) { setError(e.message); } };
  const copy = (key) => run(async () => { const q = await api('/teacher/quizzes', { method: 'POST', body: { starter: key } }); navigate(`/quiz/edit/${q.id}`); });
  const remove = async (q) => (await askYes(`Delete “${q.title}”? The results of games you played stay.`)) && run(async () => { await api(`/teacher/quizzes/${q.id}`, { method: 'DELETE' }); load(); });
  const open = d?.games.find((g) => g.state !== 'over');
  return (
    <div className="board">
      <PageBar title="Live quiz" label="Live quiz" tabs={TABS.map(([k, label]) => ({ to: k === 'mine' ? '/quiz' : `/quiz?tab=${k}`, label, on: k === tab }))}>
        <Link to="/quiz/edit/new" className="btn primary">New quiz</Link>
      </PageBar>
      {error && <p className="error" role="alert">{error}</p>}
      {open && <p className="notice">“{open.title}” is open with class {open.class_name}. <Link to={`/quiz/play/${open.id}`}>Go back to it</Link></p>}
      <div className="panel">
        {!d ? <p className="muted">Loading…</p> : tab === 'mine' ? (d.quizzes.length === 0
          ? <p>You have no quiz yet. <Link to="/quiz?tab=ready">Copy a ready one</Link> and change it, or <Link to="/quiz/edit/new">write your own</Link>.</p>
          : <ul className="plain quiz-list">{d.quizzes.map((q) => (
            <li key={q.id}>
              <span className="grow"><Link to={`/quiz/edit/${q.id}`}>{q.title}</Link><small className="muted">{count(q.questions, 'question')}</small></span>
              <button type="button" className="icon-btn" aria-label={`Delete ${q.title}`} onClick={() => remove(q)}><Icon name="trash" size={18} /></button>
              <button type="button" className="btn primary" disabled={!q.questions} onClick={() => setPlay(q)}>Play</button>
            </li>))}</ul>)
          : tab === 'ready' ? (
            <>
              <p className="muted">Short Computer Science quizzes to begin with. You get your own copy, so you can change every question.</p>
              <ul className="plain quiz-list">{d.starters.map((s) => (
                <li key={s.key}><span className="grow"><b>{s.title}</b><small className="muted">{count(s.questions, 'question')}</small></span><button type="button" className="btn" onClick={() => copy(s.key)}>Copy and open</button></li>))}</ul>
            </>
          ) : d.games.filter((g) => g.state === 'over').length === 0 ? <p className="muted">After a quiz, its results stay here.</p> : (
            <div className="table-wrap"><table className="sk-results">
              <thead><tr><th scope="col">Quiz</th><th scope="col">Class</th><th scope="col">Played</th><th scope="col" className="num">Students</th><th scope="col" className="num">Right answers</th></tr></thead>
              <tbody>{d.games.filter((g) => g.state === 'over').map((g) => (
                <tr key={g.id} className="row-link"><th scope="row"><Link to={`/quiz/play/${g.id}`}>{g.title}</Link></th><td>{g.class_name}</td><td>{when(g.created_at)}</td><td className="num">{g.players}</td><td className="num">{g.percent}%</td></tr>))}</tbody>
            </table></div>
          )}
      </div>
      {play && <Start quiz={play} classes={d.classes} onClose={() => setPlay(null)} />}
    </div>
  );
}
