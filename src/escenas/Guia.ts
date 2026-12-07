// Escena superpuesta permanente: Tuga y su globo de diálogo.
// Horizontal: Tuga abajo a la izquierda y el globo encima de ella.
// Vertical:   Tuga abajo a la izquierda y el globo a su derecha.
import Phaser from 'phaser';
import { C, CSS, txt } from '../ui/estilo';
import { layoutGuia, type LayoutGuia } from '../ui/layout';
import { Voz } from '../core/voz';
import { Audio } from '../core/audio';
import { hayImagen } from '../core/recursos';
import { reduceMotion } from '../core/util';
import { alRedimensionar } from '../core/escala';

export type Pose = 'normal' | 'saluda' | 'feliz' | 'piensa';
const POSE_TEX: Record<Pose, string> = { normal: 'tuga_vista_01', saluda: 'tuga_saluda', feliz: 'tuga_vista_02', piensa: 'tuga_vista_03' };

export class Guia extends Phaser.Scene {
  private tuga!: Phaser.GameObjects.Container;
  private cuerpo!: Phaser.GameObjects.Image;
  private sombra!: Phaser.GameObjects.Ellipse;
  private globo!: Phaser.GameObjects.Container;
  private fondoGlobo!: Phaser.GameObjects.Graphics;
  private texto!: Phaser.GameObjects.Text;
  private btnRepite!: Phaser.GameObjects.Container;
  private ultimo = '';
  private visible = false;
  private habla?: Phaser.Tweens.Tween;
  private respira?: Phaser.Tweens.Tween;
  private L!: LayoutGuia;

  constructor() { super({ key: 'Guia' }); }

  create() {
    this.L = layoutGuia(this);
    this.sombra = this.add.ellipse(0, 0, 210, 40, C.tinta, 0.25);
    this.cuerpo = this.add.image(0, 0, POSE_TEX.normal).setOrigin(0.5, 1);
    this.tuga = this.add.container(0, 0, [this.cuerpo]);
    this.cuerpo.setInteractive({ useHandCursor: true });
    this.cuerpo.on('pointerup', () => { Audio.sfx('sfx_toque'); this.saltito(); if (this.ultimo) Voz.decir(this.ultimo); });

    this.fondoGlobo = this.add.graphics();
    this.texto = this.add.text(0, 0, '', txt(32, CSS.tinta, { lineSpacing: 6 }));
    const ic = hayImagen('icono_bocina') ? this.add.image(0, 0, 'icono_bocina').setDisplaySize(68, 68) : this.add.circle(0, 0, 34, C.papel);
    this.btnRepite = this.add.container(0, 0, [ic]).setSize(68, 68).setInteractive({ useHandCursor: true });
    this.btnRepite.on('pointerup', () => { Audio.sfx('sfx_toque'); if (this.ultimo) Voz.decir(this.ultimo); });
    this.globo = this.add.container(0, 0, [this.fondoGlobo, this.texto, this.btnRepite]).setVisible(false);

    Voz.alCambiar(h => { Audio.setDuck(h); this.animarHabla(h); });
    this.tuga.setVisible(false); this.sombra.setVisible(false);
    this.acomodar();
    alRedimensionar(this, () => { this.L = layoutGuia(this); this.acomodar(); if (this.globo.visible) this.pintarGlobo(); });
  }

  /** Coloca a Tuga según el tamaño actual de pantalla. */
  private acomodar() {
    const L = this.L;
    this.escalarCuerpo();
    this.tuga.setPosition(this.visible ? L.tugaX : -260, L.tugaY);
    this.sombra.setPosition(L.tugaX, L.tugaY + 4).setSize(L.tugaAlto * 0.62, L.tugaAlto * 0.12);
    this.respira?.stop();
    if (!reduceMotion()) this.respira = this.tweens.add({ targets: this.cuerpo, scaleY: this.cuerpo.scaleY * 1.025, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  }

  private escalarCuerpo() { this.cuerpo.setScale(this.L.tugaAlto / this.cuerpo.height); }

  mostrar(si: boolean) {
    if (si === this.visible) return;
    this.visible = si;
    this.tweens.killTweensOf(this.tuga);
    if (si) {
      this.tuga.setVisible(true); this.sombra.setVisible(true);
      this.tuga.x = -260;
      this.tweens.add({ targets: this.tuga, x: this.L.tugaX, duration: 600, ease: 'Back.Out' });
    } else {
      this.callar();
      this.tweens.add({ targets: this.tuga, x: -260, duration: 350, ease: 'Sine.In', onComplete: () => { this.tuga.setVisible(false); this.sombra.setVisible(false); } });
    }
  }

  pose(p: Pose) {
    const k = POSE_TEX[p];
    if (!this.textures.exists(k)) return;
    this.cuerpo.setTexture(k);
    this.acomodar();
    this.cuerpo.angle = 0;
    if (p === 'feliz') this.saltito(true);
    if (p === 'piensa' && !reduceMotion()) this.tweens.add({ targets: this.cuerpo, angle: -6, duration: 260, yoyo: true, hold: 900 });
  }

  saltito(grande = false) {
    if (reduceMotion()) return;
    const h = this.L.tugaAlto;
    this.tweens.add({ targets: this.cuerpo, y: grande ? -h * 0.2 : -h * 0.09, duration: grande ? 260 : 180, yoyo: true, ease: 'Quad.Out', repeat: grande ? 1 : 0 });
  }

  /** Muestra el globo y lo lee en voz alta */
  decir(texto: string, o: { voz?: boolean; cola?: boolean; pose?: Pose } = {}) {
    if (!texto) { this.callar(); return; }
    this.mostrar(true);
    this.ultimo = texto;
    if (o.pose) this.pose(o.pose);
    this.pintarGlobo();
    this.globo.setVisible(true);
    if (!reduceMotion()) {
      this.globo.setAlpha(0).setY(14);
      this.tweens.add({ targets: this.globo, alpha: 1, y: 0, duration: 220, ease: 'Back.Out' });
    }
    if (o.voz !== false) Voz.decir(texto, { cola: o.cola });
  }

  private pintarGlobo() {
    const L = this.L;
    const tam = L.vertical ? 34 : 32;
    this.texto.setStyle(txt(tam, CSS.tinta, { lineSpacing: 6, wordWrap: { width: L.globoAncho - 120, useAdvancedWrap: true } }));
    this.texto.setText(this.ultimo);
    const tw = Math.min(L.globoAncho, this.texto.width + 120);
    const th = Math.max(104, this.texto.height + 44);
    const x0 = L.globoX, y0 = L.globoBase - th;
    const g = this.fondoGlobo.clear();
    g.fillStyle(C.tinta, 0.18).fillRoundedRect(x0 + 6, y0 + 10, tw, th, 28);
    g.fillStyle(0xffffff, 1).fillRoundedRect(x0, y0, tw, th, 28);
    g.lineStyle(5, C.tinta, 1).strokeRoundedRect(x0, y0, tw, th, 28);
    g.fillStyle(0xffffff, 1);
    if (!L.vertical) {
      // colita hacia abajo, a la cabeza de Tuga
      const cx = L.colaX;
      g.fillTriangle(cx - 30, y0 + th - 3, cx + 26, y0 + th - 3, cx + 4, y0 + th + 40);
      g.lineStyle(5, C.tinta, 1).lineBetween(cx - 30, y0 + th - 1, cx + 4, y0 + th + 40).lineBetween(cx + 4, y0 + th + 40, cx + 26, y0 + th - 1);
    } else {
      // colita hacia la izquierda, a Tuga
      const cy = y0 + th * 0.62;
      g.fillTriangle(x0 + 3, cy - 24, x0 + 3, cy + 20, x0 - 34, cy + 6);
      g.lineStyle(5, C.tinta, 1).lineBetween(x0 + 1, cy - 24, x0 - 34, cy + 6).lineBetween(x0 - 34, cy + 6, x0 + 1, cy + 20);
    }
    this.texto.setPosition(x0 + 26, y0 + 22);
    this.btnRepite.setPosition(x0 + tw - 50, y0 + th - 46);
  }

  callar() { this.globo?.setVisible(false); }

  private animarHabla(h: boolean) {
    if (!this.cuerpo) return;
    this.habla?.stop(); this.habla = undefined;
    this.cuerpo.y = 0;
    if (h && this.visible && !reduceMotion()) {
      this.habla = this.tweens.add({ targets: this.cuerpo, y: -this.L.tugaAlto * 0.02, duration: 170, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    }
  }
}
