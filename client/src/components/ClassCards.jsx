import { Link } from 'react-router-dom';
import Icon from './Icon.jsx';
import { classPath, studentsIn } from '../lib/myClasses.js';

// One row per class; opening it shows the subjects taught there.
export default function ClassCards({ classes }) {
  if (!classes.length) {
    return <p className="muted">You have no classes yet. Add your first one, with its subject and number of students.</p>;
  }
  return (
    <ul className="plain panel lrows">
      {classes.map((c) => {
        const students = Math.max(0, ...c.subjects.map(studentsIn)); // the same students have every subject
        return (
          <li key={c.name} className="lrow">
            <span className="lrow-side"><b>{students}</b><small>student{students === 1 ? '' : 's'}</small></span>
            <Link to={classPath(c.name)} className="lrow-card">
              <span className="lrow-text"><b>{c.name || 'No class'}</b><small>{[c.grades.length && `Grade ${c.grades.join(', ')}`, c.subjects.map((s) => s.name).join(', ') || 'No subject set'].filter(Boolean).join(' · ')}</small></span>
              <Icon name="chevron" size={17} />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
