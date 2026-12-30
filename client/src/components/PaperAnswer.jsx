// Graphs, constructions, shading and other answers that Cambridge wants drawn. The student draws on paper, says so here,
// and compares the drawing with the mark scheme. In homework and mock exams the teacher can look at the paper.
const DONE = 'Drawn on paper.';

export const isDrawing = (q) => q.answer_type === 'drawing';

export default function PaperAnswer({ value, onChange, onBlur, disabled = false, keep = false }) {
  return (
    <div className="paper-answer">
      <p><b>Draw this one on paper.</b> Use a sharp pencil and a ruler. Tap the picture to see it full size.{keep && ' Keep the paper: your teacher may ask for it.'}</p>
      <label><input type="checkbox" checked={Boolean(value?.trim())} disabled={disabled} onBlur={onBlur} onChange={(e) => onChange(e.target.checked ? DONE : '')} /> I drew it on paper</label>
    </div>
  );
}
