import { useEffect, useRef } from 'react';
import Icon from './Icon.jsx';

// The window in the middle of the screen, with the page dimmed behind it. Closes with its buttons, Escape or a tap outside.
export default function Popup({ art, title, text, onClose, actions, ok = 'Got it', children }) {
  const dialog = useRef(null);
  useEffect(() => { if (!dialog.current.open) dialog.current.showModal(); }, []);
  const close = () => dialog.current.close();
  return (
    <dialog ref={dialog} className="popup" aria-labelledby="popup-title" onClose={onClose} onClick={(e) => e.target === dialog.current && close()}>
      <div className="popup-box">
        <header>
          <button type="button" className="bare popup-x" aria-label="Close" onClick={close}><Icon name="x" size={20} /></button>
          {art}
          <h2 id="popup-title">{title}</h2>
          {text && <p>{text}</p>}
        </header>
        <div className="popup-body">{children}</div>
        <footer>{actions}<button type="button" className={`btn${ok === 'Got it' ? ' primary' : ''}`} onClick={close} autoFocus={ok === 'Got it'}>{ok}</button></footer>
      </div>
    </dialog>
  );
}

export const Cup = () => (
  <svg className="popup-cup" viewBox="0 0 96 96" aria-hidden="true">
    <path d="M26 22H12c0 18 7 27 19 29M70 22h14c0 18-7 27-19 29" fill="none" stroke="#e0a02a" strokeWidth="6" strokeLinecap="round" />
    <path d="M24 12h48v22c0 17-10 28-24 28S24 51 24 34z" fill="#ffc94a" />
    <path d="M56 12h16v22c0 17-10 28-24 28 7-5 10-15 10-28z" fill="#eda92c" />
    <path d="M43 60h10v12H43z" fill="#eda92c" /><path d="M30 72h36v12H30z" rx="3" fill="#ffc94a" />
    <path d="m48 21 4.100 8.300 9.200 1.300-6.700 6.500 1.600 9.100L48 41.900l-8.200 4.300 1.600-9.100-6.700-6.500 9.200-1.300z" fill="#fff6dc" />
  </svg>
);
