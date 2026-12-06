import Phaser from 'phaser';
import { C, H, W, txt, CSS } from '../ui/estilo';
import { cargarTodo } from '../core/recursos';
import { Audio } from '../core/audio';

export class Arranque extends Phaser.Scene {
  constructor() { super({ key: 'Arranque' }); }

  preload() {
    document.getElementById('carga')?.remove();
    this.cameras.main.setBackgroundColor(C.marOsc);
    const t = this.add.text(W / 2, H / 2 - 70, 'Nombrario', txt(110, CSS.papel)).setOrigin(0.5);
    this.add.text(W / 2, H / 2 + 20, 'Cargando la isla…', txt(36, '#CFF3EE')).setOrigin(0.5);
    const bw = 720;
    this.add.rectangle(W / 2, H / 2 + 110, bw + 12, 44, C.tinta).setOrigin(0.5);
    const barra = this.add.rectangle(W / 2 - bw / 2, H / 2 + 110, 1, 32, C.mango).setOrigin(0, 0.5);
    this.load.on('progress', (v: number) => { barra.width = Math.max(1, bw * v); });
    this.tweens.add({ targets: t, y: t.y - 10, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    cargarTodo(this);
  }

  create() {
    // texturas generadas: confeti y brillo
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0xffffff, 1).fillRect(0, 0, 18, 11);
    g.generateTexture('chispa', 18, 11);
    g.clear();
    for (let r = 16; r > 0; r--) { g.fillStyle(0xffffff, (1 - r / 16) * 0.35); g.fillCircle(16, 16, r); }
    g.generateTexture('brillo', 32, 32);
    g.destroy();

    this.scene.launch('Guia');
    this.scene.launch('Telon');
    Audio.iniciar(this.game, this.scene.get('Telon').tweens);
    this.time.delayedCall(50, () => this.scene.start('Portada'));
  }
}
