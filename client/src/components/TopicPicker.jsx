import { useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api.js';
import { examParts } from '../lib/pastPapers.js';
import { pickQuestions } from '../lib/pickQuestions.js';

export const MAX_QUESTIONS = 100; // the server's limit for one assignment
const COUNTS = [5, 10, 20, 30];
const unique = (list) => [...new Set(list)];
const flip = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

// Subject → paper → topics, years and version, then how many. The site chooses that many questions.
// start: a paper and topics that are already chosen, { paper, topics }.
// onPick(questions, name, old) adds them; old holds the ids of the set they replace.
export default function TopicPicker({ papers, picked, onPick, start }) {
  const [subject, setSubject] = useState('');
  const [paper, setPaper] = useState(start?.paper || '');
  const [topics, setTopics] = useState(start?.topics || []); // none = all
  const [years, setYears] = useState([]);
  const [version, setVersion] = useState('');
  const [count, setCount] = useState('20');
  const [all, setAll] = useState(null);
  const [last, setLast] = useState([]); // the ids added last
  const [error, setError] = useState('');

  const list = (papers || []).filter((p) => p.questions > 0);
  const subjects = unique(list.map((p) => p.subject_name));
  const subjectNow = subject || (paper && list.find((p) => String(p.number) === paper)?.subject_name) || (subjects.length === 1 ? subjects[0] : '');
  const ofSubject = list.filter((p) => p.subject_name === subjectNow);
  const paperNow = ofSubject.find((p) => String(p.number) === paper);

  const choosePaper = (value) => { setPaper(value); setTopics([]); setYears([]); setVersion(''); setLast([]); };

  useEffect(() => {
    setAll(null);
    setError('');
    if (!paper) return undefined;
    let live = true;
    api(`/papers/${paper}/questions`)
      .then((d) => live && setAll(d.questions.map((q) => ({ ...q, ...(({ year, version: v }) => ({ year, version: v }))(examParts({ label: q.exam_label || '' }) || {}) }))))
      .catch((e) => live && setError(e.message));
    return () => { live = false; };
  }, [paper]);

  const allYears = useMemo(() => unique((all || []).map((q) => q.year).filter(Boolean)).sort().reverse(), [all]);
  const versions = useMemo(() => unique((all || []).map((q) => q.version).filter(Boolean)).sort(), [all]);
  const inTime = (all || []).filter((q) => (!years.length || years.includes(q.year)) && (!version || q.version === version));
  const pool = inTime.filter((q) => !topics.length || topics.includes(q.chapter));
  const have = new Set(picked.map((q) => q.id));
  const fresh = pool.filter((q) => !have.has(q.id));
  const lastThere = last.filter((id) => have.has(id));

  const wanted = Math.floor(Number(count)) || 0;
  const add = (old) => {
    const room = MAX_QUESTIONS - picked.length + old.length;
    // A swap prefers questions that were not in the old set, and falls back on those when there are too few others.
    const n = Math.min(old.length || wanted, room);
    const chosen = pickQuestions(fresh, n);
    const back = old.length && chosen.length < n ? pickQuestions(pool.filter((q) => old.includes(q.id)), n - chosen.length) : [];
    const questions = [...chosen, ...back].map((q) => ({ ...q, paper_label: paperNow.label }));
    const topic = topics.length === 1 ? paperNow.chapters.find((c) => c.number === topics[0])?.name : topics.length ? `${topics.length} topics` : 'Mixed topics';
    onPick(questions, [topic, paperNow.label, [...years].sort().join(', ')].filter(Boolean).join(' · '), old);
    setLast(questions.map((q) => q.id));
  };
  const room = MAX_QUESTIONS - picked.length;
  const willAdd = Math.min(wanted, fresh.length, room);

  if (!papers) return <p className="muted">Loading…</p>;
  if (!list.length) return <p className="muted">There are no questions for your subjects yet. Use “Upload a file”.</p>;
  return (
    <div className="stack">
      <div className="grid paper-steps">
        {subjects.length > 1 && (
          <label>Subject
            <select value={subjectNow} onChange={(e) => { setSubject(e.target.value); choosePaper(''); }}>
              <option value="">Choose…</option>{subjects.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
        )}
        <label>Paper
          <select value={paper} disabled={!subjectNow} onChange={(e) => choosePaper(e.target.value)}>
            <option value="">Choose…</option>{ofSubject.map((p) => <option key={p.number} value={p.number}>{p.label} · {p.title}</option>)}
          </select>
        </label>
        {versions.length > 1 && (
          <label>Version
            <select value={version} onChange={(e) => setVersion(e.target.value)}>
              <option value="">All versions</option>{versions.map((v) => <option key={v}>{v}</option>)}
            </select>
          </label>
        )}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {!paper && <p className="muted small">Choose a paper. Then choose topics and years, and say how many questions you want.</p>}
      {paper && !all && !error && <p className="muted small" role="status">Loading the questions…</p>}
      {all && (
        <>
          <fieldset className="pick">
            <legend>Topics</legend>
            <div className="chips small-chips">
              <button type="button" className="btn" aria-pressed={!topics.length} onClick={() => setTopics([])}>All topics</button>
              {paperNow.chapters.filter((c) => c.questions).map((c) => {
                const n = inTime.filter((q) => q.chapter === c.number).length;
                return <button key={c.number} type="button" className="btn" aria-pressed={topics.includes(c.number)} disabled={!n && !topics.includes(c.number)} onClick={() => setTopics(flip(topics, c.number))}>{c.name} <span className="muted small">{n}</span></button>;
              })}
            </div>
          </fieldset>
          {allYears.length > 1 && (
            <fieldset className="pick">
              <legend>Years</legend>
              <div className="chips small-chips">
                <button type="button" className="btn" aria-pressed={!years.length} onClick={() => setYears([])}>All years</button>
                {allYears.map((y) => <button key={y} type="button" className="btn year" aria-pressed={years.includes(y)} onClick={() => setYears(flip(years, y))}>{y}</button>)}
              </div>
            </fieldset>
          )}
          <fieldset className="pick">
            <legend>How many questions?</legend>
            <div className="chips small-chips">
              {COUNTS.map((n) => <button key={n} type="button" className="btn" aria-pressed={wanted === n} onClick={() => setCount(String(n))}>{n}</button>)}
              <input className="count-box" type="number" min={1} max={MAX_QUESTIONS} value={count} aria-label="Number of questions" onChange={(e) => setCount(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (willAdd > 0) add([]); } }} />
            </div>
          </fieldset>
          <div className="row">
            <button type="button" className="btn primary" disabled={willAdd < 1} onClick={() => add([])}>{willAdd > 0 ? `Add ${willAdd} question${willAdd === 1 ? '' : 's'}` : 'Add questions'}</button>
            {lastThere.length > 0 && pool.length > lastThere.length && <button type="button" className="btn" onClick={() => add(lastThere)}>Swap the last {lastThere.length} for others</button>}
            <span className="muted small" role="status">
              {!pool.length ? 'No questions match. Choose more topics or years.'
                : room < 1 ? `An assignment can have at most ${MAX_QUESTIONS} questions.`
                  : !fresh.length ? 'All the questions that match are already added.'
                    : wanted > room && room <= fresh.length ? `An assignment can have at most ${MAX_QUESTIONS} questions, so ${willAdd} fit.`
                      : wanted > fresh.length ? `Only ${fresh.length} ${have.size ? 'more ' : ''}match.`
                        : `${fresh.length} to choose from. Parts like 3(a) and 3(b) count as one each.`}
            </span>
          </div>
        </>
      )}
    </div>
  );
}
