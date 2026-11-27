# Contributing

Thank you for helping.

1. Open an issue first for anything larger than a small fix, so we can agree on the shape.
2. `npm ci`, then work on a branch.
3. Keep to the rules in `CLAUDE.md`: strict types, no comments, no UI libraries, preset data out of the core.
4. Run `npm run check` and `npm run build` before you open a pull request, and try the change on the example page (`npm run dev`), with a keyboard too.
5. Describe what changed and why in the pull request, in plain words.

New extension kinds, pictures or wardrobes belong in a preset, not in `src/core/` or `src/controls/`.
