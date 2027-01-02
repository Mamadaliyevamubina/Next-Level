import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { isAdmin, useAuth } from '../../lib/auth.jsx';
import { StartCodeBox } from '../../components/StartCodes.jsx';
import Icon from '../../components/Icon.jsx';
import Meter from '../../components/Meter.jsx';
import Avatar from '../../components/Avatar.jsx';
import ClassesManager from '../../components/ClassesManager.jsx';
import StudentForm from '../../components/StudentForm.jsx';
import { askYes, askText } from '../../components/Ask.jsx';

const pct = (e, a) => (a ? Math.round((e / a) * 100) : null);

export function timeAgo(date) {
  if (!date) return 'never';
  const mins = Math.round((Date.now() - new Date(date).getTime()) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? 'yesterday' : `${days} days ago`;
}

export default function Teacher() {
  const { user } = useAuth();
  const [students, setStudents] = useState(null);
  const [paperCols, setPaperCols] = useState([]);
  const [overview, setOverview] = useState(null);
  const [error, setError] = useState('');
  const [params] = useSearchParams();
  const [search, setSearch] = useState('');
  // ?class=12A and ?status=pending come from the class cards on the teacher's main page.
  const [klass, setKlass] = useState(params.get('class') || '');
  const [status, setStatus] = useState(['approved', 'pending', 'rejected'].includes(params.get('status')) ? params.get('status') : 'approved');
  // The paper columns show one subject at a time, so the table stays readable.
  const [subject, setSubject] = useState('');
  const [options, setOptions] = useState({ subjects: [], teachers: [], classes: [] });
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(null);
  const [notice, setNotice] = useState('');
  const [start, setStart] = useState(null); // a start code to hand over
  const [actionError, setActionError] = useState('');
  const mine = user.teaches.map((t) => t.id);

  const load = () => Promise.all([api('/teacher/students'), api('/teacher/overview'), api('/auth/options')])
    .then(([s, o, opts]) => { setStudents(s.students); setPaperCols(s.papers); setOverview(o); setOptions(opts); })
    .catch((e) => setError(e.message));

  useEffect(() => { load(); }, []);

  // Runs a change, then reloads. Errors show above the student list, so the page stays usable.
  const run = async (fn) => {
    setActionError('');
    setNotice('');
    try {
      await fn();
      await load();
    } catch (e) {
      setActionError(e.message);
    }
  };
  const setStudentStatus = (s, next) => run(async () => {
    const d = await api(`/teacher/students/${s.id}/status`, { method: 'POST', body: { status: next } });
    if (next === 'approved' && d.student_id) setNotice(`${s.name} is approved. Student ID: ${d.student_id}.`);
  });
  const addStudent = (body) => run(async () => {
    const d = await api('/teacher/students', { method: 'POST', body });
    setAdding(false);
    setNotice(`Added ${d.student.name}.`);
    setStart({ name: d.student.name, student_id: d.student.student_id, code: d.start_code });
  });
  const saveStudent = (s, body) => run(async () => {
    const d = await api(`/teacher/students/${s.id}`, { method: 'PATCH', body });
    setEditing(null);
    setNotice(d.student ? `Saved ${s.name}.` : `${s.name} no longer takes any of your subjects.`);
  });
  const resetPin = async (s) => {
    if (!(await askYes(`Reset the PIN of ${s.name}? You get a start code to give them for the next login.`))) return;
    run(async () => {
      const d = await api(`/teacher/students/${s.id}/pin`, { method: 'DELETE' });
      setNotice(`The PIN of ${s.name} is reset.`);
      setStart({ name: s.name, student_id: s.student_id, code: d.start_code });
    });
  };
  const resetPassword = async (s) => {
    const password = await askText(`New password for ${s.name}`, { hint: 'At least 8 characters', min: 8, icon: 'lock' });
    if (password) run(async () => {
      await api(`/teacher/students/${s.id}/password`, { method: 'POST', body: { password } });
      setNotice(`New password for ${s.name}: ${password}`);
    });
  };

  const shown = useMemo(() => (students || []).filter((s) => (
    s.status === status
    && (!klass || s.class_name === klass || s.subjects?.some((x) => x.class_name === klass))
    && (!search || `${s.name} ${s.username} ${s.student_id || ''}`.toLowerCase().includes(search.toLowerCase()))
  )), [students, status, klass, search]);

  if (error) return <p className="error">{error}</p>;
  if (!students || !overview) return <p className="muted">Loading…</p>;

  const approved = students.filter((s) => s.status === 'approved');
  const pending = students.filter((s) => s.status === 'pending');
  const activeWeek = approved.filter((s) => s.week_attempts > 0).length;
  const earned = approved.reduce((t, s) => t + s.earned, 0);
  const available = approved.reduce((t, s) => t + s.available, 0);
  const classes = [...new Set(students.map((s) => s.class_name))].sort();
  const subjectNames = [...new Set(paperCols.map((p) => p.subject_name || 'Papers'))];
  const shownSubject = subjectNames.includes(subject) ? subject : subjectNames[0] || '';
  const cols = paperCols.filter((p) => (p.subject_name || 'Papers') === shownSubject);
  // "A Level Chemistry Paper 4" → "Paper 4": the subject is already chosen above the table.
  const colLabel = (p) => p.label.replace(/^.*?(Paper \d+)$/, '$1');
  // The paper this student scores lowest on (among papers with answers), within the chosen subject.
  const weakest = (s) => cols
    .map((p) => ({ p, row: s.papers.find((x) => x.paper === p.number) }))
    .filter(({ row }) => row && row.available > 0)
    .sort((a, b) => a.row.earned / a.row.available - b.row.earned / b.row.available)[0];
  const subjects = isAdmin(user) ? 'All subjects (administrator)' : (user.teaches.map((t) => t.name).join(', ') || 'No subject assigned yet');

  return (
    <div className="stack-lg">
      <section className="card hero-card">
        <div className="row spread">
          <div>
            <h1>My students</h1>
            <p className="muted">{subjects}</p>
          </div>
          {mine.length > 0 && !adding && <button type="button" className="btn primary" onClick={() => setAdding(true)}><Icon name="user" /> Add student</button>}
        </div>
      </section>

      {adding && (
        <section className="card">
          <h2>Add a student</h2>
          <p className="muted small">The student logs in with their full name and student ID, the start code you get here, then chooses a PIN.</p>
          <StudentForm options={options} mine={mine} onSave={addStudent} onCancel={() => setAdding(false)} />
        </section>
      )}
      {start?.code && <StartCodeBox start={start} onClose={() => setStart(null)} />}
      {notice && <p className="ok-text">{notice}</p>}
      {actionError && <p className="error">{actionError}</p>}

      <div className="stats">
        <Stat icon="users" value={approved.length} label="students in your classes" />
        <Stat icon="hourglass" value={pending.length} label="waiting for approval" tone={pending.length ? 'warn' : ''} />
        <Stat icon="flame" value={`${activeWeek} / ${approved.length}`} label="practised in the last 7 days" />
        <Stat icon="chart" value={pct(earned, available) === null ? '—' : `${pct(earned, available)}%`} label="average score on answered questions" />
      </div>

      {pending.length > 0 && (
        <section className="card">
          <h2><Icon name="hourglass" /> Waiting for approval</h2>
          <p className="muted small">These students asked for an account and chose you as their teacher. Approve the ones in your class: they get a student ID to log in with.</p>
          <ul className="plain">
            {pending.map((s) => (
              <li key={s.id} className="pending-row">
                <Avatar id={s.id} name={s.name} />
                <span className="grow">
                  <b>{s.name}</b> <span className="muted small">@{s.username}</span>
                  <br />
                  <span className="muted small">Class {s.class_name} · {s.subject_name} · signed up {timeAgo(s.created_at)}</span>
                </span>
                <button type="button" className="btn primary sm" onClick={() => setStudentStatus(s, 'approved')}><Icon name="check" /> Approve</button>
                <button type="button" className="btn sm" onClick={() => setStudentStatus(s, 'rejected')}><Icon name="x" /> Reject</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid two">
        <section className="card">
          <h2>Progress by class</h2>
          {overview.classes.length === 0 ? <p className="muted">No students yet.</p> : (
            <ul className="plain">
              {overview.classes.map((c) => (
                <li key={c.class_name}>
                  <button type="button" className="rail-item" onClick={() => { setKlass(c.class_name); setStatus('approved'); }}>
                    <Meter earned={c.earned} available={c.available} label={`${c.class_name || 'No class'} · ${c.students} student${c.students === 1 ? '' : 's'}${c.pending ? ` (${c.pending} pending)` : ''}`} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="card">
          <h2>Topics your students find hardest</h2>
          {overview.topics.length === 0 ? <p className="muted">Shows up once your students have answered some questions.</p> : (
            <ul className="plain">
              {overview.topics.map((t) => (
                <li key={`${t.paper}-${t.subtopic}`}>
                  <Meter earned={t.earned} available={t.available} label={`${t.paper_label} · ${t.subtopic}`} />
                  <span className="muted small">{t.students} student{t.students === 1 ? '' : 's'} answered</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card">
        <div className="toolbar">
          <h2 className="grow">Students</h2>
          <span className="search-box"><Icon name="search" /><input type="search" placeholder="Search name, ID or login" aria-label="Search students" value={search} onChange={(e) => setSearch(e.target.value)} /></span>
          <select value={klass} onChange={(e) => setKlass(e.target.value)} aria-label="Class">
            <option value="">All classes</option>
            {classes.map((c) => <option key={c} value={c}>{c || 'No class'}</option>)}
          </select>
          {subjectNames.length > 1 && (
            <select value={shownSubject} onChange={(e) => setSubject(e.target.value)} aria-label="Subject for the paper columns">
              {subjectNames.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          )}
          <div className="seg" role="group" aria-label="Account status">
            {[['approved', 'Active'], ['pending', 'Pending'], ['rejected', 'Blocked']].map(([v, l]) => (
              <button type="button" key={v} aria-pressed={status === v} className={status === v ? 'on' : ''} onClick={() => setStatus(v)}>{l}</button>
            ))}
          </div>
        </div>

        {shown.length === 0 ? <p className="muted">No students here.</p> : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Student</th><th>Class</th><th>Answered</th><th>Score</th>
                  {cols.map((p) => <th key={p.number} title={p.label} className="num">{colLabel(p)}</th>)}
                  <th>Weakest paper</th><th className="num">Last 7 days</th><th>Last active</th><th><span className="visually-hidden">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {shown.map((s) => (editing === s.id ? (
                  <tr key={s.id}><td colSpan={8 + cols.length}>
                    <StudentForm student={s} options={options} mine={mine} onSave={(body) => saveStudent(s, body)} onCancel={() => setEditing(null)} />
                  </td></tr>
                ) : (
                  <tr key={s.id} className="row-link">
                    <td>
                      <Link to={`/teacher/student/${s.id}`} className="who-cell">
                        <Avatar id={s.id} name={s.name} size="sm" />
                        <span><b>{s.name}</b><br /><span className="muted small">{s.student_id ? `ID ${s.student_id}` : `@${s.username}`}{isAdmin(user) && s.teacher_name ? ` · ${s.teacher_name}` : ''}</span></span>
                      </Link>
                    </td>
                    <td>{s.class_name}</td>
                    <td>{s.answered}</td>
                    <td className="score-cell"><Meter earned={s.earned} available={s.available} /></td>
                    {cols.map(({ number: p }) => {
                      const row = s.papers.find((x) => x.paper === p);
                      const v = row ? pct(row.earned, row.available) : null;
                      return <td key={p} className="num"><PctChip value={v} /></td>;
                    })}
                    <td>{(() => { const w = weakest(s); return w ? <span>{colLabel(w.p)} <span className="muted small">· {pct(w.row.earned, w.row.available)}%</span></span> : <span className="muted">—</span>; })()}</td>
                    <td className="num">{s.week_attempts}</td>
                    <td className="muted small">{timeAgo(s.last_attempt || s.last_seen_at)}</td>
                    <td><div className="row nowrap">
                      {s.status !== 'approved' && <button type="button" className="btn sm primary" onClick={() => setStudentStatus(s, 'approved')}>Approve</button>}
                      {/* The name already opens the student's page; the rarer actions sit in one menu. */}
                      <details className="row-menu" onToggle={placeMenu}>
                        <summary className="btn sm ghost" aria-label={`More for ${s.name}`}><Icon name="more" size={18} /></summary>
                        <div className="row-menu-panel">
                          <Link to={`/teacher/student/${s.id}#assignments`}><Icon name="list" size={16} /> Assignments and reopen</Link>
                          <button type="button" onClick={(e) => { e.target.closest('details').open = false; setEditing(s.id); }}><Icon name="settings" size={16} /> Edit details</button>
                          {!s.id_login && <button type="button" onClick={(e) => { e.target.closest('details').open = false; resetPassword(s); }}><Icon name="lock" size={16} /> New password</button>}
                          {s.id_login && s.has_pin && <button type="button" onClick={(e) => { e.target.closest('details').open = false; resetPin(s); }}><Icon name="lock" size={16} /> Reset PIN</button>}
                          {s.status === 'approved' && <button type="button" className="danger" onClick={(e) => { e.target.closest('details').open = false; setStudentStatus(s, 'rejected'); }}><Icon name="x" size={16} /> Block account</button>}
                        </div>
                      </details>
                    </div></td>
                  </tr>
                )))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ClassesManager admin={isAdmin(user)} teachers={options.teachers} onChange={load} />
    </div>
  );
}

// The table scrolls sideways, which would clip a dropdown; place the open menu on the page instead, under its button.
function placeMenu(e) {
  const d = e.currentTarget;
  if (!d.open) return;
  const r = d.querySelector('summary').getBoundingClientRect();
  const panel = d.querySelector('.row-menu-panel');
  panel.style.top = `${Math.min(r.bottom + 4, window.innerHeight - panel.offsetHeight - 8)}px`;
  panel.style.left = `${Math.max(8, r.right - panel.offsetWidth)}px`;
  const close = (ev) => { if (!d.contains(ev.target)) { d.open = false; cleanup(); } };
  const shut = () => { d.open = false; cleanup(); };
  function cleanup() { document.removeEventListener('pointerdown', close); window.removeEventListener('scroll', shut, true); }
  document.addEventListener('pointerdown', close);
  window.addEventListener('scroll', shut, true);
}

export function Stat({ icon, value, label, tone = '' }) {
  return (
    <div className={`stat ${tone}`}>
      <span className="icon-tile"><Icon name={icon} /></span>
      <div><b>{value}</b><span>{label}</span></div>
    </div>
  );
}

function PctChip({ value }) {
  if (value === null || value === undefined) return <span className="muted">—</span>;
  const tone = value >= 70 ? 'ok' : value >= 40 ? 'warn' : 'bad';
  return <span className={`badge ${tone}`}>{value}%</span>;
}
