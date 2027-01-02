import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import StartCodes from '../../components/StartCodes.jsx';
import PageBar from '../../components/PageBar.jsx';
import Icon from '../../components/Icon.jsx';
import { studentPoints, sum } from '../../lib/studentPoints.js';
import { classLink } from './Statistics.jsx';
import { classPath, useMyClasses } from '../../lib/myClasses.js';

// When the student last opened Next Level, in words.
function seen(at) {
  const day = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const days = Math.round((day(new Date()) - day(new Date(at))) / 86400000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  return days < 7 ? `${days} days ago` : new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

// What to know about each student of a subject, in one line, as the statistics say it: { id: { text, serious } }.
function useAdvice(name, subjects) {
  const [advice, setAdvice] = useState({});
  const key = subjects?.map((s) => s.id).join();
  useEffect(() => {
    let live = true;
    for (const id of (key || '').split(',').filter(Boolean).slice(0, 4)) { // an admin sees classes with many subjects
      api(`/teacher/statistics/class?${new URLSearchParams({ name, subject: id })}`).then((d) => { const all = sum(d.students); if (live) setAdvice((a) => ({ ...a, [id]: Object.fromEntries(d.students.map((s) => {
        const p = studentPoints(s, d.topics, all);
        return [s.id, p.work[0] ? { text: p.work[0].text, serious: p.needsHelp } : { text: p.good[0] || '' }];
      })) })); }).catch(() => {});
    }
    return () => { live = false; };
  }, [name, key]);
  return advice;
}

// One class: the subjects taught in it, each with its students.
export default function ClassPage() {
  const [params] = useSearchParams();
  const name = params.get('name') || '';
  const { classes, error } = useMyClasses();
  const [students, setStudents] = useState(null);
  const [papers, setPapers] = useState([]);
  const [problem, setProblem] = useState('');
  useEffect(() => { api('/teacher/students').then((d) => { setStudents(d.students); setPapers(d.papers); }).catch((e) => setProblem(e.message)); }, []);

  const advice = useAdvice(name, classes?.find((c) => c.name.toLowerCase() === name.toLowerCase())?.subjects);

  if (error || problem) return <p className="error">{error || problem}</p>;
  if (!classes || !students) return <p className="muted">Loading…</p>;
  const cls = classes.find((c) => c.name.toLowerCase() === name.toLowerCase());
  if (!cls) return <div className="stack"><p className="muted">That class was not found.</p><Link to="/classes">All classes</Link></div>;

  const inSubject = (subject) => students.filter((s) => s.subjects.some((x) => x.subject_id === subject.id
    && (x.class_name || s.class_name || '').toLowerCase() === cls.name.toLowerCase()));

  // A student's score in one subject, from their first try at each question of its papers.
  const score = (student, subject) => {
    const mine = student.papers.filter((p) => papers.some((x) => x.number === p.paper && x.subject_name === subject.name));
    const available = mine.reduce((t, p) => t + p.available, 0);
    return available ? `${Math.round((mine.reduce((t, p) => t + p.earned, 0) / available) * 100)}%` : '—';
  };
  const waiting = students.filter((s) => s.status === 'pending' && cls.subjects.some((x) => inSubject(x).some((y) => y.id === s.id))).length;

  // Totals for the whole class, each student counted once.
  const everyone = [...new Map(cls.subjects.flatMap(inSubject).map((s) => [s.id, s])).values()];
  const room = cls.subjects.length === 1 ? cls.subjects[0].room : null;
  let earned = 0;
  let available = 0;
  for (const subject of cls.subjects) {
    for (const s of inSubject(subject)) {
      for (const p of s.papers) {
        if (!papers.some((x) => x.number === p.paper && x.subject_name === subject.name)) continue;
        earned += p.earned;
        available += p.available;
      }
    }
  }
  const approved = everyone.filter((s) => s.status !== 'pending').length;
  const noPin = everyone.filter((s) => s.status === 'approved' && s.id_login && !s.has_pin && s.class_name?.toLowerCase() === cls.name.toLowerCase()).length;
  const totals = [
    [room?.capacity && approved <= room.capacity ? `${approved} of ${room.capacity}` : approved, 'students joined'],
    [available ? `${Math.round((earned / available) * 100)}%` : '—', 'average score'],
    [everyone.filter((s) => s.week_attempts > 0).length, 'practised this week'],
  ];

  return (
    <div className="board">
      <PageBar title="My classes" label="Classes"
        tabs={[...classes.map((c) => ({ to: classPath(c.name), label: c.name || 'No class', on: c === cls })), { to: '/classes', label: 'Add or edit' }]}>
        <Link className="btn primary" to="/teacher/assignments">Assign work</Link>
      </PageBar>
      <div className="panel stack">
      <ul className="plain class-totals">
        <li><b>{cls.name ? `Class ${cls.name}` : 'No class'}</b>{cls.grades.length > 0 && <span className="muted">Grade {cls.grades.join(', ')}</span>}</li>
        {totals.map(([value, label]) => <li key={label}><b>{value}</b><span className="muted">{label}</span></li>)}
      </ul>

      {waiting > 0 && <p className="notice">{waiting} waiting for approval. <Link to="/teacher?status=pending">Review sign-ups</Link></p>}

      {noPin > 0 && <StartCodes key={cls.name} className={cls.name} waiting={noPin} />}

      {cls.subjects.length === 0 && <p className="muted">This class has no subject yet. <Link to="/classes">Edit it</Link> to choose one.</p>}

      {cls.subjects.map((subject) => {
        const list = inSubject(subject);
        return (
          <section key={subject.id} className="stack" aria-label={subject.name}>
            <div className="row spread">
              <h2>{subject.name}</h2>
              <div className="row"><span className="badge">{list.length} student{list.length === 1 ? '' : 's'}</span>
                {list.length > 0 && <Link className="btn sm" to={classLink({ class_name: cls.name, subject_id: subject.id })}>Statistics<span className="visually-hidden"> of {subject.name}</span></Link>}</div>
            </div>
            {list.length === 0 ? <p className="muted">No students have joined yet.</p> : (
              <ul className="plain lrows">
                {list.map((s) => {
                  const a = advice[subject.id]?.[s.id];
                  return (
                    <li key={s.id} className="lrow">
                      <span className={`lrow-side${a?.serious ? ' bad' : ''}`}><b>{score(s, subject)}</b><small>{s.week_attempts} this week</small></span>
                      <Link to={`/teacher/student/${s.id}`} className={`lrow-card${a?.serious ? ' warn' : ''}`}>
                        <span className="lrow-text"><b>{s.name}</b><small>{s.status === 'pending' ? 'Waiting for approval' : [a?.text, s.last_seen_at ? `last seen ${seen(s.last_seen_at)}` : 'not here yet'].filter(Boolean).join(' · ')}</small></span>
                        <Icon name="chevron" size={17} />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      })}
      </div>
    </div>
  );
}
