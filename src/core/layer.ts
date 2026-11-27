import { el, on } from './dom.js';

interface OpenOptions {
  readonly label: string;
  readonly control: string;
  readonly onClose: () => void;
  readonly heading?: string | undefined;
  readonly kind?: string | undefined;
}

const GAP = 10;
const GUTTER = 8;
const CLOSE_FALLBACK_MS = 220;

function scrollBox(start: HTMLElement): HTMLElement | null {
  for (let node = start.parentElement; node && node !== document.body; node = node.parentElement) {
    const overflow = getComputedStyle(node).overflowY;
    if ((overflow === 'auto' || overflow === 'scroll') && node.scrollHeight > node.clientHeight) return node;
  }
  return null;
}

export class Layer {
  readonly el: HTMLDivElement;
  private pop: HTMLDivElement | null = null;
  private anchor: HTMLElement | null = null;
  private onClose: (() => void) | null = null;
  private readonly cleanups: Array<() => void>;

  constructor() {
    this.el = el('div', 'ppb-layer ppb-scope');
    document.body.append(this.el);
    this.cleanups = [
      on(document, 'pointerdown', (event) => {
        if (!this.pop || !(event.target instanceof Node)) return;
        if (this.pop.contains(event.target) || this.anchor?.contains(event.target)) return;
        this.close();
      }, true),
      on(document, 'keydown', (event) => {
        if (event.key !== 'Escape' || !this.pop) return;
        event.preventDefault();
        event.stopPropagation();
        this.close(true);
      }, true),
      on(window, 'scroll', (event) => {
        if (!this.pop || (event.target instanceof Node && this.pop.contains(event.target))) return;
        if (this.quiet) this.follow();
        else this.close();
      }, true),
      on(window, 'resize', () => this.close()),
    ];
  }

  get isOpen(): boolean {
    return this.pop !== null;
  }

  open(anchor: HTMLElement, content: HTMLElement, options: OpenOptions): void {
    this.close();
    this.anchor = anchor;
    this.onClose = options.onClose;
    this.pop = el('div', 'ppb-pop', { role: 'dialog', 'aria-label': options.label, 'data-control': options.control, ...(options.kind ? { 'data-kind': options.kind } : {}) }, [...(options.heading ? [el('p', 'ppb-pop__heading', undefined, [options.heading])] : []), content]);
    this.el.append(this.pop);
    this.reposition();
  }

  private anchoredAt: { readonly left: number; readonly top: number } | null = null;

  follow(): void {
    if (!this.pop || !this.anchor || !this.anchoredAt) return;
    const anchor = this.anchor.getBoundingClientRect();
    const left = parseFloat(this.pop.style.left) + anchor.left - this.anchoredAt.left;
    const top = parseFloat(this.pop.style.top) + anchor.top - this.anchoredAt.top;
    this.pop.style.left = `${left}px`;
    this.pop.style.top = `${top}px`;
    this.anchoredAt = { left: anchor.left, top: anchor.top };
    this.clip();
  }

  clip(): void {
    const box = this.anchor ? scrollBox(this.anchor) : null;
    if (!box) {
      this.el.style.removeProperty('clip-path');
      return;
    }
    const area = box.getBoundingClientRect();
    const inset = [area.top, window.innerWidth - area.right, window.innerHeight - area.bottom, area.left].map((side) => `${Math.max(0, Math.round(side))}px`);
    const round = getComputedStyle(box).borderTopLeftRadius;
    this.el.style.clipPath = `inset(${inset.join(' ')}${round && round !== '0px' ? ` round ${round} ${round} 0 0` : ''})`;
  }

  reposition(): void {
    if (!this.pop || !this.anchor) return;
    const anchor = this.anchor.getBoundingClientRect();
    this.anchoredAt = { left: anchor.left, top: anchor.top };
    const width = this.pop.offsetWidth;
    const height = this.pop.offsetHeight;
    const fitsBelow = anchor.bottom + GAP + height <= window.innerHeight - GUTTER;
    const fitsAbove = anchor.top - GAP - height >= GUTTER;
    const above = !fitsBelow && fitsAbove;
    const left = Math.max(GUTTER, Math.min(anchor.left + anchor.width / 2 - width / 2, window.innerWidth - width - GUTTER));
    const top = above ? anchor.top - GAP - height : anchor.bottom + GAP;
    this.pop.style.left = `${left}px`;
    this.pop.style.top = `${top}px`;
    this.pop.style.setProperty('--ppb-origin-x', `${anchor.left + anchor.width / 2 - left}px`);
    this.pop.dataset.side = above ? 'top' : 'bottom';
    this.clip();
  }

  close(returnFocus = false): void {
    if (!this.pop) return;
    const leaving = this.pop;
    leaving.dataset['state'] = 'closed';
    leaving.setAttribute('aria-hidden', 'true');
    leaving.inert = true;
    const fallback = window.setTimeout(() => leaving.remove(), CLOSE_FALLBACK_MS);
    const finish = (event: AnimationEvent): void => {
      if (event.target !== leaving) return;
      leaving.removeEventListener('animationend', finish);
      window.clearTimeout(fallback);
      leaving.remove();
    };
    leaving.addEventListener('animationend', finish);
    this.pop = null;
    this.anchor = null;
    const done = this.onClose;
    this.onClose = null;
    done?.();
    if (returnFocus && !this.quiet) this.focusHost?.();
  }

  focusHost: (() => void) | null = null;

  quiet = false;

  destroy(): void {
    this.close();
    for (const cleanup of this.cleanups) cleanup();
    this.el.remove();
  }
}
