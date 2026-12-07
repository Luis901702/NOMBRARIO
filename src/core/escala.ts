// Tamaño del juego adaptado a la proporción REAL de la pantalla (sin barras).
// El lado menor mide 1080 unidades (760 en celulares): horizontal 16:9 -> 1920x1080,
// tablet 4:3 -> 1440x1080, celular vertical -> 1080x2340. Todo se acomoda en esas unidades.
import Phaser from 'phaser';

export const LADO_MENOR = 1080;
/** En celulares (lado menor < 600 px) usamos menos unidades: todo se ve ~1.4x más grande
    y los botones superan los 48 px que pide la especificación. */
export const LADO_MENOR_CELULAR = 760;

export function tamanoJuego(w = window.innerWidth, h = window.innerHeight): [number, number] {
  const menor = Math.max(1, Math.min(w, h));
  const k = (menor < 600 ? LADO_MENOR_CELULAR : LADO_MENOR) / menor;
  return [Math.round(w * k), Math.round(h * k)];
}

export interface Dims { W: number; H: number; vertical: boolean; cx: number; cy: number; }
export function dims(scene: Phaser.Scene): Dims {
  const W = scene.scale.width, H = scene.scale.height;
  return { W, H, vertical: H > W * 1.05, cx: W / 2, cy: H / 2 };
}

let juego: Phaser.Game | null = null;
export function activarEscala(g: Phaser.Game) {
  juego = g;
  let t: number | undefined;
  const ajustar = () => {
    const [w, h] = tamanoJuego();
    if (g.scale.width !== w || g.scale.height !== h) g.scale.setGameSize(w, h);
  };
  const diferido = () => { clearTimeout(t); t = window.setTimeout(ajustar, 140); };
  window.addEventListener('resize', diferido);
  window.addEventListener('orientationchange', diferido);
  window.visualViewport?.addEventListener('resize', diferido);
}

/** Llama fn (con retardo) cada vez que cambia el tamaño; se desconecta sola al cerrar la escena. */
export function alRedimensionar(scene: Phaser.Scene, fn: () => void) {
  let t: number | undefined;
  const h = () => { clearTimeout(t); t = window.setTimeout(() => { if (scene.sys.isActive()) fn(); }, 60); };
  scene.scale.on('resize', h);
  scene.events.once('shutdown', () => { clearTimeout(t); scene.scale.off('resize', h); });
}

export const escalaActual = () => juego?.scale;
