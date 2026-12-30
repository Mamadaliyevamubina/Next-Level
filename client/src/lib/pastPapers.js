// Whole past papers for homework and mock exams.

// Minutes the real exam lasts, by paper number.
const REAL_MINUTES = {
  1: 90, 2: 120, 3: 90, 4: 150, 11: 105, 12: 105,
  21: 45, 22: 45, 23: 75, 24: 75, 25: 75, 26: 60,
  32: 45, 34: 75,
  41: 75, 42: 75, 43: 120, 44: 120, 45: 75,
  51: 75, 52: 75, 53: 120, 54: 120, 55: 75,
  61: 75, 62: 90, 71: 60, 72: 120,
  82: 120, 84: 120,
};
const BEFORE_2025 = { 82: 90, 84: 150 }; // the Mathematics papers changed in 2025
export const realMinutes = (paper, year) => (year < 2025 && BEFORE_2025[paper]) || REAL_MINUTES[paper] || null;
// In these exams students choose between some of the questions.
export const HAS_CHOICE = new Set([61, 72]);

// "9618/21 May/June 2024" → { version: '21', session: 'May/June', year: '2024' }
export function examParts(exam) {
  const m = /^\S+\/(\w+)\s+(.+?)\s+(\d{4})$/.exec(exam.label);
  return m ? { ...exam, version: m[1], session: m[2], year: m[3] } : null;
}

const ROMAN = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii'];
const parts = (label) => (String(label).toLowerCase().match(/\d+|[a-z]+/g) || []).map((t, depth) => (/^\d/.test(t) ? Number(t)
  : depth >= 2 && ROMAN.includes(t) ? ROMAN.indexOf(t) + 1 : t.charCodeAt(0) - 96));
// The order of the printed paper: 1(a), 1(b)(i), 1(b)(ii), 2 … 10.
export function byLabel(a, b) {
  const [x, y] = [parts(a.label), parts(b.label)];
  for (let i = 0; i < Math.max(x.length, y.length); i += 1) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0);
  return 0;
}
