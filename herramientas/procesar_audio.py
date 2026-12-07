#!/usr/bin/env python3
"""
Procesa assets/audio/ -> src/recursos/audio/
- Pesos objetivo: música ~64 kbps estéreo, ambientes ~48 kbps mono, efectos ~48 kbps mono.
- Música y ambientes: normalización de sonoridad en dos pasadas (lineal, no cambia
  la dinámica ni rompe el loop) -> .ogg (sin huecos al repetir) + .mp3 (respaldo Safari).
- Efectos: quita silencio inicial, normaliza pico a -3 dBFS, mono -> .mp3 + .ogg.
Requiere ffmpeg con libvorbis y libmp3lame.
"""
import json, re, subprocess, sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
ORIGEN = RAIZ / "assets" / "audio"
SALIDA = RAIZ / "src" / "recursos" / "audio"

OBJETIVO = {"musica": -20.0, "ambiente": -30.0}   # LUFS
JINGLE_LUFS = -17.0


def ff(*args):
    return subprocess.run(["ffmpeg", "-hide_banner", "-nostdin", "-y", *args],
                          capture_output=True, text=True)


def medir(src, lufs):
    r = ff("-i", str(src), "-af", f"loudnorm=I={lufs}:TP=-2:LRA=11:print_format=json", "-f", "null", "-")
    js = re.findall(r"\{[^{}]*\"input_i\"[^{}]*\}", r.stderr, re.S)
    return json.loads(js[-1])


def normalizar_largo(src, nombre, lufs, calidad="0", kbps="64k", mono=False):
    m = medir(src, lufs)
    filtro = (f"loudnorm=I={lufs}:TP=-2:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
              f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    ff("-i", str(src), "-af", filtro + ",aresample=44100", *(["-ac", "1"] if mono else []), "-c:a", "libvorbis", "-q:a", calidad, str(SALIDA / f"{nombre}.ogg"))
    ff("-i", str(src), "-af", filtro + ",aresample=44100", *(["-ac", "1"] if mono else []), "-c:a", "libmp3lame", "-b:a", kbps, str(SALIDA / f"{nombre}.mp3"))
    return m["input_i"]


def pico(src):
    r = ff("-i", str(src), "-af", "volumedetect", "-f", "null", "-")
    mt = re.search(r"max_volume: (-?[\d.]+) dB", r.stderr)
    return float(mt.group(1)) if mt else 0.0


def normalizar_sfx(src, nombre):
    ganancia = -3.0 - pico(src)
    filtro = (f"silenceremove=start_periods=1:start_threshold=-50dB,volume={ganancia:.2f}dB,"
              "afade=t=out:st=0:d=0.001,aresample=44100")
    ff("-i", str(src), "-af", filtro, "-ac", "1", "-c:a", "libmp3lame", "-b:a", "48k", str(SALIDA / f"{nombre}.mp3"))
    ff("-i", str(src), "-af", filtro, "-ac", "1", "-c:a", "libvorbis", "-q:a", "0", str(SALIDA / f"{nombre}.ogg"))
    return ganancia


def main():
    SALIDA.mkdir(parents=True, exist_ok=True)
    filtro = sys.argv[1:]
    for src in sorted(ORIGEN.rglob("*.wav")) + sorted(ORIGEN.rglob("*.mp3")):
        nombre, cat = src.stem, src.parent.name
        if filtro and not any(f in nombre for f in filtro):
            continue
        if cat == "musica" and nombre.startswith("jingle"):
            print(f"  jingle   {nombre:<26} entrada {normalizar_largo(src, nombre, JINGLE_LUFS)} LUFS")
        elif cat in OBJETIVO:
            mono = cat == "ambiente"
            print(f"  {cat:<8} {nombre:<26} entrada {normalizar_largo(src, nombre, OBJETIVO[cat], '-1' if mono else '0', '48k' if mono else '64k', mono)} LUFS")
        elif cat == "sfx":
            print(f"  sfx      {nombre:<26} ganancia {normalizar_sfx(src, nombre):+.1f} dB")
        elif cat == "voz":
            print(f"  voz      {nombre:<26} ganancia {normalizar_sfx(src, nombre):+.1f} dB")
    print("Listo ->", SALIDA.relative_to(RAIZ))


if __name__ == "__main__":
    main()
