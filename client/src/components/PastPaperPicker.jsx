import { useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api.js';
import { HAS_CHOICE, byLabel, examParts, realMinutes } from '../lib/pastPapers.js';

const unique = (list) => [...new Set(list)];

// Subject → paper → year → version, then the whole paper is chosen. onPick(questions, exam) replaces the paper chosen before.
export default function PastPaperPicker({ papers, chosen, onPick }) {
  const list = useMemo(() => (papers || []).map((p) => ({ ...p, sittings: p.exams.map(examParts).filter(Boolean) })).filter((p) => p.sittings.length), [papers]);
  const [subject, setSubject] = useState('');
  const [paper, setPaper] = useState('');
  const [year, setYear] = useState('');
  const [code, setCode] = useState(chosen?.code || '');
  const [state, setState] = useState('');

  const subjects = unique(list.map((p) => p.subject_name));
  const subjectNow = subject || (subjects.length === 1 ? subjects[0] : '');
  const ofSubject = list.filter((p) => p.subject_name === subjectNow);
  const paperNow = ofSubject.find((p) => String(p.number) === paper);
  const years = unique((paperNow?.sittings || []).map((e) => e.year)).sort().reverse();
  const versions = (paperNow?.sittings || []).filter((e) => e.year === year).sort((a, b) => a.code.localeCompare(b.code));

  useEffect(() => {
    if (!code || !paperNow || chosen?.code === code) return undefined;
    let live = true;
    setState('Loading the paper…');
    api(`/papers/${paperNow.number}/questions?exam=${encodeURIComponent(code)}`).then((d) => {
      if (!live) return;
      setState('');
      const exam = paperNow.sittings.find((e) => e.code === code);
      onPick([...d.questions].sort(byLabel).map((q) => ({ ...q, paper_label: paperNow.label })),
        { code, paper: paperNow.number, label: exam.label, minutes: realMinutes(paperNow.number, Number(year)), choice: HAS_CHOICE.has(paperNow.number) });
    }).catch((e) => live && setState(e.message));
    return () => { live = false; };
  }, [code]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!papers) return <p className="muted">Loading…</p>;
  if (!list.length) return <p className="muted">There are no past papers for your subjects yet. Use “Upload a file”.</p>;
  return (
    <div className="stack-sm">
      <div className="grid paper-steps">
        {subjects.length > 1 && (
          <label>Subject
            <select value={subjectNow} onChange={(e) => { setSubject(e.target.value); setPaper(''); setYear(''); setCode(''); }}>
              <option value="">Choose…</option>{subjects.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
        )}
        <label>Paper
          <select value={paper} disabled={!subjectNow} onChange={(e) => { setPaper(e.target.value); setYear(''); setCode(''); }}>
            <option value="">Choose…</option>{ofSubject.map((p) => <option key={p.number} value={p.number}>{p.label} · {p.title}</option>)}
          </select>
        </label>
        <label>Year
          <select value={year} disabled={!paperNow} onChange={(e) => { setYear(e.target.value); setCode(''); }}>
            <option value="">Choose…</option>{years.map((y) => <option key={y}>{y}</option>)}
          </select>
        </label>
        <label>Version
          <select value={code} disabled={!year} onChange={(e) => setCode(e.target.value)}>
            <option value="">Choose…</option>{versions.map((e) => <option key={e.code} value={e.code}>{e.session} · {e.version}</option>)}
          </select>
        </label>
      </div>
      {state && <p className="muted small" role="status">{state}</p>}
      {!code && <p className="muted small">Choose a paper, a year and a version. All its questions are added at once. For an older paper that is not in the list, use “Upload a file”.</p>}
    </div>
  );
}
