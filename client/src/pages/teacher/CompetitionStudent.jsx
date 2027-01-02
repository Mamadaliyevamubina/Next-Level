import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { day } from '../../lib/catalog.js';
import WhyPlace from '../../components/WhyPlace.jsx';
import Meter from '../../components/Meter.jsx';
import { PERIODS } from '../account/Competition.jsx';
import { STATISTICS } from './Statistics.jsx';

// One student from the competition: which subjects they practised, and how it went.
export default function CompetitionStudent() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const period = PERIODS.some(([k]) => k === params.get('period')) ? params.get('period') : 'week';
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    setError('');
    api(`/leaderboard/students/${id}?period=${period}`).then((x) => live && setD(x)).catch((e) => live && setError(e.message));
    return () => { live = false; };
  }, [id, period]);

  if (!d) return error ? <p className="error">{error}</p> : <p className="muted">Loading…</p>;
  const sum = (k) => d.subjects.reduce((t, s) => t + s[k], 0);
  return (
    <div className="stack-lg">
      <nav className="crumbs small"><Link to="/competition">Competition</Link> › {d.student.name}</nav>
      <section className="card stack">
        <div className="row spread">
          <div><h1>{d.student.name}</h1>{d.student.class_name && <p className="muted">Class {d.student.class_name}</p>}</div>
          {d.own && <div className="row"><Link className="btn sm" to={`${STATISTICS}/student/${id}`}>Assignments</Link><Link className="btn sm" to={`/teacher/student/${id}`}>Activity and topics</Link></div>}
        </div>
        <div className="seg comp-period" role="group" aria-label="Time period">
          {PERIODS.map(([k, label]) => <button key={k} type="button" className={period === k ? 'on' : ''} aria-pressed={period === k} onClick={() => setParams({ period: k }, { replace: true })}>{label}</button>)}
        </div>
        {error && <p className="error">{error}</p>}
        {d.subjects.length === 0 ? <p className="muted">No answers {{ week: 'this week', month: 'this month', all: 'yet' }[d.period]}.</p> : (
          <>
            <ul className="plain class-totals">
              <li><b>{sum('solved')}</b><span className="muted">questions solved</span></li>
              <li><b>{sum('available') ? `${Math.round((sum('earned') / sum('available')) * 100)}%` : '—'}</b><span className="muted">of the marks</span></li>
              <li><b>{sum('tried')}</b><span className="muted">questions answered</span></li>
            </ul>
            <div className="table-wrap"><table className="sk-results">
              <thead><tr><th scope="col">Subject</th><th scope="col">Accuracy</th><th scope="col" className="num">Solved</th><th scope="col" className="num wide-only">Some marks</th><th scope="col" className="num wide-only">No marks</th><th scope="col" className="num">Answered</th></tr></thead>
              <tbody>
                {d.subjects.map((s) => (
                  <tr key={s.id}>
                    <th scope="row">{s.name}<small className="muted">last answer {day(s.last_at)}</small></th>
                    <td className="score-cell"><Meter earned={s.earned} available={s.available} /></td>
                    <td className="num">{s.solved}</td><td className="num wide-only">{s.partly}</td><td className="num wide-only">{s.wrong}</td><td className="num">{s.tried}</td>
                  </tr>
                ))}
              </tbody>
            </table></div>
            <p className="muted small">Only the first try counts. Solved means full marks. Left out, as in the competition: marks students gave themselves, and answers sent within 5 seconds of the one before.</p>
          </>
        )}
      </section>
      <section className="card"><WhyPlace id={id} /></section>
    </div>
  );
}
