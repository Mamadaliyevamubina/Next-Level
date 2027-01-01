// A student who left timed work or tried to copy or paste: the words, and the page where their teacher decides.
const times = (n) => (n === 1 ? 'once' : `${n} times`);
export const leftWords = (left, copies) => [left > 0 && `left the page ${times(left)}`, copies > 0 && `tried to copy or paste ${times(copies)}`].filter(Boolean).join(' and ');
export const leftLink = (assignment, student) => `/teacher/assignments/${assignment}/left/${student}`;
