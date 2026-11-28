import { Editor, defaultValueCtx, editorViewCtx, editorViewOptionsCtx, remarkStringifyOptionsCtx, rootCtx } from '@milkdown/kit/core';
import { history } from '@milkdown/kit/plugin/history';
import { listener, listenerCtx } from '@milkdown/kit/plugin/listener';
import { commonmark, imageSchema } from '@milkdown/kit/preset/commonmark';
import { InputRule, undoInputRule } from '@milkdown/kit/prose/inputrules';
import { keymap } from '@milkdown/kit/prose/keymap';
import type { Node as ProseNode } from '@milkdown/kit/prose/model';
import { NodeSelection, Plugin, Selection, TextSelection, type EditorState, type Transaction } from '@milkdown/kit/prose/state';
import { Decoration, DecorationSet } from '@milkdown/kit/prose/view';
import type { EditorView } from '@milkdown/kit/prose/view';
import { $inputRule, $node, $prose, $remark, $view, getMarkdown, replaceAll } from '@milkdown/kit/utils';
import directive from 'remark-directive';

import { CONTROLS } from '../controls/index.js';
import { badgeSticker } from './art.js';
import { badgeParts, showSticker } from './badge.js';
import type { Catalog } from './catalog.js';
import { Completer } from './complete.js';
import { el, on } from './dom.js';
import type { PopoverLayer } from './popover-layer.js';
import { acceptSuggestion, charAfter, charBefore, predictPlugin, takenKinds, type Grammar } from './predict.js';
import { BADGE_BOUNDARY, WORD_END } from './search.js';
import { startsSentence } from './text.js';

export interface Automation {
  load(markdown: string): void;
  type(text: string): void;
  accept(): boolean;
  open(kind: string, nth?: number): HTMLElement | null;
  badge(kind: string, nth?: number): HTMLElement | null;
}

export interface PromptEngine {
  readonly automation: Automation;
  markdown(): string;
  setMarkdown(markdown: string): void;
  focus(): void;
  add(kind: string): void;
  destroy(): void;
}

export interface EngineOptions {
  readonly host: HTMLElement;
  readonly layer: PopoverLayer;
  readonly grammar: Grammar;
  readonly corpus: ReadonlyArray<string>;
  readonly markdown: string;
  readonly label: string;
  readonly onChange: (markdown: string) => void;
}

interface MarkdownNode {
  type: string;
  name?: string;
  attributes?: Record<string, string | null | undefined> | null;
  value?: string;
  children?: MarkdownNode[];
}

const NODE_NAME = 'promptExtension';
const REFRESH = 'pp:refresh';

const isExtension = (node: ProseNode): boolean => node.type.name === NODE_NAME;

function findExtension(doc: ProseNode, matches: (node: ProseNode, pos: number) => boolean, nth = 0): number | null {
  let found: number | null = null;
  let seen = 0;
  doc.descendants((node, pos) => {
    if (found !== null) return false;
    if (isExtension(node) && matches(node, pos)) {
      if (seen === nth) found = pos;
      seen += 1;
    }
    return found === null;
  });
  return found;
}

const LONGEST_LABEL = 200;
const DEEPEST_NESTING = 12;
const NESTING_BLOCKS: ReadonlySet<string> = new Set(['blockquote', 'list']);
const DIRECTIVE_IN_TEXT = new RegExp(`:[a-z]+\\[([^\\]\\n]{0,${LONGEST_LABEL}})\\](\\{[^}\\n]{0,${LONGEST_LABEL}}\\})?`, 'g');

const MARKER_RUN = new RegExp(`^[ \\t]*(?:(?:>|[-*+](?=[ \\t])|\\d{1,9}[.)](?=[ \\t]))[ \\t]*){${DEEPEST_NESTING + 1},}`, 'gm');

const withoutMarkerRuns = (markdown: string): string => markdown.replace(MARKER_RUN, '');
const endsInSpaceWithNoMarks = (text: string): boolean => /\s$/.test(text) && !/[*_\\]/.test(text);

const plainText = (markdown: string): string => markdown.replace(DIRECTIVE_IN_TEXT, '$1').replace(/[#*_>`\\]/g, ' ');

function textOf(node: MarkdownNode): string {
  let text = '';
  const pending: MarkdownNode[] = [node];
  while (pending.length > 0) {
    const next = pending.pop();
    if (!next) break;
    if (typeof next.value === 'string') text += next.value;
    else for (const child of [...(next.children ?? [])].reverse()) pending.push(child);
  }
  return text;
}

function flattenDeepNesting(tree: MarkdownNode): void {
  const pending: Array<{ readonly node: MarkdownNode; readonly depth: number }> = [{ node: tree, depth: 0 }];
  while (pending.length > 0) {
    const next = pending.pop();
    if (!next) break;
    for (const child of next.node.children ?? []) {
      const depth = NESTING_BLOCKS.has(child.type) ? next.depth + 1 : next.depth;
      if (depth > DEEPEST_NESTING) {
        const value = textOf(child);
        child.type = 'paragraph';
        child.children = [{ type: 'text', value }];
      } else pending.push({ node: child, depth });
    }
  }
}

function knownOwner(catalog: Catalog, follows: string | undefined, owner: string): string {
  if (!follows || owner === '') return '';
  return (catalog.optionOf(follows, owner) ?? catalog.optionByLabel(follows, owner))?.value ?? '';
}

function keepUnknownDirectivesAsText(node: MarkdownNode, catalog: Catalog): void {
  for (const child of node.children ?? []) keepUnknownDirectivesAsText(child, catalog);
  const isDirective = node.type === 'textDirective' || node.type === 'leafDirective' || node.type === 'containerDirective';
  if (!isDirective || (node.type === 'textDirective' && catalog.isKind(node.name ?? ''))) return;
  const label = textOf(node);
  const source = `:${node.name ?? ''}${label ? `[${label}]` : ''}`;
  if (node.type === 'textDirective') {
    node.type = 'text';
    node.value = source;
    delete node.children;
    return;
  }
  const colons = node.type === 'leafDirective' ? ':' : '::';
  node.type = 'paragraph';
  node.children = [{ type: 'text', value: `${colons}${source}` }];
}

const directiveSyntax = $remark('ppDirective', () => directive);

function plainUnknownDirectives(catalog: Catalog) {
  return $remark('ppPlainDirectives', () => () => (tree: MarkdownNode) => {
    flattenDeepNesting(tree);
    keepUnknownDirectivesAsText(tree, catalog);
  });
}

const imageAsText = imageSchema.extendSchema((before) => (ctx) => ({
  ...before(ctx),
  toDOM: (node) => ['span', { class: 'pp-image' }, `![${String(node.attrs.alt)}](${String(node.attrs.src)})`],
}));

function extensionNodeFor(catalog: Catalog) {
  return $node(NODE_NAME, () => ({
    group: 'inline',
    inline: true,
    atom: true,
    selectable: true,
    marks: '',
    attrs: { kind: { default: '' }, value: { default: '' }, owner: { default: '' } },
    parseDOM: [
      {
        tag: 'span[data-pp-kind]',
        getAttrs: (dom) => {
          const kind = dom instanceof HTMLElement ? (dom.dataset.ppKind ?? '') : '';
          if (!(dom instanceof HTMLElement) || !catalog.isKind(kind)) return false;
          return { kind, value: dom.dataset.ppValue ?? '', owner: knownOwner(catalog, catalog.kindOf(kind)?.follows, dom.dataset.ppOwner ?? '') };
        },
      },
    ],
    toDOM: (node) => ['span', { 'data-pp-kind': String(node.attrs.kind), 'data-pp-value': String(node.attrs.value), 'data-pp-owner': String(node.attrs.owner) }, catalog.labelOf(String(node.attrs.kind), String(node.attrs.value))],
    parseMarkdown: {
      match: (node) => node.type === 'textDirective' && typeof node.name === 'string' && catalog.isKind(node.name),
      runner: (state, node, type) => {
        const kind = String(node.name);
        const label = textOf(node as MarkdownNode);
        const follows = catalog.kindOf(kind)?.follows;
        state.addNode(type, { kind, value: catalog.optionByLabel(kind, label)?.value ?? label, owner: knownOwner(catalog, follows, follows ? String((node as MarkdownNode).attributes?.[follows] ?? '') : '') });
      },
    },
    toMarkdown: {
      match: isExtension,
      runner: (state, node) => {
        const kind = String(node.attrs.kind);
        const value = String(node.attrs.value);
        if (value === '') return;
        const owner = String(node.attrs.owner);
        const follows = catalog.kindOf(kind)?.follows;
        state.addNode('textDirective', [{ type: 'text', value: catalog.labelOf(kind, value) }], undefined, { name: kind, attributes: owner === '' || !follows ? {} : { [follows]: owner } });
      },
    },
  }));
}

type ExtensionNode = ReturnType<typeof extensionNodeFor>;

function ownerBefore(doc: ProseNode, pos: number, ownerKind: string): { readonly at: number; readonly value: string } | undefined {
  let nearest: { readonly at: number; readonly value: string } | undefined;
  doc.descendants((child, at) => {
    if (at >= pos) return false;
    if (isExtension(child) && child.attrs.kind === ownerKind && child.attrs.value !== '') nearest = { at, value: String(child.attrs.value) };
    return true;
  });
  return nearest;
}

function ownerFor(doc: ProseNode, node: ProseNode, pos: number, follows: string | undefined): string | undefined {
  if (!follows) return undefined;
  return String(node.attrs.owner) || ownerBefore(doc, pos, follows)?.value;
}

function openControl(catalog: Catalog, view: EditorView, layer: PopoverLayer, pos: number): void {
  const node = view.state.doc.nodeAt(pos);
  const dom = view.nodeDOM(pos);
  const kind = node ? catalog.kindOf(String(node.attrs.kind)) : undefined;
  if (!node || !kind || !(dom instanceof HTMLElement)) return;
  const here = (): number | null => (dom.isConnected ? findExtension(view.state.doc, (_child, at) => view.nodeDOM(at) === dom) : null);
  const control = CONTROLS[kind.control]({
    catalog,
    kind,
    value: String(node.attrs.value),
    owner: ownerFor(view.state.doc, node, pos, kind.follows),
    setOwner: (owner) => {
      const at = here();
      const extension = at === null ? null : view.state.doc.nodeAt(at);
      if (at !== null && extension) view.dispatch(view.state.tr.setNodeMarkup(at, undefined, { ...extension.attrs, owner }));
    },
    pick: (value, options) => {
      const at = here();
      if (at === null) return;
      const marked = view.state.tr.setNodeMarkup(at, undefined, { ...view.state.doc.nodeAt(at)?.attrs, kind: kind.id, value });
      const end = at + (marked.doc.nodeAt(at)?.nodeSize ?? 1);
      const rest = marked.doc.resolve(end);
      const tail = rest.parent.textBetween(rest.parentOffset, rest.parent.content.size, ' ', ' ');
      const after = tail === ' ' ? end + 1 : end;
      view.dispatch(marked.setSelection(TextSelection.create(marked.doc, after)));
      if (options?.keepOpen) return;
      layer.close();
      if (!layer.quiet) view.focus();
    },
  });
  control.el.addEventListener('keydown', (event) => {
    if (event.key !== 'Backspace' && event.key !== 'Delete') return;
    const target = event.target;
    if (target instanceof HTMLInputElement && target.type !== 'range') return;
    if (target instanceof HTMLTextAreaElement) return;
    const at = here();
    if (at === null) return;
    event.preventDefault();
    removeExtension(view, at);
    layer.close();
    view.focus();
  });
  const focusedBefore = document.activeElement;
  layer.open(dom, control.el, {
    label: kind.title,
    control: kind.control,
    kind: kind.id,
    onClose: () => {
      delete dom.dataset.state;
    },
  });
  dom.dataset.state = 'open';
  control.focus();
  if (!layer.quiet || !(document.activeElement instanceof HTMLElement) || !layer.el.contains(document.activeElement)) return;
  document.activeElement.blur();
  if (focusedBefore instanceof HTMLElement && focusedBefore !== view.dom && focusedBefore.isConnected) focusedBefore.focus({ preventScroll: true });
}

function removeExtension(view: EditorView, pos: number): void {
  const doc = view.state.doc;
  const node = doc.nodeAt(pos);
  if (!node || !isExtension(node)) return;
  let from = pos;
  let to = pos + node.nodeSize;
  const before = charBefore(doc, from);
  const after = charAfter(doc, to);
  if (before === ' ' && (after === ' ' || after === '' || /[.,;:!?]/.test(after))) from -= 1;
  else if (after === ' ' && before === '') to += 1;
  const tr = view.state.tr.delete(from, to);
  view.dispatch(tr.setSelection(TextSelection.create(tr.doc, Math.min(from, tr.doc.content.size))));
}

function badgeView(catalog: Catalog, extensionNode: ExtensionNode, layer: PopoverLayer) {
  return $view(extensionNode, () => (initial, view, getPos) => {
    let node: ProseNode = initial;
    const { sticker, label, more } = badgeParts();
    const dom = el('span', 'pp-badge', { contenteditable: 'false', role: 'button', 'aria-haspopup': 'dialog' }, [sticker, label, more]);
    if (layer.quiet) dom.dataset.arrival = 'quiet';
    dom.addEventListener('animationend', (event) => {
      if (event.target === dom) dom.dataset.arrival = 'done';
    });
    const render = (): void => {
      const kindId = String(node.attrs.kind);
      const kind = catalog.kindOf(kindId);
      dom.dataset.kind = kindId;
      dom.dataset.control = kind?.control ?? 'menu';
      const value = String(node.attrs.value);
      label.textContent = catalog.shownLabel(kindId, value);
      if (value === '') dom.dataset.empty = 'true';
      else delete dom.dataset.empty;
      dom.setAttribute('aria-label', value === '' ? `${kind?.title ?? 'Extension'}: not chosen yet. Press Enter to choose.` : `${kind?.title ?? 'Extension'}: ${label.textContent}. Press Enter to change.`);
      const pos = getPos();
      const owner = pos === undefined ? undefined : ownerFor(view.state.doc, node, pos, kind?.follows);
      const shown = `${kindId}/${value}/${owner ?? ''}`;
      if (kind && sticker.dataset.shown !== shown) {
        sticker.dataset.shown = shown;
        showSticker(sticker, badgeSticker(catalog, kind.id, value, owner ?? null));
      }
    };
    render();
    dom.addEventListener(REFRESH, render);
    dom.addEventListener('mousedown', (event) => {
      event.preventDefault();
      const pos = getPos();
      if (pos === undefined) return;
      const wasOpen = dom.dataset.state === 'open';
      layer.close();
      view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, pos)));
      if (!wasOpen) openControl(catalog, view, layer, pos);
    });
    return {
      dom,
      update(next) {
        if (next.type !== node.type) return false;
        node = next;
        render();
        return true;
      },
      selectNode() {
        dom.dataset.selected = 'true';
      },
      deselectNode() {
        delete dom.dataset.selected;
      },
      stopEvent: () => true,
      ignoreMutation: () => true,
    };
  });
}

function sameExtensionBefore(doc: ProseNode, from: number, kind: string, value: string): number | null {
  const $from = doc.resolve(from);
  const offset = $from.parentOffset;
  const spaces = /\s*$/.exec($from.parent.textBetween(0, offset, undefined, BADGE_BOUNDARY))?.[0].length ?? 0;
  if (spaces === 0) return null;
  const before = doc.resolve(from - spaces).nodeBefore;
  return before && isExtension(before) && before.attrs.kind === kind && before.attrs.value === value ? from - spaces : null;
}

function convertRule(grammar: Grammar, extensionNode: ExtensionNode) {
  return $inputRule(
    (ctx) =>
      new InputRule(grammar.matcher.pattern, (state, match, start, end) => {
        const found = grammar.matcher.phraseFor(match[2] ?? '');
        if (!found || takenKinds(state.doc, grammar.catalog.single).has(found.kind.id)) return null;
        const from = start + (match[1] ?? '').length;
        if (from > end) return null;
        const previous = sameExtensionBefore(state.doc, from, found.kind.id, found.option.value);
        if (previous !== null) return state.tr.delete(previous, end).insertText(match[3] ?? '');
        const node = extensionNode.type(ctx).create({ kind: found.kind.id, value: found.option.value });
        return state.tr.replaceWith(from, end, node).insertText(match[3] ?? '');
      }),
  );
}

function ownerStickers(catalog: Catalog) {
  const followers = catalog.kinds.filter((kind) => kind.follows !== undefined).map((kind) => `.pp-badge[data-kind="${CSS.escape(kind.id)}"]`).join(',');
  return $prose(
    () =>
      new Plugin({
        view: () => ({
          update(view, before) {
            if (followers === '' || view.state.doc.eq(before.doc)) return;
            for (const badge of view.dom.querySelectorAll(followers)) badge.dispatchEvent(new Event(REFRESH));
          },
        }),
      }),
  );
}

const selectedBadges = $prose(
  () =>
    new Plugin({
      props: {
        decorations(state) {
          const { selection } = state;
          if (selection.empty || selection instanceof NodeSelection) return null;
          const marks: Decoration[] = [];
          state.doc.nodesBetween(selection.from, selection.to, (node, pos) => {
            if (!isExtension(node)) return true;
            if (pos >= selection.from && pos + node.nodeSize <= selection.to) marks.push(Decoration.node(pos, pos + node.nodeSize, { 'data-in-selection': 'true' }));
            return false;
          });
          return marks.length > 0 ? DecorationSet.create(state.doc, marks) : null;
        },
      },
    }),
);

const sentenceStarts = $prose(
  () =>
    new Plugin({
      props: {
        decorations(state) {
          const marks: Decoration[] = [];
          state.doc.descendants((block, blockPos) => {
            if (!block.isTextblock) return true;
            let sinceLastLeaf = '';
            block.forEach((child, offset) => {
              if (child.isText) {
                sinceLastLeaf += child.text ?? '';
                return;
              }
              const pos = blockPos + 1 + offset;
              if (isExtension(child) && startsSentence(sinceLastLeaf)) marks.push(Decoration.node(pos, pos + child.nodeSize, { 'data-sentence-start': 'true' }));
              sinceLastLeaf = BADGE_BOUNDARY;
            });
            return false;
          });
          return DecorationSet.create(state.doc, marks);
        },
      },
    }),
);

function withoutRepeats(catalog: Catalog, state: EditorState): Transaction | null {
  const seen = new Set<string>();
  const extras: Array<{ readonly pos: number; readonly size: number; readonly text: string }> = [];
  state.doc.descendants((node, pos) => {
    if (!isExtension(node)) return true;
    const kind = String(node.attrs.kind);
    if (!catalog.single.has(kind)) return false;
    if (seen.has(kind)) extras.push({ pos, size: node.nodeSize, text: catalog.labelOf(kind, String(node.attrs.value)).toLowerCase() });
    seen.add(kind);
    return false;
  });
  if (extras.length === 0) return null;
  const transaction = state.tr;
  for (const extra of extras.reverse()) {
    if (extra.text === '') transaction.delete(extra.pos, extra.pos + extra.size);
    else transaction.replaceWith(extra.pos, extra.pos + extra.size, state.schema.text(extra.text));
  }
  return transaction;
}

function onePerKind(catalog: Catalog) {
  return $prose(
    () =>
      new Plugin({
        appendTransaction: (transactions, _old, state) => (transactions.some((transaction) => transaction.docChanged) ? withoutRepeats(catalog, state) : null),
      }),
  );
}

function extensionKeys(catalog: Catalog, layer: PopoverLayer) {
  return $prose(() =>
    keymap({
      Backspace: undoInputRule,
      Enter: (state, _dispatch, view) => {
        const { selection } = state;
        if (!(selection instanceof NodeSelection) || !isExtension(selection.node) || !view) return false;
        openControl(catalog, view, layer, selection.from);
        return true;
      },
    }),
  );
}

export async function createEngine(options: EngineOptions): Promise<PromptEngine> {
  const { layer, grammar } = options;
  const { catalog } = grammar;
  const completer = new Completer({ labels: catalog.kinds.flatMap((kind) => kind.options.map((option) => option.label)), corpus: options.corpus });
  const extensionNode = extensionNodeFor(catalog);
  const made = Editor.make()
    .config((ctx) => {
      ctx.set(rootCtx, options.host);
      ctx.set(defaultValueCtx, withoutMarkerRuns(options.markdown));
      ctx.update(remarkStringifyOptionsCtx, (previous) => ({
        ...previous,
        handlers: {
          ...previous.handlers,
          text: (node: { readonly value: string }, _parent: unknown, state: { safe(value: string, info: object): string }, info: object) => (endsInSpaceWithNoMarks(node.value) ? node.value : state.safe(node.value, { ...info, encode: [] })),
        },
      }));
      ctx.update(editorViewOptionsCtx, (previous) => ({
        ...previous,
        attributes: { class: 'pp-prose', spellcheck: 'false', autocorrect: 'off', autocomplete: 'off', writingsuggestions: 'false', role: 'textbox', 'aria-multiline': 'true', 'aria-label': options.label },
      }));
      ctx.get(listenerCtx).markdownUpdated((_ctx, markdown) => {
        completer.learn(plainText(markdown));
        options.onChange(markdown);
      });
    })
    .use(commonmark)
    .use(imageAsText)
    .use(history)
    .use(listener)
    .use(directiveSyntax)
    .use(plainUnknownDirectives(catalog))
    .use(extensionNode)
    .use(badgeView(catalog, extensionNode, layer))
    .use(extensionKeys(catalog, layer))
    .use(convertRule(grammar, extensionNode))
    .use(onePerKind(catalog))
    .use(sentenceStarts)
    .use(selectedBadges)
    .use(ownerStickers(catalog))
    .use($prose((ctx) => predictPlugin(grammar, layer, extensionNode.type(ctx), completer, (kind, from, to) => add(kind, { from, to }))))
    .create();
  const editor = await made.catch((error: unknown) => {
    completer.destroy();
    throw error;
  });

  const viewOf = (): EditorView => editor.action((ctx) => ctx.get(editorViewCtx));
  const extensionAt = (kindId: string, nth = 0): number | null => findExtension(viewOf().state.doc, (node) => String(node.attrs.kind) === kindId, nth);
  const dropRepeats = (): void => {
    const view = viewOf();
    const fixed = withoutRepeats(catalog, view.state);
    if (fixed) view.dispatch(fixed.setMeta('addToHistory', false));
  };
  const load = (markdown: string): void => {
    layer.close();
    editor.action(replaceAll(withoutMarkerRuns(markdown), true));
    dropRepeats();
  };
  dropRepeats();

  layer.focusHost = () => viewOf().focus();

  let touched = false;
  const stopMarking = on(viewOf().dom, 'focus', () => {
    touched = true;
  });

  const add = (kindId: string, replacing?: { readonly from: number; readonly to: number }): void =>
    editor.action((ctx) => {
      const view = ctx.get(editorViewCtx);
      const kind = catalog.kindOf(kindId);
      if (!kind) return;
      if (replacing) view.dispatch(view.state.tr.delete(replacing.from, replacing.to));
      const existing = catalog.single.has(kindId) ? extensionAt(kindId) : null;
      if (existing !== null) {
        view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, existing)).scrollIntoView());
        openControl(catalog, view, layer, existing);
        return;
      }
      const { doc, selection } = view.state;
      const end = doc.lastChild?.isTextblock ? doc.content.size - 1 : doc.content.size;
      const wanted = doc.resolve(kind.role === 'intent' ? 1 : replacing ? replacing.from : !touched ? end : selection instanceof NodeSelection ? selection.to : selection.from);
      const at = wanted.parent.type.spec.code ? wanted.after() : wanted.parent.inlineContent ? wanted.pos : Selection.near(wanted, kind.role === 'intent' ? 1 : -1).from;
      const before = charBefore(doc, at);
      const after = charAfter(doc, at);
      const spaceBefore = before !== '' && before !== ' ';
      const spaceAfter = after === '' || !WORD_END.test(after);
      const transaction = view.state.tr;
      if (kind.role === 'intent' && /^[A-Z][a-z]/.test(doc.textBetween(at, Math.min(doc.content.size, at + 2), undefined, BADGE_BOUNDARY))) transaction.insertText(after.toLowerCase(), at, at + 1);
      const pieces = [
        ...(spaceBefore ? [view.state.schema.text(' ')] : []),
        extensionNode.type(ctx).create({ kind: kindId, value: '' }),
        ...(spaceAfter ? [view.state.schema.text(' ')] : []),
      ];
      transaction.insert(at, pieces);
      const nodePos = findExtension(transaction.doc, (node, pos) => pos >= at && String(node.attrs.kind) === kindId && node.attrs.value === '');
      if (nodePos === null) return;
      transaction.setSelection(TextSelection.create(transaction.doc, nodePos + 1 + (spaceAfter ? 1 : 0)));
      view.dispatch(transaction.scrollIntoView());
      if (!layer.quiet) view.focus();
      openControl(catalog, view, layer, nodePos);
    });

  const automation: Automation = {
    load: (markdown) => {
      load(markdown);
      const view = viewOf();
      view.dispatch(view.state.tr.setSelection(Selection.atEnd(view.state.doc)));
    },
    type: (text) => {
      const view = viewOf();
      for (const letter of text) {
        const end = Selection.atEnd(view.state.doc);
        if (!view.state.selection.eq(end)) view.dispatch(view.state.tr.setSelection(end));
        const { from, to } = view.state.selection;
        const typed = (): Transaction => view.state.tr.insertText(letter, from, to);
        const handled = view.someProp('handleTextInput', (handle) => handle(view, from, to, letter, typed));
        if (!handled) view.dispatch(typed());
      }
    },
    accept: () => editor.action((ctx) => acceptSuggestion(ctx.get(editorViewCtx), extensionNode.type(ctx), grammar, (kind, from, to) => add(kind, { from, to }))),
    open: (kindId, nth = 0) => {
      const view = viewOf();
      const pos = extensionAt(kindId, nth);
      if (pos === null) return null;
      openControl(catalog, view, layer, pos);
      const dom = view.nodeDOM(pos);
      return dom instanceof HTMLElement ? dom : null;
    },
    badge: (kindId, nth = 0) => {
      const pos = extensionAt(kindId, nth);
      const dom = pos === null ? null : viewOf().nodeDOM(pos);
      return dom instanceof HTMLElement ? dom : null;
    },
  };

  return {
    automation,
    markdown: () => editor.action(getMarkdown()),
    setMarkdown: load,
    focus: () => viewOf().focus(),
    add,
    destroy: () => {
      stopMarking();
      completer.destroy();
      layer.focusHost = null;
      void editor.destroy();
    },
  };
}
