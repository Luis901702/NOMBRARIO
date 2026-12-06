import type Phaser from 'phaser';

export const W = 1920;
export const H = 1080;

export const C = {
  mar: 0x0f7c8a, marOsc: 0x0a5c67, espuma: 0xcff3ee, arena: 0xffe9b0, arenaOsc: 0xf2cf7a,
  papel: 0xfffdf7, tinta: 0x22264b, tintaSuave: 0x4a4f7a, hibisco: 0xe5487a, mango: 0xffa928, mangoOsc: 0xc97a0a, hoja: 0x2fa35a,
};
export const CSS = {
  tinta: '#22264B', tintaSuave: '#4A4F7A', papel: '#FFFDF7', mar: '#0F7C8A', marOsc: '#0A5C67', blanco: '#FFFFFF', mango: '#FFA928',
};

export const FUENTE = 'Fredoka, "Trebuchet MS", sans-serif';

/** Fuentes de las letras de collage (variedad intencional, como el original) */
export const FUENTES_COLLAGE = [
  'Fredoka', 'Georgia', '"Trebuchet MS"', '"Arial Black"', 'Verdana', '"Palatino Linotype", Palatino', 'Fredoka', '"Courier New"',
];

/** índice de recorte (1-12) cuyo papel es oscuro -> letra blanca */
export const RECORTE_OSCURO = new Set([8, 9, 10]);

export const DPR = Math.min(window.devicePixelRatio || 1, 2);

export const txt = (size: number, color = CSS.tinta, extra: Phaser.Types.GameObjects.Text.TextStyle = {}): Phaser.Types.GameObjects.Text.TextStyle => ({
  fontFamily: FUENTE, fontSize: `${size}px`, color, fontStyle: '600', resolution: DPR, ...extra,
});
