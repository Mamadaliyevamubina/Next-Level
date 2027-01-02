import { useEffect, useState } from 'react';
import { picture } from '../lib/api.js';
import { withoutBlankEnd } from '../lib/pictureHeights.js';

// A picture of a question. Pages of a teacher's own file ("upload/12/3-stem-1.jpg") and pictures sent to the Telegram bot
// ("request/7") need the login, so they are fetched.
const OWN = /^upload\/(\d+)\/(\d+)-/;

export default function Picture({ src, alt, ...rest }) {
  const own = OWN.exec(src);
  const sent = /^request\/(\d+)$/.exec(src);
  if (sent) return <OwnPicture path={`/admin/requests/pictures/${sent[1]}`} alt={alt} {...rest} />;
  return own ? <OwnPicture path={`/uploads/${own[1]}/pages/${own[2]}`} alt={alt} {...rest} /> : <img src={`/${src}`} alt={alt} {...withoutBlankEnd(src)} {...rest} />;
}

function OwnPicture({ path, alt, ...rest }) {
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    let made = '';
    setUrl('');
    setError('');
    picture(path).then((blob) => { if (live) { made = URL.createObjectURL(blob); setUrl(made); } }).catch((e) => live && setError(e.message));
    return () => { live = false; if (made) URL.revokeObjectURL(made); };
  }, [path]);
  if (error) return <span className="error">The picture did not load. {error}</span>;
  return url ? <img src={url} alt={alt} {...rest} /> : <span className="muted small">Loading the picture…</span>;
}
