import { fading, grainSheet, patchy, scaled, tonePixel, weavePixel, wornAt } from './grains.js';
import { grain } from './paint.js';

type Backdrop = readonly [string, string, string];

const BACKDROPS: Readonly<Record<string, Backdrop>> = {
  kai: ['#b9d4fa', '#dbeafe', '#f6f1e4'],
  tyson: ['#fbdc8c', '#fef3c7', '#f9eedd'],
  mum: ['#f6c3dc', '#fce7f3', '#f8efe2'],
  dad: ['#b3ebc8', '#dcfce7', '#f3f1e2'],
};
const SEED = 91;
const HIGH: readonly [number, number] = [0, 0.62];
const LOW: readonly [number, number] = [1, 0.42];
const SHARPEST = 3;
const SHARP_ENOUGH = 2;
const SOLID = 250;
const FIGURE_GRAINS = 0.5;
const DARK = 0.25;
const ON_DARK = 0.45;
const BACKDROP_GRAINS = 0.6;
const LIFTED = 0.35;

function tinted(sheet: HTMLCanvasElement | null, colour: string): HTMLCanvasElement | null {
  if (!sheet) return null;
  const layer = document.createElement('canvas');
  layer.width = sheet.width;
  layer.height = sheet.height;
  const pen = layer.getContext('2d');
  if (!pen) return null;
  pen.fillStyle = colour;
  pen.fillRect(0, 0, layer.width, layer.height);
  pen.globalCompositeOperation = 'destination-in';
  pen.drawImage(sheet, 0, 0);
  return layer;
}

function grained(figure: CanvasRenderingContext2D, side: number, seed = SEED, amount = FIGURE_GRAINS, woven = false): void {
  const pixels = figure.getImageData(0, 0, side, side);
  const { data } = pixels;
  for (let row = 0; row < side; row += 1) {
    for (let column = 0; column < side; column += 1) {
      const at = (row * side + column) * 4;
      if ((data[at + 3] ?? 0) < SOLID) continue;
      if (grain(column, row, seed) >= amount * patchy(row / side, wornAt(column, row, seed))) continue;
      const [red, green, blue] = [data[at] ?? 0, data[at + 1] ?? 0, data[at + 2] ?? 0];
      const dark = (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255 < DARK;
      const [toneRed, toneGreen, toneBlue] = woven ? weavePixel(red, green, blue, grain(column, row, seed + 7) < LIFTED) : tonePixel(red, green, blue, dark ? ON_DARK : 1);
      data[at] = toneRed;
      data[at + 1] = toneGreen;
      data[at + 2] = toneBlue;
    }
  }
  figure.putImageData(pixels, 0, 0);
}

const sharpnessNow = (): number => Math.min(SHARPEST, Math.max(SHARP_ENOUGH, window.devicePixelRatio || 1));

function rastered(art: SVGSVGElement, side: number): Promise<HTMLImageElement | null> {
  const copy = art.cloneNode(true);
  if (!(copy instanceof SVGSVGElement)) return Promise.resolve(null);
  copy.setAttribute('width', String(side));
  copy.setAttribute('height', String(side));
  const source = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  return new Promise((done) => {
    const picture = new Image();
    picture.onerror = () => done(null);
    picture.onload = () => done(picture);
    picture.src = source;
  });
}

export async function grainedArt(art: SVGSVGElement, size: number, seed: number, amount: number): Promise<HTMLCanvasElement | null> {
  const side = Math.round(size * sharpnessNow());
  const picture = await rastered(art, side);
  const el = document.createElement('canvas');
  el.width = el.height = side;
  const pen = el.getContext('2d', { willReadFrequently: true });
  if (!picture || !pen) return null;
  pen.drawImage(picture, 0, 0, side, side);
  grained(pen, side, seed, amount, true);
  return el;
}

export async function texturedPortrait(art: SVGSVGElement, value: string, size: number, className: string): Promise<HTMLCanvasElement | null> {
  const backdrop = BACKDROPS[value];
  if (!backdrop) return null;
  const side = Math.round(size * sharpnessNow());
  const picture = await rastered(art, side);
  const el = document.createElement('canvas');
  const figure = document.createElement('canvas');
  el.width = el.height = figure.width = figure.height = side;
  const context = el.getContext('2d');
  const figurePen = figure.getContext('2d', { willReadFrequently: true });
  if (!picture || !context || !figurePen) return null;
  const [high, middle, low] = backdrop;
  context.fillStyle = middle;
  context.fillRect(0, 0, side, side);
  for (const layer of [tinted(grainSheet(side, side, SEED + 2, scaled(fading(HIGH), BACKDROP_GRAINS)), high), tinted(grainSheet(side, side, SEED + 4, scaled(fading(LOW), BACKDROP_GRAINS)), low)]) {
    if (layer) context.drawImage(layer, 0, 0);
  }
  figurePen.drawImage(picture, 0, 0, side, side);
  grained(figurePen, side);
  context.drawImage(figure, 0, 0);
  el.className = className;
  el.setAttribute('aria-hidden', 'true');
  return el;
}
