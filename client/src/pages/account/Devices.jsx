import { useCallback, useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import { useAuth } from '../../lib/auth.jsx';

const when = (at) => new Date(at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const EVENTS = {
  login: 'Logged in', wrong: 'Wrong password, PIN or code', password: 'Password changed', pin: 'PIN changed', pin_set: 'PIN chosen', first_code: 'First-login link made', start_code: 'Start code made', first_login: 'Password chosen with the first-login link',
  pin_reset: 'PIN reset', password_reset: 'New password set', login_name: 'Login name or email changed', logout_all: 'Other devices logged out',
  google_on: 'Google connected', google_off: 'Google disconnected', two_step_on: 'Two-step login turned on', two_step_off: 'Two-step login turned off',
  role: 'Role changed',
};

// Account → Security: where the account is logged in, two-step login for staff, and what happened lately.
export default function Devices() {
  const { user, logout } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const load = useCallback(() => api('/account/security').then(setData).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);

  const run = async (request) => {
    setError('');
    try {
      await request();
      await load();
    } catch (e) {
      setError(e.message);
    }
  };
  if (!data) return error ? <p className="error" role="alert">{error}</p> : <p className="muted">Loading…</p>;
  const others = data.sessions.filter((s) => !s.current).length;

  return (
    <>
      {data.two_step.allowed && <TwoStep state={data.two_step} onChange={load} />}
      <section className="stack section-line">
        <h2>Where you are logged in</h2>
        <ul className="plain-rows">
          {data.sessions.map((s) => (
            <li key={s.id}>
              <span><b>{s.device}</b>{s.current && ' (this device)'}{s.shared && ', shared computer'}<small className="muted">Last used {when(s.last_seen_at)}</small></span>
              <button type="button" onClick={() => (s.current ? logout() : run(() => api(`/account/sessions/${s.id}`, { method: 'DELETE' })))}>Log out</button>
            </li>
          ))}
        </ul>
        {others > 0 && <div><button type="button" onClick={() => run(() => api('/account/sessions', { method: 'DELETE' }))}>Log out all other devices</button></div>}
        {error && <p className="error" role="alert">{error}</p>}
      </section>
      <section className="stack section-line">
        <h2>What happened lately</h2>
        <p className="muted small">If you see something that was not you, {user.id_login ? 'change your PIN and tell your teacher' : 'change your password'}. It logs out every other device.</p>
        <ul className="plain-rows">
          {data.events.map((e, i) => (
            <li key={i}><span>{EVENTS[e.kind] || e.kind}{e.by && ` by ${e.by}`}<small className="muted">{e.device}</small></span><small className="muted">{when(e.at)}</small></li>
          ))}
        </ul>
        {!data.events.length && <p className="muted">Nothing yet.</p>}
      </section>
    </>
  );
}

// After the password, a 6-digit code from an app on the phone. A stolen password alone is then not enough.
function TwoStep({ state, onChange }) {
  const [key, setKey] = useState('');
  const [codes, setCodes] = useState(null);
  const [code, setCode] = useState('');
  const [turningOff, setTurningOff] = useState(false);
  const [error, setError] = useState('');

  const run = (fn) => async (e) => {
    e.preventDefault();
    setError('');
    try { await fn(); } catch (err) { setError(err.message); }
  };
  const begin = run(async () => setKey((await api('/account/two-step', { method: 'POST', body: {} })).key));
  const turnOn = run(async () => {
    setCodes((await api('/account/two-step/on', { method: 'POST', body: { code } })).backup_codes);
    setKey('');
    setCode('');
  });
  const turnOff = run(async () => {
    await api('/account/two-step/off', { method: 'POST', body: { code } });
    setTurningOff(false);
    setCode('');
    await onChange();
  });
  const codeInput = <label>Code<input value={code} onChange={(e) => setCode(e.target.value)} inputMode={turningOff ? undefined : 'numeric'} autoComplete="one-time-code" placeholder="6 digits" maxLength={12} required /></label>;

  return (
    <section className="stack section-line">
      <h2>Two-step login: {state.on || codes ? 'on' : 'off'}</h2>
      {codes ? (
        <>
          <p>Write these backup codes down and keep them away from your phone. Each one works once, if you lose the phone. They are shown only now.</p>
          <ul className="backup-codes">{codes.map((c) => <li key={c}><code>{c}</code></li>)}</ul>
          <div><button type="button" className="btn primary" onClick={() => { setCodes(null); onChange(); }}>I wrote them down</button></div>
        </>
      ) : key ? (
        <form className="stack" onSubmit={turnOn}>
          <ol className="steps">
            <li>Open an authenticator app on your phone, such as Google Authenticator or Microsoft Authenticator.</li>
            <li>Add an account, choose “Enter a setup key”, and type this key (time based). It has letters O and I, never the numbers 0 and 1.<br /><code className="setup-key">{key.match(/.{4}/g).join(' ')}</code></li>
            <li>Type the 6 digits the app shows.</li>
          </ol>
          {codeInput}
          <div className="row"><button className="btn primary">Turn on</button><button type="button" className="btn" onClick={() => { setKey(''); setCode(''); setError(''); }}>Cancel</button></div>
        </form>
      ) : turningOff ? (
        <form className="stack" onSubmit={turnOff}>
          <p className="muted">Type a code from the app, or a backup code.</p>
          {codeInput}
          <div className="row"><button className="btn danger">Turn off</button><button type="button" className="btn" onClick={() => { setTurningOff(false); setCode(''); setError(''); }}>Cancel</button></div>
        </form>
      ) : state.on ? (
        <>
          <p className="muted">After your password you type a code from your phone. {state.codes} backup {state.codes === 1 ? 'code' : 'codes'} left.</p>
          <div><button type="button" onClick={() => setTurningOff(true)}>Turn off</button></div>
        </>
      ) : (
        <>
          <p className="muted">After your password you type a code from your phone, so a stolen password is not enough to get in.{state.advised && ' Your account can change everybody else’s, so please turn it on.'}</p>
          <div><button type="button" className="btn primary" onClick={begin}>Turn on</button></div>
        </>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );
}
