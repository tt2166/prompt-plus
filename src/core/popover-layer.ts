import { el, on } from './dom.js';
import { clamp } from './maths.js';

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
const OPENING_MS = 120;

function scrollBox(start: HTMLElement): HTMLElement | null {
  for (let node = start.parentElement; node && node !== document.body; node = node.parentElement) {
    const overflow = getComputedStyle(node).overflowY;
    if ((overflow === 'auto' || overflow === 'scroll') && node.scrollHeight > node.clientHeight) return node;
  }
  return null;
}

export class PopoverLayer {
  readonly el: HTMLDivElement;
  private popover: HTMLDivElement | null = null;
  private anchor: HTMLElement | null = null;
  private anchoredAt: { readonly left: number; readonly top: number } | null = null;
  private onClose: (() => void) | null = null;
  private openedAt = 0;
  private readonly cleanups: Array<() => void>;
  focusHost: (() => void) | null = null;
  quiet = false;

  constructor() {
    this.el = el('div', 'pp-layer pp-scope');
    document.body.append(this.el);
    this.cleanups = [
      on(document, 'pointerdown', (event) => {
        if (!this.popover || !(event.target instanceof Node)) return;
        if (this.popover.contains(event.target) || this.anchor?.contains(event.target)) return;
        this.close();
      }, true),
      on(document, 'keydown', (event) => {
        if (event.key !== 'Escape' || !this.popover) return;
        event.preventDefault();
        event.stopPropagation();
        this.close(true);
      }, true),
      on(window, 'scroll', (event) => {
        if (!this.popover || !this.anchor) return;
        if (event.target instanceof Node && !event.target.contains(this.anchor)) return;
        if (this.quiet) this.follow();
        else if (performance.now() - this.openedAt < OPENING_MS) this.reposition();
        else this.close();
      }, true),
      on(window, 'resize', () => this.close()),
    ];
  }

  get isOpen(): boolean {
    return this.popover !== null;
  }

  open(anchor: HTMLElement, content: HTMLElement, options: OpenOptions): void {
    this.close();
    this.anchor = anchor;
    this.onClose = options.onClose;
    this.openedAt = performance.now();
    this.popover = el('div', 'pp-popover', { role: 'dialog', 'aria-label': options.label, 'data-control': options.control, ...(options.kind ? { 'data-kind': options.kind } : {}) }, [...(options.heading ? [el('p', 'pp-popover__heading', undefined, [options.heading])] : []), content]);
    this.el.append(this.popover);
    this.reposition();
  }

  follow(): void {
    if (!this.popover || !this.anchor || !this.anchoredAt) return;
    const anchor = this.anchor.getBoundingClientRect();
    const left = parseFloat(this.popover.style.left) + anchor.left - this.anchoredAt.left;
    const top = parseFloat(this.popover.style.top) + anchor.top - this.anchoredAt.top;
    this.popover.style.left = `${left}px`;
    this.popover.style.top = `${top}px`;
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
    if (!this.popover || !this.anchor) return;
    const anchor = this.anchor.getBoundingClientRect();
    this.anchoredAt = { left: anchor.left, top: anchor.top };
    const width = this.popover.offsetWidth;
    const height = this.popover.offsetHeight;
    const fitsBelow = anchor.bottom + GAP + height <= window.innerHeight - GUTTER;
    const fitsAbove = anchor.top - GAP - height >= GUTTER;
    const above = !fitsBelow && fitsAbove;
    const left = clamp(anchor.left + anchor.width / 2 - width / 2, GUTTER, window.innerWidth - width - GUTTER);
    const top = above ? anchor.top - GAP - height : anchor.bottom + GAP;
    this.popover.style.left = `${left}px`;
    this.popover.style.top = `${top}px`;
    this.popover.style.setProperty('--pp-origin-x', `${anchor.left + anchor.width / 2 - left}px`);
    this.popover.dataset.side = above ? 'top' : 'bottom';
    this.clip();
  }

  close(returnFocus = false): void {
    if (!this.popover) return;
    const leaving = this.popover;
    leaving.dataset['state'] = 'closed';
    leaving.setAttribute('aria-hidden', 'true');
    leaving.inert = true;
    const leave = (): void => {
      leaving.remove();
      if (!this.popover) this.el.style.removeProperty('clip-path');
    };
    const fallback = window.setTimeout(leave, CLOSE_FALLBACK_MS);
    const finish = (event: AnimationEvent): void => {
      if (event.target !== leaving) return;
      leaving.removeEventListener('animationend', finish);
      window.clearTimeout(fallback);
      leave();
    };
    leaving.addEventListener('animationend', finish);
    this.popover = null;
    this.anchor = null;
    const done = this.onClose;
    this.onClose = null;
    done?.();
    if (returnFocus && !this.quiet) this.focusHost?.();
  }

  destroy(): void {
    this.close();
    for (const cleanup of this.cleanups) cleanup();
    this.el.remove();
  }
}
