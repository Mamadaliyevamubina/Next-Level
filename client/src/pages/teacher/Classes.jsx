import { useLocation } from 'react-router-dom';
import { isAdmin, useAuth } from '../../lib/auth.jsx';
import ClassCards from '../../components/ClassCards.jsx';
import ClassesManager from '../../components/ClassesManager.jsx';
import { useMyClasses } from '../../lib/myClasses.js';

// The teacher's classes: open one to see its subjects, or add and edit classes below.
export default function Classes() {
  const { user } = useAuth();
  const { classes, error, reload } = useMyClasses();
  const welcome = useLocation().state?.welcome; // right after a teacher's first login
  return (
    <div className="stack-lg">
      <header className="study-head">
        <h1>My classes</h1>
        <p className="muted">Open a class to see its subjects and students.</p>
      </header>
      {welcome && <p className="notice notice-box" role="status"><span><b>You are in, {user.name}.</b> Press a class to see its students. Next time, log in with the login name <b>{user.username}</b> and your password.</span></p>}
      {error && <p className="error">{error}</p>}
      {classes && <ClassCards classes={classes} />}
      <ClassesManager admin={isAdmin(user)} onChange={() => { reload(); window.dispatchEvent(new Event('nl-classes')); }} />
    </div>
  );
}
