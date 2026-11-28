import { badgeSticker } from '../core/art.js';
import { glyph } from '../art/stickers.js';
import { el } from '../core/dom.js';
import { sentenceCase } from '../core/text.js';
import { focusChecked, rove } from './radio.js';
import type { Control, ControlView } from './types.js';

export interface MenuItem {
  readonly value: string;
  readonly label: string;
  readonly note?: string;
  readonly icon?: SVGElement;
}

export function createMenu(label: string, items: ReadonlyArray<MenuItem>, value: string, pick: (value: string) => void): ControlView {
  const rows = items.map((item) => {
    const selected = item.value === value;
    const row = el('button', 'pp-menu__item', { type: 'button', role: 'menuitemradio', 'aria-checked': String(selected) }, [
      ...(item.icon ? [el('span', 'pp-menu__icon', undefined, [item.icon])] : []),
      el('span', 'pp-menu__text', undefined, [el('span', 'pp-menu__label', undefined, [item.label]), ...(item.note ? [el('span', 'pp-menu__note', undefined, [item.note])] : [])]),
      el('span', 'pp-menu__mark', undefined, selected ? [glyph('check')] : []),
    ]);
    row.addEventListener('click', () => pick(item.value));
    return row;
  });
  const list = el('div', 'pp-menu', { role: 'menu', 'aria-label': label }, rows);
  list.addEventListener('keydown', (event) => rove(rows, event, ['ArrowUp'], ['ArrowDown']));
  return { el: list, focus: () => focusChecked(rows) };
}

export const menuControl: Control = ({ catalog, kind, value, pick }) =>
  createMenu(
    kind.title,
    kind.options.map((option) => ({ value: option.value, label: sentenceCase(option.label), note: option.note, icon: badgeSticker(catalog, kind.id, option.value, null) })),
    value,
    pick,
  );
