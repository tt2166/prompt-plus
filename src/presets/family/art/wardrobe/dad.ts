import { ECRU, GOLD, GUM, INK, WHITE, bar, both, bothLines, dot, dots, fill, line, shade, tint, warm } from './draw.js';

const LONG = 'M21.500 8 Q30 12.500 38.500 8 L51.500 12.500 L58 42 L50 44 L46 27 L46 53 Q30 55 14 53 L14 27 L10 44 L2 42 L8.500 12.500 Z';
const CUFF = 'M2 42 L10 44 L9.400 46.800 L1.400 44.800 Z';
const HEM = 'M14 49 Q30 51 46 49 L46 53 Q30 55 14 53 Z';
const NECK = 'M21.900 8.600 Q30 14.500 38.100 8.600';
const SEAM = 'M14 27 L15.800 17.500';
const SHORT = 'M21.500 8 Q30 12.500 38.500 8 L52.500 13 L56.500 28 L48 30.500 L46 25.500 L46 53 Q30 55 14 53 L14 25.500 L12 30.500 L3.500 28 L7.500 13 Z';
const LEGS = 'M15 4 L45 4 L50.500 57 L34 57 L30 22 L26 57 L9.500 57 Z';
const WAIST = 'M15 4 L45 4 L45.600 9.500 L14.400 9.500 Z';
const SLATE = '#6f7890';
const FADED = '#45464c';
const SKY = '#a9c7ea';
const TERRACOTTA = '#c8643c';
const CREAM = '#efe6d2';
const OLIVE = '#6b7a52';
const INDIGO = '#2c3a66';
const CHARCOAL = '#4a4e57';
const FATIGUE = '#7d8460';
const STONE = '#cfc4a8';
const BROWN = '#6b4a34';
const FOREST = '#36604a';
const KHAKI = '#a89b76';
const ORANGE = '#ee8a3a';
const CORD = '#7a5a3c';

const CABLE = [22, 30, 38].map((x) => `M${x - 1.500} 18 Q${x + 1.500} 21 ${x - 1.500} 24 Q${x + 1.500} 27 ${x - 1.500} 30 Q${x + 1.500} 33 ${x - 1.500} 36 Q${x + 1.500} 39 ${x - 1.500} 42 Q${x + 1.500} 45 ${x - 1.500} 48 M${x + 1.500} 18 Q${x - 1.500} 21 ${x + 1.500} 24 Q${x - 1.500} 27 ${x + 1.500} 30 Q${x - 1.500} 33 ${x + 1.500} 36 Q${x - 1.500} 39 ${x + 1.500} 42 Q${x - 1.500} 45 ${x + 1.500} 48`).join(' ');

export const DAD: Readonly<Record<string, string>> = {
  'trucker cap':
    fill('M28 41 L50 41 Q58.500 42 59.500 47.500 Q49 50.500 30 47.500 Z', shade(FOREST, 0.25))
    + fill('M8.500 41 C8.500 24 21.500 14.500 34 15.500 C45.500 16.500 50.500 28 50.500 41 Z', FOREST)
    + dots([[13, 31], [17.500, 25.500], [13, 37], [18, 33], [22.500, 21], [22.500, 28.500], [22.500, 36.500]], 0.8, shade(FOREST, 0.35))
    + fill('M26.500 41 Q25 26 31 15.700 Q33 15.400 35 15.600 C45.500 17 50.500 28 50.500 41 Z', ECRU)
    + line('M9 41 L50.500 41', shade(FOREST, 0.4), 1.300)
    + fill('M31.500 36 L36.500 27.500 L39 31.500 L41 28.500 L46 36 Z', ORANGE)
    + line('M31 36.200 L46.500 36.200', FOREST, 1)
    + dot(33, 15, 1.900, ECRU),
  'fisherman beanie':
    fill('M14 37 C14 22 21.500 16 30 16 C38.500 16 46 22 46 37 Z', FOREST)
    + line('M20 20.500 Q18 28 18.500 36.500 M25 17 Q23.500 27 24 36.500 M30 16 L30 36.500 M35 17 Q36.500 27 36 36.500 M40 20.500 Q42 28 41.500 36.500', tint(FOREST, 0.2), 0.8)
    + fill('M12 35.500 L48 35.500 Q50.500 35.500 50.500 38 L50.500 46.500 Q50.500 49 48 49 L12 49 Q9.500 49 9.500 46.500 L9.500 38 Q9.500 35.500 12 35.500 Z', shade(FOREST, 0.22))
    + line('M14 38.500 L14 46 M18.500 38.500 L18.500 46 M23 38.500 L23 46 M27.500 38.500 L27.500 46 M32 38.500 L32 46 M36.500 38.500 L36.500 46 M41 38.500 L41 46 M45.500 38.500 L45.500 46', tint(FOREST, 0.2), 0.8),
  'bucket hat':
    fill('M5 44 Q7.500 31 17 31 L43 31 Q52.500 31 55 44 Q30 53 5 44 Z', shade(KHAKI, 0.16))
    + line('M9.500 43 Q30 49.500 50.500 43 M13 39 Q30 44.500 47 39', tint(KHAKI, 0.4), 0.7)
    + fill('M16.500 34.500 L20 14.500 Q30 10.500 40 14.500 L43.500 34.500 Q30 38.500 16.500 34.500 Z', KHAKI)
    + line('M30 12 L30 29', shade(KHAKI, 0.2), 0.7)
    + line('M17.300 30.500 Q30 34.500 42.700 30.500', INK, 1.200)
    + dots([[22, 22], [38, 22]], 1.100, shade(KHAKI, 0.35))
    + line('M42 32 Q47 40 44.500 50', INK, 1) + dot(44.800, 44, 1.500, ORANGE),
  hoodie:
    fill('M18.500 10 Q30 -6.500 41.500 10 Q30 18 18.500 10 Z', shade(SLATE, 0.22))
    + fill(LONG, SLATE) + both(CUFF, shade(SLATE, 0.22)) + fill(HEM, shade(SLATE, 0.22))
    + line('M22 8.700 Q30 16.500 38 8.700', tint(SLATE, 0.3), 1.400)
    + fill('M20 37.500 L40 37.500 L43 48.300 L17 48.300 Z', shade(SLATE, 0.2))
    + bothLines('M27 12 L26.300 23.500', ECRU, 1.200)
    + dots([[26.300, 24.500], [33.700, 24.500]], 1.100, ECRU)
    + bothLines(SEAM, shade(SLATE, 0.22), 0.8),
  'faded tee':
    fill(SHORT, FADED)
    + line(NECK, shade(FADED, 0.3), 2.200)
    + fill('M34 21 L41 21 L41 28 L37.500 30 L34 28 Z', tint(FADED, 0.12))
    + line('M34 21 L41 21', tint(FADED, 0.3), 0.8)
    + bothLines('M14 25.500 L15.500 17', tint(FADED, 0.16), 0.8)
    + bothLines('M3.900 26 L12.200 28.500', tint(FADED, 0.2), 0.8)
    + line('M14.300 50 Q30 52 45.700 50', tint(FADED, 0.2), 0.8),
  'oxford shirt':
    fill('M21.500 8 Q30 12.500 38.500 8 L51.500 12.500 L58 42 L50 44 L46 27 L47 51 Q38.500 57 30 53 Q21.500 57 13 51 L14 27 L10 44 L2 42 L8.500 12.500 Z', SKY)
    + both(CUFF, tint(SKY, 0.5))
    + both('M21 7.500 L30 15.500 L25 19.500 L18 10.500 Z', tint(SKY, 0.45))
    + dots([[25.300, 17], [34.700, 17]], 0.6, WHITE)
    + fill('M28.300 15.500 L31.700 15.500 L31.700 53.300 L28.300 53.300 Z', tint(SKY, 0.3))
    + dots([[30, 20], [30, 27], [30, 34], [30, 41], [30, 48]], 0.8, WHITE)
    + line('M34.500 22.500 L41 22.500 L41 29.500 L37.800 31.300 L34.500 29.500 Z', shade(SKY, 0.2), 0.7)
    + bothLines(SEAM, shade(SKY, 0.2), 0.8),
  'chore jacket':
    fill(LONG, TERRACOTTA)
    + both('M21 7.500 L30 17 L24.500 20.500 L17.500 11 Z', shade(TERRACOTTA, 0.14))
    + line('M30 17 L30 54', shade(TERRACOTTA, 0.28), 1)
    + fill('M33.500 22.500 L41 22.500 L41 30 L33.500 30 Z', shade(TERRACOTTA, 0.14))
    + both('M17 36 L27 36 L27 47 L17 47 Z', shade(TERRACOTTA, 0.14))
    + bothLines('M17 36 L27 36 L27 47 L17 47 Z', tint(TERRACOTTA, 0.3), 0.6)
    + line('M33.500 22.500 L41 22.500 L41 30 L33.500 30 Z', tint(TERRACOTTA, 0.3), 0.6)
    + dots([[31.800, 21], [31.800, 29], [31.800, 37], [31.800, 45]], 1, ECRU)
    + bothLines(SEAM, shade(TERRACOTTA, 0.25), 0.8)
    + bothLines('M2.700 39 L10.700 41', shade(TERRACOTTA, 0.25), 0.9),
  'fisherman knit':
    fill(LONG, CREAM) + both(CUFF, warm(CREAM, 0.25)) + fill(HEM, warm(CREAM, 0.25))
    + line(CABLE, warm(CREAM, 0.34), 0.9)
    + line('M26 18 L26 48.500 M34 18 L34 48.500 M18 20 L18 48 M42 20 L42 48', warm(CREAM, 0.2), 0.7)
    + line(NECK, warm(CREAM, 0.3), 3.200)
    + line('M22.600 9.600 Q30 15.200 37.400 9.600', CREAM, 0.7)
    + bothLines(SEAM, warm(CREAM, 0.3), 0.8)
    + bothLines('M6 22 L4 36 M9.500 21 L8 37', warm(CREAM, 0.22), 0.7),
  'waxed jacket':
    fill(LONG, OLIVE)
    + both('M21 7.500 L30 16.500 L24 20.500 L17 10.500 Z', CORD)
    + bothLines('M20 9.500 L27 17.500 M18.800 11.500 L25 19', shade(CORD, 0.25), 0.5)
    + fill('M28.200 16.500 L31.800 16.500 L31.800 54 L28.200 54 Z', shade(OLIVE, 0.2))
    + dots([[30, 21], [30, 29], [30, 37], [30, 45], [30, 51]], 0.9, GOLD)
    + both('M16.500 35.500 L27 35.500 L27 48 L16.500 48 Z', shade(OLIVE, 0.16))
    + both('M16 34.500 L27.500 34.500 L27.500 38.500 L16 38.500 Z', shade(OLIVE, 0.28))
    + both('M18 22 L25.500 23 L25.500 25.500 L18 24.500 Z', shade(OLIVE, 0.28))
    + both(CUFF, CORD)
    + bothLines(SEAM, shade(OLIVE, 0.28), 0.8),
  'raw jeans':
    fill(LEGS, INDIGO)
    + fill(WAIST, shade(INDIGO, 0.25))
    + both('M9.900 51 L26.400 51 L26 57 L9.500 57 Z', tint(INDIGO, 0.2))
    + both('M22.800 51 L26.400 51 L26 57 L22.400 57 Z', WHITE)
    + bothLines('M24.600 51 L24.200 57', '#d9503f', 0.6)
    + bothLines('M16.500 10 Q17.500 16.500 23.500 17', GOLD, 0.8)
    + line('M30 9.500 L30 22 M30 12 Q33.500 13 33.500 18.500', GOLD, 0.8)
    + both('M19.500 4 L21.500 4 L21.500 10 L19.500 10 Z', INDIGO)
    + dot(30, 6.800, 0.9, GOLD),
  sweatpants:
    fill('M15 4 L45 4 L48 51 L37 52 L30 22 L23 52 L12 51 Z', CHARCOAL)
    + fill(WAIST, shade(CHARCOAL, 0.25))
    + both('M12 51 L23 52 L22.700 57 L12.400 56.500 Z', shade(CHARCOAL, 0.25))
    + line('M28 9.500 L27 18 M32 9.500 L33 18', ECRU, 1.100)
    + bothLines('M19.500 11.500 Q20.500 17 24 18', tint(CHARCOAL, 0.2), 0.8)
    + bothLines('M17 12 L14.500 50', tint(CHARCOAL, 0.14), 0.8),
  'fatigue pants':
    fill(LEGS, FATIGUE)
    + fill(WAIST, shade(FATIGUE, 0.22))
    + both('M15.300 11 L24.500 11 L24.500 22 L14 22 Z', shade(FATIGUE, 0.13))
    + bothLines('M15.300 11 L24.500 11 L24.500 22 L14 22', tint(FATIGUE, 0.3), 0.6)
    + line('M30 9.500 L30 22', shade(FATIGUE, 0.25), 0.8)
    + bothLines('M10.300 49 L26.500 49', shade(FATIGUE, 0.2), 0.8)
    + dots([[20, 6.800], [40, 6.800]], 0.8, tint(FATIGUE, 0.4))
    + dot(30, 6.800, 0.9, ECRU),
  'camp shorts':
    fill('M14 10 L46 10 L52 46 L33 47 L30 30 L27 47 L8 46 Z', STONE)
    + fill('M14 10 L46 10 L46.900 16 L13.100 16 Z', INK)
    + fill('M27 10.500 L33 10.500 L33 15.500 L27 15.500 Z', shade(INK, 0.4)) + line('M33 13 L40 13.800', INK, 1.800)
    + bothLines('M21 16 L19.500 29 M25 16 L24.500 27', warm(STONE, 0.3), 0.8)
    + bothLines('M8.800 42 L27.300 43', warm(STONE, 0.25), 0.8)
    + fill('M38 26 L46.500 26 L47.800 35 L39 35 Z', warm(STONE, 0.14))
    + line('M38 28.300 L46.800 28.300', warm(STONE, 0.35), 0.7),
  'retro sneakers':
    fill('M3 47 Q3 45 5.500 45 L53 45 Q59 45 59 49.500 L59 50.500 Q59 53 56.500 53 L5.500 53 Q3 53 3 50.500 Z', GUM)
    + line('M4 49.300 L58.500 49.300', shade(GUM, 0.2), 0.7)
    + fill('M5 45 L5 32.500 Q5 30 7.500 30 L16.500 30 Q18.500 30 20 32 L25 37 Q38.500 39 50 40.500 Q57.500 41.500 58.500 45 Z', WHITE)
    + fill('M46 39.900 Q57 41 58.500 45 L44 45 Q44 42 46 39.900 Z', warm(WHITE, 0.14))
    + fill('M5 32.500 Q5 30 7.500 30 L11 30 L11 37 L5 37 Z', FOREST)
    + bar('M15 43.500 L21 35 M19.500 43.800 L25 36.500 M24 44 L28.500 38', FOREST, 1.700)
    + line('M24 34.800 L27.500 33.200 M28 36.800 L31.500 35.200 M32 38.200 L35.500 36.600', warm(WHITE, 0.4), 1),
  loafers:
    fill('M4 49 L57 49 Q59 49 59 51 Q59 53 57 53 L18 53 L18 55.500 L4 55.500 Z', shade(BROWN, 0.4))
    + fill('M5 49 L5 39.500 Q5 36.500 8 36.500 L13 36.500 Q15 42.500 25 43 Q36 40.500 44.500 41.500 Q55.500 43 58 49 Z', BROWN)
    + fill('M24 43 Q36 40.500 44.500 41.500 Q47 42 49 43 Q38 43 26.500 46.800 Z', tint(BROWN, 0.14))
    + fill('M29 41.300 L37 40.300 L38 44 L30 45.200 Z', shade(BROWN, 0.25))
    + fill('M31.700 42.300 L35.300 41.800 L35.600 43 L32 43.500 Z', tint(BROWN, 0.3))
    + line('M44 45 Q51 45 56 48', tint(BROWN, 0.3), 0.9)
    + line('M7 39.500 L7 47.500', tint(BROWN, 0.2), 0.8),
  'trail shoes':
    fill('M4 46.500 Q4 44.500 6.500 44.500 L51 44.500 Q58.500 44.500 58.500 49.500 L58.500 51 L55.500 54 L52 51.500 L48.500 54 L45 51.500 L41.500 54 L38 51.500 L34.500 54 L31 51.500 L27.500 54 L24 51.500 L20.500 54 L17 51.500 L13.500 54 L10 51.500 L6.500 54 L4 51 Z', INK)
    + fill('M6 44.500 L6 30 Q6 27.500 8.500 27.500 L18 27.500 Q20 27.500 21.500 29.500 L26 35 Q38 37.500 49 39 Q56.500 40.500 57.500 44.500 Z', '#8d939c')
    + fill('M43 38.200 Q56 39.800 57.500 44.500 L40 44.500 Q40.500 40.500 43 38.200 Z', INK)
    + fill('M6 30 Q6 27.500 8.500 27.500 L12 27.500 L12 44.500 L6 44.500 Z', ORANGE)
    + fill('M14 44.500 Q20 38 29.500 36 L34 37.300 Q25.500 39.500 21 44.500 Z', shade('#8d939c', 0.25))
    + line('M23.500 33.500 L27 31.500 M27.500 35.500 L31 33.500 M31.500 37 L35 35', ORANGE, 1.200)
    + line('M8.500 24.500 Q6.500 26 8.500 28', ORANGE, 1.200),
  slides:
    fill('M4 47.500 Q4 45 7 45 L53 45 Q58 45 58 48.500 L58 50 Q58 53.500 54.500 53.500 L7.500 53.500 Q4 53.500 4 50 Z', '#33406f')
    + line('M5 49.300 L57.500 49.300', shade('#33406f', 0.3), 0.7)
    + fill('M27 45 Q28.500 33.500 40 33 Q51 33.500 53.500 45 Z', '#33406f')
    + fill('M30.500 45 Q31.500 36.800 40 36.300 Q48.500 36.800 50 45 Z', tint('#33406f', 0.16))
    + bar('M33 43.300 L47.500 43.300 M33.500 40.300 L47 40.300', WHITE, 1.300)
    + line('M8 45 Q16 43 26 45', shade('#33406f', 0.3), 0.8),
};
