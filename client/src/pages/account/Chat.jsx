import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { isTeacher, useAuth } from '../../lib/auth.jsx';
import PageBar from '../../components/PageBar.jsx';
import { shortSubject } from '../../lib/subjects.js';
import '../../styles/chat.css';

const POLL = 4000; // new messages are fetched this often while the page is visible
const MAX = 500;

const clock = (at) => new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const dayOf = (at) => {
  const d = new Date(at);
  return d.toDateString() === new Date().toDateString() ? 'Today' : d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
};

function Message({ m, room, act }) {
  const { supervisor } = room;
  const flagged = supervisor && m.reports > 0;
  const gone = m.removed && !supervisor;
  return (
    <li className="msg">
      <time dateTime={m.created_at}>{clock(m.created_at)}</time>
      <div className={`msg-card${m.by_teacher ? ' teacher' : ''}${flagged ? ' flagged' : ''}${m.removed ? ' gone' : ''}`}>
        <div className="msg-head">
          <b>{m.author}</b>
          {m.by_teacher && <span className="msg-tag">Teacher</span>}
          {flagged && <span className="msg-tag warn">Reported by {m.reports} student{m.reports === 1 ? '' : 's'}</span>}
          {supervisor && m.removed && <span className="msg-tag">{m.removed_by_teacher ? 'Removed by a teacher' : 'Removed by the student'}</span>}
          <span className="msg-actions">
            {flagged && <button type="button" className="link" onClick={() => act(`/messages/${m.id}/keep`, 'POST')}>{m.removed ? 'Mark as checked' : 'Keep'}</button>}
            {!m.removed && (supervisor || m.mine) && (
              <button type="button" className="link bad" aria-label={`Remove the message from ${m.author}`}
                onClick={() => window.confirm('Remove this message? Students will not see it any more.') && act(`/messages/${m.id}`, 'DELETE')}>Remove</button>
            )}
            {!supervisor && !m.mine && !m.by_teacher && !m.removed && (m.reported
              ? <span className="muted">Reported</span>
              : <button type="button" className="link" aria-label={`Report the message from ${m.author}`}
                onClick={() => window.confirm('Report this message to your teacher? Your classmates will not be told.') && act(`/messages/${m.id}/report`, 'POST')}>Report</button>)}
          </span>
        </div>
        <p>{gone ? 'Message removed' : m.body}</p>
      </div>
    </li>
  );
}

function Room({ id }) {
  const base = `/chat/${id}`;
  const [data, setData] = useState(null); // { room, students }
  const [messages, setMessages] = useState([]);
  const [more, setMore] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [offline, setOffline] = useState(false);
  const [closed, setClosed] = useState(''); // the student is no longer in this class
  const list = useRef(null);
  const atEnd = useRef(true);
  const keepFrom = useRef(null); // height before older messages were added, to stay at the same place
  const live = useRef(true);

  const load = useCallback(async () => {
    try {
      const d = await api(`${base}/messages`);
      if (!live.current) return;
      setData((was) => { if (!was) setMore(d.more); return { room: d.room, students: d.students }; });
      setMessages((was) => {
        const first = d.messages[0]?.id ?? Infinity;
        const newest = was.at(-1)?.id;
        if (newest !== d.messages.at(-1)?.id) window.dispatchEvent(new Event('nl-chat'));
        return [...was.filter((m) => m.id < first), ...d.messages];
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
  }, [messages]);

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
  const older = async () => {
    try {
      const d = await api(`${base}/messages?before=${messages[0].id}`);
      keepFrom.current = list.current.scrollHeight;
      setMore(d.more);
      setMessages((was) => [...d.messages.filter((m) => m.id < was[0].id), ...was]);
    } catch (e) { setProblem(e.message); }
  };
  const send = async (e) => {
    e?.preventDefault();
    if (busy || !text.trim()) return;
    setBusy(true);
    atEnd.current = true;
    if (await act('/messages', 'POST', { body: text })) setText('');
    setBusy(false);
  };

  if (closed) return <p className="panel muted">{closed}</p>;
  if (!data) return <p className="panel muted">{offline ? 'The chat cannot be reached right now. Trying again…' : 'Loading…'}</p>;
  const { room, students } = data;
  const stop = !room.has_teacher ? 'This class has no teacher, so its chat is closed.'
    : !room.open ? (room.supervisor ? 'The chat is closed. Open it to let the class write.' : 'The chat is closed. Your teacher can open it.')
      : room.muted && !room.supervisor ? 'Your teacher has muted you in this chat. You can still read it.' : '';

  return (
    <div className={`panel chat${room.supervisor ? ' with-side' : ''}`}>
      <section className="chat-main" aria-label="Messages">
        {!room.supervisor && <p className="muted small chat-note">{room.teacher_name ? `Your teacher, ${room.teacher_name}, can read` : 'Teachers can read'} everything written here, including removed messages.</p>}
        <div className="chat-list" ref={list} tabIndex={0} role="log" aria-label="Class messages"
          onScroll={(e) => { const el = e.currentTarget; atEnd.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60; }}>
          {more && <button type="button" className="btn sm chat-older" onClick={older}>Show older messages</button>}
          {messages.length === 0 && <p className="muted chat-empty">No messages yet.{room.open && !stop ? ' Ask the first question.' : ''}</p>}
          <ul className="plain">
            {messages.map((m, i) => [
              (i === 0 || dayOf(messages[i - 1].created_at) !== dayOf(m.created_at)) && <li key={`day-${m.id}`} className="chat-day">{dayOf(m.created_at)}</li>,
              <Message key={m.id} m={m} room={room} act={act} />,
            ])}
          </ul>
        </div>
        {offline && <p className="notice">No connection. New messages will show when it is back.</p>}
        {problem && <p className="error" role="alert">{problem}</p>}
        {stop ? <p className="chat-stop">{stop}</p> : (
          <form className="chat-write" onSubmit={send}>
            <textarea rows={1} value={text} maxLength={MAX} aria-label="Your message"
              placeholder={room.supervisor ? 'Write to the class' : 'Ask your class a question'}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }} />
            <button type="submit" className="btn primary" disabled={busy || !text.trim()}>Send</button>
            {text.length > MAX - 100 && <small className="muted">{MAX - text.length} characters left</small>}
          </form>
        )}
      </section>
      {room.supervisor && (
        <aside className="chat-side" aria-label="Chat controls">
          <section className="panel">
            <h2>{room.open ? 'The chat is open' : 'The chat is closed'}</h2>
            <p className="muted small">{room.open ? 'Close it to stop new messages. Everyone can still read.' : 'Students can read it, but nobody can write.'}</p>
            <button type="button" className={`btn${room.open ? '' : ' primary'}`} disabled={!room.has_teacher} onClick={() => act('', 'PATCH', { open: !room.open })}>
              {room.open ? 'Close the chat' : 'Open the chat'}
            </button>
          </section>
          <section className="panel">
            <h2>Students</h2>
            {students.length === 0 && <p className="muted small">No approved students yet.</p>}
            <ul className="plain chat-people">
              {students.map((s) => (
                <li key={s.id}>
                  <span>{s.name}{s.muted && <small className="muted"> (muted)</small>}</span>
                  <button type="button" className={`link${s.muted ? ' bad' : ''}`} aria-label={`${s.muted ? 'Unmute' : 'Mute'} ${s.name}`}
                    onClick={() => act(`/mutes/${s.id}`, s.muted ? 'DELETE' : 'PUT')}>{s.muted ? 'Unmute' : 'Mute'}</button>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      )}
    </div>
  );
}

// Class chat: one shared room per class. Students write in it; the class's teacher reads and looks after it.
export default function Chat() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const [rooms, setRooms] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    const load = () => api('/chat/rooms').then((d) => live && setRooms(d.rooms)).catch((e) => live && setError(e.message));
    load();
    window.addEventListener('nl-chat', load);
    return () => { live = false; window.removeEventListener('nl-chat', load); };
  }, []);

  const room = rooms?.find((r) => r.id === Number(params.get('class'))) || rooms?.[0];
  const label = (r) => (r.subject_name && (!isTeacher(user) || rooms.some((x) => x !== r && x.name === r.name)) ? `${r.name} ${shortSubject(r.subject_name)}` : r.name);
  return (
    <div className="board">
      <PageBar title="Class chat" label="Class chats"
        tabs={(rooms || []).map((r) => ({ to: `/chat?class=${r.id}`, label: label(r), on: r === room, badge: r === room ? 0 : r.reports || r.unread }))} />
      {!rooms && (error ? <p className="error">{error}</p> : <p className="panel muted">Loading…</p>)}
      {rooms && !room && <p className="panel muted">{isTeacher(user) ? 'You have no classes yet. Make a class first, then open its chat here.' : 'You are not in a class yet. Ask your teacher to add you.'}</p>}
      {room && <Room key={room.id} id={room.id} />}
    </div>
  );
}
