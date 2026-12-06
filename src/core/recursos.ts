// Registro de recursos: Vite resuelve las rutas (o las incrusta en el modo «unico»).
import type Phaser from 'phaser';

const IMG = import.meta.glob('../recursos/img/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const AUD = import.meta.glob('../recursos/audio/*.{ogg,mp3}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

const base = (p: string) => p.split('/').pop()!.replace(/\.[^.]+$/, '');

export const IMAGENES: Record<string, string> = {};
for (const [p, url] of Object.entries(IMG)) IMAGENES[base(p)] = url;

export const AUDIOS: Record<string, string[]> = {};
for (const [p, url] of Object.entries(AUD)) {
  const k = base(p);
  (AUDIOS[k] ||= []).push(url);
}
// .ogg primero (repite sin hueco); .mp3 de respaldo para Safari
for (const k in AUDIOS) AUDIOS[k].sort((a, b) => (a.includes('.ogg') ? -1 : 1) - (b.includes('.ogg') ? -1 : 1));

export const hayImagen = (k: string) => k in IMAGENES;
export const hayAudio = (k: string) => k in AUDIOS;
export const AVATARES = Object.keys(IMAGENES).filter(k => k.startsWith('avatar_')).sort();
export const RECORTES = Object.keys(IMAGENES).filter(k => k.startsWith('recorte_')).sort();

export function cargarTodo(scene: Phaser.Scene) {
  for (const [k, url] of Object.entries(IMAGENES)) scene.load.image(k, url);
  for (const [k, urls] of Object.entries(AUDIOS)) scene.load.audio(k, urls);
}
