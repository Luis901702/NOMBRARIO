// Acceso global al juego, a Tuga y a la navegación entre escenas.
import type Phaser from 'phaser';
import type { Guia } from '../escenas/Guia';
import type { Telon } from '../escenas/Telon';
import { Voz } from './voz';
import { espera } from './util';

let juego: Phaser.Game;
export const registrarJuego = (g: Phaser.Game) => { juego = g; };
export const guia = () => juego.scene.getScene('Guia') as Guia;
const telon = () => juego.scene.getScene('Telon') as Telon;
const PERMANENTES = ['Guia', 'Telon'];

let navegando = false;
/** Cambia de pantalla con la hoja de papel. */
export async function irA(key: string, data: object = {}) {
  if (navegando) return;
  navegando = true;
  Voz.callar();
  guia()?.callar();
  await telon().cubrir();
  for (const s of juego.scene.getScenes(true)) if (!PERMANENTES.includes(s.scene.key)) s.scene.stop();
  juego.scene.start(key, data);
  await espera(80);
  navegando = false;
  await telon().descubrir();
}

/** Ejecuta fn cuando Tuga termina de hablar, sólo si la escena sigue activa. */
export function trasVoz(scene: Phaser.Scene, fn: () => void, min = 600, max = 30000) {
  const t0 = Date.now();
  Promise.race([Voz.fin(), espera(max)])
    .then(() => espera(Math.max(450, min - (Date.now() - t0))))
    .then(() => { if (scene.sys.isActive()) fn(); });
}
