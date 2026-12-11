// Exporta el tríptico INFOMATRIX 120 × 120 cm en PDF vectorial listo para imprenta
// (versión limpia + versión con guías de doblez 30/60/30 cm) y capturas de inspección visual.
// Uso: node scripts/export-poster-infomatrix.mjs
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

const REPO_ROOT = path.resolve('.');
const POSTER_DIR = path.resolve('poster');
const CHECK_DIR = path.resolve('poster/out-check');
const OUT_PDF_CLEAN = path.join(POSTER_DIR, 'Flashly_Triptico_Infomatrix_120x120cm.pdf');
const OUT_PDF_GUIDES = path.join(POSTER_DIR, 'Flashly_Triptico_Infomatrix_120x120cm_GuiasDoblez.pdf');
const OUT_PREVIEW_PNG = path.join(POSTER_DIR, 'Flashly_Triptico_Infomatrix_Preview.png');

await mkdir(CHECK_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
};

const server = createServer(async (req, res) => {
  const raw = new URL(req.url, 'http://127.0.0.1').pathname;
  const rel = raw.replace(/^\/+/, '');
  const file = path.resolve(REPO_ROOT, decodeURIComponent(rel));
  if (!file.startsWith(REPO_ROOT)) {
    res.writeHead(403).end();
    return;
  }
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
    args: ['--no-sandbox', '--disable-gpu', '--font-render-hinting=none'],
  });

  const page = await browser.newPage();
  // Exact 120cm × 120cm CSS pixels (120 * 37.7952756 = 4535.43px)
  const W = 4536;
  const H = 4536;
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  await page.goto(`${BASE}/poster/triptico-infomatrix.html?export=1`, {
    waitUntil: 'networkidle0',
    timeout: 60000,
  });
  await page.evaluate(() => document.fonts.ready);
  await sleep(600);

  // Check images and overflow metrics
  const audit = await page.evaluate(() => {
    const imgs = [...document.querySelectorAll('img')].map((img) => ({
      src: img.getAttribute('src'),
      ok: img.complete && img.naturalWidth > 0,
      w: img.naturalWidth,
      h: img.naturalHeight,
    }));
    const panels = [...document.querySelectorAll('.panel')].map((p) => ({
      cls: p.className,
      scrollH: Math.round(p.scrollHeight),
      clientH: Math.round(p.clientHeight),
      overflowY: Math.round(p.scrollHeight - p.clientHeight),
      scrollW: Math.round(p.scrollWidth),
      clientW: Math.round(p.clientWidth),
      overflowX: Math.round(p.scrollWidth - p.clientWidth),
    }));
    const fonts = [...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family}:${f.weight}`);
    return { imgs, broken: imgs.filter((i) => !i.ok), panels, fontsCount: fonts.length };
  });

  console.log(`Images checked: ${audit.imgs.length}, broken: ${audit.broken.length}, fonts loaded: ${audit.fontsCount}`);
  if (audit.broken.length) console.log('BROKEN IMAGES:', audit.broken);
  console.log('Panel fit report:', JSON.stringify(audit.panels, null, 2));

  // 1) Export clean 120 × 120 cm Vector Print PDF
  await page.pdf({
    path: OUT_PDF_CLEAN,
    width: '1200mm',
    height: '1200mm',
    printBackground: true,
    preferCSSPageSize: true,
    margin: { top: 0, right: 0, bottom: 0, left: 0 },
  });
  console.log('ok Clean PDF ->', OUT_PDF_CLEAN);

  // 2) Capture high-res full poster preview + 6 crisp panel-half crops for visual QA
  await page.screenshot({ path: path.join(CHECK_DIR, 'full_clean.png'), clip: { x: 0, y: 0, width: W, height: H } });
  // Panel crops (left 0..1134, center 1134..3402, right 3402..4536; split top/bottom at 2268)
  const crops = [
    { name: 'left_top.png', clip: { x: 0, y: 0, width: 1134, height: 2268 } },
    { name: 'left_bottom.png', clip: { x: 0, y: 2268, width: 1134, height: 2268 } },
    { name: 'center_top.png', clip: { x: 1134, y: 0, width: 2268, height: 2560 } },
    { name: 'center_bottom.png', clip: { x: 1134, y: 2500, width: 2268, height: 2036 } },
    { name: 'right_top.png', clip: { x: 3402, y: 0, width: 1134, height: 2268 } },
    { name: 'right_bottom.png', clip: { x: 3402, y: 2268, width: 1134, height: 2268 } },
  ];
  for (const c of crops) {
    await page.screenshot({ path: path.join(CHECK_DIR, c.name), clip: c.clip });
    console.log('ok crop', c.name);
  }

  // Scaled 2400x2400 full-triptych shareable PNG preview
  const previewPage = await browser.newPage();
  await previewPage.setViewport({ width: 2400, height: 2400, deviceScaleFactor: 1 });
  await previewPage.goto(`${BASE}/poster/triptico-infomatrix.html?export=1`, { waitUntil: 'networkidle0', timeout: 60000 });
  await previewPage.evaluate(async () => {
    await document.fonts.ready;
    const p = document.getElementById('poster');
    const box = document.getElementById('scaleBox');
    const s = 2400 / p.offsetWidth;
    box.style.width = '2400px';
    box.style.height = '2400px';
    p.style.transform = `scale(${s})`;
    p.style.transformOrigin = 'top left';
  });
  await sleep(350);
  await previewPage.screenshot({ path: OUT_PREVIEW_PNG, clip: { x: 0, y: 0, width: 2400, height: 2400 } });
  await previewPage.close();
  console.log('ok Preview PNG ->', OUT_PREVIEW_PNG);

  // 3) Export Guides PDF (with 30cm / 90cm fold lines & safe zones)
  await page.evaluate(() => document.body.classList.add('show-guides'));
  await sleep(250);
  await page.pdf({
    path: OUT_PDF_GUIDES,
    width: '1200mm',
    height: '1200mm',
    printBackground: true,
    preferCSSPageSize: true,
    margin: { top: 0, right: 0, bottom: 0, left: 0 },
  });
  console.log('ok Guides PDF ->', OUT_PDF_GUIDES);
} finally {
  await browser?.close();
  await new Promise((r) => server.close(r));
}
