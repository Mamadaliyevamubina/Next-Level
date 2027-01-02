import { useRef, useState } from 'react';
import { api, sendPicture } from '../lib/api.js';
import { isStudent, useAuth } from '../lib/auth.jsx';
import { smallPicture } from '../lib/smallPicture.js';
import Avatar, { forgetPicture, useNoPicture, usePicture } from './Avatar.jsx';
import Icon from './Icon.jsx';

// Choosing my profile picture: the hidden file field, and what the buttons do.
function useChoose(user) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async (work) => {
    setBusy(true);
    setError('');
    try { await work(); forgetPicture(user.id); } catch (e) { setError(e.message); }
    setBusy(false);
  };
  const choose = (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (file) run(async () => sendPicture('/profiles/picture', await smallPicture(file)));
  };
  const field = <input ref={input} type="file" accept="image/*" hidden onChange={choose} aria-label="Choose a profile picture" />;
  return { field, busy, error, run, open: () => input.current.click() };
}

// Students without a picture see this on top of their pages until they add one.
export function NoPicture() {
  const { user } = useAuth();
  const { field, busy, error, open } = useChoose(user);
  return (
    <div className="no-picture" role="status">
      <span><b>Your profile has no picture.</b> Add one, so that your class and teachers know who you are.{error && <> <b role="alert">{error}</b></>}</span>
      {field}
      <button type="button" className="btn sm" onClick={open} disabled={busy}>{busy ? 'Saving…' : 'Add a picture'}</button>
    </div>
  );
}

// My profile picture, with the buttons to choose, change or remove it.
export default function PictureChange({ size = 'xl' }) {
  const { user } = useAuth();
  const has = Boolean(usePicture(user.id));
  const missing = useNoPicture(isStudent(user) ? user.id : 0);
  const { field, busy, error, run, open } = useChoose(user);
  return (
    <div className={`picture-change${missing ? ' missing' : ''}`}>
      <Avatar id={user.id} name={user.name} size={size} />
      {field}
      {missing && <p className="small">No picture yet</p>}
      <div className="row">
        <button type="button" className="btn sm" onClick={open} disabled={busy}><Icon name="user" size={15} /> {busy ? 'Saving…' : has ? 'Change picture' : 'Add a picture'}</button>
        {has && <button type="button" className="link small" onClick={() => run(() => api('/profiles/picture', { method: 'DELETE' }))} disabled={busy}>Remove</button>}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
