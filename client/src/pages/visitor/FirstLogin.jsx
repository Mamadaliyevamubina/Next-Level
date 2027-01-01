import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { useAuth } from '../../lib/auth.jsx';
import { CHANGES } from '../../lib/whatsNew.js';
import { DMark } from '../../components/Logo.jsx';
import { AuthPage, PasswordInput } from './Login.jsx';

let used = ''; // the code this page logged in with: after that it only leads to the classes

// A teacher's first login, from the link the school admin sent: /first#CODE. (The part after # never reaches a server by
// itself.) They see their name, choose a password, and land on their classes. Without a code in the link they type it.
export default function FirstLogin() {
  const { user } = useAuth();
  const fromLink = decodeURIComponent(useLocation().hash.slice(1));
  const [code, setCode] = useState(fromLink);
  const [who, setWho] = useState(null);
  if (user && (!code || used === code)) return <ToClasses user={user} isNew={Boolean(used)} />;
  return (
    <AuthPage>
      {who ? <ChoosePassword code={code} who={who} onBadCode={() => setWho(null)} />
        : <CodeForm code={code} setCode={setCode} auto={Boolean(fromLink)} onFound={setWho} />}
    </AuthPage>
  );
}

function ToClasses({ user, isNew }) {
  // The news of earlier weeks means nothing to somebody who was not here yet.
  useState(() => { if (isNew) localStorage.setItem(`nl-changes-${user.id}`, String(CHANGES[0].id)); });
  return <Navigate to="/classes" replace state={isNew ? { welcome: true } : null} />;
}

function CodeForm({ code, setCode, auto, onFound }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(auto);
  const find = () => {
    setBusy(true);
    setError('');
    return api('/auth/first', { method: 'POST', body: { code } }).then(onFound).catch((e) => { setError(e.message); setBusy(false); });
  };
  useEffect(() => { if (auto) find(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (busy && auto && !error) return <p className="muted">Opening your link…</p>;
  return (
    <div className="auth-box">
      <DMark size={44} className="auth-mark-small" />
      <h1 className="auth-title">First login for teachers</h1>
      <p className="muted auth-sub">Type the code the school admin gave you. If you have a link, just open it.</p>
      <form className="auth-card" onSubmit={(e) => { e.preventDefault(); find(); }}>
        <label>Code<input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="e.g. KMP4R-7XQ2B" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={20} autoFocus required /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn primary block" disabled={busy}>{busy ? 'Checking…' : 'Next'}</button>
      </form>
      <p className="auth-switch small">Already have a password? <Link to="/login?role=teacher">Log in</Link></p>
    </div>
  );
}

function ChoosePassword({ code, who, onBadCode }) {
  const { signIn } = useAuth();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    used = code;
    try {
      await signIn('first', { code, password });
    } catch (err) {
      used = '';
      setBusy(false);
      if (err.field === 'code') onBadCode();
      else setError(err.message);
    }
  };
  return (
    <div className="auth-box">
      <DMark size={44} className="auth-mark-small" />
      <h1 className="auth-title">Hello, {who.name}!</h1>
      {who.subjects.length > 0 && (
        <ul className="first-classes">
          {who.subjects.map((s) => <li key={s.subject}><b>{s.subject}</b>{s.classes?.length ? `: ${s.classes.join(', ')}` : ''}</li>)}
        </ul>
      )}
      <form className="auth-card" onSubmit={submit}>
        <label>Your login name<input value={who.username} readOnly autoComplete="username" /></label>
        <label>Choose a password<PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" autoComplete="new-password" /></label>
        <p className="muted small">Next time you log in with this login name and this password.</p>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn primary block" disabled={busy}>{busy ? 'Opening your classes…' : 'Save and open my classes'}</button>
      </form>
      <p className="auth-switch small">Not you? Close this page and tell the school admin.</p>
    </div>
  );
}
