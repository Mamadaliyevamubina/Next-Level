// 1 → "1st", 22 → "22nd".
// Topic names come from the papers in small letters; on their own they start with a capital.
export const upper = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
export const ordinal = (n) => {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
};
