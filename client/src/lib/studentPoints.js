// What the statistics of a student mean, in words: good points, points to work on, and what the teacher can do.
// The numbers come from the server (src/classStats.js). Nothing is said before there are enough answers to say it.
export const pct = (x) => (x?.available ? Math.round((x.earned / x.available) * 100) : null);
export const sum = (list) => list.reduce((t, x) => ({ earned: t.earned + x.earned, available: t.available + x.available, answered: t.answered + x.answered, correct: t.correct + x.correct }), { earned: 0, available: 0, answered: 0, correct: 0 });

export const KINDS = { choice: 'Multiple choice', written: 'Written answers', calculation: 'Calculations', drawing: 'Diagrams and drawing', code: 'Programming' };
const ENOUGH = 10; // answers before we judge a student
const TOPIC = 3; // answers before we judge a topic
const KIND = 5;
const DAY = 86400000;
const list = (words) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : words[0]);
const times = (n) => (n === 1 ? 'once' : `${n} times`);
export const daysAgo = (at, now = Date.now()) => Math.floor((now - new Date(at).getTime()) / DAY);
export const ago = (at, now) => { const n = at ? daysAgo(at, now) : null; return n === null ? 'never' : n < 1 ? 'today' : n === 1 ? '1 day ago' : `${n} days ago`; };

// A change of 10 points or more, when both times have enough answers. Otherwise null.
export function change(s) {
  if (s.week.answered < KIND || s.before.answered < KIND) return null;
  return pct(s.week) - pct(s.before);
}

// topics: the topics of the class ({ key, name, … }). all: the numbers of the whole class.
// Each point to work on has { text, todo?, topics?, serious? }; topics are those to set homework on.
export function studentPoints(s, topics, all, now = Date.now()) {
  const good = [];
  const work = [];
  const mine = pct(s);
  const enough = s.answered >= ENOUGH;
  const hw = s.homework;

  // One piece of homework alone is not a worry: the class page lists those students in a line of their own.
  if (hw.overdue) work.push({ serious: hw.overdue > 1, text: hw.overdue === 1 ? `Homework not finished in time: “${hw.overdue_titles[0]}”` : `${hw.overdue} pieces of homework not finished in time`, todo: 'Ask why, and give a new day if they need it.' });
  else if (hw.set && hw.finished === hw.set) good.push(`Finished all homework${hw.late ? '' : ' on time'} (${hw.set})`);
  if (hw.late) work.push({ text: `Handed in homework late ${times(hw.late)}` });

  if (!s.answered) work.push({ serious: true, text: 'Has not answered any question of this subject yet', todo: 'Check that they can log in, and set a short first homework.' });
  else if (daysAgo(s.last_answer_at, now) >= 7) work.push({ serious: true, text: `No answers for ${daysAgo(s.last_answer_at, now)} days`, todo: 'Talk to them, or set a short homework.' });
  else if (s.active_days >= 5) good.push(`Works often: ${s.active_days} of the last 14 days`);

  if (enough) {
    const rest = { earned: all.earned - s.earned, available: all.available - s.available };
    const others = pct(rest);
    if (mine >= 75) good.push(`Strong results: ${mine}% of the marks`);
    else if (others !== null && mine >= others + 10) good.push(`Better than the rest of the class: ${mine}%, the others ${others}%`);
    if (mine < 50) work.push({ serious: true, text: `Gets less than half of the marks: ${mine}%`, todo: 'Go back to the notes of one topic, then practise only that topic.' });

    const moved = change(s);
    if (moved >= 10) good.push(`Getting better: ${pct(s.week)}% in the last 7 days, ${pct(s.before)}% before`);
    if (moved !== null && moved <= -10) work.push({ serious: moved <= -15, text: `Results are falling: ${pct(s.week)}% in the last 7 days, ${pct(s.before)}% before`, todo: 'Ask what has become harder.' });
  }

  const known = topics.filter((t) => s.topics[t.key]?.answered >= TOPIC).map((t) => ({ ...t, mine: pct(s.topics[t.key]), lost: s.topics[t.key].available - s.topics[t.key].earned }));
  const once = (t, i, list) => list.findIndex((x) => x.name === t.name) === i; // a topic can be in two papers
  const best = known.filter((t) => t.mine >= 80).sort((a, b) => b.mine - a.mine || s.topics[b.key].answered - s.topics[a.key].answered).filter(once).slice(0, 3);
  const weak = known.filter((t) => t.mine < 50).sort((a, b) => b.lost - a.lost).filter(once).slice(0, 3);
  const named = (t) => `${t.name} (${t.mine}%)`;
  if (best.length) good.push(`Good at ${list(best.map(named))}`);
  if (weak.length) work.push({ text: `Weak in ${list(weak.map(named))}`, topics: weak });

  if (enough) {
    for (const [k, name] of Object.entries(KINDS)) {
      const x = s.kinds[k];
      if (!x || x.answered < KIND) continue;
      if (pct(x) <= mine - 15 && pct(x) < 60) work.push({ text: `Loses marks on ${name.toLowerCase()}: ${pct(x)}%`, todo: { written: 'Show how the mark scheme wants the key words.', calculation: 'Ask them to write every step and the unit.', choice: 'Ask them to say why the other answers are wrong.', drawing: 'Practise labels, axes and scales together.', code: 'Let them trace a short program line by line.' }[k] });
      else if (pct(x) >= mine + 10 && pct(x) >= 75) good.push(`${name} are a strong side: ${pct(x)}%`.replace('choice are', 'choice is'));
    }
    if (s.blank >= 3 && s.blank / s.answered >= 0.1) work.push({ text: `Leaves answers empty: ${s.blank} of ${s.answered}`, todo: 'Tell them that even a part of an answer can get a mark.' });
    if (s.lost >= 5 && s.fixed / s.lost >= 0.4) good.push(`Goes back to mistakes: ${s.fixed} of ${s.lost} put right`);
    else if (s.lost >= 8 && s.fixed / s.lost < 0.1) work.push({ text: `Does not go back to mistakes: ${s.fixed} of ${s.lost} put right`, todo: 'Ask them to try the wrong questions again. They are in the list below.' });
  }
  if (hw.left_page) work.push({ text: `Left the page ${times(hw.left_page)} during homework or a mock exam` });
  work.sort((a, b) => Boolean(b.serious) - Boolean(a.serious));
  return { good, work, enough, needsHelp: work.some((w) => w.serious), well: enough && mine >= 75 && !work.some((w) => w.serious) };
}
