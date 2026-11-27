import { copyFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

const here = import.meta.dirname;
const external = [/^@milkdown\//, /^remark-directive/, /^@willwade\/ppmpredictor/, /^p5\.brush/];

const copyStyles = (): Plugin => ({
  name: 'ppb-copy-styles',
  apply: 'build',
  closeBundle() {
    mkdirSync(resolve(here, 'dist'), { recursive: true });
    copyFileSync(resolve(here, 'src/style.css'), resolve(here, 'dist/style.css'));
  },
});

export default defineConfig(({ mode }) =>
  mode === 'example'
    ? { root: resolve(here, 'examples'), base: './', resolve: { conditions: ['source'] }, build: { outDir: resolve(here, 'dist-example'), emptyOutDir: true } }
    : {
        root: resolve(here, 'examples'),
        resolve: { conditions: ['source'] },
        publicDir: false,
        build: {
          outDir: resolve(here, 'dist'),
          emptyOutDir: true,
          target: 'es2022',
          lib: {
            entry: { index: resolve(here, 'src/index.ts'), 'presets/family': resolve(here, 'src/presets/family/index.ts') },
            formats: ['es'],
          },
          rolldownOptions: { external },
        },
        plugins: [copyStyles()],
      },
);
