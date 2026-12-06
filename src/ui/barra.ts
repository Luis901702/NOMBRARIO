// Barra superior y ventana de ajustes (compartidas por las pantallas de juego).
import Phaser from 'phaser';
import { C, CSS, H, W, txt } from './estilo';
import { BotonPapel, avatar, botonIcono, panel, velo } from './componentes';
import { DB, guardar, jugador, totalEstrellas } from '../core/estado';
import { Audio } from '../core/audio';
import { Voz } from '../core/voz';
import { irA } from '../core/juego';
import { hayImagen } from '../core/recursos';

function chip(scene: Phaser.Scene, x: number, y: number, icono: string, valor: string) {
  const c = scene.add.container(x, y);
  const w = 170, h = 70;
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
  const cont = scene.add.container(0, 0).setDepth(500);
  if (o.mapa !== false) cont.add(botonIcono(scene, 70, 64, 'icono_mapa', 96, () => irA('Mapa'), ''));
  if (p) {
    const x0 = o.mapa !== false ? 150 : 40;
    const g = scene.add.graphics();
    const nombreTxt = scene.add.text(x0 + 100, 64, p.name, txt(34)).setOrigin(0, 0.5);
    const w = nombreTxt.width + 130;
    g.fillStyle(C.tinta, 0.25).fillRoundedRect(x0 + 4, 30, w, 70, 35);
    g.fillStyle(C.papel, 1).fillRoundedRect(x0, 24, w, 70, 35);
    g.lineStyle(4, C.tinta, 1).strokeRoundedRect(x0, 24, w, 70, 35);
    cont.add([g, avatar(scene, x0 + 48, 59, p.name, 78), nombreTxt]);
  }
  if (o.titulo) {
    const t = scene.add.text(880, 64, o.titulo, txt(32, CSS.blanco, { stroke: CSS.tinta, strokeThickness: 9 })).setOrigin(0.5);
    if (t.width > 880) t.setScale(880 / t.width);
    cont.add(t);
  }
  const conchas = chip(scene, W - 430, 64, 'concha', String(p?.shells ?? 0));
  const estrellas = chip(scene, W - 245, 64, 'icono_estrella', String(totalEstrellas()));
  cont.add([conchas.c, estrellas.c, botonIcono(scene, W - 80, 64, 'icono_ajustes', 96, () => abrirAjustes(scene))]);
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
  const cx = 1240, cy = H / 2;
  capa.add(panel(scene, cx, cy, 900, 760));
  capa.add(scene.add.text(cx, cy - 280, 'Ajustes', txt(56)).setOrigin(0.5));
  const s = DB.settings;
  const filas: [string, keyof typeof s][] = [['Efectos de sonido', 'sound'], ['Música', 'music'], ['Voz de Tuga', 'voice']];
  filas.forEach(([et, k], i) => {
    const y = cy - 170 + i * 100;
    capa.add(scene.add.text(cx - 340, y, et, txt(38)).setOrigin(0, 0.5));
    capa.add(interruptor(scene, cx + 300, y, !!s[k], val => {
      (s as any)[k] = val; guardar(); Audio.aplicar();
      if (k === 'voice' && !val) Voz.callar();
    }));
  });
  const yv = cy + 140;
  capa.add(scene.add.text(cx - 340, yv, 'Velocidad de la voz', txt(34)).setOrigin(0, 0.5));
  const velocidades: [number, string][] = [[0.85, 'Lenta'], [0.95, 'Normal'], [1.05, 'Rápida']];
  const btns: BotonPapel[] = [];
  velocidades.forEach(([r, t], i) => {
    const b = new BotonPapel(scene, cx + 40 + i * 150, yv + 4, t, { ancho: 140, alto: 70, tam: 28, color: Math.abs((s.rate || 0.95) - r) < 0.01 ? 'hoja' : 'papel' });
    b.alTocar(() => { s.rate = r; guardar(); Voz.decir('Así hablo yo, Tuga.'); cerrar(); abrirAjustes(scene); });
    btns.push(b); capa.add(b);
  });
  const cerrar = () => capa.destroy();
  capa.add(new BotonPapel(scene, cx - 200, cy + 280, 'Cambiar de jugador', { ancho: 380, alto: 84, tam: 30, color: 'papel' })
    .alTocar(() => { DB.current = null; guardar(); cerrar(); irA('Jugador'); }));
  capa.add(new BotonPapel(scene, cx + 240, cy + 280, 'Listo', { ancho: 260, alto: 84, tam: 36 }).alTocar(cerrar));
  return capa;
}
