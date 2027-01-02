import { Link } from 'react-router-dom';
import { pct } from '../lib/studentPoints.js';
import { shortSubject } from '../lib/subjects.js';
import { secs } from '../lib/pace.js';
import Icon from './Icon.jsx';

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
export const mistakesLink = (s) => `/paper/${s.paper}?chapter=${s.chapter}&status=mistakes`;

// What a topic can be revised with, in the order to do it. Only what is really there is shown.
// locked: homework comes first, so questions are closed but revising is not.
export function waysToRevise(s, locked) {
  return [
    s.notes && { icon: 'book', to: `/notes/${s.subject_id}/${s.chapter}`, text: 'Read the notes' },
    s.cards > 0 && { icon: 'layers', to: `/flashcards?subject=${s.subject_id}&chapter=${s.chapter}`, text: plural(s.cards, 'flashcard') },
    !locked && { icon: 'refresh', to: mistakesLink(s), text: s.here === 1 ? 'Do your mistake again' : `Do ${s.here} mistakes again` },
  ].filter(Boolean);
}

// The topics a student should revise next, the most urgent first. For the student with links; the teacher's page gives its own button.
export default function NextSteps({ steps, subjects = true, locked = false, teacher }) {
  return (
    <ol className="plain next-steps">
      {steps.map((s, i) => (
        <li key={`${s.subject_id}-${s.chapter}-${s.name}`}>
          <span className="step-no" aria-hidden="true">{i + 1}</span>
          <div>
            <h3>{s.name}{subjects && <small className="muted"> {shortSubject(s.subject)}</small>}</h3>
            <p><b>{pct(s)}%</b> of the marks in {plural(s.answered, 'question')}.{s.parts.length > 0 && <> Most marks were lost in: <b>{s.parts.join(', ')}</b>.</>}</p>
            {s.book && <p className="step-book"><Icon name="book" size={16} /> In your book: <b>{s.book}</b></p>}
            {teacher ? teacher(s) : (
              <>
                {!s.notes && !s.cards && !s.book && <p className="muted small">There are no notes on this topic yet. Open a question you got wrong, read its mark scheme, and ask your teacher about what is still unclear.</p>}
                <div className="row">{waysToRevise(s, locked).map((w, n) => <Link key={w.to} to={w.to} className={`btn sm${n === 0 ? ' primary' : ''}`}><Icon name={w.icon} size={16} /> {w.text}</Link>)}</div>
              </>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}

// Fast answers and careful answers side by side. Shown only when there are enough of both to compare.
export function Pace({ pace, mine = true }) {
  const { quick, steady, median } = pace;
  const all = quick.answered + steady.answered;
  if (all < 10) return <p className="muted">{mine ? 'After ten multiple-choice answers you see here how your time changes your result.' : 'Not enough multiple-choice answers yet.'}</p>;
  const share = Math.round((quick.answered / all) * 100);
  const gap = quick.answered >= 5 && steady.answered >= 5 ? pct(steady) - pct(quick) : null;
  return (
    <>
      <p>{mine ? 'You take' : 'Takes'} about <b>{secs(median)}</b> for a multiple-choice question. In the real exam there is a minute or more for each.</p>
      <ul className="plain pace-rows">
        {[['Under 15 seconds', quick], ['15 seconds or more', steady]].map(([name, x]) => (
          <li key={name}><span>{name}<small className="muted">{plural(x.answered, 'answer')}</small></span><span className="pace-bar" aria-hidden="true"><i style={{ width: `${pct(x) ?? 0}%` }} /></span><b>{pct(x) === null ? '—' : `${pct(x)}% right`}</b></li>))}
      </ul>
      {gap >= 5 && <p>{mine ? `You get ${gap} points more when you take your time. Read every answer before you choose.` : `Gets ${gap} points more when taking time.`}</p>}
      {share >= 30 && !(gap >= 5) && <p>{mine ? `${share}% of your answers took less than 15 seconds. Before you choose, say to yourself why the other three are wrong: that is how you learn from a question you already know.` : `${share}% of the answers took less than 15 seconds. This can be guessing, or questions the student knows already. Ask them to explain one.`}</p>}
    </>
  );
}
