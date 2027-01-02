import { useEffect, useState } from 'react';
import { Link, Navigate, useOutletContext } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { useAuth } from '../../lib/auth.jsx';
import { classPath, studentsIn, useMyClasses } from '../../lib/myClasses.js';
import { KINDS } from '../../components/Bell.jsx';
import Launch, { Lines, Tiles, Widget } from '../../components/Launch.jsx';

// The notifications that wait for the teacher, with one word for the left column. The others are only news: the bell has them.
const WAITING = { report: 'Chat', to_mark: 'Mark', ask_check: 'Homework', mock_in: 'Mock exam', unfinished: 'Late', notes_in: 'Notes', sign_up: 'Sign-ups', request: 'Website' };

// The next day of the private study group. Members only.
function GroupDay() {
  const [plan, setPlan] = useState(null);
  useEffect(() => { api('/physics-group/plan').then(setPlan).catch(() => {}); }, []);
  const day = plan?.items?.filter((i) => i.date >= plan.today && i.title).sort((a, b) => a.date.localeCompare(b.date))[0];
  if (!day) return null;
  const when = day.date === plan.today ? 'Today' : new Date(`${day.date}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' });
  return <Widget icon="flask" c="teal" title="AS Physics group" to="/physics-group" note={when}><p><b>{day.title}</b>{day.aim && <><br />{day.aim}</>}</p></Widget>;
}

// A teacher's start page: what needs them, their classes, and every page as a tile.
export default function TeacherStart() {
  const { user } = useAuth();
  const { pages, hasGroup } = useOutletContext();
  const { classes, error } = useMyClasses();
  const [news, setNews] = useState(null);
  useEffect(() => { api('/notifications').then((d) => setNews(d.items.filter((n) => WAITING[n.kind]))).catch(() => setNews([])); }, []);
  if (error) return <p className="error">{error}</p>;
  if (!classes) return <p className="muted">Loading…</p>;
  if (!classes.length && user.role === 'teacher') return <Navigate to="/classes" replace />;
  const items = (news || []).map((n) => { const [, text, to] = KINDS[n.kind](n); return { key: `${n.kind}-${n.id}-${n.student_id}`, when: WAITING[n.kind], late: n.kind === 'unfinished' || n.kind === 'report', to, text }; });
  const few = classes.slice(0, hasGroup ? 3 : 7);
  return (
    <Launch name={user.name}>
      <Widget size="tall" icon="bell" c="rose" title="Needs you" note={items.length || null}>
        {news && <Lines items={items.slice(0, 4)} none="Nothing is waiting for you." />}
      </Widget>
      <Widget size={hasGroup ? 'wide' : 'full'} icon="users" c="violet" title="My classes" to="/classes" note={classes.length > few.length ? <Link to="/classes">All {classes.length}</Link> : classes.length}>
        <div className="launch-classes">
          {few.map((c) => { const n = Math.max(0, ...c.subjects.map(studentsIn)); return <Link key={c.name} to={classPath(c.name)}><b>{c.name || 'No class'}</b><small>{n} student{n === 1 ? '' : 's'}</small></Link>; })}
        </div>
      </Widget>
      {hasGroup && <GroupDay />}
      <Tiles pages={pages.filter((p) => p.to !== '/classes' && p.to !== '/physics-group')} />
    </Launch>
  );
}
