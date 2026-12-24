import { useEffect, useRef, useState } from 'react';

// Google's own "Sign in with Google" button. onCredential receives the signed token to send to the server.
let script;
const loadGoogle = () => {
  script ||= new Promise((resolve, reject) => {
    const tag = document.createElement('script');
    tag.src = 'https://accounts.google.com/gsi/client';
    tag.async = true;
    tag.onload = resolve;
    tag.onerror = () => { script = null; tag.remove(); reject(new Error('blocked')); };
    document.head.appendChild(tag);
  });
  return script;
};

export default function GoogleButton({ clientId, onCredential }) {
  const box = useRef(null);
  const handler = useRef(onCredential);
  handler.current = onCredential;
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    loadGoogle().then(() => {
      if (!live || !box.current) return;
      window.google.accounts.id.initialize({ client_id: clientId, callback: (r) => handler.current(r.credential) });
      window.google.accounts.id.renderButton(box.current, { theme: 'outline', size: 'large', width: Math.min(360, box.current.offsetWidth || 320), text: 'continue_with' });
    }).catch(() => live && setFailed(true));
    return () => { live = false; };
  }, [clientId]);
  if (failed) return <p className="muted small">Google sign-in could not load on this network. Use your password.</p>;
  return <div className="google-btn" ref={box} />;
}
