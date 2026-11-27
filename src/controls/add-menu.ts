import { kindIcon } from '../core/art.js';
import type { Catalog } from '../core/catalog.js';
import type { TagKind } from '../types.js';
import { el } from '../core/dom.js';
import { rove, type ControlView } from './types.js';

export function createAddMenu(catalog: Catalog, kinds: ReadonlyArray<TagKind>, pick: (kind: string) => void): ControlView {
  const rows = kinds.map((kind) => {
    const row = el('button', 'ppb-add__item', { type: 'button', role: 'menuitem', 'data-kind': kind.id }, [
      el('span', 'ppb-add__sticker', undefined, [kindIcon(catalog, kind.id)]),
      el('span', 'ppb-add__text', undefined, [el('span', 'ppb-add__label', undefined, [kind.title]), el('span', 'ppb-add__hint', undefined, [kind.hint])]),
    ]);
    row.addEventListener('click', () => pick(kind.id));
    return row;
  });
  const list = el('div', 'ppb-add', { role: 'menu', 'aria-label': 'Add a tag' }, rows);
  list.addEventListener('keydown', (event) => rove(rows, event, 'ArrowUp', 'ArrowDown'));
  return { el: list, focus: () => rows[0]?.focus() };
}
