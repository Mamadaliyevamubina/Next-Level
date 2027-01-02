import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { ScoreBadge } from '../../components/Meter.jsx';
import Icon from '../../components/Icon.jsx';

export default function Bookmarks() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/bookmarks').then((d) => setItems(d.bookmarks)).catch((e) => setError(e.message));
  }, []);

  const remove = async (id) => {
    await api(`/questions/${id}/bookmark`, { method: 'DELETE' });
    setItems(items.filter((b) => b.id !== id));
  };

  if (error) return <p className="error">{error}</p>;
  if (!items) return <p className="muted">Loading…</p>;

  return (
    <div className="stack-lg">
      <section className="card hero-card">
        <h1>Saved questions</h1>
        <p className="muted">
          {items.length === 0 ? 'Nothing saved yet. Press Save on any question to keep it here for revision.' : `${items.length} saved for revision`}
        </p>
        {items.length === 0 && <Link to="/practise" className="btn primary">Find a question to practise <Icon name="arrow" size={16} /></Link>}
      </section>
      {items.length > 0 && (
        <ul className="qlist">
          {items.map((b) => (
            <li key={b.id} className="card qrow">
              <div className="row spread">
                <Link to={`/question/${b.id}`}><strong>{b.paper_label} · {b.exam_label} · Q{b.label}</strong></Link>
                <span className="row">
                  <ScoreBadge awarded={b.awarded} marks={b.marks} />
                  <button type="button" className="link small" onClick={() => remove(b.id)}>Remove</button>
                </span>
              </div>
              <span className="tag">{b.subtopic}</span>
              <p className="preview">{b.preview.replace(/[`*#|]/g, '')}…</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
