import { useEffect, useRef, useState } from 'react';
import { api, onConfirmNeeded } from '../lib/api.js';

// "Type your password again": the server asks for it before actions that could do real harm, unless it was typed in the
// last few minutes. api.js opens this and then sends the request again.
export default function ConfirmPassword() {
  const dialog = useRef(null);
  const answer = useRef(null);
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => onConfirmNeeded(() => new Promise((resolve) => {
    answer.current = resolve;
    setPassword('');
    setError('');
    setOpen(true);
  })), []);
  useEffect(() => { if (open) dialog.current.showModal(); }, [open]);

  const finish = (ok) => {
    setOpen(false);
    setPassword('');
    answer.current?.(ok);
    answer.current = null;
  };
  const submit = async (e) => {
    e.preventDefault();
    e.stopPropagation(); // the form that needed the password may be around this one
    setBusy(true);
    setError('');
    try {
      await api('/auth/confirm', { method: 'POST', body: { password } });
      finish(true);
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  };

  if (!open) return null;
  return (
    <dialog ref={dialog} className="confirm-dialog" aria-labelledby="confirm-title" onClose={() => finish(false)}>
      <form className="stack" onSubmit={submit}>
        <h2 id="confirm-title">Is it really you?</h2>
        <p className="muted">This is an important change. Type your password to go on.</p>
        <label>Your password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" autoFocus required /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="row">
          <button className="btn primary" disabled={busy}>{busy ? 'Checking…' : 'Continue'}</button>
          <button type="button" className="btn" onClick={() => finish(false)}>Cancel</button>
        </div>
      </form>
    </dialog>
  );
}
