import { paintedPlaces } from '../art/snapshots.js';
import { el } from '../core/dom.js';
import { sentenceCase } from '../core/text.js';
import { rove, type Control } from './types.js';

const PLACES: ReadonlyArray<string> = ['house', 'front-yard', 'driveway', 'house'];
const PHOTOS: ReadonlyArray<readonly [string, string]> = [
  ['#9ec9f5', '#8fcf8a'],
  ['#f7b7a3', '#e8a03c'],
  ['#c4b5fd', '#7cc4a6'],
  ['#fde68a', '#93c5fd'],
];

export const stackControl: Control = ({ kind, value, pick }) => {
  const options = kind.options.map((option) => {
    const count = Number(option.value) || 1;
    const photos = Array.from({ length: count }, (_, index) => {
      const [sky, ground] = PHOTOS[index % PHOTOS.length] ?? ['#9ec9f5', '#8fcf8a'];
      const photo = el('span', 'ppb-stack__photo', { 'aria-hidden': 'true' }, [el('span', 'ppb-stack__picture', { 'data-order': index })]);
      photo.style.setProperty('--ppb-i', String(index - (count - 1) / 2));
      photo.style.setProperty('--ppb-order', String(index));
      photo.style.setProperty('--ppb-sky', sky);
      photo.style.setProperty('--ppb-ground', ground);
      return photo;
    });
    const button = el('button', 'ppb-stack__option', { type: 'button', role: 'radio', 'aria-checked': String(option.value === value), 'aria-label': `${option.label}. ${option.note}`, title: option.note, 'data-value': option.value }, [
      el('span', 'ppb-stack__pile', undefined, photos),
      el('span', 'ppb-stack__label', undefined, [sentenceCase(option.label)]),
    ]);
    button.addEventListener('click', () => pick(option.value));
    return button;
  });
  const piles = el('div', 'ppb-stack__piles', { role: 'radiogroup', 'aria-label': kind.title }, options);
  const root = el('div', 'ppb-stack', undefined, [el('div', 'ppb-stack__stage', undefined, [piles])]);
  void paintedPlaces('ppb-stack__painting').then((paint) => {
    if (!paint) return;
    for (const picture of root.querySelectorAll<HTMLElement>('.ppb-stack__picture')) {
      const painting = paint(PLACES[Number(picture.dataset['order'] ?? 0) % PLACES.length] ?? 'house');
      if (painting) picture.replaceChildren(painting);
    }
  });
  piles.addEventListener('keydown', (event) => rove(options, event, 'ArrowLeft', 'ArrowRight'));
  return { el: root, focus: () => (options.find((option) => option.getAttribute('aria-checked') === 'true') ?? options[0])?.focus() };
};
