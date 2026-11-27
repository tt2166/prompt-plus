import { mediumPreview } from '../art/media.js';
import { el } from '../core/dom.js';
import { sentenceCase } from '../core/text.js';
import { focusChecked, radioGroup } from './radio.js';
import type { Control } from './types.js';

const WIDE_ROW = 4;
const NARROW_ROW = 3;

export const tilesControl: Control = ({ kind, value, pick }) => {
  const tiles = kind.options.map((option) => {
    const tile = el('button', 'pp-tiles__tile', { type: 'button', role: 'radio', 'aria-checked': String(option.value === value), title: option.note }, [
      el('span', 'pp-tiles__picture', undefined, [mediumPreview(option.value)]),
      el('span', 'pp-tiles__label', undefined, [sentenceCase(option.label)]),
    ]);
    tile.addEventListener('click', () => pick(option.value));
    return tile;
  });
  const root = radioGroup('pp-tiles', kind.title, tiles, { 'data-columns': kind.options.length % WIDE_ROW === 0 ? WIDE_ROW : NARROW_ROW, 'data-shape': 'square' });
  return { el: root, focus: () => focusChecked(tiles) };
};
