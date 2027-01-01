import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { isStudent, useAuth } from '../../lib/auth.jsx';
import { STUDY } from '../../lib/studyFiles.js';
import Icon from '../../components/Icon.jsx';

// Revise: flashcards, notes and the topics where marks were lost, in one place.
// Notes exist only for some subjects, so the page says which instead of showing an empty list.
export default function Revise() {
  const { user } = useAuth();
  const [notes, setNotes] = useState(null);
  const [decks, setDecks] = useState([]);
  const [weak, setWeak] = useState([]);

  useEffect(() => {
    if (!user) return;
    api('/notes').then((d) => setNotes(d.subjects || [])).catch(() => setNotes([]));
    api('/cards').then((d) => setDecks(d.decks || [])).catch(() => {});
    if (isStudent(user)) api('/stats').then((d) => setWeak(d.weakest || [])).catch(() => {});
  }, [user]);

  const due = decks.reduce((t, d) => t + d.due, 0);

  return (
    <div className="study stack-lg">
      <header className="study-head">
        <h1>Revise</h1>
        <p className="muted">Learn the topic first, then test yourself on it.</p>
      </header>

      {!user && (
        <ul className="plain study-list">
          {Object.entries(STUDY).map(([code, x]) => (
            <li key={code} className="card study-row">
              <span className="grow"><b>{x.name}</b><small className="muted">{x.notes ? 'Notes on every topic, flashcards and definitions' : 'Flashcards, definitions and practical guides'}</small></span>
              {x.notes && <Link to={`/notes/${code}`} className="btn primary">Notes</Link>}
              <Link to={`/tools/${code}/cards`} className="btn">Flashcards</Link>
              <Link to={`/tools/${code}/definitions`} className="btn">Definitions</Link>
              {x.guides && <Link to={`/tools/${code}/guides`} className="btn">Practical guides</Link>}
            </li>
          ))}
        </ul>
      )}
      {!user && <p className="muted"><Link to="/login?role=student">Log in</Link> to see the topics you need to go over. Notes for the other subjects are not written yet.</p>}

      {user && decks.length > 0 && (
        <section className="card study-row">
          <span className="study-icon" aria-hidden="true"><Icon name="layers" size={24} /></span>
          <div className="grow">
            <h2>Flashcards</h2>
            <p className="muted">{due > 0 ? `${due} cards are ready for you today.` : 'You are up to date. You can still open any set.'}</p>
          </div>
          <Link to="/flashcards" className="btn primary">{due > 0 ? 'Study cards' : 'Open flashcards'}</Link>
        </section>
      )}

      {user && (
        <section className="card study-row">
          <span className="study-icon" aria-hidden="true"><Icon name="file" size={24} /></span>
          <div className="grow">
            <h2>Share your notes</h2>
            <p className="muted">{isStudent(user) ? 'Photos of your notes and drawings, sorted into topics. Your teacher approves them.' : 'Add your own notes, and approve the notes students send.'}</p>
          </div>
          <Link to="/my-notes" className="btn">Open</Link>
        </section>
      )}

      {user && (
        <section aria-labelledby="notes-h">
          <h2 id="notes-h">Revision notes</h2>
          {!notes ? <p className="muted">Loading…</p> : notes.length === 0 ? (
            <p className="muted">Notes for your subjects are not written yet. Until then, revise with exam questions in <Link to="/practise">Practise</Link>.</p>
          ) : (
            <ul className="plain study-list">
              {notes.map((s) => (
                <li key={s.id}>
                  <Link to="/notes" className="card study-row">
                    <span className="grow"><b>{s.name}</b><small className="muted">{s.notes.length} topics</small></span>
                    <Icon name="arrow" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {user && isStudent(user) && (
        <section aria-labelledby="weak-h">
          <h2 id="weak-h">Go over lost marks</h2>
          {weak.length === 0 ? (
            <p className="muted">After you answer some questions, the topics that need work appear here.</p>
          ) : (
            <ul className="plain study-list">
              {weak.map((w) => (
                <li key={`${w.paper}-${w.subtopic}`}>
                  <Link to={`/paper/${w.paper}?chapter=${w.chapter}&status=review`} className="card study-row">
                    <span className="grow"><b>{w.subtopic}</b><small className="muted">{w.paper_label} · {w.earned} of {w.available} marks</small></span>
                    <Icon name="arrow" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
