// Intro: el viento revuelve las letras de la isla.
import Phaser from 'phaser';
import { CSS, txt } from '../ui/estilo';
import { BotonPapel, Ficha, palabra, panel, aparecer } from '../ui/componentes';
import { fondoIsla } from '../ui/escenarios';
import { areaJuego } from '../ui/layout';
import { Audio } from '../core/audio';
import { jugador } from '../core/estado';
import { guia, irA } from '../core/juego';
import { ALFABETO, azar, reduceMotion } from '../core/util';
import { alRedimensionar, dims } from '../core/escala';

export class Historia extends Phaser.Scene {
  private yaSoplo = false;
  constructor() { super({ key: 'Historia' }); }
  init(d: { yaSoplo?: boolean }) { this.yaSoplo = !!d.yaSoplo; }

  create() {
    const p = jugador()!;
    const { W, H, vertical } = dims(this);
    Audio.tocarMusica('musica_mapa');
    fondoIsla(this, { velo: 0.2 });

    // Ráfaga de viento: letras de collage cruzan la pantalla girando
    if (!reduceMotion() && !this.yaSoplo) {
      const soplar = (n: number, retraso: number) => {
        for (let i = 0; i < n; i++) {
          const l = ALFABETO[Math.floor(azar() * ALFABETO.length)];
          const f = new Ficha(this, -150 - azar() * 400, H * 0.1 + azar() * H * 0.75, i % 4 ? l : l.toUpperCase(), 1000 + i * 37 + retraso, 70 + azar() * 50);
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

    const A = areaJuego(this), cx = A.x + A.w / 2;
    const pw = Math.min(1180, A.w), ph = Math.min(vertical ? 1100 : 760, A.h);
    const top = A.y + A.h / 2 - ph / 2;
    const caja = this.add.container(0, 0).setDepth(10);
    caja.add(panel(this, cx, A.y + A.h / 2, pw, ph));
    caja.add(palabra(this, cx, top + 120, `¡Hola, ${p.name}!`, Math.min(86, (pw - 100) / (p.name.length + 7)), 3));
    caja.add(this.add.text(cx, top + ph * 0.5, 'Anoche, un viento travieso sopló sobre la isla y revolvió las letras de los nombres de todos sus habitantes.\n\nSoy Tuga, la tortuga del muelle. ¿Me ayudas a recuperar los nombres y a armar el Nombrario, el libro de los nombres de la isla?',
      txt(vertical ? 38 : 36, CSS.tinta, { align: 'center', wordWrap: { width: pw - 140 }, lineSpacing: 8 })).setOrigin(0.5));
    if (!this.yaSoplo) aparecer(this, caja, 700, 0.9);
    const b = new BotonPapel(this, cx, top + ph - 90, '¡Sí, vamos!', { ancho: Math.min(400, pw - 80), alto: 116, tam: 52 }).setDepth(11);
    b.alTocar(() => irA('Mapa'));
    if (!this.yaSoplo) {
      aparecer(this, b, 1200);
      guia().mostrar(true);
      guia().decir('Anoche un viento travieso revolvió las letras de los nombres. ¿Me ayudas a recuperarlos y a armar el Nombrario?', { pose: 'saluda' });
    }
    alRedimensionar(this, () => this.scene.restart({ yaSoplo: true }));
  }
}
