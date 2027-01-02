import { useState } from 'react';
import { api } from '../../lib/api.js';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { AnswerText } from '../../components/DrawingBoard.jsx';
import Meter, { ScoreBadge } from '../../components/Meter.jsx';
import { day } from '../../lib/catalog.js';
import NextSteps, { Pace } from '../../components/NextSteps.jsx';
import { askText, tell } from '../../components/Ask.jsx';
import { shortSecs } from '../../lib/pace.js';
import { KINDS, STATES, ago, change, pct, studentPoints, sum } from '../../lib/studentPoints.js';
import { AssignmentScores, Crumbs, STATISTICS, StatisticsBar, Waiting, useClassCrumb, useData } from './Statistics.jsx';

// The form for new homework, with the topic and the students already chosen.
const homeworkLink = (topics, students) => `/teacher/assignments?${new URLSearchParams({ new: 'practice', paper: topics[0].paper, topics: topics.filter((t) => t.paper === topics[0].paper).map((t) => t.chapter).join(), students: students.join() })}`;
const tone = (n) => (n === null ? '' : n >= 70 ? 'ok' : n >= 40 ? 'warn' : 'bad');
const percent = (x) => { const n = pct(x); return n === null ? '—' : `${n}%`; };
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const Number_ = ({ value, label }) => <li><b>{value}</b><span className="muted">{label}</span></li>;

// Up or down against the weeks before, in words for a screen reader.
function Change({ s }) {
  const n = change(s);
  if (n === null) return <span className="muted">—</span>;
  return n === 0 ? <span>same</span> : <span className={n > 0 ? 'up' : 'down'}>{n > 0 ? '▲' : '▼'} {Math.abs(n)}<span className="visually-hidden"> points {n > 0 ? 'better' : 'worse'}</span></span>;
}

// Questions answered each day. One bar for a day; the number is above the highest bar and on every bar under the mouse.
function Days({ days }) {
  const most = Math.max(...days.map((d) => d.answered), 1);
  const name = (d) => day(`${d.day}T12:00:00Z`);
  const say = (d) => `${name(d)}: ${plural(d.answered, 'question')}${d.answered ? `, ${percent(d)} of the marks` : ''}`;
  const top = days.findIndex((d) => d.answered === most);
  return (
    <figure className="day-bars">
      <figcaption>Questions answered each day</figcaption>
      <ol>{days.map((d, i) => <li key={d.day} title={say(d)}><span className="visually-hidden">{say(d)}</span>{i === top && <small aria-hidden="true">{d.answered}</small>}<i aria-hidden="true" style={{ height: `${Math.round((d.answered / most) * 64)}px` }} /></li>)}</ol>
      <p className="row spread muted small" aria-hidden="true"><span>{name(days[0])}</span><span>{name(days.at(-1))}</span></p>
    </figure>
  );
}

const Kinds = ({ kinds, all }) => (
  <ul className="plain kinds">
    {Object.entries(KINDS).filter(([k]) => kinds[k]).map(([k, name]) => (
      <li key={k}><Meter {...kinds[k]} label={name} /><span className="muted small">{plural(kinds[k].answered, 'answer')}{all && ` · class ${percent(all[k])}`}</span></li>
    ))}
  </ul>
);

const State = ({ of }) => <span className={`state ${STATES[of][1]}`} title={STATES[of][2]}>{STATES[of][0]}</span>;
const ORDER = Object.keys(STATES);
const fixedShare = (s) => (s.lost ? s.fixed / s.lost : -1);

const COLUMNS = [
  ['name', 'Student', (s) => s.name.toLowerCase(), 1],
  ['state', 'How it is going', (s) => ORDER.indexOf(s.points.state), 1],
  ['average', 'Result', (s) => pct(s) ?? -1, -1],
  ['time', 'Time per question', (s) => s.typical_secs ?? 9999, 1, 'num wide-only'],
  ['fixed', 'Mistakes put right', fixedShare, -1, 'num wide-only'],
  ['homework', 'Homework', (s) => (s.homework.set ? s.homework.finished / s.homework.set : -1), -1, 'num wide-only'],
  ['last', 'Last answer', (s) => (s.last_answer_at ? new Date(s.last_answer_at).getTime() : 0), -1, 'num wide-only'],
];

function Students({ list, linkOf }) {
  const [by, setBy] = useState(['state', 1]);
  const [, , value] = COLUMNS.find(([k]) => k === by[0]);
  const rows = [...list].sort((a, b) => { const x = value(a); const y = value(b); return (x < y ? -1 : x > y ? 1 : 0) * by[1] || a.name.localeCompare(b.name); });
  return (
    <div className="table-wrap"><table className="sk-results sortable">
      <thead><tr>{COLUMNS.map(([k, name, , start, cls]) => (
        <th key={k} scope="col" className={cls} aria-sort={by[0] === k ? (by[1] > 0 ? 'ascending' : 'descending') : undefined}>
          <button type="button" className="bare" onClick={() => setBy([k, by[0] === k ? -by[1] : start])}>{name}{by[0] === k && <span aria-hidden="true"> {by[1] > 0 ? '↑' : '↓'}</span>}</button>
        </th>))}</tr></thead>
      <tbody>{rows.map((s) => (
        <tr key={s.id} className="row-link">
          <th scope="row"><Link to={linkOf(s)}>{s.name}</Link></th>
          <td><State of={s.points.state} /></td>
          <td className="score-cell"><Meter earned={s.earned} available={s.available} /></td>
          <td className={`num wide-only${s.points.fast ? ' fast' : ''}`}>{shortSecs(s.typical_secs)}</td>
          <td className="num wide-only">{s.lost ? `${s.fixed} of ${s.lost}` : '—'}</td>
          <td className="num wide-only">{s.homework.set ? `${s.homework.finished} of ${s.homework.set}` : '—'}</td>
          <td className="num wide-only">{ago(s.last_answer_at)}</td>
        </tr>))}</tbody>
    </table></div>
  );
}

// Each student is a dot: to the right, more time for a question; higher, a better result. The names of those in the corners
// that need a look are always there, the others when the mouse is on the dot. The table under it has the same numbers.
function TimeAndResult({ list, linkOf }) {
  const shown = list.filter((s) => s.answered >= 10 && s.typical_secs !== null);
  if (shown.length < 3) return null;
  const [W, H, L, B] = [720, 260, 44, 34];
  const x = (n) => L + ((Math.log(Math.min(300, Math.max(5, n))) - Math.log(5)) / (Math.log(300) - Math.log(5))) * (W - L - 16);
  const y = (n) => 12 + (1 - n / 100) * (H - B - 12);
  const placed = [];
  const dots = [...shown].sort((a, b) => (ORDER.indexOf(a.points.state) - ORDER.indexOf(b.points.state))).map((s) => {
    const at = { s, x: x(s.typical_secs), y: y(pct(s)) };
    const name = s.name.split(' ').slice(0, 2).join(' ');
    const wide = name.length * 6.6;
    const left = at.x + 10 + wide > W;
    const box = { x: left ? at.x - 10 - wide : at.x + 10, y: at.y, wide };
    const free = placed.every((p) => Math.abs(p.y - box.y) > 14 || box.x + box.wide < p.x || p.x + p.wide < box.x) && shown.every((o) => o === s || Math.abs(y(pct(o)) - at.y) > 10 || x(o.typical_secs) < box.x - 6 || x(o.typical_secs) > box.x + box.wide + 6);
    if (free) placed.push(box);
    return { ...at, name: free ? name : '', left };
  });
  return (
    <figure className="time-result">
      <figcaption>Time and result <span className="muted small">Left: fast answers. Low: many mistakes. Low and left is guessing; low and right needs teaching.</span></figcaption>
      <div className="table-wrap"><svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Each student by time per question and result">
        {[0, 25, 50, 75, 100].map((n) => <g key={n}><line x1={L} x2={W - 8} y1={y(n)} y2={y(n)} /><text x={L - 8} y={y(n) + 4} textAnchor="end">{n}%</text></g>)}
        {[[5, '5 s'], [15, '15 s'], [30, '30 s'], [60, '1 min'], [120, '2 min'], [300, '5 min']].map(([n, t]) => <text key={n} x={x(n)} y={H - 10} textAnchor="middle">{t}</text>)}
        <line className="limit" x1={x(15)} x2={x(15)} y1={12} y2={H - B} />
        {dots.map(({ s, x: cx, y: cy, name, left }) => (
          <Link key={s.id} to={linkOf(s)} aria-label={`${s.name}: ${shortSecs(s.typical_secs)} for a question, ${pct(s)}%`}>
            <title>{`${s.name}: ${shortSecs(s.typical_secs)} for a question, ${pct(s)}% of the marks, ${s.answered} answers`}</title>
            <circle className="hit" cx={cx} cy={cy} r="14" /><circle className="dot" cx={cx} cy={cy} r="5.5" />
            {name && <text className="name" x={left ? cx - 10 : cx + 10} y={cy + 4} textAnchor={left ? 'end' : 'start'}>{name}</text>}
          </Link>))}
      </svg></div>
    </figure>
  );
}

// The pages of the class's book on a topic. Written once, and then every student who is weak in the topic sees them.
function BookPages({ subject, t, onSaved, small }) {
  const edit = async () => {
    const pages = await askText(`Where is “${t.name}” in the book? Students who are weak in this topic see it in their plan. Leave it empty to take it away.`, { hint: 'For example: Coursebook, pages 112 to 118', value: t.book || '', optional: true });
    if (pages === null) return;
    try { await api('/teacher/statistics/book', { method: 'PUT', body: { subject, chapter: t.chapter, pages } }); await onSaved(); } catch (e) { await tell(e.message); }
  };
  return <button type="button" className={small ? 'link small' : 'btn sm'} onClick={edit}>{t.book ? <>{t.book} <span className="muted">(change)</span></> : 'Add book pages'}</button>;
}

// The percentage of every student in every topic.
function EveryTopic({ topics, students, linkOf, book }) {
  return (
    <div className="table-wrap"><table className="topic-table">
      <thead><tr><th scope="col">Topic</th><th scope="col">Class</th>{students.map((s) => <th key={s.id} scope="col" className="who"><Link to={linkOf(s)}>{s.name}</Link></th>)}</tr></thead>
      <tbody>{topics.map((t) => (
        <tr key={t.key}>
          <th scope="row">{t.name}<small className="muted">{t.paper_label}</small>{book(t)}</th>
          <td><b>{percent(t)}</b></td>
          {students.map((s) => { const x = s.topics[t.key]; return <td key={s.id} className={tone(pct(x))} title={x ? `${s.name}: ${x.earned} of ${x.available} marks, ${plural(x.answered, 'question')}` : `${s.name}: no answers`}>{percent(x)}</td>; })}
        </tr>))}</tbody>
    </table></div>
  );
}

const VIEWS = [['', 'Students'], ['topics', 'Topics'], ['questions', 'Questions']];

// One class in one subject. Three pages: the students and who needs help, the topics, and the questions.
export function ClassStatistics() {
  const [params, setParams] = useSearchParams();
  const view = params.get('view') || '';
  const address = new URLSearchParams(params); address.delete('view');
  const { data, error, reload } = useData(`/teacher/statistics/class?${address}`);
  const linkOf = (s) => `${STATISTICS}/student/${s.id}?${address}`;
  if (!data) return <div className="board"><StatisticsBar /><section className="panel stack"><Waiting error={error} /></section></div>;
  const all = sum(data.students);
  const people = data.students.map((s) => ({ ...s, points: studentPoints(s, data.topics, all) }));
  const serious = (s) => s.points.work.filter((w) => w.serious);
  const help = people.filter((s) => s.points.needsHelp && s.answered).sort((a, b) => serious(b).length - serious(a).length || (pct(a) ?? 101) - (pct(b) ?? 101));
  const silent = people.filter((s) => !s.answered);
  const well = people.filter((s) => s.points.well && !s.points.fast).sort((a, b) => pct(b) - pct(a));
  const late = people.filter((s) => s.homework.overdue);
  const set = people.reduce((t, s) => t + s.homework.set, 0);
  const done = people.reduce((t, s) => t + s.homework.finished, 0);
  const lost = people.reduce((t, s) => t + s.lost, 0);
  const fixed = people.reduce((t, s) => t + s.fixed, 0);
  const judged = data.topics.filter((t) => t.answered >= 5);
  const weak = judged.filter((t) => pct(t) < 60).sort((a, b) => pct(a) - pct(b)).slice(0, 5);
  const strong = judged.filter((t) => pct(t) >= 75).sort((a, b) => pct(b) - pct(a)).slice(0, 5);
  const names = (ids) => ids.map((id) => people.find((s) => s.id === id)?.name).filter(Boolean).join(', ');
  const links = (list, more) => list.map((s, i) => <span key={s.id}>{i > 0 && ', '}<Link to={linkOf(s)}>{s.name}</Link>{more?.(s)}</span>);
  const book = (t) => <BookPages small subject={data.subject_id} t={t} onSaved={reload} />;
  const open = (v) => { const next = new URLSearchParams(address); if (v) next.set('view', v); setParams(next); };
  return (
    <div className="board">
      <StatisticsBar />
      <section className="panel stack">
        <Crumbs here={`${data.class_name || 'No class'} · ${data.subject_name}`} />
        <ul className="plain class-totals">
          <Number_ value={percent(all)} label="average result" />
          <Number_ value={`${people.filter((s) => s.week.answered).length} of ${people.length}`} label="practised in the last 7 days" />
          <Number_ value={lost ? `${Math.round((fixed / lost) * 100)}%` : '—'} label="of the mistakes put right later" />
          <Number_ value={set ? `${Math.round((done / set) * 100)}%` : '—'} label="of the homework finished" />
        </ul>
        {all.answered > 0 && <div className="chips" role="group" aria-label="Show">{VIEWS.map(([v, name]) => <button key={v} type="button" className={`btn chip${view === v ? ' on' : ''}`} aria-pressed={view === v} onClick={() => open(v)}>{name}</button>)}</div>}
      </section>
      {(!view || !all.answered) && (
        <>
          <section className="panel stack">
            <h2>Who needs you</h2>
            {help.length === 0 ? <p className="muted">{all.answered ? 'Nobody at the moment.' : 'Nobody has answered a question of this subject yet.'}</p> : (
              <ul className="plain help-list">{help.slice(0, 6).map((s) => {
                const first = serious(s).find((w) => w.fast) || serious(s)[0];
                return <li key={s.id}><Link to={linkOf(s)}><b>{s.name}</b></Link><p>{first.text}.{first.todo && <span className="muted"> {first.todo}</span>}</p></li>;
              })}</ul>
            )}
            {help.length > 6 && <p className="muted small">And {help.length - 6} more: they are at the top of the table below.</p>}
            {silent.length > 0 && all.answered > 0 && <p><b>Not started:</b> {links(silent)}</p>}
            {late.length > 0 && <p><b>Homework not finished in time:</b> {links(late, (s) => s.homework.overdue > 1 && ` (${s.homework.overdue})`)}</p>}
            {well.length > 0 && <p><b>Going very well:</b> {links(well, (s) => ` (${percent(s)})`)}</p>}
          </section>
          {all.answered > 0 && <section className="panel stack"><TimeAndResult list={people} linkOf={linkOf} /></section>}
          <section className="panel stack">
            <h2>Every student</h2>
            <p className="muted small">Press a name for everything about that student. Only first tries count, never a mark that students gave themselves. A mistake is put right when the same question is right on a later day.</p>
            <Students list={people} linkOf={linkOf} />
          </section>
          {all.answered > 0 && <section className="panel stack"><h2>Work in the last 14 days</h2><Days days={data.days} /></section>}
        </>
      )}
      {view === 'topics' && all.answered > 0 && (
        <>
          <section className="panel stack">
            <h2>Topics to teach again</h2>
            {weak.length === 0 ? <p className="muted">{judged.length ? 'No weak topic: the class has 60% or more everywhere.' : 'Not enough answers yet. A topic is listed after 5 answers.'}</p> : (
              <ul className="plain weak-topics">{weak.map((t) => {
                const low = people.filter((s) => s.topics[t.key] && pct(s.topics[t.key]) < 60);
                return (
                  <li key={t.key}>
                    <div><Meter {...t} label={t.name} /><small className="muted">{t.paper_label} · {low.map((s) => `${s.name} ${percent(s.topics[t.key])}`).join(', ')}</small></div>
                    <Link className="btn sm" to={homeworkLink([t], people.map((s) => s.id))}>Set homework<span className="visually-hidden"> on {t.name}</span></Link>
                  </li>);
              })}</ul>
            )}
            {strong.length > 0 && <p><b>Strong topics:</b> {strong.map((t) => `${t.name} (${percent(t)})`).join(', ')}</p>}
          </section>
          <section className="panel stack">
            <h2>Every topic</h2>
            <p className="muted small">The share of marks each student got. — means no answers yet. Add the pages of your book once: every student who is weak in that topic sees them.</p>
            <EveryTopic topics={data.topics} students={people.filter((s) => s.answered)} linkOf={linkOf} book={book} />
          </section>
        </>
      )}
      {view === 'questions' && all.answered > 0 && (
        <>
          <section className="panel stack">
            <h2>Questions most students got wrong</h2>
            {data.hard.length === 0 ? <p className="muted">No question has been lost by two or more students yet.</p> : (
              <ul className="plain hard-list">{data.hard.map((q) => (
                <li key={q.id}><Link to={`/question/${q.id}`}><b>{q.subtopic}</b> · {q.exam_label || q.paper_label} · Q{q.label}</Link><p>{q.preview.replaceAll('**', '')}</p><small className="muted">{q.wrong.length} of {plural(q.answered, 'student')} lost marks: {names(q.wrong)}</small></li>))}</ul>
            )}
          </section>
          <section className="panel stack"><h2>By kind of question</h2><Kinds kinds={data.kinds} /></section>
        </>
      )}
    </div>
  );
}

function Points({ s, points, topics }) {
  return (
    <div className="grid two">
      <section className="panel stack">
        <h2>Good points</h2>
        {points.good.length === 0 ? <p className="muted">{points.enough ? 'Nothing stands out yet.' : 'Not enough answers yet.'}</p> : <ul className="points good">{points.good.map((g) => <li key={g}>{g}</li>)}</ul>}
      </section>
      <section className="panel stack">
        <h2>Points to work on</h2>
        {points.work.length === 0 ? <p className="muted">{points.enough ? 'Nothing at the moment.' : 'Not enough answers yet.'}</p> : (
          <ul className="points work">{points.work.map((w) => (
            <li key={w.text}>{w.text}{w.todo && <small className="muted">{w.todo}</small>}
              {w.topics && <Link className="small do" to={homeworkLink(w.topics, [s.id])}>Set homework on {topics.filter((t) => w.topics.some((x) => x.key === t.key && x.paper === w.topics[0].paper)).length > 1 ? 'these topics' : w.topics[0].name}</Link>}</li>))}</ul>
        )}
      </section>
    </div>
  );
}

// One student. Opened from a class, it shows that subject; opened from elsewhere, only the assignments.
export function StudentStatistics() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { search, links } = useClassCrumb();
  const subject = params.get('subject');
  const { data, error, reload } = useData(`/teacher/statistics/students/${id}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`);
  const group = useData(subject ? `/teacher/statistics/class?${params}` : '/teacher/statistics');
  const s = subject && group.data?.students.find((x) => x.id === Number(id));
  if (!data || (subject && !group.data && !group.error)) return <div className="board"><StatisticsBar /><section className="panel stack"><Crumbs links={links} here="…" /><Waiting error={error} /></section></div>;
  const all = s && sum(group.data.students);
  const points = s && studentPoints(s, group.data.topics, all);
  const ranked = s && group.data.students.filter((x) => x.answered >= 10);
  const place = s && s.answered >= 10 && ranked.length > 1 && 1 + ranked.filter((x) => pct(x) > pct(s)).length;
  const topics = s ? group.data.topics.filter((t) => s.topics[t.key]) : [];
  return (
    <div className="board">
      <StatisticsBar />
      <section className="panel stack">
        <Crumbs links={links} here={data.student.name} />
        <div className="row spread"><h2>{data.student.name}{s && <span className="muted small"> {group.data.subject_name}</span>} {s && <State of={points.state} />}</h2><Link className="btn sm" to={`/teacher/student/${id}`}>All subjects and answers</Link></div>
        {s && (
          <ul className="plain class-totals">
            <Number_ value={percent(s)} label={`average · class ${percent(all)}`} />
            {place && <Number_ value={`${place} of ${ranked.length}`} label="place in the class" />}
            <Number_ value={s.answered} label={`answers · ${s.correct} with full marks`} />
            <Number_ value={shortSecs(s.typical_secs)} label="for a question" />
            <Number_ value={s.lost ? `${s.fixed} of ${s.lost}` : '—'} label="mistakes put right later" />
            <Number_ value={s.homework.set ? `${s.homework.finished} of ${s.homework.set}` : '—'} label="homework finished" />
            <Number_ value={`${s.active_days} of 14`} label="days active" />
            <Number_ value={ago(s.last_answer_at)} label="last answer" />
          </ul>
        )}
        {s && s.answered > 0 && !points.enough && <p className="muted">Only {plural(s.answered, 'answer')} so far. These numbers can still change a lot.</p>}
      </section>
      {s && <Points s={s} points={points} topics={topics} />}
      {data.next?.steps.length > 0 && (
        <section className="panel stack">
          <h2>What to revise next</h2>
          <p className="muted small">The student sees the same list on “My progress”, with links to the notes, flashcards and the questions to do again.</p>
          <NextSteps steps={data.next.steps} subjects={false} teacher={(t) => (
            <div className="row">
              <Link className="btn sm" to={homeworkLink([t], [Number(id)])}>Set homework<span className="visually-hidden"> on {t.name}</span></Link>
              <BookPages subject={t.subject_id} t={t} onSaved={reload} />
            </div>)} />
        </section>
      )}
      {data.next && s?.answered > 0 && <section className="panel stack"><h2>Time for each question</h2><Pace pace={data.next.pace} mine={false} /></section>}
      {topics.length > 0 && (
        <section className="panel stack">
          <h2>By topic</h2>
          <div className="table-wrap"><table className="sk-results">
            <thead><tr><th scope="col">Topic</th><th scope="col">Marks</th><th scope="col" className="num">Class</th><th scope="col" className="num wide-only">Answers</th></tr></thead>
            <tbody>{topics.map((t) => (
              <tr key={t.key}><th scope="row">{t.name}<small className="muted">{t.paper_label}</small></th><td className="score-cell"><Meter {...s.topics[t.key]} /></td><td className="num">{percent(t)}</td><td className="num wide-only">{s.topics[t.key].answered}</td></tr>))}</tbody>
          </table></div>
        </section>
      )}
      {s && s.answered > 0 && <section className="panel stack"><h2>By kind of question</h2><Kinds kinds={s.kinds} all={group.data.kinds} /></section>}
      {data.wrong?.length > 0 && (
        <section className="panel stack">
          <h2>Still wrong</h2>
          <p className="muted small">Mistakes this student has not put right on a later day, the newest first. Press one to see the answer.</p>
          <ul className="plain">{data.wrong.map((q) => (
            <li key={q.id}><details className="answer-row">
              <summary><span className="grow"><b>{q.subtopic}</b><span className="muted small"> · {q.exam_label || q.paper_label} · Q{q.label} · {day(q.created_at)}</span></span><ScoreBadge awarded={q.awarded} marks={q.marks} /></summary>
              <p>{q.preview.replaceAll('**', '')}</p>
              {q.answer?.trim() ? <AnswerText answer={q.answer} /> : <p className="muted">No answer written.</p>}
              {q.ai_feedback && <p className="ai-note"><b>AI feedback</b>{q.ai_feedback}</p>}
              <Link className="small" to={`/question/${q.id}`}>Open the question</Link>
            </details></li>))}</ul>
        </section>
      )}
      <section className="panel stack">
        <h2>Assignments</h2>
        <AssignmentScores student={data.student} list={data.assignments} search={search} reload={reload} />
      </section>
    </div>
  );
}
