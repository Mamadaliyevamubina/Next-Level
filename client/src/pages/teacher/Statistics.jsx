import { AnswerText } from '../../components/DrawingBoard.jsx';
import { useEffect, useState } from 'react';
import { Link, useOutletContext, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { day } from '../../lib/catalog.js';
import Icon from '../../components/Icon.jsx';
import Meter from '../../components/Meter.jsx';
import PageBar from '../../components/PageBar.jsx';
import ReopenButton from '../../components/ReopenButton.jsx';
import { QuestionText } from '../../components/QuestionParts.jsx';
import { CODE_TYPES } from '../study/Question.jsx';

export const STATISTICS = '/teacher/statistics';
const classLink = (c) => `${STATISTICS}/class?name=${encodeURIComponent(c.class_name)}&subject=${c.subject_id}`;
// The squares of one student's assignment.
export const squaresLink = (studentId, a) => `${STATISTICS}/student/${studentId}/${a.kind === 'mock' ? 'mock' : 'quiz'}/${a.id}`;

export function StatisticsBar({ on = 'classes' }) {
  const badges = useOutletContext();
  return (
    <PageBar title="Statistics" label="Statistics" tabs={[
      { to: STATISTICS, label: 'Classes', on: on === 'classes' },
      { to: '/teacher/feedback', label: 'AI feedback', on: on === 'feedback', badge: badges?.feedback },
    ]} />
  );
}

function useData(path) {
  const [state, setState] = useState({});
  const reload = () => api(path).then((data) => setState({ data })).catch((e) => setState({ error: e.message }));
  useEffect(() => {
    let live = true;
    setState({});
    api(path).then((data) => live && setState({ data })).catch((e) => live && setState({ error: e.message }));
    return () => { live = false; };
  }, [path]);
  return { ...state, reload };
}
const Waiting = ({ error }) => (error ? <p className="error">{error}</p> : <p className="muted">Loading…</p>);
const Crumbs = ({ links = [], here }) => (
  <nav className="crumbs small" aria-label="Where you are">
    {[['Classes', STATISTICS], ...links].map(([name, to]) => <span key={to}><Link to={to}>{name}</Link> <span aria-hidden="true">›</span> </span>)}<span>{here}</span>
  </nav>
);

// The same three numbers for a class and for a student.
function Scores({ rows, first, nameOf, linkOf }) {
  return (
    <div className="table-wrap"><table className="sk-results">
      <thead><tr><th scope="col">{first}</th><th scope="col">Average</th><th scope="col" className="num">Correct</th><th scope="col" className="num">Answered</th></tr></thead>
      <tbody>
        {rows.map((r) => (
          <tr key={linkOf(r)} className="row-link">
            <th scope="row"><Link to={linkOf(r)}>{nameOf(r)}</Link>{r.students !== undefined && <small className="muted">{r.students} student{r.students === 1 ? '' : 's'}</small>}</th>
            <td className="score-cell"><Meter earned={r.earned} available={r.available} /></td>
            <td className="num">{r.correct}</td>
            <td className="num">{r.answered}</td>
          </tr>
        ))}
      </tbody>
    </table></div>
  );
}

export default function Statistics() {
  const { data, error } = useData('/teacher/statistics');
  return (
    <div className="board">
      <StatisticsBar />
      <section className="panel stack">
        {!data ? <Waiting error={error} /> : data.classes.length === 0 ? <p className="muted">No students in your classes yet.</p> : (
          <>
            <p className="muted small">Only the first try counts. Correct means full marks for the question.</p>
            <Scores rows={data.classes} first="Class" nameOf={(c) => `${c.class_name || 'No class'} · ${c.subject_name}`} linkOf={classLink} />
          </>
        )}
      </section>
    </div>
  );
}

export function ClassStatistics() {
  const [params] = useSearchParams();
  const { data, error } = useData(`/teacher/statistics/class?${params}`);
  const sum = (k) => data.students.reduce((t, s) => t + s[k], 0);
  return (
    <div className="board">
      <StatisticsBar />
      <section className="panel stack">
        <Crumbs here={data ? `${data.class_name || 'No class'} · ${data.subject_name}` : '…'} />
        {!data ? <Waiting error={error} /> : (
          <>
            <ul className="plain class-totals">
              <li><b>{sum('available') ? `${Math.round((sum('earned') / sum('available')) * 100)}%` : '—'}</b><span className="muted">class average</span></li>
              <li><b>{sum('correct')}</b><span className="muted">questions answered correctly</span></li>
              <li><b>{data.students.length}</b><span className="muted">student{data.students.length === 1 ? '' : 's'}</span></li>
            </ul>
            <Scores rows={data.students} first="Student" nameOf={(s) => s.name} linkOf={(s) => `${STATISTICS}/student/${s.id}?${params}`} />
          </>
        )}
      </section>
    </div>
  );
}

// How far a piece of work is, in words.
function stateOf(a) {
  if (a.disqualified_at) return 'stopped by the teacher';
  if (a.submitted_at) return `handed in ${day(a.submitted_at)}`;
  return a.answered ? 'not handed in yet' : 'not started';
}

// Assignments of one student with a percentage each. Also on the student's own page. Handed-in work can be reopened right here.
export function AssignmentScores({ student, list, search = '', linked = () => true, reload }) {
  const [done, setDone] = useState('');
  const studentId = student.id;
  if (!list.length) return <p className="muted">No assignments yet.</p>;
  return (
    <>
    {done && <p className="ok-text" role="status">{done}</p>}
    <div className="table-wrap"><table className="sk-results">
      <thead><tr><th scope="col">Assignment</th><th scope="col">Score</th><th scope="col" className="num">Marks</th><th scope="col" className="num wide-only">Correct</th><th><span className="visually-hidden">Reopen</span></th></tr></thead>
      <tbody>
        {list.map((a) => (
          <tr key={a.id} className={linked(a) ? 'row-link' : ''}>
            <th scope="row">
              {linked(a) ? <Link to={`${squaresLink(studentId, a)}${search}`}>{a.title}</Link> : a.title}
              <small className="muted">{a.kind === 'mock' ? 'Mock exam' : 'Quiz'} · {stateOf(a)}{a.unmarked ? ` · ${a.unmarked} not marked yet` : ''}</small>
            </th>
            <td className="score-cell"><Meter earned={a.earned} available={a.answered > a.unmarked ? a.marks : 0} /></td>
            <td className="num">{a.earned} / {a.marks}</td>
            <td className="num wide-only">{a.correct} / {a.questions}</td>
            <td className="num">{a.can_reopen && <ReopenButton a={a} student={student} onDone={async (words) => { await reload(); setDone(words); }} />}</td>
          </tr>
        ))}
      </tbody>
    </table></div>
    </>
  );
}

// The class the teacher came from stays in the address, so the way back is right.
function useClassCrumb() {
  const [params] = useSearchParams();
  const name = params.get('name');
  const search = params.toString() && `?${params}`;
  return { search, links: params.get('subject') ? [[name || 'No class', `${STATISTICS}/class${search}`]] : [] };
}

export function StudentStatistics() {
  const { id } = useParams();
  const { search, links } = useClassCrumb();
  const { data, error, reload } = useData(`/teacher/statistics/students/${id}`);
  return (
    <div className="board">
      <StatisticsBar />
      <section className="panel stack">
        <Crumbs links={links} here={data?.student.name || '…'} />
        {!data ? <Waiting error={error} /> : (
          <>
            <div className="row spread"><h2>{data.student.name}</h2><Link className="btn sm" to={`/teacher/student/${id}`}>Activity and topics</Link></div>
            <AssignmentScores student={data.student} list={data.assignments} search={search} reload={reload} />
          </>
        )}
      </section>
    </div>
  );
}

const SQUARES = { ok: 'correct', part: 'some marks', bad: 'incorrect', none: 'no answer', wait: 'not marked yet' };
const squareOf = (q) => {
  if (!q.written) return 'none';
  if (q.got === null || q.got === undefined) return 'wait';
  return q.got >= q.marks ? 'ok' : q.got > 0 ? 'part' : 'bad';
};

// One assignment of one student: a square for each question, and the question with the student's answer under it.
export function AssignmentSquares() {
  const { id, kind, assignment } = useParams();
  const { search, links } = useClassCrumb();
  const mock = kind === 'mock';
  const { data, error, reload } = useData(`/teacher/assignments/${assignment}/students/${id}/${mock ? 'mock' : 'check'}`);
  const [done, setDone] = useState('');
  const [chosen, setChosen] = useState(null);
  useEffect(() => { setChosen(null); setDone(''); }, [assignment, id]);

  const questions = (data?.questions || []).map((q) => ({
    ...q, got: mock ? q.mark ?? q.ai_mark : q.awarded, written: mock ? Boolean(q.answer?.trim()) : Boolean(q.attempt_id),
  }));
  const q = questions.find((x) => x.id === chosen);
  const earned = questions.reduce((t, x) => t + (x.got || 0), 0);
  const marks = questions.reduce((t, x) => t + x.marks, 0);
  const used = Object.keys(SQUARES).filter((k) => questions.some((x) => squareOf(x) === k));

  return (
    <div className="board">
      <StatisticsBar />
      <section className="panel stack">
        <Crumbs links={data ? [...links, [data.student.name, `${STATISTICS}/student/${id}${search}`]] : links} here={data?.assignment.title || '…'} />
        {!data ? <Waiting error={error} /> : (
          <>
            <div className="row spread">
              <h2>{data.assignment.title}</h2>
              <div className="row">
                {data.student.submitted_at && !data.assignment.results_released_at && <ReopenButton a={data.assignment} student={data.student} onDone={async (words) => { await reload(); setDone(words); }} />}
                <Link className="btn sm" to={`/teacher/assignments/${assignment}/${mock ? 'mark' : 'check'}/${id}`}>{mock ? 'Mark this mock exam' : 'Check and change marks'}</Link>
              </div>
            </div>
            {done && <p className="ok-text" role="status">{done}</p>}
            <p><b>{marks ? Math.round((earned / marks) * 100) : 0}%</b> <span className="muted">{earned} of {marks} marks · {data.student.name}{mock && questions.some((x) => x.mark === null && x.ai_mark !== null && x.ai_mark !== undefined) ? ' · the AI suggested some of these marks' : ''}</span></p>
            <div className="squares" role="group" aria-label="Questions">
              {questions.map((x, i) => (
                <button key={x.id} type="button" className={`bare square ${squareOf(x)}`} aria-pressed={chosen === x.id} onClick={() => setChosen(chosen === x.id ? null : x.id)}
                  aria-label={`Question ${i + 1}: ${SQUARES[squareOf(x)]}, ${x.got || 0} of ${x.marks} marks`}>
                  <b>{i + 1}</b><small>{squareOf(x) === 'none' || squareOf(x) === 'wait' ? '–' : `${x.got}/${x.marks}`}</small>
                </button>
              ))}
            </div>
            <p className="squares-key muted small">{used.map((k) => <span key={k}><i className={`square ${k}`} aria-hidden="true" /> {SQUARES[k]}</span>)}</p>
            {!q && <p className="muted">Choose a square to see the question and the answer.</p>}
          </>
        )}
      </section>
      {q && (
        <section className="stack" aria-label={`Question ${questions.indexOf(q) + 1}`}>
          <QuestionText q={q} />
          <div className="card">
            <div className="row spread"><h3>{data.student.name}’s answer</h3><span className="muted small">{q.exam_label} · Q{q.label}</span></div>
            {q.answer?.trim() ? <AnswerText answer={q.answer} mono={CODE_TYPES.has(q.answer_type)} /> : <p className="muted">{q.written ? 'No answer written.' : 'The student has not answered this question.'}</p>}
            {q.ai_feedback && <p className="ai-note"><b>AI feedback</b>{q.ai_feedback}</p>}
            {(q.teacher_comment || q.comment) && <p className="ai-note"><b>Your comment</b>{q.teacher_comment || q.comment}</p>}
            {q.final_answer && <details><summary>Model answer</summary><pre className="past">{q.final_answer}</pre></details>}
          </div>
          <div className="row">
            {[[-1, 'Previous question'], [1, 'Next question']].map(([step, name]) => {
              const to = questions[questions.indexOf(q) + step];
              return to && <button key={name} type="button" className="btn" onClick={() => setChosen(to.id)}>{name}{step > 0 && <> <Icon name="arrow" size={16} /></>}</button>;
            })}
          </div>
        </section>
      )}
    </div>
  );
}
