export function sentenceCase(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export const escapeForPattern = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const SENTENCE_END = /[.!?]["'”’)\]]*\s*$/;

export function startsSentence(before: string): boolean {
  return before.trim() === '' || SENTENCE_END.test(before);
}
