import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import Icon from '../components/Icon.jsx';
import Meter from '../components/Meter.jsx';
import { studentsIn, useMyClasses } from '../components/myClasses.js';

// One class: the subjects taught in it, each with its students.
export default function ClassPage({ first }) {
  const [params] = useSearchParams();
  const name = first ?? (params.get('name') || '');
  const { classes, error } = useMyClasses();
  const [students, setStudents] = useState(null);
  const [papers, setPapers] = useState([]);
  const [problem, setProblem] = useState('');
  useEffect(() => { api('/teacher/students').then((d) => { setStudents(d.students); setPapers(d.papers); }).catch((e) => setProblem(e.message)); }, []);

  if (error || problem) return <p className="error">{error || problem}</p>;
  if (!classes || !students) return <p className="muted">Loading…</p>;
  const cls = classes.find((c) => c.name.toLowerCase() === name.toLowerCase());
  if (!cls) return <div className="stack"><p className="muted">That class was not found.</p><Link to="/classes">All classes</Link></div>;

  const inSubject = (subject) => students.filter((s) => s.subjects.some((x) => x.subject_id === subject.id
    && (x.class_name || s.class_name || '').toLowerCase() === cls.name.toLowerCase()));

  // A student's score in one subject, from their latest answer to each question of its papers.
  const score = (student, subject) => {
    const mine = student.papers.filter((p) => papers.some((x) => x.number === p.paper && x.subject_name === subject.name));
    const available = mine.reduce((t, p) => t + p.available, 0);
    return available ? `${Math.round((mine.reduce((t, p) => t + p.earned, 0) / available) * 100)}%` : '—';
  };
  const waiting = students.filter((s) => s.status === 'pending' && cls.subjects.some((x) => inSubject(x).some((y) => y.id === s.id))).length;

  return (
    <div className="study stack-lg">
      <header className="study-head">
        <h1>{cls.name ? `Class ${cls.name}` : 'No class'}</h1>
        {cls.grades.length > 0 && <p className="muted">Grade {cls.grades.join(', ')}</p>}
      </header>

      {waiting > 0 && <p className="notice">{waiting} waiting for approval. <Link to="/teacher?status=pending">Review sign-ups</Link></p>}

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
              <table className="sk-results">
                <thead><tr><th scope="col">Student</th><th scope="col">Score</th><th scope="col">This week</th></tr></thead>
                <tbody>
                  {list.map((s) => (
                    <tr key={s.id}>
                      <th scope="row"><Link to={`/teacher/student/${s.id}`}>{s.name}</Link>{s.status === 'pending' && <small className="muted">Waiting for approval</small>}</th>
                      <td>{score(s, subject)}</td>
                      <td>{s.week_attempts} answers</td>
                    </tr>
                  ))}
                </tbody>
              </table>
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
