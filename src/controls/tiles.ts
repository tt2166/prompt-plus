import { mediumPreview } from '../art/media.js';
import { el } from '../core/dom.js';
import { rove, type Control } from './types.js';
import { sentenceCase } from '../core/text.js';

const WIDE_ROW = 4;
const NARROW_ROW = 3;

export const tilesControl: Control = ({ kind, value, pick }) => {
  const tiles = kind.options.map((option) => {
    const tile = el('button', 'ppb-tiles__tile', { type: 'button', role: 'radio', 'aria-checked': String(option.value === value), title: option.note }, [
      el('span', 'ppb-tiles__picture', undefined, [mediumPreview(option.value)]),
      el('span', 'ppb-tiles__label', undefined, [sentenceCase(option.label)]),
    ]);
    tile.addEventListener('click', () => pick(option.value));
    return tile;
  });
  const root = el('div', 'ppb-tiles', { role: 'radiogroup', 'aria-label': kind.title, 'data-columns': kind.options.length % WIDE_ROW === 0 ? WIDE_ROW : NARROW_ROW, 'data-shape': 'square' }, tiles);
  root.addEventListener('keydown', (event) => rove(tiles, event, 'ArrowLeft', 'ArrowRight'));
  return { el: root, focus: () => (tiles.find((tile) => tile.getAttribute('aria-checked') === 'true') ?? tiles[0])?.focus() };
};
