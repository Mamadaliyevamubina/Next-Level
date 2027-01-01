import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';

// "Will you check the handed-in homework yourself?" The answer is for the whole assignment, and can be changed on its page.
export function AskCheck({ id, onDone, stay = false }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const say = async (by) => {
    setBusy(true);
    setError('');
    try {
      await api(`/teacher/assignments/${id}/review`, { method: 'PUT', body: { by } });
      onDone?.();
      if (by === 'teacher' && !stay) navigate(`/teacher/assignments/${id}`);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };
  return (
    <div className="row">
      <button type="button" className="btn sm primary" disabled={busy} onClick={() => say('teacher')}>Yes, I will check</button>
      <button type="button" className="btn sm" disabled={busy} onClick={() => say('ai')}>No, AI marks are enough</button>
      {error && <span className="error small" role="alert">{error}</span>}
    </div>
  );
}
