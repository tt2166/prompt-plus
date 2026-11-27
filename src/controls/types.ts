import type { Catalog } from '../core/catalog.js';
import type { ExtensionKind } from '../types.js';

export interface ControlContext {
  readonly catalog: Catalog;
  readonly kind: ExtensionKind;
  readonly value: string;
  readonly pick: (value: string, options?: { readonly keepOpen?: boolean }) => void;
  readonly owner?: string | undefined;
  readonly setOwner?: (value: string) => void;
}

export interface ControlView {
  readonly el: HTMLElement;
  focus(): void;
}

export type Control = (context: ControlContext) => ControlView;

export function rove(items: ReadonlyArray<HTMLElement>, event: KeyboardEvent, previous: string, next: string): void {
  const index = items.indexOf(document.activeElement as HTMLElement);
  if (index === -1) return;
  const step = event.key === next ? 1 : event.key === previous ? -1 : 0;
  const target = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : step === 0 ? -1 : (index + step + items.length) % items.length;
  if (target === -1) return;
  event.preventDefault();
  items[target]?.focus();
}
