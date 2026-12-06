// Fin de nivel: estrellas, conchas, insignias y celebración.
import Phaser from 'phaser';
import { C, CSS, H, W, txt } from '../ui/estilo';
import { BotonPapel, confeti, panel, aparecer } from '../ui/componentes';
import { barra } from '../ui/barra';
import { Audio } from '../core/audio';
import { MISIONES } from '../core/datos';
import { aplicarResultado } from '../core/estado';
import { guia, irA } from '../core/juego';
import { hayImagen } from '../core/recursos';
import { reduceMotion } from '../core/util';

export class Resultado extends Phaser.Scene {
  private d!: { mi: number; li: number; estrellas: number; aprendizaje: string };
  constructor() { super({ key: 'Resultado' }); }
  init(d: any) { this.d = d; }

  create() {
    const { mi, li, estrellas, aprendizaje } = this.d;
    const r = aplicarResultado(mi, li, estrellas);
    Audio.tocarMusica(null, 400);
    Audio.tocarAmbiente('ambiente_isla');
    Audio.jingle('jingle_nivel_completo');
    this.time.delayedCall(6500, () => this.sys.isActive() && Audio.tocarMusica('musica_mapa', 2000));

    const fondo = hayImagen('escena_resultado') ? 'escena_resultado' : 'portada_fondo';
    this.add.image(W / 2, H / 2, fondo).setScale(1.05);
    this.add.rectangle(W / 2, H / 2, W, H, C.marOsc, 0.3);
    // papel picado que se mece
    if (hayImagen('papel_picado')) {
      [380, 1500].forEach((x, i) => {
        const pp = this.add.image(x, 40, 'papel_picado').setOrigin(0.5, 0.05).setScale(0.62);
        if (!reduceMotion()) this.tweens.add({ targets: pp, angle: { from: -2.5, to: 2.5 }, duration: 2200 + i * 400, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      });
    }
    const b = barra(this);

    const cx = 1240, cy = H / 2 + 40;
    const caja = this.add.container(0, 0);
    caja.add(panel(this, cx, cy, 1080, 820));
    caja.add(this.add.text(cx, cy - 310, '¡Nivel terminado!', txt(66)).setOrigin(0.5));
    caja.add(this.add.text(cx, cy - 248, `${MISIONES[mi].nombre} · Nivel ${li + 1}`, txt(30, CSS.mar)).setOrigin(0.5));
    aparecer(this, caja, 0, 0.85);

    // estrellas que aparecen una por una
    [0, 1, 2].forEach(i => {
      const on = i < estrellas;
      const s = this.add.image(cx + (i - 1) * 190, cy - 110 - (i === 1 ? 26 : 0), 'icono_estrella').setDisplaySize(170, 170);
      if (!on) s.setTint(0x8f8f8f).setAlpha(0.4);
      const esc = s.scale;
      s.setScale(0);
      this.tweens.add({
        targets: s, scale: esc, angle: { from: -120, to: 0 }, duration: 520, delay: 700 + i * 380, ease: 'Back.Out',
        onStart: () => { if (on) { Audio.sfx('sfx_estrella', { detune: i * 300 }); confeti(this, s.x, s.y, 18, false); } },
      });
    });

    // conchas que cuentan hacia arriba
    const cuenta = this.add.text(cx - 100, cy + 40, '+0', txt(48, '#C97A0A')).setOrigin(0, 0.5);
    if (hayImagen('concha')) this.add.image(cx - 150, cy + 40, 'concha').setDisplaySize(80, 80);
    const obj = { v: 0 };
    this.tweens.add({ targets: obj, v: r.ganadas, duration: 900, delay: 1900, onUpdate: () => cuenta.setText(`+${Math.round(obj.v)} conchas`), onComplete: () => b.actualizar() });

    this.add.text(cx, cy + 135, `Aprendiste ${aprendizaje}`, txt(32, CSS.tinta, { align: 'center', wordWrap: { width: 900 } })).setOrigin(0.5);

    // insignias nuevas
    r.nuevas.forEach((n, i) => {
      const c = this.add.container(cx + 380, cy - 130 + i * 150);
      if (hayImagen('icono_medalla')) c.add(this.add.image(0, 0, 'icono_medalla').setDisplaySize(120, 120));
      c.add(this.add.text(0, 78, '¡Nueva insignia!', txt(22, '#E5487A')).setOrigin(0.5));
      c.add(this.add.text(0, 104, n.nombre, txt(20, CSS.tinta, { align: 'center', wordWrap: { width: 230 } })).setOrigin(0.5, 0));
      c.setScale(0);
      this.tweens.add({ targets: c, scale: 1, duration: 500, delay: 2600 + i * 300, ease: 'Back.Out', onStart: () => Audio.jingle('jingle_insignia') });
    });

    // botones
    const sig = r.siguiente;
    const sigDisponible = sig && MISIONES[sig[0]].disponible;
    const botones: [string, () => void, 'mango' | 'papel' | 'mar'][] = [];
    if (sig && sigDisponible) botones.push(['Siguiente nivel', () => irA('Taller', { mi: sig[0], li: sig[1] }), 'mango']);
    botones.push(['Repetir', () => irA('Taller', { mi, li }), 'papel']);
    botones.push(['Volver al mapa', () => irA('Mapa'), 'mar']);
    botones.forEach(([t, f, col], i) => {
      const bb = new BotonPapel(this, cx + (i - (botones.length - 1) / 2) * 330, cy + 300, t, { ancho: 310, alto: 96, tam: 34, color: col });
      bb.alTocar(f);
      aparecer(this, bb, 2200 + i * 120);
    });

    confeti(this);
    guia().mostrar(true);
    const frase = estrellas === 3 ? '¡Excelente trabajo! Ganaste tres estrellas.'
      : estrellas === 2 ? '¡Muy bien! Si repites el nivel, puedes ganar tres estrellas.'
        : '¡Lo lograste! Practica otra vez para ganar más estrellas.';
    const extra = sig && !sigDisponible ? ` ¡Desbloqueaste ${MISIONES[sig[0]].nombre}!` : '';
    this.time.delayedCall(600, () => guia().decir(frase + extra, { pose: 'feliz' }));
  }
}
