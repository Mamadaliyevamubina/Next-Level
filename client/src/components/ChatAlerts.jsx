import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Icon from './Icon.jsx';
import { shortSubject } from '../lib/subjects.js';

// The browser can show alerts, and this person has not decided yet.
export const alertsPossible = () => 'Notification' in window && Notification.permission === 'default';
export const askForAlerts = () => Notification.requestPermission().catch(() => {});

// Not over work: a question, a test, or an assignment with its clock.
const WORKING = /^\/(assignments|question|test)\/./;

// Two short notes. Browsers allow sound only after the person has clicked somewhere on the page.
function ding() {
  try {
    const ctx = new AudioContext();
    if (ctx.state !== 'running') { ctx.close(); return; }
    [[660, 0], [880, .12]].forEach(([f, at]) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = f;
      g.gain.setValueAtTime(.12, ctx.currentTime + at);
      g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + at + .25);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + at);
      o.stop(ctx.currentTime + at + .26);
    });
    setTimeout(() => ctx.close(), 600);
  } catch { /* no sound on this device */ }
}

// New chat messages, on every page of the site: a card, the number in the browser tab, and for teachers a sound and,
// when the site is in another tab, an alert from the browser. `rooms` comes from the menu's badges.
// A teacher is alerted about their own subject only: messages about other subjects just wait in the chat.
export default function ChatAlerts({ rooms: all, teacher }) {
  const rooms = useMemo(() => all?.map((r) => (teacher && r.mine?.length ? { ...r, unread: r.unread_mine } : r)), [all, teacher]);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const seen = useRef(null); // newest message already announced, for each chat
  const [card, setCard] = useState(null);
  const total = (rooms || []).reduce((t, r) => t + r.unread, 0);

  useEffect(() => {
    document.title = document.title.replace(/^\(\d+\) /, '');
    if (total) document.title = `(${total}) ${document.title}`;
  }, [total, pathname]);

  useEffect(() => {
    if (!rooms) return;
    const first = !seen.current;
    const fresh = rooms.filter((r) => r.unread > 0 && r.last && !r.last.mine && (!teacher || !r.mine?.length || r.mine.includes(r.last.tag)) && r.last.id > (seen.current?.[r.id] || 0));
    seen.current = Object.fromEntries(rooms.map((r) => [r.id, r.last?.id || 0]));
    setCard((c) => (c && rooms.find((r) => r.id === c.id)?.unread ? c : null)); // read in the meantime
    if (!fresh.length || (first && !teacher)) return;
    const r = fresh.sort((a, b) => b.last.id - a.last.id)[0];
    const subject = r.tags?.length > 1 && r.tags.find((t) => t.id === r.last.tag)?.subject;
    const name = subject ? `${r.name} ${shortSubject(subject)}` : r.name;
    setCard({ id: r.id, name, unread: r.unread, ...{ author: r.last.author, body: r.last.body } });
    if (!teacher || first) return;
    ding();
    if (document.hidden && 'Notification' in window && Notification.permission === 'granted') {
      try {
        const n = new Notification(`${r.last.author} · ${name}`, { body: r.last.body, tag: `chat-${r.id}`, icon: '/favicon.svg' });
        n.onclick = () => { window.focus(); navigate(`/chat?class=${r.id}`); n.close(); };
      } catch { /* phones allow alerts only from an installed app */ }
    }
  }, [rooms]); // eslint-disable-line react-hooks/exhaustive-deps

  // A teacher's card stays until it is read or closed.
  useEffect(() => {
    if (!card || teacher) return undefined;
    const t = setTimeout(() => setCard(null), 8000);
    return () => clearTimeout(t);
  }, [card, teacher]);

  if (!card || pathname === '/chat' || (!teacher && WORKING.test(pathname))) return null;
  return (
    <aside className="chat-alert" role="status">
      <Link to={`/chat?class=${card.id}`} onClick={() => setCard(null)}>
        <span className="chat-alert-icon"><Icon name="chat" size={18} /></span>
        <span><b>{card.author} · {card.name}</b><small>{card.body}</small>{card.unread > 1 && <small className="muted">{card.unread} unread messages</small>}</span>
      </Link>
      <button type="button" className="icon-btn" aria-label="Close" onClick={() => setCard(null)}><Icon name="x" size={16} /></button>
    </aside>
  );
}
