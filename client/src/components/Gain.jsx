import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { isStudent, useAuth } from '../lib/auth.jsx';
import Icon from './Icon.jsx';

// The line under a checked answer: the points it gave, today's goal and what is next. Only answers sent just now.
export default function Gain({ attempt }) {
  const { user } = useAuth();
  const [g, setG] = useState(null);
  const student = isStudent(user);
  useEffect(() => {
    setG(null);
    if (!attempt || !student) return undefined;
    let live = true;
    api(`/profiles/gain/${attempt}`).then((d) => live && setG(d)).catch(() => {}); // an older server: no line
    return () => { live = false; };
  }, [attempt, student]);
  if (!g) return null;
  const goal = user.settings.dailyGoal || 10;
  const big = g.new_level ? `Level ${g.level}!` : g.new_badges[0] ? `New badge: ${g.new_badges[0].name}` : g.new_day ? `${g.streak} day${g.streak === 1 ? '' : 's'} in a row` : '';
  return (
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
  );
}
