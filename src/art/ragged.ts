import { wornAt } from './grains.js';
import { grain } from './paint.js';

const SHARPNESS = 3;
const SEED = 133;
const MARGIN = 0.5;
const SOFT = 2;
const CORNER = 11;
const CORNER_SHARE = 0.2;
const WOBBLE = 0.5;

const masks = new Map<number, string | null>();

function raggedMask(size: number): string | null {
  const side = size * SHARPNESS;
  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = side;
  const pen = sheet.getContext('2d');
  if (!pen) return null;
  const mask = new ImageData(side, side);
  const margin = MARGIN * SHARPNESS;
  const soft = SOFT * SHARPNESS;
  const corner = Math.min(CORNER, size * CORNER_SHARE) * SHARPNESS;
  for (let row = 0; row < side; row += 1) {
    for (let column = 0; column < side; column += 1) {
      const across = Math.min(column, side - 1 - column) - margin;
      const down = Math.min(row, side - 1 - row) - margin;
      const inside = across < corner && down < corner ? corner - Math.hypot(corner - Math.max(across, 0), corner - Math.max(down, 0)) : Math.min(across, down);
      const at = (row * side + column) * 4 + 3;
      if (inside >= soft) {
        mask.data[at] = 255;
        continue;
      }
      const reach = Math.max(0, Math.min(1, inside / soft + (wornAt(column, row, SEED) - 0.5) * WOBBLE));
      if (grain(column, row, SEED) < reach * reach * (3 - 2 * reach)) mask.data[at] = 255;
    }
  }
  pen.putImageData(mask, 0, 0);
  return sheet.toDataURL('image/png');
}

export function raggedEdge(element: HTMLElement, size: number): void {
  if (!masks.has(size)) masks.set(size, raggedMask(size));
  const mask = masks.get(size);
  if (!mask) return;
  element.style.setProperty('--ppb-ragged', `url("${mask}")`);
  element.dataset['edge'] = 'ragged';
}
