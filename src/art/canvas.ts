const SHARPEST = 3;
const SHARP_ENOUGH = 2;

export const sharpnessNow = (least = SHARP_ENOUGH): number => Math.min(SHARPEST, Math.max(least, window.devicePixelRatio || 1));

export interface Sheet {
  readonly canvas: HTMLCanvasElement;
  readonly pen: CanvasRenderingContext2D;
}

export function sheetOf(width: number, height: number, settings?: CanvasRenderingContext2DSettings): Sheet | null {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const pen = canvas.getContext('2d', settings);
  return pen ? { canvas, pen } : null;
}

export function copyOf(master: HTMLCanvasElement, className: string): HTMLCanvasElement {
  const copy = document.createElement('canvas');
  copy.width = master.width;
  copy.height = master.height;
  copy.getContext('2d')?.drawImage(master, 0, 0);
  copy.className = className;
  return copy;
}
