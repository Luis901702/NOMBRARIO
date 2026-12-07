// Elegir jugador o crear uno nuevo con el teclado de papel. Se adapta a horizontal y vertical.
import Phaser from 'phaser';
import { C, CSS, txt } from '../ui/estilo';
import { BotonPapel, avatar, palabra, panel, aparecer } from '../ui/componentes';
import { fondoIsla } from '../ui/escenarios';
import { areaJuego } from '../ui/layout';
import { Audio } from '../core/audio';
import { DB, crearJugador, guardar, totalEstrellas } from '../core/estado';
import { guia, irA, trasVoz } from '../core/juego';
import { Voz } from '../core/voz';
import { capital, dilaLetra, letras } from '../core/util';
import { alRedimensionar, dims } from '../core/escala';

export class Jugador extends Phaser.Scene {
  private modo: 'perfiles' | 'nuevo' = 'nuevo';
  private nombre = '';
  constructor() { super({ key: 'Jugador' }); }
  init(d: { modo?: 'perfiles' | 'nuevo'; nombre?: string }) {
    this.modo = d.modo ?? (Object.keys(DB.players).length ? 'perfiles' : 'nuevo');
    this.nombre = d.nombre ?? '';
  }

  create() {
    Audio.tocarMusica('musica_portada');
    fondoIsla(this, { velo: 0.3 });
    guia().mostrar(true); guia().pose('normal');
    if (this.modo === 'perfiles') this.perfiles(); else this.nuevo();
    // al girar o cambiar de tamaño se vuelve a armar sin perder lo escrito
    alRedimensionar(this, () => this.scene.restart({ modo: this.modo, nombre: this.nombre }));
  }

  private perfiles() {
    const A = areaJuego(this), cx = A.x + A.w / 2;
    const pw = Math.min(1240, A.w), ph = Math.min(900, A.h);
    panel(this, cx, A.y + A.h / 2, pw, ph);
    const top = A.y + A.h / 2 - ph / 2;
    this.add.text(cx, top + 70, '¿Quién va a jugar?', txt(Math.min(60, pw / 14))).setOrigin(0.5);
    const ps = Object.entries(DB.players);
    const cw = 270, ch = 300;
    const porFila = Math.max(1, Math.min(4, Math.floor((pw - 40) / cw)));
    ps.slice(0, 8).forEach(([id, p], i) => {
      const fila = Math.floor(i / porFila), col = i % porFila;
      const n = Math.min(porFila, ps.length - fila * porFila);
      const x = cx + (col - (n - 1) / 2) * cw, y = top + 280 + fila * ch;
      const c = this.add.container(x, y);
      const g = this.add.graphics();
      g.fillStyle(C.tinta, 0.2).fillRoundedRect(-115, -125, 236, 266, 22);
      g.fillStyle(0xffffff, 1).fillRoundedRect(-120, -132, 236, 266, 22).lineStyle(4, C.tinta, 1).strokeRoundedRect(-120, -132, 236, 266, 22);
      c.add([g, avatar(this, -2, -40, p.name, 150)]);
      c.add(this.add.text(-2, 62, p.name, txt(36)).setOrigin(0.5));
      c.add(this.add.text(-2, 104, `★ ${totalEstrellas(p)}`, txt(28, '#C97A0A')).setOrigin(0.5));
      c.setSize(240, 270).setInteractive({ useHandCursor: true });
      c.on('pointerover', () => this.tweens.add({ targets: c, y: y - 8, duration: 120 }));
      c.on('pointerout', () => this.tweens.add({ targets: c, y, duration: 120 }));
      c.on('pointerup', () => {
        Audio.sfx('sfx_correcto');
        DB.current = id; guardar();
        guia().decir(`¡Hola, ${p.name}! Vamos a la isla.`, { pose: 'saluda' });
        trasVoz(this, () => irA('Mapa'), 900, 6000);
      });
      aparecer(this, c, 120 + i * 80);
    });
    new BotonPapel(this, cx, top + ph - 80, 'Soy nueva o nuevo', { ancho: Math.min(460, pw - 60), color: 'mar' }).alTocar(() => this.scene.restart({ modo: 'nuevo' }));
    guia().decir('Toca tu nombre para seguir jugando.');
  }

  private nuevo() {
    const { vertical } = dims(this);
    const A = areaJuego(this), cx = A.x + A.w / 2;
    const pw = Math.min(1260, A.w), ph = Math.min(vertical ? 1300 : 940, A.h);
    panel(this, cx, A.y + A.h / 2, pw, ph);
    const top = A.y + A.h / 2 - ph / 2;
    this.add.text(cx, top + 66, '¿Cómo te llamas?', txt(Math.min(60, pw / 13))).setOrigin(0.5);
    this.add.text(cx, top + 128, 'Escribe tu primer nombre. Si necesitas ayuda, pídesela a una persona adulta.',
      txt(26, CSS.tintaSuave, { align: 'center', wordWrap: { width: pw - 80 } })).setOrigin(0.5);
    const yNombre = top + (vertical ? 270 : 240);
    let vivo: Phaser.GameObjects.Container | null = null;
    const marca = this.add.text(cx, yNombre, '_ _ _', txt(70, CSS.tintaSuave)).setOrigin(0.5).setAlpha(0.4);
    const pinta = (anim = true) => {
      vivo?.destroy(); vivo = null;
      marca.setVisible(!this.nombre);
      if (this.nombre) {
        const n = capital(this.nombre);
        vivo = palabra(this, cx, yNombre, n, Math.min(100, (pw - 80) / n.length), 0);
        const ult = vivo.list[vivo.list.length - 1] as any;
        if (ult && anim) { ult.setScale(0.4); this.tweens.add({ targets: ult, scale: 1, duration: 260, ease: 'Back.Out' }); }
      }
    };
    const agrega = (t: string) => {
      if (this.nombre.length >= 14) return;
      Audio.sfx('sfx_colocar_letra', { volume: 0.7, detune: this.nombre.length * 40 });
      this.nombre += t; pinta(); Voz.decir(dilaLetra(t));
    };
    const borra = () => { if (!this.nombre) return; this.nombre = this.nombre.slice(0, -1); Audio.sfx('sfx_recoger_letra'); pinta(); };
    // teclado: 11 por fila en horizontal, 8 en vertical (teclas grandes para dedos pequeños)
    const teclas = [...'abcdefghijklmnñopqrstuvwxyz', 'á', 'é', 'í', 'ó', 'ú'];
    const porFila = vertical ? 8 : 11, gap = 12;
    const k = Math.min(110, (pw - 60) / porFila - gap);
    const yTec = yNombre + 120 + k / 2;
    teclas.forEach((t, i) => {
      const fila = Math.floor(i / porFila), col = i % porFila;
      const n = Math.min(porFila, teclas.length - fila * porFila);
      const x = cx + (col - (n - 1) / 2) * (k + gap), y = yTec + fila * (k + gap + 6);
      const c = this.add.container(x, y);
      const g = this.add.graphics();
      g.fillStyle(0xcfc9b6, 1).fillRoundedRect(-k / 2, -k / 2 + 6, k, k, 16);
      const cara = this.add.container(0, 0);
      const g2 = this.add.graphics().fillStyle(C.papel, 1).fillRoundedRect(-k / 2, -k / 2, k, k, 16).lineStyle(3, C.tinta, 0.8).strokeRoundedRect(-k / 2, -k / 2, k, k, 16);
      cara.add([g2, this.add.text(0, -3, t, { ...txt(k * 0.55), fontFamily: 'Andika, Fredoka, sans-serif', fontStyle: 'bold' }).setOrigin(0.5)]);
      c.add([g, cara]).setSize(k, k).setInteractive({ useHandCursor: true });
      c.on('pointerdown', () => { cara.y = 5; });
      c.on('pointerout', () => { cara.y = 0; });
      c.on('pointerup', () => { cara.y = 0; agrega(t); });
      aparecer(this, c, i * 14, 0.8);
    });
    const filas = Math.ceil(teclas.length / porFila);
    const yBot = Math.min(top + ph - 70, yTec + filas * (k + gap + 6) + 40);
    const listo = () => {
      const n = capital(this.nombre.trim());
      if (letras(n).length < 2) { Audio.sfx('sfx_error'); guia().decir('Tu nombre necesita al menos dos letras.', { pose: 'piensa' }); return; }
      crearJugador(n);
      Audio.jingle('jingle_mision_nueva');
      guia().decir(`¡Bienvenida o bienvenido a la isla, ${n}!`, { pose: 'feliz' });
      trasVoz(this, () => irA('Historia'), 1200, 8000);
    };
    const bw = Math.min(320, (pw - 80) / 2);
    new BotonPapel(this, cx - bw / 2 - 20, yBot, 'Borrar letra', { ancho: bw, color: 'papel', tam: 36 }).alTocar(borra);
    new BotonPapel(this, cx + bw / 2 + 20, yBot, 'Listo', { ancho: bw, tam: 44 }).alTocar(listo);
    if (Object.keys(DB.players).length) new BotonPapel(this, cx + pw / 2 - 130, top + 40, 'Regresar', { ancho: 200, alto: 64, tam: 26, color: 'papel' }).alTocar(() => this.scene.restart({ modo: 'perfiles' }));

    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Backspace') { e.preventDefault(); borra(); }
      else if (e.key === 'Enter') listo();
      else if (e.key.length === 1 && /[a-zñáéíóúü]/i.test(e.key)) agrega(e.key.toLowerCase());
    });
    pinta(false);
    if (!this.nombre) guia().decir('Escribe tu nombre con las letras. Después toca «Listo».');
  }
}
