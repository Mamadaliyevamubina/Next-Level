import { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import Icon from '../../components/Icon.jsx';

const WORDS = 'DELETE EVERYTHING';

function saveFile(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const csv = (rows) => rows.map((r) => r.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(',')).join('\r\n');

// Super admins: delete every account and class, then make them again from a school list file.
// The file stays on this computer until "Delete and set up" is pressed.
export default function SchoolReset({ onDone }) {
  const [open, setOpen] = useState(false);
  const [counts, setCounts] = useState(null);
  const [roster, setRoster] = useState(null);
  const [words, setWords] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (open) api('/admin/roster').then((d) => setCounts(d.counts)).catch((e) => setError(e.message));
  }, [open]);

  const pick = async (e) => {
    setError('');
    setRoster(null);
    const file = e.target.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data.classes) || !Array.isArray(data.teachers)) throw new Error();
      setRoster(data);
    } catch {
      setError('This file is not a school list.');
    }
  };
  const copy = async () => {
    setError('');
    try {
      saveFile('next-level-old-records.json', JSON.stringify(await api('/admin/roster/copy'), null, 1), 'application/json');
    } catch (e) {
      setError(e.message);
    }
  };
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const d = await api('/admin/roster', { method: 'POST', body: { roster, confirm: words, password } });
      setResult(d);
      setPassword('');
      onDone?.();
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  };

  if (result) {
    return (
      <section className="card stack">
        <h2>The new classes are ready</h2>
        <p>{result.classes} classes and {result.students} students. Save the teacher passwords now: they are not shown again.</p>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Teacher</th><th>Login name</th><th>Password</th><th>Classes</th></tr></thead>
            <tbody>{result.teachers.map((t) => (
              <tr key={t.username}><td>{t.name}</td><td>{t.username}</td><td><code>{t.password}</code></td><td>{t.classes.join(', ')}</td></tr>
            ))}</tbody>
          </table>
        </div>
        <div className="row">
          <button type="button" className="btn primary" onClick={() => saveFile('teacher-passwords.csv', csv([['Teacher', 'Login name', 'Password', 'Classes'], ...result.teachers.map((t) => [t.name, t.username, t.password, t.classes.join(' ')])]), 'text/csv')}>Save passwords</button>
          <button type="button" className="btn ghost" onClick={() => { setResult(null); setOpen(false); setRoster(null); setWords(''); }}>I have saved them</button>
        </div>
      </section>
    );
  }

  return (
    <section className="card stack">
      <div className="toolbar">
        <h2 className="grow"><Icon name="school" /> Start again from a school list</h2>
        <button type="button" className="btn sm" onClick={() => setOpen(!open)}>{open ? 'Close' : 'Open'}</button>
      </div>
      {open && (
        <form className="stack" onSubmit={submit}>
          <p>This deletes every student, teacher and other admin, with their classes, answers, assignments and messages. It then makes the accounts in your file. Your own account, the questions, the notes and the flashcards stay.</p>
          {counts && <p><b>To be deleted now:</b> {counts.students} students, {counts.teachers} teachers, {counts.admins} other admins, {counts.classes} classes, {counts.answers} answers, {counts.assignments} assignments, {counts.messages} chat messages.</p>}
          <div className="row"><button type="button" className="btn" onClick={copy}>Save a copy of the old records</button></div>
          <p className="muted small">The copy is for reading only. It cannot put the old accounts back.</p>
          <label>School list file<input type="file" accept=".json,application/json" onChange={pick} required /></label>
          {roster && (
            <ul>{roster.classes.map((c) => <li key={c.name}><b>{c.name}</b>: {c.students?.length || 0} students, {Object.keys(c.teachers || {}).length} teachers</li>)}</ul>
          )}
          <div className="grid three">
            <label>Type {WORDS}<input value={words} onChange={(e) => setWords(e.target.value)} autoComplete="off" required /></label>
            <label>Your password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required /></label>
          </div>
          <div className="row"><button className="btn danger" disabled={busy || !roster || words !== WORDS || !password}>{busy ? 'Working…' : 'Delete and set up'}</button></div>
        </form>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );
}
