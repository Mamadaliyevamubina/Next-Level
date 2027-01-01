// Finds question pictures that end with a large empty area and writes client/src/lib/pictureHeights.json.
// Run it after adding pictures: node tools/igcse/picture-heights.mjs   (needs Google Chrome, about 20 seconds)
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const root = path.resolve(import.meta.dirname, '../..');
const figures = path.join(root, 'public/figures');
const EMPTY = 60; // pixels of empty end that are worth cutting
const KEEP = 24; // pixels left under the last line
const LIGHT = 215; // brighter than this counts as paper

const server = http.createServer((req, res) => {
  const file = path.join(figures, path.normalize(decodeURI(req.url)));
  if (req.url === '/' || !fs.existsSync(file)) return res.end('<body>');
  return fs.createReadStream(file).pipe(res);
}).listen(0, '127.0.0.1');
await new Promise((done) => { server.once('listening', done); });

const todo = fs.readdirSync(figures).filter((d) => d !== 'notes' && fs.statSync(path.join(figures, d)).isDirectory())
  .flatMap((d) => fs.readdirSync(path.join(figures, d)).filter((f) => f.endsWith('.jpg')).map((f) => `${d}/${f}`));

const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new' });
const found = {};
await Promise.all(Array.from({ length: 5 }, async () => {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  while (todo.length) {
    const measured = await page.evaluate((names, light) => Promise.all(names.map(async (name) => {
      const image = await createImageBitmap(await (await fetch(`/${name}`)).blob());
      const { width, height } = image;
      const ctx = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true });
      ctx.drawImage(image, 0, 0);
      const dots = new Uint32Array(ctx.getImageData(0, 0, width, height).data.buffer);
      let end = dots.length - 1;
      while (end >= 0 && (dots[end] & 255) >= light) end -= 1;
      return { name, width, height, shown: end < 0 ? height : Math.floor(end / width) + 1 };
    })), todo.splice(0, 40), LIGHT);
    for (const { name, width, height, shown } of measured) {
      const [folder, file] = name.split('/');
      if (height - shown > EMPTY) (found[folder] ||= []).push(`${file.slice(0, -4)}:${width}:${shown + KEEP}`);
    }
  }
}));
await browser.close();
server.close();

const list = Object.fromEntries(Object.keys(found).sort().map((folder) => [folder, found[folder].sort().join(' ')]));
fs.writeFileSync(path.join(root, 'client/src/lib/pictureHeights.json'), `${JSON.stringify(list, null, 0)}\n`);
console.log(Object.entries(found).map(([folder, l]) => `${folder}: ${l.length}`).join(', '));
