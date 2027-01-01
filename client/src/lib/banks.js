// Open practice: the question banks as static JSON (data/*.json, copied to /data/ by vite.config.js), so visitors
// can practise without an account and without the API. Logged-in students use the API version instead.

// Paper number (the same numbers the API uses) → bank file, course and names.
export const OPEN_PAPERS = {
  1: { file: 'alevel-paper1', code: '9618', subject: 'Computer Science', level: 'A Level', label: 'Paper 1', title: 'Theory Fundamentals' },
  2: { file: 'alevel-paper2', code: '9618', subject: 'Computer Science', level: 'A Level', label: 'Paper 2', title: 'Fundamental Problem-solving and Programming Skills' },
  3: { file: 'alevel-paper3', code: '9618', subject: 'Computer Science', level: 'A Level', label: 'Paper 3', title: 'Advanced Theory' },
  4: { file: 'alevel-paper4', code: '9618', subject: 'Computer Science', level: 'A Level', label: 'Paper 4', title: 'Practical (Python)' },
  61: { file: 'business-paper1', code: '9609', subject: 'Business', level: 'A Level', label: 'Business Paper 1', title: 'Business Concepts 1' },
  62: { file: 'business-paper2', code: '9609', subject: 'Business', level: 'A Level', label: 'Business Paper 2', title: 'Business Concepts 2' },
  63: { file: 'business-practice', code: '9609', subject: 'Business', level: 'A Level', label: 'Business Topic practice', title: 'Topic practice' },
  71: { file: 'economics-paper1', code: '9708', subject: 'Economics', level: 'A Level', label: 'Economics Paper 1', title: 'Multiple Choice' },
  72: { file: 'economics-paper2', code: '9708', subject: 'Economics', level: 'A Level', label: 'Economics Paper 2', title: 'Data Response and Essays' },
  11: { file: 'igcse-paper1', code: '0478', subject: 'Computer Science', level: 'IGCSE', label: 'IGCSE Paper 1', title: 'Computer Systems' },
  12: { file: 'igcse-paper2', code: '0478', subject: 'Computer Science', level: 'IGCSE', label: 'IGCSE Paper 2', title: 'Algorithms, Programming and Logic' },
  21: { file: 'chemistry-paper1', code: '0620', subject: 'Chemistry', level: 'IGCSE', label: 'Chemistry Paper 1', title: 'Multiple Choice (Core)' },
  22: { file: 'chemistry-paper2', code: '0620', subject: 'Chemistry', level: 'IGCSE', label: 'Chemistry Paper 2', title: 'Multiple Choice (Extended)' },
  23: { file: 'chemistry-paper3', code: '0620', subject: 'Chemistry', level: 'IGCSE', label: 'Chemistry Paper 3', title: 'Theory (Core)' },
  24: { file: 'chemistry-paper4', code: '0620', subject: 'Chemistry', level: 'IGCSE', label: 'Chemistry Paper 4', title: 'Theory (Extended)' },
  25: { file: 'chemistry-paper5', code: '0620', subject: 'Chemistry', level: 'IGCSE', label: 'Chemistry Paper 5', title: 'Practical Test' },
  26: { file: 'chemistry-paper6', code: '0620', subject: 'Chemistry', level: 'IGCSE', label: 'Chemistry Paper 6', title: 'Alternative to Practical' },
  32: { file: 'physics-paper2', code: '0625', subject: 'Physics', level: 'IGCSE', label: 'Physics Paper 2', title: 'Multiple Choice (Extended)' },
  34: { file: 'physics-paper4', code: '0625', subject: 'Physics', level: 'IGCSE', label: 'Physics Paper 4', title: 'Theory (Extended)' },
  35: { file: 'physics-alevel-paper1', code: '9702', subject: 'Physics', level: 'A Level', label: 'A Level Physics Paper 1', title: 'Multiple Choice (AS)' },
  36: { file: 'physics-alevel-paper2', code: '9702', subject: 'Physics', level: 'A Level', label: 'A Level Physics Paper 2', title: 'AS Level Structured Questions' },
  37: { file: 'physics-alevel-paper4', code: '9702', subject: 'Physics', level: 'A Level', label: 'A Level Physics Paper 4', title: 'A Level Structured Questions' },
  41: { file: 'chemistry-alevel-paper1', code: '9701', subject: 'Chemistry', level: 'A Level', label: 'A Level Chemistry Paper 1', title: 'Multiple Choice (AS)' },
  42: { file: 'chemistry-alevel-paper2', code: '9701', subject: 'Chemistry', level: 'A Level', label: 'A Level Chemistry Paper 2', title: 'AS Level Structured Questions' },
  43: { file: 'chemistry-alevel-paper3', code: '9701', subject: 'Chemistry', level: 'A Level', label: 'A Level Chemistry Paper 3', title: 'Advanced Practical Skills (AS)' },
  44: { file: 'chemistry-alevel-paper4', code: '9701', subject: 'Chemistry', level: 'A Level', label: 'A Level Chemistry Paper 4', title: 'A Level Structured Questions' },
  45: { file: 'chemistry-alevel-paper5', code: '9701', subject: 'Chemistry', level: 'A Level', label: 'A Level Chemistry Paper 5', title: 'Planning, Analysis and Evaluation' },
  56: { file: 'biology-paper2', code: '0610', subject: 'Biology', level: 'IGCSE', label: 'Biology Paper 2', title: 'Multiple Choice (Extended)' },
  57: { file: 'biology-paper4', code: '0610', subject: 'Biology', level: 'IGCSE', label: 'Biology Paper 4', title: 'Theory (Extended)' },
  51: { file: 'biology-alevel-paper1', code: '9700', subject: 'Biology', level: 'A Level', label: 'A Level Biology Paper 1', title: 'Multiple Choice (AS)' },
  52: { file: 'biology-alevel-paper2', code: '9700', subject: 'Biology', level: 'A Level', label: 'A Level Biology Paper 2', title: 'AS Level Structured Questions' },
  53: { file: 'biology-alevel-paper3', code: '9700', subject: 'Biology', level: 'A Level', label: 'A Level Biology Paper 3', title: 'Advanced Practical Skills (AS)' },
  54: { file: 'biology-alevel-paper4', code: '9700', subject: 'Biology', level: 'A Level', label: 'A Level Biology Paper 4', title: 'A Level Structured Questions' },
  55: { file: 'biology-alevel-paper5', code: '9700', subject: 'Biology', level: 'A Level', label: 'A Level Biology Paper 5', title: 'Planning, Analysis and Evaluation' },
};

// Papers with links to the question paper and mark scheme, but no questions to practise online.
export const LISTED_PAPERS = {
  64: { code: '9609', subject: 'Business', level: 'A Level', label: 'Business Paper 3', title: 'Business Decision-Making' },
  65: { code: '9609', subject: 'Business', level: 'A Level', label: 'Business Paper 4', title: 'Business Strategy' },
};

// The old static pages, so bookmarks and shared links keep working: /igcse.html → /paper/11, and so on.
export const OLD_PAGES = {
  'index.html': '/',
  'paper1.html': '/paper/1',
  'paper2.html': '/paper/2',
  'paper3.html': '/paper/3',
  'paper4.html': '/paper/4',
  'igcse.html': '/paper/11',
  'chemistry.html': '/paper/22',
  'chemistry-alevel.html': '/paper/42',
  'biology-alevel.html': '/paper/52',
};

const cache = new Map();

// One bank: { items, papers, chapters }, with each item's exam label and chapter name filled in.
export function loadBank(number) {
  const info = OPEN_PAPERS[number];
  if (!info) return Promise.reject(new Error('No such paper.'));
  if (!cache.has(number)) {
    const promise = fetch(`${import.meta.env.BASE_URL}data/${info.file}.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`Could not load the questions (${res.status}).`);
        return res.json();
      })
      .then((bank) => {
        const items = bank.items.map((it, order) => ({
          ...it,
          order, // the order in the exam paper
          exam: `${it.session}-${it.variant}`,
          exam_label: bank.papers[`${it.session}-${it.variant}`]?.code || it.paper_code,
          chapter_name: bank.chapters[it.chapter] || `Chapter ${it.chapter}`,
        }));
        items.sort((a, b) => a.chapter - b.chapter || a.subtopic.localeCompare(b.subtopic) || a.id.localeCompare(b.id));
        return { ...bank, items, info };
      });
    promise.catch(() => cache.delete(number));
    cache.set(number, promise);
  }
  return cache.get(number);
}

// The sittings of any paper on the Past papers page: { 's25-21': { code, qp, ms, insert } }.
export function loadSittings(number) {
  if (!LISTED_PAPERS[number]) return loadBank(number).then((b) => b.papers);
  if (!cache.has('lists')) {
    const promise = fetch(`${import.meta.env.BASE_URL}data/past-paper-lists.json`).then((res) => {
      if (!res.ok) throw new Error(`Could not load the papers (${res.status}).`);
      return res.json();
    });
    promise.catch(() => cache.delete('lists'));
    cache.set('lists', promise);
  }
  return cache.get('lists').then((lists) => lists[number] || {});
}
