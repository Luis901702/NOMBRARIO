// Mapa de la isla: mar vivo, isla flotando con sombra, nubes que proyectan sombra, lugares.
import Phaser from 'phaser';
import { C, CSS, H, W, txt } from '../ui/estilo';
import { BotonPapel, panel, velo, aparecer } from '../ui/componentes';
import { barra } from '../ui/barra';
import { Audio } from '../core/audio';
import { MISIONES } from '../core/datos';
import { desbloqueado, estrellasDe, jugador, siguienteNivel } from '../core/estado';
import { guia, irA } from '../core/juego';
import { hayImagen } from '../core/recursos';
import { reduceMotion } from '../core/util';

const ISLA_X = 1150, ISLA_Y = 590, ISLA_ANCHO = 1300;
const ICONO_PROVISIONAL: Record<string, string> = { lugar_correos: 'icono_casa', lugar_biblioteca: 'icono_medalla' };

export class Mapa extends Phaser.Scene {
  private px = 0; private py = 0;
  private capas: { obj: any; x0: number; y0: number; f: number }[] = [];
  constructor() { super({ key: 'Mapa' }); }

  create() {
    if (!jugador()) { irA('Portada'); return; }
    this.capas = [];
    Audio.tocarMusica('musica_mapa');
    Audio.tocarAmbiente('ambiente_isla');

    // Mar: dos capas que derivan en sentidos opuestos = agua viva
    const mar = this.add.image(W / 2, H / 2, 'mapa_mar').setScale(0.95);
    const mar2 = this.add.image(W / 2, H / 2, 'mapa_mar').setScale(0.95).setFlipX(true).setAlpha(0.22).setBlendMode(Phaser.BlendModes.SCREEN);
    if (!reduceMotion()) {
      this.tweens.add({ targets: mar, x: W / 2 + 40, y: H / 2 + 12, duration: 9000, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      this.tweens.add({ targets: mar2, x: W / 2 - 50, y: H / 2 - 16, duration: 7000, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    }
    this.capa(mar, 6); this.capa(mar2, 8);

    // Isla con sombra proyectada sobre el agua
    const isla = this.add.container(ISLA_X, ISLA_Y);
    const sombra = this.add.image(26, 38, 'mapa_isla').setTint(C.marOsc).setAlpha(0.45);
    const tierra = this.add.image(0, 0, 'mapa_isla');
    const s = ISLA_ANCHO / tierra.width;
    sombra.setScale(s * 1.01); tierra.setScale(s);
    isla.add([sombra, tierra]);
    const ih = tierra.height * s;
    if (!reduceMotion()) {
      this.tweens.add({ targets: tierra, y: -7, duration: 3200, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      this.tweens.add({ targets: sombra, scale: s * 1.0, alpha: 0.38, duration: 3200, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    }
    this.capa(isla, 14);

    // Lugares sobre los claros
    const sig = siguienteNivel();
    MISIONES.forEach((m, mi) => {
      const x = (m.claro[0] - 0.5) * ISLA_ANCHO, y = (m.claro[1] - 0.5) * ih - 30;
      isla.add(this.lugar(x, y, mi, !!sig && sig[0] === mi));
    });

    // Nubes que pasan con su sombra
    ['nube_01', 'nube_02', 'nube_03'].forEach((k, i) => {
      if (!hayImagen(k)) return;
      const y = 180 + i * 300, esc = 0.7 - i * 0.08;
      const sombraN = this.add.image(0, y + 150, k).setScale(esc).setTint(C.tinta).setAlpha(0.14);
      const nube = this.add.image(0, y, k).setScale(esc).setAlpha(0.95);
      const dur = 70000 + i * 18000;
      const cruzar = (desde: number) => {
        nube.x = desde; sombraN.x = desde + 90;
        this.tweens.add({ targets: [nube, sombraN], x: `+=${W + 900 - desde}`, duration: dur * ((W + 900 - desde) / (W + 900)), onComplete: () => cruzar(-450) });
      };
      cruzar(-450 + ((i * 0.37) % 1) * (W + 900) * (0.3 + i * 0.25));
      this.capa(nube, 26); this.capa(sombraN, 16);
    });

    // Primer plano: vegetación en las esquinas
    if (hayImagen('planta_01')) this.capa(this.add.image(W + 40, H + 60, 'planta_01').setOrigin(1, 1).setScale(0.9), 40);
    if (hayImagen('palmera_02')) this.capa(this.add.image(W - 40, 120, 'palmera_02').setOrigin(0.5, 0.15).setScale(0.55).setAngle(-12), 34);

    barra(this, { mapa: false });

    guia().mostrar(true); guia().pose('normal');
    if (sig) guia().decir(`Toca ${MISIONES[sig[0]].nombre} para seguir tu aventura.`);
    else guia().decir('¡Recorriste toda la isla! Puedes repetir niveles para ganar más estrellas.', { pose: 'feliz' });

    this.input.on('pointermove', (p: Phaser.Input.Pointer) => { this.px = p.x / W - 0.5; this.py = p.y / H - 0.5; });
  }

  private lugar(x: number, y: number, mi: number, nuevo: boolean) {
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
      // provisional mientras llega el arte del lugar
      const k = ICONO_PROVISIONAL[m.lugar];
      arte = this.add.container(0, 0, [
        this.add.circle(0, 10, 105, C.arena).setStrokeStyle(6, C.tinta),
        ...(k && hayImagen(k) ? [this.add.image(0, 0, k).setDisplaySize(170, 170)] : []),
      ]);
    }
    if (!ok) { (arte as any).setAlpha?.(0.75); if (arte instanceof Phaser.GameObjects.Image) arte.setTint(0x9a9aa8); }
    c.add(arte);
    // rótulo compacto: nombre + estrellas en una sola placa
    const rot = this.add.container(0, 104);
    const t = this.add.text(ok ? 0 : 22, 0, `${m.nombre}   ★ ${est}/9`, txt(28, CSS.blanco)).setOrigin(0.5);
    const rw = t.width + (ok ? 40 : 84);
    const g = this.add.graphics().fillStyle(ok ? C.tinta : 0x6f7290, 1).fillRoundedRect(-rw / 2, -25, rw, 50, 14);
    rot.add([g, t]);
    if (!ok && hayImagen('icono_candado')) rot.add(this.add.image(-rw / 2 + 32, 0, 'icono_candado').setDisplaySize(42, 42));
    c.add(rot);
    c.setSize(280, 260).setInteractive({ useHandCursor: true });
    if (nuevo && !reduceMotion()) {
      this.tweens.add({ targets: arte, scale: (arte as any).scale * 1.08, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      if (hayImagen('icono_flecha')) {
        // flecha a un lado (arriba chocaría con el lugar vecino)
        const fl = this.add.image(-200, -10, 'icono_flecha').setDisplaySize(96, 96);
        c.add(fl);
        this.tweens.add({ targets: fl, x: -178, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      }
    }
    c.on('pointerover', () => this.tweens.add({ targets: c, y: y - 10, duration: 140 }));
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
    aparecer(this, c, 300 + mi * 140, 0.4);
    return c;
  }

  private modalMision(mi: number) {
    const m = MISIONES[mi];
    const capa = this.add.container(0, 0).setDepth(800);
    capa.add(velo(this));
    const cx = 1240, cy = H / 2 + 20;
    capa.add(panel(this, cx, cy, 1060, 820));
    if (hayImagen(m.lugar)) {
      const im = this.add.image(cx - 400, cy - 300, m.lugar);
      im.setScale(150 / Math.max(im.width, im.height));
      capa.add(im);
    }
    capa.add(this.add.text(cx - 300, cy - 330, m.nombre, txt(54)).setOrigin(0, 0.5));
    capa.add(this.add.text(cx - 300, cy - 270, m.fase, txt(28, CSS.mar)).setOrigin(0, 0.5));
    capa.add(this.add.text(cx, cy - 175, m.intro, txt(31, CSS.tintaSuave, { align: 'center', wordWrap: { width: 900 } })).setOrigin(0.5));
    m.niveles.forEach((n, li) => {
      const ok = desbloqueado(mi, li);
      const e = estrellasDe(mi, li);
      const y = cy - 50 + li * 140;
      const fila = this.add.container(cx, y);
      const g = this.add.graphics();
      g.fillStyle(C.tinta, 0.18).fillRoundedRect(-455, -54, 920, 116, 18);
      g.fillStyle(0xffffff, 1).fillRoundedRect(-460, -60, 920, 116, 18).lineStyle(4, C.tinta, ok ? 1 : 0.4).strokeRoundedRect(-460, -60, 920, 116, 18);
      fila.add(g);
      fila.add(this.add.circle(-395, -2, 38, ok ? C.mar : 0x9a9aa8));
      fila.add(this.add.text(-395, -4, String(li + 1), txt(40, CSS.blanco)).setOrigin(0.5));
      fila.add(this.add.text(-335, -26, n.t, txt(34)).setOrigin(0, 0.5));
      fila.add(this.add.text(-335, 18, n.d, txt(23, CSS.tintaSuave, { wordWrap: { width: 600 } })).setOrigin(0, 0.5));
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
      capa.add(fila);
      aparecer(this, fila, 120 + li * 90, 0.85);
    });
    capa.add(new BotonPapel(this, cx + 380, cy + 345, 'Cerrar', { ancho: 220, alto: 76, tam: 32, color: 'papel' }).alTocar(() => capa.destroy()));
    guia().decir(m.intro);
  }

  private capa(obj: any, f: number) { this.capas.push({ obj, x0: obj.x, y0: obj.y, f }); }

  update(_t: number, dt: number) {
    if (reduceMotion()) return;
    const k = Math.min(1, dt / 260);
    for (const c of this.capas) {
      if (!c.obj.active) continue;
      // sólo desplazamos contenedores sin tween de posición propio
      if (c.obj.type === 'Container' || c.f >= 34) {
        c.obj.x += (c.x0 - this.px * c.f * 1.6 - c.obj.x) * k;
        c.obj.y += (c.y0 - this.py * c.f - c.obj.y) * k;
      }
    }
  }
}
