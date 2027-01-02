// How long an answer took, in words, and a friendly word when several answers in a row were too fast to read the question.
export const secs = (n) => { const s = Math.round(n ?? 0); return s < 90 ? `${s} seconds` : `${Math.round(s / 60)} minutes`; };
export const shortSecs = (n) => { if (n === null || n === undefined) return '—'; const s = Math.round(n); return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 && s < 600 ? ` ${s % 60} s` : ''}`; };

const KEY = 'nl-pace';
const QUICK = 15;
const ROW = 4;
// Called once for each multiple-choice answer. Gives the usual time when the last answers were all quick and one of them wrong.
export function tooFast(right, now = Date.now()) {
  let list = [];
  try { list = JSON.parse(sessionStorage.getItem(KEY)) || []; } catch { /* starts again */ }
  const last = list.at(-1);
  const next = [...list, { at: now, secs: last ? (now - last.at) / 1000 : null, right }].slice(-ROW);
  const quick = next.length === ROW && next.every((x) => x.secs !== null && x.secs < QUICK) && !right;
  try { sessionStorage.setItem(KEY, JSON.stringify(quick ? [] : next)); } catch { /* private window */ } // said once, then it starts again
  return quick ? Math.round(next.reduce((t, x) => t + x.secs, 0) / ROW) : null;
}
