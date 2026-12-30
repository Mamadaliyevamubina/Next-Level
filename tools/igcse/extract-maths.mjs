// Maths PDFs → JSON with everything needed to rebuild formulas: each word with its place (letter by letter, so that powers
// and fractions keep their position), and the drawn lines
// (fraction bars, roots, the lines of the mark scheme's table) and shapes (diagrams). Read by maths-text.mjs.
// Usage: node extract-maths.mjs <pdf dir> <json out dir>
import fs from 'node:fs';
import path from 'node:path';
import { getDocument, OPS, Util } from 'pdfjs-dist/legacy/build/pdf.mjs';

const [src, out] = process.argv.slice(2);
const PAINT = new Set([OPS.stroke, OPS.closeStroke, OPS.fill, OPS.eoFill, OPS.fillStroke, OPS.eoFillStroke, OPS.closeFillStroke, OPS.closeEOFillStroke]);
const r1 = (n) => Math.round(n * 10) / 10;
// Some papers give every font the same name: the number then tells them apart.
const fontName = (name, id) => (/^AllAndNone/.test(name) ? `?${id.split('_').pop()}` : name.replace(/^[A-Z]{6}\+/, ''));

// Question papers print maths symbols as letters of special fonts ("r" is π, "G" is ⩽). The width of the letter tells
// them from ordinary letters, also in the papers where all fonts have been joined into one.
const SYMBOLS = { r661: 'π', r565: 'π', "'680": '÷', '#680': '×', '+598': '∩', ',598': '∪', '!670': '≠', '!680': '±', G670: '⩽', H670: '⩾', g860: '∉', j860: '∪', k860: '∩', '|680': ':',
  c350: '°', f1000: '…', l250: '′', o160: '\u0307', 1830: '<', 2830: '>', '%667': 'ℰ', '\ue025667': 'ℰ', '\u001f667': 'ℰ', q390: '|',
  '`390': '⦅', j390: '⦆', e390: '⦅', o390: '⦆', f390: '⦅', p390: '⦆', b390: '⦅', l390: '⦆',
  '#700': '⩽', '#1000': '×', "'1000": '÷', G1000: '⩽', '\\578': '∝', 11000: '<' };
const isPaper = (f) => /_qp_/.test(f);

for (const f of fs.readdirSync(src).filter((n) => n.endsWith('.pdf')).sort()) {
  const doc = await getDocument({ data: new Uint8Array(fs.readFileSync(path.join(src, f))), verbosity: 0 }).promise;
  const pages = [];
  for (let i = 1; i <= doc.numPages; i += 1) {
    const page = await doc.getPage(i);
    const vp = page.getViewport({ scale: 1 });
    const h = []; const v = []; const art = []; const text = [];
    let t = { m: [1, 0, 0, 1, 0, 0], x: 0, y: 0, lx: 0, ly: 0, size: 1, dir: 1, char: 0, word: 0, scale: 1, lead: 0, rise: 0 }; const saved = [];
    const { fnArray, argsArray } = await page.getOperatorList();
    let ctm = vp.transform; const stack = []; let paths = [];
    const at = (x, y) => Util.applyTransform([x, y], ctm);
    fnArray.forEach((fn, k) => {
      const a = argsArray[k];
      if (fn === OPS.save) { stack.push(ctm); saved.push({ ...t }); }
      else if (fn === OPS.restore) { ctm = stack.pop() || ctm; t = saved.pop() || t; }
      else if (fn === OPS.transform) ctm = Util.transform(ctm, a);
      else if (fn === OPS.paintFormXObjectBegin) { stack.push(ctm); saved.push({ ...t }); if (a[0]) ctm = Util.transform(ctm, a[0]); }
      else if (fn === OPS.paintFormXObjectEnd) { ctm = stack.pop() || ctm; t = saved.pop() || t; }
      else if (fn === OPS.beginText) Object.assign(t, { m: [1, 0, 0, 1, 0, 0], x: 0, y: 0, lx: 0, ly: 0 });
      else if (fn === OPS.setFont) Object.assign(t, { font: page.commonObjs.has(a[0]) ? fontName(page.commonObjs.get(a[0]).name, a[0]) : '', size: Math.abs(a[1]), dir: a[1] < 0 ? -1 : 1 });
      else if (fn === OPS.setCharSpacing) [t.char] = a;
      else if (fn === OPS.setWordSpacing) [t.word] = a;
      else if (fn === OPS.setHScale) t.scale = a[0] / 100;
      else if (fn === OPS.setTextRise) [t.rise] = a;
      else if (fn === OPS.setLeading) t.lead = -a[0];
      else if (fn === OPS.setTextMatrix) Object.assign(t, { m: a.length === 6 ? [...a] : [...a[0]], x: 0, y: 0, lx: 0, ly: 0 });
      else if (fn === OPS.moveText) { t.lx += a[0]; t.ly += a[1]; t.x = t.lx; t.y = t.ly; }
      else if (fn === OPS.setLeadingMoveText) { [, t.lead] = a; t.lx += a[0]; t.ly += a[1]; t.x = t.lx; t.y = t.ly; }
      else if (fn === OPS.nextLine) { t.ly += t.lead; t.x = t.lx; t.y = t.ly; }
      else if (fn === OPS.showText) {
        const base = Util.transform(ctm, t.m);
        let word = null;
        const end = () => { if (word) text.push([r1(word.x), r1(word.y), r1(word.x1 - word.x), r1(word.h), word.s, word.turned, word.font]); word = null; };
        for (const g of a[0]) {
          if (typeof g === 'number') { t.x -= (g * t.size * t.scale) / 1000; continue; }
          if (!g) continue;
          const wide = ((g.width * t.size) / 1000 + (g.isSpace ? t.word : 0) + t.char) * t.dir * t.scale;
          const p = Util.applyTransform([t.x, t.y + t.rise], base); const q = Util.applyTransform([t.x + wide - t.char * t.scale, t.y + t.rise], base);
          t.x += wide;
          if (!g.unicode || (!g.unicode.trim() && g.unicode !== '\u001f')) { end(); continue; }
          const symbol = isPaper(f) && SYMBOLS[g.unicode + Math.round(g.width)];
          const hgt = Math.hypot(base[2], base[3]) * t.size; const turned = Math.abs(base[1]) > 0.1 ? 1 : 0;
          if (word && (t.font !== word.font || turned !== word.turned || Math.abs(p[1] - word.y) > 0.3 || Math.abs(p[0] - word.x1) > 1.2)) end();
          word ??= { x: p[0], y: p[1], h: hgt, s: '', turned, font: t.font };
          word.s += symbol || g.unicode; word.x1 = q[0];
        }
        end();
      }
      else if (fn === OPS.paintImageXObject || fn === OPS.paintInlineImageXObject || fn === OPS.paintImageMaskXObject) {
        const [p, q] = [at(0, 0), at(1, 1)];
        art.push([p[0], p[1], q[0], q[1]]);
      } else if (fn === OPS.constructPath) {
        const [ops, c] = a; let j = 0; let last = null; let first = null;
        for (const op of ops) {
          if (op === OPS.moveTo) { last = at(c[j], c[j + 1]); first = last; j += 2; }
          else if (op === OPS.lineTo) { const p = at(c[j], c[j + 1]); j += 2; paths.push([...(last || p), ...p, 0]); last = p; }
          else if (op === OPS.rectangle) { const p = at(c[j], c[j + 1]); const q = at(c[j] + c[j + 2], c[j + 1] + c[j + 3]); j += 4; paths.push([...p, ...q, 1]); }
          else if (op === OPS.closePath) { if (last && first) paths.push([...last, ...first, 0]); last = first; }
          else { const n = op === OPS.curveTo ? 6 : 4; const p = at(c[j + n - 2], c[j + n - 1]); paths.push([...(last || p), ...p, 2]); last = p; j += n; }
        }
      } else if (PAINT.has(fn)) {
        for (const [x0, y0, x1, y1, kind] of paths) {
          const [a0, a1, b0, b1] = [Math.min(x0, x1), Math.max(x0, x1), Math.min(y0, y1), Math.max(y0, y1)];
          if (a1 - a0 < 0.2 && b1 - b0 < 0.2) continue;
          if (kind !== 2 && b1 - b0 < 1.6 && a1 - a0 > 2) h.push([a0, a1, (b0 + b1) / 2]);
          else if (kind !== 2 && a1 - a0 < 1.6 && b1 - b0 > 2) v.push([a0, b0, b1]);
          else art.push([a0, b0, a1, b1]);
        }
        paths = [];
      } else if (fn === OPS.endPath) paths = [];
    });
    pages.push({ w: r1(vp.width), h: r1(vp.height), text, h_: h.map((l) => l.map(r1)), v: v.map((l) => l.map(r1)), art: art.map((l) => l.map(r1)) });
  }
  fs.writeFileSync(path.join(out, f.replace('.pdf', '.json')), JSON.stringify({ file: f, pages }));
}
