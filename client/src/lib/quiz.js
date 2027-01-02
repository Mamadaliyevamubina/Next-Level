import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';

export const LETTERS = ['A', 'B', 'C', 'D'];
export const TIMES = [10, 15, 20, 30, 45, 60, 90, 120];

// The live state of a game. The server holds each request until something changes, so the page is never late and asks
// rarely. `put` shows the answer of an action at once.
export function useGame(path, more = '') {
  const [s, setS] = useState({});
  const put = useCallback((v) => setS({ v: { ...v, at: performance.now() } }), []);
  useEffect(() => {
    let live = true;
    (async () => {
      let key = '';
      while (live) {
        try {
          const v = await api(`${path}?${more}&key=${encodeURIComponent(key)}`);
          if (!live) return;
          put(v);
          key = v.key;
          if (v.state === 'over') return;
        } catch (e) {
          if (!live) return;
          if (e.status && e.status < 500 && e.status !== 429) { setS((o) => ({ ...o, error: e.message })); return; }
          setS((o) => ({ ...o, offline: true })); // the internet went away: keep what is on the screen and try again
          await new Promise((ok) => setTimeout(ok, 2000));
        }
      }
    })();
    return () => { live = false; };
  }, [path, more, put]);
  return { ...s, put };
}

// Milliseconds until the answers open and close, counted from the moment the server said so.
export function useTimes(v) {
  const [, tick] = useState(0);
  const running = v?.state === 'question';
  useEffect(() => {
    if (!running) return undefined;
    const t = setInterval(() => tick((n) => n + 1), 200);
    return () => clearInterval(t);
  }, [running]);
  if (!running) return { opens: 0, closes: 0 };
  const gone = performance.now() - v.at;
  return { opens: Math.max(0, v.opens_in - gone), closes: Math.max(0, v.closes_in - gone) };
}

// Many questions from one text. A question and its answers are one block, blocks have an empty line between them, and the
// right answer begins with a star. → { questions } or { error }
export function readPasted(text) {
  const questions = [];
  for (const block of text.replace(/\r/g, '').split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean)) {
    const [first, ...rest] = block.split('\n').map((l) => l.trim()).filter(Boolean);
    const name = `“${first.slice(0, 40)}${first.length > 40 ? '…' : ''}”`;
    if (rest.length < 2 || rest.length > 4) return { error: `${name} needs 2 to 4 answers, each on its own line.` };
    const right = rest.findIndex((l) => l.startsWith('*'));
    if (right < 0 || rest.filter((l) => l.startsWith('*')).length > 1) return { error: `${name} needs a star in front of one answer: the right one.` };
    questions.push({ text: first.replace(/^\d+[.)]\s*/, ''), options: rest.map((l) => l.replace(/^\*\s*/, '').replace(/^[A-Da-d][.)]\s+/, '')), right, seconds: 20, why: '' });
  }
  return questions.length ? { questions } : { error: 'Paste the questions first.' };
}
