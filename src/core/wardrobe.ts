import type { Garment, Pieces, Slot, Wardrobe } from '../types.js';

export interface WearerConfig {
  readonly rack: Readonly<Record<Slot, ReadonlyArray<string>>>;
  readonly sets: Readonly<Record<string, Pieces>>;
}

export interface WardrobeConfig {
  readonly wearers: Readonly<Record<string, WearerConfig>>;
  readonly sets: ReadonlyArray<string>;
  readonly defaultWearer: string;
  readonly onePiece?: ReadonlyArray<string>;
  readonly art: (item: Garment, className: string) => SVGSVGElement;
  readonly sticker: (item: Garment) => SVGSVGElement;
  readonly textured?: (item: Garment, size: number, className: string) => Promise<HTMLCanvasElement | null>;
}

const HEAD_TO_TOE: ReadonlyArray<Slot> = ['head', 'top', 'bottom', 'feet'];
const LISTED: ReadonlyArray<Slot> = ['top', 'bottom', 'feet', 'head'];

const LONGEST_MIX = 400;

function listed(names: ReadonlyArray<string>): string {
  return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1] ?? ''}`;
}

export function createWardrobe(config: WardrobeConfig): Wardrobe {
  const onePiece = new Set(config.onePiece ?? []);
  const racks = new Map<string, ReadonlyArray<Garment>>(
    Object.entries(config.wearers).map(([wearer, entry]) => [wearer, HEAD_TO_TOE.flatMap((slot) => entry.rack[slot].map((name): Garment => ({ id: name, wearer, slot, name, onePiece: onePiece.has(name) })))]),
  );
  const firstSet = config.sets[0] ?? '';
  const setsOf = (wearer: string): Readonly<Record<string, Pieces>> => config.wearers[wearer]?.sets ?? config.wearers[config.defaultWearer]?.sets ?? {};
  const wearerOf = (value: string | null | undefined): string => (value && racks.has(value) ? value : config.defaultWearer);
  const rackOf = (wearer: string, slot: Slot): ReadonlyArray<Garment> => (racks.get(wearer) ?? []).filter((item) => item.slot === slot);
  const worn = (id: string, wearer: string): Garment | undefined => (racks.get(wearer) ?? []).find((item) => item.id === id);
  const setPieces = (set: string, wearer: string): Pieces => setsOf(wearer)[set] ?? setsOf(wearer)[firstSet] ?? { head: '', top: '', bottom: null, feet: '' };
  const same = (a: Pieces, b: Pieces): boolean => HEAD_TO_TOE.every((slot) => a[slot] === b[slot]);
  const setOf = (pieces: Pieces, wearer: string): string | null => config.sets.find((set) => { const look = setsOf(wearer)[set]; return look !== undefined && same(look, pieces); }) ?? null;
  const namesOf = (pieces: Pieces): ReadonlyArray<string> => LISTED.flatMap((slot) => { const id = pieces[slot]; return id ? [id] : []; });
  return {
    wearers: [...racks.keys()],
    sets: config.sets,
    slots: HEAD_TO_TOE,
    wearerOf,
    rackOf,
    worn,
    setPieces,
    setOf,
    wear: (pieces, id, wearer, spareBottom) => {
      const item = worn(id, wearer);
      if (!item) return pieces;
      if (item.slot === 'bottom') return worn(pieces.top, wearer)?.onePiece ? pieces : { ...pieces, bottom: id };
      if (item.slot !== 'top') return { ...pieces, [item.slot]: id };
      if (item.onePiece) return { ...pieces, top: id, bottom: null };
      const fallback = setPieces(firstSet, wearer).bottom ?? rackOf(wearer, 'bottom')[0]?.id ?? null;
      return { ...pieces, top: id, bottom: pieces.bottom ?? (spareBottom && worn(spareBottom, wearer) ? spareBottom : fallback) };
    },
    piecesOf: (value, wearer) => {
      if (config.sets.includes(value)) return setPieces(value, wearer);
      if (value.length > LONGEST_MIX) return null;
      const bySlot = new Map<Slot, Garment>();
      for (const name of value.trim().replace(/\s+/g, ' ').split(/, ?| and /)) {
        const item = worn(name.toLowerCase(), wearer);
        if (item) bySlot.set(item.slot, item);
      }
      const missing = (slot: Slot): boolean => !bySlot.has(slot) && rackOf(wearer, slot).length > 0;
      if (missing('head') || missing('top') || missing('feet')) return null;
      const top = bySlot.get('top');
      if (!top?.onePiece && missing('bottom')) return null;
      return { head: bySlot.get('head')?.id ?? '', top: top?.id ?? '', bottom: top?.onePiece ? null : (bySlot.get('bottom')?.id ?? null), feet: bySlot.get('feet')?.id ?? '' };
    },
    valueOf: (pieces, wearer) => setOf(pieces, wearer) ?? listed(namesOf(pieces)),
    handedOn: (pieces, from, to) => setPieces(setOf(pieces, from) ?? firstSet, to),
    garmentArt: config.art,
    garmentSticker: config.sticker,
    ...(config.textured ? { garmentTextured: config.textured } : {}),
  };
}
