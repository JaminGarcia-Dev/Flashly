// Renderiza cada una de las diapositivas en PNG (1440x810) para inspección visual
// y exporta el PDF 16:9 listo para compartir en presentation/Flashly_Presentacion_Proyecto.pdf.
// Requiere: Google Chrome instalado (o CHROME_PATH) y `puppeteer-core`.
import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { mkdir, readFile } from 'node:fs/promises';

async function loadPuppeteer() {
  try {
    const mod = await import('puppeteer-core');
    return mod.default ?? mod;
  } catch {
    const mod = await import('../../flashly-web/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js');
    return mod.default ?? mod;
  }
}

function resolveChromePath() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ].filter(Boolean);
  const found = candidates.find((p) => existsSync(p));
  if (!found) {
    throw new Error('No se encontró Google Chrome. Define la variable de entorno CHROME_PATH.');
  }
  return found;
}

const puppeteer = await loadPuppeteer();

const PRES_ROOT = path.resolve('presentation');
const CHECK_DIR = path.resolve('presentation/out-check');
const OUT_PDF = path.resolve('presentation/Flashly_Presentacion_Proyecto.pdf');
await mkdir(CHECK_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

const server = createServer(async (req, res) => {
  const raw = new URL(req.url, 'http://127.0.0.1').pathname;
  const rel = raw === '/' ? 'index.html' : raw.replace(/^\/+/, '');
  const file = path.resolve(PRES_ROOT, decodeURIComponent(rel));
  if (!file.startsWith(PRES_ROOT)) { res.writeHead(403).end(); return; }
  try {
    const b = await readFile(file);
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] ?? 'application/octet-stream' }).end(b);
  } catch {
    res.writeHead(404).end();
  }
});

await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let browser;
try {
  browser = await puppeteer.launch({
    executablePath: resolveChromePath(),
    headless: true,
    args: ['--no-sandbox', '--disable-gpu'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 810, deviceScaleFactor: 1 });
  await page.goto(`${BASE}/index.html`, { waitUntil: 'networkidle0', timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);
  await sleep(700);

  // Verificar que todas las imágenes <img> cargaron con naturalWidth > 0
  const imgReport = await page.evaluate(() => {
    return [...document.querySelectorAll('img')].map((img) => ({
      src: img.getAttribute('src'),
      ok: img.complete && img.naturalWidth > 0,
      w: img.naturalWidth,
      h: img.naturalHeight,
    }));
  });
  const broken = imgReport.filter((i) => !i.ok);
  console.log(`Images checked: ${imgReport.length}, broken: ${broken.length}`);
  if (broken.length) console.log('BROKEN:', broken);

  // Ocultar temporalmente controles flotantes para inspeccionar el lienzo puro de cada slide
  await page.addStyleTag({ content: '.deck-controls { opacity: 0 !important; }' });

  const total = await page.evaluate(() => document.querySelectorAll('.slide').length);
  for (let i = 0; i < total; i++) {
    await page.evaluate((idx) => window.goTo(idx), i);
    await sleep(450);
    const out = path.join(CHECK_DIR, `slide_${String(i + 1).padStart(2, '0')}.png`);
    await page.screenshot({ path: out });
    console.log(`ok slide_${String(i + 1).padStart(2, '0')}.png`);
  }

  // Exportar PDF 16:9 limpio (exactamente 1440px x 810px por página = 15in x 8.4375in)
  await page.pdf({
    path: OUT_PDF,
    width: '1440px',
    height: '810px',
    printBackground: true,
    preferCSSPageSize: true,
    margin: { top: 0, right: 0, bottom: 0, left: 0 },
  });
  console.log('ok PDF ->', OUT_PDF);
} finally {
  await browser?.close();
  await new Promise((r) => server.close(r));
}
