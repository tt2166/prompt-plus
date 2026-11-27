import { el, type Attrs } from '../core/dom.js';

export function rove(items: ReadonlyArray<HTMLElement>, event: KeyboardEvent, previous: string, next: string): void {
  const index = items.indexOf(document.activeElement as HTMLElement);
  if (index === -1) return;
  const step = event.key === next ? 1 : event.key === previous ? -1 : 0;
  const target = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : step === 0 ? -1 : (index + step + items.length) % items.length;
  if (target === -1) return;
  event.preventDefault();
  items[target]?.focus();
}

export function radioGroup(className: string, label: string, items: ReadonlyArray<HTMLElement>, attrs: Attrs = {}): HTMLDivElement {
  const group = el('div', className, { role: 'radiogroup', 'aria-label': label, ...attrs }, items);
  group.addEventListener('keydown', (event) => rove(items, event, 'ArrowLeft', 'ArrowRight'));
  return group;
}

export function focusChecked(items: ReadonlyArray<HTMLElement>): void {
  (items.find((item) => item.getAttribute('aria-checked') === 'true') ?? items[0])?.focus();
}
