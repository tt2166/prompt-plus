import { owned } from '../core/tables.js';
import { sharpnessNow, sheetOf } from './canvas.js';
import { fading, grainSheet, luma, patchy, scaled, tonePixel, weavePixel, wornAt } from './grains.js';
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
const SOLID = 250;
const FIGURE_GRAINS = 0.5;
const DARK = 0.25;
const ON_DARK = 0.45;
const BACKDROP_GRAINS = 0.6;
const LIFTED = 0.35;

function tinted(sheet: HTMLCanvasElement | null, colour: string): HTMLCanvasElement | null {
  const layer = sheet ? sheetOf(sheet.width, sheet.height) : null;
  if (!sheet || !layer) return null;
  layer.pen.fillStyle = colour;
  layer.pen.fillRect(0, 0, sheet.width, sheet.height);
  layer.pen.globalCompositeOperation = 'destination-in';
  layer.pen.drawImage(sheet, 0, 0);
  return layer.canvas;
}

const backdropGrains = new Map<number, readonly [HTMLCanvasElement | null, HTMLCanvasElement | null]>();

function backdropGrainsFor(side: number): readonly [HTMLCanvasElement | null, HTMLCanvasElement | null] {
  const sheets = backdropGrains.get(side) ?? [grainSheet(side, side, SEED + 2, scaled(fading(HIGH), BACKDROP_GRAINS)), grainSheet(side, side, SEED + 4, scaled(fading(LOW), BACKDROP_GRAINS))];
  backdropGrains.set(side, sheets);
  return sheets;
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
      const dark = luma(red, green, blue) / 255 < DARK;
      const [toneRed, toneGreen, toneBlue] = woven ? weavePixel(red, green, blue, grain(column, row, seed + 7) < LIFTED) : tonePixel(red, green, blue, dark ? ON_DARK : 1);
      data[at] = toneRed;
      data[at + 1] = toneGreen;
      data[at + 2] = toneBlue;
    }
  }
  figure.putImageData(pixels, 0, 0);
}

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
  const drawn = sheetOf(side, side, { willReadFrequently: true });
  if (!picture || !drawn) return null;
  drawn.pen.drawImage(picture, 0, 0, side, side);
  grained(drawn.pen, side, seed, amount, true);
  return drawn.canvas;
}

export async function texturedPortrait(art: SVGSVGElement, value: string, size: number, className: string): Promise<HTMLCanvasElement | null> {
  const backdrop = owned(BACKDROPS, value);
  if (!backdrop) return null;
  const side = Math.round(size * sharpnessNow());
  const picture = await rastered(art, side);
  const drawn = sheetOf(side, side);
  const figure = sheetOf(side, side, { willReadFrequently: true });
  if (!picture || !drawn || !figure) return null;
  const { canvas: el, pen: context } = drawn;
  const [high, middle, low] = backdrop;
  const [highGrains, lowGrains] = backdropGrainsFor(side);
  context.fillStyle = middle;
  context.fillRect(0, 0, side, side);
  for (const layer of [tinted(highGrains, high), tinted(lowGrains, low)]) {
    if (layer) context.drawImage(layer, 0, 0);
  }
  figure.pen.drawImage(picture, 0, 0, side, side);
  grained(figure.pen, side);
  context.drawImage(figure.canvas, 0, 0);
  el.className = className;
  el.setAttribute('aria-hidden', 'true');
  return el;
}
