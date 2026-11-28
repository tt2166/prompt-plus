export const MOTION = '(prefers-reduced-motion: no-preference)';

export interface Spring {
  readonly stiffness: number;
  readonly damping: number;
  readonly step: number;
  readonly longest: number;
}

export function sprung(spring: Spring, from: number, speed: number, goal: number, seconds: number): readonly [number, number] {
  let position = from;
  let velocity = speed;
  let left = Math.min(spring.longest, seconds);
  while (left > 0) {
    const slice = Math.min(left, spring.step);
    velocity += (spring.stiffness * (goal - position) - spring.damping * velocity) * slice;
    position += velocity * slice;
    left -= slice;
  }
  return [position, velocity];
}
