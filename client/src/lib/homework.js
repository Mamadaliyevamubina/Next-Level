// Homework comes before practice. The server refuses the same things (src/homeworkFirst.js there).

// What a student still has to hand in. Mock exams do not count: students practise for them.
export const homeworkToDo = (assignments) => assignments.filter((a) => a.kind !== 'mock' && !a.submitted_at && a.questions > 0);

// Pages that wait for it. Open stay: notes, flashcards, definitions and guides, a test that was already started, and the
// questions of a duel. The start page (/) shows the homework itself.
const WAITS = /^\/(practise|past-papers|paper|question|bookmarks)(\/|$)|^\/tools(\/[^/]+(\/(test|mock|scheme).*)?)?\/?$/;
export const waitsForHomework = (pathname, search) => WAITS.test(pathname) && !/[?&]duel=/.test(search);
