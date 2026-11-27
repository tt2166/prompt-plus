import type { Node as ProseNode, NodeType } from '@milkdown/kit/prose/model';
import { Plugin, PluginKey, TextSelection, type EditorState, type Transaction } from '@milkdown/kit/prose/state';
import { Decoration, DecorationSet, type EditorView } from '@milkdown/kit/prose/view';

import { badgeSticker } from './art.js';
import type { Catalog } from './catalog.js';
import { BADGE_BOUNDARY, quickChoices, type ExtensionSuggestion, type Matcher, type Suggestion, type WordEngine } from './search.js';
import { el, on } from './dom.js';
import type { PopoverLayer } from './popover-layer.js';
import { sentenceCase } from './text.js';

interface PredictState {
  readonly items: ReadonlyArray<Suggestion>;
  readonly index: number;
  readonly cursor: number;
  readonly dismissed: boolean;
}

type PredictMeta = { readonly type: 'dismiss' } | { readonly type: 'move'; readonly index: number };

const LOOK_BEHIND = 60;
const IDLE: PredictState = { items: [], index: 0, cursor: 0, dismissed: false };
const key = new PluginKey<PredictState>('ppPredict');

function segmentAt(state: EditorState): { readonly segment: string; readonly paragraphStart: boolean; readonly cursor: number } | null {
  const { selection } = state;
  if (!(selection instanceof TextSelection) || !selection.empty) return null;
  const { $from } = selection;
  const parent = $from.parent;
  if (!parent.isTextblock || parent.type.spec.code) return null;
  const offset = $from.parentOffset;
  const next = parent.textBetween(offset, Math.min(parent.content.size, offset + 1), undefined, BADGE_BOUNDARY);
  if (next && !/[\s.,;:!?)]/.test(next)) return null;
  const before = parent.textBetween(Math.max(0, offset - LOOK_BEHIND), offset, undefined, BADGE_BOUNDARY);
  const segment = before.slice(before.lastIndexOf(BADGE_BOUNDARY) + 1);
  return { segment, paragraphStart: segment.length === offset, cursor: selection.from };
}

export interface Grammar {
  readonly catalog: Catalog;
  readonly matcher: Matcher;
}

export function takenKinds(doc: ProseNode, single: ReadonlySet<string>): ReadonlySet<string> {
  const taken = new Set<string>();
  doc.descendants((node) => {
    const kind = node.attrs['kind'];
    if (typeof kind === 'string' && single.has(kind)) taken.add(kind);
    return taken.size < single.size;
  });
  return taken;
}

function read(state: EditorState, words: WordEngine | null, grammar: Grammar): PredictState {
  const { selection } = state;
  if (!(selection instanceof TextSelection) || !selection.empty) return IDLE;
  const { $from } = selection;
  const parent = $from.parent;
  if (!parent.isTextblock || parent.type.spec.code) return IDLE;
  const offset = $from.parentOffset;
  const next = parent.textBetween(offset, Math.min(parent.content.size, offset + 1), undefined, BADGE_BOUNDARY);
  if (next && !/[\s.,;:!?)]/.test(next)) return IDLE;
  const before = parent.textBetween(Math.max(0, offset - LOOK_BEHIND), offset, undefined, BADGE_BOUNDARY);
  const segment = before.slice(before.lastIndexOf(BADGE_BOUNDARY) + 1);
  const taken = takenKinds(state.doc, grammar.catalog.single);
  const items = grammar.matcher.suggest(segment, words, segment.length === offset).filter((item) => item.type !== 'extension' || !taken.has(item.kind.id));
  return items.length === 0 ? IDLE : { items, index: 0, cursor: selection.from, dismissed: false };
}

const isActive = (state: PredictState): boolean => state.items.length > 0 && !state.dismissed;

function convertTail(transaction: Transaction, extensionType: NodeType | null, grammar: Grammar): Transaction {
  const { $from } = transaction.selection;
  if (!extensionType || !$from.parent.isTextblock) return transaction;
  const offset = $from.parentOffset;
  const before = $from.parent.textBetween(Math.max(0, offset - LOOK_BEHIND), offset, undefined, BADGE_BOUNDARY);
  const match = grammar.matcher.pattern.exec(before);
  const found = match ? grammar.matcher.phraseFor(match[2] ?? '') : undefined;
  if (!match || !found || takenKinds(transaction.doc, grammar.catalog.single).has(found.kind.id)) return transaction;
  const end = transaction.selection.from - (match[3] ?? '').length;
  const start = end - (match[2] ?? '').length;
  return transaction.replaceWith(start, end, extensionType.create({ kind: found.kind.id, value: found.option.value }));
}

function accept(view: EditorView, suggestion: Suggestion, cursor: number, extensionType: NodeType | null, grammar: Grammar, wholePhrase = true, focus = true): void {
  const { state } = view;
  if (suggestion.type === 'word' || suggestion.type === 'fix') {
    const after = suggestion.type === 'word' && wholePhrase && suggestion.after ? ` ${suggestion.after}` : '';
    view.dispatch(convertTail(state.tr.insertText(`${suggestion.text}${after} `, cursor - suggestion.matched, cursor), extensionType, grammar));
    if (focus) view.focus();
    return;
  }
  if (!extensionType) return;
  const node = extensionType.create({ kind: suggestion.kind.id, value: suggestion.option.value });
  const transaction = state.tr.replaceWith(cursor - suggestion.matched, cursor, node);
  const after = transaction.selection.from;
  const following = transaction.doc.textBetween(after, Math.min(transaction.doc.content.size, after + 1), undefined, BADGE_BOUNDARY);
  if (!following || !/[\s.,;:!?)]/.test(following)) transaction.insertText(' ');
  view.dispatch(transaction);
  if (focus) view.focus();
}

export function acceptSuggestion(view: EditorView, extensionType: NodeType | null, grammar: Grammar): boolean {
  const current = key.getState(view.state);
  const top = current && isActive(current) ? current.items[current.index] : undefined;
  if (!current || !top) return false;
  accept(view, top, current.cursor, extensionType, grammar, true, false);
  return true;
}

function ghost(suggestion: Suggestion): HTMLElement {
  const node = el('span', 'pp-ghost', { contenteditable: 'false', 'aria-hidden': 'true', 'data-type': suggestion.type }, [
    el('span', 'pp-ghost__text', undefined, [suggestion.type === 'fix' ? suggestion.text : `${suggestion.completion}${suggestion.type === 'word' && suggestion.after ? ` ${suggestion.after}` : ''}`]),
    el('kbd', 'pp-ghost__key', undefined, ['tab']),
  ]);
  return node;
}

function marked(label: string, length: number): ReadonlyArray<Node | string> {
  return [el('mark', 'pp-suggest__match', undefined, [label.slice(0, length)]), label.slice(length)];
}

function row(suggestion: ExtensionSuggestion, index: number, catalog: Catalog): HTMLElement {
  const title = sentenceCase(suggestion.option.label);
  const startsWithTyped = suggestion.completion.length > 0 && suggestion.option.label.toLowerCase().endsWith(suggestion.completion.toLowerCase());
  const label = startsWithTyped ? marked(title, suggestion.matched) : [title];
  return el('div', 'pp-suggest__row', { role: 'option', 'aria-selected': 'false', 'data-index': index, 'data-kind': suggestion.kind.id }, [
    el('span', 'pp-suggest__sticker', undefined, [badgeSticker(catalog, suggestion.kind.id, suggestion.option.value, null)]),
    el('span', 'pp-suggest__text', undefined, [el('span', 'pp-suggest__label', undefined, [...label]), el('span', 'pp-suggest__note', undefined, [suggestion.option.note])]),
    el('span', 'pp-suggest__kind', undefined, [suggestion.kind.title]),
  ]);
}

export function predictPlugin(grammar: Grammar, layer: PopoverLayer, extensionType: () => NodeType | null, words: WordEngine | null, strip: HTMLElement | null): Plugin<PredictState> {
  return new Plugin<PredictState>({
    key,
    state: {
      init: (_config, state) => read(state, words, grammar),
      apply(transaction, previous, _old, state) {
        const meta = transaction.getMeta(key) as PredictMeta | undefined;
        if (meta?.type === 'dismiss') return { ...previous, dismissed: true };
        if (meta?.type === 'move') return { ...previous, index: meta.index };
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
        const decorations = [Decoration.widget(current.cursor, () => ghost(top), { side: 1, key: `${top.type}:${top.type === 'extension' ? top.option.value : top.text}:${top.completion}`, ignoreSelection: true })];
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
        if (!current || !isActive(current) || event.metaKey || event.ctrlKey || event.altKey) return false;
        const top = current.items[current.index];
        if (!top) return false;
        const count = current.items.length;
        if (event.key === 'Tab' || (event.key === 'Enter' && top.type === 'extension')) {
          accept(view, top, current.cursor, extensionType(), grammar);
          return true;
        }
        if (event.key === 'ArrowRight' && (top.completion.length > 0 || top.type === 'fix')) {
          accept(view, top, current.cursor, extensionType(), grammar, false);
          return true;
        }
        if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && top.type === 'extension' && count > 1) {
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
      const place = (): void => {
        const current = key.getState(latest.state);
        const top = current?.items[current.index];
        if (!current || !top || list.hidden) return;
        const anchor = latest.coordsAtPos(current.cursor - top.matched);
        const width = list.offsetWidth;
        list.style.left = `${Math.max(8, Math.min(anchor.left - 8, window.innerWidth - width - 8))}px`;
        list.style.top = `${anchor.bottom + 10}px`;
      };
      const stopScroll = on(window, 'scroll', (event) => {
        if (!(event.target instanceof Node && list.contains(event.target))) place();
      }, true);
      const render = (view: EditorView): void => {
        latest = view;
        const current = key.getState(view.state);
        const extensions = current && isActive(current) ? current.items.filter((item): item is ExtensionSuggestion => item.type === 'extension') : [];
        if (!current || extensions.length === 0) {
          list.hidden = true;
          shown = [];
          return;
        }
        if (shown !== current.items) {
          shown = current.items;
          list.replaceChildren(
            ...extensions.map((suggestion, index) => {
              const item = row(suggestion, index, grammar.catalog);
              item.addEventListener('mousedown', (event) => {
                event.preventDefault();
                const state = key.getState(view.state);
                if (state) accept(view, suggestion, state.cursor, extensionType(), grammar);
              });
              item.addEventListener('mouseenter', () => {
                const state = key.getState(latest.state);
                if (state && state.index !== index) latest.dispatch(latest.state.tr.setMeta(key, { type: 'move', index }));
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
      let stripKey = '';
      const renderStrip = (view: EditorView): void => {
        if (!strip) return;
        const at = view.hasFocus() || document.activeElement === strip || strip.contains(document.activeElement) ? segmentAt(view.state) : null;
        const choices = at ? quickChoices(at.segment, words, at.paragraphStart) : { matched: 0, words: [] };
        const nextKey = `${at?.cursor ?? -1}:${choices.matched}:${choices.words.join('|')}`;
        if (nextKey === stripKey) return;
        stripKey = nextKey;
        strip.dataset.state = choices.words.length > 0 ? 'on' : 'off';
        strip.replaceChildren(
          ...choices.words.map((word) => {
            const chip = el('button', 'pp-quick__word', { type: 'button', tabindex: '-1' }, [word]);
            chip.addEventListener('mousedown', (event) => {
              event.preventDefault();
              const state = view.state;
              const now = segmentAt(state);
              if (!now) return;
              view.dispatch(convertTail(state.tr.insertText(`${word} `, now.cursor - choices.matched, now.cursor), extensionType(), grammar));
              view.focus();
            });
            return chip;
          }),
        );
      };
      const stopFocus = on(editorView.dom, 'focusin', () => renderStrip(latest));
      const stopBlur = on(editorView.dom, 'focusout', () => window.setTimeout(() => renderStrip(latest), 0));
      render(editorView);
      renderStrip(editorView);
      return {
        update: (view: EditorView) => {
          render(view);
          renderStrip(view);
        },
        destroy() {
          stopFocus();
          stopBlur();
          stopScroll();
          list.remove();
        },
      };
    },
  });
}
