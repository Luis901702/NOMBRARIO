# Nombrario 2.0 · la Isla de los Nombres (muestra)

Juego 001 del catálogo NEM · Fase 3 · 1.º de primaria · Lenguajes.
Rediseño con Phaser 4 + TypeScript + Vite. **La parte pedagógica es la misma del original** (`referencia_original/`).

## Jugar
- **Doble clic en `INICIAR.bat`** → abre `http://localhost:47001` (servidor sin dependencias, solo necesita Node).
- **Sin servidor:** abre `dist-unico/Nombrario.html` en Chrome o Edge (todo va dentro del archivo, ~11 MB).

## Qué incluye esta muestra
Portada, alta de jugador, historia, mapa de la isla y **Misión 1 · Taller de recortes (niveles 1, 2 y 3)** con resultados, estrellas, conchas e insignias.
Las misiones 2 a 4 aparecen en el mapa y se desbloquean, pero todavía no se pueden jugar.

## Kit de papel (versión 2.1)
- **Fondos por código:** cielo, mar, olas, nubes, papel picado, mesa, tapete y textura de papel se dibujan con Phaser (`src/ui/papel.ts`, `src/ui/escenarios.ts`). No pesan nada y se adaptan a cualquier tamaño.
- **Sprites en SVG:** Tuga, avatares, lugares, iconos e isla se vectorizan desde el arte (`npm run vectores` → `src/recursos/svg/`). Se ven nítidos en cualquier pantalla.
- **Responsive real:** el juego toma la proporción de la pantalla (sin barras). Horizontal: Tuga a la izquierda. Vertical: Tuga abajo y la isla girada. En celular la interfaz se agranda. Al girar el dispositivo a media palabra, el progreso se conserva.
- Probado en PC 16:9, tablet 4:3, tablet vertical, celular vertical y celular horizontal, con el flujo completo hasta el resultado.
- Peso de `dist/`: ~9.5 MB (JS 1.4 MB, SVG 3 MB, audio ogg+mp3 4.9 MB; el navegador descarga solo un formato de audio).

## Video tutorial
Doble clic en `GRABAR_VIDEO.bat`: graba en una sola toma en vivo el video «Cómo se juega, paso a paso» con tu GPU. Detalles en `herramientas/video/LEEME.md`.

## Desarrollar (en Windows)
```
npm install
npm run dev          # http://localhost:48001 con recarga en vivo
npm run build        # -> dist/
npm run build:unico  # -> dist-unico/index.html (renómbralo a Nombrario.html)
```

## Agregar o cambiar arte y audio
1. Deja el PNG o WAV en `assets/arte/...` o `assets/audio/...` con el nombre de `PROMPTS_ARTE_Y_MUSICA.md`.
2. Ejecuta `npm run assets` (Python 3 + Pillow + numpy + scipy, y ffmpeg):
   - quita el fondo blanco (solo el conectado al borde: los blancos internos se conservan),
   - corta las hojas de sprites (avatares, recortes, iconos, plantas, Tuga),
   - normaliza el audio y lo convierte a `.ogg` (repite sin huecos) y `.mp3` (respaldo para Safari).
3. Recompila. Lo que falta usa un provisional automáticamente (por ejemplo `lugar_correos`).

## Estructura
```
src/core/     escala.ts (responsive), datos.ts (contenido pedagógico), estado.ts (guardado y reglas), voz.ts, audio.ts, recursos.ts
src/ui/       estilo, papel (kit por código), escenarios, layout, componentes (botón de papel, letra de collage, panel, confeti), barra superior y ajustes
src/escenas/  Arranque, Portada, Jugador, Historia, Mapa, Taller, Resultado, Guia (Tuga), Telon (transición)
herramientas/ procesar_assets.py, procesar_audio.py, vectorizar.py, servir.mjs
```
El guardado usa la misma clave (`nombrario_isla_v1`) y formato que el original.
