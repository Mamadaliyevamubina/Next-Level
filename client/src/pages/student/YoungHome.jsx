import { Link, useOutletContext } from 'react-router-dom';
import { useAuth } from '../../lib/auth.jsx';

// The first page of a student in grades 4 to 8: their class, their teacher and what there is to do.
export default function YoungHome() {
  const { user } = useAuth();
  const { assignments } = useOutletContext() || {};
  const subject = user.subjects[0];
  return (
    <div className="board">
      <div className="panel stack">
        <h1>Hello, {user.name}</h1>
        <ul className="plain class-totals">
          <li><b>Class {user.class_name}</b><span className="muted">Grade {user.grade}</span></li>
          <li><b>Computer Science</b><span className="muted">your subject</span></li>
          {subject?.teacher_name && <li><b>{subject.teacher_name}</b><span className="muted">your teacher</span></li>}
        </ul>
        {assignments
          ? <p className="notice">You have {assignments} assignment{assignments === 1 ? '' : 's'} to do. <Link to="/assignments">Open</Link></p>
          : <p>There is nothing to do right now. When your teacher gives you work, it shows here.</p>}
      </div>
    </div>
  );
}
