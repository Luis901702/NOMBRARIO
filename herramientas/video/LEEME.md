# Video tutorial «Cómo se juega, paso a paso»

Doble clic en **`GRABAR_VIDEO.bat`** (en la raíz del proyecto).

- La primera vez instala `playwright-core` y `ffmpeg-static` (unos 80 MB, solo una vez).
- Abre tu Chrome (o Edge si no hay Chrome) con tu GPU y el juego se juega solo siguiendo el guion.
- Graba **una sola toma en vivo** a 30 fps, de corrido, como cualquier tutorial: la manita muestra
  cada toque, la franja de abajo lleva los subtítulos y las tarjetas de capítulo salen encima del juego.
- Al terminar arma el audio con la música y los efectos del juego en sus tiempos reales, más la
  **voz de Tuga** con la voz en español de Windows (si está instalada; si no, queda con subtítulos).
- Resultado: `video_tutorial/Nombrario_tutorial.mp4` (~3.5 min, 1920x1080, con capítulos).

Mientras graba: no minimices la ventana ni la uses. Dura unos 4 minutos.

Opciones: `GRABAR_VIDEO.bat --navegador msedge` · `--canvas` (equipos sin GPU) · `--ventana-oculta`.

El guion está al final de `grabar.mjs` (sección GUION): textos de subtítulos, pausas y velocidad de la manita.
Los nombres salen siempre iguales (azar con semilla), así cada grabación es repetible.
