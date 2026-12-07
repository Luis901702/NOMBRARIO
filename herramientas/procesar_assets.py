#!/usr/bin/env python3
"""
Procesa el arte de assets/arte/ -> assets/procesado/img/*.webp (paso previo a vectorizar.py)

- Quita el fondo blanco solo donde toca el borde (flood fill), así los blancos
  internos (nubes, ojos de Tuga, papel blanco) se conservan.
- Borde suave con descontaminación de color (sin halo blanco).
- Opcional: quita huecos blancos encerrados (papel picado, hojas, isla).
- Corta hojas de sprites por huecos vacíos (XY-cut), en orden de lectura.
- Recorta al contenido y escala a un tamaño máximo pensado para 1920x1080.

Uso:  python3 herramientas/procesar_assets.py            (todo)
      python3 herramientas/procesar_assets.py palmera_01  (solo los que coincidan)
Requiere: Pillow, numpy. (scipy opcional, no necesario)
"""
import sys, json, os
from pathlib import Path
from collections import deque
import numpy as np
from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
ARTE = RAIZ / "assets" / "arte"
SALIDA = RAIZ / "assets" / "procesado" / "img"   # intermedio: de aquí sale el SVG (vectorizar.py)

# -------- configuración por archivo --------
# tipo: "fondo" (sin recorte de fondo) | "sprite" | "hoja"
# max: lado máximo de salida (px)  · huecos: quitar blancos encerrados
ASSETS = [
    # Fondos opacos
    dict(src="fondos/portada_fondo.png",  key="portada_fondo", tipo="fondo", max=1920),
    dict(src="fondos/mapa_cielo.png",     key="mapa_cielo",    tipo="fondo", max=1920),
    dict(src="fondos/mapa_mar.png",       key="mapa_mar",      tipo="fondo", max=2200),
    dict(src="escenas/escena_taller.png", key="escena_taller", tipo="fondo", max=1920),
    dict(src="ui/textura_papel.png",      key="textura_papel", tipo="fondo", max=512),
    # Sprites
    dict(src="fondos/mapa_isla.png",   key="mapa_isla",   tipo="sprite", max=1800, huecos=True),
    dict(src="fondos/nube_01.png",     key="nube_01",     tipo="sprite", max=640),
    dict(src="fondos/nube_02.png",     key="nube_02",     tipo="sprite", max=640),
    dict(src="fondos/nube_03.png",     key="nube_03",     tipo="sprite", max=640),
    dict(src="fondos/palmera_01.png",  key="palmera_01",  tipo="sprite", max=760, huecos=True),
    dict(src="fondos/palmera_02.png",  key="palmera_02",  tipo="sprite", max=760, huecos=True),
    dict(src="fondos/papel_picado.png", key="papel_picado", tipo="sprite", max=1500, huecos=True),
    dict(src="lugares/lugar_taller.png", key="lugar_taller", tipo="sprite", max=420),
    dict(src="lugares/lugar_muelle.png", key="lugar_muelle", tipo="sprite", max=420),
    dict(src="lugares/lugar_correos.png", key="lugar_correos", tipo="sprite", max=420, opcional=True),
    dict(src="lugares/lugar_biblioteca.png", key="lugar_biblioteca", tipo="sprite", max=420, opcional=True),
    dict(src="props/concha.png",       key="concha",      tipo="sprite", max=160),
    dict(src="ui/panel_papel.png",     key="panel_papel", tipo="sprite", max=1200),
    dict(src="referencia/tuga_base_ref.png", key="tuga_saluda", tipo="sprite", max=640),
    dict(src="escenas/escena_resultado.png", key="escena_resultado", tipo="fondo", max=1920, opcional=True),
    # Hojas de sprites (se numeran key_01, key_02... en orden de lectura)
    dict(src="tuga/tuga_ficha.png",    key="tuga_vista", tipo="hoja", max=640, esperado=4),
    dict(src="avatares/avatares_hoja_01.png", key="avatar_a", tipo="hoja", max=256, esperado=6),
    dict(src="avatares/avatares_hoja_02.png", key="avatar_b", tipo="hoja", max=256, esperado=6),
    dict(src="avatares/avatares_hoja_03.png", key="avatar_c", tipo="hoja", max=256, esperado=6),
    dict(src="avatares/avatares_hoja_04.png", key="avatar_d", tipo="hoja", max=256, esperado=6, opcional=True),
    dict(src="props/recortes_papel_hoja.png", key="recorte", tipo="hoja", max=200, esperado=12),
    dict(src="ui/iconos_hoja.png",     key="icono", tipo="hoja", max=160, esperado=9),
    dict(src="fondos/vegetacion_hoja.png", key="planta", tipo="hoja", max=420, esperado=6, huecos=True),
]
# Nombres de los iconos en orden de la hoja 3x3
NOMBRES_ICONOS = ["mapa", "ajustes", "medalla", "bocina", "foco", "candado", "casa", "flecha", "estrella"]

UMBRAL_FONDO = 24   # distancia a blanco que todavía cuenta como fondo (0-255)
UMBRAL_BORDE = 80   # hasta aquí llega el borde suave
PAD = 6


def distancia_blanco(rgb):
    return (255 - rgb.min(axis=2)).astype(np.int16)


try:
    from scipy import ndimage as _ndi
except Exception:  # scipy es opcional: sin él se usa BFS (más lento)
    _ndi = None


def _etiquetas_borde(mask):
    lab, n = _ndi.label(mask)
    borde = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    borde = borde[borde > 0]
    return np.isin(lab, borde), lab, n


def flood_desde_borde(es_fondo):
    """Marca los píxeles de fondo conectados al borde (4-vecinos)."""
    if _ndi is not None:
        return _etiquetas_borde(es_fondo)[0]
    h, w = es_fondo.shape
    vis = np.zeros_like(es_fondo, dtype=bool)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if es_fondo[y, x] and not vis[y, x]:
                vis[y, x] = True; q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if es_fondo[y, x] and not vis[y, x]:
                vis[y, x] = True; q.append((y, x))
    while q:
        y, x = q.popleft()
        if y > 0 and es_fondo[y-1, x] and not vis[y-1, x]: vis[y-1, x] = True; q.append((y-1, x))
        if y < h-1 and es_fondo[y+1, x] and not vis[y+1, x]: vis[y+1, x] = True; q.append((y+1, x))
        if x > 0 and es_fondo[y, x-1] and not vis[y, x-1]: vis[y, x-1] = True; q.append((y, x-1))
        if x < w-1 and es_fondo[y, x+1] and not vis[y, x+1]: vis[y, x+1] = True; q.append((y, x+1))
    return vis


def dilatar(m, n=1):
    m = m.copy()
    for _ in range(n):
        d = m.copy()
        d[1:] |= m[:-1]; d[:-1] |= m[1:]; d[:, 1:] |= m[:, :-1]; d[:, :-1] |= m[:, 1:]
        m = d
    return m


def componentes_blancas_encerradas(blanco_puro, ya_fondo, min_area=25):
    """Huecos de blanco puro no conectados al borde (ej. calados del papel picado)."""
    from collections import deque as dq
    h, w = blanco_puro.shape
    cand = blanco_puro & ~ya_fondo
    if _ndi is not None:
        lab, n = _ndi.label(cand)
        if n == 0:
            return np.zeros_like(cand)
        areas = np.bincount(lab.ravel())
        ok = areas >= min_area; ok[0] = False
        return ok[lab]
    vis = np.zeros_like(cand)
    salida = np.zeros_like(cand)
    ys, xs = np.nonzero(cand)
    for y0, x0 in zip(ys, xs):
        if vis[y0, x0]:
            continue
        comp = [(y0, x0)]; vis[y0, x0] = True; q = dq([(y0, x0)])
        while q:
            y, x = q.popleft()
            for yy, xx in ((y-1, x), (y+1, x), (y, x-1), (y, x+1)):
                if 0 <= yy < h and 0 <= xx < w and cand[yy, xx] and not vis[yy, xx]:
                    vis[yy, xx] = True; q.append((yy, xx)); comp.append((yy, xx))
        if len(comp) >= min_area:
            cy, cx = zip(*comp)
            salida[list(cy), list(cx)] = True
    return salida


def quitar_fondo(img, huecos=False):
    rgb = np.asarray(img.convert("RGB")).astype(np.int16)
    d = distancia_blanco(rgb)
    fondo = flood_desde_borde(d <= UMBRAL_FONDO)
    if huecos:
        fondo |= componentes_blancas_encerradas(d <= 3, fondo)
    alpha = np.full(d.shape, 255, np.float32)
    alpha[fondo] = 0
    # banda de borde: 2 px alrededor del fondo -> alpha proporcional a la distancia a blanco
    banda = dilatar(fondo, 2) & ~fondo
    a = np.clip((d - 6) / (UMBRAL_BORDE - 6), 0, 1)
    alpha[banda] = np.minimum(alpha[banda], a[banda] * 255)
    # descontaminar: quitar el blanco mezclado en píxeles semitransparentes
    af = (alpha / 255.0)[..., None]
    rgbf = rgb.astype(np.float32)
    seguro = np.maximum(af, 1e-3)
    limpio = (rgbf - 255.0 * (1 - af)) / seguro
    limpio = np.where(af > 0.02, limpio, rgbf)
    out = np.dstack([np.clip(limpio, 0, 255), alpha]).astype(np.uint8)
    return Image.fromarray(out, "RGBA")


def recortar(im, pad=PAD):
    a = np.asarray(im)[..., 3]
    ys, xs = np.nonzero(a > 10)
    if not len(ys):
        return im
    x0, x1 = max(xs.min() - pad, 0), min(xs.max() + pad + 1, im.width)
    y0, y1 = max(ys.min() - pad, 0), min(ys.max() + pad + 1, im.height)
    return im.crop((x0, y0, x1, y1))


def tramos(proy, min_hueco, min_masa):
    activos = proy > 0
    res, ini, vacio = [], None, 0
    for i, v in enumerate(activos):
        if v:
            if ini is None: ini = i
            vacio = 0
        elif ini is not None:
            vacio += 1
            if vacio >= min_hueco:
                res.append((ini, i - vacio + 1)); ini = None; vacio = 0
    if ini is not None:
        res.append((ini, len(proy)))
    return [(a, b) for a, b in res if proy[a:b].sum() >= min_masa]


def cortar_hoja(im):
    a = (np.asarray(im)[..., 3] > 40).astype(np.int32)
    total = a.sum()
    min_masa = total * 0.01
    gap = max(8, im.width // 120)
    piezas = []
    for y0, y1 in tramos(a.sum(axis=1), gap, min_masa):
        fila = a[y0:y1]
        for x0, x1 in tramos(fila.sum(axis=0), gap, min_masa):
            piezas.append(recortar(im.crop((x0, y0, x1, y1)).copy()) if False else
                          recortar(im.crop((max(x0 - PAD, 0), max(y0 - PAD, 0), min(x1 + PAD, im.width), min(y1 + PAD, im.height)))))
    return piezas


def escalar(im, lado):
    if max(im.size) > lado:
        im = im.copy(); im.thumbnail((lado, lado), Image.LANCZOS)
    return im


def guardar(im, key, opaco=False):
    SALIDA.mkdir(parents=True, exist_ok=True)
    p = SALIDA / f"{key}.webp"
    if opaco:
        im.convert("RGB").save(p, "WEBP", quality=80, method=6)
    else:
        im.save(p, "WEBP", quality=88, method=6, exact=False)
    return p, im.size


def main():
    filtro = sys.argv[1:]
    manifiesto = {}
    for cfg in ASSETS:
        if filtro and not any(f in cfg["key"] or f in cfg["src"] for f in filtro):
            continue
        ruta = ARTE / cfg["src"]
        if not ruta.exists():
            print(("  (falta, se usa provisional) " if cfg.get("opcional") else "  FALTA ") + cfg["src"])
            continue
        img = Image.open(ruta)
        if cfg["tipo"] == "fondo":
            p, s = guardar(escalar(img.convert("RGB"), cfg["max"]), cfg["key"], opaco=True)
            manifiesto[cfg["key"]] = s
            print(f"  fondo  {cfg['key']:<18} {s}")
            continue
        limpio = quitar_fondo(img, cfg.get("huecos", False))
        if cfg["tipo"] == "sprite":
            im = escalar(recortar(limpio), cfg["max"])
            p, s = guardar(im, cfg["key"])
            manifiesto[cfg["key"]] = s
            print(f"  sprite {cfg['key']:<18} {s}")
        else:
            piezas = cortar_hoja(limpio)
            esp = cfg.get("esperado")
            aviso = "" if not esp or esp == len(piezas) else f"   <-- esperaba {esp}"
            print(f"  hoja   {cfg['key']:<18} {len(piezas)} piezas{aviso}")
            for i, pz in enumerate(piezas):
                k = f"icono_{NOMBRES_ICONOS[i]}" if cfg["key"] == "icono" and i < len(NOMBRES_ICONOS) else f"{cfg['key']}_{i+1:02d}"
                p, s = guardar(escalar(pz, cfg["max"]), k)
                manifiesto[k] = s
    # manifiesto (se fusiona con el existente para no perder entradas al filtrar)
    mpath = SALIDA.parent / "manifiesto_img.json"
    viejo = json.loads(mpath.read_text()) if mpath.exists() else {}
    viejo.update({k: list(v) for k, v in manifiesto.items()})
    mpath.write_text(json.dumps(dict(sorted(viejo.items())), indent=1))
    print(f"Listo: {len(manifiesto)} imágenes -> {SALIDA.relative_to(RAIZ)}")


if __name__ == "__main__":
    main()
