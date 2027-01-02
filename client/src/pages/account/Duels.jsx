import { useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { count, signed, timeLeft } from '../../lib/arena.js';
import { shortSubject } from '../../lib/subjects.js';
import Avatar from '../../components/Avatar.jsx';
import { Title } from '../../components/Rank.jsx';
import { useLive } from '../../lib/live.js';

const RESULT = { won: 'You won', lost: 'You lost', draw: 'A draw', void: 'Nobody came', declined: 'Said no' };

// Duels: ask somebody, answer the same five questions, and the higher score wins.
export default function Duels() {
  const { data: d, error, reload } = useLive('/arena/duels');
  const navigate = useNavigate();
  const { homework } = useOutletContext() || {};
  const first = homework?.length > 0; // homework comes before new duels
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [find, setFind] = useState('');
  const [sent, setSent] = useState('');
  if (!d) return error ? <p className="error">{error}</p> : <p className="muted">Loading…</p>;

  const act = async (fn) => {
    setBusy(true); setProblem('');
    try { await fn(); window.dispatchEvent(new Event('nl-arena')); } catch (e) { setProblem(e.message); } finally { setBusy(false); }
  };
  const play = (x) => act(async () => {
    await api(`/arena/duels/${x.id}/start`, { method: 'POST' });
    const { questions } = await api(`/arena/duels/${x.id}/set`);
    navigate(`/question/${(questions.find((q) => q.awarded === null) || questions[0]).id}?duel=${x.id}`);
  });
  const ask = (o, s) => act(async () => { const { friendly } = await api('/arena/duels', { method: 'POST', body: { opponent: o.id, subject: s.id } }); setSent(`${o.name} got your duel in ${shortSubject(s.name)}. Play your part when you are ready.${friendly ? ' It is a friendly duel: it does not change your ratings.' : ''}`); reload(); });
  const no = (x) => act(async () => { await api(`/arena/duels/${x.id}/decline`, { method: 'POST' }); reload(); });

  const open = d.duels.filter((x) => x.state !== 'over');
  const over = d.duels.filter((x) => x.state === 'over' && x.result !== 'declined');
  // "Ask again" on the latest duel with each student who can be asked now.
  const again = (x, i) => {
    const o = d.opponents.find((p) => p.id === x.other?.id);
    const s = o?.subjects.find((y) => y.id === x.subject_id);
    const latest = over.findIndex((y) => y.other?.id === x.other?.id) === i;
    return s && latest && !open.some((y) => y.other?.id === o.id) ? () => ask(o, s) : null;
  };
  const shown = d.opponents.filter((o) => o.name.toLowerCase().includes(find.trim().toLowerCase())).slice(0, find ? 30 : 8);
  return (
    <>
      <p className="muted small">The same {count(d.rules.questions, 'new question')} for both, {d.rules.minutes} minutes from your own Start, any time within {d.rules.hours / 24} days. {d.record.won} won · {d.record.drawn} drawn · {d.record.lost} lost{d.record.longest > 1 && ` · best run ${d.record.longest}`}</p>
      <p className="muted small">You can duel the same student again and again. The first {d.rules.count} duels a day with them change your rating. After that they are friendly: no rating and no bonus for winning, but right answers still give points.</p>
      {first && <p role="status"><b>Homework first.</b> You can start duels after you hand in <Link to="/assignments">your homework</Link>.</p>}
      {problem && <p className="error" role="alert">{problem}</p>}
      {sent && !problem && <p className="ok-text" role="status">{sent}</p>}
      {open.length > 0 && (
        <ul className="plain rank-list">
          {open.map((x) => (
            <li key={x.id} className={`duel-row ${x.state}`}>
              <Avatar id={x.other?.id || 0} name={x.other?.name || '?'} size="sm" />
              <span className="rank-name"><span>{x.asked ? 'You asked' : 'Asked by'} <Title title={x.other?.title} /> <b>{x.other?.name || 'a student'}</b> {x.other && <span className="muted">{x.other.rating}</span>}</span>
                <small className="muted">{shortSubject(x.subject)} · {x.friendly && 'friendly · '}{x.state === 'waiting' ? 'you are done, now it is their turn' : `${timeLeft(x.until)} left`}</small></span>
              {x.state !== 'waiting' && <button type="button" className="btn primary" disabled={busy || (first && x.state !== 'playing')} onClick={() => play(x)}>{x.state === 'playing' ? 'Go on' : 'Start'}</button>}
              {x.state === 'ready' && !x.asked && <button type="button" className="btn" disabled={busy} onClick={() => no(x)}>No, thanks</button>}
            </li>
          ))}
        </ul>
      )}
      <section>
        <div className="row spread duel-find"><h2>Ask for a duel</h2>{d.opponents.length > 8 && <input type="search" placeholder="Find a student" aria-label="Find a student" value={find} onChange={(e) => setFind(e.target.value)} />}</div>
        {shown.length === 0 ? <p className="muted">{find ? 'No student with this name.' : 'Nobody with your subjects can be asked now.'}</p> : (
          <ul className="plain rank-list">
            {shown.map((o) => (
              <li key={o.id} className="duel-row">
                <Avatar id={o.id} name={o.name} size="sm" />
                <span className="rank-name"><span><Title title={o.title} /> <Link to={`/profile/${o.id}`}>{o.name}</Link> <span className="muted">{o.rating}{o.new && '?'}</span></span><small className="muted">{o.class_name ? `Class ${o.class_name}` : 'Student'}</small></span>
                <span className="duel-subjects">{o.subjects.map((s) => <button key={s.id} type="button" className="btn sm" disabled={busy || first} aria-label={`Ask ${o.name} for a duel in ${shortSubject(s.name)}`} onClick={() => ask(o, s)}>{shortSubject(s.name)}</button>)}</span>
              </li>
            ))}
          </ul>
        )}
        {!find && d.opponents.length > 8 && <p className="muted small">Those closest to your rating come first.</p>}
      </section>
      {over.length > 0 && (
        <section>
          <h2>Past duels</h2>
          <ul className="plain rank-list">
            {over.map((x, i) => (
              <li key={x.id} className="duel-row">
                <Avatar id={x.other?.id || 0} name={x.other?.name || '?'} size="sm" />
                <span className="rank-name"><span>{x.other ? <Link to={`/profile/${x.other.id}`}>{x.other.name}</Link> : 'A student'}</span><small className="muted">{shortSubject(x.subject)}{x.friendly && ' · friendly'}</small></span>
                <span className={x.result === 'won' ? 'rise' : x.result === 'lost' ? 'fall' : 'muted'}>{RESULT[x.result]}{x.score !== undefined && ` ${x.score}:${x.other_score}`}</span>
                <span className="rank-side">{x.change !== null && signed(x.change)}</span>
                {again(x, i) && <button type="button" className="btn sm" disabled={busy || first} aria-label={`Ask ${x.other.name} again`} onClick={again(x, i)}>Ask again</button>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
