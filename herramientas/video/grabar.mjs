#!/usr/bin/env node
/**
 * Graba el video tutorial «Nombrario · cómo se juega, paso a paso» en UNA SOLA TOMA EN VIVO.
 *
 * Abre el juego real en Chrome/Edge (con tu GPU), lo juega siguiendo el guion de abajo y graba la
 * pantalla de corrido a 30 fps, como cualquier tutorial grabado en vivo. Una manita muestra cada toque
 * y una franja inferior lleva los subtítulos. Las tarjetas de capítulo aparecen ENCIMA del juego, sin cortar.
 * Al terminar arma el audio con la música, los efectos y la voz de Tuga en el momento exacto en que sonaron.
 *
 * Uso:  GRABAR_VIDEO.bat   (o)   node herramientas/video/grabar.mjs [--navegador chrome|msedge] [--ventana-oculta]
 * Salida: video_tutorial/Nombrario_tutorial.mp4
 */
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync, renameSync } from 'node:fs';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir, platform } from 'node:os';

const AQUI = dirname(fileURLToPath(import.meta.url));
const RAIZ = resolve(AQUI, '..', '..');
const DIST = join(RAIZ, 'dist');
const AUDIO = join(RAIZ, 'src', 'recursos', 'audio');
const SALIDA = join(RAIZ, 'video_tutorial');
const FPS = 30, W = 1920, H = 1080, ALTO_JUEGO = 900, PUERTO = 8765;

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const NAVEGADOR = opt('--navegador', null);
const OCULTA = args.includes('--ventana-oculta');
const CANVAS = args.includes('--canvas');          // solo para equipos sin GPU

let chromium, FFMPEG;
try { ({ chromium } = await import('playwright-core')); } catch { falla('Falta playwright-core. Corre GRABAR_VIDEO.bat (lo instala la primera vez).'); }
try { FFMPEG = (await import('ffmpeg-static')).default; } catch { FFMPEG = 'ffmpeg'; }
if (!existsSync(join(DIST, 'index.html'))) falla('No encuentro dist/index.html. Compila el juego primero (npm run build).');

function falla(m) { console.error('\n  ✖ ' + m + '\n'); process.exit(1); }
const log = (m) => console.log('  ' + m);
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

// ─────────────────────────── servidor estático de dist/ ───────────────────────────
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.json': 'application/json', '.ico': 'image/x-icon' };
const servidor = createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const f = normalize(join(DIST, p));
  if (!f.startsWith(DIST) || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TIPOS[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  createReadStream(f).pipe(res);
});
await new Promise((ok, mal) => servidor.once('error', mal).listen(PUERTO, '127.0.0.1', ok))
  .catch(() => falla(`El puerto ${PUERTO} está ocupado. Cierra lo que lo use y vuelve a intentar.`));

// ─────────────────────────── lo que se inyecta en la página ───────────────────────────
const INYECTAR = String.raw`(() => {
  const ALTO = ${ALTO_JUEGO};
  Object.defineProperty(window, 'innerHeight', { get: () => ALTO });

  // azar con semilla: mismos nombres en cada grabación
  let s = 20261207 >>> 0;
  Math.random = () => { s += 0x6D2B79F5; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  // registro de lo que dice Tuga (la voz real sigue sonando)
  window.__habla = [];
  try {
    const ss = window.speechSynthesis, hablar = ss.speak.bind(ss);
    ss.speak = (u) => {
      const e = { t: performance.now(), texto: u.text, rate: u.rate || 1, voz: u.voice ? u.voice.name : '' };
      window.__habla.push(e);
      const os = u.onstart;
      u.onstart = (ev) => { e.inicio = performance.now(); os && os.call(u, ev); };
      u.addEventListener && u.addEventListener('start', () => { e.inicio = e.inicio || performance.now(); });
      return hablar(u);
    };
  } catch (e) {}

  // registro de sonidos del juego
  window.__sonidos = [];
  const enganchar = () => {
    const g = window.__nombrario;
    if (!g || !g.sound || g.sound.__enganchado) return setTimeout(enganchar, 50);
    const sm = g.sound; sm.__enganchado = true;
    const play0 = sm.play.bind(sm), add0 = sm.add.bind(sm);
    sm.play = (k, c) => { window.__sonidos.push({ t: performance.now(), k, c: c || {} }); window.__enPlay = true; try { return play0(k, c); } finally { window.__enPlay = false; } };
    sm.add = (k, c) => {
      const snd = add0(k, c);
      if (window.__enPlay) return snd;
      const p0 = snd.play.bind(snd);
      snd.play = (...a) => { window.__sonidos.push({ t: performance.now(), k, c: c || {}, bucle: !!(c && c.loop) }); return p0(...a); };
      const d0 = snd.destroy.bind(snd);
      snd.destroy = () => { window.__sonidos.push({ t: performance.now(), k, fin: true }); return d0(); };
      return snd;
    };
  };
  enganchar();

  // estilos
  const st = document.createElement('style');
  st.textContent = [
    '#juego { bottom: auto !important; height: ' + ALTO + 'px !important; }',
    '#franja { position: fixed; left: 0; right: 0; top: ' + ALTO + 'px; height: ' + (1080 - ALTO) + 'px; z-index: 10;',
    'background: #FFF6E2; display: flex; align-items: center; gap: 36px; padding: 0 64px; box-sizing: border-box;',
    'font-family: Fredoka, sans-serif; color: #2B2A3A; }',
    '#franja::before { content: ""; position: absolute; left: 0; right: 0; top: -14px; height: 16px;',
    'background: radial-gradient(circle at 12px 16px, #FFF6E2 12px, transparent 13px) 0 0 / 24px 16px repeat-x; }',
    '#chip { flex: none; background: #0F7C8A; color: #FFFDF7; font-weight: 600; font-size: 30px; padding: 14px 28px;',
    'border-radius: 18px; transform: rotate(-2deg); box-shadow: 0 6px 0 rgba(43,42,58,.18); }',
    '#sub { font-weight: 600; font-size: 48px; line-height: 1.12; }',
    '#sub b { color: #E5487A; font-weight: 600; }',
    '#mano { position: fixed; left: 0; top: 0; width: 120px; height: 160px; z-index: 20; pointer-events: none; opacity: 0; transform-origin: 48px 6px; }',
    '#onda { position: fixed; z-index: 19; pointer-events: none; border: 8px solid #FFA928; border-radius: 50%; opacity: 0; }',
    '#tarjeta { position: fixed; inset: 0; z-index: 30; opacity: 0; pointer-events: none; font-family: Fredoka, sans-serif; color: #2B2A3A; }'
  ].join('\n');
  const ponerEstilo = () => { if (!st.isConnected) (document.head || document.documentElement).appendChild(st); };
  if (document.documentElement) ponerEstilo();
  else new MutationObserver((_, ob) => { if (document.documentElement) { ponerEstilo(); ob.disconnect(); } }).observe(document, { childList: true });

  const MANO = '<svg viewBox="0 0 120 160" width="120" height="160" xmlns="http://www.w3.org/2000/svg"><g transform="rotate(-18 48 6)">' +
    '<g fill="#2B2A3A" stroke="#2B2A3A" stroke-width="14" stroke-linejoin="round"><rect x="33" y="4" width="30" height="80" rx="15"/><rect x="14" y="60" width="88" height="74" rx="28"/>' +
    '<rect x="60" y="52" width="26" height="40" rx="13"/><rect x="82" y="60" width="22" height="36" rx="11"/><rect x="-2" y="78" width="44" height="26" rx="13" transform="rotate(-28 20 91)"/>' +
    '<rect x="24" y="126" width="70" height="28" rx="8"/></g><g fill="#FFFDF7"><rect x="33" y="4" width="30" height="80" rx="15"/><rect x="14" y="60" width="88" height="74" rx="28"/>' +
    '<rect x="60" y="52" width="26" height="40" rx="13"/><rect x="82" y="60" width="22" height="36" rx="11"/><rect x="-2" y="78" width="44" height="26" rx="13" transform="rotate(-28 20 91)"/></g>' +
    '<rect x="24" y="126" width="70" height="28" rx="8" fill="#FFA928"/><path d="M40 22 q8 -6 16 0" stroke="#E9E1CF" stroke-width="4" fill="none" stroke-linecap="round"/></g></svg>';

  window.addEventListener('DOMContentLoaded', () => {
    ponerEstilo();
    const f = document.createElement('div'); f.id = 'franja'; f.innerHTML = '<div id="chip"></div><div id="sub"></div>'; document.body.appendChild(f);
    const m = document.createElement('div'); m.id = 'mano'; m.innerHTML = MANO; document.body.appendChild(m);
    const o = document.createElement('div'); o.id = 'onda'; document.body.appendChild(o);
    const t = document.createElement('div'); t.id = 'tarjeta'; document.body.appendChild(t);
  });

  // animaciones en vivo (reloj real)
  const $ = (id) => document.getElementById(id);
  const anima = (ms, fn) => new Promise((ok) => { const t0 = performance.now(); const paso = (now) => { const a = Math.min(1, (now - t0) / ms); fn(a); a < 1 ? requestAnimationFrame(paso) : ok(); }; requestAnimationFrame(paso); });
  const suave = (a) => 0.5 - 0.5 * Math.cos(Math.PI * a);
  const mano = { x: 1100, y: 1200, op: 0, esc: 1 };
  const pintar = () => { const m = $('mano'); if (!m) return; m.style.opacity = mano.op; m.style.transform = 'translate(' + (mano.x - 48) + 'px,' + (mano.y - 6) + 'px) scale(' + mano.esc + ')'; };
  window.__ov = {
    async manoVisible(si, ms = 250) { const a = mano.op, b = si ? 1 : 0; await anima(ms, (k) => { mano.op = a + (b - a) * k; pintar(); }); },
    async mover(x, y, ms = 700) {
      if (mano.op < 0.5) { mano.x = x + 160; mano.y = y + 220; pintar(); await this.manoVisible(true, 220); }
      const x0 = mano.x, y0 = mano.y;
      await anima(ms, (k) => { const a = suave(k); mano.x = x0 + (x - x0) * a; mano.y = y0 + (y - y0) * a - Math.sin(Math.PI * a) * 40; pintar(); });
    },
    async apretar() { await anima(120, (k) => { mano.esc = 1 - 0.12 * k; pintar(); }); },
    async soltar() {
      const o = $('onda');
      await anima(330, (k) => { mano.esc = 0.88 + 0.12 * k; pintar(); const r = 16 + k * 66;
        o.style.left = (mano.x - r) + 'px'; o.style.top = (mano.y - r) + 'px'; o.style.width = o.style.height = (2 * r) + 'px'; o.style.opacity = 0.9 * (1 - k); });
      o.style.opacity = 0;
    },
    async decir(chip, html) {
      const c = $('chip'), s = $('sub');
      if (s.innerHTML) await anima(180, (k) => { s.style.opacity = 1 - k; });
      if (chip !== null) { c.textContent = chip; c.style.display = chip ? '' : 'none'; }
      s.innerHTML = html;
      await anima(200, (k) => { s.style.opacity = k; });
    },
    async tarjeta(html, ms) {
      const t = $('tarjeta'); t.innerHTML = html;
      await anima(350, (k) => { t.style.opacity = k; });
      await new Promise((r) => setTimeout(r, ms));
      await anima(350, (k) => { t.style.opacity = 1 - k; });
      t.innerHTML = '';
    },
  };

  // buscar cosas en el juego (devuelve coordenadas en la página)
  window.__busca = (q) => {
    const g = window.__nombrario; if (!g) return null;
    const cv = g.canvas.getBoundingClientRect(), kx = cv.width / g.scale.width, ky = cv.height / g.scale.height;
    const css = (o) => { const m = o.getWorldTransformMatrix(); return [cv.left + m.tx * kx, cv.top + m.ty * ky]; };
    const t = g.scene.getScene('Taller');
    const activo = t && t.sys.isActive() && t.est;
    const nec = activo ? t.est.chars[t.est.pos[t.est.k]] : null;
    const libres = activo ? t.est.fichas.filter((f) => !f.usada && f.input && f.input.enabled) : [];
    const nrm = (c) => c.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    if (q.info) return activo ? { palabra: t.palabraActual, nec, k: t.est.k, terminado: t.est.terminado, modo: t.est.modo, libres: libres.length } : null;
    if (q.necesaria) { const f = libres.find((f) => f.letra === nec); return f ? css(f) : null; }
    if (q.pista) { const f = libres.find((f) => f.twPista); return f ? css(f) : null; }
    if (q.mal) { const f = libres.find((f) => nrm(f.letra) !== nrm(nec || '')); return f ? css(f) : null; }
    let hallado = null;
    const visitar = (o) => {
      if (hallado || !o || !o.visible) return;
      if (o.type === 'Text' && (o.text === q.texto || (q.empieza && o.text.startsWith(q.empieza)))) {
        const p = o.parentContainer; hallado = (p && p.input && p.input.enabled) ? css(p) : css(o); return;
      }
      if (o.list) o.list.forEach(visitar);
    };
    g.scene.getScenes(true).slice().reverse().forEach((sc) => sc.children.list.slice().reverse().forEach(visitar));
    return hallado;
  };
})();`;

// ─────────────────────────── navegador ───────────────────────────
log('Abriendo el navegador…');
const flags = ['--autoplay-policy=no-user-gesture-required', '--force-device-scale-factor=1', '--disable-background-timer-throttling',
  '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--hide-scrollbars', '--disable-infobars'];
let navegador = null;
const intentos = NAVEGADOR ? [NAVEGADOR] : (process.env.CHROME_PATH ? ['ruta'] : ['chrome', 'msedge']);
for (const canal of intentos) {
  try {
    navegador = await chromium.launch(canal === 'ruta' ? { executablePath: process.env.CHROME_PATH, headless: OCULTA, args: flags }
      : { channel: canal, headless: OCULTA, args: flags });
    log(`Navegador: ${canal === 'ruta' ? process.env.CHROME_PATH : canal}`); break;
  } catch (e) { /* probar el siguiente */ }
}
if (!navegador) falla('No encontré Google Chrome ni Microsoft Edge instalados.');
const ctx = await navegador.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
const pg = await ctx.newPage();
const erroresPagina = [];
pg.on('pageerror', (e) => erroresPagina.push(String(e)));
await pg.addInitScript(INYECTAR);
await pg.addInitScript(() => { try { localStorage.clear(); } catch (e) {} });
await pg.goto(`http://127.0.0.1:${PUERTO}/${CANVAS ? '?render=canvas' : ''}`);
await pg.waitForFunction(() => window.__nombrario && window.__nombrario.scene.getScene('Portada').sys.isActive(), null, { timeout: 60000 });
const renderer = await pg.evaluate(() => window.__nombrario.renderer.type === 2 ? 'WebGL (GPU)' : 'Canvas');
log(`Juego listo · dibujo: ${renderer}`);
await espera(1500);

// ─────────────────────────── grabación continua ───────────────────────────
mkdirSync(SALIDA, { recursive: true });
const VIDEO_MUDO = join(SALIDA, 'video_mudo.mp4');
const ff = spawn(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
  '-vf', `scale=${W}:${H}:flags=lanczos,format=yuv420p`, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-r', String(FPS), '-g', '60', VIDEO_MUDO],
  { stdio: ['pipe', 'inherit', 'inherit'] });
const cdp = await ctx.newCDPSession(pg);
let ultimo = null, escritos = 0, t0 = 0, p0 = 0, grabando = false, cuadrosNuevos = 0;
cdp.on('Page.screencastFrame', ({ data, sessionId }) => {
  ultimo = Buffer.from(data, 'base64'); cuadrosNuevos++;
  cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
});
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: W, maxHeight: H, everyNthFrame: 1 });
while (!ultimo) await espera(20);
const ahora = () => Number(process.hrtime.bigint() / 1000000n);
t0 = ahora(); p0 = await pg.evaluate(() => performance.now()); grabando = true;
const reloj = setInterval(() => {
  if (!grabando) return;
  const n = Math.floor((ahora() - t0) * FPS / 1000);
  while (escritos < n) { ff.stdin.write(ultimo); escritos++; }
}, 5);
const tVideo = () => (ahora() - t0) / 1000;
const capitulos = [];
log('● Grabando en vivo… (no minimices la ventana)');

// ─────────────────────────── acciones del guion ───────────────────────────
const ev = (fn, a) => pg.evaluate(fn, a);
async function busca(q, maxS = 15) {
  const fin = Date.now() + maxS * 1000;
  while (Date.now() < fin) { const p = await ev((q) => window.__busca(q), q); if (p) return p; await espera(80); }
  throw new Error('No encontré ' + JSON.stringify(q));
}
async function hasta(fn, arg, maxS = 30) {
  const fin = Date.now() + maxS * 1000;
  while (Date.now() < fin) { if (await ev(fn, arg)) return; await espera(80); }
  throw new Error('Tiempo agotado esperando ' + String(fn).slice(0, 80));
}
const info = () => ev(() => window.__busca({ info: true }));
const decir = (html, chip = null, pausa = 0) => ev(([c, h]) => window.__ov.decir(c, h), [chip, html]).then(() => espera(pausa * 1000));
const mano = (si = true) => ev((s) => window.__ov.manoVisible(s), si);
async function tocar(q, s = 0.7, despues = 0.35) {
  const [x, y] = Array.isArray(q) ? q : await busca(q);
  await ev(([x, y, ms]) => window.__ov.mover(x, y, ms), [x, y, Math.round(s * 1000)]);
  await pg.mouse.move(x, y);
  await ev(() => window.__ov.apretar());
  await pg.mouse.down(); await espera(40); await pg.mouse.up();
  await ev(() => window.__ov.soltar());
  if (despues) await espera(despues * 1000);
}
async function tarjeta(nombre, html, seg = 2.6) {
  capitulos.push({ t: tVideo(), nombre });
  await mano(false);
  await ev(([h, ms]) => window.__ov.tarjeta(h, ms), [html, Math.round(seg * 1000)]);
}
async function resolver(lento = 0.55) {
  for (let i = 0; i < 20; i++) {
    const s = await info(); if (!s || s.terminado) return;
    await tocar({ necesaria: true }, lento, 0.15);
  }
}
const terminado = () => ev(() => !!window.__busca({ texto: '¡Nivel terminado!' }));
async function siguiente(anterior) {
  await hasta((a) => { const i = window.__busca({ info: true }); return !!window.__busca({ texto: '¡Nivel terminado!' }) || (i && i.palabra !== a && i.libres > 0 && !i.terminado); }, anterior, 30);
  if (await terminado()) return null;
  await espera(600);
  return (await info()).palabra;
}
async function primera() {
  await hasta(() => { const i = window.__busca({ info: true }); return i && i.libres > 0 && !i.terminado; }, null, 30);
  await espera(800);
  return (await info()).palabra;
}

// ─────────────────────────── tarjetas ───────────────────────────
const COLORES = ['#F6C9A0', '#F2E7C9', '#C9E8F0', '#0F7C8A', '#F6C9A0', '#0F7C8A', '#D9CBFA', '#2B2A3A', '#F7B6C8'];
const fichas = (p, tam = 104) => [...p].map((ch, i) => { const bg = COLORES[i % COLORES.length]; const col = (bg === '#0F7C8A' || bg === '#2B2A3A') ? '#FFFDF7' : '#2B2A3A';
  return `<span style="display:inline-grid;place-items:center;width:${tam}px;height:${tam}px;margin:0 4px;background:${bg};color:${col};font:600 ${Math.round(tam * 0.62)}px Fredoka;transform:rotate(${[-3, 2, -1, 3, -2, 1][i % 6]}deg);box-shadow:0 8px 0 rgba(43,42,58,.18);border-radius:6px">${ch}</span>`; }).join('');
const hoja = (num, titulo, frase, extra = '') => `<div style="position:absolute;inset:0;background:radial-gradient(circle at 50% 40%, #1A95A1, #0A5C67)"></div>
  <div style="position:absolute;left:50%;top:50%;width:1380px;padding:70px 80px 80px;transform:translate(-50%,-50%) rotate(-0.6deg);background:#FFF6E2;box-shadow:0 22px 0 rgba(0,0,0,.18);text-align:center;border-radius:10px">
  <div style="position:absolute;left:90px;top:-22px;width:190px;height:46px;background:rgba(255,201,60,.75);transform:rotate(-4deg)"></div>
  <div style="position:absolute;right:90px;top:-22px;width:190px;height:46px;background:rgba(255,201,60,.75);transform:rotate(3deg)"></div>
  ${num ? `<div style="display:inline-block;background:#FFA928;color:#2B2A3A;font:600 40px Fredoka;padding:12px 34px;border-radius:20px;transform:rotate(-2deg);box-shadow:0 8px 0 rgba(43,42,58,.2)">${num}</div>` : ''}
  <div style="font:600 92px Fredoka;color:#2B2A3A;margin-top:34px;line-height:1.05">${titulo}</div>
  <div style="font:500 46px Fredoka;color:#0F7C8A;margin-top:26px;line-height:1.2">${frase}</div>${extra}</div>`;

// ─────────────────────────── GUION ───────────────────────────
try {
  await tarjeta('Inicio', hoja('', 'Cómo se juega<br>paso a paso', 'Misión 1 · Taller de recortes', `<div style="margin-top:46px">${fichas('Nombrario')}</div>`), 3.2);

  // Empezar
  await decir('En la portada, toca el botón <b>«Jugar»</b>.', 'Empezar', 1.0);
  await tocar({ texto: 'Jugar' }, 0.8, 0.6);
  await busca({ texto: 'Listo' });
  await decir('Escribe tu nombre tocando sus letras en el teclado.', null, 0.4);
  for (const ch of 'sofi') await tocar({ texto: ch }, 0.45, 0.12);
  await decir('Cuando termines, toca <b>«Listo»</b>.', null, 0.3);
  await tocar({ texto: 'Listo' }, 0.6, 0.4);
  await mano(false);
  await decir('Tuga te cuenta la historia: el viento revolvió las letras de la isla.', null, 0.5);
  let p = await busca({ texto: '¡Sí, vamos!' }, 40);
  await decir('Para ayudar, toca <b>«¡Sí, vamos!»</b>.', null, 0.4);
  await tocar(p, 0.7, 0.3);
  p = await busca({ empieza: 'Taller de recortes' }, 20);
  await decir('En el mapa, toca el <b>Taller de recortes</b>.', null, 0.5);
  await tocar(p, 0.8, 0.6);
  p = await busca({ texto: 'Tu nombre y nombres cortos' });
  await decir('Elige el <b>nivel 1</b>. Los demás se abren al ir ganando.', null, 0.8);
  await tocar(p, 0.7, 0.1);

  // Nivel 1
  await tarjeta('Nivel 1 · Tu nombre y nombres cortos', hoja('Nivel 1', 'Tu nombre y nombres cortos', 'Arma tu nombre con ayuda de las letras guía.'));
  await decir('Arma tu nombre letra por letra.', 'Nivel 1');
  let palabra = await primera();
  await decir('Toca las letras <b>en orden</b>, igual que el modelo de arriba.', null, 0.6);
  await tocar({ necesaria: true }, 0.8, 0.6);
  await decir('Las letras claritas dentro de las casillas te dicen cuál sigue.', null, 0.5);
  await tocar({ necesaria: true }, 0.8, 0.6);
  await decir('¿Te equivocaste? La letra <b>tiembla</b> y no pasa nada: busca otra.', null, 0.3);
  await tocar({ mal: true }, 0.8, 2.2);
  await decir('¿No la encuentras? Toca el <b>foco</b>: la letra correcta empieza a brincar.', null, 0.3);
  await tocar({ texto: 'Pista' }, 0.8, 1.6);
  await tocar({ pista: true }, 0.8, 0.4);
  await resolver(0.6);
  await decir('¡Muy bien! Ahora ayuda a tus amigos con sus nombres.', null, 0.2);
  for (let n = 0; (palabra = await siguiente(palabra)); n++) {
    if (n) await decir(`Ahora <b>«${palabra}»</b>: mira el modelo y toca las letras en orden.`, null, 0.2);
    await resolver(0.5);
  }
  await mano(false);
  p = await busca({ texto: 'Siguiente nivel' }, 25);
  await decir('Al terminar ves tus <b>estrellas</b>: entre menos errores, más estrellas.', 'Resultado', 2.6);
  await decir('Aquí hubo un error y una pista, por eso son 2. Con <b>«Repetir»</b> puedes ganar 3.', null, 3.0);
  await decir('Para seguir, toca <b>«Siguiente nivel»</b>.', null, 0.3);
  await tocar(p, 0.7, 0.1);

  // Nivel 2
  await tarjeta('Nivel 2 · Copia el modelo', hoja('Nivel 2', 'Copia el modelo', 'Ya no hay letras guía y hay letras de más.'));
  await decir('Copia el modelo.', 'Nivel 2');
  palabra = await primera();
  const frases2 = ['Mira el <b>modelo</b> de arriba y cópialo letra por letra, en orden.',
    'Cuidado: hay <b>letras de más</b>. Esas sobran y no se usan.',
    'Fíjate en la primera: los nombres empiezan con <b>mayúscula</b>.'];
  for (let n = 0; palabra; n++) {
    await decir(n < 3 ? frases2[n] : `Ahora <b>«${palabra}»</b>.`, null, 0.7);
    await resolver(n === 0 ? 0.65 : 0.6);
    palabra = await siguiente(palabra);
  }
  await mano(false);
  p = await busca({ texto: 'Siguiente nivel' }, 25);
  await decir('¡Sin errores, 3 estrellas! Toca <b>«Siguiente nivel»</b>.', 'Resultado', 2.4);
  await tocar(p, 0.7, 0.1);

  // Nivel 3
  await tarjeta('Nivel 3 · Escucha y arma', hoja('Nivel 3', 'Escucha y arma', 'Ahora el nombre no se ve: recuérdalo y ármalo.'));
  await decir('Escucha y arma.', 'Nivel 3');
  palabra = await primera();
  const modo = (await info()).modo;
  if (modo === 'escuchar') {
    await decir('Aquí el nombre <b>no se ve</b>. Solo aparece la primera letra.', null, 1.0);
    await decir(`Tuga lo dice en voz alta. Aquí dijo: <b>«${palabra}»</b>.`, null, 1.2);
    await decir('¿No lo oíste bien? Toca la <b>bocina</b> y lo repite.', null, 0.3);
    await tocar({ texto: 'Escuchar' }, 0.8, 1.6);
  } else {
    // sin voz en español el juego muestra el nombre unos segundos y luego lo esconde
    await decir('El nombre se ve unos segundos y luego <b>se esconde</b>. ¡Fíjate bien!', null, 1.0);
    await decir('¿Se te olvidó? Toca <b>«Ver otra vez»</b>.', null, 0.3);
    await tocar({ texto: 'Ver otra vez' }, 0.8, 1.6);
  }
  await decir(`Ahora arma <b>«${palabra}»</b> con las letras de abajo.`, null, 0.3);
  await resolver(0.65);
  for (let n = 0; (palabra = await siguiente(palabra)); n++) {
    await decir(n === 0 ? (modo === 'escuchar' ? `Tuga dijo <b>«${palabra}»</b>. Repítelo en voz baja y busca cada letra.` : `<b>«${palabra}»</b>: recuerda cómo se veía y búscalo letra por letra.`)
      : `<b>«${palabra}»</b>: empieza por la letra que ya está puesta.`, null, 0.8);
    await resolver(0.6);
  }
  await mano(false);
  p = await busca({ texto: 'Volver al mapa' }, 25);
  await decir('¡Completaste el <b>Taller de recortes</b> y ganaste una insignia!', 'Resultado', 3.2);
  await decir('Toca <b>«Volver al mapa»</b> para ver tus estrellas.', null, 0.3);
  await tocar(p, 0.7, 1.0);
  await mano(false);
  await decir('En el mapa se ven tus estrellas y se abre el siguiente lugar: <b>El muelle</b>.', 'Mapa', 3.5);

  // Cierre
  const lista = ['Toca las letras <b style="color:#E5487A;font-weight:600">en orden</b>.', 'Si te atoras, toca el <b style="color:#E5487A;font-weight:600">foco</b>.',
    'En el nivel 3, la <b style="color:#E5487A;font-weight:600">bocina</b> repite el nombre.', 'Con <b style="color:#E5487A;font-weight:600">«Repetir»</b> ganas más estrellas.']
    .map((t, i) => `<div style="font:500 44px Fredoka;color:#2B2A3A;margin:14px 0;text-align:left;padding-left:120px"><span style="display:inline-grid;place-items:center;width:62px;height:62px;border-radius:50%;background:#0F7C8A;color:#FFFDF7;font-weight:600;margin-right:24px">${i + 1}</span>${t}</div>`).join('');
  capitulos.push({ t: tVideo(), nombre: 'Resumen' });
  await ev(([h]) => { const t = document.getElementById('tarjeta'); t.innerHTML = h; t.style.transition = 'none'; }, [hoja('', '¿Te atoraste?', 'Recuerda:', `<div style="margin-top:30px">${lista}</div>`)]);
  await ev(() => new Promise((ok) => { const t = document.getElementById('tarjeta'), t0 = performance.now(); const f = (n) => { const a = Math.min(1, (n - t0) / 350); t.style.opacity = a; a < 1 ? requestAnimationFrame(f) : ok(); }; requestAnimationFrame(f); }));
  await espera(6000);
} catch (e) {
  grabando = false; clearInterval(reloj); ff.stdin.end();
  console.error('\n  ✖ El guion se detuvo: ' + e.message);
  await pg.screenshot({ path: join(SALIDA, 'error.png') }).catch(() => {});
  await navegador.close(); servidor.close(); process.exit(1);
}

// ─────────────────────────── cerrar grabación ───────────────────────────
const DURA = tVideo();
grabando = false; clearInterval(reloj);
await cdp.send('Page.stopScreencast').catch(() => {});
await new Promise((ok) => { ff.on('close', ok); ff.stdin.end(); });
const sonidos = await ev(() => window.__sonidos);
const habla = await ev(() => window.__habla);
writeFileSync(join(SALIDA, 'registro.json'), JSON.stringify({ p0, duracion: DURA, capitulos, sonidos, habla, erroresPagina, renderer, cuadros: escritos, cuadrosNuevos }, null, 1));
await navegador.close(); servidor.close();
log(`■ Grabación: ${DURA.toFixed(1)} s · ${escritos} cuadros (${cuadrosNuevos} distintos del navegador)`);
if (erroresPagina.length) log(`  (la página reportó ${erroresPagina.length} errores; ver registro.json)`);

// ─────────────────────────── AUDIO ───────────────────────────
log('Armando el audio…');
const SR = 44100;
const VOL = { musica: 0.42, ambiente: 0.30, jingle: 0.8, voz: 1.0 };
const aSeg = (tPagina) => Math.max(0, (tPagina - p0) / 1000);
const N = Math.ceil((DURA + 1) * SR);
const mez = new Float32Array(N * 2), mus = new Float32Array(N * 2), voz = new Float32Array(N * 2);
const cache = new Map();
function decodificar(ruta) {
  const r = spawnSync(FFMPEG, ['-loglevel', 'error', '-i', ruta, '-f', 'f32le', '-ac', '2', '-ar', String(SR), '-'], { maxBuffer: 1 << 30 });
  if (r.status !== 0) return null;
  const b = r.stdout; return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
}
function cargar(k) {
  if (!cache.has(k)) {
    const ruta = ['.ogg', '.mp3'].map((e) => join(AUDIO, k + e)).find(existsSync);
    cache.set(k, ruta ? decodificar(ruta) : null);
  }
  return cache.get(k);
}
function poner(buf, x, t0, vol, { rate = 1, t1 = null, bucle = false, fadeIn = 0, fadeOut = 0 } = {}) {
  if (!x) return;
  const n0 = x.length / 2;
  const i0 = Math.floor(t0 * SR);
  let largo = t1 != null ? Math.floor(t1 * SR) - i0 : Math.floor(n0 / rate);
  largo = Math.min(largo, N - i0);
  const fi = Math.floor(fadeIn * SR), fo = Math.floor(fadeOut * SR);
  for (let j = 0; j < largo; j++) {
    let pos = j * rate;
    if (bucle) pos %= n0; else if (pos >= n0 - 1) break;
    const a = Math.floor(pos), fr = pos - a, b = (a + 1) % n0;
    let g = vol;
    if (fi && j < fi) g *= j / fi;
    if (fo && j > largo - fo) g *= (largo - j) / fo;
    const o = (i0 + j) * 2;
    buf[o] += (x[a * 2] * (1 - fr) + x[b * 2] * fr) * g;
    buf[o + 1] += (x[a * 2 + 1] * (1 - fr) + x[b * 2 + 1] * fr) * g;
  }
}
const abiertos = new Map(), jingles = [];
for (const e of sonidos) {
  const t = aSeg(e.t);
  if (e.bucle) { if (!abiertos.has(e.k)) abiertos.set(e.k, []); abiertos.get(e.k).push(t); }
  else if (e.fin) {
    const l = abiertos.get(e.k); if (!l || !l.length) continue;
    const ini = l.shift(), m = e.k.startsWith('musica');
    poner(m ? mus : mez, cargar(e.k), ini, m ? VOL.musica : VOL.ambiente, { t1: t + 0.9, bucle: true, fadeIn: 0.9, fadeOut: 0.9 });
  } else if (e.k.startsWith('jingle')) { jingles.push(t); poner(mez, cargar(e.k), t, VOL.jingle); }
  else { const c = e.c || {}; poner(mez, cargar(e.k), t, c.volume ?? 0.85, { rate: Math.pow(2, (c.detune || 0) / 1200) * (c.rate || 1) }); }
}
for (const [k, l] of abiertos) for (const ini of l) {
  const m = k.startsWith('musica');
  poner(m ? mus : mez, cargar(k), ini, m ? VOL.musica : VOL.ambiente, { t1: DURA, bucle: true, fadeIn: 0.9 });
}

// voz de Tuga: las voces en español de Windows (las mismas que usa el sistema)
const tramosVoz = [];
if (platform() === 'win32' && habla.length) {
  const dir = join(tmpdir(), 'nombrario_voz'); rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const ps = ['Add-Type -AssemblyName System.Speech', '$s = New-Object System.Speech.Synthesis.SpeechSynthesizer',
    '$v = $s.GetInstalledVoices() | Where-Object { $_.Enabled -and $_.VoiceInfo.Culture.Name -like "es-*" } | Sort-Object { if ($_.VoiceInfo.Culture.Name -eq "es-MX") {0} else {1} } | Select-Object -First 1',
    'if (-not $v) { Write-Output "SIN_VOZ"; exit 0 }', '$s.SelectVoice($v.VoiceInfo.Name)', 'Write-Output ("VOZ " + $v.VoiceInfo.Name)'];
  habla.forEach((h, i) => {
    const txt = h.texto.replace(/'/g, "''");
    ps.push(`$s.Rate = ${Math.max(-3, Math.min(3, Math.round(((h.rate || 1) - 1) * 10)))}`, `$s.SetOutputToWaveFile('${join(dir, i + '.wav')}')`, `$s.Speak('${txt}')`);
  });
  ps.push('$s.SetOutputToNull()');
  writeFileSync(join(dir, 'voz.ps1'), '﻿' + ps.join('\r\n'), 'utf8');
  const r = spawnSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', join(dir, 'voz.ps1')], { encoding: 'utf8' });
  const salida = (r.stdout || '').trim();
  if (salida.includes('SIN_VOZ') || r.status !== 0) log('  No hay voz en español instalada en Windows: el video va sin voz (con subtítulos).');
  else {
    log('  ' + salida.split('\n')[0].replace('VOZ', 'Voz de Tuga:'));
    habla.forEach((h, i) => {
      const x = existsSync(join(dir, i + '.wav')) ? decodificar(join(dir, i + '.wav')) : null;
      const t = aSeg(h.inicio || h.t + 60);
      if (x) { poner(voz, x, t, VOL.voz); tramosVoz.push([t, t + x.length / 2 / SR]); }
    });
  }
} else if (habla.length) log('  (fuera de Windows no se genera la voz de Tuga)');

// la música se aparta con los jingles y con la voz, como en el juego
const env = new Float32Array(N).fill(1);
const bajar = (a, b, v) => { for (let i = Math.max(0, Math.floor(a * SR)); i < Math.min(N, Math.floor(b * SR)); i++) env[i] = Math.min(env[i], v); };
jingles.forEach((t) => bajar(t, t + 5.5, 0.2));
tramosVoz.forEach(([a, b]) => bajar(a - 0.1, b + 0.25, 0.35));
const k = Math.floor(0.25 * SR), acc = new Float64Array(N + 1);
for (let i = 0; i < N; i++) acc[i + 1] = acc[i] + env[i];
let pico = 0;
const fin = Math.floor(DURA * SR), f2 = 2 * SR;
for (let i = 0; i < N; i++) {
  const a = Math.max(0, i - (k >> 1)), b = Math.min(N, i + (k >> 1));
  const e = (acc[b] - acc[a]) / (b - a);
  let g = i >= fin ? 0 : (i > fin - f2 ? (fin - i) / f2 : 1);
  for (const c of [0, 1]) { const o = i * 2 + c; mez[o] = (mez[o] + mus[o] * e + voz[o]) * g; pico = Math.max(pico, Math.abs(mez[o])); }
}
if (pico > 0.98) for (let i = 0; i < mez.length; i++) mez[i] *= 0.98 / pico;
const PCM = join(SALIDA, 'audio.f32');
writeFileSync(PCM, Buffer.from(mez.buffer, 0, fin * 2 * 4));

// capítulos
const meta = [';FFMETADATA1', 'title=Nombrario · Cómo se juega, paso a paso'];
capitulos.forEach((c, i) => {
  const t1 = i + 1 < capitulos.length ? capitulos[i + 1].t : DURA;
  meta.push('[CHAPTER]', 'TIMEBASE=1/1000', `START=${Math.round(c.t * 1000)}`, `END=${Math.round(t1 * 1000)}`, `title=${c.nombre}`);
});
writeFileSync(join(SALIDA, 'capitulos.txt'), meta.join('\n') + '\n');

const FINAL = join(SALIDA, 'Nombrario_tutorial.mp4'), TMP = join(SALIDA, 'Nombrario_tutorial.tmp.mp4');
const r = spawnSync(FFMPEG, ['-y', '-loglevel', 'error', '-i', VIDEO_MUDO, '-f', 'f32le', '-ar', String(SR), '-ac', '2', '-i', PCM,
  '-i', join(SALIDA, 'capitulos.txt'), '-map', '0:v', '-map', '1:a', '-map_metadata', '2', '-map_chapters', '2',
  '-c:v', 'copy', '-af', 'loudnorm=I=-18:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', TMP], { stdio: 'inherit' });
if (r.status !== 0) falla('ffmpeg no pudo unir video y audio.');
renameSync(TMP, FINAL);
rmSync(PCM, { force: true }); rmSync(VIDEO_MUDO, { force: true });
log(`✔ Listo: ${FINAL}  (${(statSync(FINAL).size / 1e6).toFixed(1)} MB, ${Math.floor(DURA / 60)}:${String(Math.round(DURA % 60)).padStart(2, '0')} min)`);
process.exit(0);
