import { splitOptions } from '../lib/options.js';
import Markdown from './Markdown.jsx';

// The answers A to D of multiple-choice questions, instead of a text box.
const LETTERS = ['A', 'B', 'C', 'D'];

// The server says so with `choice`; the open question files carry the letter key themselves.
export const isChoice = (q) => q.choice ?? (q.answer_type === 'multiple-choice' && /^[A-D]$/.test((q.final_answer || '').trim()));
// The words of the four answers, when they are in the text. A picture of the question already shows them.
export const optionsOf = (q) => (isChoice(q) && !(q.figures || []).some((f) => !/-(stem|ctx)-\d+\.jpg$/.test(f)) ? splitOptions(q.prompt) : null);
// The papers' text version ends with "Write A, B, C or D.", which the buttons replace. With `buttons`, the page shows <Choice> under
// the text, so the words of the answers leave it too. A page without the buttons keeps them in the text.
export const promptOf = (q, buttons) => (isChoice(q) ? (buttons && optionsOf(q)?.stem) || q.prompt.replace(/\s*Write A, B, C or D\.\s*$/, '') : q.prompt);
export const isRight = (q, answer) => (q.final_answer || '').trim() === answer;

// right: the correct letter, once it may be shown.
export default function Choice({ q, value, onChange, disabled, right }) {
  const options = optionsOf(q)?.options;
  return (
    <div className={`choices${options ? ' full' : ''}`} role="radiogroup" aria-label="Your answer">
      {LETTERS.map((l, i) => {
        const mark = !right ? '' : l === right ? ' right' : l === value ? ' wrong' : '';
        return (
          <button key={l} type="button" role="radio" aria-checked={value === l} disabled={disabled}
            className={`choice${value === l ? ' on' : ''}${mark}`} onClick={() => onChange(l)}>
            {options ? <><span className="choice-letter">{l}</span><Markdown>{options[i]}</Markdown></> : l}{mark && <span className="visually-hidden">{mark === ' right' ? ', correct answer' : ', your answer, not correct'}</span>}
          </button>
        );
      })}
    </div>
  );
}
