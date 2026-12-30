import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { LEADER_SEEN } from '../lib/session.js';
import { CHANGES } from '../lib/whatsNew.js';
import Icon from './Icon.jsx';

const students = (n) => `${n} ${n === 1 ? 'student' : 'students'}`;
const names = (list) => (list.length > 3 ? `${list.slice(0, 2).join(', ')} and ${list.length - 2} more` : list.join(', ').replace(/, ([^,]*)$/, ' and $1'));

// For teachers, once after each login: news about their own students, and once after each update what is new on the site.
export default function TeacherNews() {
  const { user } = useAuth();
  const seenKey = `nl-changes-${user.id}`;
  const [news, setNews] = useState(null);
  const [changes, setChanges] = useState(() => CHANGES.filter((c) => c.id > (Number(localStorage.getItem(seenKey)) || 0)));

  useEffect(() => {
    if (sessionStorage.getItem(LEADER_SEEN)) return undefined;
    let live = true;
    api('/teacher/news').then((d) => { if (live) { setNews(d); sessionStorage.setItem(LEADER_SEEN, '1'); } }).catch(() => {}); // only a nicety: no error shown
    return () => { live = false; };
  }, []);

  const close = () => {
    if (changes.length) localStorage.setItem(seenKey, String(CHANGES[0].id));
    setNews(null);
    setChanges([]);
  };
  const lines = [];
  if (news) {
    if (news.first.length) lines.push(['🏆', '/competition', `${names(news.first.map((s) => s.name))} ${news.first.length === 1 ? 'is' : 'are'} first among your students this week: ${news.first[0].solved} solved.`]);
    const out = new Map();
    for (const d of news.disqualified) out.set(d.id, { title: d.title, who: [...(out.get(d.id)?.who || []), d.name] });
    for (const [id, d] of out) lines.push(['⚠️', `/teacher/assignments/${id}`, `${names(d.who)} left “${d.title}” and ${d.who.length === 1 ? 'was' : 'were'} disqualified.`]);
    for (const a of news.handed_in) lines.push(['✅', `/teacher/assignments/${a.id}`, `${students(a.students)} handed in “${a.title}” in the last day.`]);
    if (news.waiting) lines.push(['👋', '/teacher?status=pending', `${students(news.waiting)} waiting for your approval.`]);
  }
  if (!lines.length && !changes.length) return null;
  return (
    <aside className="leader-notice news" role="status">
      <div>
        {lines.length > 0 && (
          <>
            <b>Your students</b>
            <ul className="plain">{lines.map(([icon, to, text]) => <li key={text}><span aria-hidden="true">{icon}</span> <Link to={to} onClick={close}>{text}</Link></li>)}</ul>
          </>
        )}
        {changes.map((c) => (
          <section key={c.id}>
            <b>What’s new on Next Level</b> <span className="muted small">{c.date}</span>
            <ul>{c.items.map((t) => <li key={t}>{t}</li>)}</ul>
          </section>
        ))}
      </div>
      <button type="button" className="icon-btn" aria-label="Close" onClick={close}><Icon name="x" size={16} /></button>
    </aside>
  );
}
