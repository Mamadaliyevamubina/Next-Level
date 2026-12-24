import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import Icon from '../components/Icon.jsx';
import Meter from '../components/Meter.jsx';
import { studentsIn, useMyClasses } from '../components/myClasses.js';

// One class: the subjects taught in it, each with its students.
export default function ClassPage() {
  const [params] = useSearchParams();
  const name = params.get('name') || '';
  const { classes, error } = useMyClasses();
  const [students, setStudents] = useState(null);
  const [problem, setProblem] = useState('');
  useEffect(() => { api('/teacher/students').then((d) => setStudents(d.students)).catch((e) => setProblem(e.message)); }, []);

  if (error || problem) return <p className="error">{error || problem}</p>;
  if (!classes || !students) return <p className="muted">Loading…</p>;
  const cls = classes.find((c) => c.name.toLowerCase() === name.toLowerCase());
  if (!cls) return <div className="stack"><p className="muted">That class was not found.</p><Link to="/classes">All classes</Link></div>;

  const inSubject = (subject) => students.filter((s) => s.subjects.some((x) => x.subject_id === subject.id
    && (x.class_name || s.class_name || '').toLowerCase() === cls.name.toLowerCase()));

  return (
    <div className="study stack-lg">
      <header className="study-head">
        <Link to="/classes" className="small">All classes</Link>
        <h1>{cls.name ? `Class ${cls.name}` : 'No class'}</h1>
        {cls.grades.length > 0 && <p className="muted">Grade {cls.grades.join(', ')}</p>}
      </header>

      {cls.subjects.length === 0 && <p className="muted">This class has no subject yet. <Link to="/classes">Edit it</Link> to choose one.</p>}

      {cls.subjects.map((subject) => {
        const list = inSubject(subject);
        const places = subject.room?.capacity;
        return (
          <section key={subject.id} className="card stack" aria-label={subject.name}>
            <div className="row spread">
              <h2><Icon name="book" /> {subject.name}</h2>
              <span className="badge">{places ? `${studentsIn(subject)} of ${places} places` : `${studentsIn(subject)} students`}</span>
            </div>
            {places && list.length > studentsIn(subject) && (
              <p className="muted small">The list also shows students who have this class name on their account but have not taken a place.</p>
            )}
            {subject.progress && <Meter earned={subject.progress.earned} available={subject.progress.available} />}
            {list.length === 0 ? <p className="muted">No students have joined yet.</p> : (
              <ul className="plain sittings-list">
                {list.map((s) => (
                  <li key={s.id}>
                    <Link to={`/teacher/student/${s.id}`} className="card study-row">
                      <span className="grow"><b>{s.name}</b><small className="muted">{s.status === 'pending' ? 'Waiting for approval' : `${s.week_attempts} answers this week`}</small></span>
                      <Icon name="arrow" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <div className="row">
              <Link className="btn sm" to="/teacher/assignments"><Icon name="list" size={16} /> Assign work</Link>
              <Link className="btn sm" to="/past-papers"><Icon name="layers" size={16} /> Past papers</Link>
            </div>
          </section>
        );
      })}
    </div>
  );
}
