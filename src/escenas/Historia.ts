// Intro: el viento revuelve las letras de la isla.
import Phaser from 'phaser';
import { C, CSS, H, W, txt } from '../ui/estilo';
import { BotonPapel, Ficha, palabra, panel, aparecer } from '../ui/componentes';
import { Audio } from '../core/audio';
import { jugador } from '../core/estado';
import { guia, irA } from '../core/juego';
import { ALFABETO, azar, reduceMotion } from '../core/util';

export class Historia extends Phaser.Scene {
  constructor() { super({ key: 'Historia' }); }

  create() {
    const p = jugador()!;
    Audio.tocarMusica('musica_mapa');
    this.add.image(W / 2, H / 2, 'portada_fondo').setScale(1.05);
    this.add.rectangle(W / 2, H / 2, W, H, C.marOsc, 0.25);

    // Ráfaga de viento: letras de collage cruzan la pantalla girando
    if (!reduceMotion()) {
      const soplar = (n: number, retraso: number) => {
        for (let i = 0; i < n; i++) {
          const l = ALFABETO[Math.floor(azar() * ALFABETO.length)];
          const f = new Ficha(this, -150 - azar() * 400, 120 + azar() * 760, i % 4 ? l : l.toUpperCase(), 1000 + i * 37 + retraso, 70 + azar() * 50);
          f.setDepth(5).setAlpha(0.95);
          this.tweens.add({
            targets: f, x: W + 200, y: f.y + (azar() - 0.5) * 300, angle: (azar() - 0.5) * 720,
            duration: 2200 + azar() * 1600, delay: retraso + i * 70, ease: 'Sine.InOut', onComplete: () => f.destroy(),
          });
        }
      };
      soplar(26, 200);
      Audio.sfx('sfx_transicion', { volume: 0.9, rate: 0.7 });
      this.time.delayedCall(4200, () => soplar(14, 0));
    }

    const cx = 1240;
    const caja = this.add.container(0, 0);
    caja.add(panel(this, cx, H / 2 + 20, 1180, 760));
    caja.add(palabra(this, cx, 270, `¡Hola, ${p.name}!`, Math.min(86, 1000 / (p.name.length + 7)), 3));
    caja.add(this.add.text(cx, 500, 'Anoche, un viento travieso sopló sobre la isla y revolvió las letras de los nombres de todos sus habitantes.\n\nSoy Tuga, la tortuga del muelle. ¿Me ayudas a recuperar los nombres y a armar el Nombrario, el libro de los nombres de la isla?',
      txt(36, CSS.tinta, { align: 'center', wordWrap: { width: 980 }, lineSpacing: 8 })).setOrigin(0.5));
    caja.setDepth(10);
    aparecer(this, caja, 700, 0.9);
    const b = new BotonPapel(this, cx, 800, '¡Sí, vamos!', { ancho: 400, alto: 116, tam: 52 }).setDepth(11);
    b.alTocar(() => irA('Mapa'));
    aparecer(this, b, 1200);
    guia().mostrar(true);
    guia().decir('Anoche un viento travieso revolvió las letras de los nombres. ¿Me ayudas a recuperarlos y a armar el Nombrario?', { pose: 'saluda' });
  }
}
