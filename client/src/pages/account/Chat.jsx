import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { isTeacher, useAuth } from '../../lib/auth.jsx';
import { Rated } from '../../components/Rank.jsx';
import Icon from '../../components/Icon.jsx';
import { initials } from '../../lib/names.js';
import { usePicture } from '../../components/Avatar.jsx';
import { alertsPossible, askForAlerts } from '../../components/ChatAlerts.jsx';
import { lineOf, shortSubject } from '../../lib/subjects.js';
import '../../styles/chat.css';

const POLL = 4000; // new messages are fetched this often while the page is visible
const MAX = 500;
const COLOURS = ['violet', 'blue', 'teal', 'rose', 'green', 'orange', 'pink', 'sky'];

const clock = (at) => new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
const dayOf = (at) => (sameDay(at, Date.now()) ? 'Today' : sameDay(at, Date.now() - 864e5) ? 'Yesterday' : new Date(at).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }));
const shortDay = (at) => (sameDay(at, Date.now()) ? clock(at) : new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }));
// Everybody keeps the same colour, so a class can be told apart at a glance.
const colour = (name) => `var(--c-${COLOURS[[...name].reduce((t, c) => (t * 31 + c.charCodeAt(0)) % 9973, 7) % COLOURS.length]})`;
const count = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;

function Face({ id, name, big, room }) {
  const url = usePicture(id);
  if (url) return <span className="chat-face" aria-hidden="true"><img src={url} alt="" /></span>;
  return <span className={`chat-face${big ? ' big' : ''}`} style={{ '--c': colour(name) }} aria-hidden="true">{room ? name.replace(/^(class|grade)\s+/i, '').slice(0, 3).trim() : initials(name)}</span>;
}

// The subject a message is about. Every subject has its own colour, as everywhere on the site.
const tagName = (room, t) => (t.subject ? shortSubject(t.subject) + (room.tags.some((x) => x !== t && x.subject === t.subject) && t.teacher ? ` (${t.teacher})` : '') : 'General');
const tagOf = (room, id) => room.tags?.find((t) => t.id === id);
function Tag({ room, t }) {
  return <span className="chat-tag" style={{ '--c': `var(--line-${lineOf(t.subject || '')})` }}>{tagName(room, t)}</span>;
}
const tagKey = (id) => `nl-chat-tag-${id}`; // the subject written about last, on this device

// One message: mine on the right, everybody else's on the left. A click opens what can be done with it.
function Message({ m, first, last, room, mark, menu, setMenu, act, onReply, onJump, canWrite }) {
  const { supervisor } = room;
  const tag = room.tags.length > 1 && tagOf(room, m.tag);
  const flagged = supervisor && m.reports > 0;
  const hidden = m.removed && !supervisor;
  const pop = useRef(null);
  useEffect(() => { if (menu) { pop.current?.scrollIntoView({ block: 'nearest' }); pop.current?.querySelector('button')?.focus({ preventScroll: true }); } }, [menu]);
  const student = room.people?.find((s) => s.id === m.user_id);
  const does = (fn) => () => { setMenu(null); fn(); };
  const items = [
    !m.removed && canWrite && ['Reply', () => onReply(m)],
    supervisor && !m.removed && ['Pin at the top', () => act(`/pin/${m.id}`, 'PUT')],
    flagged && [m.removed ? 'Mark as checked' : 'Message is fine (keep)', () => act(`/messages/${m.id}/keep`, 'POST')],
    supervisor && student && [student.muted ? `Unmute ${m.author}` : `Mute ${m.author}`, () => act(`/mutes/${student.id}`, student.muted ? 'DELETE' : 'PUT')],
    !m.removed && (supervisor || m.mine) && ['Delete', () => window.confirm('Delete this message? Students will not see it any more.') && act(`/messages/${m.id}`, 'DELETE'), 'bad'],
    !supervisor && !m.mine && !m.by_teacher && !m.removed && !m.reported && ['Report to the teacher', () => window.confirm('Report this message to your teacher? Your classmates will not be told.') && act(`/messages/${m.id}/report`, 'POST'), 'bad'],
  ].filter(Boolean);
  return (
    <li id={`m-${m.id}`} className={`bubble-row${mark ? ' my-subject' : ''}${m.mine ? ' mine' : ''}${first ? ' first' : ''}`}>
      {!m.mine && (last ? <Face id={m.author_id} name={m.author} /> : <span className="chat-face none" />)}
      <div className="bubble-wrap">
        <div className={`bubble${last ? ' tail' : ''}${m.by_teacher ? ' teacher' : ''}${flagged ? ' flagged' : ''}${m.removed ? ' gone' : ''}`}>
          {first && !m.mine && <span className="bubble-name" style={{ '--c': colour(m.author) }}>{m.by_teacher ? m.author : <Rated id={m.author_id}>{m.author}</Rated>}{m.by_teacher && <em>Teacher</em>}{tag && <Tag room={room} t={tag} />}</span>}
          {first && m.mine && tag && <Tag room={room} t={tag} />}
          {m.reply && (
            <button type="button" className="bare bubble-quote" onClick={() => onJump(m.reply.id)}>
              <b>{m.reply.author}</b><span>{m.reply.body ?? 'Message deleted'}</span>
            </button>
          )}
          <p>{hidden ? 'Message deleted' : m.body}
            <span className="bubble-meta">
              <time dateTime={m.created_at}>{clock(m.created_at)}</time>
              {m.mine && !m.removed && <span className={m.seen ? 'seen' : ''} title={m.seen ? `Seen by ${m.seen}` : 'Sent'}>{m.seen ? `✓✓ ${m.seen}` : '✓'}</span>}
            </span>
          </p>
          {flagged && <span className="bubble-note warn">Reported by {count(m.reports, 'student')}</span>}
          {supervisor && m.removed && <span className="bubble-note">{m.removed_by_teacher ? 'Deleted by a teacher' : 'Deleted by the student'}. Only you can see it.</span>}
          {m.reported && <span className="bubble-note">You reported this</span>}
        </div>
        {items.length > 0 && <button type="button" className="bare bubble-more" aria-label={`What to do with the message from ${m.author}`} aria-expanded={menu} onClick={() => setMenu(menu ? null : m.id)}><Icon name="more" size={16} /></button>}
        {menu && (
          <div className="bubble-menu" ref={pop} role="menu">
            {items.map(([label, fn, tone]) => <button key={label} type="button" role="menuitem" className={`bare ${tone || ''}`} onClick={does(fn)}>{label}</button>)}
          </div>
        )}
      </div>
    </li>
  );
}

function Room({ id, title, many }) {
  const base = `/chat/${id}`;
  const [data, setData] = useState(null); // { room, students, pinned }
  const [messages, setMessages] = useState([]);
  const [newFrom, setNewFrom] = useState(null); // the first message that was unread when the chat was opened
  const [more, setMore] = useState(false);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [tag, setTag] = useState(() => { try { return Number(localStorage.getItem(tagKey(id))) || 0; } catch { return 0; } });
  const [only, setOnly] = useState(0); // show one subject
  const [menu, setMenu] = useState(null);
  const [people, setPeople] = useState(false); // the list of students is open
  const [below, setBelow] = useState(0); // new messages under the visible part
  const [scrolled, setScrolled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [offline, setOffline] = useState(false);
  const [closed, setClosed] = useState(''); // the student is no longer in this class
  const list = useRef(null);
  const input = useRef(null);
  const tagRow = useRef(null);
  const atEnd = useRef(true);
  const newest = useRef(0);
  const opened = useRef(false);
  const keepFrom = useRef(null); // height before older messages were added, to stay at the same place
  const live = useRef(true);

  const load = useCallback(async () => {
    try {
      const d = await api(`${base}/messages`);
      if (!live.current) return;
      const top = d.messages.at(-1)?.id || 0;
      if (!opened.current) {
        opened.current = true;
        setMore(d.more);
        const unread = d.messages.find((m) => m.id > d.read_to && !m.mine);
        if (unread && d.read_to) { setNewFrom(unread.id); atEnd.current = false; }
      } else if (!atEnd.current) {
        setBelow((n) => n + d.messages.filter((m) => m.id > newest.current && !m.mine).length);
      }
      if (top !== newest.current) window.dispatchEvent(new Event('nl-chat'));
      newest.current = top;
      setData({ room: { ...d.room, people: d.students }, students: d.students, pinned: d.pinned });
      setMessages((was) => {
        const start = d.messages[0]?.id ?? Infinity;
        return [...was.filter((m) => m.id < start), ...d.messages];
      });
      setOffline(false);
    } catch (e) {
      if (!live.current) return;
      if (e.status === 404) setClosed(e.message); else setOffline(true);
    }
  }, [base]);

  useEffect(() => {
    live.current = true;
    let timer;
    const tick = async () => {
      if (!document.hidden) await load();
      if (live.current) timer = setTimeout(tick, POLL);
    };
    tick();
    const back = () => { if (!document.hidden) load(); };
    document.addEventListener('visibilitychange', back);
    return () => { live.current = false; clearTimeout(timer); document.removeEventListener('visibilitychange', back); };
  }, [load]);

  useLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    if (keepFrom.current !== null) { el.scrollTop += el.scrollHeight - keepFrom.current; keepFrom.current = null; }
    else if (atEnd.current) el.scrollTop = el.scrollHeight;
  }, [messages, replyTo, only]);
  useLayoutEffect(() => { if (newFrom) list.current?.querySelector('.chat-new')?.scrollIntoView({ block: 'center' }); }, [newFrom]);

  useEffect(() => {
    if (!menu) return undefined;
    const close = (e) => { if (e.key === 'Escape' || (e.type === 'pointerdown' && !e.target.closest('.bubble-menu, .bubble-more'))) setMenu(null); };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', close); };
  }, [menu]);

  const act = async (path, method, body) => {
    setProblem('');
    try {
      await api(base + path, { method, body });
      await load();
      window.dispatchEvent(new Event('nl-chat'));
      return true;
    } catch (e) {
      setProblem(e.message);
      return false;
    }
  };
  const tags = data?.room.tags || [];
  const mine = tags.filter((t) => t.mine);
  const usable = mine.length ? mine : tags; // an admin teaches none of them and may use any
  const chosen = usable.find((t) => t.id === tag) || (usable.length === 1 ? usable[0] : null);
  const chosenId = chosen?.id;
  useEffect(() => { tagRow.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }, [chosenId]);
  const older = async () => {
    try {
      const d = await api(`${base}/messages?before=${messages[0].id}`);
      keepFrom.current = list.current.scrollHeight;
      setMore(d.more);
      setMessages((was) => [...d.messages.filter((m) => m.id < was[0].id), ...was]);
    } catch (e) { setProblem(e.message); }
  };
  const toEnd = () => { atEnd.current = true; setBelow(0); list.current.scrollTo({ top: list.current.scrollHeight, behavior: 'smooth' }); };
  const jump = (to) => {
    const el = document.getElementById(`m-${to}`);
    if (!el && only) { setOnly(0); setTimeout(() => jump(to), 50); return; }
    if (!el) { setProblem('That message is older. Press “Show older messages” to find it.'); return; }
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    el.classList.add('found');
    setTimeout(() => el.classList.remove('found'), 1600);
  };
  const pickTag = (t) => { setTag(t); setProblem(''); try { localStorage.setItem(tagKey(id), t); } catch { /* not remembered */ } };
  const reply = (m) => { setReplyTo(m); if (usable.some((t) => t.id === m.tag)) setTag(m.tag); input.current?.focus(); };
  const send = async (e) => {
    e?.preventDefault();
    if (busy || !text.trim()) return;
    if (!chosen) { setProblem('Choose the subject of your message first.'); return; }
    setBusy(true);
    atEnd.current = true;
    if (await act('/messages', 'POST', { body: text, tag: chosen.id, reply_to: replyTo?.id })) { setText(''); setReplyTo(null); setNewFrom(null); setBelow(0); if (only && only !== chosen.id) setOnly(0); }
    setBusy(false);
    input.current?.focus();
  };

  if (closed) return <p className="chat-blank">{closed}</p>;
  if (!data) return <p className="chat-blank">{offline ? 'The chat cannot be reached right now. Trying again…' : 'Loading…'}</p>;
  const { room, students, pinned } = data;
  const stop = !room.has_teacher ? 'This class has no teacher, so its chat is closed.'
    : !room.open ? (room.supervisor ? 'The chat is closed. Turn it on at the top to let the class write.' : 'The chat is closed. Your teacher can open it.')
      : room.muted && !room.supervisor ? 'Your teacher has muted you in this chat. You can still read it.' : '';
  const flagged = room.supervisor ? messages.filter((m) => m.reports > 0) : [];
  const shown = only ? messages.filter((m) => m.tag === only) : messages;
  // A teacher sees everything; messages about their own subject stand out.
  const marks = room.supervisor && mine.length > 0 && mine.length < tags.length;
  const mutedCount = students?.filter((s) => s.muted).length;

  return (
    <section className="chat-room" aria-label={title}>
      <header className="chat-top">
        {many && <Link to="/chat" className="icon-btn chat-back" aria-label="All chats"><Icon name="arrow" /></Link>}
        <Face name={title} room />
        <div className="grow">
          <b>{title}</b>
          <small>{room.supervisor ? `${count(students.length, 'student')}${mutedCount ? ` · ${mutedCount} muted` : ''}` : room.teacher_name ? `Teachers: ${room.teacher_name}` : ''}</small>
        </div>
        {room.supervisor && (
          <>
            <label className="chat-switch" title={room.open ? 'Students can write. Turn off to stop new messages.' : 'Students can only read.'}>
              <input type="checkbox" role="switch" checked={room.open} disabled={!room.has_teacher} onChange={() => act('', 'PATCH', { open: !room.open })} />
              <span aria-hidden="true" /> {room.open ? 'Open' : 'Closed'}
            </label>
            <button type="button" className={`icon-btn${people ? ' on' : ''}`} aria-label="Students" title="Students" aria-expanded={people} onClick={() => setPeople(!people)}><Icon name="users" /></button>
          </>
        )}
      </header>

      {tags.length > 1 && (
        <div className="chat-filter" role="group" aria-label="Show one subject">
          <button type="button" className="bare" aria-pressed={!only} onClick={() => setOnly(0)}>All</button>
          {[...tags].sort((a, b) => b.mine - a.mine).map((t) => (
            <button key={t.id} type="button" className="bare" style={{ '--c': `var(--line-${lineOf(t.subject || '')})` }} aria-pressed={only === t.id} onClick={() => { atEnd.current = true; setOnly(only === t.id ? 0 : t.id); }}>{tagName(room, t)}{marks && t.mine && <small> (yours)</small>}</button>
          ))}
        </div>
      )}
      {pinned && (
        <div className="chat-pin">
          <button type="button" className="bare" onClick={() => jump(pinned.id)}><b>Pinned message</b><span>{pinned.body}</span></button>
          {room.supervisor && <button type="button" className="icon-btn" aria-label="Unpin" onClick={() => act('/pin', 'DELETE')}><Icon name="x" size={16} /></button>}
        </div>
      )}
      {flagged.length > 0 && <button type="button" className="bare chat-flag" onClick={() => jump(flagged[0].id)}>⚠️ {count(flagged.length, 'reported message')}. Tap to check.</button>}

      <div className="chat-mid">
        <div className="chat-list" ref={list} tabIndex={0} role="log" aria-label="Class messages"
          onScroll={(e) => { const el = e.currentTarget; atEnd.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60; setScrolled(!atEnd.current); if (atEnd.current) setBelow(0); }}>
          {more && <button type="button" className="btn sm chat-older" onClick={older}>Show older messages</button>}
          {!room.supervisor && !more && <p className="chat-hint">{room.teacher_name ? `Your teachers (${room.teacher_name}) can read` : 'Teachers can read'} everything here, including deleted messages.</p>}
          {messages.length > 0 && !shown.length && <p className="chat-hint">No messages about this subject{more ? ' among the newest ones' : ' yet'}.</p>}
          {messages.length === 0 && <p className="chat-hint">No messages yet.{stop ? '' : room.supervisor ? ' Say hello to your class.' : ' Ask the first question.'}</p>}
          <ul className="plain">
            {shown.map((m, i) => {
              const before = shown[i - 1];
              const after = shown[i + 1];
              const newDay = !before || !sameDay(before.created_at, m.created_at);
              const joined = (x, y) => x && y && x.author === y.author && x.mine === y.mine && x.by_teacher === y.by_teacher && x.tag === y.tag && Math.abs(new Date(y.created_at) - new Date(x.created_at)) < 5 * 60000;
              return (
                <Fragment key={m.id}>
                  {newDay && <li className="chat-day"><span>{dayOf(m.created_at)}</span></li>}
                  {m.id === newFrom && <li className="chat-new"><span>New messages</span></li>}
                  <Message m={m} room={room} mark={marks && tagOf(room, m.tag)?.mine} act={act} menu={menu === m.id} setMenu={setMenu} onReply={reply} onJump={jump} canWrite={!stop}
                    first={newDay || m.id === newFrom || !joined(before, m)} last={!joined(m, after) || !sameDay(m.created_at, after.created_at)} />
                </Fragment>
              );
            })}
          </ul>
        </div>
        {scrolled && <button type="button" className="bare chat-down" aria-label={below ? `${count(below, 'new message')}, go to the end` : 'Go to the end'} onClick={toEnd}>{below > 0 && <span className="side-badge alert">{below}</span>}<Icon name="chevron" /></button>}
        {people && (
          <aside className="chat-people" aria-label="Students in this chat">
            <header><b>Students</b><button type="button" className="icon-btn" aria-label="Close the list" onClick={() => setPeople(false)}><Icon name="x" size={16} /></button></header>
            <p className="muted small">A muted student can read, but not write.</p>
            {students.length === 0 && <p className="muted small">No approved students yet.</p>}
            <ul className="plain">
              {students.map((s) => (
                <li key={s.id}>
                  <Face name={s.name} />
                  <span className="grow">{s.name}</span>
                  <button type="button" className={`btn sm${s.muted ? ' primary' : ''}`} aria-label={`${s.muted ? 'Unmute' : 'Mute'} ${s.name}`} onClick={() => act(`/mutes/${s.id}`, s.muted ? 'DELETE' : 'PUT')}>{s.muted ? 'Unmute' : 'Mute'}</button>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </div>

      {offline && <p className="chat-stop">No connection. New messages will show when it is back.</p>}
      {problem && <p className="chat-stop error" role="alert">{problem}</p>}
      {stop ? <p className="chat-stop">{stop}</p> : (
        <form className="chat-write" onSubmit={send}>
          {replyTo && (
            <div className="chat-replying">
              <span><b>Reply to {replyTo.author}</b><span>{replyTo.body}</span></span>
              <button type="button" className="icon-btn" aria-label="Do not reply" onClick={() => setReplyTo(null)}><Icon name="x" size={16} /></button>
            </div>
          )}
          {usable.length > 1 && (
            <div className="chat-tags" ref={tagRow} role="group" aria-label="Subject of your message">
              <span className="muted small">{chosen ? 'Subject:' : 'First choose the subject:'}</span>
              {usable.map((t) => <button key={t.id} type="button" className="bare" style={{ '--c': `var(--line-${lineOf(t.subject || '')})` }} aria-pressed={chosen === t} onClick={() => { pickTag(t.id); input.current?.focus(); }}>{tagName(room, t)}</button>)}
            </div>
          )}
          <textarea ref={input} rows={1} value={text} maxLength={MAX} aria-label="Your message" placeholder={chosen && tags.length > 1 ? `Message about ${tagName(room, chosen)}` : 'Message'}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Escape') setReplyTo(null); if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }} />
          <button type="submit" className="bare chat-send" aria-label="Send" disabled={busy || !text.trim()}><Icon name="send" size={20} /></button>
          {text.length > MAX - 100 && <small className="muted">{MAX - text.length} characters left</small>}
        </form>
      )}
    </section>
  );
}

// Class chat: one shared room per class, with a subject tag on every message. Students write in it; the class's teachers
// read and look after it, and see at once which messages are about their own subject.
export default function Chat() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const [rooms, setRooms] = useState(null);
  const [error, setError] = useState('');
  const [alerts, setAlerts] = useState(alertsPossible);
  useEffect(() => {
    let live = true;
    const load = () => api('/chat/rooms').then((d) => live && setRooms(d.rooms)).catch((e) => live && setError(e.message));
    load();
    const timer = setInterval(() => { if (!document.hidden) load(); }, 10000);
    window.addEventListener('nl-chat', load);
    return () => { live = false; clearInterval(timer); window.removeEventListener('nl-chat', load); };
  }, []);

  const many = rooms?.length > 1;
  // With several chats none opens by itself, because opening one marks its messages as read.
  const asked = Number(params.get('class'));
  const room = rooms?.find((r) => r.class_ids.includes(asked)) || (many ? null : rooms?.[0]);
  const label = (r) => (rooms.some((x) => x !== r && x.name === r.name) && r.grade ? `${r.name} (grade ${r.grade})` : r.name);
  const sorted = [...(rooms || [])].sort((a, b) => new Date(b.last?.created_at || 0) - new Date(a.last?.created_at || 0));
  if (!rooms) return error ? <p className="error">{error}</p> : <p className="muted">Loading…</p>;
  if (!rooms.length) return <p className="card muted">{isTeacher(user) ? 'You have no classes yet. Make a class first, then open its chat here.' : 'You are not in a class yet. Ask your teacher to add you.'}</p>;
  return (
    <div className={`tg${many ? ' many' : ''}${room ? ' open' : ''}`}>
      {many && (
        <nav className="tg-list" aria-label="Class chats">
          <h1>Chats</h1>
          {alerts && isTeacher(user) && (
            <button type="button" className="bare tg-alerts" onClick={async () => { await askForAlerts(); setAlerts(alertsPossible()); }}>🔔 <span><b>Turn on alerts</b><small>See new messages while you work in another tab.</small></span></button>
          )}
          {sorted.map((r) => (
            <Link key={r.id} to={`/chat?class=${r.id}`} className={r === room ? 'on' : ''} aria-current={r === room ? 'page' : undefined}>
              <Face name={label(r)} big room />
              <span className="tg-line">
                <span><b>{label(r)}</b>{r.last && <time>{shortDay(r.last.created_at)}</time>}</span>
                <span>
                  <small>{r.last ? <>{r.tags.length > 1 && tagOf(r, r.last.tag) && <Tag room={r} t={tagOf(r, r.last.tag)} />} {r.last.mine ? 'You' : r.last.author.split(' ')[0]}: {r.last.body}</> : r.open ? 'No messages yet' : 'Chat is closed'}</small>
                  {r.reports > 0 && <span className="side-badge alert" title="Reported messages">⚠ {r.reports}</span>}
                  {r.unread > 0 && r !== room && <span className={`side-badge ${r.supervisor && r.mine.length && !r.unread_mine ? 'tg-other' : 'tg-unread'}`} title={r.supervisor && r.unread_mine ? `${r.unread_mine} about your subject` : undefined}>{r.unread}</span>}
                </span>
              </span>
            </Link>
          ))}
        </nav>
      )}
      {room ? <Room key={room.id} id={room.id} title={label(room)} many={many} /> : <p className="chat-blank tg-pick">Choose a chat to start.</p>}
    </div>
  );
}
