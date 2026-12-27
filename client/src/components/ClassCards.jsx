import { Link } from 'react-router-dom';
import Icon from './Icon.jsx';
import { classPath, studentsIn } from '../lib/myClasses.js';

// One card per class; opening it shows the subjects taught there.
export default function ClassCards({ classes }) {
  if (!classes.length) {
    return <p className="muted">You have no classes yet. Add your first one, with its subject and number of students.</p>;
  }
  return (
    <ul className="plain class-cards">
      {classes.map((c) => {
        const students = c.subjects.reduce((t, s) => t + studentsIn(s), 0);
        return (
          <li key={c.name}>
            <Link to={classPath(c.name)} className="card class-card">
              <b>{c.name || 'No class'}</b>
              <span className="muted small">{c.grades.length ? `Grade ${c.grades.join(', ')} · ` : ''}{students} student{students === 1 ? '' : 's'}</span>
              <span className="class-card-subjects">{c.subjects.map((s) => s.name).join(', ') || 'No subject set'}</span>
              <span className="stops3-go">Open class <Icon name="arrow" size={16} /></span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
