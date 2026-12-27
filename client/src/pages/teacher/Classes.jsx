import { isAdmin, useAuth } from '../../lib/auth.jsx';
import ClassCards from '../../components/ClassCards.jsx';
import ClassesManager from '../../components/ClassesManager.jsx';
import { useMyClasses } from '../../lib/myClasses.js';

// The teacher's classes: open one to see its subjects, or add and edit classes below.
export default function Classes() {
  const { user } = useAuth();
  const { classes, error, reload } = useMyClasses();
  return (
    <div className="stack-lg">
      <header className="study-head">
        <h1>My classes</h1>
        <p className="muted">Open a class to see its subjects and students.</p>
      </header>
      {error && <p className="error">{error}</p>}
      {classes && <ClassCards classes={classes} />}
      <ClassesManager admin={isAdmin(user)} onChange={() => { reload(); window.dispatchEvent(new Event('nl-classes')); }} />
    </div>
  );
}
