import { mix } from '../../../../art/moments.js';

export const ECRU = '#efe6d2';
export const WHITE = '#fbf8f1';
export const INK = '#2f3136';
export const BUTTER = '#f4dc7a';
export const COBALT = '#2f55b8';
export const SAGE = '#9bb59a';
export const RUST = '#c8643c';
export const GOLD = '#d9a441';
export const GUM = '#c99a5b';

export const fill = (d: string, colour: string): string => `<path d="${d}" fill="${colour}"/>`;
export const line = (d: string, colour: string, width: number): string => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const bar = (d: string, colour: string, width: number): string => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="butt" stroke-linejoin="round"/>`;
export const dot = (x: number, y: number, radius: number, colour: string): string => `<circle cx="${x}" cy="${y}" r="${radius}" fill="${colour}"/>`;
export const dots = (points: ReadonlyArray<readonly [number, number]>, radius: number, colour: string): string => points.map(([x, y]) => dot(x, y, radius, colour)).join('');
export const flipped = (d: string): string => d.replace(/(-?\d*\.?\d+) (-?\d*\.?\d+)/g, (_, x: string, y: string) => `${Math.round((60 - Number(x)) * 100) / 100} ${y}`);
export const both = (d: string, colour: string): string => fill(d, colour) + fill(flipped(d), colour);
export const bothLines = (d: string, colour: string, width: number): string => line(d, colour, width) + line(flipped(d), colour, width);
export const shade = (colour: string, amount = 0.24): string => mix(colour, '#17141f', amount);
export const tint = (colour: string, amount = 0.36): string => mix(colour, '#ffffff', amount);
export const warm = (colour: string, amount = 0.28): string => mix(colour, '#7d6f58', amount);
