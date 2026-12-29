import Markdown from './Markdown.jsx';
import { promptOf } from './Choice.jsx';
import { MarksTag, isPageNotice, isSchemeHeading, withoutNotices } from './Marks.jsx';
import { CODE_TYPES, Figures, ModelAnswer, isContextFigure } from '../pages/study/Question.jsx';

// The question as printed: the text or case study it belongs to, then the part itself.
export function QuestionText({ q }) {
  const context = (q.figures || []).filter(isContextFigure);
  const part = (q.figures || []).filter((f) => !isContextFigure(f));
  return (
    <>
      {(q.context_note || context.length > 0) && (
        <div className="card context">
          {context.length ? <Figures list={context} alt={q.context_note} /> : <Markdown>{q.context_note}</Markdown>}
        </div>
      )}
      <div className="card">
        {part.length ? <Figures list={part} alt={q.prompt} /> : <><Markdown>{promptOf(q)}</Markdown><MarksTag marks={q.marks} /></>}
      </div>
    </>
  );
}

// The mark scheme of one question. With onToggle its points can be ticked.
export function Scheme({ q, ticked = [], onToggle, disabled }) {
  const terms = (c) => c.key_terms?.length > 0 && <span className="terms">{c.key_terms.map((t) => <code key={t}>{t}</code>)}</span>;
  return (
    <>
      {q.max_note && <p className="muted small">{q.max_note}.</p>}
      <ul className={`plain criteria${onToggle ? '' : ' read-only'}`}>
        {q.criteria.map((c, i) => (isPageNotice(c) ? null : isSchemeHeading(c) ? <li key={i} className="criteria-head">{c.point}</li> : (
          <li key={i}>
            <label className={ticked.includes(i) ? 'checked' : ''}>
              {onToggle && <input type="checkbox" checked={ticked.includes(i)} onChange={() => onToggle(i)} disabled={disabled} />}
              <span>{withoutNotices(c.point)}{terms(c)}</span>
            </label>
          </li>
        )))}
      </ul>
      {q.rejects?.length > 0 && (
        <div className="rejects small">
          <strong>Examiner notes</strong>
          <ul>{q.rejects.map((r, i) => <li key={i}>{r}</li>)}</ul>
        </div>
      )}
      <ModelAnswer item={q} code={CODE_TYPES.has(q.answer_type)} />
    </>
  );
}
