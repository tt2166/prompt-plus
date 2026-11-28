import { createPromptBox, type PromptBox } from './prompt-box.js';
import type { Preset } from './types.js';

export interface PromptBoxEventMap {
  'prompt-change': CustomEvent<{ readonly markdown: string }>;
  'prompt-submit': CustomEvent<{ readonly markdown: string }>;
  'prompt-ready': CustomEvent<null>;
}

export interface PromptBoxElement extends HTMLElement {
  preset: Preset | null;
  value: string;
  readonly box: PromptBox | null;
  focus(): void;
  addEventListener<K extends keyof PromptBoxEventMap>(type: K, listener: (event: PromptBoxEventMap[K]) => void, options?: boolean | AddEventListenerOptions): void;
  addEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions): void;
}

export interface DefineOptions {
  readonly tag?: string;
  readonly preset?: Preset;
}

export function definePromptBox(options: DefineOptions = {}): CustomElementConstructor {
  const tag = options.tag ?? 'prompt-box';
  const known = customElements.get(tag);
  if (known) return known;

  class Element extends HTMLElement {
    static get observedAttributes(): ReadonlyArray<string> {
      return ['label', 'submit-label'];
    }

    private chosen: Preset | null = options.preset ?? null;
    private current: PromptBox | null = null;
    private initial: string | null = null;

    get preset(): Preset | null {
      return this.chosen;
    }

    set preset(next: Preset | null) {
      this.chosen = next;
      this.rebuild();
    }

    get value(): string {
      return this.current?.value() ?? this.initial ?? this.getAttribute('value') ?? '';
    }

    set value(markdown: string) {
      if (this.current) this.current.setValue(markdown);
      else this.initial = markdown;
    }

    get box(): PromptBox | null {
      return this.current;
    }

    override focus(): void {
      this.current?.focus();
    }

    connectedCallback(): void {
      this.rebuild();
    }

    disconnectedCallback(): void {
      this.leave();
    }

    attributeChangedCallback(): void {
      if (this.current) this.rebuild();
    }

    private leave(): void {
      if (!this.current) return;
      this.initial = this.current.value();
      this.current.destroy();
      this.current = null;
    }

    private rebuild(): void {
      if (!this.isConnected) return;
      if (!this.chosen) {
        this.leave();
        return;
      }
      const value = this.current?.value() ?? this.initial ?? this.getAttribute('value') ?? undefined;
      this.current?.destroy();
      this.initial = null;
      const box = createPromptBox(this, {
        preset: this.chosen,
        ...(value !== undefined ? { value } : {}),
        label: this.getAttribute('label') ?? 'Prompt',
        submitLabel: this.getAttribute('submit-label') ?? 'Generate',
        onChange: (markdown) => this.dispatchEvent(new CustomEvent('prompt-change', { detail: { markdown }, bubbles: true })),
        onSubmit: (markdown) => this.dispatchEvent(new CustomEvent('prompt-submit', { detail: { markdown }, bubbles: true })),
      });
      this.current = box;
      void box.ready.then(() => {
        if (this.current === box) this.dispatchEvent(new CustomEvent('prompt-ready', { detail: null }));
      });
    }
  }

  customElements.define(tag, Element);
  return Element;
}
