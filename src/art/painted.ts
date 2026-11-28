import { clamp } from '../core/maths.js';
import { sharpnessNow } from './canvas.js';
import { BASE, CLOUDS, HEIGHT, lightAt, mix, MOON, PAPER, SPARKLE, SPARKLES, STARS, TOP, WIDTH } from './moments.js';
import { inked as inkedOn, layersOf, placed, type Layer, type Matrix } from './ink.js';
import { grain, PAINT_SCALE, type Masks } from './paint.js';
import type { PartName } from './shapes.js';

export interface PaintedScene {
  readonly el: HTMLCanvasElement;
  paint(position: number): void;
}

const SUN_SIZE = 20;
const SHADOW = { tuck: 1.5, solid: 0.4, falloff: 1.3, side: 2.2, strength: 1.9, seed: 41, trail: 0.4 };
let sparkle: Path2D | null = null;
const KNOB: readonly [number, number, number] = [147.9, 165.4, 1];
const SUN_SETS_AT = 188;
const WASH = 0.4;
const MOON_PAINT = '#ffe58a';
const CLOUD_EDGE: readonly [number, number, number] = [14, 286, 34];

const grainLevels = new Map<string, Uint8Array>();

function levelsFor(width: number, height: number): Uint8Array {
  const key = `${width}x${height}`;
  const levels = grainLevels.get(key) ?? Uint8Array.from({ length: width * height }, (_, index) => Math.floor(grain(index % width, Math.floor(index / width), SHADOW.seed) * 256));
  grainLevels.set(key, levels);
  return levels;
}

export function paintedScene(masks: Masks): PaintedScene | null {
  const el = document.createElement('canvas');
  const sharpness = sharpnessNow(1) * 1.07;
  el.width = Math.round(WIDTH * sharpness);
  el.height = Math.round((HEIGHT - TOP) * sharpness);
  el.className = 'pp-light__picture';
  const context = el.getContext('2d');
  if (!context) return null;
  const layers = layersOf(masks);
  if (!layers) return null;
  const land = masks.get('ground')?.outline ?? null;
  const shade = layers.get('shade');
  const veil = shade ? document.createElement('canvas') : null;
  const veilPen = veil?.getContext('2d') ?? null;
  const grains = shade && veil && veilPen ? new ImageData(shade.canvas.width, shade.canvas.height) : null;
  if (veil && grains) {
    veil.width = grains.width;
    veil.height = grains.height;
  }
  const levels = grains ? levelsFor(grains.width, grains.height) : null;

  const castShadow = (reach: number, drop: number, colour: string, opacity: number): void => {
    if (!shade || !veil || !veilPen || !grains || !levels) return;
    const [boxLeft, boxTop, boxWidth, boxHeight] = shade.mask.box;
    const [left, right, base] = BASE;
    const top = base - SHADOW.tuck;
    const { data, width, height } = grains;
    data.fill(0);
    for (let row = 0; row < height; row += 1) {
      const y = boxTop + (row + 0.5) / PAINT_SCALE;
      const depth = (y - base) / drop;
      if (y < top || depth > 1) continue;
      const along = Math.max(0, depth);
      const lean = reach * along;
      const near = reach >= 0 ? left + lean * SHADOW.trail : left + lean;
      const far = reach >= 0 ? right + lean : right + lean * SHADOW.trail;
      const kept = depth <= SHADOW.solid ? 1 : ((1 - depth) / (1 - SHADOW.solid)) ** SHADOW.falloff;
      const soft = 0.3 + SHADOW.side * along;
      const from = Math.max(0, Math.floor((near - boxLeft) * PAINT_SCALE));
      const to = Math.min(width - 1, Math.ceil((far - boxLeft) * PAINT_SCALE));
      for (let column = from; column <= to; column += 1) {
        const x = boxLeft + (column + 0.5) / PAINT_SCALE;
        const edge = clamp(Math.min(x - near, far - x) / soft, 0, 1);
        if ((levels[row * width + column] ?? 255) < kept * edge * 256) data[(row * width + column) * 4 + 3] = 255;
      }
    }
    veilPen.putImageData(grains, 0, 0);
    if (!inked('shade', colour)) return;
    shade.pen.setTransform(1, 0, 0, 1, 0, 0);
    shade.pen.globalCompositeOperation = 'destination-in';
    shade.pen.drawImage(veil, 0, 0);
    context.save();
    if (land) context.clip(land);
    context.globalAlpha = opacity;
    context.drawImage(shade.canvas, boxLeft, boxTop, boxWidth, boxHeight);
    context.restore();
  };

  const inked = (name: PartName, colour: string): Layer | null => inkedOn(layers, name, colour);
  const place = (name: PartName, colour: string, opacity = 1, matrix?: Matrix): void => placed(context, layers, name, colour, opacity, matrix);

  return {
    el,
    paint(position: number): void {
      const light = lightAt(position);
      if (!light) return;
      const { now, progress, cast } = light;
      const zoom = el.width / WIDTH;
      const sky = now.sky[1];
      context.setTransform(zoom, 0, 0, zoom, 0, -TOP * zoom);
      context.globalAlpha = 1;
      context.globalCompositeOperation = 'source-over';
      context.fillStyle = PAPER;
      context.fillRect(0, TOP, WIDTH, HEIGHT - TOP);
      place('wash', mix(sky, PAPER, WASH));
      place('sky', sky);
      place('high', now.sky[0]);
      place('low', now.sky[2]);

      if (now.stars > 0.01) {
        sparkle ??= new Path2D(SPARKLE);
        const sparkleShape = sparkle;
        context.fillStyle = '#fffaf0';
        context.globalAlpha = now.stars * 0.85;
        for (const [x, y, radius] of STARS) {
          context.beginPath();
          context.arc(x, y, radius * 1.3, 0, Math.PI * 2);
          context.fill();
        }
        context.fillStyle = '#ffe07a';
        context.globalAlpha = now.stars;
        for (const [x, y, size] of SPARKLES) {
          context.save();
          context.translate(x, y);
          context.scale(size * 1.25, size * 1.25);
          context.fill(sparkleShape);
          context.restore();
        }
        context.globalAlpha = 1;
      }
      if (now.moon > 0.01) place('moon', mix(sky, MOON_PAINT, Math.min(1, now.moon * 1.7)), 1, [1, 0, 0, 1, MOON[0], MOON[1]]);

      const [sunX, sunY, sunRadius] = now.sun;
      const sunSize = sunRadius / SUN_SIZE;
      context.save();
      context.beginPath();
      context.rect(0, TOP, WIDTH, SUN_SETS_AT - TOP);
      context.clip();
      place('sun', now.sunColour, 1, [sunSize, 0, 0, sunSize, sunX, sunY]);
      context.restore();

      for (const [name, start, travel, y, size] of CLOUDS) {
        const x = start + progress * travel;
        const inFrame = clamp(Math.min((x - CLOUD_EDGE[0]) / CLOUD_EDGE[2], (CLOUD_EDGE[1] - x) / CLOUD_EDGE[2]), 0, 1);
        if (inFrame > 0) place(name === 'cloudB' ? 'cloudB' : 'cloudA', mix(sky, now.cloud, inFrame), 1, [size, 0, 0, size, x, y]);
      }

      place('bushes', now.bush);
      place('ground', now.ground[0]);

      castShadow(cast.reach, cast.drop, cast.colour, Math.min(1, cast.strength * SHADOW.strength));

      place('chimney', mix(now.roof, '#000000', 0.06));
      place('wall', now.wall);
      place('roof', now.roof);
      place('gable', now.wall);
      place('panes', mix(now.pane, '#ffd75e', now.windows));
      place('bars', mix(now.wall, '#ffffff', 0.25));
      place('door', now.door);
      context.fillStyle = now.roof;
      context.beginPath();
      context.arc(KNOB[0], KNOB[1], KNOB[2], 0, Math.PI * 2);
      context.fill();
    },
  };
}
