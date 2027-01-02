import { picture as ownPicture } from './api.js';

// A drawing in an answer. It stands after the words as "[drawing]{…}", so drafts, autosave and old tries keep it like any other
// text. Inside: p = the paper (a picture of the question, 'grid' or 'plain'), h = its height (the width is always 1000) and
// s = what was drawn, in order:
//   ['p', colour, width, [x, y, dx, dy, …]] pen      ['c', colour, width, [x, y, dx, dy, …]] smooth curve through points
//   ['l' | 'a' | 'b' | 'o', colour, width, x1, y1, x2, y2] line, arrow, box, oval
//   ['x', colour, width, x, y] cross                 ['t', colour, size, x, y, text]
const SIGN = '[drawing]{';
export const WIDE = 1000;
export const INKS = ['#1d4ed8', '#c81e1e', '#15803d']; // never black: the AI and the teacher can tell it from what is printed
export const SHEET = 660; // height of an empty sheet
const MOST = 58_000; // characters; the server takes 60,000

const num = (v) => (Number.isFinite(v) ? Math.max(-200, Math.min(4000, v)) : 0);
const FIGURE = /^(figures\/[\w-]+(\/[\w.-]+)+\.(jpg|jpeg|png)|upload\/\d+\/\d+-stem-1\.jpg)$/;

export function splitAnswer(answer) {
  const text = String(answer || '');
  const at = text.indexOf(SIGN);
  if (at < 0) return { words: text, drawing: null };
  try {
    const d = JSON.parse(text.slice(at + SIGN.length - 1));
    const p = d.p === 'grid' || d.p === 'plain' || (FIGURE.test(d.p) && !d.p.includes('..')) ? d.p : 'plain';
    const s = d.s.filter((i) => Array.isArray(i) && ('pc'.includes(i[0]) ? Array.isArray(i[3]) && i[3].length >= 2 : 'labo'.includes(i[0]) ? i.length === 7 : i[0] === 'x' || (i[0] === 't' && typeof i[5] === 'string')));
    return { words: text.slice(0, at).replace(/\n\n$/, ''), drawing: s.length ? { p, h: Math.max(60, num(d.h)), s } : null };
  } catch {
    return { words: text.slice(0, at), drawing: null };
  }
}
export function joinAnswer(words, drawing) {
  if (!drawing?.s.length) return words;
  return `${words ? `${words}\n\n` : ''}[drawing]${JSON.stringify({ p: drawing.p, h: Math.round(drawing.h), s: drawing.s })}`;
}
export const isFull = (drawing) => JSON.stringify(drawing.s).length > MOST;

// ---- points ----
export const unpack = (list) => {
  const out = [];
  let x = 0; let y = 0;
  for (let i = 0; i + 1 < list.length; i += 2) { x = num(x + Number(list[i])); y = num(y + Number(list[i + 1])); out.push([x, y]); } // the limit is for the place, not for the step
  return out;
};
export const pack = (points) => {
  const out = [];
  let px = 0; let py = 0;
  for (const [a, b] of points) { const x = Math.round(a); const y = Math.round(b); out.push(x - px, y - py); px = x; py = y; }
  return out;
};

// Takes the shake out of a hand-drawn line and leaves only the points that give it its shape.
export function tidy(points) {
  if (points.length < 3) return points;
  const soft = points.map((p, i) => (i === 0 || i === points.length - 1 ? p : [0, 1].map((k) => (points[i - 1][k] + 2 * p[k] + points[i + 1][k]) / 4)));
  const keep = new Set([0, soft.length - 1]);
  const look = [[0, soft.length - 1]];
  while (look.length) {
    const [a, b] = look.pop();
    let far = 0; let at = -1;
    for (let i = a + 1; i < b; i += 1) { const d = toLine(soft[i], soft[a], soft[b]); if (d > far) { far = d; at = i; } }
    if (far > 0.9) { keep.add(at); look.push([a, at], [at, b]); }
  }
  return soft.filter((_, i) => keep.has(i));
}
function toLine([x, y], [ax, ay], [bx, by]) {
  const len = (bx - ax) ** 2 + (by - ay) ** 2;
  const t = len ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / len)) : 0;
  return Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay));
}

// A smooth path through all points (Catmull-Rom). Handles are kept short next to short steps, so it does not swing out.
function smooth(points) {
  const r = (n) => Math.round(n * 10) / 10;
  if (points.length === 1) return `M${points[0]}h.1`;
  let d = `M${points[0].map(r)}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const [a, b, c, e] = [points[i - 1] || points[i], points[i], points[i + 1], points[i + 2] || points[i + 1]];
    const step = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const handle = (from, to) => {
      const v = [(to[0] - from[0]) / 6, (to[1] - from[1]) / 6];
      const most = step / 3; const long = Math.hypot(...v);
      return long > most ? v.map((n) => (n * most) / long) : v;
    };
    const h1 = handle(a, c); const h2 = handle(b, e);
    d += `C${r(b[0] + h1[0])} ${r(b[1] + h1[1])} ${r(c[0] - h2[0])} ${r(c[1] - h2[1])} ${r(c[0])} ${r(c[1])}`;
  }
  return d;
}

// What to paint for one item: { d } a path, or { text, x, y, size }.
export function shapeOf(item) {
  const [kind, c, w] = item;
  const look = { ink: INKS[c] || INKS[0], width: Math.max(1, Math.min(12, num(w))) };
  if (kind === 'p' || kind === 'c') return { ...look, d: smooth(unpack(item[3])) };
  if (kind === 't') return { ink: look.ink, text: item[5].slice(0, 120), x: num(item[3]), y: num(item[4]), size: Math.max(14, Math.min(60, num(w))) };
  const [x1, y1, x2, y2] = item.slice(3).map(num);
  if (kind === 'x') return { ...look, d: `M${x1 - 8} ${y1 - 8}l16 16M${x1 - 8} ${y1 + 8}l16 -16` };
  if (kind === 'b') return { ...look, d: `M${x1} ${y1}H${x2}V${y2}H${x1}Z` };
  if (kind === 'o') {
    const rx = Math.abs(x2 - x1) / 2; const ry = Math.abs(y2 - y1) / 2; const left = Math.min(x1, x2); const cy = (y1 + y2) / 2;
    return { ...look, d: `M${left} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0` };
  }
  let d = `M${x1} ${y1}L${x2} ${y2}`;
  if (kind === 'a') {
    const turn = Math.atan2(y2 - y1, x2 - x1);
    for (const side of [2.65, -2.65]) d += `M${x2} ${y2}l${(18 * Math.cos(turn + side)).toFixed(1)} ${(18 * Math.sin(turn + side)).toFixed(1)}`;
  }
  return { ...look, d };
}

// How far a place is from an item, for the eraser and for moving.
export function distance(item, at) {
  const [kind] = item;
  const along = (list) => (list.length === 1 ? Math.hypot(at[0] - list[0][0], at[1] - list[0][1]) : Math.min(...list.slice(1).map((p, i) => toLine(at, list[i], p))));
  if (kind === 'p' || kind === 'c') return along(unpack(item[3]));
  if (kind === 't') {
    const wide = textWidth(item); const [x, y] = [item[3], item[4]];
    return Math.hypot(Math.max(x - at[0], 0, at[0] - x - wide), Math.max(y - item[2] - at[1], 0, at[1] - y));
  }
  const [x1, y1, x2, y2] = item.slice(3);
  if (kind === 'x') return Math.max(0, Math.hypot(at[0] - x1, at[1] - y1) - 8);
  if (kind === 'b') return along([[x1, y1], [x2, y1], [x2, y2], [x1, y2], [x1, y1]]);
  if (kind === 'o') return along(Array.from({ length: 25 }, (_, i) => [(x1 + x2) / 2 + (Math.cos((i * Math.PI) / 12) * (x2 - x1)) / 2, (y1 + y2) / 2 + (Math.sin((i * Math.PI) / 12) * (y2 - y1)) / 2]));
  return along([[x1, y1], [x2, y2]]);
}
export const textWidth = (item) => item[5].length * item[2] * 0.56;
export function moved(item, dx, dy) {
  const n = [...item];
  if (n[0] === 'p' || n[0] === 'c') n[3] = [n[3][0] + dx, n[3][1] + dy, ...n[3].slice(2)];
  else { n[3] += dx; n[4] += dy; if ('labo'.includes(n[0])) { n[5] += dx; n[6] += dy; } }
  return n;
}

// ---- the picture for the AI ----
// The address of a picture of the question. Pages of a teacher's own file need the login, so they are fetched.
export async function figureUrl(src) {
  const own = /^upload\/(\d+)\/(\d+)-/.exec(src);
  return own ? URL.createObjectURL(await ownPicture(`/uploads/${own[1]}/pages/${own[2]}`)) : `/${src}`;
}
export async function load(src) {
  const url = await figureUrl(src);
  return new Promise((done, fail) => { // not decode(): that waits while the tab is in the background
    const image = new Image();
    image.onload = () => done(image);
    image.onerror = () => fail(new Error('The picture of the question did not load. Check the internet connection, then try again.'));
    image.src = url;
  });
}

const FONT = 'Inter, system-ui, sans-serif';
async function paint(drawing, width) {
  const scale = width / WIDE;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = Math.round(drawing.h * scale);
  const g = canvas.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.scale(scale, scale);
  if (drawing.p === 'grid') {
    for (const [step, ink] of [[10, '#d5dbe3'], [50, '#9aa5b4']]) {
      g.strokeStyle = ink; g.lineWidth = 1; g.beginPath();
      for (let x = 0; x <= WIDE; x += step) { g.moveTo(x, 0); g.lineTo(x, drawing.h); }
      for (let y = 0; y <= drawing.h; y += step) { g.moveTo(0, y); g.lineTo(WIDE, y); }
      g.stroke();
    }
  } else if (drawing.p !== 'plain') g.drawImage(await load(drawing.p), 0, 0, WIDE, drawing.h);
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const item of drawing.s) {
    const s = shapeOf(item);
    if (s.text !== undefined) { g.fillStyle = s.ink; g.font = `600 ${s.size}px ${FONT}`; g.fillText(s.text, s.x, s.y); } else { g.strokeStyle = s.ink; g.lineWidth = s.width; g.stroke(new Path2D(s.d)); }
  }
  return canvas;
}

// The body of a request with an answer: the answer, and for a drawing also its picture (a JPEG of at most 170 KB).
export async function answerBody(answer) {
  const { drawing } = splitAnswer(answer);
  if (!drawing) return { answer };
  for (const [width, quality] of [[1200, 0.8], [1200, 0.6], [1000, 0.6], [1000, 0.4], [800, 0.4]]) {
    const picture = (await paint(drawing, width)).toDataURL('image/jpeg', quality).split(',')[1];
    if (picture.length < 225_000) return { answer, picture };
  }
  return { answer };
}
