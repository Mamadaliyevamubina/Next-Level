import { useState } from 'react';
import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import { useLive } from '../../lib/live.js';
import { isStudent, isTeacher, useAuth } from '../../lib/auth.jsx';
import { AWARDS, LEAGUES, TITLE_NAMES, count, signed, timeLeft } from '../../lib/arena.js';
import Avatar from '../../components/Avatar.jsx';
import Icon from '../../components/Icon.jsx';
import PageBar from '../../components/PageBar.jsx';
import Standing from '../../components/Standing.jsx';
import { Shield, Title } from '../../components/Rank.jsx';
import Solved from './Competition.jsx';
import Duels from './Duels.jsx';
import TeacherDuels from '../teacher/TeacherDuels.jsx';

// The competition: the weekly leagues, the other tables, duels, awards, and who solved the most (Competition.jsx).
const TABS = [['league', 'League'], ['rating', 'Rating'], ['duels', 'Duels'], ['awards', 'Awards'], ['solved', 'Solved and accuracy']];
const BOARDS = [['rating', 'Rating', 'rating'], ['climb', 'Climbers this week', 'rating won'], ['streak', 'Days in a row', 'days'], ['fixer', 'Mistakes put right', 'put right'], ['duels', 'Duels won', 'won'], ['awards', 'Awards', 'awards']];

const Wait = ({ error }) => (error ? <p className="error">{error}</p> : <p className="muted">Loading…</p>);

function Name({ p }) {
  const { user } = useAuth();
  const to = isTeacher(user) ? `/competition/student/${p.id}?period=week` : p.me ? '/profile' : `/profile/${p.id}`;
  return <span className="rank-name"><span><Title title={p.title} /> <Link to={to}>{p.name}{p.me && ' (you)'}</Link></span><small className="muted">{p.class_name ? `Class ${p.class_name}` : 'Student'}</small></span>;
}

// One line of a table. `side`: the smaller number.
const Row = ({ p, score, unit, side }) => (
  <li className={`rank-row${p.me ? ' me' : ''}${p.place === 1 && score > 0 ? ' first' : ''}`}>
    <span className="rank-place">{p.place}</span>
    <Avatar id={p.id} name={p.name} size="sm" />
    <Name p={p} />
    <span className="rank-side">{side}</span>
    <span className="rank-score"><b>{score}</b><small>{unit}</small></span>
  </li>
);

function League() {
  const [params, setParams] = useSearchParams();
  const asked = params.get('league');
  const { data: d, error } = useLive(`/arena/league${asked === null ? '' : `?league=${asked}`}`);
  if (!d) return <Wait error={error} />;
  const line = { up: `Going up to ${LEAGUES[d.league + 1]}`, stay: 'Staying', down: `Going down to ${LEAGUES[d.league - 1]}` };
  const zone = (p) => (p.go === 'stay' && p.points === 0 ? 'none' : p.go);
  return (
    <>
      <nav className="league-steps" aria-label="Leagues">
        {d.leagues.map((l, i) => (
          <button key={l.name} type="button" className={`bare${i === d.league ? ' on' : ''}`} aria-pressed={i === d.league} onClick={() => setParams({ league: i })}>
            <Shield league={i} size={34} /><b>{l.name}</b><small className="muted">{i === d.mine ? 'You are here' : count(l.players, 'student')}</small>
          </button>
        ))}
      </nav>
      <p className="muted small">The week ends in {timeLeft(d.ends)}. {d.league < 5 && `The top quarter with ${d.rules.up} points or more goes up. `}{d.league > 0 && `The last quarter, and everybody under ${d.rules.stay} points, goes down.`}</p>
      {d.players.length === 0 ? <p className="muted">Nobody is in this league yet. Be the first.</p> : (
        <ol className="plain rank-list">
          {d.players.map((p, i) => {
            const fresh = i === 0 || zone(d.players[i - 1]) !== zone(p);
            return [
              fresh && <li key={`z${zone(p)}${i}`} className={`rank-zone ${zone(p)}`}>{zone(p) === 'none' ? 'No points yet' : line[p.go]}</li>,
              <Row key={p.id} p={p} score={p.points} unit="points" side={`${p.rating}${p.new ? '?' : ''}`} />,
            ];
          })}
        </ol>
      )}
    </>
  );
}

function Boards() {
  const [board, setBoard] = useState('rating');
  const [subject, setSubject] = useState('');
  const { data: d, error } = useLive(`/arena/boards/${board}${board === 'rating' && subject ? `?subject=${subject}` : ''}`);
  const [, , unit] = BOARDS.find(([k]) => k === board);
  return (
    <>
      <div className="row comp-filters">
        <label className="inline-field"><span className="visually-hidden">Table</span>
          <select value={board} onChange={(e) => setBoard(e.target.value)}>{BOARDS.map(([k, label]) => <option key={k} value={k}>{label}</option>)}</select></label>
        {board === 'rating' && d && <label className="inline-field"><span className="visually-hidden">Subject</span>
          <select value={subject} onChange={(e) => setSubject(e.target.value)}><option value="">All subjects</option>{d.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>}
      </div>
      {!d ? <Wait error={error} /> : d.players.length === 0 ? <p className="muted">Nobody is in this table yet.{board === 'rating' && ' A rating shows after ten answers.'}</p> : (
        <ol className="plain rank-list">
          {d.players.map((p) => <Row key={p.id} p={p} score={board === 'climb' ? signed(p.value) : p.value} unit={unit} side={board === 'rating' ? <Shield league={p.league} /> : p.rating} />)}
          {d.me && d.me.place > 100 && <Row p={d.me} score={d.me.value} unit={unit} />}
        </ol>
      )}
    </>
  );
}

function Winners({ a, k }) {
  if (!a) return <span className="muted">Nobody yet</span>;
  if (k === 'class') return <span><b>Class {a.name}</b> <span className="muted">{AWARDS.class.say(a.value)}</span></span>;
  return <span>{a.players.slice(0, 3).map((p, i) => <span key={p.id}>{i > 0 && ', '}<Title title={p.title} /> <Link to={`/profile/${p.id}`}>{p.name}</Link></span>)}{a.players.length > 3 && ` and ${a.players.length - 3} more`} <span className="muted">{AWARDS[k].say(a.value)}</span></span>;
}
const weekOf = (day) => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });

function Awards() {
  const { data: d, error } = useLive('/arena/awards');
  if (!d) return <Wait error={error} />;
  return (
    <>
      <p className="muted small">Who would win if the week ended now. It ends in {timeLeft(d.ends)}.</p>
      <ul className="plain award-list">
        {Object.entries(AWARDS).map(([k, a]) => (
          <li key={k}><span className={`trophy${d.current[k] ? '' : ' empty'}`}><Icon name={a.icon} size={22} /></span><span className="award-what"><b>{a.name}</b><small className="muted">{a.how}</small></span><Winners a={d.current[k]} k={k} /></li>
        ))}
      </ul>
      {d.past.filter((w) => Object.keys(w.awards).length).map((w) => (
        <section key={w.week}>
          <h2>Week of {weekOf(w.week)}</h2>
          <ul className="plain award-list past">{Object.keys(AWARDS).filter((k) => w.awards[k]).map((k) => <li key={k}><span className="award-what"><b>{AWARDS[k].name}</b></span><Winners a={w.awards[k]} k={k} /></li>)}</ul>
        </section>
      ))}
    </>
  );
}

const Rules = ({ r }) => (
  <details className="small comp-rules">
    <summary>How does the ranking work?</summary>
    <ul>
      <li><b>Two things to win.</b> The rating shows how strong you are. The league shows who worked the most this week.</li>
      <li><b>Rating.</b> Everybody starts at 1000. A right answer to a hard question gives a lot; a wrong answer to an easy one costs a lot. Only your first try counts. A new rating has a “?” until ten answers.</li>
      <li><b>Rank.</b> Your place when all students are put in order of rating. You get one after ten answers.</li>
      <li><b>A mistake is not the end.</b> Put it right on another day and you get half of the lost rating back.</li>
      <li><b>League.</b> Every mark is a point, up to {r?.day ?? 100} points a day, and a won duel gives 10. Your place in the league goes by these points, not by the rating. Points start again every Monday. The top goes up, the last go down.</li>
      <li><b>Duels.</b> The winner takes rating from the loser, and beating a stronger student gives more. The first {r?.count ?? 2} duels a day with the same student count; the rest are friendly.</li>
      <li><b>Titles.</b> {(r?.titles || []).map(([from, t]) => `${TITLE_NAMES[t]} (${t}) from ${from}`).join(', ')}. You need 30 rated answers, and you keep the title.</li>
      <li><b>Fair play.</b> Right answers sent within 5 seconds of each other, and marks you gave yourself, do not count.</li>
    </ul>
  </details>
);

export default function CompetitionHome() {
  const { user } = useAuth();
  const student = isStudent(user);
  const badges = useOutletContext() || {};
  const [params] = useSearchParams();
  const tab = TABS.some(([k]) => k === params.get('tab')) ? params.get('tab') : 'league';
  const me = badges.arena;
  return (
    <div className="board arena">
      <PageBar title="Competition" label="Competition"
        tabs={TABS.map(([k, label]) => ({ to: k === 'league' ? '/competition' : `/competition?tab=${k}`, label, on: k === tab, badge: k === 'duels' ? me?.duels_waiting : 0 }))} />
      {student && me && tab !== 'solved' && <Standing me={me} link={false} />}
      {tab !== 'solved' && (student || tab !== 'duels') && <Rules r={me?.rules} />}
      {tab === 'league' && <League />}
      {tab === 'rating' && <Boards />}
      {tab === 'duels' && (student ? <Duels /> : <TeacherDuels />)}
      {tab === 'awards' && <Awards />}
      {tab === 'solved' && <Solved />}
    </div>
  );
}
