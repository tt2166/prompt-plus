import { sheetOf } from './canvas.js';
import { PAINT_SCALE, type Mask, type Masks } from './paint.js';
import type { PartName } from './shapes.js';

export interface Layer {
  readonly mask: Mask;
  readonly canvas: HTMLCanvasElement;
  readonly pen: CanvasRenderingContext2D;
}

export type Layers = ReadonlyMap<PartName, Layer>;
export type Matrix = readonly [number, number, number, number, number, number];

const shared = new WeakMap<Masks, Layers>();

function scratchLayers(masks: Masks): Layers | null {
  const layers = new Map<PartName, Layer>();
  for (const [name, mask] of masks) {
    const sheet = sheetOf(mask.sprite.width, mask.sprite.height);
    if (!sheet) return null;
    layers.set(name, { mask, ...sheet });
  }
  return layers;
}

export function layersOf(masks: Masks): Layers | null {
  const layers = shared.get(masks) ?? scratchLayers(masks);
  if (layers) shared.set(masks, layers);
  return layers;
}

export function inked(layers: Layers, name: PartName, colour: string): Layer | null {
  const layer = layers.get(name);
  if (!layer) return null;
  const { mask, pen } = layer;
  const [x, y, width, height] = mask.box;
  pen.setTransform(PAINT_SCALE, 0, 0, PAINT_SCALE, -x * PAINT_SCALE, -y * PAINT_SCALE);
  pen.globalCompositeOperation = 'copy';
  pen.fillStyle = colour;
  pen.fillRect(x, y, width, height);
  pen.setTransform(1, 0, 0, 1, 0, 0);
  pen.globalCompositeOperation = mask.toned ? 'hard-light' : 'destination-in';
  pen.drawImage(mask.sprite, 0, 0);
  if (mask.outline) {
    pen.setTransform(PAINT_SCALE, 0, 0, PAINT_SCALE, -x * PAINT_SCALE, -y * PAINT_SCALE);
    pen.globalCompositeOperation = 'destination-in';
    pen.fill(mask.outline);
  }
  return layer;
}

export function placed(context: CanvasRenderingContext2D, layers: Layers, name: PartName, colour: string, opacity = 1, matrix?: Matrix): void {
  const layer = inked(layers, name, colour);
  if (!layer) return;
  const [x, y, width, height] = layer.mask.box;
  context.save();
  if (matrix) context.transform(...matrix);
  context.globalAlpha = opacity;
  context.drawImage(layer.canvas, x, y, width, height);
  context.restore();
}
