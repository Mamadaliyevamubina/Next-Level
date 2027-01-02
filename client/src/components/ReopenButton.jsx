import { useState } from 'react';
import { api } from '../lib/api.js';
import { askYes } from './Ask.jsx';

// Gives handed-in work back to a student, from any page that shows it. `a` is the assignment, `student` has an id and a name.
// onDone gets the sentence to show after the page has loaded again. Released mock exams stay closed.
export default function ReopenButton({ a, student, onDone, className = 'btn sm' }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const reopen = async () => {
    if (!(await askYes(`Reopen “${a.title}” for ${student.name}? They keep their answers and can hand it in again.${a.time_limit_min ? ` The clock starts again: ${a.time_limit_min} minutes.` : ''}`))) return;
    setBusy(true);
    setError('');
    try {
      await api(`/teacher/assignments/${a.id}/students/${student.id}/reopen`, { method: 'POST' });
      await onDone(`“${a.title}” is open again. ${student.name} can go on working on it.`);
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  };
  return (
    <>
      <button type="button" className={className} disabled={busy} onClick={reopen} aria-label={`Reopen ${a.title} for ${student.name}`}>{busy ? 'Opening…' : 'Reopen'}</button>
      {error && <span className="error small" role="alert">{error}</span>}
    </>
  );
}
