import { AnswerText } from '../../components/DrawingBoard.jsx';
import { useEffect, useState } from 'react';
import { dayTime } from '../../lib/catalog.js';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api.js';
import Icon from '../../components/Icon.jsx';
import { WhyChoice } from '../../components/AiNotes.jsx';
import { ScoreBadge } from '../../components/Meter.jsx';
import Avatar from '../../components/Avatar.jsx';
import { StatisticsBar } from './Statistics.jsx';

// Teacher: the AI's feedback on every answer it marked. Students get a mark, short notes
// and the mark scheme; the full feedback (misconceptions, what to address) comes here. New feedback stays bold until read.
export default function AiFeedback() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [onlyNew, setOnlyNew] = useState(false);
  const [student, setStudent] = useState('');
  const [busy, setBusy] = useState(false);
  const [why, setWhy] = useState(null); // the answer whose reasons are open

  const load = () => api(`/teacher/feedback?limit=150${onlyNew ? '&unseen=1' : ''}`)
    .then((d) => { setData(d); setError(''); window.dispatchEvent(new Event('nl-feedback')); })
    .catch((e) => setError(e.message));
  useEffect(() => { load(); }, [onlyNew]); // eslint-disable-line react-hooks/exhaustive-deps

  const markSeen = async (body) => {
    setBusy(true);
    try {
      await api('/teacher/feedback/seen', { method: 'POST', body });
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const list = (data?.feedback || []).filter((f) => !student || String(f.student_id) === student);
  const students = [...new Map((data?.feedback || []).map((f) => [f.student_id, f.student_name])).entries()]
    .sort((a, b) => a[1].localeCompare(b[1]));

  return (
    <div className="stack-lg ai-feedback">
      <StatisticsBar on="feedback" />
      <div className="row spread">
          <p className="muted">What the AI marker noticed in your students' answers. The first try is the student's score and cannot be changed. Later tries are practice: the student has seen the answer by then.</p>
        {data?.unseen > 0 && (
          <button type="button" className="btn" disabled={busy} onClick={() => markSeen({ all: true })}>
            <Icon name="check" size={16} /> Mark all {data.unseen} as read
          </button>
        )}
      </div>

      {data?.choice?.answered > 0 && (
        <p className="card"><b>Multiple choice: {data.choice.correct} of {data.choice.answered} correct ({Math.round((100 * data.choice.correct) / data.choice.answered)}%) on the first try.</b> The mark always comes from the official answer key, not from the AI. The AI only explains the reason.</p>
      )}

      <div className="row">
        <div className="seg" role="group" aria-label="Show">
          <button type="button" className={onlyNew ? '' : 'on'} aria-pressed={!onlyNew} onClick={() => setOnlyNew(false)}>All</button>
          <button type="button" className={onlyNew ? 'on' : ''} aria-pressed={onlyNew} onClick={() => setOnlyNew(true)}>Unread{data?.unseen ? ` (${data.unseen})` : ''}</button>
        </div>
        {students.length > 1 && (
          <label>
            <span className="visually-hidden">Student</span>
            <select value={student} onChange={(e) => setStudent(e.target.value)} style={{ width: 'auto' }}>
              <option value="">Every student</option>
              {students.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
          </label>
        )}
      </div>

      {error && <p className="error">{error}</p>}
      {!data && !error && <p className="muted">Loading…</p>}
      {data && list.length === 0 && (
        <section className="card empty">
          <p><b>{onlyNew ? 'No unread feedback.' : 'No AI feedback yet.'}</b></p>
          <p className="muted">When a student submits an answer, the AI's notes on the answer appear here.</p>
        </section>
      )}

      <ul className="plain feedback-list">
        {list.map((f) => (
          <li key={f.id} className={`card feedback-item${f.feedback_seen_at || !f.ai_feedback ? '' : ' unread'}`}>
            <header className="row spread">
              <span className="row">
                <Avatar name={f.student_name} size="sm" />
                <span>
                  <Link to={`/teacher/student/${f.student_id}`}><b>{f.student_name}</b></Link>
                  <span className="muted small">{f.class_name ? ` · Class ${f.class_name}` : ''} · {dayTime(f.created_at)}</span>
                </span>
              </span>
              <span className="row">{f.try_no > 1 && <span className="muted small">Try {f.try_no}, does not count</span>}<ScoreBadge awarded={f.awarded} marks={f.marks} /></span>
            </header>
            <p className="small muted feedback-q">
              <Link to={f.question_id.startsWith('up-') ? `/teacher/uploads/${f.question_id.split('-')[1]}` : `/question/${f.question_id}`}>{f.paper_label} · {f.exam_label} · Q{f.label}</Link> · {f.subtopic}
              {f.assignment_id && <> · <Link to={`/teacher/assignments/${f.assignment_id}`}>assignment</Link></>}
            </p>
            {f.right_letter ? (
              <>
                <p className="feedback-text">{f.awarded >= f.marks ? <>Chose {f.right_letter}. <b>Correct.</b></> : <>Chose {f.answer.trim() || 'nothing'}. The correct answer is <b>{f.right_letter}</b>.</>}</p>
                {why === f.id ? <WhyChoice id={f.question_id} letter={f.answer.trim()} right={f.right_letter} /> : <div><button type="button" className="btn sm" onClick={() => setWhy(f.id)}>Why is {f.right_letter} correct?</button></div>}
              </>
            ) : <p className="feedback-text">{f.ai_feedback}</p>}
            {!f.right_letter && <details>
              <summary className="small">Student's answer</summary>
              <AnswerText answer={f.answer} />
            </details>}
            {f.ai_feedback && !f.feedback_seen_at && (
              <button type="button" className="btn small-btn" disabled={busy} onClick={() => markSeen({ ids: [f.id] })}>Mark as read</button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
