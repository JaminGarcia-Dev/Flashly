// Captura pantallas reales en 2x Retina (780x1688) de la app compilada en dist/
// para la presentación ejecutiva/explainer de Flashly.
// Uso: node scripts/capture-presentation-screens.mjs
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

const DIST_ROOT = path.resolve('dist');
const OUT_DIR = path.resolve('presentation/assets/screens');
await mkdir(OUT_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
};

const server = createServer(async (req, res) => {
  const raw = new URL(req.url, 'http://127.0.0.1').pathname;
  const file = path.resolve(DIST_ROOT, '.' + decodeURIComponent(raw));
  if (file !== DIST_ROOT && !file.startsWith(DIST_ROOT + path.sep)) {
    res.writeHead(403).end();
    return;
  }
  const candidates = [file, file + '.html', path.join(file, 'index.html')];
  if (!path.extname(file)) candidates.push(path.join(DIST_ROOT, 'index.html'));
  for (const f of candidates) {
    try {
      const b = await readFile(f);
      res.writeHead(200, {
        'Content-Type': MIME[path.extname(f)] ?? 'application/octet-stream',
        'Content-Length': b.length,
      }).end(b);
      return;
    } catch {}
  }
  res.writeHead(404).end();
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const BASE = `http://127.0.0.1:${server.address().port}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let browser;
try {
  browser = await puppeteer.launch({
    executablePath: resolveChromePath(),
    headless: true,
    args: ['--no-sandbox', '--disable-gpu'],
  });

  // 1) Captura de Login / Acceso institucional (sesión limpia, sin demo)
  {
    const ctx = await browser.createBrowserContext();
    const page = await ctx.newPage();
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await page.setBypassServiceWorker(true);
    await page.goto(`${BASE}/login`, { waitUntil: 'networkidle0', timeout: 60000 }).catch(() => {});
    await sleep(1600);
    // Intenta cambiar a la pestaña "Crear cuenta" si está disponible para mostrar el selector institucional
    await page.screenshot({ path: path.join(OUT_DIR, '01_login.png') });
    console.log('ok 01_login.png', await page.evaluate(() => location.pathname));
    await ctx.close();
  }

  // 2) Sesión interactiva /demo (todas las pantallas principales con datos realistas)
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.setBypassServiceWorker(true);
  // Abortamos peticiones externas para que cargue rápido y limpio sin fallos de red externa
  await page.setRequestInterception(true);
  page.on('request', (req) => {
    const url = req.url();
    if (/^https?:/.test(url) && !url.startsWith(BASE + '/')) return req.abort();
    return req.continue();
  });

  await page.goto(`${BASE}/demo`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForFunction(() => location.pathname.includes('/today') && document.body.innerText.length > 180, {
    timeout: 60000,
  });
  await sleep(1500);

  // Cerrar el modal "Saltar guía" para obtener pantallas 100% limpias
  const skipped = await page.evaluate(() => {
    const els = [...document.querySelectorAll('div, span, button, [role="button"]')];
    const skip = els.find((e) => e.textContent?.trim() === 'Saltar guía');
    if (skip) {
      skip.click();
      return true;
    }
    return false;
  });
  console.log('Saltar guía clicked:', skipped);
  await sleep(900);

  // Captura 02: Hoy (parte superior: avisos, notas 24h, inicio de momentos)
  await page.screenshot({ path: path.join(OUT_DIR, '02_hoy.png') });
  console.log('ok 02_hoy.png');

  // Helper para hacer scroll en el contenedor scrollable principal de React Native Web
  const scrollMain = async (px) => {
    await page.evaluate((delta) => {
      const scrollers = [...document.querySelectorAll('*')].filter((el) => {
        const s = getComputedStyle(el);
        return (s.overflowY === 'auto' || s.overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 80;
      });
      if (scrollers.length) {
        scrollers.sort((a, b) => b.scrollHeight - a.scrollHeight);
        scrollers[0].scrollTop = delta;
      } else {
        window.scrollTo(0, delta);
      }
    }, px);
    await sleep(600);
  };

  // Captura 03: Hoy desplazado a los Momentos Duales del día
  await scrollMain(440);
  await page.screenshot({ path: path.join(OUT_DIR, '03_hoy_momentos.png') });
  console.log('ok 03_hoy_momentos.png');
  await scrollMain(0);

  // Helper para navegar por clic en texto visible
  const clickText = async (needle) => {
    const ok = await page.evaluate((text) => {
      const all = [...document.querySelectorAll('[role="tab"], [role="button"], button, a, div')];
      const matches = all.filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 12 && r.height > 12 && el.textContent?.trim().includes(text);
      });
      // Preferir el elemento más pequeño (más específico)
      matches.sort((a, b) => a.textContent.length - b.textContent.length);
      if (matches[0]) {
        matches[0].click();
        return matches[0].textContent.trim().slice(0, 40);
      }
      return null;
    }, needle);
    await sleep(1100);
    return ok;
  };

  // Captura 04: Descubrir UTSV
  await clickText('Descubrir');
  await page.screenshot({ path: path.join(OUT_DIR, '04_descubrir.png') });
  console.log('ok 04_descubrir.png', await page.evaluate(() => location.pathname));

  // Captura 05: Descubrir desplazado hacia Radar de lugares / comunidad
  await scrollMain(620);
  await page.screenshot({ path: path.join(OUT_DIR, '05_descubrir_radar.png') });
  console.log('ok 05_descubrir_radar.png');
  await scrollMain(0);

  // Captura 06: Chat Global en vivo (desde tarjeta en Descubrir)
  console.log('Opening Chat Global:', await clickText('¿Qué está pasando ahorita'));
  await sleep(600);
  await page.screenshot({ path: path.join(OUT_DIR, '06_chat_global.png') });
  console.log('ok 06_chat_global.png', await page.evaluate(() => location.pathname));

  // Volver a Descubrir
  await page.evaluate(() => history.back());
  await sleep(900);

  // Captura 07: Apoyo Escolar por carrera
  console.log('Opening Apoyo Escolar:', await clickText('Apoyo Escolar'));
  await sleep(700);
  await page.screenshot({ path: path.join(OUT_DIR, '07_apoyo_escolar.png') });
  console.log('ok 07_apoyo_escolar.png', await page.evaluate(() => location.pathname));

  // Volver a Descubrir
  await page.evaluate(() => history.back());
  await sleep(900);

  // Captura 08: Convenios + QR local
  console.log('Opening Convenios:', await clickText('Convenios'));
  await sleep(700);
  await page.screenshot({ path: path.join(OUT_DIR, '08_convenios.png') });
  console.log('ok 08_convenios.png', await page.evaluate(() => location.pathname));

  // Abrir un cupón QR si existe botón "Ver cupón" o "QR"
  const qrOpened = await clickText('Ver cupón') || await clickText('Canjear') || await clickText('Mostrar QR') || await clickText('Código QR');
  console.log('QR modal click:', qrOpened);
  await sleep(700);
  await page.screenshot({ path: path.join(OUT_DIR, '08b_convenio_qr.png') });
  console.log('ok 08b_convenio_qr.png');

  // Volver a Hoy para abrir Mensajes Directos (DM real con Luis Pérez)
  await page.evaluate(() => history.back());
  await sleep(700);
  await clickText('Hoy');
  await sleep(700);

  // Captura 09: Mensajes Directos (DM real)
  const dmBtn = await page.$('[aria-label="Chat privado"]');
  if (dmBtn) {
    await dmBtn.click();
    await sleep(900);
    const searchSel = 'input[placeholder^="Buscar compañero"]';
    if (await page.$(searchSel)) {
      await page.type(searchSel, 'Luis Pérez');
      await sleep(700);
      await page.evaluate(() => {
        const matches = [...document.querySelectorAll('[role="button"]')].filter(
          (e) => e.textContent?.includes('Luis Pérez') && e.getBoundingClientRect().height > 0,
        );
        matches.at(-1)?.click();
      });
      await sleep(900);
      const comp = await page.$('[placeholder="Escribe un mensaje..."]');
      if (comp) {
        await page.type('[placeholder="Escribe un mensaje..."]', '¿Traes el sensor para la presentación de Integradora?');
        await sleep(300);
        const sendBtn = await page.$('[aria-label="Enviar"]');
        if (sendBtn) await sendBtn.click();
        await sleep(800);
      }
    }
    await page.screenshot({ path: path.join(OUT_DIR, '09_mensajes_dm.png') });
    console.log('ok 09_mensajes_dm.png', await page.evaluate(() => location.pathname));
    await page.evaluate(() => history.back());
    await sleep(700);
  }

  // Captura 10: Perfil
  await clickText('Perfil');
  await sleep(900);
  await page.screenshot({ path: path.join(OUT_DIR, '10_perfil.png') });
  console.log('ok 10_perfil.png', await page.evaluate(() => location.pathname));

  // Captura 11: Ajustes (botón engrane en perfil)
  const settingsClicked = await page.evaluate(() => {
    const btn = document.querySelector('[aria-label*="Ajustes"], [aria-label*="Configuración"]');
    if (btn) { btn.click(); return true; }
    // Buscar botón de la esquina superior derecha
    const btns = [...document.querySelectorAll('[role="button"]')].filter((b) => {
      const r = b.getBoundingClientRect();
      return r.top < 120 && r.left > 300 && r.width < 60;
    });
    if (btns[0]) { btns[0].click(); return true; }
    return false;
  });
  console.log('Settings clicked:', settingsClicked);
  await sleep(900);
  await page.screenshot({ path: path.join(OUT_DIR, '11_ajustes.png') });
  console.log('ok 11_ajustes.png', await page.evaluate(() => location.pathname));

  // Captura 12: Panel Admin (vía botón o navegación interna)
  await page.evaluate(() => history.back());
  await sleep(600);
  await scrollMain(700);
  const adminOpened = await clickText('Panel de administración') || await clickText('Administrar') || await clickText('Panel admin');
  console.log('Admin clicked:', adminOpened);
  await sleep(800);
  await page.screenshot({ path: path.join(OUT_DIR, '12_admin.png') });
  console.log('ok 12_admin.png', await page.evaluate(() => location.pathname));

  await ctx.close();
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
}
