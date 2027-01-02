// Turns a teacher's file into pictures of its pages and its text, in the browser. The server only ever gets pictures and
// text, never the file. The PDF and Word readers are big, so they are loaded only when a file is chosen.
export const MAX_PAGES = 30;
export const FILE_TYPES = '.pdf,.docx,.jpg,.jpeg,.png,.webp,.txt';
const MAX_REPORT_PAGES = 150; // an examiner report covers every paper of the subject; only its words are sent
const LONG_SIDE = 1600; // pixels: small print stays readable

const toJpeg = (canvas) => new Promise((resolve, reject) => {
  canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('A page could not be turned into a picture.'))), 'image/jpeg', 0.82);
});

async function pictureOf(blob) {
  const bitmap = await createImageBitmap(blob);
  const scale = Math.min(1, LONG_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return toJpeg(canvas);
}

const tooLong = (n, max = MAX_PAGES) => new Error(`This file has ${n} pages. At most ${max} can be read at once, so split it into smaller files.`);

async function readPdf(file, onPage, wordsOnly) {
  const [pdfjs, { default: worker }] = await Promise.all([
    import('pdfjs-dist/legacy/build/pdf.min.mjs'),
    import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'),
  ]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker;
  const extra = `${import.meta.env.BASE_URL}pdf/`;
  const task = pdfjs.getDocument({ data: await file.arrayBuffer(), wasmUrl: `${extra}wasm/`, cMapUrl: `${extra}cmaps/`, cMapPacked: true, standardFontDataUrl: `${extra}standard_fonts/` });
  let pdf;
  try {
    pdf = await task.promise;
  } catch (e) {
    throw new Error(e?.name === 'PasswordException' ? 'This PDF has a password. Save a copy without the password, then choose it again.' : 'This PDF could not be opened. It may be damaged.');
  }
  try {
    if (pdf.numPages > (wordsOnly ? MAX_REPORT_PAGES : MAX_PAGES)) throw tooLong(pdf.numPages, wordsOnly ? MAX_REPORT_PAGES : MAX_PAGES);
    const pictures = [];
    let words = '';
    for (let n = 1; n <= pdf.numPages; n += 1) {
      onPage?.(n, pdf.numPages);
      const page = await pdf.getPage(n);
      if (!wordsOnly) {
        const size = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: LONG_SIDE / Math.max(size.width, size.height) });
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        await page.render({ canvas, viewport }).promise;
        pictures.push(await toJpeg(canvas));
      }
      const { items } = await page.getTextContent();
      const text = items.map((i) => (i.str || '') + (i.hasEOL ? '\n' : '')).join('').trim();
      if (text) words += `--- page ${n} ---\n${text}\n\n`;
      page.cleanup();
    }
    return { pictures, words };
  } finally {
    task.destroy();
  }
}

// Word: the text with its tables, and the pictures in it, marked in the text as [picture 1], [picture 2]…
async function readWord(file) {
  const { default: mammoth } = await import('mammoth/mammoth.browser.min.js');
  const pictures = [];
  let html;
  try {
    ({ value: html } = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() }, {
      convertImage: mammoth.images.imgElement(async (image) => {
        try {
          const jpeg = await pictureOf(new Blob([await image.readAsArrayBuffer()], { type: image.contentType }));
          pictures.push(jpeg);
          return { src: `picture-${pictures.length}` };
        } catch {
          return { src: 'picture-missing' }; // an old drawing format the browser cannot show
        }
      }),
    }));
  } catch {
    throw new Error('This Word file could not be opened. Save it as PDF, then choose it again.');
  }
  if (pictures.length > MAX_PAGES) throw new Error(`This file has ${pictures.length} pictures. At most ${MAX_PAGES} can be read at once, so split it into smaller files.`);
  const words = html.replace(/<img[^>]*src="picture-(\w+)"[^>]*>/g, (_, n) => `[picture ${n}]`);
  return { pictures, words };
}

// wordsOnly: a report is long and has no drawings, so its words are enough. A scanned one has no words: then its pages are sent.
export async function readFile(file, onPage, { wordsOnly = false } = {}) {
  const ext = file.name.split('.').pop().toLowerCase();
  if (file.size > 60_000_000) throw new Error('This file is bigger than 60 MB. Choose a smaller one.');
  let out;
  if (ext === 'pdf' || file.type === 'application/pdf') {
    out = await readPdf(file, onPage, wordsOnly);
    if (wordsOnly && out.words.length < 500) out = await readPdf(file, onPage);
  }
  else if (ext === 'docx') out = await readWord(file);
  else if (ext === 'txt') out = { pictures: [], words: await file.text() };
  else if (['jpg', 'jpeg', 'png', 'webp'].includes(ext)) {
    try { out = { pictures: [await pictureOf(file)], words: '' }; } catch { throw new Error('This picture could not be opened.'); }
  } else throw new Error('This kind of file cannot be read here. Save it as PDF, then choose it again.');
  if (!out.pictures.length && !out.words.trim()) throw new Error('This file is empty.');
  return out;
}
