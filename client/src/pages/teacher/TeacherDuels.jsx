import { useState } from 'react';
import { Link } from 'react-router-dom';
import Avatar from '../../components/Avatar.jsx';
import { Rated } from '../../components/Rank.jsx';
import { count, timeLeft } from '../../lib/arena.js';
import { useLive } from '../../lib/live.js';
import { shortSubject } from '../../lib/subjects.js';

const when = (at) => new Date(at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const first = (p) => p.name.split(' ')[0];

// How far one student is, or how the duel ended.
const part = (p, d) => (!p.started ? `${first(p)} has not started` : p.done ? `${first(p)} is done: ${p.score} of ${d.marks}` : `${first(p)} is playing: ${p.answered} of ${d.size} answered`);
function ending(d) {
  const { challenger: c, opponent: o } = d;
  const score = `${c.score ?? 0}:${o.score ?? 0}`;
  if (d.result === 'declined') return `${first(o)} said no`;
  if (d.result === 'void') return `${first(o)} never started`;
  return d.result === 'draw' ? `Draw ${score}` : `${first(d.result === 'challenger' ? c : o)} won ${score}`;
}

const Person = ({ p }) => <><Rated id={p.id}><Link to={`/competition/student/${p.id}?period=week`}>{p.name}</Link></Rated>{p.class_name && <span className="muted small"> {p.class_name}</span>}</>;

function Row({ d }) {
  return (
    <li className="duel-row watch-row">
      <span className="watch-faces"><Avatar id={d.challenger.id} name={d.challenger.name} size="sm" /><Avatar id={d.opponent.id} name={d.opponent.name} size="sm" /></span>
      <span className="rank-name">
        <span><Person p={d.challenger} /> <span className="muted">asked</span> <Person p={d.opponent} /></span>
        <small className="muted">{shortSubject(d.subject)} · {when(d.created_at)}{d.state !== 'over' && ` · ${timeLeft(d.until)} left`}</small>
      </span>
      <span className="watch-state">{d.state === 'over' ? <b>{ending(d)}</b> : <><span>{part(d.challenger, d)}</span><span>{part(d.opponent, d)}</span></>}</span>
    </li>
  );
}

// For teachers: who asked whom for a duel, in what, and how it went. Students are not told about this page.
const GROUPS = [['asked', 'Waiting for a yes'], ['playing', 'Playing now'], ['over', 'Finished']];
export default function TeacherDuels() {
  const { data, error } = useLive('/teacher/duels');
  const [group, setGroup] = useState('');
  const [subject, setSubject] = useState('');
  const [find, setFind] = useState('');
  if (!data) return error ? <p className="error">{error}</p> : <p className="muted">Loading…</p>;
  const both = (d) => [d.challenger, d.opponent];
  const classes = [...new Set(data.duels.flatMap(both).map((p) => p.class_name).filter(Boolean))].sort();
  const subjects = [...new Map(data.duels.map((d) => [d.subject_id, d.subject]))].sort((a, b) => a[1].localeCompare(b[1]));
  const name = find.trim().toLowerCase();
  const shown = data.duels.filter((d) => (!group || both(d).some((p) => p.class_name === group)) && (!subject || d.subject_id === Number(subject)) && (!name || both(d).some((p) => p.name.toLowerCase().includes(name))));
  return (
    <>
      <p className="muted small">Duels of your students in the last {data.days} days. Students are not told that you see this.</p>
      {data.duels.length === 0 ? <p className="muted">None of your students has asked for a duel in the last {data.days} days.</p> : (
        <>
          <div className="row comp-filters">
            <label className="inline-field"><span className="visually-hidden">Class</span><select value={group} onChange={(e) => setGroup(e.target.value)}><option value="">All classes</option>{classes.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label className="inline-field"><span className="visually-hidden">Subject</span><select value={subject} onChange={(e) => setSubject(e.target.value)}><option value="">All subjects</option>{subjects.map(([id, s]) => <option key={id} value={id}>{shortSubject(s)}</option>)}</select></label>
            <label className="inline-field"><span className="visually-hidden">Find a student</span><input type="search" placeholder="Find a student" value={find} onChange={(e) => setFind(e.target.value)} /></label>
          </div>
          {shown.length === 0 && <p className="muted">No duels like this.</p>}
          {GROUPS.map(([k, title]) => {
            const list = shown.filter((d) => d.state === k);
            return list.length > 0 && <section key={k}><h2>{title} <span className="muted small">{count(list.length, 'duel')}</span></h2><ul className="plain rank-list">{list.map((d) => <Row key={d.id} d={d} />)}</ul></section>;
          })}
        </>
      )}
    </>
  );
}
