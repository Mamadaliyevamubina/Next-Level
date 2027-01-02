import { useState } from 'react';
import { api } from '../../lib/api.js';
import Icon from '../../components/Icon.jsx';
import { FirstLoginMessage } from './FirstLogins.jsx';

// "Anvar Karimov" → "anvar": a login name to start from.
const firstName = (name) => name.toLowerCase().split(/\s+/)[0].replace(/[^a-z0-9]/g, '').slice(0, 30);

// Super admins: add the classes of grades 4 to 8 from a file, with their students and Computer Science teachers. Only adds.
// The file holds children's names: it is read here and sent to the school's server, nowhere else.
export default function AddClasses({ options, onDone }) {
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState(null);
  const [who, setWho] = useState({}); // teacher in the file → { teacher_id } or { username }
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const pick = async (e) => {
    setError('');
    setFile(null);
    const chosen = e.target.files[0];
    if (!chosen) return;
    try {
      const data = JSON.parse(await chosen.text());
      if (!data.classes.every((c) => c.name && c.teacher && Array.isArray(c.students))) throw new Error();
      const names = [...new Set(data.classes.map((c) => c.teacher))];
      // A teacher who has an account already is found by name, or by the first name alone.
      const same = (name) => options.teachers.find((t) => t.name.toLowerCase() === name.toLowerCase()) || options.teachers.find((t) => firstName(t.name) === firstName(name));
      setWho(Object.fromEntries(names.map((n) => [n, { teacher_id: String(same(n)?.id || ''), username: firstName(n) }])));
      setFile({ names, classes: data.classes });
    } catch {
      setError('This file is not a list of classes.');
    }
  };
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const teachers = file.names.map((key) => (who[key].teacher_id ? { key, teacher_id: Number(who[key].teacher_id) } : { key, name: key, username: who[key].username }));
      setResult(await api('/admin/roster/classes', { method: 'POST', body: { teachers, classes: file.classes } }));
      setFile(null);
      onDone?.();
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  };
  const change = (key, more) => setWho({ ...who, [key]: { ...who[key], ...more } });
  const total = file?.classes.reduce((n, c) => n + c.students.length, 0);

  return (
    <section className="card stack">
      <div className="toolbar">
        <h2 className="grow"><Icon name="school" /> Add classes of grades 4 to 8</h2>
        <button type="button" className="btn sm" onClick={() => { setOpen(!open); setResult(null); }}>{open ? 'Close' : 'Open'}</button>
      </div>
      {open && result && (
        <>
          <p className="ok-text">{result.classes} classes and {result.students} students are added.</p>
          <p>Before the first lesson the teacher opens the class and presses “Make start codes”. Each student needs their slip to log in the first time.</p>
          {result.teachers.map((t) => <FirstLoginMessage key={t.username} teacher={t} />)}
        </>
      )}
      {open && !result && (
        <form className="stack" onSubmit={submit}>
          <p>Every student gets an account in their own class, for Computer Science only. Nothing that is here already is changed or deleted.</p>
          <label>List of classes<input type="file" accept=".json,application/json" onChange={pick} required /></label>
          {file && (
            <>
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Teacher in the file</th><th>Classes</th><th>Account on Next Level</th></tr></thead>
                  <tbody>{file.names.map((n) => (
                    <tr key={n}>
                      <td><b>{n}</b></td>
                      <td>{file.classes.filter((c) => c.teacher === n).map((c) => `${c.name} (${c.students.length})`).join(', ')}</td>
                      <td><div className="row">
                        <select aria-label={`Account of ${n}`} value={who[n].teacher_id} onChange={(e) => change(n, { teacher_id: e.target.value })}>
                          <option value="">A new account</option>
                          {options.teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                        </select>
                        {!who[n].teacher_id && <input aria-label={`Login name for ${n}`} value={who[n].username} onChange={(e) => change(n, { username: e.target.value })} required />}
                      </div></td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
              <div className="row"><button className="btn primary" disabled={busy}>{busy ? 'Adding…' : `Add ${file.classes.length} classes and ${total} students`}</button></div>
            </>
          )}
        </form>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );
}
