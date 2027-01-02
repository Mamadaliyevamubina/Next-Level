import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import Markdown from '../../components/Markdown.jsx';
import { MarksTag, MarksHint } from '../../components/Marks.jsx';
import { ScoreBadge } from '../../components/Meter.jsx';
import NumericAnswer, { boxesOf } from '../../components/NumericAnswer.jsx';
import Icon from '../../components/Icon.jsx';
import Locked from '../../components/Locked.jsx';
import ClockBar from '../../components/Clock.jsx';
import StayGuard from '../../components/StayGuard.jsx';
import DrawAnswer, { canDraw } from '../../components/DrawingBoard.jsx';
import { answerBody } from '../../lib/drawing.js';
import Choice, { isChoice } from '../../components/Choice.jsx';
import Gain from '../../components/Gain.jsx';
import AskWhy from '../../components/AskWhy.jsx';
import { WhyChoice } from '../../components/AiNotes.jsx';
import Verdict, { PlainResult } from '../../components/Verdict.jsx';
import MockExam from './MockExam.jsx';
import { CODE_TYPES, Figures, QuestionContext, QuestionPart, hasContext } from '../study/Question.jsx';
import { dueStatus, formatDate } from './MyAssignments.jsx';

const draftKey = (assignmentId, questionId) => `nl-draft-a${assignmentId}-${questionId}`;

// Student: answer every question of one assignment, then hand it in. The AI marks the answers, never the student.
export default function AssignmentWork() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [current, setCurrent] = useState(0);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const work = useRef(null);

  const load = () => api(`/assignments/${id}`).then(setData).catch((e) => setError(e.message));
  useEffect(() => { load(); }, [id]);
  // Answers the AI could not mark at once are marked in the background.
  const aiLater = Boolean(data?.questions?.some((x) => x.my_attempt?.marked_by === 'waiting' && !x.on_paper));
  useEffect(() => {
    if (!aiLater) return undefined;
    const t = setInterval(() => { if (!document.hidden) load(); }, 30000);
    return () => clearInterval(t);
  }, [aiLater, id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (error && !data) return <p className="error">{error}</p>;
  if (!data) return <p className="muted">Loading…</p>;
  // Mock exams have their own timed screen; `key` remounts it when its stage changes.
  if (data.assignment.kind === 'mock') {
    const stage = `${data.assignment.started_at}|${data.assignment.submitted_at}|${data.assignment.results_released_at}`;
    return <MockExam key={stage} initial={data} reload={load} />;
  }

  if (data.to_start) return <TimedStart data={data} reload={load} />;

  const { assignment: a, questions } = data;
  const locked = Boolean(a.submitted_at);
  const answered = questions.filter((q) => q.my_attempt).length;
  const earned = questions.reduce((t, q) => t + (q.my_attempt?.awarded || 0), 0);
  const marks = questions.reduce((t, q) => t + q.marks, 0);
  const noMark = questions.filter((x) => x.my_attempt?.marked_by === 'waiting').length;
  const due = dueStatus(a);
  const q = questions[current];

  // The first try stays the score. After it the server sends the question's answer too, so the assignment is loaded again.
  const saved = (attempt) => {
    if (!q.my_attempt) setData({ ...data, questions: questions.map((x, i) => (i === current ? { ...x, my_attempt: attempt } : x)) });
    return load();
  };

  // The clock has run out: send the answers that were typed but not submitted, then hand in. The server gives this
  // half a minute, and hands the homework in by itself when the student is away.
  const timeUp = async () => {
    if (locked) return;
    setSubmitting(true);
    const typed = questions.filter((x) => !x.my_attempt).map((x) => [x, localStorage.getItem(draftKey(id, x.id))]).filter(([, t]) => t?.trim());
    const sent = await Promise.allSettled(typed.map(([x, answer]) => api(`/assignments/${id}/questions/${x.id}/check`, {
      method: 'POST', body: { answer },
    }).then(() => localStorage.removeItem(draftKey(id, x.id)))));
    const lost = sent.filter((s) => s.status === 'rejected').length;
    try {
      await api(`/assignments/${id}/submit`, { method: 'POST' }).catch((e) => { if (!/already handed in/i.test(e.message)) throw e; });
      window.dispatchEvent(new Event('nl-homework')); // practice may open again
      setError(lost ? `Time is up. ${lost} answer${lost === 1 ? '' : 's'} could not be sent: tell your teacher.` : '');
    } catch (e) {
      setError(e.message);
    }
    await load();
    setSubmitting(false);
  };

  // On a phone the question is below the list, so go to it; otherwise a tap in the list seems to do nothing.
  const open = (i) => {
    setCurrent(i);
    requestAnimationFrame(() => {
      const top = work.current?.getBoundingClientRect().top;
      if (top < 0 || top > window.innerHeight / 2) work.current.scrollIntoView();
    });
  };

  const submit = async () => {
    const missing = questions.length - answered;
    const warning = missing ? `You have not answered ${missing} question${missing === 1 ? '' : 's'}. ` : '';
    if (!window.confirm(`${warning}Hand in this assignment? You cannot change your answers afterwards.`)) return;
    setSubmitting(true);
    setError('');
    try {
      const d = await api(`/assignments/${id}/submit`, { method: 'POST' });
      setData({ ...data, assignment: { ...a, submitted_at: d.submitted_at } });
      window.dispatchEvent(new Event('nl-homework'));
    } catch (e) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="stack-lg">
      <nav className="crumbs small"><Link to="/assignments">My assignments</Link> › {a.title}</nav>
      {!locked && a.deadline && <StayGuard assignmentId={a.id} run={a.started_at} onCaught={load} />}
      {!locked && a.deadline && (
        <ClockBar title={a.title} deadline={a.deadline} serverTime={data.server_time} onTimeUp={timeUp}>
          <span className="exam-done">{answered} / {questions.length} answered</span>
        </ClockBar>
      )}
      <section className="card">
        <div className="row spread">
          <h1>{a.title}</h1>
          <span className={`badge ${due.tone}`}>{due.text}</span>
        </div>
        <p className="muted small">From {a.teacher_name} · {answered} / {questions.length} answered · {earned} / {marks} marks{noMark > 0 && ` · ${noMark} waiting for a mark`}</p>
        {a.instructions && <Markdown>{a.instructions}</Markdown>}
        {a.teacher_comment && <TeacherComment name={a.teacher_name}>{a.teacher_comment}</TeacherComment>}
        {!locked && a.deadline && <p className="notice notice-box"><Icon name="lock" size={16} /> <span><b>Stay on this page.</b> {a.left_count > 0 ? `You left it ${a.left_count === 1 ? 'once' : `${a.left_count} times`}, and your teacher can see that.` : 'If you leave it, you get a warning and your teacher is told.'}</span></p>}
        {a.disqualified_at ? (
          <p className="error" role="alert"><b>Your homework was stopped on {formatDate(a.disqualified_at)}</b> because of leaving the page. The answers you submitted are saved. If it was an accident, talk to your teacher: they can open it again.</p>
        ) : locked
          ? (
            <div>
              <p className="ok-text">You handed this in on {formatDate(a.submitted_at)}. Ask your teacher if you need to change something.</p>
              <p className="muted small">{a.review === 'teacher' ? 'Your teacher is checking the answers too, so a mark can still change.' : a.review === 'ai' ? 'These are your marks. Ask your teacher if one looks wrong.' : 'Your teacher decides whether to check the answers too.'}</p>
            </div>
          )
          : (
            <div className="row">
              <button type="button" className="btn primary" onClick={submit} disabled={submitting}>{submitting ? 'Handing in…' : 'Hand in assignment'}</button>
              <span className="muted small">Your first try at each question is your score. After handing in, you cannot add more answers.</span>
            </div>
          )}
        {error && <p className="error">{error}</p>}
      </section>

      <div className="split">
        <aside className="card">
          <h2>Questions</h2>
          <ul className="plain">
            {questions.map((x, i) => (
              <li key={x.id}>
                <button type="button" className={`rail-item ${i === current ? 'active' : ''}`} onClick={() => open(i)}>
                  <span className="row spread nowrap">
                    <b>{i + 1}. {x.exam_label} · Q{x.label}</b>
                    <ScoreBadge awarded={x.my_attempt?.awarded} marks={x.marks} markedBy={x.my_attempt?.marked_by} />
                  </span>
                  <span className="muted small">{x.paper_label} · {x.subtopic}</span>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        {q && (
          <div ref={work} className={`work-question ${a.deadline ? 'timed' : ''}`}>
          <AssignmentQuestion
            key={`${q.id}-${locked}`}
            assignmentId={a.id}
            q={q}
            number={current + 1}
            locked={locked}
            disqualified={Boolean(a.disqualified_at)}
            aiHelp={data.ai_marking}
            onSaved={saved}
            onNext={current < questions.length - 1 ? () => open(current + 1) : null}
          />
          </div>
        )}
      </div>
    </div>
  );
}

// Homework with a time limit: the clock and the questions wait for the student to press Start.
function TimedStart({ data, reload }) {
  const { assignment: a, to_start: size } = data;
  const [error, setError] = useState('');
  const [starting, setStarting] = useState(false);
  const start = async () => {
    if (!window.confirm(`Start now? You have ${a.time_limit_min} minutes, and the clock cannot be paused. Stay on the page: if you leave it, your teacher is told.`)) return;
    setStarting(true);
    try {
      await api(`/assignments/${a.id}/start`, { method: 'POST' });
      await reload();
    } catch (e) {
      setError(e.message);
      setStarting(false);
    }
  };
  const due = dueStatus(a);
  return (
    <div className="stack-lg mock">
      <nav className="crumbs small"><Link to="/assignments">My assignments</Link> › {a.title}</nav>
      <section className="card hero-card">
        <div className="row spread"><h1>{a.title}</h1><span className={`badge ${due.tone}`}>{due.text}</span></div>
        <p className="muted">From {a.teacher_name} · {a.time_limit_min} minutes · {size.questions} questions · {size.marks} marks</p>
        {a.instructions && <Markdown>{a.instructions}</Markdown>}
        <ul className="mock-rules">
          <li><Icon name="clock" size={18} /> <span><b>You have {a.time_limit_min} minutes.</b> The clock starts when you press Start and cannot be paused, even if you close the page.</span></li>
          <li><Icon name="check" size={18} /> <span><b>Submit each answer when you finish it.</b> Your first try is your score.</span></li>
          <li><Icon name="lock" size={18} /> <span><b>When time is up, your homework is handed in by itself.</b> You can also hand it in earlier.</span></li>
        </ul>
        <div className="stay-rules" role="note">
          <b>The rules: stay on this page until you finish</b>
          <p>Leaving means: opening another tab, window or app, refreshing or closing the page, or locking your phone.</p>
          <ol>
            <li>If you leave, you see a <b>warning</b>. Your answers are safe and you can go on, but the clock does not stop.</li>
            <li><b>Your teacher gets a message:</b> how many times you left, and when. Also if you try to copy or paste.</li>
            <li><b>Your teacher decides</b> what happens. They can stop your homework if you keep leaving or cheat.</li>
          </ol>
          <p>An accident, such as a phone call? Go on with your work, and tell your teacher afterwards.</p>
          <p>Right-click, copy and paste do not work here. Turn on “Do not disturb” and charge your device before you start.</p>
        </div>
        {error && <p className="error">{error}</p>}
        <div className="row">
          <button type="button" className="btn primary" onClick={start} disabled={starting}>{starting ? 'Starting…' : 'Start'} <Icon name="arrow" size={16} /></button>
        </div>
      </section>
    </div>
  );
}

function TeacherComment({ name = 'Your teacher', children }) {
  return <blockquote className="teacher-comment"><Icon name="users" size={16} /> <span><b>{name}:</b> {children}</span></blockquote>;
}

function AssignmentQuestion({ assignmentId, q, number, locked, disqualified, aiHelp, onSaved, onNext }) {
  const code = CODE_TYPES.has(q.answer_type);
  const previous = q.my_attempt;
  const [answer, setAnswer] = useState(() => localStorage.getItem(draftKey(assignmentId, q.id)) ?? previous?.answer ?? '');
  // answer → checked. Questions already answered open on the saved result; 'saved' = handed in without an answer.
  const [phase, setPhase] = useState(previous ? 'checked' : locked ? 'saved' : 'answer');
  const choice = isChoice(q); // marked by the server, with or without the AI
  const boxes = boxesOf(q); // a calculation: working, number and unit
  const [correct, setCorrect] = useState(previous ? previous.awarded >= previous.marks : null);
  const [checking, setChecking] = useState(false);
  const [ticked, setTicked] = useState(previous?.ticked || []);
  const [awarded, setAwarded] = useState(previous?.awarded || 0);
  const [hint, setHint] = useState(previous?.ai_hint || null);
  const [sentId, setSentId] = useState(null);
  const [tryNo, setTryNo] = useState(previous ? 1 : null);
  // No mark yet: drawn on paper, or the AI was busy. It appears here as soon as the answer is marked.
  const waiting = tryNo === 1 && previous?.marked_by === 'waiting';
  useEffect(() => {
    if (tryNo !== 1 || phase !== 'checked' || !previous || previous.marked_by === 'waiting') return;
    setCorrect(previous.awarded >= previous.marks);
    setTicked(previous.ticked || []);
    setAwarded(previous.awarded);
    setHint(previous.ai_hint || null);
  }, [previous?.marked_by, previous?.awarded]); // eslint-disable-line react-hooks/exhaustive-deps
  const [error, setError] = useState('');

  useEffect(() => {
    if (phase !== 'answer') return;
    if (answer) localStorage.setItem(draftKey(assignmentId, q.id), answer);
    else localStorage.removeItem(draftKey(assignmentId, q.id));
  }, [answer, phase, assignmentId, q.id]);

  const check = async () => {
    setChecking(true);
    setError('');
    try {
      const d = await api(`/assignments/${assignmentId}/questions/${q.id}/check`, { method: 'POST', body: await answerBody(answer) });
      localStorage.removeItem(draftKey(assignmentId, q.id));
      await onSaved(d.attempt);
      setTryNo(d.try_no);
      setSentId(d.waiting ? null : d.attempt.id);
      setCorrect(d.correct);
      setTicked(d.attempt.ticked || []);
      setAwarded(d.attempt.awarded ?? 0);
      setHint(d.attempt.ai_hint || null);
      setPhase('checked');
    } catch (e) {
      setError(e.message);
    } finally {
      setChecking(false);
    }
  };

  const retry = () => {
    setPhase('answer');
    if (choice) setAnswer('');
    setCorrect(null);
    setTicked([]);
    setAwarded(0);
    setHint(null);
  };

  return (
    <article className="question" style={{ margin: 0, maxWidth: 'none' }}>
      <header className="row spread">
        <h2>{number}. {q.exam_label} · Q{q.label}</h2>
        <span className="badge">{q.marks} {q.marks === 1 ? 'mark' : 'marks'}</span>
      </header>
      <p className="muted small">{q.paper_label} › {q.chapter_name} › {q.subtopic}</p>

      {hasContext(q) && (
        <div className="card context">
          <QuestionContext q={q} />
        </div>
      )}
      <div className="card">
        <QuestionPart q={q} />
        <MarksTag marks={q.marks} />
      </div>

      {(phase === 'checked' || phase === 'saved') && <Locked reason={locked ? (disqualified ? 'left' : 'handed-in') : 'answered'} onRetry={q.on_paper ? null : retry} />}
      {choice ? <Choice value={answer} onChange={setAnswer} disabled={phase !== 'answer' || checking} right={phase === 'checked' ? (correct ? answer : q.final_answer?.trim()) : undefined} /> : boxes ? (
        <NumericAnswer boxes={boxes} value={answer} onChange={setAnswer} disabled={phase !== 'answer' || checking} prompt={q.prompt} />
      ) : canDraw(q) ? (
        <DrawAnswer q={q} value={answer} onChange={setAnswer} disabled={phase !== 'answer' || checking} note="(saved as a draft)" />
      ) : (
        <label className="answer">
          {phase === 'answer' && <MarksHint marks={q.marks} type={q.answer_type} prompt={q.prompt} />}
          <span className="muted small">{q.on_paper ? 'Note for your teacher (optional)' : 'Your answer'} {phase === 'answer' && '(saved as a draft while you type)'}</span>
          <textarea
            className={code ? 'mono' : ''}
            rows={q.on_paper ? 2 : code ? 14 : 7}
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            readOnly={phase !== 'answer'}
            spellCheck={!code}
          />
        </label>
      )}

      {phase === 'checked' && sentId && <Gain attempt={sentId} />}
      {choice && phase === 'checked' && <WhyChoice id={q.id} letter={answer} right={correct ? answer : q.final_answer?.trim()} />}

      {phase === 'answer' && (
        <>
          <div className="row">
            <button type="button" className="primary" onClick={check} disabled={checking || (!q.on_paper && !answer.trim())}>
              {checking ? 'Checking…' : q.on_paper && !answer.trim() ? 'I drew it on paper' : 'Submit'}
            </button>
            <span className="muted small">
              {q.on_paper ? 'Draw it here, or on paper and give the sheet to your teacher. Your teacher marks it. After you press the button you see the answer.'
                : choice ? 'Choose a letter, then press Submit. Your first try is your score.'
                  : boxes ? 'The number and the unit are checked at once. AI reads your working if the final answer is not right. Your first try is the score your teacher sees.'
                    : 'AI compares your answer with the mark scheme, gives you a score and shows you the answer. Your first try is the score your teacher sees. Do not write your name or other personal details.'}
            </span>
          </div>
          {error && <p className="error">{error}</p>}
        </>
      )}

      {phase !== 'answer' && previous?.teacher_comment && <TeacherComment>{previous.teacher_comment}</TeacherComment>}

      {phase !== 'answer' && (q.scheme_hidden || choice) && (
        <section className="card scheme">
          {waiting && <Waiting q={q} />}
          {phase === 'checked' && !waiting && <PlainResult awarded={awarded} marks={q.marks} right={q.final_answer?.trim()} tryNo={tryNo} first={previous} />}
          {error && <p className="error">{error}</p>}
          {phase === 'checked' && (
            <div className="row">
              {!locked && <button type="button" onClick={retry}>Try again</button>}
              {onNext && <button type="button" className="primary" onClick={onNext}>Next question</button>}
            </div>
          )}
          {phase !== 'checked' && (
            <div className="row">
              {previous ? <span className="ok-text">Saved: {previous.awarded} / {previous.marks}</span> : <span className="muted">Not answered.</span>}
              {!locked && <button type="button" onClick={retry}>{previous ? 'Try again' : 'Answer it'}</button>}
              {onNext && <button type="button" className="primary" onClick={onNext}>Next question</button>}
            </div>
          )}
        </section>
      )}

      {phase !== 'answer' && !q.scheme_hidden && !choice && (
        <section className="card scheme">
          {waiting && <Waiting q={q} />}
          {phase === 'checked' && !waiting && <Verdict awarded={awarded} marks={q.marks} criteria={q.criteria} ticked={ticked} hint={hint} byAi={tryNo > 1 || previous?.marked_by === 'ai'} tryNo={tryNo} first={previous} />}
          <h2>Mark scheme</h2>
          <p className="muted small">
            {waiting ? 'This is what the examiners look for.' : 'Ticked points are the ones your answer made.'}
            {q.max_note && ` ${q.max_note}.`}
          </p>
          <ul className="plain criteria read-only">
            {q.criteria.map((c, i) => (
              <li key={i}>
                <label className={waiting ? '' : ticked.includes(i) ? 'met' : 'missed'}>
                  {!waiting && <Icon name={ticked.includes(i) ? 'check' : 'x'} size={16} className={ticked.includes(i) ? 'met-icon' : 'missed-icon'} />}
                  <span>
                    {c.point}
                    {c.key_terms?.length > 0 && <span className="terms">{c.key_terms.map((t) => <code key={t}>{t}</code>)}</span>}
                  </span>
                </label>
              </li>
            ))}
          </ul>
          {q.rejects.length > 0 && (
            <div className="rejects small">
              <strong>Examiner notes</strong>
              <ul>{q.rejects.map((r, i) => <li key={i}>{r}</li>)}</ul>
            </div>
          )}
          {(q.final_answer || q.answer_figures?.length > 0) && (
            <details open>
              <summary>Model answer</summary>
              <Figures list={q.answer_figures} alt="Mark scheme answer" />
              {q.final_answer.startsWith('Answer matches the mark scheme answer shown') ? null : code && !q.final_answer.includes('```')
                ? <pre><code>{q.final_answer}</code></pre>
                : <Markdown>{q.final_answer}</Markdown>}
            </details>
          )}

          {error && <p className="error">{error}</p>}
          <div className="row">
            {!locked && !q.on_paper && <button type="button" onClick={retry}>Try again</button>}
            {onNext && <button type="button" className="primary" onClick={onNext}>Next question</button>}
          </div>
        </section>
      )}

      {aiHelp && previous && phase === 'checked' && !q.scheme_hidden && <AskWhy id={q.id} wrong={!waiting && awarded < q.marks} />}
    </article>
  );
}

// Saved, but there is no mark yet.
function Waiting({ q }) {
  return (
    <p className="notice notice-box" role="status">
      <Icon name="hourglass" size={16} />
      {q.on_paper ? <span><b>Saved. Your teacher marks this one.</b> Give them the sheet with your drawing. Your mark appears here afterwards.</span>
        : <span><b>Saved. The mark comes a little later.</b> The AI marker is busy or switched off. You do not have to do anything: your mark appears here, and this answer counts as your first try.</span>}
    </p>
  );
}
