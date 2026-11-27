declare module 'p5.brush/standalone' {
  type BrushPoint = readonly [number, number];
  export function createCanvas(width: number, height: number, options?: { readonly pixelDensity?: number; readonly parent?: string | Element | null; readonly id?: string }): HTMLCanvasElement;
  export function seed(value: number): void;
  export function noiseSeed(value: number): void;
  export function scaleBrushes(scale: number): void;
  export function clear(colour?: string): void;
  export function render(): void;
  export function push(): void;
  export function pop(): void;
  export function translate(x: number, y: number): void;
  export function scale(amount: number): void;
  export function set(brushName: string, colour: string, weight: number): void;
  export function noFill(): void;
  export function noHatch(): void;
  export function spline(points: ReadonlyArray<BrushPoint>, curvature?: number): void;
}
