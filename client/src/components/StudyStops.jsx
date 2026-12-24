import { Link } from 'react-router-dom';
import Icon from './Icon.jsx';

// The three ways to study, drawn as three stops on one line: revise, then practise, then sit past papers.
// Each stop is one large link. `notes` replaces a description with something true about this student.
export default function StudyStops({ notes = {} }) {
  const stops = [
    ['/revise', 'book', 'Revise', notes.revise || 'Read notes, turn flashcards and go back over lost marks.', 'Start revising'],
    ['/practise', 'target', 'Practise', notes.practise || 'Answer exam questions by topic and check them against the mark scheme.', 'Choose a topic'],
    ['/past-papers', 'layers', 'Past papers', notes.papers || 'Open whole question papers and mark schemes, year by year.', 'Find a paper'],
  ];
  return (
    <nav className="stops3" aria-label="Ways to study">
      {stops.map(([to, icon, title, text, cta]) => (
        <Link key={to} to={to} className="stops3-stop">
          <span className="stops3-dot" aria-hidden="true"><Icon name={icon} size={22} /></span>
          <span className="stops3-body">
            <b>{title}</b>
            <span className="stops3-text">{text}</span>
            <span className="stops3-go">{cta} <Icon name="arrow" size={16} /></span>
          </span>
        </Link>
      ))}
    </nav>
  );
}
