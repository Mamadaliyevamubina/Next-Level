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

// Why the chosen letter of a multiple-choice question is right or wrong. Shows nothing when there is no explanation.
export function WhyChoice({ id, letter }) {
  const [why, setWhy] = useState(undefined);
  useEffect(() => {
    let live = true;
    setWhy(undefined);
    api(`/questions/${id}/explain?letter=${letter}`).then((d) => live && setWhy(d.why)).catch(() => live && setWhy(null));
    return () => { live = false; };
  }, [id, letter]);
  if (why === null) return null;
  return (
    <div className="ai-notes" role="status">
      {why === undefined ? <p className="muted">Getting the explanation…</p> : <p><b>Why {letter}?</b> {why}</p>}
      {why && <p className="muted small">Written by AI, so it can be wrong. The mark comes from the official answer.</p>}
    </div>
  );
}
