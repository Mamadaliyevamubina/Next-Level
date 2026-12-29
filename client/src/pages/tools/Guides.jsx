import { Link } from 'react-router-dom';
import { STUDY, useStudyFile } from '../../lib/studyFiles.js';
import Icon from '../../components/Icon.jsx';
import NoteText from '../../components/NoteText.jsx';

// Practical guides for the Chemistry practical papers.
export function Guides({ code }) {
  const { data, error } = useStudyFile(STUDY[code].guides);
  if (error) return <p className="error">{error}</p>;
  if (!data) return <p className="muted">Loading…</p>;
  return (
    <ul className="plain lrows panel">
      {data.guides.filter((g) => g.code === code).map((g) => (
        <li key={g.id}><Link to={`/tools/${code}/guides/${g.id}`} className="lrow-card">
          <span className="lrow-text"><b>{g.title}</b><small>{g.summary}</small></span><Icon name="chevron" size={17} />
        </Link></li>
      ))}
    </ul>
  );
}

export function Guide({ code, id }) {
  const { data, error } = useStudyFile(STUDY[code].guides);
  if (error) return <p className="error">{error}</p>;
  if (!data) return <p className="muted">Loading…</p>;
  const g = data.guides.find((x) => x.id === id && x.code === code);
  if (!g) return <p className="error">This guide does not exist. <Link to={`/tools/${code}/guides`}>All guides</Link></p>;
  return (
    <article className="note">
      <header className="note-head"><h1>{g.title}</h1><p className="muted">{g.summary}</p>
        <div className="row"><Link className="btn primary" to={`/paper/${code === '0620' ? 26 : g.id === 'alevel-planning' ? 45 : 43}`}>Practise practical questions</Link>
          <button type="button" className="link small" onClick={() => window.print()}>Print</button></div></header>
      <NoteText>{g.body}</NoteText>
    </article>
  );
}
