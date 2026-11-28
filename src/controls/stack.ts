import { paintedPlaces } from '../art/snapshots.js';
import { el } from '../core/dom.js';
import { clamp } from '../core/maths.js';
import { sentenceCase } from '../core/text.js';
import { focusChecked, radioGroup } from './radio.js';
import type { Control } from './types.js';

const PLACES: ReadonlyArray<string> = ['house', 'front-yard', 'driveway', 'house'];
const MOST_PHOTOS = 9;
const PHOTOS: ReadonlyArray<readonly [string, string]> = [
  ['#9ec9f5', '#8fcf8a'],
  ['#f7b7a3', '#e8a03c'],
  ['#c4b5fd', '#7cc4a6'],
  ['#fde68a', '#93c5fd'],
];

export const stackControl: Control = ({ kind, value, pick }) => {
  const options = kind.options.map((option) => {
    const count = clamp(Math.floor(Number(option.value)) || 1, 1, MOST_PHOTOS);
    const photos = Array.from({ length: count }, (_, index) => {
      const [sky, ground] = PHOTOS[index % PHOTOS.length] ?? ['#9ec9f5', '#8fcf8a'];
      const photo = el('span', 'pp-stack__photo', { 'aria-hidden': 'true' }, [el('span', 'pp-stack__picture', { 'data-order': index })]);
      photo.style.setProperty('--pp-i', String(index - (count - 1) / 2));
      photo.style.setProperty('--pp-order', String(index));
      photo.style.setProperty('--pp-sky', sky);
      photo.style.setProperty('--pp-ground', ground);
      return photo;
    });
    const button = el('button', 'pp-stack__option', { type: 'button', role: 'radio', 'aria-checked': String(option.value === value), 'aria-label': `${option.label}. ${option.note}`, title: option.note, 'data-value': option.value }, [
      el('span', 'pp-stack__pile', undefined, photos),
      el('span', 'pp-stack__label', undefined, [sentenceCase(option.label)]),
    ]);
    button.addEventListener('click', () => pick(option.value));
    return button;
  });
  const piles = radioGroup('pp-stack__piles', kind.title, options);
  const root = el('div', 'pp-stack', undefined, [el('div', 'pp-stack__stage', undefined, [piles])]);
  void paintedPlaces('pp-stack__painting').then((paint) => {
    if (!paint) return;
    for (const picture of root.querySelectorAll<HTMLElement>('.pp-stack__picture')) {
      const painting = paint(PLACES[Number(picture.dataset['order'] ?? 0) % PLACES.length] ?? 'house');
      if (painting) picture.replaceChildren(painting);
    }
  });
  return { el: root, focus: () => focusChecked(options) };
};
