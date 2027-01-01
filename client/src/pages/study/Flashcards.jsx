import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import Markdown from '../../components/Markdown.jsx';

// Flashcards: pick a topic, turn each card over, say whether you knew it. Cards you miss come back first.
export default function Flashcards() {
  const [params, setParams] = useSearchParams();
  const subject = params.get('subject');
  const chapter = params.get('chapter');
  return subject ? <Session key={`${subject}-${chapter}`} subject={subject} chapter={chapter} onExit={() => setParams({})} /> : <Decks />;
}

function Decks() {
  const [decks, setDecks] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api('/cards').then((d) => setDecks(d.decks)).catch((e) => setError(e.message)); }, []);
  if (error) return <p className="error">{error}</p>;
  if (!decks) return <p className="muted">Loading…</p>;
  if (!decks.length) return <div className="card empty"><h1>Flashcards</h1><p className="muted">There are no flashcards for your subjects yet.</p></div>;
  const bySubject = decks.reduce((m, d) => m.set(d.subject_id, [...(m.get(d.subject_id) || []), d]), new Map());
  return (
    <div className="revise">
      <header className="revise-head">
        <p className="eyebrow">Flashcards</p>
        <h1>Learn it, then keep it</h1>
        <p className="muted">Cards you know come back later; cards you miss come back first. A few minutes a day works better than one long session.</p>
      </header>
      {[...bySubject.entries()].map(([id, list]) => {
        const due = list.reduce((t, d) => t + d.due, 0);
        return (
          <section key={id} className="unit">
            <div className="row spread">
              <h2 className="unit-title">{list[0].subject_name}</h2>
              {due > 0 && <Link className="button primary" to={`/flashcards?subject=${id}`}>Study all due cards ({due})</Link>}
            </div>
            <div className="topic-grid">
              {list.map((d) => (
                <Link key={d.chapter} className="topic-card" to={`/flashcards?subject=${id}&chapter=${d.chapter}`}>
                  <span className="topic-code">{d.cards} {d.cards === 1 ? 'card' : 'cards'}</span>
                  <h3>{d.title}</h3>
                  <span className="topic-progress">
                    <span className="pbar"><span style={{ width: `${Math.round((d.mastered / d.cards) * 100)}%` }} /></span>
                    <small>{d.mastered} learned · {d.due} due</small>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function Session({ subject, chapter, onExit }) {
  const [cards, setCards] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api(`/cards/${subject}${chapter !== null ? `?chapter=${chapter}` : ''}`).then((d) => setCards(d.cards)).catch((e) => setError(e.message));
  }, [subject, chapter]);
  const review = (card, known) => api(`/cards/${card.id}/review`, { method: 'POST', body: { known } }).catch((e) => setError(e.message));
  if (error) return <div className="stack"><p className="error">{error}</p><button type="button" onClick={onExit}>Back to decks</button></div>;
  if (!cards) return <p className="muted">Loading…</p>;
  return <CardSession cards={cards} onReview={review} onExit={onExit} />;
}

// One card after another; visitors use it too (pages/tools/OpenCards.jsx).
export function CardSession({ cards, onReview, onExit, onFinish, back = 'Back to decks' }) {
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [score, setScore] = useState({ known: 0, missed: 0 });

  const answer = useCallback((known) => {
    const card = cards[i];
    if (!card) return;
    setScore((s) => ({ known: s.known + (known ? 1 : 0), missed: s.missed + (known ? 0 : 1) }));
    setFlipped(false);
    setI((n) => n + 1);
    onReview(card, known);
  }, [cards, i, onReview]);
  const over = i >= cards.length;
  useEffect(() => { if (over) onFinish?.(); }, [over, onFinish]);

  useEffect(() => {
    const onKey = (e) => {
      if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setFlipped((f) => !f); }
      else if (flipped && e.key === 'ArrowRight') answer(true);
      else if (flipped && e.key === 'ArrowLeft') answer(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [flipped, answer]);

  if (over) {
    return (
      <div className="card empty center-text stack">
        <h1>{cards.length ? 'Session finished' : 'Nothing due right now'}</h1>
        {cards.length > 0
          ? <p>You knew {score.known} of {cards.length}. The ones you missed come back first next time.</p>
          : <p className="muted">All cards in this deck are scheduled for later. Come back tomorrow, or practise the topic's questions.</p>}
        <div className="row center-row"><button type="button" onClick={onExit}>{back}</button></div>
      </div>
    );
  }
  const card = cards[i];
  return (
    <div className="flash">
      <div className="row spread"><button type="button" className="link" onClick={onExit}>← Decks</button><span className="muted small">Card {i + 1} of {cards.length}</span></div>
      <div className="pbar big"><span style={{ width: `${(i / cards.length) * 100}%` }} /></div>
      <button type="button" className={`flashcard${flipped ? ' flipped' : ''}`} onClick={() => setFlipped(!flipped)} aria-label={flipped ? 'Show the question' : 'Show the answer'}>
        <span className="side-tag">{flipped ? 'Answer' : 'Question'}</span>
        <Markdown>{flipped ? card.back : card.front}</Markdown>
        {!flipped && <span className="muted small hint">Think of your answer, then tap to turn the card over (space)</span>}
      </button>
      {flipped ? (
        <div className="row center-row">
          <button type="button" className="danger-soft" onClick={() => answer(false)}>Not yet (←)</button>
          <button type="button" className="primary" onClick={() => answer(true)}>I knew it (→)</button>
        </div>
      ) : (
        <div className="row center-row"><button type="button" className="primary" onClick={() => setFlipped(true)}>Show answer</button></div>
      )}
    </div>
  );
}
