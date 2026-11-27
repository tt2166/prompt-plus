import { paintedMasks } from './paint.js';
import { paintedScene } from './painted.js';
import { placePainter } from './places.js';

export function paintedPlaces(className: string): Promise<((place: string) => HTMLCanvasElement | null) | null> {
  return paintedMasks().then((masks) => (masks ? placePainter(masks, className) : null));
}

const MORNING = 1;

export function paintedMorning(className: string): Promise<HTMLCanvasElement | null> {
  return paintedMasks().then((masks) => {
    const scene = masks ? paintedScene(masks) : null;
    if (!scene) return null;
    scene.paint(MORNING);
    scene.el.className = className;
    return scene.el;
  });
}
