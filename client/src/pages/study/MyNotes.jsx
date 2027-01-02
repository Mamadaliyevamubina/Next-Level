import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, sendPicture } from '../../lib/api.js';
import { isStudent, useAuth } from '../../lib/auth.jsx';
import { day } from '../../lib/catalog.js';
import { readFile } from '../../lib/readFile.js';
import Icon from '../../components/Icon.jsx';
import SharedNote, { NotePage, forgetPages } from '../../components/SharedNote.jsx';
import { askYes } from '../../components/Ask.jsx';

const STATUS = {
  reading: ['AI is reading', ''], review: ['Check and send', 'warn'], waiting: ['With your teacher', ''], ready: ['On the site', 'ok'], failed: ['Not read', 'bad'],
};
const topicName = (t) => [t.code !== 'skills' && t.code, t.title].filter(Boolean).join(' ');

// Notes that a student or teacher shares: send photos or a file, check what the AI made of them, and see what happened to them.
export default function MyNotes() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api('/note-uploads').then(setData).catch((e) => setError(e.message)); }, []);
  const student = isStudent(user);
  const row = (u, badge) => (
    <li key={u.id}>
      <span className="grow"><b>{u.title}</b> <span className="muted small">{u.writer ? `${u.writer} · ` : ''}{u.subject_name} · {day(u.sent_at || u.created_at)}{u.parts > 0 && ` · ${u.parts} topic${u.parts === 1 ? '' : 's'}`}</span></span>
      {badge && <span className={`badge ${badge[1]}`}>{badge[0]}</span>}
      <Link to={`/my-notes/${u.id}`} className={`btn sm${u.writer ? ' primary' : ''}`}>{u.writer ? 'Check' : 'Open'}</Link>
    </li>
  );
  const badgeOf = (u) => (u.status === 'review' && u.comment ? ['Sent back to you', 'warn'] : u.status === 'review' && !student ? ['Check and publish', 'warn'] : u.status === 'waiting' && !student ? ['Waiting', ''] : STATUS[u.status]);

  return (
    <div className="stack-lg">
      <header className="study-head">
        <nav className="crumbs small" aria-label="Where this page is"><Link to="/revise">Revise</Link> › Shared notes</nav>
        <h1>Share your notes</h1>
        <p className="muted">{student
          ? 'Take photos of your notes and drawings. They are typed out and put under the right topics. When your teacher approves them, everyone in the subject can revise from them.'
          : 'Send photos or a file of notes. They are typed out and put under the right topics. Students’ notes wait here for your approval.'}</p>
      </header>
      {error && <p className="error">{error}</p>}
      {!data && !error && <p className="muted">Loading…</p>}
      {data?.waiting.length > 0 && (
        <section className="card stack-sm">
          <h2>Waiting for your approval</h2>
          <ul className="plain own-files">{data.waiting.map((u) => row(u))}</ul>
        </section>
      )}
      {data && (
        <section className="card">
          <h2>New notes</h2>
          {data.ai ? <SendNotes subjects={data.subjects} max={data.max_pages} onSent={(id) => navigate(`/my-notes/${id}`)} />
            : <p className="careful">The AI is switched off, so it cannot read notes now. Try again later.</p>}
        </section>
      )}
      {data?.uploads.length > 0 && (
        <section className="card stack-sm">
          <h2>Your notes</h2>
          <ul className="plain own-files">{data.uploads.map((u) => row(u, badgeOf(u)))}</ul>
        </section>
      )}
    </div>
  );
}

function SendNotes({ subjects, max, onSent }) {
  const [subject, setSubject] = useState(subjects.length === 1 ? String(subjects[0].id) : '');
  const [title, setTitle] = useState('');
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const send = async () => {
    setError('');
    if (!subject) return setError('Choose the subject.');
    if (!files.length) return setError('Choose your photos or a file.');
    try {
      const pictures = [];
      let words = '';
      for (const [i, file] of files.entries()) {
        setBusy(`Opening ${file.name} (${i + 1} of ${files.length})…`);
        const r = await readFile(file, (n, all) => setBusy(`Opening ${file.name}: page ${n} of ${all}…`));
        pictures.push(...r.pictures);
        if (r.words.trim()) words += `${files.length > 1 ? `=== ${file.name} ===\n` : ''}${r.words}\n\n`;
        if (pictures.length > max) throw new Error(`At most ${max} pages can be sent at once. Send the rest separately.`);
      }
      const { id } = await api('/note-uploads', { method: 'POST', body: { title: title.trim(), subject_id: Number(subject) } });
      for (const [i, blob] of pictures.entries()) {
        setBusy(`Sending page ${i + 1} of ${pictures.length}…`);
        await sendPicture(`/note-uploads/${id}/pages/${i + 1}`, blob);
      }
      await api(`/note-uploads/${id}/read`, { method: 'POST', body: { words } });
      onSent(id);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy('');
    }
    return undefined;
  };
  const add = (e) => { setFiles([...files, ...e.target.files]); e.target.value = ''; };

  return (
    <div className="stack-sm">
      <div className="grid paper-steps">
        <label>Subject
          <select value={subject} onChange={(e) => setSubject(e.target.value)} disabled={Boolean(busy)}>
            <option value="">Choose…</option>{subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
        <label>Name (optional)
          <input value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} disabled={Boolean(busy)} placeholder="Cells and transport" />
        </label>
        <label>Photos or a file
          <input type="file" multiple accept="image/*,.pdf,.docx,.txt" onChange={add} disabled={Boolean(busy)} />
          <span className="label-note">Photos, PDF or Word. At most {max} pages.</span>
        </label>
      </div>
      {files.length > 0 && (
        <ol className="chosen-files">
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`}>{f.name} <button type="button" className="link small" disabled={Boolean(busy)} onClick={() => setFiles(files.filter((_, n) => n !== i))} aria-label={`Take out ${f.name}`}>Take out</button></li>
          ))}
        </ol>
      )}
      <p className="muted small">Send only notes you made yourself, not pages of a book. No photos of people, and no phone numbers or addresses. Good light and a flat page make them easier to read.</p>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="row">
        <button type="button" className="btn primary" onClick={send} disabled={Boolean(busy)}>{busy ? 'Please wait' : 'Send my notes'}</button>
        {busy && <span className="muted small" role="status">{busy} Keep this page open.</span>}
      </div>
    </div>
  );
}

// One set of notes: the writer checks what the AI made and sends it; a teacher of the subject approves it or sends it back.
export function NotesReview() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [u, setU] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState('');
  const [back, setBack] = useState(null); // the teacher's words when sending the notes back
  const changed = useRef(false);
  const student = isStudent(user);

  const load = useCallback(() => api(`/note-uploads/${id}`).then((d) => { setU(d); setError(''); }).catch((e) => setError(e.message)), [id]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (u?.status !== 'reading') return undefined;
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [u?.status, load]);

  // Corrections are saved while people work, so leaving the page loses nothing. Approved notes change only with Save.
  useEffect(() => {
    if (!changed.current || !['review', 'waiting'].includes(u?.status)) return undefined;
    setSaving('Saving…');
    const t = setTimeout(() => {
      changed.current = false;
      api(`/note-uploads/${id}`, { method: 'PUT', body: { title: u.title, parts: u.parts } })
        .then(() => setSaving('Saved')).catch((e) => { changed.current = true; setSaving(`Not saved: ${e.message}`); });
    }, 1200);
    return () => clearTimeout(t);
  }, [u, id]);

  const edit = (next) => { changed.current = true; setU((x) => ({ ...x, ...next })); };
  const editPart = (key, next) => edit({ parts: u.parts.map((p) => (p.key === key ? { ...p, ...next } : p)) });
  const act = async (fn) => { setError(''); try { await fn(); } catch (e) { setError(e.message); } };
  const post = (what, body, done) => act(async () => {
    changed.current = false;
    await api(`/note-uploads/${id}/${what}`, { method: 'POST', body });
    setBack(null);
    await load();
    setSaving(done);
    window.scrollTo(0, 0);
  });
  const remove = async () => (await askYes(`Delete “${u.title}”${u.status === 'ready' ? '? It also goes from the topic pages' : ''}?`))
    && act(async () => { await api(`/note-uploads/${id}`, { method: 'DELETE' }); forgetPages(id); navigate('/my-notes'); });

  const crumbs = <nav className="crumbs small" aria-label="Where this page is"><Link to="/revise">Revise</Link> › <Link to="/my-notes">Shared notes</Link></nav>;
  if (!u) return <div className="stack">{crumbs}{error ? <p className="error">{error}</p> : <p className="muted">Loading…</p>}</div>;
  const deleteButton = <button type="button" className="btn sm ghost" onClick={remove}><Icon name="trash" size={14} /> Delete</button>;
  if (u.status === 'reading') {
    return (
      <div className="stack">{crumbs}
        <section className="card stack-sm">
          <h1>{u.title}</h1>
          <p role="status"><b>Your notes are being read and sorted into topics.</b> This takes a minute or two.</p>
          <p className="muted small">You can close this page. The notes will be waiting under “Shared notes”.</p>
          {error && <p className="error">{error}</p>}
        </section>
      </div>
    );
  }
  if (u.status === 'failed' || u.status === 'new') {
    return (
      <div className="stack">{crumbs}
        <section className="card stack-sm">
          <h1>{u.title}</h1>
          <p className="error">{u.error || 'These notes were not sent completely. Delete them and send them again.'}</p>
          {error && <p className="error">{error}</p>}
          <div className="row">
            {u.status === 'failed' && <button type="button" className="btn primary sm" onClick={() => post('read', {}, '')}>Try again</button>}
            {deleteButton}
          </div>
        </section>
      </div>
    );
  }

  const n = u.parts.length;
  const noTopic = u.parts.filter((p) => p.chapter < 0).length;
  const what = {
    review: u.decides ? 'Only you can see this. Check it, then publish it.' : 'Only you can see this. Check that everything is right, then send it to your teacher.',
    waiting: u.decides ? `From ${u.writer}. Students see it after you approve it.` : 'Your teacher is checking these notes. You get a message in the bell.',
    ready: u.decides ? 'On the topic pages. You can still correct it.' : 'Approved. Your notes are on the topic pages. Thank you!',
  }[u.status];
  return (
    <div className="stack upload-review" onKeyDown={(e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') e.preventDefault(); }}>
      <div className="row spread">{crumbs}{deleteButton}</div>
      <header>
        <h1>{u.title}</h1>
        <p><b>{u.subject_name} · {n} topic{n === 1 ? '' : 's'}.</b> {what}</p>
      </header>
      {u.comment && <p className="careful"><b>Your teacher wrote:</b> {u.comment}</p>}
      {u.note && u.status !== 'ready' && <p className="careful">{u.note}</p>}
      {u.can_edit && noTopic > 0 && <p className="careful">{noTopic} part{noTopic === 1 ? ' has' : 's have'} no topic yet. Choose one.</p>}
      {u.parts.map((p) => (
        <Part key={p.key} p={p} u={u} onChange={(next) => editPart(p.key, next)} onRemove={n > 1 ? () => edit({ parts: u.parts.filter((x) => x.key !== p.key) }) : null} />
      ))}
      {error && <p className="error" role="alert">{error}</p>}
      {u.can_edit && (
        <div className="upload-bar stack-sm">
          {back !== null && (
            <label>What should {u.writer} change?
              <textarea rows={2} value={back} maxLength={500} autoFocus onChange={(e) => setBack(e.target.value)} />
            </label>
          )}
          <div className="row">
            {back !== null ? (
              <>
                <button type="button" className="btn primary" disabled={!back.trim()} onClick={() => post('return', { comment: back }, 'Sent back')}>Send back</button>
                <button type="button" className="btn ghost" onClick={() => setBack(null)}>Cancel</button>
              </>
            ) : (
              <>
                {u.decides
                  ? <button type="button" className="btn primary" onClick={() => post('approve', { title: u.title, parts: u.parts }, u.status === 'ready' ? 'Saved' : 'Published on the topic pages')}><Icon name="check" size={16} /> {u.status === 'ready' ? 'Save' : u.status === 'waiting' ? 'Approve' : 'Publish'}</button>
                  : <button type="button" className="btn primary" onClick={() => post('send', { title: u.title, parts: u.parts }, 'Sent to your teacher')}>Send to my teacher</button>}
                {u.status === 'waiting' && !u.mine && <button type="button" className="btn" onClick={() => setBack('')}>Send back</button>}
              </>
            )}
            {saving && <span className="muted small" role="status">{saving}</span>}
          </div>
        </div>
      )}
      {!u.can_edit && saving && <p className="ok-text" role="status">{saving}</p>}
      {u.status === 'ready' && !student && !u.can_edit && <Link to="/notes">All notes</Link>}
    </div>
  );
}

function Part({ p, u, onChange, onRemove }) {
  const [editing, setEditing] = useState(false);
  const topic = u.topics.find((t) => t.chapter === p.chapter);
  const draw = (i, next) => onChange({ drawings: p.drawings.map((d, n) => (n === i ? { ...d, ...next } : d)) });
  const whole = (d) => d.left === 0 && d.top === 0 && d.right === 1000 && d.bottom === 1000;
  return (
    <article className={`card review-q${u.can_edit && (p.check || p.chapter < 0) ? ' look' : ''}`}>
      <header className="row spread">
        {u.can_edit ? (
          <label className="part-topic">Topic
            <select value={p.chapter} onChange={(e) => onChange({ chapter: Number(e.target.value) })}>
              {p.chapter < 0 && <option value={-1}>Choose the topic…</option>}
              {u.topics.map((t) => <option key={t.chapter} value={t.chapter}>{topicName(t)}</option>)}
            </select>
          </label>
        ) : u.status === 'ready' && topic ? <Link to={`/notes/${u.subject_id}/${p.chapter}`}>{topicName(topic)}</Link> : <span className="muted">{topic && topicName(topic)}</span>}
        {u.can_edit && (
          <div className="row nowrap">
            <button type="button" className="btn sm" onClick={() => setEditing(!editing)} aria-expanded={editing}>{editing ? 'Done' : 'Edit'}</button>
            {onRemove && <button type="button" className="btn sm ghost" onClick={onRemove} aria-label={`Take out ${p.title}`} title="Take out this part"><Icon name="trash" size={14} /></button>}
          </div>
        )}
      </header>
      {p.check && u.can_edit && <p className="careful"><b>Look at this:</b> {p.check} <button type="button" className="link" onClick={() => onChange({ check: '' })}>It is fine</button></p>}
      {editing ? (
        <div className="stack-sm">
          <label>Title<input value={p.title} maxLength={150} onChange={(e) => onChange({ title: e.target.value })} /></label>
          <label>Text <span className="label-note">(## heading, - list, **bold**{p.drawings.length > 0 && ', [drawing 1] is where the drawing goes'})</span>
            <textarea rows={14} value={p.body} onChange={(e) => onChange({ body: e.target.value })} /></label>
          {p.drawings.map((d, i) => (
            <fieldset key={i} className="drawing-edit">
              <legend>Drawing {i + 1}</legend>
              <label>Words under it<input value={d.caption} maxLength={200} onChange={(e) => draw(i, { caption: e.target.value })} /></label>
              <label className="row nowrap review-check"><input type="checkbox" checked={!d.hidden} onChange={(e) => draw(i, { hidden: !e.target.checked })} /><span>Show this drawing</span></label>
              {!whole(d) && <button type="button" className="link small" onClick={() => draw(i, { left: 0, top: 0, right: 1000, bottom: 1000 })}>It is cut wrongly: show the whole page</button>}
            </fieldset>
          ))}
        </div>
      ) : (
        <div className="note-text shared-text"><h2>{p.title}</h2><SharedNote upload={u.id} body={p.body} drawings={p.drawings} /></div>
      )}
      <Originals upload={u.id} pages={p.pages} />
    </article>
  );
}

// The photos the typed note was made from. They load only when opened.
export function Originals({ upload, pages }) {
  const [open, setOpen] = useState(false);
  if (!pages.length) return null;
  return (
    <details onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>See the original page{pages.length === 1 ? '' : 's'}</summary>
      {open && pages.map((n) => <NotePage key={n} upload={upload} page={n} />)}
    </details>
  );
}
