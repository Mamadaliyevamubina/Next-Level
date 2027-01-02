import { AnswerText } from '../../components/DrawingBoard.jsx';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { ExaminerNote } from '../../components/ExaminerReport.jsx';
import Icon from '../../components/Icon.jsx';
import Markdown from '../../components/Markdown.jsx';
import ReopenButton from '../../components/ReopenButton.jsx';
import { MarksTag, isPageNotice, isSchemeHeading, withoutNotices } from '../../components/Marks.jsx';
import { CODE_TYPES, QuestionContext, ModelAnswer, QuestionPart } from '../study/Question.jsx';
import { formatDate } from '../student/MyAssignments.jsx';
import { OverallComment } from './MockMarking.jsx';

const isWaiting = (q) => q.marked_by === 'waiting';
const MARKED_BY = { ai: 'the AI', auto: 'the answer key', self: 'the student' };

// Teacher: check one student's homework. Every answer opens with the mark it has now; the teacher agrees or changes it
// and can write a comment. The student sees both straight away.
export default function HomeworkCheck() {
  const { id, studentId } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState('');
  const path = `/teacher/assignments/${id}/students/${studentId}`;

  const load = () => api(`${path}/check`).then(setData).catch((e) => setError(e.message));
  useEffect(() => { setData(null); setError(''); setDone(''); load(); }, [path]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!data) return error ? <p className="error">{error}</p> : <p className="muted">Loading…</p>;
  const { assignment: a, student, questions } = data;
  const answered = questions.filter((q) => q.attempt_id);
  const checked = answered.filter((q) => q.checked_at).length;
  const waiting = answered.filter(isWaiting).length;
  const agree = answered.length - checked - waiting; // answers with a mark that the teacher has not seen yet
  const total = questions.reduce((t, q) => t + q.marks, 0);
  const earned = answered.reduce((t, q) => t + q.awarded, 0);

  const agreeAll = async () => {
    setBusy(true);
    setError('');
    try {
      await api(`${path}/check-all`, { method: 'POST' });
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stack-lg mock-marking">
      <nav className="crumbs small">
        <Link to="/teacher/assignments">Assignments</Link> <span aria-hidden="true">›</span>
        <Link to={`/teacher/assignments/${a.id}`}>{a.title}</Link> <span aria-hidden="true">›</span> <span>{student.name}</span>
      </nav>

      <section className="card hero-card mark-head">
        <div className="grow">
          <h1>{student.name}</h1>
          <p className="muted">
            {student.class_name ? `Class ${student.class_name} · ` : ''}{a.title}
            {student.submitted_at ? ` · handed in ${formatDate(student.submitted_at)}` : ' · not handed in yet'}
          </p>
          {student.submitted_at && <ReopenButton a={a} student={student} onDone={async (words) => { await load(); setDone(words); }} />}
        </div>
        <div className="mark-total" aria-live="polite">
          <b>{earned}</b><span>/ {total}</span>
          <small>{checked} of {answered.length} answers checked</small>
        </div>
      </section>

      {student.disqualified_at && <p className="notice">Stopped on {formatDate(student.disqualified_at)}. You can still mark the answers, or reopen the homework above.</p>}
      {done && <p className="ok-text" role="status">{done}</p>}
      {!student.submitted_at && <p className="notice">{student.name} has not handed this in yet. You can already check the answers below.</p>}
      {error && <p className="error" role="alert">{error}</p>}

      {waiting > 0 && <p className="notice"><b>{waiting} answer{waiting === 1 ? ' has' : 's have'} no mark yet.</b> Drawings are on the student’s paper: mark them below. The AI tries the others again every few minutes, or you can mark them now.</p>}

      {agree > 0 && (
        <div className="row">
          <button type="button" className="btn" onClick={agreeAll} disabled={busy}>
            {busy ? 'Saving…' : `Agree with the marks I have not checked (${agree})`}
          </button>
          <span className="muted small">The student sees your marks and comments as soon as you save them.</span>
        </div>
      )}

      <ol className="plain mark-list">
        {questions.map((q, i) => (
          <li key={q.id}>
            <CheckQuestion n={i + 1} q={q} onSave={(body) => api(`${path}/check/${q.id}`, { method: 'PUT', body }).then(load)} />
          </li>
        ))}
      </ol>

      <OverallComment initial={student.teacher_comment} onSave={(comment) => api(`${path}/comment`, { method: 'PUT', body: { comment } })}
        placeholder="What went well and what to work on next. The student sees this on their homework." />

      <div className="row">
        <Link to={`/teacher/assignments/${a.id}`} className="btn primary"><Icon name="arrow" size={16} /> Back to the assignment</Link>
      </div>
    </div>
  );
}

function CheckQuestion({ n, q, onSave }) {
  const [mark, setMark] = useState(q.awarded ?? 0);
  const [ticked, setTicked] = useState(q.ticked || []);
  const [comment, setComment] = useState(q.teacher_comment || '');
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const change = (fn) => { fn(); setTouched(true); };
  const toggle = (i) => change(() => {
    const next = ticked.includes(i) ? ticked.filter((t) => t !== i) : [...ticked, i];
    setTicked(next);
    setMark(Math.min(next.length, q.marks));
  });
  const step = (d) => change(() => setMark(Math.max(0, Math.min(q.marks, mark + d))));

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      await onSave({ mark, ticked, comment });
      setTouched(false);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const done = Boolean(q.checked_at) && !touched;
  const by = q.checked_at ? q.first_marked_by : q.marked_by;
  const before = q.checked_at ? q.first_mark : q.awarded;

  return (
    <article className={`card mark-q ${done ? 'is-marked' : ''}`}>
      <header className="row spread">
        <h2>Question {n} <span className="muted small">· {q.exam_label} · Q{q.label}</span></h2>
        <span className={`badge ${done ? 'ok' : ''}`}>{!q.attempt_id ? 'No answer' : touched ? 'Not saved' : done ? 'Checked' : isWaiting(q) ? 'No mark yet' : 'Not checked'}</span>
      </header>

      <details className="mark-prompt">
        <summary>Show the question</summary>
        <QuestionContext q={q} />
        <QuestionPart q={q} />
        <MarksTag marks={q.marks} />
      </details>

      {!q.attempt_id ? <p className="muted">The student has not answered this question.</p> : (
        <>
          <div className="mark-cols">
            <section>
              <h3>Student’s answer</h3>
              {q.answer?.trim() ? <AnswerText answer={q.answer} mono={CODE_TYPES.has(q.answer_type)} /> : <p className="muted">No answer written.</p>}
              {MARKED_BY[by] && <p className="muted small">Marked {before} / {q.marks} by {MARKED_BY[by]}.</p>}
              {q.ai_feedback && <p className="ai-note"><b>AI feedback</b>{q.ai_feedback}</p>}
            </section>
            <section>
              <h3>Mark scheme</h3>
              {q.max_note && <p className="muted small">{q.max_note}.</p>}
              <ul className="plain criteria">
                {q.criteria.map((c, i) => isPageNotice(c) ? null : isSchemeHeading(c)
                  ? <li key={i} className="muted small">{c.point}</li>
                  : (
                    <li key={i}>
                      <label className={ticked.includes(i) ? 'checked' : ''}>
                        <input type="checkbox" checked={ticked.includes(i)} onChange={() => toggle(i)} />
                        <span>{withoutNotices(c.point)}</span>
                      </label>
                    </li>
                  ))}
              </ul>
              <ModelAnswer item={q} code={CODE_TYPES.has(q.answer_type)} />
              <ExaminerNote text={q.examiner_note} />
            </section>
          </div>

          <div className="mark-foot">
            <div className="score row" role="group" aria-label={`Mark for question ${n}`}>
              <span>Mark</span>
              <button type="button" onClick={() => step(-1)} disabled={mark <= 0} aria-label="One mark less">−</button>
              <b>{mark} / {q.marks}</b>
              <button type="button" onClick={() => step(1)} disabled={mark >= q.marks} aria-label="One mark more">+</button>
            </div>
            <label className="grow">
              <span className="visually-hidden">Comment for the student on question {n}</span>
              <input value={comment} maxLength={2000} onChange={(e) => change(() => setComment(e.target.value))} placeholder="Comment for the student (optional)" />
            </label>
            <button type="button" className={`btn ${done ? '' : 'primary'}`} onClick={save} disabled={saving || done}>
              {saving ? 'Saving…' : done ? 'Saved' : touched || isWaiting(q) ? 'Save mark' : 'Agree'}
            </button>
          </div>
          {error && <p className="error small" role="alert">{error}</p>}
        </>
      )}
    </article>
  );
}
