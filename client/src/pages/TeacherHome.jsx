import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { isAdmin, useAuth } from '../auth.jsx';
import Icon from '../components/Icon.jsx';
import ClassCards from '../components/ClassCards.jsx';
import { useMyClasses } from '../components/myClasses.js';
import { Stat } from './Teacher.jsx';

// Main page for teachers (and admins): the classes they teach; opening one shows its subjects.
// The question bank is not shown here; it has its own "Practice questions" section.
export default function TeacherHome() {
  const { user } = useAuth();
  const [classes, setClasses] = useState(null);
  const [error, setError] = useState('');
  const { classes: mine, error: mineError } = useMyClasses();

  useEffect(() => {
    api('/teacher/classes').then((d) => setClasses(d.classes)).catch((e) => setError(e.message));
  }, []);

  if (error || mineError) return <p className="error">{error || mineError}</p>;
  if (!classes || !mine) return <p className="muted">Loading…</p>;

  const students = classes.reduce((t, c) => t + c.students, 0);
  const pending = classes.reduce((t, c) => t + c.pending, 0);
  const active = classes.reduce((t, c) => t + c.active_week, 0);
  const taught = isAdmin(user) ? 'All subjects (administrator)' : (user.teaches.map((t) => t.name).join(', ') || 'No subject assigned yet');
  const firstName = user.name.split(/\s+/)[0];

  return (
    <div className="stack-lg">
      <section className="card hero-card">
        <h1>Welcome, {firstName}</h1>
        <p className="muted">{taught}</p>
      </section>

      <div className="stats">
        <Stat icon="school" value={mine.length} label={mine.length === 1 ? 'class you teach' : 'classes you teach'} />
        <Stat icon="users" value={students} label="students in your classes" />
        <Stat icon="hourglass" value={pending} label="waiting for approval" tone={pending ? 'warn' : ''} />
        <Stat icon="flame" value={`${active} / ${students}`} label="practised in the last 7 days" />
      </div>

      {pending > 0 && (
        <p className="notice">
          <Icon name="hourglass" /> {pending} student{pending === 1 ? ' is' : 's are'} waiting for you to approve them.{' '}
          <Link to="/teacher?status=pending">Review sign-ups</Link>
        </p>
      )}

      <section className="stack" aria-labelledby="classes-h">
        <div className="row spread">
          <h2 id="classes-h">My classes</h2>
          <Link className="btn primary" to="/classes">Add or edit classes</Link>
        </div>
        <ClassCards classes={mine} />
      </section>

      <section className="card row spread">
        <span>
          <b>Practice questions</b>
          <br />
          <span className="muted small">Browse the past-paper question bank your students practise from.</span>
        </span>
        <Link className="btn" to="/practice"><Icon name="layers" size={16} /> Open question bank</Link>
      </section>
    </div>
  );
}
