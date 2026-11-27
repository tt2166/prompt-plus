export type Point = readonly [number, number];
export type Outline = ReadonlyArray<Point>;
export type Box = readonly [number, number, number, number];
export type PartName = 'wash' | 'sky' | 'high' | 'low' | 'ground' | 'sun' | 'cloudA' | 'cloudB' | 'moon' | 'bushes' | 'chimney' | 'wall' | 'roof' | 'gable' | 'door' | 'panes' | 'bars' | 'shade' | 'lawn' | 'trunk' | 'canopy' | 'fence' | 'stems' | 'blooms' | 'buds' | 'drive' | 'garage' | 'eave' | 'shutter' | 'slats' | 'car' | 'glass' | 'wheels';

export interface Part {
  readonly name: PartName;
  readonly box: Box;
  readonly seed: number;
  readonly crayon: readonly [number, number];
  readonly shapes?: ReadonlyArray<Outline>;
  readonly strokes?: ReadonlyArray<Outline>;
  readonly speck?: number;
  readonly grains?: readonly [number, number];
}

type Inside = (x: number, y: number) => boolean;

const circle = (cx: number, cy: number, r: number): Inside => (x, y) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
const block = (left: number, top: number, width: number, height: number): Inside => (x, y) => x >= left && x <= left + width && y >= top && y <= top + height;
const anyOf = (...tests: ReadonlyArray<Inside>): Inside => (x, y) => tests.some((test) => test(x, y));
const allOf = (...tests: ReadonlyArray<Inside>): Inside => (x, y) => tests.every((test) => test(x, y));

function silhouette(inside: Inside, cx: number, cy: number, reach: number, steps: number): Outline {
  return Array.from({ length: steps }, (_, step): Point => {
    const angle = (step / steps) * Math.PI * 2;
    const across = Math.cos(angle);
    const down = Math.sin(angle);
    let distance = reach;
    while (distance > 0 && !inside(cx + across * distance, cy + down * distance)) distance -= 0.04;
    return [cx + across * distance, cy + down * distance];
  });
}

function run(points: Outline, keep: (point: Point) => boolean): Outline {
  const count = points.length;
  const at = (index: number): Point => points[((index % count) + count) % count] ?? [0, 0];
  const start = points.findIndex((point, index) => keep(point) && !keep(at(index - 1)));
  if (start < 0) return points;
  const kept: Point[] = [];
  for (let offset = 0; offset < count && keep(at(start + offset)); offset += 1) kept.push(at(start + offset));
  return kept;
}

const ring = (cx: number, cy: number, r: number, steps = 96): Outline => Array.from({ length: steps }, (_, step): Point => [cx + Math.cos((step / steps) * Math.PI * 2) * r, cy + Math.sin((step / steps) * Math.PI * 2) * r]);
const rect = (left: number, top: number, width: number, height: number): Outline => [[left, top], [left + width, top], [left + width, top + height], [left, top + height]];

function chance(seed: number): () => number {
  let state = seed * 2654435761;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

function cutCorners(outline: Outline): Outline {
  return outline.flatMap((from, index): Point[] => {
    const to = outline[(index + 1) % outline.length] ?? from;
    return [[from[0] * 0.75 + to[0] * 0.25, from[1] * 0.75 + to[1] * 0.25], [from[0] * 0.25 + to[0] * 0.75, from[1] * 0.25 + to[1] * 0.75]];
  });
}

export function byHand(outline: Outline, seed: number, wobble = 0.45, step = 3): Outline {
  const dense = outline.flatMap((from, index): Point[] => {
    const to = outline[(index + 1) % outline.length] ?? from;
    const pieces = Math.max(1, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / step));
    return Array.from({ length: pieces }, (_, piece): Point => [from[0] + ((to[0] - from[0]) * piece) / pieces, from[1] + ((to[1] - from[1]) * piece) / pieces]);
  });
  const smooth = cutCorners(cutCorners(dense));
  const count = smooth.length;
  const at = (index: number): Point => smooth[((index % count) + count) % count] ?? [0, 0];
  const lengths = smooth.map((point, index) => Math.hypot(at(index + 1)[0] - point[0], at(index + 1)[1] - point[1]));
  const around = lengths.reduce((sum, length) => sum + length, 0);
  const random = chance(seed);
  const waves = [0.2, 0.47, 0.9].map((rate, index) => ({ turns: Math.max(1, Math.round((around * rate) / (Math.PI * 2))), phase: random() * Math.PI * 2, size: [0.55, 0.3, 0.15][index] ?? 0 }));
  let travelled = 0;
  return smooth.map((point, index): Point => {
    const before = at(index - 1);
    const after = at(index + 1);
    const along = Math.hypot(after[0] - before[0], after[1] - before[1]) || 1;
    const push = wobble * waves.reduce((sum, wave) => sum + wave.size * Math.sin((travelled / around) * Math.PI * 2 * wave.turns + wave.phase), 0);
    travelled += lengths[index] ?? 0;
    return [point[0] + ((after[1] - before[1]) / along) * push, point[1] - ((after[0] - before[0]) / along) * push];
  });
}

function patch(left: number, right: number, top: number, bottom: number, gap: number, seed: number): ReadonlyArray<Outline> {
  const random = chance(seed);
  const corner = 20;
  const rows: Outline[] = [];
  for (let y = top; y <= bottom; y += gap) {
    const into = Math.max(0, top + corner - y);
    const inset = corner - Math.sqrt(Math.max(0, corner * corner - into * into));
    const tilt = (random() - 0.5) * gap * 0.7;
    rows.push([[left + inset + random() * 6, y + tilt], [right - inset - random() * 6, y - tilt + (random() - 0.5) * gap * 0.5]]);
  }
  return rows;
}

function crescent(): Outline {
  const bite: readonly [number, number, number] = [7.2, -5.6, 12.6];
  const outer = run(ring(0, 0, 15, 180), ([x, y]) => !circle(...bite)(x, y));
  const inner = run(ring(...bite, 180), ([x, y]) => circle(0, 0, 15)(x, y));
  return [...outer, ...[...inner].reverse()];
}

export const FLOWERS: ReadonlyArray<Point> = [[141, 169], [154, 175], [168, 168], [184, 174], [199, 169]];
export const WHEELS: ReadonlyArray<Point> = [[143.4, 170.2], [183.2, 170]];

function drawnParts(): ReadonlyArray<Part> {
  const CLOUD_A = silhouette(allOf(block(-40, -30, 80, 46), anyOf(block(-34, 6, 68, 12), circle(-24, 8, 9), circle(-3, 2, 18), circle(18, 5, 10.5), circle(27, 9, 7))), -2, 9, 44, 360);
  const CLOUD_B = silhouette(allOf(block(-40, -30, 80, 46), anyOf(block(-30, 7, 60, 11), circle(-19, 8, 9.5), circle(4, 3, 15), circle(22, 9, 8))), 1, 9, 44, 360);
  const BUSH_LEFT = silhouette(anyOf(circle(103.5, 166, 9.5), circle(92, 168.5, 7.5), block(85, 166, 28, 12)), 99, 171, 22, 240);
  const BUSH_RIGHT = silhouette(anyOf(circle(202.5, 165.5, 9), circle(212.5, 168.5, 6.5), block(194, 166, 25, 12)), 206, 171, 22, 240);
  const ROOF: Outline = [[104.8, 144.6], [130.6, 120.4], [176.8, 119.6], [201.2, 143.8], [200.4, 146.6], [105.6, 146.2]];
  const GABLE: Outline = [[112.8, 148.4], [132.6, 128.8], [153.2, 148.2]];
  const WALL: Outline = [[111.4, 145], [195.2, 144.6], [194.6, 177], [110.8, 176.6]];
  const DOOR: Outline = [[144.2, 177], [144.6, 152.4], [158.8, 152], [159.2, 177]];
  const CHIMNEY: Outline = [[169.8, 125], [170.2, 115.8], [167.2, 115.6], [167.6, 110.2], [183.4, 110.6], [183, 116], [180.4, 115.8], [180.8, 125]];
  const PANE_LEFT: Outline = [[119.8, 152.2], [136.6, 151.8], [136.4, 167.6], [120.2, 167.2]];
  const PANE_RIGHT: Outline = [[168.4, 151.8], [185.2, 152.2], [184.8, 167.2], [168.6, 167.6]];
  const BARS: ReadonlyArray<Outline> = [rect(127.4, 151.6, 1.8, 16.2), rect(119.6, 158.8, 17.2, 1.8), rect(175.9, 151.6, 1.8, 16.2), rect(168.2, 158.8, 17.2, 1.8)];
  const HILL: Outline = [...Array.from({ length: 25 }, (_, step): Point => {
    const x = 6 + step * 12;
    return [x, 177.5 - 18 * (x / 300) * (1 - x / 300)];
  }), [295, 190], [286, 195.4], [14, 195.8], [5, 190]];

  const LAWN: Outline = [...Array.from({ length: 18 }, (_, step): Point => {
    const x = 85 + step * 8;
    return [x, 148 - 4.5 * Math.sin((Math.PI * (x - 85)) / 136)];
  }), [222, 192], [84, 192]];
  const TRUNK: Outline = [[110.6, 161], [112.6, 133], [117.8, 133.4], [119.8, 160.6]];
  const CANOPY = silhouette(anyOf(circle(115, 119, 13), circle(104.5, 127, 9), circle(126, 126.5, 9.5), circle(115.5, 130, 10)), 115, 124, 30, 240);
  const PICKETS: ReadonlyArray<Outline> = Array.from({ length: 9 }, (_, picket): Outline => {
    const x = 138 + picket * 8.1;
    const lift = Math.sin(picket * 4.7) * 0.7;
    return [[x, 159], [x + 0.2, 142.4 + lift], [x + 2.6, 138.4 + lift], [x + 5, 142.2 + lift], [x + 5.2, 159]];
  });
  const RAILS: ReadonlyArray<Outline> = [rect(136, 145.4, 74, 2.2), rect(136, 152.6, 74, 2.2)];
  const DRIVE: Outline = [[131, 149], [197, 149], [226, 192], [94, 192]];
  const GARAGE: Outline = [[122, 151], [122.6, 121], [205.4, 120.6], [206, 151]];
  const EAVE: Outline = [[116.6, 121.8], [121, 112.6], [207, 112], [211.4, 121.2], [210.6, 123.6], [117.4, 124]];
  const SHUTTER: Outline = [[134, 151], [134.4, 128.2], [193.6, 127.8], [194, 151]];
  const SLATS: ReadonlyArray<Outline> = [rect(134.6, 133.4, 59, 1.3), rect(134.6, 139, 59, 1.3), rect(134.6, 144.6, 59, 1.3)];
  const CAR: Outline = [[127, 170.4], [126.6, 163], [129.4, 159.4], [140.4, 158.2], [146.4, 149.4], [149.4, 147.8], [175, 147.8], [179, 149.4], [186.4, 158], [196.4, 159.6], [199.6, 163.2], [199.2, 170.4]];
  const GLASS: ReadonlyArray<Outline> = [[[148.4, 157.4], [152, 150.6], [160.6, 150.4], [160.8, 157.4]], [[163.4, 157.4], [163.2, 150.4], [174.8, 150.6], [181.4, 157.4]]];

  const SKY_ROWS = patch(11, 289, 40, 188, 4.8, 31);

  return [
    { name: 'wash', box: [0, 29, 300, 162], seed: 30, crayon: [3.6, 3.4], strokes: patch(5, 295, 35, 188, 3.6, 30) },
    { name: 'sky', box: [0, 29, 300, 162], seed: 31, crayon: [4.8, 4], strokes: SKY_ROWS },
    { name: 'high', box: [0, 29, 300, 88], seed: 31, crayon: [4.8, 4], grains: [46, 112], strokes: SKY_ROWS.filter(([[, y] = [0, 0]]) => y < 114) },
    { name: 'low', box: [0, 106, 300, 85], seed: 33, crayon: [4.8, 4], grains: [178, 112], strokes: SKY_ROWS.filter(([[, y] = [0, 0]]) => y > 110) },
    { name: 'ground', box: [0, 164, 300, 38], seed: 4, crayon: [2.4, 2.4], speck: 0.1, shapes: [byHand(HILL, 4, 0.9, 4)] },
    { name: 'sun', box: [-26, -26, 52, 52], seed: 2, crayon: [2.2, 2.4], speck: -0.06, shapes: [byHand(ring(0, 0, 20, 40), 2, 0.7)] },
    { name: 'cloudA', box: [-42, -22, 84, 44], seed: 5, crayon: [2.2, 2.4], speck: -0.05, shapes: [byHand(CLOUD_A, 5, 0.5, 1)] },
    { name: 'cloudB', box: [-42, -22, 84, 44], seed: 6, crayon: [2.2, 2.4], speck: -0.05, shapes: [byHand(CLOUD_B, 6, 0.5, 1)] },
    { name: 'moon', box: [-20, -20, 40, 40], seed: 7, crayon: [2, 2.2], speck: -0.06, shapes: [byHand(crescent(), 7, 0.3, 1)] },
    { name: 'bushes', box: [78, 152, 148, 30], seed: 8, crayon: [2.2, 2.2], speck: 0.1, shapes: [byHand(BUSH_LEFT, 8, 0.5, 1), byHand(BUSH_RIGHT, 9, 0.5, 1)] },
    { name: 'chimney', box: [162, 106, 26, 24], seed: 9, crayon: [2.2, 2.2], speck: 0.16, shapes: [byHand(CHIMNEY, 10, 0.3, 2)] },
    { name: 'wall', box: [105, 140, 96, 42], seed: 10, crayon: [2.1, 2.2], speck: -0.06, shapes: [byHand(WALL, 11, 0.7)] },
    { name: 'roof', box: [98, 114, 110, 38], seed: 12, crayon: [2.2, 2.2], speck: 0.16, shapes: [byHand(ROOF, 12, 0.75)] },
    { name: 'gable', box: [108, 124, 50, 28], seed: 13, crayon: [2.1, 2.2], speck: -0.06, shapes: [byHand(GABLE, 13, 0.4)] },
    { name: 'door', box: [140, 148, 24, 34], seed: 14, crayon: [2.2, 2.2], speck: 0.1, shapes: [byHand(DOOR, 14, 0.35)] },
    { name: 'panes', box: [116, 148, 74, 24], seed: 15, crayon: [2.1, 2.2], speck: 0.08, shapes: [byHand(PANE_LEFT, 15, 0.3, 2.5), byHand(PANE_RIGHT, 16, 0.3, 2.5)] },
    { name: 'bars', box: [116, 148, 74, 24], seed: 16, crayon: [2.1, 2.2], speck: -0.05, shapes: BARS.map((bar, index) => byHand(bar, 17 + index, 0.22, 1.2)) },
    { name: 'shade', box: [0, 168, 300, 30], seed: 17, crayon: [2.2, 2.4], strokes: Array.from({ length: 13 }, (_, row): Outline => [[1, 170 + row * 2.2 + Math.sin(row * 12.9898) * 0.7], [299, 170 + row * 2.2 + Math.sin(row * 7.233) * 0.7]]) },
    { name: 'lawn', box: [80, 138, 146, 56], seed: 44, crayon: [2.4, 2.4], speck: 0.1, shapes: [byHand(LAWN, 44, 0.8, 4)] },
    { name: 'trunk', box: [106, 129, 18, 36], seed: 45, crayon: [2.1, 2.2], speck: 0.12, shapes: [byHand(TRUNK, 45, 0.3, 2)] },
    { name: 'canopy', box: [90, 102, 50, 42], seed: 46, crayon: [2.2, 2.3], speck: 0.1, shapes: [byHand(CANOPY, 46, 0.6, 1)] },
    { name: 'fence', box: [132, 134, 82, 28], seed: 47, crayon: [2, 2.2], speck: -0.06, shapes: [...PICKETS, ...RAILS].map((piece, index) => byHand(piece, 47 + index, 0.2, 1.5)) },
    { name: 'stems', box: [136, 164, 68, 24], seed: 60, crayon: [2, 2.2], speck: 0.1, shapes: FLOWERS.map(([x, y], index) => byHand(rect(x - 0.8, y, 1.6, 9 + (index % 2) * 2), 60 + index, 0.15, 1.2)) },
    { name: 'blooms', box: [134, 160, 72, 20], seed: 66, crayon: [2, 2.2], speck: -0.05, shapes: FLOWERS.filter((_, index) => index % 2 === 0).map(([x, y], index) => byHand(ring(x, y, 3.7, 28), 66 + index, 0.3, 1)) },
    { name: 'buds', box: [134, 160, 72, 20], seed: 70, crayon: [2, 2.2], speck: -0.05, shapes: FLOWERS.filter((_, index) => index % 2 === 1).map(([x, y], index) => byHand(ring(x, y, 3.7, 28), 70 + index, 0.3, 1)) },
    { name: 'drive', box: [90, 145, 140, 50], seed: 73, crayon: [2.3, 2.3], speck: -0.07, shapes: [byHand(DRIVE, 73, 0.7, 4)] },
    { name: 'garage', box: [118, 116, 92, 39], seed: 74, crayon: [2.1, 2.2], speck: -0.06, shapes: [byHand(GARAGE, 74, 0.6)] },
    { name: 'eave', box: [112, 108, 104, 20], seed: 75, crayon: [2.2, 2.2], speck: 0.16, shapes: [byHand(EAVE, 75, 0.5)] },
    { name: 'shutter', box: [130, 124, 68, 31], seed: 76, crayon: [2.1, 2.2], speck: 0.08, shapes: [byHand(SHUTTER, 76, 0.4, 2.5)] },
    { name: 'slats', box: [130, 130, 68, 19], seed: 77, crayon: [2.1, 2.2], speck: -0.05, shapes: SLATS.map((slat, index) => byHand(slat, 77 + index, 0.2, 1.4)) },
    { name: 'car', box: [122, 143, 82, 32], seed: 81, crayon: [2.1, 2.3], speck: 0.1, shapes: [byHand(CAR, 81, 0.35, 2)] },
    { name: 'glass', box: [144, 146, 42, 16], seed: 82, crayon: [2, 2.2], speck: -0.05, shapes: GLASS.map((pane, index) => byHand(pane, 82 + index, 0.2, 1.6)) },
    { name: 'wheels', box: [134, 160, 60, 20], seed: 85, crayon: [2, 2.2], speck: 0.14, shapes: WHEELS.map(([x, y], index) => byHand(ring(x, y, 5.8, 36), 85 + index, 0.25, 1)) },
  ];
}

let drawn: ReadonlyArray<Part> | null = null;

export function parts(): ReadonlyArray<Part> {
  drawn ??= drawnParts();
  return drawn;
}
