import { optionPortrait } from '../core/art.js';
import { raggedEdge } from '../art/ragged.js';
import { texturedPortrait } from '../art/textured.js';
import { el } from '../core/dom.js';
import { sentenceCase } from '../core/text.js';
import { rove, type Control } from './types.js';

const PICTURE_SIZE = 64;
const PORTRAIT_SIZE = 48;
const WAVE_REACH = 0.9;
const WAVE_MEDIA = '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)';

const easeOut = (step: number): number => 1 - (1 - step) ** 3;
const easeIn = (step: number): number => step ** 5;

function powerAt(pointer: number, card: DOMRect): number {
  const reach = card.width * WAVE_REACH;
  const along = Math.max(-1, Math.min(1, (pointer - (card.left + card.width * 0.5)) / reach));
  return along > 0 ? 1 - easeIn(along) : 1 - easeOut(-along);
}

export const polaroidsControl: Control = ({ catalog, kind, value, pick }) => {
  const photos = kind.options.map((option) => {
    const flat = optionPortrait(catalog, kind.id, option.value);
    const picture = el('span', 'ppb-polaroids__picture', undefined, [flat]);
    void texturedPortrait(flat, option.value, PICTURE_SIZE, 'ppb-polaroids__texture').then((textured) => {
      if (!textured) return;
      raggedEdge(textured, PORTRAIT_SIZE);
      picture.replaceChildren(textured);
      picture.dataset['state'] = 'textured';
    });
    const photo = el('button', 'ppb-polaroids__photo', { type: 'button', role: 'radio', 'aria-checked': String(option.value === value), title: option.note, 'data-value': option.value }, [
      picture,
      el('span', 'ppb-polaroids__name', undefined, [sentenceCase(option.label)]),
    ]);
    photo.addEventListener('click', () => pick(option.value));
    return photo;
  });
  const root = el('div', 'ppb-polaroids', { role: 'radiogroup', 'aria-label': kind.title }, photos);
  root.addEventListener('keydown', (event) => rove(photos, event, 'ArrowLeft', 'ArrowRight'));
  const wave = (pointer: number | null): void => {
    if (pointer === null) delete root.dataset['pointer'];
    else root.dataset['pointer'] = 'in';
    for (const photo of photos) {
      if (pointer === null) photo.style.removeProperty('--ppb-power');
      else photo.style.setProperty('--ppb-power', powerAt(pointer, photo.getBoundingClientRect()).toFixed(3));
    }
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
  return { el: root, focus: () => (photos.find((photo) => photo.getAttribute('aria-checked') === 'true') ?? photos[0])?.focus() };
};
