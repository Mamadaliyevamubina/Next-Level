import { useEffect, useState } from 'react';
import { api } from './api.js';

// The public course list (subjects, papers, live question counts), fetched once and shared.
let cache = null;
let pending = null;

function loadCatalog() {
  if (cache) return Promise.resolve(cache);
  pending ||= api('/catalog').then((d) => { cache = d.courses; return cache; }).finally(() => { pending = null; });
  return pending;
}

export function useCatalog() {
  const [courses, setCourses] = useState(cache);
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    loadCatalog().then((c) => live && setCourses(c)).catch((e) => live && setError(e.message));
    return () => { live = false; };
  }, []);
  return { courses, error };
}

// How each course is presented on the site. Paper icons are keyed by paper number.
export const COURSE_INFO = {
  '0478': {
    level: 'IGCSE',
    eyebrow: 'Cambridge IGCSE · 0478',
    heading: 'IGCSE Computer Science',
    blurb: 'The current syllabus: every question paper from Feb/March 2023 to May/June 2026, with diagrams and flowcharts shown as in the exam.',
    icons: { 11: 'cpu', 12: 'code' },
  },
  '0610': {
    level: 'IGCSE',
    eyebrow: 'Cambridge IGCSE · 0610',
    heading: 'IGCSE Biology',
    blurb: 'Extended papers from Feb/March 2023 to May/June 2026: multiple choice and theory, with every diagram, photo and graph shown as in the exam.',
    icons: { 56: 'list', 57: 'layers' },
  },
  '0620': {
    level: 'IGCSE',
    eyebrow: 'Cambridge IGCSE · 0620',
    heading: 'IGCSE Chemistry',
    blurb: 'Core and Extended papers from Feb/March 2023 to May/June 2026, with every diagram, table and structure shown as in the exam.',
    icons: { 21: 'list', 22: 'list', 23: 'flask', 24: 'flask', 25: 'beaker', 26: 'beaker' },
  },
  '0625': {
    level: 'IGCSE',
    eyebrow: 'Cambridge IGCSE · 0625',
    heading: 'IGCSE Physics',
    blurb: 'Extended papers from Feb/March 2023 to Oct/Nov 2025. Calculations have a box for the working, the number and the unit, checked at once.',
    icons: { 32: 'list', 34: 'layers' },
  },
  9618: {
    level: 'A Level',
    eyebrow: 'Cambridge International AS & A Level · 9618',
    heading: 'AS & A Level Computer Science',
    blurb: 'All four papers, from theory fundamentals to practical programming in Python.',
    icons: { 1: 'cpu', 2: 'code', 3: 'layers', 4: 'terminal' },
  },
  9701: {
    level: 'A Level',
    eyebrow: 'Cambridge International AS & A Level · 9701',
    heading: 'AS & A Level Chemistry',
    blurb: 'All five papers from Feb/March 2023 to May/June 2026: multiple choice, structured questions, practical skills and planning.',
    icons: { 41: 'list', 42: 'flask', 43: 'beaker', 44: 'layers', 45: 'chart' },
  },
  9702: {
    level: 'A Level',
    eyebrow: 'Cambridge International AS & A Level · 9702',
    heading: 'AS & A Level Physics',
    blurb: 'Papers 1, 2 and 4 from Feb/March 2023 to Oct/Nov 2025. Calculations have a box for the working and the number, checked at once.',
    icons: { 35: 'list', 36: 'layers', 37: 'chart' },
  },
  9609: {
    level: 'A Level',
    eyebrow: 'Cambridge International AS & A Level · 9609',
    heading: 'AS Level Business',
    blurb: 'Paper 1 and Paper 2 from 2021 to 2026, each case study shown with its questions, plus quick topic practice.',
    icons: { 61: 'layers', 62: 'file', 63: 'list' },
  },
  9708: {
    level: 'A Level',
    eyebrow: 'Cambridge International AS & A Level · 9708',
    heading: 'AS Level Economics',
    blurb: 'Multiple choice marked at once, and data response and essay questions, from 2021 to 2026.',
    icons: { 71: 'list', 72: 'chart' },
  },
  9700: {
    level: 'A Level',
    eyebrow: 'Cambridge International AS & A Level · 9700',
    heading: 'AS & A Level Biology',
    blurb: 'All five papers from Feb/March 2023 to May/June 2026: multiple choice, structured questions, practical skills and planning.',
    icons: { 51: 'list', 52: 'layers', 53: 'beaker', 54: 'layers', 55: 'chart' },
  },
};

// Order of the course sections: IGCSE first, then A Level.
const COURSE_ORDER = ['0478', '0610', '0620', '0625', '9618', '9701', '9700', '9702', '9609', '9708'];

export const sortCourses = (courses) => [...courses].sort((a, b) => {
  const i = (c) => (COURSE_ORDER.includes(c.code) ? COURSE_ORDER.indexOf(c.code) : 99);
  return i(a) - i(b);
});

export const fmt = (n) => n.toLocaleString('en-GB');

// Dates as people in Uzbekistan read them ("18 Nov 2026"), not the browser's US default ("11/18/2026").
export const day = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
export const dayTime = (d) => new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
