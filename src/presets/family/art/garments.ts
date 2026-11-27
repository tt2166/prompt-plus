import { dieCut } from '../../../art/stickers.js';
import { grainedArt } from '../../../art/textured.js';
import { art } from '../../../core/dom.js';
import type { Garment } from '../../../types.js';
import { DAD } from './wardrobe/dad.js';
import { KAI } from './wardrobe/kai.js';
import { MUM } from './wardrobe/mum.js';
import { TYSON } from './wardrobe/tyson.js';

const DRAWINGS: Readonly<Record<string, Readonly<Record<string, string>>>> = { kai: KAI, tyson: TYSON, mum: MUM, dad: DAD };

const drawn = (item: Garment): string => DRAWINGS[item.wearer]?.[item.id] ?? '';

export function garmentArt(item: Garment, className: string): SVGSVGElement {
  return art(drawn(item), className, '0 0 60 60');
}

export function garmentSticker(item: Garment): SVGSVGElement {
  return art(dieCut(drawn(item)), 'ppb-art ppb-art--garment', '-7.5 -7.5 75 75');
}

const GRAINS = 0.55;
const painted = new Map<string, Promise<HTMLCanvasElement | null>>();

const seedOf = (text: string): number => [...text].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 9973, 7);

export async function garmentTextured(item: Garment, size: number, className: string): Promise<HTMLCanvasElement | null> {
  const key = `${item.wearer}/${item.id}/${size}`;
  const made = painted.get(key) ?? grainedArt(garmentArt(item, ''), size, seedOf(key), GRAINS);
  painted.set(key, made);
  const master = await made;
  if (!master) return null;
  const copy = document.createElement('canvas');
  copy.width = master.width;
  copy.height = master.height;
  copy.getContext('2d')?.drawImage(master, 0, 0);
  copy.className = className;
  copy.setAttribute('aria-hidden', 'true');
  return copy;
}
