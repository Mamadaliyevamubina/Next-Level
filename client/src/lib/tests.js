import { api } from './api.js';
import { isChoice, isRight } from '../components/Choice.jsx';
import { OPEN_PAPERS, loadBank } from './banks.js';
import { saveAttempt } from './progress.js';

// Tests a student makes on the Practice tools page: questions chosen by paper and topic, or one whole past paper.
// They are kept in this browser, apart for each account. Multiple-choice answers of a logged-in student are also
// sent to the server, so they count in their progress.
//
// A test: { id, code, kind: 'test' | 'mock', title, exam: answers hidden until the end, minutes: number | null,
//   started, ended: time | null, items: [[paper, question id]], answers: { id: text }, ticked: { id: [n] },
//   marks: { id: number }, choose: [['5', '6']] (answer one of these), result: { got, total } once ended }

// Minutes and marks of each real paper: [minutes, marks].
const LENGTH = {
  1: [90, 75], 2: [120, 75], 3: [90, 75], 4: [150, 75], 11: [105, 75], 12: [105, 75],
  21: [45, 40], 22: [45, 40], 23: [75, 80], 24: [75, 80], 25: [75, 40], 26: [60, 40], 32: [45, 40], 34: [75, 80],
  41: [75, 40], 42: [75, 60], 43: [120, 40], 44: [120, 100], 45: [75, 30],
  51: [75, 40], 52: [75, 60], 53: [120, 40], 54: [120, 100], 55: [75, 30],
  61: [75, 40], 62: [90, 60], 63: [60, 40], 71: [60, 30], 72: [120, 60], 82: [120, 100], 84: [120, 100],
};
// Economics and Mathematics changed with a new syllabus: the lengths before 2023 and before 2025.
const BEFORE = { 72: [23, [90, 40]], 82: [25, [90, 70]], 84: [25, [150, 130]] };
const lengthOf = (paper, year = 99) => (year < BEFORE[paper]?.[0] ? BEFORE[paper][1] : LENGTH[paper] || [60, 40]);
export const fullMarks = (paper, exam) => lengthOf(paper, Number(exam.slice(1, 3)))[1];
export const examMinutes = (paper, exam) => lengthOf(paper, Number(exam.slice(1, 3)))[0];
export const minutesFor = (questions) => Math.max(5, Math.round(questions.reduce((t, q) => t + (q.marks * lengthOf(q.paper)[0]) / lengthOf(q.paper)[1], 0)));

export const mainNumber = (q) => q.q.match(/^\d+/)?.[0] || q.q;
// Papers where the student answers only one of some long questions.
function chooseOne(paper, exam, questions) {
  const old = Number(exam.slice(1, 3)) < 23;
  const groups = paper === 61 ? [['5', '6', '7']] : paper === 72 ? (old ? [['2', '3', '4']] : [['2', '3'], ['4', '5']]) : [];
  const there = new Set(questions.map(mainNumber));
  return groups.map((g) => g.filter((n) => there.has(n))).filter((g) => g.length > 1);
}

const store = (userId) => `nl-tests-v1-${userId || 'open'}`;
export function listTests(userId) {
  try {
    const list = JSON.parse(localStorage.getItem(store(userId)) || '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}
// Keeps the newest 30. Returns false when the browser cannot save (private window, full storage).
export function saveTest(userId, test) {
  const list = [test, ...listTests(userId).filter((t) => t.id !== test.id)].sort((a, b) => b.started - a.started).slice(0, 30);
  try {
    localStorage.setItem(store(userId), JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}
export const deleteTest = (userId, id) => localStorage.setItem(store(userId), JSON.stringify(listTests(userId).filter((t) => t.id !== id)));

const start = (test) => ({ id: Date.now().toString(36), started: Date.now(), ended: null, answers: {}, ticked: {}, marks: {}, choose: [], ...test });

export async function questionsOf(papers) {
  const banks = await Promise.all(papers.map((n) => loadBank(n).then((b) => b.items.map((q) => ({ ...q, paper: n })))));
  return banks.flat();
}

function shuffle(list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function makeTest({ code, pool, count, exam, timed, title }) {
  const picked = shuffle(pool).slice(0, count).sort((a, b) => a.chapter - b.chapter);
  return start({ code, kind: 'test', title, exam, minutes: timed ? minutesFor(picked) : null, items: picked.map((q) => [q.paper, q.id]) });
}

export function makeMock({ code, paper, exam, bank }) {
  const questions = bank.items.filter((q) => q.exam === exam).sort((a, b) => a.order - b.order);
  return start({
    code, kind: 'mock', title: bank.papers[exam]?.code || OPEN_PAPERS[paper].label, exam: true, minutes: examMinutes(paper, exam),
    items: questions.map((q) => [paper, q.id]), choose: chooseOne(paper, exam, questions),
  });
}

// The questions of a test in their order. A question that has left the site since is skipped.
export async function loadTest(test) {
  const all = new Map((await questionsOf([...new Set(test.items.map(([p]) => p))])).map((q) => [q.id, q]));
  return test.items.map(([, id]) => all.get(id)).filter(Boolean);
}

// The mark of one question, or null while the student still has to mark a written answer.
export function markOf(test, q) {
  const answer = (test.answers[q.id] || '').trim();
  if (!answer) return 0;
  if (isChoice(q)) return isRight(q, answer) ? q.marks : 0;
  return test.marks[q.id] ?? null;
}

// Totals of a test. Where only one of several questions counts, the best one does (or the first, if none was answered).
export function resultOf(test, questions) {
  const left = new Set();
  for (const group of test.choose) {
    const score = (n) => questions.filter((q) => mainNumber(q) === n).reduce((t, q) => t + (markOf(test, q) || 0) + ((test.answers[q.id] || '').trim() ? 0.01 : 0), 0);
    const best = [...group].sort((a, b) => score(b) - score(a))[0];
    group.filter((n) => n !== best).forEach((n) => left.add(n));
  }
  const counted = questions.filter((q) => !left.has(mainNumber(q)));
  const topics = new Map();
  for (const q of counted) {
    const t = topics.get(q.chapter_name) || { name: q.chapter_name, paper: q.paper, chapter: q.chapter, got: 0, total: 0 };
    t.got += markOf(test, q) || 0;
    t.total += q.marks;
    topics.set(q.chapter_name, t);
  }
  return {
    counted: new Set(counted.map((q) => q.id)),
    got: counted.reduce((t, q) => t + (markOf(test, q) || 0), 0),
    total: counted.reduce((t, q) => t + q.marks, 0),
    unmarked: counted.filter((q) => markOf(test, q) === null).length,
    topics: [...topics.values()].sort((a, b) => a.got / a.total - b.got / b.total),
  };
}

// Records answers in the student's progress: in this browser for visitors, on the server for accounts (A–D only,
// because the server marks written answers itself).
export async function recordAnswers(user, test, questions) {
  for (const q of questions) {
    const mark = markOf(test, q);
    if (!test.answers[q.id]?.trim() || mark === null) continue;
    if (!user) saveAttempt(q.id, mark, q.marks);
    else if (isChoice(q)) await api(`/questions/${q.id}/check`, { method: 'POST', body: { answer: test.answers[q.id] } }).catch(() => {});
  }
}
