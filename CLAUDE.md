# Working on Prompt+

A framework-free TypeScript component library: a prompt box that turns words into prompt extensions, with a prediction engine and picker controls.

## Words
- **Prompt extension**: one item in the prompt, stored as a Markdown directive (`:kind[label]`). It has a badge and a popover. Say "prompt extension" (or "extension"), not "tag" or "block".
- **Badge**: the pill in the text (`pp-badge`, `core/badge.ts`).
- **Popover**: the panel that opens from a badge (`pp-popover`, `PopoverLayer` in `core/popover-layer.ts`). It shows the kind's **control** (`src/controls/`). It is used by T's portfolio (`tt2166/tt`) through the `source` export condition.

## Rules
- No comments in code (TypeScript or CSS). Clear names instead. Explanations go in the README.
- Strict TypeScript, no `any`. Every public type is exported from `src/index.ts`. The preset types live in `src/types.ts`; a type that describes one module (`PromptBox`, `Catalog`, `Control`) lives with that module.
- No UI libraries and no network requests at run time. Run-time dependencies are only the headless engines in `package.json`, pinned to exact versions; check a new one's licence first (no AGPL or GPL) and list it in `THIRD-PARTY.md`.
- Nothing in `src/core/` or `src/controls/` may name a preset's kinds or options. Preset data, pictures and wardrobes live in `src/presets/<name>/` and reach the core only through the `Preset` object.
- Class names are BEM under `pp-`. Custom properties start with `--pp-`. State goes on `data-state`, look on `data-*` attributes.
- Every listener, badge and popover a box adds is removed by `destroy()`.
- Check every text colour against WCAG AA (4.5 : 1 under 24px).

## Build and check
- `npm ci`, then `npm run check` (type check and `tools/check.mjs`) and `npm run build`.
- In a Claude cloud session npm needs: `export NO_PROXY=localhost no_proxy=localhost npm_config_noproxy=localhost npm_config_cafile=/root/.ccr/ca-bundle.crt PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1`.
