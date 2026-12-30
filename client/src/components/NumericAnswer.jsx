import { useMemo, useRef, useState } from 'react';
import { checkNumbers, readAnswer, readNumber, writeAnswer } from '../lib/numbers.js';
import Icon from './Icon.jsx';

// Problem solving on the computer: a box for the working, then a number and a unit for each answer the paper asks for.
// The whole answer is one text (see lib/numbers.js), so drafts, teachers' pages and the AI read it like any other answer.

// Boxes of a question: from the server (names only) or from the open question files.
export const boxesOf = (q) => q.answer_boxes || q.answer_key?.boxes || null;

const SYMBOLS = [['×10^', 'times ten to the power'], ['²', 'squared'], ['³', 'cubed'], ['√', 'square root'], ['÷', 'divided by'], ['Δ', 'delta, a change'], ['π', 'pi'], ['ρ', 'rho, density'], ['λ', 'lambda, wavelength'], ['θ', 'theta, an angle'], ['°', 'degrees'], ['Ω', 'ohm'], ['μ', 'micro']];

export default function NumericAnswer({ boxes, value, onChange, onBlur, disabled = false, prompt = '' }) {
  const { working, values } = useMemo(() => readAnswer(boxes, value), [boxes, value]);
  const last = useRef(null); // the field the cursor was in, for the symbol buttons
  const [left, setLeft] = useState({}); // number fields the student has left, so a warning does not appear while typing
  const set = (next) => onChange(writeAnswer(boxes, { working, values, ...next }));
  const setBox = (i, part) => set({ values: values.map((v, n) => (n === i ? { ...v, ...part } : v)) });

  const insert = (symbol) => {
    const el = last.current;
    if (!el?.isConnected) return;
    const at = el.selectionStart ?? el.value.length;
    const text = el.value.slice(0, at) + symbol + el.value.slice(el.selectionEnd ?? at);
    const [kind, i] = el.dataset.field.split(' ');
    if (kind === 'working') set({ working: text });
    else setBox(Number(i), { [kind]: text });
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(at + symbol.length, at + symbol.length); });
  };
  const field = (name) => ({ 'data-field': name, disabled, onFocus: (e) => { last.current = e.target; } });
  const mustShow = /show (all )?your working/i.test(prompt);

  return (
    <div className="numeric" onBlur={onBlur}>
      <label>
        <span className="numeric-label">Working {mustShow ? <b>(this question needs it)</b> : <span className="muted">(can earn marks even if the final answer is wrong)</span>}</span>
        <textarea {...field('working')} rows={5} value={working} spellCheck={false} onChange={(e) => set({ working: e.target.value })}
          placeholder={'Write the equation, put in the numbers, then calculate.'} />
      </label>
      {!disabled && (
        <div className="numeric-symbols" role="group" aria-label="Insert a symbol">
          {SYMBOLS.map(([s, name]) => <button key={s} type="button" title={name} aria-label={name} onMouseDown={(e) => e.preventDefault()} onClick={() => insert(s)}>{s}</button>)}
        </div>
      )}
      {boxes.map((b, i) => {
        const v = values[i];
        const unread = left[i] && v.value.trim() && readNumber(v.value) === null && readNumber(v.value.replace(/\s*[a-zΩ°%μ][^\d]*$/i, '')) === null; // "0.077 kg" is fine
        return (
          <div key={b.name} className="numeric-final">
            <span className="numeric-name">{b.name} =</span>
            <input {...field(`value ${i}`)} className="numeric-number" value={v.value} inputMode="text" autoComplete="off" autoCapitalize="off" spellCheck={false}
              aria-label={`${b.name}: number`} placeholder="number" onChange={(e) => setBox(i, { value: e.target.value })} onBlur={() => setLeft((s) => ({ ...s, [i]: true }))} />
            {b.unit ? <span className="numeric-unit-printed">{b.unit}</span> : (
              <input {...field(`unit ${i}`)} className="numeric-unit" value={v.unit} autoComplete="off" autoCapitalize="off" spellCheck={false}
                aria-label={`${b.name}: unit`} placeholder="unit" onChange={(e) => setBox(i, { unit: e.target.value })} />
            )}
            {unread && <span className="numeric-warning" role="status">Write one number, for example 0.077 or 2.6 x 10^4.</span>}
          </div>
        );
      })}
      {!disabled && <p className="muted small">Large and small numbers: type 2.6 x 10^4. {boxes.every((b) => b.unit) ? '' : 'If the answer has no unit, leave the unit empty.'}</p>}
    </div>
  );
}

// What the checker says about an answer that the student marks themselves (open practice, or when the AI is off).
export function NumberResult({ answerKey, answer }) {
  const r = checkNumbers(answerKey, answer);
  if (r.isPlain) return null;
  return (
    <p className={`numeric-result ${r.right ? 'ok' : ''}`} role="status">
      <Icon name={r.right ? 'check' : 'x'} size={16} /> <span>{r.right ? `Your final ${answerKey.boxes.length > 1 ? 'answers are' : 'answer is'} right.` : r.notes.join(' ')}</span>
    </p>
  );
}
