import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Icon from './Icon.jsx';

// Focus mode: only the question or the notes, on the whole screen. No menu, messages or numbers.
export const CAN_FOCUS = /^\/(question|assignments|test|notes\/\d+|paper|flashcards|my-notes)(\/|$)/;
const BREAK_AFTER = 25; // minutes

// iPhones have no full screen for pages; there only the page is cleared.
const fullScreen = () => document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {});

export function useFocus() {
  const [since, setSince] = useState(null);
  const on = since !== null;
  useEffect(() => {
    if (!on) return undefined;
    // Escape (or the browser's own button) leaves full screen: focus mode ends with it.
    const change = () => { if (!document.fullscreenElement) setSince(null); };
    const key = (e) => { if (e.key === 'Escape' && !document.fullscreenElement && !document.querySelector('dialog[open]')) setSince(null); };
    document.addEventListener('fullscreenchange', change);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('fullscreenchange', change);
      document.removeEventListener('keydown', key);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, [on]);
  return { on, since, start: () => { fullScreen(); setSince(Date.now()); }, stop: () => setSince(null) };
}

export function FocusButton({ focus }) {
  const { pathname } = useLocation();
  if (!CAN_FOCUS.test(pathname)) return null;
  return <button type="button" className="btn sm focus-start" onClick={focus.start} title="Full screen, without the menu and messages"><Icon name="expand" size={15} /> Focus</button>;
}

export function FocusBar({ focus }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 10000); return () => clearInterval(t); }, []);
  const minutes = Math.max(0, Math.floor((now - focus.since) / 60000));
  const rest = minutes >= BREAK_AFTER && minutes % BREAK_AFTER < 3;
  return (
    <div className="focus-bar">
      <span><b>Focus</b> {minutes} min</span>
      <span className="grow muted">{rest ? `${minutes} minutes of work. Rest your eyes for a moment.` : ''}</span>
      <button type="button" className="btn sm" onClick={focus.stop}><Icon name="x" size={15} /> Leave focus</button>
    </div>
  );
}
