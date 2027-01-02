import { useEffect, useMemo, useState } from 'react';
import { day } from '../../lib/catalog.js';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { isAdmin, useAuth } from '../../lib/auth.jsx';
import Icon from '../../components/Icon.jsx';
import { usePapers } from '../../lib/papers.js';
import { formatDate } from '../student/MyAssignments.jsx';
import PastPaperPicker from '../../components/PastPaperPicker.jsx';
import TopicPicker from '../../components/TopicPicker.jsx';
import UploadQuestions from '../../components/UploadQuestions.jsx';
import { lineOf } from '../../lib/subjects.js';
import { TimeLimitInput, suggestedMinutes } from '../../components/Clock.jsx';

// Teacher: every assignment they set, and a form to set a new one.
export default function TeacherAssignments() {
  const { user } = useAuth();
  const [list, setList] = useState(null);
  // ?new=practice&paper=35&topics=3,4&students=12,15 opens the form with these already chosen (from the statistics).
  const [params, setParams] = useSearchParams();
  const numbers = (k) => (params.get(k) || '').split(',').map(Number).filter((n) => Number.isInteger(n) && n > 0);
  const [start] = useState(() => params.get('new') && { paper: params.get('paper') || '', topics: numbers('topics'), students: numbers('students') });
  const [creating, setCreating] = useState(start ? 'practice' : false);
  const cancel = () => { setCreating(false); if (params.size) setParams({}, { replace: true }); };
  const [error, setError] = useState('');
  const [only, setOnly] = useState(''); // one subject, or all of them

  const load = () => api('/teacher/assignments').then((d) => setList(d.assignments)).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  if (error) return <p className="error">{error}</p>;
  if (!list) return <p className="muted">Loading…</p>;

  // One list for each subject. Work with questions of more than one subject has a list of its own.
  const groups = new Map();
  for (const a of list) { const name = a.subjects?.length === 1 ? a.subjects[0] : 'More than one subject'; groups.set(name, [...(groups.get(name) || []), a]); }
  const names = [...groups.keys()].sort((a, b) => (a === 'More than one subject') - (b === 'More than one subject') || a.localeCompare(b));
  const shown = groups.has(only) ? [only] : names;

  return (
    <div className="stack-lg">
      <section className="card hero-card">
        <div className="row spread">
          <div>
            <h1>Assignments</h1>
            <p className="muted">{isAdmin(user) ? 'Every teacher\'s assignments and mock exams.' : 'Practice quizzes and timed mock exams for your students.'}</p>
          </div>
          {!creating && (
            <button type="button" className="btn primary" onClick={() => setCreating('choose')}>Add exam</button>
          )}
        </div>
      </section>

      {creating === 'choose' && (
        <section className="card stack">
          <h2>What do you want to add?</h2>
          <ul className="plain lrows exam-kinds">
            {[['practice', 'list', 'Quiz', 'Homework or a short test. Each answer is marked straight away.'],
              ['mock', 'clock', 'Mock exam', 'Timed like the real exam. Students see the marks when you release them.']].map(([kind, icon, name, text]) => (
              <li key={kind}>
                <button type="button" className="bare lrow-card" onClick={() => setCreating(kind)}>
                  <Icon name={icon} size={20} /><span className="lrow-text grow"><b>{name}</b><small>{text}</small></span>
                </button>
              </li>
            ))}
          </ul>
          <div className="row"><button type="button" className="btn ghost" onClick={() => setCreating(false)}>Cancel</button></div>
        </section>
      )}
      {creating && creating !== 'choose' && <NewAssignment kind={creating} start={start} onCancel={cancel} />}

      {list.length === 0 && <section className="card"><p className="muted">No assignments yet. Press “Add exam” to set one.</p></section>}
      {names.length > 1 && (
        <div className="chips small-chips subject-filter" role="group" aria-label="Subject">
          <button type="button" className="btn" aria-pressed={!groups.has(only)} onClick={() => setOnly('')}>All <span className="small">{list.length}</span></button>
          {names.map((name) => <button key={name} type="button" className={`btn subject-theme line-${lineOf(name)}${groups.get(name)[0].subjects?.length === 1 ? '' : ' mixed'}`} aria-pressed={only === name} onClick={() => setOnly(name)}><i className="subject-dot" /> {name} <span className="small">{groups.get(name).length}</span></button>)}
        </div>
      )}
      {shown.map((name) => (
        <section key={name} className={`card subject-list subject-theme line-${lineOf(name)}${groups.get(name)[0].subjects?.length === 1 ? '' : ' mixed'}`}>
          <h2>{name} <span className="small">{groups.get(name).length}</span></h2>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Title</th><th>Type</th>{isAdmin(user) && <th>Teacher</th>}<th>Questions</th><th>Due</th><th>Started</th><th>Handed in</th><th>Set</th>
                </tr>
              </thead>
              <tbody>
                {groups.get(name).map((a) => (
                  <tr key={a.id}>
                    <td><Link to={`/teacher/assignments/${a.id}`}><b>{a.title}</b></Link></td>
                    <td>{a.kind === 'mock'
                      ? <span className="row nowrap"><span className="badge">Mock · {a.time_limit_min} min</span>{a.results_released_at ? <span className="badge ok">Results out</span> : a.submitted > 0 ? <span className="badge warn">To mark</span> : null}</span>
                      : <span className="muted">Quiz</span>}</td>
                    {isAdmin(user) && <td>{a.teacher_name}</td>}
                    <td>{a.questions} · {a.marks} marks</td>
                    <td>{a.due_at ? formatDate(a.due_at) : <span className="muted">—</span>}</td>
                    <td>{a.started} / {a.students}</td>
                    <td><span className={`badge ${a.students && a.submitted === a.students ? 'ok' : ''}`}>{a.submitted} / {a.students}</span></td>
                    <td className="muted small">{day(a.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}

function NewAssignment({ kind: startKind = 'practice', start, onCancel }) {
  const navigate = useNavigate();
  const every = usePapers();
  // The subject comes first: it sets the colour of the form, and every way to choose questions offers only that subject.
  const subjects = useMemo(() => [...new Set((every || []).map((p) => p.subject_name))].sort(), [every]);
  const given = start?.paper && every?.find((p) => String(p.number) === start.paper)?.subject_name;
  const [chosen, setSubject] = useState('');
  const subject = chosen || given || (subjects.length === 1 ? subjects[0] : '');
  const papers = useMemo(() => every && every.filter((p) => p.subject_name === subject), [every, subject]);
  const [form, setForm] = useState({ title: '', instructions: '', due_at: '' });
  const [kind, setKind] = useState(startKind);
  // The time limit. A mock exam uses the suggestion until the teacher types their own; homework has none unless they do.
  const [minutes, setMinutes] = useState('');
  const [picked, setPicked] = useState([]); // questions, in the order chosen
  const [source, setSource] = useState('topic'); // where questions come from: topic, paper, file or pick
  const [exam, setExam] = useState(null); // the whole past paper that was chosen
  const [autoTitle, setAutoTitle] = useState('');
  const [studentIds, setStudentIds] = useState(start?.students || []);
  const [students, setStudents] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/teacher/students')
      .then((d) => {
        const list = d.students.filter((s) => s.status === 'approved');
        setStudents(list);
        setStudentIds((now) => now.filter((id) => list.some((s) => s.id === id)));
      })
      .catch((e) => setError(e.message));
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!picked.length) return setError('Pick at least one question.');
    if (!studentIds.length) return setError('Pick at least one student.');
    setSaving(true);
    setError('');
    try {
      const { id } = await api('/teacher/assignments', {
        method: 'POST',
        body: {
          title: form.title,
          instructions: form.instructions,
          due_at: form.due_at ? new Date(form.due_at).toISOString() : null,
          kind,
          time_limit_min: kind === 'mock' ? Number(minutes || suggested) : minutes ? Number(minutes) : null,
          question_ids: picked.map((q) => q.id),
          student_ids: studentIds,
        },
      });
      navigate(`/teacher/assignments/${id}`);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  const totalMarks = picked.reduce((t, q) => t + (q.marks || 0), 0);
  // A whole past paper gets the time of the real exam.
  const whole = exam && picked.length === exam.count && picked.every((q) => q.exam_code === exam.code);
  const suggested = (whole && exam.minutes) || suggestedMinutes(totalMarks);

  // Adds a set of questions; replaces(question) is true for the ones they take the place of. The set's name becomes the title, unless the teacher wrote their own.
  const addAll = (questions, name, replaces) => {
    const ids = new Set(questions.map((q) => q.id));
    setPicked((now) => [...now.filter((q) => !ids.has(q.id) && !replaces?.(q)), ...questions]);
    setForm((f) => (!f.title.trim() || f.title === autoTitle ? { ...f, title: name } : f));
    setAutoTitle(name);
  };

  return (
    <form className={`card stack exam-form${subject ? ` subject-theme line-${lineOf(subject)}` : ''}`} onSubmit={submit}>
      <h2>{kind === 'mock' ? 'New mock exam' : 'New quiz'}{subject && <span>{subject}</span>}</h2>
      <div className="seg" role="group" aria-label="Type">
        <button type="button" aria-pressed={kind === 'practice'} className={kind === 'practice' ? 'on' : ''} onClick={() => setKind('practice')}>Quiz</button>
        <button type="button" aria-pressed={kind === 'mock'} className={kind === 'mock' ? 'on' : ''} onClick={() => setKind('mock')}>Mock exam</button>
      </div>
      <p className="muted small">
        {kind === 'mock'
          ? 'Sat like the real exam: timed, no mark scheme and no marking while it runs. Answers lock when time is up. The AI suggests a mark for each answer, you confirm or change it, then release the results.'
          : 'Students answer at their own pace, or against the clock if you set a time limit. The AI marker or the students mark each answer, and you can check it.'}
      </p>
      {subjects.length > 1 && (
        <fieldset className="pick">
          <legend>Subject</legend>
          <div className="chips small-chips">
            {subjects.map((s) => <button key={s} type="button" className={`btn subject-theme line-${lineOf(s)}`} aria-pressed={subject === s} onClick={() => setSubject(s)}><i className="subject-dot" /> {s}</button>)}
          </div>
        </fieldset>
      )}
      <div className="grid two">
        <label>Title<input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder={kind === 'mock' ? 'e.g. Paper 1 mock – March' : 'e.g. Week 5 – Networks quiz'} required /></label>
        {kind === 'mock' && (
          <label>Time limit (minutes)
            <input type="number" min={5} max={300} value={minutes} placeholder={String(suggested)} onChange={(e) => setMinutes(e.target.value)} />
            <span className="label-note">{totalMarks ? whole && exam.minutes ? `The real exam: ${suggested} min` : `${totalMarks} marks picked · suggested ${suggested} min` : 'Pick questions to get a suggestion'}</span>
          </label>
        )}
        {kind === 'practice' && <TimeLimitInput value={minutes} onChange={setMinutes} marks={totalMarks} suggested={suggested} />}
        <label>Due <span className="label-note">(optional)</span><input type="datetime-local" value={form.due_at} onChange={(e) => setForm({ ...form, due_at: e.target.value })} /></label>
      </div>
      <label>Instructions <span className="label-note">(optional)</span>
        <textarea rows={3} value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} placeholder="What students should do, e.g. answer without notes in 30 minutes." />
      </label>

      <div className="stack">
        <p className="form-section"><Icon name="book" /> Questions</p>
        <div className="seg" role="group" aria-label="Where the questions come from">
          {[['topic', 'By topic and year'], ['paper', 'Whole past paper'], ['file', 'Upload a file'], ['pick', 'One by one']].map(([key, name]) => (
            <button key={key} type="button" aria-pressed={source === key} className={source === key ? 'on' : ''} onClick={() => setSource(key)}>{name}</button>
          ))}
        </div>
        {!subject && source !== 'file' && subjects.length > 1 && <p className="muted">Choose the subject first.</p>}
        {subject && source === 'topic' && <TopicPicker key={subject} papers={papers} start={subject === given ? start : undefined} picked={picked} onPick={(questions, name, old) => addAll(questions, name, (q) => old.includes(q.id))} />}
        {subject && source === 'paper' && <PastPaperPicker key={subject} papers={papers} onPick={(questions, e) => { addAll(questions, e.label, (q) => exam && q.exam_code === exam.code); setExam({ ...e, count: questions.length }); }} />}
        {subject && source === 'pick' && <QuestionPicker key={subject} papers={papers} picked={picked} setPicked={setPicked} />}
        {source === 'file' && <UploadQuestions subject={subject} onSubject={setSubject} onUse={(questions, name) => addAll(questions, name)} />}
        {exam?.choice && whole && <p className="careful">In the real exam students choose some of these questions. Here they get all of them, so take out the ones you do not want.</p>}
        <Chosen picked={picked} setPicked={setPicked} />
      </div>
      <StudentPicker students={students} selected={studentIds} setSelected={setStudentIds} />

      {error && <p className="error">{error}</p>}
      <div className="row">
        <button type="submit" className="btn primary" disabled={saving}>{saving ? 'Saving…' : `${kind === 'mock' ? 'Set mock exam' : 'Set quiz'} (${picked.length} question${picked.length === 1 ? '' : 's'}, ${totalMarks} marks, ${studentIds.length} student${studentIds.length === 1 ? '' : 's'})`}</button>
        <button type="button" className="btn ghost" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

// The questions of the assignment so far.
function Chosen({ picked, setPicked }) {
  if (!picked.length) return <p className="muted small">No questions chosen yet.</p>;
  const marks = picked.reduce((t, q) => t + q.marks, 0);
  return (
    <details className="chosen" open={picked.length <= 12}>
      <summary><b>Chosen: {picked.length} question{picked.length === 1 ? '' : 's'} · {marks} marks</b></summary>
      <ol>
        {picked.map((q) => (
          <li key={q.id}>
            <span className="row spread nowrap">
              <span className="small">{q.exam_label ? `${q.exam_label} · ` : ''}Q{q.label} <span className="muted">({q.marks}) {q.preview?.replaceAll('**', '').slice(0, 80)}</span></span>
              <button type="button" className="btn sm ghost" onClick={() => setPicked(picked.filter((x) => x.id !== q.id))} aria-label={`Take out question ${q.label}`} title="Take out"><Icon name="x" size={14} /></button>
            </span>
          </li>
        ))}
      </ol>
      <button type="button" className="btn sm" onClick={() => setPicked([])}>Take out all</button>
    </details>
  );
}

// Browse a paper and chapter and tick the questions to include.
function QuestionPicker({ papers, picked, setPicked }) {
  const [paper, setPaper] = useState('');
  const [chapter, setChapter] = useState('');
  const [search, setSearch] = useState('');
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!paper && papers?.length) setPaper(String(papers[0].number));
  }, [papers, paper]);

  useEffect(() => {
    if (!paper) return;
    setLoading(true);
    const params = new URLSearchParams();
    if (chapter) params.set('chapter', chapter);
    if (search.trim()) params.set('search', search.trim());
    const t = setTimeout(() => {
      api(`/papers/${paper}/questions?${params}`)
        .then((d) => setQuestions(d.questions))
        .catch(() => setQuestions([]))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(t);
  }, [paper, chapter, search]);

  const current = papers?.find((p) => String(p.number) === paper);
  const pickedIds = new Set(picked.map((q) => q.id));
  const toggle = (q) => setPicked(pickedIds.has(q.id)
    ? picked.filter((x) => x.id !== q.id)
    : [...picked, { ...q, paper_label: current?.label }]);

  return (
    <div className="stack">
      <div className="toolbar">
        <select value={paper} onChange={(e) => { setPaper(e.target.value); setChapter(''); }}>
          {(papers || []).map((p) => <option key={p.number} value={p.number}>{p.label} · {p.title}</option>)}
        </select>
        <select value={chapter} onChange={(e) => setChapter(e.target.value)}>
          <option value="">All chapters</option>
          {(current?.chapters || []).map((c) => <option key={c.number} value={c.number}>{c.number}. {c.name}</option>)}
        </select>
        <span className="search-box"><Icon name="search" /><input type="search" placeholder="Search questions" value={search} onChange={(e) => setSearch(e.target.value)} /></span>
      </div>
        <div>
          <p className="muted small">{loading ? 'Loading…' : `${questions.length} question${questions.length === 1 ? '' : 's'} found`}</p>
          <ul className="plain criteria" style={{ maxHeight: 360, overflowY: 'auto' }}>
            {questions.slice(0, 200).map((q) => (
              <li key={q.id}>
                <label className={pickedIds.has(q.id) ? 'checked' : ''}>
                  <input type="checkbox" checked={pickedIds.has(q.id)} onChange={() => toggle(q)} />
                  <span>
                    <b>{q.exam_label} · Q{q.label}</b> <span className="muted small">· {q.marks} mark{q.marks === 1 ? '' : 's'} · {q.subtopic}</span>
                    <br /><span className="muted small">{q.preview}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </div>
    </div>
  );
}

// Tick whole classes or single students.
export function StudentPicker({ students, selected, setSelected, exclude = [] }) {
  const available = useMemo(() => (students || []).filter((s) => !exclude.includes(s.id)), [students, exclude]);
  const classes = useMemo(() => {
    const map = new Map();
    for (const s of available) map.set(s.class_name, [...(map.get(s.class_name) || []), s]);
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [available]);
  const has = new Set(selected);
  const toggleOne = (id) => setSelected(has.has(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  const toggleClass = (list) => {
    const all = list.every((s) => has.has(s.id));
    const ids = list.map((s) => s.id);
    setSelected(all ? selected.filter((x) => !ids.includes(x)) : [...new Set([...selected, ...ids])]);
  };

  return (
    <div className="stack">
      <p className="form-section"><Icon name="users" /> Students</p>
      {!students ? <p className="muted">Loading…</p> : available.length === 0 ? <p className="muted">No approved students to choose from.</p> : (
        <div className="grid three">
          {classes.map(([name, list]) => (
            <div key={name} className="pending-row" style={{ display: 'block' }}>
              <label className="row nowrap" style={{ fontWeight: 700 }}>
                <input type="checkbox" checked={list.every((s) => has.has(s.id))} onChange={() => toggleClass(list)} />
                Class {name || '(none)'} <span className="muted small">· {list.length}</span>
              </label>
              <ul className="plain" style={{ marginTop: 6 }}>
                {list.map((s) => (
                  <li key={s.id}>
                    <label className="row nowrap" style={{ fontWeight: 400 }}>
                      <input type="checkbox" checked={has.has(s.id)} onChange={() => toggleOne(s.id)} />
                      {s.name} <span className="muted small">@{s.username}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
