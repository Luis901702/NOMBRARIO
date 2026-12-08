// Servidor local sin dependencias para jugar desde dist/.
// Uso: node herramientas/servir.mjs [puerto] [--sin-abrir]
// Puertos del catálogo NEM: 47 + número de juego (001 → 47001, 002 → 47002, 104 → 47104).
// Si el puerto está ocupado prueba solo los siguientes, así nunca se detiene por un choque.
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { exec } from 'node:child_process';

const RAIZ = resolve(fileURLToPath(new URL('../dist/', import.meta.url)));
const BASE = Number(process.argv[2]) || 47000;
const INTENTOS = 30;
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp', '.png': 'image/png',
  '.svg': 'image/svg+xml', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ico': 'image/x-icon',
};
let titulo = 'El juego';
try { titulo = readFileSync(join(RAIZ, 'index.html'), 'utf8').match(/<title>([^<]+)<\/title>/)?.[1] ?? titulo; } catch { /* sin dist todavía */ }

const servidor = http.createServer(async (req, res) => {
  try {
    let ruta = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (ruta.endsWith('/')) ruta += 'index.html';
    const archivo = normalize(join(RAIZ, ruta));
    if (!archivo.startsWith(RAIZ + sep) && archivo !== RAIZ) { res.writeHead(403).end(); return; }
    await stat(archivo);
    const datos = await readFile(archivo);
    res.writeHead(200, { 'Content-Type': TIPOS[extname(archivo).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(datos);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('No encontrado');
  }
});

let puerto = BASE;
servidor.on('error', e => {
  if (e.code === 'EADDRINUSE' && puerto < BASE + INTENTOS) { puerto++; servidor.listen(puerto, '127.0.0.1'); return; }
  if (e.code === 'EADDRINUSE') { console.log(`Los puertos ${BASE} a ${BASE + INTENTOS} están ocupados.`); process.exit(1); }
  throw e;
});
servidor.on('listening', () => {
  const url = `http://localhost:${puerto}/`;
  if (puerto !== BASE) console.log(`  (el puerto ${BASE} estaba ocupado, se usa el ${puerto})`);
  console.log(`\n  ${titulo} listo en ${url}\n  (cierra esta ventana para apagarlo)\n`);
  const abrir = process.platform === 'win32' ? `start "" "${url}"` : process.platform === 'darwin' ? `open ${url}` : `xdg-open ${url}`;
  if (!process.argv.includes('--sin-abrir')) exec(abrir);
});
servidor.listen(puerto, '127.0.0.1');
