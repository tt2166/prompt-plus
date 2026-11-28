# Prompt+

A prompt box for AI tools. You type plain words. Words it knows turn into **prompt extensions** as you type. A prompt extension is a badge in the text and a popover that opens from it. Each popover holds its own small control: Polaroids for a character, a sky slider for the time of day, a wardrobe for an outfit. A small prediction engine runs in the browser and suggests words, finishes phrases and fixes typos. The prompt is always stored as plain Markdown.

- Framework-free TypeScript. Works in any page, with a function or a web component.
- No server and no API calls. The language model (about 440 KB compressed) loads on demand.
- Your own prompt extensions, words and pictures come from a **preset**. A complete example preset, a family of four (Kai, Tyson, Mum and Dad), is included.
- Strict types, typed events, keyboard support and screen reader labels.
- MIT licence.

Live case study: [T's portfolio](https://github.com/tt2166/tt).

## Install

The package is not on the npm registry yet. Install it from GitHub, pinned to a release tag:

```sh
npm install git+https://github.com/tt2166/prompt-plus.git#v0.2.0
```

A git install builds `dist/` with the `prepare` script. If your project sets `ignore-scripts`, that build does not run: use the TypeScript source (see below), or run `npm run build` in the package folder.

`p5.brush` names `p5` as a peer dependency. The library uses only the standalone build, so `p5` is not needed: set `omit=peer` in your `.npmrc` if you do not want it installed.

Then load the styles once:

```ts
import 'prompt-plus/style.css';
```

## Quick start

### As a function

```ts
import 'prompt-plus/style.css';
import { createPromptBox } from 'prompt-plus';
import { familyPreset } from 'prompt-plus/presets/family';

const box = createPromptBox(document.querySelector('#prompt')!, {
  preset: familyPreset,
  value: 'Paint :who[Kai] in his :outfit[rainy day] outfit at :lighting[dusk].',
  onChange: (markdown) => console.log(markdown),
  onSubmit: (markdown) => send(markdown),
});

await box.ready;
box.value();
```

### As a web component

```ts
import 'prompt-plus/style.css';
import { definePromptBox } from 'prompt-plus';
import { familyPreset } from 'prompt-plus/presets/family';

definePromptBox({ preset: familyPreset });
```

```html
<prompt-box label="Image prompt" submit-label="Generate"></prompt-box>

<script type="module">
  const box = document.querySelector('prompt-box');
  box.addEventListener('prompt-change', (event) => console.log(event.detail.markdown));
  box.addEventListener('prompt-submit', (event) => send(event.detail.markdown));
</script>
```

The element renders in the light DOM, so the same stylesheet styles it. It needs a preset: pass one to `definePromptBox`, or set the `preset` property on each element.

## Prompt extensions

A prompt extension has two parts:

| Part | What it is | Class |
|---|---|---|
| Badge | The pill in the text, with a sticker, the label and a chevron. | `pp-badge` |
| Popover | The panel that opens from the badge. It holds the extension's control. | `pp-popover` |

Each extension has a **kind** (character, place, time of day, and so on). The kind sets the options and which control the popover shows.

## How it works

1. **Plain Markdown underneath.** Each prompt extension is a [Markdown directive](https://talk.commonmark.org/t/generic-directives-plugins-syntax/444): `:kind[label]`, for example `:lighting[golden hour]`. An extension that belongs to another extension carries it as an attribute: `:outfit[rainy day]{who=kai}`. The visual controls only read and write this text.
2. **You decide what becomes a prompt extension.** When a word or phrase matches an option label or alias (`golden hour` is an alias of the Evening option), the box marks it with a dashed outline and a **tab** key cap. Press **Tab**, or click the suggestion, to make it a prompt extension. If you keep typing, or press **Enter**, it stays plain text. **Backspace** straight after **Tab** turns it back into the words you typed, and every popover has **Use as plain text** to do the same later.
3. **Suggestions.** As you type, the box shows a grey ghost completion (press **Tab** to take it; **→** also takes a word, not an extension), a list of matching extensions (**↑ ↓** to move; **Tab** takes the highlighted one, and **Enter** takes it once you have moved in the list or pointed at a row), or a typo fix. After the first word of a longer phrase and a space (`golden `), the list offers the rest (`golden hour`). When a common word fits better (`midd` → middle), the ghost completes the word and the list still offers the extension (`midday`). The name of a kind (`ratio`, `style`, or one of its `keywords`) offers that kind; **Tab** takes it.
4. **Popovers.** Click a badge, or select it and press **Enter**, to open its popover. The arrow keys move between the choices, and **Tab** leaves the group. **Esc** closes it. **Backspace** in the popover removes the extension.
5. **Prediction engine.** A 20,000-word vocabulary and a 4-gram model built from public-domain books and everyday sentences rank the next word. A suggestion appears only when the engine is sure enough: 70 % after one letter, 60 % after two, 50 % after three. Typos are matched with a keyboard-aware edit distance. Words you type are learned for the session.
6. **Submit.** The round arrow button, or **Ctrl/⌘ + Enter**, calls `onSubmit` with the Markdown.

## Presets

A preset is plain data plus optional pictures:

```ts
interface Preset {
  kinds: ReadonlyArray<ExtensionKind>;
  prompt?: string;
  corpus?: ReadonlyArray<string>;
  art?: ArtProvider;
  wardrobe?: Wardrobe;
}
```

| Field | What it is |
|---|---|
| `kinds` | The kinds of prompt extension: character, place, time of day, and so on. |
| `prompt` | The Markdown the box starts with when you give no `value`. |
| `corpus` | Extra example sentences. The engine learns their word order, so it predicts your domain better. |
| `art` | Pictures for options: stickers on badges, portraits for Polaroids, pictures for postcards. Anything left out falls back to a generic icon for the kind. |
| `wardrobe` | Clothes for the `wardrobe` control. Make one with `createWardrobe`. |

### An extension kind

```ts
const mood: ExtensionKind = {
  id: 'mood',
  role: 'detail',
  title: 'Mood',
  hint: 'How it feels',
  control: 'menu',
  options: [
    { value: 'calm', label: 'calm', note: 'Soft and still', aliases: ['peaceful', 'quiet'] },
    { value: 'playful', label: 'playful', note: 'Bright and busy', aliases: ['fun'] },
  ],
};
```

| Field | What it is |
|---|---|
| `id` | The directive name in Markdown (`:mood[calm]`). Lower case letters only. |
| `role` | `detail` can appear many times. `intent` and `setting` appear once: a second one turns back into plain text. An `intent` extension is added at the start of the prompt. |
| `title`, `hint` | Shown in the + menu and in the popover. |
| `control` | Which control the popover shows: see below. |
| `options` | The choices. `label` is the text in the prompt, `aliases` are other words that turn into this option, `note` is shown under it in lists. |
| `follows` | Optional. The id of another kind this extension belongs to. The outfit kind follows `who`, so an outfit knows whose clothes to show. |
| `keywords` | Optional. Words that name the kind, such as `ratio` or `aspect ratio`. The title is one already. When you type one, the suggestion list offers the kind; **Tab** or a click puts an empty extension there and opens its popover (or opens the one the prompt has, for a kind that appears once). A keyword never turns into a badge by itself. |
| `onlyWith` | Optional. `{ kind, value }`: show this kind in the + menu when that other extension has that value, or when the prompt does not have that other extension yet. Video length does not show when the intent is an image. |

### Controls

The control is what the popover shows.

| `control` | What it shows | Art it uses |
|---|---|---|
| `menu` | A list with stickers and notes | `art.sticker` |
| `polaroids` | A row of instant photos | `art.portrait` |
| `postcards` | Painted postcards of places | `art.picture` and the built-in place paintings |
| `slider` | A sky that moves from dawn to night | Built-in light scenes, one stop per option |
| `frames` | A viewfinder that crops a picture to each ratio | Built-in light scene |
| `stack` | A fanned stack of pictures | Built-in snapshots |
| `tiles` | Swatches of art styles | Built-in style images |
| `wardrobe` | Wheels of hats, tops, bottoms and shoes, outfit buttons and the people who wear them | `preset.wardrobe`; falls back to `menu` without one |

### Art

```ts
interface ArtProvider {
  sticker?(kind: string, value: string, owner: string | null): SVGSVGElement | null;
  portrait?(kind: string, value: string): SVGSVGElement | null;
  picture?(kind: string, value: string, className: string): SVGSVGElement | null;
  icon?(kind: string): SVGSVGElement | null;
}
```

Return `null` for anything you do not draw, and the box uses a generic icon. `owner` is the value of the extension this one follows, if any.

### Wardrobe

```ts
import { createWardrobe } from 'prompt-plus';

const wardrobe = createWardrobe({
  wearers: {
    kai: {
      rack: { head: ['beanie'], top: ['raincoat', 'smiley tee'], bottom: ['joggers'], feet: ['wellies'] },
      sets: { 'rainy-day': { head: 'beanie', top: 'raincoat', bottom: 'joggers', feet: 'wellies' } },
    },
  },
  sets: ['rainy-day'],
  defaultWearer: 'kai',
  art: (garment, className) => drawGarment(garment, className),
  sticker: (garment) => drawGarmentSticker(garment),
});
```

The family preset in `src/presets/family/` is a full worked example: kinds, aliases, pictures and four wardrobes.

## API

### `createPromptBox(host, options): PromptBox`

Appends the prompt box to `host`.

| Option | Type | Default |
|---|---|---|
| `preset` | `Preset` | required |
| `value` | `string` (Markdown) | `preset.prompt` |
| `label` | `string`, the accessible name of the text box | `'Prompt'` |
| `submitLabel` | `string`, the accessible name of the arrow button | `'Generate'` |
| `onChange` | `(markdown) => void` | |
| `onSubmit` | `(markdown) => void` | |

| Member | What it does |
|---|---|
| `el` | The prompt box card. |
| `editor` | The element that holds the text editor. |
| `layer` | The `PopoverLayer` that holds the box's popovers. See quiet mode below. |
| `catalog` | The `Catalog` made from the preset: its kinds, options and labels. |
| `ready` | A promise that settles when the editor is ready. |
| `value()` | The prompt as Markdown. |
| `setValue(markdown)` | Replaces the prompt. Safe before `ready`. It does not call `onChange`. |
| `focus()` | Puts the cursor in the prompt. |
| `addExtension(kind)` | Adds an empty extension of that kind and opens its popover, as the + menu does. |
| `submit()` | Calls `onSubmit` with the current Markdown. |
| `automation()` | Hooks to drive the box from code, for demos and tests: `load`, `type`, `accept`, `open(kind, nth)`, `badge(kind, nth)`. `null` before `ready`. |
| `destroy()` | Removes the box, its popovers and every listener. |

### Quiet mode

Set `box.layer.quiet = true` while you drive the box from code, for a demo or a recording. In quiet mode the box does not take the focus when a popover opens, closes or picks a value. A scroll moves an open popover with its badge and does not close it. New badges arrive with no animation. Set it back to `false` when you stop.

### `definePromptBox({ tag?, preset? })`

Registers the custom element (default element name `prompt-box`) and returns its class. Calling it again returns the class already registered.

| Element API | |
|---|---|
| Property `preset` | The preset. Setting it rebuilds the box. |
| Property `value` | The prompt as Markdown. |
| Property `box` | The underlying `PromptBox`, or `null`. |
| Attributes `label`, `submit-label`, `value` | As the options above. |
| Event `prompt-change` | `detail.markdown` on every change. |
| Event `prompt-submit` | `detail.markdown` when submitted. |
| Event `prompt-ready` | When the editor is ready. |

### Other exports

`createCatalog`, `createWardrobe`, `makeBadge` and `paintBadge` (draw a badge outside the editor), `badgeSticker`, `kindIcon`, `optionPortrait`, `optionPicture`, `CONTROLS` (the control functions, to show a control on its own), `glyph`, `PopoverLayer`, and the types.

## Styling

All classes start with `pp-`, and all colours and sizes are custom properties on `.pp-scope` in `style.css` (`--pp-ink`, `--pp-tray`, `--pp-badge`, `--pp-leading`, …). Override them on a parent to restyle the box. Each kind has its own badge colour. `style.css` sets colours for the example preset's kinds; give your own kinds theirs: `.pp-scope [data-kind="mood"] { --pp-badge: #b4d8a8; }`.

Popovers are placed in a layer appended to `document.body`, clipped to the nearest scrolling box, so they work inside sheets, dialogs and scrolling panels.

## Security

The box treats Markdown from `value`, `setValue()` and the `value` attribute, and text that the user types or pastes, as not trusted.

- Nothing in the Markdown can run script. Raw HTML is shown as text.
- A Markdown image is shown as its source text (`![alt](url)`). The box does not load it, so a prompt cannot make the browser call another server.
- A pasted badge is kept only when its kind is in the preset. The owner of an extension (`{who=kai}`) is kept only when it is an option of the kind it follows.
- Quotes and lists nested more than 12 levels deep are made flat.
- `value()` and `onSubmit` give you Markdown. It can hold raw HTML and links that the user typed. If your app shows that Markdown as HTML, sanitise it there.

Content Security Policy: the art uses `data:` images, so the page needs `img-src data:`. The library sets SVG with `innerHTML`, so it does not work under `require-trusted-types-for 'script'`.

The words a box learns stay in that box, in memory, until `destroy()`. They are not stored and not shared with other boxes.

## Using the TypeScript source

The package also exports its TypeScript source under the `source` condition. A Vite project can use it directly, with no build step:

```ts
export default defineConfig({ resolve: { conditions: ['source'] } });
```

and in `tsconfig.json`: `"customConditions": ["source"]`. The portfolio this came from uses it this way.

The source imports `p5.brush/standalone`, which has no types of its own. Copy `src/p5-brush.d.ts` from this package into your project, so that your type check knows that module.

## Develop

```sh
npm install
npm run dev          # the example page in examples/
npm run check        # strict type check and lint rules
npm run build        # dist/: ES modules, style.css and type declarations
npm run build:lexicon
npm run build:model  # rebuild the word list and the 4-gram model
```

How it was designed, researched and measured is in `docs/DESIGN.md`. Rules for the code are in `CLAUDE.md`: strict TypeScript with no `any`, no comments (clear names instead; explanations go here), no UI libraries, no network requests at run time.

## Folder layout

| Folder | What is in it |
|---|---|
| `src/core/` | The editor (Milkdown and ProseMirror), prediction, matching, the popover layer, the badges, the catalog and the wardrobe logic |
| `src/controls/` | The controls shown in popovers, and the + menu |
| `src/art/` | Built-in pictures: kind icons, places, light scenes, style swatches, paint textures |
| `src/model/` | The word list, the 4-gram model and the training sentences |
| `src/presets/family/` | The example preset |
| `examples/` | The example page |
| `scripts/` | The scripts that build the word list and the model |

## Licence

MIT, see `LICENSE`. Third-party code and data, and their licences, are listed in `THIRD-PARTY.md`.
