import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { percentOf } from '../../lib/classTest.js';
import { dayTime } from '../../lib/catalog.js';
import PageBar from '../../components/PageBar.jsx';

// The student's tests: the one that is open now, and the results the teacher has shared.
export default function ClassTests() {
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api('/tests').then(setD).catch((e) => setError(e.message)); }, []);
  return (
    <div className="board">
      <PageBar title="Tests" />
      {error && <p className="error" role="alert">{error}</p>}
      <div className="panel">
        {!d ? <p className="muted">Loading…</p> : d.tests.length === 0 ? <p className="muted">You have not written a test yet. When your teacher opens one, you see it on top of every page.</p> : (
          <ul className="plain quiz-list">{d.tests.map((t) => (
            <li key={t.id}>
              <span className="grow"><Link to={`/class-test/${t.id}`}>{t.title}</Link><small className="muted">{dayTime(t.starts_at)}</small></span>
              {t.shared ? <b>{t.right} of {t.total} ({percentOf(t)}%)</b> : <span className="muted">No result yet</span>}
            </li>))}</ul>
        )}
      </div>
    </div>
  );
}
