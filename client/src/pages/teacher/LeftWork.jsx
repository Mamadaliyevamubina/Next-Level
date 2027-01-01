import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { dayTime } from '../../lib/catalog.js';
import { leftWords } from '../../lib/left.js';

// A student left the page, or tried to copy or paste, during timed work. Nothing was blocked: their teacher of the subject
// reads what happened and decides here. Also open to that teacher when somebody else set the work.
export default function LeftWork() {
  const { id, studentId } = useParams();
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const path = `/teacher/assignments/${id}/students/${studentId}`;

  const load = () => api(`${path}/left`).then(setD).catch((e) => setError(e.message));
  useEffect(() => { load(); }, [path]); // eslint-disable-line react-hooks/exhaustive-deps
  const act = async (what, question) => {
    if (question && !window.confirm(question)) return;
    setBusy(true);
    setError('');
    try {
      await api(`${path}/${what}`, { method: 'POST' });
      await load();
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  };

  if (!d) return error ? <p className="error">{error}</p> : <p className="muted">Loading…</p>;
  const work = d.kind === 'mock' ? 'mock exam' : 'homework';
  const happened = leftWords(d.left_count, d.copy_count);
  const released = Boolean(d.results_released_at);
  return (
    <div className="stack-lg">
      <nav className="crumbs small"><Link to="/teacher/assignments">Assignments</Link> › {d.can_open ? <Link to={`/teacher/assignments/${d.id}`}>{d.title}</Link> : d.title} › {d.student}</nav>
      <section className="card stack">
        <h1>{happened ? `${d.student} ${happened}` : `${d.student} stayed on the page`}</h1>
        <dl className="terms-list">
          <div><dt>{d.kind === 'mock' ? 'Mock exam' : 'Homework'}</dt><dd>{d.title}, set by {d.set_by}</dd></div>
          <div><dt>Class</dt><dd>{d.class_name || '—'}</dd></div>
          {d.left_at && <div><dt>Last time</dt><dd>{dayTime(d.left_at)}</dd></div>}
          <div><dt>Answered</dt><dd>{d.answered} of {d.questions} questions</dd></div>
          <div><dt>Now</dt><dd>{d.disqualified_at ? `Stopped on ${dayTime(d.disqualified_at)}` : d.submitted_at ? `Handed in ${dayTime(d.submitted_at)}` : d.started_at ? `Still working, until ${dayTime(d.deadline)}` : 'Not started'}</dd></div>
        </dl>
        {d.disqualified_at ? (
          <>
            <p>The {work} is handed in as it was, and the student sees that it was stopped.</p>
            {!released && <div className="row"><button type="button" className="btn primary" disabled={busy} onClick={() => act('reopen', `Give the ${work} back to ${d.student}? They keep their answers and get a new clock.`)}>Give it back</button></div>}
          </>
        ) : happened && (
          <>
            <p>{d.waiting ? 'The student got a warning and can go on. Nothing else happened: you decide. It can be an accident, such as a phone call, so ask them first if you can.' : 'You let the student go on. You get a new message if it happens again.'}</p>
            <div className="row">
              {d.waiting && <button type="button" className="btn primary" disabled={busy} onClick={() => act('allow')}>{d.submitted_at ? 'Accept the work' : 'Let them go on'}</button>}
              {d.started_at && !released && <button type="button" className="btn" disabled={busy} onClick={() => act('disqualify', `Stop this ${work} for ${d.student}? It is handed in as it is now, and they see that it was stopped. You can give it back later.`)}>{d.submitted_at ? 'Do not accept it' : `Stop the ${work}`}</button>}
            </div>
          </>
        )}
        {error && <p className="error" role="alert">{error}</p>}
      </section>
    </div>
  );
}
