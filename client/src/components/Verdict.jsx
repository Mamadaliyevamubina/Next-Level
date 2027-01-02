import Icon from './Icon.jsx';
import AiNotes from './AiNotes.jsx';
import { isSchemeHeading } from './Marks.jsx';
import { isTeacher, useAuth } from '../lib/auth.jsx';

const toneOf = (awarded, marks) => (awarded >= marks ? 'ok' : awarded > 0 ? 'part' : 'none');

function Score({ awarded, marks }) {
  return (
    <p className="verdict-score">
      <b>{awarded}</b><span>/ {marks}</span>
      <span className="verdict-word">{awarded >= marks ? 'Full marks' : awarded > 0 ? 'Nearly there' : 'Not yet'}</span>
    </p>
  );
}

// Which try this was, and the score that counts. Only the first try does: the answer is shown after it.
function TryNote({ awarded, marks, tryNo, first }) {
  const { user } = useAuth();
  if (tryNo === 1 && first?.marked_by === 'teacher') return <p className="try-note"><b>Your teacher checked this.</b> This is your score.</p>;
  if (!tryNo || !first) return null;
  return tryNo === 1
    ? <p className="try-note"><b>This is your score.</b> It {isTeacher(user) ? '' : 'is saved for your teacher and '}cannot be changed. You can try again for practice.</p>
    : <p className="try-note"><b>Try {tryNo}: {awarded} / {marks}.</b> {first.awarded === null ? 'Your first try is still waiting for its mark, and that one is your score.' : `Your score stays ${first.awarded} / ${first.marks}, from your first try.`}</p>;
}

// Result of "Check my answer": the mark the AI marker gave, and the mark-scheme points the answer missed,
// so a near miss reads as "5 of 6, add this" rather than as a failure. The scheme below shows every point
// ticked (made) or open (missed).
export default function Verdict({ awarded = 0, marks, criteria = [], ticked = [], hint, byAi = false, tryNo, first }) {
  const { user } = useAuth();
  const full = awarded >= marks;
  const analysed = Boolean(hint); // the AI's notes say what is missing, so the list of points is not needed twice
  const missed = criteria.filter((c, i) => !ticked.includes(i) && !isSchemeHeading(c));
  return (
    <div className={`verdict ${toneOf(awarded, marks)}`} role="status">
      <Score awarded={awarded} marks={marks} />
      <TryNote awarded={awarded} marks={marks} tryNo={tryNo} first={first} />
      <AiNotes text={hint} />
      {analysed ? null : full
        ? <p>Your answer makes every point the examiners look for. Compare your wording with the mark scheme below.</p>
        : missed.length
          ? (
            <div>
              <p><Icon name="arrow" size={16} /> {awarded > 0 ? `To get more marks, also make ${missed.length === 1 ? 'this point' : 'these points'}:` : 'Points the examiners look for:'}</p>
              <ul className="verdict-missed">{missed.slice(0, 4).map((c) => <li key={c.point}>{c.point}</li>)}</ul>
              {missed.length > 4 && <p className="muted small">and {missed.length - 4} more in the mark scheme below.</p>}
            </div>
          )
          : <p>Your answer does not earn full marks yet. Read the mark scheme below and try again.</p>}
      {byAi && <p className="muted small">Marked by AI, which can make mistakes. {isTeacher(user) ? 'Compare it with the mark scheme' : 'Ask your teacher'} if a mark looks wrong.</p>}
    </div>
  );
}

// Result of a multiple-choice answer, or of any answer while the correct answer must stay hidden.
export function PlainResult({ awarded = 0, marks, right, tryNo, first, locked }) {
  return (
    <div className={`verdict ${toneOf(awarded, marks)}`} role="status">
      <Score awarded={awarded} marks={marks} />
      <TryNote awarded={awarded} marks={marks} tryNo={tryNo} first={first} />
      {right && awarded < marks && <p>The correct answer is <b>{right}</b>.{tryNo === 1 && ' This question waits for you in “My progress”. Do it again on another day: then it counts as learned.'}</p>}
      {locked && <p>This question is in an assignment or mock exam that you still have to do, so the answer is shown after that.</p>}
    </div>
  );
}
