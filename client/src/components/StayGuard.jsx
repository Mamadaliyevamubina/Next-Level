import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import { getToken } from '../lib/session.js';

const AWAY_MS = 5000; // another window in front of the page: a warning first, then this long to come back
const RETRY_MS = 5000;

// Timed homework: leaving the page (another tab, another app, another page, a locked phone) disqualifies the student,
// and right-click, copying the question and pasting text from elsewhere are off. `run` is the clock this belongs to:
// it changes when the teacher reopens the homework, so an old report never counts against a new try.
export default function StayGuard({ assignmentId, run, onCaught }) {
  const [message, setMessage] = useState('');
  const caught = useRef(onCaught);
  caught.current = onCaught;

  useEffect(() => {
    const key = `nl-left-a${assignmentId}`;
    const page = window.location.pathname;
    const isLeft = () => localStorage.getItem(key) === run;
    let sending = false;
    let own = null; // what the student copied from their own answer: pasting that is fine
    let hide;
    let away;
    const say = (text, ms = 4000) => {
      clearTimeout(hide);
      setMessage(text);
      if (ms) hide = setTimeout(() => setMessage(''), ms);
    };
    // Noted in the browser first, so that a lost connection or a closed page only delays the report.
    const report = () => {
      localStorage.setItem(key, run);
      if (sending) return;
      sending = true;
      api(`/assignments/${assignmentId}/disqualify`, { method: 'POST', keepalive: true })
        .then(() => localStorage.removeItem(key), (e) => { if ([400, 404, 409].includes(e.status)) localStorage.removeItem(key); })
        .finally(() => { sending = false; if (!isLeft()) caught.current(); });
    };

    const onVisible = () => { if (document.hidden) report(); };
    const onBlur = () => {
      if (!window.matchMedia('(pointer: fine)').matches) return; // phones and tablets: the keyboard may take the focus
      clearTimeout(away);
      say('Click on this page now, or you will be disqualified.', 0);
      away = setTimeout(() => { away = setTimeout(() => { if (document.hasFocus()) setMessage(''); else report(); }, 500); }, AWAY_MS);
    };
    const onFocus = () => { clearTimeout(away); setMessage(''); };
    const onUnload = (e) => { e.preventDefault(); e.returnValue = ''; }; // the browser asks "Leave site?"
    const onClick = (e) => {
      const link = e.target.closest?.('a[href]');
      const logout = e.target.closest?.('.sk-menu button');
      if (!logout && (!link || (link.pathname === page && link.origin === window.location.origin))) return;
      if (window.confirm('If you leave this page now, you are DISQUALIFIED and your homework is handed in as it is. Leave?')) report();
      else { e.preventDefault(); e.stopPropagation(); }
    };
    const onMenu = (e) => { e.preventDefault(); say('Right-click is off during this homework.'); };
    const onCopy = (e) => {
      if (e.target.matches?.('textarea')) { own = window.getSelection().toString() || e.target.value.slice(e.target.selectionStart, e.target.selectionEnd); return; }
      e.preventDefault();
      say('Copying the questions is off during this homework.');
    };
    const onPaste = (e) => {
      const plain = (t) => t?.replace(/\r\n/g, '\n');
      if (own && plain(e.clipboardData?.getData('text')) === plain(own)) return;
      e.preventDefault();
      say('Pasting is off during this homework. Type your answer.');
    };

    const listeners = [
      [document, 'visibilitychange', onVisible], [window, 'blur', onBlur], [window, 'focus', onFocus],
      [window, 'beforeunload', onUnload], [document, 'click', onClick], [document, 'contextmenu', onMenu],
      [document, 'copy', onCopy], [document, 'cut', onCopy], [document, 'paste', onPaste],
    ];
    listeners.forEach(([on, name, fn]) => on.addEventListener(name, fn, true));
    // A phone that locks itself while the student reads would look like leaving, so the screen stays on.
    let lock = null;
    let ended = false;
    navigator.wakeLock?.request('screen').then((l) => { if (ended) l.release(); else lock = l; }).catch(() => {});
    if (isLeft()) report();
    const retry = setInterval(() => { if (isLeft()) report(); }, RETRY_MS);

    return () => {
      ended = true;
      listeners.forEach(([on, name, fn]) => on.removeEventListener(name, fn, true));
      clearInterval(retry);
      clearTimeout(hide);
      clearTimeout(away);
      lock?.release().catch(() => {});
      // The back button to another page of the site. (Logged out for being idle is not leaving.)
      if (window.location.pathname !== page && getToken()) report();
    };
  }, [assignmentId, run]);

  return message ? <p className="stay-warning" role="alert">{message}</p> : null;
}
