# Video tutorial «Cómo se juega, paso a paso» (en progreso)

Graba el juego real cuadro por cuadro con Playwright (reloj falso → 30 fps exactos), con una manita que
muestra cada toque y subtítulos en una franja inferior. Cada escena sale en su propio MP4 y al final
`mezclar.py` une todo y arma el audio con la música y los efectos del juego en sus tiempos exactos.

- `overlay.js`  se inyecta en la página: juego de 1920x900 + franja de 180 px, azar con semilla, voz simulada, registro de sonidos.
- `motor.py`    grabadora (cuadros, mano, subtítulos, tarjetas fijas).
- `guion.py`    guion: Empezar → Nivel 1 → Nivel 2 → Nivel 3 → cierre.
- `mezclar.py`  audio + unión + capítulos → `Nombrario_tutorial.mp4`.

Requisitos: servir `dist/` en http://localhost:8765, Python 3 + playwright + numpy, ffmpeg, Chrome.
Usa `?render=canvas` porque sin GPU el renderizador Canvas es ~10x más rápido.

## Estado (7 dic 2026)
- Grabados: título, Empezar, Nivel 1. Falta: Nivel 2, Nivel 3, cierre y mezcla.
- Pendiente: en el Nivel 1 el subtítulo no cambia mientras se arman los nombres de los amigos (revisar `decir`).
- Idea: grabar en una PC con GPU (WebGL real) para que sea mucho más rápido.
