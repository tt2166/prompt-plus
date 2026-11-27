import { optionPicture } from '../core/art.js';
import { paintedMasks } from '../art/paint.js';
import { placePainter } from '../art/places.js';
import { raggedEdge } from '../art/ragged.js';
import { el } from '../core/dom.js';
import { sentenceCase } from '../core/text.js';
import { rove, type Control } from './types.js';

const THUMBNAIL_SIZE = 64;

export const postcardsControl: Control = ({ catalog, kind, value, pick }) => {
  const scenes = new Map<string, HTMLElement>();
  const cards = kind.options.map((option) => {
    const scene = el('span', 'ppb-postcards__scene', undefined, [
      el('span', 'ppb-postcards__cloud', { 'aria-hidden': 'true' }),
      el('span', 'ppb-postcards__ground', { 'aria-hidden': 'true' }),
      optionPicture(catalog, kind.id, option.value, 'ppb-postcards__art'),
    ]);
    scenes.set(option.value, scene);
    const card = el('button', 'ppb-postcards__card', { type: 'button', role: 'radio', 'aria-checked': String(option.value === value), title: option.note, 'data-value': option.value }, [
      scene,
      el('span', 'ppb-postcards__name', undefined, [sentenceCase(option.label)]),
    ]);
    card.addEventListener('click', () => pick(option.value));
    return card;
  });
  const root = el('div', 'ppb-postcards', { role: 'radiogroup', 'aria-label': kind.title }, cards);
  root.addEventListener('keydown', (event) => rove(cards, event, 'ArrowLeft', 'ArrowRight'));
  void paintedMasks().then((masks) => {
    const paint = masks ? placePainter(masks, 'ppb-postcards__picture') : null;
    if (!paint) return;
    for (const [place, scene] of scenes) {
      const picture = paint(place);
      if (!picture) continue;
      picture.setAttribute('aria-hidden', 'true');
      const layer = el('span', 'ppb-postcards__paint', { 'aria-hidden': 'true' }, [picture]);
      raggedEdge(layer, THUMBNAIL_SIZE);
      scene.replaceChildren(layer);
      scene.dataset['state'] = 'painted';
    }
  });
  return { el: root, focus: () => (cards.find((card) => card.getAttribute('aria-checked') === 'true') ?? cards[0])?.focus() };
};
