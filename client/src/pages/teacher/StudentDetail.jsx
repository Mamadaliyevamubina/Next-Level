import { AnswerText } from '../../components/DrawingBoard.jsx';
import { useEffect, useState } from 'react';
import { day, dayTime } from '../../lib/catalog.js';
import { Link, useLocation, useParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import Icon from '../../components/Icon.jsx';
import Meter, { ScoreBadge } from '../../components/Meter.jsx';
import Avatar from '../../components/Avatar.jsx';
import ActivitySquares from '../../components/ActivitySquares.jsx';
import { isAdmin, useAuth } from '../../lib/auth.jsx';
import { AssignmentScores } from './Statistics.jsx';
import { Stat, timeAgo } from './Teacher.jsx';

export default function StudentDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  // The menu in the list of students opens this page at the assignments.
  const { hash } = useLocation();
  const ready = Boolean(data);
  useEffect(() => { if (ready && hash) document.getElementById(hash.slice(1))?.scrollIntoView(); }, [ready, hash]);

  const load = () => api(`/teacher/students/${id}`).then(setData).catch((e) => setError(e.message));
  useEffect(() => { load(); }, [id]);

  const setStatus = async (status) => {
    await api(`/teacher/students/${id}/status`, { method: 'POST', body: { status } });
    load();
  };

  if (error) return <p className="error">{error}</p>;
  if (!data) return <p className="muted">Loading…</p>;

  const { student: s, totals: t, papers, chapters, weakest, recent, streak, activity, assignments = [] } = data;

  return (
    <div className="stack-lg">
      <nav className="crumbs small"><Link to="/teacher">My students</Link> › {s.name}</nav>

      <section className="card account-head">
        <Avatar id={s.id} name={s.name} size="xl" />
        <div className="grow">
          <h1>{s.name}</h1>
          <p className="muted">@{s.username} · Class {s.class_name || '—'} · {s.subject_name || 'No subject'} · Teacher {s.teacher_name || '—'}</p>
          <p className="muted small">
            Joined {day(s.created_at)} · last seen {timeAgo(s.last_seen_at)}{s.email ? ` · ${s.email}` : ''}
          </p>
        </div>
        <div className="row">
          {s.status === 'approved' && <Link to={`/profile/${s.id}`} className="btn sm">Profile</Link>}
          <span className={`status-pill ${s.status}`}>{s.status}</span>
          {s.status !== 'approved' && <button type="button" className="btn primary sm" onClick={() => setStatus('approved')}>Approve</button>}
          {s.status !== 'rejected' && <button type="button" className="btn sm" onClick={() => setStatus('rejected')}>Block</button>}
        </div>
      </section>

      <div className="stats">
        <Stat icon="book" value={`${t.answered}`} label={`of ${t.questions} questions answered`} />
        <Stat icon="chart" value={t.available ? `${Math.round((t.earned / t.available) * 100)}%` : '—'} label={`${t.earned} / ${t.available} marks`} />
        <Stat icon="check" value={t.full_marks} label="questions with full marks" />
        <Stat icon="flame" value={`${streak} day${streak === 1 ? '' : 's'}`} label={`streak · ${t.attempts} tries in total`} />
      </div>

      <section className="card">
        <h2>Activity</h2>
        <ActivitySquares activity={activity} />
      </section>

      <section className="card" id="assignments">
        <h2>Assignments</h2>
        <AssignmentScores student={s} list={assignments} linked={(a) => isAdmin(user) || a.teacher_id === user.id} reload={load} />
      </section>

      <div className="grid two">
        <section className="card">
          <h2>By paper</h2>
          <ul className="plain">
            {papers.map((p) => (
              <li key={p.paper}>
                <Meter earned={p.earned} available={p.available} label={`${p.label} · ${p.title}`} />
                <span className="muted small">{p.answered} / {p.questions} answered</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="card">
          <h2>Weakest topics</h2>
          {weakest.length === 0 ? <p className="muted">No lost marks yet.</p> : (
            <ul className="plain">
              {weakest.map((w) => (
                <li key={`${w.paper}-${w.subtopic}`}>
                  <Meter earned={w.earned} available={w.available} label={`${w.paper_label} · ${w.subtopic}`} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card">
        <h2>By chapter</h2>
        <div className="chapter-grid">
          {chapters.map((c) => (
            <div key={`${c.paper}-${c.number}`} className="chapter-cell">
              <Meter earned={c.earned} available={c.available} label={`${c.paper_label} · ${c.number}. ${c.name}`} />
              <span className="muted small">{c.answered} / {c.questions} answered</span>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>Recent answers</h2>
        {recent.length === 0 ? <p className="muted">This student has not answered anything yet.</p> : (
          <ul className="plain">
            {recent.map((r) => (
              <li key={r.id}>
                <details className="answer-row">
                  <summary>
                    <span className="grow">
                      <b>{r.paper_label} · {r.exam_label} · Q{r.label}</b>
                      <span className="muted small"> · {r.subtopic} · {dayTime(r.created_at)}</span>
                    </span>
                    {r.try_no > 1 && <span className="muted small">Try {r.try_no}, does not count</span>}
                    <ScoreBadge awarded={r.awarded} marks={r.marks} />
                  </summary>
                  <AnswerText answer={r.answer} />
                  {r.ai_feedback && <p className="ai-note"><b>AI feedback</b>{r.ai_feedback}</p>}
                  <Link to={r.question_id.startsWith('up-') ? `/teacher/uploads/${r.question_id.split('-')[1]}` : `/question/${r.question_id}`} className="small"><Icon name="arrow" size={14} /> Open the question</Link>
                </details>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
