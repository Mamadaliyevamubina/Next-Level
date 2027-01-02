import { memo, useEffect, useId, useMemo, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { MarksHint } from './Marks.jsx';
import { INKS, SHEET, WIDE, distance, figureUrl, isFull, joinAnswer, load, moved, pack, shapeOf, splitAnswer, textWidth, tidy, unpack } from '../lib/drawing.js';
import { mayDraw, needsDrawing, onPicture, wantsGraph } from '../lib/needsDrawing.js';

// The drawing board for questions that ask for a graph, a diagram, a structure or a label. It is used with a mouse, a finger or a pen.
// What is drawn is saved as lines in the answer (lib/drawing.js).

const TOOLS = [
  ['pen', 'Pen', 'M4 20c2-7 5-3 7-8s5-7 9-7', 'Draw by hand with the mouse, a finger or a pen.'],
  ['l', 'Line', 'M4 20 20 4', 'A straight line: press at one end, let go at the other.'],
  ['c', 'Curve', 'M3 19C8 19 8 5 21 5M3 19h.01M10.5 11h.01M21 5h.01', 'A smooth curve: click each point it goes through. Press Curve again to start a new one.'],
  ['x', 'Point', 'm7 7 10 10M17 7 7 17', 'A cross for a graph. The thin lines help you to read the axes.'],
  ['a', 'Arrow', 'M4 20 20 4M10 4h10v10', 'An arrow: press at its start, let go at its head.'],
  ['b', 'Box', 'M4 6h16v12H4z', 'A box or a bar: press in one corner, let go in the other.'],
  ['o', 'Circle', 'M12 5c5 0 9 3 9 7s-4 7-9 7-9-3-9-7 4-7 9-7Z', 'A circle or an oval: press and pull.'],
  ['t', 'Text', 'M5 6h14M12 6v13', 'Click where the words should start, then type. Click on words to change them.'],
  ['move', 'Move', 'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3', 'Pull something you have drawn to another place.'],
  ['rub', 'Eraser', 'm7 21-4-4L14 6l6 6-9 9H7ZM9 11l6 6', 'Click a line to remove it, or wipe over several.'],
];
const THICK = { thin: 2.5, thick: 6 };
const TEXT = 26;

const Shape = memo(function Shape({ item, faint }) {
  const s = shapeOf(item);
  const opacity = faint ? 0.35 : undefined;
  return s.text !== undefined
    ? <text x={s.x} y={s.y} fontSize={s.size} fill={s.ink} opacity={opacity}>{s.text}</text>
    : <path d={s.d} stroke={s.ink} strokeWidth={s.width} opacity={opacity} />;
});

function usePaper(p) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    if (p === 'grid' || p === 'plain') return undefined;
    let live = true; let made = '';
    figureUrl(p).then((u) => { if (u.startsWith('blob:')) made = u; if (live) setUrl(u); else if (made) URL.revokeObjectURL(made); }).catch(() => {});
    return () => { live = false; setUrl(''); if (made) URL.revokeObjectURL(made); };
  }, [p]);
  return url;
}

function Paper({ p, h }) {
  const id = useId();
  const url = usePaper(p);
  if (p === 'plain') return null;
  if (p !== 'grid') return url && <image href={url} width={WIDE} height={h} preserveAspectRatio="none" />;
  return (
    <>
      <defs>
        <pattern id={`${id}s`} width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10 0H0V10" stroke="#d5dbe3" strokeWidth="1" /></pattern>
        <pattern id={`${id}b`} width="50" height="50" patternUnits="userSpaceOnUse"><path d="M50 0H0V50" stroke="#9aa5b4" strokeWidth="1.2" /></pattern>
      </defs>
      <rect width={WIDE} height={h} fill={`url(#${id}s)`} /><rect width={WIDE} height={h} fill={`url(#${id}b)`} />
    </>
  );
}

// A finished drawing, for the student's tries and for the teacher.
export function DrawingView({ drawing }) {
  const words = drawing.s.filter((i) => i[0] === 't').map((i) => i[5]);
  return (
    <svg className="draw-view" viewBox={`0 0 ${WIDE} ${drawing.h}`} role="img" aria-label={`Drawing${words.length ? ` with the words ${words.join(', ')}` : ''}`} style={{ aspectRatio: `${WIDE} / ${drawing.h}` }}>
      <Paper p={drawing.p} h={drawing.h} />
      {drawing.s.map((item, i) => <Shape key={i} item={item} />)}
    </svg>
  );
}

// An answer as it was given: the words, the drawing, or both.
export function AnswerText({ answer, empty = '(no answer written)', mono = false }) {
  const { words, drawing } = splitAnswer(answer);
  return (
    <>
      {(words.trim() || !drawing) && <pre className={`past${mono ? ' mono' : ''}`}>{words.trim() ? words : empty}</pre>}
      {drawing && <DrawingView drawing={drawing} />}
    </>
  );
}

// ---- choosing the paper ----
const sizes = new Map();
const sizeOf = async (src) => {
  if (!sizes.has(src)) {
    const image = await load(src);
    sizes.set(src, image.naturalHeight / image.naturalWidth);
  }
  return sizes.get(src);
};
// The papers a question offers: its pictures (the part itself first), graph paper and a plain sheet.
function papersOf(q) {
  const context = (f) => /-(stem|ctx)-\d+\.jpg$/.test(f);
  const figures = q.figures || [];
  const pictures = [...figures.filter((f) => !context(f)), ...figures.filter(context).reverse()];
  return [...pictures.map((f, i) => [f, pictures.length > 1 ? `Picture ${i + 1}` : 'Question picture']), ['grid', 'Graph paper'], ['plain', 'Plain paper']];
}
// The best one to start with. A picture that is only a line of text has no room to draw in.
async function firstPaper(q) {
  const empty = { p: wantsGraph(q) ? 'grid' : 'plain', h: SHEET };
  const own = (q.figures || []).filter((f) => !/-(stem|ctx)-\d+\.jpg$/.test(f));
  for (const [f] of papersOf(q).slice(0, -2)) {
    if (!onPicture(q) && !own.includes(f)) continue;
    const tall = await sizeOf(f).catch(() => 0);
    if (tall >= 0.32) return { p: f, h: Math.round(tall * WIDE) };
  }
  return empty;
}

function Board({ q, drawing, onChange, disabled }) {
  const [paper, setPaper] = useState(drawing && { p: drawing.p, h: drawing.h });
  const [tool, setTool] = useState('pen');
  const [ink, setInk] = useState(0);
  const [thick, setThick] = useState('thin');
  const [live, setLive] = useState(null); // what is being drawn now
  const [at, setAt] = useState(null); // where the pointer is
  const [grabbed, setGrabbed] = useState(null); // { i, item }
  const [typing, setTyping] = useState(null); // { x, y, text, i }
  const [big, setBig] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [full, setFull] = useState(false);
  const [history, setHistory] = useState({ back: [], next: [] });
  const sheet = useRef(null); const scroller = useRef(null); const board = useRef(null);
  const stroke = useRef(null); // the press that is going on
  const fingers = useRef(new Map());
  const pen = useRef(false); // a pen was used: then a finger or the hand does not draw
  const curve = useRef(-1); // the curve that the next click continues
  const items = drawing?.s || [];
  const papers = useMemo(() => papersOf(q), [q]);

  useEffect(() => {
    if (paper) return undefined;
    let on = true;
    firstPaper(q).then((p) => on && setPaper(p));
    return () => { on = false; };
  }, [q, paper]);

  useEffect(() => {
    if (!big) return undefined;
    const old = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = old; };
  }, [big]);

  const set = (s, remember = true) => {
    if (remember) setHistory((h) => ({ back: [...h.back.slice(-79), items], next: [] }));
    const next = { ...paper, s };
    if (s.length > items.length && isFull(next)) { setFull(true); return; }
    setFull(false);
    onChange(next);
  };
  const undo = () => { const last = history.back.at(-1); if (!last) return; curve.current = -1; setHistory((h) => ({ back: h.back.slice(0, -1), next: [...h.next, items] })); setFull(false); onChange({ ...paper, s: last }); };
  const redo = () => { const last = history.next.at(-1); if (!last) return; curve.current = -1; setHistory((h) => ({ back: [...h.back, items], next: h.next.slice(0, -1) })); onChange({ ...paper, s: last }); };
  const choose = (t) => { curve.current = -1; setTool(t); setAt(null); };
  const changePaper = async (p) => {
    const next = { p, h: p === 'grid' || p === 'plain' ? SHEET : Math.round((await sizeOf(p).catch(() => SHEET / WIDE)) * WIDE) };
    setPaper(next);
    if (items.length) onChange({ ...next, s: items });
  };

  const place = (e) => {
    const r = sheet.current.getBoundingClientRect();
    return [Math.max(0, Math.min(WIDE, ((e.clientX - r.left) / r.width) * WIDE)), Math.max(0, Math.min(paper.h, ((e.clientY - r.top) / r.height) * paper.h))];
  };
  const near = (p) => { // the top item within about 12 pixels
    const reach = (12 / sheet.current.getBoundingClientRect().width) * WIDE;
    for (let i = items.length - 1; i >= 0; i -= 1) if (distance(items[i], p) <= reach) return i;
    return -1;
  };
  const width = THICK[thick];
  // A line that is almost level or upright becomes exactly so; with Shift it turns in steps of 45°.
  const straight = ([x1, y1], [x2, y2], shift) => {
    const turn = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
    const to = Math.round(turn / 45) * 45;
    if (!shift && !(Math.abs(turn - to) < 1 && to % 90 === 0)) return [x2, y2];
    if (to % 90) { const d = (Math.abs(x2 - x1) + Math.abs(y2 - y1)) / 2; return [x1 + Math.sign(x2 - x1) * d, y1 + Math.sign(y2 - y1) * d]; }
    return to % 180 ? [x1, y2] : [x2, y1];
  };
  const shapeTo = (start, end, shift) => {
    if (tool === 'l' || tool === 'a') end = straight(start, end, shift);
    else if (shift) { const d = Math.max(Math.abs(end[0] - start[0]), Math.abs(end[1] - start[1])); end = [start[0] + Math.sign(end[0] - start[0]) * d, start[1] + Math.sign(end[1] - start[1]) * d]; }
    return [tool, ink, width, ...[...start, ...end].map(Math.round)];
  };

  const stop = () => { stroke.current = null; setLive(null); setGrabbed(null); };
  const down = (e) => {
    if (disabled || !paper || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if (e.pointerType === 'pen') pen.current = true;
    if (e.pointerType === 'touch') {
      fingers.current.set(e.pointerId, [e.clientX, e.clientY]);
      if (fingers.current.size > 1 || pen.current) { stop(); return; } // two fingers move and zoom the sheet
    }
    e.preventDefault(); // keeps the page from selecting text
    if (typing) finishTyping();
    board.current.focus({ preventScroll: true });
    sheet.current.setPointerCapture?.(e.pointerId);
    const p = place(e);
    stroke.current = { id: e.pointerId, start: p, points: [p], gone: new Set() };
    if (tool === 'pen') setLive(['p', ink, width, pack([p])]);
    else if (tool === 'move') { const i = near(p); if (i >= 0) setGrabbed({ i, item: items[i] }); else stroke.current = null; } else if (tool === 'rub') wipe(p);
    setAt(p);
  };
  const wipe = (p) => { const i = near(p); if (i >= 0 && !stroke.current.gone.has(i)) { stroke.current.gone.add(i); setLive([...stroke.current.gone]); } };
  const move = (e) => {
    if (!paper) return;
    if (fingers.current.has(e.pointerId)) {
      const before = [...fingers.current.values()];
      fingers.current.set(e.pointerId, [e.clientX, e.clientY]);
      const now = [...fingers.current.values()];
      if (now.length > 1 || pen.current) { pull(before, now); return; }
    }
    const p = place(e);
    if (e.pointerType !== 'touch' || stroke.current) setAt(p);
    const s = stroke.current;
    if (!s || s.id !== e.pointerId) return;
    if (tool === 'pen') {
      const all = e.nativeEvent.getCoalescedEvents?.() || [];
      for (const one of all.length ? all : [e]) { const n = place(one); const l = s.points.at(-1); if (Math.hypot(n[0] - l[0], n[1] - l[1]) >= 1.5) s.points.push(n); }
      setLive(['p', ink, width, pack(s.points)]);
    } else if ('labo'.includes(tool)) setLive(shapeTo(s.start, p, e.shiftKey));
    else if (tool === 'rub') wipe(p);
    else if (tool === 'move' && grabbed) setGrabbed({ i: grabbed.i, item: moved(items[grabbed.i], Math.round(p[0] - s.start[0]), Math.round(p[1] - s.start[1])) });
  };
  // Two fingers: the sheet follows them, and moving them apart makes it bigger.
  const pull = (before, now) => {
    const middle = (l) => [0, 1].map((k) => l.reduce((t, f) => t + f[k], 0) / l.length);
    const apart = (l) => (l.length > 1 ? Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1]) : 1);
    const [a, b] = [middle(before), middle(now)];
    setZoom((z) => Math.max(1, Math.min(4, (z * apart(now)) / apart(before))));
    scroller.current.scrollLeft -= b[0] - a[0];
    const top = scroller.current.scrollTop;
    scroller.current.scrollTop -= b[1] - a[1];
    if (scroller.current.scrollTop === top && !big) window.scrollBy(0, a[1] - b[1]);
  };
  const up = (e) => {
    fingers.current.delete(e.pointerId);
    const s = stroke.current;
    if (!s || s.id !== e.pointerId) return;
    const p = place(e);
    if (tool === 'pen') set([...items, ['p', ink, width, pack(tidy(s.points))]]);
    else if ('labo'.includes(tool)) { if (Math.hypot(p[0] - s.start[0], p[1] - s.start[1]) > 5) set([...items, shapeTo(s.start, p, e.shiftKey)]); }
    else if (tool === 'x') set([...items, ['x', ink, width, ...p.map(Math.round)]]);
    else if (tool === 'c') {
      const old = items[curve.current];
      if (old?.[0] === 'c') { const list = unpack(old[3]); if (Math.hypot(p[0] - list.at(-1)[0], p[1] - list.at(-1)[1]) > 3) set(items.map((i) => (i === old ? ['c', ink, width, pack([...list, p])] : i))); } else { curve.current = items.length; set([...items, ['c', ink, width, pack([p])]]); }
    } else if (tool === 't') {
      const i = near(p);
      setTyping(i >= 0 && items[i][0] === 't' ? { x: items[i][3], y: items[i][4], text: items[i][5], i } : { x: Math.round(p[0]), y: Math.round(p[1]) + 9, text: '', i: -1 });
    } else if (tool === 'rub' && s.gone.size) set(items.filter((_, i) => !s.gone.has(i)));
    else if (tool === 'move' && grabbed && grabbed.item !== items[grabbed.i]) set(items.map((it, i) => (i === grabbed.i ? grabbed.item : it)));
    stop();
    if (e.pointerType === 'touch') setAt(null);
  };
  const finishTyping = () => {
    const { x, y, i } = typing;
    const text = typing.text.trim().slice(0, 120);
    setTyping(null);
    if (i >= 0) { if (text !== items[i][5]) set(text ? items.map((it, n) => (n === i ? [...it.slice(0, 5), text] : it)) : items.filter((_, n) => n !== i)); } else if (text) set([...items, ['t', ink, TEXT, x, y, text]]);
  };
  const key = (e) => {
    if (e.target.tagName === 'INPUT') { e.stopPropagation(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); } else if (e.key === 'Escape') { if (curve.current >= 0) curve.current = -1; else if (stroke.current) stop(); else setBig(false); } else if (e.key === 'Enter' && e.target === board.current) curve.current = -1; else if (!e.key.startsWith('Arrow')) return;
    e.stopPropagation(); // the page uses Escape and the arrows for other things
  };

  if (!paper) return <p className="muted small">Loading the drawing board…</p>;
  const [, , , help] = TOOLS.find(([id]) => id === tool);
  const gone = tool === 'rub' && Array.isArray(live) ? new Set(live) : null;
  const growing = tool === 'c' && at && items[curve.current]?.[0] === 'c' ? ['c', ink, width, pack([...unpack(items[curve.current][3]), at])] : null;
  return (
    <div ref={board} className={`draw${big ? ' big' : ''}`} tabIndex={-1} onKeyDown={key} role="group" aria-label="Drawing board">
      <div className="draw-tools" role="toolbar" aria-label="Drawing tools">
        {TOOLS.map(([id, name, path, title]) => (
          <button key={id} type="button" className={`bare${tool === id ? ' on' : ''}`} aria-pressed={tool === id} title={title} onClick={() => choose(id)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={path} /></svg>{name}
          </button>
        ))}
      </div>
      <div className="draw-row">
        <span className="draw-inks" role="group" aria-label="Colour">
          {INKS.map((c, i) => <button key={c} type="button" className={`bare${ink === i ? ' on' : ''}`} aria-pressed={ink === i} aria-label={['Blue', 'Red', 'Green'][i]} title={['Blue', 'Red', 'Green'][i]} onClick={() => setInk(i)}><i style={{ background: c }} /></button>)}
          {Object.keys(THICK).map((t) => <button key={t} type="button" className={`bare${thick === t ? ' on' : ''}`} aria-pressed={thick === t} aria-label={`${t} line`} title={`${t[0].toUpperCase()}${t.slice(1)} line`} onClick={() => setThick(t)}><b style={{ height: THICK[t] }} /></button>)}
        </span>
        <span className="draw-do">
          <button type="button" className="btn sm icon-only" onClick={undo} disabled={!history.back.length} aria-label="Undo" title="Undo (Ctrl or ⌘ and Z)"><Icon name="undo" size={17} /></button>
          <button type="button" className="btn sm icon-only" onClick={redo} disabled={!history.next.length} aria-label="Redo" title="Redo"><Icon name="redo" size={17} /></button>
          <button type="button" className="btn sm" onClick={() => { curve.current = -1; set([]); }} disabled={!items.length} title="Remove everything. Undo brings it back.">Clear</button>
        </span>
        <span className="draw-do draw-end">
          <select value={paper.p} onChange={(e) => changePaper(e.target.value)} aria-label="Paper">{papers.map(([p, name]) => <option key={p} value={p}>{name}</option>)}</select>
          <button type="button" className="btn sm" onClick={() => setZoom((z) => Math.max(1, z / 1.4))} disabled={zoom <= 1} aria-label="Make the sheet smaller">−</button>
          <button type="button" className="btn sm" onClick={() => setZoom((z) => Math.min(4, z * 1.4))} disabled={zoom >= 4} aria-label="Make the sheet bigger">+</button>
          <button type="button" className={`btn sm${big ? ' primary' : ''}`} onClick={() => { setBig(!big); setZoom(1); }}><Icon name={big ? 'check' : 'expand'} size={15} /> {big ? 'Done' : 'Full screen'}</button>
        </span>
      </div>
      <p className="draw-help muted small" aria-live="polite">{full ? <span className="error-text">The sheet is full. Remove something first.</span> : help}</p>
      <div ref={scroller} className={`draw-scroll${zoom > 1 ? ' zoomed' : ''}`}>
        <div className="draw-sheet" style={{ '--zoom': zoom, '--ratio': paper.h / WIDE }}>
          <svg ref={sheet} className={`tool-${tool}`} viewBox={`0 0 ${WIDE} ${paper.h}`} style={{ aspectRatio: `${WIDE} / ${paper.h}` }}
            onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={(e) => { fingers.current.delete(e.pointerId); stop(); }} onPointerLeave={() => !stroke.current && setAt(null)}>
            <Paper p={paper.p} h={paper.h} />
            {items.map((item, i) => (i === typing?.i || (growing && i === curve.current) ? null : <Shape key={i} item={grabbed?.i === i ? grabbed.item : item} faint={gone?.has(i)} />))}
            {live && !gone && <Shape item={live} />}
            {growing && <Shape item={growing} />}
            {tool === 'c' && items[curve.current]?.[0] === 'c' && unpack(items[curve.current][3]).map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5" fill={INKS[ink]} stroke="none" />)}
            {tool === 'x' && at && <g className="draw-guide"><path d={`M0 ${at[1]}H${WIDE}M${at[0]} 0V${paper.h}`} /><Shape item={['x', ink, width, ...at]} faint /></g>}
            {tool === 't' && items.filter((i) => i[0] === 't').map((i, n) => <rect key={n} className="draw-words" x={i[3] - 4} y={i[4] - i[2]} width={textWidth(i) + 8} height={i[2] * 1.3} />)}
          </svg>
          {typing && (
            <input autoFocus value={typing.text} maxLength={120} aria-label="Words on the drawing" placeholder="Type, then Enter" style={{ left: `${(typing.x / WIDE) * 100}%`, top: `${((typing.y - TEXT) / paper.h) * 100}%`, color: INKS[ink] }}
              onChange={(e) => setTyping({ ...typing, text: e.target.value })} onBlur={finishTyping}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); finishTyping(); } else if (e.key === 'Escape') setTyping(null); }} />
          )}
        </div>
      </div>
    </div>
  );
}

export const canDraw = (q) => needsDrawing(q) || mayDraw(q);

// The place for an answer that is drawn: the board, and a small box for words. For questions with a picture that do not clearly
// ask for a drawing, the box comes first and the board opens with a button.
export default function DrawAnswer({ q, value, onChange, onBlur, disabled, note, rows = 7 }) {
  const { words, drawing } = splitAnswer(value);
  const main = needsDrawing(q);
  const [open, setOpen] = useState(main || Boolean(drawing));
  const latest = useRef(value);
  latest.current = value;
  const now = () => splitAnswer(latest.current); // a word typed or a line drawn a moment ago is never lost
  const send = (w, d) => { latest.current = joinAnswer(w, d); onChange(latest.current); };
  if (disabled) return <div className="answer"><span className="muted small">Your answer</span><AnswerText answer={value} /></div>;
  const box = (
    <label className="answer">
      {!main && <MarksHint marks={q.marks} type={q.answer_type} prompt={q.prompt} />}
      <span className="muted small">{main ? 'Words or numbers, if the question also asks for them' : 'Your answer'} {note}</span>
      <textarea rows={main ? 2 : rows} value={words} onChange={(e) => send(e.target.value, now().drawing)} onBlur={onBlur} />
    </label>
  );
  const board = open
    ? <div className="answer"><span className="muted small">{main ? 'Draw your answer here' : 'Your drawing'} {main && note}</span><Board q={q} drawing={drawing} onChange={(d) => send(now().words, d)} /></div>
    : <div><button type="button" className="btn sm" onClick={() => setOpen(true)}>Add a drawing</button></div>;
  return main ? <>{board}{box}</> : <>{box}{board}</>;
}
