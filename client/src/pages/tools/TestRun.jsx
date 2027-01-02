import DrawAnswer, { AnswerText, canDraw } from '../../components/DrawingBoard.jsx';
import { answerBody } from '../../lib/drawing.js';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../../lib/auth.jsx';
import { listTests, loadTest, mainNumber, markOf, recordAnswers, resultOf, saveTest } from '../../lib/tests.js';
import { api } from '../../lib/api.js';
import AskWhy from '../../components/AskWhy.jsx';
import AiNotes, { WhyChoice } from '../../components/AiNotes.jsx';
import Choice, { isChoice } from '../../components/Choice.jsx';
import NumericAnswer, { NumberResult, boxesOf } from '../../components/NumericAnswer.jsx';
import Icon from '../../components/Icon.jsx';
import { CalculatorButton } from '../../components/Calculator.jsx';
import { MarkControl, MarksHint, setsOwnMark } from '../../components/Marks.jsx';
import { QuestionText, Scheme } from '../../components/QuestionParts.jsx';
import { CODE_TYPES } from '../study/Question.jsx';
import { askYes } from '../../components/Ask.jsx';

const two = (n) => String(n).padStart(2, '0');
const clock = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${s >= 3600 ? `${Math.floor(s / 3600)}:` : ''}${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`; };

export default function TestRun() {
  const { id } = useParams();
  const { user } = useAuth();
  const [test, setTest] = useState(() => listTests(user?.id).find((t) => t.id === id) || null);
  const [questions, setQuestions] = useState(null);
  const [error, setError] = useState('');
  const latest = useRef(test);

  useEffect(() => {
    if (!latest.current) return;
    loadTest(latest.current).then(setQuestions).catch((e) => setError(e.message));
  }, []);

  // Every change is saved at once, so closing the page loses nothing.
  const change = useCallback((next) => {
    const merged = { ...latest.current, ...(typeof next === 'function' ? next(latest.current) : next) };
    if (merged.ended && questions) {
      const { got, total, unmarked } = resultOf(merged, questions);
      merged.result = { got, total, unmarked };
    }
    latest.current = merged;
    setTest(merged);
    if (!saveTest(user?.id, merged)) setError('This browser could not save your answers. Keep this page open until you finish.');
  }, [questions, user]);

  if (!test) return <div className="panel"><p>This test is not in this browser.</p><Link to="/tools" className="btn">Practice tools</Link></div>;
  if (error && !questions) return <p className="error">{error}</p>;
  if (!questions) return <p className="muted">Loading the questions…</p>;
  if (!questions.length) return <div className="panel"><p>These questions are no longer on the site.</p><Link to="/tools" className="btn">Practice tools</Link></div>;
  return (
    <div className="board tools">
      {error && <p className="error" role="alert">{error}</p>}
      {test.ended ? <Result test={test} questions={questions} change={change} user={user} /> : <Running test={test} questions={questions} change={change} user={user} />}
    </div>
  );
}

function Running({ test, questions, change, user }) {
  const [at, setAt] = useState(() => Math.max(0, questions.findIndex((q) => !test.answers[q.id])));
  const [now, setNow] = useState(Date.now());
  const end = test.minutes ? test.started + test.minutes * 60000 : null;
  const left = end ? end - now : null;
  const ending = useRef(false);

  const finish = useCallback(() => {
    if (ending.current) return;
    ending.current = true;
    change({ ended: end ? Math.min(Date.now(), end) : Date.now() });
    // In practice mode each answer was recorded as it was shown.
    if (test.exam) recordAnswers(user, test, questions);
    window.scrollTo(0, 0);
  }, [change, end, questions, test, user]);

  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  useEffect(() => { if (left !== null && left <= 0) finish(); }, [left, finish]);

  const q = questions[at];
  const answered = questions.filter((x) => test.answers[x.id]?.trim()).length;
  const answer = test.answers[q.id] || '';
  const seen = !test.exam && test.shown?.includes(q.id); // practice mode: the answer to this question is showing
  const group = test.choose.find((g) => g.includes(mainNumber(q)));
  const setAnswer = (text) => change({ answers: { ...test.answers, [q.id]: text } });
  const show = (text = answer) => {
    const next = { answers: { ...test.answers, [q.id]: text }, shown: [...(test.shown || []), q.id] };
    change(next);
    if (isChoice(q)) recordAnswers(user, { ...test, ...next }, [q]);
  };
  const move = (n) => { setAt(n); window.scrollTo(0, 0); };
  const ask = async () => {
    const blank = questions.length - answered;
    if (!blank || (await askYes(`${blank} ${blank === 1 ? 'question has' : 'questions have'} no answer. Finish anyway?`))) finish();
  };

  return (
    <>
      <div className={`exam-bar ${left === null ? '' : left <= 60000 ? 'bad' : left <= 300000 ? 'warn' : ''}`} role="timer" aria-live="off">
        <span className="exam-title">{test.title}</span>
        {left !== null && <span className="exam-clock"><Icon name="clock" size={18} /> <b>{clock(left)}</b> left</span>}
        <span className="exam-done">{answered} / {questions.length} answered</span>
        <button type="button" className="btn primary sm" onClick={ask}>Finish</button>
      </div>
      <nav className="qstrip" aria-label="Questions">
        {questions.map((x, n) => {
          const shown = !test.exam && test.shown?.includes(x.id) ? markOf(test, x) : null;
          const tone = shown === null ? (test.answers[x.id]?.trim() ? 'answered' : '') : shown >= x.marks ? 'full' : shown > 0 ? 'part' : 'none';
          return <button key={x.id} type="button" className={`qpill ${tone}${n === at ? ' current' : ''}`} aria-current={n === at ? 'true' : undefined} aria-label={`Question ${n + 1}${test.answers[x.id]?.trim() ? ', answered' : ''}`} onClick={() => move(n)}>{n + 1}</button>;
        })}
      </nav>
      <article className="panel stack" key={q.id}>
        <header className="row spread">
          <h1 className="q-title">{test.kind === 'mock' ? `Question ${q.q}` : `Question ${at + 1} of ${questions.length}`}</h1>
          <div className="q-tools"><CalculatorButton label={q.exam_label} /><span className="muted small">{q.exam_label} · Q{q.q} · {q.marks} {q.marks === 1 ? 'mark' : 'marks'}</span></div>
        </header>
        {group && <p className="notice">Answer only one of questions {group.join(', ').replace(/, (\d+)$/, ' and $1')}. If you answer more, your best one counts.</p>}
        <QuestionText q={q} buttons />
        {isChoice(q) ? (
          <Choice q={q} value={answer} disabled={seen} right={seen ? q.final_answer.trim() : undefined}
            onChange={(l) => (test.exam ? setAnswer(answer === l ? '' : l) : show(l))} />
        ) : boxesOf(q) ? <NumericAnswer boxes={boxesOf(q)} value={answer} onChange={setAnswer} disabled={seen} prompt={q.prompt} /> : canDraw(q) ? <DrawAnswer q={q} value={answer} onChange={setAnswer} disabled={seen} rows={Math.min(14, 3 + q.marks)} /> : (
          <label className="answer">
            <MarksHint marks={q.marks} type={q.answer_type} prompt={q.prompt} />
            <span className="muted small">Your answer</span>
            <textarea className={CODE_TYPES.has(q.answer_type) ? 'mono' : ''} rows={Math.min(14, 3 + q.marks)} value={answer} readOnly={seen} onChange={(e) => setAnswer(e.target.value)} />
          </label>
        )}
        {seen && isChoice(q) && <p role="status"><b>{markOf(test, q) > 0 ? 'Correct.' : `Not correct. The answer is ${q.final_answer.trim()}.`}</b></p>}
        {seen && isChoice(q) && <Why q={q} answer={answer} user={user} />}
        {!test.exam && !seen && !isChoice(q) && <div className="row"><button type="button" className="btn" disabled={!answer.trim()} onClick={() => show()}>Submit</button></div>}
        {seen && !isChoice(q) && <SelfMark test={test} q={q} change={change} user={user} auto />}
        <footer className="row spread">
          <button type="button" className="btn" onClick={() => move(at - 1)} disabled={at === 0}>Previous</button>
          {at < questions.length - 1 ? <button type="button" className="btn primary" onClick={() => move(at + 1)}>Next</button> : <button type="button" className="btn primary" onClick={ask}>Finish</button>}
        </footer>
      </article>
    </>
  );
}

// The explanations of the chosen letter and of the right one. They need an account.
function Why({ q, answer, user }) {
  if (!user) return null;
  return <><WhyChoice id={q.id} letter={answer} right={q.final_answer.trim()} />{answer && <AskWhy id={q.id} wrong={answer !== q.final_answer.trim()} />}</>;
}
// On the results page the student asks for them, so a finished test does not use up the free AI's daily limit at once.
function Explained({ q, answer, user }) {
  const [open, setOpen] = useState(false);
  if (!user) return null;
  return open ? <Why q={q} answer={answer} user={user} /> : <div><button type="button" className="btn sm" onClick={() => setOpen(true)}>Explain</button></div>;
}

// A written answer beside its mark scheme. The AI marks it when it is on: at once in practice mode (auto), or on the
// button after an exam-style test. The student cannot change that mark. Without the AI they tick the points themselves.
const asked = new Set(); // answers already sent, so moving between questions does not send one twice
function SelfMark({ test, q, change, user, auto = false }) {
  const ticked = test.ticked[q.id] || [];
  const mark = test.marks[q.id] ?? 0;
  const [saved, setSaved] = useState(test.marks[q.id] !== undefined);
  const byAi = test.notes?.[q.id] !== undefined;
  const set = (list, n) => { setSaved(false); change({ ticked: { ...test.ticked, [q.id]: list }, marks: { ...test.marks, [q.id]: n } }); };
  const toggle = (i) => {
    const list = ticked.includes(i) ? ticked.filter((t) => t !== i) : [...ticked, i];
    set(list, Math.min(list.length, q.marks));
  };
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const ai = useAi(user);
  const askAi = async () => {
    setBusy(true);
    setProblem('');
    try {
      const { attempt } = await api(`/questions/${q.id}/check`, { method: 'POST', body: await answerBody(test.answers[q.id]) });
      // The student may have gone on to another question meanwhile, so this adds to the newest version of the test.
      change((now) => ({ ticked: { ...now.ticked, [q.id]: attempt.ticked }, marks: { ...now.marks, [q.id]: attempt.awarded }, notes: { ...now.notes, [q.id]: attempt.ai_hint || '' } }));
      setSaved(true); // the server has already saved this mark
    } catch (e) {
      setProblem(e.message);
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => {
    const key = `${test.id} ${q.id}`;
    if (!auto || !ai || byAi || test.marks[q.id] !== undefined || asked.has(key)) return;
    asked.add(key);
    askAi();
  }, [ai]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = () => { const next = { marks: { ...test.marks, [q.id]: mark } }; change(next); recordAnswers(user, { ...test, ...next }, [q]); setSaved(true); };
  return (
    <section className="scheme stack">
      {q.answer_key && !byAi && !busy && <NumberResult answerKey={q.answer_key} answer={test.answers[q.id]} />}
      <h2>Mark scheme</h2>
      <p className="muted small">{busy ? 'The AI is comparing your answer with the mark scheme…' : byAi ? 'Ticked points are the ones your answer made.' : 'Tick each point your answer clearly makes.'}</p>
      <Scheme q={q} ticked={ticked} onToggle={byAi || busy ? undefined : toggle} />
      {ai && !byAi && <div className="row"><button type="button" className="btn" onClick={askAi} disabled={busy}>{busy ? 'Checking…' : 'Let AI mark it'}</button><span className="muted small">AI reads your answer and tells you what to improve. It can make mistakes. Do not write personal details.</span></div>}
      {problem && <p className="error">{problem}</p>}
      <AiNotes text={test.notes?.[q.id]} />
      {byAi ? <p><b>Your mark: {mark} / {q.marks}</b></p> : !busy && (
        <MarkControl marks={q.marks} manual={setsOwnMark(q)} awarded={mark} onChange={(n) => set(ticked, n)}>
          {saved ? <span className="ok-text">Saved</span> : <button type="button" className="btn primary" onClick={save}>Save mark</button>}
        </MarkControl>
      )}
    </section>
  );
}

// Whether the AI marks written answers right now, for people with an account.
function useAi(user) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!user) return undefined;
    let live = true;
    api('/health').then((d) => live && setOn(Boolean(d.ai?.enabled))).catch(() => {});
    return () => { live = false; };
  }, [user]);
  return on;
}

function Result({ test, questions, change, user }) {
  const r = resultOf(test, questions);
  const percent = Math.round((r.got / Math.max(1, r.total)) * 100);
  const minutes = Math.max(1, Math.round((test.ended - test.started) / 60000));
  return (
    <>
      <section className="panel stack">
        <h1 className="q-title">{test.title}</h1>
        <p className="test-score"><b>{r.got} / {r.total}</b> <span>{percent}%</span></p>
        <p className="muted">{r.unmarked > 0 ? `${r.unmarked} written ${r.unmarked === 1 ? 'answer' : 'answers'} still to mark below. Your total goes up as you mark them.` : 'Everything is marked.'} Time used: {minutes} {minutes === 1 ? 'minute' : 'minutes'}.</p>
        <div className="row"><Link to={`/tools/${test.code}/${test.kind}`} className="btn primary">{test.kind === 'mock' ? 'Another paper' : 'Another test'}</Link><Link to={`/tools/${test.code}`} className="btn">My tests</Link></div>
      </section>
      <section className="panel" aria-labelledby="topics-h">
        <h2 id="topics-h">Marks by topic</h2>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Topic</th><th>Mark</th><th>Next</th></tr></thead>
            <tbody>{r.topics.map((t) => (
              <tr key={t.name}><td>{t.name}</td><td>{t.got} / {t.total}</td><td><Link to={`/paper/${t.paper}?chapter=${t.chapter}`}>Practise this topic</Link></td></tr>
            ))}</tbody>
          </table>
        </div>
      </section>
      <section className="panel" aria-labelledby="answers-h">
        <h2 id="answers-h">Your answers</h2>
        <ul className="plain result-list">
          {questions.map((q, n) => {
            const mark = markOf(test, q);
            const answer = test.answers[q.id]?.trim();
            return (
              <li key={q.id}>
                <details>
                  <summary>
                    <span className={`qs-num ${mark === null ? '' : mark >= q.marks ? 'full' : mark > 0 ? 'part' : 'none'}`}>{test.kind === 'mock' ? q.q.match(/^\d+/)?.[0] : n + 1}</span>
                    <span className="grow">{test.kind === 'mock' && !isChoice(q) ? `Question ${q.q}` : q.subtopic || q.chapter_name}{!r.counted.has(q.id) && <small className="muted"> · not counted</small>}</span>
                    <b>{!answer ? 'No answer' : mark === null ? 'Mark it' : `${mark} / ${q.marks}`}</b>
                  </summary>
                  <div className="stack result-body">
                    <QuestionText q={q} buttons />
                    {isChoice(q) ? <><Choice q={q} value={answer} disabled right={q.final_answer.trim()} onChange={() => {}} /><p>{answer ? `You chose ${answer}. ` : ''}The answer is <b>{q.final_answer.trim()}</b>.</p><Explained q={q} answer={answer} user={user} /></>
                      : answer ? <><AnswerText answer={answer} /><SelfMark test={test} q={q} change={change} user={user} /></>
                        : <div className="scheme"><h2>Mark scheme</h2><Scheme q={q} /></div>}
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
