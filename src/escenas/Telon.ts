// Transición: una hoja de papel cruza la pantalla entre escenas (al tamaño actual de pantalla).
import Phaser from 'phaser';
import { C } from '../ui/estilo';
import { Audio } from '../core/audio';
import { hayImagen } from '../core/recursos';
import { reduceMotion } from '../core/util';

export class Telon extends Phaser.Scene {
  private hoja?: Phaser.GameObjects.Container;
  private bloqueo!: Phaser.GameObjects.Rectangle;
  constructor() { super({ key: 'Telon' }); }

  create() {
    this.bloqueo = this.add.rectangle(0, 0, 10, 10, 0, 0).setOrigin(0).setInteractive().setVisible(false);
  }

  private construir() {
    this.hoja?.destroy();
    const W = this.scale.width, H = this.scale.height;
    const ancho = W + 240;
    const partes: Phaser.GameObjects.GameObject[] = [this.add.rectangle(0, 0, ancho, H + 40, C.arena)];
    if (this.textures.exists('ruido')) partes.push(this.add.tileSprite(0, 0, ancho, H + 40, 'ruido').setBlendMode(Phaser.BlendModes.MULTIPLY));
    const g = this.add.graphics().fillStyle(C.arena, 1);
    for (let y = -H / 2 - 20; y < H / 2 + 20; y += 28) g.fillTriangle(-ancho / 2, y, -ancho / 2 - 22, y + 14, -ancho / 2, y + 28);
    partes.push(g);
    if (hayImagen('concha')) {
      const c = this.add.image(0, 0, 'concha').setDisplaySize(180, 180);
      this.tweens.add({ targets: c, angle: 360, duration: 2400, repeat: -1 });
      partes.push(c);
    }
    this.hoja = this.add.container(W * 2, H / 2, partes);
    this.bloqueo.setSize(W, H);
    this.children.bringToTop(this.bloqueo);
  }

  cubrir(): Promise<void> {
    this.construir();
    const W = this.scale.width;
    return new Promise(res => {
      this.bloqueo.setVisible(true);
      if (reduceMotion()) { this.hoja!.x = W / 2; res(); return; }
      Audio.sfx('sfx_transicion', { volume: 0.6 });
      this.hoja!.x = W * 1.5 + 140;
      this.tweens.add({ targets: this.hoja, x: W / 2, duration: 420, ease: 'Cubic.InOut', onComplete: () => res() });
    });
  }

  descubrir(): Promise<void> {
    const W = this.scale.width;
    return new Promise(res => {
      const fin = () => { this.bloqueo.setVisible(false); this.hoja?.destroy(); this.hoja = undefined; res(); };
      if (reduceMotion() || !this.hoja) { fin(); return; }
      this.tweens.add({ targets: this.hoja, x: -W / 2 - 200, duration: 480, ease: 'Cubic.InOut', delay: 80, onComplete: fin });
    });
  }
}
