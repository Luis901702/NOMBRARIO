"""Motor de grabación cuadro a cuadro del juego real (reloj falso de Playwright).
Cada escena se codifica en su propio MP4 (1920x1080, 30 fps, H.264) y se registran los sonidos."""
import asyncio, base64, json, math, os, subprocess
from playwright.async_api import async_playwright

FPS = 30
URL = 'http://localhost:8765/?render=canvas'
AQUI = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(AQUI, 'escenas')
os.makedirs(OUT, exist_ok=True)
X264 = ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', str(FPS), '-g', '60']

BUSCA = r"""(q) => {
  const g = window.__nombrario; if (!g) return null;
  const cv = g.canvas.getBoundingClientRect(), kx = cv.width / g.scale.width, ky = cv.height / g.scale.height;
  const css = (o) => { const m = o.getWorldTransformMatrix(); return [cv.left + m.tx * kx, cv.top + m.ty * ky]; };
  const t = g.scene.getScene('Taller');
  const tallerActivo = t && t.sys.isActive() && t.est;
  const nec = tallerActivo ? t.est.chars[t.est.pos[t.est.k]] : null;
  const libres = tallerActivo ? t.est.fichas.filter(f => !f.usada && f.input && f.input.enabled) : [];
  const nrm = (c) => c.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  if (q.necesaria) { const f = libres.find(f => f.letra === nec); return f ? css(f) : null; }
  if (q.pista) { const f = libres.find(f => f.twPista); return f ? css(f) : null; }
  if (q.mal) { const f = libres.find(f => nrm(f.letra) !== nrm(nec || '')); return f ? css(f) : null; }
  if (q.info) return tallerActivo ? { palabra: t.palabraActual, nec, k: t.est.k, n: t.est.pos.length, terminado: t.est.terminado, modo: t.est.modo, libres: libres.length } : null;
  let hallado = null;
  const visitar = (o) => {
    if (hallado || !o || !o.visible) return;
    if (o.type === 'Text' && (o.text === q.texto || (q.empieza && o.text.startsWith(q.empieza)))) {
      const p = o.parentContainer;
      hallado = (p && p.input && p.input.enabled) ? css(p) : css(o);
      return;
    }
    if (o.list) o.list.forEach(visitar);
  };
  // de la escena de arriba hacia abajo
  g.scene.getScenes(true).slice().reverse().forEach(s => s.children.list.slice().reverse().forEach(visitar));
  return hallado;
}"""


def suave(a):  # ease in-out
    return 0.5 - 0.5 * math.cos(math.pi * max(0, min(1, a)))


class Grabadora:
    def __init__(self):
        self.f = 0                 # cuadro global (solo cuadros del juego)
        self.mano = [960, 1200, 0.0, 1.0]   # x, y, opacidad, escala
        self.onda = [0, 0, 10, 0]
        self.chip, self.sub, self.subop = '', '', 0.0
        self.ff = None
        self.escenas = []          # (nombre, archivo, cuadros, tipo)
        self.cuadros_escena = 0

    async def abrir(self, p):
        self.b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'])
        self.ctx = await self.b.new_context(viewport={'width': 1920, 'height': 1080})
        self.pg = await self.ctx.new_page()
        self.errores = []
        self.pg.on('pageerror', lambda e: self.errores.append(str(e)))
        await self.pg.add_init_script(path=os.path.join(AQUI, 'overlay.js'))
        await self.pg.add_init_script(script=f"window.__busca = {BUSCA};")
        await self.pg.add_init_script(script="localStorage.clear();")
        await self.pg.clock.install()
        await self.pg.goto(URL)
        self.cdp = await self.ctx.new_cdp_session(self.pg)
        # dejar que cargue (sin grabar)
        await self.pg.clock.run_for(5000)
        for _ in range(100):
            if await self.pg.evaluate("() => !!(window.__nombrario && window.__nombrario.scene.getScene('Portada').sys.isActive())"):
                break
            await self.pg.clock.run_for(200)

    # ---------- escenas ----------
    def empezar(self, nombre):
        self.terminar()
        tmp = os.path.join(OUT, f'{nombre}.tmp.mp4')
        self.actual = (nombre, tmp)
        self.cuadros_escena = 0
        self.ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', str(FPS), '-c:v', 'mjpeg', '-i', '-', *X264, tmp], stdin=subprocess.PIPE)

    def terminar(self):
        if not self.ff: return
        self.ff.stdin.close(); code = self.ff.wait(); self.ff = None
        nombre, tmp = self.actual
        if code != 0: raise RuntimeError(f'ffmpeg falló en {nombre}')
        final = tmp.replace('.tmp.mp4', '.mp4'); os.replace(tmp, final)
        self.escenas.append({'nombre': nombre, 'archivo': final, 'cuadros': self.cuadros_escena, 'tipo': 'juego', 'f0': self.f - self.cuadros_escena})
        print(f'  escena {nombre}: {self.cuadros_escena} cuadros ({self.cuadros_escena / FPS:.1f} s)', flush=True)

    async def tarjeta(self, nombre, html, seg=2.6):
        """Tarjeta fija (no avanza el juego): una sola captura sostenida, con fundido."""
        self.terminar()
        await self.pg.evaluate("(h) => window.__ov.tarjeta(h)", html)
        r = await self.cdp.send('Page.captureScreenshot', {'format': 'png'})
        await self.pg.evaluate("() => window.__ov.tarjeta(null)")
        png = os.path.join(OUT, f'{nombre}.png'); open(png, 'wb').write(base64.b64decode(r['data']))
        tmp = os.path.join(OUT, f'{nombre}.tmp.mp4'); final = tmp.replace('.tmp.mp4', '.mp4')
        vf = f'format=yuv420p,loop=-1:1,trim=duration={seg},fade=t=in:st=0:d=0.35,fade=t=out:st={seg - 0.35}:d=0.35'
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(FPS), '-i', png, '-vf', vf, *X264, tmp], check=True)
        os.replace(tmp, final)
        self.escenas.append({'nombre': nombre, 'archivo': final, 'cuadros': round(seg * FPS), 'tipo': 'tarjeta'})
        print(f'  tarjeta {nombre}: {seg} s', flush=True)

    # ---------- cuadros ----------
    async def cuadro(self, n=1):
        for _ in range(n):
            await self.pg.evaluate("""([f, m, o, chip, sub, op]) => { window.__frame = f; window.__ov.mano(...m); window.__ov.onda(...o); window.__ov.sub(chip, sub, op); }""",
                                   [self.f, self.mano, self.onda, self.chip, self.sub, self.subop])
            dt = round((self.f + 1) * 1000 / FPS) - round(self.f * 1000 / FPS)
            await self.pg.clock.run_for(dt)
            r = await self.cdp.send('Page.captureScreenshot', {'format': 'jpeg', 'quality': 92, 'optimizeForSpeed': True})
            self.ff.stdin.write(base64.b64decode(r['data']))
            self.f += 1; self.cuadros_escena += 1

    async def seg(self, s):
        await self.cuadro(max(1, round(s * FPS)))

    async def hasta(self, js, max_s=20, arg=None):
        for _ in range(round(max_s * FPS)):
            if await self.pg.evaluate(js, arg): return True
            await self.cuadro()
        raise RuntimeError(f'tiempo agotado esperando: {js[:80]}')

    async def busca(self, q, max_s=12):
        for _ in range(round(max_s * FPS)):
            p = await self.pg.evaluate('(q) => window.__busca(q)', q)
            if p: return p
            await self.cuadro()
        raise RuntimeError(f'no encontré {q}')

    async def info(self):
        return await self.pg.evaluate('() => window.__busca({info: true})')

    # ---------- subtítulos ----------
    async def decir(self, html, chip=None, pausa=0.0):
        if chip is not None and chip != self.chip and not self.sub: self.chip = chip
        if self.sub:
            for i in range(6): self.subop = 1 - (i + 1) / 6; await self.cuadro()
        if chip is not None: self.chip = chip
        self.sub = html
        for i in range(6): self.subop = (i + 1) / 6; await self.cuadro()
        if pausa: await self.seg(pausa)

    # ---------- mano ----------
    async def mostrar_mano(self, si=True, s=0.3):
        a = self.mano[2]; b = 1.0 if si else 0.0
        n = round(s * FPS)
        for i in range(n): self.mano[2] = a + (b - a) * (i + 1) / n; await self.cuadro()

    async def mover(self, x, y, s=0.7):
        if self.mano[2] < 0.5:
            self.mano[0], self.mano[1] = x + 160, y + 220
            await self.mostrar_mano(True, 0.25)
        x0, y0 = self.mano[0], self.mano[1]
        n = max(1, round(s * FPS))
        for i in range(n):
            a = suave((i + 1) / n)
            self.mano[0] = x0 + (x - x0) * a; self.mano[1] = y0 + (y - y0) * a - math.sin(math.pi * a) * 40
            await self.cuadro()

    async def tocar(self, q, s=0.7, despues=0.35):
        p = q if isinstance(q, (list, tuple)) else await self.busca(q)
        x, y = p
        await self.mover(x, y, s)
        await self.pg.mouse.move(x, y)
        for i in range(4): self.mano[3] = 1 - 0.12 * (i + 1) / 4; await self.cuadro()
        await self.pg.mouse.down()
        await self.cuadro()
        await self.pg.mouse.up()
        for i in range(10):
            self.mano[3] = 0.88 + 0.12 * (i + 1) / 10
            self.onda = [x, y, 16 + i * 7, 0.9 * (1 - i / 10)]
            await self.cuadro()
        self.onda[3] = 0
        if despues: await self.seg(despues)

    async def escribir(self, letras, s=0.42):
        for ch in letras:
            await self.tocar({'texto': ch}, s=s, despues=0.12)

    async def guardar_registros(self):
        son = await self.pg.evaluate('() => window.__sonidos')
        habla = await self.pg.evaluate('() => window.__habla')
        json.dump({'escenas': self.escenas, 'sonidos': son, 'habla': habla, 'errores': self.errores}, open(os.path.join(AQUI, 'registro.json'), 'w'), ensure_ascii=False, indent=1)
