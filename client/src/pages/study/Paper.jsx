import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { isStudent, useAuth } from '../../lib/auth.jsx';
import { ScoreBadge } from '../../components/Meter.jsx';
import Icon from '../../components/Icon.jsx';
import { STATUSES } from '../../lib/papers.js';
import { askYes } from '../../components/Ask.jsx';

const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
// Circle colour of a question: grey = not tried, green = full marks, amber = some marks, red = none.
const dot = (awarded, marks) => (awarded === null || awarded === undefined ? '' : awarded >= marks ? 'full' : awarded > 0 ? 'part' : 'none');

// One paper: a grid of topics first; open a topic to see its questions, like a revision site's topic pages.
export default function Paper() {
  const { user } = useAuth();
  const { paper } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [info, setInfo] = useState(null);
  const [questions, setQuestions] = useState(null);
  const [error, setError] = useState('');
  const [search, setSearch] = useState(params.get('search') || '');
  const [reload, setReload] = useState(0);

  const chapter = params.get('chapter') || '';
  const searching = Boolean(params.get('search'));
  const inTopic = Boolean(chapter) || searching || ['exam', 'status', 'bookmarked'].some((k) => params.get(k));

  const filter = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    setParams(next, { replace: false });
  };

  useEffect(() => {
    let live = true;
    api('/papers').then((d) => live && setInfo(d.papers.find((p) => String(p.number) === paper) || null)).catch((e) => live && setError(e.message));
    return () => { live = false; };
  }, [paper, reload]);

  // The question list is only fetched once a topic, a search or a filter is chosen.
  useEffect(() => {
    if (!inTopic) { setQuestions(null); return undefined; }
    let live = true;
    setQuestions(null);
    api(`/papers/${paper}/questions?${params.toString()}`).then((d) => live && setQuestions(d.questions)).catch((e) => live && setError(e.message));
    return () => { live = false; };
  }, [paper, params, reload, inTopic]);

  useEffect(() => setSearch(params.get('search') || ''), [params]);

  const practise = async () => {
    try {
      const { id } = await api(`/papers/${paper}/next${chapter ? `?chapter=${chapter}` : ''}`);
      if (id) navigate(`/question/${id}`);
    } catch (e) {
      setError(e.message);
    }
  };

  const reset = async () => {
    if (!(await askYes(`Delete all your saved answers for ${info.label}? This cannot be undone.`))) return;
    try {
      await api(`/progress?paper=${paper}`, { method: 'DELETE' });
      setReload((n) => n + 1);
    } catch (e) {
      setError(e.message);
    }
  };

  const current = info?.chapters.find((c) => String(c.number) === chapter);
  const marksShown = useMemo(() => (questions || []).reduce((t, q) => t + q.marks, 0), [questions]);

  if (error) return <p className="error">{error}</p>;
  if (!info) return <p className="muted">Loading…</p>;

  const notesLink = info.subject_id ? `/notes/${info.subject_id}/${current ? current.number : 0}` : '/notes';
  const activeFilters = ['exam', 'status', 'bookmarked'].filter((k) => params.get(k)).length;
  const order = info.chapters;
  const at = current ? order.findIndex((c) => c.number === current.number) : -1;

  return (
    <div className="stack-lg">
      {!inTopic && (
        <>
          <header className="hub-head">
            <p className="eyebrow">{info.subject_name || info.subject_code} · {info.label}</p>
            <div className="hub-top">
              <h1>{info.title}</h1>
              <div className="hub-stats">
                <div className="hub-stat"><b>{pct(info.attempted, info.questions)}%</b><small>{info.attempted} of {info.questions} tried</small></div>
                <div className="hub-stat"><b>{info.available ? `${pct(info.earned, info.available)}%` : '—'}</b><small>of marks earned</small></div>
                <div className="hub-stat"><b>{info.chapters.length}</b><small>topics</small></div>
              </div>
            </div>
            <div className="pbar big"><span style={{ width: `${pct(info.attempted, info.questions)}%` }} /></div>
            <div className="hub-actions">
              <button type="button" className="primary" onClick={practise}>Practise next question <Icon name="arrow" size={16} /></button>
              {info.subject_id && <Link to="/notes" className="button">Revision notes</Link>}
              {info.subject_id && <Link to="/flashcards" className="button">Flashcards</Link>}
              <form onSubmit={(e) => { e.preventDefault(); filter('search', search.trim()); }} className="searchbox">
                <Icon name="search" size={16} />
                <input type="search" placeholder="Search questions" aria-label="Search questions" value={search} onChange={(e) => setSearch(e.target.value)} />
              </form>
            </div>
          </header>

          <section>
            <h2 className="unit-title">Topics</h2>
            <div className="topic-grid">
              {info.chapters.map((c) => {
                const p = pct(c.attempted, c.questions);
                const score = c.available ? pct(c.earned, c.available) : null;
                return (
                  <Link key={c.number} to={`?chapter=${c.number}`} className="topic-card">
                    <span className="topic-code">Topic {c.number}</span>
                    <h3>{c.name}</h3>
                    <span className="topic-progress">
                      <span className="pbar"><span style={{ width: `${p}%` }} /></span>
                      <small>{c.attempted} / {c.questions} tried{score !== null ? ` · ${score}% of marks` : ''}</small>
                    </span>
                    <span className="go">{c.attempted ? 'Continue' : 'Start'} <Icon name="arrow" size={14} /></span>
                  </Link>
                );
              })}
            </div>
          </section>
          {/* Students cannot delete their scores: the first try is kept for the teacher. */}
          {!isStudent(user) && <p><button type="button" className="link danger small" onClick={reset}>Reset my {info.label} progress</button></p>}
        </>
      )}

      {inTopic && (
        <>
          <header className="hub-head">
            <nav className="crumbs small" aria-label="Where you are">
              <Link to={`/paper/${paper}`}>{info.label}</Link>
              <span aria-hidden="true">›</span>
              <span>{current ? current.name : searching ? `Search: ${params.get('search')}` : 'Filtered questions'}</span>
            </nav>
            <div className="hub-top">
              <h1>{current ? `${current.number}. ${current.name}` : searching ? `Results for “${params.get('search')}”` : 'Questions'}</h1>
              {current && (
                <div className="hub-stats">
                  <div className="hub-stat"><b>{pct(current.attempted, current.questions)}%</b><small>{current.attempted} of {current.questions} tried</small></div>
                  <div className="hub-stat"><b>{current.available ? `${pct(current.earned, current.available)}%` : '—'}</b><small>of marks earned</small></div>
                </div>
              )}
            </div>
            <div className="hub-actions">
              <button type="button" className="primary" onClick={practise}>{current ? `Practise ${current.name}` : 'Practise next question'} <Icon name="arrow" size={16} /></button>
              {current && info.subject_id && <Link to={notesLink} className="button">Read the notes</Link>}
              <button type="button" className="link" onClick={() => setParams({}, { replace: false })}>← All topics</button>
            </div>
          </header>

          <div className="chips" role="group" aria-label="Show">
            {STATUSES.map(([value, label]) => (
              <button type="button" key={value} className={`btn chip${(params.get('status') || '') === value ? ' on' : ''}`} aria-pressed={(params.get('status') || '') === value} onClick={() => filter('status', value)}>{label}</button>
            ))}
            <button type="button" className={`btn chip${params.get('bookmarked') ? ' on' : ''}`} aria-pressed={!!params.get('bookmarked')} onClick={() => filter('bookmarked', params.get('bookmarked') ? '' : '1')}>
              <Icon name="star" size={14} /> Saved
            </button>
            <select aria-label="Exam sitting" value={params.get('exam') || ''} onChange={(e) => filter('exam', e.target.value)}>
              <option value="">All exam sittings</option>
              {info.exams.map((e) => <option key={e.code} value={e.code}>{e.label}</option>)}
            </select>
            {activeFilters > 0 && <button type="button" className="link small" onClick={() => setParams(chapter ? { chapter } : {}, { replace: false })}>Clear filters</button>}
          </div>

          {!questions ? (
            <p className="muted">Loading…</p>
          ) : questions.length === 0 ? (
            <div className="card empty">
              <p>No questions match these filters.</p>
              <button type="button" onClick={() => setParams(chapter ? { chapter } : {}, { replace: false })}>Clear filters</button>
            </div>
          ) : (
            <>
              <p className="muted small">{questions.length} questions · {marksShown} marks</p>
              <ul className="plain qs">
                {questions.map((q, n) => (
                  <li key={q.id}>
                    <Link to={`/question/${q.id}${params.get('status') === 'mistakes' ? '?again=1' : ''}`} className="qs-row">
                      <span className={`qs-num ${dot(q.awarded, q.marks)}`} aria-hidden="true">{n + 1}</span>
                      <span className="qs-main">
                        <b>{q.exam_label} · Q{q.label}</b>
                        <span>{q.preview.replace(/[`*#|]/g, '')}…</span>
                      </span>
                      <span className="qs-side">
                        {q.bookmarked && <Icon name="star" size={16} className="saved-icon" />}
                        <span className="muted small">[{q.marks}]</span>
                        <ScoreBadge awarded={q.awarded} marks={q.marks} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}

          {current && (
            <footer className="row spread">
              {at > 0 ? <Link className="button" to={`?chapter=${order[at - 1].number}`}>← {order[at - 1].name}</Link> : <span />}
              {at >= 0 && at < order.length - 1 ? <Link className="button" to={`?chapter=${order[at + 1].number}`}>{order[at + 1].name} →</Link> : <span />}
            </footer>
          )}
        </>
      )}
    </div>
  );
}
