// Misión 1 · Taller de recortes: armar nombres con letras de collage (niveles 1-3).
// Reglas idénticas al original: mismo conteo de errores, pistas y umbrales de estrellas.
import Phaser from 'phaser';
import { C, CSS, H, W, txt } from '../ui/estilo';
import { Ficha, avatar, botonIcono, confeti, palabra, panel, aparecer } from '../ui/componentes';
import { barra } from '../ui/barra';
import { Audio } from '../core/audio';
import { MISIONES } from '../core/datos';
import { elenco, estrellasPor, jugador } from '../core/estado';
import { guia, irA, trasVoz } from '../core/juego';
import { Voz } from '../core/voz';
import { ALFABETO, dilaLetra, espera, hash, letras, norm, reduceMotion, reiniciarAzar, shuffle } from '../core/util';

interface Paso { palabra: string; guiaLetras?: boolean; modelo: 'ver' | 'escuchar' | 'nada'; extra?: number; retratoDe?: string; instruccion: string; }

const CX = 1240;            // centro del área de juego (la franja izquierda es de Tuga)
const Y_MODELO = 270, Y_RANURAS = 590, Y_ABC = 735, Y_BANDEJA = 890;

export class Taller extends Phaser.Scene {
  private mi = 0; private li = 0;
  private capa!: Phaser.GameObjects.Container;
  private puntos: Phaser.GameObjects.Arc[] = [];
  private vivo = true;
  palabraActual = '';
  private teclado: ((e: KeyboardEvent) => void) | null = null;

  constructor() { super({ key: 'Taller' }); }
  init(d: { mi: number; li: number }) { this.mi = d.mi ?? 0; this.li = d.li ?? 0; }

  create() {
    this.vivo = true;
    this.events.once('shutdown', () => { this.vivo = false; this.teclado = null; });
    reiniciarAzar();
    Audio.tocarMusica('musica_taller');
    Audio.tocarAmbiente('ambiente_interior');

    // Fondo escalado para que el tapete de papel quede bajo el área de juego
    const fondo = this.add.image(CX, 470, 'escena_taller').setScale(1.32);
    if (!reduceMotion()) this.tweens.add({ targets: fondo, scale: 1.34, duration: 14000, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    // viñeta suave para dar profundidad
    const v = this.add.graphics();
    v.fillGradientStyle(C.tinta, C.tinta, C.tinta, C.tinta, 0.35, 0, 0.35, 0).fillRect(0, 0, 520, H);

    const n = MISIONES[this.mi].niveles[this.li];
    barra(this, { titulo: `Nivel ${this.li + 1} · ${n.t}` });
    this.capa = this.add.container(0, 0);
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => this.teclado?.(e));
    guia().mostrar(true); guia().pose('normal');
    this.correr();
  }

  private pasos(): { titulo: string; lista: Paso[]; aprendizaje: string; umbral: [number, number] } {
    const p = jugador()!;
    if (this.li === 0) {
      const cortos = shuffle(elenco().filter(x => letras(x.name).length <= 4)).slice(0, 2);
      guia().decir(`Primero arma tu nombre: ${p.name}. Toca las letras en orden.`);
      return {
        titulo: 'Tu nombre y nombres cortos', umbral: [1, 4],
        aprendizaje: 'a escribir tu nombre letra por letra y a reconocer las letras que lo forman.',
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
        titulo: 'Copia el modelo', umbral: [2, 5],
        aprendizaje: 'a copiar nombres fijándote en cada letra y en su orden.',
        lista: ns.map(c => ({ palabra: c.name, modelo: 'ver' as const, extra: 2, instruccion: `Arma el nombre de ${c.name}.`, retratoDe: c.name })),
      };
    }
    const ns = shuffle(elenco()).slice(0, 3);
    const conVoz = Voz.disponible();
    guia().decir(conVoz ? 'Escucha el nombre y ármalo. Te doy la primera letra.' : 'Mira bien el nombre: se va a esconder. Luego ármalo.');
    return {
      titulo: 'Escucha y arma', umbral: [2, 6],
      aprendizaje: 'a armar nombres a partir de cómo suenan.',
      lista: ns.map(c => ({ palabra: c.name, modelo: 'escuchar' as const, extra: 3, instruccion: conVoz ? '¿Qué nombre escuchas? Ármalo.' : 'Recuerda el nombre y ármalo.', retratoDe: c.name })),
    };
  }

  private async correr() {
    const plan = this.pasos();
    this.dibujarPuntos(plan.lista.length);
    let errores = 0;
    await new Promise<void>(r => trasVoz(this, () => r(), 400, 9000));
    for (let i = 0; i < plan.lista.length; i++) {
      if (!this.vivo) return;
      this.marcarPunto(i);
      errores += await this.armar(plan.lista[i]);
    }
    if (!this.vivo) return;
    this.marcarPunto(plan.lista.length);
    irA('Resultado', { mi: this.mi, li: this.li, estrellas: estrellasPor(errores, ...plan.umbral), aprendizaje: plan.aprendizaje });
  }

  private dibujarPuntos(n: number) {
    this.puntos = [];
    for (let i = 0; i < n; i++) {
      const c = this.add.circle(CX - ((n - 1) * 44) / 2 + i * 44, 128, 15, 0xffffff).setStrokeStyle(5, C.tinta);
      this.puntos.push(c);
    }
  }
  private marcarPunto(i: number) {
    this.puntos.forEach((p, j) => {
      p.setFillStyle(j < i ? C.hoja : j === i ? C.mango : 0xffffff);
      if (j === i && !reduceMotion()) this.tweens.add({ targets: p, scale: 1.35, duration: 200, yoyo: true });
    });
  }

  /** Componente principal: armar un nombre con letras. Devuelve los errores. */
  private armar(paso: Paso): Promise<number> {
    return new Promise(resolve => {
      const viejos: any[] = [];
      this.capa.each((o: any) => { viejos.push(o); if (o.list) viejos.push(...o.list); });
      this.tweens.killTweensOf(viejos);
      this.capa.removeAll(true);
      this.palabraActual = paso.palabra;
      const chars = [...paso.palabra];
      const pos = chars.map((c, i) => (c === ' ' ? -1 : i)).filter(i => i >= 0);
      let k = 0, errores = 0, fallosAqui = 0;
      const usadas = new Set(chars.map(c => norm(c)));
      const sobrantes = shuffle(ALFABETO.filter(l => !usadas.has(l) && !'kwqñ'.includes(l))).slice(0, paso.extra ?? 0);
      const valores = shuffle([...pos.map(i => chars[i]), ...sobrantes]);
      const sinVoz = paso.modelo === 'escuchar' && !Voz.disponible();
      const modo = sinVoz ? 'ojeada' : paso.modelo;

      // --- tira con instrucción, retrato y modelo ---
      const tira = this.add.container(0, 0);
      tira.add(panel(this, CX, Y_MODELO, 1180, 230));
      if (paso.retratoDe) tira.add(avatar(this, CX - 470, Y_MODELO + 6, paso.retratoDe, 150));
      tira.add(this.add.text(CX + 60, Y_MODELO - 52, paso.instruccion, txt(36, CSS.tinta, { align: 'center', wordWrap: { width: 900 } })).setOrigin(0.5));
      const zonaModelo = this.add.container(CX + 60, Y_MODELO + 40);
      tira.add(zonaModelo);
      this.capa.add(tira);
      aparecer(this, tira, 0, 0.9);
      const mostrarModelo = () => {
        zonaModelo.removeAll(true);
        zonaModelo.add(palabra(this, 0, 0, paso.palabra, Math.min(78, 760 / chars.length), 3));
      };
      if (modo === 'ver') mostrarModelo();
      if (modo === 'ojeada') {
        mostrarModelo();
        this.time.delayedCall(3000, () => { zonaModelo.removeAll(true); zonaModelo.add(this.add.text(0, 0, '¿Lo recuerdas?', txt(36, CSS.tintaSuave)).setOrigin(0.5)); });
      }
      if (modo === 'escuchar') {
        zonaModelo.add(this.add.text(0, 0, '¿Qué nombre es? Escucha…', txt(34, CSS.tintaSuave)).setOrigin(0.5));
        trasVoz(this, () => Voz.decir(`Arma el nombre ${paso.palabra}`), 400);
      }

      // --- ranuras ---
      const tamR = Math.min(116, 1180 / chars.length - 12);
      const pasoR = tamR + 12;
      const ranuras: { x: number; y: number; guia?: Phaser.GameObjects.Text }[] = [];
      chars.forEach((c, i) => {
        const x = CX - ((chars.length - 1) * pasoR) / 2 + i * pasoR;
        if (c === ' ') { ranuras.push({ x, y: Y_RANURAS }); return; }
        const g = this.add.graphics();
        g.fillStyle(0xffffff, 0.55).fillRoundedRect(x - tamR / 2, Y_RANURAS - tamR / 2, tamR, tamR, 10);
        g.lineStyle(4, C.tintaSuave, 0.7).strokeRoundedRect(x - tamR / 2, Y_RANURAS - tamR / 2, tamR, tamR, 10);
        g.lineStyle(7, C.tinta, 1).lineBetween(x - tamR / 2 + 6, Y_RANURAS + tamR / 2 + 10, x + tamR / 2 - 6, Y_RANURAS + tamR / 2 + 10);
        this.capa.add(g);
        let guiaTxt: Phaser.GameObjects.Text | undefined;
        if (paso.guiaLetras || (modo === 'escuchar' && i === pos[0])) {
          guiaTxt = this.add.text(x, Y_RANURAS - 4, c, txt(Math.round(tamR * 0.62), CSS.tinta)).setOrigin(0.5).setAlpha(0.22);
          this.capa.add(guiaTxt);
        }
        ranuras.push({ x, y: Y_RANURAS, guia: guiaTxt });
      });

      // --- abecedario de referencia ---
      const abc: Record<string, Phaser.GameObjects.Container> = {};
      const aw = 46, ag = 4;
      ALFABETO.forEach((l, i) => {
        const x = CX - ((ALFABETO.length - 1) * (aw + ag)) / 2 + i * (aw + ag);
        const usa = usadas.has(l);
        const c = this.add.container(x, Y_ABC);
        const g = this.add.graphics().fillStyle(usa ? 0xffffff : 0xffffff, usa ? 1 : 0.45).fillRoundedRect(-aw / 2, -26, aw, 52, 8);
        if (usa) g.fillStyle(C.mango, 1).fillRect(-aw / 2 + 4, 18, aw - 8, 5);
        c.add([g, this.add.text(0, -3, l, txt(28, usa ? CSS.tinta : 'rgba(34,38,75,0.45)')).setOrigin(0.5)]);
        this.capa.add(c); abc[l] = c;
      });
      const marcarAbcLista = (l: string) => {
        const c = abc[l]; if (!c) return;
        const g = c.list[0] as Phaser.GameObjects.Graphics;
        g.clear().fillStyle(C.hoja, 1).fillRoundedRect(-aw / 2, -26, aw, 52, 8);
        (c.list[1] as Phaser.GameObjects.Text).setColor('#FFFFFF');
        if (!reduceMotion()) this.tweens.add({ targets: c, scale: 1.3, duration: 160, yoyo: true });
      };

      // --- bandeja de letras ---
      const porFila = 11;
      const nf = valores.length;
      const filas = Math.ceil(nf / porFila);
      const enFila = Math.ceil(nf / filas);
      const tamF = Math.min(112, 1260 / enFila - 16);
      const fichas: Ficha[] = valores.map((ch, j) => {
        const fila = Math.floor(j / enFila), col = j % enFila;
        const n = Math.min(enFila, nf - fila * enFila);
        const x = CX - ((n - 1) * (tamF + 18)) / 2 + col * (tamF + 18);
        const y = Y_BANDEJA + fila * (tamF + 22) - (filas - 1) * 30;
        const f = new Ficha(this, x, y, ch, hash(paso.palabra) + j * 131 + 7, tamF);
        f.interactiva(t => intenta(t, t.letra));
        this.capa.add(f);
        if (!reduceMotion()) { const y0 = f.y; f.y = H + 120; this.tweens.add({ targets: f, y: y0, duration: 520, delay: 200 + j * 50, ease: 'Back.Out' }); }
        return f;
      });

      // --- botones ---
      const libres = () => fichas.filter(f => !f.usada);
      const necesaria = () => chars[pos[k]];
      const quitarPista = () => fichas.forEach(f => !f.usada && f.pista(false));
      const darPista = () => {
        const t = libres().find(f => f.letra === necesaria()) || libres().find(f => norm(f.letra) === norm(necesaria()));
        if (t) t.pista(true);
      };
      const bPista = botonIcono(this, W - 110, Y_RANURAS - 20, 'icono_foco', 112, () => {
        errores++; darPista(); guia().decir(`Busca la letra «${necesaria()}», ${dilaLetra(necesaria())}.`, { pose: 'piensa' });
      }, 'Pista');
      this.capa.add(bPista);
      if (modo === 'escuchar') this.capa.add(botonIcono(this, W - 110, Y_RANURAS + 170, 'icono_bocina', 112, () => Voz.decir(paso.palabra), 'Escuchar'));
      if (modo === 'ojeada') this.capa.add(botonIcono(this, W - 110, Y_RANURAS + 170, 'icono_flecha', 112, () => {
        mostrarModelo(); this.time.delayedCall(2500, () => zonaModelo.removeAll(true));
      }, 'Ver otra vez'));

      // --- lógica ---
      const coloca = (f: Ficha) => {
        const r = ranuras[pos[k]];
        r.guia?.destroy();
        f.pista(false);
        f.usada = true; f.disableInteractive(); f.levantar(false);
        this.capa.bringToTop(f);
        const escala = tamR / f.tam;
        this.tweens.add({ targets: f, x: r.x, y: r.y, scale: escala, angle: (Math.random() - 0.5) * 6, duration: 340, ease: 'Back.Out' });
        // pequeño arco: sube antes de caer
        if (!reduceMotion()) this.tweens.add({ targets: f.papel, y: -30, duration: 170, yoyo: true, ease: 'Quad.Out' });
        const l = norm(f.letra);
        Audio.sfx('sfx_colocar_letra', { volume: 0.8 });
        Audio.sfx('sfx_correcto', { volume: 0.55, detune: Math.min(k, 12) * 100 });
        k++; fallosAqui = 0; quitarPista();
        this.time.delayedCall(330, () => confeti(this, r.x, r.y, 10, false));
        if (!pos.slice(k).some(i => norm(chars[i]) === l)) marcarAbcLista(l);
        if (k >= pos.length) terminar();
      };
      const intenta = (f: Ficha, c: string) => {
        const nec = necesaria();
        if (!nec) return;
        if (c === nec) { coloca(f); return; }
        if (norm(c) === norm(nec)) {
          if (c.toLowerCase() === nec.toLowerCase()) {
            // misma letra, mayúscula/minúscula diferente: no cuenta como error
            const otra = libres().find(t => t.letra === nec);
            if (otra) {
              f.sacudir(); Audio.sfx('sfx_toque');
              guia().decir(nec === nec.toUpperCase() ? `¡Casi! Los nombres empiezan con mayúscula. Busca la «${nec}» grande.` : `¡Casi! Aquí va la «${nec}» pequeña.`, { pose: 'piensa' });
              return;
            }
            coloca(f); return;
          }
          f.sacudir(); errores++; Audio.sfx('sfx_error');
          guia().decir(`Esa es la «${c}». Aquí va la «${nec}», ${dilaLetra(nec)}.`, { pose: 'piensa' });
          return;
        }
        f.sacudir(); errores++; fallosAqui++; Audio.sfx('sfx_error');
        guia().decir(`Esa es la «${c}», ${dilaLetra(c)}. Busca la «${nec}», ${dilaLetra(nec)}.`, { pose: 'piensa' });
        if (fallosAqui >= 3) darPista();
      };
      const terminar = async () => {
        this.teclado = null;
        fichas.forEach(f => f.disableInteractive());
        await espera(380);
        if (!this.vivo) return;
        guia().decir(`¡${paso.palabra}!`, { pose: 'feliz' });
        Audio.sfx('sfx_tijeras', { volume: 0.7 });
        fichas.filter(f => f.usada).sort((a, b) => a.x - b.x).forEach((f, i) => {
          if (!reduceMotion()) this.tweens.add({ targets: f, y: f.y - 26, duration: 200, delay: i * 70, yoyo: true, ease: 'Quad.Out' });
        });
        fichas.filter(f => !f.usada).forEach(f => this.tweens.add({ targets: f, alpha: 0, y: f.y + 40, duration: 300 }));
        confeti(this, CX, Y_RANURAS, 40, false);
        trasVoz(this, () => resolve(errores), 900, 5000);
      };
      this.teclado = (e: KeyboardEvent) => {
        if (e.key.length !== 1 || !/[a-zñáéíóúü]/i.test(e.key)) return;
        const nec = necesaria(); if (!nec) return;
        if (norm(e.key) === norm(nec)) {
          const t = libres().find(f => f.letra === nec) || libres().find(f => norm(f.letra) === norm(nec));
          if (t) coloca(t);
        } else {
          const t = libres().find(f => norm(f.letra) === norm(e.key));
          errores++; Audio.sfx('sfx_error'); t?.sacudir();
          guia().decir(`Esa es la «${e.key}». Busca la «${nec}», ${dilaLetra(nec)}.`, { pose: 'piensa' });
        }
      };
    });
  }
}
