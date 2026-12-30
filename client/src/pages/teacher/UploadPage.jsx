import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { UploadReview } from '../../components/UploadQuestions.jsx';

// One of the teacher's own files, opened from an assignment that uses its questions.
export default function UploadPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [saved, setSaved] = useState(false);
  return (
    <div className="stack-lg">
      <nav className="crumbs small"><Link to="/teacher/assignments">Assignments</Link> › Own questions</nav>
      <section className="card">
        <UploadReview id={id} onBack={() => navigate(-1)} onUse={() => setSaved(true)} useLabel="Approve these questions" saveLabel="Save" />
        {saved && <p className="ok-text" role="status">Saved.</p>}
      </section>
    </div>
  );
}
