import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { COURSE_INFO, fmt, sortCourses, useCatalog } from '../catalog.js';
import Icon from '../components/Icon.jsx';
import { isStudent } from '../auth.jsx';
import { shortSubject } from '../components/subjects.js';
import { usePapers } from '../papers.js';

function PaperCard({ paper, icon, big }) {
  const chips = [...paper.chapters].sort((a, b) => b.questions - a.questions).slice(0, big ? 4 : 0).sort((a, b) => a.number - b.number);
  return (
    <Link className={`h-paper${big ? ' big' : ''}`} to={`/paper/${paper.number}`}>
      <div className="h-paper-top">
        {big && <span className="h-tile"><Icon name={icon || 'book'} size={24} /></span>}
        <span className="h-num">{paper.label}</span>
      </div>
      <h3>{paper.title}</h3>
      <p>{paper.description}</p>
      {chips.length > 0 && <div className="h-chips">{chips.map((c) => <span key={c.number}>{c.name}</span>)}</div>}
      <div className="h-paper-foot">
        <span className="h-count"><b>{fmt(paper.questions)}</b> {big ? `question parts · ${paper.sittings} papers` : 'parts'}</span>
        <span className="h-go">Practise <Icon name="arrow" size={16} /></span>
      </div>
    </Link>
  );
}

function Course({ course }) {
  const info = COURSE_INFO[course.code] || { eyebrow: course.code, heading: course.name, blurb: '', icons: {} };
  const n = course.papers.length;
  const cols = n <= 2 ? 'two' : n === 4 ? 'four' : 'three';
  return (
    <section className={`h-course line-${/^(0620|9701)/.test(course.code) ? 'chem' : /^9700/.test(course.code) ? 'bio' : /^9609/.test(course.code) ? 'biz' : 'cs'}`} id={`course-${course.code}`}>
      <div className="h-course-head">
        <div>
          <span className="h-label">{info.eyebrow}</span>
          <h2>{info.heading}</h2>
          <p>{info.blurb}</p>
        </div>
        <span className="h-badge">{course.sittings} papers · {fmt(course.questions)} question parts</span>
      </div>
      <div className={`h-papers ${cols}`}>
        {course.papers.map((p) => <PaperCard key={p.number} paper={p} icon={info.icons[p.number]} big={n !== 4} />)}
      </div>
    </section>
  );
}

// `courses` shows only the course list (the Practise page); without it, visitors get the home page.
export default function Home({ courses: practise = false }) {
  const { user } = useAuth();
  const { courses, error } = useCatalog();
  const mine = usePapers('', !!user);
  // A subject card on the home page links to its course here; scroll to it once the list has loaded.
  const { hash } = useLocation();
  useEffect(() => { if (hash && courses) document.getElementById(hash.slice(1))?.scrollIntoView(); }, [hash, courses]);
  // Students see the papers their account can open.
  const list = sortCourses(courses || [])
    .map((c) => (user && isStudent(user) && mine ? { ...c, papers: c.papers.filter((p) => mine.some((m) => m.number === p.number)) } : c))
    .filter((c) => c.papers.length);

  // Logged in, this page is the course index inside the app: the same title card as every app page,
  // no marketing banner and no "how it works" for someone who is already practising.
  if (user || practise) {
    return (
      <div className="home in-app stack-lg">
        <section className="card hero-card">
          <h1>Practise</h1>
          <p className="muted">Pick a paper, then a topic. Answer first, then check your answer against the mark scheme.</p>
        </section>
        {error && <p className="error">Could not load the courses: {error}</p>}
        {!courses && !error && <p className="muted">Loading courses…</p>}
        {list.map((c) => <Course key={c.code} course={c} />)}
      </div>
    );
  }

  return (
    <div className="home landing stack-lg">
      <section className="landing-head">
        <div>
          <h1>Past-paper practice for Dombit students</h1>
          <p>Write your answer, then check it against the mark scheme.</p>
        </div>
        <div className="row">
          <Link className="btn primary" to="/login?role=student">I’m a student</Link>
          <Link className="btn" to="/login?role=teacher">I’m a teacher</Link>
        </div>
      </section>

      {error && <p className="error">Could not load the courses: {error}</p>}
      {!courses && !error && <p className="muted">Loading courses…</p>}
      {list.length > 0 && (
        <section className="panel" aria-labelledby="papers-h">
          <h2 id="papers-h">Choose a paper</h2>
          <ul className="plain lrows">
            {list.map((c) => (
              <li key={c.code} className="lrow">
                <span className="lrow-side"><b>{c.code}</b><small>{/^0/.test(c.code) ? 'IGCSE' : 'A Level'}</small></span>
                <div className="lrow-card">
                  <div className="lrow-text">
                    <b>{shortSubject(c.name).replace(/ IGCSE$/, '')}</b>
                    <span className="lrow-links">{c.papers.map((p) => <Link key={p.number} to={`/paper/${p.number}`}>{p.title}</Link>)}</span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
