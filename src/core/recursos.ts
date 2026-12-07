// Registro de recursos. Vite resuelve las rutas (o las incrusta en el modo «unico»).
// Personajes y objetos: SVG (se ven nítidos a cualquier tamaño).
// Fondos y fichas: se dibujan por código (src/ui/papel.ts), no hay imágenes de fondo.
import type Phaser from 'phaser';

const SVG = import.meta.glob('../recursos/svg/*.svg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
// Solo el audio que usa esta parte del juego (el de las otras misiones se carga cuando existan)
const AUD = import.meta.glob(
  ['../recursos/audio/*.{ogg,mp3}', '!**/musica_muelle.*', '!**/musica_correos.*', '!**/musica_biblioteca.*', '!**/ambiente_muelle.*', '!**/sfx_barco.*', '!**/sfx_buzon.*', '!**/sfx_carta.*', '!**/sfx_pagina.*'],
  { eager: true, query: '?url', import: 'default' },
) as Record<string, string>;

const base = (p: string) => p.split('/').pop()!.replace(/\.[^.]+$/, '');

export const VECTORES: Record<string, string> = {};
for (const [p, url] of Object.entries(SVG)) VECTORES[base(p)] = url;

export const AUDIOS: Record<string, string[]> = {};
for (const [p, url] of Object.entries(AUD)) (AUDIOS[base(p)] ||= []).push(url);
// .ogg primero (repite sin hueco); .mp3 de respaldo para Safari
for (const k in AUDIOS) AUDIOS[k].sort((a, b) => (a.includes('.ogg') ? -1 : 1) - (b.includes('.ogg') ? -1 : 1));

export const hayImagen = (k: string) => k in VECTORES;
export const hayAudio = (k: string) => k in AUDIOS;
export const AVATARES = Object.keys(VECTORES).filter(k => k.startsWith('avatar_')).sort();

/** Escala de rasterizado del SVG (1 = tamaño de origen). Más alto = más nítido en pantallas grandes. */
const ESCALA: Record<string, number> = { mapa_isla: 1.25, tuga_saluda: 1.1, tuga_vista_01: 1.1, tuga_vista_02: 1.1, tuga_vista_03: 1.1 };

/** En el HTML de un solo archivo Vite incrusta los SVG como «data:image/svg+xml,<texto>»,
 *  pero el cargador de Phaser espera base64 (usa atob). Se convierten aquí. */
function urlSvg(url: string) {
  const pre = 'data:image/svg+xml,';
  if (!url.startsWith(pre)) return url;
  const texto = decodeURIComponent(url.slice(pre.length));
  const bytes = new TextEncoder().encode(texto);
  let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return 'data:image/svg+xml;base64,' + btoa(bin);
}

export function cargarTodo(scene: Phaser.Scene) {
  for (const [k, url] of Object.entries(VECTORES)) scene.load.svg(k, urlSvg(url), { scale: ESCALA[k] ?? 1.2 });
  for (const [k, urls] of Object.entries(AUDIOS)) scene.load.audio(k, urls);
}
