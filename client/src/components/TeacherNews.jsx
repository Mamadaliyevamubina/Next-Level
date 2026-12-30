import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { LEADER_SEEN } from '../lib/session.js';
import { CHANGES } from '../lib/whatsNew.js';
import Icon from './Icon.jsx';
import Popup from './Popup.jsx';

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
    if (news.first.length) lines.push(['star', 'gold', '/competition', `${names(news.first.map((s) => s.name))} ${news.first.length === 1 ? 'is' : 'are'} first among your students this week: ${news.first[0].solved} solved.`]);
    const out = new Map();
    for (const d of news.disqualified) out.set(d.id, { title: d.title, who: [...(out.get(d.id)?.who || []), d.name] });
    for (const [id, d] of out) lines.push(['shield', 'bad', `/teacher/assignments/${id}`, `${names(d.who)} left “${d.title}” and ${d.who.length === 1 ? 'was' : 'were'} disqualified.`]);
    for (const a of news.unfinished || []) lines.push(['clock', 'bad', `/teacher/assignments/${a.id}`, `“${a.title}” is over: ${students(a.students)} did not finish.`]);
    if (news.handed_in.length > 2) lines.push(['check', 'ok', '/teacher/assignments', `Handed in since yesterday: ${names([...new Set(news.handed_in.map((a) => `“${a.title}”`))])}.`]);
    else for (const a of news.handed_in) lines.push(['check', 'ok', `/teacher/assignments/${a.id}`, `${students(a.students)} handed in “${a.title}” in the last day.`]);
    if (news.waiting) lines.push(['users', '', '/teacher?status=pending', `${students(news.waiting)} waiting for your approval.`]);
  }
  if (!lines.length && !changes.length) return null;
  const both = lines.length > 0 && changes.length > 0;
  return (
    <Popup onClose={close} art={<span className="popup-logo"><img src="/favicon.svg" alt="" /></span>}
      title={changes.length ? 'What’s new on Next Level' : 'News about your students'}
      text={changes.length ? (both ? 'New on the site, and news about your students' : changes[0].date) : 'Since yesterday'}>
      {changes.map((c) => (
        <section key={c.id}>
          {(both || changes.length > 1) && <h3>{c.id === changes[0].id ? 'New on the site' : 'Also new'}</h3>}
          <ul className="popup-list">
            {c.items.map(([icon, title, text]) => (
              <li key={title}><span className="popup-icon"><Icon name={icon} size={18} /></span><div><b>{title}</b><p>{text}</p></div></li>
            ))}
          </ul>
        </section>
      ))}
      {lines.length > 0 && (
        <section>
          {both && <h3>Your students</h3>}
          <ul className="popup-list">
            {lines.map(([icon, tone, to, text]) => (
              <li key={text}><span className={`popup-icon ${tone}`}><Icon name={icon} size={18} /></span><Link to={to} onClick={close}>{text}</Link></li>
            ))}
          </ul>
        </section>
      )}
    </Popup>
  );
}
