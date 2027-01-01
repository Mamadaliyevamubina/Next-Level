import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import Markdown, { headingsOf } from '../../components/Markdown.jsx';
import Icon from '../../components/Icon.jsx';
import SharedNote from '../../components/SharedNote.jsx';
import { Originals } from './MyNotes.jsx';

// One revision note: contents on the side, the text, then a call to practise the topic's questions.
export default function Note() {
  const { subject, chapter } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    setData(null);
    setError('');
    setEditing(false);
    api(`/notes/${subject}/${chapter}`).then(setData).catch((e) => setError(e.message));
    window.scrollTo(0, 0);
  }, [subject, chapter]);

  if (error) return <div className="stack"><p className="error">{error}</p><Link to="/notes">← All notes</Link></div>;
  if (!data) return <p className="muted">Loading…</p>;
  const { note, prev, next, practise, can_edit: canEdit, shared = [], teacher } = data;
  const toc = headingsOf(note.body);
  const main = practise[0];

  return (
    <article className="note">
      <nav className="crumbs small" aria-label="Where this note is">
        <Link to="/notes">Notes</Link><span aria-hidden="true"> › </span><span>{note.subject_name}</span>
      </nav>
      <header className="note-head">
        <p className="topic-code">{note.code === 'skills' ? 'Skills' : `Topic ${note.code || note.chapter}`}</p>
        <h1>{note.title}</h1>
        <div className="row">
          {main && <Link to={`/paper/${main.paper}?chapter=${note.chapter}`} className="button primary">Practise this topic <Icon name="arrow" size={16} /></Link>}
          <Link to={`/flashcards?subject=${note.subject_id}&chapter=${note.chapter}`} className="button">Flashcards</Link>
          {canEdit && <button type="button" onClick={() => setEditing(!editing)}>{editing ? 'Cancel editing' : 'Edit this note'}</button>}
          <button type="button" className="link small" onClick={() => window.print()}>Print</button>
        </div>
      </header>

      {editing ? (
        <NoteEditor note={note} onSaved={(n) => { setData({ ...data, note: { ...note, ...n } }); setEditing(false); }} />
      ) : note.body && (
        <div className="note-body">
          {toc.length > 2 && (
            <aside className="toc" aria-label="On this page">
              <b>On this page</b>
              <ul className="plain">
                {toc.map((h) => <li key={h.id}><a href={`#${h.id}`} onClick={(e) => { e.preventDefault(); document.getElementById(h.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}>{h.text}</a></li>)}
              </ul>
            </aside>
          )}
          <div className="note-text card"><Markdown ids>{note.body}</Markdown></div>
        </div>
      )}

      {shared.length > 0 && !editing && (
        <section className="stack shared-notes" aria-labelledby="shared-h">
          <h2 id="shared-h">Notes from students and teachers</h2>
          {shared.map((n) => (
            <article key={n.id} className="card note-text shared-text">
              <h2>{n.title}</h2>
              <p className="muted small">By {n.writer}{n.by_teacher ? ', teacher' : ''}{teacher && <> · <Link to={`/my-notes/${n.upload_id}`}>Correct or delete</Link></>}</p>
              <SharedNote upload={n.upload_id} body={n.body} drawings={n.drawings} />
              <Originals upload={n.upload_id} pages={n.pages} />
            </article>
          ))}
        </section>
      )}
      {!editing && <p className="muted share-line">Do you have good notes on this topic? <Link to="/my-notes">Share your notes</Link></p>}

      {main && !editing && (
        <section className="card cta">
          <div>
            <h2>Ready to test yourself?</h2>
            <p className="muted">{main.questions} questions on {note.title.toLowerCase()}{main.attempted ? `, ${main.attempted} tried` : ''}.</p>
          </div>
          <Link to={`/paper/${main.paper}?chapter=${note.chapter}`} className="button primary">Start practising <Icon name="arrow" size={16} /></Link>
        </section>
      )}

      <footer className="row spread note-nav">
        {prev ? <Link to={`/notes/${note.subject_id}/${prev.chapter}`} className="button">← {prev.title}</Link> : <span />}
        {next ? <Link to={`/notes/${note.subject_id}/${next.chapter}`} className="button">{next.title} →</Link> : <span />}
      </footer>
    </article>
  );
}

function NoteEditor({ note, onSaved }) {
  const [title, setTitle] = useState(note.title);
  const [summary, setSummary] = useState(note.summary);
  const [body, setBody] = useState(note.body);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const save = async () => {
    setSaving(true);
    setError('');
    try {
      const d = await api(`/notes/${note.subject_id}/${note.chapter}`, { method: 'PUT', body: { title, summary, body } });
      onSaved(d.note);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="grid two editor">
      <div className="card stack">
        <label>Title<input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} /></label>
        <label>Short summary (shown on the topic card)<textarea rows={3} value={summary} onChange={(e) => setSummary(e.target.value)} maxLength={1000} /></label>
        <label>Note text (Markdown: ## headings, - lists, **bold**, tables)<textarea className="mono" rows={22} value={body} onChange={(e) => setBody(e.target.value)} /></label>
        {error && <p className="error">{error}</p>}
        <div className="row"><button type="button" className="primary" onClick={save} disabled={saving || !title.trim()}>{saving ? 'Saving…' : 'Save note'}</button>
          <span className="muted small">Your version is kept when the notes are loaded again.</span></div>
      </div>
      <div className="card"><p className="eyebrow">Preview</p><Markdown ids>{body}</Markdown></div>
    </div>
  );
}
