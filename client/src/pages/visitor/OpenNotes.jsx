import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import NoteText from '../../components/NoteText.jsx';
import { STUDY, useStudyFile } from '../../lib/studyFiles.js';

// Revision notes for visitors without an account: the same notes as the logged-in site, from a static file.
export default function OpenNotes() {
  const { subject = '9609', chapter } = useParams();
  const info = STUDY[subject]?.notes ? STUDY[subject] : null;
  const { data, error } = useStudyFile(info?.notes);
  const [q, setQ] = useState('');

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
    return (
      <div>
        <article className="note">
          <nav className="crumbs small"><Link to={`/notes/${subject}`}>Notes</Link><span aria-hidden="true"> › </span><span>{info.name} ({subject})</span></nav>
          <header className="note-head">
            <p className="topic-code">{note.code === 'skills' ? 'Skills' : `Topic ${note.code}`}</p>
            <h1>{note.title}</h1>
            <div className="row">
              {note.chapter > 0 && <Link to={`/paper/${info.paper}?chapter=${note.chapter}`} className="button primary">Practise this topic <Icon name="arrow" size={16} /></Link>}
              <button type="button" className="link small" onClick={() => window.print()}>Print</button>
            </div>
          </header>
          <NoteText>{note.body}</NoteText>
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
          <h1>{info.name} ({subject})</h1>
          <p className="muted">Free to read, no account needed. Log in to track which topics you have practised and to get AI marking.</p>
          <nav className="pills" aria-label="Subject">
            {Object.entries(STUDY).filter(([, x]) => x.notes).map(([c, x]) => <Link key={c} to={`/notes/${c}`} className={c === subject ? 'on' : ''}>{x.name}</Link>)}
          </nav>
          <label className="searchbox"><Icon name="search" size={16} /><span className="visually-hidden">Search the notes</span>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search the notes, for example ${info.example}`} /></label>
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
