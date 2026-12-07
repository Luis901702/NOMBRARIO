// Kit de papel recortado DIBUJADO POR CÓDIGO.
// Fondos, olas, colinas, nubes, papel picado, mesa, tapete y fichas se generan al tamaño
// exacto de cada pantalla: no hay imágenes que recortar ni que rehacer para celular.
// Se comparte entre todos los juegos del catálogo: cada juego cambia paleta y semilla.
import Phaser from 'phaser';
import { C } from './estilo';
import { rng } from '../core/util';

type Scene = Phaser.Scene;
type Pt = { x: number; y: number };
const V = (p: Pt[]) => p as unknown as Phaser.Math.Vector2[];

/* ======================= Texturas generadas al arrancar ======================= */

/** Paleta de las fichas de letra (papel de colores). Las 3 últimas son oscuras -> letra blanca. */
export const PAPELES_FICHA = [0xffffff, 0xffe27a, 0x9ee6e0, 0xffb3c7, 0xc7e89b, 0xffd0a1, 0xd9c8ff, 0xfff3dc, 0xffc46b, 0x22264b, 0xe5487a, 0x0f7c8a];
export const FICHA_OSCURA = (i: number) => i >= 9;

function canvasTex(scene: Scene, key: string, w: number, h: number) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  return scene.textures.createCanvas(key, w, h)!;
}

function bordeRasgado(r: () => number, x0: number, y0: number, w: number, h: number, amp: number, paso: number): Pt[] {
  const pts: Pt[] = [];
  const lado = (ax: number, ay: number, bx: number, by: number) => {
    const n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / paso));
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const nx = -(by - ay), ny = bx - ax, l = Math.hypot(nx, ny) || 1;
      const d = (r() - 0.5) * amp;
      pts.push({ x: ax + (bx - ax) * t + (nx / l) * d, y: ay + (by - ay) * t + (ny / l) * d });
    }
  };
  lado(x0, y0, x0 + w, y0); lado(x0 + w, y0, x0 + w, y0 + h); lado(x0 + w, y0 + h, x0, y0 + h); lado(x0, y0 + h, x0, y0);
  return pts;
}

function hex(c: number) { return '#' + c.toString(16).padStart(6, '0'); }
function aclarar(c: number, k: number) {
  const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
  const f = (v: number) => Math.round(v + (k > 0 ? (255 - v) * k : v * k));
  return (f(r) << 16) | (f(g) << 8) | f(b);
}

/** Grano de papel (se pone encima con MULTIPLY). */
function texturaRuido(scene: Scene) {
  const S = 256, t = canvasTex(scene, 'ruido', S, S), ctx = t.getContext();
  const r = rng(7);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, S, S);
  const img = ctx.getImageData(0, 0, S, S);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 255 - Math.floor(r() * r() * 26);
    img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v - 2;
  }
  ctx.putImageData(img, 0, 0);
  ctx.strokeStyle = 'rgba(120,100,70,0.10)'; ctx.lineWidth = 1;
  for (let i = 0; i < 60; i++) {
    const x = r() * S, y = r() * S, a = r() * Math.PI, l = 6 + r() * 18;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 3, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke();
  }
  t.refresh();
}

/** Fichas de papel rasgado (una textura por color). */
function texturasFicha(scene: Scene) {
  const S = 160;
  PAPELES_FICHA.forEach((col, i) => {
    const t = canvasTex(scene, `ficha_${i}`, S, S), ctx = t.getContext();
    const r = rng(101 + i * 17);
    const pts = bordeRasgado(r, 8, 8, S - 16, S - 16, 7, 9);
    ctx.beginPath(); pts.forEach((p, j) => (j ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath();
    const g = ctx.createLinearGradient(0, 0, 0, S);
    g.addColorStop(0, hex(aclarar(col, 0.12))); g.addColorStop(1, hex(aclarar(col, -0.06)));
    ctx.fillStyle = g; ctx.fill();
    // grano
    ctx.save(); ctx.clip();
    for (let k = 0; k < 900; k++) { ctx.fillStyle = `rgba(0,0,0,${r() * 0.05})`; ctx.fillRect(r() * S, r() * S, 1.4, 1.4); }
    ctx.restore();
    // borde blanco del corte (el «alma» del papel)
    ctx.strokeStyle = FICHA_OSCURA(i) ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.7)'; ctx.lineWidth = 3; ctx.stroke();
    t.refresh();
  });
}

export function crearTexturasPapel(scene: Scene) {
  texturaRuido(scene);
  texturasFicha(scene);
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  g.fillStyle(0xffffff, 1).fillRect(0, 0, 18, 11);
  g.generateTexture('chispa', 18, 11);
  g.clear();
  for (let r = 16; r > 0; r--) { g.fillStyle(0xffffff, (1 - r / 16) * 0.35); g.fillCircle(16, 16, r); }
  g.generateTexture('brillo', 32, 32);
  g.destroy();
}

/* ======================= Piezas de escenario ======================= */

/** Polígono de papel con sombra suave abajo y canto claro arriba. */
export function capa(scene: Scene, pts: Pt[], color: number, o: { sombra?: number; canto?: boolean } = {}) {
  const g = scene.add.graphics();
  const sy = o.sombra ?? 10;
  if (sy) { g.fillStyle(C.tinta, 0.2); g.fillPoints(V(pts.map(p => ({ x: p.x + sy * 0.3, y: p.y + sy }))), true); }
  g.fillStyle(color, 1); g.fillPoints(V(pts), true);
  if (o.canto !== false) { g.lineStyle(3, 0xffffff, 0.22); g.strokePoints(V(pts.slice(0, Math.floor(pts.length / 2))), false); }
  return g;
}

/** Degradado vertical como imagen (textura de 4x256 en caché).
 *  Funciona igual en WebGL y en Canvas: fillGradientStyle solo existe en WebGL, y Phaser
 *  cae a Canvas en equipos sin WebGL (tablets viejas). */
export function degradado(scene: Scene, x: number, y: number, w: number, h: number, arriba: number, abajo: number) {
  const key = `degr_${arriba.toString(16)}_${abajo.toString(16)}`;
  if (!scene.textures.exists(key)) {
    const tx = scene.textures.createCanvas(key, 4, 256)!;
    const ctx = tx.getContext();
    const gr = ctx.createLinearGradient(0, 0, 0, 256);
    const hex = (c: number) => '#' + c.toString(16).padStart(6, '0');
    gr.addColorStop(0, hex(arriba)); gr.addColorStop(1, hex(abajo));
    ctx.fillStyle = gr; ctx.fillRect(0, 0, 4, 256);
    tx.refresh();
  }
  return scene.add.image(x, y, key).setOrigin(0, 0).setDisplaySize(w, h);
}

export function cielo(scene: Scene, W: number, H: number, arriba: number, abajo: number) {
  return degradado(scene, 0, 0, W, H, arriba, abajo);
}

/** Banda ondulada (ola o colina) desde y hacia abajo hasta yFondo. */
export function banda(scene: Scene, o: { y: number; x0: number; x1: number; yFondo: number; amp: number; largo: number; fase?: number; color: number; seed?: number; sombra?: number; armonico?: number }) {
  const r = rng(o.seed ?? 1);
  const pts: Pt[] = [];
  const paso = 24, f2 = 1.7 + r() * 0.6, ph = (o.fase ?? 0) + r() * 6;
  for (let x = o.x0; x <= o.x1 + paso; x += paso) {
    const y = o.y + Math.sin(x / o.largo + ph) * o.amp + Math.sin(x / (o.largo / f2) + ph * 2) * o.amp * (o.armonico ?? 0.35);
    pts.push({ x, y });
  }
  pts.push({ x: o.x1 + paso, y: o.yFondo }, { x: o.x0, y: o.yFondo });
  return capa(scene, pts, o.color, { sombra: o.sombra ?? 8 });
}

/** Rizos de espuma: espirales de papel sobre el agua. */
export function rizos(scene: Scene, x0: number, y0: number, w: number, h: number, n: number, seed = 3, color = 0xffffff, alpha = 0.5) {
  const g = scene.add.graphics();
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = x0 + r() * w, y = y0 + r() * h, s = 18 + r() * 34;
    g.lineStyle(Math.max(3, s * 0.18), color, alpha);
    g.beginPath();
    for (let t = 0; t <= 1.6 * Math.PI; t += 0.25) {
      const rr = s * (1 - t / (2.2 * Math.PI));
      const px = x + Math.cos(t + Math.PI) * rr, py = y + Math.sin(t + Math.PI) * rr * 0.75;
      t === 0 ? g.moveTo(px, py) : g.lineTo(px, py);
    }
    g.strokePath();
    g.lineBetween(x - s, y, x - s * 2.4, y + s * 0.15);
  }
  return g;
}

export function nube(scene: Scene, x: number, y: number, s: number, seed = 1) {
  const g = scene.add.graphics({ x, y });
  const r = rng(seed);
  const bolas = Array.from({ length: 5 }, (_, i) => ({ x: (i - 2) * 46 * s + (r() - 0.5) * 20 * s, y: -(Math.sin((i / 4) * Math.PI) * 40 + r() * 16) * s, r: (38 + r() * 26) * s }));
  g.fillStyle(C.tinta, 0.16); bolas.forEach(b => g.fillCircle(b.x + 6 * s, b.y + 12 * s, b.r)); g.fillRect(-120 * s, 0, 240 * s, 26 * s);
  g.fillStyle(0xe8f6f3, 1); bolas.forEach(b => g.fillCircle(b.x, b.y + 6 * s, b.r)); g.fillRoundedRect(-118 * s, -14 * s, 236 * s, 34 * s, 16 * s);
  g.fillStyle(0xffffff, 1); bolas.forEach(b => g.fillCircle(b.x - 4 * s, b.y, b.r * 0.92)); g.fillRoundedRect(-112 * s, -22 * s, 224 * s, 30 * s, 14 * s);
  return g;
}

export function sol(scene: Scene, x: number, y: number, r: number) {
  const g = scene.add.graphics({ x, y });
  g.fillStyle(0xffd27a, 0.35).fillCircle(0, 0, r * 1.55);
  g.fillStyle(0xffd27a, 0.55).fillCircle(0, 0, r * 1.25);
  g.fillStyle(C.tinta, 0.15).fillCircle(5, 9, r);
  g.fillStyle(C.mango, 1).fillCircle(0, 0, r);
  g.fillStyle(0xffc14d, 1).fillCircle(-r * 0.12, -r * 0.12, r * 0.72);
  return g;
}

/** Guirnalda de papel picado. Cada bandera es un objeto aparte para que se meza. */
export function papelPicado(scene: Scene, x0: number, x1: number, y: number, n: number, seed = 5, tam = 1) {
  const c = scene.add.container(0, 0);
  const r = rng(seed);
  const colores = [C.hibisco, C.mango, C.hoja, C.mar, 0xffe27a, 0xd9c8ff];
  const comba = 26 * tam;
  const yA = (t: number) => y + Math.sin(t * Math.PI) * comba;
  const hilo = scene.add.graphics(); hilo.lineStyle(3, C.tinta, 0.7); hilo.beginPath();
  for (let t = 0; t <= 1.0001; t += 0.05) { const px = x0 + (x1 - x0) * t; t === 0 ? hilo.moveTo(px, yA(t)) : hilo.lineTo(px, yA(t)); }
  hilo.strokePath(); c.add(hilo);
  const w = Math.min(110 * tam, ((x1 - x0) / n) * 0.82), h = w * 1.15;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, px = x0 + (x1 - x0) * t, py = yA(t);
    const col = colores[i % colores.length];
    const f = scene.add.graphics({ x: px, y: py });
    const borde: Pt[] = [{ x: -w / 2, y: 0 }, { x: w / 2, y: 0 }, { x: w / 2, y: h * 0.82 }];
    for (let k = 0; k <= 6; k++) { const bx = w / 2 - (w / 6) * k; borde.push({ x: bx, y: h * 0.82 + (k % 2 ? h * 0.12 : 0) }); }
    borde.push({ x: -w / 2, y: h * 0.82 });
    f.fillStyle(C.tinta, 0.18); f.fillPoints(V(borde.map(p => ({ x: p.x + 4, y: p.y + 6 }))), true);
    f.fillStyle(col, 1); f.fillPoints(V(borde), true);
    // calados: flor central + puntos (más claros, como papel cortado a contraluz)
    f.fillStyle(0xffffff, 0.55);
    const cx = 0, cy = h * 0.42, pr = w * 0.12;
    for (let p = 0; p < 6; p++) { const a = (p / 6) * Math.PI * 2 + r(); f.fillCircle(cx + Math.cos(a) * pr * 1.6, cy + Math.sin(a) * pr * 1.6, pr * 0.75); }
    f.fillCircle(cx, cy, pr * 0.8);
    f.fillTriangle(-w * 0.34, h * 0.12, -w * 0.22, h * 0.12, -w * 0.28, h * 0.24);
    f.fillTriangle(w * 0.34, h * 0.12, w * 0.22, h * 0.12, w * 0.28, h * 0.24);
    f.fillRect(-w * 0.36, h * 0.7, w * 0.72, h * 0.03);
    c.add(f);
  }
  return c;
}

/** Hoja de papel con orilla rasgada y dos cintas adhesivas (panel). */
export function hojaPapel(scene: Scene, x: number, y: number, w: number, h: number, o: { seed?: number; cintas?: boolean; color?: number; angulo?: number } = {}) {
  const c = scene.add.container(x, y);
  const r = rng(o.seed ?? 9);
  const pts = bordeRasgado(r, -w / 2, -h / 2, w, h, 9, 22);
  const g = scene.add.graphics();
  g.fillStyle(C.tinta, 0.22); g.fillPoints(V(pts.map(p => ({ x: p.x + 10, y: p.y + 16 }))), true);
  g.fillStyle(o.color ?? C.papel, 1); g.fillPoints(V(pts), true);
  c.add(g);
  if (scene.textures.exists('ruido')) {
    const t = scene.add.tileSprite(0, 0, w - 10, h - 10, 'ruido').setBlendMode(Phaser.BlendModes.MULTIPLY).setAlpha(0.9);
    c.add(t);
  }
  if (o.cintas !== false) {
    const cw = Math.min(150, w * 0.22);
    [-1, 1].forEach(s => {
      const cinta = scene.add.graphics({ x: s * (w / 2 - cw * 0.45), y: -h / 2 + 4 });
      cinta.fillStyle(0xffd27a, 0.82).fillRect(-cw / 2, -18, cw, 36);
      cinta.lineStyle(2, 0xffffff, 0.5);
      for (let k = -cw / 2 + 10; k < cw / 2; k += 18) cinta.lineBetween(k, -18, k + 8, 18);
      cinta.angle = s * -12 + (r() - 0.5) * 6;
      c.add(cinta);
    });
  }
  c.angle = o.angulo ?? 0;
  return c;
}

/** Mesa de madera de papel (planchas horizontales). */
export function mesa(scene: Scene, x: number, y: number, w: number, h: number, seed = 4) {
  const g = scene.add.graphics();
  const r = rng(seed);
  g.fillStyle(C.tinta, 0.25).fillRect(x, y - 10, w, 14);
  const tablas = Math.max(3, Math.round(h / 120));
  const th = h / tablas;
  for (let i = 0; i < tablas; i++) {
    const col = [0xd59a5c, 0xc98b4f, 0xdfa868][i % 3];
    g.fillStyle(col, 1).fillRect(x, y + i * th, w, th - 4);
    g.fillStyle(0x8a5a32, 0.55).fillRect(x, y + (i + 1) * th - 4, w, 4);
    g.lineStyle(2, 0x9c6a3c, 0.35);
    for (let k = 0; k < 5; k++) {
      const vy = y + i * th + 12 + r() * (th - 28), vx = x + r() * w, l = 80 + r() * 240;
      g.beginPath(); g.moveTo(vx, vy); g.lineTo(vx + l * 0.5, vy + (r() - 0.5) * 8); g.lineTo(vx + l, vy); g.strokePath();
    }
  }
  return g;
}

/** Pared con rayas suaves y una ventana con cielo. */
export function pared(scene: Scene, W: number, H: number, alto: number) {
  const c = scene.add.container(0, 0);
  c.add(degradado(scene, 0, 0, W, alto, 0xffefc4, 0xf6dca0));
  const g = scene.add.graphics();
  g.fillStyle(0xffffff, 0.18);
  for (let x = 0; x < W; x += 64) g.fillRect(x, 0, 26, alto);
  c.add(g);
  return c;
}

export function ventana(scene: Scene, x: number, y: number, w: number, h: number) {
  const c = scene.add.container(x, y);
  const g = scene.add.graphics();
  g.fillStyle(C.tinta, 0.2).fillRect(-w / 2 + 10, -h / 2 + 14, w, h);
  g.fillStyle(0x8a5a32, 1).fillRect(-w / 2 - 14, -h / 2 - 14, w + 28, h + 28);
  c.add(g);
  c.add(degradado(scene, -w / 2, -h / 2, w, h, 0x9ee6e0, 0xfff3dc));
  c.add(banda(scene, { y: h * 0.22, x0: -w / 2, x1: w / 2, yFondo: h / 2, amp: 10, largo: 60, color: C.mar, seed: 21, sombra: 0 }));
  c.add(scene.add.graphics().fillStyle(0x8a5a32, 1).fillRect(-7, -h / 2, 14, h).fillRect(-w / 2, -7, w, 14));
  return c;
}

/** Tapete de papel crema donde se arman las palabras. */
export function tapete(scene: Scene, cx: number, cy: number, w: number, h: number, seed = 12) {
  return hojaPapel(scene, cx, cy, w, h, { seed, cintas: false, color: 0xfff6e2 });
}

/** Grano de papel encima de todo el escenario. */
export function grano(scene: Scene, W: number, H: number, alpha = 0.85) {
  if (!scene.textures.exists('ruido')) return null;
  return scene.add.tileSprite(W / 2, H / 2, W, H, 'ruido').setBlendMode(Phaser.BlendModes.MULTIPLY).setAlpha(alpha);
}
