export type ControlId = 'frames' | 'menu' | 'polaroids' | 'postcards' | 'slider' | 'stack' | 'tiles' | 'wardrobe';

export type ExtensionRole = 'intent' | 'detail' | 'setting';

export interface ExtensionOption {
  readonly value: string;
  readonly label: string;
  readonly note: string;
  readonly aliases: ReadonlyArray<string>;
}

export interface ExtensionCondition {
  readonly kind: string;
  readonly value: string;
}

export interface ExtensionKind {
  readonly id: string;
  readonly role: ExtensionRole;
  readonly title: string;
  readonly hint: string;
  readonly control: ControlId;
  readonly options: ReadonlyArray<ExtensionOption>;
  readonly follows?: string;
  readonly onlyWith?: ExtensionCondition;
  readonly keywords?: ReadonlyArray<string>;
}

export interface ArtProvider {
  sticker?(kind: string, value: string, owner: string | null): SVGSVGElement | null;
  portrait?(kind: string, value: string): SVGSVGElement | null;
  picture?(kind: string, value: string, className: string): SVGSVGElement | null;
  icon?(kind: string): SVGSVGElement | null;
}

export type Slot = 'head' | 'top' | 'bottom' | 'feet';

export interface Pieces {
  readonly head: string;
  readonly top: string;
  readonly bottom: string | null;
  readonly feet: string;
}

export interface Garment {
  readonly id: string;
  readonly wearer: string;
  readonly slot: Slot;
  readonly name: string;
  readonly onePiece: boolean;
}

export interface Wardrobe {
  readonly wearers: ReadonlyArray<string>;
  readonly sets: ReadonlyArray<string>;
  readonly slots: ReadonlyArray<Slot>;
  wearerOf(value: string | null | undefined): string;
  rackOf(wearer: string, slot: Slot): ReadonlyArray<Garment>;
  worn(id: string, wearer: string): Garment | undefined;
  setPieces(set: string, wearer: string): Pieces;
  setOf(pieces: Pieces, wearer: string): string | null;
  wear(pieces: Pieces, id: string, wearer: string, spareBottom: string | null): Pieces;
  piecesOf(value: string, wearer: string): Pieces | null;
  valueOf(pieces: Pieces, wearer: string): string;
  handedOn(pieces: Pieces, from: string, to: string): Pieces;
  garmentArt(item: Garment, className: string): SVGSVGElement;
  garmentSticker(item: Garment): SVGSVGElement;
  garmentTextured?(item: Garment, size: number, className: string): Promise<HTMLCanvasElement | null>;
}

export interface Preset {
  readonly kinds: ReadonlyArray<ExtensionKind>;
  readonly prompt?: string;
  readonly corpus?: ReadonlyArray<string>;
  readonly art?: ArtProvider;
  readonly wardrobe?: Wardrobe;
}
