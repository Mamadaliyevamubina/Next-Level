// Subjects as the student sees them: papers grouped by subject, and the last one opened.
export function groupPapers(papers) {
  const groups = [];
  for (const p of papers || []) {
    const name = p.subject_name || 'Papers';
    const g = groups.find((x) => x.name === name) || groups[groups.push({ name, papers: [] }) - 1];
    g.papers.push(p);
  }
  return groups;
}

// Metro line colour: Computer Science blue, Chemistry green, Biology red, Maths amber.
export const lineOf = (name = '') => (/Chem/i.test(name) ? 'chem' : /Bio/i.test(name) ? 'bio' : /Math/i.test(name) ? 'math' : /Busi/i.test(name) ? 'biz' : 'cs');

export const shortSubject = (name) => name.replace(/^(IGCSE|AS & A Level|A Level) /, '').replace(/ \(\d{4}\)$/, '');
export const shortPaper = (label) => label.replace(/^.*?(Paper \d+)$/, '$1');

const KEY = 'nl-subject';
export const rememberSubject = (name) => localStorage.setItem(KEY, name);
export const lastSubject = () => localStorage.getItem(KEY);
