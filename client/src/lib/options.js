// The four answers of a multiple-choice question, when its text has them clearly: { stem, options: [A, B, C, D] }. Otherwise
// null, and the letters stay without words: tables, pictures and columns are never cut up.
export function splitOptions(prompt) {
  const text = (prompt || '').replace(/\s*Write A, B, C or D\.\s*$/, '').trimEnd();
  const lines = text.split('\n');
  const at = {};
  for (let i = lines.length - 1, want = 3; i >= 0 && want >= 0; i -= 1) {
    if (new RegExp(`^${'ABCD'[want]}[ \\t]+\\S`).test(lines[i])) { at[want] = i; want -= 1; }
  }
  if (at[0] === undefined) return null;
  const stem = lines.slice(0, at[0]).join('\n').trimEnd();
  const options = [0, 1, 2, 3].map((n) => lines.slice(at[n], at[n + 1] ?? lines.length).join(' ').replace(/^[A-D]\s+/, '').replace(/\s+/g, ' ').trim());
  // The answers must follow a question or a full stop, not the head of a table; and each has to be one plain sentence.
  if (!/[?:.…]["”’)*]*$/.test(stem) || /\|/.test(options.join('')) || options.some((o) => !o || o.length > 260)) return null;
  // Short words in columns ("increase decrease") look like a sentence: a first line above without an end is caught above.
  return { stem, options };
}
