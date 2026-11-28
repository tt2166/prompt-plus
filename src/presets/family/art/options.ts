import { sticker } from '../../../art/stickers.js';
import { art } from '../../../core/dom.js';
import { owned } from '../../../core/tables.js';
import type { ArtProvider } from '../../../types.js';
import { familyWardrobe } from '../wardrobe.js';
import { FACES, PEOPLE } from './people.js';

const tool = (shapes: string): string => `<g transform="rotate(40 12 12)">${shapes}</g>`;


const ray = (turn: number, x: number, y: number, tone: string, radius = 5.2): string =>
  `<rect class="${tone}" x="${(x - 1.1).toFixed(2)}" y="${(y - radius - 5.4).toFixed(2)}" width="2.200" height="3.800" rx="1.100" transform="rotate(${turn} ${x} ${y})"/>`;
const cloudlet = (x: number, base: number): string =>
  `<path fill="#d9e9f8" transform="translate(${x} ${base})" d="M2.600 0A2.600 2.600 0 0 1 2.200 -5.200A4.200 4.200 0 0 1 10 -5.600A3 3 0 0 1 10.600 0Z"/><path class="a-shine" transform="translate(${x} ${base})" d="M3 -5.400A4.200 4.200 0 0 1 9.400 -6.800A4.600 4.600 0 0 0 3 -5.400Z"/>`;

const SHAPES: Readonly<Record<string, string>> = {
  'intent/image':
    '<rect class="a-white" x="2.400" y="4" width="19.200" height="16" rx="3.400"/><rect class="a-blue" x="4.400" y="6" width="15.200" height="12" rx="1.800"/><circle class="a-yellow" cx="9" cy="10" r="1.900"/><path class="a-green" d="M4.400 16.200L8.800 12.400L12 15.200L14.600 13L19.600 17.200A1.800 1.800 0 0 1 17.800 18H6.200A1.800 1.800 0 0 1 4.400 16.200Z"/>',
  'intent/video':
    '<rect class="a-red" x="2.400" y="4.600" width="19.200" height="14.800" rx="4"/><rect class="a-shade" x="2.400" y="15.400" width="19.200" height="4" rx="2"/><path class="a-white" d="M9.800 8.300C9.800 7.600 10.500 7.200 11.100 7.500L16.400 10.700C17 11.100 17 11.900 16.400 12.300L11.100 15.500C10.500 15.800 9.800 15.400 9.800 14.700Z"/><rect class="a-yellow" x="5" y="16.700" width="8" height="1.400" rx=".700"/><circle class="a-white" cx="13" cy="17.400" r="1.300"/>',
  'who/kai': FACES['kai'] ?? '',
  'who/tyson': FACES['tyson'] ?? '',
  'who/mum': FACES['mum'] ?? '',
  'who/dad': FACES['dad'] ?? '',
  'location/house':
    '<rect class="a-coral" x="15.400" y="4.200" width="2.600" height="5" rx=".800"/><rect class="a-yellow" x="5.300" y="10" width="13.400" height="10.800" rx="1.800"/><rect class="a-shade" x="5.300" y="10" width="13.400" height="2.200"/><path class="a-coral" d="M2.400 11.600L12 2.800L21.600 11.600Z"/><path class="a-shine" d="M12 2.800L2.400 11.600H6.200L12 6.300Z"/><rect class="a-blue" x="7.600" y="14.200" width="3.400" height="6.600" rx="1.100"/><circle class="a-white" cx="10.100" cy="17.700" r=".500"/><rect class="a-white" x="13.200" y="13.800" width="3.600" height="3.600" rx=".900"/>',
  'location/front-yard':
    '<rect class="a-brown" x="10.700" y="11" width="2.600" height="8" rx="1"/><circle class="a-green" cx="7.800" cy="11" r="3.600"/><circle class="a-green" cx="16.200" cy="11" r="3.600"/><circle class="a-green" cx="12" cy="7.800" r="5.600"/><circle class="a-shine" cx="10.200" cy="6" r="1.700"/><path class="a-green" d="M2.400 19.600C2.400 18.200 3.500 17.200 4.900 17.200H19.100C20.500 17.200 21.600 18.200 21.600 19.600C21.600 20.500 20.900 21.200 20 21.200H4C3.100 21.200 2.400 20.500 2.400 19.600Z"/><path class="a-shade" d="M2.400 19.600C2.400 18.200 3.500 17.200 4.900 17.200H19.100C20.500 17.200 21.600 18.200 21.600 19.600C21.600 20.500 20.900 21.200 20 21.200H4C3.100 21.200 2.400 20.500 2.400 19.600Z"/><circle class="a-pink" cx="5.800" cy="17.200" r="1.300"/><circle class="a-yellow" cx="18.200" cy="17.200" r="1.300"/><circle class="a-white" cx="5.800" cy="17.200" r=".450"/><circle class="a-white" cx="18.200" cy="17.200" r=".450"/>',
  'location/driveway':
    '<path class="a-coral" d="M2.600 16.400V13.600C2.600 12.600 3.300 11.900 4.300 11.700L6.300 8.200C6.700 7.500 7.500 7 8.400 7H15.600C16.500 7 17.300 7.500 17.700 8.200L19.700 11.700C20.700 11.900 21.400 12.600 21.400 13.600V16.400C21.400 17.200 20.800 17.800 20 17.800H4C3.200 17.800 2.600 17.200 2.600 16.400Z"/><path class="a-shade" d="M2.600 14.800H21.400V16.400C21.400 17.200 20.800 17.800 20 17.800H4C3.200 17.800 2.600 17.200 2.600 16.400Z"/><path class="a-white" d="M7.400 11.500L8.700 9.100C8.800 8.900 9 8.800 9.200 8.800H11.300V11.500ZM12.700 8.800H14.800C15 8.800 15.200 8.900 15.300 9.100L16.600 11.500H12.700Z"/><circle class="a-ink" cx="7.400" cy="17.800" r="2.300"/><circle class="a-ink" cx="16.600" cy="17.800" r="2.300"/><circle class="a-grey" cx="7.400" cy="17.800" r=".900"/><circle class="a-grey" cx="16.600" cy="17.800" r=".900"/><circle class="a-yellow" cx="19.800" cy="13.600" r=".900"/>',
  'style/wax-crayon': tool('<rect class="a-coral" x="9.200" y="1.800" width="5.600" height="14.600" rx="1.400"/><path class="a-coral" d="M9.700 15.600H14.300L12.900 21Q12 22.400 11.100 21Z"/><rect class="a-shine" x="9.200" y="6.400" width="5.600" height="6.600"/><rect class="a-shade" x="13.200" y="1.800" width="1.600" height="14.600" rx=".800"/>'),
  'style/watercolour': `${tool('<rect class="a-yellow" x="10.100" y=".800" width="3.800" height="11.200" rx="1.900"/><rect class="a-grey" x="9.600" y="10.800" width="4.800" height="3.800" rx=".800"/><path class="a-blue" d="M9.600 14.400H14.400C14.400 17.600 13.400 20.400 12 22.600C10.600 20.400 9.600 17.600 9.600 14.400Z"/><rect class="a-shine" x="10.900" y="2" width="1.200" height="7.400" rx=".600"/>')}<path class="a-blue" d="M18.200 13.400C20 15.900 21 17.300 21 18.600A2.800 2.800 0 0 1 15.400 18.600C15.400 17.300 16.400 15.900 18.200 13.400Z"/><circle class="a-shine" cx="17.200" cy="18.400" r=".850"/>`,
  'style/flat-vector': '<rect class="a-yellow" x="2.600" y="10.600" width="10.200" height="10.200" rx="1.800"/><circle class="a-coral" cx="14.800" cy="8.200" r="5.800"/><path class="a-blue" d="M16.900 11.300L21.500 19.500Q22.200 20.800 20.700 20.800H13.100Q11.600 20.800 12.300 19.500Z"/>',
  'style/ink-and-wash': '<circle class="a-grey" cx="18.400" cy="17.600" r="3.800"/><rect class="a-grey" x="8.400" y="2.200" width="6.400" height="3.600" rx="1.200"/><rect class="a-ink" x="9.400" y="5.200" width="4.400" height="3.600"/><rect class="a-ink" x="4.800" y="8" width="13.600" height="13.400" rx="3"/><rect class="a-white" x="6.800" y="12" width="9.600" height="5.600" rx="1.200"/><path class="a-ink" d="M11.600 12.900C12.600 14.200 13.100 14.900 13.100 15.500A1.500 1.500 0 0 1 10.100 15.500C10.100 14.900 10.600 14.200 11.600 12.900Z"/><path class="a-glint" d="M6.400 10.400V10"/>',
  'style/felt-tip-marker': tool('<rect class="a-green" x="9" y="1.400" width="6" height="13.800" rx="1.600"/><rect class="a-shade" x="9" y="1.400" width="6" height="3" rx="1.500"/><rect class="a-shine" x="9" y="7.200" width="6" height="4.400"/><rect class="a-grey" x="9.700" y="14.600" width="4.600" height="2.600" rx=".600"/><path class="a-ink" d="M10.500 17H13.500V20.200L10.500 22Z"/>'),
  'style/thick-oil-paint': '<path class="a-peach" d="M12 3C17.600 3 21.800 6.600 21.800 11.200C21.800 14 19.900 15.400 17.600 15.400H15.800C14.600 15.400 13.800 16.200 13.800 17.200C13.800 18.100 14.500 18.500 14.500 19.400C14.500 20.500 13.400 21.200 12 21.200C6.400 21.200 2.200 17.400 2.200 12.200C2.200 7 6.400 3 12 3Z"/><circle class="a-white" cx="10.400" cy="17.200" r="1.500"/><circle class="a-coral" cx="6.600" cy="10.200" r="2.100"/><circle class="a-yellow" cx="11.200" cy="7" r="2.100"/><circle class="a-blue" cx="16.400" cy="8.200" r="2.100"/><circle class="a-green" cx="6.200" cy="15" r="1.800"/><circle class="a-shine" cx="6" cy="9.600" r=".700"/><circle class="a-shine" cx="10.600" cy="6.400" r=".700"/><circle class="a-shine" cx="15.800" cy="7.600" r=".700"/>',
  'lighting/dawn': `<path class="a-pink" d="M2.400 18.600A9.600 9.600 0 0 1 21.600 18.600Z"/>${[-52, 0, 52].map((turn) => `<rect class="a-shine" x="11.300" y="10.200" width="1.400" height="2.800" rx=".700" transform="rotate(${turn} 12 18.600)"/>`).join('')}<path class="a-yellow" d="M7 18.600A5 5 0 0 1 17 18.600Z"/><path class="a-shine" d="M8.300 18.600A3.700 3.700 0 0 1 11.200 15A5 5 0 0 0 9.600 18.600Z"/><rect class="a-violet" x="1.800" y="18" width="20.400" height="3.400" rx="1.700"/>`,
  'lighting/morning': `${ray(278, 11, 10.5, 'a-yellow')}${ray(323, 11, 10.5, 'a-yellow')}${ray(8, 11, 10.5, 'a-yellow')}${ray(53, 11, 10.5, 'a-yellow')}<circle class="a-yellow" cx="11" cy="10.500" r="5.200"/><circle class="a-shine" cx="9.300" cy="8.800" r="1.500"/>${cloudlet(8.6, 21.4)}`,
  'lighting/midday': `${[0, 45, 90, 135, 180, 225, 270, 315].map((turn) => ray(turn, 12, 12, 'a-orange')).join('')}<circle class="a-yellow" cx="12" cy="12" r="5.800"/><path class="a-shade" d="M17.800 12A5.800 5.800 0 0 1 8 16.200A5.800 5.800 0 0 0 17.800 12Z"/><circle class="a-shine" cx="10.200" cy="10.100" r="1.600"/>`,
  'lighting/afternoon': `${ray(307, 13, 10.5, 'a-orange')}${ray(352, 13, 10.5, 'a-orange')}${ray(37, 13, 10.5, 'a-orange')}${ray(82, 13, 10.5, 'a-orange')}<circle class="a-orange" cx="13" cy="10.500" r="5.200"/><circle class="a-shine" cx="11.300" cy="8.800" r="1.500"/>${cloudlet(2.4, 21.4)}`,
  'lighting/evening': `${[315, 0, 45].map((turn) => ray(turn, 12, 15.4, 'a-orange', 7.2)).join('')}<path class="a-orange" d="M4.800 15.400A7.200 7.200 0 0 1 19.200 15.400Z"/><path class="a-shine" d="M7 15.400A5 5 0 0 1 12 10.400A7.200 7.200 0 0 0 4.800 15.400Z"/><rect class="a-coral" x="2.400" y="15" width="19.200" height="2.600" rx="1.300"/><rect class="a-orange" x="6.400" y="19" width="11.200" height="1.800" rx=".900"/>`,
  'lighting/sunset':
    '<path class="a-coral" d="M2.400 16A9.600 9.600 0 0 1 21.600 16Z"/><path class="a-yellow" d="M6.600 16A5.400 5.400 0 0 1 17.400 16Z"/><path class="a-shine" d="M8 16A4 4 0 0 1 11.200 12.100A5.400 5.400 0 0 0 9.400 16Z"/><path class="a-plum" d="M2.400 15.400H21.600V19.600A2 2 0 0 1 19.600 21.600H4.400A2 2 0 0 1 2.400 19.600Z"/><rect class="a-orange" x="6" y="17.200" width="12" height="1.400" rx=".700"/><rect class="a-orange" x="8.600" y="19.600" width="6.800" height="1.200" rx=".600"/>',
  'lighting/dusk':
    '<path class="a-violet" d="M2.400 17.600A9.600 9.600 0 0 1 21.600 17.600Z"/><path class="a-pink" d="M5.600 17.600A6.400 6.400 0 0 1 18.400 17.600Z"/><path class="a-shine" d="M7.800 17.600A4.200 4.200 0 0 1 16.200 17.600Z"/><path class="a-white" d="M16.200 9.600C16.400 10.900 16.800 11.300 18.100 11.500C16.800 11.700 16.400 12.100 16.200 13.400C16 12.100 15.600 11.700 14.300 11.500C15.600 11.300 16 10.900 16.200 9.600Z"/><circle class="a-white" cx="6.800" cy="12.600" r=".700"/><path class="a-blue" d="M2.400 17H21.600V19.600A2 2 0 0 1 19.600 21.600H4.400A2 2 0 0 1 2.400 19.600Z"/><rect class="a-yellow" x="8.600" y="18.300" width="2.400" height="2" rx=".500"/><rect class="a-yellow" x="13" y="18.300" width="2.400" height="2" rx=".500"/>',
  'lighting/night':
    '<path class="a-yellow" d="M7.730 3.950A9.400 9.400 0 1 0 19.870 16.690A9.200 9.200 0 0 1 7.730 3.950Z"/><path class="a-shade" d="M19.870 16.690A9.400 9.400 0 0 1 4.200 18.600A9.800 9.800 0 0 0 18.400 17.300A9.200 9.200 0 0 0 19.870 16.690Z"/><path class="a-glint" d="M3.600 13.400A8 8 0 0 1 4.600 8.800"/>',
};

function frameFor(value: string): string {
  const [across = 1, down = 1] = value.split(':').map(Number);
  const scale = 18.400 / Math.max(across, down);
  const width = across * scale;
  const height = down * scale;
  const left = 12 - width / 2;
  const top = 12 - height / 2;
  const inset = 1.600;
  const inner = { x: left + inset, y: top + inset, w: width - inset * 2, h: height - inset * 2 };
  const ground = inner.y + inner.h * 0.62;
  return `<rect class="a-white" x="${left}" y="${top}" width="${width}" height="${height}" rx="2"/>`
    + `<rect class="a-blue" x="${inner.x}" y="${inner.y}" width="${inner.w}" height="${inner.h}" rx="1"/>`
    + `<path class="a-green" d="M${inner.x} ${ground}Q${inner.x + inner.w * 0.35} ${ground - inner.h * 0.18} ${inner.x + inner.w * 0.6} ${ground}T${inner.x + inner.w} ${ground - inner.h * 0.06}V${inner.y + inner.h - 1}Q${inner.x + inner.w} ${inner.y + inner.h} ${inner.x + inner.w - 1} ${inner.y + inner.h}H${inner.x + 1}Q${inner.x} ${inner.y + inner.h} ${inner.x} ${inner.y + inner.h - 1}Z"/>`
    + `<circle class="a-yellow" cx="${inner.x + inner.w * 0.72}" cy="${inner.y + inner.h * 0.3}" r="${Math.min(inner.w, inner.h) * 0.13}"/>`;
}

const RATIO_SHAPES: Readonly<Record<string, string>> = Object.fromEntries(['1:1', '4:5', '2:3', '3:2', '16:9', '9:16'].map((value) => [`ratio/${value}`, frameFor(value)]));
const stack = (count: number): string =>
  Array.from({ length: count }, (_, index) => {
    const turn = (index - (count - 1) / 2) * 9;
    const shift = (index - (count - 1) / 2) * 2.600;
    const tone = ['a-violet', 'a-pink', 'a-blue', 'a-green'][index] ?? 'a-violet';
    return `<g transform="translate(${shift} ${-shift * 0.4}) rotate(${turn} 12 12)"><rect class="a-white" x="4.600" y="4.600" width="14.800" height="14.800" rx="2.200"/><rect class="${tone}" x="6.300" y="6.300" width="11.400" height="11.400" rx="1.200"/></g>`;
  }).join('');
const COUNT_SHAPES: Readonly<Record<string, string>> = { 'count/1': stack(1), 'count/2': stack(2), 'count/4': stack(4) };

function outfitSticker(value: string, owner: string | null): SVGSVGElement | null {
  const wearer = familyWardrobe.wearerOf(owner);
  const outfit = familyWardrobe.piecesOf(value, wearer);
  const top = outfit ? familyWardrobe.worn(outfit.top, wearer) : undefined;
  return top ? familyWardrobe.garmentSticker(top) : null;
}

export const familyArt: ArtProvider = {
  sticker: (kind, value, owner) => {
    if (kind === 'outfit') return outfitSticker(value, owner);
    const shapes = SHAPES[`${kind}/${value}`] ?? RATIO_SHAPES[`${kind}/${value}`] ?? COUNT_SHAPES[`${kind}/${value}`];
    return shapes ? sticker(shapes) : null;
  },
  portrait: (kind, value) => {
    const drawing = kind === 'who' ? owned(PEOPLE, value) : SHAPES[`${kind}/${value}`];
    return drawing ? art(drawing, 'pp-art pp-art--flat', '0 0 24 24') : null;
  },
  picture: (kind, value, className) => sticker(SHAPES[`${kind}/${value}`] ?? '', `pp-art ${className}`),
};
