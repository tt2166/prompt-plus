import { lightScene } from '../art/light.js';
import { LAST_MOMENT } from '../art/moments.js';
import { el } from '../core/dom.js';
import { clamp } from '../core/maths.js';
import { MOTION } from './motion.js';
import type { Control } from './types.js';
import { sentenceCase } from '../core/text.js';

const SETTLE_MS = 220;

export const sliderControl: Control = ({ kind, value, pick }) => {
  const last = kind.options.length - 1;
  const chosen = kind.options.findIndex((option) => option.value === value);
  const start = chosen === -1 ? Math.min(4, last) : chosen;
  const scene = lightScene();
  const momentsPerStop = last > 0 ? LAST_MOMENT / last : 0;
  const caption = el('span', 'pp-slider__caption');
  const range = el('input', 'pp-slider__range', { type: 'range', min: 0, max: last, step: 'any', value: start, 'aria-label': kind.title });
  const stops = el('div', 'pp-slider__stops', { 'aria-hidden': 'true' }, kind.options.map(() => el('span', 'pp-slider__stop')));
  const root = el('div', 'pp-slider', undefined, [
    el('div', 'pp-slider__scene', { 'aria-hidden': 'true' }, [scene.el, caption]),
    el('div', 'pp-slider__track', undefined, [stops, range]),
  ]);
  let position = start;
  let committed = chosen;
  let frame = 0;

  const show = (next: number): void => {
    position = clamp(next, 0, last);
    scene.paint(position * momentsPerStop);
    const nearest = Math.round(position);
    const option = kind.options[nearest];
    if (option && caption.textContent !== sentenceCase(option.label)) {
      caption.textContent = sentenceCase(option.label);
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
    if (!window.matchMedia(MOTION).matches) {
      show(target);
      range.value = String(position);
      commit(target, close);
      return;
    }
    const from = position;
    const began = performance.now();
    const step = (now: number): void => {
      const progress = clamp((now - began) / SETTLE_MS, 0, 1);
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
    settle(clamp(target, 0, last));
  });
  show(start);
  return { el: root, focus: () => range.focus() };
};
