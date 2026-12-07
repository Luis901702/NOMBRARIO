#!/usr/bin/env python3
"""
Sprites recortados (assets/procesado/img/*.webp, de procesar_assets.py) -> SVG ligero (src/recursos/svg/*.svg)

Solo personajes y objetos: los fondos se dibujan por código (src/ui/papel.ts),
porque al vectorizar pierden degradados y detalle.

Uso: python3 herramientas/vectorizar.py [filtro...]
Requiere: pip install vtracer pillow
"""
import gzip, re, sys
from pathlib import Path
from PIL import Image
import vtracer

RAIZ = Path(__file__).resolve().parent.parent
ORIGEN = RAIZ / "assets" / "procesado" / "img"
SALIDA = RAIZ / "src" / "recursos" / "svg"

# prefijos que se vectorizan (lo demás se dibuja por código o se descarta)
INCLUIR = ("tuga_", "lugar_", "avatar_", "icono_", "concha", "palmera_", "planta_", "mapa_isla")

PERFIL = dict(filter_speckle=10, color_precision=5, layer_difference=36, path_precision=1)
PERFIL_DETALLE = dict(filter_speckle=6, color_precision=6, layer_difference=24, path_precision=1)  # caras
LADO_TRAZO = {"mapa_isla": 1400}   # resolución a la que se traza (más grande = más fiel y más pesado)


def trazar(src: Path, dst: Path, perfil: dict, lado: int | None):
    im = Image.open(src).convert("RGBA")
    if lado and max(im.size) != lado:
        im.thumbnail((lado, lado), Image.LANCZOS) if max(im.size) > lado else None
    tmp = dst.with_suffix(".png")
    im.save(tmp)
    vtracer.Config(**perfil).convert_file(str(tmp), str(dst))
    tmp.unlink()
    svg = dst.read_text()
    # limpieza: menos bytes sin cambiar el dibujo
    svg = re.sub(r'<\?xml[^>]*>\s*', '', svg)
    svg = re.sub(r'<!--.*?-->', '', svg, flags=re.S)
    svg = re.sub(r'\s+', ' ', svg).replace('> <', '><')
    if 'viewBox' not in svg:
        svg = svg.replace('<svg ', f'<svg viewBox="0 0 {im.width} {im.height}" ', 1)
    dst.write_text(svg)
    return im.size, len(svg), len(gzip.compress(svg.encode(), 9))


def main():
    SALIDA.mkdir(parents=True, exist_ok=True)
    filtro = sys.argv[1:]
    total = total_gz = 0
    for src in sorted(ORIGEN.glob("*.webp")):
        k = src.stem
        if not k.startswith(INCLUIR) or (filtro and not any(f in k for f in filtro)):
            continue
        perfil = PERFIL_DETALLE if k.startswith(("avatar_", "tuga_")) else PERFIL
        size, b, gz = trazar(src, SALIDA / f"{k}.svg", perfil, LADO_TRAZO.get(k))
        total += b; total_gz += gz
        print(f"  {k:<18} {size[0]:>4}x{size[1]:<4} svg {b/1024:7.1f} KB  gz {gz/1024:6.1f} KB")
    print(f"Total: {total/1024:.0f} KB sin comprimir · {total_gz/1024:.0f} KB comprimido")


if __name__ == "__main__":
    main()
