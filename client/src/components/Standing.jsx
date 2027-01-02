import { Link } from 'react-router-dom';
import Icon from './Icon.jsx';
import { Shield, Title } from './Rank.jsx';
import { count, signed, timeLeft } from '../lib/arena.js';
import { ordinal } from '../lib/format.js';

const Change = ({ by }) => (by ? <span className={by > 0 ? 'rise' : 'fall'}>{signed(by)}</span> : null);

// The rating at the top of every page of a student.
export function RatingButton({ me }) {
  const league = `${ordinal(me.place)} in the ${me.league_name} league`;
  return (
    <Link to="/competition" className="rating-button" title={`Your rating${me.new ? ' is still new' : ''}. ${league}`} aria-label={`Rating ${me.rating}. ${league}`}>
      <Shield league={me.league} size={22} />
      <b>{me.rating}{me.new && '?'}</b>
      <Change by={me.today_change} />
    </Link>
  );
}

// What to do next to move up, in one sentence.
export function next(me) {
  if (me.points === 0) return 'You have no points this week yet. Your first right answer puts you in the race.';
  if (me.go === 'down') return `You are in the part that goes down. Get ${me.points < me.rules.stay ? `${count(me.rules.stay - me.points, 'more point')}` : 'more points'} to stay in ${me.league_name}.`;
  if (me.ahead) return `${count(me.ahead.points - me.points + 1, 'point')} to pass ${me.ahead.name}.${me.go === 'up' ? ' You are in the part that goes up: stay there.' : ''}`;
  return me.go === 'up' ? 'You lead the league. Stay there until Sunday night and you go up.' : me.league < 5 ? `You lead the league. ${count(Math.max(0, me.rules.up - me.points), 'more point')} and you go up.` : 'You lead the highest league.';
}

// The same with the league, on the start page and above the tables.
export default function Standing({ me, link = true, why = false }) {
  return (
    <section className={`my-standing go-${me.go}`} aria-label="My place in the competition">
      <Shield league={me.league} size={44} />
      <div className="grow">
        <p className="my-place"><b>{ordinal(me.place)}</b> of {me.of} in {me.league_name} <span className="muted">· {count(me.points, 'point')} this week</span></p>
        <p className="muted">{next(me)}{why && <> <Link to="/competition?tab=why">Why am I here?</Link></>}</p>
      </div>
      <dl>
        <div><dt>Rating</dt><dd><Title title={me.title} /> {me.rating}{me.new && '?'} <Change by={me.today_change} /></dd></div>
        <div><dt>Rank</dt><dd>{me.rank ? `${me.rank} of ${me.ranked}` : '–'}</dd></div>
        <div><dt>Days in a row</dt><dd><Icon name="flame" size={16} /> {me.streak}</dd></div>
        <div><dt>Week ends in</dt><dd>{timeLeft(me.ends)}</dd></div>
      </dl>
      {me.duels_waiting > 0 && <Link to="/competition?tab=duels" className="btn primary">{count(me.duels_waiting, 'duel')} waiting</Link>}
      {link && !me.duels_waiting && <Link to="/competition" className="btn">See the league</Link>}
    </section>
  );
}
