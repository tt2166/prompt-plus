# Changelog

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

## 0.1.0

- First release, moved out of T's portfolio.
- `createPromptBox(host, options)` and the `<prompt-box>` custom element (`definePromptBox`), with typed `prompt-change`, `prompt-submit` and `prompt-ready` events.
- Presets: tag kinds, starting prompt, extra training sentences, art and wardrobe are now data passed in, not built in. The family example moves to `predictive-prompt-box/presets/family`.
- New kind fields: `follows` (a tag that belongs to another tag, such as an outfit to a person) and `onlyWith` (show a kind in the + menu only with a given intent).
- `createWardrobe` builds the wardrobe control's data from plain racks and sets.
- Ctrl/⌘ + Enter submits.
