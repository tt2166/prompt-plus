# Prompt+

A prompt box for AI tools. You type plain words; the box offers the ones it knows as **prompt extensions**: a badge in the text, with a popover that holds its own control. The prompt is always plain Markdown.

**[Try it live](https://ttttt.work/prompt-plus/)**

[![Typing a prompt in Prompt+. Kai, rainy day, dusk and watercolour are each offered and taken with Tab. Then the character, the time of day and the outfit are changed in their popovers, and the Markdown below updates.](docs/demo.gif)](https://ttttt.work/prompt-plus/)

- **Framework-free TypeScript.** Use a function or a web component.
- **Runs in the browser.** No server and no API calls. The word model (about 440 KB compressed) loads on demand.
- **Your words and pictures.** A preset brings the kinds, options and art. A full example, a family of four, is included.
- **Accessible.** Keyboard support, screen reader labels and reduced motion. MIT licence.

## Install

```sh
npm install github:tt2166/prompt-plus
```

Add `#<commit>` to pin a version. The install builds `dist/` with the `prepare` script; with `ignore-scripts`, use the TypeScript source (see [Develop](#develop)).

## Use

```ts
import 'prompt-plus/style.css';
import { createPromptBox } from 'prompt-plus';
import { familyPreset } from 'prompt-plus/presets/family';

const box = createPromptBox(document.querySelector('#prompt')!, {
  preset: familyPreset,
  onSubmit: (markdown) => send(markdown),
});
```

Or as a web component, which sends `prompt-change`, `prompt-submit` and `prompt-ready` with `event.detail.markdown`:

```ts
definePromptBox({ preset: familyPreset });
```

```html
<prompt-box label="Image prompt"></prompt-box>
```

## How it works

| You | The box |
|---|---|
| Type a word it knows (`dusk`, `golden hour`) | Marks it with a dashed outline and a **tab** key. |
| Press **Tab**, or click the suggestion | Makes it a prompt extension, stored as `:lighting[dusk]`. |
| Keep typing, or press **Enter** | Leaves it as plain text. |
| Press **Backspace** right after **Tab** | Gives back the words you typed. |
| Type a kind (`ratio`, `style`) and press **Tab** | Adds that kind and opens its popover. |
| Click a badge, or select it and press **Enter** | Opens its popover. **Esc** closes it. **Use as plain text** turns it back into words. |
| Finish a word that starts a sentence, or a lone `i` | Gives it a capital (`hello. there` → `Hello. There`). **Backspace** right after puts your lower case back. |
| Press **Ctrl/⌘ + Enter** | Calls `onSubmit` with the Markdown. |

The engine also completes words, finishes phrases and fixes typos. It uses a 20,000-word vocabulary and a 4-gram model, and it suggests only when it is sure enough.

## Presets

A preset is `{ kinds, prompt?, corpus?, art?, wardrobe? }`. Each kind is one sort of prompt extension:

```ts
const mood: ExtensionKind = {
  id: 'mood',
  role: 'detail',
  title: 'Mood',
  hint: 'How it feels',
  control: 'menu',
  keywords: ['feeling'],
  options: [{ value: 'calm', label: 'calm', note: 'Soft and still', aliases: ['peaceful', 'quiet'] }],
};
```

- **`id`** is the directive name (`:mood[calm]`). **`role`**: `detail` can repeat; `intent` and `setting` appear once.
- **`control`** is what the popover shows: `menu`, `polaroids`, `postcards`, `slider`, `frames`, `stack`, `tiles` or `wardrobe`.
- **`aliases`** and **`keywords`** are other words that offer an option or the kind.
- **`follows`** and **`onlyWith`** link a kind to another one, as the outfit follows the character.

All types are in [`src/types.ts`](src/types.ts). The family preset in [`src/presets/family/`](src/presets/family/) is a complete example with art and wardrobes.

## API

`createPromptBox(host, { preset, value?, label?, submitLabel?, onChange?, onSubmit? })` returns a box with `value()`, `setValue(markdown)`, `focus()`, `addExtension(kind)`, `submit()`, `destroy()`, the `ready` promise, and `automation()` to drive it from code. Set `box.layer.quiet = true` while code drives it, so that it does not move the focus.

`definePromptBox({ tag?, preset? })` registers `<prompt-box>`. The element has the `preset`, `value` and `box` properties and the `label`, `submit-label` and `value` attributes.

`warmArt()` paints the brush textures for the scene pictures (the time-of-day scene and the places) and resolves when they are ready. A box calls it by itself half a second after it mounts. Until the textures are ready, a scene shows a flat picture with clean edges, so await `warmArt()` before an animation opens one.

## Styling

Classes start with `pp-`. Colours and sizes are `--pp-*` custom properties on `.pp-scope`; override them on a parent. Give each kind its badge colour:

```css
.pp-scope [data-kind="mood"] { --pp-badge: #b4d8a8; }
```

## Security

- Nothing in the Markdown runs script. Raw HTML and images are shown as text and never loaded.
- A pasted badge is kept only when its kind is in the preset.
- `value()` can hold links and HTML the user typed: sanitise it if your app renders the Markdown as HTML.

The art uses `data:` images, so a Content Security Policy needs `img-src data:`.

## Develop

```sh
npm ci
npm run dev
npm run check
npm run build
```

`dev` serves the example page, `check` runs the strict type check and lint rules, and `build` writes `dist/`.

To use the TypeScript source without a build, add the `source` condition (`resolve: { conditions: ['source'] }` in Vite, `"customConditions": ["source"]` in `tsconfig.json`) and copy `src/p5-brush.d.ts` into your project.

Design notes are in [`docs/DESIGN.md`](docs/DESIGN.md), code rules in [`CLAUDE.md`](CLAUDE.md), and third-party licences in [`THIRD-PARTY.md`](THIRD-PARTY.md). MIT licence.
