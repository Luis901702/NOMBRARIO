import Phaser from 'phaser';
import { C, CSS, H, W, txt } from '../ui/estilo';
import { BotonPapel, Ficha, flotar, tira } from '../ui/componentes';
import { Audio } from '../core/audio';
import { DB } from '../core/estado';
import { guia, irA } from '../core/juego';
import { hayImagen } from '../core/recursos';
import { reduceMotion } from '../core/util';

/** Capas con profundidad: se mueven distinto según el dedo o el ratón. */
interface Capa { obj: Phaser.GameObjects.Components.Transform; x0: number; y0: number; f: number; }

export class Portada extends Phaser.Scene {
  private capas: Capa[] = [];
  private px = 0; private py = 0;
  constructor() { super({ key: 'Portada' }); }

  create() {
    this.capas = [];
    Audio.tocarMusica('musica_portada');
    Audio.tocarAmbiente('ambiente_isla');
    const g = guia(); g.mostrar(true); g.pose('saluda'); g.callar();

    // Capa 0: fondo (más lejos = se mueve menos)
    const fondo = this.add.image(W / 2, H / 2, 'portada_fondo').setScale(1.06);
    this.capa(fondo, 10);

    // Nubes vivas en el cielo libre de la izquierda
    const nubes: [string, number, number, number][] = [['nube_01', 240, 150, 0.55], ['nube_02', 820, 95, 0.5], ['nube_03', 1180, 250, 0.38]];
    nubes.forEach(([k, x, y, s], i) => {
      if (!hayImagen(k)) return;
      const n = this.add.image(x, y, k).setScale(s).setAlpha(0.96);
      this.capa(n, 18 + i * 4);
      const rec = this.capas[this.capas.length - 1];
      if (!reduceMotion()) this.tweens.add({ targets: rec, x0: x + 120 + i * 30, duration: 16000 + i * 5000, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    });

    // Brillos sobre el mar
    if (!reduceMotion()) {
      this.add.particles(0, 0, 'brillo', {
        x: { min: 0, max: W }, y: { min: 830, max: 1070 }, lifespan: 1400, frequency: 90,
        scale: { start: 0.4, end: 1.6 }, alpha: { start: 0.9, end: 0 }, blendMode: Phaser.BlendModes.ADD,
      });
    }

    // Primer plano: plantas que enmarcan (se mueven más)
    if (hayImagen('planta_02')) this.capa(this.add.image(W - 120, H + 30, 'planta_02').setOrigin(0.5, 1).setScale(0.9), 40);
    if (hayImagen('planta_03')) this.capa(this.add.image(560, H + 40, 'planta_03').setOrigin(0.5, 1).setScale(0.75), 36);

    // Título con letras de collage que caen
    const titulo = 'Nombrario';
    const tam = 132, paso = tam * 0.95, x0 = 660 - ((titulo.length - 1) * paso) / 2;
    [...titulo].forEach((ch, i) => {
      const f = new Ficha(this, x0 + i * paso, 250, ch, 77 + i * 31, tam);
      this.capa(f, 24);
      if (!reduceMotion()) {
        const yFinal = f.y; f.y = -200 - i * 40; const ang = f.angle; f.angle = ang + (i % 2 ? 40 : -40);
        this.tweens.add({
          targets: f, y: yFinal, angle: ang, duration: 900, delay: 300 + i * 110, ease: 'Bounce.Out',
          onStart: () => i % 3 === 0 && Audio.sfx('sfx_colocar_letra', { volume: 0.5, detune: i * 60 }),
          onComplete: () => flotar(this, f, 5, 1600 + i * 120, i * 90),
        });
      }
    });

    // Subtítulo en tira de papel
    const sub = this.add.container(660, 430);
    sub.add(tira(this, 0, 0, 700, 104));
    sub.add(this.add.text(0, 2, 'La Isla de los Nombres', txt(52, CSS.marOsc)).setOrigin(0.5).setAngle(-1.2));
    this.capa(sub, 22);

    // Botón Jugar
    const jugar = new BotonPapel(this, 660, 610, 'Jugar', { ancho: 380, alto: 128, tam: 66 });
    this.capa(jugar, 22);
    if (!reduceMotion()) this.tweens.add({ targets: jugar, scale: 1.05, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    jugar.alTocar(() => this.jugar());

    // Docentes (mantener presionado para que no lo abran los niños por accidente)
    const doc = new BotonPapel(this, 660, 760, 'Docentes y familias (mantén presionado)', { ancho: 640, alto: 70, tam: 26, color: 'papel' });
    this.capa(doc, 22);
    let t: Phaser.Time.TimerEvent | null = null;
    doc.on('pointerdown', () => { t = this.time.delayedCall(1200, () => guia().decir('El panel de docentes llega en la siguiente fase de la muestra.', { pose: 'normal' })); });
    doc.on('pointerup', () => { t?.remove(); });
    doc.on('pointerout', () => { t?.remove(); });

    this.add.text(W - 24, H - 18, 'Juego 001 · Muestra 2.0', txt(22, CSS.blanco, { stroke: CSS.tinta, strokeThickness: 5 })).setOrigin(1, 1).setAlpha(0.8);

    this.input.keyboard?.on('keydown-ENTER', () => this.jugar());
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => { this.px = p.x / W - 0.5; this.py = p.y / H - 0.5; });
  }

  private jugar() {
    Audio.sfx('sfx_correcto');
    irA('Jugador', { modo: Object.keys(DB.players).length ? 'perfiles' : 'nuevo' });
  }

  private capa(obj: any, f: number) { this.capas.push({ obj, x0: obj.x, y0: obj.y, f }); return obj; }

  update(_t: number, dt: number) {
    if (reduceMotion()) return;
    const k = Math.min(1, dt / 220);
    for (const c of this.capas) {
      const tx = c.x0 - this.px * c.f * 2, ty = c.y0 - this.py * c.f;
      // las fichas con tween de caída/flote controlan su propia Y
      c.obj.x += (tx - c.obj.x) * k;
      if (!(c.obj instanceof Ficha)) c.obj.y += (ty - c.obj.y) * k;
    }
  }
}
