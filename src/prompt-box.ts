import { warmLightScene } from './art/light.js';
import { glyph } from './art/stickers.js';
import { createAddMenu } from './controls/add-menu.js';
import { createCatalog, type Catalog } from './core/catalog.js';
import { el } from './core/dom.js';
import { createEngine, type Automation, type PromptEngine } from './core/editor.js';
import { PopoverLayer } from './core/popover-layer.js';
import { createMatcher } from './core/search.js';
import type { Preset, ExtensionKind } from './types.js';

export interface PromptBoxOptions {
  readonly preset: Preset;
  readonly value?: string;
  readonly label?: string;
  readonly submitLabel?: string;
  readonly onChange?: (markdown: string) => void;
  readonly onSubmit?: (markdown: string) => void;
}

export interface PromptBox {
  readonly el: HTMLElement;
  readonly editor: HTMLElement;
  readonly layer: PopoverLayer;
  readonly catalog: Catalog;
  readonly ready: Promise<void>;
  value(): string;
  setValue(markdown: string): void;
  focus(): void;
  addExtension(kind: string): void;
  submit(): void;
  automation(): Automation | null;
  destroy(): void;
}

const WARM_AFTER_MS = 500;
const SCENE_CONTROLS: ReadonlySet<string> = new Set(['slider', 'frames']);

function available(catalog: Catalog, markdown: string): ReadonlyArray<ExtensionKind> {
  return catalog.kinds.filter((kind) => {
    if (!kind.onlyWith) return true;
    const current = catalog.valueIn(markdown, kind.onlyWith.kind);
    return current === null || current === kind.onlyWith.value;
  });
}

export function createPromptBox(host: HTMLElement, options: PromptBoxOptions): PromptBox {
  const catalog = createCatalog(options.preset);
  const grammar = { catalog, matcher: createMatcher(catalog) };
  const layer = new PopoverLayer();
  let engine: PromptEngine | null = null;
  let alive = true;
  let warm = 0;
  let pending: string | null = null;

  const editorHost = el('div', 'pp__editor');
  const submitLabel = options.submitLabel ?? 'Generate';
  const generate = el('button', 'pp-go', { type: 'button', 'aria-label': submitLabel, title: submitLabel }, [glyph('arrowUp')]);
  const addButton = el('button', 'pp-plus', { type: 'button', 'aria-label': 'Add an extension', 'aria-haspopup': 'menu', 'aria-expanded': 'false' }, [glyph('plus')]);
  const compose = el('div', 'pp__compose', undefined, [editorHost, el('div', 'pp__tools', undefined, [addButton, generate])]);
  const card = el('div', 'pp pp-scope', undefined, [el('div', 'pp__paper', undefined, [compose])]);
  host.append(card);

  const showPrompt = (markdown: string): void => {
    generate.disabled = markdown.trim().length === 0;
  };

  const submit = (): void => {
    const markdown = engine?.markdown() ?? '';
    if (markdown.trim().length === 0) return;
    options.onSubmit?.(markdown);
  };

  const release = (): void => {
    delete addButton.dataset['state'];
  };
  const onPress = (event: PointerEvent): void => {
    if (event.button === 0) addButton.dataset['state'] = 'pressed';
  };
  const onAdd = (): void => {
    if (addButton.getAttribute('aria-expanded') === 'true') {
      layer.close();
      return;
    }
    const current = engine;
    if (!current) return;
    const menu = createAddMenu(catalog, available(catalog, current.markdown()), (kind) => {
      layer.close();
      current.add(kind);
    });
    addButton.setAttribute('aria-expanded', 'true');
    layer.open(addButton, menu.el, { label: 'Add an extension', control: 'add', onClose: () => addButton.setAttribute('aria-expanded', 'false') });
    menu.focus();
  };
  const onKey = (event: KeyboardEvent): void => {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      submit();
    }
  };
  addButton.addEventListener('pointerdown', onPress);
  addButton.addEventListener('pointerup', release);
  addButton.addEventListener('pointercancel', release);
  addButton.addEventListener('pointerleave', release);
  addButton.addEventListener('click', onAdd);
  generate.addEventListener('click', submit);
  editorHost.addEventListener('keydown', onKey);

  const ready = createEngine({
    host: editorHost,
    layer,
    grammar,
    corpus: options.preset.corpus ?? [],
    markdown: options.value ?? options.preset.prompt ?? '',
    label: options.label ?? 'Prompt',
    onChange: (markdown) => {
      showPrompt(markdown);
      options.onChange?.(markdown);
    },
  }).then((created) => {
    if (!alive) {
      created.destroy();
      return;
    }
    engine = created;
    if (pending !== null) created.setMarkdown(pending);
    pending = null;
    showPrompt(created.markdown());
    if (catalog.kinds.some((kind) => SCENE_CONTROLS.has(kind.control))) warm = window.setTimeout(warmLightScene, WARM_AFTER_MS);
  });

  return {
    el: card,
    editor: editorHost,
    layer,
    catalog,
    ready,
    value: () => engine?.markdown() ?? pending ?? options.value ?? options.preset.prompt ?? '',
    setValue: (markdown) => {
      if (engine) engine.setMarkdown(markdown);
      else pending = markdown;
    },
    focus: () => engine?.focus(),
    addExtension: (kind) => engine?.add(kind),
    submit,
    automation: () => engine?.automation ?? null,
    destroy(): void {
      alive = false;
      window.clearTimeout(warm);
      addButton.removeEventListener('pointerdown', onPress);
      addButton.removeEventListener('pointerup', release);
      addButton.removeEventListener('pointercancel', release);
      addButton.removeEventListener('pointerleave', release);
      addButton.removeEventListener('click', onAdd);
      generate.removeEventListener('click', submit);
      editorHost.removeEventListener('keydown', onKey);
      engine?.destroy();
      engine = null;
      layer.destroy();
      card.remove();
    },
  };
}
