import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import GoogleButton from './GoogleButton.jsx';

// Account & settings: connect or disconnect Google. Shown only when the server has Google sign-in set up.
export default function GoogleConnect() {
  const { user, setUser } = useAuth();
  const [clientId, setClientId] = useState(null);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  useEffect(() => { api('/auth/setup').then((d) => setClientId(d.googleClientId)).catch(() => {}); }, []);
  if (!clientId) return null;

  const run = async (request) => {
    setError('');
    try {
      const d = await request();
      setUser(d.user);
      setPassword('');
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <section className="card stack">
      <h2>Google sign-in</h2>
      {user.google_linked ? (
        <>
          <p className="muted">Your Google account is connected. You can log in with it.</p>
          <div><button type="button" onClick={() => run(() => api('/account/google', { method: 'DELETE' }))}>Disconnect Google</button></div>
        </>
      ) : (
        <>
          <p className="muted">Connect it once, then log in without typing your password.</p>
          <label>Your current password<input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
          {password
            ? <GoogleButton clientId={clientId} onCredential={(credential) => run(() => api('/account/google', { method: 'POST', body: { credential, password } }))} />
            : <p className="muted small">Type your password to show the Google button.</p>}
        </>
      )}
      {error && <p className="error">{error}</p>}
    </section>
  );
}
