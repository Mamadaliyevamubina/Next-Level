import { Navigate } from 'react-router-dom';
import { useMyClasses } from '../components/myClasses.js';
import ClassPage from './ClassPage.jsx';

// A teacher's start page: the first class, or the page to make one.
export default function TeacherStart() {
  const { classes, error } = useMyClasses();
  if (error) return <p className="error">{error}</p>;
  if (!classes) return <p className="muted">Loading…</p>;
  if (!classes.length) return <Navigate to="/classes" replace />;
  return <ClassPage first={classes[0].name} />;
}
