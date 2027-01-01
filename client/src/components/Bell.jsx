import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../lib/api.js';
import { dayTime } from '../lib/catalog.js';
import { leftLink, leftWords } from '../lib/left.js';
import Icon from './Icon.jsx';
import { AskCheck } from './AskCheck.jsx';

const s = (n) => (n === 1 ? '' : 's');
const questions = (n) => `${n} answer${s(n)}`;

// What each kind of notification says, and the page it opens.
const KINDS = {
  new_homework: (n) => ['list', `New assignment: ${n.title}`, `/assignments/${n.id}`],
  new_mock: (n) => ['clock', `New mock exam: ${n.title}`, `/assignments/${n.id}`],
  due: (n) => ['hourglass', `Due soon: ${n.title}`, `/assignments/${n.id}`],
  results: (n) => ['chart', `Your results are ready: ${n.title}`, `/assignments/${n.id}`],
  checked: (n) => ['check', `Your teacher checked ${questions(n.count)} in ${n.title}`, `/assignments/${n.id}`],
  homework_in: (n) => ['list', `${n.who} handed in ${n.title}`, `/teacher/assignments/${n.id}/check/${n.student_id}`],
  ask_check: (n) => ['check', `${n.count} student${s(n.count)} handed in ${n.title}. Will you check ${n.count === 1 ? 'it' : 'them'}?`, `/teacher/assignments/${n.id}`],
  to_mark: (n) => ['list', `${questions(n.count)} of ${n.who} in ${n.title} can only be marked by you`, `/teacher/assignments/${n.id}/check/${n.student_id}`],
  mock_in: (n) => ['clock', `${n.who} finished the mock exam ${n.title}`, `/teacher/assignments/${n.id}/mark/${n.student_id}`],
  left: (n) => ['shield', `${n.who} ${leftWords(n.count, n.copies)} during ${n.title}. You decide.`, leftLink(n.id, n.student_id)],
  unfinished: (n) => ['hourglass', `${n.count} student${s(n.count)} did not finish ${n.title}`, `/teacher/assignments/${n.id}`],
  sign_up: (n) => ['user', `${n.count} student${s(n.count)} waiting for approval`, '/teacher?status=pending'],
  feedback: (n) => ['eye', `New AI feedback on ${questions(n.count)}`, '/teacher/feedback'],
  request: (n) => ['chat', `${n.count} website request${s(n.count)} waiting for you`, '/admin/requests'],
  notes_in: (n) => ['book', `${n.who} shared notes: ${n.title}. Approve them?`, `/my-notes/${n.id}`],
  notes_ok: (n) => ['check', `Your notes are on the site: ${n.title}`, `/my-notes/${n.id}`],
  notes_back: (n) => ['book', `Your teacher sent your notes back: ${n.title}`, `/my-notes/${n.id}`],
  duel_in: (n) => ['flame', `${n.title} asks you for a duel`, '/competition?tab=duels'],
  duel_won: (n) => ['flame', `You won the duel with ${n.title}`, '/competition?tab=duels'],
  duel_lost: (n) => ['flame', `${n.title} won your duel. Ask for another one?`, '/competition?tab=duels'],
  duel_draw: (n) => ['flame', `Your duel with ${n.title} is a draw`, '/competition?tab=duels'],
  league_up: (n) => ['star', `Place ${n.count} last week: you went up to ${n.title}`, '/competition'],
  league_down: (n) => ['star', `You went down to ${n.title}. Win the place back this week.`, '/competition'],
  league_stay: (n) => ['star', `Place ${n.count} last week: you stay in ${n.title}`, '/competition'],
  chat: (n) => ['chat', `${n.count} new message${s(n.count)} in ${n.title}`, `/chat?class=${n.id}`],
  report: (n) => ['chat', `${n.count} reported message${s(n.count)} in ${n.title}`, `/chat?class=${n.id}`],
};

// The bell at the top right. Opening it counts as reading: the red number goes, the dots stay until it closes.
export default function Bell() {
  const [data, setData] = useState(null);
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const { pathname, search } = useLocation();

  // A student who leaves timed work while the teacher is on the site: said at once, not only in the list.
  const [alert, setAlert] = useState(null);
  const known = useRef(null); // the time of the newest such message this page has seen
  // Homework comes in while the teacher is on the site: asked at once whether they will check it. Once for each assignment.
  const [ask, setAsk] = useState(null);
  const asked = useRef(null);
  const load = useCallback(() => api('/notifications').then((d) => {
    setData(d);
    const left = d.items.find((n) => n.kind === 'left');
    if (known.current !== null && left && left.at > known.current) setAlert(left);
    const ids = d.items.filter((n) => n.kind === 'ask_check').map((n) => n.id);
    const fresh = asked.current && d.items.find((n) => n.kind === 'ask_check' && !asked.current.has(n.id));
    if (fresh) setAsk(fresh);
    asked.current = new Set([...(asked.current || []), ...ids]);
    known.current = left && left.at > (known.current || '') ? left.at : known.current || '';
  }).catch(() => {}), []);
  useEffect(() => {
    load();
    const t = setInterval(() => { if (!document.hidden && !box.current?.open) load(); }, 45000);
    return () => clearInterval(t);
  }, [load, pathname]);

  useEffect(() => { if (box.current) box.current.open = false; }, [pathname, search]);
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && box.current?.open) { box.current.open = false; box.current.querySelector('summary').focus(); } };
    const onClick = (e) => { if (box.current && !box.current.contains(e.target)) box.current.open = false; };
    document.addEventListener('keydown', onKey);
    document.addEventListener('click', onClick);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('click', onClick); };
  }, []);

  if (!data) return null;
  const toggled = (e) => {
    setOpen(e.currentTarget.open);
    if (e.currentTarget.open && data.unread) {
      setData({ ...data, unread: 0 });
      api('/notifications/seen', { method: 'POST' }).catch(() => {});
    } else if (!e.currentTarget.open) {
      setData((d) => ({ ...d, items: d.items.map((n) => ({ ...n, unread: false })) }));
    }
  };
  const items = data.items.filter((n) => KINDS[n.kind]);

  return (<>
    {alert && (
      <div className="left-alert" role="alert">
        <Icon name="shield" size={18} />
        <p>{KINDS.left(alert)[1]}</p>
        <Link to={KINDS.left(alert)[2]} className="btn sm primary" onClick={() => setAlert(null)}>Decide</Link>
        <button type="button" className="btn sm ghost" onClick={() => setAlert(null)} aria-label="Close"><Icon name="x" size={14} /></button>
      </div>
    )}
    {ask && !alert && (
      <div className="left-alert ask-alert" role="alert">
        <p>{KINDS.ask_check(ask)[1]}</p>
        <AskCheck id={ask.id} onDone={() => { setAsk(null); load(); }} />
        <button type="button" className="btn sm ghost" onClick={() => setAsk(null)} aria-label="Later"><Icon name="x" size={14} /></button>
      </div>
    )}
    <details className="bell" ref={box} onToggle={toggled}>
      <summary className="icon-btn" title="Notifications" aria-label={`Notifications${data.unread ? `, ${data.unread} new` : ''}`} aria-expanded={open}>
        <Icon name="bell" />
        {data.unread > 0 && <span className="side-badge alert">{data.unread > 9 ? '9+' : data.unread}</span>}
      </summary>
      <div className="sk-menu bell-list">
        <h2>Notifications</h2>
        {items.length === 0 ? <p className="muted">Nothing new in the last two weeks.</p> : (
          <ul className="plain">
            {items.map((n) => {
              const [icon, text, to] = KINDS[n.kind](n);
              return (
                <li key={`${n.kind}-${n.id}-${n.student_id}-${n.at}`}>
                  <Link to={to} className={n.unread ? 'unread' : ''} onClick={() => { box.current.open = false; }}>
                    <Icon name={icon} size={16} />
                    <span><span>{text}</span><small className="muted">{dayTime(n.at)}</small></span>
                    {n.unread && <span className="bell-dot"><span className="visually-hidden">New</span></span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </details>
  </>);
}
