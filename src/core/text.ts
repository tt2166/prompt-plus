export function sentenceCase(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const SENTENCE_END = /[.!?]["'”’)\]]*\s*$/;

export function startsSentence(before: string): boolean {
  return before.trim() === '' || SENTENCE_END.test(before);
}
