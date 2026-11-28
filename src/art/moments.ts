import { clamp } from '../core/maths.js';

export interface Moment {
  readonly sky: readonly [string, string, string];
  readonly ground: readonly [string, string];
  readonly sun: readonly [number, number, number];
  readonly sunColour: string;
  readonly lightX: number;
  readonly wall: string;
  readonly roof: string;
  readonly bush: string;
  readonly door: string;
  readonly pane: string;
  readonly windows: number;
  readonly shadow: readonly [number, number];
  readonly stars: number;
  readonly moon: number;
  readonly cloud: string;
  readonly cloudOpacity: number;
}

const MOMENTS: ReadonlyArray<Moment> = [
  { sky: ['#e88fb8', '#f1a8c4', '#f9c99c'], ground: ['#5d9a6c', '#4f8a5e'], sun: [62, 174, 24], sunColour: '#ffd866', lightX: 62, wall: '#fbf1e2', roof: '#2a2f5e', bush: '#3d7a55', door: '#e8843c', pane: '#b9a5d8', windows: 0, shadow: [84, 0.16], stars: 0, moon: 0, cloud: '#fff8ee', cloudOpacity: 0.85 },
  { sky: ['#7ba6ee', '#9fc4f4', '#d2e4f8'], ground: ['#5fa56c', '#4e935c'], sun: [98, 98, 15], sunColour: '#fbd24e', lightX: 98, wall: '#fcf6e8', roof: '#2a2f5e', bush: '#3d7a55', door: '#e8843c', pane: '#7ea2ea', windows: 0, shadow: [44, 0.22], stars: 0, moon: 0, cloud: '#fffaf0', cloudOpacity: 0.95 },
  { sky: ['#5b87e2', '#7da6ee', '#aecaf5'], ground: ['#55a065', '#458e56'], sun: [150, 64, 14], sunColour: '#fbd24e', lightX: 150, wall: '#fdf8ec', roof: '#2a2f5e', bush: '#3a7852', door: '#e8843c', pane: '#6b8de3', windows: 0, shadow: [6, 0.26], stars: 0, moon: 0, cloud: '#fffaf0', cloudOpacity: 0.95 },
  { sky: ['#82b1ea', '#a4cdf0', '#dde9ec'], ground: ['#5ea062', '#4f8f54'], sun: [206, 94, 15], sunColour: '#fbd24e', lightX: 206, wall: '#fcf5e4', roof: '#2a2f5e', bush: '#3d7a52', door: '#e8843c', pane: '#7fa6e6', windows: 0, shadow: [44, 0.22], stars: 0, moon: 0, cloud: '#fffaf0', cloudOpacity: 0.95 },
  { sky: ['#f2b548', '#f8d264', '#fde8a6'], ground: ['#6f9a52', '#5f8a46'], sun: [240, 130, 19], sunColour: '#fff6d6', lightX: 240, wall: '#fbeccf', roof: '#2a2f5e', bush: '#4a7a48', door: '#e8843c', pane: '#f0a04e', windows: 0, shadow: [86, 0.26], stars: 0, moon: 0, cloud: '#fff4dc', cloudOpacity: 0.9 },
  { sky: ['#dc6a8c', '#f0926a', '#f9c26c'], ground: ['#4f8658', '#42774c'], sun: [245, 174, 27], sunColour: '#ffd35c', lightX: 245, wall: '#f4dfc6', roof: '#282c5a', bush: '#37694a', door: '#d9743a', pane: '#e8a070', windows: 1, shadow: [112, 0.2], stars: 0, moon: 0, cloud: '#ffe6d2', cloudOpacity: 0.85 },
  { sky: ['#665cb6', '#8a7fcf', '#d79cc4'], ground: ['#3b6f58', '#31604c'], sun: [250, 214, 27], sunColour: '#ffc98a', lightX: 250, wall: '#cdc3d8', roof: '#262a55', bush: '#2d5c4a', door: '#c4683a', pane: '#a89ec0', windows: 1, shadow: [28, 0.08], stars: 0.55, moon: 0.45, cloud: '#b9b0ea', cloudOpacity: 0.8 },
  { sky: ['#262f6e', '#34408a', '#4d5cab'], ground: ['#2a5a50', '#234c44'], sun: [250, 230, 27], sunColour: '#ffc98a', lightX: 240, wall: '#b4aecb', roof: '#1f2348', bush: '#214a40', door: '#b8683a', pane: '#8f8ab0', windows: 1, shadow: [30, 0.2], stars: 1, moon: 1, cloud: '#6f78bc', cloudOpacity: 0.8 },
];

export const PAPER = '#f7f4ec';
export const WIDTH = 300;
export const HEIGHT = 200;
export const TOP = 31;
export const SPARKLE = 'M0 -4.600Q.550 -.550 4.600 0Q.550 .550 0 4.600Q-.550 .550 -4.600 0Q-.550 -.550 0 -4.600Z';
export const SPARKLES: ReadonlyArray<readonly [number, number, number]> = [[150, 56, 0.9], [198, 96, 0.8], [282, 110, 0.85], [34, 96, 0.7]];
export const STARS: ReadonlyArray<readonly [number, number, number]> = [[40, 112, 0.8], [96, 100, 0.6], [128, 114, 0.6], [228, 108, 0.6], [286, 72, 0.7], [18, 132, 0.5], [262, 134, 0.5]];
export const CLOUDS: ReadonlyArray<readonly ['cloudA' | 'cloudB' | 'cloudC', number, number, number, number]> = [
  ['cloudA', 176, 200, 58, 0.86],
  ['cloudB', 252, 140, 72, 0.68],
  ['cloudC', -62, 162, 86, 0.6],
];
export const MOON: readonly [number, number] = [240, 66];
export const BASE: readonly [number, number, number] = [111, 195, 176];

export const channels = (hex: string): ReadonlyArray<number> => [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
export const mix = (from: string, to: string, amount: number): string => {
  const a = channels(from);
  const b = channels(to);
  return `#${a.map((value, index) => Math.round(value + ((b[index] ?? value) - value) * amount).toString(16).padStart(2, '0')).join('')}`;
};
const between = (a: number, b: number, amount: number): number => a + (b - a) * amount;

function blend(a: Moment, b: Moment, t: number): Moment {
  const colour = (x: string, y: string): string => mix(x, y, t);
  return {
    sky: [colour(a.sky[0], b.sky[0]), colour(a.sky[1], b.sky[1]), colour(a.sky[2], b.sky[2])],
    ground: [colour(a.ground[0], b.ground[0]), colour(a.ground[1], b.ground[1])],
    sun: [between(a.sun[0], b.sun[0], t), between(a.sun[1], b.sun[1], t), between(a.sun[2], b.sun[2], t)],
    sunColour: colour(a.sunColour, b.sunColour),
    lightX: between(a.lightX, b.lightX, t),
    wall: colour(a.wall, b.wall),
    roof: colour(a.roof, b.roof),
    bush: colour(a.bush, b.bush),
    door: colour(a.door, b.door),
    pane: colour(a.pane, b.pane),
    windows: between(a.windows, b.windows, t),
    shadow: [between(a.shadow[0], b.shadow[0], t), between(a.shadow[1], b.shadow[1], t)],
    stars: between(a.stars, b.stars, t),
    moon: between(a.moon, b.moon, t),
    cloud: colour(a.cloud, b.cloud),
    cloudOpacity: between(a.cloudOpacity, b.cloudOpacity, t),
  };
}

export interface Light {
  readonly now: Moment;
  readonly progress: number;
  readonly cast: { readonly reach: number; readonly drop: number; readonly colour: string; readonly strength: number };
  readonly wall: { readonly left: string; readonly right: string; readonly gable: string };
}

export const LAST_MOMENT = MOMENTS.length - 1;

export function lightAt(position: number): Light | null {
  const last = MOMENTS.length - 1;
  const clamped = clamp(position, 0, last);
  const lower = Math.min(last - 1, Math.floor(clamped));
  const first = MOMENTS[lower];
  const second = MOMENTS[lower + 1];
  if (!first || !second) return null;
  const now = blend(first, second, clamped - lower);
  const side = clamp((150 - now.lightX) / 36, -1, 1);
  const reach = now.shadow[0] * side;
  const lean = clamp((now.lightX - 150) / 100, -1, 1);
  const towardLight = mix(now.wall, '#ffffff', 0.1 * Math.abs(lean));
  const awayFromLight = mix(now.wall, now.sky[0], 0.16 * Math.abs(lean));
  return {
    now,
    progress: clamped / last,
    cast: { reach, drop: Math.min(18, 5 + Math.abs(reach) * 0.14), colour: mix(now.ground[1], '#10241c', 0.6), strength: now.shadow[1] },
    wall: { left: lean < 0 ? towardLight : awayFromLight, right: lean < 0 ? awayFromLight : towardLight, gable: lean < 0 ? towardLight : mix(now.wall, now.sky[0], 0.08 * Math.abs(lean)) },
  };
}
