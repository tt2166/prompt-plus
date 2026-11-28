import { el } from '../core/dom.js';
import { owned } from '../core/tables.js';
import { raggedEdge } from './ragged.js';
import feltTipMarker from './media/felt-tip-marker.webp';
import flatVector from './media/flat-vector.webp';
import inkAndWash from './media/ink-and-wash.webp';
import watercolour from './media/watercolour.webp';
import thickOilPaint from './media/thick-oil-paint.webp';
import waxCrayon from './media/wax-crayon.webp';

const PICTURES: Readonly<Record<string, string>> = {
  'wax-crayon': waxCrayon,
  watercolour,
  'flat-vector': flatVector,
  'ink-and-wash': inkAndWash,
  'felt-tip-marker': feltTipMarker,
  'thick-oil-paint': thickOilPaint,
};

const THUMBNAIL_SIZE = 64;

export function mediumPreview(value: string): HTMLElement {
  const source = owned(PICTURES, value);
  const picture = el('span', 'pp-picture', undefined, source ? [el('img', 'pp-picture__art', { src: source, alt: '', decoding: 'async', draggable: 'false' })] : []);
  raggedEdge(picture, THUMBNAIL_SIZE);
  return picture;
}
