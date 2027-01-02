import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

// "Key terms examiners have asked" → "key-terms-examiners-have-asked", used as the id of a heading.
const slug = (text) => String(text).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '');

// The "##" headings of a markdown text, for a table of contents.
export function headingsOf(markdown) {
  const out = [];
  let fenced = false;
  for (const line of String(markdown || '').split('\n')) {
    if (/^```/.test(line)) fenced = !fenced;
    const m = !fenced && line.match(/^##\s+(.+?)\s*$/);
    if (m) out.push({ text: m[1], id: slug(m[1]) });
  }
  return out;
}

const text = (children) => [].concat(children).map((c) => (typeof c === 'string' ? c : c?.props?.children ? text(c.props.children) : '')).join('');
const WITH_IDS = { h2: ({ children }) => <h2 id={slug(text(children))}>{children}</h2> };

// Question text uses GitHub-style markdown (tables, code blocks). Raw HTML is shown as text, never run.
// ids=true gives every "##" heading an id, so a table of contents can link to it.
// plain=true is for notes that students wrote: links and pictures from other websites are left out.
// figure: draws the pictures whose address starts with "figure-" (the physics notes have them).
export default function Markdown({ children, ids = false, plain = false, figure: Figure }) {
  if (!children) return null;
  const components = { ...(ids && WITH_IDS), ...(Figure && { img: ({ src, alt }) => (src?.startsWith('figure-') ? <Figure name={src.slice(7)} caption={alt} /> : <img src={src} alt={alt} />) }) };
  return (
    <div className="md">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}
        disallowedElements={plain ? ['a', 'img'] : undefined} unwrapDisallowed>{children}</ReactMarkdown>
    </div>
  );
}
