// Transición: una hoja de papel cruza la pantalla entre escenas.
import Phaser from 'phaser';
import { C, H, W } from '../ui/estilo';
import { Audio } from '../core/audio';
import { hayImagen } from '../core/recursos';
import { reduceMotion } from '../core/util';

export class Telon extends Phaser.Scene {
  private hoja!: Phaser.GameObjects.Container;
  private bloqueo!: Phaser.GameObjects.Rectangle;
  constructor() { super({ key: 'Telon' }); }

  create() {
    const ancho = W + 240;
    const base = this.add.rectangle(0, 0, ancho, H + 40, C.arena);
    const partes: Phaser.GameObjects.GameObject[] = [base];
    if (hayImagen('textura_papel')) partes.push(this.add.tileSprite(0, 0, ancho, H + 40, 'textura_papel').setAlpha(0.9));
    // borde rasgado izquierdo (dientes de papel)
    const g = this.add.graphics();
    g.fillStyle(C.arena, 1);
    for (let y = -H / 2 - 20; y < H / 2 + 20; y += 28) g.fillTriangle(-ancho / 2, y, -ancho / 2 - 22, y + 14, -ancho / 2, y + 28);
    partes.push(g);
    if (hayImagen('concha')) {
      const c = this.add.image(0, 0, 'concha').setScale(1.2);
      this.tweens.add({ targets: c, angle: 360, duration: 2400, repeat: -1 });
      partes.push(c);
    }
    this.hoja = this.add.container(W * 2, H / 2, partes);
    this.bloqueo = this.add.rectangle(W / 2, H / 2, W, H, 0, 0).setInteractive().setVisible(false);
  }

  cubrir(): Promise<void> {
    return new Promise(res => {
      this.bloqueo.setVisible(true);
      if (reduceMotion()) { this.hoja.x = W / 2; res(); return; }
      Audio.sfx('sfx_transicion', { volume: 0.6 });
      this.hoja.x = W + W / 2 + 140;
      this.tweens.add({ targets: this.hoja, x: W / 2, duration: 420, ease: 'Cubic.InOut', onComplete: () => res() });
    });
  }

  descubrir(): Promise<void> {
    return new Promise(res => {
      const fin = () => { this.bloqueo.setVisible(false); res(); };
      if (reduceMotion()) { this.hoja.x = W * 2; fin(); return; }
      this.tweens.add({ targets: this.hoja, x: -W / 2 - 200, duration: 480, ease: 'Cubic.InOut', delay: 80, onComplete: fin });
    });
  }
}
