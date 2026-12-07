// Escenarios del Nombrario armados con el kit de papel (src/ui/papel.ts).
import Phaser from 'phaser';
import { C } from './estilo';
import { banda, cielo, grano, nube, papelPicado, rizos, sol } from './papel';
import { hayImagen } from '../core/recursos';
import { reduceMotion } from '../core/util';
import { dims } from '../core/escala';

/** Fondo de isla al atardecer, sin parallax (pantallas de menú, historia y resultados). */
export function fondoIsla(scene: Phaser.Scene, o: { velo?: number; picado?: boolean } = {}) {
  const { W, H, vertical } = dims(scene);
  const m = Math.min(W, H);
  cielo(scene, W, H, 0x9ee6e0, 0xffd9a8);
  sol(scene, W * 0.8, H * 0.16, m * 0.08);
  [[0.2, 0.13, 0.7], [0.62, 0.08, 0.6], [0.9, 0.3, 0.5]].forEach(([fx, fy, s], i) => {
    const n = nube(scene, W * fx, H * fy, s * m / 1080, 30 + i);
    if (!reduceMotion()) scene.tweens.add({ targets: n, x: n.x + 80, duration: 18000 + i * 4000, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  });
  const yHor = H * (vertical ? 0.62 : 0.6);
  banda(scene, { y: yHor - H * 0.05, x0: -40, x1: W + 40, yFondo: H, amp: m * 0.05, largo: m * 0.25, color: 0x9bd39a, seed: 2 });
  banda(scene, { y: yHor + H * 0.02, x0: -40, x1: W + 40, yFondo: H, amp: m * 0.035, largo: m * 0.18, color: 0x5fb56a, seed: 3 });
  banda(scene, { y: yHor + H * 0.1, x0: -40, x1: W + 40, yFondo: H, amp: m * 0.012, largo: m * 0.3, color: 0xffe3a3, seed: 4 });
  if (hayImagen('palmera_01')) { const p = scene.add.image(W * 0.9, yHor + H * 0.14, 'palmera_01').setOrigin(0.5, 1); p.setScale(H * (vertical ? 0.34 : 0.5) / p.height); }
  if (hayImagen('palmera_02')) { const p = scene.add.image(W * 0.08, yHor + H * 0.14, 'palmera_02').setOrigin(0.5, 1).setFlipX(true); p.setScale(H * (vertical ? 0.28 : 0.42) / p.height); }
  const yMar = H * 0.8;
  [0x6fd6cf, 0x2aa7ae, C.mar].forEach((col, i) => {
    const b = banda(scene, { y: yMar + i * H * 0.055, x0: -160, x1: W + 160, yFondo: H + 20, amp: m * 0.014, largo: m * 0.07, color: col, seed: 40 + i, armonico: 0.2 });
    if (!reduceMotion()) scene.tweens.add({ targets: b, x: i % 2 ? -60 : 60, duration: 3800 + i * 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  });
  rizos(scene, 0, yMar + H * 0.03, W, H * 0.16, Math.round(W / 140), 8, 0xffffff, 0.45);
  if (o.picado) {
    const pp = papelPicado(scene, W * 0.03, W * 0.97, H * 0.03, Math.max(5, Math.round(W / 190)), 5, m / 1080);
    pp.list.slice(1).forEach((f: any, i) => { if (!reduceMotion()) scene.tweens.add({ targets: f, angle: { from: -4, to: 4 }, duration: 1800 + (i % 3) * 300, yoyo: true, repeat: -1, ease: 'Sine.InOut', delay: i * 120 }); });
  }
  grano(scene, W, H);
  if (o.velo) scene.add.rectangle(W / 2, H / 2, W, H, C.marOsc, o.velo);
}
