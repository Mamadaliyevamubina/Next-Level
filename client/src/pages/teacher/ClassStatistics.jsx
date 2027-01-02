import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { AnswerText } from '../../components/DrawingBoard.jsx';
import Meter, { ScoreBadge } from '../../components/Meter.jsx';
import { day } from '../../lib/catalog.js';
import { KINDS, ago, change, pct, studentPoints, sum } from '../../lib/studentPoints.js';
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

const COLUMNS = [
  ['name', 'Student', (s) => s.name.toLowerCase(), 1],
  ['average', 'Average', (s) => pct(s) ?? -1, -1],
  ['change', 'Change', (s) => change(s) ?? -999, -1, 'num wide-only'],
  ['homework', 'Homework', (s) => (s.homework.set ? s.homework.finished / s.homework.set : -1), -1, 'num'],
  ['answered', 'Answers', (s) => s.answered, -1, 'num wide-only'],
  ['days', 'Active days', (s) => s.active_days, -1, 'num wide-only'],
  ['last', 'Last answer', (s) => (s.last_answer_at ? new Date(s.last_answer_at).getTime() : 0), -1, 'num'],
];

function Students({ list, linkOf }) {
  const [by, setBy] = useState(['name', 1]);
  const [, , value] = COLUMNS.find(([k]) => k === by[0]);
  const rows = [...list].sort((a, b) => { const x = value(a); const y = value(b); return (x < y ? -1 : x > y ? 1 : 0) * by[1]; });
  return (
    <div className="table-wrap"><table className="sk-results sortable">
      <thead><tr>{COLUMNS.map(([k, name, , start, cls]) => (
        <th key={k} scope="col" className={cls} aria-sort={by[0] === k ? (by[1] > 0 ? 'ascending' : 'descending') : undefined}>
          <button type="button" className="bare" onClick={() => setBy([k, by[0] === k ? -by[1] : start])}>{name}{by[0] === k && <span aria-hidden="true"> {by[1] > 0 ? '↑' : '↓'}</span>}</button>
        </th>))}</tr></thead>
      <tbody>{rows.map((s) => (
        <tr key={s.id} className="row-link">
          <th scope="row"><Link to={linkOf(s)}>{s.name}</Link></th>
          <td className="score-cell"><Meter earned={s.earned} available={s.available} /></td>
          <td className="num wide-only"><Change s={s} /></td>
          <td className="num">{s.homework.set ? `${s.homework.finished} of ${s.homework.set}` : '—'}</td>
          <td className="num wide-only">{s.answered}</td>
          <td className="num wide-only">{s.active_days}</td>
          <td className="num">{ago(s.last_answer_at)}</td>
        </tr>))}</tbody>
    </table></div>
  );
}

// The percentage of every student in every topic.
function EveryTopic({ topics, students, linkOf }) {
  return (
    <div className="table-wrap"><table className="topic-table">
      <thead><tr><th scope="col">Topic</th><th scope="col">Class</th>{students.map((s) => <th key={s.id} scope="col" className="who"><Link to={linkOf(s)}>{s.name}</Link></th>)}</tr></thead>
      <tbody>{topics.map((t) => (
        <tr key={t.key}>
          <th scope="row">{t.name}<small className="muted">{t.paper_label}</small></th>
          <td><b>{percent(t)}</b></td>
          {students.map((s) => { const x = s.topics[t.key]; return <td key={s.id} className={tone(pct(x))} title={x ? `${s.name}: ${x.earned} of ${x.available} marks, ${plural(x.answered, 'question')}` : `${s.name}: no answers`}>{percent(x)}</td>; })}
        </tr>))}</tbody>
    </table></div>
  );
}

// One class in one subject: first who needs help and what to teach again, then every detail.
export function ClassStatistics() {
  const [params] = useSearchParams();
  const { data, error } = useData(`/teacher/statistics/class?${params}`);
  const linkOf = (s) => `${STATISTICS}/student/${s.id}?${params}`;
  let body = <Waiting error={error} />;
  if (data) {
    const all = sum(data.students);
    const people = data.students.map((s) => ({ ...s, points: studentPoints(s, data.topics, all) }));
    const help = people.filter((s) => s.points.needsHelp).sort((a, b) => b.points.work.filter((w) => w.serious).length - a.points.work.filter((w) => w.serious).length || (pct(a) ?? 101) - (pct(b) ?? 101));
    const well = people.filter((s) => s.points.well).sort((a, b) => pct(b) - pct(a));
    const set = people.reduce((t, s) => t + s.homework.set, 0);
    const done = people.reduce((t, s) => t + s.homework.finished, 0);
    const judged = data.topics.filter((t) => t.answered >= 5);
    const weak = judged.filter((t) => pct(t) < 60).sort((a, b) => pct(a) - pct(b)).slice(0, 5);
    const strong = judged.filter((t) => pct(t) >= 75).sort((a, b) => pct(b) - pct(a)).slice(0, 5);
    const late = people.filter((s) => s.homework.overdue);
    const names = (ids) => ids.map((id) => people.find((s) => s.id === id)?.name).filter(Boolean).join(', ');
    body = (
      <>
        <section className="panel stack">
          <Crumbs here={`${data.class_name || 'No class'} · ${data.subject_name}`} />
          <ul className="plain class-totals">
            <Number_ value={percent(all)} label="class average" />
            <Number_ value={`${people.filter((s) => s.week.answered).length} of ${people.length}`} label="practised in the last 7 days" />
            <Number_ value={set ? `${Math.round((done / set) * 100)}%` : '—'} label="of the homework finished" />
            <Number_ value={all.answered} label="questions answered" />
          </ul>
        </section>
        <section className="panel stack">
          <h2>Who needs your help <span className="muted small">{help.length} of {people.length}</span></h2>
          {help.length === 0 ? <p className="muted">Nobody at the moment.</p> : (
            <ul className="plain help-list">{help.map((s) => (
              <li key={s.id}><Link to={linkOf(s)}><b>{s.name}</b></Link><ul>{s.points.work.filter((w) => w.serious).map((w) => <li key={w.text}>{w.text}</li>)}</ul></li>))}</ul>
          )}
          {late.length > 0 && <p><b>Homework not finished in time ({late.length} of {people.length}):</b> {late.map((s, i) => <span key={s.id}>{i > 0 && ', '}<Link to={linkOf(s)}>{s.name}</Link>{s.homework.overdue > 1 && ` (${s.homework.overdue})`}</span>)}</p>}
          {well.length > 0 && <p><b>Doing very well:</b> {well.map((s, i) => <span key={s.id}>{i > 0 && ', '}<Link to={linkOf(s)}>{s.name}</Link> ({percent(s)})</span>)}</p>}
        </section>
        {all.answered > 0 && (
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
        )}
        <section className="panel stack">
          <h2>Every student</h2>
          <p className="muted small">Press a name for the good and bad points. Press a heading to sort. Change compares the last 7 days with the three weeks before. Active days are out of the last 14.</p>
          <Students list={people} linkOf={linkOf} />
        </section>
        {all.answered > 0 && (
          <>
            <section className="panel stack">
              <h2>Questions most students got wrong</h2>
              {data.hard.length === 0 ? <p className="muted">No question has been lost by two or more students yet.</p> : (
                <ul className="plain hard-list">{data.hard.map((q) => (
                  <li key={q.id}><Link to={`/question/${q.id}`}><b>{q.subtopic}</b> · {q.exam_label || q.paper_label} · Q{q.label}</Link><p>{q.preview.replaceAll('**', '')}</p><small className="muted">{q.wrong.length} of {plural(q.answered, 'student')} lost marks: {names(q.wrong)}</small></li>))}</ul>
              )}
            </section>
            <div className="grid two">
              <section className="panel stack"><h2>By kind of question</h2><Kinds kinds={data.kinds} /></section>
              <section className="panel stack"><h2>Work in the last 14 days</h2><Days days={data.days} /></section>
            </div>
            <section className="panel stack">
              <h2>Every topic</h2>
              <p className="muted small">The share of marks each student got. — means no answers yet.</p>
              <EveryTopic topics={data.topics} students={people} linkOf={linkOf} />
            </section>
          </>
        )}
      </>
    );
  }
  return <div className="board"><StatisticsBar />{data ? body : <section className="panel stack">{body}</section>}</div>;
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
        <div className="row spread"><h2>{data.student.name}{s && <span className="muted small"> {group.data.subject_name}</span>}</h2><Link className="btn sm" to={`/teacher/student/${id}`}>All subjects and answers</Link></div>
        {s && (
          <ul className="plain class-totals">
            <Number_ value={percent(s)} label={`average · class ${percent(all)}`} />
            {place && <Number_ value={`${place} of ${ranked.length}`} label="place in the class" />}
            <Number_ value={s.answered} label={`answers · ${s.correct} with full marks`} />
            <Number_ value={s.homework.set ? `${s.homework.finished} of ${s.homework.set}` : '—'} label="homework finished" />
            <Number_ value={`${s.active_days} of 14`} label="days active" />
            <Number_ value={ago(s.last_answer_at)} label="last answer" />
          </ul>
        )}
        {s && s.answered > 0 && !points.enough && <p className="muted">Only {plural(s.answered, 'answer')} so far. These numbers can still change a lot.</p>}
      </section>
      {s && <Points s={s} points={points} topics={topics} />}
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
          <p className="muted small">Questions this student has never got full marks for, the newest first. Press one to see the answer.</p>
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
