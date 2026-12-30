// Turns the pieces of a Maths page (extract-maths.mjs) back into text with formulas: fractions as (a)/(b), roots as √(…),
// powers as ² or ^(n – 1), column vectors as (3; –5).
const SYMBOL = { 20: ' ', 28: '(', 29: ')', '2b': '+', '2d': '–', '3c': '<', '3d': '=', '3e': '>', 45: 'ℰ', 53: 'Σ', '5b': '[', '5c': '∴', '5d': ']', 70: 'π', 71: 'θ', a2: '′', a3: '⩽', b0: '°', b1: '±', b4: '×', b7: '•', b8: '÷', b9: '≠', bc: '…', bd: '|', c7: '∩', c8: '∪', d0: '∠', d6: '√', e5: 'Σ', 72: '→', 75: '→', 84: '', 26: '' };
const TOP = { '\uf0e6': '(', '\uf0f6': ')', '\uf0e9': '[', '\uf0f9': ']', '\uf8eb': '(', '\uf8f6': ')', '\uf8ee': '[', '\uf8f9': ']' };
const REST = new Set(['\uf0e7', '\uf0e8', '\uf0f7', '\uf0f8', '\uf0ea', '\uf0eb', '\uf0fa', '\uf0fb', '\uf8ec', '\uf8ed', '\uf8f7', '\uf8f8', '\uf8ef', '\uf8f0', '\uf8fa', '\uf8fb']);
const CLOSE = { '(': ')', '[': ']', '{': '}' };
const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '+': '⁺', '–': '⁻', '-': '⁻', '−': '⁻', n: 'ⁿ' };
const SUB = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉', n: 'ₙ', x: 'ₓ' };
export const readable = (s) => s.replace(/[\uf000-\uf0ff]/g, (c) => SYMBOL[(c.charCodeAt(0) - 0xf000).toString(16)] ?? '')
  .replace(/[\u0000-\u001f\ue000-\uefff\uf8e0-\uf8ff]/g, '').replace(/\ufffd/g, '.').replace(/[−‒‑]/g, '–').replace(/≤/g, '⩽').replace(/≥/g, '⩾').replace(/ξ|ℰ/g, 'ℰ').replace(/∑/g, 'Σ').replace(/⅔/g, '(2)/(3)');

// Text pieces inside a rectangle, as objects. A piece belongs to it when its middle does.
export function pick(page, [x0, y0, x1, y1]) {
  return page.text.filter(([x, y, w, h, , turned]) => !turned && x + w / 2 >= x0 && x + w / 2 <= x1 && y - h * 0.3 >= y0 && y - h * 0.3 <= y1)
    .map(([x, y, w, h, s]) => ({ x0: x, x1: x + w, y, h, s, top: y - h * 0.75, bot: y + h * 0.2 }));
}
export const lines = (page, [x0, y0, x1, y1]) => page.h_.filter(([a, b, y]) => a >= x0 - 1 && b <= x1 + 1 && y > y0 && y < y1);

const wrap = (s) => (/^[\w.π]+$/.test(s) ? s : `(${s})`);
// → [{ y, x0, x1, top, bot, text, formula }] from top to bottom
export function layout(raw, bars = [], art = []) {
  let formula = false;
  let items = raw.map((o) => ({ ...o }));
  // The dot over a recurring digit is printed on its own: put it after its digit.
  for (const dot of items.filter((o) => o.s === '\u0307')) {
    const under = items.find((o) => /\d/.test(o.s) && dot.x0 > o.x0 - 1 && dot.x0 < o.x1 + 1 && dot.y <= o.y + 1 && o.y - dot.y < 9);
    if (!under) continue;
    const chars = [...under.s.replace(/\u0307/g, '')]; const w = chars.map((c) => (/[. ]/.test(c) ? 1 : 2));
    const unit = (under.x1 - under.x0) / w.reduce((a, b) => a + b, 0);
    let x = under.x0; const at = chars.findIndex((c, i) => { x += w[i] * unit; return dot.x0 + 0.9 < x; });
    under.dots = [...(under.dots || []), at < 0 ? chars.length - 1 : at]; dot.gone = true;
    under.s0 ??= chars.join('');
    under.s = [...under.s0].map((c, i) => (under.dots.includes(i) ? `${c}\u0307` : c)).join('');
  }
  items = items.filter((o) => !o.gone);
  // Tall brackets are printed in pieces: join them.
  for (const it of items.filter((o) => TOP[o.s.trim()])) {
    const rest = items.filter((o) => REST.has(o.s.trim()) && Math.abs(o.x0 - it.x0) < 2 && o.y > it.y && o.y - it.y < 60).sort((a, b) => a.y - b.y);
    let end = it;
    for (const r of rest) { if (r.y - end.y > 16) break; end = r; r.gone = true; }
    Object.assign(it, { s: TOP[it.s.trim()], tall: true, bot: end.bot, y: (it.top + end.bot) / 2 + 3 });
  }
  items = items.filter((o) => !o.gone && !REST.has(o.s.trim()));
  for (const it of items) {
    it.s = readable(it.s);
    if (/^[()[\]{}]$/.test(it.s.trim()) && it.h > 14 && !it.tall) Object.assign(it, { s: it.s.trim(), tall: true, y: (it.top + it.bot) / 2 + 3 });
  }
  items = items.flatMap((o) => { // ⦅ and ⦆: brackets around a vector, printed as one letter
    if (!/[⦅⦆]/.test(o.s)) return [o];
    const w = (o.x1 - o.x0) / o.s.length;
    return [...o.s].map((c, i) => ({ ...o, x0: o.x0 + i * w, x1: o.x0 + (i + 1) * w, s: c === '⦅' ? '(' : c === '⦆' ? ')' : c, ...(/[⦅⦆]/.test(c) && { tall: true, top: o.y - 17, bot: o.y + 12 }) }));
  });
  items = items.filter((o) => o.s.trim());
  const left = [...bars].sort((a, b) => (a[1] - a[0]) - (b[1] - b[0]));

  const parse = (list, mine) => {
    let set = list;
    // Inside brackets first.
    for (;;) {
      const opens = set.filter((o) => o.tall && CLOSE[o.s]).sort((a, b) => b.x0 - a.x0);
      let done = false;
      for (const o of opens) {
        const c = set.filter((k) => k.tall && k.s === CLOSE[o.s] && k.x0 > o.x0 && Math.abs(k.top - o.top) < 8).sort((a, b) => a.x0 - b.x0)[0];
        if (!c) continue;
        const inner = set.filter((k) => k !== o && k !== c && k.x0 >= o.x0 && k.x1 <= c.x1 + 1 && k.y > o.top - 3 && k.y < o.bot + 5);
        const bar = mine.filter((b) => b[0] >= o.x0 && b[1] <= c.x1 + 1 && b[2] > o.top - 3 && b[2] < o.bot + 3);
        const rows = parse(inner, bar);
        const s = `${o.s}${rows.map((r) => r.text.replace(/^[-–] /, '–')).join('; ')}${c.s}`;
        formula = true;
        set = set.filter((k) => k !== o && k !== c && !inner.includes(k));
        set.push({ x0: o.x0, x1: c.x1, y: o.y, h: 11, top: o.top, bot: o.bot, s, block: true });
        mine = mine.filter((b) => !bar.includes(b));
        done = true;
        break;
      }
      if (!done) break;
    }
    for (const b of mine) {
      const [x0, x1, y] = b;
      const inX = (o) => { const m = (o.x0 + o.x1) / 2; return m >= x0 - 1.5 && m <= x1 + 1.5 && o.x0 >= x0 - 6 && o.x1 <= x1 + 6; };
      let up = set.filter((o) => inX(o) && o.y <= y + 1 && o.y > y - 17 && o.bot < y + 4);
      let down = set.filter((o) => inX(o) && o.y > y + 3 && o.y < y + 24 && o.top > y - 4);
      const sign = set.filter((o) => o.s.trim() === '√' && Math.abs(o.x1 - x0) < 3 && o.y > y && o.y < y + 30)[0];
      const index = sign && set.find((o) => !o.block && o.h < 9 && /^\d{1,2}$/.test(o.s.trim()) && o.x1 > sign.x0 - 4 && o.x1 < sign.x1 && o.y < sign.y - 3 && o.y > y - 4 && o !== sign);
      const root = sign || art.some((a) => Math.abs(a[2] - x0) < 2 && a[1] < y + 2 && a[3] > y + 5 && a[2] - a[0] < 12);
      if (root && down.length) {
        if (down.length === 1 && down[0].s.startsWith('√(') && Math.abs(down[0].x1 - x1) < 3) continue; // the same line drawn twice
        const min = Math.min(...down.map((o) => o.y)); down = down.filter((o) => o.y < min + 9);
        const row = parse(down, []);
        set = set.filter((o) => !down.includes(o) && o !== sign && o !== index);
        set.push({ x0: x0 - 6, x1, y: Math.max(...down.map((o) => o.y)), h: 11, top: y, bot: Math.max(...down.map((o) => o.bot)), s: `${index ? [...index.s.trim()].map((c) => SUP[c]).join('') : ''}√(${row.map((r) => r.text).join(' ')})`, block: true });
        formula = true;
        continue;
      }
      if (!up.length || !down.length) continue;
      const base = Math.max(...up.map((o) => o.y)); up = up.filter((o) => o.y > base - 9);
      const min = Math.min(...down.map((o) => o.y)); down = down.filter((o) => o.y < min + 8);
      const [n, d] = [up, down].map((l) => parse(l, []).map((r) => r.text).join(' ').trim());
      set = set.filter((o) => !up.includes(o) && !down.includes(o));
      set.push({ x0, x1, y: y + 3, h: 11, top: Math.min(...up.map((o) => o.top)), bot: Math.max(...down.map((o) => o.bot)), s: `${wrap(n)}/${wrap(d)}`, block: true, frac: true });
      formula = true;
    }
    // Rows. Small pieces beside a row are powers and indices.
    const size = {}; for (const o of set) if (!o.block) size[Math.round(o.h)] = (size[Math.round(o.h)] || 0) + o.s.length;
    const body = Math.max(9, Number(Object.entries(size).sort((a, b) => b[1] - a[1])[0]?.[0] || 11));
    const small = (o) => !o.block && !o.tall && o.h < body * 0.82 && o.s.trim().length < 8;
    const rows = [];
    for (const o of set.filter((k) => !small(k)).sort((a, b) => (a.block ? 1 : 0) - (b.block ? 1 : 0) || a.y - b.y)) {
      const near = rows.filter((r) => Math.abs(r.y - o.y) < (o.block || o.tall ? 7 : 2.6)).sort((a, b) => Math.abs(a.y - o.y) - Math.abs(b.y - o.y))[0];
      if (near) near.items.push(o); else rows.push({ y: o.y, items: [o] });
    }
    for (const o of set.filter(small).sort((p, q) => p.x0 - q.x0)) { // from left to right, so that each piece of a long power finds the one before it
      const near = rows.filter((r) => Math.abs(r.y - o.y) < 9.5 && r.items.some((k) => o.x0 >= k.x0 - 2 && o.x0 <= k.x1 + 4)).sort((a, b) => Math.abs(a.y - o.y) - Math.abs(b.y - o.y))[0];
      const after = near ? null : rows.find((r) => r.items.some((k) => k.block && o.x0 >= k.x1 - 3 && o.x0 <= k.x1 + 4 && o.y > k.top - 6 && o.y < k.y));
      if (after) after.items.push({ ...o, script: 'up' });
      else if (near && Math.abs(near.y - o.y) > 0.8) near.items.push({ ...o, script: o.y < near.y ? 'up' : 'down' });
      else if (near) near.items.push(o);
      else rows.push({ y: o.y, items: [o] });
    }
    return rows.sort((a, b) => a.y - b.y).map((r) => {
      const its = r.items.sort((a, b) => a.x0 - b.x0);
      let text = ''; let end = null;
      for (let i = 0; i < its.length; i += 1) {
        const o = its[i];
        let s = o.s;
        if (o.script) {
          let j = i; s = '';
          while (its[j]?.script === o.script) { s += its[j].s; j += 1; }
          s = s.trim();
          const map = o.script === 'up' ? SUP : SUB;
          s = [...s].every((c) => map[c]) ? [...s].map((c) => map[c]).join('') : s === '°' || s === '′' ? s : `${o.script === 'up' ? '^' : '_'}${wrap(s)}`;
          text = text.trimEnd() + s; end = its[j - 1].x1; i = j - 1;
          continue;
        }
        const gap = end === null ? 0 : o.x0 - end;
        const mixed = (o.frac && /\d$/.test(text)) || (its[i - 1]?.frac && /^\d/.test(s)); // 2 1/7, not 21/7
        text += `${gap > 25 ? ' | ' : gap > 1.3 || mixed ? ' ' : ''}${s}`;
        end = Math.max(end ?? 0, o.x1);
      }
      return { y: r.y, x0: its[0].x0, x1: Math.max(...its.map((o) => o.x1)), top: Math.min(...its.map((o) => o.top)), bot: Math.max(...its.map((o) => o.bot)), text: text.replace(/\s+/g, ' ').trim() };
    });
  };
  const rows = parse(items, left);
  rows.formula = formula;
  return rows;
}

// The rows of a mark scheme's table: [{ label, answer, marks, partial, page, box }]. A row without a label continues the last one.
export function schemeRows(doc) {
  const out = []; let label = null;
  doc.pages.forEach((page, p) => {
    const head = page.text.find((t) => /^Marks?$/.test(t[4].trim()) && page.text.some((q) => /^Question$/.test(q[4].trim()) && Math.abs(q[1] - t[1]) < 4));
    if (!head) return;
    const xs = [...new Set(page.v.filter(([, a, b]) => b > head[1] - 12 && a < head[1] + 4).map(([x]) => Math.round(x)))].sort((a, b) => a - b).filter((x, i, l) => !i || x - l[i - 1] > 4);
    if (xs.length < 5) { console.error('columns?', doc.file, p + 1, xs); return; }
    const [c0, c1, c2, c3, c4] = xs;
    const span = (a, b) => page.h_.filter(([x0, x1]) => x0 < a + 6 && x1 > b - 6).map((l) => l[2]);
    const ys = [...new Set(span(c1, c2).map((y) => Math.round(y)))].sort((a, b) => a - b).filter((y, i, l) => (!i || y - l[i - 1] > 3) && y > head[1] - 2);
    for (let i = 0; i + 1 < ys.length; i += 1) {
      const [y0, y1] = [ys[i], ys[i + 1]];
      const cell = (a, b) => { const r = [a, y0, b, y1]; return layout(pick(page, r), lines(page, [a + 2, y0 + 3, b - 2, y1 - 3]), page.art.filter((s) => s[0] > a && s[2] < b && s[1] > y0 && s[3] < y1)); };
      const l = cell(c0, c1).map((r) => r.text).join('').replace(/\s/g, '');
      if (/^\d/.test(l)) label = l;
      const [answer, marks, partial] = [cell(c1, c2), cell(c2, c3).map((r) => r.text).join(' '), cell(c3, c4)];
      if (!label || (!answer.length && !marks && !partial.length)) continue;
      out.push({ label, answer: answer.map((r) => r.text), marks, partial: partial.map((r) => r.text), formula: answer.formula || partial.formula, page: p, box: [c0, y0, c4, y1],
        art: page.art.some((s) => s[0] > c1 + 2 && s[2] < c4 - 2 && s[1] > y0 + 6 && s[3] < y1 - 3 && s[3] - s[1] > 14) });
    }
  });
  return out;
}
