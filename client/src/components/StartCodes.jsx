import { useState } from 'react';
import { api } from '../lib/api.js';
import Icon from './Icon.jsx';
import Popup from './Popup.jsx';

const day = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });

// Slips of paper for the students of a class who have not chosen a PIN yet. Each has a code that works once, for that student only.
// The codes are shown once; making them again ends the earlier ones.
export default function StartCodes({ className, waiting }) {
  const [made, setMade] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const make = async () => {
    setBusy(true);
    setError('');
    try {
      setMade(await api('/teacher/start-codes', { method: 'POST', body: { class_name: className } }));
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  };
  return (
    <div className="stack start-codes">
      <div className="row spread no-print">
        <p><b>{waiting} student{waiting === 1 ? ' has' : 's have'} not chosen a PIN yet.</b> <span className="muted">Each needs a start code from you for the first login.</span></p>
        {made ? <button type="button" className="btn primary" onClick={() => window.print()}><Icon name="file" size={16} /> Print the slips</button>
          : <button type="button" className="btn" disabled={busy} onClick={make}>{busy ? 'Making…' : 'Make start codes'}</button>}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {made && (
        <>
          <p className="notice no-print">Print these now: they are shown only once, and work until {day(made.until)}. Give each student only their own slip.</p>
          <ul className="plain slips">
            {made.students.map((s) => (
              <li key={s.student_id}>
                <b>{s.name}</b><span>Class {className}</span>
                <span>DIS number: {s.student_id}</span>
                <span>Start code: <code>{s.code}</code></span>
                <small>Open {window.location.host}, press Log in, and write your name and DIS number as they are here.</small>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

// One student's code, after their PIN was reset or they were added.
export function StartCodeBox({ start, onClose }) {
  return (
    <Popup title={`Start code for ${start.name}`} onClose={onClose} ok="I gave it to the student">
      <p className="start-code"><code>{start.code}</code></p>
      <p>Give this code to {start.name}, and to nobody else. They log in with their name and the number {start.student_id}, type the code and choose a new PIN. It works once and is not shown again.</p>
    </Popup>
  );
}
