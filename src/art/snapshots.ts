import { paintedMasks } from './paint.js';
import { placePainter, type PlacePainter } from './places.js';

export function paintedPlaces(className: string): Promise<PlacePainter | null> {
  return paintedMasks().then((masks) => (masks ? placePainter(masks, className) : null));
}
