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

// Each subject has its own colour (--line-cs, --line-chem … in the styles), found by its name or its syllabus code.
export const lineOf = (name = '') => (/Chem/i.test(name) ? 'chem' : /Bio/i.test(name) ? 'bio' : /Phys/i.test(name) ? 'phys' : /Math/i.test(name) ? 'math' : /Busi/i.test(name) ? 'biz' : /Econ/i.test(name) ? 'econ' : 'cs');
export const lineOfCode = (code = '') => (/^(0620|9701)/.test(code) ? 'chem' : /^(0610|9700)/.test(code) ? 'bio' : /^(0625|9702)/.test(code) ? 'phys' : /^(0580|9709)/.test(code) ? 'math' : /^9609/.test(code) ? 'biz' : /^9708/.test(code) ? 'econ' : 'cs');

export const shortSubject = (name) => name.replace(/^(IGCSE|AS & A Level|A Level) /, '').replace(/ \(\d{4}\)$/, '');
export const shortPaper = (label) => label.replace(/^.*?(Paper \d+)$/, '$1');

const KEY = 'nl-subject';
export const rememberSubject = (name) => localStorage.setItem(KEY, name);
export const lastSubject = () => localStorage.getItem(KEY);
