// Se inyecta antes de que cargue el juego. Prepara: juego de 1920x900 + franja de subtítulos,
// azar con semilla (nombres repetibles), voz simulada (registra lo que dice Tuga) y registro de sonidos.
(() => {
  const ALTO_JUEGO = 900;
  Object.defineProperty(window, 'innerHeight', { get: () => ALTO_JUEGO });

  // azar con semilla
  let s = 20261207 >>> 0;
  Math.random = () => { s += 0x6D2B79F5; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  // voz simulada: el juego cree que hay una voz en español y la usa (modo «Escucha y arma»)
  window.__habla = [];
  const voz = { lang: 'es-MX', name: 'Voz de Tuga', localService: true, voiceURI: 'tuga', default: true };
  class Utt { constructor(t) { this.text = t; this.rate = 1; this.pitch = 1; this.voice = null; this.lang = 'es-MX'; } }
  window.SpeechSynthesisUtterance = Utt;
  const cola = [];
  let ocupado = false;
  const siguiente = () => {
    if (ocupado || !cola.length) return;
    const u = cola.shift(); ocupado = true;
    window.__habla.push({ f: window.__frame ?? -1, t: u.text });
    setTimeout(() => {
      u.onstart && u.onstart({});
      const dura = 600 + u.text.length * 62 / (u.rate || 1);
      setTimeout(() => { ocupado = false; u.onend && u.onend({}); siguiente(); }, dura);
    }, 60);
  };
  const ss = {
    getVoices: () => [voz], speak: (u) => { cola.push(u); siguiente(); },
    cancel: () => { cola.length = 0; }, pause() {}, resume() {},
    addEventListener() {}, removeEventListener() {}, speaking: false, pending: false,
  };
  Object.defineProperty(window, 'speechSynthesis', { get: () => ss });

  // estilos: juego arriba, franja abajo
  const st = document.createElement('style');
  st.textContent = `
    #juego { bottom: auto !important; height: ${ALTO_JUEGO}px !important; }
    #franja { position: fixed; left: 0; right: 0; top: ${ALTO_JUEGO}px; height: 180px; z-index: 10;
      background: #FFF6E2; display: flex; align-items: center; gap: 36px; padding: 0 64px; box-sizing: border-box;
      font-family: Fredoka, sans-serif; color: #2B2A3A; }
    #franja::before { content: ''; position: absolute; left: 0; right: 0; top: -14px; height: 16px;
      background: radial-gradient(circle at 12px 16px, #FFF6E2 12px, transparent 13px) 0 0 / 24px 16px repeat-x; }
    #chip { flex: none; background: #0F7C8A; color: #FFFDF7; font-weight: 600; font-size: 30px; padding: 14px 28px;
      border-radius: 18px; transform: rotate(-2deg); box-shadow: 0 6px 0 rgba(43,42,58,.18); }
    #sub { font-weight: 600; font-size: 48px; line-height: 1.12; }
    #sub b { color: #E5487A; font-weight: 600; }
    #mano { position: fixed; left: 0; top: 0; width: 120px; height: 160px; z-index: 20; pointer-events: none; }
    #onda { position: fixed; z-index: 19; pointer-events: none; border: 8px solid #FFA928; border-radius: 50%; opacity: 0; }
    #tarjeta { position: fixed; inset: 0; z-index: 30; display: none; background: #0F7C8A;
      font-family: Fredoka, sans-serif; color: #2B2A3A; }
  `;
  const ponerEstilo = () => { if (!st.isConnected) (document.head || document.documentElement).appendChild(st); };
  if (document.documentElement) ponerEstilo();
  else new MutationObserver((_, ob) => { if (document.documentElement) { ponerEstilo(); ob.disconnect(); } }).observe(document, { childList: true });

  const MANO = `<svg viewBox="0 0 120 160" width="120" height="160" xmlns="http://www.w3.org/2000/svg">
    <g transform="rotate(-18 48 6)">
      <g fill="#2B2A3A" stroke="#2B2A3A" stroke-width="14" stroke-linejoin="round">
        <rect x="33" y="4" width="30" height="80" rx="15"/><rect x="14" y="60" width="88" height="74" rx="28"/>
        <rect x="60" y="52" width="26" height="40" rx="13"/><rect x="82" y="60" width="22" height="36" rx="11"/>
        <rect x="-2" y="78" width="44" height="26" rx="13" transform="rotate(-28 20 91)"/>
        <rect x="24" y="126" width="70" height="28" rx="8"/></g>
      <g fill="#FFFDF7">
        <rect x="33" y="4" width="30" height="80" rx="15"/><rect x="14" y="60" width="88" height="74" rx="28"/>
        <rect x="60" y="52" width="26" height="40" rx="13"/><rect x="82" y="60" width="22" height="36" rx="11"/>
        <rect x="-2" y="78" width="44" height="26" rx="13" transform="rotate(-28 20 91)"/></g>
      <rect x="24" y="126" width="70" height="28" rx="8" fill="#FFA928"/>
      <path d="M40 22 q8 -6 16 0" stroke="#E9E1CF" stroke-width="4" fill="none" stroke-linecap="round"/>
    </g></svg>`;

  window.addEventListener('DOMContentLoaded', () => {
    ponerEstilo();
    const f = document.createElement('div'); f.id = 'franja';
    f.innerHTML = '<div id="chip"></div><div id="sub"></div>';
    document.body.appendChild(f);
    const m = document.createElement('div'); m.id = 'mano'; m.innerHTML = MANO; m.style.opacity = '0';
    document.body.appendChild(m);
    const o = document.createElement('div'); o.id = 'onda'; document.body.appendChild(o);
    const t = document.createElement('div'); t.id = 'tarjeta'; document.body.appendChild(t);
  });

  // la punta del dedo está en (48, 6) del SVG
  window.__ov = {
    mano(x, y, op, esc) {
      const m = document.getElementById('mano'); if (!m) return;
      m.style.opacity = op;
      m.style.transformOrigin = '48px 6px';
      m.style.transform = `translate(${x - 48}px, ${y - 6}px) scale(${esc})`;
    },
    onda(x, y, r, op) {
      const o = document.getElementById('onda'); if (!o) return;
      o.style.left = (x - r) + 'px'; o.style.top = (y - r) + 'px'; o.style.width = o.style.height = (2 * r) + 'px'; o.style.opacity = op;
    },
    sub(chip, html, op) {
      const c = document.getElementById('chip'), s = document.getElementById('sub'); if (!c) return;
      c.textContent = chip; c.style.display = chip ? '' : 'none'; s.innerHTML = html; s.style.opacity = op;
    },
    tarjeta(html) {
      const t = document.getElementById('tarjeta'); if (!t) return;
      if (html) { t.innerHTML = html; t.style.display = 'block'; } else t.style.display = 'none';
    },
  };

  // registro de sonidos (cuando exista el juego)
  window.__sonidos = [];
  const enganchar = () => {
    const g = window.__nombrario;
    if (!g || !g.sound || g.sound.__enganchado) return setTimeout(enganchar, 50);
    const sm = g.sound; sm.__enganchado = true;
    const play0 = sm.play.bind(sm), add0 = sm.add.bind(sm);
    sm.play = (k, c) => { window.__sonidos.push({ f: window.__frame ?? -1, k, c: c || {} }); window.__enPlay = true; try { return play0(k, c); } finally { window.__enPlay = false; } };
    sm.add = (k, c) => {
      const snd = add0(k, c);
      const p0 = snd.play.bind(snd);
      if (window.__enPlay) return snd;
      snd.play = (...a) => { window.__sonidos.push({ f: window.__frame ?? -1, k, c: c || {}, bucle: !!(c && c.loop) }); return p0(...a); };
      const d0 = snd.destroy.bind(snd);
      snd.destroy = () => { window.__sonidos.push({ f: window.__frame ?? -1, k, fin: true }); return d0(); };
      return snd;
    };
  };
  enganchar();
})();
