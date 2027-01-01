import { useState } from 'react';
import { api } from '../lib/api.js';
import Icon from './Icon.jsx';

// A small chat about one question, shown only after it is answered. It explains why; it does not answer for the student.
// Nothing is saved: the conversation is gone when the page is closed.
export default function AskWhy({ id, wrong }) {
  const [lines, setLines] = useState([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState(null);
  const [error, setError] = useState('');

  const ask = async (said) => {
    if (!said.trim() || busy) return;
    setBusy(true);
    setError('');
    try {
      const d = await api(`/questions/${id}/ask`, { method: 'POST', body: { text: said } });
      setLines((l) => [...l, { me: true, text: said }, { text: d.reply }]);
      setLeft(d.left);
      setText('');
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card stack-sm ask-why">
      <h2>Still not clear? Ask why</h2>
      {!lines.length && (
        <>
          <p className="muted small">A small AI helper explains this question. It can make mistakes, and it does not do homework for you. Do not write your name or other personal details.</p>
          <div className="row">
            {[wrong ? 'Why is my answer wrong?' : 'Why is this the answer?', 'Explain it in a simpler way'].map((s) => <button key={s} type="button" className="btn sm" disabled={busy} onClick={() => ask(s)}>{s}</button>)}
          </div>
        </>
      )}
      <div className="ask-lines" role="log" aria-live="polite">
        {lines.map((l, i) => <p key={i} className={l.me ? 'me' : ''}><b>{l.me ? 'You' : 'Helper'}</b> {l.text}</p>)}
        {busy && <p className="muted">Thinking…</p>}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {left === 0 ? <p className="muted small">That was the last question for now. Ask your teacher if it is still not clear.</p> : (
        <form className="row nowrap" onSubmit={(e) => { e.preventDefault(); ask(text); }}>
          <input value={text} maxLength={300} onChange={(e) => setText(e.target.value)} placeholder="Ask about this question" aria-label="Ask about this question" />
          <button type="submit" className="btn primary" disabled={busy || !text.trim()} aria-label="Ask"><Icon name="send" size={16} /></button>
        </form>
      )}
      {left > 0 && <p className="muted small">{left} question{left === 1 ? '' : 's'} left here.</p>}
    </section>
  );
}
