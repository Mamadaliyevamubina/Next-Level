import { useRef, useState } from 'react';
import { api, sendPicture } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { smallPicture } from '../lib/smallPicture.js';
import Avatar, { forgetPicture, usePicture } from './Avatar.jsx';
import Icon from './Icon.jsx';

// My profile picture, with the buttons to choose, change or remove it.
export default function PictureChange({ size = 'xl' }) {
  const { user } = useAuth();
  const input = useRef(null);
  const has = Boolean(usePicture(user.id));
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
  return (
    <div className="picture-change">
      <Avatar id={user.id} name={user.name} size={size} />
      <input ref={input} type="file" accept="image/*" hidden onChange={choose} aria-label="Choose a profile picture" />
      <div className="row">
        <button type="button" className="btn sm" onClick={() => input.current.click()} disabled={busy}><Icon name="user" size={15} /> {busy ? 'Saving…' : has ? 'Change picture' : 'Add a picture'}</button>
        {has && <button type="button" className="link small" onClick={() => run(() => api('/profiles/picture', { method: 'DELETE' }))} disabled={busy}>Remove</button>}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
