// What changed on the site, for the pop-up teachers get once after each update. Newest first.
// With every change teachers should know about, add an entry on top with a new, higher id.
// Each item: an icon from components/Icon.jsx, a short title, and one sentence.
export const CHANGES = [
  {
    id: 3,
    date: '30 December 2026',
    items: [
      ['users', 'Who did not finish', 'Each assignment lists the students who did not finish, and how far they got.'],
      ['chart', 'IGCSE Mathematics', 'Papers 2 and 4 from 2023 to 2025. Number and algebra answers are checked at once.'],
    ],
  },
  {
    id: 2,
    date: '30 December 2026',
    items: [
      ['book', 'Set a whole past paper', 'Choose the paper, year and version, for homework or a mock exam.'],
      ['file', 'Upload your own file', 'The AI makes questions and answers from a PDF, Word file or photo. You check them first.'],
      ['chat', 'New class chat', 'Reply, pin a message, or delete one and mute the student from its menu.'],
      ['send', 'Chat alerts on every page', 'New messages show wherever you are, with a sound.'],
    ],
  },
  {
    id: 1,
    date: '30 December 2026',
    items: [
      ['clock', 'Homework timer', 'When time is up, the homework is handed in by itself.'],
      ['shield', 'Fair timed homework', 'A student who leaves the page is disqualified. Reopen gives a new try.'],
      ['check', 'Check page', 'See every homework answer, change the mark and write a comment.'],
      ['chart', 'Competition', 'Worldwide, and class against class.'],
      ['code', 'Full questions', 'Computer Science questions show the full original text.'],
    ],
  },
];
