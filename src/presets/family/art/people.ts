interface Frame {
  readonly scale: number;
  readonly x: number;
  readonly y: number;
}

interface Tones {
  readonly main: string;
  readonly light: string;
  readonly dark: string;
}

type Part = (frame: Frame) => string;

interface Hair {
  readonly behind?: Part;
  readonly front: Part;
}

interface Figure {
  readonly size: number;
  readonly build: 'child' | 'adult';
  readonly outfit: Part;
  readonly hair: Hair;
  readonly face: Part;
  readonly extras?: Part;
}

const UNIT = 0.24;
const FACE_FRAME: Frame = { scale: 0.25, x: -0.5, y: 2 };
const CANVAS = 100;
const INK = '#33211f';
const HAIR = '#2b2426';
const STRAND = '#544a4d';
const SKIN = '#fcd9c4';
const NECK_SHADE = '#f4c5ad';
const EAR_LINE = '#e39d81';
const WHITE = '#ffffff';
const GOLD = '#f6c544';
const BLUE: Tones = { main: '#5b8ed6', light: '#93baee', dark: '#4273b8' };
const YELLOW: Tones = { main: '#f9c846', light: '#fbd97c', dark: '#dea628' };
const SKY: Tones = { main: '#a5d0f2', light: '#c8e3f9', dark: '#7bb0dd' };
const PINK: Tones = { main: '#f590ad', light: '#f9b6c9', dark: '#d9628a' };
const GREEN: Tones = { main: '#4fa878', light: '#78c39a', dark: '#36895d' };

const number = (value: number): string => String(Math.round(value * 100) / 100);
const placed = (d: string, { scale, x, y }: Frame): string => d.replace(/(-?\d*\.?\d+)[ ,]+(-?\d*\.?\d+)/g, (_, across: string, down: string) => `${number(Number(across) * scale + x)} ${number(Number(down) * scale + y)}`);
const shape = (d: string, colour: string): Part => (frame) => `<path d="${placed(d, frame)}" fill="${colour}"/>`;
const pen = (d: string, colour: string, width: number): Part => (frame) => `<path d="${placed(d, frame)}" fill="none" stroke="${colour}" stroke-width="${number(width * frame.scale)}" stroke-linecap="round" stroke-linejoin="round"/>`;
const dot = (x: number, y: number, radius: number, colour: string): Part => (frame) => `<circle cx="${number(x * frame.scale + frame.x)}" cy="${number(y * frame.scale + frame.y)}" r="${number(radius * frame.scale)}" fill="${colour}"/>`;
const all = (...parts: ReadonlyArray<Part>): Part => (frame) => parts.map((part) => part(frame)).join('');
const mirrored = (d: string): string => d.replace(/(-?\d*\.?\d+)[ ,]+(-?\d*\.?\d+)/g, (_, across: string, down: string) => `${number(CANVAS - Number(across))} ${down}`);
const pair = (d: string, colour: string): Part => all(shape(d, colour), shape(mirrored(d), colour));
const penPair = (d: string, colour: string, width: number): Part => all(pen(d, colour, width), pen(mirrored(d), colour, width));

const TORSO = {
  child: 'M17 100 C17 88 26 79.500 42 78 L58 78 C74 79.500 83 88 83 100 Z',
  adult: 'M11 100 C11 87 22 78.500 41 77 L59 77 C78 78.500 89 87 89 100 Z',
} as const;
const SLEEVE = { child: 'M27.500 100 Q26.500 94 29 89.500', adult: 'M23 100 Q22 93 25 88' } as const;
const NECK = shape('M43.500 66 L56.500 66 L56.500 79 Q50 83.500 43.500 79 Z', NECK_SHADE);
const EARS = all(dot(17.5, 58.5, 5.4, SKIN), dot(82.5, 58.5, 5.4, SKIN), penPair('M17 56 Q14.600 58.500 17 61', EAR_LINE, 1.1));
const HEAD = shape('M18 53 C18 39 31 31 50 31 C69 31 82 39 82 53 C82 66.500 69.500 74.500 50 74.500 C30.500 74.500 18 66.500 18 53 Z', SKIN);
const SMILE = pen('M46.600 60 Q50 63.600 53.400 60', INK, 1.5);
const EYES = all(dot(36.5, 56.5, 2.35, INK), dot(63.5, 56.5, 2.35, INK));
const GRIN = all(penPair('M32.800 57.600 Q36.500 52.800 40.200 57.600', INK, 1.6), shape('M45 59.500 L55 59.500 C55 64.500 53 67 50 67 C47 67 45 64.500 45 59.500 Z', '#b9483e'), shape('M47 64.800 C48.500 63.400 51.500 63.400 53 64.800 C52.300 66.300 51.200 67 50 67 C48.800 67 47.700 66.300 47 64.800 Z', '#f08d88'));
const ribbed = (tones: Tones): Part => all(
  pen('M42.500 78.500 Q50 85.500 57.500 78.500', tones.light, 5),
  pen('M45.500 79.600 L44.800 83.400 M50 81 L50 85 M54.500 79.600 L55.200 83.400', tones.dark, 0.9),
);
const sleeves = (build: 'child' | 'adult', tones: Tones): Part => penPair(SLEEVE[build], tones.dark, 1);

const OVERALLS: Part = all(
  shape(TORSO.child, YELLOW.main),
  sleeves('child', YELLOW),
  pen('M42.500 78.500 Q50 85 57.500 78.500', YELLOW.dark, 1.8),
  pair('M36 89 L32.500 80.500 L38.500 78.500 L42.500 88 Z', BLUE.main),
  shape('M34.500 100 L34.500 89 Q34.500 86.500 37 86.500 L63 86.500 Q65.500 86.500 65.500 89 L65.500 100 Z', BLUE.main),
  shape('M43 92.500 L57 92.500 L57 100 L43 100 Z', BLUE.light),
  pen('M43 95 L57 95', BLUE.dark, 0.8),
  dot(38.6, 90.4, 1.7, GOLD), dot(61.4, 90.4, 1.7, GOLD),
);
const STRIPES: Part = all(
  shape(TORSO.child, SKY.main),
  pen('M24 90.200 Q50 85.500 76 90.200', GOLD, 2.6),
  pen('M21.500 97.800 Q50 93 78.500 97.800', GOLD, 2.6),
  sleeves('child', SKY),
  ribbed(SKY),
);
const CARDIGAN: Part = all(
  shape(TORSO.adult, PINK.main),
  sleeves('adult', PINK),
  pen('M50 88 L50 100', PINK.dark, 0.9),
  pair('M49.600 79 C44 75.500 38.500 76.500 37 80 C36 85 40.500 89 46 88.500 C48.800 88 50 84.500 49.600 79 Z', WHITE),
  dot(50, 92.5, 1.5, PINK.dark), dot(50, 98.4, 1.5, PINK.dark),
);
const JUMPER: Part = all(shape(TORSO.adult, GREEN.main), sleeves('adult', GREEN), ribbed(GREEN));

const BOWL: Hair = {
  front: all(
    shape('M13 49.500 C9.500 25 26 5 50 5 C74 5 91 26 87 49.500 Q85.500 53.500 82.800 50.500 L80.500 45.500 Q69 51 57 46.500 Q53.500 44.500 51.500 38.500 Q49.500 44.500 45 46.500 Q33 51 19.500 45.500 L17.200 50.500 Q14.500 53.500 13 49.500 Z', HAIR),
    pen('M31 47.200 Q31.600 43 30.600 39.500 M70 47.200 Q69.400 43 70.400 39.500', STRAND, 0.9),
  ),
};
const TUFT: Hair = {
  front: all(
    shape('M14 48 C10.500 25 27 7 50 7 C73 7 89.500 25 86 48 Q84.500 52 82 49 L80 42.500 Q71 47 62 42.500 Q50 47.500 38 42.500 Q29 47 20 42.500 L18 49 Q15.500 52 14 48 Z', HAIR),
    shape('M45.500 9.500 C42.500 1.500 49 -3.500 58.500 -2.500 C54.500 0.500 53.500 5 56 9.500 Z', HAIR),
    pen('M62 42 Q62.600 39 61.800 36 M38 42 Q37.400 39 38.200 36', STRAND, 0.9),
  ),
};
const LONG: Hair = {
  behind: shape('M50 4 C24 4 9 24 11 52 C12 64 10 72 4.500 79 C12 84.500 24 83.500 30 77 L30 50 L70 50 L70 77 C76 83.500 88 84.500 95.500 79 C90 72 88 64 89 52 C91 24 76 4 50 4 Z', HAIR),
  front: all(
    shape('M16.500 54 C12 29 27 6 50 6 C73 6 88 29 83.500 54 L80.500 46.500 Q71.500 51.500 62 45.500 Q51 51.500 40 45.500 Q30 51.500 19.500 46.500 Z', HAIR),
    pen('M62 45 Q62.800 41 61.800 37.500 M40 45 Q39.200 41 40.200 37.500', STRAND, 0.9),
  ),
};
const SWEPT: Hair = {
  front: all(
    shape('M15.500 51 C11 25 26 3.500 52 3.500 C77 3.500 91 24 85.500 51 L82.500 52 L81 43.500 Q60 48 44 38.500 Q38 34.500 35.500 29.500 Q30 38.500 19 43.500 L17.500 52 Z', HAIR),
    pen('M41 30 Q57 40 76 39.500 M46 21.500 Q63 25 78 33.500', STRAND, 0.9),
  ),
};
const GLASSES: Part = all(
  pair('M32 48.500 L41 48.500 Q46 48.500 46 53.500 L46 58.500 Q46 63.500 41 63.500 L32 63.500 Q27 63.500 27 58.500 L27 53.500 Q27 48.500 32 48.500 Z', 'rgb(255 255 255 / .4)'),
  penPair('M32 48.500 L41 48.500 Q46 48.500 46 53.500 L46 58.500 Q46 63.500 41 63.500 L32 63.500 Q27 63.500 27 58.500 L27 53.500 Q27 48.500 32 48.500 Z', HAIR, 1.7),
  pen('M46 55 Q50 53 54 55', HAIR, 1.7),
  penPair('M27 54.500 L19.500 52.500', HAIR, 1.7),
);
const STUDS: Part = all(dot(16.6, 64.2, 1.4, GOLD), dot(83.4, 64.2, 1.4, GOLD));

const FIGURES: Readonly<Record<string, Figure>> = {
  kai: { size: 1, build: 'child', outfit: OVERALLS, hair: BOWL, face: GRIN },
  tyson: { size: 0.9, build: 'child', outfit: STRIPES, hair: TUFT, face: all(EYES, SMILE) },
  mum: { size: 1, build: 'adult', outfit: CARDIGAN, hair: LONG, face: all(EYES, SMILE), extras: STUDS },
  dad: { size: 1, build: 'adult', outfit: JUMPER, hair: SWEPT, face: all(EYES, pen('M46.600 63 Q50 66.600 53.400 63', INK, 1.5)), extras: GLASSES },
};

function drawn({ size, outfit, hair, face, extras }: Figure): string {
  const scale = UNIT * size;
  const frame: Frame = { scale, x: (CANVAS * (UNIT - scale)) / 2, y: CANVAS * (UNIT - scale) };
  return all(
    NECK,
    outfit,
    hair.behind ?? (() => ''),
    EARS,
    HEAD,
    hair.front,
    extras ?? (() => ''),
    face,
  )(frame);
}

function headOnly({ hair, face, extras }: Figure): string {
  return all(hair.behind ?? (() => ''), EARS, HEAD, hair.front, extras ?? (() => ''), face)(FACE_FRAME);
}

export const FACES: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(FIGURES).map(([name, figure]) => [name, headOnly(figure)]));
export const PEOPLE: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(FIGURES).map(([name, figure]) => [name, drawn(figure)]));
