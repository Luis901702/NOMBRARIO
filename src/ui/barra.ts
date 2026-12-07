// Barra superior y ventana de ajustes (compartidas por las pantallas de juego).
import Phaser from 'phaser';
import { C, CSS, txt } from './estilo';
import { dims } from '../core/escala';
import { areaJuego } from './layout';
import { BotonPapel, avatar, botonIcono, panel, velo } from './componentes';
import { DB, guardar, jugador, totalEstrellas } from '../core/estado';
import { Audio } from '../core/audio';
import { Voz } from '../core/voz';
import { irA } from '../core/juego';
import { hayImagen } from '../core/recursos';

function chip(scene: Phaser.Scene, x: number, y: number, icono: string, valor: string, w = 170) {
  const c = scene.add.container(x, y);
  const h = 70;
  const g = scene.add.graphics();
  g.fillStyle(C.tinta, 0.25).fillRoundedRect(-w / 2 + 4, -h / 2 + 6, w, h, 35);
  g.fillStyle(C.papel, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 35);
  g.lineStyle(4, C.tinta, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, 35);
  c.add(g);
  if (hayImagen(icono)) c.add(scene.add.image(-w / 2 + 38, 0, icono).setDisplaySize(52, 52));
  const t = scene.add.text(20, -1, valor, txt(36)).setOrigin(0.5);
  c.add(t);
  return { c, t };
}

export function barra(scene: Phaser.Scene, o: { mapa?: boolean; titulo?: string } = {}) {
  const p = jugador();
  const { W, vertical } = dims(scene);
  const cont = scene.add.container(0, 0).setDepth(500);
  const ic = vertical ? 88 : 96;
  if (o.mapa !== false) cont.add(botonIcono(scene, 64, 64, 'icono_mapa', ic, () => irA('Mapa'), ''));
  let finIzq = o.mapa !== false ? 120 : 30;
  if (p) {
    const x0 = finIzq + 10;
    const g = scene.add.graphics();
    // en vertical solo el retrato (no cabe el nombre junto a los contadores)
    const nombreTxt = vertical ? null : scene.add.text(x0 + 100, 64, p.name, txt(34)).setOrigin(0, 0.5);
    const w = nombreTxt ? nombreTxt.width + 130 : 92;
    g.fillStyle(C.tinta, 0.25).fillRoundedRect(x0 + 4, 30, w, 70, 35);
    g.fillStyle(C.papel, 1).fillRoundedRect(x0, 24, w, 70, 35);
    g.lineStyle(4, C.tinta, 1).strokeRoundedRect(x0, 24, w, 70, 35);
    cont.add([g, avatar(scene, x0 + 46, 59, p.name, 74)]);
    if (nombreTxt) cont.add(nombreTxt);
    finIzq = x0 + w;
  }
  const cw = vertical ? 150 : 170;
  const conchas = chip(scene, W - ic - 30 - cw * 1.5 - 24, 64, 'concha', String(p?.shells ?? 0), cw);
  const estrellas = chip(scene, W - ic - 30 - cw * 0.5 - 12, 64, 'icono_estrella', String(totalEstrellas()), cw);
  cont.add([conchas.c, estrellas.c, botonIcono(scene, W - ic / 2 - 18, 64, 'icono_ajustes', ic, () => abrirAjustes(scene))]);
  if (o.titulo) {
    const iniDer = W - ic - 30 - cw * 2 - 50;
    const libre = iniDer - finIzq - 30;
    const enBarra = libre > 360;
    const t = scene.add.text(enBarra ? (finIzq + iniDer) / 2 : W / 2, enBarra ? 64 : 126, o.titulo, txt(enBarra ? 32 : 28, CSS.blanco, { stroke: CSS.tinta, strokeThickness: 9 })).setOrigin(0.5);
    const max = enBarra ? libre : W - 60;
    if (t.width > max) t.setScale(max / t.width);
    cont.add(t);
  }
  return {
    cont,
    actualizar() { conchas.t.setText(String(jugador()?.shells ?? 0)); estrellas.t.setText(String(totalEstrellas())); },
  };
}

/* ---------------- Ajustes ---------------- */
function interruptor(scene: Phaser.Scene, x: number, y: number, valor: boolean, alCambiar: (v: boolean) => void) {
  const c = scene.add.container(x, y);
  const fondo = scene.add.graphics();
  const bola = scene.add.circle(0, 0, 24, 0xffffff).setStrokeStyle(3, C.tinta);
  let v = valor;
  const pinta = () => {
    fondo.clear().fillStyle(v ? C.hoja : 0xc9c5b5, 1).fillRoundedRect(-50, -30, 100, 60, 30).lineStyle(4, C.tinta, 1).strokeRoundedRect(-50, -30, 100, 60, 30);
    scene.tweens.add({ targets: bola, x: v ? 20 : -20, duration: 140 });
  };
  c.add([fondo, bola]); pinta(); bola.x = v ? 20 : -20;
  c.setSize(100, 60).setInteractive({ useHandCursor: true });
  c.on('pointerup', () => { v = !v; pinta(); Audio.sfx('sfx_toque'); alCambiar(v); });
  return c;
}

export function abrirAjustes(scene: Phaser.Scene) {
  const capa = scene.add.container(0, 0).setDepth(1000);
  const v = velo(scene);
  capa.add(v);
  const A = areaJuego(scene), { W } = dims(scene);
  const pw = Math.min(900, W - 40), k = pw / 900;
  const cx = A.x + A.w / 2, cy = A.y + A.h / 2;
  capa.add(panel(scene, cx, cy, pw, 760));
  capa.add(scene.add.text(cx, cy - 280, 'Ajustes', txt(56)).setOrigin(0.5));
  const s = DB.settings;
  const filas: [string, keyof typeof s][] = [['Efectos de sonido', 'sound'], ['Música', 'music'], ['Voz de Tuga', 'voice']];
  filas.forEach(([et, clave], i) => {
    const y = cy - 170 + i * 100;
    capa.add(scene.add.text(cx - 340 * k, y, et, txt(38 * Math.max(k, 0.8))).setOrigin(0, 0.5));
    capa.add(interruptor(scene, cx + 300 * k, y, !!s[clave], val => {
      (s as any)[clave] = val; guardar(); Audio.aplicar();
      if (clave === 'voice' && !val) Voz.callar();
    }));
  });
  const yv = cy + 140;
  capa.add(scene.add.text(cx, yv - 60, 'Velocidad de la voz', txt(34)).setOrigin(0.5));
  const velocidades: [number, string][] = [[0.85, 'Lenta'], [0.95, 'Normal'], [1.05, 'Rápida']];
  const btns: BotonPapel[] = [];
  velocidades.forEach(([r, t], i) => {
    const b = new BotonPapel(scene, cx + (i - 1) * 170 * Math.min(1, k * 1.1), yv + 14, t, { ancho: 140, alto: 70, tam: 28, color: Math.abs((s.rate || 0.95) - r) < 0.01 ? 'hoja' : 'papel' });
    b.alTocar(() => { s.rate = r; guardar(); Voz.decir('Así hablo yo, Tuga.'); cerrar(); abrirAjustes(scene); });
    btns.push(b); capa.add(b);
  });
  const cerrar = () => capa.destroy();
  capa.add(new BotonPapel(scene, cx - 200 * k, cy + 280, 'Cambiar de jugador', { ancho: 380 * k, alto: 84, tam: 30, color: 'papel' })
    .alTocar(() => { DB.current = null; guardar(); cerrar(); irA('Jugador'); }));
  capa.add(new BotonPapel(scene, cx + 240 * k, cy + 280, 'Listo', { ancho: 260 * k, alto: 84, tam: 36 }).alTocar(cerrar));
  return capa;
}
