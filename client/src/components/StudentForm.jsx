import { useState } from 'react';
import { ClassSelect, GRADES, LEVEL_NAMES, levelForGrade, levelOf } from './SubjectPicker.jsx';

// A teacher adds or edits a student in their own subjects.
// New student: the teacher sets the student ID (or leaves it empty for the site to pick one) and the password,
// and gives both to the student. Editing changes only this teacher's subjects; the student's other subjects stay.
// options: /api/auth/options (subjects with level, classes). mine: ids of the subjects this teacher teaches.
export default function StudentForm({ student, options, mine, onSave, onCancel }) {
  const [f, setF] = useState({
    name: student?.name || '',
    student_id: student?.student_id || '',
    password: '',
    grade: String(student?.grade || ''),
    class_name: student?.class_name || '',
    subjects: (student?.subjects || []).map((s) => s.subject_id).filter((id) => mine.includes(id)),
  });
  const [problem, setProblem] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const level = levelForGrade(f.grade);
  const offered = options.subjects.filter((s) => mine.includes(s.id) && (!level || levelOf(s) === level));
  const toggle = (id) => setF({ ...f, subjects: f.subjects.includes(id) ? f.subjects.filter((x) => x !== id) : [...f.subjects, id] });
  // Subjects the student takes with other teachers: shown, not changed here.
  const others = (student?.subjects || []).filter((s) => !mine.includes(s.subject_id));

  const submit = (e) => {
    e.preventDefault();
    const subjects = f.subjects.filter((id) => offered.some((s) => s.id === id));
    if (!student && !subjects.length) return setProblem('Choose at least one of your subjects.');
    setProblem('');
    const body = { name: f.name.trim(), grade: Number(f.grade), class_name: f.class_name, subjects };
    if (!student) Object.assign(body, { password: f.password, student_id: f.student_id.trim() });
    else if (f.student_id.trim() && f.student_id.trim() !== student.student_id) body.student_id = f.student_id.trim();
    onSave(body);
  };

  return (
    <form className="stack" onSubmit={submit}>
      <div className="grid three">
        <label>Full name<input value={f.name} onChange={set('name')} required autoFocus={!student} /></label>
        <label>
          <span>Student ID {!student && <span className="label-note">(empty: the site picks one)</span>}</span>
          <input value={f.student_id} onChange={set('student_id')} pattern="[A-Za-z0-9\-]{4,20}" title="4–20 letters, digits or dashes" placeholder="e.g. 482917" />
        </label>
        {!student && (
          <label>Password<input type="text" value={f.password} onChange={set('password')} minLength={8} required autoComplete="new-password" placeholder="At least 8 characters" /></label>
        )}
        <label>Grade
          <select value={f.grade} onChange={set('grade')} required>
            <option value="">Choose the grade</option>
            {GRADES.map((g) => <option key={g} value={g}>Grade {g} · {LEVEL_NAMES[levelForGrade(g)]}</option>)}
          </select>
        </label>
        <ClassSelect classes={options.classes} grade={f.grade} value={f.class_name} onChange={(class_name) => setF({ ...f, class_name })} />
      </div>
      <fieldset className="subject-pick">
        <legend>Your subjects</legend>
        {!level ? <p className="muted small">Choose the grade first.</p>
          : offered.length === 0 ? <p className="muted small">You teach no {LEVEL_NAMES[level]} subjects. Ask an admin to add one to your account.</p>
            : offered.map((s) => (
              <label key={s.id} className="row nowrap" style={{ fontWeight: 400 }}>
                <input type="checkbox" checked={f.subjects.includes(s.id)} onChange={() => toggle(s.id)} /> {s.name}
              </label>
            ))}
        {others.length > 0 && <p className="muted small">Also takes, with other teachers: {others.map((s) => s.name).join(', ')}</p>}
      </fieldset>
      {problem && <p className="error">{problem}</p>}
      <div className="row">
        <button type="submit" className="btn primary sm">{student ? 'Save' : 'Add student'}</button>
        <button type="button" className="btn ghost sm" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
