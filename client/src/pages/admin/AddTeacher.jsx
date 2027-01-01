import { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import Icon from '../../components/Icon.jsx';
import { FirstLoginMessage } from './FirstLogins.jsx';

// Super admins: give whole classes a teacher for one more subject, for example Business for 9A and 9B.
// Every student of those classes takes the subject from then on. A new teacher gets a first-login link, shown once.
export default function AddTeacher({ options, onDone }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ subject_id: '', teacher_id: '', name: '', username: '' });
  const [picked, setPicked] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const set = (key) => (e) => setF({ ...f, [key]: e.target.value });

  // Each class once, whatever subjects it has now.
  const names = [...new Map((options.classes || []).map((c) => [c.name.toLowerCase(), c.name])).values()].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  const taken = (name) => (options.classes || []).some((c) => c.name.toLowerCase() === name.toLowerCase() && String(c.subject_id) === f.subject_id);
  const classes = picked.filter((n) => names.includes(n) && !taken(n));
  useEffect(() => setError(''), [f, picked]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const body = { subject_id: Number(f.subject_id), classes, ...(f.teacher_id ? { teacher_id: Number(f.teacher_id) } : { name: f.name, username: f.username }) };
      setResult(await api('/admin/roster/teacher', { method: 'POST', body }));
      onDone?.();
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  };

  if (result) {
    const { teacher } = result;
    return (
      <section className="card stack">
        <h2>{teacher.name} now teaches {result.subject}</h2>
        <p>Classes: {result.classes.join(', ')}. {result.students} students have the subject on their page.</p>
        {teacher.first_code && (
          <>
            <p>Send this message to the teacher. The link is shown only now; you can make a new one above at any time.</p>
            <FirstLoginMessage teacher={{ name: teacher.name, username: teacher.username, code: teacher.first_code, until: teacher.first_until }} />
          </>
        )}
        <div className="row"><button type="button" className="btn" onClick={() => { setResult(null); setOpen(false); setPicked([]); setF({ subject_id: '', teacher_id: '', name: '', username: '' }); }}>{teacher.first_code ? 'I have sent it' : 'Close'}</button></div>
      </section>
    );
  }

  return (
    <section className="card stack">
      <div className="toolbar">
        <h2 className="grow"><Icon name="users" /> Add a subject teacher to whole classes</h2>
        <button type="button" className="btn sm" onClick={() => setOpen(!open)}>{open ? 'Close' : 'Open'}</button>
      </div>
      {open && (
        <form className="stack" onSubmit={submit}>
          <p>Choose a subject, a teacher and the classes. Every student in those classes gets the subject. Nothing is deleted.</p>
          <div className="grid three">
            <label>Subject
              <select value={f.subject_id} onChange={set('subject_id')} required>
                <option value="">Choose</option>
                {options.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select></label>
            <label>Teacher
              <select value={f.teacher_id} onChange={set('teacher_id')}>
                <option value="">A new teacher</option>
                {options.teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select></label>
          </div>
          {!f.teacher_id && (
            <div className="grid three">
              <label>Full name<input value={f.name} onChange={set('name')} autoComplete="off" required /></label>
              <label>Login name<input value={f.username} onChange={set('username')} autoComplete="off" placeholder="business.teacher" required /></label>
            </div>
          )}
          <fieldset className="pick">
            <legend>Classes</legend>
            <div className="chips small-chips">
              {names.map((n) => (
                <button key={n} type="button" className="btn" aria-pressed={classes.includes(n)} disabled={taken(n)} title={taken(n) ? 'This class already has a teacher for this subject' : undefined}
                  onClick={() => setPicked(picked.includes(n) ? picked.filter((x) => x !== n) : [...picked, n])}>{n}</button>
              ))}
            </div>
            {names.length === 0 && <p className="muted">There are no classes yet.</p>}
          </fieldset>
          <div className="row"><button className="btn primary" disabled={busy || !classes.length || !f.subject_id}>{busy ? 'Adding…' : 'Add the teacher'}</button></div>
        </form>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );
}
