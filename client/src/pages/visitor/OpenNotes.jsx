import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Markdown, { headingsOf } from '../../components/Markdown.jsx';
import Icon from '../../components/Icon.jsx';

// Revision notes for visitors without an account: the same notes as the logged-in site, from a static file.
// Subjects with open notes: code → { file, name, paper (the open practice paper for its questions) }.
const SUBJECTS = {
  9609: { file: 'business-notes', name: 'AS Level Business (9609)', paper: 61 },
};
const cache = new Map();
const load = (file) => {
  if (!cache.has(file)) {
    cache.set(file, fetch(`${import.meta.env.BASE_URL}data/${file}.json`)
      .then((r) => { if (!r.ok) throw new Error(`Could not load the notes (${r.status}).`); return r.json(); })
      .catch((e) => { cache.delete(file); throw e; }));
  }
  return cache.get(file);
};

export default function OpenNotes() {
  const { subject = '9609', chapter } = useParams();
  const info = SUBJECTS[subject];
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');

  useEffect(() => {
    if (!info) return;
    load(info.file).then(setData).catch((e) => setError(e.message));
  }, [info]);
  useEffect(() => { window.scrollTo(0, 0); }, [chapter]);

  const notes = data?.notes || [];
  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return term.length < 2 ? notes : notes.filter((n) => `${n.title} ${n.body}`.toLowerCase().includes(term));
  }, [notes, q]);

  if (!info) return <div><p className="error">There are no open notes for this subject.</p><Link to="/">Home</Link></div>;
  if (error) return <div><p className="error">{error}</p></div>;
  if (!data) return <div><p className="muted">Loading…</p></div>;

  if (chapter !== undefined) {
    const at = notes.findIndex((n) => String(n.chapter) === chapter);
    if (at < 0) return <div><p className="error">Note not found.</p><Link to={`/notes/${subject}`}>All notes</Link></div>;
    const note = notes[at];
    const prev = notes[at - 1];
    const next = notes[at + 1];
    const toc = headingsOf(note.body);
    return (
      <div>
        <article className="note">
          <nav className="crumbs small"><Link to={`/notes/${subject}`}>Notes</Link><span aria-hidden="true"> › </span><span>{info.name}</span></nav>
          <header className="note-head">
            <p className="topic-code">{note.code === 'skills' ? 'Skills' : `Topic ${note.code}`}</p>
            <h1>{note.title}</h1>
            <div className="row">
              {note.chapter > 0 && <Link to={`/paper/${info.paper}?chapter=${note.chapter}`} className="button primary">Practise this topic <Icon name="arrow" size={16} /></Link>}
              <button type="button" className="link small" onClick={() => window.print()}>Print</button>
            </div>
          </header>
          <div className="note-body">
            {toc.length > 2 && (
              <aside className="toc" aria-label="On this page"><b>On this page</b>
                <ul className="plain">{toc.map((h) => <li key={h.id}><a href={`#${h.id}`} onClick={(e) => { e.preventDefault(); document.getElementById(h.id)?.scrollIntoView({ behavior: 'smooth' }); }}>{h.text}</a></li>)}</ul>
              </aside>
            )}
            <div className="note-text card"><Markdown ids>{note.body}</Markdown></div>
          </div>
          <footer className="row spread note-nav">
            {prev ? <Link to={`/notes/${subject}/${prev.chapter}`} className="button">← {prev.title}</Link> : <span />}
            {next ? <Link to={`/notes/${subject}/${next.chapter}`} className="button">{next.title} →</Link> : <span />}
          </footer>
        </article>
      </div>
    );
  }

  const units = [...shown.reduce((m, n) => {
    const u = /^\d+\./.test(n.code) ? Number(n.code.split('.')[0]) : 0;
    return m.set(u, [...(m.get(u) || []), n]);
  }, new Map()).entries()].sort((a, b) => a[0] - b[0]);
  return (
    <div>
      <div className="revise">
        <header className="revise-head">
          <p className="eyebrow">Revision notes</p>
          <h1>{info.name}</h1>
          <p className="muted">Free to read, no account needed. Log in to track which topics you have practised and to get AI marking.</p>
          <label className="searchbox"><Icon name="search" size={16} /><span className="visually-hidden">Search the notes</span>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search the notes, for example break-even" /></label>
        </header>
        {units.length === 0 && <p className="muted">No note mentions “{q.trim()}”.</p>}
        {units.map(([unit, list]) => (
          <section key={unit} className="unit">
            <h2 className="unit-title">{unit === 0 ? 'Exam skills' : `Unit ${unit}`}</h2>
            <div className="topic-grid">
              {list.map((n) => (
                <Link key={n.chapter} to={`/notes/${subject}/${n.chapter}`} className="topic-card">
                  <span className="topic-code">{n.code === 'skills' ? 'Skills' : n.code}</span>
                  <h3>{n.title}</h3>
                  <p className="muted small clamp">{n.summary}</p>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
