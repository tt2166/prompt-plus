import { PLAIN_WORDS } from '../model/words.js';
import type { ExtensionKind, ExtensionOption } from '../types.js';
import type { Catalog } from './catalog.js';

interface Phrase {
  readonly text: string;
  readonly display: string;
  readonly kind: ExtensionKind;
  readonly option: ExtensionOption;
  readonly isLabel: boolean;
}

export interface ExtensionSuggestion {
  readonly type: 'extension';
  readonly kind: ExtensionKind;
  readonly option: ExtensionOption;
  readonly matched: number;
  readonly completion: string;
}

export interface WordSuggestion {
  readonly type: 'word';
  readonly text: string;
  readonly after?: string;
  readonly matched: number;
  readonly completion: string;
}

export interface FixSuggestion {
  readonly type: 'fix';
  readonly text: string;
  readonly matched: number;
  readonly completion: string;
}

export type Suggestion = ExtensionSuggestion | WordSuggestion | FixSuggestion;

const MAX_RESULTS = 6;
const MAX_TAIL_WORDS = 4;
const STRONG_LABEL_LENGTH = 3;
const STRONG_ALIAS_LENGTH = 4;

export const BADGE_BOUNDARY = '￼';

const escapeForPattern = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function tails(segment: string): ReadonlyArray<string> {
  const starts: number[] = [];
  for (let index = 0; index < segment.length; index += 1) {
    const current = segment[index] ?? '';
    const previous = index === 0 ? ' ' : (segment[index - 1] ?? ' ');
    if (!/\s/.test(current) && /[\s(]/.test(previous)) starts.push(index);
  }
  return starts.slice(-MAX_TAIL_WORDS).map((start) => segment.slice(start));
}

export interface WordEngine {
  completeWord(typed: string, before: string): string | null;
  fixWord(typed: string, before: string): string | null;
  nextWord(before: string): string | null;
  phrase(before: string, first: string): ReadonlyArray<string>;
  guesses(before: string, prefix: string, count: number): ReadonlyArray<string>;
}

const PHRASES_OF_WORDS: ReadonlyArray<string> = PLAIN_WORDS.filter((entry) => entry.includes(' '));

const ABBREVIATION_BEFORE = /\b(?:mr|mrs|ms|dr|st|prof|sr|jr|vs|etc|e\.g|i\.e|no|approx)\.\s+$/i;

const startsSentence = (lead: string, paragraphStart: boolean): boolean => (paragraphStart && /^[\s"'(\[\u201c\u2018]*$/.test(lead)) || (/[.!?]["')\]\u201d\u2019]?\s+["'(\[\u201c\u2018]?$/.test(lead) && !ABBREVIATION_BEFORE.test(lead));

const insideCode = (segment: string): boolean => /[@/#\\:_\d]|[A-Za-z]\.[A-Za-z]/.test(/\S*$/.exec(segment)?.[0] ?? '');

function cased(word: string, typed: string, sentenceStart: boolean): string {
  if ((typed.match(/[A-Z]/g) ?? []).length > 1 && typed === typed.toUpperCase()) return word.toUpperCase();
  const first = typed[0] ?? '';
  return sentenceStart || first !== first.toLowerCase() ? word.charAt(0).toUpperCase() + word.slice(1) : word;
}

export interface QuickChoices {
  readonly matched: number;
  readonly words: ReadonlyArray<string>;
}

const QUICK_COUNT = 3;

export function quickChoices(segment: string, words: WordEngine | null, paragraphStart: boolean): QuickChoices {
  if (!words || /[^A-Za-z'\s]$/.test(segment) || insideCode(segment)) return { matched: 0, words: [] };
  const typed = /[A-Za-z']+$/.exec(segment)?.[0] ?? '';
  const lead = segment.slice(0, segment.length - typed.length);
  if (typed === '' && lead.trim() !== '' && !/\s$/.test(lead)) return { matched: 0, words: [] };
  const sentenceStart = startsSentence(lead, paragraphStart);
  const fixed = typed.length > 1 ? words.fixWord(typed, lead) : null;
  const found = [...(fixed ? [fixed] : []), ...words.guesses(lead, typed, QUICK_COUNT + 1)]
    .filter((word, index, all) => word.toLowerCase() !== typed.toLowerCase() && all.findIndex((other) => other.toLowerCase() === word.toLowerCase()) === index)
    .slice(0, QUICK_COUNT)
    .map((word) => cased(word, typed, sentenceStart));
  return { matched: typed.length, words: found };
}

export interface Matcher {
  readonly pattern: RegExp;
  phraseFor(text: string): { readonly kind: ExtensionKind; readonly option: ExtensionOption } | undefined;
  suggest(segment: string, words: WordEngine | null, paragraphStart: boolean): ReadonlyArray<Suggestion>;
}

export function createMatcher(catalog: Catalog): Matcher {
  const phrases: ReadonlyArray<Phrase> = catalog.kinds.flatMap((kind) =>
    kind.options.flatMap((option) => [
      { text: option.label.toLowerCase(), display: option.label, kind, option, isLabel: true },
      ...option.aliases.map((alias) => ({ text: alias.toLowerCase(), display: alias, kind, option, isLabel: false })),
    ]),
  );
  const byText = new Map<string, Phrase>();
  for (const phrase of phrases) if (!byText.has(phrase.text)) byText.set(phrase.text, phrase);
  const alternation = [...byText.keys()]
    .sort((first, second) => second.length - first.length)
    .map(escapeForPattern)
    .join('|');
  const pattern = new RegExp(`(^|[\\s(${BADGE_BOUNDARY}])(${alternation || '(?!)'})([\\s.,;:!?)])$`, 'i');
  const extensionMatches = (tail: string, singleWord: boolean): ReadonlyArray<ExtensionSuggestion> => {
    const wanted = tail.toLowerCase();
    const ranked: Array<{ readonly rank: number; readonly suggestion: ExtensionSuggestion }> = [];
    const seen = new Set<string>();
    const add = (phrase: Phrase, rank: number, completion: string): void => {
      const key = `${phrase.kind.id}:${phrase.option.value}`;
      if (seen.has(key)) return;
      seen.add(key);
      ranked.push({ rank, suggestion: { type: 'extension', kind: phrase.kind, option: phrase.option, matched: tail.length, completion } });
    };
    for (const phrase of phrases) if (phrase.isLabel && phrase.text.startsWith(wanted)) add(phrase, 0, phrase.display.slice(tail.length));
    for (const phrase of phrases) if (!phrase.isLabel && phrase.text.startsWith(wanted)) add(phrase, 1, phrase.display.slice(tail.length));
    if (singleWord && wanted.length >= 3) {
      for (const phrase of phrases) if (phrase.isLabel && phrase.text.includes(` ${wanted}`)) add(phrase, 2, '');
    }
    return ranked.sort((first, second) => first.rank - second.rank).map((entry) => entry.suggestion);
  };

  const suggest = (segment: string, words: WordEngine | null, paragraphStart: boolean): ReadonlyArray<Suggestion> => {
    if (segment.length === 0) return [];
    if (/\s$/.test(segment)) {
      const next = /[A-Za-z'] $/.test(segment) ? words?.nextWord(segment) : null;
      if (!next || !words) return [];
      const after = words.phrase(segment, next).join(' ');
      return [{ type: 'word', text: next, matched: 0, completion: next, ...(after ? { after } : {}) }];
    }
    const typedWord = /[A-Za-z']+$/.exec(segment)?.[0] ?? '';
    let wordGuess: string | null | undefined;
    const agreesWithWord = (label: string, wanted: string): boolean => {
      if (wordGuess === undefined) wordGuess = words && typedWord ? words.completeWord(typedWord, segment.slice(0, segment.length - typedWord.length)) : null;
      if (!wordGuess) return true;
      const guess = wordGuess.toLowerCase();
      return label.split(' ').some((part) => part.startsWith(wanted) && part === guess);
    };
    const candidates = tails(segment);
    let looseExtensions: ReadonlyArray<ExtensionSuggestion> = [];
    for (const tail of candidates) {
      const singleWord = !/\s/.test(tail);
      if (singleWord && tail.length < 2) continue;
      const extensions = extensionMatches(tail, singleWord);
      if (extensions.length === 0) continue;
      const wanted = tail.toLowerCase();
      const strong = extensions.some((extension) => {
        const label = extension.option.label.toLowerCase();
        if (label === wanted || extension.option.aliases.includes(wanted)) return true;
        if (extension.completion.length === 0) return false;
        if (!(label.startsWith(wanted) ? wanted.length >= STRONG_LABEL_LENGTH : wanted.length >= STRONG_ALIAS_LENGTH)) return false;
        return !singleWord || agreesWithWord(label, wanted);
      });
      if (strong) return extensions.slice(0, MAX_RESULTS);
      if (tail.length >= STRONG_ALIAS_LENGTH) looseExtensions = extensions.slice(0, MAX_RESULTS);
    }
    for (const tail of candidates) {
      if (tail.length < 3 || !/\s/.test(tail)) continue;
      const wanted = tail.toLowerCase();
      const phrase = PHRASES_OF_WORDS.find((entry) => entry.startsWith(wanted) && entry.length > wanted.length);
      if (!phrase) continue;
      const text = cased(phrase, tail, startsSentence(segment.slice(0, segment.length - tail.length), paragraphStart));
      return [{ type: 'word', text, matched: tail.length, completion: text.slice(tail.length) }];
    }
    const typed = /[A-Za-z']+$/.exec(segment)?.[0];
    if (!typed || !words || insideCode(segment)) return looseExtensions;
    const lead = segment.slice(0, segment.length - typed.length);
    const sentenceStart = startsSentence(lead, paragraphStart);
    const completed = words.completeWord(typed, lead);
    if (completed) {
      const text = cased(completed, typed, sentenceStart);
      const after = words.phrase(lead, text).join(' ');
      return [{ type: 'word', text, matched: typed.length, completion: text.slice(typed.length), ...(after ? { after } : {}) }];
    }
    if (looseExtensions.length > 0) return looseExtensions;
    if (/^i(?:'[a-z]+)?$/.test(typed)) return [{ type: 'fix', text: `I${typed.slice(1)}`, matched: typed.length, completion: '' }];
    const fixed = words.fixWord(typed, lead);
    return fixed ? [{ type: 'fix', text: cased(fixed, typed, sentenceStart), matched: typed.length, completion: '' }] : [];
  };

  return {
    pattern,
    phraseFor: (text) => byText.get(text.toLowerCase()),
    suggest,
  };
}
