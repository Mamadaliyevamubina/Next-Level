import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import Icon from './Icon.jsx';
import { GRADES, levelForGrade, fitsGrade } from './SubjectPicker.jsx';
import { askYes } from './Ask.jsx';

// The school's class list: add, rename and remove classes. Teachers manage the classes they look after;
// admins manage every class and can say which teacher looks after it (teachers: from /api/auth/options).
// onChange runs after every change, so the page can reload anything that shows class names.
export default function ClassesManager({ admin = false, teachers = [], onChange = () => {} }) {
  const [classes, setClasses] = useState(null);
  const [editing, setEditing] = useState(null); // a class id, or 'new'
  const [error, setError] = useState('');
  const [options, setOptions] = useState({ subjects: [], teachers: [] });
  const { user } = useAuth();

  useEffect(() => { api('/auth/options').then(setOptions).catch((e) => setError(e.message)); }, []);
  const allTeachers = teachers.length ? teachers : options.teachers;
  const formProps = { admin, teachers: allTeachers, subjects: options.subjects, user };

  const load = () => api('/classes').then((d) => setClasses(d.classes)).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const run = async (fn) => {
    setError('');
    try {
      await fn();
      setEditing(null);
      await load();
      onChange?.();
    } catch (e) {
      setError(e.message);
    }
  };
  const save = (c, body) => run(() => (c
    ? api(`/classes/${c.id}`, { method: 'PATCH', body })
    : api('/classes', { method: 'POST', body })));
  const remove = async (c) => {
    if (!(await askYes(`Remove class ${c.name}?`))) return;
    run(() => api(`/classes/${c.id}`, { method: 'DELETE' }));
  };

  return (
    <section className="card">
      <div className="toolbar">
        <h2 className="grow"><Icon name="school" /> Manage classes</h2>
        {editing !== 'new' && <button type="button" className="btn sm primary" onClick={() => setEditing('new')}>Add class</button>}
      </div>
      <p className="muted small">
        Make a class for your subject and say how many students are in it. Students join it when they sign up, until it is full.
        {admin ? '' : ' You can change the classes you look after; ask an admin about the others.'}
      </p>
      {error && <p className="error">{error}</p>}
      {editing === 'new' && <ClassForm {...formProps} onSave={(body) => save(null, body)} onCancel={() => setEditing(null)} />}
      {!classes ? (error ? null : <p className="muted">Loading…</p>) : classes.length === 0 ? <p className="muted">No classes yet. Add the first one, e.g. 11A.</p> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Class</th><th>Subject</th><th>Grade</th><th>Teacher</th><th className="num">Students</th><th /></tr></thead>
            <tbody>
              {classes.map((c) => (editing === c.id ? (
                <tr key={c.id}><td colSpan={6}>
                  <ClassForm c={c} {...formProps} onSave={(body) => save(c, body)} onCancel={() => setEditing(null)} />
                </td></tr>
              ) : (
                <tr key={c.id}>
                  <td><b>{c.name}</b></td>
                  <td>{c.subject_name || <span className="muted">—</span>}</td>
                  <td>{c.grade ? `Grade ${c.grade}` : <span className="muted">Any</span>}</td>
                  <td>{c.teacher_name || <span className="muted">—</span>}</td>
                  <td className="num">{c.students}{c.capacity ? ` / ${c.capacity}` : ''}</td>
                  <td>
                    {c.can_manage && (
                      <div className="row nowrap">
                        <button type="button" className="btn sm" onClick={() => setEditing(c.id)}>Edit</button>
                        <button type="button" className="btn sm ghost" onClick={() => remove(c)} disabled={c.students > 0}
                          title={c.students ? 'Move its students to another class first' : 'Remove class'}><Icon name="trash" size={14} /></button>
                      </div>
                    )}
                  </td>
                </tr>
              )))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function ClassForm({ c, admin, teachers, subjects, user, onSave, onCancel }) {
  const [f, setF] = useState({
    name: c?.name || '', grade: String(c?.grade || ''), teacher_id: String(c ? c.teacher_id || '' : user.id),
    subject_id: String(c?.subject_id || ''), capacity: String(c?.capacity || ''),
  });
  // Only subjects the class's teacher teaches, at the level of the grade.
  const taught = admin ? teachers.find((t) => String(t.id) === f.teacher_id)?.subject_ids : user.teaches.map((t) => t.id);
  const level = levelForGrade(f.grade);
  const offered = subjects.filter((s) => (!taught || taught.includes(s.id)) && (!level || fitsGrade(s, f.grade)));
  const submit = (e) => {
    e.preventDefault();
    const body = {
      name: f.name, grade: f.grade ? Number(f.grade) : null,
      subject_id: f.subject_id ? Number(f.subject_id) : null, capacity: f.capacity ? Number(f.capacity) : null,
    };
    if (admin) body.teacher_id = f.teacher_id ? Number(f.teacher_id) : null;
    onSave(body);
  };
  return (
    <form className="stack" onSubmit={submit}>
      <div className="grid three">
        <label>Class name<input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. 9A" maxLength={40} required autoFocus /></label>
        <label>Subject
          <select value={f.subject_id} onChange={(e) => setF({ ...f, subject_id: e.target.value })} required={!c}>
            <option value="">Choose a subject</option>
            {offered.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
        <label>Number of students
          <input type="number" min="1" max="100" value={f.capacity} onChange={(e) => setF({ ...f, capacity: e.target.value })} placeholder="e.g. 18" required={!c} />
        </label>
        <label>Grade
          <select value={f.grade} onChange={(e) => setF({ ...f, grade: e.target.value })}>
            <option value="">Any grade</option>
            {GRADES.map((g) => <option key={g} value={g}>Grade {g}</option>)}
          </select>
        </label>
        {admin && (
          <label>Teacher
            <select value={f.teacher_id} onChange={(e) => setF({ ...f, teacher_id: e.target.value })}>
              <option value="">No teacher</option>
              {teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </label>
        )}
      </div>
      {c && c.name !== f.name.trim() && c.students > 0 && (
        <p className="muted small">The {c.students} student{c.students === 1 ? '' : 's'} in {c.name} move to the new name.</p>
      )}
      <div className="row">
        <button type="submit" className="btn primary sm">{c ? 'Save' : 'Add class'}</button>
        <button type="button" className="btn ghost sm" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
