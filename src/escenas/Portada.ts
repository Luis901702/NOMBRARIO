// Portada: escenario de papel DIBUJADO POR CÓDIGO, se arma al tamaño exacto de la pantalla.
import Phaser from 'phaser';
import { C, CSS, txt } from '../ui/estilo';
import { BotonPapel, Ficha, flotar, tira } from '../ui/componentes';
import { banda, cielo, grano, nube, papelPicado, rizos, sol } from '../ui/papel';
import { Audio } from '../core/audio';
import { DB } from '../core/estado';
import { guia, irA } from '../core/juego';
import { hayImagen } from '../core/recursos';
import { reduceMotion } from '../core/util';
import { alRedimensionar, dims } from '../core/escala';

interface Capa { obj: any; x0: number; y0: number; f: number; soloX?: boolean }

export class Portada extends Phaser.Scene {
  private capas: Capa[] = [];
  private px = 0; private py = 0;
  constructor() { super({ key: 'Portada' }); }

  create() {
    this.capas = [];
    const { W, H, vertical } = dims(this);
    const m = Math.min(W, H);
    Audio.tocarMusica('musica_portada');
    Audio.tocarAmbiente('ambiente_isla');
    const g = guia(); g.mostrar(true); g.pose('saluda'); g.callar();

    /* ---- escenario por capas (de lejos a cerca) ---- */
    this.capa(cielo(this, W + 80, H, 0x9ee6e0, 0xffd9a8).setPosition(-40, 0), 4);
    this.capa(sol(this, W * (vertical ? 0.8 : 0.82), H * 0.17, m * 0.08), 8);
    [[0.18, 0.12, 0.8], [0.55, 0.07, 0.65], [0.86, 0.3, 0.55], [0.35, 0.3, 0.5]].forEach(([fx, fy, s], i) => {
      const r = this.capa(nube(this, W * fx, H * fy, s * m / 1080, 11 + i), 12 + i * 3);
      if (!reduceMotion()) this.tweens.add({ targets: r, x0: r.x0 + 90 + i * 30, duration: 16000 + i * 5000, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    });
    const yHor = H * (vertical ? 0.62 : 0.6);
    this.capa(banda(this, { y: yHor - H * 0.05, x0: -120, x1: W + 120, yFondo: H, amp: m * 0.05, largo: m * 0.25, color: 0x9bd39a, seed: 2 }), 14);
    this.capa(banda(this, { y: yHor + H * 0.02, x0: -120, x1: W + 120, yFondo: H, amp: m * 0.035, largo: m * 0.18, color: 0x5fb56a, seed: 3 }), 18);
    this.capa(banda(this, { y: yHor + H * 0.1, x0: -120, x1: W + 120, yFondo: H, amp: m * 0.012, largo: m * 0.3, color: 0xffe3a3, seed: 4 }), 22);
    // palmeras (vector) a los lados
    const palma = (k: string, x: number, alto: number, flip = false) => {
      if (!hayImagen(k)) return;
      const p = this.add.image(x, yHor + H * 0.14, k).setOrigin(0.5, 1).setFlipX(flip);
      p.setScale(alto / p.height);
      this.capa(p, 26);
      if (!reduceMotion()) this.tweens.add({ targets: p, angle: flip ? -1.5 : 1.5, duration: 2600, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    };
    palma('palmera_01', W * (vertical ? 0.86 : 0.86), H * (vertical ? 0.36 : 0.52));
    palma('palmera_02', W * (vertical ? 0.14 : 0.1), H * (vertical ? 0.3 : 0.44), true);
    // mar en tres capas que se mecen
    const yMar = H * (vertical ? 0.8 : 0.79);
    [0x6fd6cf, 0x2aa7ae, C.mar].forEach((col, i) => {
      const b = banda(this, { y: yMar + i * H * 0.055, x0: -160, x1: W + 160, yFondo: H + 20, amp: m * 0.014, largo: m * 0.07, color: col, seed: 40 + i, armonico: 0.2 });
      const r = this.capa(b, 28 + i * 4, true);
      if (!reduceMotion()) this.tweens.add({ targets: r, x0: r.x0 + (i % 2 ? -60 : 60), duration: 3800 + i * 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    });
    this.capa(rizos(this, 0, yMar + H * 0.03, W, H * 0.16, Math.round(W / 140), 8, 0xffffff, 0.45), 32, true);
    // brillos sobre el agua
    if (!reduceMotion()) {
      this.add.particles(0, 0, 'brillo', {
        x: { min: 0, max: W }, y: { min: yMar, max: H }, lifespan: 1400, frequency: 110,
        scale: { start: 0.4, end: 1.6 }, alpha: { start: 0.9, end: 0 }, blendMode: Phaser.BlendModes.ADD,
      });
    }
    // papel picado colgando arriba
    const pp = papelPicado(this, W * 0.03, W * 0.97, H * 0.03, Math.max(5, Math.round(W / 190)), 5, m / 1080);
    pp.list.slice(1).forEach((f: any, i) => { if (!reduceMotion()) this.tweens.add({ targets: f, angle: { from: -4, to: 4 }, duration: 1800 + (i % 3) * 300, yoyo: true, repeat: -1, ease: 'Sine.InOut', delay: i * 120 }); });
    this.capa(pp, 10);
    grano(this, W, H);

    /* ---- título y botones ---- */
    const cx = W / 2;
    const titulo = 'Nombrario';
    const tam = Math.min(132, (W * 0.88) / 9.4);
    const yT = H * (vertical ? 0.17 : 0.25), paso = tam * 0.95, x0 = cx - ((titulo.length - 1) * paso) / 2;
    [...titulo].forEach((ch, i) => {
      const f = new Ficha(this, x0 + i * paso, yT, ch, 77 + i * 31, tam);
      this.capa(f, 24, true);
      if (!reduceMotion()) {
        const ang = f.angle; f.y = -200 - i * 40; f.angle = ang + (i % 2 ? 40 : -40);
        this.tweens.add({
          targets: f, y: yT, angle: ang, duration: 900, delay: 300 + i * 110, ease: 'Bounce.Out',
          onStart: () => i % 3 === 0 && Audio.sfx('sfx_colocar_letra', { volume: 0.5, detune: i * 60 }),
          onComplete: () => flotar(this, f, 5, 1600 + i * 120, i * 90),
        });
      }
    });
    const subW = Math.min(720, W * 0.82);
    const ySub = yT + tam * 1.3;
    const sub = this.add.container(cx, ySub, [tira(this, 0, 0, subW, 104), this.add.text(0, 2, 'La Isla de los Nombres', txt(Math.min(52, subW / 13), CSS.marOsc)).setOrigin(0.5).setAngle(-1.2)]);
    this.capa(sub, 22);
    const jugar = new BotonPapel(this, cx, ySub + (vertical ? 230 : 170), 'Jugar', { ancho: 380, alto: 128, tam: 66 });
    this.capa(jugar, 22);
    if (!reduceMotion()) this.tweens.add({ targets: jugar, scale: 1.05, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    jugar.alTocar(() => this.jugar());

    const doc = new BotonPapel(this, cx, ySub + (vertical ? 400 : 320), 'Docentes y familias (mantén presionado)', { ancho: Math.min(640, W - 80), alto: 70, tam: 26, color: 'papel' });
    this.capa(doc, 22);
    let t: Phaser.Time.TimerEvent | null = null;
    doc.on('pointerdown', () => { t = this.time.delayedCall(1200, () => guia().decir('El panel de docentes llega en la siguiente fase de la muestra.', { pose: 'normal' })); });
    doc.on('pointerup', () => t?.remove());
    doc.on('pointerout', () => t?.remove());

    this.add.text(W - 24, H - 18, 'Juego 001 · Muestra 2.1', txt(22, CSS.blanco, { stroke: CSS.tinta, strokeThickness: 5 })).setOrigin(1, 1).setAlpha(0.8);

    this.input.keyboard?.on('keydown-ENTER', () => this.jugar());
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => { this.px = p.x / W - 0.5; this.py = p.y / H - 0.5; });
    alRedimensionar(this, () => this.scene.restart());
  }

  private jugar() {
    Audio.sfx('sfx_correcto');
    irA('Jugador', { modo: Object.keys(DB.players).length ? 'perfiles' : 'nuevo' });
  }

  private capa(obj: any, f: number, soloX = false): Capa {
    const r = { obj, x0: obj.x, y0: obj.y, f, soloX };
    this.capas.push(r);
    return r;
  }

  update(_t: number, dt: number) {
    if (reduceMotion()) return;
    const k = Math.min(1, dt / 220);
    for (const c of this.capas) {
      c.obj.x += (c.x0 - this.px * c.f * 2 - c.obj.x) * k;
      if (!c.soloX) c.obj.y += (c.y0 - this.py * c.f - c.obj.y) * k;
    }
  }
}
