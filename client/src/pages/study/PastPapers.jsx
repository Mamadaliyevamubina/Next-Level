import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth, isStudent } from '../../lib/auth.jsx';
import { loadSittings, LISTED_PAPERS, OPEN_PAPERS } from '../../lib/banks.js';
import { usePapers } from '../../lib/papers.js';
import Icon from '../../components/Icon.jsx';

const PAPERS = { ...OPEN_PAPERS, ...LISTED_PAPERS };
const SERIES = ['Feb/March', 'May/June', 'Oct/Nov'];
const web = (url) => (/^https?:\/\//.test(url || '') ? url : null);

// "9618/11 May/June 2024" → year, series and the paper's number with variant.
function sitting(key, p) {
  const m = p.code.match(/^\d+\/(\d+) (.+) (\d{4})$/);
  return { key, label: p.code, qp: web(p.qp), ms: web(p.ms), insert: web(p.insert), variant: m?.[1] || '', series: m?.[2] || '', year: m?.[3] || 'Other' };
}

const subjectKey = (i) => `${i.level} ${i.subject} (${i.code})`;

// Past papers: every sitting with its question paper and mark scheme, newest first.
// The list comes from the question banks the site already publishes, so it works with or without an account.
export default function PastPapers() {
  const { user } = useAuth();
  const mine = usePapers('', !!user);
  const [params, setParams] = useSearchParams();
  const [bank, setBank] = useState(null);
  const [error, setError] = useState('');

  // Students see their own papers; visitors and teachers see all of them.
  const numbers = Object.keys(PAPERS).map(Number)
    .filter((n) => n !== 63 && (!user || !isStudent(user) || !mine || mine.some((p) => p.number === n || (LISTED_PAPERS[n] && PAPERS[p.number]?.code === PAPERS[n].code))));
  const subjects = [...new Set(numbers.map((n) => subjectKey(PAPERS[n])))];
  const asked = Number(params.get('paper'));
  const number = numbers.includes(asked) ? asked : numbers[0];
  const info = PAPERS[number];
  const inSubject = info ? numbers.filter((n) => subjectKey(PAPERS[n]) === subjectKey(info)) : [];
  const pick = (n) => setParams({ paper: String(n) }, { replace: true });

  useEffect(() => {
    if (!number) return undefined;
    let live = true;
    setBank(null);
    setError('');
    loadSittings(number).then((papers) => live && setBank({ number, papers })).catch((e) => live && setError(e.message));
    return () => { live = false; };
  }, [number]);

  const list = bank?.number === number
    ? Object.entries(bank.papers).map(([key, p]) => sitting(key, p))
      .sort((a, b) => b.year.localeCompare(a.year) || SERIES.indexOf(b.series) - SERIES.indexOf(a.series) || a.variant.localeCompare(b.variant))
    : null;
  const years = [...new Set((list || []).map((s) => s.year))];

  // Logged in, the practice page knows each sitting by the server's code, so match on the printed name.
  const practiseLink = (s) => {
    if (LISTED_PAPERS[number]) return null;
    if (!user) return `/paper/${number}?exam=${s.key}`;
    const exam = mine?.find((p) => p.number === number)?.exams?.find((e) => e.label === s.label);
    return exam ? `/paper/${number}?exam=${exam.code}` : null;
  };

  return (
    <div className="study stack-lg">
      <header className="study-head">
        <h1>Past papers</h1>
        <p className="muted">Choose a subject and a paper. Open the question paper, then check the mark scheme.</p>
      </header>

      <div className="stack">
        <div className="chips" role="group" aria-label="Subject">
          {subjects.map((s) => (
            <button key={s} type="button" className="btn" aria-pressed={!!info && s === subjectKey(info)} onClick={() => pick(numbers.find((n) => subjectKey(PAPERS[n]) === s))}>{s}</button>
          ))}
        </div>
        <div className="chips small-chips" role="group" aria-label="Paper">
          {inSubject.map((n) => (
            <button key={n} type="button" className="btn" aria-pressed={n === number} onClick={() => pick(n)}>Paper {PAPERS[n].label.match(/(\d+)$/)?.[1]}</button>
          ))}
        </div>
        {info && <p className="muted">{info.title}</p>}
      </div>

      {error && <p className="error">{error}</p>}
      {!list && !error && <p className="muted">Loading…</p>}
      {list && list.length === 0 && <p className="muted">There are no past papers for this one yet.</p>}

      {years.map((year) => (
        <section key={year} aria-label={year}>
          <h2 className="year">{year}</h2>
          <ul className="plain sittings card">
            {list.filter((s) => s.year === year).map((s) => (
              <li key={s.key}>
                <span className="sitting-name"><b>{s.series}</b><small className="muted">{s.label.split(' ')[0]}</small></span>
                <span className="sitting-actions">
                  {s.qp && <a className="btn sm" href={s.qp} target="_blank" rel="noopener noreferrer">Question paper</a>}
                  {s.insert && <a className="btn sm" href={s.insert} target="_blank" rel="noopener noreferrer">Case study</a>}
                  {s.ms && <a className="btn sm" href={s.ms} target="_blank" rel="noopener noreferrer">Mark scheme</a>}
                  {practiseLink(s) && <Link className="btn sm ghost" to={practiseLink(s)}>Practise online <Icon name="arrow" size={14} /></Link>}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
