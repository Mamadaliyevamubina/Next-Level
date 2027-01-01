import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import { getToken } from '../lib/session.js';
import Icon from './Icon.jsx';
import Popup from './Popup.jsx';

const AWAY_MS = 5000; // another window in front of the page: a warning first, then this long to come back
const RETRY_MS = 5000;

// Timed homework and mock exams: when the student leaves the page (another tab, another app, another page, a locked phone) or
// tries to copy or paste, they get a warning and go on. The teacher of the subject gets a message and decides; nothing is blocked
// by itself. Right-click, copying the question and pasting text from elsewhere do not work here. `what`: 'homework' or 'mock exam'. `run` is the clock this belongs to:
// it changes when the teacher reopens the homework, so an old report never counts against a new try.
const ordinal = (n) => `${n}${[, 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th'}`;

export default function StayGuard({ assignmentId, run, onCaught, what = 'homework' }) {
  const [message, setMessage] = useState('');
  const [warned, setWarned] = useState(null); // { times } after the student left; times is null until the server answers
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
      setWarned((w) => w || { times: null });
      if (sending) return;
      sending = true;
      api(`/assignments/${assignmentId}/left`, { method: 'POST', keepalive: true })
        .then((d) => { localStorage.removeItem(key); setWarned((w) => w && { times: d.left_count }); },
          (e) => { if ([400, 404, 409].includes(e.status)) { localStorage.removeItem(key); caught.current(); } }) // handed in meanwhile: show it
        .finally(() => { sending = false; });
    };

    // Copying or pasting: the teacher is told, at most once in half a minute.
    let told = 0;
    const reportCopy = () => {
      if (Date.now() - told < 30000) return;
      told = Date.now();
      api(`/assignments/${assignmentId}/left`, { method: 'POST', body: { kind: 'copy' } }).catch(() => {});
    };

    const onVisible = () => { if (document.hidden) report(); };
    const onBlur = () => {
      if (!window.matchMedia('(pointer: fine)').matches) return; // phones and tablets: the keyboard may take the focus
      clearTimeout(away);
      say('Come back to this page now, or your teacher will be told that you left.', 0);
      away = setTimeout(() => { away = setTimeout(() => { if (document.hasFocus()) setMessage(''); else report(); }, 500); }, AWAY_MS);
    };
    const onFocus = () => { clearTimeout(away); setMessage(''); };
    const onUnload = (e) => { e.preventDefault(); e.returnValue = ''; }; // the browser asks "Leave site?"
    const onClick = (e) => {
      const link = e.target.closest?.('a[href]');
      const logout = e.target.closest?.('.sk-menu button');
      if (!logout && (!link || (link.pathname === page && link.origin === window.location.origin))) return;
      if (window.confirm('Your clock keeps running, and your teacher will be told that you left. Leave this page?')) report();
      else { e.preventDefault(); e.stopPropagation(); }
    };
    const onMenu = (e) => { e.preventDefault(); say(`Right-click is off during this ${what}.`); };
    const onCopy = (e) => {
      if (e.target.matches?.('textarea')) { own = window.getSelection().toString() || e.target.value.slice(e.target.selectionStart, e.target.selectionEnd); return; }
      e.preventDefault();
      say(`Do not copy the questions during this ${what}. Your teacher is told that you tried.`);
      reportCopy();
    };
    const onPaste = (e) => {
      const plain = (t) => t?.replace(/\r\n/g, '\n');
      if (own && plain(e.clipboardData?.getData('text')) === plain(own)) return;
      e.preventDefault();
      say(`Do not paste during this ${what}. Type your own answer. Your teacher is told that you tried.`);
      reportCopy();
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
  }, [assignmentId, run, what]);

  if (warned) {
    return (
      <Popup art={<span className="popup-logo warn"><Icon name="shield" size={36} /></span>} title={`You left the ${what}`}
        text={warned.times > 1 ? `This was the ${ordinal(warned.times)} time.` : 'You can go on, but please stay here.'} onClose={() => setWarned(null)}>
        <ul className="stay-after">
          <li><b>Your teacher got a message:</b> how many times you left, and when.</li>
          <li><b>Your answers are safe</b>, and you can go on now. The clock did not stop.</li>
          <li><b>Your teacher decides.</b> If you keep leaving, they can stop your {what}.</li>
          <li>Was it an accident, such as a phone call? Tell your teacher.</li>
        </ul>
      </Popup>
    );
  }
  return message ? <p className="stay-warning" role="alert">{message}</p> : null;
}
