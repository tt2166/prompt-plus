import { glyph } from '../art/stickers.js';
import { badgeSticker } from './art.js';
import type { Catalog } from './catalog.js';
import { centreArt, el } from './dom.js';

export function paintBadge(catalog: Catalog, badge: HTMLElement, kind: string, value: string, owner: string | null): void {
  const label = badge.querySelector('.pp-badge__label');
  const holder = badge.querySelector('.pp-badge__sticker');
  if (!label || !holder) return;
  label.textContent = catalog.shownLabel(kind, value);
  const picture = badgeSticker(catalog, kind, value, owner);
  holder.replaceChildren(picture);
  window.requestAnimationFrame(() => {
    if (picture.isConnected) centreArt(picture);
  });
  badge.setAttribute('aria-label', `${catalog.kindOf(kind)?.title ?? kind}: ${label.textContent}`);
}

export function makeBadge(catalog: Catalog, kind: string, value: string, owner: string | null, tagName: 'span' | 'button' = 'span'): HTMLElement {
  const badge = el(tagName, 'pp-badge', { 'data-kind': kind, ...(tagName === 'button' ? { type: 'button', 'aria-haspopup': 'dialog' } : {}) }, [el('span', 'pp-badge__sticker'), el('span', 'pp-badge__label'), glyph('chevron', 'pp-glyph pp-badge__more')]);
  paintBadge(catalog, badge, kind, value, owner);
  return badge;
}
