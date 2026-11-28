import { kindIcon } from '../core/art.js';
import type { Catalog } from '../core/catalog.js';
import type { ExtensionKind } from '../types.js';
import { el } from '../core/dom.js';
import { rove } from './radio.js';
import type { ControlView } from './types.js';

export function createAddMenu(catalog: Catalog, kinds: ReadonlyArray<ExtensionKind>, pick: (kind: string) => void): ControlView {
  const rows = kinds.map((kind) => {
    const row = el('button', 'pp-add__item', { type: 'button', role: 'menuitem', 'data-kind': kind.id }, [
      el('span', 'pp-add__sticker', undefined, [kindIcon(catalog, kind.id)]),
      el('span', 'pp-add__text', undefined, [el('span', 'pp-add__label', undefined, [kind.title]), el('span', 'pp-add__hint', undefined, [kind.hint])]),
    ]);
    row.addEventListener('click', () => pick(kind.id));
    return row;
  });
  const list = el('div', 'pp-add', { role: 'menu', 'aria-label': 'Add an extension' }, rows);
  list.addEventListener('keydown', (event) => rove(rows, event, ['ArrowUp'], ['ArrowDown']));
  return { el: list, focus: () => rows[0]?.focus() };
}
