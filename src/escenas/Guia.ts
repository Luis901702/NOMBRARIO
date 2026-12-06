// Escena superpuesta permanente: Tuga y su globo de diálogo.
// Tuga vive en la esquina inferior izquierda; el globo crece hacia arriba.
// Por eso todas las pantallas dejan libre la franja izquierda (x < 580).
import Phaser from 'phaser';
import { C, CSS, H, txt } from '../ui/estilo';
import { Voz } from '../core/voz';
import { Audio } from '../core/audio';
import { hayImagen } from '../core/recursos';
import { reduceMotion } from '../core/util';

export type Pose = 'normal' | 'saluda' | 'feliz' | 'piensa';
const POSE_TEX: Record<Pose, string> = { normal: 'tuga_vista_01', saluda: 'tuga_saluda', feliz: 'tuga_vista_02', piensa: 'tuga_vista_03' };

const TUGA_X = 200, TUGA_Y = H - 24, TUGA_ALTO = 330;
const GLOBO_X = 36, GLOBO_ANCHO = 520, GLOBO_BASE = H - TUGA_ALTO - 40;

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

  constructor() { super({ key: 'Guia' }); }

  create() {
    this.sombra = this.add.ellipse(TUGA_X, TUGA_Y + 4, 210, 40, C.tinta, 0.25);
    this.cuerpo = this.add.image(0, 0, POSE_TEX.normal).setOrigin(0.5, 1);
    this.escalarCuerpo();
    this.tuga = this.add.container(TUGA_X, TUGA_Y, [this.cuerpo]);
    this.cuerpo.setInteractive({ useHandCursor: true, pixelPerfect: false });
    this.cuerpo.on('pointerup', () => { Audio.sfx('sfx_toque'); this.saltito(); if (this.ultimo) Voz.decir(this.ultimo); });
    if (!reduceMotion()) {
      this.tweens.add({ targets: this.cuerpo, scaleY: this.cuerpo.scaleY * 1.025, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    }

    this.fondoGlobo = this.add.graphics();
    this.texto = this.add.text(0, 0, '', txt(32, CSS.tinta, { wordWrap: { width: GLOBO_ANCHO - 120, useAdvancedWrap: true }, lineSpacing: 6 }));
    const ic = hayImagen('icono_bocina') ? this.add.image(0, 0, 'icono_bocina').setDisplaySize(68, 68) : this.add.circle(0, 0, 34, C.papel);
    this.btnRepite = this.add.container(0, 0, [ic]).setSize(68, 68).setInteractive({ useHandCursor: true });
    this.btnRepite.on('pointerup', () => { Audio.sfx('sfx_toque'); if (this.ultimo) Voz.decir(this.ultimo); });
    this.globo = this.add.container(0, 0, [this.fondoGlobo, this.texto, this.btnRepite]).setVisible(false);

    Voz.alCambiar(h => { Audio.setDuck(h); this.animarHabla(h); });
    this.tuga.setVisible(false); this.sombra.setVisible(false);
  }

  private escalarCuerpo() {
    const s = TUGA_ALTO / this.cuerpo.height;
    this.cuerpo.setScale(s);
  }

  mostrar(si: boolean) {
    if (si === this.visible) return;
    this.visible = si;
    this.tweens.killTweensOf(this.tuga);
    if (si) {
      this.tuga.setVisible(true); this.sombra.setVisible(true);
      this.tuga.x = -200;
      this.tweens.add({ targets: this.tuga, x: TUGA_X, duration: 600, ease: 'Back.Out' });
    } else {
      this.callar();
      this.tweens.add({ targets: this.tuga, x: -220, duration: 350, ease: 'Sine.In', onComplete: () => { this.tuga.setVisible(false); this.sombra.setVisible(false); } });
    }
  }

  pose(p: Pose) {
    const k = POSE_TEX[p];
    if (!this.textures.exists(k)) return;
    this.cuerpo.setTexture(k); this.escalarCuerpo();
    this.cuerpo.angle = 0;
    if (p === 'feliz') this.saltito(true);
    if (p === 'piensa' && !reduceMotion()) this.tweens.add({ targets: this.cuerpo, angle: -6, duration: 260, yoyo: true, hold: 900 });
  }

  saltito(grande = false) {
    if (reduceMotion()) return;
    this.tweens.add({ targets: this.cuerpo, y: grande ? -70 : -30, duration: grande ? 260 : 180, yoyo: true, ease: 'Quad.Out', repeat: grande ? 1 : 0 });
  }

  /** Muestra el globo y lo lee en voz alta */
  decir(texto: string, o: { voz?: boolean; cola?: boolean; pose?: Pose } = {}) {
    if (!texto) { this.callar(); return; }
    this.mostrar(true);
    this.ultimo = texto;
    if (o.pose) this.pose(o.pose);
    this.texto.setText(texto);
    const tw = Math.min(GLOBO_ANCHO, this.texto.width + 120);
    const th = Math.max(110, this.texto.height + 48);
    const x0 = GLOBO_X, y0 = GLOBO_BASE - th;
    const g = this.fondoGlobo.clear();
    g.fillStyle(C.tinta, 0.18).fillRoundedRect(x0 + 6, y0 + 10, tw, th, 28);
    g.fillStyle(0xffffff, 1).fillRoundedRect(x0, y0, tw, th, 28);
    g.lineStyle(5, C.tinta, 1).strokeRoundedRect(x0, y0, tw, th, 28);
    // colita hacia Tuga
    const cx = TUGA_X - 10;
    g.fillStyle(0xffffff, 1).fillTriangle(cx - 30, y0 + th - 3, cx + 26, y0 + th - 3, cx + 4, y0 + th + 40);
    g.lineStyle(5, C.tinta, 1).lineBetween(cx - 30, y0 + th - 1, cx + 4, y0 + th + 40).lineBetween(cx + 4, y0 + th + 40, cx + 26, y0 + th - 1);
    this.texto.setPosition(x0 + 26, y0 + 24);
    this.btnRepite.setPosition(x0 + tw - 50, y0 + th - 46);
    this.globo.setVisible(true);
    if (!reduceMotion()) {
      this.globo.setAlpha(0).setY(14);
      this.tweens.add({ targets: this.globo, alpha: 1, y: 0, duration: 220, ease: 'Back.Out' });
    }
    if (o.voz !== false) Voz.decir(texto, { cola: o.cola });
  }

  callar() { this.globo?.setVisible(false); }

  private animarHabla(h: boolean) {
    if (!this.cuerpo) return;
    this.habla?.stop(); this.habla = undefined;
    this.cuerpo.y = 0;
    if (h && this.visible && !reduceMotion()) {
      this.habla = this.tweens.add({ targets: this.cuerpo, y: -7, duration: 170, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    }
  }
}
