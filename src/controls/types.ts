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
