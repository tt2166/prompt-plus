const SVG_NS = 'http://www.w3.org/2000/svg';

export type Attrs = Readonly<Record<string, string | number | boolean>>;

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, attrs?: Attrs, children?: ReadonlyArray<Node | string>): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (attrs) for (const key of Object.keys(attrs)) node.setAttribute(key, String(attrs[key]));
  if (children) node.append(...children);
  return node;
}

export function art(markup: string, className: string, viewBox = '0 0 24 24'): SVGSVGElement {
  const root = document.createElementNS(SVG_NS, 'svg');
  root.setAttribute('viewBox', viewBox);
  root.setAttribute('aria-hidden', 'true');
  root.setAttribute('focusable', 'false');
  root.setAttribute('class', className);
  root.innerHTML = markup;
  return root;
}

export function centreArt(picture: SVGSVGElement): void {
  const outline = picture.querySelector<SVGGraphicsElement>('.pp-art__cut') ?? picture;
  const view = picture.viewBox.baseVal;
  const box = outline.getBBox();
  if (box.width === 0 || box.height === 0) return;
  picture.setAttribute('viewBox', `${(box.x + box.width / 2 - view.width / 2).toFixed(2)} ${(box.y + box.height / 2 - view.height / 2).toFixed(2)} ${view.width} ${view.height}`);
}

export function on<K extends keyof HTMLElementEventMap>(target: HTMLElement, type: K, handler: (event: HTMLElementEventMap[K]) => void, options?: AddEventListenerOptions | boolean): () => void;
export function on<K extends keyof DocumentEventMap>(target: Document, type: K, handler: (event: DocumentEventMap[K]) => void, options?: AddEventListenerOptions | boolean): () => void;
export function on<K extends keyof WindowEventMap>(target: Window, type: K, handler: (event: WindowEventMap[K]) => void, options?: AddEventListenerOptions | boolean): () => void;
export function on(target: EventTarget, type: string, handler: (event: Event) => void, options?: AddEventListenerOptions | boolean): () => void {
  target.addEventListener(type, handler, options);
  return () => target.removeEventListener(type, handler, options);
}
