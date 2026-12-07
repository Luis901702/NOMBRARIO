// Mapa de la isla: mar de papel dibujado por código, isla vectorial que se ajusta
// a cualquier pantalla (horizontal o vertical), nubes con sombra y los cuatro lugares.
import Phaser from 'phaser';
import { C, CSS, txt } from '../ui/estilo';
import { BotonPapel, panel, velo, aparecer } from '../ui/componentes';
import { banda, grano, nube, rizos } from '../ui/papel';
import { barra } from '../ui/barra';
import { areaJuego } from '../ui/layout';
import { Audio } from '../core/audio';
import { MISIONES } from '../core/datos';
import { desbloqueado, estrellasDe, jugador, siguienteNivel } from '../core/estado';
import { guia, irA } from '../core/juego';
import { hayImagen } from '../core/recursos';
import { reduceMotion } from '../core/util';
import { alRedimensionar, dims } from '../core/escala';

const ICONO_PROVISIONAL: Record<string, string> = { lugar_correos: 'icono_casa', lugar_biblioteca: 'icono_medalla' };
const ANCHO_DISENO = 1300;   // los lugares se diseñan para una isla de este ancho y se escalan

export class Mapa extends Phaser.Scene {
  private px = 0; private py = 0;
  private capas: { obj: any; x0: number; y0: number; f: number }[] = [];
  constructor() { super({ key: 'Mapa' }); }

  create() {
    if (!jugador()) { irA('Portada'); return; }
    this.capas = [];
    const { W, H } = dims(this);
    const m = Math.min(W, H);
    Audio.tocarMusica('musica_mapa');
    Audio.tocarAmbiente('ambiente_isla');

    /* ---- mar en capas de papel ---- */
    this.add.graphics().fillGradientStyle(0x1a95a1, 0x1a95a1, C.marOsc, C.marOsc, 1).fillRect(0, 0, W, H);
    const tonos = [0x1b9aa5, 0x168d99, 0x12828e, 0x0f7c8a, 0x0d7280, 0x0b6874];
    const n = Math.max(6, Math.round(H / 170));
    for (let i = 0; i < n; i++) {
      const b = banda(this, { y: (H / n) * i + 20, x0: -200, x1: W + 200, yFondo: H + 40, amp: m * 0.012, largo: m * 0.09, color: tonos[i % tonos.length], seed: 60 + i, sombra: 6, armonico: 0.3 });
      if (!reduceMotion()) this.tweens.add({ targets: b, x: i % 2 ? -70 : 70, duration: 5200 + i * 400, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    }
    const rz = rizos(this, 0, 0, W, H, Math.round((W * H) / 90000), 14, 0xffffff, 0.35);
    if (!reduceMotion()) this.tweens.add({ targets: rz, x: 40, duration: 6000, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

    /* ---- isla que se ajusta al área disponible ----
       En vertical la isla se gira 90° para aprovechar la pantalla; los lugares NO se giran. */
    const A = areaJuego(this);
    const { vertical } = dims(this);
    const isla = this.add.container(A.x + A.w / 2, A.y + A.h / 2);
    const tierra = this.add.image(0, 0, 'mapa_isla');
    const tw = vertical ? tierra.height : tierra.width, th = vertical ? tierra.width : tierra.height;
    const s = Math.min((A.w * 0.98) / tw, (A.h * 0.94) / th);
    const sombra = this.add.image(26 * s * 1.6, 38 * s * 1.6, 'mapa_isla').setTint(C.marOsc).setAlpha(0.45).setScale(s * 1.01);
    tierra.setScale(s);
    if (vertical) { tierra.setAngle(90); sombra.setAngle(90); }
    isla.add([sombra, tierra]);
    const iw = tierra.width * s, ih = tierra.height * s;   // tamaño SIN girar
    if (!reduceMotion()) {
      this.tweens.add({ targets: tierra, y: -7, duration: 3200, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      this.tweens.add({ targets: sombra, alpha: 0.36, duration: 3200, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    }
    this.capa(isla, 14);

    const sig = siguienteNivel();
    const k = Math.max(iw, ih) / ANCHO_DISENO;
    MISIONES.forEach((mis, mi) => {
      const lx = (mis.claro[0] - 0.5) * iw, ly = (mis.claro[1] - 0.5) * ih;
      // girar 90° en sentido horario: (x, y) -> (-y, x)
      const [x, y] = vertical ? [-ly, lx] : [lx, ly];
      isla.add(this.lugar(x, y - 30 * k, mi, !!sig && sig[0] === mi, k));
    });

    /* ---- nubes con sombra que cruzan ---- */
    [0, 1, 2].forEach(i => {
      const y = H * (0.18 + i * 0.3), esc = (0.9 - i * 0.12) * m / 1080;
      const nb = nube(this, 0, y, esc, 70 + i);
      const sb = nube(this, 0, y + 140 * esc, esc, 70 + i).setAlpha(0.12).setBlendMode(Phaser.BlendModes.MULTIPLY);
      const dur = 70000 + i * 18000;
      const cruzar = (desde: number) => {
        nb.x = desde; sb.x = desde + 90;
        this.tweens.add({ targets: [nb, sb], x: `+=${W + 900 - desde}`, duration: dur * ((W + 900 - desde) / (W + 900)), onComplete: () => cruzar(-450) });
      };
      if (!reduceMotion()) cruzar(-450 + (W + 900) * (0.15 + i * 0.3)); else nb.x = W * (0.2 + i * 0.3);
      this.children.bringToTop(sb); this.children.bringToTop(nb);
    });
    grano(this, W, H, 0.7);

    barra(this, { mapa: false });

    guia().mostrar(true); guia().pose('normal');
    if (sig) guia().decir(`Toca ${MISIONES[sig[0]].nombre} para seguir tu aventura.`);
    else guia().decir('¡Recorriste toda la isla! Puedes repetir niveles para ganar más estrellas.', { pose: 'feliz' });

    this.input.on('pointermove', (p: Phaser.Input.Pointer) => { this.px = p.x / W - 0.5; this.py = p.y / H - 0.5; });
    alRedimensionar(this, () => this.scene.restart());
  }

  /** Un lugar del mapa, diseñado a escala 1 y escalado con k. */
  private lugar(x: number, y: number, mi: number, nuevo: boolean, k: number) {
    const m = MISIONES[mi];
    const ok = desbloqueado(mi, 0);
    const est = [0, 1, 2].reduce((a, li) => a + estrellasDe(mi, li), 0);
    const c = this.add.container(x, y);
    c.add(this.add.ellipse(6, 80, 230, 54, C.tinta, 0.28));
    let arte: Phaser.GameObjects.Image | Phaser.GameObjects.Container;
    if (hayImagen(m.lugar)) {
      arte = this.add.image(0, 0, m.lugar).setOrigin(0.5, 0.62);
      arte.setScale(240 / Math.max(arte.width, arte.height));
    } else {
      const ic = ICONO_PROVISIONAL[m.lugar];   // provisional mientras llega el arte del lugar
      arte = this.add.container(0, 0, [
        this.add.circle(0, 10, 105, C.arena).setStrokeStyle(6, C.tinta),
        ...(ic && hayImagen(ic) ? [this.add.image(0, 0, ic).setDisplaySize(170, 170)] : []),
      ]);
    }
    if (!ok) { (arte as any).setAlpha?.(0.75); if (arte instanceof Phaser.GameObjects.Image) arte.setTint(0x9a9aa8); }
    c.add(arte);
    const rot = this.add.container(0, 104);
    const t = this.add.text(ok ? 0 : 22, 0, `${m.nombre}   ★ ${est}/9`, txt(28, CSS.blanco)).setOrigin(0.5);
    const rw = t.width + (ok ? 40 : 84);
    rot.add([this.add.graphics().fillStyle(ok ? C.tinta : 0x6f7290, 1).fillRoundedRect(-rw / 2, -25, rw, 50, 14), t]);
    if (!ok && hayImagen('icono_candado')) rot.add(this.add.image(-rw / 2 + 32, 0, 'icono_candado').setDisplaySize(42, 42));
    c.add(rot);
    c.setSize(280, 260).setInteractive({ useHandCursor: true });
    if (nuevo && !reduceMotion()) {
      this.tweens.add({ targets: arte, scale: (arte as any).scale * 1.08, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      if (hayImagen('icono_flecha')) {
        const fl = this.add.image(-200, -10, 'icono_flecha').setDisplaySize(96, 96);
        c.add(fl);
        this.tweens.add({ targets: fl, x: -178, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      }
    }
    c.setScale(k);
    c.on('pointerover', () => this.tweens.add({ targets: c, y: y - 10 * k, duration: 140 }));
    c.on('pointerout', () => this.tweens.add({ targets: c, y, duration: 140 }));
    c.on('pointerup', () => {
      if (!ok) {
        Audio.sfx('sfx_error');
        this.tweens.add({ targets: c, x: { from: x - 10, to: x + 10 }, duration: 60, yoyo: true, repeat: 2, onComplete: () => { c.x = x; } });
        guia().decir(`Primero termina el nivel 1 de ${MISIONES[mi - 1].nombre}.`, { pose: 'piensa' });
        return;
      }
      if (!m.disponible) {
        Audio.sfx('sfx_desbloqueo');
        guia().decir(`¡${m.nombre} ya está abierto! Lo estamos construyendo: llega en la siguiente parte de la muestra.`, { pose: 'feliz' });
        return;
      }
      Audio.sfx('sfx_toque');
      this.modalMision(mi);
    });
    if (!reduceMotion()) { c.setScale(k * 0.4).setAlpha(0); this.tweens.add({ targets: c, scale: k, alpha: 1, duration: 420, delay: 300 + mi * 140, ease: 'Back.Out' }); }
    return c;
  }

  /** Ventana de la misión: se diseña a 1060x820 y se escala para caber en cualquier pantalla. */
  private modalMision(mi: number) {
    const m = MISIONES[mi];
    const A = areaJuego(this);
    const capa = this.add.container(0, 0).setDepth(800);
    capa.add(velo(this));
    const caja = this.add.container(A.x + A.w / 2, A.y + A.h / 2);
    caja.setScale(Math.min(1, A.w / 1100, A.h / 860));
    capa.add(caja);
    caja.add(panel(this, 0, 0, 1060, 820));
    if (hayImagen(m.lugar)) {
      const im = this.add.image(-400, -300, m.lugar);
      im.setScale(150 / Math.max(im.width, im.height));
      caja.add(im);
    }
    caja.add(this.add.text(-300, -330, m.nombre, txt(54)).setOrigin(0, 0.5));
    caja.add(this.add.text(-300, -270, m.fase, txt(28, CSS.mar)).setOrigin(0, 0.5));
    caja.add(this.add.text(0, -175, m.intro, txt(31, CSS.tintaSuave, { align: 'center', wordWrap: { width: 900 } })).setOrigin(0.5));
    m.niveles.forEach((nv, li) => {
      const ok = desbloqueado(mi, li);
      const e = estrellasDe(mi, li);
      const fila = this.add.container(0, -50 + li * 140);
      const g = this.add.graphics();
      g.fillStyle(C.tinta, 0.18).fillRoundedRect(-455, -54, 920, 116, 18);
      g.fillStyle(0xffffff, 1).fillRoundedRect(-460, -60, 920, 116, 18).lineStyle(4, C.tinta, ok ? 1 : 0.4).strokeRoundedRect(-460, -60, 920, 116, 18);
      fila.add(g);
      fila.add(this.add.circle(-395, -2, 38, ok ? C.mar : 0x9a9aa8));
      fila.add(this.add.text(-395, -4, String(li + 1), txt(40, CSS.blanco)).setOrigin(0.5));
      fila.add(this.add.text(-335, -26, nv.t, txt(34)).setOrigin(0, 0.5));
      fila.add(this.add.text(-335, 18, nv.d, txt(23, CSS.tintaSuave, { wordWrap: { width: 600 } })).setOrigin(0, 0.5));
      if (ok) {
        [0, 1, 2].forEach(i => fila.add(this.add.image(310 + i * 52, -2, 'icono_estrella').setDisplaySize(52, 52).setTint(i < e ? 0xffffff : 0x8f8f8f).setAlpha(i < e ? 1 : 0.45)));
      } else if (hayImagen('icono_candado')) fila.add(this.add.image(380, -2, 'icono_candado').setDisplaySize(70, 70));
      fila.setAlpha(ok ? 1 : 0.6);
      if (ok) {
        fila.setSize(920, 116).setInteractive({ useHandCursor: true });
        fila.on('pointerover', () => this.tweens.add({ targets: fila, scale: 1.02, duration: 120 }));
        fila.on('pointerout', () => this.tweens.add({ targets: fila, scale: 1, duration: 120 }));
        fila.on('pointerup', () => { Audio.sfx('sfx_tijeras'); irA('Taller', { mi, li }); });
      }
      caja.add(fila);
      aparecer(this, fila, 120 + li * 90, 0.85);
    });
    caja.add(new BotonPapel(this, 380, 345, 'Cerrar', { ancho: 220, alto: 76, tam: 32, color: 'papel' }).alTocar(() => capa.destroy()));
    guia().decir(m.intro);
  }

  private capa(obj: any, f: number) { this.capas.push({ obj, x0: obj.x, y0: obj.y, f }); }

  update(_t: number, dt: number) {
    if (reduceMotion()) return;
    const k = Math.min(1, dt / 260);
    for (const c of this.capas) {
      if (!c.obj.active) continue;
      c.obj.x += (c.x0 - this.px * c.f * 1.6 - c.obj.x) * k;
      c.obj.y += (c.y0 - this.py * c.f - c.obj.y) * k;
    }
  }
}
