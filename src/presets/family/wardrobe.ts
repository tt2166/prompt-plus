import { createWardrobe, type WearerConfig } from '../../core/wardrobe.js';
import type { Pieces } from '../../types.js';
import { garmentArt, garmentSticker, garmentTextured } from './art/garments.js';

export const OUTFITS: ReadonlyArray<string> = ['lazy-morning', 'play-day', 'rainy-day', 'beach-day', 'going-out'];

const look = (top: string, bottom: string | null, feet: string, head: string): Pieces => ({ top, bottom, feet, head });

const WEARERS: Readonly<Record<string, WearerConfig>> = {
  kai: {
    rack: {
      head: ['beanie', 'star cap', 'check bucket hat'],
      top: ['smiley tee', 'bear sweater', 'rugby shirt', 'varsity jacket', 'raincoat'],
      bottom: ['carpenter jeans', 'basketball shorts', 'joggers', 'cargo pants'],
      feet: ['chunky sneakers', 'clogs', 'high-tops', 'wellies'],
    },
    sets: {
      'lazy-morning': look('bear sweater', 'basketball shorts', 'clogs', 'star cap'),
      'play-day': look('rugby shirt', 'cargo pants', 'chunky sneakers', 'check bucket hat'),
      'rainy-day': look('raincoat', 'joggers', 'wellies', 'beanie'),
      'beach-day': look('smiley tee', 'basketball shorts', 'clogs', 'check bucket hat'),
      'going-out': look('varsity jacket', 'carpenter jeans', 'high-tops', 'star cap'),
    },
  },
  tyson: {
    rack: {
      head: ['trucker cap', 'bear beanie', 'sun hat'],
      top: ['striped tee', 'dino sweatshirt', 'fleece jacket', 'puffer vest', 'rain jacket'],
      bottom: ['gingham shorts', 'patch joggers', 'cuffed jeans', 'cord pants'],
      feet: ['velcro sneakers', 'mini clogs', 'frog wellies', 'sandals'],
    },
    sets: {
      'lazy-morning': look('dino sweatshirt', 'patch joggers', 'mini clogs', 'bear beanie'),
      'play-day': look('striped tee', 'cuffed jeans', 'velcro sneakers', 'trucker cap'),
      'rainy-day': look('rain jacket', 'patch joggers', 'frog wellies', 'bear beanie'),
      'beach-day': look('striped tee', 'gingham shorts', 'sandals', 'sun hat'),
      'going-out': look('puffer vest', 'cord pants', 'velcro sneakers', 'trucker cap'),
    },
  },
  mum: {
    rack: {
      head: ['beanie', 'cap', 'raffia hat', 'headscarf'],
      top: ['breton tee', 'cardigan', 'white shirt', 'quarter-zip', 'trench coat', 'slip dress'],
      bottom: ['barrel jeans', 'lounge pants', 'satin skirt', 'bermuda shorts'],
      feet: ['suede sneakers', 'clogs', 'mary janes', 'boots'],
    },
    sets: {
      'lazy-morning': look('cardigan', 'lounge pants', 'clogs', 'cap'),
      'play-day': look('breton tee', 'barrel jeans', 'suede sneakers', 'headscarf'),
      'rainy-day': look('trench coat', 'barrel jeans', 'boots', 'beanie'),
      'beach-day': look('white shirt', 'bermuda shorts', 'clogs', 'raffia hat'),
      'going-out': look('slip dress', null, 'mary janes', 'headscarf'),
    },
  },
  dad: {
    rack: {
      head: ['trucker cap', 'fisherman beanie', 'bucket hat'],
      top: ['faded tee', 'hoodie', 'oxford shirt', 'chore jacket', 'fisherman knit', 'waxed jacket'],
      bottom: ['raw jeans', 'sweatpants', 'fatigue pants', 'camp shorts'],
      feet: ['retro sneakers', 'slides', 'loafers', 'trail shoes'],
    },
    sets: {
      'lazy-morning': look('hoodie', 'sweatpants', 'slides', 'fisherman beanie'),
      'play-day': look('faded tee', 'fatigue pants', 'trail shoes', 'trucker cap'),
      'rainy-day': look('waxed jacket', 'raw jeans', 'trail shoes', 'bucket hat'),
      'beach-day': look('oxford shirt', 'camp shorts', 'slides', 'bucket hat'),
      'going-out': look('chore jacket', 'raw jeans', 'loafers', 'fisherman beanie'),
    },
  },
};

export const familyWardrobe = createWardrobe({
  wearers: WEARERS,
  sets: OUTFITS,
  defaultWearer: 'kai',
  onePiece: ['slip dress'],
  art: garmentArt,
  sticker: garmentSticker,
  textured: garmentTextured,
});
