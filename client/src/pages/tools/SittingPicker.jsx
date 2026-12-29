import { sittingName } from '../../lib/sittings.js';

// Choose a paper and one of its sittings.
export default function SittingPicker({ papers, number, onNumber, exams, exam, onExam }) {
  return (
    <div className="grid two">
      <label>Paper
        <select value={number} onChange={(e) => onNumber(Number(e.target.value))}>
          {papers.map((p) => <option key={p.number} value={p.number}>{p.label.replace(/^.*?(Paper \d+)$/, '$1')}: {p.title}</option>)}
        </select>
      </label>
      <label>Exam
        <select value={exam || ''} onChange={(e) => onExam(e.target.value)} disabled={!exams}>
          {(exams || []).map((k) => <option key={k} value={k}>{sittingName(k)}</option>)}
        </select>
      </label>
    </div>
  );
}
