import Markdown, { headingsOf } from './Markdown.jsx';

// The text of a note or guide, with a list of its headings.
export default function NoteText({ children, figure }) {
  const toc = headingsOf(children);
  const jump = (e, id) => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }); };
  return (
    <div className="note-body">
      {toc.length > 2 && (
        <aside className="toc" aria-label="On this page"><b>On this page</b>
          <ul className="plain">{toc.map((h) => <li key={h.id}><a href={`#${h.id}`} onClick={(e) => jump(e, h.id)}>{h.text}</a></li>)}</ul>
        </aside>
      )}
      <div className="note-text card"><Markdown ids figure={figure}>{children}</Markdown></div>
    </div>
  );
}
