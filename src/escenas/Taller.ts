// Misión 1 · Taller de recortes: armar nombres con letras de collage (niveles 1-3).
// Reglas idénticas al original. El escenario se dibuja por código y TODO se recoloca
// al girar la pantalla sin perder el avance de la palabra.
import Phaser from 'phaser';
import { C, CSS, FUENTE_LETRA, txt } from '../ui/estilo';
import { Ficha, avatar, botonIcono, confeti, palabra } from '../ui/componentes';
import { grano, hojaPapel, mesa, pared, tapete, ventana } from '../ui/papel';
import { barra } from '../ui/barra';
import { areaJuego, type Rect } from '../ui/layout';
import { Audio } from '../core/audio';
import { MISIONES } from '../core/datos';
import { elenco, estrellasPor, jugador } from '../core/estado';
import { guia, irA, trasVoz } from '../core/juego';
import { Voz } from '../core/voz';
import { ALFABETO, dilaLetra, espera, hash, letras, norm, reduceMotion, reiniciarAzar, shuffle } from '../core/util';
import { alRedimensionar, dims } from '../core/escala';

interface Paso { palabra: string; guiaLetras?: boolean; modelo: 'ver' | 'escuchar' | 'nada'; extra?: number; retratoDe?: string; instruccion: string; }
interface Estado {
  paso: Paso; modo: 'ver' | 'escuchar' | 'nada' | 'ojeada';
  chars: string[]; pos: number[]; k: number; errores: number; fallosAqui: number;
  usadas: Set<string>; listas: Set<string>; fichas: Ficha[]; ranuraDe: Map<Ficha, number>;
  modeloVisible: boolean; terminado: boolean; resolve: (e: number) => void;
}
interface Geo {
  vertical: boolean; bajo: boolean; A: Rect; cx: number;
  tira: { y: number; w: number; h: number };
  mat: { cx: number; cy: number; w: number; h: number; top: number; bottom: number };
  tamR: number; yR: number; xR: (i: number) => number;
  abc: { aw: number; filas: string[][]; y0: number; gap: number };
  tamF: number; casa: (j: number) => { x: number; y: number };
}

const BASE_FICHA = 112;

export class Taller extends Phaser.Scene {
  private mi = 0; private li = 0;
  private vivo = true;
  private teclado: ((e: KeyboardEvent) => void) | null = null;
  private fondo?: Phaser.GameObjects.Container;
  private ui?: Phaser.GameObjects.Container;
  private barraCont?: Phaser.GameObjects.Container;
  private puntos?: Phaser.GameObjects.Container;
  private capaFichas!: Phaser.GameObjects.Container;
  private zonaModelo?: Phaser.GameObjects.Container;
  private total = 0; private actual = 0;
  private est?: Estado;
  private g?: Geo;
  palabraActual = '';   // para pruebas automáticas

  constructor() { super({ key: 'Taller' }); }
  init(d: { mi: number; li: number }) { this.mi = d.mi ?? 0; this.li = d.li ?? 0; }

  create() {
    this.vivo = true; this.est = undefined;
    this.events.once('shutdown', () => { this.vivo = false; this.teclado = null; });
    reiniciarAzar();
    Audio.tocarMusica('musica_taller');
    Audio.tocarAmbiente('ambiente_interior');
    this.capaFichas = this.add.container(0, 0).setDepth(50);
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => this.teclado?.(e));
    guia().mostrar(true); guia().pose('normal');
    this.dibujar();
    alRedimensionar(this, () => this.dibujar());
    this.correr();
  }

  /* ======================= Geometría (se recalcula al girar) ======================= */
  private geometria(): Geo {
    const { vertical } = dims(this);
    const A0 = areaJuego(this);
    const A = vertical ? { ...A0, y: A0.y + 40, h: A0.h - 40 } : A0;   // en vertical el título va bajo la barra
    const cx = A.x + A.w / 2;
    const e = this.est;
    const n = e ? e.chars.length : 5;
    const nf = e ? e.fichas.length : 7;
    // pantallas bajas (celular horizontal): todo más compacto para que la bandeja quepa en el tapete
    const bajo = !vertical && A.h < 720;
    const hueco = bajo ? 14 : 30;
    const tw = Math.min(A.w, 1180), th = vertical ? 300 : bajo ? 186 : 230;
    const tira = { y: A.y + (bajo ? 10 : 20) + th / 2, w: tw, h: th };
    const top = tira.y + th / 2 + hueco, bottom = A.y + A.h;
    const mw = Math.min(A.w, 1400);
    const mat = { cx, cy: (top + bottom) / 2, w: mw, h: bottom - top, top, bottom };
    const tamR = Math.min(bajo ? 92 : 116, (mw - 60) / n - 12);
    const yR = top + (bajo ? 22 : 34) + tamR / 2;
    const xR = (i: number) => cx - ((n - 1) * (tamR + 12)) / 2 + i * (tamR + 12);
    // abecedario en una o dos filas según el ancho
    const unaFila = (mw - 40) / 27 >= 44;
    const aw = unaFila ? Math.min(50, (mw - 40) / 27 - 4) : Math.min(bajo ? 50 : 64, (mw - 40) / 14 - 6);
    const filas = unaFila ? [ALFABETO] : [ALFABETO.slice(0, 14), ALFABETO.slice(14)];
    const y0abc = yR + tamR / 2 + (bajo ? 22 : 40) + aw / 2;
    const finAbc = y0abc + (filas.length - 1) * (aw + (bajo ? 6 : 10)) + aw / 2;
    // bandeja: lo más grande posible sin salirse del tapete
    const sep = bajo ? 14 : 30;
    const disp = bottom - (bajo ? 12 : 26) - (finAbc + sep);
    let tamF = BASE_FICHA, porFila = 1, filasF = 1;
    for (; tamF > 52; tamF -= 4) {
      porFila = Math.max(1, Math.floor((mw - 40) / (tamF + 18)));
      filasF = Math.ceil(nf / porFila);
      if (filasF * (tamF + 24) <= disp) break;
    }
    const enFila = Math.ceil(nf / filasF);
    const yF0 = finAbc + sep + (disp - filasF * (tamF + 24)) / 2 + (tamF + 24) / 2;
    const casa = (j: number) => {
      const f = Math.floor(j / enFila), c = j % enFila, cuantos = Math.min(enFila, nf - f * enFila);
      return { x: cx - ((cuantos - 1) * (tamF + 18)) / 2 + c * (tamF + 18), y: yF0 + f * (tamF + 24) };
    };
    return { vertical, bajo, A, cx, tira, mat, tamR, yR, xR, abc: { aw, filas, y0: y0abc, gap: bajo ? 6 : 10 }, tamF, casa };
  }

  /* ======================= Dibujo (escenario + interfaz) ======================= */
  private dibujar() {
    const { W, H } = dims(this);
    const g = this.g = this.geometria();
    // escenario de papel por código
    this.fondo?.destroy();
    this.fondo = this.add.container(0, 0).setDepth(0);
    const yMesa = g.tira.y - g.tira.h * 0.1;
    this.fondo.add(pared(this, W, H, yMesa + 20));
    if (!g.vertical) this.fondo.add(ventana(this, g.A.x + g.A.w * 0.86, Math.max(150, yMesa - 150), 300, 200));
    this.fondo.add(mesa(this, 0, yMesa, W, H - yMesa));
    this.fondo.add(tapete(this, g.mat.cx, g.mat.cy, g.mat.w, g.mat.h));
    // recortes sueltos en la mesa (collage)
    [[-0.5, -0.45], [0.5, -0.4], [-0.48, 0.47], [0.49, 0.45]].forEach(([fx, fy], i) => {
      const im = this.add.image(g.mat.cx + fx * g.mat.w, g.mat.cy + fy * g.mat.h, `ficha_${(i * 4 + 2) % 12}`).setScale(0.45).setAngle(i * 37 - 30).setAlpha(0.95);
      this.fondo!.add(im);
    });
    const gr = grano(this, W, H, 0.75); if (gr) this.fondo.add(gr);

    this.barraCont?.destroy();
    const nv = MISIONES[this.mi].niveles[this.li];
    this.barraCont = barra(this, { titulo: `Nivel ${this.li + 1} · ${nv.t}` }).cont;
    this.dibujarPuntos();
    this.dibujarUI();
  }

  private dibujarPuntos() {
    this.puntos?.destroy();
    const g = this.g!;
    this.puntos = this.add.container(0, 0).setDepth(40);
    const n = this.total;
    for (let i = 0; i < n; i++) {
      const c = this.add.circle(g.cx - ((n - 1) * 44) / 2 + i * 44, g.tira.y - g.tira.h / 2 - 2, 14, i < this.actual ? C.hoja : i === this.actual ? C.mango : 0xffffff).setStrokeStyle(5, C.tinta);
      this.puntos.add(c);
    }
  }

  private dibujarUI() {
    this.ui?.destroy();
    this.ui = this.add.container(0, 0).setDepth(20);
    const e = this.est, g = this.g!;
    if (!e) return;
    // --- tira con retrato, instrucción, modelo y botones ---
    const t = this.add.container(g.cx, g.tira.y);
    t.add(hojaPapel(this, 0, 0, g.tira.w, g.tira.h, { seed: 31, cintas: true }));
    const izq = -g.tira.w / 2, der = g.tira.w / 2;
    const ret = g.vertical ? 130 : 150;
    if (e.paso.retratoDe) t.add(avatar(this, izq + ret / 2 + 30, g.vertical ? -40 : 6, e.paso.retratoDe, ret));
    const anchoTexto = g.tira.w - ret - 230;
    const xc = izq + ret + 60 + anchoTexto / 2;
    const it = this.add.text(xc, -g.tira.h / 2 + (g.bajo ? 22 : 34), e.paso.instruccion, txt(g.vertical ? 36 : g.bajo ? 30 : 34, CSS.tinta, { align: 'center', wordWrap: { width: anchoTexto } })).setOrigin(0.5, 0);
    t.add(it);
    this.zonaModelo = this.add.container(xc, Math.min(g.tira.h / 2 - 56, it.y + it.height + 56));
    t.add(this.zonaModelo);
    this.pintarModelo();
    const bx = der - 70, bt = g.vertical ? 100 : 92;
    t.add(botonIcono(this, bx, -g.tira.h / 2 + (g.bajo ? 54 : 64), 'icono_foco', bt, () => this.pedirPista(), 'Pista'));
    if (e.modo === 'escuchar') t.add(botonIcono(this, bx - bt - 30, -g.tira.h / 2 + (g.bajo ? 54 : 64), 'icono_bocina', bt, () => Voz.decir(e.paso.palabra), 'Escuchar'));
    if (e.modo === 'ojeada') t.add(botonIcono(this, bx - bt - 30, -g.tira.h / 2 + (g.bajo ? 54 : 64), 'icono_flecha', bt, () => {
      e.modeloVisible = true; this.pintarModelo();
      this.time.delayedCall(2500, () => { e.modeloVisible = false; this.pintarModelo(); });
    }, 'Ver otra vez'));
    this.ui.add(t);

    // --- ranuras ---
    e.chars.forEach((c, i) => {
      if (c === ' ') return;
      const x = g.xR(i), y = g.yR, s = g.tamR;
      const gr = this.add.graphics();
      gr.fillStyle(0xffffff, 0.6).fillRoundedRect(x - s / 2, y - s / 2, s, s, 10);
      gr.lineStyle(4, C.tintaSuave, 0.6).strokeRoundedRect(x - s / 2, y - s / 2, s, s, 10);
      gr.lineStyle(7, C.tinta, 1).lineBetween(x - s / 2 + 6, y + s / 2 + 10, x + s / 2 - 6, y + s / 2 + 10);
      this.ui!.add(gr);
      const ocupada = [...e.ranuraDe.values()].includes(i);
      if (!ocupada && (e.paso.guiaLetras || (e.modo === 'escuchar' && i === e.pos[0]))) {
        this.ui!.add(this.add.text(x, y - 3, c, { ...txt(s * 0.62), fontFamily: FUENTE_LETRA, fontStyle: 'bold' }).setOrigin(0.5).setAlpha(0.22));
      }
    });

    // --- abecedario de referencia ---
    const { aw, filas, y0 } = g.abc;
    filas.forEach((fila, fi) => fila.forEach((l, i) => {
      const x = g.cx - ((fila.length - 1) * (aw + 4)) / 2 + i * (aw + 4), y = y0 + fi * (aw + g.abc.gap);
      const usa = e.usadas.has(l), lista = e.listas.has(l);
      const gr = this.add.graphics();
      gr.fillStyle(lista ? C.hoja : 0xffffff, lista || usa ? 1 : 0.45).fillRoundedRect(x - aw / 2, y - aw / 2, aw, aw, 8);
      if (usa && !lista) gr.fillStyle(C.mango, 1).fillRect(x - aw / 2 + 4, y + aw / 2 - 8, aw - 8, 5);
      this.ui!.add(gr);
      this.ui!.add(this.add.text(x, y - 2, l, { ...txt(aw * 0.56, lista ? '#FFFFFF' : usa ? CSS.tinta : 'rgba(34,38,75,0.45)'), fontFamily: FUENTE_LETRA, fontStyle: 'bold' }).setOrigin(0.5));
    }));

    // --- fichas: a su ranura o a su lugar en la bandeja ---
    e.fichas.forEach((f, j) => {
      const r = e.ranuraDe.get(f);
      if (r !== undefined) { f.escalaBase = g.tamR / f.tam; f.setPosition(g.xR(r), g.yR).setScale(f.escalaBase); }
      else if (!e.terminado) { const c = g.casa(j); f.escalaBase = g.tamF / f.tam; this.tweens.killTweensOf(f); f.setPosition(c.x, c.y).setScale(f.escalaBase); }
    });
  }

  private pintarModelo() {
    const e = this.est, z = this.zonaModelo;
    if (!e || !z || !z.scene) return;
    z.removeAll(true);
    const ancho = (this.g?.tira.w ?? 1000) - 420;
    if (e.modo === 'ver' || e.modeloVisible) z.add(palabra(this, 0, 0, e.paso.palabra, Math.min(78, ancho / e.chars.length), 3));
    else if (e.modo === 'ojeada') z.add(this.add.text(0, 0, '¿Lo recuerdas?', txt(34, CSS.tintaSuave)).setOrigin(0.5));
    else if (e.modo === 'escuchar') z.add(this.add.text(0, 0, '¿Qué nombre es? Escucha…', txt(32, CSS.tintaSuave)).setOrigin(0.5));
  }

  /* ======================= Flujo del nivel ======================= */
  private pasos(): { lista: Paso[]; aprendizaje: string; umbral: [number, number] } {
    const p = jugador()!;
    if (this.li === 0) {
      const cortos = shuffle(elenco().filter(x => letras(x.name).length <= 4)).slice(0, 2);
      guia().decir(`Primero arma tu nombre: ${p.name}. Toca las letras en orden.`);
      return {
        umbral: [1, 4], aprendizaje: 'a escribir tu nombre letra por letra y a reconocer las letras que lo forman.',
        lista: [
          { palabra: p.name, guiaLetras: true, modelo: 'ver', instruccion: 'Arma tu nombre. Toca las letras en orden.', retratoDe: p.name },
          ...cortos.map(c => ({ palabra: c.name, guiaLetras: true, modelo: 'ver' as const, instruccion: `Ayuda a ${c.name} a recuperar su nombre.`, retratoDe: c.name })),
        ],
      };
    }
    if (this.li === 1) {
      const ns = shuffle(elenco().filter(x => { const k = letras(x.name).length; return k >= 4 && k <= 7; })).slice(0, 3);
      guia().decir('Mira el modelo y arma el nombre. ¡Cuidado, hay letras de más!');
      return {
        umbral: [2, 5], aprendizaje: 'a copiar nombres fijándote en cada letra y en su orden.',
        lista: ns.map(c => ({ palabra: c.name, modelo: 'ver' as const, extra: 2, instruccion: `Arma el nombre de ${c.name}.`, retratoDe: c.name })),
      };
    }
    const ns = shuffle(elenco()).slice(0, 3);
    const conVoz = Voz.disponible();
    guia().decir(conVoz ? 'Escucha el nombre y ármalo. Te doy la primera letra.' : 'Mira bien el nombre: se va a esconder. Luego ármalo.');
    return {
      umbral: [2, 6], aprendizaje: 'a armar nombres a partir de cómo suenan.',
      lista: ns.map(c => ({ palabra: c.name, modelo: 'escuchar' as const, extra: 3, instruccion: conVoz ? '¿Qué nombre escuchas? Ármalo.' : 'Recuerda el nombre y ármalo.', retratoDe: c.name })),
    };
  }

  private async correr() {
    const plan = this.pasos();
    this.total = plan.lista.length; this.actual = 0; this.dibujarPuntos();
    let errores = 0;
    await new Promise<void>(r => trasVoz(this, () => r(), 400, 9000));
    for (let i = 0; i < plan.lista.length; i++) {
      if (!this.vivo) return;
      this.actual = i; this.dibujarPuntos();
      errores += await this.armar(plan.lista[i]);
    }
    if (!this.vivo) return;
    this.actual = plan.lista.length; this.dibujarPuntos();
    irA('Resultado', { mi: this.mi, li: this.li, estrellas: estrellasPor(errores, ...plan.umbral), aprendizaje: plan.aprendizaje });
  }

  /** Armar un nombre con letras. Devuelve los errores. */
  private armar(paso: Paso): Promise<number> {
    return new Promise(resolve => {
      // limpiar la palabra anterior
      if (this.est) { this.tweens.killTweensOf(this.est.fichas); this.est.fichas.forEach(f => f.destroy()); }
      this.palabraActual = paso.palabra;
      const chars = [...paso.palabra];
      const pos = chars.map((c, i) => (c === ' ' ? -1 : i)).filter(i => i >= 0);
      const usadas = new Set(chars.map(c => norm(c)));
      const sobrantes = shuffle(ALFABETO.filter(l => !usadas.has(l) && !'kwqñ'.includes(l))).slice(0, paso.extra ?? 0);
      const valores = shuffle([...pos.map(i => chars[i]), ...sobrantes]);
      const sinVoz = paso.modelo === 'escuchar' && !Voz.disponible();
      const modo = sinVoz ? 'ojeada' : paso.modelo;
      const fichas = valores.map((ch, j) => new Ficha(this, 0, 0, ch, hash(paso.palabra) + j * 131 + 7, BASE_FICHA));
      fichas.forEach(f => this.capaFichas.add(f));
      const e: Estado = this.est = {
        paso, modo, chars, pos, k: 0, errores: 0, fallosAqui: 0, usadas, listas: new Set(), fichas, ranuraDe: new Map(),
        modeloVisible: modo === 'ojeada', terminado: false, resolve,
      };
      this.g = this.geometria();
      this.dibujarUI();
      if (!reduceMotion()) fichas.forEach((f, j) => { const y0 = f.y; f.y = dims(this).H + 120; this.tweens.add({ targets: f, y: y0, duration: 520, delay: 200 + j * 50, ease: 'Back.Out' }); });
      if (modo === 'ojeada') this.time.delayedCall(3000, () => { e.modeloVisible = false; this.pintarModelo(); });
      if (modo === 'escuchar') trasVoz(this, () => Voz.decir(`Arma el nombre ${paso.palabra}`), 400);
      fichas.forEach(f => f.interactiva(t => this.intenta(t, t.letra)));
      this.teclado = (ev: KeyboardEvent) => {
        if (ev.key.length !== 1 || !/[a-zñáéíóúü]/i.test(ev.key)) return;
        const nec = this.necesaria(); if (!nec) return;
        if (norm(ev.key) === norm(nec)) {
          const t = this.libres().find(f => f.letra === nec) || this.libres().find(f => norm(f.letra) === norm(nec));
          if (t) this.coloca(t);
        } else {
          const t = this.libres().find(f => norm(f.letra) === norm(ev.key));
          e.errores++; Audio.sfx('sfx_error'); t?.sacudir();
          guia().decir(`Esa es la «${ev.key}». Busca la «${nec}», ${dilaLetra(nec)}.`, { pose: 'piensa' });
        }
      };
    });
  }

  private libres() { return this.est ? this.est.fichas.filter(f => !f.usada) : []; }
  private necesaria() { const e = this.est!; return e.chars[e.pos[e.k]]; }
  private darPista() {
    const nec = this.necesaria();
    const t = this.libres().find(f => f.letra === nec) || this.libres().find(f => norm(f.letra) === norm(nec));
    t?.pista(true);
  }
  private pedirPista() {
    const e = this.est; if (!e || e.terminado) return;
    e.errores++; this.darPista();
    const nec = this.necesaria();
    guia().decir(`Busca la letra «${nec}», ${dilaLetra(nec)}.`, { pose: 'piensa' });
  }

  private coloca(f: Ficha) {
    const e = this.est!, g = this.g!;
    const i = e.pos[e.k];
    f.pista(false);
    f.usada = true; f.disableInteractive(); f.levantar(false);
    e.ranuraDe.set(f, i);
    this.capaFichas.bringToTop(f);
    f.escalaBase = g.tamR / f.tam;
    this.tweens.add({ targets: f, x: g.xR(i), y: g.yR, scale: f.escalaBase, angle: (Math.random() - 0.5) * 6, duration: 340, ease: 'Back.Out' });
    if (!reduceMotion()) this.tweens.add({ targets: f.papel, y: -30, duration: 170, yoyo: true, ease: 'Quad.Out' });
    const l = norm(f.letra);
    Audio.sfx('sfx_colocar_letra', { volume: 0.8 });
    Audio.sfx('sfx_correcto', { volume: 0.55, detune: Math.min(e.k, 12) * 100 });
    e.k++; e.fallosAqui = 0;
    this.libres().forEach(t => t.pista(false));
    this.time.delayedCall(330, () => confeti(this, g.xR(i), g.yR, 10, false));
    if (!e.pos.slice(e.k).some(p => norm(e.chars[p]) === l)) e.listas.add(l);
    this.dibujarUI();   // quita la letra guía y marca el abecedario
    if (e.k >= e.pos.length) this.terminar();
  }

  private intenta(f: Ficha, c: string) {
    const e = this.est; if (!e || e.terminado) return;
    const nec = this.necesaria(); if (!nec) return;
    if (c === nec) { this.coloca(f); return; }
    if (norm(c) === norm(nec)) {
      if (c.toLowerCase() === nec.toLowerCase()) {
        // misma letra, mayúscula/minúscula diferente: no cuenta como error
        if (this.libres().find(t => t.letra === nec)) {
          f.sacudir(); Audio.sfx('sfx_toque');
          guia().decir(nec === nec.toUpperCase() ? `¡Casi! Los nombres empiezan con mayúscula. Busca la «${nec}» grande.` : `¡Casi! Aquí va la «${nec}» pequeña.`, { pose: 'piensa' });
          return;
        }
        this.coloca(f); return;
      }
      f.sacudir(); e.errores++; Audio.sfx('sfx_error');
      guia().decir(`Esa es la «${c}». Aquí va la «${nec}», ${dilaLetra(nec)}.`, { pose: 'piensa' });
      return;
    }
    f.sacudir(); e.errores++; e.fallosAqui++; Audio.sfx('sfx_error');
    guia().decir(`Esa es la «${c}», ${dilaLetra(c)}. Busca la «${nec}», ${dilaLetra(nec)}.`, { pose: 'piensa' });
    if (e.fallosAqui >= 3) this.darPista();
  }

  private async terminar() {
    const e = this.est!;
    e.terminado = true;
    this.teclado = null;
    e.fichas.forEach(f => f.disableInteractive());
    await espera(380);
    if (!this.vivo) return;
    guia().decir(`¡${e.paso.palabra}!`, { pose: 'feliz' });
    Audio.sfx('sfx_tijeras', { volume: 0.7 });
    e.fichas.filter(f => f.usada).sort((a, b) => a.x - b.x).forEach((f, i) => {
      if (!reduceMotion()) this.tweens.add({ targets: f, y: f.y - 26, duration: 200, delay: i * 70, yoyo: true, ease: 'Quad.Out' });
    });
    e.fichas.filter(f => !f.usada).forEach(f => this.tweens.add({ targets: f, alpha: 0, y: f.y + 40, duration: 300 }));
    confeti(this, this.g!.cx, this.g!.yR, 40, false);
    trasVoz(this, () => e.resolve(e.errores), 900, 5000);
  }
}
