import type { Node as ProseNode, NodeType } from '@milkdown/kit/prose/model';
import { closeHistory, undo } from '@milkdown/kit/prose/history';
import { Plugin, PluginKey, TextSelection, type EditorState } from '@milkdown/kit/prose/state';
import { Decoration, DecorationSet, type EditorView } from '@milkdown/kit/prose/view';

import { badgeSticker, kindIcon } from './art.js';
import type { Catalog } from './catalog.js';
import { el, on } from './dom.js';
import { clamp } from './maths.js';
import { BADGE_BOUNDARY, insideCode, isSentenceStart, WORD_END, type ExtensionSuggestion, type Matcher, type Suggestion, type WordEngine } from './search.js';
import type { PopoverLayer } from './popover-layer.js';
import { sentenceCase } from './text.js';

interface PredictState {
  readonly items: ReadonlyArray<Suggestion>;
  readonly index: number;
  readonly cursor: number;
  readonly dismissed: boolean;
  readonly chosen: boolean;
  readonly justTaken: boolean;
}

type PredictMeta = { readonly type: 'dismiss' } | { readonly type: 'move'; readonly index: number } | { readonly type: 'taken'; readonly casing?: boolean };

const LOOK_BEHIND = 60;
const LIST_GAP = 10;
const LIST_GUTTER = 8;
const IDLE: PredictState = { items: [], index: 0, cursor: 0, dismissed: false, chosen: false, justTaken: false };
const key = new PluginKey<PredictState>('ppPredict');

export const charBefore = (node: ProseNode, at: number): string => node.textBetween(Math.max(0, at - 1), at, undefined, BADGE_BOUNDARY);
export const charAfter = (node: ProseNode, at: number): string => node.textBetween(at, Math.min(node.content.size, at + 1), undefined, BADGE_BOUNDARY);

function segmentAt(state: EditorState): { readonly segment: string; readonly paragraphStart: boolean; readonly cursor: number } | null {
  const { selection } = state;
  if (!(selection instanceof TextSelection) || !selection.empty) return null;
  const { $from } = selection;
  const parent = $from.parent;
  if (!parent.isTextblock || parent.type.spec.code) return null;
  const offset = $from.parentOffset;
  const next = charAfter(parent, offset);
  if (next && !WORD_END.test(next)) return null;
  const before = parent.textBetween(Math.max(0, offset - LOOK_BEHIND), offset, undefined, BADGE_BOUNDARY);
  const segment = before.slice(before.lastIndexOf(BADGE_BOUNDARY) + 1);
  return { segment, paragraphStart: segment.length === offset, cursor: selection.from };
}

export interface Grammar {
  readonly catalog: Catalog;
  readonly matcher: Matcher;
}

export type ChooseKind = (kind: string, from: number, to: number) => void;

function valueOfKind(doc: ProseNode, kind: string): string | null {
  let found: string | null = null;
  doc.descendants((node) => {
    if (found !== null) return false;
    if (node.attrs['kind'] === kind && typeof node.attrs['value'] === 'string' && node.attrs['value'] !== '') found = node.attrs['value'];
    return found === null;
  });
  return found;
}

function fits(doc: ProseNode, suggestion: Suggestion, taken: ReadonlySet<string>): boolean {
  if (suggestion.type !== 'extension') return true;
  if (suggestion.option !== null) return !taken.has(suggestion.kind.id);
  const needs = suggestion.kind.onlyWith;
  if (!needs) return true;
  const current = valueOfKind(doc, needs.kind);
  return current === null || current === needs.value;
}

function takenKinds(doc: ProseNode, single: ReadonlySet<string>): ReadonlySet<string> {
  const taken = new Set<string>();
  doc.descendants((node) => {
    const kind = node.attrs['kind'];
    if (typeof kind === 'string' && single.has(kind)) taken.add(kind);
    return taken.size < single.size;
  });
  return taken;
}

function read(state: EditorState, words: WordEngine, grammar: Grammar): PredictState {
  const at = segmentAt(state);
  if (!at) return IDLE;
  const taken = takenKinds(state.doc, grammar.catalog.single);
  const items = grammar.matcher.suggest(at.segment, words, at.paragraphStart).filter((item) => fits(state.doc, item, taken));
  return items.length === 0 ? IDLE : { ...IDLE, items, cursor: at.cursor };
}

interface Casing {
  readonly from: number;
  readonly to: number;
  readonly text: string;
}

const LAST_WORD = /[A-Za-z][A-Za-z']*$/;
const LONE_I = /^i(?:'[a-z]+)?$/;

function casingBefore(state: EditorState, at: number): Casing | null {
  const $at = state.doc.resolve(at);
  const parent = $at.parent;
  if (!parent.isTextblock || parent.type.spec.code || $at.marks().some((mark) => mark.type.spec.code)) return null;
  const offset = $at.parentOffset;
  const before = parent.textBetween(Math.max(0, offset - LOOK_BEHIND), offset, undefined, BADGE_BOUNDARY);
  const word = LAST_WORD.exec(before)?.[0];
  if (!word || word !== word.toLowerCase() || insideCode(before)) return null;
  const start = at - word.length;
  if (LONE_I.test(word)) return { from: start, to: start + 1, text: 'I' };
  const segment = before.slice(before.lastIndexOf(BADGE_BOUNDARY) + 1);
  const lead = segment.slice(0, segment.length - word.length);
  return isSentenceStart(lead, segment.length === offset) ? { from: start, to: start + 1, text: word.charAt(0).toUpperCase() } : null;
}

const isActive = (state: PredictState): boolean => state.items.length > 0 && !state.dismissed;

function accept(view: EditorView, suggestion: Suggestion, cursor: number, extensionType: NodeType, chooseKind: ChooseKind, wholePhrase = true, focus = true): void {
  const { state } = view;
  if (suggestion.type === 'word' || suggestion.type === 'fix') {
    const after = suggestion.type === 'word' && wholePhrase && suggestion.after ? ` ${suggestion.after}` : '';
    view.dispatch(state.tr.insertText(`${suggestion.text}${after} `, cursor - suggestion.matched, cursor));
    if (focus) view.focus();
    return;
  }
  if (suggestion.option === null) {
    chooseKind(suggestion.kind.id, cursor - suggestion.matched, cursor);
    return;
  }
  const node = extensionType.create({ kind: suggestion.kind.id, value: suggestion.option.value });
  const transaction = state.tr.replaceWith(cursor - suggestion.matched, cursor, node);
  const after = transaction.selection.from;
  const following = charAfter(transaction.doc, after);
  if (!following || !WORD_END.test(following)) transaction.insertText(' ');
  view.dispatch(closeHistory(transaction).setMeta(key, { type: 'taken' }));
  if (focus) view.focus();
}

export function acceptSuggestion(view: EditorView, extensionType: NodeType, chooseKind: ChooseKind): boolean {
  const current = key.getState(view.state);
  const top = current && isActive(current) ? current.items[current.index] : undefined;
  if (!current || !top) return false;
  accept(view, top, current.cursor, extensionType, chooseKind, true, false);
  return true;
}

function ghost(suggestion: Suggestion): HTMLElement {
  return el('span', 'pp-ghost', { contenteditable: 'false', 'aria-hidden': 'true', 'data-type': suggestion.type }, [
    el('span', 'pp-ghost__text', undefined, [suggestion.type === 'fix' ? suggestion.text : `${suggestion.completion}${suggestion.type === 'word' && suggestion.after ? ` ${suggestion.after}` : ''}`]),
    el('kbd', 'pp-ghost__key', undefined, ['tab']),
  ]);
}

function marked(label: string, length: number): ReadonlyArray<Node | string> {
  return [el('mark', 'pp-suggest__match', undefined, [label.slice(0, length)]), label.slice(length)];
}

function row(suggestion: ExtensionSuggestion, index: number, catalog: Catalog): HTMLElement {
  const { kind, option } = suggestion;
  const name = option ? option.label : kind.title;
  const title = sentenceCase(name);
  const startsWithTyped = suggestion.completion.length > 0 && name.toLowerCase().endsWith(suggestion.completion.toLowerCase());
  const label = startsWithTyped && name.length >= suggestion.matched ? marked(title, name.length - suggestion.completion.length) : [title];
  return el('div', 'pp-suggest__row', { role: 'option', 'aria-selected': 'false', 'data-index': index, 'data-kind': kind.id, ...(option ? {} : { 'data-choose': 'true' }) }, [
    el('span', 'pp-suggest__sticker', undefined, [option ? badgeSticker(catalog, kind.id, option.value, null) : kindIcon(catalog, kind.id)]),
    el('span', 'pp-suggest__text', undefined, [el('span', 'pp-suggest__label', undefined, [...label]), el('span', 'pp-suggest__note', undefined, [option ? option.note : kind.hint])]),
    el('span', 'pp-suggest__kind', undefined, [option ? kind.title : 'Choose']),
  ]);
}

export function predictPlugin(grammar: Grammar, layer: PopoverLayer, extensionType: NodeType, words: WordEngine, chooseKind: ChooseKind): Plugin<PredictState> {
  let lastCasing: number | null = null;
  let declinedCasing: number | null = null;
  return new Plugin<PredictState>({
    key,
    state: {
      init: (_config, state) => {
        lastCasing = null;
        declinedCasing = null;
        return read(state, words, grammar);
      },
      apply(transaction, previous, _old, state) {
        const meta = transaction.getMeta(key) as PredictMeta | undefined;
        if (meta?.type === 'dismiss') return { ...previous, dismissed: true };
        if (meta?.type === 'move') return { ...previous, index: meta.index, chosen: true };
        if (meta?.type === 'taken') {
          if (!meta.casing) lastCasing = null;
          return { ...read(state, words, grammar), justTaken: true };
        }
        if (!transaction.docChanged && !transaction.selectionSet) return previous;
        const next = read(state, words, grammar);
        return previous.dismissed && !transaction.docChanged ? { ...next, dismissed: true } : next;
      },
    },
    props: {
      decorations(state) {
        const current = key.getState(state);
        if (!current || !isActive(current)) return null;
        const top = current.items[current.index];
        if (!top) return null;
        const decorations = [Decoration.widget(current.cursor, () => ghost(top), { side: 1, key: `${top.type}:${top.type === 'extension' ? `${top.kind.id}/${top.option?.value ?? ''}` : top.text}:${top.completion}`, ignoreSelection: true })];
        if (top.type === 'extension') decorations.push(Decoration.inline(current.cursor - top.matched, current.cursor, { class: 'pp-pending' }));
        if (top.type === 'word' && top.matched > 0) {
          const start = current.cursor - top.matched;
          if (state.doc.textBetween(start, start + 1) !== top.text.charAt(0)) decorations.push(Decoration.inline(start, start + 1, { class: 'pp-capital' }));
        }
        if (top.type === 'fix') decorations.push(Decoration.inline(current.cursor - top.matched, current.cursor, { class: 'pp-typo' }));
        return DecorationSet.create(state.doc, decorations);
      },
      handleKeyDown(view, event) {
        const current = key.getState(view.state);
        if (current?.justTaken && event.key === 'Backspace' && !event.metaKey && !event.ctrlKey && !event.altKey) {
          declinedCasing = lastCasing;
          lastCasing = null;
          return undo(view.state, view.dispatch);
        }
        if (!current || !isActive(current) || event.metaKey || event.ctrlKey || event.altKey) return false;
        const top = current.items[current.index];
        if (!top) return false;
        const count = current.items.length;
        if ((event.key === 'Tab' && !event.shiftKey) || (event.key === 'Enter' && top.type === 'extension' && current.chosen)) {
          accept(view, top, current.cursor, extensionType, chooseKind);
          return true;
        }
        if (event.key === 'ArrowRight' && top.type !== 'extension' && (top.completion.length > 0 || top.type === 'fix')) {
          accept(view, top, current.cursor, extensionType, chooseKind, false);
          return true;
        }
        if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && current.items.some((item) => item.type === 'extension') && count > 1) {
          const step = event.key === 'ArrowDown' ? 1 : -1;
          view.dispatch(view.state.tr.setMeta(key, { type: 'move', index: (current.index + step + count) % count }));
          return true;
        }
        if (event.key === 'Escape') {
          view.dispatch(view.state.tr.setMeta(key, { type: 'dismiss' }));
          return true;
        }
        return false;
      },
      handleTextInput(view, from, to, text) {
        if (from !== to || text.length !== 1 || !WORD_END.test(text)) return false;
        const casing = casingBefore(view.state, from);
        if (!casing || casing.from === declinedCasing) return false;
        declinedCasing = null;
        const transaction = view.state.tr.insertText(text, from, to).insertText(casing.text, casing.from, casing.to);
        view.dispatch(closeHistory(transaction).setMeta(key, { type: 'taken', casing: true }));
        lastCasing = casing.from;
        return true;
      },
      handleDOMEvents: {
        blur(view, event) {
          if (event.relatedTarget instanceof Node && layer.el.contains(event.relatedTarget)) return false;
          const current = key.getState(view.state);
          if (current && isActive(current)) view.dispatch(view.state.tr.setMeta(key, { type: 'dismiss' }));
          return false;
        },
      },
    },
    view(editorView) {
      const list = el('div', 'pp-suggest', { role: 'listbox', 'aria-label': 'Suggested extensions', hidden: '' });
      layer.el.append(list);
      let shown: ReadonlyArray<Suggestion> = [];
      let latest = editorView;
      let pointerAt = '';
      const pointerMoved = (event: PointerEvent): boolean => {
        const at = `${event.screenX},${event.screenY}`;
        const moved = pointerAt !== '' && at !== pointerAt;
        pointerAt = at;
        return moved;
      };
      const place = (): void => {
        const current = key.getState(latest.state);
        const top = current?.items[current.index];
        if (!current || !top || list.hidden) return;
        const anchor = latest.coordsAtPos(current.cursor - top.matched);
        const width = list.offsetWidth;
        const height = list.offsetHeight;
        const below = anchor.bottom + LIST_GAP;
        const above = anchor.top - LIST_GAP - height;
        list.style.left = `${clamp(anchor.left - LIST_GUTTER, LIST_GUTTER, window.innerWidth - width - LIST_GUTTER)}px`;
        list.style.top = `${below + height > window.innerHeight - LIST_GUTTER && above >= LIST_GUTTER ? above : below}px`;
      };
      const stopScroll = on(window, 'scroll', (event) => {
        if (!(event.target instanceof Node && list.contains(event.target))) place();
      }, true);
      const render = (view: EditorView): void => {
        latest = view;
        const current = key.getState(view.state);
        const extensions = current && isActive(current) ? current.items.flatMap((item, index) => (item.type === 'extension' ? [{ item, index }] : [])) : [];
        if (!current || extensions.length === 0) {
          list.hidden = true;
          shown = [];
          return;
        }
        if (shown !== current.items) {
          shown = current.items;
          list.replaceChildren(
            ...extensions.map(({ item: suggestion, index }) => {
              const item = row(suggestion, index, grammar.catalog);
              item.addEventListener('mousedown', (event) => {
                event.preventDefault();
                const state = key.getState(view.state);
                if (state) accept(view, suggestion, state.cursor, extensionType, chooseKind);
              });
              item.addEventListener('pointermove', (event) => {
                if (!pointerMoved(event)) return;
                const state = key.getState(latest.state);
                if (state && (state.index !== index || !state.chosen)) latest.dispatch(latest.state.tr.setMeta(key, { type: 'move', index }));
              });
              return item;
            }),
          );
        }
        for (const item of list.querySelectorAll<HTMLElement>('[role="option"]')) item.setAttribute('aria-selected', String(Number(item.dataset.index) === current.index));
        list.hidden = false;
        list.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
        place();
      };
      render(editorView);
      return {
        update: render,
        destroy() {
          stopScroll();
          list.remove();
        },
      };
    },
  });
}
