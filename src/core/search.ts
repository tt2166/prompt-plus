import { PLAIN_WORDS } from '../model/words.js';
import type { ExtensionKind, ExtensionOption } from '../types.js';
import type { Catalog } from './catalog.js';
import { escapeForPattern, sentenceCase } from './text.js';

interface Phrase {
  readonly text: string;
  readonly display: string;
  readonly kind: ExtensionKind;
  readonly option: ExtensionOption;
  readonly isLabel: boolean;
}

interface KindWord {
  readonly text: string;
  readonly display: string;
  readonly kind: ExtensionKind;
}

export interface ExtensionSuggestion {
  readonly type: 'extension';
  readonly kind: ExtensionKind;
  readonly option: ExtensionOption | null;
  readonly matched: number;
  readonly completion: string;
  readonly takesEnter: boolean;
}

interface Match {
  readonly suggestion: ExtensionSuggestion;
  readonly text: string;
  readonly isLabel: boolean;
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
const LOOSE_LENGTH = 3;
const CONTINUED_LENGTH = 4;

export const BADGE_BOUNDARY = '￼';
export const WORD_END = /[\s.,;:!?)]/;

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
}

const PHRASES_OF_WORDS: ReadonlyArray<string> = PLAIN_WORDS.filter((entry) => entry.includes(' '));

const ABBREVIATION_BEFORE = /\b(?:mr|mrs|ms|dr|st|prof|sr|jr|vs|etc|e\.g|i\.e|no|approx)\.\s+$/i;

const startsSentence = (lead: string, paragraphStart: boolean): boolean => (paragraphStart && /^[\s"'(\[\u201c\u2018]*$/.test(lead)) || (/[.!?]["')\]\u201d\u2019]?\s+["'(\[\u201c\u2018]?$/.test(lead) && !ABBREVIATION_BEFORE.test(lead));

const insideCode = (segment: string): boolean => /[@/#\\:_\d]|[A-Za-z]\.[A-Za-z]/.test(/\S*$/.exec(segment)?.[0] ?? '');

function cased(word: string, typed: string, sentenceStart: boolean): string {
  if ((typed.match(/[A-Z]/g) ?? []).length > 1 && typed === typed.toUpperCase()) return word.toUpperCase();
  const first = typed[0] ?? '';
  return sentenceStart || first !== first.toLowerCase() ? sentenceCase(word) : word;
}

export interface Matcher {
  readonly pattern: RegExp;
  phraseFor(text: string): { readonly kind: ExtensionKind; readonly option: ExtensionOption } | undefined;
  suggest(segment: string, words: WordEngine, paragraphStart: boolean): ReadonlyArray<Suggestion>;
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
  const pattern = new RegExp(`(^|[\\s(${BADGE_BOUNDARY}])(${alternation || '(?!)'})(${WORD_END.source})$`, 'i');
  const kindWords: ReadonlyArray<KindWord> = catalog.kinds.flatMap((kind) =>
    [kind.title, ...(kind.keywords ?? [])].map((word) => ({ text: word.toLowerCase(), display: word.toLowerCase(), kind })),
  );
  const extensionMatches = (tail: string, singleWord: boolean, takesEnter: boolean): ReadonlyArray<Match> => {
    const wanted = tail.toLowerCase();
    const ranked: Array<{ readonly rank: number; readonly match: Match }> = [];
    const seen = new Set<string>();
    const add = (key: string, rank: number, match: Match): void => {
      if (seen.has(key)) return;
      seen.add(key);
      ranked.push({ rank, match });
    };
    const optionMatch = (phrase: Phrase, rank: number, completion: string): void =>
      add(`${phrase.kind.id}:${phrase.option.value}`, rank, { text: phrase.text, isLabel: phrase.isLabel, suggestion: { type: 'extension', kind: phrase.kind, option: phrase.option, matched: tail.length, completion, takesEnter } });
    for (const phrase of phrases) if (phrase.isLabel && phrase.text.startsWith(wanted)) optionMatch(phrase, 0, phrase.display.slice(tail.length));
    for (const phrase of phrases) if (!phrase.isLabel && phrase.text.startsWith(wanted)) optionMatch(phrase, 1, phrase.display.slice(tail.length));
    if (singleWord && wanted.length >= 3) {
      for (const phrase of phrases) if (phrase.isLabel && phrase.text.includes(` ${wanted}`)) optionMatch(phrase, 2, '');
    }
    for (const word of kindWords) {
      if (word.text.startsWith(wanted)) add(`${word.kind.id}:`, 3, { text: word.text, isLabel: false, suggestion: { type: 'extension', kind: word.kind, option: null, matched: tail.length, completion: word.display.slice(tail.length), takesEnter: false } });
    }
    return ranked.sort((first, second) => first.rank - second.rank).map((entry) => entry.match);
  };
  const suggestionsOf = (matches: ReadonlyArray<Match>): ReadonlyArray<ExtensionSuggestion> => matches.slice(0, MAX_RESULTS).map((match) => match.suggestion);

  const continuations = (segment: string): ReadonlyArray<ExtensionSuggestion> => {
    for (const tail of tails(segment)) {
      const words = tail.trim();
      if (words.length < CONTINUED_LENGTH && !/\s/.test(words)) continue;
      const matches = extensionMatches(tail, false, false).filter((match) => match.text.length > tail.length);
      if (matches.length > 0) return suggestionsOf(matches);
    }
    return [];
  };

  const suggest = (segment: string, words: WordEngine, paragraphStart: boolean): ReadonlyArray<Suggestion> => {
    if (segment.length === 0) return [];
    if (/\s$/.test(segment)) {
      const continued = /[A-Za-z'] $/.test(segment) ? continuations(segment) : [];
      const next = /[A-Za-z'] $/.test(segment) ? words.nextWord(segment) : null;
      const after = next ? words.phrase(segment, next).join(' ') : '';
      const nextWord: ReadonlyArray<Suggestion> = next ? [{ type: 'word', text: next, matched: 0, completion: next, ...(after ? { after } : {}) }] : [];
      return [...continued, ...nextWord];
    }
    const typed = /[A-Za-z']+$/.exec(segment)?.[0] ?? '';
    const lead = segment.slice(0, segment.length - typed.length);
    let wordGuess: string | null | undefined;
    const completedWord = (): string | null => {
      if (wordGuess === undefined) wordGuess = typed ? words.completeWord(typed, lead) : null;
      return wordGuess;
    };
    const agreesWithWord = (text: string, wanted: string): boolean => {
      const guess = completedWord()?.toLowerCase();
      return !guess || text.split(' ').some((part) => part.startsWith(wanted) && part === guess);
    };
    const candidates = tails(segment);
    let looseExtensions: ReadonlyArray<ExtensionSuggestion> = [];
    for (const tail of candidates) {
      const singleWord = !/\s/.test(tail);
      if (singleWord && tail.length < 2) continue;
      const matches = extensionMatches(tail, singleWord, true);
      if (matches.length === 0) continue;
      const wanted = tail.toLowerCase();
      const strong = matches.some((match) => {
        if (match.text === wanted) return true;
        if (match.suggestion.completion.length === 0) return false;
        if (wanted.length < (match.isLabel ? STRONG_LABEL_LENGTH : STRONG_ALIAS_LENGTH)) return false;
        return !singleWord || agreesWithWord(match.text, wanted);
      });
      if (strong) return suggestionsOf(matches);
      if (tail.length >= LOOSE_LENGTH && looseExtensions.length === 0) looseExtensions = suggestionsOf(matches).map((suggestion) => ({ ...suggestion, takesEnter: false }));
    }
    for (const tail of candidates) {
      if (tail.length < 3 || !/\s/.test(tail)) continue;
      const wanted = tail.toLowerCase();
      const phrase = PHRASES_OF_WORDS.find((entry) => entry.startsWith(wanted) && entry.length > wanted.length);
      if (!phrase) continue;
      const text = cased(phrase, tail, startsSentence(segment.slice(0, segment.length - tail.length), paragraphStart));
      return [{ type: 'word', text, matched: tail.length, completion: text.slice(tail.length) }, ...looseExtensions];
    }
    if (!typed || insideCode(segment)) return looseExtensions;
    const sentenceStart = startsSentence(lead, paragraphStart);
    const completed = completedWord();
    if (completed) {
      const text = cased(completed, typed, sentenceStart);
      const after = words.phrase(lead, text).join(' ');
      return [{ type: 'word', text, matched: typed.length, completion: text.slice(typed.length), ...(after ? { after } : {}) }, ...looseExtensions];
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
