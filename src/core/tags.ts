import { glyph } from '../art/stickers.js';
import { tagSticker } from './art.js';
import type { Catalog } from './catalog.js';
import { centreArt, el } from './dom.js';

export function paintTag(catalog: Catalog, tag: HTMLElement, kind: string, value: string, owner: string | null): void {
  const label = tag.querySelector('.ppb-block__label');
  const holder = tag.querySelector('.ppb-block__sticker');
  if (!label || !holder) return;
  label.textContent = catalog.shownLabel(kind, value);
  const picture = tagSticker(catalog, kind, value, owner);
  holder.replaceChildren(picture);
  window.requestAnimationFrame(() => {
    if (picture.isConnected) centreArt(picture);
  });
  tag.setAttribute('aria-label', `${catalog.kindOf(kind)?.title ?? kind}: ${label.textContent}`);
}

export function makeTag(catalog: Catalog, kind: string, value: string, owner: string | null, tagName: 'span' | 'button' = 'span'): HTMLElement {
  const tag = el(tagName, 'ppb-block', { 'data-kind': kind, ...(tagName === 'button' ? { type: 'button', 'aria-haspopup': 'dialog' } : {}) }, [el('span', 'ppb-block__sticker'), el('span', 'ppb-block__label'), glyph('chevron', 'ppb-glyph ppb-block__more')]);
  paintTag(catalog, tag, kind, value, owner);
  return tag;
}
