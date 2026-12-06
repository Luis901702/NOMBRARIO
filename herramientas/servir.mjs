// Servidor local sin dependencias para jugar Nombrario desde dist/.
// Uso: node herramientas/servir.mjs [puerto]     (por defecto 4321)
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { exec } from 'node:child_process';

const RAIZ = resolve(fileURLToPath(new URL('../dist/', import.meta.url)));
const PUERTO = Number(process.argv[2]) || 4321;
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ico': 'image/x-icon',
};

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

servidor.on('error', e => {
  if (e.code === 'EADDRINUSE') { console.log(`El puerto ${PUERTO} está ocupado. Prueba: node herramientas/servir.mjs ${PUERTO + 1}`); process.exit(1); }
  throw e;
});

servidor.listen(PUERTO, '127.0.0.1', () => {
  const url = `http://localhost:${PUERTO}/`;
  console.log(`\n  Nombrario listo en ${url}\n  (cierra esta ventana para apagarlo)\n`);
  const abrir = process.platform === 'win32' ? `start "" "${url}"` : process.platform === 'darwin' ? `open ${url}` : `xdg-open ${url}`;
  if (!process.argv.includes('--sin-abrir')) exec(abrir);
});
