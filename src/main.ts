import Phaser from 'phaser';
import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/600.css';
import { W, H, C } from './ui/estilo';
import { registrarJuego } from './core/juego';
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
  // La fuente debe estar lista antes de crear textos en el canvas
  try {
    await Promise.race([
      Promise.all([document.fonts.load('600 40px Fredoka', 'Ñañá'), document.fonts.load('500 40px Fredoka', 'Ñañá')]),
      new Promise(r => setTimeout(r, 2500)),
    ]);
  } catch { /* seguimos con la fuente de respaldo */ }

  const juego = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'juego',
    width: W,
    height: H,
    backgroundColor: C.marOsc,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    render: { antialias: true, roundPixels: false },
    input: { activePointers: 2 },
    audio: { disableWebAudio: false },
    // el orden importa: Guia y Telon se dibujan encima de todo
    scene: [Arranque, Portada, Jugador, Historia, Mapa, Taller, Resultado, Guia, Telon],
  });
  registrarJuego(juego);
  (window as any).__nombrario = juego; // para depurar desde la consola
  document.addEventListener('visibilitychange', () => { if (document.hidden) Voz.callar(); });
}

iniciar();
