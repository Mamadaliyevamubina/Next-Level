import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';

// The AI's notes on an answer, one on each line: "Good: …", "Improve: …", "Next step: …". Older ones are one plain hint.
export default function AiNotes({ text }) {
  if (!text) return null;
  return (
    <div className="ai-notes">
      {text.split('\n').map((line) => {
        const [, name, rest] = line.match(/^(Good|Improve|Next step): (.+)$/) || [];
        return <p key={line}>{name ? <><b>{name}</b> {rest}</> : line}</p>;
      })}
    </div>
  );
}

// Why the right letter of a multiple-choice question is right, and why the chosen one is not. right: the official answer.
export function WhyChoice({ id, letter, right }) {
  const letters = [...new Set([right, letter])].filter((l) => /^[A-D]$/.test(l || ''));
  const [why, setWhy] = useState(undefined);
  const list = letters.join('');
  useEffect(() => {
    let live = true;
    setWhy(undefined);
    Promise.all([...list].map((l) => api(`/questions/${id}/explain?letter=${l}`).then((d) => d.why, () => null))).then((d) => live && setWhy(d));
    return () => { live = false; };
  }, [id, list]);
  if (!letters.length) return null;
  const any = why?.some(Boolean);
  return (
    <div className="ai-notes" role="status">
      {!why ? <p className="muted">Getting the reason…</p>
        : any ? letters.map((l, i) => why[i] && <p key={l}><b>{!right ? `Why ${l}?` : l === right ? `Why ${l} is correct:` : `Why ${l} is not correct:`}</b> {why[i]}</p>)
          : <p className="muted">There is no written reason for this question yet. Ask your teacher if you are not sure why.</p>}
      {any && <p className="muted small">The mark comes from the official answer. The reasons are written by AI, so they can have mistakes.</p>}
    </div>
  );
}
