// Checks of the good and bad points in the statistics. Run: node tools/check-points.mjs
import { change, studentPoints } from '../client/src/lib/studentPoints.js';

let fails = 0;
const check = (name, good, got) => { if (!good) fails++; console.log(`${good ? 'ok  ' : 'FAIL'} ${name}${good ? '' : `  -> ${JSON.stringify(got)}`}`); };
const n = (answered, earned, available) => ({ answered, earned, available, correct: 0 });
const now = Date.now();
const at = (days) => new Date(now - days * 86400000).toISOString();
const topics = [{ key: '1-1', paper: 1, chapter: 1, name: 'Cells' }, { key: '1-2', paper: 1, chapter: 2, name: 'Enzymes' }];
const student = (more) => ({
  id: 1, ...n(40, 48, 80), week: n(0, 0, 0), before: n(0, 0, 0), blank: 0, lost: 0, fixed: 0, last_answer_at: at(0), active_days: 1, topics: {}, kinds: {},
  homework: { set: 0, finished: 0, overdue: 0, late: 0, overdue_titles: [] }, ...more,
});
const all = n(80, 96, 160);
const say = (more) => { const p = studentPoints(student(more), topics, all, now); return { ...p, g: p.good.join(' | '), w: p.work.map((x) => x.text).join(' | ') }; };
let p = say({});
check('nothing to say about an average student', !p.g && !p.w && !p.needsHelp, p);
p = say({ ...n(40, 72, 80) }); check('strong results', /Strong results: 90%/.test(p.g) && p.well, p);
p = say({ ...n(40, 30, 80) }); check('less than half of the marks', p.needsHelp && /less than half of the marks: 38%/.test(p.w), p);
p = say({ ...n(5, 1, 10) }); check('five answers are not enough to judge', !p.enough && !p.w && !p.g, p);
p = say({ ...n(0, 0, 0), last_answer_at: null }); check('no answers at all', p.needsHelp && /not answered any/.test(p.w), p);
p = say({ last_answer_at: at(9) }); check('away for nine days', p.needsHelp && /No answers for 9 days/.test(p.w), p);
p = say({ topics: { '1-1': n(4, 9, 10), '1-2': n(3, 1, 6) } }); check('good and weak topics', p.g.includes('Good at Cells (90%)') && p.w.includes('Weak in Enzymes (17%)') && p.work[0].topics[0].chapter === 2, p);
p = say({ topics: { '1-1': n(2, 0, 10) } }); check('two answers are not enough for a topic', !p.w, p);
check('change needs answers in both times', change(student({ week: n(8, 8, 10), before: n(2, 0, 10) })) === null && change(student({ week: n(8, 8, 10), before: n(8, 5, 10) })) === 30);
p = say({ week: n(8, 3, 10), before: n(8, 7, 10) }); check('falling results come first', p.needsHelp && /falling: 30%.*70% before/.test(p.work[0].text), p);
p = say({ homework: { set: 3, finished: 1, overdue: 1, late: 0, overdue_titles: ['Week 1'] } }); check('homework not finished', /“Week 1”/.test(p.w) && !p.needsHelp, p);
p = say({ homework: { set: 3, finished: 1, overdue: 2, late: 0, overdue_titles: ['a', 'b'] } }); check('two pieces are serious', p.needsHelp && /2 pieces/.test(p.w), p);
p = say({ homework: { set: 3, finished: 3, overdue: 0, late: 0, overdue_titles: [] } }); check('all homework on time', p.g === 'Finished all homework on time (3)', p);
p = say({ kinds: { written: n(10, 5, 20), choice: n(10, 9, 10) } }); check('kinds of question', /written answers: 25%/.test(p.w) && /Multiple choice is a strong side: 90%/.test(p.g), p);
p = say({ ...n(20, 20, 40), quick: n(18, 5, 18), steady: n(22, 16, 22) }); check('fast answers that cost marks', /Answers very fast: 45%/.test(p.w) && /slow down|cross out/.test(JSON.stringify(p)), p);
p = say({ lost: 10, fixed: 5 }); check('goes back to mistakes', /5 of 10 put right/.test(p.g), p);
p = say({ lost: 10, fixed: 0, blank: 5 }); check('does not, and leaves answers empty', /Does not go back/.test(p.w) && /empty: 5 of 40/.test(p.w), p);

// The tip after fast answers: four in a row under 15 seconds, the last one wrong, said once.
const kept = {}; globalThis.sessionStorage = { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } };
const { tooFast } = await import('../client/src/lib/pace.js');
const run = (list) => { delete kept['nl-pace']; let t = 0; return list.map(([secs, right]) => { t += secs * 1000; return tooFast(right, 1e6 + t); }); };
check('fast and wrong gets the tip, once', JSON.stringify(run([[60, false], [5, true], [7, false], [6, true], [6, false], [5, false]])) === '[null,null,null,null,6,null]', run([[60, false], [5, true], [7, false], [6, true], [6, false], [5, false]]));
check('fast and right is left in peace', run([[60, true], [5, true], [5, true], [5, true], [5, true]]).every((x) => x === null));
check('slow and wrong too', run([[60, false], [40, false], [30, false], [50, false], [20, false]]).every((x) => x === null));
console.log(fails ? `${fails} FAILED` : 'All passed');
process.exit(fails ? 1 : 0);
