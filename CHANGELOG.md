# Changelog

## 0.2.0

The project is now **Prompt+**. A tag and its popup are now one thing, a **prompt extension**: a badge in the text and a popover that opens from it. Names change to match. This breaks code that uses the old names.

- Package: `predictive-prompt-box` is now `prompt-plus` (`prompt-plus/style.css`, `prompt-plus/presets/family`). The repository is `tt2166/prompt-plus`.
- Types: `TagKind`, `TagOption`, `TagRole` and `TagCondition` are now `ExtensionKind`, `ExtensionOption`, `ExtensionRole` and `ExtensionCondition`. The role `'tag'` is now `'extension'`.
- Functions: `makeTag`, `paintTag` and `tagSticker` are now `makeBadge`, `paintBadge` and `badgeSticker`. `PromptBox.addTag` is now `addExtension`. `Automation.tag` is now `badge`. `Layer` is now `PopoverLayer`.
- CSS: the prefix `ppb-` is now `pp-` (classes, custom properties, keyframes, `data-pp-*` attributes). `.ppb-block` is now `.pp-badge`, `.ppb-pop` is now `.pp-popover`, `--ppb-chip` is now `--pp-badge` and `--ppb-tag-*` is now `--pp-badge-*`. `--ppb-block-l` and `--ppb-block-c` are now `--pp-kind-l` and `--pp-kind-c`.
- The + button and its menu are labelled "Add an extension". The suggestion list is labelled "Suggested extensions".
- `createPromptBox`, `definePromptBox` and the `<prompt-box>` element keep their names.

## 0.1.0

- First release, moved out of T's portfolio.
- `createPromptBox(host, options)` and the `<prompt-box>` custom element (`definePromptBox`), with typed `prompt-change`, `prompt-submit` and `prompt-ready` events.
- Presets: tag kinds, starting prompt, extra training sentences, art and wardrobe are now data passed in, not built in. The family example moves to `predictive-prompt-box/presets/family`.
- New kind fields: `follows` (a tag that belongs to another tag, such as an outfit to a person) and `onlyWith` (show a kind in the + menu only with a given intent).
- `createWardrobe` builds the wardrobe control's data from plain racks and sets.
- Ctrl/⌘ + Enter submits.
