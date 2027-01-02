import { useEffect, useState } from 'react';
import { Link, useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { useAuth } from '../../lib/auth.jsx';
import Icon from '../../components/Icon.jsx';
import HomeworkFirst from '../../components/HomeworkFirst.jsx';
import PageBar from '../../components/PageBar.jsx';
import Standing from '../../components/Standing.jsx';
import { groupPapers, lastSubject, rememberSubject, shortPaper, shortSubject } from '../../lib/subjects.js';
import { pct } from '../../lib/studentPoints.js';
import { waysToRevise } from '../../components/NextSteps.jsx';
import { usePapers } from '../../lib/papers.js';

// How much of a paper has been tried; a first answer already counts as something.
const tried = (p) => {
  const share = p.questions ? (p.attempted / p.questions) * 100 : 0;
  return share > 0 && share < 1 ? '<1%' : `${Math.floor(share)}%`;
};

// The subject's most recently answered paper, with a button that opens the next question of it.
function Continue({ papers }) {
  const navigate = useNavigate();
  const [recent, setRecent] = useState([]);
  const [problem, setProblem] = useState('');
  useEffect(() => { api('/stats').then((d) => setRecent(d.recent || [])).catch(() => {}); }, []);
  const last = recent.find((r) => papers.some((p) => p.number === r.paper));
  if (!last) return null;
  const go = async () => {
    try {
      const { id } = await api(`/papers/${last.paper}/next`);
      navigate(id ? `/question/${id}` : `/paper/${last.paper}`);
    } catch (e) {
      setProblem(e.message);
    }
  };
  return (
    <li className="lrow">
      <span className="lrow-side"><b>Next</b></span>
      <div className="lrow-card now">
        <span className="lrow-text">
          <b>Continue</b>{shortPaper(last.paper_label)}{last.subtopic ? ` · ${last.subtopic}` : ''}
          <small role={problem ? 'alert' : undefined}>{problem || 'You stopped here last time'}</small>
        </span>
        <button type="button" className="btn primary" onClick={go}>Continue</button>
      </div>
    </li>
  );
}

// The most urgent topic of this subject, with the first thing to do about it.
function ReviseFirst({ subjectId }) {
  const [steps, setSteps] = useState([]);
  useEffect(() => { api('/next-steps').then((d) => setSteps(d.steps || [])).catch(() => {}); }, []);
  const s = steps.find((x) => x.subject_id === subjectId);
  if (!s) return null;
  const [way] = waysToRevise(s);
  return (
    <li className="lrow">
      <span className="lrow-side"><b>Revise</b></span>
      <div className="lrow-card now">
        <span className="lrow-text"><b>{s.name}</b><small>{pct(s)}% of the marks so far{s.parts.length > 0 && ` · look at: ${s.parts.join(', ')}`}{s.book && ` · book: ${s.book}`} · <Link to="/progress">all your topics</Link></small></span>
        <Link to={way.to} className="btn">{way.text}</Link>
      </div>
    </li>
  );
}

// The student's class: every subject with its teacher, also those with no questions on the site yet.
function MyClass({ user, groups, plain }) {
  if (!user.subjects.length) return null;
  return (
    <section className="panel my-class" aria-label="My class">
      <h2>{user.class_name ? `Class ${user.class_name}` : 'My subjects'}</h2>
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>Subject</th><th>Teacher</th></tr></thead>
          <tbody>
            {user.subjects.map((s) => (
              <tr key={s.subject_id}>
                <td>{groups.some((g) => g.name === s.name) ? <Link to={`/?subject=${encodeURIComponent(s.name)}`}>{shortSubject(s.name)}</Link>
                  : plain ? shortSubject(s.name) : <>{shortSubject(s.name)}<br /><span className="muted small">No questions here yet</span></>}</td>
                <td>{s.teacher_name || 'No teacher yet'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// A student's start page: the papers of the subject chosen at the top.
export default function SubjectHome() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const { arena, homework } = useOutletContext() || {};
  const papers = usePapers(`${user.id}:${user.status}:${user.subject_name}`);
  const groups = groupPapers(papers);
  const wanted = params.get('subject') || lastSubject();
  const subject = groups.find((g) => g.name === wanted) || groups[0];
  const open = subject?.name;
  useEffect(() => { if (open) rememberSubject(open); }, [open]);
  if (!papers || !homework) return <p className="muted">Loading…</p>;
  // Homework comes first: the papers show again when it is handed in.
  if (homework.length) {
    return (
      <div className="board">
        <PageBar title="Practise" />
        <HomeworkFirst list={homework} />
        {arena && user.settings.showRating !== false && <Standing me={arena} />}
        <MyClass user={user} groups={[]} plain />
      </div>
    );
  }
  if (!subject) {
    return user.subjects.length ? <div className="board"><PageBar title="Practise" /><MyClass user={user} groups={groups} /></div>
      : <p className="muted">You have no subjects yet. Ask your teacher to add you to a class.</p>;
  }

  return (
    <div className="board">
      <PageBar title="Practise" label="My subjects"
        tabs={groups.map((g) => ({ to: `/?subject=${encodeURIComponent(g.name)}`, label: shortSubject(g.name), on: g === subject }))} />
      {arena && user.settings.showRating !== false && <Standing me={arena} />}
      <ul className="plain lrows panel">
        <Continue key={subject.name} papers={subject.papers} />
        <ReviseFirst subjectId={subject.papers[0].subject_id} />
        {subject.papers.map((p) => (
          <li key={p.number} className="lrow">
            <span className="lrow-side"><b>{tried(p)}</b><small>tried</small></span>
            <Link to={`/paper/${p.number}`} className="lrow-card">
              <span className="lrow-text">
                <b>{shortPaper(p.label)}</b>{p.title}
                <small>{p.attempted ? `${p.attempted} of ${p.questions} questions tried` : `Not started · ${p.questions} questions`}</small>
              </span>
              <Icon name="chevron" size={17} />
            </Link>
          </li>
        ))}
      </ul>
      <MyClass user={user} groups={groups} />
    </div>
  );
}
