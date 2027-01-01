import { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import { dayTime } from '../../lib/catalog.js';
import Icon from '../../components/Icon.jsx';

const day = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
const messageFor = (t) => `Hello ${t.name}! This is your first login for Next Level:
${window.location.origin}/first#${t.code}

Open the link and choose a password. Then you see your classes.
The link works once, until ${day(t.until)}. Please do not share it.

Next time, log in at ${window.location.host} as a teacher with the login name ${t.username} and your password.`;

// The message to send to one teacher, with a button that copies it.
export function FirstLoginMessage({ teacher }) {
  const [copied, setCopied] = useState(false);
  const text = messageFor(teacher);
  const copy = () => navigator.clipboard.writeText(text).then(() => setCopied(true), () => setCopied(false));
  return (
    <div className="first-message">
      <div className="row spread"><b>{teacher.name}</b><button type="button" className={`btn sm ${copied ? '' : 'primary'}`} onClick={copy}><Icon name={copied ? 'check' : 'list'} size={14} /> {copied ? 'Copied' : 'Copy message'}</button></div>
      <pre className="past">{text}</pre>
    </div>
  );
}

// Admins: a link for each teacher, with which they choose their own password. `wanted` is a teacher picked in the list of accounts.
export default function FirstLogins({ wanted, onWanted }) {
  const [teachers, setTeachers] = useState(null);
  const [made, setMade] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const load = () => api('/admin/first-logins').then((d) => setTeachers(d.teachers)).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const make = async (list) => {
    setBusy(true);
    setError('');
    try {
      for (const t of list) { // one after the other: the first may ask for the password
        const d = await api(`/admin/users/${t.id}/first-code`, { method: 'POST' });
        setMade((m) => [{ id: t.id, name: t.name, username: t.username, ...d }, ...m.filter((x) => x.id !== t.id)]);
      }
      await load();
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  };
  useEffect(() => { if (wanted) { make([wanted]); onWanted(null); } }, [wanted]); // eslint-disable-line react-hooks/exhaustive-deps

  const fresh = (teachers || []).filter((t) => !t.last_seen_at);
  const waiting = (t) => t.code_until && !made.some((m) => m.id === t.id);
  return (
    <section className="card stack" id="first-logins">
      <h2><Icon name="lock" /> First login for teachers</h2>
      <p>Make a link and send it to the teacher, for example in Telegram. They open it, choose a password and see their classes. You never need to know their password. It also helps a teacher who forgot theirs.</p>
      {error && <p className="error" role="alert">{error}</p>}
      {made.length > 0 && (
        <>
          <p className="notice notice-box">Send each message only to its own teacher. The links are shown only now; you can make a new one at any time.</p>
          {made.map((t) => <FirstLoginMessage key={t.code} teacher={t} />)}
        </>
      )}
      {fresh.length > 1 && <div className="row"><button type="button" className="btn primary" disabled={busy} onClick={() => make(fresh)}>{busy ? 'Making…' : `Make links for the ${fresh.length} teachers who never logged in`}</button></div>}
      {teachers && (teachers.length === 0 ? <p className="muted">There are no teacher accounts yet.</p> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Teacher</th><th>Subjects</th><th>Last here</th><th><span className="visually-hidden">Link</span></th></tr></thead>
            <tbody>
              {teachers.map((t) => (
                <tr key={t.id}>
                  <td><b>{t.name}</b><br /><span className="muted small">{t.username}</span></td>
                  <td className="small first-subjects">{t.subjects.join(', ') || '—'}</td>
                  <td className="small">{t.last_seen_at ? dayTime(t.last_seen_at) : 'Never'}{waiting(t) && <><br /><span className="muted">A link is waiting until {day(t.code_until)}</span></>}</td>
                  <td><button type="button" className="btn sm" disabled={busy} onClick={() => make([t])}>{t.code_until ? 'Make a new link' : 'Make a link'}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </section>
  );
}
