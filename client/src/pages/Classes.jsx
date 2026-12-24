import { isAdmin, useAuth } from '../auth.jsx';
import ClassesManager from '../components/ClassesManager.jsx';

// The teacher's classes on their own page: add one, see how full each is, edit or remove it.
export default function Classes() {
  const { user } = useAuth();
  return (
    <div className="stack-lg">
      <header className="study-head">
        <h1>Classes</h1>
        <p className="muted">Each class has a subject and a number of places. Students join it when they sign up.</p>
      </header>
      <ClassesManager admin={isAdmin(user)} />
    </div>
  );
}
