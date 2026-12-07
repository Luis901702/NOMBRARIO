// Fin de nivel: estrellas, conchas, insignias y celebración. Diseño horizontal 1080x860 o vertical 720x1240, escalado al área.
import Phaser from 'phaser';
import { CSS, txt } from '../ui/estilo';
import { BotonPapel, confeti, panel, aparecer } from '../ui/componentes';
import { fondoIsla } from '../ui/escenarios';
import { barra } from '../ui/barra';
import { areaJuego } from '../ui/layout';
import { Audio } from '../core/audio';
import { MISIONES } from '../core/datos';
import { aplicarResultado, type ResultadoNivel } from '../core/estado';
import { guia, irA } from '../core/juego';
import { hayImagen } from '../core/recursos';
import { alRedimensionar } from '../core/escala';

interface Datos { mi: number; li: number; estrellas: number; aprendizaje: string; r?: ResultadoNivel }

export class Resultado extends Phaser.Scene {
  private d!: Datos;
  constructor() { super({ key: 'Resultado' }); }
  init(d: Datos) { this.d = d; }

  create() {
    const { mi, li, estrellas, aprendizaje } = this.d;
    const primeraVez = !this.d.r;
    // el resultado se aplica UNA vez (al girar la pantalla la escena se rearma sin volver a sumar)
    const r = this.d.r ??= aplicarResultado(mi, li, estrellas);
    if (primeraVez) {
      Audio.tocarMusica(null, 400);
      Audio.tocarAmbiente('ambiente_isla');
      Audio.jingle('jingle_nivel_completo');
      this.time.delayedCall(6500, () => this.sys.isActive() && Audio.tocarMusica('musica_mapa', 2000));
    }
    fondoIsla(this, { velo: 0.25, picado: true });
    const b = barra(this);

    const A = areaJuego(this);
    // dos diseños: horizontal 1080x860 y vertical 720x1240 (botones apilados), ambos escalados al área
    const v = A.h > A.w * 1.15;
    const PW = v ? 720 : 1080, PH = v ? 1240 : 860;
    const caja = this.add.container(A.x + A.w / 2, A.y + A.h / 2);
    caja.setScale(Math.min(1.15, (A.w - 20) / PW, (A.h - 20) / PH));
    caja.add(panel(this, 0, 0, PW, PH));
    const yT = v ? -PH / 2 + 90 : -330;
    caja.add(this.add.text(0, yT, '¡Nivel terminado!', txt(v ? 60 : 66)).setOrigin(0.5));
    caja.add(this.add.text(0, yT + 62, `${MISIONES[mi].nombre} · Nivel ${li + 1}`, txt(30, CSS.mar)).setOrigin(0.5));
    if (primeraVez) aparecer(this, caja, 0, 0.85);

    [0, 1, 2].forEach(i => {
      const on = i < estrellas;
      const s = this.add.image((i - 1) * (v ? 180 : 190), (v ? -300 : -130) - (i === 1 ? 26 : 0), 'icono_estrella').setDisplaySize(170, 170);
      if (!on) s.setTint(0x8f8f8f).setAlpha(0.4);
      caja.add(s);
      if (!primeraVez) return;
      const esc = s.scale; s.setScale(0);
      this.tweens.add({
        targets: s, scale: esc, angle: { from: -120, to: 0 }, duration: 520, delay: 700 + i * 380, ease: 'Back.Out',
        onStart: () => { if (on) { Audio.sfx('sfx_estrella', { detune: i * 300 }); const m = s.getWorldTransformMatrix(); confeti(this, m.tx, m.ty, 18, false); } },
      });
    });

    const yC = v ? -110 : 30;
    if (hayImagen('concha')) caja.add(this.add.image(-150, yC, 'concha').setDisplaySize(80, 80));
    const cuenta = this.add.text(-100, yC, primeraVez ? '+0' : `+${r.ganadas} conchas`, txt(48, '#C97A0A')).setOrigin(0, 0.5);
    caja.add(cuenta);
    if (primeraVez) {
      const obj = { v: 0 };
      this.tweens.add({ targets: obj, v: r.ganadas, duration: 900, delay: 1900, onUpdate: () => cuenta.setText(`+${Math.round(obj.v)} conchas`), onComplete: () => b.actualizar() });
    }
    caja.add(this.add.text(0, v ? 0 : 130, `Aprendiste ${aprendizaje}`, txt(32, CSS.tinta, { align: 'center', wordWrap: { width: v ? 600 : 900 } })).setOrigin(0.5));

    r.nuevas.forEach((n, i) => {
      const c = v ? this.add.container((i - (r.nuevas.length - 1) / 2) * 240, 150) : this.add.container(380, -150 + i * 150);
      if (hayImagen('icono_medalla')) c.add(this.add.image(0, 0, 'icono_medalla').setDisplaySize(120, 120));
      c.add(this.add.text(0, 78, '¡Nueva insignia!', txt(22, '#E5487A')).setOrigin(0.5));
      c.add(this.add.text(0, 104, n.nombre, txt(20, CSS.tinta, { align: 'center', wordWrap: { width: 230 } })).setOrigin(0.5, 0));
      caja.add(c);
      if (primeraVez) { c.setScale(0); this.tweens.add({ targets: c, scale: 1, duration: 500, delay: 2600 + i * 300, ease: 'Back.Out', onStart: () => Audio.jingle('jingle_insignia') }); }
    });

    const sig = r.siguiente;
    const sigDisponible = sig && MISIONES[sig[0]].disponible;
    const botones: [string, () => void, 'mango' | 'papel' | 'mar'][] = [];
    if (sig && sigDisponible) botones.push(['Siguiente nivel', () => irA('Taller', { mi: sig[0], li: sig[1] }), 'mango']);
    botones.push(['Repetir', () => irA('Taller', { mi, li }), 'papel']);
    botones.push(['Volver al mapa', () => irA('Mapa'), 'mar']);
    botones.forEach(([t, f, col], i) => {
      const bb = v
        ? new BotonPapel(this, 0, PH / 2 - 90 - (botones.length - 1 - i) * 118, t, { ancho: 520, alto: 100, tam: 38, color: col })
        : new BotonPapel(this, (i - (botones.length - 1) / 2) * 330, 310, t, { ancho: 310, alto: 96, tam: 34, color: col });
      bb.alTocar(f);
      caja.add(bb);
      if (primeraVez) aparecer(this, bb, 2200 + i * 120);
    });

    if (primeraVez) {
      confeti(this);
      guia().mostrar(true);
      const frase = estrellas === 3 ? '¡Excelente trabajo! Ganaste tres estrellas.'
        : estrellas === 2 ? '¡Muy bien! Si repites el nivel, puedes ganar tres estrellas.'
          : '¡Lo lograste! Practica otra vez para ganar más estrellas.';
      const extra = sig && !sigDisponible ? ` ¡Desbloqueaste ${MISIONES[sig[0]].nombre}!` : '';
      this.time.delayedCall(600, () => guia().decir(frase + extra, { pose: 'feliz' }));
    }
    alRedimensionar(this, () => this.scene.restart(this.d));
  }
}
