import { Editor, defaultValueCtx, editorViewCtx, editorViewOptionsCtx, rootCtx } from '@milkdown/kit/core';
import { history } from '@milkdown/kit/plugin/history';
import { listener, listenerCtx } from '@milkdown/kit/plugin/listener';
import { commonmark } from '@milkdown/kit/preset/commonmark';
import { InputRule, undoInputRule } from '@milkdown/kit/prose/inputrules';
import { keymap } from '@milkdown/kit/prose/keymap';
import type { Node as ProseNode } from '@milkdown/kit/prose/model';
import { NodeSelection, Plugin, Selection, TextSelection } from '@milkdown/kit/prose/state';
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
  readonly strip?: HTMLElement;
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

const plainText = (markdown: string): string => markdown.replace(/:[a-z]+\[([^\]]*)\](\{[^}]*\})?/g, '$1').replace(/[#*_>`\\]/g, ' ');

function textOf(node: MarkdownNode): string {
  if (typeof node.value === 'string') return node.value;
  return (node.children ?? []).map(textOf).join('');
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
  return $remark('ppPlainDirectives', () => () => (tree: MarkdownNode) => keepUnknownDirectivesAsText(tree, catalog));
}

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
        getAttrs: (dom) => (dom instanceof HTMLElement ? { kind: dom.dataset.ppKind ?? '', value: dom.dataset.ppValue ?? '', owner: dom.dataset.ppOwner ?? '' } : false),
      },
    ],
    toDOM: (node) => ['span', { 'data-pp-kind': String(node.attrs.kind), 'data-pp-value': String(node.attrs.value), 'data-pp-owner': String(node.attrs.owner) }, catalog.labelOf(String(node.attrs.kind), String(node.attrs.value))],
    parseMarkdown: {
      match: (node) => node.type === 'textDirective' && typeof node.name === 'string' && catalog.isKind(node.name),
      runner: (state, node, type) => {
        const kind = String(node.name);
        const label = textOf(node as MarkdownNode);
        const follows = catalog.kindOf(kind)?.follows;
        state.addNode(type, { kind, value: catalog.optionByLabel(kind, label)?.value ?? label, owner: follows ? String((node as MarkdownNode).attributes?.[follows] ?? '') : '' });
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
  dom.dataset.state = 'open';
  layer.open(dom, control.el, {
    label: kind.title,
    control: kind.control,
    kind: kind.id,
    onClose: () => {
      delete dom.dataset.state;
    },
  });
  control.focus();
  if (layer.quiet && document.activeElement instanceof HTMLElement && layer.el.contains(document.activeElement)) document.activeElement.blur();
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

function convertRule(grammar: Grammar, extensionNode: ExtensionNode) {
  return $inputRule(
    (ctx) =>
      new InputRule(grammar.matcher.pattern, (state, match, start, end) => {
        const found = grammar.matcher.phraseFor(match[2] ?? '');
        if (!found || takenKinds(state.doc, grammar.catalog.single).has(found.kind.id)) return null;
        const from = start + (match[1] ?? '').length;
        const node = extensionNode.type(ctx).create({ kind: found.kind.id, value: found.option.value });
        return state.tr.replaceWith(from, end, node).insertText(match[3] ?? '');
      }),
  );
}

function ownerStickers(catalog: Catalog) {
  const followers = catalog.kinds.filter((kind) => kind.follows !== undefined).map((kind) => `.pp-badge[data-kind="${kind.id}"]`).join(',');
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
          state.doc.descendants((node, pos, parent) => {
            if (!isExtension(node)) return true;
            const start = pos - state.doc.resolve(pos).parentOffset;
            if (parent && startsSentence(state.doc.textBetween(start, pos, ' ', BADGE_BOUNDARY))) marks.push(Decoration.node(pos, pos + node.nodeSize, { 'data-sentence-start': 'true' }));
            return false;
          });
          return DecorationSet.create(state.doc, marks);
        },
      },
    }),
);

function onePerKind(catalog: Catalog) {
  return $prose(
    () =>
      new Plugin({
        appendTransaction: (transactions, _old, state) => {
          if (!transactions.some((transaction) => transaction.docChanged)) return null;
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
          for (const extra of extras.reverse()) transaction.replaceWith(extra.pos, extra.pos + extra.size, state.schema.text(extra.text));
          return transaction;
        },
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
  const editor = await Editor.make()
    .config((ctx) => {
      ctx.set(rootCtx, options.host);
      ctx.set(defaultValueCtx, options.markdown);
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
    .use($prose((ctx) => predictPlugin(grammar, layer, extensionNode.type(ctx), completer, options.strip ?? null)))
    .create();

  const viewOf = (): EditorView => editor.action((ctx) => ctx.get(editorViewCtx));
  const extensionAt = (kindId: string, nth = 0): number | null => findExtension(viewOf().state.doc, (node) => String(node.attrs.kind) === kindId, nth);

  layer.focusHost = () => viewOf().focus();

  let touched = false;
  const stopMarking = on(viewOf().dom, 'focus', () => {
    touched = true;
  });

  const add = (kindId: string): void =>
    editor.action((ctx) => {
      const view = ctx.get(editorViewCtx);
      const kind = catalog.kindOf(kindId);
      if (!kind) return;
      const existing = catalog.single.has(kindId) ? extensionAt(kindId) : null;
      if (existing !== null) {
        view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, existing)).scrollIntoView());
        openControl(catalog, view, layer, existing);
        return;
      }
      const { doc, selection } = view.state;
      const end = doc.lastChild?.isTextblock ? doc.content.size - 1 : doc.content.size;
      const at = kind.role === 'intent' ? 1 : !touched ? end : selection instanceof NodeSelection ? selection.to : selection.from;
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
      const nodePos = at + (spaceBefore ? 1 : 0);
      transaction.setSelection(TextSelection.create(transaction.doc, nodePos + 1 + (spaceAfter ? 1 : 0)));
      view.dispatch(transaction.scrollIntoView());
      view.focus();
      openControl(catalog, view, layer, nodePos);
    });

  const automation: Automation = {
    load: (markdown) => {
      editor.action(replaceAll(markdown, true));
      const view = viewOf();
      view.dispatch(view.state.tr.setSelection(Selection.atEnd(view.state.doc)));
    },
    type: (text) => {
      const view = viewOf();
      const end = Selection.atEnd(view.state.doc);
      if (!view.state.selection.eq(end)) view.dispatch(view.state.tr.setSelection(end));
      const { from, to } = view.state.selection;
      const typed = (): ReturnType<typeof view.state.tr.insertText> => view.state.tr.insertText(text, from, to);
      const handled = view.someProp('handleTextInput', (handle) => handle(view, from, to, text, typed));
      if (!handled) view.dispatch(typed());
    },
    accept: () => editor.action((ctx) => acceptSuggestion(ctx.get(editorViewCtx), extensionNode.type(ctx), grammar)),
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
    setMarkdown: (markdown) => editor.action(replaceAll(markdown, true)),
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
