import { lightScene } from '../art/light.js';
import { el } from '../core/dom.js';
import { clamp } from '../core/maths.js';
import { sentenceCase } from '../core/text.js';
import { MOTION, sprung } from './motion.js';
import { radioGroup } from './radio.js';
import type { Control } from './types.js';

const MORNING = 1;
const ROOM = 18;
const SHAPE = 19;
const SPRING = { stiffness: 240, damping: 29, step: 1 / 240, longest: 0.064, near: 0.003, still: 0.02 } as const;
const SAME = 0.01;

const sidesOf = (value: string): readonly [number, number] => {
  const [across = 1, down = 1] = value.split(':').map(Number);
  return Number.isFinite(across) && Number.isFinite(down) && across > 0 && down > 0 ? [across, down] : [1, 1];
};

const ratioOf = (value: string): number => {
  const [across, down] = sidesOf(value);
  return across / down;
};

export const framesControl: Control = ({ kind, value, pick }) => {
  const options = [...kind.options].sort((a, b) => ratioOf(a.value) - ratioOf(b.value));
  const logs = options.map((option) => Math.log(ratioOf(option.value)));
  const last = options.length - 1;
  const picked = options.findIndex((option) => option.value === value);
  const chosen = Math.max(0, picked);

  const scene = lightScene();
  scene.paint(MORNING);
  const grid = el('span', 'pp-frames__grid');
  const window_ = el('span', 'pp-frames__window', undefined, [
    grid,
    ...['tl', 'tr', 'bl', 'br'].map((corner) => el('span', 'pp-frames__corner', { 'data-corner': corner })),
  ]);
  const stage = el('div', 'pp-frames__stage', { 'aria-hidden': 'true' }, [scene.el, window_]);
  const chips = options.map((option, index) => {
    const [across, down] = sidesOf(option.value);
    const shape = el('span', 'pp-frames__shape', { 'aria-hidden': 'true' });
    shape.style.setProperty('--pp-shape-w', `${((SHAPE * across) / Math.max(across, down)).toFixed(1)}px`);
    shape.style.setProperty('--pp-shape-h', `${((SHAPE * down) / Math.max(across, down)).toFixed(1)}px`);
    const chip = el('button', 'pp-frames__chip', { type: 'button', role: 'radio', 'aria-checked': String(index === picked), 'aria-label': `${option.label}, ${option.note}`, title: sentenceCase(option.note), 'data-value': option.value }, [
      el('span', 'pp-frames__well', undefined, [shape]),
      el('span', 'pp-frames__label', undefined, [option.label]),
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
  const row = radioGroup('pp-frames__row', kind.title, chips);
  row.addEventListener('pointerleave', () => glide(chosen));
  const root = el('div', 'pp-frames', undefined, [stage, row]);

  let position = chosen;
  let frame = 0;

  const show = (next: number): void => {
    position = clamp(next, 0, last);
    const below = Math.floor(position);
    const part = position - below;
    const shape = Math.exp((logs[below] ?? 0) * (1 - part) + (logs[Math.min(last, below + 1)] ?? 0) * part);
    const room = getComputedStyle(stage);
    const roomWide = (parseFloat(room.width) || 316) - ROOM * 2;
    const roomTall = (parseFloat(room.height) || 178) - ROOM * 2;
    const wide = Math.min(roomWide, roomTall * shape);
    window_.style.setProperty('--pp-window-w', `${wide.toFixed(1)}px`);
    window_.style.setProperty('--pp-window-h', `${(wide / shape).toFixed(1)}px`);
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
      [spot, speed] = sprung(SPRING, spot, speed, goal, (now - before) / 1000);
      before = now;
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
