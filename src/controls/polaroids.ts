import { optionPortrait } from '../core/art.js';
import { raggedEdge } from '../art/ragged.js';
import { texturedPortrait } from '../art/textured.js';
import { el } from '../core/dom.js';
import { clamp } from '../core/maths.js';
import { sentenceCase } from '../core/text.js';
import { focusChecked, radioGroup } from './radio.js';
import type { Control } from './types.js';

const PICTURE_SIZE = 64;
const PORTRAIT_SIZE = 48;
const WAVE_REACH = 0.9;
const WAVE_MEDIA = '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)';

const easeOut = (step: number): number => 1 - (1 - step) ** 3;
const easeIn = (step: number): number => step ** 5;

function powerAt(pointer: number, card: DOMRect): number {
  const reach = card.width * WAVE_REACH;
  const along = clamp((pointer - (card.left + card.width * 0.5)) / reach, -1, 1);
  return along > 0 ? 1 - easeIn(along) : 1 - easeOut(-along);
}

export const polaroidsControl: Control = ({ catalog, kind, value, pick }) => {
  const photos = kind.options.map((option) => {
    const flat = optionPortrait(catalog, kind.id, option.value);
    const picture = el('span', 'pp-polaroids__picture', undefined, [flat]);
    void texturedPortrait(flat, option.value, PICTURE_SIZE, 'pp-polaroids__texture').then((textured) => {
      if (!textured) return;
      raggedEdge(textured, PORTRAIT_SIZE);
      picture.replaceChildren(textured);
      picture.dataset['state'] = 'textured';
    });
    const photo = el('button', 'pp-polaroids__photo', { type: 'button', role: 'radio', 'aria-checked': String(option.value === value), title: option.note, 'data-value': option.value }, [
      picture,
      el('span', 'pp-polaroids__name', undefined, [sentenceCase(option.label)]),
    ]);
    photo.addEventListener('click', () => pick(option.value));
    return photo;
  });
  const root = radioGroup('pp-polaroids', kind.title, photos);
  const wave = (pointer: number | null): void => {
    if (pointer === null) {
      delete root.dataset['pointer'];
      for (const photo of photos) photo.style.removeProperty('--pp-power');
      return;
    }
    root.dataset['pointer'] = 'in';
    const powers = photos.map((photo) => powerAt(pointer, photo.getBoundingClientRect()));
    photos.forEach((photo, index) => photo.style.setProperty('--pp-power', (powers[index] ?? 0).toFixed(3)));
  };
  if (window.matchMedia(WAVE_MEDIA).matches) {
    root.dataset['state'] = 'wave';
    root.addEventListener('pointermove', (event) => wave(event.clientX));
    root.addEventListener('pointerleave', () => wave(null));
    root.addEventListener('focusin', (event) => {
      const photo = photos.find((candidate) => candidate === event.target);
      if (photo?.matches(':focus-visible')) {
        const { left, width } = photo.getBoundingClientRect();
        wave(left + width * 0.5);
      }
    });
    root.addEventListener('focusout', () => wave(null));
  }
  return { el: root, focus: () => focusChecked(photos) };
};
