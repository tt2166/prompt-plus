import { mix } from './moments.js';
import { grain } from './paint.js';

export type Share = (down: number, worn: number) => number;

const GRAIN = { patch: 9, thin: 0.04, thick: 0.34, lighter: 0.38, darker: 0.18, shade: '#7a5a3a', light: 0.62, fade: 1.3, most: 0.8 } as const;

export function grainSheet(width: number, height: number, seed: number, share: Share): HTMLCanvasElement | null {
  const sheet = document.createElement('canvas');
  sheet.width = width;
  sheet.height = height;
  const pen = sheet.getContext('2d');
  if (!pen) return null;
  const specks = new ImageData(width, height);
  for (let row = 0; row < height; row += 1) {
    for (let column = 0; column < width; column += 1) {
      const worn = wornAt(column, row, seed);
      if (grain(column, row, seed) < share(row / height, worn)) specks.data[(row * width + column) * 4 + 3] = 255;
    }
  }
  pen.putImageData(specks, 0, 0);
  return sheet;
}

export const patchy: Share = (_, worn) => GRAIN.thin + (GRAIN.thick - GRAIN.thin) * worn * worn;
export const scaled = (share: Share, amount: number): Share => (down, worn) => share(down, worn) * amount;
export const fading = ([full, none]: readonly [number, number]): Share => (down) => GRAIN.most * Math.max(0, Math.min(1, (down - none) / (full - none))) ** GRAIN.fade;

export type Rgb = readonly [number, number, number];

const SHADE_RGB: Rgb = [0x7a, 0x5a, 0x3a];

export function tonePixel(red: number, green: number, blue: number, strength = 1): Rgb {
  const light = (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255;
  const [toward, full]: readonly [Rgb, number] = light > GRAIN.light ? [SHADE_RGB, GRAIN.darker] : [[255, 255, 255], GRAIN.lighter];
  const amount = full * strength;
  return [red + (toward[0] - red) * amount, green + (toward[1] - green) * amount, blue + (toward[2] - blue) * amount];
}

const WEAVE = { deep: 0.92, deeper: 0.85, lifted: 1.22, dim: 0.2, richer: 0.12 } as const;

export function weavePixel(red: number, green: number, blue: number, strong: boolean): Rgb {
  const light = (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255;
  const by = light < WEAVE.dim ? WEAVE.lifted : strong ? WEAVE.deeper : WEAVE.deep;
  const grey = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  const rich = (value: number): number => Math.max(0, Math.min(255, (value + (value - grey) * WEAVE.richer) * by));
  return [rich(red), rich(green), rich(blue)];
}

export const wornAt = (column: number, row: number, seed: number): number => grain(Math.floor(column / GRAIN.patch), Math.floor(row / GRAIN.patch), seed + 1);

export function toneOf(colour: string): string {
  const [red, green, blue] = [1, 3, 5].map((at) => parseInt(colour.slice(at, at + 2), 16) / 255);
  const light = 0.2126 * (red ?? 0) + 0.7152 * (green ?? 0) + 0.0722 * (blue ?? 0);
  return light > GRAIN.light ? mix(colour, GRAIN.shade, GRAIN.darker) : mix(colour, '#ffffff', GRAIN.lighter);
}
