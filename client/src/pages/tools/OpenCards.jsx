import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { STUDY, useStudyFile } from '../../lib/studyFiles.js';
import { CardSession } from '../study/Flashcards.jsx';
import { useChapterNames } from './Definitions.jsx';

// Flashcards without an account. A card you know moves up a box and waits longer; one you miss is due again at once.
const KEY = 'nl-cards-v1';
const WAIT_DAYS = [0, 1, 3, 7, 14, 30];
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };

export default function OpenCards({ code, papers }) {
  const { data, error } = useStudyFile(STUDY[code].cards);
  const notes = useStudyFile(STUDY[code].notes);
  const names = useChapterNames(papers);
  const [boxes, setBoxes] = useState(read);
  const [session, setSession] = useState(null);
  const id = (c) => `${code}:${c.chapter}:${c.front}`;
  const due = (c) => !(boxes[id(c)]?.due > Date.now());
  const decks = useMemo(() => [...new Set((data?.cards || []).map((c) => c.chapter))].map((n) => ({ n, cards: data.cards.filter((c) => c.chapter === n) })), [data]);

  const review = (card, known) => {
    const box = known ? Math.min(5, (boxes[id(card)]?.box || 0) + 1) : 0;
    const next = { ...boxes, [id(card)]: { box, due: Date.now() + WAIT_DAYS[box] * 86400000 } };
    setBoxes(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private window: kept until the page closes */ }
  };
  const open = (cards) => { const ready = cards.filter(due); setSession((ready.length ? ready : cards).slice(0, 30)); };

  if (error) return <p className="error">{error}</p>;
  if (!data) return <p className="muted">Loading…</p>;
  if (session) return <CardSession cards={session} onReview={review} onExit={() => setSession(null)} />;
  return (
    <>
      <p className="muted">Your progress stays in this browser. <Link to="/login?role=student">Log in</Link> to keep it with your account.</p>
      <div className="topic-grid">
        {decks.map(({ n, cards }) => {
          const learned = cards.filter((c) => boxes[id(c)]?.box >= 3).length;
          return (
            <button key={n} type="button" className="topic-card" onClick={() => open(cards)}>
              <h3>{notes.data?.notes.find((x) => x.chapter === n)?.title || names[n] || `Topic ${n}`}</h3>
              <span className="topic-progress">
                <span className="pbar"><span style={{ width: `${Math.round((learned / cards.length) * 100)}%` }} /></span>
                <small>{cards.length} cards · {learned} learned · {cards.filter(due).length} due</small>
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}
