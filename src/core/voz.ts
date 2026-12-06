// Voz de Tuga con las voces del dispositivo (portado del original).
// Fase siguiente: frases fijas grabadas (ElevenLabs) + esta voz solo para nombres dinámicos.
import { DB } from './estado';

type Fn = () => void;
const ok = () => 'speechSynthesis' in window;
let lista: SpeechSynthesisVoice[] = [];
const ROBOT = /espeak|compact|eloquence|grandma|grandpa|abuel|rocko|shelley|flo\b|eddy|reed|sandy|zarvox|jester|organ|bubbles|bahh|bells|boing|cellos|deranged|hysterical|pipe organ|trinoids|whisper|wobble|superstar|albert|fred\b|junior|kathy|ralph/i;

function puntaje(v: SpeechSynthesisVoice) {
  const n = v.name || '', l = (v.lang || '').replace('_', '-');
  let s: number;
  if (/^es-MX/i.test(l)) s = 40; else if (/^es-(US|419)/i.test(l)) s = 32; else if (/^es-ES/i.test(l)) s = 20; else if (/^es/i.test(l)) s = 15; else return -999;
  if (/natural|neural/i.test(n)) s += 60;
  if (/premium/i.test(n)) s += 55;
  if (/enhanced|mejorad/i.test(n)) s += 45;
  if (/google/i.test(n)) s += 35;
  if (/paulina|m[oó]nica|dalia|jorge|marisol|sabina|ra[uú]l|helena|laura|elvira|[aá]lvaro|camila|valentina|francisca|juan\b/i.test(n)) s += 8;
  if (ROBOT.test(n)) s -= 80;
  return s;
}
const usable = (v?: SpeechSynthesisVoice | null) => !!v && (v.localService || navigator.onLine);
function cargar() { if (!ok()) return; lista = speechSynthesis.getVoices().filter(v => /^es/i.test(v.lang)).sort((a, b) => puntaje(b) - puntaje(a)); }
function elegida(): SpeechSynthesisVoice | null {
  if (!lista.length) cargar();
  const pref = DB.settings.voiceName;
  if (pref) { const v = lista.find(v => v.name === pref); if (usable(v)) return v!; }
  return lista.find(usable) || null;
}
if (ok()) { cargar(); speechSynthesis.addEventListener('voiceschanged', cargar); }

const activos = new Set<SpeechSynthesisUtterance & { _vigia?: number }>();
let esperando: Fn[] = [], finEstimado = 0;
let alCambiar: (hablando: boolean) => void = () => {};

function avisar() {
  if (activos.size) return;
  finEstimado = 0; alCambiar(false);
  const w = esperando; esperando = []; w.forEach(f => f());
}
function cerrar(u: any) { if (!activos.has(u)) return; activos.delete(u); clearTimeout(u._vigia); avisar(); }
function cortar() { try { speechSynthesis.cancel(); } catch { /* nada */ } [...activos].forEach(cerrar); }
const fin = () => (activos.size ? new Promise<void>(r => esperando.push(r)) : Promise.resolve());

function partir(t: string) {
  const s = t.replace(/[«»]/g, '').split(/(?<=[.!?:;…])\s+/).filter(x => x.trim());
  const out: string[] = [];
  for (const p of s) { if (out.length && (out[out.length - 1] + ' ' + p).length <= 140) out[out.length - 1] += ' ' + p; else out.push(p); }
  return out.length ? out : [t];
}

function hablar(t: string, v: SpeechSynthesisVoice | null, o: { cola?: boolean; reintento?: boolean } = {}) {
  if (!o.cola) cortar();
  try {
    const rate = DB.settings.rate || 0.95;
    for (const parte of partir(t)) {
      const u: any = new SpeechSynthesisUtterance(parte);
      if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'es-MX';
      u.rate = rate; u.pitch = 1.05;
      const dura = 2500 + (parte.length * 110) / rate;
      finEstimado = Math.max(Date.now(), finEstimado) + dura;
      activos.add(u); alCambiar(true);
      u._vigia = window.setTimeout(() => cerrar(u), finEstimado - Date.now() + 1500);
      u.onstart = () => { clearTimeout(u._vigia); u._vigia = window.setTimeout(() => cerrar(u), dura); };
      u.onend = () => cerrar(u);
      u.onerror = (e: any) => {
        if (!(o.reintento || !v || v.localService || e.error === 'interrupted' || e.error === 'canceled')) {
          const local = lista.find(x => x.localService);
          if (local) hablar(parte, local, { cola: true, reintento: true });
        }
        cerrar(u);
      };
      speechSynthesis.speak(u);
    }
  } catch { cortar(); }
  return fin();
}

export const Voz = {
  disponible: () => ok() && !!elegida(),
  decir: (t: string, o: { cola?: boolean } = {}) => (!ok() || !DB.settings.voice ? Promise.resolve() : hablar(t, elegida(), o)),
  fin: () => (ok() ? fin() : Promise.resolve()),
  hablando: () => activos.size > 0,
  callar: () => { if (ok()) cortar(); },
  alCambiar: (f: (h: boolean) => void) => { alCambiar = f; },
};
