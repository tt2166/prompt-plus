import { lightScene } from '../art/light.js';
import { el } from '../core/dom.js';
import type { Control } from './types.js';
import { sentenceCase } from '../core/text.js';

const SETTLE_MS = 220;

export const sliderControl: Control = ({ kind, value, pick }) => {
  const last = kind.options.length - 1;
  const chosen = kind.options.findIndex((option) => option.value === value);
  const start = chosen === -1 ? Math.min(4, last) : chosen;
  const scene = lightScene();
  const badge = el('span', 'ppb-slider__badge');
  const range = el('input', 'ppb-slider__range', { type: 'range', min: 0, max: last, step: 'any', value: start, 'aria-label': kind.title });
  const stops = el('div', 'ppb-slider__stops', { 'aria-hidden': 'true' }, kind.options.map(() => el('span', 'ppb-slider__stop')));
  const root = el('div', 'ppb-slider', undefined, [
    el('div', 'ppb-slider__scene', { 'aria-hidden': 'true' }, [scene.el, badge]),
    el('div', 'ppb-slider__track', undefined, [stops, range]),
  ]);
  let position = start;
  let committed = chosen;
  let frame = 0;

  const show = (next: number): void => {
    position = Math.max(0, Math.min(last, next));
    scene.paint(position);
    const nearest = Math.round(position);
    const option = kind.options[nearest];
    root.style.setProperty('--ppb-progress', (last === 0 ? 0 : position / last).toFixed(4));
    [...stops.children].forEach((stop, index) => stop.toggleAttribute('data-on', index === nearest));
    if (option && badge.textContent !== sentenceCase(option.label)) {
      badge.textContent = sentenceCase(option.label);
      range.setAttribute('aria-valuetext', `${sentenceCase(option.label)}: ${option.note}`);
    }
  };

  const commit = (index: number, close: boolean): void => {
    const option = kind.options[index];
    if (!option) return;
    if (close) pick(option.value);
    else if (index !== committed) pick(option.value, { keepOpen: true });
    committed = index;
  };

  const settle = (target: number, close = false): void => {
    window.cancelAnimationFrame(frame);
    const from = position;
    const began = performance.now();
    const step = (now: number): void => {
      const progress = Math.min(1, (now - began) / SETTLE_MS);
      const eased = 1 - Math.pow(1 - progress, 3);
      show(from + (target - from) * eased);
      range.value = String(position);
      if (progress < 1) frame = window.requestAnimationFrame(step);
      else commit(target, close);
    };
    frame = window.requestAnimationFrame(step);
  };

  range.addEventListener('input', () => {
    window.cancelAnimationFrame(frame);
    show(Number(range.value));
  });
  range.addEventListener('change', () => settle(Math.round(Number(range.value))));
  range.addEventListener('keydown', (event) => {
    const nearest = Math.round(position);
    const target = event.key === 'ArrowRight' || event.key === 'ArrowUp' ? nearest + 1 : event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? nearest - 1 : event.key === 'Home' ? 0 : event.key === 'End' ? last : null;
    if (event.key === 'Enter') {
      event.preventDefault();
      settle(nearest, true);
      return;
    }
    if (target === null) return;
    event.preventDefault();
    settle(Math.max(0, Math.min(last, target)));
  });
  show(start);
  return { el: root, focus: () => range.focus() };
};
