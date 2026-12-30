import { Link } from 'react-router-dom';
import Icon from './Icon.jsx';

// Why a student counts as not finished. The server decides who has finished (see finished.js there).
export function reasonOf(s, total) {
  if (s.disqualified_at) return 'Left the page and was disqualified';
  if (s.submitted_at) return s.completed ? `Handed in, but ${total - s.completed} of ${total} questions ${total - s.completed === 1 ? 'is' : 'are'} empty` : 'Handed in empty';
  if (s.completed >= total) return 'Answered everything, but did not hand it in';
  if (s.completed) return `Answered ${s.completed} of ${total}, not handed in`;
  return s.started_at ? 'Opened it, but no answers yet' : 'Not started';
}

export const isOver = (a) => Boolean(a.due_at) && new Date(a.due_at) < new Date();

// Teacher: did everybody finish this assignment? If not, who did not, and how far they got.
export default function NotFinished({ a, students, total }) {
  if (!students.length) return null;
  const left = students.filter((s) => !s.finished).sort((x, y) => (x.class_name || '').localeCompare(y.class_name || '') || x.completed - y.completed || x.name.localeCompare(y.name));
  const all = students.length;
  if (!left.length) return <p className="finish-all"><Icon name="check" size={18} /> <b>{all === 1 ? 'The student has finished.' : `All ${all} students have finished.`}</b></p>;
  const over = isOver(a);
  const classes = new Set(left.map((s) => s.class_name)).size > 1;
  return (
    <section className={`card not-finished ${over ? 'over' : ''}`} aria-label="Students who have not finished">
      <h2>{left.length} of {all} {all === 1 ? 'student' : 'students'} {over ? 'did not finish' : left.length === 1 ? 'has not finished yet' : 'have not finished yet'}</h2>
      <p className="muted small">{over ? 'The due date has passed.' : a.due_at ? 'There is still time before the due date.' : 'This work has no due date.'} Finished means handed in with every question answered.</p>
      <ul className="plain">
        {left.map((s) => (
          <li key={s.id}>
            <Link to={`/teacher/student/${s.id}`}><b>{s.name}</b></Link>
            {classes && <span className="muted">{s.class_name}</span>}
            <span className="why">{reasonOf(s, total)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
