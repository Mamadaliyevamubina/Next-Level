// The words of the tour (components/Tour.jsx): one short text for each line of the menu, by its address. A line without a
// text here is left out, so a new page needs a new text.
const STUDENT = {
  '/practise': 'Choose a subject and a topic, and answer real exam questions. You get your marks at once, and you can see why an answer is right.',
  '/tools': 'Make your own test from any topics, try a whole mock exam, and learn the definitions.',
  '/revise': 'Revision notes and flashcards for every topic. You can add photos of your own notes too. Learn here first, then practise.',
  '/past-papers': 'Real Cambridge papers by year, with their mark schemes.',
  '/chat': 'Talk with your class. Double-click a message to reply, or right-click it to react. On a phone, tap it. Your teachers are in this chat too.',
  '/class-tests': 'Tests from your teachers. When a test is open, you see it on top of every page. Results come when the teacher shares them.',
  '/assignments': 'Homework from your teachers. A red number means something is waiting. Homework comes first: some pages open only after you hand it in.',
  '/competition': 'Every mark gives you points. The best go up a league every Sunday night. Your rating shows how strong you are. “My points” shows where each point came from.',
  '/competition?tab=duels': 'Ask another student for a duel: the same five questions for both, ten minutes each. The higher score wins.',
  '/online': 'See who is here now and who is solving.',
  '/profile': 'Your level, your days in a row and your awards. Add a picture, so that your class knows who you are.',
  '/progress': 'Your results by topic. Look here to see what to revise next.',
  '/bookmarks': 'Questions you saved with the star, to do them again later.',
};
// Grades 4 to 8 have two pages.
const YOUNG = {
  '/assignments': 'Homework from your teacher. A red number means something is waiting.',
  '/class-tests': 'Tests from your teacher, and your results when the teacher shares them.',
};
const TEACHER = {
  '/classes': 'Your classes. Open one to see its subjects and students.',
  '/teacher/assignments': 'Set homework: choose the subject, the years and the topics, and how many questions you want. The AI marks it, and you can check and change every mark.',
  '/tests': 'Give a class an official test: the same questions in a different order for each student, one clock, and results only when you share them.',
  '/quiz': 'Play a quiz with the whole class: you show the questions on the big screen, and students answer on their own device.',
  '/chat': 'One chat for each class. Messages about your subject are marked, and you can pin, delete or mute. You can also close the chat.',
  '/teacher': 'All your students. Open one to see their answers, or to give them a new PIN.',
  '/competition?tab=duels': 'Who asked whom for a duel, in which subject, and how it ended. Students are not told that you see this.',
  '/online': 'Who is on the site now, and who is solving.',
  '/teacher/statistics': 'Open a class to see who needs help, which topics are weak, and the good and bad points of each student.',
  '/practice': 'Every exam question with its mark scheme. Use it to prepare a lesson.',
  '/tools': 'Ready tests, mock exams and definitions.',
  '/past-papers': 'Real Cambridge papers by year, with their mark schemes.',
  '/revise': 'Revision notes and flashcards. You approve the notes that your students send, and you can add your own.',
  '/competition': 'Ratings, leagues and awards of all students. Press a name to see how they work.',
  '/physics-group': 'Your private study group, with a plan for every day.',
  '/admin': 'Add teachers and students, and manage their accounts.',
  '/admin/requests': 'Ideas that people sent to the Telegram bot. You decide which ones happen.',
  '/admin/ai': 'The AI services that mark answers, and what they are used for.',
};

// The start page comes first.
const HOME = {
  young: 'Your start page: what you have to do, and every page. When your teacher starts a quiz, you join it here.',
  student: 'Your start page shows what to do today and where you stopped. Press the logo to come back to it from every page.',
  teacher: 'Your start page shows what needs you and your classes. Press the logo to come back to it from every page.',
};

// The buttons at the top, after the menu. Those that are not on the screen are left out.
const TOP = {
  rating: ['.sk-top .rating-button', 'Your rating', 'It moves with every first answer. Press it to see your league.'],
  bell: ['.sk-top .bell', 'News', { young: 'New homework and results. A red number means something is new.', student: 'New homework, marks, duels and messages. A red number means something is new.', teacher: 'Homework that was handed in, students who left their work, and new messages.' }],
  me: ['.sk-top .sk-profile', 'You', 'Press here for your settings, to log out, or to take this tour again.'],
};

// menu: the lines of this person's menu, [{ to, label }].
export function tourSteps(menu, student, young) {
  const texts = young ? YOUNG : student ? STUDENT : TEACHER;
  const top = Object.values(TOP).map(([at, title, text]) => ({ at, title, text: (young && text.young) || text[student ? 'student' : 'teacher'] || text }));
  return [
    { at: '.sk-logo', to: '/', title: 'Home', text: HOME[young ? 'young' : student ? 'student' : 'teacher'] },
    ...menu.filter((m) => texts[m.to]).map((m) => ({ at: `.sk-rail a[href="${m.to}"]`, menu: true, to: m.to, title: m.label, text: texts[m.to] })),
    ...top,
    { title: 'That is everything', text: young ? 'Have fun!' : student ? 'Start with one topic today. Ten questions a day are enough to get better fast.' : 'Start with a class, or set your first homework.' },
  ];
}
