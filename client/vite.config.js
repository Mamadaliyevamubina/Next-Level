import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// The question banks (repo-level data/*.json) are published at /data/ for open practice: served from the
// folder during development and copied into dist/data/ by the build.
const dataDir = path.resolve(__dirname, '../data');
const BANK = /^[\w-]+\.json$/;
function questionBanks() {
  return {
    name: 'question-banks',
    configureServer(server) {
      server.middlewares.use('/data', (req, res, next) => {
        const name = decodeURIComponent((req.url || '').split('?')[0].replace(/^\//, ''));
        const file = path.join(dataDir, name);
        if (!BANK.test(name) || !fs.existsSync(file)) return next();
        res.setHeader('Content-Type', 'application/json');
        fs.createReadStream(file).pipe(res);
      });
    },
    writeBundle(options) {
      const out = path.join(options.dir, 'data');
      fs.mkdirSync(out, { recursive: true });
      for (const name of fs.readdirSync(dataDir)) {
        if (BANK.test(name) && name !== 'examiner-reports.json') fs.copyFileSync(path.join(dataDir, name), path.join(out, name));
      }
    },
  };
}

// Fonts and picture decoders that the PDF reader (src/lib/readFile.js) fetches when a file needs them.
function pdfExtras() {
  const from = path.resolve(__dirname, 'node_modules/pdfjs-dist');
  const DIRS = ['wasm', 'cmaps', 'standard_fonts'];
  return {
    name: 'pdf-extras',
    configureServer(server) {
      server.middlewares.use('/pdf', (req, res, next) => {
        const m = /^\/(\w+)\/([\w.-]+)$/.exec((req.url || '').split('?')[0]);
        const file = m && DIRS.includes(m[1]) ? path.join(from, m[1], m[2]) : '';
        if (!file || !fs.existsSync(file)) return next();
        if (file.endsWith('.js')) res.setHeader('Content-Type', 'text/javascript');
        if (file.endsWith('.wasm')) res.setHeader('Content-Type', 'application/wasm');
        fs.createReadStream(file).pipe(res);
      });
    },
    writeBundle(options) {
      for (const dir of DIRS) fs.cpSync(path.join(from, dir), path.join(options.dir, 'pdf', dir), { recursive: true });
    },
  };
}

// The published page says which scripts may run and which addresses it may talk to. A script that somebody managed to
// slip into the page is then not run, and could not send a login token anywhere. (GitHub Pages cannot send headers, so
// this is a <meta> tag; development is left alone because Vite adds its own scripts.)
function contentPolicy(apiUrl) {
  return {
    name: 'content-policy',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(([, code]) => `'sha256-${crypto.createHash('sha256').update(code).digest('base64')}'`);
        const google = 'https://accounts.google.com/gsi/';
        const policy = [
          "default-src 'none'",
          `script-src 'self' ${inline.join(' ')} ${google}client`,
          `connect-src 'self' ${apiUrl ? new URL(apiUrl).origin : ''} ${google}`,
          `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com ${google}style`,
          "font-src 'self' https://fonts.gstatic.com",
          "img-src 'self' data: blob:",
          "media-src 'self' blob:",
          `frame-src ${google} https://www.youtube-nocookie.com`,
          "manifest-src 'self'",
          "base-uri 'none'",
          "form-action 'self'",
        ].join('; ').replace(/ +/g, ' ');
        return html.replace('<meta charset="utf-8" />', `<meta charset="utf-8" />\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />\n    <meta name="referrer" content="strict-origin-when-cross-origin" />`);
      },
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), questionBanks(), pdfExtras(), contentPolicy(env.VITE_API_URL)],
    build: {
      rollupOptions: {
        output: {
          // Libraries change rarely, so they get their own files and stay cached when only the app changes.
          manualChunks(id) {
            if (!id.includes('node_modules')) return undefined;
            if (/node_modules\/(pdfjs-dist|mammoth)\//.test(id)) return undefined; // loaded only when a teacher opens a file
            if (/node_modules\/(react|react-dom|react-router|react-router-dom|scheduler)\//.test(id)) return 'react';
            return 'markdown';
          },
        },
      },
    },
    // Shared files: favicon and the question figure images live in the repo-level public/ folder.
    publicDir: '../public',
    server: {
      port: 5173,
      // During development, send /api requests to the backend (next-level-backend, http://localhost:4000 by default).
      // Set API_PROXY_TARGET in client/.env if it runs somewhere else.
      proxy: { '/api': env.API_PROXY_TARGET || 'http://localhost:4000' },
    },
  };
});
