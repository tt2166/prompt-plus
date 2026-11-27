# Predictive Prompt Box

A prompt box for AI tools. You type plain words. Words it knows turn into tags as you type, and each tag opens its own small control: Polaroids for a character, a sky slider for the time of day, a wardrobe for an outfit. A small prediction engine runs in the browser and suggests words, finishes phrases and fixes typos. The prompt is always stored as plain Markdown.

- Framework-free TypeScript. Works in any page, with a function or a web component.
- No server and no API calls. The language model (about 440 KB compressed) loads on demand.
- Your own tags, words and pictures come from a **preset**. A complete example preset, a family of four (Kai, Tyson, Mum and Dad), is included.
- Strict types, typed events, keyboard support and screen reader labels.
- MIT licence.

Live case study: [T's portfolio, “The predictive prompt box”](https://github.com/tt2166/tt).

## Install

The package is not on the npm registry yet. Install it from GitHub, pinned to a release tag:

```sh
npm install git+https://github.com/tt2166/predictive-prompt-box.git#v0.1.0
```

Then load the styles once:

```ts
import 'predictive-prompt-box/style.css';
```

## Quick start

### As a function

```ts
import 'predictive-prompt-box/style.css';
import { createPromptBox } from 'predictive-prompt-box';
import { familyPreset } from 'predictive-prompt-box/presets/family';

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
import 'predictive-prompt-box/style.css';
import { definePromptBox } from 'predictive-prompt-box';
import { familyPreset } from 'predictive-prompt-box/presets/family';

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

## How it works

1. **Plain Markdown underneath.** Each tag is a [Markdown directive](https://talk.commonmark.org/t/generic-directives-plugins-syntax/444): `:kind[label]`, for example `:lighting[golden hour]`. A tag that belongs to another tag carries it as an attribute: `:outfit[rainy day]{who=kai}`. The visual controls only read and write this text.
2. **Words turn into tags.** When you finish a word or phrase that matches an option label or alias (`golden hour` is an alias of the Evening option), it becomes a tag.
3. **Suggestions.** As you type, the box shows a grey ghost completion (press **Tab** or **→** to take it), a list of matching tags (**↑ ↓** to move, **Enter** or **Tab** to take one), or a typo fix.
4. **Controls.** Click a tag, or select it and press **Enter**, to open its control. **Esc** closes it. **Backspace** in a control removes the tag.
5. **Prediction engine.** A 20,000-word vocabulary and a 4-gram model built from public-domain books and everyday sentences rank the next word. A suggestion appears only when the engine is sure enough: 70 % after one letter, 60 % after two, 50 % after three. Typos are matched with a keyboard-aware edit distance. Words you type are learned for the session.
6. **Submit.** The round arrow button, or **Ctrl/⌘ + Enter**, calls `onSubmit` with the Markdown.

## Presets

A preset is plain data plus optional pictures:

```ts
interface Preset {
  kinds: ReadonlyArray<TagKind>;
  prompt?: string;
  corpus?: ReadonlyArray<string>;
  art?: ArtProvider;
  wardrobe?: Wardrobe;
}
```

| Field | What it is |
|---|---|
| `kinds` | The kinds of tag: character, place, time of day, and so on. |
| `prompt` | The Markdown the box starts with when you give no `value`. |
| `corpus` | Extra example sentences. The engine learns their word order, so it predicts your domain better. |
| `art` | Pictures for options: stickers on tags, portraits for Polaroids, pictures for postcards. Anything left out falls back to a generic icon for the kind. |
| `wardrobe` | Clothes for the `wardrobe` control. Make one with `createWardrobe`. |

### A tag kind

```ts
const mood: TagKind = {
  id: 'mood',
  role: 'tag',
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
| `role` | `tag` can appear many times. `intent` and `setting` appear once: a second one turns back into plain text. An `intent` tag is added at the start of the prompt. |
| `title`, `hint` | Shown in the + menu and in the control. |
| `control` | Which control opens: see below. |
| `options` | The choices. `label` is the text in the prompt, `aliases` are other words that turn into this option, `note` is shown under it in lists. |
| `follows` | Optional. The id of another kind this tag belongs to. The outfit kind follows `who`, so an outfit knows whose clothes to show. |
| `onlyWith` | Optional. `{ kind, value }`: show this kind in the + menu only when that other tag has that value. Video length only shows when the intent is a video. |

### Controls

| `control` | What it shows | Art it uses |
|---|---|---|
| `menu` | A list with stickers and notes | `art.sticker` |
| `polaroids` | A row of instant photos | `art.portrait` |
| `postcards` | Painted postcards of places | `art.picture` and the built-in place paintings |
| `slider` | A sky that moves from dawn to night | Built-in light scenes, one stop per option |
| `frames` | A viewfinder that crops a picture to each ratio | Built-in light scene |
| `stack` | A fanned stack of pictures | Built-in snapshots |
| `tiles` | Swatches of art styles | Built-in style images |
| `wardrobe` | Wheels of hats, tops, bottoms and shoes, outfit chips and the people who wear them | `preset.wardrobe`; falls back to `menu` without one |

### Art

```ts
interface ArtProvider {
  sticker?(kind: string, value: string, owner: string | null): SVGSVGElement | null;
  portrait?(kind: string, value: string): SVGSVGElement | null;
  picture?(kind: string, value: string, className: string): SVGSVGElement | null;
  icon?(kind: string): SVGSVGElement | null;
}
```

Return `null` for anything you do not draw, and the box uses a generic icon. `owner` is the value of the tag this one follows, if any.

### Wardrobe

```ts
import { createWardrobe } from 'predictive-prompt-box';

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
| `ready` | A promise that settles when the editor is ready. |
| `value()` | The prompt as Markdown. |
| `setValue(markdown)` | Replaces the prompt. Safe before `ready`. |
| `focus()` | Puts the cursor in the prompt. |
| `addTag(kind)` | Adds an empty tag of that kind and opens its control, as the + menu does. |
| `submit()` | Calls `onSubmit` with the current Markdown. |
| `automation()` | Hooks to drive the box from code, for demos and tests: `load`, `type`, `accept`, `open(kind, nth)`, `tag(kind, nth)`. `null` before `ready`. |
| `destroy()` | Removes the box, its popups and every listener. |

### `definePromptBox({ tag?, preset? })`

Registers the custom element (default tag `prompt-box`) and returns its class. Calling it again returns the class already registered.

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

`createCatalog`, `createWardrobe`, `makeTag` and `paintTag` (draw a tag outside the editor), `tagSticker`, `kindIcon`, `optionPortrait`, `optionPicture`, `CONTROLS` (the control functions, to show a control on its own), `glyph`, `Layer`, and the types.

## Styling

All classes start with `ppb-`, and all colours and sizes are custom properties on `.ppb-scope` in `style.css` (`--ppb-ink`, `--ppb-tray`, `--ppb-chip`, `--ppb-leading`, …). Override them on a parent to restyle the box. Each kind has its own chip colour. `style.css` sets colours for the example preset's kinds; give your own kinds theirs: `.ppb-scope [data-kind="mood"] { --ppb-chip: #b4d8a8; }`.

Popups are placed in a layer appended to `document.body`, clipped to the nearest scrolling box, so they work inside sheets, dialogs and scrolling panels.

## Using the TypeScript source

The package also exports its TypeScript source under the `source` condition. A Vite project can use it directly, with no build step:

```ts
export default defineConfig({ resolve: { conditions: ['source'] } });
```

and in `tsconfig.json`: `"customConditions": ["source"]`. The portfolio this came from uses it this way.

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
| `src/core/` | The editor (Milkdown and ProseMirror), prediction, matching, the popup layer, the catalog and the wardrobe logic |
| `src/controls/` | The picker controls and the + menu |
| `src/art/` | Built-in pictures: kind icons, places, light scenes, style swatches, paint textures |
| `src/model/` | The word list, the 4-gram model and the training sentences |
| `src/presets/family/` | The example preset |
| `examples/` | The example page |
| `scripts/` | The scripts that build the word list and the model |

## Licence

MIT, see `LICENSE`. Third-party code and data, and their licences, are listed in `THIRD-PARTY.md`.
