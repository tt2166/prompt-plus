import { fading, grainSheet, patchy, toneOf } from './grains.js';
import { layersOf, placed, type Layers, type Matrix } from './ink.js';
import { lightAt, mix, PAPER, type Moment } from './moments.js';
import type { Masks } from './paint.js';
import { FLOWERS, WHEELS, type PartName, type Point } from './shapes.js';

type Brush = (name: PartName, colour: string, opacity?: number, matrix?: Matrix) => void;
type Dot = (at: Point, radius: number, colour: string) => void;

interface Place {
  readonly moment: number;
  readonly sun: readonly [number, number, number];
  readonly cloud: readonly ['cloudA' | 'cloudB', number, number, number];
  paint(brush: Brush, dot: Dot, now: Moment): void;
}

const VIEW: readonly [number, number, number, number] = [96, 76, 114, 114];
const SHARPEST = 3;
const SHARP_ENOUGH = 2;
const GRAIN_SEED = 57;
const SKY_HIGH: readonly [number, number] = [0, 0.55];
const SKY_LOW: readonly [number, number] = [0.85, 0.3];
const SUN_SIZE = 20;
const KNOB: Point = [147.9, 165.4];
const TRUNK_PAINT = '#8a5a3c';
const DRIVE_PAINT = '#d9d2c6';
const BLOOM_PAINT = '#f6a3bd';
const BUD_PAINT = '#fbd24e';

const PLACES: Readonly<Record<string, Place>> = {
  house: {
    moment: 2,
    sun: [108, 114, 9],
    cloud: ['cloudA', 196, 106, 0.36],
    paint(brush, dot, now) {
      brush('bushes', now.bush);
      brush('ground', now.ground[0]);
      brush('chimney', mix(now.roof, '#000000', 0.06));
      brush('wall', now.wall);
      brush('roof', now.roof);
      brush('gable', now.wall);
      brush('panes', now.pane);
      brush('bars', mix(now.wall, '#ffffff', 0.25));
      brush('door', now.door);
      dot(KNOB, 1, now.roof);
    },
  },
  'front-yard': {
    moment: 1,
    sun: [197, 113, 9],
    cloud: ['cloudB', 158, 108, 0.36],
    paint(brush, dot, now) {
      brush('lawn', now.ground[0]);
      brush('fence', now.wall);
      brush('trunk', TRUNK_PAINT);
      brush('canopy', now.bush);
      brush('stems', now.bush);
      brush('blooms', BLOOM_PAINT);
      brush('buds', BUD_PAINT);
      FLOWERS.forEach((flower, index) => dot(flower, 1.3, index % 2 === 0 ? BUD_PAINT : now.door));
    },
  },
  driveway: {
    moment: 0,
    sun: [201, 103, 8],
    cloud: ['cloudA', 113, 105, 0.3],
    paint(brush, dot, now) {
      brush('lawn', now.ground[0]);
      brush('drive', DRIVE_PAINT);
      brush('garage', now.wall);
      brush('eave', now.roof);
      brush('shutter', mix(now.roof, '#ffffff', 0.62));
      brush('slats', mix(now.roof, '#ffffff', 0.8));
      brush('car', now.door);
      brush('glass', mix(now.roof, '#ffffff', 0.84));
      brush('wheels', now.roof);
      for (const wheel of WHEELS) dot(wheel, 2.1, now.wall);
    },
  },
};

export type PlacePainter = (value: string) => HTMLCanvasElement | null;

function picture(layers: Layers, place: Place, className: string): HTMLCanvasElement | null {
  const light = lightAt(place.moment);
  const el = document.createElement('canvas');
  const veil = document.createElement('canvas');
  const context = el.getContext('2d');
  const veilPen = veil.getContext('2d');
  if (!light || !context || !veilPen) return null;
  const { now } = light;
  const [left, top, width, height] = VIEW;
  const sharpness = Math.min(SHARPEST, Math.max(SHARP_ENOUGH, window.devicePixelRatio || 1));
  el.width = veil.width = Math.round(width * sharpness);
  el.height = veil.height = Math.round(height * sharpness);
  el.className = className;
  const specks = grainSheet(el.width, el.height, GRAIN_SEED, patchy);
  const above = grainSheet(el.width, el.height, GRAIN_SEED + 2, fading(SKY_HIGH));
  const below = grainSheet(el.width, el.height, GRAIN_SEED + 4, fading(SKY_LOW));
  const view = (pen: CanvasRenderingContext2D): void => pen.setTransform(sharpness, 0, 0, sharpness, -left * sharpness, -top * sharpness);
  const grained = (sheet: HTMLCanvasElement | null, name: PartName, colour: string, matrix?: Matrix): void => {
    if (!sheet) return;
    veilPen.setTransform(1, 0, 0, 1, 0, 0);
    veilPen.globalCompositeOperation = 'source-over';
    veilPen.clearRect(0, 0, veil.width, veil.height);
    view(veilPen);
    placed(veilPen, layers, name, colour, 1, matrix);
    veilPen.setTransform(1, 0, 0, 1, 0, 0);
    veilPen.globalCompositeOperation = 'destination-in';
    veilPen.drawImage(sheet, 0, 0);
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.drawImage(veil, 0, 0);
    view(context);
  };
  const brush: Brush = (name, colour, opacity, matrix) => {
    placed(context, layers, name, colour, opacity, matrix);
    grained(specks, name, toneOf(colour), matrix);
  };
  const dot: Dot = ([x, y], radius, colour) => {
    context.fillStyle = colour;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
  };
  view(context);
  context.fillStyle = PAPER;
  context.fillRect(left, top, width, height);
  placed(context, layers, 'sky', now.sky[1]);
  grained(above, 'sky', now.sky[0]);
  grained(below, 'sky', now.sky[2]);
  const [sunX, sunY, sunRadius] = place.sun;
  brush('sun', now.sunColour, 1, [sunRadius / SUN_SIZE, 0, 0, sunRadius / SUN_SIZE, sunX, sunY]);
  const [cloud, cloudX, cloudY, cloudSize] = place.cloud;
  brush(cloud, now.cloud, 1, [cloudSize, 0, 0, cloudSize, cloudX, cloudY]);
  place.paint(brush, dot, now);
  return el;
}

export function placePainter(masks: Masks, className: string): PlacePainter | null {
  const layers = layersOf(masks);
  if (!layers) return null;
  return (value) => {
    const place = PLACES[value];
    return place ? picture(layers, place, className) : null;
  };
}
