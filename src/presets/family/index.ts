import type { Preset } from '../../types.js';
import { familyArt } from './art/options.js';
import { FAMILY_KINDS, FAMILY_PROMPT } from './kinds.js';
import { familyWardrobe } from './wardrobe.js';

export { FAMILY_KINDS, FAMILY_PROMPT } from './kinds.js';
export { OUTFITS, familyWardrobe } from './wardrobe.js';

export const familyPreset: Preset = {
  kinds: FAMILY_KINDS,
  prompt: FAMILY_PROMPT,
  art: familyArt,
  wardrobe: familyWardrobe,
};
