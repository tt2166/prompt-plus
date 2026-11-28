import { clamp } from '../core/maths.js';
import { sheetOf } from './canvas.js';
import { channels, mix } from './moments.js';
import { grain } from './paint.js';

export type Share = (down: number, worn: number) => number;

const GRAIN = { patch: 9, thin: 0.04, thick: 0.34, lighter: 0.38, darker: 0.18, shade: '#7a5a3a', light: 0.62, fade: 1.3, most: 0.8 } as const;

export function grainSheet(width: number, height: number, seed: number, share: Share): HTMLCanvasElement | null {
  const sheet = sheetOf(width, height);
  if (!sheet) return null;
  const specks = new ImageData(width, height);
  for (let row = 0; row < height; row += 1) {
    for (let column = 0; column < width; column += 1) {
      const worn = wornAt(column, row, seed);
      if (grain(column, row, seed) < share(row / height, worn)) specks.data[(row * width + column) * 4 + 3] = 255;
    }
  }
  sheet.pen.putImageData(specks, 0, 0);
  return sheet.canvas;
}

export const patchy: Share = (_, worn) => GRAIN.thin + (GRAIN.thick - GRAIN.thin) * worn * worn;
export const scaled = (share: Share, amount: number): Share => (down, worn) => share(down, worn) * amount;
export const fading = ([full, none]: readonly [number, number]): Share => (down) => GRAIN.most * clamp((down - none) / (full - none), 0, 1) ** GRAIN.fade;

export type Rgb = readonly [number, number, number];

export const luma = (red: number, green: number, blue: number): number => 0.2126 * red + 0.7152 * green + 0.0722 * blue;

const SHADE_RGB: Rgb = [0x7a, 0x5a, 0x3a];

export function tonePixel(red: number, green: number, blue: number, strength = 1): Rgb {
  const light = luma(red, green, blue) / 255;
  const [toward, full]: readonly [Rgb, number] = light > GRAIN.light ? [SHADE_RGB, GRAIN.darker] : [[255, 255, 255], GRAIN.lighter];
  const amount = full * strength;
  return [red + (toward[0] - red) * amount, green + (toward[1] - green) * amount, blue + (toward[2] - blue) * amount];
}

const WEAVE = { deep: 0.92, deeper: 0.85, lifted: 1.22, dim: 0.2, richer: 0.12 } as const;

export function weavePixel(red: number, green: number, blue: number, strong: boolean): Rgb {
  const grey = luma(red, green, blue);
  const by = grey / 255 < WEAVE.dim ? WEAVE.lifted : strong ? WEAVE.deeper : WEAVE.deep;
  const rich = (value: number): number => clamp((value + (value - grey) * WEAVE.richer) * by, 0, 255);
  return [rich(red), rich(green), rich(blue)];
}

export const wornAt = (column: number, row: number, seed: number): number => grain(Math.floor(column / GRAIN.patch), Math.floor(row / GRAIN.patch), seed + 1);

export function toneOf(colour: string): string {
  const [red = 0, green = 0, blue = 0] = channels(colour).map((value) => value / 255);
  return luma(red, green, blue) > GRAIN.light ? mix(colour, GRAIN.shade, GRAIN.darker) : mix(colour, '#ffffff', GRAIN.lighter);
}
