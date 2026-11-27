import { BUTTER, COBALT, ECRU, GOLD, INK, RUST, SAGE, WHITE, both, bothLines, dot, dots, fill, line, shade, tint, warm } from './draw.js';

const LONG = 'M21 11 Q30 16 39 11 L51 15.500 L57.500 37.500 L49 40.500 L45.500 29.500 L45.500 51 Q30 53 14.500 51 L14.500 29.500 L11 40.500 L2.500 37.500 L9 15.500 Z';
const CUFF = 'M2.500 37.500 L11 40.500 L10.100 43.300 L1.600 40.300 Z';
const HEM = 'M14.500 47 Q30 49 45.500 47 L45.500 51 Q30 53 14.500 51 Z';
const NECK = 'M21.400 11.600 Q30 18 38.600 11.600';
const SEAM = 'M14.500 29.500 L16.500 20.500';
const BOXY = 'M21 11 Q30 16 39 11 L52 16.500 L55.500 30 L47 32.500 L45 28 L45 51 Q30 52.500 15 51 L15 28 L13 32.500 L4.500 30 L8 16.500 Z';
const WAIST = 'M15 5 L45 5 L45.700 10.500 L14.300 10.500 Z';
const SOLE = 'M5 45.500 Q5 43 8 43 L50 43 Q57.500 43 57.500 49 L57.500 51 Q57.500 54 54.500 54 L8 54 Q5 54 5 51 Z';
const TOE = 'M44 36.300 Q54.800 38 56 43 L42 43 Q42 39 44 36.300 Z';
const CHECKS: ReadonlyArray<string> = [0, 1, 2].flatMap((row) =>
  [0, 1, 2, 3].flatMap((column) => {
    if ((row + column) % 2 === 1) return [];
    const edge = (level: number, across: number): string => {
      const y = 13.500 + level * 6.800;
      const left = 20.200 - level * 1.200;
      const right = 39.800 + level * 1.200;
      const bow = Math.sin((across / 4) * Math.PI) * (level === 0 ? -2.200 : 1.300);
      return `${(left + ((right - left) * across) / 4).toFixed(2)} ${(y + bow).toFixed(2)}`;
    };
    return [`M${edge(row, column)} L${edge(row, column + 1)} L${edge(row + 1, column + 1)} L${edge(row + 1, column)} Z`];
  }),
);
const BLUE = '#6f9fe0';
const BEAR = '#b9814e';
const DENIM = '#8fb0dc';
const KHAKI = '#a89b76';
const GREY = '#b9bcc4';
const RED = '#d9503f';

export const KAI: Readonly<Record<string, string>> = {
  'star cap':
    fill('M27 41 L50 41 Q58.500 42 59.500 47.500 Q49 50.500 29 47.500 Z', shade(INK, 0.3))
    + fill('M8.500 41 C8.500 24 21.500 14.500 34 15.500 C45.500 16.500 50.500 28 50.500 41 Z', INK)
    + line('M14 28 L14 40 M19 22.500 L19 40 M24 19 L24 40 M29 17 L29 40 M34 16.500 L34 22 M34 38 L34 40 M39 18 L39 24 M44 21.500 L44 40 M48 28 L48 40', tint(INK, 0.16), 0.7)
    + line('M9 41 L50.500 41', shade(INK, 0.4), 1.3)
    + dot(34, 15, 2, ECRU)
    + line('M36.500 26 L37.900 29.600 L41.700 29.800 L38.700 32.200 L39.700 35.900 L36.500 33.800 L33.300 35.900 L34.300 32.200 L31.300 29.800 L35.100 29.600 Z', ECRU, 1.1),
  'check bucket hat':
    fill('M4.500 44 Q7 31 17 31 L43 31 Q53 31 55.500 44 Q30 53.500 4.500 44 Z', SAGE)
    + line('M9 43 Q30 50 51 43 M12.500 39 Q30 45 47.500 39', tint(SAGE, 0.4), 0.7)
    + fill('M16.500 34.500 L20 14.500 Q30 10.500 40 14.500 L43.500 34.500 Q30 38.500 16.500 34.500 Z', ECRU)
    + CHECKS.map((cell) => fill(cell, SAGE)).join('')
    + line('M17 30.800 Q30 34.800 43 30.800', shade(SAGE, 0.3), 1.2),
  beanie:
    fill('M12 40 C12 22 21 14 30 14 C39 14 48 22 48 40 Z', RUST)
    + line('M21 17.500 Q18 28 18.500 39 M30 14 L30 39 M39 17.500 Q42 28 41.500 39', tint(RUST, 0.3), 0.8)
    + fill('M9.500 37.500 L50.500 37.500 Q53 37.500 53 40 L53 50.500 Q53 53 50.500 53 L9.500 53 Q7 53 7 50.500 L7 40 Q7 37.500 9.500 37.500 Z', shade(RUST, 0.22))
    + line('M13 40.500 L13 50 M19 40.500 L19 50 M25 40.500 L25 50 M47 40.500 L47 50', tint(RUST, 0.3), 0.8)
    + fill('M30.500 41.500 L42.500 41.500 L42.500 49 L30.500 49 Z', ECRU)
    + line('M33.500 45.300 L39.500 45.300', RUST, 1),
  'bear sweater':
    fill(LONG, BLUE) + both(CUFF, shade(BLUE)) + fill(HEM, shade(BLUE))
    + line('M19.500 21 L19.500 46.500 M40.500 21 L40.500 46.500', tint(BLUE), 0.7)
    + line(NECK, shade(BLUE), 2.8)
    + bothLines(SEAM, shade(BLUE), 0.8)
    + dot(24.300, 26.300, 3.300, BEAR) + dot(35.700, 26.300, 3.300, BEAR)
    + dot(24.300, 26.300, 1.500, tint(BEAR, 0.45)) + dot(35.700, 26.300, 1.500, tint(BEAR, 0.45))
    + dot(30, 33, 8.200, BEAR)
    + fill('M26 35.800 Q26 32.300 30 32.300 Q34 32.300 34 35.800 Q34 39 30 39 Q26 39 26 35.800 Z', ECRU)
    + dots([[26.600, 30.600], [33.400, 30.600]], 0.9, INK)
    + fill('M28.600 34.200 Q30 33.500 31.400 34.200 Q31 35.700 30 35.900 Q29 35.700 28.600 34.200 Z', INK)
    + line('M30 35.900 L30 37 M28.600 37.300 Q30 38.200 31.400 37.300', INK, 0.6),
  'smiley tee':
    fill(BOXY, ECRU)
    + line(NECK, COBALT, 2.4)
    + both('M4.500 30 L13 32.500 L12.300 34.800 L3.800 32.300 Z', COBALT)
    + dot(30, 33.500, 8, BUTTER)
    + dot(27, 31.500, 1.1, INK) + dot(33, 31.500, 1.1, INK)
    + line('M26 35.500 Q30 39 34 35.500', INK, 1.3)
    + bothLines('M15 28 L16.500 20.500', warm(ECRU), 0.7),
  'rugby shirt':
    fill(LONG, COBALT)
    + fill('M14.500 26 L45.500 26 L45.500 33 L14.500 33 Z', ECRU) + fill('M14.500 40 L45.500 40 L45.500 46.500 Q30 48.500 14.500 46.500 Z', ECRU)
    + both('M7.300 21.500 L15.300 26 L14.500 31.500 L5.700 27 Z', ECRU) + both('M4.300 31.800 L12.800 35.500 L11.400 39.500 L3.200 36 Z', ECRU)
    + both(CUFF, WHITE)
    + both('M20.500 10.500 L30 19 L25.500 23 L17.500 13.500 Z', WHITE)
    + fill('M28.300 17.500 L31.700 17.500 L31.700 27 L28.300 27 Z', WHITE)
    + dots([[30, 20.500], [30, 24.500]], 0.8, COBALT)
    + bothLines(SEAM, shade(COBALT), 0.8),
  'varsity jacket':
    fill(LONG, COBALT) + both('M9 15.500 L17 18.500 L14.500 29.500 L11 40.500 L2.500 37.500 Z', ECRU)
    + both(CUFF, shade(COBALT)) + fill(HEM, shade(COBALT))
    + bothLines('M2.700 38.800 L10.500 41.600', ECRU, 0.8)
    + line('M14.800 49.200 Q30 51.200 45.200 49.200', ECRU, 0.8)
    + line(NECK, shade(COBALT), 3) + line('M21.800 12.300 Q30 18.300 38.200 12.300', ECRU, 0.8)
    + line('M30 17 L30 52', shade(COBALT), 0.9)
    + dots([[31.800, 23], [31.800, 30], [31.800, 37], [31.800, 44]], 0.9, tint(COBALT, 0.5))
    + line('M20 25 L20 32 M20 28.500 L24 25 M21.500 28 L24.300 32', ECRU, 1.6),
  raincoat:
    fill('M18 13.500 Q30 -3.500 42 13.500 Q30 21.500 18 13.500 Z', shade(BUTTER, 0.2))
    + fill(LONG, BUTTER)
    + line('M21.500 11.800 Q30 20 38.500 11.800', tint(BUTTER, 0.5), 1.4)
    + fill('M28.300 18 L31.700 18 L31.700 52.300 L28.300 52.300 Z', tint(BUTTER, 0.45))
    + dots([[30, 23], [30, 31], [30, 39], [30, 47]], 1, INK)
    + both('M17 38 L26 38 L26 41.500 L17 41.500 Z', shade(BUTTER, 0.2))
    + bothLines(SEAM, shade(BUTTER, 0.25), 0.8)
    + bothLines('M3.100 36.200 L11.400 39.200', shade(BUTTER, 0.25), 1),
  'basketball shorts':
    fill('M12 14 L48 14 L53 46 L33 47.500 L30 32 L27 47.500 L7 46 Z', INK)
    + fill('M12 14 L48 14 L48.900 20 L11.100 20 Z', shade(INK, 0.35))
    + bothLines('M13.300 20.500 L9.700 45.500', ECRU, 1.6)
    + line('M28 20 L26.500 28 M32 20 L33.500 28', ECRU, 1)
    + bothLines('M7.900 42 L27.400 43.500', tint(INK, 0.3), 0.8),
  'carpenter jeans':
    fill('M15 5 L45 5 L55.500 56 L36 57 L30 23 L24 57 L4.500 56 Z', DENIM)
    + fill(WAIST, shade(DENIM, 0.2))
    + both('M5.500 51 L24.700 52 L24 57 L4.500 56 Z', tint(DENIM, 0.4))
    + bothLines('M16.500 11 Q17.500 17.500 23.500 18', GOLD, 0.8)
    + line('M30 10.500 L30 23 M30 13 Q33.500 14 33.500 19.500', GOLD, 0.8)
    + fill('M41 27 L49.300 26.300 L51 37 L42 37.800 Z', shade(DENIM, 0.14))
    + line('M41 27 L49.300 26.300 L51 37 L42 37.800 Z', GOLD, 0.7)
    + line('M9.800 30 Q6.800 34 10.300 38.500', GOLD, 1.2)
    + both('M19 5 L21 5 L21 11 L19 11 Z', DENIM),
  'cargo pants':
    fill('M15 5 L45 5 L52.500 56 L35.500 57 L30 23 L24.500 57 L7.500 56 Z', KHAKI)
    + fill(WAIST, shade(KHAKI))
    + both('M10.300 28.500 L20 29.300 L19.400 41.500 L8.600 40.700 Z', shade(KHAKI, 0.2))
    + bothLines('M10 32 L19.800 32.800', tint(KHAKI), 0.9)
    + dots([[15, 30.800], [45, 30.800]], 0.8, ECRU)
    + bothLines('M8.300 47.500 L24.800 48.500', shade(KHAKI), 0.8)
    + line('M30 10.500 L30 23', shade(KHAKI), 0.8)
    + line('M22 5 L21.500 12 M38 5 L38.500 12', ECRU, 1),
  joggers:
    fill('M15 5 L45 5 L47.500 50 L37 51 L30 23 L23 51 L12.500 50 Z', GREY)
    + fill(WAIST, shade(GREY))
    + both('M12.500 50 L23 51 L22.600 56.500 L13 55.500 Z', shade(GREY))
    + bothLines('M16 11 L13.800 49.500', INK, 1.5)
    + line('M28 10.500 L27 18.500 M32 10.500 L33 18.500', WHITE, 1.1)
    + bothLines('M20.500 13 Q21.500 18 24.500 19', shade(GREY), 0.8),
  clogs:
    fill('M6 47 Q5.500 41.500 12 40 L24 38.500 Q30 29.500 41 29.500 Q53 30 57 40 Q58.800 44 58.300 47 Q58.300 52.500 53.500 52.500 L10 52.500 Q6 52.500 6 47 Z', BUTTER)
    + fill('M6 46.800 L58.300 46.800 Q58.300 52.500 53.500 52.500 L10 52.500 Q6 52.500 6 46.800 Z', shade(BUTTER, 0.2))
    + fill('M12 40.200 Q19 37.500 28.500 36 Q27 40.500 24.500 42 Z', shade(BUTTER, 0.28))
    + line('M27.500 35.500 Q12 31.500 8.500 42', tint(BUTTER, 0.55), 3)
    + dot(27.500, 35.700, 1.700, shade(BUTTER, 0.32))
    + dots([[36, 33.500], [41.500, 32.500], [47, 34], [51.500, 37.500], [34, 38.500], [50, 42]], 1.200, shade(BUTTER, 0.32))
    + dot(44.500, 38.800, 2.400, RED) + dot(44.500, 38.800, 0.900, WHITE)
    + dot(38.800, 39.500, 2, COBALT),
  'chunky sneakers':
    fill(SOLE, WHITE)
    + line('M6 49.500 L57 49.500', warm(ECRU), 0.8)
    + fill('M7 43 L7 27 Q7 24.500 9.500 24.500 L19 24.500 Q21 24.500 22.500 26.500 L27 32 Q38 35 48 37 Q55 38.500 56 43 Z', ECRU)
    + fill(TOE, WHITE)
    + fill('M7 27 Q7 24.500 9.500 24.500 L13 24.500 L13 43 L7 43 Z', '#4fa878')
    + line('M17 40 Q29 40.500 39 34.800', '#4fa878', 2.4)
    + line('M24.500 30.500 L28 28.500 M28.500 32.500 L32 30.500 M32.500 34 L36 32', warm(ECRU, 0.5), 1.1),
  'high-tops':
    fill(SOLE, WHITE)
    + line('M6 49.500 L57 49.500', warm(ECRU), 0.8)
    + fill('M8 43 L8 14 Q8 11.500 10.500 11.500 L20 11.500 Q22.300 11.500 22.600 14 L24 27 L28 32 Q38 35 48 37 Q55 38.500 56 43 Z', INK)
    + fill(TOE, WHITE)
    + dot(14.500, 21, 3.600, ECRU) + line('M14.500 19.200 L14.500 22.800 M12.700 21 L16.300 21', INK, 0.9)
    + line('M22.800 16 L26 15 M23.300 20.500 L26.500 19.500 M23.800 25 L27 24 M27 29.800 L30.200 28 M31 32.500 L34.200 30.700', ECRU, 1.1)
    + line('M8 38.500 L20 39.500 Q30 40 38 35', tint(INK, 0.3), 0.8),
  wellies:
    fill('M5 48 L57.500 48 L57.500 51 Q57.500 54.500 54.500 54.500 L5 54.500 Z', shade(RED, 0.3))
    + fill('M9 48 L9 10 L23 10 L24 32 Q38 34 50 38 Q56.800 40.500 57.500 48 Z', RED)
    + fill('M9 10 L23 10 L23.200 15.500 L9 15.500 Z', ECRU)
    + fill('M9 22 L15.500 22 L15.500 27 L9 27 Z', BUTTER)
    + line('M12.500 30 L13 45 M27 35.500 Q40 37.500 51 42', tint(RED, 0.4), 0.9),
};
