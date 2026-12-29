// A–D buttons for multiple-choice questions, instead of a text box.
const LETTERS = ['A', 'B', 'C', 'D'];

// The server says so with `choice`; the open question files carry the letter key themselves.
export const isChoice = (q) => q.choice ?? (q.answer_type === 'multiple-choice' && /^[A-D]$/.test((q.final_answer || '').trim()));
// The papers' text version ends with "Write A, B, C or D.", which the buttons replace.
export const promptOf = (q) => (isChoice(q) ? q.prompt.replace(/\s*Write A, B, C or D\.\s*$/, '') : q.prompt);
export const isRight = (q, answer) => (q.final_answer || '').trim() === answer;

// right: the correct letter, once it may be shown.
export default function Choice({ value, onChange, disabled, right }) {
  return (
    <div className="choices" role="radiogroup" aria-label="Your answer">
      {LETTERS.map((l) => {
        const mark = !right ? '' : l === right ? ' right' : l === value ? ' wrong' : '';
        return (
          <button key={l} type="button" role="radio" aria-checked={value === l} disabled={disabled}
            className={`choice${value === l ? ' on' : ''}${mark}`} onClick={() => onChange(l)}>
            {l}{mark && <span className="visually-hidden">{mark === ' right' ? ', correct answer' : ', your answer, not correct'}</span>}
          </button>
        );
      })}
    </div>
  );
}
