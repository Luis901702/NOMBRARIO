import Phaser from 'phaser';
import '@fontsource/fredoka/latin-500.css';
import '@fontsource/fredoka/latin-600.css';
import '@fontsource/andika/latin-400.css';
import '@fontsource/andika/latin-700.css';
import { C } from './ui/estilo';
import { registrarJuego } from './core/juego';
import { activarEscala, tamanoJuego } from './core/escala';
import { Arranque } from './escenas/Arranque';
import { Portada } from './escenas/Portada';
import { Jugador } from './escenas/Jugador';
import { Historia } from './escenas/Historia';
import { Mapa } from './escenas/Mapa';
import { Taller } from './escenas/Taller';
import { Resultado } from './escenas/Resultado';
import { Guia } from './escenas/Guia';
import { Telon } from './escenas/Telon';
import { Voz } from './core/voz';

async function iniciar() {
  // Las fuentes deben estar listas antes de crear textos en el canvas
  try {
    await Promise.race([
      Promise.all([
        document.fonts.load('600 40px Fredoka', 'Ñañá'), document.fonts.load('500 40px Fredoka', 'Ñañá'),
        document.fonts.load('700 40px Andika', 'Ñañágá'), document.fonts.load('400 40px Andika', 'Ñañágá'),
      ]),
      new Promise(r => setTimeout(r, 2500)),
    ]);
  } catch { /* seguimos con la fuente de respaldo */ }

  const [w, h] = tamanoJuego();
  // ?render=canvas fuerza el renderizador Canvas (útil para grabar el video tutorial sin GPU)
  const params = new URLSearchParams(location.search);
  const juego = new Phaser.Game({
    type: params.get('render') === 'canvas' ? Phaser.CANVAS : Phaser.AUTO,
    parent: 'juego',
    width: w,
    height: h,
    backgroundColor: C.marOsc,
    // El tamaño del juego sigue la proporción de la pantalla (ver core/escala.ts): FIT ya no deja barras.
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    render: { antialias: true, roundPixels: false, powerPreference: 'low-power' },
    input: { activePointers: 2 },
    // el orden importa: Guia y Telon se dibujan encima de todo
    scene: [Arranque, Portada, Jugador, Historia, Mapa, Taller, Resultado, Guia, Telon],
  });
  registrarJuego(juego);
  activarEscala(juego);
  (window as any).__nombrario = juego; // para depurar desde la consola
  document.addEventListener('visibilitychange', () => { if (document.hidden) Voz.callar(); });
}

iniciar();
