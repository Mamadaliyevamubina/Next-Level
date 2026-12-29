import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../lib/auth.jsx';
import { makeTest, questionsOf, saveTest } from '../../lib/tests.js';

const COUNTS = [10, 20, 30, 40];
const shortName = (label) => label.replace(/^.*?((Paper \d+)|(Topic practice))$/, '$1');

// Make a test: papers, topics, number of questions, time, and when to show the answers.
export default function TestSetup({ code, papers }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [chosen, setChosen] = useState([papers[0].number]);
  const [topics, setTopics] = useState([]); // none = all
  const [count, setCount] = useState(10);
  const [timed, setTimed] = useState(true);
  const [exam, setExam] = useState(false);
  const [all, setAll] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let live = true;
    setError('');
    questionsOf(chosen).then((q) => live && setAll(q)).catch((e) => live && setError(e.message));
    return () => { live = false; };
  }, [chosen]);

  const chapters = useMemo(() => [...new Map((all || []).map((q) => [q.chapter, q.chapter_name])).entries()].sort((a, b) => a[0] - b[0]), [all]);
  const wanted = topics.filter((t) => chapters.some(([n]) => n === t));
  const pool = (all || []).filter((q) => !wanted.length || wanted.includes(q.chapter));
  const flip = (list, set, v) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const begin = () => {
    const name = wanted.length === 1 ? chapters.find(([n]) => n === wanted[0])[1] : wanted.length ? `${wanted.length} topics` : 'All topics';
    const test = makeTest({ code, pool, count, exam, timed, title: `${name} · ${papers.filter((p) => chosen.includes(p.number)).map((p) => shortName(p.label)).join(', ')}` });
    if (!saveTest(user?.id, test)) { setError('This browser cannot save the test. Leave private browsing, or free some space, and try again.'); return; }
    navigate(`/test/${test.id}`);
  };

  return (
    <section className="panel stack-lg">
      <fieldset className="pick">
        <legend>Papers</legend>
        <div className="chips small-chips">
          {papers.map((p) => (
            <button key={p.number} type="button" className="btn" aria-pressed={chosen.includes(p.number)}
              onClick={() => { if (chosen.length > 1 || !chosen.includes(p.number)) flip(chosen, setChosen, p.number); }}>
              {shortName(p.label)}: {p.title}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="pick">
        <legend>Topics</legend>
        {!all ? <p className="muted">Loading…</p> : (
          <div className="chips small-chips">
            <button type="button" className="btn" aria-pressed={!wanted.length} onClick={() => setTopics([])}>All topics</button>
            {chapters.map(([n, name]) => <button key={n} type="button" className="btn" aria-pressed={wanted.includes(n)} onClick={() => flip(topics, setTopics, n)}>{name}</button>)}
          </div>
        )}
      </fieldset>
      <fieldset className="pick">
        <legend>Number of questions</legend>
        <div className="chips small-chips">
          {COUNTS.map((n) => <button key={n} type="button" className="btn" aria-pressed={count === n} onClick={() => setCount(n)}>{n}</button>)}
        </div>
      </fieldset>
      <fieldset className="pick">
        <legend>Answers</legend>
        <div className="chips small-chips">
          <button type="button" className="btn" aria-pressed={!exam} onClick={() => setExam(false)}>After each question</button>
          <button type="button" className="btn" aria-pressed={exam} onClick={() => setExam(true)}>Only at the end, like an exam</button>
        </div>
      </fieldset>
      <label className="check-row"><input type="checkbox" checked={timed} onChange={(e) => setTimed(e.target.checked)} /> Use a timer, at the speed of the real exam</label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="row">
        <button type="button" className="btn primary" onClick={begin} disabled={!pool.length}>Start the test</button>
        {all && <span className="muted small">{pool.length < count ? `Only ${pool.length} questions match, so the test has ${pool.length}.` : `${pool.length} questions to choose from.`}</span>}
      </div>
    </section>
  );
}
