import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api.js';
import Icon from '../../components/Icon.jsx';

const unitOf = (note) => (/^\d+\./.test(note.code) ? Number(note.code.split('.')[0]) : note.code ? 0 : 999);
const unitName = (unit) => (unit === 0 ? 'Exam skills' : unit === 999 ? 'Topics' : `Unit ${unit}`);

// Revision notes: one card per topic, with how much of the topic's practice the student has tried.
export default function Notes() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [subject, setSubject] = useState(0);
  const [q, setQ] = useState('');
  const [found, setFound] = useState(null);

  useEffect(() => {
    api('/notes').then(setData).catch((e) => setError(e.message));
  }, []);

  // Searching the text of the notes (not just the titles) asks the server, once typing pauses.
  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { setFound(null); return undefined; }
    let live = true;
    const t = setTimeout(() => api(`/notes/search?q=${encodeURIComponent(term)}`).then((d) => live && setFound(d.results)).catch(() => live && setFound([])), 250);
    return () => { live = false; clearTimeout(t); };
  }, [q]);

  const current = data?.subjects?.[subject];
  const units = useMemo(() => {
    const map = new Map();
    for (const n of current?.notes || []) {
      const u = unitOf(n);
      if (!map.has(u)) map.set(u, []);
      map.get(u).push(n);
    }
    return [...map.entries()].sort((a, b) => a[0] - b[0]);
  }, [current]);

  if (error) return <p className="error">{error}</p>;
  if (!data) return <p className="muted">Loading…</p>;
  if (!data.subjects.length) {
    return (
      <div className="card empty">
        <h1>Revision notes</h1>
        <p className="muted">There are no notes for your subjects yet.</p>
        <Link to="/my-notes" className="btn primary">Share your notes</Link>
      </div>
    );
  }

  return (
    <div className="revise">
      <header className="revise-head">
        <p className="eyebrow">Revision notes</p>
        <h1>{current.name}</h1>
        <p className="muted">Read the topic, then go straight to its questions. Every card shows how much of the topic you have practised.</p>
        {data.subjects.length > 1 && (
          <div className="chips small-chips" role="group" aria-label="Subject">
            {data.subjects.map((s, i) => (
              <button key={s.id} type="button" className="btn" aria-pressed={i === subject} onClick={() => setSubject(i)}>{s.name}</button>
            ))}
          </div>
        )}
        <p><Link to="/my-notes" className="btn">Share your notes</Link></p>
        <label className="searchbox">
          <Icon name="search" size={16} />
          <span className="visually-hidden">Search the notes</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search the notes, for example elasticity" />
        </label>
      </header>

      {found && (
        <section className="card">
          <h2>{found.length ? `${found.length} ${found.length === 1 ? 'note matches' : 'notes match'} “${q.trim()}”` : `No note mentions “${q.trim()}”`}</h2>
          <ul className="plain">
            {found.map((r) => (
              <li key={`${r.subject_id}-${r.chapter}`}>
                <Link to={`/notes/${r.subject_id}/${r.chapter}`} className="hit">
                  <b>{r.code && r.code !== 'skills' ? `${r.code} ` : ''}{r.title}</b>
                  <span className="muted small">…{r.snippet}…</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {units.map(([unit, notes]) => (
        <section key={unit} className="unit">
          <h2 className="unit-title">{unitName(unit)}</h2>
          <div className="topic-grid">
            {notes.map((n) => {
              const pct = n.questions ? Math.round((n.attempted / n.questions) * 100) : 0;
              return (
                <Link key={n.chapter} to={`/notes/${current.id}/${n.chapter}`} className="topic-card">
                  <span className="topic-code">{n.code === 'skills' ? 'Skills' : n.code || n.chapter}</span>
                  <h3>{n.title}</h3>
                  {n.summary && <p className="muted small clamp">{n.summary}</p>}
                  {n.shared > 0 && <p className="small"><Icon name="book" size={14} /> {n.shared} shared note{n.shared === 1 ? '' : 's'}</p>}
                  {n.questions > 0 && (
                    <span className="topic-progress" aria-label={`${n.attempted} of ${n.questions} questions tried`}>
                      <span className="pbar"><span style={{ width: `${pct}%` }} /></span>
                      <small>{n.attempted} / {n.questions} questions tried</small>
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
