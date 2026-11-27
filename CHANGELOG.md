# Changelog

## 0.1.0

- First release, moved out of T's portfolio.
- `createPromptBox(host, options)` and the `<prompt-box>` custom element (`definePromptBox`), with typed `prompt-change`, `prompt-submit` and `prompt-ready` events.
- Presets: tag kinds, starting prompt, extra training sentences, art and wardrobe are now data passed in, not built in. The family example moves to `predictive-prompt-box/presets/family`.
- New kind fields: `follows` (a tag that belongs to another tag, such as an outfit to a person) and `onlyWith` (show a kind in the + menu only with a given intent).
- `createWardrobe` builds the wardrobe control's data from plain racks and sets.
- Ctrl/⌘ + Enter submits.
