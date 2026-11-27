import { tagSticker } from '../core/art.js';
import { glyph } from '../art/stickers.js';
import { el } from '../core/dom.js';
import { rove, type Control, type ControlView } from './types.js';
import { sentenceCase } from '../core/text.js';

export interface MenuItem {
  readonly value: string;
  readonly label: string;
  readonly note?: string;
  readonly icon?: SVGElement;
}

export function createMenu(items: ReadonlyArray<MenuItem>, value: string, pick: (value: string) => void): ControlView {
  const rows = items.map((item) => {
    const selected = item.value === value;
    const row = el('button', 'ppb-menu__item', { type: 'button', role: 'menuitemradio', 'aria-checked': String(selected) }, [
      ...(item.icon ? [el('span', 'ppb-menu__icon', undefined, [item.icon])] : []),
      el('span', 'ppb-menu__text', undefined, [el('span', 'ppb-menu__label', undefined, [item.label]), ...(item.note ? [el('span', 'ppb-menu__note', undefined, [item.note])] : [])]),
      el('span', 'ppb-menu__mark', undefined, selected ? [glyph('check')] : []),
    ]);
    row.addEventListener('click', () => pick(item.value));
    return row;
  });
  const list = el('div', 'ppb-menu', { role: 'menu' }, rows);
  list.addEventListener('keydown', (event) => rove(rows, event, 'ArrowUp', 'ArrowDown'));
  return { el: list, focus: () => (rows.find((row) => row.getAttribute('aria-checked') === 'true') ?? rows[0])?.focus() };
}

export const menuControl: Control = ({ catalog, kind, value, pick }) =>
  createMenu(
    kind.options.map((option) => ({ value: option.value, label: sentenceCase(option.label), note: option.note, icon: tagSticker(catalog, kind.id, option.value, null) })),
    value,
    (next) => pick(next),
  );
