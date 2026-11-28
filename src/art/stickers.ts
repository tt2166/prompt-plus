import { art } from '../core/dom.js';
import { owned } from '../core/tables.js';

export const dieCut = (shapes: string): string => `<g class="pp-art__cut">${shapes.replace(/ class="[^"]*"/g, '')}</g><g>${shapes}</g>`;

const RAYS = [0, 45, 90, 135, 180, 225, 270, 315].map((angle) => `<rect class="a-orange" x="10.9" y="0.6" width="2.2" height="4.4" rx="1.1" transform="rotate(${angle} 12 12)"/>`).join('');

const KIND_SHAPES: Readonly<Record<string, string>> = {
  intent:
    '<path class="a-violet" d="M11 2.6C11.9 8.600 14.400 11.100 20.400 12C14.400 12.900 11.900 15.400 11 21.400C10.100 15.400 7.600 12.900 1.600 12C7.600 11.100 10.100 8.600 11 2.600Z"/><path class="a-shine" d="M11 7.400C11.400 10.300 12.700 11.600 15.600 12C12.700 12.400 11.400 13.700 11 16.600C10.600 13.700 9.300 12.400 6.400 12C9.300 11.600 10.600 10.300 11 7.400Z"/><path class="a-yellow" d="M19 1.600C19.400 4 20 4.600 22.400 5C20 5.400 19.400 6 19 8.400C18.600 6 18 5.400 15.600 5C18 4.600 18.600 4 19 1.600Z"/><circle class="a-pink" cx="19.6" cy="18.6" r="1.3"/>',
  who:
    '<circle class="a-peach" cx="12" cy="13" r="8.2"/><circle class="a-blush" cx="7.4" cy="16" r="1.7"/><circle class="a-blush" cx="16.6" cy="16" r="1.7"/><path class="a-ink" d="M4 11.800C4.300 6 8.300 2.800 12.400 2.800C16.700 2.800 19.900 6.100 20 11.600C17.300 11 15.200 9.300 14.200 7.200C12.200 9.900 8.300 11.600 4 11.800Z"/><path class="a-glint" d="M8.200 6.300q1.900-1.700 4.400-1.800"/><circle class="a-ink" cx="9.300" cy="14" r="1.050"/><circle class="a-ink" cx="14.700" cy="14" r="1.050"/><path class="a-line" d="M9.600 17q2.400 1.900 4.800 0"/>',
  location:
    '<rect class="a-coral" x="15.400" y="4.200" width="2.600" height="5" rx=".8"/><rect class="a-yellow" x="5.300" y="10" width="13.400" height="10.800" rx="1.800"/><rect class="a-shade" x="5.300" y="10" width="13.400" height="2.200"/><path class="a-coral" d="M2.400 11.600L12 2.800L21.600 11.600Z"/><path class="a-shine" d="M12 2.800L2.400 11.600H6.200L12 6.300Z"/><rect class="a-blue" x="7.600" y="14.200" width="3.400" height="6.600" rx="1.100"/><circle class="a-white" cx="10.100" cy="17.700" r=".5"/><rect class="a-white" x="13.200" y="13.800" width="3.600" height="3.600" rx=".9"/>',
  outfit:
    '<path class="a-pink" d="M8 3L3.800 5.500L2.400 10.300L6.200 11.300V20.800H17.800V11.300L21.600 10.300L20.200 5.500L16 3C15.400 5.100 13.800 6.100 12 6.100C10.200 6.100 8.600 5.100 8 3Z"/><path class="a-shade" d="M2.400 10.300L6.200 11.300V9L2.900 8.300ZM21.600 10.300L17.800 11.300V9L21.100 8.300Z"/><path class="a-shine" d="M8 3C8.600 5.100 10.200 6.100 12 6.100C13.800 6.100 15.400 5.100 16 3L14.500 2.300C14.100 3.800 13.200 4.600 12 4.600C10.800 4.600 9.900 3.800 9.500 2.300Z"/><path class="a-yellow" d="M12 10.200C12.300 12 12.900 12.600 14.700 12.900C12.900 13.200 12.300 13.800 12 15.600C11.700 13.800 11.100 13.200 9.300 12.900C11.100 12.600 11.700 12 12 10.200Z"/>',
  lighting: `${RAYS}<circle class="a-yellow" cx="12" cy="12" r="5.500"/><path class="a-shade" d="M17.500 12A5.500 5.500 0 0 1 8 15.800A5.500 5.500 0 0 0 17.500 12Z"/><circle class="a-shine" cx="10.200" cy="10.100" r="1.500"/>`,
  style:
    '<path class="a-blue" d="M12 2.800C6.500 2.800 2.800 6.900 2.800 12C2.800 17.100 6.900 21.200 12 21.200C13.900 21.200 14.700 20 14.200 18.500C13.600 16.900 14.500 15.400 16.200 15.400H18.100C20 15.400 21.200 14 21.200 12C21.200 6.900 17.500 2.800 12 2.800Z"/><path class="a-shade" d="M12 21.200C13.900 21.200 14.700 20 14.200 18.500C13.900 17.600 14 16.800 14.500 16.200C13.200 18.200 10.400 19.400 7 19.700C8.400 20.700 10.100 21.200 12 21.200Z"/><circle class="a-pink" cx="7.300" cy="10.600" r="1.750"/><circle class="a-yellow" cx="11.200" cy="7" r="1.750"/><circle class="a-green" cx="15.900" cy="8.400" r="1.750"/><circle class="a-white" cx="8.700" cy="15.400" r="1.750"/>',
  ratio:
    '<rect class="a-white" x="2.600" y="5.600" width="18.800" height="12.800" rx="2.200"/><rect class="a-blue" x="4.400" y="7.400" width="15.200" height="9.200" rx="1.100"/><path class="a-green" d="M4.400 13.800L8.600 10.800L12.200 13.200L15.200 11.200L19.600 14.200V15.500Q19.600 16.600 18.500 16.600H5.500Q4.400 16.600 4.400 15.500Z"/><circle class="a-yellow" cx="15.800" cy="9.600" r="1.300"/>',
  count:
    '<rect class="a-pink" x="7.400" y="3" width="13.600" height="13.600" rx="2.400" transform="rotate(8 14.200 9.800)"/><rect class="a-white" x="3" y="7.400" width="13.600" height="13.600" rx="2.400" transform="rotate(-6 9.800 14.200)"/><rect class="a-violet" x="4.800" y="9.200" width="10" height="10" rx="1.200" transform="rotate(-6 9.800 14.200)"/><path class="a-shine" d="M6.200 11.600L9.300 9.400L10.700 10.800L6.300 14.400Z" transform="rotate(-6 9.800 14.200)"/>',
  length:
    '<rect class="a-coral" x="10" y="1.600" width="4" height="2.800" rx="1"/><circle class="a-coral" cx="12" cy="13.400" r="8.600"/><circle class="a-white" cx="12" cy="13.400" r="6.400"/><path class="a-coral" d="M12 13.400V7A6.400 6.400 0 0 1 18.400 13.400Z"/><circle class="a-ink" cx="12" cy="13.400" r="1.200"/><path class="a-shine" d="M5.600 9.800A7.600 7.600 0 0 1 9.400 6.200L10 7.400A6.300 6.300 0 0 0 6.800 10.400Z"/>',
  camera:
    '<rect class="a-blue" x="2.400" y="7.400" width="13.800" height="11" rx="2.400"/><path class="a-violet" d="M16.200 11.400L21.600 8.400V17.400L16.200 14.400Z"/><circle class="a-white" cx="6.400" cy="5.200" r="2.600"/><circle class="a-white" cx="12" cy="5.200" r="2.600"/><circle class="a-ink" cx="6.400" cy="5.200" r="1"/><circle class="a-ink" cx="12" cy="5.200" r="1"/><circle class="a-yellow" cx="5.400" cy="10.200" r="1.100"/><rect class="a-shade" x="2.400" y="15.400" width="13.800" height="3" rx="1.200"/>',
  sound:
    '<path class="a-orange" d="M3 9.200H7L12.400 4.600V19.400L7 14.800H3Q2 14.800 2 13.800V10.200Q2 9.200 3 9.200Z"/><path class="a-shine" d="M3 9.200H7L12.400 4.600V8.400L7.400 12.200H2Z"/><path class="a-green" d="M15 8.600Q17.200 12 15 15.400L16.400 16.400Q19.200 12 16.400 7.600Z"/><path class="a-blue" d="M17.800 5.800Q22.200 12 17.800 18.200L19.200 19.200Q24.200 12 19.200 4.800Z"/>',
};

export const sticker = (shapes: string, className = 'pp-art'): SVGSVGElement => art(dieCut(shapes), className, '-3 -3 30 30');

export function kindSticker(kind: string): SVGSVGElement {
  return sticker(owned(KIND_SHAPES, kind) ?? KIND_SHAPES['intent'] ?? '');
}

export const GLYPHS = {
  chevron: '<path d="m6 9 6 6 6-6"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  arrowUp: '<path d="M12 19V5"/><path d="m5 12 7-7 7 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  play: '<path d="M8 5.8v12.4a.8.8 0 0 0 1.2.7l9.8-6.2a.8.8 0 0 0 0-1.4L9.2 5.1a.8.8 0 0 0-1.2.7Z"/>',
  pause: '<path d="M9 6v12M15 6v12"/>',
  replay: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4.5 4.5v3.6h3.6"/>',
  count: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 4.5H6.5a2 2 0 0 0-2 2V16"/>',
  length: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  camera: '<rect x="3" y="6.5" width="12.5" height="11" rx="2.5"/><path d="m15.5 10.5 5.5-3v9l-5.5-3"/>',
  sound: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.3 6.5a8 8 0 0 1 0 11"/>',
} as const;

export function glyph(name: keyof typeof GLYPHS, className = 'pp-glyph'): SVGSVGElement {
  return art(GLYPHS[name], className);
}
