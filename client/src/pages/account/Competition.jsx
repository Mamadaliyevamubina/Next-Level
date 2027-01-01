import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { isStudent, isTeacher, useAuth } from '../../lib/auth.jsx';
import Icon from '../../components/Icon.jsx';
import Avatar from '../../components/Avatar.jsx';
import { ordinal } from '../../lib/format.js';

// The competition: who has solved the most questions (full marks), or is the most accurate, this week, this month or ever.
// Every student is a train on the same line; the leader sets the length of the track.
export const PERIODS = [['week', 'This week'], ['month', 'This month'], ['all', 'All time']];
const REFRESH_MS = 30000;

const pct = (r) => (r.available ? Math.round((r.earned / r.available) * 100) : 0);
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

// Two competitions: who solved the most, and who gets the largest share of the marks. `ready`: has a place.
const SOLVED = { score: (r) => r.solved, label: 'solved', text: (r) => r.solved, ready: (r) => r.solved > 0, title: 'Questions solved (full marks)' };
const ACCURACY = { score: pct, label: 'of marks', text: (r) => `${pct(r)}%`, ready: (r) => Boolean(r.place), title: 'Share of the marks earned' };

// The same for accuracy: the place, or how many answers are missing for one.
function accuracyStanding(me, leaders, min, when) {
  if (me.place === null) {
    return { title: `${plural(min - me.tried, 'more answer')} to get your place`, text: `Accuracy counts from ${min} answered questions ${when === 'so far' ? '' : when}, so that one lucky answer cannot win. You have ${me.tried}.` };
  }
  const ahead = [...leaders].reverse().find((r) => r.place && r.place < me.place);
  return { title: `${pct(me)}% of the marks ${when}`, text: ahead ? `${ahead.name} is just ahead with ${pct(ahead)}%. Read each question twice: only your first try counts.` : 'You are in first place. Only your first try counts, so take your time.' };
}

// The student's own standing: their place, and how many questions to the next place and to first.
function MyStanding({ me, leaders, period, mode, min }) {
  const when = { week: 'this week', month: 'this month', all: 'so far' }[period];
  if (!me) return null;
  const ahead = [...leaders].reverse().find((r) => r.place < me.place);
  const first = leaders[0];
  // One more than the student above passes them (ties are split by marks earned).
  const toNext = ahead ? ahead.solved - me.solved + 1 : 0;
  const toFirst = first ? first.solved - me.solved : 0;
  const ready = mode.ready(me);
  const accuracy = mode === ACCURACY && accuracyStanding(me, leaders, min, when);
  return (
    <section className="card standing" aria-live="polite">
      <div className={`standing-place${me.place === 1 && ready ? ' first' : ''}`}>
        <small>Your place</small>
        <b>{ready ? ordinal(me.place) : '–'}</b>
      </div>
      <div className="grow">
        <h2>{accuracy ? accuracy.title : me.solved > 0 ? `${plural(me.solved, 'question')} solved ${when}` : `You have not solved a question ${when} yet`}</h2>
        <p className="muted">
          {accuracy ? accuracy.text : me.solved === 0
            ? 'Get full marks on any question and you join the line.'
            : me.place === 1
              ? (leaders[1] && leaders[1].solved === me.solved ? 'You share first place. One more solved question puts you ahead.' : 'You are in first place. Keep going to stay there.')
              : `Solve ${plural(toNext, 'more question')} to pass ${ahead.name}${first && ahead.id !== first.id && toFirst > 0 ? `, and ${toFirst} to draw level with ${first.name} in first place` : ''}.`}
        </p>
      </div>
      <Link to="/" className="btn primary"><Icon name="arrow" size={16} /> Practise now</Link>
    </section>
  );
}

// The top three.
function Podium({ leaders, mode, nameOf }) {
  const top = leaders.filter(mode.ready).slice(0, 3);
  if (!top.length) return null;
  return (
    <ol className="podium plain" aria-label="Top three">
      {top.map((r) => (
        <li key={r.id} className={`podium-step p${r.place}${r.me ? ' me' : ''}`}>
          <span className="podium-place">{ordinal(r.place)}</span>
          <Avatar id={r.id} name={r.name} />
          <b>{nameOf(r)}</b>
          <span className="muted small">{r.class_name ? `Class ${r.class_name}` : 'Student'}</span>
          <span className="podium-score"><b>{mode.text(r)}</b> {mode.label}</span>
        </li>
      ))}
    </ol>
  );
}

// Class against class, by questions solved per student or by the share of the marks. Choosing a class shows the ranking inside it.
function ClassTable({ rows, mine, chosen, onChoose, mode, min }) {
  const accuracy = mode === ACCURACY;
  const top = accuracy ? 100 : Math.max(0.1, ...rows.map((c) => c.average));
  const each = (c) => <><b>{c.average}</b><small>each</small></>;
  const marks = (c) => <><b>{pct(c)}%</b><small>marks</small></>;
  return (
    <section className="card">
      <h2>Class against class</h2>
      <p className="muted small">{accuracy ? `Ordered by the share of the marks the class earned. A class needs ${min} answers for a place.` : 'Ordered by questions solved per student, so big and small classes are equal.'} Choose a class to see its students.</p>
      <ol className="plain race" aria-label={accuracy ? 'Classes by accuracy' : 'Classes by questions solved per student'}>
        {rows.map((c) => (
          <li key={c.name}>
            <button type="button" className={`bare race-row class-row${c.name === chosen ? ' me' : ''}`} aria-pressed={c.name === chosen} onClick={() => onChoose(c.name)}>
              <span className="race-place">{(accuracy ? c.place : c.solved > 0 && c.place) || '–'}</span>
              <span className="avatar sm">{c.name.slice(0, 3)}</span>
              <span className="race-name">
                <b>Class {c.name}</b>
                <small>{c.name === mine ? 'Your class · ' : ''}{c.taking_part}/{c.students} taking part</small>
              </span>
              <span className="race-track" aria-hidden="true"><span className="race-fill" style={{ width: `${((accuracy ? pct(c) : c.average) / top) * 100}%` }} /></span>
              <span className="race-num">{accuracy ? marks(c) : each(c)}</span>
              <span className="race-num hide-sm" title="Questions solved by the whole class"><b>{c.solved}</b><small>solved</small></span>
              <span className="race-num hide-sm">{accuracy ? each(c) : marks(c)}</span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function Competition() {
  const { user } = useAuth();
  const [filters, setFilters] = useState({ by: 'solved', period: 'week', subject: '', class: '' });
  const [view, setView] = useState('world'); // everybody, or class by class
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [updated, setUpdated] = useState(null);
  const live = useRef(true);

  const load = () => {
    const q = new URLSearchParams();
    q.set('by', filters.by);
    q.set('period', filters.period);
    if (filters.subject) q.set('subject', filters.subject);
    if (filters.class) q.set('class', filters.class);
    return api(`/leaderboard?${q}`)
      .then((d) => {
        if (!live.current) return;
        setData(d);
        setError('');
        setUpdated(new Date());
        // The server picks the student's own subject first; keep it selected from then on.
        if (!filters.subject) setFilters((f) => (f.subject ? f : { ...f, subject: d.subject === null ? 'all' : String(d.subject) }));
      })
      .catch((e) => live.current && setError(e.message));
  };

  useEffect(() => {
    live.current = true;
    load();
    // The table refreshes by itself while the page is open, so a class can watch the race.
    const t = setInterval(() => { if (document.visibilityState === 'visible') load(); }, REFRESH_MS);
    return () => { live.current = false; clearInterval(t); };
  }, [filters.by, filters.period, filters.subject, filters.class]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k) => (v) => setFilters((f) => ({ ...f, [k]: v }));
  // Classes opens on the student's own class, or for teachers on the class in first place.
  const show = (next) => {
    setView(next);
    set('class')(next === 'classes' ? data?.my_class || data?.class_table?.[0]?.name || '' : '');
  };
  const leaders = data?.leaders || [];
  // What is on screen follows the answer of the server, so the numbers never change meaning before they arrive.
  const mode = data?.by === 'accuracy' ? ACCURACY : SOLVED;
  const top = mode === ACCURACY ? 100 : Math.max(1, ...leaders.map((r) => r.solved));
  // Teachers open a student's results from the table.
  const nameOf = (r) => (isTeacher(user) ? <Link to={`/competition/student/${r.id}?period=${data.period}`}>{r.name}</Link> : <Link to={r.me ? '/profile' : `/profile/${r.id}`}>{r.name}{r.me ? ' (you)' : ''}</Link>);
  const subjectName = data?.subjects.find((s) => s.id === data.subject)?.name.replace(/\s*\(.*\)$/, '') || 'All subjects';

  return (
    <div className="stack-lg competition">
      <header className="card hero-card row spread">
        <div>
          <h1>Competition</h1>
          <p className="muted">{filters.by === 'accuracy' ? `Who gets the largest share of the marks. Only the first try counts, and you need ${data?.min_answers ?? 10} answers for a place.` : 'Who has solved the most questions. A question counts as solved when the first try gets full marks.'}{isTeacher(user) && ' Press a name to see their results.'}</p>
        </div>
        {updated && <span className="muted small live-note"><span className="live-dot" aria-hidden="true" /> Live · updates every 30 seconds</span>}
      </header>

      <div className="row comp-filters">
      <div className="seg" role="group" aria-label="Kind of competition">
        {[['solved', 'Most solved'], ['accuracy', 'Highest accuracy']].map(([k, label]) => (
          <button key={k} type="button" className={filters.by === k ? 'on' : ''} aria-pressed={filters.by === k} onClick={() => set('by')(k)}>{label}</button>
        ))}
      </div>
      <div className="seg comp-view" role="group" aria-label="Competition">
        {[['world', 'Worldwide'], ['classes', 'Classes']].map(([k, label]) => (
          <button key={k} type="button" className={view === k ? 'on' : ''} aria-pressed={view === k} onClick={() => show(k)} disabled={!data}>{label}</button>
        ))}
      </div>
      </div>
      <p className="muted small">{view === 'world' ? 'Every student on Next Level.' : 'How each class is doing, and the ranking inside each class.'}</p>

      <div className="row comp-filters">
        <div className="seg" role="group" aria-label="Time period">
          {PERIODS.map(([k, label]) => (
            <button key={k} type="button" className={filters.period === k ? 'on' : ''} aria-pressed={filters.period === k} onClick={() => set('period')(k)}>{label}</button>
          ))}
        </div>
        {data && (
          <>
            <label className="inline-field">
              <span className="visually-hidden">Subject</span>
              <select value={filters.subject || (data.subject === null ? 'all' : String(data.subject))} onChange={(e) => set('subject')(e.target.value)}>
                <option value="all">All subjects</option>
                {data.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </label>
          </>
        )}
      </div>

      {error && <p className="error">{error}</p>}
      {!data && !error && <p className="muted">Loading…</p>}

      {data && (
        <>
          {view === 'classes' && (data.class_table?.length
            ? <ClassTable rows={data.class_table} mine={data.my_class} chosen={filters.class} onChoose={set('class')} mode={mode} min={data.min_answers} />
            : <p className="muted">No classes yet.</p>)}
          {view === 'classes' && filters.class && <h2>Inside class {filters.class}</h2>}

          {isStudent(user) && <MyStanding me={data.me} leaders={leaders} period={data.period} mode={mode} min={data.min_answers} />}

          <div className="stats comp-stats">
            <div className="stat"><span className="icon-tile"><Icon name="users" size={20} /></span><div><b>{data.competitors - data.not_started}</b><span>of {data.competitors} students taking part</span></div></div>
            <div className="stat"><span className="icon-tile"><Icon name="check" size={20} /></span><div><b>{data.solved_total}</b><span>questions solved in {subjectName}</span></div></div>
            <div className="stat"><span className="icon-tile"><Icon name="flame" size={20} /></span><div><b>{data.active_now}</b><span>{data.active_now === 1 ? 'student' : 'students'} solving right now</span></div></div>
          </div>

          <Podium leaders={leaders} mode={mode} nameOf={nameOf} />

          <section className="card">
            <h2 className="visually-hidden">Full table</h2>
            {leaders.filter((r) => r.tried > 0).length === 0 ? (
              <div className="empty">
                <p><b>Nobody has answered a question {data.period === 'all' ? 'yet' : data.period === 'week' ? 'this week' : 'this month'}.</b></p>
                <p className="muted">The first full-marks answer takes first place.</p>
              </div>
            ) : (
              <ol className="plain race" aria-label={mode === ACCURACY ? 'Students by accuracy' : 'Students by questions solved'}>
                {leaders.map((r) => (
                  <li key={r.id} className={`race-row${r.me ? ' me' : ''}${r.place <= 3 && mode.ready(r) ? ` top p${r.place}` : ''}`}>
                    <span className="race-place">{mode.ready(r) ? r.place : '–'}</span>
                    <Avatar id={r.id} name={r.name} size="sm" />
                    <span className="race-name">
                      <b>{nameOf(r)}</b>
                      <small>
                        {r.class_name ? `Class ${r.class_name}` : 'Student'}
                        {mode === ACCURACY && !mode.ready(r) && ` · needs ${data.min_answers - r.tried} more`}
                        {r.active && (mode === SOLVED || mode.ready(r)) && <> · <span className="ok-text">solving now</span></>}
                      </small>
                    </span>
                    <span className="race-track" aria-hidden="true">
                      <span className="race-fill" style={{ width: `${mode.ready(r) ? (mode.score(r) / top) * 100 : 0}%` }} />
                    </span>
                    <span className="race-num" title={mode.title}><b>{mode.text(r)}</b><small>{mode === ACCURACY ? 'marks' : 'solved'}</small></span>
                    <span className="race-num hide-sm" title="Questions answered"><b>{r.tried}</b><small>tried</small></span>
                    <span className="race-num hide-sm" title={(mode === ACCURACY ? SOLVED : ACCURACY).title}><b>{(mode === ACCURACY ? SOLVED : ACCURACY).text(r)}</b><small>{mode === ACCURACY ? 'solved' : 'marks'}</small></span>
                  </li>
                ))}
              </ol>
            )}
            {data.not_started > 0 && <p className="muted small comp-foot">{plural(data.not_started, 'more student has', 'more students have')} not answered a question {data.period === 'all' ? 'yet' : 'in this period'}.</p>}
          </section>
        </>
      )}
    </div>
  );
}
