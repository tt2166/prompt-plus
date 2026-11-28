# Changelog

## Unreleased

**Sentence capitals.** When you finish a word that starts a sentence (at the start of a paragraph, or after `.`, `?` or `!`), with a space or punctuation, its first letter becomes a capital. A lone `i`, and `i'm`, `i'll` and so on, becomes `I`. **Backspace** right after puts your lower case back, and that word is not corrected again. Words in code, links and file names (`example.com`), words after abbreviations (`e.g.`), and words that already have a capital (`iPhone`) are left alone. Before, the capital came only from a suggestion taken with **Tab**.

**Words become prompt extensions only when you say so.** This changes how the box behaves.

- A known word or phrase no longer turns into a badge when you type a space or punctuation after it. The box marks it with a dashed outline and a **tab** key cap; **Tab** or a click on the suggestion makes the badge. If you keep typing, it stays plain text.
- **Enter** makes a new line, unless you moved in the suggestion list (with the arrow keys or the pointer) first; then it takes the row you chose.
- **Backspace** straight after **Tab** turns the badge back into the words you typed.
- Every badge popover ends with **Use as plain text**, which turns that badge back into words at any time.
- **→** takes a word suggestion but no longer an extension.
- Taking a word suggestion inserts only the word; it no longer turns a phrase before it into a badge.
- `automation().type()` follows the same rule: typed text stays text. Call `automation().accept()` to take a suggestion.
- The README is short, with a recording of the box (`docs/demo.gif`).

Autocomplete for prompt extensions:

- **Kind words.** Typing the name of a kind (`ratio`, `style`, `outfit`, `time of day`) offers that kind. **Tab** or a click puts an empty extension there and opens its popover; for a kind that appears once, it opens the one the prompt already has. A kind word never turns into a badge by itself, and **Enter** does not take it. A new optional kind field, `keywords`, adds more words (`aspect ratio`, `clothes`, `lighting`).
- **Two-word phrases.** After the first word and a space (`golden `, `rainy `, `make an `), the list offers the rest of the phrase (`golden hour`). Words shorter than four letters do not start this, so `at ` and `no ` stay quiet.
- **Aliases.** A partly typed alias now wins when the word engine guesses that same word (`moth` → mother → Mum). Before, the guess was compared with the option's label, so these aliases were never offered.
- **Word and extension together.** When a common word fits better (`midd` → middle), the ghost completes the word and the list still offers the extension (`midday`); **↓** moves to it.
- A row in the suggestion list is chosen by hover only when the pointer really moves, so a list that opens under a still pointer does not change the suggestion.
- The family preset knows more ways to say its options: `sunrise`, `16x9`, `widescreen`, `two images`, `8 seconds`, `dolly in`, `soundtrack`, `no audio`, and more.

## 0.2.0

The project is now **Prompt+**. A tag and its popup are now one thing, a **prompt extension**: a badge in the text and a popover that opens from it. Names change to match. This breaks code that uses the old names.

- Package: `predictive-prompt-box` is now `prompt-plus` (`prompt-plus/style.css`, `prompt-plus/presets/family`). The repository is `tt2166/prompt-plus`.
- Types: `TagKind`, `TagOption`, `TagRole` and `TagCondition` are now `ExtensionKind`, `ExtensionOption`, `ExtensionRole` and `ExtensionCondition`. The role `'tag'` is now `'detail'`.
- Functions: `makeTag`, `paintTag` and `tagSticker` are now `makeBadge`, `paintBadge` and `badgeSticker`. `PromptBox.addTag` is now `addExtension`. `Automation.tag` is now `badge`. `Layer` is now `PopoverLayer`.
- CSS: the prefix `ppb-` is now `pp-` (classes, custom properties, keyframes, `data-pp-*` attributes). `.ppb-block` is now `.pp-badge`, `.ppb-pop` is now `.pp-popover`, `--ppb-chip` is now `--pp-badge` and `--ppb-tag-*` is now `--pp-badge-*`. `--ppb-block-l` and `--ppb-block-c` are now `--pp-kind-l` and `--pp-kind-c`.
- The + button and its menu are labelled "Add an extension". The suggestion list is labelled "Suggested extensions".
- `createPromptBox`, `definePromptBox` and the `<prompt-box>` element keep their names.

Cleanup, with the same behaviour and the same pixels:

- Faster popovers. The place paintings are painted one time and then copied, so the Images popover opens in about 4 ms (it was about 146 ms) and the Place popover in about 4 ms (it was about 68 ms). The scratch layers and the shadow grain of the painted scene are shared, and the Polaroid backdrop grain is made one time for each size.
- Faster start. The outlines of the painted parts are computed when the first picture is painted, not when the module loads. Prompt boxes with the same option labels share one word list and one typo predictor.
- The time-of-day slider does not paint the same position two times.
- `makeBadge` and `paintBadge` now set `data-control` on the badge, as the editor does. A long label is cut short on every badge whose control is `wardrobe` (`.pp-badge[data-control="wardrobe"]`), not only on the kind named `outfit`.
- CSS: `.pp-slider__badge` is now `.pp-slider__caption`, because it is not a badge. Seven custom properties that nothing read are gone: `--pp-go-edge`, `--pp-badge-l`, `--pp-badge-c`, `--pp-badge-l2`, `--pp-badge-c2`, `--pp-edge-l` and `--pp-edge-c`.
- The hidden word bar is removed (the `strip` option of the engine, which no public API could set). The slider no longer writes `--pp-progress` and `data-on`, which no style read.
- `PromptBox.editor`, `layer` and `catalog`, and the quiet mode of the popover layer, are now in the README.
- Shared helpers replace repeated code: `clamp`, the radio group and its focus, the spring step, the canvas sheet and copy, `luma`, `sticker`, and one search for an extension in the document.

Fixes from a code and security audit:

- **Security.**
  - A Markdown image is now shown as text and is not loaded. Before, a prompt could make the browser fetch any address.
  - A pasted badge with a kind that is not in the preset is not kept. Before, pasted HTML could put hidden text in the Markdown that `onSubmit` sends. An owner (`{who=…}`) is kept only when it is an option of the kind it follows.
  - Quotes and lists nested more than 12 levels deep are made flat. Before, about 1,000 `>` characters broke the editor.
  - Inputs that froze the editor are now fast: 1,000 badges load in about 0.4 s (was 4.3 s), and a label with 200,000 spaces loads in about 60 ms (was 12.8 s).
  - A kind id with a quote no longer breaks the editor. Art tables are no longer read through `Object.prototype` (`constructor`, `__proto__`).
- **Editor.**
  - Text inserted in one go (dictation, a text expander) that ends in a known phrase no longer throws and is no longer lost.
  - A second once-only extension with no value no longer stops all typing. The once-only rule now also runs on the first value and on `setValue`.
  - `setValue` updates the Generate button. Blank lines do not enable it.
  - The + menu opens its popover also when all text is selected, or the caret is in a list, a quote or a code block.
  - A popover does not close when another part of the page scrolls, or from the scroll that the + menu itself starts.
  - The suggestion list is no longer hidden after a popover closed inside a scrolling panel. The list opens above the caret when there is no room below.
  - **Shift + Tab** no longer accepts a suggestion.
  - `onlyWith` now reads labels that Markdown escapes (`3\:2`). Aliases match in any letter case.
  - Quiet mode gives the focus back to the element that had it.
- **`<prompt-box>`.** The element keeps its text when it is moved in the page. `preset = null` removes the box.
- **Controls.**
  - The ratio viewfinder has the right size when motion is on (it was about 6 % too small until the first hover).
  - The time-of-day picture now covers dawn to night for any number of options, and its first frame no longer moves the wrong way.
  - Radio groups have one tab stop, and the up and down arrows move in them. The menu has a name. The wardrobe wheels name the worn garment (`aria-activedescendant`) and take **Home** and **End**.
  - A wardrobe value is read back when a wearer has an empty rack. Ratio values that are not `a:b`, and very large image counts, no longer break their pictures.
  - Reduced motion now covers the popover close, the + button, the wardrobe and the slider.
  - A failed canvas is no longer kept in a cache for the life of the page.
- **Package.**
  - A git install now builds `dist/` (`prepare`). Before, the install in this README gave a package with no built files.
  - The package can be imported in Node (no `Path2D` at import).
  - CI has a read-only token and runs `npm audit`.

## 0.1.0

- First release, moved out of T's portfolio.
- `createPromptBox(host, options)` and the `<prompt-box>` custom element (`definePromptBox`), with typed `prompt-change`, `prompt-submit` and `prompt-ready` events.
- Presets: tag kinds, starting prompt, extra training sentences, art and wardrobe are now data passed in, not built in. The family example moves to `predictive-prompt-box/presets/family`.
- New kind fields: `follows` (a tag that belongs to another tag, such as an outfit to a person) and `onlyWith` (show a kind in the + menu only with a given intent).
- `createWardrobe` builds the wardrobe control's data from plain racks and sets.
- Ctrl/⌘ + Enter submits.
