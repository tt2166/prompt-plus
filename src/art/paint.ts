import { PARTS, type Box, type Outline, type Part, type PartName } from './shapes.js';

export const PAINT_SCALE = 3;

export interface Mask {
  readonly sprite: HTMLCanvasElement;
  readonly box: Box;
  readonly outline: Path2D | null;
  readonly toned: boolean;
}

export type Masks = ReadonlyMap<PartName, Mask>;

interface Cell {
  readonly part: Part;
  readonly x: number;
  readonly y: number;
}

const SHEET_WIDTH = 660;
const GAP = 4;
const CRAYON = 'crayon';
const BRUSH_SIZE = 0.55;
const COVER = 1.7;
const GRAIN_SIZE = 2;
const GRAIN_FALLOFF = 1.5;
const INK = '#000000';
const PAPER = '#ffffff';

const pause = (): Promise<void> => new Promise((resolve) => window.setTimeout(resolve, 0));

function layout(): { readonly cells: ReadonlyArray<Cell>; readonly height: number } {
  let x = 0;
  let y = 0;
  let shelf = 0;
  const cells = PARTS.map((part): Cell => {
    const [, , width, height] = part.box;
    if (x + width + GAP > SHEET_WIDTH) {
      x = 0;
      y += shelf + GAP;
      shelf = 0;
    }
    const cell = { part, x, y };
    x += width + GAP;
    shelf = Math.max(shelf, height);
    return cell;
  });
  return { cells, height: y + shelf };
}

function settled(gl: WebGL2RenderingContext): Promise<void> {
  return new Promise((resolve, reject) => {
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    if (!sync) {
      resolve();
      return;
    }
    const poll = (): void => {
      if (gl.isContextLost()) {
        reject(new Error('The drawing context was lost'));
        return;
      }
      if (gl.clientWaitSync(sync, 0, 0) === gl.TIMEOUT_EXPIRED) {
        window.setTimeout(poll, 16);
        return;
      }
      gl.deleteSync(sync);
      resolve();
    };
    poll();
  });
}

export function grain(column: number, row: number, seed: number): number {
  let mixed = Math.imul(Math.floor(column / GRAIN_SIZE), 374761393) ^ Math.imul(Math.floor(row / GRAIN_SIZE), 668265263) ^ Math.imul(seed, 2246822519);
  mixed = Math.imul(mixed ^ (mixed >>> 13), 1274126177);
  return ((mixed ^ (mixed >>> 16)) >>> 0) / 4294967296;
}

function outlineOf(part: Part): Path2D | null {
  if (!part.shapes) return null;
  const path = new Path2D();
  for (const shape of part.shapes) {
    shape.forEach(([x, y], index) => (index === 0 ? path.moveTo(x, y) : path.lineTo(x, y)));
    path.closePath();
  }
  return path;
}

function maskOf(cell: Cell, pixels: Uint8Array, sheetWidth: number, sheetHeight: number): Mask | null {
  const { part } = cell;
  const left = Math.round(cell.x * PAINT_SCALE);
  const top = Math.round(cell.y * PAINT_SCALE);
  const width = Math.round(part.box[2] * PAINT_SCALE);
  const height = Math.round(part.box[3] * PAINT_SCALE);
  const toned = part.speck !== undefined;
  const image = new ImageData(width, height);
  for (let row = 0; row < height; row += 1) {
    const from = ((sheetHeight - 1 - (top + row)) * sheetWidth + left) * 4;
    const y = part.box[1] + row / PAINT_SCALE;
    for (let column = 0; column < width; column += 1) {
      const source = from + column * 4;
      const cover = Math.min(1, (1 - ((pixels[source] ?? 255) + (pixels[source + 1] ?? 255) + (pixels[source + 2] ?? 255)) / 765) * COVER);
      const grey = Math.round((0.5 + (part.speck ?? 0) * (1 - cover)) * 255);
      const at = (row * width + column) * 4;
      image.data[at] = grey;
      image.data[at + 1] = grey;
      image.data[at + 2] = grey;
      const kept = part.grains && grain(column, row, part.seed) >= Math.max(0, Math.min(1, (part.grains[1] - y) / (part.grains[1] - part.grains[0]))) ** GRAIN_FALLOFF ? 0 : 1;
      image.data[at + 3] = Math.round((toned ? 1 : cover) * kept * 255);
    }
  }
  const sprite = document.createElement('canvas');
  sprite.width = width;
  sprite.height = height;
  const context = sprite.getContext('2d');
  if (!context) return null;
  context.putImageData(image, 0, 0);
  return { sprite, box: part.box, outline: outlineOf(part), toned };
}

function rowsOver(part: Part): ReadonlyArray<Outline> {
  const points = (part.shapes ?? []).flat();
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const [left, right, top, bottom] = [Math.min(...xs) - 1, Math.max(...xs) + 1, Math.min(...ys) - 1, Math.max(...ys) + 1];
  const gap = part.crayon[0];
  return Array.from({ length: Math.ceil((bottom - top) / gap) + 1 }, (_, row): Outline => [
    [left, top + row * gap + Math.sin(row * 12.9898 + part.seed) * gap * 0.35],
    [right, top + row * gap + Math.sin(row * 7.233 + part.seed) * gap * 0.35],
  ]);
}

async function paint(): Promise<Masks | null> {
  const brush = await import('p5.brush/standalone');
  const { cells, height } = layout();
  const sheet = brush.createCanvas(SHEET_WIDTH * PAINT_SCALE, height * PAINT_SCALE, { pixelDensity: 1, parent: null });
  const gl = sheet.getContext('webgl2');
  if (!gl) return null;
  brush.scaleBrushes(BRUSH_SIZE * PAINT_SCALE);
  brush.clear(PAPER);
  for (const { part, x, y } of cells) {
    brush.seed(part.seed);
    brush.noiseSeed(part.seed);
    brush.push();
    brush.translate((x - part.box[0] - SHEET_WIDTH / 2) * PAINT_SCALE, (y - part.box[1] - height / 2) * PAINT_SCALE);
    brush.scale(PAINT_SCALE);
    brush.noHatch();
    brush.noFill();
    brush.set(CRAYON, INK, part.crayon[1]);
    for (const stroke of part.strokes ?? rowsOver(part)) brush.spline(stroke, 0);
    brush.pop();
    brush.render();
    await pause();
  }
  await settled(gl);
  const pixels = new Uint8Array(sheet.width * sheet.height * 4);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.readPixels(0, 0, sheet.width, sheet.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
  const masks = new Map<PartName, Mask>();
  for (const cell of cells) {
    const mask = maskOf(cell, pixels, sheet.width, sheet.height);
    if (!mask) return null;
    masks.set(cell.part.name, mask);
    await pause();
  }
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return masks;
}

let painted: Promise<Masks | null> | null = null;

export function paintedMasks(): Promise<Masks | null> {
  painted ??= paint().catch(() => null);
  return painted;
}
