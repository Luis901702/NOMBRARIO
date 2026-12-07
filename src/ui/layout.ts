// Reparto de la pantalla entre Tuga (guía), la barra superior y el área de juego.
// Horizontal: Tuga y su globo ocupan una columna a la izquierda.
// Vertical:   Tuga ocupa una franja abajo y el globo crece a su derecha.
import type Phaser from 'phaser';
import { dims } from '../core/escala';

export const BARRA = 132;           // alto reservado para la barra superior
export const MARGEN = 28;

export interface Rect { x: number; y: number; w: number; h: number; }
export interface LayoutGuia {
  vertical: boolean;
  tugaX: number; tugaY: number; tugaAlto: number;
  globoX: number; globoAncho: number; globoBase: number;   // base = borde inferior del globo
  colaX: number;
  area: Rect;                                              // donde va el juego
}

export function layoutGuia(scene: Phaser.Scene): LayoutGuia {
  const { W, H, vertical } = dims(scene);
  if (!vertical) {
    const tugaAlto = Math.round(H * 0.3);
    const globoAncho = Math.round(Math.min(560, Math.max(400, W * 0.28)));
    const col = globoAncho + MARGEN * 2;
    return {
      vertical, tugaAlto, tugaX: Math.round(tugaAlto * 0.62), tugaY: H - 18,
      globoX: MARGEN, globoAncho, globoBase: H - tugaAlto - 36, colaX: Math.round(tugaAlto * 0.55),
      area: { x: col, y: BARRA, w: W - col - MARGEN, h: H - BARRA - MARGEN },
    };
  }
  const tugaAlto = Math.round(Math.min(330, H * 0.14));
  const tugaAncho = Math.round(tugaAlto * 0.62);
  const franja = tugaAlto + 40;
  return {
    vertical, tugaAlto, tugaX: MARGEN + tugaAncho / 2 + 10, tugaY: H - 14,
    globoX: MARGEN + tugaAncho + 34, globoAncho: W - (MARGEN + tugaAncho + 34) - MARGEN, globoBase: H - 24,
    colaX: MARGEN + tugaAncho + 34,
    area: { x: MARGEN, y: BARRA, w: W - MARGEN * 2, h: H - BARRA - franja - 10 },
  };
}

export const areaJuego = (scene: Phaser.Scene) => layoutGuia(scene).area;
