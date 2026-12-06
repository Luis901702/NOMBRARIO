# Nombrario 2.0 · Prompts de arte, música y sonido

Juego 001 · Fase 3 · 1.º de primaria · Lenguajes. **No cambia nada pedagógico**: mismas 4 misiones y 12 niveles. Esto es solo la piel del juego.

---

## 0. Reglas para generar (léelas antes)

1. **Orden de prioridad:** genera primero todo lo que dice **P1**. Con eso armo la muestra completa (portada, mapa, Taller de recortes nivel 1). Después P2 y P3.
2. **Cada prompt = PROMPT + SUFIJO.** Copia el prompt del asset y pégale al final el sufijo que indique (sección 1.3). Sin el sufijo, las imágenes no van a combinar entre sí.
3. **Consistencia:** genera primero `A1 style_board` y `C1 tuga_ficha`. Úsalos como **imagen de referencia de estilo / personaje** en todo lo demás (style reference, image prompt o la función equivalente de tu generador).
4. **Cero texto en las imágenes.** Las letras y nombres las dibuja el juego, así puede escribir cualquier nombre del grupo. Si una imagen sale con letras falsas, regénérala.
5. **Fondo de sprites:** si tu generador permite **fondo transparente**, úsalo. Si no, **fondo blanco liso** y yo los recorto.
6. **Fondos (escenas y mapa):** 16:9, mínimo 2560×1440. **Lo importante dentro del 75 % central**, porque las tablets 4:3 recortan los lados.
7. **Nombres de archivo:** exactamente como vienen aquí, en la carpeta indicada. Imágenes en PNG. Audio en WAV (o MP3 320 kbps); yo convierto a OGG/M4A ligeros.
8. **Licencia:** el juego va a circular en escuelas. Genera con un plan que permita **uso comercial** (en música y voz esto sí importa).

---

## 1. Dirección de arte: «Diorama de papel recortado»

### 1.1 Por qué este estilo
La identidad del juego ya es el collage: letras recortadas, papel con cinta. La llevamos a un **diorama de papel en capas**: cada capa de papel es una capa de parallax real en el juego, con sombras suaves entre capas. Eso le da profundidad sin cambiar la idea. El toque mexicano viene del papel picado, la textura de amate, los colores de arte popular y la flora del Pacífico (palmeras, bugambilia, hibisco).

### 1.2 Paleta (se queda la del juego actual)
| Nombre | Hex | Uso |
|---|---|---|
| Mar | `#0F7C8A` | agua, botones secundarios |
| Mar oscuro | `#0A5C67` | sombras de agua |
| Espuma | `#CFF3EE` | cielo, espuma |
| Arena | `#FFE9B0` | playa, papel |
| Hibisco | `#E5487A` | acentos, alertas suaves |
| Mango | `#FFA928` | botón principal, Tuga |
| Hoja | `#2FA35A` | vegetación, aciertos |
| Tinta | `#22264B` | contornos y texto |

**Sí:** contornos tinta finos y algo irregulares, papel con fibra visible, bordes rasgados, luz cálida desde arriba a la izquierda y sombras suaves hacia abajo a la derecha.
**No:** 3D plástico, fotorrealismo, neón, anime, degradados brillantes, texto.

### 1.3 Sufijos (cópialos tal cual)

**SUFIJO-FONDO** (para escenas y mapa):
```
layered cut-paper diorama illustration, handmade craft paper with visible fiber texture, slightly torn deckled edges, soft realistic drop shadows between paper layers creating depth, warm tropical morning light from top-left, Mexican folk-art color palette (teal #0F7C8A, sand #FFE9B0, hibiscus pink #E5487A, mango orange #FFA928, leaf green #2FA35A, navy ink #22264B), children's picture-book style, cheerful and calm, uncluttered, no text, no letters, no numbers, no watermark, 16:9
```

**SUFIJO-SPRITE** (para personajes y objetos sueltos):
```
cut-paper craft style, handmade paper with visible fiber texture, thin slightly irregular navy ink outline #22264B, subtle layered paper depth, Mexican folk-art color palette (teal #0F7C8A, sand #FFE9B0, hibiscus pink #E5487A, mango orange #FFA928, leaf green #2FA35A), children's picture-book style, single isolated subject, centered, full subject visible with generous margin, transparent background (or plain solid white background), no cast shadow on the background, no text, no letters, no watermark
```

---

## 2. Arte · lista y prompts

Carpeta base: `nombrario/assets/arte/`

### A · Referencia — carpeta `referencia/`

**A1 · `style_board.png`** · 2048×2048 · **P1**
```
style board for a children's educational game set on a tropical Mexican island, grid of sample elements: a palm tree, a hibiscus flower, a small wooden dock, a wave, a paper-cut cloud, a strip of colorful papel picado, a wooden sign without text, a seashell, swatches of colored craft paper; all made of layered cut paper
```
\+ SUFIJO-FONDO (cambia «16:9» por «square»)

### B · Portada y mapa — carpeta `fondos/`

**B1 · `portada_fondo.png`** · 2560×1440 · **P1**
```
title screen background: a small lush tropical island seen from the sea, gentle turquoise waves in layered paper in the foreground, palm trees and a little wooden dock, colorful papel picado garlands strung between two palm trees, large calm open sky area in the upper center left empty for a game logo
```
\+ SUFIJO-FONDO

**B2 · `mapa_cielo.png`** · 2560×1440 · **P1**
```
simple sky backdrop made of layered paper, soft gradient from pale mint #CFF3EE at the horizon to light teal at the top, a round mango-orange paper sun in the upper right, no clouds, no land, minimal
```
\+ SUFIJO-FONDO

**B3 · `mapa_mar.png`** · 2560×1440 · **P1**
```
top-down view of a calm tropical ocean made of overlapping layers of teal and turquoise cut paper, gentle wave patterns, small white foam paper curls, seamless and evenly distributed, no land, no boats
```
\+ SUFIJO-FONDO (agrega «seamless tileable pattern»)

**B4 · `mapa_isla.png`** · 2560×1600 · **P1**
```
top-down storybook map of one rounded tropical island, layered cut paper: sandy beach ring, green jungle patches, a few palm trees, a winding sandy footpath that connects four empty round clearings (one in the upper-left area, one in the upper-right area, one in the lower-left area, and one at a beach on the lower-right shore), the clearings are empty flat sand with no buildings, island surrounded by transparent or plain white background
```
\+ SUFIJO-SPRITE (es la isla sola; el mar va debajo, en B3)

**B5 · `nube_01.png`, `nube_02.png`, `nube_03.png`** · 1024×512 · **P1**
```
one fluffy cloud made of two or three stacked layers of white and pale mint cut paper, soft and rounded   (variant: small / wide / tall)
```
\+ SUFIJO-SPRITE

**B6 · `palmera_01.png`, `palmera_02.png`** · 1024×1024 · **P1**
```
one tropical palm tree made of cut paper, curved brown trunk with paper texture rings, bright green fronds   (variant 02: shorter, with coconuts, leaning the other way)
```
\+ SUFIJO-SPRITE

**B7 · `papel_picado.png`** · 2048×512 · P2
```
horizontal garland of five Mexican papel picado flags hanging from a string, each flag a different color (pink, orange, green, teal, yellow), intricate cut patterns of flowers, birds and stars, no letters
```
\+ SUFIJO-SPRITE

**B8 · `vegetacion_hoja.png`** · 2048×2048 · P2
```
sprite sheet of 6 separate tropical plants in a 3x2 grid with space between them: a bougainvillea bush, a hibiscus bush, a fern, a small agave, a cluster of rocks, a beach shell group
```
\+ SUFIJO-SPRITE

### C · Tuga, la guía — carpeta `tuga/`

**Descripción fija (pégala en TODOS los prompts de Tuga):**
```
Tuga, a friendly cartoon sea turtle guide for a children's game, standing upright on her back flippers, chibi proportions about 2.5 heads tall, rounded leaf-green paper shell with hexagonal patches in darker green, light green skin, big round kind eyes with a white sparkle, rosy cheeks, small mango-orange sun hat, a small teal satchel across her body full of colorful paper letters
```

**C1 · `tuga_ficha.png`** · 2048×1024 · **P1** (referencia, no se usa en el juego)
```
[DESCRIPCIÓN FIJA], character turnaround reference sheet: front view, three-quarter view, side view, back view, all same scale in a row
```
\+ SUFIJO-SPRITE

**C2 · Poses** · 1024×1024 cada una · **P1** · misma escala y encuadre (cuerpo completo, mirando a la derecha 3/4)
| Archivo | Agregar al prompt |
|---|---|
| `tuga_neutral.png` | `standing relaxed, gentle smile, mouth closed` |
| `tuga_parpadeo.png` | `exactly the same pose as neutral but with eyes closed (blinking)` |
| `tuga_habla.png` | `standing relaxed, mouth open as if talking happily` |
| `tuga_feliz.png` | `celebrating, both flippers raised in the air, big open smile, eyes happy` |
| `tuga_pensando.png` | `one flipper on chin, head tilted, curious thinking face` |
| `tuga_senala.png` | `pointing forward and to the right with one flipper, encouraging smile` |
| `tuga_saluda.png` | `waving hello with one flipper, cheerful` |

Prompt: `[DESCRIPCIÓN FIJA], [pose de la tabla]` + SUFIJO-SPRITE + **usa C1 como referencia de personaje**.

### D · Lugares del mapa — carpeta `lugares/`
1024×1024 cada uno · vista 3/4 desde arriba · **P1** · se ven sobre los claros de B4.

**D1 · `lugar_taller.png`**
```
a small craft workshop hut with a palapa thatched roof, a big wooden sign shaped like scissors (no text), colorful paper scraps and a pair of giant scissors leaning by the door, three-quarter top-down view
```
**D2 · `lugar_muelle.png`**
```
a small wooden pier on a sandy beach with a tiny fisherman's hut, a little sailboat tied to the pier, a life ring, three-quarter top-down view
```
**D3 · `lugar_correos.png`**
```
a small cheerful post office house painted teal with a pink door, a big round mailbox in front, an envelope-shaped sign (no text), three-quarter top-down view
```
**D4 · `lugar_biblioteca.png`**
```
a small round library building whose roof looks like a stack of giant books, round windows, a reading bench outside, three-quarter top-down view
```
\+ SUFIJO-SPRITE en los cuatro. (El estado «bloqueado» lo hago en código: gris y punteado.)

### E · Fondos de cada misión — carpeta `escenas/`
2560×1440 · **regla clave:** detalle en las orillas, **centro tranquilo y con poco contraste**, porque ahí van las letras y los botones.

| Archivo | Prioridad | Prompt |
|---|---|---|
| `escena_taller.png` | **P1** | `inside a cozy island craft workshop, front view of a big wooden worktable that fills the bottom half, a large empty cream paper mat in the center of the table, craft supplies only at the edges: scissors, glue jars, colored paper stacks, paintbrushes, a window with palm leaves at the top corners` |
| `escena_muelle.png` | P2 | `a wooden pier at the edge of the bottom of the frame, calm turquoise sea and horizon, open empty water in the center, seagulls far away, a lighthouse small at the far right edge` |
| `escena_correos.png` | P2 | `inside a small island post office, walls of wooden pigeonhole mail slots on the left and right edges, a long wooden counter along the bottom, calm plain teal wall in the center` |
| `escena_biblioteca.png` | P2 | `inside a warm cozy library, tall bookshelves on the left and right edges, a round woven rug at the bottom center, warm light from a round window, open calm space in the center` |
| `escena_resultado.png` | **P1** | `a beach celebration at golden hour, papel picado garlands across the top, palm trees at both edges, soft sparkles, open calm sky in the center` |

\+ SUFIJO-FONDO

### F · Avatares de niñas y niños — carpeta `avatares/`
Hoy los retratos son SVG generados por código. Los cambio por **24 retratos de papel**: el juego le asigna uno fijo a cada nombre, incluidos los nombres del grupo que escriba el maestro.

**F1–F4 · `avatares_hoja_01.png` … `avatares_hoja_04.png`** · 2048×1365 · **P1** (las 4 hojas)
```
character sheet of 6 separate head-and-shoulders portraits of cheerful Mexican children aged 6 to 7, arranged in a 3x2 grid with space between them, each portrait inside its own circle of cream paper, friendly smiles, diverse skin tones from light to dark brown, [VARIACIÓN]
```
\+ SUFIJO-SPRITE

Variaciones (una por hoja):
- **Hoja 01:** `girl with two braids and ribbons; boy with short spiky hair; girl with a high bun; boy with round glasses; girl with curly hair and a flower clip; boy with a cap`
- **Hoja 02:** `girl with a long ponytail; boy with curly hair; girl with short bob and bangs; boy with a buzz cut; girl with glasses and pigtails; boy with wavy hair and a hibiscus shirt`
- **Hoja 03:** `girl with a headband; boy with messy hair; girl with a single side braid; boy with a straw hat; girl with very curly afro hair; boy with freckles and side-part hair`
- **Hoja 04:** `girl with a traditional embroidered blouse and braids; boy with a striped shirt; girl with a short pixie cut; boy with a bandana; girl with a beanie; boy with long hair tied back`

Yo las recorto en 24 archivos.

### G · Objetos — carpeta `props/`
1024×1024 salvo indicación · SUFIJO-SPRITE en todos.

| Archivo | Prioridad | Prompt |
|---|---|---|
| `recortes_papel_hoja.png` | **P1** · 2048×1536 | `sprite sheet of 12 separate torn pieces of colored craft paper arranged in a 4x3 grid with space between them, each roughly square with irregular torn edges, colors: white, butter yellow, mint, pink, light green, peach, lavender, navy, hibiscus pink, teal, mango orange, sand, completely blank with no marks` **← las letras de collage van encima. Es el asset más importante.** |
| `barco.png` | P2 | `side view of a small wooden sailboat with a hibiscus-pink hull and one large completely blank white triangular sail with no markings, empty deck, floating on a little paper wave` |
| `buzon_cerrado.png` / `buzon_abierto.png` | P2 | `a cute round-top mailbox on a wooden post, teal body, small pink flag lowered` / `same mailbox with the pink flag raised and the little door open showing envelopes` |
| `sobre.png` | P2 | `a blank cream paper envelope, front view, a small colorful stamp with a palm tree in the top right corner, large empty area in the center` |
| `util_lapiz.png`, `util_cuaderno.png`, `util_mochila.png`, `util_colores.png`, `util_regla.png` | P2 | `a yellow pencil` / `a teal school notebook with a blank white label on the cover` / `a pink school backpack` / `a box of colored pencils` / `a light green ruler` (uno por archivo) |
| `etiqueta.png` | P2 | `a blank cream paper tag with a small hole and a piece of string, empty` |
| `carta_dorso.png` / `carta_frente.png` | P2 · 512×683 | `back of a memory game card, teal with a seashell pattern` / `front of a blank memory game card, plain cream paper with a thin decorative border, empty center` |
| `libro_cerrado.png` / `libro_abierto.png` | P2 | `a thick storybook with a mango-orange cover, decorative border, large blank area in the center of the cover` / `an open storybook seen from above, two blank cream pages` |
| `estante.png` | P2 · 2048×512 | `a long horizontal wooden bookshelf plank with brackets, empty, front view` |
| `isla_zona.png` | P2 | `a small round sandbar island with one tiny palm tree, top-down three-quarter view, empty sand in the center` |
| `concha.png` | **P1** · 512×512 | `a single pink scallop seashell` |
| `estrella_llena.png` / `estrella_vacia.png` | **P1** · 512×512 | `a five-pointed star cut from mango-orange paper, glossy` / `the same star shape in pale beige paper, dull, empty` |
| `medalla_base.png` | P2 | `a round medal badge cut from golden paper with two ribbons hanging below (pink and teal), plain empty center, dashed stitch ring` |

### H · Interfaz — carpeta `ui/`

| Archivo | Prioridad | Prompt + sufijo |
|---|---|---|
| `textura_papel.png` | **P1** · 1024×1024 | `seamless tileable texture of cream handmade paper with subtle fibers, flat even lighting, no shadows, no objects` (sin sufijo) |
| `panel_papel.png` | **P1** · 1536×1024 | `a large rectangular sheet of cream craft paper with slightly torn edges, flat, empty, two strips of yellow washi tape at the top corners` + SUFIJO-SPRITE |
| `cinta_washi_hoja.png` | P2 · 2048×1024 | `sprite sheet of 6 separate short strips of washi tape in a 3x2 grid, semi-transparent, colors yellow, pink, mint, with tiny patterns of dots and stripes` + SUFIJO-SPRITE |
| `iconos_hoja.png` | **P1** · 2048×2048 | `sprite sheet of 9 separate simple game UI icons made of cut paper in a 3x3 grid with space between them, each on a cream paper circle: folded treasure map, gear, medal with ribbon, speaker with sound waves, light bulb, padlock, small house, right arrow, five-point star` + SUFIJO-SPRITE |
| `confeti_hoja.png` | P2 · 1024×1024 | `sprite sheet of 16 tiny separate paper confetti pieces in a 4x4 grid: rectangles, circles, little stars, tiny papel picado flags, in pink, orange, green, teal and yellow` + SUFIJO-SPRITE |

---

## 3. Música

Carpeta: `nombrario/assets/audio/musica/` · Recomiendo **ElevenLabs Music** (o el generador que uses, siempre con licencia comercial).

### 3.1 Reglas de toda la música (pégalas al final de cada prompt)
```
instrumental only, no vocals, no lyrics, warm Mexican tropical folk instrumentation, children's game background music, soft and uncluttered mix that leaves space for a narrator's spoken voice, sparse gentle melody, no loud drums, no sudden changes, seamless loop: starts and ends on the same chord at the same energy, no fade-in, no fade-out, no intro, no ending
```
**Por qué:** Tuga habla mucho y el niño necesita escuchar bien el sonido de las letras. Música densa = peor aprendizaje. Además el juego baja la música sola cuando Tuga habla.

**Tonalidad y tempo comunes:** fa mayor (F major), entre 88 y 100 BPM. Así los cambios de pantalla, que hacen crossfade, no chocan.

### 3.2 Pistas

| # | Archivo | Duración | Prioridad | Prompt (+ reglas 3.1) |
|---|---|---|---|---|
| M1 | `musica_portada.wav` | 60–90 s | **P1** | `main theme for a cheerful island adventure about names and letters, bright marimba melody, nylon-string guitar strumming, light shaker, soft flute answering the marimba, happy and welcoming, F major, 96 BPM` |
| M2 | `musica_mapa.wav` | 90 s | **P1** | `calm exploration music for walking around a sunny tropical island, gentle marimba arpeggios, soft jarana guitar, light hand percussion, distant warm pad, curious and relaxed, F major, 92 BPM` |
| M3 | `musica_taller.wav` | 90 s | **P1** | `playful focused music for a craft workshop where children cut and paste paper letters, pizzicato strings, kalimba, light wooden percussion like a ticking clock, a little glockenspiel sparkle, concentrated but fun, F major, 96 BPM` |
| M4 | `musica_muelle.wav` | 90 s | P2 | `gentle seaside sea-shanty feel in 6/8, nylon guitar and requinto, soft accordion pads, marimba, rocking like a boat, sunny and friendly, F major, 90 BPM` |
| M5 | `musica_correos.wav` | 90 s | P2 | `bouncy cheerful music for a busy little post office, pizzicato strings, woodblock, light ukulele, clarinet staccato melody, quick and organized but soft, F major, 100 BPM` |
| M6 | `musica_biblioteca.wav` | 90 s | P2 | `calm warm music for a cozy library, music box, celesta, soft piano, gentle nylon guitar, peaceful and proud, F major, 88 BPM` |

### 3.3 Jingles cortos (estos **no** son loop: quítales la línea «seamless loop…» de las reglas)

| # | Archivo | Duración | Prioridad | Prompt |
|---|---|---|---|---|
| J1 | `jingle_nivel_completo.wav` | 6–8 s | **P1** | `short triumphant celebration jingle for completing a level in a children's game, marimba and bright brass fanfare, shaker, rising ending on a happy chord, F major, instrumental` |
| J2 | `jingle_insignia.wav` | 4 s | P2 | `short magical sparkle jingle for earning a badge, glockenspiel and celesta arpeggio upward, soft chime at the end, instrumental` |
| J3 | `jingle_mision_nueva.wav` | 3 s | P2 | `short curious musical cue announcing a new place unlocked, marimba two-note rise and flute trill, instrumental` |

---

## 4. Ambientes (sonido, sin música) — carpeta `ambiente/`
Prompts para generador de efectos (ElevenLabs Sound Effects). Loop de 30–60 s, **muy suaves**.

| Archivo | Prioridad | Prompt |
|---|---|---|
| `ambiente_isla.wav` | **P1** | `gentle tropical beach ambience, soft small waves on sand, distant seagulls, light breeze through palm leaves, peaceful, seamless loop` |
| `ambiente_muelle.wav` | P2 | `calm water lapping against a wooden pier, soft creaking rope and wood, distant seagulls, seamless loop` |
| `ambiente_interior.wav` | P2 | `very quiet cozy room tone, faint tropical birds outside an open window, soft distant waves, seamless loop` |

---

## 5. Efectos — carpeta `sfx/`
Cortos (0.2–1.5 s), limpios, sin reverberación larga.

| Archivo | Prioridad | Prompt |
|---|---|---|
| `sfx_toque.wav` | **P1** | `soft short tap on a sheet of thick paper, gentle UI click` |
| `sfx_recoger_letra.wav` | **P1** | `light paper lift swish, a small piece of paper picked up quickly` |
| `sfx_colocar_letra.wav` | **P1** | `paper piece pressed onto a table with a soft satisfying pop` |
| `sfx_correcto.wav` | **P1** | `bright cheerful two-note marimba ding, rising, positive feedback for kids` |
| `sfx_error.wav` | **P1** | `soft low hollow wooden bonk, gentle and friendly, not scary, not a buzzer` |
| `sfx_tijeras.wav` | **P1** | `two quick snips of craft scissors cutting paper` |
| `sfx_estrella.wav` | **P1** | `single magical sparkle chime, bright and short` (en código lo subo de tono para la 2.ª y la 3.ª estrella) |
| `sfx_confeti.wav` | **P1** | `soft party popper burst followed by light paper confetti rustle` |
| `sfx_transicion.wav` | **P1** | `soft whoosh of a large paper sheet sliding past` |
| `sfx_pagina.wav` | P2 | `turning a page of a thick storybook` |
| `sfx_carta.wav` | P2 | `flipping a cardboard game card over` |
| `sfx_barco.wav` | P2 | `small friendly boat horn toot followed by a gentle water splash` |
| `sfx_buzon.wav` | P2 | `small metal mailbox lid opening and closing with a light clink` |
| `sfx_desbloqueo.wav` | P2 | `magical paper unfolding sound with a soft twinkle, something new revealed` |

**Regla pedagógica:** `sfx_error` nunca debe sonar a castigo. Un niño de 6 años que se equivoca debe querer intentar otra vez.

---

## 6. Voz de Tuga — esto lo hago yo
Tengo ElevenLabs conectado: diseño la voz y genero las frases fijas, los nombres de las letras y los de los personajes de la isla. Los nombres que escriba el alumno o el maestro los dice la voz del dispositivo. Descripción que voy a usar:
```
warm friendly adult female storyteller, Mexican Spanish accent from central Mexico, cheerful but calm, very clear diction, medium pitch, slightly playful, like a kind first-grade teacher, unhurried pace
```
Si prefieres otra voz (masculina, más aguda, más «personaje»), dime antes de que la genere.

---

## 7. Checklist P1 (lo mínimo para la muestra)
- [ ] A1 style_board
- [ ] B1 portada_fondo · B2 mapa_cielo · B3 mapa_mar · B4 mapa_isla · B5 nubes ×3 · B6 palmeras ×2
- [ ] C1 tuga_ficha · C2 las 7 poses
- [ ] D1–D4 los 4 lugares
- [ ] E escena_taller · escena_resultado
- [ ] F1–F4 hojas de avatares
- [ ] G recortes_papel_hoja · concha · estrella_llena · estrella_vacia
- [ ] H textura_papel · panel_papel · iconos_hoja
- [ ] M1 portada · M2 mapa · M3 taller · J1 nivel completo
- [ ] Ambiente isla · 9 SFX P1

Mientras generas, yo armo la base del proyecto con imágenes provisionales. Cada archivo que dejes en su carpeta reemplaza solo a su provisional.
