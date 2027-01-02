import { useEffect, useRef, useState } from 'react';
import { dayTime } from '../../lib/catalog.js';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import Markdown from '../../components/Markdown.jsx';
import { MarksTag, MarksHint, MarkControl, isSchemeHeading, markPoints, setsOwnMark, isPageNotice, withoutNotices } from '../../components/Marks.jsx';
import { ScoreBadge } from '../../components/Meter.jsx';
import ExaminerReport from '../../components/ExaminerReport.jsx';
import Icon from '../../components/Icon.jsx';
import { CalculatorButton } from '../../components/Calculator.jsx';
import Locked from '../../components/Locked.jsx';
import Picture from '../../components/Picture.jsx';
import DrawAnswer, { AnswerText, canDraw } from '../../components/DrawingBoard.jsx';
import { answerBody } from '../../lib/drawing.js';
import Choice, { isChoice, promptOf } from '../../components/Choice.jsx';
import NumericAnswer, { boxesOf } from '../../components/NumericAnswer.jsx';
import Gain from '../../components/Gain.jsx';
import DuelBar from '../../components/DuelBar.jsx';
import AskWhy from '../../components/AskWhy.jsx';
import AiNotes, { WhyChoice } from '../../components/AiNotes.jsx';
import Verdict, { PlainResult } from '../../components/Verdict.jsx';
import { tooFast } from '../../lib/pace.js';
import { lineOfCode } from '../../lib/subjects.js';

export const CODE_TYPES = new Set(['code', 'pseudocode', 'sql', 'trace']);

// Crops of the question's opening text ("stem") or its lettered part are context; the rest show the part itself.
export const isContextFigure = (src) => /-(stem|ctx)-\d+\.jpg$/.test(src);

// Diagrams, tables and flowcharts cropped from the past paper or mark scheme.
// Each opens at full size on tap, so the printed exam text stays readable on a phone.
export function Figures({ list, alt }) {
  const dialog = useRef(null);
  const [open, setOpen] = useState(null);
  useEffect(() => { if (open) dialog.current?.showModal(); }, [open]);
  if (!list?.length) return null;
  return (
    <div className="figures">
      {list.map((src) => (
        <button key={src} type="button" className="figure-btn" onClick={() => setOpen(src)} aria-label="Open the picture at full size">
          <Picture src={src} alt={alt} loading="lazy" />
          <span className="figure-zoom" aria-hidden="true"><Icon name="search" size={14} /> Full size</span>
        </button>
      ))}
      <p className="figure-hint muted small">Tap a picture to see it full size.</p>
      {open && (
        <dialog ref={dialog} className="figure-dialog" onClose={() => setOpen(null)} onClick={(e) => e.target === dialog.current && dialog.current.close()}>
          <div className="figure-dialog-bar">
            <span className="muted small">Pinch or scroll to read every part.</span>
            <button type="button" onClick={() => dialog.current.close()}><Icon name="x" size={16} /> Close</button>
          </div>
          <div className="figure-dialog-body"><Picture src={open} alt={alt} /></div>
        </dialog>
      )}
    </div>
  );
}

// The introduction a question belongs to: its pictures, or its text when there are none. context_text is the part of
// the text that the pictures do not show: the opening of the question goes before a picture of the lettered part
// (-ctx-), the text of the lettered part after a picture of the opening (-stem-).
export function QuestionContext({ q }) {
  const list = (q.figures || []).filter(isContextFigure);
  if (hasWords(q)) return <Figures list={list} alt="The introduction to the question" />;
  if (!list.length) return q.context_note ? <Markdown>{q.context_note}</Markdown> : null;
  const text = q.context_text ? <Markdown>{q.context_text}</Markdown> : null;
  const after = list.some((f) => f.includes('-stem-'));
  return <>{!after && text}<Figures list={list} alt={q.context_note} />{after && text}</>;
}

// A Level Computer Science shows the original question as a picture. Its text in the bank is a shorter version that also
// says what earlier parts were about, so it stays available under the picture (open for Paper 4, answered in Python).
const hasWords = (q) => (q.figures || []).some((f) => f.startsWith('figures/alevel/'));
export const hasContext = (q) => (q.figures || []).some(isContextFigure) || Boolean(q.context_note && !hasWords(q));

// The question itself: its pictures, or its text when there are none.
export function QuestionPart({ q, children }) {
  const figs = (q.figures || []).filter((f) => !isContextFigure(f));
  if (!figs.length) return <><Markdown>{promptOf(q)}</Markdown>{children}</>;
  return (
    <>
      <Figures list={figs} alt={q.prompt} />
      {hasWords(q) && (
        <details className="question-words" open={q.answer_type === 'code'}>
          <summary>The question in short, as text</summary>
          {q.context_note && <Markdown>{q.context_note}</Markdown>}
          <Markdown>{promptOf(q)}</Markdown>
        </details>
      )}
    </>
  );
}

// The mark scheme's model answer. When it is a picture, the picture is the answer: its text goes in the
// alt text instead of being printed again underneath.
export function ModelAnswer({ item, code, open = false }) {
  const figs = item.answer_figures || [];
  const text = withoutNotices(item.final_answer || '');
  if (!text && !figs.length) return null;
  const sameAsShown = text.startsWith('Answer matches the mark scheme answer shown');
  return (
    <details open={open || (figs.length > 0 && markPoints(item.criteria.filter((c) => !isPageNotice(c))) <= 1)}>
      <summary>Model answer</summary>
      {figs.length > 0
        ? <Figures list={figs} alt={sameAsShown || !text ? 'Mark scheme answer' : `Mark scheme answer: ${text.replace(/[`*#|]/g, '')}`} />
        : code && !text.includes('```') ? <pre><code>{text}</code></pre> : <Markdown>{text}</Markdown>}
    </details>
  );
}
const draftKey = (id) => `nl-draft-${id}`;

export default function Question() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const duel = params.get('duel'); // the questions of a duel instead of the topic
  const setKey = params.get('set'); // or a list of questions of the private study group
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setData(null);
    setError('');
    Promise.all([api(`/questions/${id}${setKey ? '?group=1' : ''}`), duel ? api(`/arena/duels/${encodeURIComponent(duel)}/set`) : setKey && api(`/physics-group/sets/${encodeURIComponent(setKey)}`)])
      .then(([d, list]) => setData(list ? { ...d, list: { ...list, duel } } : d)).catch((e) => setError(e.message));
  }, [id, setKey, duel]);

  if (error) return <p className="error">{error}</p>;
  if (!data) return <p className="muted">Loading…</p>;
  // key resets the answer box and marking state when moving to another question.
  return <QuestionView key={`${id} ${setKey}`} data={data} setData={setData} redo={params.get('again') === '1'} />;
}

// redo: a mistake to do again. It opens empty, without the old answer, and then goes back to the list of mistakes.
function QuestionView({ data, setData, redo }) {
  const { question: q, examiner, ai_marking: aiMarking, list } = data;
  const attempts = data.attempts || [];
  const strip = list ? list.questions.map((s) => (s.id === q.id && attempts[0] ? { ...s, awarded: attempts[0].awarded } : s)) : data.strip || []; // older servers do not send the strip of questions
  const position = strip.findIndex((s) => s.id === q.id);
  const prevId = list ? strip[position - 1]?.id : data.prev_id;
  const nextId = list ? strip[position + 1]?.id : data.next_id;
  const to = (id) => `/question/${id}${list?.duel ? `?duel=${list.duel}` : list ? `?set=${list.key}` : ''}`;
  const back = list?.duel ? '/competition?tab=duels' : '/physics-group';
  const nextWords = redo ? 'Back to your mistakes' : !list ? 'Next question in this chapter' : nextId ? 'Next question' : list.duel ? 'See the duel' : 'Back to the group';
  const navigate = useNavigate();
  // attempts are newest first. The first try is the score; a question that was tried opens on it, unless a draft is waiting.
  const first = attempts[attempts.length - 1];
  // In a review of the study group an old question opens empty, to be done again.
  const again = redo || (list && !list.duel && !/^[dt]/.test(list.key) && attempts[0] && new Date(attempts[0].created_at).toDateString() !== new Date().toDateString());
  const [hurry, setHurry] = useState(null); // seconds for each question, when the last ones were too fast
  const [opened] = useState(() => (!again && !localStorage.getItem(draftKey(q.id)) && ['ai', 'auto'].includes(first?.marked_by) ? (list ? attempts[0] : first) : null));
  const [answer, setAnswer] = useState(() => opened?.answer || localStorage.getItem(draftKey(q.id)) || '');
  // answer → marking → saved (marking it myself), or answer → checked (the AI marker said correct or not).
  const [phase, setPhase] = useState(opened ? 'checked' : 'answer');
  const [shownId, setShownId] = useState(opened?.id); // the try whose result is on the page
  const [sentId, setSentId] = useState(null); // the answer sent just now
  const shown = attempts.find((a) => a.id === shownId);
  const tryNo = attempts.length - attempts.findIndex((a) => a.id === shownId);
  const choice = isChoice(q); // marked by the server, with or without the AI
  const boxes = boxesOf(q); // a calculation: working, number and unit
  const [correct, setCorrect] = useState(opened ? opened.awarded >= opened.marks : null);
  const [checking, setChecking] = useState(false);
  const [ticked, setTicked] = useState(opened?.ticked || []);
  const [awarded, setAwarded] = useState(opened?.awarded || 0);
  const [hint, setHint] = useState(opened?.ai_hint || null);
  const [touchedScore, setTouchedScore] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (phase !== 'answer') return;
    if (answer) localStorage.setItem(draftKey(q.id), answer);
    else localStorage.removeItem(draftKey(q.id));
  }, [answer, phase, q.id]);

  const toggle = (i) => {
    const next = ticked.includes(i) ? ticked.filter((t) => t !== i) : [...ticked, i];
    setTicked(next);
    if (!touchedScore) setAwarded(Math.min(next.length, q.marks));
  };

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      const { attempt } = await api(`/questions/${q.id}/attempts`, { method: 'POST', body: { answer, ticked, awarded } });
      setData({ ...data, attempts: [attempt, ...attempts] });
      localStorage.removeItem(draftKey(q.id));
      setPhase('saved');
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  // The server marks the answer and saves it. Then the question is loaded again, now with its answer.
  const check = async () => {
    setChecking(true);
    setError('');
    try {
      const d = await api(`/questions/${q.id}/check`, { method: 'POST', body: await answerBody(answer) });
      localStorage.removeItem(draftKey(q.id));
      setData(await api(`/questions/${q.id}${list && !list.duel ? '?group=1' : ''}`).then((n) => (list ? { ...n, list } : n)).catch(() => ({ ...data, attempts: [d.attempt, ...attempts] })));
      setShownId(d.attempt.id);
      setSentId(d.attempt.id);
      setCorrect(d.correct);
      setTicked(d.attempt.ticked || []);
      setAwarded(d.attempt.awarded ?? 0);
      setHint(d.attempt.ai_hint || null);
      if (choice) setHurry(tooFast(d.correct));
      setPhase('checked');
    } catch (e) {
      setError(e.message);
      if (boxes && !aiMarking && e.status === 503) setPhase('marking'); // the rules cannot settle it: the student compares the working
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
    setTouchedScore(false);
  };

  // The strip opens with this question in the middle. Only the strip moves, and only once: the page must not jump while an answer is written.
  const stripRow = useRef(null);
  useEffect(() => {
    const row = stripRow.current; const now = row?.querySelector('.current');
    if (now) row.scrollLeft += now.getBoundingClientRect().left - row.getBoundingClientRect().left - (row.clientWidth - now.offsetWidth) / 2;
  }, []);

  const toggleBookmark = async () => {
    setError('');
    try {
      const d = await api(`/questions/${q.id}/bookmark`, { method: q.bookmarked ? 'DELETE' : 'PUT' });
      setData({ ...data, question: { ...q, bookmarked: d.bookmarked } });
    } catch (e) {
      setError(e.message);
    }
  };

  const practiseNext = async () => {
    setError('');
    if (redo) { navigate(`/paper/${q.paper}?chapter=${q.chapter}&status=mistakes`); return; }
    if (list) { navigate(nextId ? to(nextId) : back); return; }
    try {
      const { id } = await api(`/papers/${q.paper}/next?chapter=${q.chapter}`);
      if (id) navigate(`/question/${id}`);
    } catch (e) {
      setError(e.message);
    }
  };

  // ← and → move between the questions of the topic, when the answer box is not being typed in.
  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
      if (e.key === 'ArrowLeft' && prevId) navigate(to(prevId));
      else if (e.key === 'ArrowRight' && nextId) navigate(to(nextId));
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [prevId, nextId, navigate]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <article className={`question${examiner && phase !== 'answer' ? ' wide' : ''}`}>
      {list?.duel && <DuelBar list={list} sent={sentId && list.questions.find((s) => s.id === q.id)?.awarded === null} />}
      <nav className={`crumbs small line-${lineOfCode(q.exam_label)}`} aria-label="Where this question is">
        {list && <><Link to={back}>{list.duel ? 'Duels' : 'AS Physics group'}</Link><span aria-hidden="true">›</span> <span>{list.title}</span></>}
        {!list && <><Link to={`/paper/${q.paper}`} className="plate"><span className="plate-code">{(q.exam_label || '').split(' ')[0] || q.paper}</span><span>{q.paper_label}</span></Link>
        <Link to={`/paper/${q.paper}?chapter=${q.chapter}`}>{q.chapter_name}</Link>
        <span aria-hidden="true">›</span> <span>{q.subtopic}</span></>}
      </nav>

      {strip.length > 1 && (
        <nav className="qstrip" ref={stripRow} aria-label={`Questions in ${list?.title || q.chapter_name}`}>
          {strip.map((s, n) => {
            const status = s.awarded === null || s.awarded === undefined ? '' : s.awarded >= s.marks ? 'full' : s.awarded > 0 ? 'part' : 'none';
            return (
              <Link key={s.id} to={to(s.id)} className={`qpill ${status}${s.id === q.id ? ' current' : ''}`} aria-current={s.id === q.id ? 'true' : undefined}
                title={`${s.exam_label} · Q${s.label} · ${s.marks} ${s.marks === 1 ? 'mark' : 'marks'}`}>
                {n + 1}
              </Link>
            );
          })}
        </nav>
      )}

      <header className="q-head">
        <div className="row spread">
          <h1>{position >= 0 ? `Question ${position + 1} of ${strip.length}` : `${q.exam_label} · Q${q.label}`}</h1>
          <div className="q-tools">
            <CalculatorButton label={q.exam_label} />
            <span className="badge">{q.marks} {q.marks === 1 ? 'mark' : 'marks'}</span>
            {q.has_notes && <Link to={`/notes/${q.subject_id}/${q.chapter}`} className="button small">Topic notes</Link>}
            <button type="button" className={`star ${q.bookmarked ? 'on' : ''}`} onClick={toggleBookmark} aria-pressed={!!q.bookmarked} title={q.bookmarked ? 'Remove from saved' : 'Save for later'}>
              <Icon name="star" size={16} /> {q.bookmarked ? 'Saved' : 'Save'}
            </button>
          </div>
        </div>
        <p className="q-sub">{q.exam_label} · Q{q.label}</p>
      </header>

      {hasContext(q) && (
        <div className="card context">
          <QuestionContext q={q} />
        </div>
      )}
      <div className="card q-card">
        {/* An image of the whole part already shows the wording, so show only the image (wording kept as alt text). */}
        {/* A cropped figure already ends with the printed [n] tag. */}
        <QuestionPart q={q}><MarksTag marks={q.marks} /></QuestionPart>
      </div>

      {(phase === 'checked' || phase === 'saved') && <Locked onRetry={retry} />}
      {choice ? <Choice value={answer} onChange={setAnswer} disabled={phase !== 'answer' || checking} right={phase === 'checked' ? (correct ? answer : q.final_answer?.trim()) : undefined} /> : boxes ? (
        <NumericAnswer boxes={boxes} value={answer} onChange={setAnswer} disabled={phase !== 'answer' || checking} prompt={q.prompt} />
      ) : canDraw(q) ? (
        <DrawAnswer q={q} value={answer} onChange={setAnswer} disabled={phase !== 'answer' || checking} note="(saved as a draft)" />
      ) : (
        <label className="answer">
          {phase === 'answer' && <MarksHint marks={q.marks} type={q.answer_type} prompt={q.prompt} />}
          <span className="muted small">Your answer {phase === 'answer' && '(saved as a draft while you type)'}</span>
          <textarea
            className={CODE_TYPES.has(q.answer_type) ? 'mono' : ''}
            rows={CODE_TYPES.has(q.answer_type) ? 14 : 7}
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            readOnly={phase !== 'answer'}
            spellCheck={!CODE_TYPES.has(q.answer_type)}
          />
        </label>
      )}

      {phase === 'checked' && sentId && <Gain attempt={sentId} />}
      {choice && phase === 'checked' && <WhyChoice id={q.id} letter={answer} right={correct ? answer : q.final_answer?.trim()} />}

      {phase === 'answer' && (
        <>
          <div className="row submit-row">
            {(aiMarking || choice || boxes) && (
              <button type="button" className="primary" onClick={check} disabled={checking || !answer.trim()}>
                {checking ? 'Checking…' : 'Submit'}
              </button>
            )}
            {data.self_marking && !(boxes && !aiMarking) && (
              <button type="button" className={aiMarking ? undefined : 'primary'} onClick={() => setPhase('marking')} disabled={checking}>
                {aiMarking ? 'Mark it myself' : 'Submit'}
              </button>
            )}
            <span className="muted small">
              {list ? (choice ? 'Choose a letter, then press Submit.' : aiMarking ? 'The answer is compared with the mark scheme, and then you see the mark scheme.' : 'Then you compare your answer with the mark scheme.') : choice ? 'Choose a letter, then press Submit. Your first try is your score.' : boxes && !aiMarking ? 'The number and the unit are checked at once.' : boxes ? 'The number and the unit are checked at once. AI reads your working if the final answer is not right. Your first try is the score your teacher sees.' : !data.self_marking
                ? 'AI compares your answer with the mark scheme, gives you a score and shows you the answer. Your first try is the score your teacher sees. Do not write your name or other personal details.'
                : aiMarking
                  ? 'Submit: the AI marker gives you a mark and shows which mark-scheme points you made.'
                  : 'You will tick the mark-scheme points your answer covers.'}
              {(examiner || data.examiner_later) && !choice && ' The examiner report for this question opens next to the mark scheme.'}
            </span>
          </div>
          {error && <p className="error">{error}</p>}
        </>
      )}

      {phase !== 'answer' && (q.scheme_hidden || choice) && (
        <section className="card scheme">
          {phase === 'checked' && <PlainResult awarded={awarded} marks={q.marks} right={q.final_answer?.trim()} tryNo={tryNo} first={first} locked={q.answer_locked} />}
          {phase === 'checked' && hurry && <p className="notice">Your last questions took about {hurry} seconds each. Read why this answer was wrong before you go on: one question understood is worth more than ten ticks.</p>}
          {error && <p className="error">{error}</p>}
          {phase === 'checked' && (
            <div className="row">
              <button type="button" onClick={retry}>Try again</button>
              <button type="button" className="primary" onClick={practiseNext}>{nextWords}</button>
            </div>
          )}
          {phase !== 'checked' && (
            <div className="row">
              <button type="button" onClick={retry}>Answer it again</button>
              <button type="button" className="primary" onClick={practiseNext}>{nextWords}</button>
            </div>
          )}
        </section>
      )}

      {phase !== 'answer' && !q.scheme_hidden && !choice && (
        <div className={examiner ? 'marking-grid' : undefined}>
        <section className="card scheme">
          {phase === 'checked' && <Verdict awarded={awarded} marks={q.marks} criteria={q.criteria} ticked={ticked} hint={hint} byAi={shown?.marked_by !== 'auto'} tryNo={tryNo} first={first} />}
          <h2>Mark scheme</h2>
          <p className="muted small">
            {phase === 'checked' ? 'Ticked points are the ones your answer made.' : q.criteria.every(isPageNotice) ? 'Compare your answer with the model answer, then set your mark.' : 'Tick each point your answer clearly makes.'}
            {q.max_note && ` ${q.max_note}.`}
          </p>
          <ul className={`plain criteria${phase === 'checked' ? ' read-only' : ''}`}>
            {q.criteria.map((c, i) => (isPageNotice(c) ? null : isSchemeHeading(c) ? <li key={i} className="criteria-head">{c.point}</li> : (
              <li key={i}>
                <label className={phase === 'checked' ? (ticked.includes(i) ? 'met' : 'missed') : ticked.includes(i) ? 'checked' : ''}>
                  {phase === 'checked' && <Icon name={ticked.includes(i) ? 'check' : 'x'} size={16} className={ticked.includes(i) ? 'met-icon' : 'missed-icon'} />}
                  {phase !== 'checked' && <input type="checkbox" checked={ticked.includes(i)} onChange={() => toggle(i)} disabled={phase === 'saved'} />}
                  <span>
                    {withoutNotices(c.point)}
                    {c.key_terms?.length > 0 && <span className="terms">{c.key_terms.map((t) => <code key={t}>{t}</code>)}</span>}
                  </span>
                </label>
              </li>
            )))}
          </ul>
          {q.rejects.length > 0 && (
            <div className="rejects small">
              <strong>Examiner notes</strong>
              <ul>{q.rejects.map((r, i) => <li key={i}>{r}</li>)}</ul>
            </div>
          )}
          <ModelAnswer item={q} code={CODE_TYPES.has(q.answer_type)} open={phase === 'checked'} />

          {phase === 'checked' && (
            <div className="row">
              <button type="button" onClick={retry}>Try again</button>
              <button type="button" className="primary" onClick={practiseNext}>{nextWords}</button>
            </div>
          )}
          {phase !== 'checked' && (
          <MarkControl marks={q.marks} manual={setsOwnMark(q)} awarded={awarded} disabled={phase === 'saved'}
            onChange={(n) => { setTouchedScore(true); setAwarded(n); }}>
            {phase === 'marking' && <button type="button" className="primary" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save mark'}</button>}
          </MarkControl>
          )}
          {error && <p className="error">{error}</p>}
          {phase === 'saved' && (
            <div className="row">
              <span className="ok-text">Saved.</span>
              <button type="button" onClick={retry}>Try again</button>
              <button type="button" className="primary" onClick={practiseNext}>{nextWords}</button>
            </div>
          )}
        </section>
        <ExaminerReport report={examiner} label={q.label} />
        </div>
      )}

      {aiMarking && attempts.length > 0 && phase !== 'answer' && phase !== 'marking' && !q.scheme_hidden && <AskWhy id={q.id} wrong={awarded < q.marks} />}

      {attempts.length > 0 && (
        <section className="card">
          <h2>Your tries</h2>
          <ul className="plain">
            {attempts.map((a, i) => (
              <li key={a.id}>
                <details>
                  <summary className="row spread">
                    <span><b>Try {attempts.length - i}</b>{i === attempts.length - 1 && ' (your score)'} <span className="muted small">{dayTime(a.created_at)}</span></span>
                    <ScoreBadge awarded={a.awarded} marks={a.marks} markedBy={a.marked_by} />
                  </summary>
                  <AnswerText answer={a.answer} />
                  {a.ai_hint && <AiNotes text={a.ai_hint} />}
                </details>
              </li>
            ))}
          </ul>
        </section>
      )}

      <footer className="row spread">
        {prevId ? <Link to={to(prevId)} className="button">← Previous</Link> : <span />}
        {nextId ? <Link to={to(nextId)} className="button">Next →</Link> : <span />}
      </footer>
    </article>
  );
}
