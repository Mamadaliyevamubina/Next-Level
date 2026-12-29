import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useSittings } from '../../lib/sittings.js';
import { QuestionText, Scheme } from '../../components/QuestionParts.jsx';
import SittingPicker from './SittingPicker.jsx';

// A past paper with the mark scheme beside every question. The answers can be hidden, to try first.
export default function SchemeView({ papers: all }) {
  const papers = all.filter((p) => p.number !== 63);
  const [params, setParams] = useSearchParams();
  const asked = Number(params.get('paper'));
  const number = papers.some((p) => p.number === asked) ? asked : papers[0].number;
  const { bank, exams, error } = useSittings(number);
  const exam = exams?.includes(params.get('exam')) ? params.get('exam') : exams?.[0];
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState([]); // questions whose answer is shown while the rest are hidden
  const go = (paper, sitting) => { setOpen([]); setParams({ paper: String(paper), ...(sitting ? { exam: sitting } : {}) }, { replace: true }); };
  const questions = exam ? bank.items.filter((q) => q.exam === exam).sort((a, b) => a.order - b.order) : null;

  return (
    <>
      <section className="panel stack">
        <SittingPicker papers={papers} number={number} onNumber={(n) => go(n)} exams={exams} exam={exam} onExam={(k) => go(number, k)} />
        <label className="check-row"><input type="checkbox" checked={hidden} onChange={(e) => { setHidden(e.target.checked); setOpen([]); }} /> Hide the answers so I can try first</label>
      </section>
      {error && <p className="error">{error}</p>}
      {!questions && !error && <p className="muted">Loading…</p>}
      {questions?.map((q) => (
        <section key={q.id} className="panel beside" aria-label={`Question ${q.q}`}>
          <div className="stack"><h2>Question {q.q}</h2><QuestionText q={q} /></div>
          <div className="stack scheme">
            <h2>Mark scheme</h2>
            {hidden && !open.includes(q.id)
              ? <div className="row"><button type="button" className="btn" onClick={() => setOpen([...open, q.id])}>Show the answer</button></div>
              : <Scheme q={q} />}
          </div>
        </section>
      ))}
    </>
  );
}
