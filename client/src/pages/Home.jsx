import { Link } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { COURSE_INFO, fmt, sortCourses, useCatalog } from '../catalog.js';
import Icon from '../components/Icon.jsx';
import StudyStops from '../components/StudyStops.jsx';
import { isStudent } from '../auth.jsx';
import { usePapers } from '../papers.js';

const STEPS = [
  ['Pick a topic', 'Choose a paper, then a chapter or subtopic you want to work on.'],
  ['Answer like the exam', 'Write your answer before you look at anything else.'],
  ['Mark it honestly', 'Tick the mark-scheme points you made. Your progress is saved to your account.'],
];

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
  // Students see the papers their account can open.
  const list = sortCourses(courses || [])
    .map((c) => (user && isStudent(user) && mine ? { ...c, papers: c.papers.filter((p) => mine.some((m) => m.number === p.number)) } : c))
    .filter((c) => c.papers.length);
  const total = list.reduce((t, c) => t + c.questions, 0);
  const paperCount = list.reduce((t, c) => t + c.papers.length, 0);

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
    <div className="home">
      <section className="h-hero">
        <div>
          <h1>Practise smarter.<br /><span>Reach the next level.</span></h1>
          <p>Cambridge IGCSE and A Level Computer Science, Chemistry and Biology past-paper questions, sorted by topic and checked against the official mark scheme point by point.</p>
          <div className="h-cta">
            <Link className="h-btn light" to="/login?role=student"><Icon name="users" /> I’m a student</Link>
            <Link className="h-btn ghost" to="/login?role=teacher"><Icon name="school" /> I’m a teacher</Link>
          </div>
          <p>New student? <Link to="/signup" style={{ color: '#fff', textDecoration: 'underline' }}>Create an account</Link></p>
          <div className="h-facts">
            <div><b>{courses ? fmt(total) : '…'}</b><span>question parts</span></div>
            <div><b>{courses ? paperCount : '…'}</b><span>papers, {courses ? list.length : '…'} courses</span></div>
            <div><b>2021–2026</b><span>past papers</span></div>
          </div>
          <p className="h-school">Dombit International School · Cambridge IGCSE &amp; A Level</p>
        </div>
        <div className="h-sample" aria-hidden="true">
          <div className="h-sample-top"><i /><i /><i /><span>0620/22 · Q1 · 1 mark</span></div>
          <div className="h-sample-body">
            <p>Which gas has the slowest rate of diffusion?</p>
            <ol>
              <li><b>A</b> H₂</li><li><b>B</b> NH₃</li><li><b>C</b> CH₄</li><li className="on"><b>D</b> CO₂</li>
            </ol>
          </div>
          <div className="h-mark"><span>✓ Largest M<sub>r</sub> diffuses slowest</span><b>1 / 1</b></div>
        </div>
      </section>

      <StudyStops />

      {error && <p className="error h-error">Could not load the courses: {error}</p>}
      {!courses && !error && <p className="muted h-error">Loading courses…</p>}
      {list.map((c) => <Course key={c.code} course={c} />)}

      <section className="h-steps" aria-labelledby="how-it-works">
        <h2 id="how-it-works" className="visually-hidden">How it works</h2>
        {STEPS.map(([title, text], i) => (
          <div className="h-step" key={title}><i>{i + 1}</i><div><h3>{title}</h3><p>{text}</p></div></div>
        ))}
      </section>
    </div>
  );
}
