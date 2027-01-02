import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { useAuth } from '../../lib/auth.jsx';
import { loadBank } from '../../lib/banks.js';
import { dayTime } from '../../lib/catalog.js';
import { makeMock, saveTest } from '../../lib/tests.js';
import Avatar from '../../components/Avatar.jsx';
import Icon from '../../components/Icon.jsx';
import NoteText from '../../components/NoteText.jsx';
import PhysicsFigure from '../../components/PhysicsFigure.jsx';
import PageBar from '../../components/PageBar.jsx';
import '../../styles/group.css';
import { CardSession } from '../study/Flashcards.jsx';
import { askYes } from '../../components/Ask.jsx';

// The private study group of teachers who prepare for AS Physics. Everything comes from /physics-group, which answers
// "not found" to everybody who is not a member.
const BASE = '/physics-group';
const TABS = [['', 'Today'], ['plan', 'Plan'], ['practise', 'Practise'], ['notes', 'Notes and cards'], ['chat', 'Chat'], ['members', 'Members']];
const at = (date) => new Date(`${date}T00:00:00Z`);
const say = (date, options) => at(date).toLocaleDateString('en-GB', { timeZone: 'UTC', ...options });
const longDay = (date) => say(date, { weekday: 'long', day: 'numeric', month: 'long' });
const shortDay = (date) => say(date, { weekday: 'short', day: 'numeric', month: 'short' });
const daysTo = (from, to) => Math.round((at(to) - at(from)) / 86400000);
const isWork = (i) => Object.keys(i.parts).length > 0;
const isDone = (i) => isWork(i) && Object.values(i.parts).every(Boolean);

export default function PhysicsGroup() {
  const { tab = '' } = useParams();
  const [me, setMe] = useState(null);
  const [error, setError] = useState('');
  const load = useCallback(() => api(`${BASE}/me`).then(setMe).catch((e) => setError(e.status === 404 ? 'Page not found.' : e.message)), []);
  useEffect(() => { load(); }, [load, tab]);
  if (error) return <p className="error">{error}</p>;
  if (!me) return <p className="muted">Loading…</p>;
  if (!me.member) return me.can_start ? <Start onStarted={() => { load(); window.dispatchEvent(new Event('nl-group')); }} /> : <p className="error">Page not found.</p>;
  const Page = { plan: PlanPage, practise: PractisePage, notes: NotesPage, cards: CardsPage, chat: ChatPage, members: MembersPage }[tab] || TodayPage;
  return (
    <div className="board group">
      <PageBar title="AS Physics group" label="Parts of the group"
        tabs={TABS.map(([t, label]) => ({ to: t ? `/physics-group/${t}` : '/physics-group', label, on: t === tab || (t === 'notes' && tab === 'cards'), badge: t === 'chat' && tab !== 'chat' ? me.unread : 0 }))} />
      <Page />
    </div>
  );
}

function Start({ onStarted }) {
  const [error, setError] = useState('');
  return (
    <div className="board group">
      <PageBar title="AS Physics group" />
      <section className="panel stack">
        <p>A private group for teachers who are going to take AS Physics in May and June 2027: a plan for each day, videos, notes, flashcards, past paper questions and a chat.</p>
        <p>Only the people you add can see it. You can add them after you start it.</p>
        <div className="row"><button type="button" className="btn primary" onClick={() => api(`${BASE}/start`, { method: 'POST' }).then(onStarted).catch((e) => setError(e.message))}>Start the group</button></div>
        {error && <p className="error">{error}</p>}
      </section>
    </div>
  );
}

// The plan with my ticks. tick and move change it here at once and on the server.
function usePlan() {
  const [plan, setPlan] = useState(null);
  const [error, setError] = useState('');
  const load = useCallback(() => api(`${BASE}/plan`).then((p) => { setPlan(p); setError(''); }).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);
  const change = (path, body, edit) => {
    setPlan((p) => ({ ...p, items: p.items.map((i) => (i.key === body.item ? { ...i, ...edit(i) } : i)) }));
    api(`${BASE}/${path}`, { method: 'PUT', body }).catch((e) => { load(); setError(e.message); });
  };
  return {
    plan, error,
    tick: (item, part, done) => change('done', { item: item.key, part, done }, (i) => ({ parts: { ...i.parts, [part]: done } })),
    move: (item, date) => change('move', { item: item.key, date }, (i) => ({ date: date || i.planned })),
  };
}

function TodayPage() {
  const p = usePlan();
  const [early, setEarly] = useState(false);
  if (!p.plan) return p.error ? <p className="error">{p.error}</p> : <p className="muted">Loading…</p>;
  const { items, today } = p.plan;
  const now = items.filter((i) => i.date === today);
  const missed = items.filter((i) => isWork(i) && i.date < today && !isDone(i));
  const next = [...items].sort((a, b) => a.date.localeCompare(b.date)).find((i) => i.date > today && isWork(i) && !isDone(i));
  const exam = items.find((i) => i.kind === 'exam' && i.date >= today);
  return (
    <>
      {p.error && <p className="error">{p.error}</p>}
      <p className="group-date"><b>{longDay(today)}</b>{exam && <span>{exam.title}: {daysTo(today, exam.date) === 0 ? 'today' : `in ${daysTo(today, exam.date)} days`} ({say(exam.date, { day: 'numeric', month: 'long' })})</span>}</p>
      {now.map((i) => <section className="panel" key={i.key}><ItemHead item={i} />{isWork(i) ? <Steps item={i} plan={p} noteHere /> : <p>{i.kind === 'exam' ? 'Good luck!' : 'Ask the exams officer that everybody is entered.'}</p>}</section>)}
      {!now.length && <section className="panel"><p>{today < items[0].date ? `The plan starts on ${longDay(items[0].date)}.` : 'Nothing is planned for today.'}</p></section>}
      {next && (!now.length || now.every(isDone)) && (
        <section className="panel">
          <div className="row spread"><div><span className="muted small">Next, on {longDay(next.date)}</span><ItemHead item={next} /></div>
            {!early && <button type="button" className="btn" onClick={() => setEarly(true)}>Start early</button>}</div>
          {early && <Steps item={next} plan={p} noteHere />}
        </section>
      )}
      {[...now, ...(early && next && (!now.length || now.every(isDone)) ? [next] : [])].filter((i) => i.kind === 'day').map((i) => <DayNote key={i.key} day={i.n} />)}
      {missed.length > 0 && (
        <section className="panel" aria-labelledby="missed-h">
          <h2 id="missed-h">Not finished yet</h2>
          <p className="muted small">Move a day to today, or to another day on the Plan page. Saturdays are free for this.</p>
          <ul className="plain group-list">
            {missed.slice(-8).reverse().map((i) => (
              <li key={i.key}>
                <span className="grow"><b>{i.title}</b> <small className="muted">{shortDay(i.date)} · {left(i)}</small></span>
                <button type="button" className="btn sm" onClick={() => p.move(i, today)}>Do it today</button>
              </li>
            ))}
          </ul>
          {missed.length > 8 && <p><Link to="/physics-group/plan">{missed.length - 8} more on the Plan page</Link></p>}
        </section>
      )}
    </>
  );
}

const KINDS = { review: 'Review', lab: 'Practical', mock: 'Timed paper', exam: 'Exam', deadline: 'Deadline' };
const left = (i) => { const v = Object.values(i.parts); const n = v.filter(Boolean).length; return n === v.length ? 'finished' : `${n} of ${v.length} done`; };

function ItemHead({ item }) {
  return <header className="group-head"><h2>{item.title}</h2>{item.aim && <p className="muted">{item.aim}</p>}</header>;
}

// The steps of one day. A step is ticked by hand, except the questions, which tick themselves, and the cards after a round.
function Steps({ item, plan, noteHere = false }) {
  const q = item.questions;
  const rows = {
    video: ['Watch', <Videos key="v" best={item.best} list={item.videos} />],
    note: ['Read the note', noteHere && item.kind === 'day' ? <button key="n" type="button" className="btn sm" onClick={() => document.getElementById(`note-${item.n}`)?.scrollIntoView({ behavior: 'smooth' })}>Go to the note</button> : <Link key="n" className="btn sm" to={`/physics-group/notes?day=${item.n}`}>Open the note</Link>],
    cards: ['Flashcards', <Link key="c" className="btn sm" to={`/physics-group/cards?${item.n ? `day=${item.n}&` : ''}item=${item.key}`}>{item.n ? 'Learn the cards' : 'Cards that are due'}</Link>],
    questions: q && [`Questions: ${q.tried} of ${q.total} answered${q.tried ? `, ${q.earned} of ${q.marks} marks` : ''}`, <SetButton key="q" set={`d${item.n}`} label={!q.tried ? 'Start' : q.tried < q.total ? 'Go on' : 'Look again'} />],
    mistakes: item.kind === 'mock'
      ? ['Go through the marks you lost', <span key="m" className="muted small">Open your test again under Practise and read the mark scheme beside your answers.</span>]
      : ['My mistakes', <SetButton key="m" set="mistakes" label="Try them again" empty="No mistakes are waiting." />],
    mix: ['Ten mixed questions', <SetButton key="x" set={`x-${item.planned}`} label="Start" />],
    practice: ['Try it yourself', <span key="p" className="muted small">Do it with school equipment, or finish a day you missed. This site has no Paper 3 questions.</span>],
    paper: ['Do the paper in one sitting', <MockButton key="t" item={item} />],
  };
  return (
    <ul className="plain group-steps">
      {Object.entries(item.parts).map(([part, done]) => (
        <li key={part} className={done ? 'done' : ''}>
          {part === 'questions' ? <span className={`group-tick${done ? ' on' : ''}`} title="Ticks itself when every question is answered">{done && <Icon name="check" size={15} />}</span>
            : <button type="button" className={`group-tick${done ? ' on' : ''}`} aria-pressed={done} aria-label={`${rows[part][0]}: done`} onClick={() => plan.tick(item, part, !done)}>{done && <Icon name="check" size={15} />}</button>}
          <b>{rows[part][0]}</b>
          <div className="group-do">{rows[part][1]}</div>
        </li>
      ))}
    </ul>
  );
}

// The player opens in the page; YouTube is asked for nothing before that.
// best: one short video that explains the topic, to watch first. The others go deeper and solve exam questions.
function Videos({ best, list }) {
  const [open, setOpen] = useState(null);
  const row = ([id, title, length, channel]) => (
        <div key={id}>
          <button type="button" className="link" aria-expanded={open === id} onClick={() => setOpen(open === id ? null : id)}>{title}</button> <small className="muted">{length}{channel && `, ${channel}`}</small>
          {open === id && (
            <>
              <iframe src={`https://www.youtube-nocookie.com/embed/${id}?rel=0`} title={title} allow="fullscreen; encrypted-media; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
              <a className="small" href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noopener noreferrer">Open on YouTube</a>
            </>
          )}
        </div>
  );
  if (!best) return <div className="group-videos">{list.map(row)}</div>;
  return (
    <div className="group-videos">
      <p className="group-first">Watch this first</p>
      {row(best)}
      <p className="muted small">For more detail and exam questions</p>
      {list.map(row)}
    </div>
  );
}

// The note of a day, under its steps.
function DayNote({ day }) {
  const [notes, error] = useNotes();
  const n = notes?.find((x) => x.from <= day && day <= x.to);
  if (error) return <p className="error">{error}</p>;
  if (!n) return null;
  return (
    <article className="note group-note" id={`note-${day}`}>
      <h2>{n.title}</h2>
      <NoteText figure={PhysicsFigure}>{n.body}</NoteText>
      <p><Link className="btn" to={`/physics-group/cards?day=${day}&item=d${day}`}>Now learn the cards</Link></p>
    </article>
  );
}

// Opens a list of questions at the first one without an answer.
function SetButton({ set, label, empty, primary = true }) {
  const navigate = useNavigate();
  const [note, setNote] = useState('');
  const go = async () => {
    try {
      const { questions } = await api(`${BASE}/sets/${set}`);
      const first = questions.find((q) => q.awarded === null) || questions[0];
      if (first) navigate(`/question/${first.id}?set=${set}`);
      else setNote(empty || 'There are no questions here yet.');
    } catch (e) { setNote(e.message); }
  };
  return <><button type="button" className={`btn sm${primary ? ' primary' : ''}`} onClick={go}>{label}</button>{note && <span className="muted small" role="status"> {note}</span>}</>;
}

function MockButton({ item, label = 'Start the clock' }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const go = async () => {
    try {
      const test = makeMock({ code: '9702', paper: item.paper, exam: item.exam, bank: await loadBank(item.paper) });
      if (!test.items.length) throw new Error('This paper is not on the site.');
      if (!(await askYes(`${item.title}: ${test.minutes} minutes. The clock starts now. Ready?`))) return;
      if (!saveTest(user.id, test)) throw new Error('This browser cannot save a test. Open the site in a normal window.');
      navigate(`/test/${test.id}`);
    } catch (e) { setError(e.message); }
  };
  return <><button type="button" className="btn sm primary" onClick={go}>{label}</button>{error && <span className="error small"> {error}</span>}</>;
}

// --- Plan: week by week, with what everybody has finished ---
function PlanPage() {
  const p = usePlan();
  const [open, setOpen] = useState(null);
  if (!p.plan) return p.error ? <p className="error">{p.error}</p> : <p className="muted">Loading…</p>;
  const { items, today, members, me } = p.plan;
  const monday = (d) => { const x = at(d); x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7)); return x.toISOString().slice(0, 10); };
  const weeks = new Map();
  [...items].sort((a, b) => a.date.localeCompare(b.date)).forEach((i) => { const w = monday(i.date); weeks.set(w, [...(weeks.get(w) || []), i]); });
  const list = [...weeks];
  const firstWeek = list[0][0];
  const planned = items.filter((i) => isWork(i) && i.planned < today).length;
  const last = items[items.length - 1].date;
  return (
    <>
      {p.error && <p className="error">{p.error}</p>}
      <section className="panel" aria-labelledby="who-h">
        <h2 id="who-h">How far everybody is</h2>
        <div className="table-wrap"><table className="table">
          <thead><tr><th>Name</th><th className="num">Days finished</th><th className="num">Questions answered</th></tr></thead>
          <tbody>{members.map((m) => <tr key={m.id}><td>{m.name}{m.id === me && ' (you)'}</td><td className="num">{m.finished.length}{planned > 0 && ` of ${planned} so far`}</td><td className="num">{m.tried}</td></tr>)}</tbody>
        </table></div>
        <p className="muted small">Members see how far the others are, never their marks.</p>
      </section>
      {list.map(([week, rows]) => {
        const n = daysTo(firstWeek, week) / 7 + 1;
        const past = rows.every((i) => i.date < today);
        return (
          <details className="panel group-week" key={week} open={!past && daysTo(today, week) < 7}>
            <summary><b>Week {n}</b> <span className="muted">{say(week, { day: 'numeric', month: 'long' })} · {[...new Set(rows.filter((i) => i.kind === 'exam').map((i) => i.title))].join(', ') || rows.find((i) => i.kind === 'day')?.title.replace(/ \(.*/, '') || 'Timed papers and review'}</span>
              <span className="group-count">{rows.filter(isDone).length} / {rows.filter(isWork).length}</span></summary>
            <ul className="plain group-list">
              {rows.map((i) => {
                const others = members.filter((m) => m.id !== me && m.finished.includes(i.key));
                return (
                  <li key={i.key} className={`${i.date === today ? 'now' : ''}${i.kind === 'exam' ? ' exam' : ''}`}>
                    <span className="group-day">{shortDay(i.date)}</span>
                    <span className="grow">
                      {isWork(i) ? <button type="button" className="link" aria-expanded={open === i.key} onClick={() => setOpen(open === i.key ? null : i.key)}>{i.title}</button> : <b>{i.title}</b>}
                      {KINDS[i.kind] && i.kind !== 'review' && <small className="muted"> {KINDS[i.kind]}</small>}
                      {i.date !== i.planned && <small className="muted"> moved from {shortDay(i.planned)}</small>}
                      {others.length > 0 && <small className="muted group-others">Finished: {others.map((m) => m.name).join(', ')}</small>}
                    </span>
                    {isWork(i) && <span className={`small ${isDone(i) ? 'ok-text' : 'muted'}`}>{left(i)}</span>}
                    {open === i.key && (
                      <div className="group-open">
                        <Steps item={i} plan={p} />
                        <label className="group-move">Move it to <input type="date" min={today} max={last} value={i.date} onChange={(e) => e.target.value >= today && e.target.value <= last && p.move(i, e.target.value)} /></label>
                        {i.date !== i.planned && <button type="button" className="link small" onClick={() => p.move(i, null)}>Put it back</button>}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </details>
        );
      })}
    </>
  );
}

// --- Practise ---
function PractisePage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const { plan } = usePlan();
  useEffect(() => { api(`${BASE}/practice`).then(setData).catch((e) => setError(e.message)); }, []);
  if (error) return <p className="error">{error}</p>;
  if (!data || !plan) return <p className="muted">Loading…</p>;
  const mocks = plan.items.filter((i) => i.kind === 'mock');
  return (
    <>
      <section className="panel row spread">
        <div><h2>My mistakes</h2><p className="muted">{data.mistakes ? `${data.mistakes} to try again. A question you got wrong comes back once more after two weeks.` : 'Nothing is waiting. Questions you get wrong come here the next day.'}</p></div>
        {data.mistakes > 0 && <SetButton set="mistakes" label="Try them again" />}
      </section>
      <section className="panel" aria-labelledby="topics-h">
        <h2 id="topics-h">By topic</h2>
        <div className="table-wrap"><table className="table group-topics">
          <thead><tr><th>Topic</th><th>Paper 1, multiple choice</th><th>Paper 2, written</th><th>More videos</th></tr></thead>
          <tbody>{data.chapters.map((c) => (
            <tr key={c.number}>
              <td>{c.number}. {c.name}</td>
              {c.papers.map((x, n) => <td key={x.paper} data-paper={`Paper ${n + 1}`}><SetButton set={`t-${x.paper}-${c.number}`} label="Open" primary={false} /> <small className="muted">{x.tried} of {x.questions}{x.marks > 0 && ` · ${Math.round((x.earned / x.marks) * 100)}%`}</small></td>)}
              <td><a href={`https://www.youtube.com/playlist?list=${c.playlist}`} target="_blank" rel="noopener noreferrer">Playlist</a></td>
            </tr>
          ))}</tbody>
        </table></div>
      </section>
      <section className="panel" aria-labelledby="timed-h">
        <h2 id="timed-h">Timed papers</h2>
        <p className="muted small">The papers of 2025 are kept for here, so that you see them for the first time with the clock running. <Link to="/tools/9702">Your finished tests</Link> are on the Practice tools page, in this browser only.</p>
        <ul className="plain group-list">{mocks.map((m) => (
          <li key={m.key}><span className="grow"><b>{m.title}</b> <small className="muted">planned for {shortDay(m.date)}{m.parts.paper && ', done'}</small></span><MockButton item={m} label="Start" /></li>
        ))}</ul>
      </section>
    </>
  );
}

// --- Notes and flashcards ---
let kept = null; // the notes, fetched once
function useNotes() {
  const [notes, setNotes] = useState(kept);
  const [error, setError] = useState('');
  useEffect(() => { if (!kept) api(`${BASE}/notes`).then((d) => { kept = d.notes; setNotes(kept); }).catch((e) => setError(e.message)); }, []);
  return [notes, error];
}

function NotesPage() {
  const [params] = useSearchParams();
  const [notes, notesError] = useNotes();
  const [decks, setDecks] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api(`${BASE}/cards`).then((d) => setDecks(d.decks)).catch((e) => setError(e.message));
  }, []);
  const day = Number(params.get('day'));
  useEffect(() => { window.scrollTo(0, 0); }, [day]);
  if (error || notesError) return <p className="error">{error || notesError}</p>;
  if (!notes || !decks) return <p className="muted">Loading…</p>;
  const index = day ? notes.findIndex((n) => n.from <= day && day <= n.to) : -1;
  if (index >= 0) {
    const n = notes[index];
    const link = (x, text) => (x ? <Link className="btn" to={`/physics-group/notes?day=${x.from}`}>{text}{x.title}</Link> : <span />);
    return (
      <article className="note">
        <header className="note-head"><Link to="/physics-group/notes">All notes</Link><h1>{n.title}</h1><p className="muted">{decks.find((d) => d.chapter === n.chapter).name}</p></header>
        <NoteText figure={PhysicsFigure}>{n.body}</NoteText>
        <p><Link className="btn primary" to={`/physics-group/cards?day=${day}`}>Learn the cards of this note</Link></p>
        <footer className="row spread note-nav">{link(notes[index - 1], '← ')}{link(notes[index + 1], '→ ')}</footer>
      </article>
    );
  }
  return (
    <>
      <p className="notice">Claude wrote these notes and cards from the official syllabus. A physics teacher has not checked them yet. If something looks wrong, say so in the chat.</p>
      {decks.map((d) => (
        <section className="panel" key={d.chapter}>
          <div className="row spread"><h2>{d.chapter}. {d.name}</h2>
            <span><small className="muted">{d.known} of {d.cards} cards known </small>{d.due > 0 ? <Link className="btn sm" to={`/physics-group/cards?chapter=${d.chapter}`}>{d.due} to learn</Link> : <small className="muted">none due today</small>}</span></div>
          <ul className="plain group-notes">{notes.filter((n) => n.chapter === d.chapter).map((n) => <li key={n.from}><Link to={`/physics-group/notes?day=${n.from}`}>{n.title}</Link></li>)}</ul>
        </section>
      ))}
    </>
  );
}

function CardsPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [cards, setCards] = useState(null);
  const [error, setError] = useState('');
  const item = params.get('item');
  const query = ['day', 'chapter'].filter((k) => params.get(k)).map((k) => `${k}=${encodeURIComponent(params.get(k))}`).join('&');
  useEffect(() => { setCards(null); api(`${BASE}/cards?${query}`).then((d) => setCards(d.cards)).catch((e) => setError(e.message)); }, [query]);
  const review = useCallback((card, known) => { api(`${BASE}/cards/${card.id}`, { method: 'POST', body: { known } }).catch((e) => setError(e.message)); }, []);
  const finished = useCallback(() => { if (item) api(`${BASE}/done`, { method: 'PUT', body: { item, part: 'cards', done: true } }).catch((e) => setError(e.message)); }, [item]);
  if (error) return <p className="error">{error}</p>;
  if (!cards) return <p className="muted">Loading…</p>;
  return <CardSession cards={cards} onReview={review} onFinish={finished} back={item ? 'Back to the day' : undefined} onExit={() => navigate(item ? -1 : '/physics-group/notes')} />;
}

// --- Chat ---
function ChatPage() {
  const { user } = useAuth();
  const [messages, setMessages] = useState(null);
  const [lead, setLead] = useState(false);
  const [more, setMore] = useState(false);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const end = useRef(null);
  const newest = messages?.[messages.length - 1]?.id;
  const load = useCallback(async () => {
    try {
      const d = await api(`${BASE}/messages`);
      // Older messages that were opened stay; the newest page replaces what it covers, so removed ones go.
      setMessages((old) => [...(old || []).filter((m) => d.more && m.id < d.messages[0].id), ...d.messages]);
      setMore((was) => was || d.more);
      window.dispatchEvent(new Event('nl-group'));
    } catch (e) { setError(e.message); }
  }, []);
  useEffect(() => {
    load();
    api(`${BASE}/plan`).then((p) => setLead(p.lead)).catch(() => {});
    const timer = setInterval(() => !document.hidden && load(), 8000);
    return () => clearInterval(timer);
  }, [load]);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [newest]);
  const older = async () => {
    try {
      const d = await api(`${BASE}/messages?before=${messages[0].id}`);
      setMessages((now) => [...d.messages, ...now]);
      setMore(d.more);
    } catch (e) { setError(e.message); }
  };
  const send = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setError('');
    try { await api(`${BASE}/messages`, { method: 'POST', body: { body: text } }); setText(''); await load(); } catch (err) { setError(err.message); }
  };
  const remove = async (m) => {
    if (!(await askYes('Delete this message for everybody?'))) return;
    try { await api(`${BASE}/messages/${m.id}`, { method: 'DELETE' }); setMessages((now) => now.filter((x) => x.id !== m.id)); } catch (e) { setError(e.message); }
  };
  if (!messages) return error ? <p className="error">{error}</p> : <p className="muted">Loading…</p>;
  return (
    <section className="panel group-chat">
      {more && <button type="button" className="btn sm" onClick={older}>Older messages</button>}
      {!messages.length && <p className="muted">No messages yet. Ask about a question, or tell the others which video helped.</p>}
      <ul className="plain">
        {messages.map((m) => (
          <li key={m.id}>
            <Avatar id={m.user_id} name={m.name} size="sm" />
            <div className="grow"><b>{m.user_id === user.id ? 'You' : m.name}</b> <small className="muted">{dayTime(m.created_at)}</small><p>{m.body}</p></div>
            {(m.user_id === user.id || lead) && <button type="button" className="icon-btn" aria-label="Delete this message" onClick={() => remove(m)}><Icon name="trash" size={15} /></button>}
          </li>
        ))}
      </ul>
      <form onSubmit={send}>
        <textarea rows={2} maxLength={1000} value={text} aria-label="Your message" placeholder="Write to the group" onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) send(e); }} />
        <button type="submit" className="btn primary" disabled={!text.trim()}>Send</button>
      </form>
      {error && <p className="error">{error}</p>}
      <span ref={end} />
    </section>
  );
}

// --- Members ---
function MembersPage() {
  const navigate = useNavigate();
  const [plan, setPlan] = useState(null);
  const [teachers, setTeachers] = useState([]);
  const [chosen, setChosen] = useState('');
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    try {
      const p = await api(`${BASE}/plan`);
      setPlan(p);
      if (p.lead) setTeachers((await api(`${BASE}/teachers`)).teachers);
    } catch (e) { setError(e.message); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const act = async (path, options, question) => {
    if (question && !(await askYes(question))) return false;
    setError('');
    try { await api(`${BASE}/${path}`, options); return true; } catch (e) { setError(e.message); return false; }
  };
  if (!plan) return error ? <p className="error">{error}</p> : <p className="muted">Loading…</p>;
  const { members, me, lead } = plan;
  const add = async () => { if (await act('members', { method: 'POST', body: { user_id: Number(chosen) } })) { setChosen(''); load(); } };
  const leave = async () => { if (await act(`members/${me}`, { method: 'DELETE' }, 'Leave the group? You will not see it any more.')) { window.dispatchEvent(new Event('nl-group')); navigate('/'); } };
  return (
    <section className="panel stack">
      <p className="muted">Only these people can see this group. Students and other teachers cannot see it or who is in it.</p>
      <ul className="plain group-list">
        {members.map((m) => (
          <li key={m.id}>
            <Avatar id={m.id} name={m.name} size="sm" />
            <span className="grow"><b>{m.name}</b>{m.id === me && ' (you)'}{m.lead && <small className="muted"> leads the group</small>}</span>
            {lead && m.id !== me && <>
              <button type="button" className="link small" onClick={async () => { if (await act(`members/${m.id}/lead`, { method: 'PUT' }, `${m.name} will add and remove members instead of you. Go on?`)) load(); }}>Make lead</button>
              <button type="button" className="link small" onClick={async () => { if (await act(`members/${m.id}`, { method: 'DELETE' }, `Remove ${m.name} from the group?`)) load(); }}>Remove</button>
            </>}
          </li>
        ))}
      </ul>
      {lead && (
        <div className="group-add">
          <label>Add a teacher
            <select value={chosen} onChange={(e) => setChosen(e.target.value)}>
              <option value="">Choose…</option>
              {teachers.map((t) => <option key={t.id} value={t.id}>{t.name}{t.subjects ? ` · ${t.subjects}` : ''}</option>)}
            </select>
          </label>
          <button type="button" className="btn primary" disabled={!chosen} onClick={add}>Add</button>
        </div>
      )}
      {error && <p className="error">{error}</p>}
      {(!lead || members.length === 1) && <div><button type="button" className="link small" onClick={leave}>Leave the group</button></div>}
    </section>
  );
}
