import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { LETTERS, TIMES, readPasted } from '../../lib/quiz.js';
import Icon from '../../components/Icon.jsx';
import PageBar from '../../components/PageBar.jsx';
import { askYes } from '../../components/Ask.jsx';

const EMPTY = { text: '', options: ['', '', '', ''], right: 0, seconds: 20, why: '' };
const fourLines = (q) => ({ ...q, options: [...q.options, '', '', '', ''].slice(0, 4) });

// Empty answer lines are left out when saving; the right answer stays the right one.
function tidy(q, i) {
  const kept = q.options.map((o, n) => ({ o: o.trim(), n })).filter((x) => x.o);
  const right = kept.findIndex((x) => x.n === q.right);
  if (right < 0) throw new Error(`Question ${i + 1}: the answer you marked as right is empty.`);
  return { ...q, options: kept.map((x) => x.o), right };
}

function Question({ q, n, last, onChange, onMove, onRemove }) {
  const set = (more) => onChange({ ...q, ...more });
  return (
    <fieldset className="panel quiz-q">
      <legend className="sr-only">Question {n + 1}</legend>
      <div className="row spread">
        <b>Question {n + 1}</b>
        <span className="row">
          <label className="inline-field"><span className="sr-only">Time</span><select value={q.seconds} onChange={(e) => set({ seconds: Number(e.target.value) })}>{TIMES.map((t) => <option key={t} value={t}>{t} seconds</option>)}</select></label>
          <button type="button" className="icon-btn up" aria-label="Move up" disabled={n === 0} onClick={() => onMove(-1)}><Icon name="chevron" size={18} /></button>
          <button type="button" className="icon-btn" aria-label="Move down" disabled={last} onClick={() => onMove(1)}><Icon name="chevron" size={18} /></button>
          <button type="button" className="icon-btn" aria-label={`Delete question ${n + 1}`} onClick={onRemove}><Icon name="trash" size={18} /></button>
        </span>
      </div>
      <textarea aria-label={`Question ${n + 1}`} rows={Math.min(6, Math.max(2, q.text.split('\n').length))} maxLength={300} placeholder="Write the question" value={q.text} onChange={(e) => set({ text: e.target.value })} />
      <div className="quiz-options">
        {q.options.map((o, i) => (
          <div key={i} className={q.right === i ? 'right' : ''}>
            <input type="radio" name={`right-${q.id}`} aria-label={`Answer ${LETTERS[i]} is right`} checked={q.right === i} onChange={() => set({ right: i })} />
            <input aria-label={`Answer ${LETTERS[i]}`} maxLength={120} placeholder={i < 2 ? `Answer ${LETTERS[i]}` : `Answer ${LETTERS[i]} (optional)`} value={o} onChange={(e) => set({ options: q.options.map((x, k) => (k === i ? e.target.value : x)) })} />
          </div>
        ))}
      </div>
      <input aria-label="Why" maxLength={300} placeholder="Why is it right? Shown after the question (optional)" value={q.why || ''} onChange={(e) => set({ why: e.target.value })} />
    </fieldset>
  );
}

// Writing a quiz. Mark the right answer with the round button in front of it.
export default function QuizEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const ids = useRef(0);
  const own = (q) => ({ ...fourLines(q), id: (ids.current += 1) });
  const [quiz, setQuiz] = useState(() => (id === 'new' ? { title: '', questions: [own(EMPTY)] } : null));
  const [dirty, setDirty] = useState(false);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [paste, setPaste] = useState(null);
  useEffect(() => {
    if (id === 'new') return;
    api(`/teacher/quizzes/${id}`).then((d) => setQuiz({ title: d.quiz.title, questions: d.quiz.questions.map(own) })).catch((e) => setError(e.message));
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  if (!quiz) return error ? <p className="error">{error}</p> : <p className="muted">Loading…</p>;

  const change = (more) => { setQuiz({ ...quiz, ...more }); setDirty(true); setNote(''); };
  const list = quiz.questions;
  const move = (i, by) => { const next = [...list]; [next[i], next[i + by]] = [next[i + by], next[i]]; change({ questions: next }); };
  const save = async () => {
    setError('');
    try {
      const body = { title: quiz.title, questions: list.map(tidy) };
      if (id === 'new') { const d = await api('/teacher/quizzes', { method: 'POST', body }); setDirty(false); navigate(`/quiz/edit/${d.id}`, { replace: true }); } else await api(`/teacher/quizzes/${id}`, { method: 'PUT', body });
      setDirty(false);
      setNote('Saved.');
    } catch (e) { setError(e.message); }
  };
  const add = () => {
    const r = readPasted(paste);
    if (r.error) { setError(r.error); return; }
    setError('');
    const used = list.filter((q) => q.text.trim() || q.options.some((o) => o.trim())); // an untouched first question is not kept
    change({ questions: [...used, ...r.questions.map(own)] });
    setPaste(null);
  };
  const leave = async (e) => {
    if (!dirty) return;
    e.preventDefault(); // the answer comes later, so the link waits
    const to = e.currentTarget.getAttribute('href');
    if (await askYes('Leave without saving? Your changes are lost.')) navigate(to);
  };
  return (
    <div className="board quiz-edit">
      <PageBar title={id === 'new' ? 'New quiz' : 'Edit quiz'}>
        <Link to="/quiz" onClick={leave}>All quizzes</Link>
        <button type="button" className="btn primary" onClick={save}>{dirty || id === 'new' ? 'Save' : 'Saved'}</button>
      </PageBar>
      <div className="panel"><label>Name of the quiz<input maxLength={100} placeholder="e.g. Grade 5: loops" value={quiz.title} onChange={(e) => change({ title: e.target.value })} /></label></div>
      <p className="muted small">Mark the right answer with the round button. In the game the answers stand in a new order every time.</p>
      {list.map((q, i) => <Question key={q.id} q={q} n={i} last={i === list.length - 1} onChange={(x) => change({ questions: list.map((y) => (y.id === q.id ? x : y)) })} onMove={(by) => move(i, by)} onRemove={() => change({ questions: list.filter((y) => y.id !== q.id) })} />)}
      <div className="quiz-save">
        <button type="button" className="btn" disabled={list.length >= 50} onClick={() => change({ questions: [...list, own(EMPTY)] })}>Add a question</button>
        <button type="button" className="btn" onClick={() => setPaste(paste === null ? '' : null)}>Paste many questions</button>
        {error && <p className="error" role="alert">{error}</p>}{note && <p className="ok-text" role="status">{note}</p>}
        <button type="button" className="btn primary" onClick={save}>Save</button>
      </div>
      {paste !== null && (
        <div className="panel stack">
          <p>Write each question on one line and its answers under it. Put a star in front of the right answer, and leave an empty line before the next question.</p>
          <textarea rows={9} aria-label="Questions" autoFocus value={paste} onChange={(e) => setPaste(e.target.value)} placeholder={'Which device prints on paper?\n*Printer\nMouse\nScanner\n\nHow many bits are in a byte?\n4\n*8\n16'} />
          <div><button type="button" className="btn primary" onClick={add}>Add these questions</button></div>
        </div>
      )}
    </div>
  );
}
