import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { isTeacher, useAuth } from '../../lib/auth.jsx';
import { day } from '../../lib/catalog.js';
import { lineOf, shortSubject } from '../../lib/subjects.js';
import Avatar, { forgetPicture, usePicture } from '../../components/Avatar.jsx';
import Calendar from '../../components/Calendar.jsx';
import Icon from '../../components/Icon.jsx';
import PictureChange from '../../components/PictureChange.jsx';
import RatingGraph from '../../components/RatingGraph.jsx';
import { Shield, Title } from '../../components/Rank.jsx';
import { AWARDS, TITLE_NAMES } from '../../lib/arena.js';
import { ordinal } from '../../lib/format.js';
import { askYes, tell } from '../../components/Ask.jsx';

const ICONS = { solver: 'target', streak: 'flame', fixer: 'check', topics: 'book', papers: 'file', week: 'chart', notes: 'send' };
const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const left = (b) => b.steps[b.tier] - b.value;

// A badge: grey until its first step, then a colour for each step.
const Medal = ({ b, size = 22 }) => (
  <span className={`medal t${b.tier}`} title={b.tier ? `${b.name}: ${b.steps[b.tier - 1]} ${b.what}` : `${b.name}: not yet`}>
    <Icon name={ICONS[b.key]} size={size} />
    {b.tier > 1 && <small>{b.tier}</small>}
  </span>
);

const Bar = ({ value, label }) => <span className="thin-bar" role="img" aria-label={label}><span style={{ width: `${Math.min(100, Math.max(0, value * 100))}%` }} /></span>;

// A teacher can take down a picture that does not belong here.
function RemovePicture({ id, name }) {
  const has = usePicture(id);
  if (!has) return null;
  const remove = async () => {
    if (!(await askYes(`Remove the profile picture of ${name}?`))) return;
    await api(`/profiles/${id}/picture`, { method: 'DELETE' }).catch((e) => tell(e.message));
    forgetPicture(id);
  };
  return <button type="button" className="link small" onClick={remove}>Remove this picture</button>;
}

function Side({ d, user }) {
  const { user: s, own } = d;
  const earned = d.badges.filter((b) => b.tier);
  return (
    <aside className="profile-side">
      {own ? <PictureChange size="huge" /> : <Avatar id={s.id} name={s.name} size="huge" />}
      {!own && isTeacher(user) && <RemovePicture id={s.id} name={s.name} />}
      <div>
        <h1>{s.name}</h1>
        <p className="muted">{s.class_name ? `Class ${s.class_name}` : 'Student'}</p>
      </div>
      <div className="level">
        <div className="row spread"><b>Level {d.level}</b><span className="muted small">{d.points} point{d.points === 1 ? '' : 's'}</span></div>
        <Bar value={(d.points - d.from) / (d.next - d.from)} label={`${d.next - d.points} points to level ${d.level + 1}`} />
        <p className="muted small">{count(d.next - d.points, 'point')} to level {d.level + 1}</p>
      </div>
      <ul className="plain profile-facts">
        <li><Icon name="flame" size={16} /> <span><b>{count(d.streak, 'day')}</b> in a row{d.resting && own ? ` · yesterday was your rest day, learn ${d.day_needs} questions today` : ''}</span></li>
        <li><Icon name="star" size={16} /> <span>Longest: <b>{count(d.longest, 'day')}</b></span></li>
        <li><Icon name="clock" size={16} /> <span>Here since {day(s.created_at)}</span></li>
      </ul>
      {earned.length > 0 && <div className="medals">{earned.map((b) => <Medal key={b.key} b={b} />)}</div>}
      {own && <Link to="/account" className="btn sm"><Icon name="settings" size={15} /> Settings</Link>}
    </aside>
  );
}

// What to do now: the daily goal, and the oldest mistake that can be put right.
function Today({ d }) {
  const done = d.today >= d.goal;
  return (
    <section className="profile-today" aria-label="Today">
      <div className="grow">
        <b>{done ? 'Today’s goal is done' : `${d.today} of ${d.goal} questions learned today`}</b>
        <Bar value={d.today / d.goal} label={`${d.today} of ${d.goal}`} />
        <small className="muted">{done ? 'Well done. Anything more is extra.' : d.today < d.day_needs ? `${count(d.day_needs - d.today, 'more question')} and today counts for your days in a row.` : 'Today counts. Keep going to reach your goal.'}</small>
      </div>
      <Link to="/practise" className="btn primary">Practise</Link>
      {d.redo.count > 0 && <Link to={`/question/${d.redo.next}`} className="btn">Put a mistake right ({d.redo.count})</Link>}
    </section>
  );
}

function Badges({ d }) {
  // The ones that are closest to their next step come first.
  const list = [...d.badges].sort((a, b) => (b.value / (b.steps[b.tier] || Infinity)) - (a.value / (a.steps[a.tier] || Infinity)));
  return (
    <section>
      <h2>Badges</h2>
      <ul className="plain badge-list">
        {list.map((b) => (
          <li key={b.key}>
            <Medal b={b} />
            <span className="grow">
              <b>{b.name}</b> <span className="muted small">{b.tier < b.steps.length ? `${b.value} of ${b.steps[b.tier]}` : b.value} {b.what}</span>
              {b.tier < b.steps.length && <Bar value={b.value / b.steps[b.tier]} label={`${b.value} of ${b.steps[b.tier]}`} />}
            </span>
            <span className="muted small badge-next">{b.tier < b.steps.length ? `${left(b)} to go` : 'All steps done'}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

// The competition part: rating and its line, subjects, league, duels and awards won.
function Rating({ id }) {
  const [a, setA] = useState(null);
  useEffect(() => {
    let live = true;
    setA(null);
    api(`/arena/players/${id}`).then((x) => live && setA(x)).catch(() => {}); // an older server: no rating
    return () => { live = false; };
  }, [id]);
  if (!a) return null;
  const won = Object.entries(AWARDS).map(([k, w]) => ({ k, ...w, list: a.awards.filter((x) => x.key === k) })).filter((w) => w.list.length);
  const next = a.titles.find(([from]) => from > a.peak);
  return (
    <section className="profile-rating">
      <h2>Rating and league</h2>
      <ul className="plain rating-subjects">
        <li><Title title={a.title} /> <b>{a.rating}{a.new && '?'}</b> <span className="muted small">{a.title ? TITLE_NAMES[a.title] : a.new ? `settled after 10 answers` : `highest ${a.peak}`}</span></li>
        <li><Shield league={a.league} /> <b>{a.league_name}</b> <span className="muted small">league</span></li>
        <li><Icon name="flame" size={16} /> <b>{a.duels.won}</b> <span className="muted small">of {count(a.duels.won + a.duels.drawn + a.duels.lost, 'duel')} won</span></li>
      </ul>
      <RatingGraph history={a.history} />
      {a.subjects.length > 0 && <ul className="plain rating-subjects small">{a.subjects.map((s) => <li key={s.id}><Dot name={s.name} /> {shortSubject(s.name)} <b>{s.rating}{s.new && '?'}</b></li>)}</ul>}
      {next && !a.new && <p className="muted small">Next title: {TITLE_NAMES[next[1]]} at {next[0]}.</p>}
      {won.length > 0 && <ul className="plain trophy-list">{won.map((w) => <li key={w.k}><span className="trophy"><Icon name={w.icon} size={20} /></span><span><b>{w.name}{w.list.length > 1 && ` ×${w.list.length}`}</b><small className="muted">{w.say(w.list[0].value)}</small></span></li>)}</ul>}
      {a.leagues.length > 0 && <details className="small"><summary>Past weeks</summary><ul>{a.leagues.map((l) => <li key={l.week}>{day(l.week)}: {ordinal(l.place)} of {l.of} in {l.name}, {count(l.points, 'point')}{l.go === 'up' ? ', went up' : l.go === 'down' ? ', went down' : ''}</li>)}</ul></details>}
    </section>
  );
}

const Dot = ({ name }) => <i className="subject-dot" style={{ background: `var(--line-${lineOf(name)})` }} />;

export default function Profile() {
  const { id = 'me' } = useParams();
  const { user } = useAuth();
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    setD(null);
    setError('');
    api(`/profiles/${id}`).then((x) => live && setD(x)).catch((e) => live && setError(e.message));
    return () => { live = false; };
  }, [id]);
  if (!d) return error ? <p className="error">{error}</p> : <p className="muted">Loading…</p>;

  const words = (ymd) => new Date(`${ymd}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  return (
    <div className="profile">
      <Side d={d} user={user} />
      <div className="profile-main">
        {d.own && <Today d={d} />}
        {(!d.own || user.settings.showRating !== false) && <Rating id={id} />}
        <section className="profile-year">
          <Calendar counts={d.counts} today={d.date} name={d.user.name} />
          <details className="small">
            <summary>What counts?</summary>
            <ul>
              <li><b>Marks on your first try</b>, checked by the site, the AI or a teacher. One mark is one point.</li>
              <li><b>Mistakes you put right on another day.</b> The marks you missed are added then.</li>
              <li><b>Not counted:</b> answering the same question again, marks you gave yourself, and answers sent within 5 seconds of each other.</li>
              <li><b>Days in a row</b> need {d.day_needs} learned questions a day. One missed day a week is your rest day.</li>
            </ul>
          </details>
        </section>
        {d.subjects.length > 0 && (
          <section>
            <h2>Subjects</h2>
            <ul className="plain pinned">
              {d.subjects.slice(0, 6).map((s) => (
                <li key={s.id}>
                  <b><Dot name={s.name} /> {d.own ? <Link to={`/practise?subject=${encodeURIComponent(s.name)}`}>{shortSubject(s.name)}</Link> : shortSubject(s.name)}</b>
                  <span className="muted small">{count(s.points, 'point')} · {count(s.answered, 'question')} answered · {s.full} right first time</span>
                </li>
              ))}
            </ul>
          </section>
        )}
        <Badges d={d} />
        <section>
          <h2>What {d.own ? 'you' : d.user.name.split(' ')[0]} learned</h2>
          {d.days.length === 0 ? <p className="muted">{d.own ? 'Nothing yet. Answer your first question, and it appears here.' : 'Nothing yet.'}</p> : (
            <ol className="plain timeline">
              {d.days.map((x) => (
                <li key={x.day}>
                  <b>{x.day === d.date ? 'Today' : words(x.day)}</b> <span className="muted small">+{count(x.points, 'point')}</span>
                  <ul className="plain">
                    {x.subjects.map((s) => (
                      <li key={s.name}><Dot name={s.name} /> {count(s.questions, 'question')} in {shortSubject(s.name)}
                        <span className="muted small">{[s.full && `${s.full} right first time`, s.fixed && `${count(s.fixed, 'mistake')} put right`].filter(Boolean).map((t) => ` · ${t}`).join('')}</span>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
