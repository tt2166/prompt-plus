import type { ArtProvider, Preset, ExtensionKind, ExtensionOption, Wardrobe } from '../types.js';

export interface Catalog {
  readonly kinds: ReadonlyArray<ExtensionKind>;
  readonly single: ReadonlySet<string>;
  readonly art: ArtProvider;
  readonly wardrobe: Wardrobe | null;
  isKind(id: string): boolean;
  kindOf(id: string): ExtensionKind | undefined;
  optionOf(kind: string, value: string): ExtensionOption | undefined;
  optionByLabel(kind: string, label: string): ExtensionOption | undefined;
  labelOf(kind: string, value: string): string;
  shownLabel(kind: string, value: string): string;
  valueIn(markdown: string, kind: string): string | null;
}

const escapeForPattern = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function createCatalog(preset: Preset): Catalog {
  const byId = new Map<string, ExtensionKind>(preset.kinds.map((kind) => [kind.id, kind]));
  const optionOf = (kind: string, value: string): ExtensionOption | undefined => byId.get(kind)?.options.find((item) => item.value === value);
  const optionByLabel = (kind: string, label: string): ExtensionOption | undefined => {
    const wanted = label.trim().toLowerCase();
    return byId.get(kind)?.options.find((item) => item.label.toLowerCase() === wanted || item.aliases.includes(wanted));
  };
  const labelOf = (kind: string, value: string): string => optionOf(kind, value)?.label ?? value;
  return {
    kinds: preset.kinds,
    single: new Set(preset.kinds.filter((kind) => kind.role !== 'extension').map((kind) => kind.id)),
    art: preset.art ?? {},
    wardrobe: preset.wardrobe ?? null,
    isKind: (id) => byId.has(id),
    kindOf: (id) => byId.get(id),
    optionOf,
    optionByLabel,
    labelOf,
    shownLabel: (kind, value) => (value === '' ? (byId.get(kind)?.title ?? '') : labelOf(kind, value)),
    valueIn: (markdown, kind) => {
      const label = new RegExp(`:${escapeForPattern(kind)}\\[([^\\]]*)\\]`).exec(markdown)?.[1];
      return label === undefined ? null : (optionByLabel(kind, label)?.value ?? null);
    },
  };
}
