import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { shortSubject } from '../../lib/subjects.js';
import Avatar from '../../components/Avatar.jsx';
import PageBar from '../../components/PageBar.jsx';
import { Rated } from '../../components/Rank.jsx';
import { isStudent, useAuth } from '../../lib/auth.jsx';

// Which students are on the site now, and who is solving. It refreshes by itself.
const doing = (s) => {
  if (!s.solving) return 'Online';
  const what = s.subject ? `Solving ${shortSubject(s.subject)}` : 'Solving';
  return s.work === 'assignment' ? 'Doing an assignment' : s.work === 'test' ? 'Doing a test' : what;
};

function People({ title, list, empty }) {
  return (
    <section>
      <h2>{title} <span className="muted">{list.length}</span></h2>
      {list.length === 0 ? <p className="muted">{empty}</p> : (
        <ul className="plain online-list">
          {list.map((s) => (
            <li key={s.id}>
              <Link to={s.me ? '/profile' : `/profile/${s.id}`}>
                <span className={`with-dot${s.solving ? ' solving' : ''}`}><Avatar id={s.id} name={s.name} /></span>
                <span className="grow"><b><Rated id={s.id}>{s.name}{s.me && ' (you)'}</Rated></b><small className="muted">{s.class_name ? `Class ${s.class_name}` : 'Student'}{s.minutes > 0 && ` · here for ${s.minutes} min`}</small></span>
                <span className={s.solving ? 'ok-text' : 'muted'}>{doing(s)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function Online() {
  const { user } = useAuth();
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    const load = () => { if (!document.hidden) api('/profiles/online').then((x) => { if (live) { setD(x); setError(''); } }).catch((e) => live && setError(e.message)); };
    load();
    const timer = setInterval(load, 20000);
    return () => { live = false; clearInterval(timer); };
  }, []);
  const list = [...(d?.students || [])].sort((a, b) => b.solving - a.solving || a.name.localeCompare(b.name));
  const mates = d?.my_class ? list.filter((s) => s.class_name === d.my_class) : [];
  const others = list.filter((s) => !mates.includes(s));
  return (
    <div className="board online">
      <PageBar title="Who is online">{d && <span className="muted">{list.filter((s) => s.solving).length} solving now</span>}</PageBar>
      {error && <p className="error">{error}</p>}
      {!d && !error && <p className="muted">Loading…</p>}
      {d && d.my_class && <People title={`Class ${d.my_class}`} list={mates} empty="Nobody from your class is here now." />}
      {d && <People title={d.my_class ? 'Other students' : 'Students'} list={others} empty="No other student is here now." />}
      {d && isStudent(user) && <p className="muted small">{user.settings.showOnline === false ? 'You are hidden from this list. ' : 'Others see that you are here and the subject, never the question. '}<Link to="/account">Change this in Settings</Link></p>}
    </div>
  );
}
