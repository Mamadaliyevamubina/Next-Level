import { useEffect, useState } from 'react';
import { picture } from '../lib/api.js';
import Markdown from './Markdown.jsx';

// A page of uploaded notes needs the login, so it is fetched once and kept while the site is open.
const kept = new Map();
export function forgetPages(upload) {
  for (const [path, url] of kept) if (path.startsWith(`/note-uploads/${upload}/`)) { Promise.resolve(url).then(URL.revokeObjectURL).catch(() => {}); kept.delete(path); }
}
function usePage(upload, page) {
  const path = `/note-uploads/${upload}/pages/${page}`;
  const [state, setState] = useState({});
  useEffect(() => {
    let live = true;
    setState({});
    if (!kept.has(path)) kept.set(path, picture(path).then((blob) => URL.createObjectURL(blob)));
    kept.get(path).then((url) => live && setState({ url })).catch((e) => { kept.delete(path); if (live) setState({ error: e.message }); });
    return () => { live = false; };
  }, [path]);
  return state;
}

// One drawing, cut out of its page. The box is in thousandths of the page; a small edge keeps labels whole.
export function Drawing({ upload, drawing }) {
  const { url, error } = usePage(upload, drawing.page);
  const [size, setSize] = useState(null);
  useEffect(() => {
    if (!url) return undefined;
    let live = true;
    const img = new Image();
    img.onload = () => live && setSize({ w: img.naturalWidth, h: img.naturalHeight });
    img.src = url;
    return () => { live = false; };
  }, [url]);
  if (error) return <p className="error">The drawing did not load. {error}</p>;
  if (!size) return <p className="muted small">Loading the drawing…</p>;
  const edge = (v, by) => Math.min(1000, Math.max(0, v + by)) / 1000;
  const x = edge(drawing.left, -12) * size.w;
  const y = edge(drawing.top, -12) * size.h;
  const w = edge(drawing.right, 12) * size.w - x;
  const h = edge(drawing.bottom, 12) * size.h - y;
  return (
    <figure className="note-drawing">
      <svg viewBox={`${x} ${y} ${w} ${h}`} style={{ maxWidth: Math.min(w, 640) }} role="img" aria-label={drawing.caption || 'Drawing from the notes'}>
        <image href={url} width={size.w} height={size.h} />
      </svg>
      {drawing.caption && <figcaption className="muted small">{drawing.caption}</figcaption>}
    </figure>
  );
}

export function NotePage({ upload, page }) {
  const { url, error } = usePage(upload, page);
  if (error) return <p className="error">Page {page} did not load. {error}</p>;
  return url ? <img src={url} alt={`Page ${page} of the notes`} className="review-page" /> : <p className="muted small">Loading page {page}…</p>;
}

// The typed note with its drawings where the text says [drawing 1]. Drawings without a place come at the end.
export default function SharedNote({ upload, body, drawings }) {
  const placed = new Set();
  const pieces = body.split(/^[ \t]*\[drawing (\d+)\][ \t]*$/im);
  return (
    <>
      {pieces.map((piece, i) => {
        if (i % 2 === 0) return piece.trim() ? <Markdown key={i} plain>{piece}</Markdown> : null;
        const d = drawings[Number(piece) - 1];
        if (!d || placed.has(d)) return null;
        placed.add(d);
        return d.hidden ? null : <Drawing key={i} upload={upload} drawing={d} />;
      })}
      {drawings.filter((d) => !placed.has(d) && !d.hidden).map((d, i) => <Drawing key={`end-${i}`} upload={upload} drawing={d} />)}
    </>
  );
}
