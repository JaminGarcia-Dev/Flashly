// Exporta todas las piezas impresas del Kit de Stand INFOMATRIX 2026 en PDF vectorial
// + QR HD de Cloudflare + capturas de inspección visual y genera el paquete ZIP final.
// Uso: node scripts/build-stand-kit.mjs
import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';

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
  if (!found) throw new Error('No se encontró Google Chrome. Define CHROME_PATH.');
  return found;
}

const puppeteer = await loadPuppeteer();

const REPO_ROOT = path.resolve('.');
const PACK_ROOT = path.resolve('stand-kit/Flashly_Kit_Stand_Infomatrix_2026');
const CHECK_DIR = path.resolve('stand-kit/out-check');

const DIRS = {
  tripticoPrincipal: path.join(PACK_ROOT, '00_Triptico_Principal_120x120cm'),
  qrCloudflare: path.join(PACK_ROOT, '01_QR_Stand_Cloudflare'),
  tripticoChico: path.join(PACK_ROOT, '02_Triptico_Chico_Folleto'),
  stickers: path.join(PACK_ROOT, '03_Plantillas_Stickers'),
  pantallas6: path.join(PACK_ROOT, '04_Triptico_6_Pantallas'),
  reporte: path.join(PACK_ROOT, '05_Reporte_Cientifico'),
};

for (const d of [...Object.values(DIRS), CHECK_DIR]) {
  await mkdir(d, { recursive: true });
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
};

const server = createServer(async (req, res) => {
  const raw = new URL(req.url, 'http://127.0.0.1').pathname;
  const rel = raw.replace(/^\/+/, '');
  const file = path.resolve(REPO_ROOT, decodeURIComponent(rel));
  if (!file.startsWith(REPO_ROOT)) { res.writeHead(403).end(); return; }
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

const JOBS = [
  {
    name: 'qr-stand',
    src: 'stand-kit/src/qr-stand-cloudflare.html',
    outPdf: path.join(DIRS.qrCloudflare, 'Cartel_Mesa_y_Caballete_QR_Cloudflare_Carta.pdf'),
    width: '215.9mm',
    height: '279.4mm',
    vpW: 816,
    vpH: 1056,
    pages: 2,
  },
  {
    name: 'triptico-chico',
    src: 'stand-kit/src/triptico-chico-folleto.html',
    outPdf: path.join(DIRS.tripticoChico, 'Flashly_Triptico_Folleto_Carta_DobleCara.pdf'),
    width: '279.4mm',
    height: '215.9mm',
    vpW: 1056,
    vpH: 816,
    pages: 2,
  },
  {
    name: 'stickers-logo',
    src: 'stand-kit/src/stickers-logo-flashly.html',
    outPdf: path.join(DIRS.stickers, 'Stickers_Logo_Flashly_Carta.pdf'),
    width: '215.9mm',
    height: '279.4mm',
    vpW: 816,
    vpH: 1056,
    pages: 1,
  },
  {
    name: 'stickers-stack',
    src: 'stand-kit/src/stickers-tecnologias-stack.html',
    outPdf: path.join(DIRS.stickers, 'Stickers_Tecnologias_Stack_Carta.pdf'),
    width: '215.9mm',
    height: '279.4mm',
    vpW: 816,
    vpH: 1056,
    pages: 1,
  },
  {
    name: 'pantallas-6',
    src: 'stand-kit/src/triptico-6-pantallas.html',
    outPdf: path.join(DIRS.pantallas6, 'Flashly_Triptico_6_Pantallas_Principales_Carta.pdf'),
    width: '215.9mm',
    height: '279.4mm',
    vpW: 816,
    vpH: 1056,
    pages: 6,
  },
];

let browser;
try {
  browser = await puppeteer.launch({
    executablePath: resolveChromePath(),
    headless: true,
    args: ['--no-sandbox', '--disable-gpu', '--font-render-hinting=none'],
  });

  for (const job of JOBS) {
    const page = await browser.newPage();
    await page.setViewport({ width: job.vpW, height: job.vpH, deviceScaleFactor: 2 });
    await page.goto(`${BASE}/${job.src}`, { waitUntil: 'networkidle0', timeout: 60000 });
    await page.evaluate(() => document.fonts.ready);
    await sleep(350);

    const check = await page.evaluate(() => {
      const imgs = [...document.querySelectorAll('img')];
      const broken = imgs.filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.getAttribute('src'));
      const blocks = [...document.querySelectorAll('.sheet, .spread, .page')];
      const overflows = blocks.map((el, idx) => ({
        idx: idx + 1,
        overflowY: Math.round(el.scrollHeight - el.clientHeight),
        overflowX: Math.round(el.scrollWidth - el.clientWidth),
      }));
      return { totalImgs: imgs.length, broken, pagesFound: blocks.length, overflows };
    });
    console.log(`[${job.name}] imgs=${check.totalImgs} broken=${check.broken.length} pages=${check.pagesFound} overflows=${JSON.stringify(check.overflows)}`);
    if (check.broken.length) throw new Error(`Broken images in ${job.name}: ${check.broken.join(', ')}`);

    await page.pdf({
      path: job.outPdf,
      width: job.width,
      height: job.height,
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
    });
    console.log(`  ok PDF -> ${path.basename(job.outPdf)}`);

    // Capture page-by-page QA PNGs
    for (let p = 0; p < job.pages; p++) {
      await page.screenshot({
        path: path.join(CHECK_DIR, `${job.name}_p${p + 1}.png`),
        clip: { x: 0, y: p * job.vpH, width: job.vpW, height: job.vpH },
      });
    }
    await page.close();
  }

  // Generate standalone 2400×2400 HD PNG of the Cloudflare Demo QR (crisp white squircle + URL)
  const qrPage = await browser.newPage();
  await qrPage.setViewport({ width: 1200, height: 1200, deviceScaleFactor: 2 });
  await qrPage.setContent(`
    <!DOCTYPE html><html><body style="margin:0;width:1200px;height:1200px;background:#FFFFFF;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:28px;font-family:sans-serif;">
      <img src="${BASE}/poster/assets/qr_demo_infomatrix.svg" style="width:940px;height:940px;display:block;" />
      <div style="font:700 42px/1 monospace;color:#0A0E17;letter-spacing:-0.5px;">flashly-utsv.pages.dev/demo</div>
    </body></html>
  `, { waitUntil: 'networkidle0' });
  await qrPage.screenshot({
    path: path.join(DIRS.qrCloudflare, 'QR_Flashly_Demo_Cloudflare_2400px.png'),
    clip: { x: 0, y: 0, width: 1200, height: 1200 },
  });
  await qrPage.close();
  console.log('  ok QR HD PNG -> QR_Flashly_Demo_Cloudflare_2400px.png');

  // Copy pure SVG QR + existing 120x120cm Triptych files
  await copyFile(
    path.resolve('poster/assets/qr_demo_infomatrix.svg'),
    path.join(DIRS.qrCloudflare, 'QR_Flashly_Demo_Cloudflare_Vector.svg'),
  );
  await copyFile(
    path.resolve('poster/Flashly_Triptico_Infomatrix_120x120cm.pdf'),
    path.join(DIRS.tripticoPrincipal, 'Flashly_Triptico_Infomatrix_120x120cm.pdf'),
  );
  await copyFile(
    path.resolve('poster/Flashly_Triptico_Infomatrix_Preview.png'),
    path.join(DIRS.tripticoPrincipal, 'Flashly_Triptico_Infomatrix_Preview.png'),
  );

  // Copy sticker sheets as crisp high-res PNGs too (convenient for WhatsApp/impresoras rápidas)
  await copyFile(path.join(CHECK_DIR, 'stickers-logo_p1.png'), path.join(DIRS.stickers, 'Stickers_Logo_Flashly_Preview.png'));
  await copyFile(path.join(CHECK_DIR, 'stickers-stack_p1.png'), path.join(DIRS.stickers, 'Stickers_Tecnologias_Stack_Preview.png'));

  // Write print shop instructions README inside ZIP
  const guiaTxt = `=======================================================================
FLASHLY · KIT DE IMPRESIÓN Y STAND — INFOMATRIX VERACRUZ SUR 2026
Proyecto 41718 · UTSV Campus Nanchital · Viernes 11 de diciembre 2026
=======================================================================

GUÍA RÁPIDA PARA LA IMPRENTA (especificaciones exactas por carpeta):

00_Triptico_Principal_120x120cm/
  - Flashly_Triptico_Infomatrix_120x120cm.pdf
  - Imprimir a tamaño real: 120 x 120 cm en LONA MATE (evita reflejos).
  - Dobleces exactos en 30 cm y 90 cm (panel central 60 cm, laterales 30 cm).

01_QR_Stand_Cloudflare/
  - Cartel_Mesa_y_Caballete_QR_Cloudflare_Carta.pdf (2 páginas Carta):
      * Pág. 1: Cartel vertical completo para portarretrato acrílico o caballete.
      * Pág. 2: Tarjeta doble cara plegable (imprimir en opalina 225g y doblar
        por la línea punteada central; se para sola en la mesa viendo ambos lados).
  - QR_Flashly_Demo_Cloudflare_2400px.png y Vector .svg (enlace: https://flashly-utsv.pages.dev/demo)

02_Triptico_Chico_Folleto/
  - Flashly_Triptico_Folleto_Carta_DobleCara.pdf (2 páginas Carta Horizontal)
  - Imprimir DOBLE CARA al 100% en modo "VOLTEAR POR EL BORDE CORTO"
    (Short-Edge Flip) en papel couché 150g u opalina delgada y doblar en 3 partes.

03_Plantillas_Stickers/
  - Stickers_Logo_Flashly_Carta.pdf (18 stickers del logo oficial Flashly)
  - Stickers_Tecnologias_Stack_Carta.pdf (16 stickers de React Native, TypeScript,
    Expo, CSS3, HTML5/PWA, Firebase, Cloudflare, Cloudinary, Node, Zod, Jest, etc.)
  - Imprimir al 100% (SIN ajustar a página) en papel adhesivo fotográfico o vinil
    adhesivo tamaño Carta y recortar sobre la línea punteada gris.

04_Triptico_6_Pantallas/
  - Flashly_Triptico_6_Pantallas_Principales_Carta.pdf (6 páginas Carta Vertical)
  - Imprimir una cara en opalina 200-225g o couché grueso.
  - Dos usos recomendados:
      a) Carpeta/engargolado con micas transparentes en la mesa para pasar hoja por hoja.
      b) Unir de 3 en 3 (págs. 1-3 y 4-6) en acordeón tipo tríptico visual grande.

05_Reporte_Cientifico/
  - Reporte_Cientifico_Infomatrix_41718_Flashly_Stand_Pags1-13.pdf
    (Versión pública para dejar en la mesa del stand SIN credenciales ni INE).
  - Reporte_Cientifico_Infomatrix_41718_Flashly_Completo_Pags1-14.pdf
    (Versión completa con Anexo A solo para respaldo de registro/equipo).
`;
  await writeFile(path.join(PACK_ROOT, 'LEEME_Guia_Impresion_Stand.txt'), guiaTxt, 'utf-8');
  console.log('  ok README written');
} finally {
  await browser?.close();
  await new Promise((r) => server.close(r));
}
