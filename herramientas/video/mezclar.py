"""Mezcla el audio del video a partir del registro de sonidos del juego (música en bucle, ambiente,
efectos y jingles) y une las escenas. Salida: Nombrario_tutorial.mp4"""
import json, os, subprocess, numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
AUDIO = '/home/claude/nombrario/src/recursos/audio'
SR, FPS = 44100, 30
VOL = {'musica': 0.42, 'ambiente': 0.30, 'jingle': 0.8}

reg = json.load(open(os.path.join(AQUI, 'registro.json')))
escenas = reg['escenas']

# línea de tiempo: cada escena empieza donde terminó la anterior
t = 0.0
for e in escenas:
    e['t0'] = t; t += e['cuadros'] / FPS
DURA = t
print(f'duración total {DURA:.1f} s')


def tiempo(f):
    """Cuadro global del juego -> segundo del video."""
    if f < 0:
        return next(e['t0'] for e in escenas if e['tipo'] == 'juego') - 0.6
    for e in escenas:
        if e['tipo'] == 'juego' and e['f0'] <= f < e['f0'] + e['cuadros']:
            return e['t0'] + (f - e['f0']) / FPS
    ult = [e for e in escenas if e['tipo'] == 'juego'][-1]
    return ult['t0'] + ult['cuadros'] / FPS


cache = {}
def cargar(k):
    if k not in cache:
        ruta = next((os.path.join(AUDIO, k + ext) for ext in ('.ogg', '.mp3') if os.path.exists(os.path.join(AUDIO, k + ext))), None)
        if not ruta: cache[k] = None; return None
        raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', ruta, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
        cache[k] = np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).copy()
    return cache[k]


mez = np.zeros((int((DURA + 1) * SR), 2), dtype=np.float32)
musica = np.zeros_like(mez)


def poner(buf, x, t0, vol, rate=1.0, t1=None, bucle=False, fade_in=0.0, fade_out=0.0):
    if x is None: return
    if rate != 1.0:
        idx = np.arange(0, len(x) - 1, rate)
        x = np.stack([np.interp(idx, np.arange(len(x)), x[:, c]) for c in (0, 1)], axis=1).astype(np.float32)
    i0 = max(0, int(t0 * SR))
    largo = (int(t1 * SR) - i0) if t1 is not None else len(x)
    largo = min(largo, len(buf) - i0)
    if largo <= 0: return
    if bucle:
        reps = int(np.ceil(largo / len(x)))
        x = np.tile(x, (reps, 1))
    seg = x[:largo].copy() * vol
    n = len(seg)
    if fade_in: k = min(n, int(fade_in * SR)); seg[:k] *= np.linspace(0, 1, k)[:, None]
    if fade_out: k = min(n, int(fade_out * SR)); seg[n - k:] *= np.linspace(1, 0, k)[:, None]
    buf[i0:i0 + n] += seg


# bucles (música y ambiente): de su inicio a su fin
abiertos = {}
jingles = []
for ev in reg['sonidos']:
    k = ev['k']
    if ev.get('bucle'):
        abiertos.setdefault(k, []).append(tiempo(ev['f']))
    elif ev.get('fin'):
        if abiertos.get(k):
            t0 = abiertos[k].pop(0)
            t1 = tiempo(ev['f'])
            es_m = k.startswith('musica')
            poner(musica if es_m else mez, cargar(k), t0, VOL['musica'] if es_m else VOL['ambiente'], t1=t1 + 0.9, bucle=True, fade_in=0.9, fade_out=0.9)
    else:
        c = ev.get('c', {})
        if k.startswith('jingle'):
            jingles.append(tiempo(ev['f']))
            poner(mez, cargar(k), tiempo(ev['f']), VOL['jingle'])
        else:
            rate = 2 ** (c.get('detune', 0) / 1200) * c.get('rate', 1)
            poner(mez, cargar(k), tiempo(ev['f']), c.get('volume', 0.85), rate=rate)
for k, lista in abiertos.items():
    for t0 in lista:
        es_m = k.startswith('musica')
        poner(musica if es_m else mez, cargar(k), t0, VOL['musica'] if es_m else VOL['ambiente'], t1=DURA, bucle=True, fade_in=0.9)

# la música se aparta mientras suena un jingle (como en el juego)
env = np.ones(len(musica), dtype=np.float32)
for tj in jingles:
    a, b = int(tj * SR), int((tj + 5.5) * SR)
    env[a:b] = np.minimum(env[a:b], 0.2)
k = int(0.25 * SR)
env = np.convolve(env, np.ones(k) / k, mode='same').astype(np.float32)
mez += musica * env[:, None]

# final suave y sin saturar
fin = int(DURA * SR); f2 = int(2.0 * SR)
mez[fin - f2:fin] *= np.linspace(1, 0, f2)[:, None]; mez[fin:] = 0
pico = np.abs(mez).max()
if pico > 0.98: mez *= 0.98 / pico
wav = os.path.join(AQUI, 'audio.f32')
mez[:fin].astype(np.float32).tofile(wav)

# unir escenas (copia directa) y añadir el audio
lista = os.path.join(AQUI, 'lista.txt')
open(lista, 'w').write(''.join(f"file '{e['archivo']}'\n" for e in escenas))
video = os.path.join(AQUI, 'video_mudo.mp4')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lista, '-c', 'copy', video], check=True)

# capítulos para reproductores que los muestran
cap = [(e['t0'], e['nombre']) for e in escenas if e['tipo'] == 'tarjeta']
nombres = {'c00_titulo': 'Inicio', 'c01_nivel1': 'Nivel 1 · Tu nombre y nombres cortos', 'c02_nivel2': 'Nivel 2 · Copia el modelo',
           'c03_nivel3': 'Nivel 3 · Escucha y arma', 'c05_cierre': 'Resumen'}
meta = [';FFMETADATA1', 'title=Nombrario · Cómo se juega, paso a paso']
for i, (t0, n) in enumerate(cap):
    t1 = cap[i + 1][0] if i + 1 < len(cap) else DURA
    meta += ['[CHAPTER]', 'TIMEBASE=1/1000', f'START={int(t0 * 1000)}', f'END={int(t1 * 1000)}', f'title={nombres.get(n, n)}']
open(os.path.join(AQUI, 'meta.txt'), 'w').write('\n'.join(meta) + '\n')

salida = os.path.join(AQUI, 'Nombrario_tutorial.mp4')
tmp = salida.replace('.mp4', '.tmp.mp4')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', video, '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', wav,
                '-i', os.path.join(AQUI, 'meta.txt'), '-map', '0:v', '-map', '1:a', '-map_metadata', '2', '-map_chapters', '2',
                '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', tmp], check=True)
os.replace(tmp, salida)
print('listo:', salida, round(os.path.getsize(salida) / 1e6, 1), 'MB')
