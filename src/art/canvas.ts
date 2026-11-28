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

export function copyOf(master: HTMLCanvasElement, className: string): HTMLCanvasElement | null {
  const copy = sheetOf(master.width, master.height);
  if (!copy) return null;
  copy.pen.drawImage(master, 0, 0);
  copy.canvas.className = className;
  return copy.canvas;
}
