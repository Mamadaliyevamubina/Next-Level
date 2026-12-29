import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { STUDY, useStudyFile } from '../../lib/studyFiles.js';
import { loadBank } from '../../lib/banks.js';
import { useEffect } from 'react';
import Icon from '../../components/Icon.jsx';

// Chapter names from the subject's papers.
export function useChapterNames(papers) {
  const [names, setNames] = useState({});
  const key = papers.map((p) => p.number).join();
  useEffect(() => {
    let live = true;
    Promise.all(key.split(',').map((n) => loadBank(Number(n)))).then((banks) => live && setNames(Object.assign({}, ...banks.map((b) => b.chapters)))).catch(() => {});
    return () => { live = false; };
  }, [key]);
  return names;
}

export default function Definitions({ code, papers }) {
  const { data, error } = useStudyFile(STUDY[code].cards);
  const names = useChapterNames(papers);
  const [params, setParams] = useSearchParams();
  const topic = params.get('topic') || '';
  const [q, setQ] = useState('');
  const terms = useMemo(() => (data?.cards || []).filter((c) => c.term), [data]);
  const words = q.trim().toLowerCase();
  const shown = terms.filter((c) => (!topic || String(c.chapter) === topic) && (!words || `${c.front} ${c.back}`.toLowerCase().includes(words)));
  const chapters = [...new Set(terms.map((c) => c.chapter))];
  if (error) return <p className="error">{error}</p>;
  if (!data) return <p className="muted">Loading…</p>;
  return (
    <>
      <section className="panel row">
        <label className="searchbox grow"><Icon name="search" size={16} /><span className="visually-hidden">Search the definitions</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${terms.length} definitions, for example ${STUDY[code].example}`} /></label>
        <label className="inline-select"><span className="visually-hidden">Topic</span>
          <select value={topic} onChange={(e) => setParams(e.target.value ? { topic: e.target.value } : {}, { replace: true })}>
            <option value="">All topics</option>
            {chapters.map((n) => <option key={n} value={n}>{names[n] || `Topic ${n}`}</option>)}
          </select></label>
      </section>
      {shown.length === 0 && <p className="muted">No definition matches “{q.trim()}”.</p>}
      {chapters.filter((n) => shown.some((c) => c.chapter === n)).map((n) => (
        <section key={n} className="panel">
          <h2>{names[n] || `Topic ${n}`}</h2>
          <dl className="terms-list">
            {shown.filter((c) => c.chapter === n).map((c) => <div key={c.front}><dt>{c.front}</dt><dd>{c.back}</dd></div>)}
          </dl>
        </section>
      ))}
    </>
  );
}
