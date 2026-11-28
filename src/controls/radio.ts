import { el, type Attrs } from '../core/dom.js';

type Keys = ReadonlyArray<string>;

const BACK: Keys = ['ArrowLeft', 'ArrowUp'];
const ON: Keys = ['ArrowRight', 'ArrowDown'];

export function rove(items: ReadonlyArray<HTMLElement>, event: KeyboardEvent, previous: Keys, next: Keys): void {
  const index = items.indexOf(document.activeElement as HTMLElement);
  if (index === -1) return;
  const step = next.includes(event.key) ? 1 : previous.includes(event.key) ? -1 : 0;
  const target = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : step === 0 ? -1 : (index + step + items.length) % items.length;
  if (target === -1) return;
  event.preventDefault();
  items[target]?.focus();
}

const isChecked = (item: HTMLElement): boolean => item.getAttribute('aria-checked') === 'true';

export function tabStop(items: ReadonlyArray<HTMLElement>, stop: HTMLElement | undefined = items.find(isChecked) ?? items[0]): void {
  for (const item of items) item.tabIndex = item === stop ? 0 : -1;
}

export function radioGroup(className: string, label: string, items: ReadonlyArray<HTMLElement>, attrs: Attrs = {}): HTMLDivElement {
  const group = el('div', className, { role: 'radiogroup', 'aria-label': label, ...attrs }, items);
  group.addEventListener('keydown', (event) => rove(items, event, BACK, ON));
  group.addEventListener('focusin', (event) => {
    const focused = items.find((item) => item === event.target);
    if (focused) tabStop(items, focused);
  });
  tabStop(items);
  return group;
}

export function focusChecked(items: ReadonlyArray<HTMLElement>): void {
  (items.find(isChecked) ?? items[0])?.focus();
}
