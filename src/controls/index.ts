import type { ControlId } from '../types.js';
import { framesControl } from './frames.js';
import { menuControl } from './menu.js';
import { polaroidsControl } from './polaroids.js';
import { postcardsControl } from './postcards.js';
import { sliderControl } from './slider.js';
import { stackControl } from './stack.js';
import { tilesControl } from './tiles.js';
import type { Control } from './types.js';
import { wardrobeControl } from './wardrobe.js';

export const CONTROLS: Readonly<Record<ControlId, Control>> = {
  frames: framesControl,
  menu: menuControl,
  polaroids: polaroidsControl,
  postcards: postcardsControl,
  slider: sliderControl,
  stack: stackControl,
  tiles: tilesControl,
  wardrobe: wardrobeControl,
};
