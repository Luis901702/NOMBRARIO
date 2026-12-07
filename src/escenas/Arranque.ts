import Phaser from 'phaser';
import { C, CSS, txt } from '../ui/estilo';
import { cargarTodo } from '../core/recursos';
import { Audio } from '../core/audio';
import { crearTexturasPapel } from '../ui/papel';

export class Arranque extends Phaser.Scene {
  constructor() { super({ key: 'Arranque' }); }

  preload() {
    document.getElementById('carga')?.remove();
    const W = this.scale.width, H = this.scale.height;
    this.cameras.main.setBackgroundColor(C.marOsc);
    const t = this.add.text(W / 2, H / 2 - 70, 'Nombrario', txt(110, CSS.papel)).setOrigin(0.5);
    this.add.text(W / 2, H / 2 + 20, 'Cargando la isla…', txt(36, '#CFF3EE')).setOrigin(0.5);
    const bw = Math.min(720, W - 120);
    this.add.rectangle(W / 2, H / 2 + 110, bw + 12, 44, C.tinta).setOrigin(0.5);
    const barra = this.add.rectangle(W / 2 - bw / 2, H / 2 + 110, 1, 32, C.mango).setOrigin(0, 0.5);
    this.load.on('progress', (v: number) => { barra.width = Math.max(1, bw * v); });
    this.tweens.add({ targets: t, y: t.y - 10, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    cargarTodo(this);
  }

  create() {
    crearTexturasPapel(this);
    this.scene.launch('Guia');
    this.scene.launch('Telon');
    Audio.iniciar(this.game, this.scene.get('Telon').tweens);
    this.time.delayedCall(50, () => this.scene.start('Portada'));
  }
}
