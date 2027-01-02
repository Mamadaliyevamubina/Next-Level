import { useCallback, useEffect, useRef, useState } from 'react';
import { api, sendPicture } from '../lib/api.js';
import { FILE_TYPES, readFile } from '../lib/readFile.js';
import { day } from '../lib/catalog.js';
import Icon from './Icon.jsx';
import Markdown from './Markdown.jsx';
import Picture from './Picture.jsx';
import { ExaminerNote } from './ExaminerReport.jsx';
import { askYes } from './Ask.jsx';

const STATUS = { reading: ['AI is reading', ''], review: ['Check and approve', 'warn'], ready: ['Ready', 'ok'], failed: ['Not read', 'bad'] };
const TYPES = [['text', 'Written answer'], ['multiple-choice', 'Multiple choice (A–D)'], ['calculation', 'Calculation'], ['code', 'Program code']];

// Homework from the teacher's own file. subject: the name of the chosen one; onSubject(name) changes it. onUse(questions, title) gets the questions once they are approved.
export default function UploadQuestions({ onUse, subject, onSubject }) {
  const [data, setData] = useState(null);
  const [open, setOpen] = useState(null);
  const [error, setError] = useState('');
  const load = useCallback(() => api('/teacher/uploads').then(setData).catch((e) => setError(e.message)), []);
  useEffect(() => { if (!open) load(); }, [open, load]);

  if (open) return <UploadReview id={open} onUse={(q, title) => { onUse(q, title); setOpen(null); }} onBack={() => setOpen(null)} />;
  if (!data) return error ? <p className="error">{error}</p> : <p className="muted">Loading…</p>;
  return (
    <div className="stack">
      {data.ai ? <SendFile subjects={data.subjects} subject={subject} onSubject={onSubject} onSent={setOpen} />
        : <p className="careful">The AI is switched off, so it cannot read files now. The super admin can turn it on in AI settings.</p>}
      {data.uploads.length > 0 && (
        <div className="stack-sm">
          <p className="muted small">Your files</p>
          <ul className="plain own-files">
            {data.uploads.map((u) => (
              <li key={u.id}>
                <span className="grow"><b>{u.title}</b> <span className="muted small">{u.subject_name} · {day(u.created_at)}{u.questions > 0 && ` · ${u.questions} question${u.questions === 1 ? '' : 's'}`}</span></span>
                <span className={`badge ${STATUS[u.status][1]}`}>{STATUS[u.status][0]}</span>
                <button type="button" className="btn sm" onClick={() => setOpen(u.id)}>Open</button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function SendFile({ subjects, subject: name, onSubject, onSent }) {
  const subject = subjects.find((s) => s.name === name)?.id || (subjects.length === 1 ? subjects[0].id : '');
  const [files, setFiles] = useState({ q: null, a: null, r: null });
  const [noScheme, setNoScheme] = useState(false); // the teacher has none, so the AI writes it
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  useEffect(() => { setError(''); }, [files, noScheme, subject]);
  const send = async () => {
    setError('');
    if (!subject) return setError('1. Choose the subject.');
    if (!files.q) return setError('2. Choose the file with the questions.');
    if (!files.a && !noScheme) return setError('3. Choose the mark scheme, or tick “I have no mark scheme”.');
    try {
      const read = {};
      for (const part of ['q', 'a', 'r']) {
        if (!files[part] || (part === 'a' && noScheme)) continue;
        setBusy(`Opening ${files[part].name}…`);
        read[part] = await readFile(files[part], (n, all) => setBusy(`Opening ${files[part].name}: page ${n} of ${all}…`), { wordsOnly: part === 'r' });
      }
      const { id } = await api('/teacher/uploads', { method: 'POST', body: { title: files.q.name.replace(/\.[^.]+$/, ''), subject_id: Number(subject) } });
      const pages = Object.entries(read).flatMap(([part, r]) => r.pictures.map((p, i) => [part, i + 1, p]));
      for (const [i, [part, n, blob]] of pages.entries()) {
        setBusy(`Sending page ${i + 1} of ${pages.length}…`);
        await sendPicture(`/teacher/uploads/${id}/pages/${part}/${n}`, blob);
      }
      await api(`/teacher/uploads/${id}/read`, { method: 'POST', body: { words: { q: read.q.words, a: read.a?.words || '', r: read.r?.words || '' } } });
      onSent(id);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy('');
    }
    return undefined;
  };

  return (
    <div className="stack-sm">
      <p className="muted small">The AI turns your files into questions with a mark scheme. You check everything first. Students see nothing until you approve it, and they never get the files.</p>
      <div className="grid paper-steps sources">
        <label><span><b className="source-no">1</b> Subject</span>
          <select value={subject} onChange={(e) => onSubject(subjects.find((s) => String(s.id) === e.target.value)?.name || '')} disabled={Boolean(busy)}>
            <option value="">Choose…</option>{subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
        <label><span><b className="source-no">2</b> Questions</span>
          <input type="file" accept={FILE_TYPES} disabled={Boolean(busy)} onChange={(e) => setFiles({ ...files, q: e.target.files[0] || null })} />
          <span className="label-note">PDF, Word, a photo or text. At most 30 pages.</span>
        </label>
        <div>
          <label><span><b className="source-no">3</b> Mark scheme</span>
            <input type="file" accept={FILE_TYPES} disabled={Boolean(busy) || noScheme} onChange={(e) => setFiles({ ...files, a: e.target.files[0] || null })} />
          </label>
          <label className="check-row small"><input type="checkbox" checked={noScheme} disabled={Boolean(busy)} onChange={(e) => setNoScheme(e.target.checked)} /> I have no mark scheme: the AI writes it</label>
        </div>
        <label><span><b className="source-no">4</b> Examiner report <span className="label-note">(optional)</span></span>
          <input type="file" accept={FILE_TYPES} disabled={Boolean(busy)} onChange={(e) => setFiles({ ...files, r: e.target.files[0] || null })} />
          <span className="label-note">Students read the examiners’ advice after they answer.</span>
        </label>
      </div>
      <p className="muted small">Do not send files with students’ names or other personal details.</p>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="row">
        <button type="button" className="btn primary" onClick={send} disabled={Boolean(busy)}><Icon name="cpu" size={16} /> {busy ? 'Please wait' : 'Make questions'}</button>
        {busy && <span className="muted small" role="status">{busy} Keep this page open.</span>}
      </div>
    </div>
  );
}

// The teacher checks what the AI made: sees each question as students will, with its answer, and corrects it.
export function UploadReview({ id, onUse, onBack, useLabel = 'Approve and use these questions', saveLabel = 'Save and use these questions' }) {
  const [u, setU] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState('');
  const changed = useRef(false);

  const load = useCallback(() => api(`/teacher/uploads/${id}`).then((d) => { setU(d); setError(''); }).catch((e) => setError(e.message)), [id]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (u?.status !== 'reading') return undefined;
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [u?.status, load]);

  // Corrections are saved while the teacher works, so leaving the page loses nothing.
  useEffect(() => {
    if (!changed.current || u?.status !== 'review') return undefined;
    setSaving('Saving…');
    const t = setTimeout(() => {
      changed.current = false;
      api(`/teacher/uploads/${id}`, { method: 'PUT', body: { title: u.title, questions: u.questions } })
        .then(() => setSaving('Saved')).catch((e) => { changed.current = true; setSaving(`Not saved: ${e.message}`); });
    }, 1200);
    return () => clearTimeout(t);
  }, [u, id]);

  const edit = (next) => { changed.current = true; setU((x) => ({ ...x, ...next })); };
  const editQuestion = (key, next) => { changed.current = true; setU((x) => ({ ...x, questions: x.questions.map((q) => (q.key === key ? { ...q, ...next } : q)) })); };

  const act = async (fn) => {
    setError('');
    try { await fn(); } catch (e) { setError(e.message); }
  };
  const approve = () => act(async () => {
    const d = await api(`/teacher/uploads/${id}/approve`, { method: 'POST', body: { title: u.title, questions: u.questions } });
    changed.current = false;
    setU((x) => ({ ...x, status: 'ready' }));
    setSaving('');
    onUse(d.questions, d.title);
  });
  const again = () => act(async () => { await api(`/teacher/uploads/${id}/read`, { method: 'POST', body: {} }); await load(); });
  const remove = async () => (await askYes(`Delete “${u.title}” and its questions?`)) && act(async () => { await api(`/teacher/uploads/${id}`, { method: 'DELETE' }); onBack(); });

  const back = <button type="button" className="btn sm ghost" onClick={onBack}>← Back</button>;
  if (!u) return error ? <div className="stack-sm">{back}<p className="error">{error}</p></div> : <p className="muted">Loading…</p>;
  if (u.status === 'reading') {
    return (
      <div className="stack-sm">{back}
        <p role="status"><Icon name="cpu" size={16} /> <b>The AI is reading “{u.title}”.</b> A long paper takes a few minutes.</p>
        <p className="muted small">You can close this page. The file will be waiting under “Your files”.</p>
        {error && <p className="error">{error}</p>}
      </div>
    );
  }
  if (u.status !== 'review' && u.status !== 'ready') {
    return (
      <div className="stack-sm">{back}
        <p className="error">{u.error || 'This file was not sent completely. Delete it and send it again.'}</p>
        {error && <p className="error">{error}</p>}
        <div className="row">
          {u.status === 'failed' && <button type="button" className="btn primary sm" onClick={again}>Try again</button>}
          <button type="button" className="btn sm ghost" onClick={remove}><Icon name="trash" size={14} /> Delete</button>
        </div>
      </div>
    );
  }

  const marks = u.questions.reduce((t, q) => t + (Number(q.marks) || 0), 0);
  const byAi = u.questions.filter((q) => q.answer_from === 'ai').length;
  const look = u.questions.filter((q) => q.check).length;
  return (
    <div className="stack upload-review" onKeyDown={(e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') e.preventDefault(); }}>
      <div className="row spread">{back}<button type="button" className="btn sm ghost" onClick={remove}><Icon name="trash" size={14} /> Delete file</button></div>
      <label>Title<input value={u.title} maxLength={120} onChange={(e) => edit({ title: e.target.value })} /></label>
      <p><b>{u.questions.length} question{u.questions.length === 1 ? '' : 's'} · {marks} marks.</b> {u.status === 'ready' ? 'Approved. You can still correct them.' : 'Only you can see this. AI can make mistakes, so read every question and answer.'}</p>
      {byAi > 0 && <p className="careful">{byAi === u.questions.length ? 'The AI wrote all the answers' : `The AI wrote ${byAi} of the answers`}, because they were not in your file. Check them carefully.</p>}
      {look > 0 && <p className="careful">{look} question{look === 1 ? ' needs' : 's need'} a closer look. Each has a yellow note.</p>}
      {u.note && <p className="careful">{u.note}</p>}
      {u.questions.map((q) => (
        <ReviewQuestion key={q.key} q={q} upload={u.id} pages={u.pages} onChange={(next) => editQuestion(q.key, next)}
          onRemove={u.status === 'review' ? () => edit({ questions: u.questions.filter((x) => x.key !== q.key) }) : null} />
      ))}
      {error && <p className="error" role="alert">{error}</p>}
      <div className="row upload-bar">
        <button type="button" className="btn primary" onClick={approve} disabled={!u.questions.length}><Icon name="check" size={16} /> {u.status === 'ready' ? saveLabel : useLabel}</button>
        {saving && <span className="muted small" role="status">{saving}</span>}
      </div>
    </div>
  );
}

function ReviewQuestion({ q, upload, pages, onChange, onRemove }) {
  const [editing, setEditing] = useState(false);
  const mcq = q.type === 'multiple-choice';
  const page = q.page > 0 && pages.includes(q.page);
  const picture = page && <Picture src={`upload/${upload}/${q.page}-stem-1.jpg`} alt={`Page ${q.page} of your file`} className="review-page" />;
  return (
    <article className={`card review-q${q.check ? ' look' : ''}`}>
      <header className="row spread">
        <h3>Question {q.label} <span className="badge">{q.marks} mark{Number(q.marks) === 1 ? '' : 's'}</span></h3>
        <div className="row nowrap">
          <button type="button" className="btn sm" onClick={() => setEditing(!editing)} aria-expanded={editing}>{editing ? 'Done' : 'Edit'}</button>
          {onRemove && <button type="button" className="btn sm ghost" onClick={onRemove} aria-label={`Take out question ${q.label}`} title="Take out this question"><Icon name="trash" size={14} /></button>}
        </div>
      </header>
      {q.check && <p className="careful"><b>Look at this:</b> {q.check} <button type="button" className="link" onClick={() => onChange({ check: '' })}>It is fine</button></p>}

      {editing ? (
        <div className="stack-sm">
          <div className="grid paper-steps">
            <label>Number<input value={q.label} maxLength={20} onChange={(e) => onChange({ label: e.target.value })} /></label>
            <label>Marks<input type="number" min={1} max={100} value={q.marks} onChange={(e) => onChange({ marks: e.target.value === '' ? '' : Number(e.target.value) })} /></label>
            <label>Type<select value={q.type} onChange={(e) => onChange({ type: e.target.value })}>{TYPES.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
          </div>
          <label>Text to read first <span className="label-note">(optional)</span><textarea rows={4} value={q.context} onChange={(e) => onChange({ context: e.target.value })} /></label>
          <label>Question<textarea rows={6} value={q.prompt} onChange={(e) => onChange({ prompt: e.target.value })} /></label>
        </div>
      ) : (
        <>
          {q.needs_picture && picture}
          {q.context && <div className="review-context"><Markdown>{q.context}</Markdown></div>}
          <Markdown>{q.prompt}</Markdown>
        </>
      )}

      {page && (
        <label className="row nowrap review-check">
          <input type="checkbox" checked={q.needs_picture} onChange={(e) => onChange({ needs_picture: e.target.checked })} />
          <span>Show page {q.page} of the file to students with this question{q.needs_picture && <b> (check that no answers are on that page)</b>}</span>
        </label>
      )}
      {page && !q.needs_picture && <details><summary>Compare with page {q.page} of your file</summary>{picture}</details>}

      <div className="review-answer">
        <p className="small"><b>Mark scheme</b> <span className="muted">(hidden from students)</span> <span className={`badge ${q.answer_from === 'ai' ? 'warn' : 'ok'}`}>{q.answer_from === 'ai' ? 'Written by AI' : q.answer_from === 'teacher' ? 'Corrected by you' : 'From your file'}</span></p>
        {editing ? (
          <div className="stack-sm">
            {mcq
              ? <label>Right letter<select value={q.answer} onChange={(e) => onChange({ answer: e.target.value, answer_from: 'teacher' })}><option value="">Choose…</option>{['A', 'B', 'C', 'D'].map((l) => <option key={l}>{l}</option>)}</select></label>
              : <label>Model answer<textarea rows={4} value={q.answer} onChange={(e) => onChange({ answer: e.target.value, answer_from: 'teacher' })} /></label>}
            <label>{mcq ? 'Why it is right' : 'Mark scheme'} {!mcq && <span className="label-note">(one point on each line)</span>}
              <textarea rows={mcq ? 2 : 5} value={q.points.join('\n')} onChange={(e) => onChange({ points: e.target.value.split('\n'), answer_from: 'teacher' })} />
            </label>
            {q.examiner !== undefined && <label>Examiner report <span className="label-note">(optional)</span><textarea rows={3} value={q.examiner} onChange={(e) => onChange({ examiner: e.target.value })} /></label>}
          </div>
        ) : (
          <>
            {q.answer && (q.type === 'code' && !q.answer.includes('```') ? <pre><code>{q.answer}</code></pre> : <Markdown>{q.answer}</Markdown>)}
            <ul>{q.points.filter((p) => p.trim()).map((p, i) => <li key={i}>{p}</li>)}</ul>
            <ExaminerNote text={q.examiner} />
          </>
        )}
      </div>
    </article>
  );
}
