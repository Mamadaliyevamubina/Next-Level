import { Link } from 'react-router-dom';
import { useLive } from '../lib/live.js';
import { count, signed } from '../lib/arena.js';
import { ordinal } from '../lib/format.js';

const dayName = (day) => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' });
// The parts of a day, in the order of the sum. Lines that are empty all week are left out.
const PARTS = [
  ['written', 'Written answers', (d) => d.written], ['choice', 'Multiple choice, right', (d) => d.choice],
  ['back', 'Wrong choices: 1 point for every 3', (d) => -d.back], ['fixed', 'Mistakes put right', (d) => d.fixed],
  ['duels', 'Duels won', (d) => d.duels], ['over', 'Over the limit of the day', (d) => d.points - d.raw],
];

// What decides the place, in sentences. `name`: for a teacher who looks at a student.
function reasons(d, name) {
  const [You, have, go] = name ? [name, 'has', 'goes'] : ['You', 'have', 'go'];
  const out = [];
  if (d.points === 0) out.push(`${You} ${have} no points this week, so everybody with points is higher.`);
  else if (!d.ahead) out.push(`${You} ${have} ${count(d.points, 'point')}. Nobody in ${d.league} has more.`);
  else out.push(`${You} ${have} ${count(d.points, 'point')}. ${d.ahead.name}, one place higher, has ${d.ahead.points}.`);
  if (d.equal > 0 && d.points > 0) out.push(`${count(d.equal, 'other student has', 'other students have')} the same points, so the place is shared.`);
  if (d.up !== null) out.push(d.go === 'up' ? `If the week ended now, ${You === 'You' ? 'you' : You} would go up: that takes ${d.up} points.` : `If the week ended now, going up would take ${d.up} points${d.up > d.points ? `: ${d.up - d.points} more` : ''}.`);
  if (d.stay !== null && d.go !== 'up') out.push(`Under ${d.stay} points ${You === 'You' ? 'you' : You} ${go} down.`);
  return out;
}

// Level of a question, from what other students get on it.
const level = (usual) => (usual < 40 ? 'hard question' : usual < 70 ? 'medium question' : 'easy question');
const SAID = { won: 'Won a duel against', lost: 'Lost a duel against', draw: 'Draw in a duel with' };

// Why a student has this place and this rating: where every point of the week came from, and the last rating changes.
export default function WhyPlace({ id = 'me' }) {
  const { data: d, error } = useLive(`/arena/why/${id}`);
  if (!d) return error ? <p className="error">{error}</p> : <p className="muted">Loading…</p>;
  const other = id !== 'me' && d.name;
  const rows = PARTS.filter(([, , of]) => d.days.some((x) => of(x)));
  const sum = (of) => d.days.reduce((n, x) => n + of(x), 0);
  const show = (n) => (n ? signed(n) : '–');
  const fast = sum((x) => x.fast); const self = sum((x) => x.self);
  return (
    <div className="stack-lg why">
      <section>
        <h2>{other ? `Why ${other} is` : 'Why you are'} {ordinal(d.place)} of {d.of} in {d.league}</h2>
        <ul className="why-list">{reasons(d, other).map((r) => <li key={r}>{r}</li>)}</ul>
        {rows.length > 0 && (
          <div className="table-wrap"><table className="sk-results why-table">
            <thead><tr><th scope="col">Points this week</th>{d.days.map((x) => <th key={x.day} scope="col" className="num day">{dayName(x.day).slice(0, 3)}</th>)}<th scope="col" className="num">Week</th></tr></thead>
            <tbody>{rows.map(([k, label, of]) => <tr key={k}><th scope="row">{label}</th>{d.days.map((x) => <td key={x.day} className="num day">{show(of(x))}</td>)}<td className="num">{show(sum(of))}</td></tr>)}</tbody>
            <tfoot><tr><th scope="row">Points</th>{d.days.map((x) => <td key={x.day} className="num day">{x.points}</td>)}<td className="num"><b>{d.points}</b></td></tr></tfoot>
          </table></div>
        )}
        {(fast > 0 || self > 0) && <p className="muted small">Not counted: {[fast > 0 && `${count(fast, 'answer')} sent within 5 seconds of the one before`, self > 0 && `${count(self, 'answer')} marked by ${other ? 'the student' : 'yourself'}`].filter(Boolean).join(', ')}.</p>}
      </section>
      <section>
        <h2>{other ? 'Rating' : 'Why your rating is'} {d.rating}{d.new && '?'}</h2>
        {d.log.length === 0 ? <p className="muted">Nothing has changed it yet. Everybody starts at 1000.</p> : (
          <ul className="plain why-log">{d.log.map((x, i) => (
            <li key={i}>
              <b className={x.change > 0 ? 'rise' : x.change < 0 ? 'fall' : ''}>{signed(x.change)}</b>
              <span>{x.kind === 'duel' ? `${SAID[x.result]} ${x.name}` : x.kind === 'fixed' ? `Mistake put right: ${x.topic}` : `${x.awarded} of ${count(x.marks, 'mark')}: ${x.topic}`}
                <small className="muted">{x.kind === 'answer' ? `${level(x.usual)}, students usually get about ${x.usual}%` : x.kind === 'fixed' ? 'half of the lost rating comes back' : 'the winner takes rating from the loser'}{x.subject && ` · ${x.subject.replace(/\s*\(.*\)$/, '')}`}</small></span>
            </li>))}</ul>
        )}
      </section>
      {!other && <p><Link to="/competition?tab=rules">Read all the rules</Link></p>}
    </div>
  );
}
