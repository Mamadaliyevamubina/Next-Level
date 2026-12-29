import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../lib/auth.jsx';
import { useSittings } from '../../lib/sittings.js';
import { fullMarks, examMinutes, makeMock, saveTest } from '../../lib/tests.js';
import SittingPicker from './SittingPicker.jsx';

// Full mock paper: every question of one past paper, with its real time.
export default function MockSetup({ code, papers: all }) {
  const papers = all.filter((p) => p.number !== 63); // topic practice was never an exam
  const { user } = useAuth();
  const navigate = useNavigate();
  const [number, setNumber] = useState(papers[0].number);
  const [picked, setPicked] = useState('');
  const [problem, setProblem] = useState('');
  const { bank, exams, error } = useSittings(number);
  const exam = exams?.includes(picked) ? picked : exams?.[0];
  const mock = exam ? makeMock({ code, paper: number, exam, bank }) : null;
  const marks = exam ? bank.items.filter((q) => q.exam === exam).reduce((t, q) => t + q.marks, 0) : 0;
  const full = exam ? fullMarks(number, exam) : 0;

  const begin = () => {
    if (!saveTest(user?.id, mock)) { setProblem('This browser cannot save the test. Leave private browsing, or free some space, and try again.'); return; }
    navigate(`/test/${mock.id}`);
  };
  return (
    <section className="panel stack-lg">
      <SittingPicker papers={papers} number={number} onNumber={setNumber} exams={exams} exam={exam} onExam={setPicked} />
      {error && <p className="error">{error}</p>}
      {mock && (
        <>
          <p><b>{examMinutes(number, exam)} minutes.</b> Answers stay hidden until you finish. A–D questions are marked for you; you mark written answers with the mark scheme.
            {mock.choose.map((g) => ` Answer only one of questions ${g.join(', ').replace(/, (\d+)$/, ' and $1')}.`)}</p>
          {marks < full && <p className="muted small">{marks} of the paper’s {full} marks are on the site. The rest could not be copied from the exam paper.</p>}
          {problem && <p className="error" role="alert">{problem}</p>}
          <div className="row"><button type="button" className="btn primary" onClick={begin}>Start the paper</button></div>
        </>
      )}
    </section>
  );
}
