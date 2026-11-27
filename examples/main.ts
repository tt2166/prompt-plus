import '../src/style.css';
import { createPromptBox, definePromptBox, type PromptBoxElement } from '../src/index.js';
import { familyPreset } from '../src/presets/family/index.js';

definePromptBox({ preset: familyPreset });

const output = document.getElementById('output');
const show = (markdown: string): void => {
  if (output) output.textContent = markdown;
};

const element = document.getElementById('element') as PromptBoxElement | null;
element?.addEventListener('prompt-change', (event) => show(event.detail.markdown));
element?.addEventListener('prompt-submit', (event) => show(`Submitted:\n${event.detail.markdown}`));

const host = document.getElementById('function');
if (host) {
  const box = createPromptBox(host, {
    preset: familyPreset,
    value: 'Paint :who[Kai] in his :outfit[rainy day]{who=kai} outfit at :lighting[dusk].',
    onChange: show,
    onSubmit: (markdown) => show(`Submitted:\n${markdown}`),
  });
  void box.ready.then(() => show(box.value()));
}
