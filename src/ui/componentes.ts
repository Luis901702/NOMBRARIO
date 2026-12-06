import Phaser from 'phaser';
import { C, CSS, DPR, FUENTE, FUENTES_COLLAGE, H, RECORTE_OSCURO, W, txt } from './estilo';
import { AVATARES, RECORTES, hayImagen } from '../core/recursos';
import { hash, norm, rng, reduceMotion } from '../core/util';
import { Audio } from '../core/audio';

type Scene = Phaser.Scene;

/* ---------------- Botón de papel ---------------- */
export type ColorBoton = 'mango' | 'papel' | 'mar' | 'hoja';
const COLORES: Record<ColorBoton, [number, number, string]> = {
  mango: [C.mango, C.mangoOsc, CSS.tinta],
  papel: [C.papel, 0xb9b4a3, CSS.tinta],
  mar: [C.mar, C.marOsc, CSS.blanco],
  hoja: [C.hoja, 0x1d6b3a, CSS.blanco],
};

export class BotonPapel extends Phaser.GameObjects.Container {
  private cara: Phaser.GameObjects.Container;
  private accion: () => void = () => {};
  private habilitado = true;
  constructor(scene: Scene, x: number, y: number, etiqueta: string, o: { ancho?: number; alto?: number; color?: ColorBoton; tam?: number; icono?: string } = {}) {
    super(scene, x, y);
    const w = o.ancho ?? Math.max(220, etiqueta.length * (o.tam ?? 40) * 0.62 + 90);
    const h = o.alto ?? 96;
    const [fondo, borde, colorTxt] = COLORES[o.color ?? 'mango'];
    const g = scene.add.graphics();
    g.fillStyle(borde, 1).fillRoundedRect(-w / 2, -h / 2 + 8, w, h, 26);
    const g2 = scene.add.graphics();
    g2.fillStyle(fondo, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 26);
    g2.lineStyle(4, C.tinta, 0.9).strokeRoundedRect(-w / 2, -h / 2, w, h, 26);
    // fibra de papel sutil
    if (hayImagen('textura_papel')) {
      const t = scene.add.tileSprite(0, 0, w - 8, h - 8, 'textura_papel').setAlpha(0.18).setBlendMode(Phaser.BlendModes.MULTIPLY);
      this.cara = scene.add.container(0, 0, [g2, t]);
    } else this.cara = scene.add.container(0, 0, [g2]);
    const cont: Phaser.GameObjects.GameObject[] = [];
    let tx = 0;
    if (o.icono && hayImagen(o.icono)) {
      const ic = scene.add.image(-w / 2 + h / 2 + 4, 0, o.icono).setDisplaySize(h * 0.7, h * 0.7);
      cont.push(ic); tx = h * 0.3;
    }
    const t = scene.add.text(tx, -2, etiqueta, txt(o.tam ?? 40, colorTxt)).setOrigin(0.5);
    cont.push(t);
    this.cara.add(cont);
    this.add([g, this.cara]);
    this.setSize(w, h + 8);
    this.setInteractive({ useHandCursor: true });
    this.on('pointerover', () => this.habilitado && scene.tweens.add({ targets: this.cara, y: -4, duration: 120 }));
    this.on('pointerout', () => scene.tweens.add({ targets: this.cara, y: 0, duration: 120 }));
    this.on('pointerdown', () => { if (!this.habilitado) return; this.cara.y = 6; });
    this.on('pointerup', () => {
      if (!this.habilitado) return;
      this.cara.y = 0; Audio.sfx('sfx_toque');
      this.accion();
    });
    scene.add.existing(this);
  }
  alTocar(f: () => void) { this.accion = f; return this; }
  activar(v: boolean) { this.habilitado = v; this.setAlpha(v ? 1 : 0.5); return this; }
}

/* ---------------- Botón redondo con icono ---------------- */
export function botonIcono(scene: Scene, x: number, y: number, icono: string, tam: number, accion: () => void, etiqueta?: string) {
  const c = scene.add.container(x, y);
  const sombra = scene.add.ellipse(4, tam * 0.08 + 4, tam * 0.92, tam * 0.92, C.tinta, 0.25);
  const img = hayImagen(icono)
    ? scene.add.image(0, 0, icono).setDisplaySize(tam, tam)
    : scene.add.circle(0, 0, tam / 2, C.papel).setStrokeStyle(4, C.tinta);
  c.add([sombra, img]);
  if (etiqueta) c.add(scene.add.text(0, tam / 2 + 18, etiqueta, txt(22, CSS.blanco, { stroke: CSS.tinta, strokeThickness: 6 })).setOrigin(0.5));
  c.setSize(tam, tam).setInteractive({ useHandCursor: true });
  const s0 = (img as any).scale as number;
  c.on('pointerover', () => scene.tweens.add({ targets: img, scale: s0 * 1.08, duration: 120 }));
  c.on('pointerout', () => scene.tweens.add({ targets: img, scale: s0, duration: 120 }));
  c.on('pointerdown', () => { c.setScale(0.92); });
  c.on('pointerup', () => { c.setScale(1); Audio.sfx('sfx_toque'); accion(); });
  return c;
}

/* ---------------- Panel de papel (nine-slice: las cintas no se deforman) ---------------- */
export function panel(scene: Scene, x: number, y: number, w: number, h: number) {
  if (hayImagen('panel_papel')) {
    const sombra = scene.add.nineslice(x + 10, y + 16, 'panel_papel', undefined, w, h, 170, 170, 150, 70).setTint(C.tinta).setAlpha(0.22);
    const p = scene.add.nineslice(x, y, 'panel_papel', undefined, w, h, 170, 170, 150, 70);
    return scene.add.container(0, 0, [sombra, p]);
  }
  const g = scene.add.graphics();
  g.fillStyle(C.papel).fillRoundedRect(x - w / 2, y - h / 2, w, h, 12);
  return scene.add.container(0, 0, [g]);
}

/* ---------------- Tira de papel (para alturas bajas donde el nine-slice no cabe) ---------------- */
export function tira(scene: Scene, x: number, y: number, w: number, h: number, angulo = -1.2) {
  const c = scene.add.container(x, y);
  const g = scene.add.graphics();
  g.fillStyle(C.tinta, 0.22).fillRect(-w / 2 + 8, -h / 2 + 10, w, h);
  g.fillStyle(C.papel, 1).fillRect(-w / 2, -h / 2, w, h);
  c.add(g);
  if (hayImagen('textura_papel')) c.add(scene.add.tileSprite(0, 0, w, h, 'textura_papel').setAlpha(0.55));
  c.add(scene.add.graphics().lineStyle(3, C.tinta, 0.85).strokeRect(-w / 2, -h / 2, w, h));
  [-1, 1].forEach(s => c.add(scene.add.rectangle(s * (w / 2 - 24), -h / 2 + 2, 96, 30, 0xffd27a, 0.85).setAngle(s * -14)));
  c.angle = angulo;
  return c;
}

/* ---------------- Letra de collage ---------------- */
export function estiloFicha(semilla: number) {
  const r = rng(semilla);
  const n = Math.max(RECORTES.length, 1);
  const idx = Math.floor(r() * n);
  return {
    key: RECORTES[idx] || '',
    oscuro: RECORTE_OSCURO.has(idx + 1),
    fuente: FUENTES_COLLAGE[Math.floor(r() * FUENTES_COLLAGE.length)],
    rot: r() * 10 - 5,
  };
}

export class Ficha extends Phaser.GameObjects.Container {
  letra: string;
  tam: number;
  papel: Phaser.GameObjects.Image | Phaser.GameObjects.Rectangle;
  sombra: Phaser.GameObjects.Image | Phaser.GameObjects.Rectangle;
  texto: Phaser.GameObjects.Text;
  rotBase: number;
  usada = false;
  constructor(scene: Scene, x: number, y: number, letra: string, semilla: number, tam = 110) {
    super(scene, x, y);
    this.letra = letra; this.tam = tam;
    const e = estiloFicha(semilla);
    this.rotBase = e.rot;
    if (e.key) {
      this.sombra = scene.add.image(tam * 0.05, tam * 0.08, e.key).setTint(C.tinta).setAlpha(0.3);
      this.papel = scene.add.image(0, 0, e.key);
      const s = tam / (this.papel as Phaser.GameObjects.Image).width;
      this.papel.setScale(s); this.sombra.setScale(s);
    } else {
      this.sombra = scene.add.rectangle(6, 8, tam, tam, C.tinta, 0.3);
      this.papel = scene.add.rectangle(0, 0, tam, tam, C.papel);
    }
    this.texto = scene.add.text(0, -tam * 0.05, letra, {
      fontFamily: e.fuente, fontSize: `${Math.round(tam * 0.64)}px`, fontStyle: 'bold',
      color: e.oscuro ? '#FFFFFF' : CSS.tinta, resolution: DPR,
    }).setOrigin(0.5);
    this.add([this.sombra, this.papel, this.texto]);
    this.angle = e.rot;
    this.setSize(tam, tam);
    scene.add.existing(this);
  }
  interactiva(f: (ficha: Ficha) => void) {
    this.setInteractive({ useHandCursor: true });
    this.on('pointerover', () => !this.usada && this.levantar(true));
    this.on('pointerout', () => !this.usada && this.levantar(false));
    this.on('pointerdown', () => { if (this.usada) return; Audio.sfx('sfx_recoger_letra', { volume: 0.7 }); this.scene.tweens.add({ targets: this, scale: 0.9, duration: 70, yoyo: true }); });
    this.on('pointerup', () => !this.usada && f(this));
    return this;
  }
  levantar(si: boolean) {
    this.scene.tweens.add({ targets: this.papel, y: si ? -8 : 0, duration: 120 });
    this.scene.tweens.add({ targets: this.texto, y: (si ? -8 : 0) - this.tam * 0.05, duration: 120 });
    this.scene.tweens.add({ targets: this.sombra, x: this.tam * (si ? 0.1 : 0.05), y: this.tam * (si ? 0.16 : 0.08), alpha: si ? 0.22 : 0.3, duration: 120 });
  }
  sacudir() {
    const s = this.scene;
    s.tweens.killTweensOf(this);
    const x0 = this.x;
    s.tweens.add({ targets: this, x: { from: x0 - 14, to: x0 + 14 }, duration: 60, yoyo: true, repeat: 2, onComplete: () => { this.x = x0; } });
  }
  private twPista?: Phaser.Tweens.Tween;
  /** Late para señalar la letra. Solo detiene SU propio tween (no el de colocar). */
  pista(on: boolean) {
    if (on) {
      if (this.twPista) return;
      this.twPista = this.scene.tweens.add({ targets: this, scale: 1.18, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    } else if (this.twPista) {
      this.twPista.stop(); this.twPista = undefined;
      if (!this.usada) this.setScale(1);
    }
  }
}

/** Una palabra armada con letras de collage (no interactiva) */
export function palabra(scene: Scene, x: number, y: number, w: string, tam = 80, sal = 0) {
  const c = scene.add.container(x, y);
  const chars = [...w];
  const paso = tam * 0.98;
  let i = 0;
  chars.forEach((ch, j) => {
    if (ch === ' ') return;
    c.add(new Ficha(scene, (j - (chars.length - 1) / 2) * paso, 0, ch, hash(w) + (i++) * 97 + sal, tam));
  });
  return c;
}

/* ---------------- Retratos ---------------- */
export function avatarKey(nombre: string) {
  if (!AVATARES.length) return '';
  return AVATARES[hash(norm(nombre)) % AVATARES.length];
}
export function avatar(scene: Scene, x: number, y: number, nombre: string, tam = 160) {
  const k = avatarKey(nombre);
  const c = scene.add.container(x, y);
  c.add(scene.add.ellipse(6, 10, tam * 0.94, tam * 0.94, C.tinta, 0.22));
  if (k) c.add(scene.add.image(0, 0, k).setDisplaySize(tam, tam));
  else c.add(scene.add.circle(0, 0, tam / 2, C.papel).setStrokeStyle(4, C.tinta));
  return c;
}

/* ---------------- Confeti de papel ---------------- */
export function confeti(scene: Scene, x = W / 2, y = -20, cantidad = 120, lluvia = true) {
  if (reduceMotion() || !scene.textures.exists('chispa')) return;
  const e = scene.add.particles(0, 0, 'chispa', {
    x: lluvia ? { min: 0, max: W } : x, y: lluvia ? y : y,
    lifespan: lluvia ? 4200 : 1600,
    speedY: lluvia ? { min: 180, max: 380 } : { min: -700, max: -250 },
    speedX: lluvia ? { min: -90, max: 90 } : { min: -420, max: 420 },
    gravityY: lluvia ? 60 : 900,
    rotate: { min: 0, max: 360 },
    scaleX: { min: 0.6, max: 1.3 }, scaleY: { min: 0.5, max: 1 },
    tint: [C.hibisco, C.mango, C.hoja, C.mar, 0xffe27a, 0xd9c8ff],
    emitting: false,
  });
  e.setDepth(900);
  e.explode(cantidad);
  scene.time.delayedCall(4500, () => e.destroy());
}

/* ---------------- Utilidades de animación ---------------- */
export function aparecer(scene: Scene, obj: any, retraso = 0, desde = 0.6) {
  const s = obj.scale ?? 1;
  obj.setScale(s * desde).setAlpha(0);
  scene.tweens.add({ targets: obj, scale: s, alpha: 1, duration: 420, delay: retraso, ease: 'Back.Out' });
}

export function flotar(scene: Scene, obj: any, amp = 6, dur = 1800, retraso = 0) {
  if (reduceMotion()) return;
  scene.tweens.add({ targets: obj, y: obj.y - amp, duration: dur, yoyo: true, repeat: -1, ease: 'Sine.InOut', delay: retraso });
}

export function velo(scene: Scene, alpha = 0.45) {
  const v = scene.add.rectangle(W / 2, H / 2, W, H, C.tinta, 0).setInteractive();
  scene.tweens.add({ targets: v, fillAlpha: alpha, duration: 220 });
  return v;
}

export { FUENTE };
