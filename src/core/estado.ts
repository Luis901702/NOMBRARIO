// Guardado y reglas de progreso (mismo formato que el juego original: el avance se conserva).
import { ISLA, INSIGNIAS, MISIONES, type Habitante, type Insignia } from './datos';
import { norm } from './util';

export interface Ajustes { sound: boolean; music: boolean; voice: boolean; contrast: boolean; voiceName: string | null; rate: number; }
export interface Jugador {
  name: string; created: number; shells: number; stars: Record<string, number>; badges: string[];
  page: { significa?: string; gusta?: string[]; puso?: string; carino?: string };
}
export interface DBT { v: 1; players: Record<string, Jugador>; current: string | null; settings: Ajustes; classNames: string[]; }

const CLAVE = 'nombrario_isla_v1';
export const nuevoDB = (): DBT => ({
  v: 1, players: {}, current: null,
  settings: { sound: true, music: true, voice: true, contrast: false, voiceName: null, rate: 0.95 },
  classNames: [],
});

function cargar(): DBT {
  try {
    const d = JSON.parse(localStorage.getItem(CLAVE) || 'null');
    if (d && d.v === 1) {
      d.settings = Object.assign(nuevoDB().settings, d.settings || {});
      d.classNames = d.classNames || [];
      return d;
    }
  } catch { /* sin almacenamiento */ }
  return nuevoDB();
}

export let DB: DBT = cargar();
export function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(DB)); } catch { /* nada */ } }
export const jugador = (): Jugador | undefined => (DB.current ? DB.players[DB.current] : undefined);

export function crearJugador(nombre: string): string {
  const id = 'j' + Date.now().toString(36);
  DB.players[id] = { name: nombre, created: Date.now(), shells: 0, stars: {}, badges: [], page: {} };
  DB.current = id; guardar();
  return id;
}

/** Habitantes de la isla: con 8+ nombres del grupo se usan solo esos. */
export function elenco(): Habitante[] {
  const yo = jugador() ? norm(jugador()!.name) : '';
  const clase = (DB.classNames || []).filter(Boolean);
  let lista: Habitante[] = clase.map(n => ({ name: n, mean: null }));
  if (clase.length < 8) for (const p of ISLA) if (!lista.some(x => norm(x.name) === norm(p.name))) lista.push(p);
  return lista.filter(p => norm(p.name) !== yo);
}

export const clave = (mi: number, li: number) => `m${mi + 1}n${li + 1}`;
export const estrellasDe = (mi: number, li: number) => (jugador()?.stars || {})[clave(mi, li)] || 0;
export function desbloqueado(mi: number, li: number) {
  if (li > 0) return estrellasDe(mi, li - 1) > 0;
  if (mi > 0) return estrellasDe(mi - 1, 0) > 0;
  return true;
}
export const totalEstrellas = (p = jugador()) => Object.values(p?.stars || {}).reduce((a, b) => a + b, 0);
export const estrellasPor = (errores: number, a = 1, b = 4) => (errores <= a ? 3 : errores <= b ? 2 : 1);

export function siguienteNivel(): [number, number] | null {
  for (let mi = 0; mi < MISIONES.length; mi++)
    for (let li = 0; li < 3; li++) if (desbloqueado(mi, li) && !estrellasDe(mi, li)) return [mi, li];
  return null;
}

export interface ResultadoNivel { estrellas: number; ganadas: number; nuevas: Insignia[]; siguiente: [number, number] | null; }
export function aplicarResultado(mi: number, li: number, estrellas: number): ResultadoNivel {
  const p = jugador()!;
  const k = clave(mi, li);
  const antes = p.stars[k] || 0;
  p.stars[k] = Math.max(antes, estrellas);
  const ganadas = estrellas * 10 + (antes === 0 ? 20 : 0);
  p.shells += ganadas;
  const nuevas: Insignia[] = [];
  const da = (id: string) => { if (!p.badges.includes(id)) { p.badges.push(id); nuevas.push(INSIGNIAS.find(x => x.id === id)!); } };
  if (mi === 0 && li === 0) da('primer');
  if ([0, 1, 2].every(l => (p.stars[clave(mi, l)] || 0) > 0)) da(['m1', 'm2', 'm3', 'm4'][mi]);
  if (mi === 3 && li === 0) da('pagina');
  if (MISIONES.every((_, m) => [0, 1, 2].every(l => (p.stars[clave(m, l)] || 0) === 3))) da('todas');
  guardar();
  const siguiente: [number, number] | null = li < 2 ? [mi, li + 1] : mi < 3 ? [mi + 1, 0] : null;
  return { estrellas, ganadas, nuevas, siguiente };
}
