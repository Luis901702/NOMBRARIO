// Elegir jugador o crear uno nuevo con el teclado de papel.
import Phaser from 'phaser';
import { C, CSS, H, W, txt } from '../ui/estilo';
import { BotonPapel, avatar, palabra, panel, aparecer } from '../ui/componentes';
import { Audio } from '../core/audio';
import { DB, crearJugador, guardar, totalEstrellas } from '../core/estado';
import { guia, irA, trasVoz } from '../core/juego';
import { Voz } from '../core/voz';
import { capital, dilaLetra, letras } from '../core/util';

const CX = 1240;

export class Jugador extends Phaser.Scene {
  private modo: 'perfiles' | 'nuevo' = 'nuevo';
  constructor() { super({ key: 'Jugador' }); }
  init(d: { modo?: 'perfiles' | 'nuevo' }) {
    this.modo = d.modo ?? (Object.keys(DB.players).length ? 'perfiles' : 'nuevo');
  }

  create() {
    Audio.tocarMusica('musica_portada');
    const fondo = this.add.image(W / 2, H / 2, 'portada_fondo').setScale(1.04);
    this.add.rectangle(W / 2, H / 2, W, H, C.marOsc, 0.35);
    this.tweens.add({ targets: fondo, scale: 1.08, duration: 20000, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    guia().mostrar(true); guia().pose('normal');
    if (this.modo === 'perfiles') this.perfiles(); else this.nuevo();
  }

  private perfiles() {
    const ps = Object.entries(DB.players);
    panel(this, CX, H / 2, 1240, 900);
    this.add.text(CX, 170, '¿Quién va a jugar?', txt(60)).setOrigin(0.5);
    const porFila = 4, cw = 270, ch = 300;
    ps.slice(0, 8).forEach(([id, p], i) => {
      const fila = Math.floor(i / porFila), col = i % porFila;
      const n = Math.min(porFila, ps.length - fila * porFila);
      const x = CX + (col - (n - 1) / 2) * cw, y = 380 + fila * ch;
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
    new BotonPapel(this, CX, 900, 'Soy nueva o nuevo', { ancho: 460, color: 'mar' }).alTocar(() => this.scene.restart({ modo: 'nuevo' }));
    guia().decir('Toca tu nombre para seguir jugando.');
  }

  private nuevo() {
    let nombre = '';
    panel(this, CX, H / 2 + 10, 1260, 940);
    this.add.text(CX, 150, '¿Cómo te llamas?', txt(60)).setOrigin(0.5);
    this.add.text(CX, 215, 'Escribe tu primer nombre. Si necesitas ayuda, pídesela a una persona adulta.', txt(26, CSS.tintaSuave)).setOrigin(0.5);
    let vivo: Phaser.GameObjects.Container | null = null;
    const marca = this.add.text(CX, 320, '_ _ _', txt(70, CSS.tintaSuave)).setOrigin(0.5).setAlpha(0.4);
    const pinta = () => {
      vivo?.destroy(); vivo = null;
      marca.setVisible(!nombre);
      if (nombre) {
        const n = capital(nombre);
        const tam = Math.min(100, 1100 / n.length);
        vivo = palabra(this, CX, 320, n, tam, 0);
        const ult = vivo.list[vivo.list.length - 1] as any;
        if (ult) { ult.setScale(0.4); this.tweens.add({ targets: ult, scale: 1, duration: 260, ease: 'Back.Out' }); }
      }
    };
    const agrega = (t: string) => {
      if (nombre.length >= 14) return;
      Audio.sfx('sfx_colocar_letra', { volume: 0.7, detune: nombre.length * 40 });
      nombre += t; pinta(); Voz.decir(dilaLetra(t));
    };
    const borra = () => { if (!nombre) return; nombre = nombre.slice(0, -1); Audio.sfx('sfx_recoger_letra'); pinta(); };
    const teclas = [...'abcdefghijklmnñopqrstuvwxyz', 'á', 'é', 'í', 'ó', 'ú'];
    const porFila = 11, k = 92, gap = 12;
    teclas.forEach((t, i) => {
      const fila = Math.floor(i / porFila), col = i % porFila;
      const n = Math.min(porFila, teclas.length - fila * porFila);
      const x = CX + (col - (n - 1) / 2) * (k + gap), y = 480 + fila * (k + gap + 6);
      const c = this.add.container(x, y);
      const g = this.add.graphics();
      g.fillStyle(0xcfc9b6, 1).fillRoundedRect(-k / 2, -k / 2 + 6, k, k, 16);
      const cara = this.add.container(0, 0);
      const g2 = this.add.graphics().fillStyle(C.papel, 1).fillRoundedRect(-k / 2, -k / 2, k, k, 16).lineStyle(3, C.tinta, 0.8).strokeRoundedRect(-k / 2, -k / 2, k, k, 16);
      cara.add([g2, this.add.text(0, -3, t, txt(50)).setOrigin(0.5)]);
      c.add([g, cara]).setSize(k, k).setInteractive({ useHandCursor: true });
      c.on('pointerdown', () => { cara.y = 5; });
      c.on('pointerout', () => { cara.y = 0; });
      c.on('pointerup', () => { cara.y = 0; agrega(t); });
      aparecer(this, c, i * 14, 0.8);
    });
    const listo = () => {
      const n = capital(nombre.trim());
      if (letras(n).length < 2) { Audio.sfx('sfx_error'); guia().decir('Tu nombre necesita al menos dos letras.', { pose: 'piensa' }); return; }
      crearJugador(n);
      Audio.jingle('jingle_mision_nueva');
      guia().decir(`¡Bienvenida o bienvenido a la isla, ${n}!`, { pose: 'feliz' });
      trasVoz(this, () => irA('Historia'), 1200, 8000);
    };
    new BotonPapel(this, CX - 190, 860, 'Borrar letra', { ancho: 320, color: 'papel', tam: 36 }).alTocar(borra);
    new BotonPapel(this, CX + 190, 860, 'Listo', { ancho: 320, tam: 44 }).alTocar(listo);
    if (Object.keys(DB.players).length) new BotonPapel(this, CX + 480, 150, 'Regresar', { ancho: 200, alto: 64, tam: 26, color: 'papel' }).alTocar(() => this.scene.restart({ modo: 'perfiles' }));

    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Backspace') { e.preventDefault(); borra(); }
      else if (e.key === 'Enter') listo();
      else if (e.key.length === 1 && /[a-zñáéíóúü]/i.test(e.key)) agrega(e.key.toLowerCase());
    });
    guia().decir('Escribe tu nombre con las letras. Después toca «Listo».');
  }
}
