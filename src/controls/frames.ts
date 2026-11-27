import { lightScene } from '../art/light.js';
import { el } from '../core/dom.js';
import { sentenceCase } from '../core/text.js';
import { rove, type Control } from './types.js';

const MORNING = 1;
const ROOM = 18;
const SHAPE = 19;
const SPRING = { stiffness: 240, damping: 29, step: 1 / 240, longest: 0.064, near: 0.003, still: 0.02 } as const;
const SAME = 0.01;
const MOTION = '(prefers-reduced-motion: no-preference)';

const ratioOf = (value: string): number => {
  const [across = 1, down = 1] = value.split(':').map(Number);
  return across / down;
};

export const framesControl: Control = ({ kind, value, pick }) => {
  const options = [...kind.options].sort((a, b) => ratioOf(a.value) - ratioOf(b.value));
  const logs = options.map((option) => Math.log(ratioOf(option.value)));
  const last = options.length - 1;
  const chosen = Math.max(0, options.findIndex((option) => option.value === value));

  const scene = lightScene();
  scene.paint(MORNING);
  const grid = el('span', 'ppb-frames__grid');
  const window_ = el('span', 'ppb-frames__window', undefined, [
    grid,
    ...['tl', 'tr', 'bl', 'br'].map((corner) => el('span', 'ppb-frames__corner', { 'data-corner': corner })),
  ]);
  const stage = el('div', 'ppb-frames__stage', { 'aria-hidden': 'true' }, [scene.el, window_]);
  const chips = options.map((option, index) => {
    const [across = 1, down = 1] = option.value.split(':').map(Number);
    const shape = el('span', 'ppb-frames__shape', { 'aria-hidden': 'true' });
    shape.style.setProperty('--ppb-shape-w', `${((SHAPE * across) / Math.max(across, down)).toFixed(1)}px`);
    shape.style.setProperty('--ppb-shape-h', `${((SHAPE * down) / Math.max(across, down)).toFixed(1)}px`);
    const chip = el('button', 'ppb-frames__chip', { type: 'button', role: 'radio', 'aria-checked': String(index === chosen), 'aria-label': `${option.label}, ${option.note}`, title: sentenceCase(option.note), 'data-value': option.value }, [
      el('span', 'ppb-frames__well', undefined, [shape]),
      el('span', 'ppb-frames__label', undefined, [option.label]),
    ]);
    chip.addEventListener('pointerenter', () => glide(index));
    chip.addEventListener('focus', () => glide(index));
    chip.addEventListener('click', () => {
      window.cancelAnimationFrame(frame);
      frame = 0;
      commit(index);
    });
    return chip;
  });
  const row = el('div', 'ppb-frames__row', { role: 'radiogroup', 'aria-label': kind.title }, chips);
  row.addEventListener('keydown', (event) => rove(chips, event, 'ArrowLeft', 'ArrowRight'));
  row.addEventListener('pointerleave', () => glide(chosen));
  const root = el('div', 'ppb-frames', undefined, [stage, row]);

  let position = chosen;
  let frame = 0;

  const show = (next: number): void => {
    position = Math.max(0, Math.min(last, next));
    const below = Math.floor(position);
    const part = position - below;
    const shape = Math.exp((logs[below] ?? 0) * (1 - part) + (logs[Math.min(last, below + 1)] ?? 0) * part);
    const room = stage.getBoundingClientRect();
    const roomWide = (room.width || 316) - ROOM * 2;
    const roomTall = (room.height || 178) - ROOM * 2;
    const wide = Math.min(roomWide, roomTall * shape);
    window_.style.setProperty('--ppb-window-w', `${wide.toFixed(1)}px`);
    window_.style.setProperty('--ppb-window-h', `${(wide / shape).toFixed(1)}px`);
  };

  const commit = (index: number): void => {
    const option = options[index];
    if (option) pick(option.value);
  };

  let spot = chosen;
  let speed = 0;
  let goal = chosen;
  let before = 0;

  function move(target: number): void {
    goal = target;
    if (!window.matchMedia(MOTION).matches) {
      window.cancelAnimationFrame(frame);
      frame = 0;
      spot = target;
      speed = 0;
      show(target);
      return;
    }
    if (frame !== 0) return;
    root.dataset['state'] = 'framing';
    before = performance.now();
    const step = (now: number): void => {
      let left = Math.min(SPRING.longest, (now - before) / 1000);
      before = now;
      while (left > 0) {
        const slice = Math.min(left, SPRING.step);
        speed += (SPRING.stiffness * (goal - spot) - SPRING.damping * speed) * slice;
        spot += speed * slice;
        left -= slice;
      }
      if (Math.abs(goal - spot) < SPRING.near && Math.abs(speed) < SPRING.still) {
        spot = goal;
        speed = 0;
        show(goal);
        frame = 0;
        if (root.dataset['state'] === 'framing') delete root.dataset['state'];
        return;
      }
      show(spot);
      frame = window.requestAnimationFrame(step);
    };
    frame = window.requestAnimationFrame(step);
  }

  function glide(target: number): void {
    if (target !== goal || Math.abs(position - target) > SAME) move(target);
  }


  show(chosen);
  return {
    el: root,
    focus: () => {
      show(position);
      chips[chosen]?.focus({ preventScroll: true });
    },
  };
};
