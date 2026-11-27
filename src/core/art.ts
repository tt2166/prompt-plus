import { dieCut, kindSticker } from '../art/stickers.js';
import type { Catalog } from './catalog.js';
import { art } from './dom.js';

export function kindIcon(catalog: Catalog, kind: string): SVGSVGElement {
  return catalog.art.icon?.(kind) ?? kindSticker(kind);
}

export function badgeSticker(catalog: Catalog, kind: string, value: string, owner: string | null): SVGSVGElement {
  return catalog.art.sticker?.(kind, value, owner) ?? kindIcon(catalog, kind);
}

export function optionPortrait(catalog: Catalog, kind: string, value: string): SVGSVGElement {
  return catalog.art.portrait?.(kind, value) ?? badgeSticker(catalog, kind, value, null);
}

export function optionPicture(catalog: Catalog, kind: string, value: string, className: string): SVGSVGElement {
  return catalog.art.picture?.(kind, value, className) ?? art(dieCut(''), `pp-art ${className}`, '-3 -3 30 30');
}
