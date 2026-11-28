import { badgeSticker } from '../core/art.js';
import type { Garment, Pieces, Slot, Wardrobe } from '../types.js';
import { el } from '../core/dom.js';
import { clamp } from '../core/maths.js';
import { sentenceCase } from '../core/text.js';
import { menuControl } from './menu.js';
import { MOTION, sprung } from './motion.js';
import { radioGroup, tabStop } from './radio.js';
import type { Control, ControlContext, ControlView } from './types.js';

interface Wheel {
  readonly slot: Slot;
  readonly el: HTMLDivElement;
  readonly track: HTMLDivElement;
  readonly rack: ReadonlyArray<Garment>;
  readonly items: ReadonlyArray<HTMLButtonElement>;
  position: number;
  frame: number | null;
  target: number | null;
}

const SLOT_SIZES: Readonly<Record<Slot, number>> = { head: 48, top: 66, bottom: 58, feet: 50 };
const SLOT_NAMES: Readonly<Record<Slot, string>> = { head: 'Hat', top: 'Top', bottom: 'Bottoms', feet: 'Shoes' };
const CELL_FALLBACK = 76;
const LOCK_PX = 6;
const CLICK_SLOP_PX = 4;
const FLICK_SPEED = 260;
const TRACK_WINDOW_MS = 100;
const STALE_MS = 60;
const WHEEL_IDLE_MS = 120;
const SPRING = { stiffness: 240, damping: 24, step: 1 / 240, longest: 0.064, near: 0.3, still: 5 } as const;
const STRETCH = 0.55;

let wheelsMade = 0;

const rubber = (over: number, size: number): number => (1 - 1 / ((over * STRETCH) / size + 1)) * size;

export const wardrobeControl: Control = (context) => {
  const wardrobe = context.catalog.wardrobe;
  return wardrobe ? dressingRoom(context, wardrobe) : menuControl(context);
};

function dressingRoom({ catalog, kind, value, pick, owner, setOwner }: ControlContext, wardrobe: Wardrobe): ControlView {
  const { wearerOf, piecesOf, setPieces, setOf, valueOf, wear, rackOf, handedOn } = wardrobe;
  const firstSet = wardrobe.sets[0] ?? '';
  let who: string = wearerOf(owner);
  let wearing: Pieces = piecesOf(value, who) ?? setPieces(firstSet, who);
  let spareBottom: string | null = wearing.bottom;
  let committed = value;
  let wheels: ReadonlyArray<Wheel> = [];
  const closet = el('div', 'pp-wardrobe__wheels');

  const ownerKind = kind.follows ? catalog.kindOf(kind.follows) : undefined;
  const people = (ownerKind?.options ?? []).filter((option) => wardrobe.wearers.includes(option.value)).map((option) => {
    const person = el('button', 'pp-wardrobe__person', { type: 'button', role: 'radio', 'data-value': option.value, title: `${option.label}’s wardrobe` }, [
      el('span', 'pp-wardrobe__face', { 'aria-hidden': 'true' }, [badgeSticker(catalog, ownerKind?.id ?? '', option.value, null)]),
      el('span', 'pp-wardrobe__who', undefined, [option.label]),
    ]);
    person.addEventListener('click', () => change(wearerOf(option.value)));
    return person;
  });

  const chips = wardrobe.sets.map((set) => {
    const chip = el('button', 'pp-wardrobe__set', { type: 'button', role: 'radio' }, [sentenceCase(catalog.labelOf(kind.id, set))]);
    chip.addEventListener('click', () => {
      put(setPieces(set, who));
      for (const wheel of wheels) settleOn(wheel, true);
      commit();
    });
    return chip;
  });

  function put(next: Pieces): void {
    wearing = next;
    if (next.bottom) spareBottom = next.bottom;
    describe();
  }

  function describe(): void {
    const set = setOf(wearing, who);
    chips.forEach((chip, index) => chip.setAttribute('aria-checked', String(wardrobe.sets[index] === set)));
    people.forEach((person) => person.setAttribute('aria-checked', String(person.dataset['value'] === who)));
    tabStop(chips);
    tabStop(people);
    for (const wheel of wheels) {
      const off = wearing[wheel.slot] === null || wheel.rack.length === 0;
      wheel.el.toggleAttribute('data-off', off);
      wheel.el.setAttribute('aria-hidden', String(off));
      wheel.el.tabIndex = off ? -1 : 0;
      wheel.items.forEach((item, index) => item.setAttribute('aria-selected', String(wheel.rack[index]?.id === wearing[wheel.slot])));
      const worn = wheel.items.find((item) => item.getAttribute('aria-selected') === 'true');
      if (worn) wheel.el.setAttribute('aria-activedescendant', worn.id);
      else wheel.el.removeAttribute('aria-activedescendant');
    }
  }

  function commit(): void {
    const now = valueOf(wearing, who);
    if (now === committed) return;
    committed = now;
    pick(now, { keepOpen: true });
  }

  const cellOf = (wheel: Wheel): number => wheel.items[0]?.offsetWidth || CELL_FALLBACK;
  const lastOf = (wheel: Wheel): number => (wheel.rack.length - 1) * cellOf(wheel);
  const indexOf = (wheel: Wheel, id: string | null): number => wheel.rack.findIndex((garment) => garment.id === id);
  const nearestTo = (wheel: Wheel, position: number): number => clamp(Math.round(position / cellOf(wheel)), 0, wheel.rack.length - 1);

  function place(wheel: Wheel, position: number): void {
    const cell = cellOf(wheel);
    wheel.position = position;
    wheel.track.style.transform = `translate3d(${(-position).toFixed(2)}px,0,0)`;
    wheel.items.forEach((item, index) => {
      item.style.setProperty('--pp-far', Math.min(2, Math.abs(index * cell - position) / cell).toFixed(3));
    });
  }

  function stop(wheel: Wheel): void {
    if (wheel.frame !== null) window.cancelAnimationFrame(wheel.frame);
    wheel.frame = null;
    wheel.target = null;
    if (wheel.el.dataset['state'] === 'moving') delete wheel.el.dataset['state'];
  }

  function glide(wheel: Wheel, index: number, speed: number, done: () => void): void {
    stop(wheel);
    const to = index * cellOf(wheel);
    if (!window.matchMedia(MOTION).matches) {
      place(wheel, to);
      done();
      return;
    }
    wheel.el.dataset['state'] = 'moving';
    wheel.target = index;
    let velocity = speed;
    let before = performance.now();
    const tick = (now: number): void => {
      const [position, faster] = sprung(SPRING, wheel.position, velocity, to, (now - before) / 1000);
      before = now;
      velocity = faster;
      if (Math.abs(position - to) < SPRING.near && Math.abs(velocity) < SPRING.still) {
        place(wheel, to);
        stop(wheel);
        done();
        return;
      }
      place(wheel, position);
      wheel.frame = window.requestAnimationFrame(tick);
    };
    wheel.frame = window.requestAnimationFrame(tick);
  }

  function dress(id: string): void {
    const before = wearing;
    put(wear(wearing, id, who, spareBottom));
    const bottoms = wheels.find((wheel) => wheel.slot === 'bottom');
    if (bottoms && before.bottom === null && wearing.bottom !== null) settleOn(bottoms, false);
  }

  function settleOn(wheel: Wheel, animate: boolean): void {
    const index = indexOf(wheel, wearing[wheel.slot]);
    if (index < 0) return;
    if (animate) {
      glide(wheel, index, 0, () => undefined);
      return;
    }
    stop(wheel);
    place(wheel, index * cellOf(wheel));
  }

  function land(wheel: Wheel, index: number, speed: number): void {
    const to = wheel.rack[index];
    if (!to || wearing[wheel.slot] === null) return;
    if (to.id !== wearing[wheel.slot]) dress(to.id);
    glide(wheel, index, speed, commit);
  }

  function choose(wheel: Wheel, index: number): void {
    land(wheel, clamp(index, 0, wheel.rack.length - 1), 0);
  }

  function landingFor(wheel: Wheel, startIndex: number, speed: number): number {
    const nearest = nearestTo(wheel, wheel.position);
    if (Math.abs(speed) < FLICK_SPEED) return nearest;
    const step = Math.sign(speed);
    const passed = (nearest - startIndex) * step;
    return clamp(passed > 0 ? nearest : startIndex + step, 0, wheel.rack.length - 1);
  }

  function grab(wheel: Wheel): void {
    let pointer: number | null = null;
    let fromX = 0;
    let start = 0;
    let startIndex = 0;
    let locked = false;
    let travelled = 0;
    let trail: Array<{ readonly x: number; readonly at: number }> = [];
    let wheelTimer = 0;

    const speedAt = (time: number): number => {
      const recent = trail.filter((point) => time - point.at <= TRACK_WINDOW_MS);
      const first = recent[0];
      const last = recent[recent.length - 1];
      if (!first || !last || last.at <= first.at || time - last.at > STALE_MS) return 0;
      return (-(last.x - first.x) / (last.at - first.at)) * 1000;
    };

    const finish = (event: PointerEvent): void => {
      if (pointer !== event.pointerId) return;
      pointer = null;
      if (wheel.el.hasPointerCapture(event.pointerId)) wheel.el.releasePointerCapture(event.pointerId);
      if (!locked) return;
      locked = false;
      delete wheel.el.dataset['state'];
      const speed = event.type === 'pointercancel' ? 0 : speedAt(event.timeStamp);
      land(wheel, landingFor(wheel, startIndex, speed), speed);
    };

    wheel.el.addEventListener('pointerdown', (event) => {
      if (pointer !== null || event.button !== 0 || !event.isPrimary || wearing[wheel.slot] === null) return;
      pointer = event.pointerId;
      fromX = event.clientX;
      locked = false;
      travelled = 0;
      delete wheel.el.dataset['dragged'];
      trail = [{ x: event.clientX, at: event.timeStamp }];
    });

    wheel.el.addEventListener('pointermove', (event) => {
      if (pointer !== event.pointerId) return;
      const dx = event.clientX - fromX;
      if (!locked) {
        if (Math.abs(dx) < LOCK_PX) return;
        locked = true;
        const held = wheel.target;
        stop(wheel);
        start = wheel.position;
        startIndex = held ?? nearestTo(wheel, start);
        wheel.el.dataset['state'] = 'dragging';
        wheel.el.setPointerCapture(event.pointerId);
      }
      if (event.cancelable) event.preventDefault();
      travelled = Math.max(travelled, Math.abs(event.clientX - fromX));
      if (travelled > CLICK_SLOP_PX) wheel.el.dataset['dragged'] = 'true';
      trail.push({ x: event.clientX, at: event.timeStamp });
      if (trail.length > 12) trail = trail.slice(-12);
      const raw = start - (event.clientX - fromX);
      const size = wheel.el.clientWidth;
      const end = lastOf(wheel);
      place(wheel, raw < 0 ? -rubber(-raw, size) : raw > end ? end + rubber(raw - end, size) : raw);
    });

    wheel.el.addEventListener('pointerup', finish);
    wheel.el.addEventListener('pointercancel', finish);
    wheel.el.addEventListener('lostpointercapture', (event) => {
      if (event.target === wheel.el && pointer === event.pointerId) finish(event);
    });
    wheel.el.addEventListener('dragstart', (event) => event.preventDefault());
    wheel.el.addEventListener('touchmove', (event) => {
      if (event.cancelable) event.preventDefault();
    }, { passive: false });

    wheel.el.addEventListener('wheel', (event) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY) || wearing[wheel.slot] === null || pointer !== null) return;
      event.preventDefault();
      if (wheel.el.dataset['state'] !== 'dragging') {
        stop(wheel);
        wheel.el.dataset['state'] = 'dragging';
      }
      const raw = wheel.position + event.deltaX;
      const end = lastOf(wheel);
      const size = wheel.el.clientWidth;
      place(wheel, raw < 0 ? -rubber(-raw, size) * 0.5 : raw > end ? end + rubber(raw - end, size) * 0.5 : raw);
      window.clearTimeout(wheelTimer);
      wheelTimer = window.setTimeout(() => {
        delete wheel.el.dataset['state'];
        land(wheel, nearestTo(wheel, wheel.position), 0);
      }, WHEEL_IDLE_MS);
    }, { passive: false });
  }

  function wheelFor(slot: Slot): Wheel {
    const rack = rackOf(who, slot);
    wheelsMade += 1;
    const wheelId = `pp-wheel-${wheelsMade}`;
    const items = rack.map((garment, index) => el('button', 'pp-wardrobe__item', { type: 'button', role: 'option', id: `${wheelId}-${index}`, tabindex: -1, 'aria-label': sentenceCase(garment.name), title: sentenceCase(garment.name) }, [wardrobe.garmentArt(garment, 'pp-wardrobe__art')]));
    rack.forEach((garment, index) => {
      void wardrobe.garmentTextured?.(garment, SLOT_SIZES[slot], 'pp-wardrobe__art').then((textured) => {
        if (textured) items[index]?.replaceChildren(textured);
      });
    });
    const track = el('div', 'pp-wardrobe__track', undefined, items);
    const wheel: Wheel = { slot, rack, items, track, position: 0, frame: null, target: null, el: el('div', 'pp-wardrobe__wheel', { role: 'listbox', tabindex: 0, 'aria-label': SLOT_NAMES[slot], 'aria-orientation': 'horizontal', 'data-slot': slot }, [track]) };
    items.forEach((item, index) => item.addEventListener('click', () => {
      if (wheel.el.dataset['dragged'] !== 'true') choose(wheel, index);
    }));
    grab(wheel);
    wheel.el.addEventListener('keydown', (event) => {
      const at = rack.findIndex((garment) => garment.id === wearing[slot]);
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        choose(wheel, (wheel.target ?? at) + (event.key === 'ArrowRight' ? 1 : -1));
      } else if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault();
        choose(wheel, event.key === 'Home' ? 0 : rack.length - 1);
      } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault();
        const open = wheels.filter((other) => wearing[other.slot] !== null);
        open[(open.indexOf(wheel) + (event.key === 'ArrowDown' ? 1 : -1) + open.length) % open.length]?.el.focus();
      } else if (event.key === 'Enter') {
        event.preventDefault();
        pick(valueOf(wearing, who));
      }
    });
    return wheel;
  }

  function hang(): void {
    for (const wheel of wheels) stop(wheel);
    wheels = wardrobe.slots.map(wheelFor);
    closet.replaceChildren(...wheels.map((wheel) => wheel.el));
    describe();
    for (const wheel of wheels) settleOn(wheel, false);
  }

  function change(next: string): void {
    if (next === who) return;
    const handed = handedOn(wearing, who, next);
    who = next;
    spareBottom = handed.bottom;
    wearing = handed;
    hang();
    setOwner?.(next);
    committed = '';
    commit();
  }

  const cast = radioGroup('pp-wardrobe__people', 'Whose wardrobe', people);
  const sets = radioGroup('pp-wardrobe__sets', 'Outfits', chips);
  const root = el('div', 'pp-wardrobe', undefined, [cast, closet, sets]);

  wheels = wardrobe.slots.map(wheelFor);
  closet.replaceChildren(...wheels.map((wheel) => wheel.el));
  describe();
  return {
    el: root,
    focus: () => {
      for (const wheel of wheels) settleOn(wheel, false);
      wheels[1]?.el.focus({ preventScroll: true });
    },
  };
}
