import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { isStudent, useAuth } from '../../lib/auth.jsx';
import { OPEN_PAPERS } from '../../lib/banks.js';
import { day } from '../../lib/catalog.js';
import { usePapers } from '../../lib/papers.js';
import { STUDY } from '../../lib/studyFiles.js';
import { deleteTest, listTests } from '../../lib/tests.js';
import Icon from '../../components/Icon.jsx';
import PageBar from '../../components/PageBar.jsx';
import Definitions from './Definitions.jsx';
import { Guide, Guides } from './Guides.jsx';
import MockSetup from './MockSetup.jsx';
import OpenCards from './OpenCards.jsx';
import SchemeView from './SchemeView.jsx';
import TestSetup from './TestSetup.jsx';
import { askYes } from '../../components/Ask.jsx';

// Subjects in the order of the buttons.
const SUBJECTS = [
  ['0610', 'Biology IGCSE'],
  ['0620', 'Chemistry IGCSE'], ['0625', 'Physics IGCSE'], ['9701', 'Chemistry A Level'], ['9702', 'Physics A Level'], ['9609', 'Business'], ['9708', 'Economics'],
  ['9700', 'Biology A Level'], ['0478', 'Computer Science IGCSE'], ['9618', 'Computer Science A Level'],
];
const NAMES = Object.fromEntries(SUBJECTS);
const PAGES = { test: TestSetup, mock: MockSetup, scheme: SchemeView, cards: OpenCards, definitions: Definitions, guides: Guides };
const TITLES = { test: 'Make a test', mock: 'Full mock paper', scheme: 'Questions beside answers', cards: 'Flashcards', definitions: 'Definitions', guides: 'Practical guides' };

// Practice tools: tests, mock papers, answers beside questions, flashcards, definitions and practical guides.
// Everything runs from the open question files, so it works with and without an account.
export default function Tools() {
  const { code: asked, tool, id } = useParams();
  const { user } = useAuth();
  const mine = usePapers('', !!user);
  if (user && isStudent(user) && !mine) return <p className="muted">Loading…</p>;
  const codes = SUBJECTS.map(([c]) => c)
    .filter((c) => !user || !isStudent(user) || mine.some((p) => OPEN_PAPERS[p.number]?.code === c));
  if (!codes.length) return <p className="muted">There are no questions for your subjects yet.</p>;
  const code = codes.includes(asked) ? asked : codes[0];
  const Page = PAGES[tool];
  const has = (t) => (t === 'guides' ? !!STUDY[code]?.guides : t === 'cards' || t === 'definitions' ? !!STUDY[code]?.cards : true);
  const papers = Object.entries(OPEN_PAPERS).filter(([, p]) => p.code === code).map(([n, p]) => ({ ...p, number: Number(n) }));

  return (
    <div className="board tools">
      <PageBar title="Practice tools" label="Subject"
        tabs={codes.map((c) => ({ to: `/tools/${c}${Page && !id ? `/${tool}` : ''}`, label: NAMES[c], on: c === code }))} />
      {Page && has(tool) ? (
        <>
          <nav className="crumbs small"><Link to={`/tools/${code}`}>{NAMES[code]} tools</Link><span aria-hidden="true"> › </span>
            {id ? <><Link to={`/tools/${code}/${tool}`}>{TITLES[tool]}</Link></> : <span>{TITLES[tool]}</span>}</nav>
          {id && tool === 'guides' ? <Guide code={code} id={id} /> : <Page key={code} code={code} papers={papers} />}
        </>
      ) : <ToolList code={code} has={has} papers={papers} user={user} />}
    </div>
  );
}

function ToolList({ code, has, papers, user }) {
  const [tests, setTests] = useState(() => listTests(user?.id));
  const here = tests.filter((t) => t.code === code);
  const rows = [
    ['test', 'Choose the topics, how many questions and the time. Get answers as you go, or only at the end.'],
    ['mock', 'One real past paper with the real time limit.'],
    ['scheme', 'Read a past paper with the mark scheme next to each question.'],
    has('cards') && ['cards', 'Turn the card over and say if you knew it. Cards you miss come back first.'],
    has('definitions') && ['definitions', 'The exact words examiners look for. Search or read by topic.'],
    has('guides') && ['guides', 'Tests for ions and gases, titrations, planning an experiment and more.'],
  ].filter(Boolean);
  return (
    <>
      <ul className="plain lrows panel">
        {rows.map(([t, text]) => (
          <li key={t}>
            <Link to={t === 'cards' && user ? '/flashcards' : `/tools/${code}/${t}`} className="lrow-card">
              <span className="lrow-text"><b>{TITLES[t]}</b><small>{text}</small></span>
              <Icon name="chevron" size={17} />
            </Link>
          </li>
        ))}
        {STUDY[code]?.notes && (
          <li><Link to={user ? '/notes' : `/notes/${code}`} className="lrow-card">
            <span className="lrow-text"><b>Revision notes</b><small>A page for each topic, with diagrams and worked examples.</small></span><Icon name="chevron" size={17} />
          </Link></li>
        )}
      </ul>
      <section className="panel" aria-labelledby="mine-h">
        <h2 id="mine-h">My tests</h2>
        {here.length === 0 ? <p className="muted">Tests and mock papers you start appear here, with your marks.</p> : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Test</th><th>Date</th><th>Mark</th><th><span className="visually-hidden">Actions</span></th></tr></thead>
                <tbody>
                  {here.map((t) => (
                    <tr key={t.id}>
                      <td><Link to={`/test/${t.id}`}>{t.title}</Link></td>
                      <td>{day(t.started)}</td>
                      <td>{!t.ended ? 'Not finished' : t.result ? `${t.result.got} / ${t.result.total} (${Math.round((t.result.got / Math.max(1, t.result.total)) * 100)}%)` : '–'}{t.result?.unmarked > 0 && ' · still to mark'}</td>
                      <td><button type="button" className="link small" onClick={async () => { if (await askYes(`Remove “${t.title}” from this list?`)) { deleteTest(user?.id, t.id); setTests(listTests(user?.id)); } }}>Remove</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="muted small">Kept in this browser only. {papers.length > 0 && user && 'Your A–D answers also count in My progress.'}</p>
          </>
        )}
      </section>
    </>
  );
}
