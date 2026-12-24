import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import Icon from '../components/Icon.jsx';
import { groupPapers, lastSubject, shortPaper } from '../components/subjects.js';
import { usePapers } from '../papers.js';

// A student's start page: the papers of the subject chosen on the left.
export default function SubjectHome() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const papers = usePapers(`${user.id}:${user.status}:${user.subject_name}`);
  if (!papers) return <p className="muted">Loading…</p>;
  const groups = groupPapers(papers);
  const wanted = params.get('subject') || lastSubject();
  const subject = groups.find((g) => g.name === wanted) || groups[0];
  if (!subject) return <p className="muted">You have no subjects yet. Ask your teacher to add you to a class.</p>;

  return (
    <div className="study stack-lg">
      <header className="study-head">
        <h1>{subject.name}</h1>
        <p className="muted">Choose a paper, then a chapter.</p>
      </header>
      <ul className="plain sk-papers">
        {subject.papers.map((p) => (
          <li key={p.number}>
            <Link to={`/paper/${p.number}`} className="card study-row">
              <span className="grow">
                <b>{shortPaper(p.label)}</b>
                <small className="muted">{p.title} · {p.attempted} of {p.questions} tried</small>
              </span>
              <Icon name="arrow" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
