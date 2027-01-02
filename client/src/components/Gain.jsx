import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { isStudent, useAuth } from '../lib/auth.jsx';
import Icon from './Icon.jsx';
import { Shield } from './Rank.jsx';
import { LEAGUES, count, signed } from '../lib/arena.js';
import { ordinal } from '../lib/format.js';

// What the answer gave for the league, and why it gave nothing. `counted` is missing on an older server.
function league(a) {
  if (a.counted > 0) return `+${count(a.counted, 'league point')}. `;
  if (a.counted < 0) return '−1 league point: three wrong choices take one back. ';
  return { self: 'No league points: you marked this yourself. ', fast: 'No league points: less than 5 seconds after the last answer. ' }[a.why] || '';
}

// What the answer did to the rating and the place in the league.
function Race({ a }) {
  return (
    <div className={`gain race-line${a.change < 0 ? ' down' : ''}`}>
      <Shield league={LEAGUES.indexOf(a.league)} size={26} />
      <span className="grow">
        {a.change ? <><b className={a.change > 0 ? 'rise' : 'fall'}>{signed(a.change)}</b> rating: <b>{a.rating}</b>{a.new && '?'}</> : <>Rating <b>{a.rating}</b>{a.new && '?'}, not changed by this answer</>}
        {a.passed.length > 0 && <b> · You passed {a.passed.join(', ').replace(/, ([^,]*)$/, ' and $1')}!</b>}
        <small>{league(a)}{ordinal(a.place)} in {a.league} with {count(a.points, 'point')} this week.{a.full_day ? ' You have all the points of today. Come back tomorrow.' : ''}{a.new && ` ${count(a.needs, 'more answer')} until your rating is settled.`}{a.change < 0 && ' Put this right on another day and half comes back.'}</small>
      </span>
      <Link to="/competition?tab=why">Why?</Link>
    </div>
  );
}

// The line under a checked answer: the points it gave, today's goal and what is next. Only answers sent just now.
export default function Gain({ attempt }) {
  const { user } = useAuth();
  const [g, setG] = useState(null);
  const student = isStudent(user);
  useEffect(() => {
    setG(null);
    if (!attempt || !student) return undefined;
    let live = true;
    api(`/profiles/gain/${attempt}`).then((d) => { if (live) { setG(d); window.dispatchEvent(new Event('nl-arena')); } }).catch(() => {}); // an older server: no line
    return () => { live = false; };
  }, [attempt, student]);
  if (!g) return null;
  const goal = user.settings.dailyGoal || 10;
  const big = g.new_level ? `Level ${g.level}!` : g.new_badges[0] ? `New badge: ${g.new_badges[0].name}` : g.new_day ? `${g.streak} day${g.streak === 1 ? '' : 's'} in a row` : '';
  return (<>
    {g.arena && user.settings.showRating !== false && <Race a={g.arena} />}
    <div className={`gain${big ? ' big' : ''}`} role="status">
      <Icon name={big ? 'star' : 'flame'} size={18} />
      <span className="grow">
        {big && <b>{big} </b>}
        {g.gained > 0 ? <><b>+{g.gained} point{g.gained === 1 ? '' : 's'}.</b> {g.next - g.points} more to level {g.level + 1}.</>
          : 'No new points for this try. Put a mistake right on another day, and its marks count.'}
        <small>{g.today >= goal ? `Today’s goal is done: ${g.today} questions learned.` : `${g.today} of ${goal} questions learned today.`}</small>
      </span>
      <Link to="/profile">My profile</Link>
    </div>
  </>);
}
