// How many marks a question is worth, shown the way an exam paper does,
// so students know how much to write.

// A "choose from" line ("Two from:", "1 mark each for any two of:") heads the points under it; it earns no
// mark itself. Other lines ending in a colon ("M1:", "dependent variable:") are real points and stay tickable.
export const isSchemeHeading = (c) => {
  if (c.heading) return true;
  const p = (c.point || '').trim();
  // Short, and no marking content of its own: "(1)", "/" alternatives or units mean the line itself scores.
  return !c.key_terms?.length && p.length <= 45 && !/[(/]/.test(p) && /\b(from|of|for)\s*:$/i.test(p);
};
export const markPoints = (criteria = []) => criteria.filter((c) => !isSchemeHeading(c)).length;

function label(marks) {
  return `${marks} ${marks === 1 ? 'mark' : 'marks'}`;
}

// "[4 marks]" at the end of the question, like the printed paper.
export function MarksTag({ marks }) {
  return <p className="marks-tag">[{label(marks)}]</p>;
}

// Hint above the answer box. The mark count is already in the header, so only the advice is shown.
export function MarksHint({ id = '', marks, type, prompt = '' }) {
  if (type === 'text' && marks > 1 && id.startsWith('ma-')) return <p className="marks-hint">Worth {label(marks)}. Write every step: steps can earn marks.</p>;
  if (!(type === 'text' && marks > 1) || /\b(calculate|show that)\b/i.test(prompt)) return null; // in a calculation the marks are for steps
  return <p className="marks-hint">Worth {label(marks)}: write {marks} separate points.</p>;
}

// True when ticks alone cannot give the mark: fewer points than marks, a point worth several marks ("(2)"),
// or an answer marked by levels.
export const setsOwnMark = (q) => markPoints(q.criteria) < q.marks || /levels/i.test(q.max_note || '') || q.criteria.some((c) => /\((up to )?[2-9]\d?( marks?)?\)/i.test(c.point));

// The student's mark while self-marking. The ticked points set it: one mark per point, up to the maximum.
// With `manual` (see setsOwnMark) the student can change it, with a sentence saying why.
export function MarkControl({ marks, manual, awarded, onChange, disabled, children }) {
  return (
    <div className="score">
      <div className="row">
        <span>Your mark</span>
        {manual && (
          <button type="button" onClick={() => onChange(Math.max(0, awarded - 1))} disabled={disabled || awarded <= 0} aria-label="One mark less">−</button>
        )}
        <b aria-live="polite">{awarded} / {marks}</b>
        {manual && (
          <button type="button" onClick={() => onChange(Math.min(marks, awarded + 1))} disabled={disabled || awarded >= marks} aria-label="One mark more">+</button>
        )}
        {children}
      </div>
      <p className="muted small">
        {manual
          ? `A point here can be worth more than one mark. Use − and + to set how many of the ${marks} marks you earned.`
          : `One mark for each point you ticked, up to ${marks}.`}
      </p>
    </div>
  );
}

// Download notices that were copied out of the PDF pages when some questions were imported. They are not answers.
export const isPageNotice = (c) => /^(Trace ID:|Re-uploading, mirroring|Licensed for hosting on|Downloaded from PapaCambridge -[^A-Z]*$)/.test(c.point);
export const withoutNotices = (text = '') => text.replace(/\s*(Downloaded from PapaCambridge\s*-\s*https?:\/\/papacambridge\.com\/?|Licensed for hosting on papacambridge\.com only\.?|Re-uploading, mirroring or re-hosting this file on any other website or domain is unauthorised and traceable\.?|Trace ID:\s*PC-\w+)/g, '').trim();
