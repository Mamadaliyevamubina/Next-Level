import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Popup from './Popup.jsx';
import { Shield } from './Rank.jsx';
import { AWARDS, count } from '../lib/arena.js';
import { ordinal } from '../lib/format.js';
import Icon from './Icon.jsx';
import LeaderNotice from './LeaderNotice.jsx';
import { LEADER_SEEN } from '../lib/session.js';

// How last week ended, once in each browser: up, down or stayed, and the awards. Never over a question or a test.
const WORKING = /^\/(assignments|question|test)\/./;
export default function WeekResult({ me }) {
  const { pathname } = useLocation();
  const key = me && `nl-week-${me.id}`;
  const [closed, setClosed] = useState(false);
  if (!me) return null;
  const week = me.last?.week || me.awards[0]?.week;
  if (!week || closed || localStorage.getItem(key) === week) return <LeaderNotice />;
  if (WORKING.test(pathname)) return null;
  const l = me.last;
  const close = () => { localStorage.setItem(key, week); sessionStorage.setItem(LEADER_SEEN, '1'); setClosed(true); }; // one pop-up is enough
  const title = l?.go === 'up' ? `You went up to ${l.now}!` : l?.go === 'down' ? `You went down to ${l.now}` : l ? `You stay in ${l.now}` : 'You won an award!';
  return (
    <Popup art={<Shield league={me.league} size={84} />} title={title} onClose={close}
      text={l ? `Last week: ${ordinal(l.place)} of ${l.of} in ${l.name}, ${count(l.points, 'point')}.${l.go === 'down' ? ' Win the place back this week.' : ''}` : ''}
      actions={<Link className="btn" to="/competition" onClick={close}>See the league</Link>}>
      {me.awards.length > 0 && (
        <ul className="plain trophy-list">{me.awards.map((a) => <li key={a.key}><span className="trophy"><Icon name={AWARDS[a.key].icon} size={20} /></span><span><b>{a.name}</b><small className="muted">{AWARDS[a.key].say(a.value)}</small></span></li>)}</ul>
      )}
    </Popup>
  );
}
