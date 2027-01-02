import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';

// The website's own questions, in place of the browser's grey ones:
//   if (await askYes('Delete this test? This cannot be undone.')) …
//   const password = await askText('New password for Ali', { hint: 'At least 8 characters', min: 8 });
// The sentence with the question mark becomes the title, the rest the explanation, its first word the button.
let show = null;
const open = (q) => new Promise((done) => { if (show) show({ ...q, done }); else done(q.field ? null : false); });
export const askYes = (words, more = {}) => open({ words, ...more });
export const askText = (words, more = {}) => open({ words, field: true, ...more });
export const tell = (words) => open({ words, only: true });

const BUTTON = [
  [/^(Delete|Remove|Clear|Disconnect)\b/, null, 'trash', true],
  [/^End\b/, null, 'hourglass', true], [/^Leave\b/, null, 'logout', true], [/^(Take)\b/, null, 'x', true],
  [/^Hand in\b/, 'Hand in', 'check'], [/^Start\b/, 'Start', 'clock'], [/^Finish\b/, 'Finish', 'check'], [/^Reopen\b/, null, 'refresh'], [/^Reset\b/, null, 'refresh'],
  [/^(Release|Share|Report|Close)\b/, null, 'check'], [/^Make a new key/, 'Make a new key', 'lock'],
];
function parts(q) {
  const list = q.words.match(/[^.?!]+(?:[.?!]+(?!\s|$)[^.?!]*)*[.?!]*\s*/g) || [q.words];
  const at = list.findIndex((s) => s.trim().endsWith('?'));
  const title = (at < 0 ? q.words : list[at]).trim();
  const rule = BUTTON.find(([r]) => r.test(title));
  return { title, text: at < 0 ? '' : list.filter((_, i) => i !== at).join('').trim(), ok: q.ok || rule?.[1] || (rule ? title.match(rule[0])[0] : 'Yes'), icon: q.icon || rule?.[2] || (q.only ? 'info' : 'help'), danger: Boolean(rule?.[3]) };
}

export default function AskHost() {
  const [q, setQ] = useState(null);
  const [text, setText] = useState('');
  const dialog = useRef(null);
  const answer = useRef(null);
  useEffect(() => { show = (next) => { setText(next.value || ''); setQ((old) => { old?.done(old.field ? null : false); return next; }); }; return () => { show = null; }; }, []);
  useEffect(() => { answer.current = null; if (q && !dialog.current.open) dialog.current.showModal(); }, [q]);
  if (!q) return null;
  const { title, text: more, ok, icon, danger } = parts(q);
  const close = (value) => { answer.current = value; dialog.current.close(); };
  const over = () => { const { done, field } = q; const a = answer.current; setQ(null); done(a ?? (field ? null : false)); };
  return (
    <dialog ref={dialog} className={`popup ask${danger ? ' danger' : ''}`} role={q.field ? undefined : 'alertdialog'} aria-labelledby="ask-title" aria-describedby="ask-text" onClose={over} onClick={(e) => e.target === dialog.current && close(null)}>
      <form className="ask-box" onSubmit={(e) => { e.preventDefault(); close(q.field ? text : true); }}>
        <span className="ask-icon"><Icon name={icon} size={30} /></span>
        <h2 id="ask-title">{title}</h2>
        {more && <p id="ask-text">{more}</p>}
        {q.field && <label><span className="muted small">{q.hint}</span><input autoFocus required={!q.optional} minLength={q.min} value={text} autoComplete="off" onChange={(e) => setText(e.target.value)} aria-label={title} /></label>}
        <footer>
          {!q.only && <button type="button" className="btn" autoFocus={danger} onClick={() => close(null)}>Cancel</button>}
          <button type="submit" className="btn primary" autoFocus={!danger && !q.field}>{q.only ? 'OK' : q.field && !q.ok ? 'Save' : ok}</button>
        </footer>
      </form>
    </dialog>
  );
}
