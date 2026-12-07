"""Guion del video «Nombrario · cómo se juega, paso a paso» (Misión 1, niveles 1 a 3)."""
import asyncio, time
from playwright.async_api import async_playwright
from motor import Grabadora

LETRAS = ['#F6C9A0', '#F2E7C9', '#C9E8F0', '#0F7C8A', '#F6C9A0', '#0F7C8A', '#D9CBFA', '#2B2A3A', '#F7B6C8']


def fichas(palabra, tam=120):
    out = []
    for i, ch in enumerate(palabra):
        bg = LETRAS[i % len(LETRAS)]
        color = '#FFFDF7' if bg in ('#0F7C8A', '#2B2A3A') else '#2B2A3A'
        rot = [-3, 2, -1, 3, -2, 1][i % 6]
        out.append(f'<span style="display:inline-grid;place-items:center;width:{tam}px;height:{tam}px;margin:0 4px;background:{bg};color:{color};'
                   f'font:600 {int(tam * 0.62)}px Fredoka;transform:rotate({rot}deg);box-shadow:0 8px 0 rgba(43,42,58,.18);border-radius:6px">{ch}</span>')
    return ''.join(out)


def tarjeta(num, titulo, frase, extra=''):
    chip = f'<div style="display:inline-block;background:#FFA928;color:#2B2A3A;font:600 40px Fredoka;padding:12px 34px;border-radius:20px;transform:rotate(-2deg);box-shadow:0 8px 0 rgba(43,42,58,.2)">{num}</div>' if num else ''
    return f'''<div style="position:absolute;inset:0;background:radial-gradient(circle at 50% 40%, #1A95A1, #0A5C67)"></div>
    <div style="position:absolute;left:50%;top:50%;width:1380px;padding:70px 80px 80px;transform:translate(-50%,-50%) rotate(-0.6deg);
      background:#FFF6E2;box-shadow:0 22px 0 rgba(0,0,0,.18);text-align:center;border-radius:10px">
      <div style="position:absolute;left:90px;top:-22px;width:190px;height:46px;background:rgba(255,201,60,.75);transform:rotate(-4deg)"></div>
      <div style="position:absolute;right:90px;top:-22px;width:190px;height:46px;background:rgba(255,201,60,.75);transform:rotate(3deg)"></div>
      {chip}
      <div style="font:600 92px Fredoka;color:#2B2A3A;margin-top:34px;line-height:1.05">{titulo}</div>
      <div style="font:500 46px Fredoka;color:#0F7C8A;margin-top:26px;line-height:1.2">{frase}</div>
      {extra}
    </div>'''


async def resolver(r, lento=0.55, max_letras=20):
    for _ in range(max_letras):
        i = await r.info()
        if not i or i['terminado']: return
        await r.tocar({'necesaria': True}, s=lento, despues=0.15)


async def esperar_palabra(r, anterior):
    await r.hasta("(a) => { const i = window.__busca({info:true}); return i && i.palabra !== a && i.libres > 0 && !i.terminado; }", 25, anterior)
    await r.seg(0.6)
    return (await r.info())['palabra']


async def siguiente(r, anterior):
    """Espera la siguiente palabra o la pantalla de resultado. Devuelve la palabra o None."""
    await r.hasta("(a) => { const i = window.__busca({info:true}); return !!window.__busca({texto:'¡Nivel terminado!'}) || (i && i.palabra !== a && i.libres > 0 && !i.terminado); }", 30, anterior)
    if await r.pg.evaluate("() => !!window.__busca({texto:'¡Nivel terminado!'})"): return None
    await r.seg(0.6)
    return (await r.info())['palabra']


async def esperar_primera(r):
    await r.hasta("() => { const i = window.__busca({info:true}); return i && i.libres > 0 && !i.terminado; }", 25)
    await r.seg(0.8)
    return (await r.info())['palabra']


async def main():
    t0 = time.time()
    async with async_playwright() as p:
        r = Grabadora(); await r.abrir(p)

        # ---------------- Título ----------------
        await r.tarjeta('c00_titulo', tarjeta('', 'Cómo se juega<br>paso a paso',
            'Misión 1 · Taller de recortes',
            f'<div style="margin-top:46px">{fichas("Nombrario", 104)}</div>'), seg=3.4)

        # ---------------- Empezar ----------------
        r.empezar('e01_empezar')
        await r.decir('En la portada, toca el botón <b>«Jugar»</b>.', chip='Empezar', pausa=1.2)
        await r.tocar({'texto': 'Jugar'}, despues=0.8)
        await r.busca({'texto': 'Listo'})
        await r.decir('Escribe tu nombre tocando sus letras en el teclado.', pausa=0.3)
        await r.escribir('sofi')
        await r.decir('Cuando termines, toca <b>«Listo»</b>.', pausa=0.2)
        await r.tocar({'texto': 'Listo'}, despues=0.5)
        await r.mostrar_mano(False)
        await r.decir('Tuga te cuenta la historia: el viento revolvió las letras de la isla.', pausa=1.0)
        p = await r.busca({'texto': '¡Sí, vamos!'}, max_s=25)
        await r.decir('Para ayudar, toca <b>«¡Sí, vamos!»</b>.', pausa=0.3)
        await r.tocar(p, despues=0.3)
        p = await r.busca({'empieza': 'Taller de recortes'})
        await r.decir('En el mapa, toca el <b>Taller de recortes</b>.', pausa=0.4)
        await r.tocar(p, despues=0.8)
        p = await r.busca({'texto': 'Tu nombre y nombres cortos'})
        await r.decir('Elige el <b>nivel 1</b>. Los otros se abren al ir ganando.', pausa=0.8)
        await r.tocar(p, despues=0.4)
        await r.mostrar_mano(False, 0.2)
        r.sub = ''; r.subop = 0

        # ---------------- Nivel 1 ----------------
        await r.tarjeta('c01_nivel1', tarjeta('Nivel 1', 'Tu nombre y nombres cortos',
            'Arma tu nombre con ayuda de las letras guía.'))
        r.empezar('e02_nivel1')
        r.chip = 'Nivel 1'; r.sub = 'Arma tu nombre letra por letra.'; r.subop = 1
        palabra = await esperar_primera(r)
        await r.decir(f'Arma tu nombre: toca las letras <b>en orden</b>, igual que el modelo de arriba.', pausa=0.6)
        await r.tocar({'necesaria': True}, s=0.8, despues=0.6)
        await r.decir('Las letras claritas dentro de las casillas te dicen cuál sigue.', pausa=0.5)
        await r.tocar({'necesaria': True}, s=0.8, despues=0.6)
        await r.decir('¿Te equivocaste? La letra <b>tiembla</b> y no pasa nada: busca otra.', pausa=0.3)
        await r.tocar({'mal': True}, s=0.8, despues=2.2)
        await r.decir('¿No la encuentras? Toca el <b>foco</b>: la letra correcta empieza a brincar.', pausa=0.3)
        await r.tocar({'texto': 'Pista'}, s=0.8, despues=1.6)
        await r.tocar({'pista': True}, s=0.8, despues=0.4)
        await resolver(r, 0.6)
        await r.decir('¡Muy bien! Ahora ayuda a tus amigos con sus nombres.', pausa=0.2)
        n = 0
        while (palabra := await siguiente(r, palabra)):
            if n: await r.decir(f'Ahora <b>«{palabra}»</b>: mira el modelo y toca las letras en orden.', pausa=0.2)
            await resolver(r, 0.5); n += 1
        await r.mostrar_mano(False)
        p = await r.busca({'texto': 'Siguiente nivel'}, max_s=25)
        await r.decir('Al terminar ves tus <b>estrellas</b>: entre menos errores, más estrellas.', chip='Resultado', pausa=2.6)
        await r.decir('Aquí hubo un error y una pista, por eso son 2. Con <b>«Repetir»</b> puedes ganar 3.', pausa=3.0)
        await r.decir('Para seguir, toca <b>«Siguiente nivel»</b>.', pausa=0.3)
        await r.tocar(p, despues=0.4)
        await r.mostrar_mano(False, 0.2)
        r.sub = ''; r.subop = 0

        # ---------------- Nivel 2 ----------------
        await r.tarjeta('c02_nivel2', tarjeta('Nivel 2', 'Copia el modelo',
            'Ya no hay letras guía y hay letras de más.'))
        r.empezar('e03_nivel2')
        r.chip = 'Nivel 2'; r.sub = 'Copia el modelo.'; r.subop = 1
        palabra = await esperar_primera(r)
        frases2 = ['Mira el <b>modelo</b> de arriba y cópialo letra por letra, en orden.',
                   'Cuidado: hay <b>letras de más</b>. Esas sobran y no se usan.',
                   'Fíjate en la primera: los nombres empiezan con <b>mayúscula</b>.']
        n = 0
        while palabra:
            await r.decir(frases2[min(n, 2)] if n < 3 else f'Ahora <b>«{palabra}»</b>.', pausa=0.7)
            await resolver(r, 0.65 if n == 0 else 0.6); n += 1
            palabra = await siguiente(r, palabra)
        await r.mostrar_mano(False)
        p = await r.busca({'texto': 'Siguiente nivel'}, max_s=25)
        await r.decir('¡Sin errores, 3 estrellas! Toca <b>«Siguiente nivel»</b>.', chip='Resultado', pausa=2.4)
        await r.tocar(p, despues=0.4)
        await r.mostrar_mano(False, 0.2)
        r.sub = ''; r.subop = 0

        # ---------------- Nivel 3 ----------------
        await r.tarjeta('c03_nivel3', tarjeta('Nivel 3', 'Escucha y arma',
            'El nombre no se ve: Tuga lo dice en voz alta.'))
        r.empezar('e04_nivel3')
        r.chip = 'Nivel 3'; r.sub = 'Escucha y arma.'; r.subop = 1
        palabra = await esperar_primera(r)
        await r.decir('Aquí el nombre <b>no se ve</b>. Solo aparece la primera letra.', pausa=1.0)
        await r.decir(f'Tuga lo dice en voz alta. Aquí dijo: <b>«{palabra}»</b>.', pausa=1.2)
        await r.decir('¿No lo oíste bien? Toca la <b>bocina</b> y lo repite.', pausa=0.3)
        await r.tocar({'texto': 'Escuchar'}, s=0.8, despues=1.4)
        await r.decir(f'Ahora arma <b>«{palabra}»</b> con las letras de abajo.', pausa=0.3)
        await resolver(r, 0.65)
        n = 0
        while (palabra := await siguiente(r, palabra)):
            await r.decir(f'Tuga dijo <b>«{palabra}»</b>. Repítelo en voz baja y busca cada letra.' if n == 0 else
                          f'<b>«{palabra}»</b>: empieza por la letra que ya está puesta.', pausa=0.8)
            await resolver(r, 0.6); n += 1
        await r.mostrar_mano(False)
        p = await r.busca({'texto': 'Volver al mapa'}, max_s=25)
        await r.decir('¡Completaste el <b>Taller de recortes</b> y ganaste una insignia!', chip='Resultado', pausa=3.2)
        await r.decir('Toca <b>«Volver al mapa»</b> para ver tus estrellas.', pausa=0.3)
        await r.tocar(p, despues=1.0)
        await r.mostrar_mano(False)
        await r.decir('En el mapa se ven tus estrellas. Las siguientes misiones llegarán pronto.', chip='Mapa', pausa=3.5)
        r.terminar()

        # ---------------- Cierre ----------------
        lista = ''.join(f'<div style="font:500 44px Fredoka;color:#2B2A3A;margin:14px 0;text-align:left;padding-left:120px">'
                        f'<span style="display:inline-grid;place-items:center;width:62px;height:62px;border-radius:50%;background:#0F7C8A;color:#FFFDF7;font-weight:600;margin-right:24px">{i}</span>{t}</div>'
                        for i, t in enumerate(['Toca las letras <b style="color:#E5487A;font-weight:600">en orden</b>.',
                                               'Si te atoras, toca el <b style="color:#E5487A;font-weight:600">foco</b>.',
                                               'En el nivel 3, la <b style="color:#E5487A;font-weight:600">bocina</b> repite el nombre.',
                                               'Con <b style="color:#E5487A;font-weight:600">«Repetir»</b> ganas más estrellas.'], 1))
        await r.tarjeta('c05_cierre', tarjeta('', '¿Te atoraste?', 'Recuerda:', f'<div style="margin-top:30px">{lista}</div>'), seg=6.0)

        await r.guardar_registros()
        print('LISTO en', round(time.time() - t0), 's · cuadros de juego', r.f, '· errores', r.errores, flush=True)
        await r.b.close()

asyncio.run(main())
