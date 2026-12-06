// Utilidades puras (portadas 1:1 del juego original)

export function hash(str: string): number {
  let h = 2166136261;
  for (const c of str) { h ^= c.codePointAt(0)!; h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let R = rng(Date.now());
export const reiniciarAzar = () => { R = rng(Date.now()); };
export const azar = () => R();
export const pick = <T>(a: T[]): T => a[Math.floor(R() * a.length)];
export function shuffle<T>(a: T[]): T[] {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** quita acentos pero conserva la ñ */
export const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-̂̄-ͯ]/g, '').normalize('NFC');
export const ALFABETO = [...'abcdefghijklmnñopqrstuvwxyz'];
export const letras = (w: string) => [...w].filter(c => c !== ' ');
export const inicial = (w: string) => norm(letras(w)[0] || '');
export const final_ = (w: string) => { const l = letras(w); return norm(l[l.length - 1] || ''); };
export const ordenAlfa = (a: string, b: string) => a.localeCompare(b, 'es', { sensitivity: 'base' });
export const capital = (s: string) => (s ? s.charAt(0).toLocaleUpperCase('es-MX') + s.slice(1) : s);

const NOMBRE_LETRA: Record<string, string> = {
  a: 'a', b: 'be', c: 'ce', d: 'de', e: 'e', f: 'efe', g: 'ge', h: 'hache', i: 'i', j: 'jota', k: 'ka', l: 'ele', m: 'eme', n: 'ene',
  'ñ': 'eñe', o: 'o', p: 'pe', q: 'cu', r: 'erre', s: 'ese', t: 'te', u: 'u', v: 'uve', w: 'uve doble', x: 'equis', y: 'ye', z: 'zeta',
};
export function dilaLetra(ch: string): string {
  const n = norm(ch);
  let t = NOMBRE_LETRA[n] || ch;
  if (ch.toLowerCase() !== n && n !== 'ñ') t += ' con acento';
  return t;
}

export const espera = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
export const reduceMotion = () => !!window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
