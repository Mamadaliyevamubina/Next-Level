import { Link } from 'react-router-dom';
import { dueStatus } from '../pages/student/MyAssignments.jsx';

// In place of practice, while a student still has homework to hand in.
export default function HomeworkFirst({ list }) {
  return (
    <section className="panel homework-first" aria-labelledby="homework-first">
      <h2 id="homework-first">Homework first</h2>
      <p className="muted">{list.length === 1 ? 'Hand this in, and practice opens again.' : `Hand in these ${list.length}, and practice opens again.`} You can still <Link to="/revise">revise</Link> to help you with it.</p>
      <ul className="plain lrows">
        {list.map((a) => {
          const due = dueStatus(a);
          const all = a.answered >= a.questions;
          return (
            <li key={a.id} className="lrow">
              <span className="lrow-side"><b>{a.answered}/{a.questions}</b><small>done</small></span>
              <div className={`lrow-card${a === list[0] ? ' now' : ''}`}>
                <span className="lrow-text">
                  <b>{a.title}</b>
                  <small>From {a.teacher_name}</small>
                  {a.due_at && <small className={due.tone === 'bad' ? 'homework-late' : undefined}>{due.text}</small>}
                </span>
                <Link to={`/assignments/${a.id}`} className={`btn${a === list[0] ? ' primary' : ''}`}>{all ? 'Hand it in' : a.answered || a.started_at ? 'Continue' : 'Start'}</Link>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
