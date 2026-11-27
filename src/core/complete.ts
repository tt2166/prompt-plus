import { createErrorTolerantPredictor, type Predictor } from '@willwade/ppmpredictor';

import { EVERYDAY_SENTENCES, TRAINING_PROMPTS } from '../model/corpus.js';
import { GENERAL_WORDS } from '../model/lexicon.js';
import { PROMPT_WORDS } from '../model/vocabulary.js';
import { PLAIN_WORDS } from '../model/words.js';

export interface CompleterTuning {
  readonly completeConfidence: number;
  readonly confidenceByLength: ReadonlyArray<number>;
  readonly nextConfidence: number;
  readonly discount: number;
  readonly evidenceWeight: number;
  readonly phraseConfidence: number;
  readonly typoWeight: number;
  readonly phraseLength: number;
  readonly unigramFromData: boolean;
  readonly determinerClash: number;
}

const DEFAULT_TUNING: CompleterTuning = {
  completeConfidence: 0.5,
  confidenceByLength: [0.7, 0.6, 0.5],
  nextConfidence: 0.5,
  phraseConfidence: 0.5,
  typoWeight: 5,
  phraseLength: 3,
  discount: 0.75,
  evidenceWeight: 100,
  unigramFromData: false,
  determinerClash: 0.02,
};

const START = '^';
const UNIGRAM_KEY = '*';
const UNSEEN_SHARE = 0.05;
const MAX_ORDER = 3;
const INDEX_KEY_LENGTH = 2;
const MAX_CANDIDATES = 200;
const DOMAIN_BOOST = 6;
const DOMAIN_DEFAULT_RANK = 1500;
const UNKNOWN_WORD_CHANCE = 1e-7;
const LEARN_DELAY_MS = 500;
const START_DELAY_MS = 700;
const FIX_MIN_LENGTH = 4;
const FIX_LONG_WORD = 7;
const SHORT_FIX_RANK = 300;
const DOUBLING_ENDINGS = new Set(['ing', 'ed', 'er', 'ers', 'est']);
const WORD_ENDINGS = ['s', 'es', 'ed', 'ing', 'er', 'ers', 'est', 'ly', 'ness', 'ful', 'less'];
const FIX_SHORT_BUDGET = 1;
const FIX_LONG_BUDGET = 1.8;
const SWAP_COST = 0.6;
const DOUBLED_LETTER_COST = 0.6;
const GAP_COST = 0.9;
const WRONG_LETTER_COST = 1;
const NEXT_KEY_COST = 0.7;
const AGREES = 8;
const DISAGREES = 0.02;

const MANY = new Set(['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'many', 'several', 'few', 'these', 'those', 'both', 'various', 'numerous', 'multiple']);
const ONE = new Set(['a', 'an', 'one', 'this', 'that', 'each', 'every', 'another']);
const PLAIN_VERB_NEXT = new Set(['to', 'will', 'would', 'can', 'could', 'should', 'must', 'may', 'might', 'shall', 'do', 'does', 'did', "don't", "doesn't", "didn't", "can't", "won't", "wouldn't", "couldn't", "shouldn't", "let's"]);

const CALENDAR_NAMES = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday', 'january', 'february', 'april', 'june', 'july', 'august', 'september', 'october', 'november', 'december', 'christmas', 'easter', 'english', 'american', 'british', 'australian', 'european', 'french', 'german', 'spanish', 'italian', 'japanese', 'chinese'];

const DETERMINERS = new Set(['the', 'a', 'an', 'my', 'your', 'our', 'their', 'every']);
const NEVER_AFTER_DETERMINER = new Set(['were', 'was', 'would', 'will', 'could', 'should', 'shall', 'might', 'must', 'can', 'is', 'are', 'am', 'be', 'been', 'being', 'had', 'has', 'have', 'did', 'does', 'do', 'went', 'he', 'she', 'they', 'we', 'i', 'you', 'him', 'them', 'me', 'us', 'the', 'a', 'an', 'to', 'of', 'and', 'or', 'but', 'if', 'when', 'where', 'what', 'who', 'which', 'why', 'how', 'then', 'than', 'with', 'from', 'into', 'onto', 'upon', 'not', 'very', 'too', 'also', 'just', 'there', 'here', 'would', 'wasn\'t', 'weren\'t', 'won\'t', 'don\'t', 'didn\'t', 'isn\'t', 'aren\'t', 'can\'t', 'couldn\'t', 'wouldn\'t', 'shouldn\'t', 'it\'s', 'i\'m', 'you\'re', 'we\'re', 'they\'re', 'he\'s', 'she\'s', 'that\'s', 'there\'s', 'i\'ll', 'you\'ll', 'we\'ll', 'i\'ve', 'you\'ve', 'we\'ve', 'i\'d', 'you\'d']);

const ABBREVIATION = /\b(mr|mrs|ms|dr|st|prof|sr|jr|vs|etc|e\.g|i\.e|approx)\./gi;

const GREETINGS = new Set(['hey', 'hi', 'hello', 'oh', 'ok', 'okay', 'yes', 'yeah', 'wow', 'anyway']);

const QUANTIFIERS = new Set(['any', 'some', 'each', 'this', 'these', 'those', 'his', 'its', 'every', 'the', 'a', 'an', 'my', 'your', 'our', 'their']);
const PRONOUNS = new Set(['i', 'he', 'she', 'we', 'they', 'him', 'her', 'them', 'me', 'us', "he's", "he'll", "she's", "they're", "we're", "i'm", "i'll", "you're"]);

const wordsIn = (text: string): string[] => text.toLowerCase().replace(/[‘’]/g, "'").match(/[a-z]+(?:'[a-z]+)?/g) ?? [];

const KEY_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const KEY_PLACE = new Map<string, readonly [number, number]>(KEY_ROWS.flatMap((keys, row) => [...keys].map((key, column) => [key, [row, column + row * 0.5] as const])));

function nextKeys(first: string, second: string): boolean {
  const one = KEY_PLACE.get(first);
  const two = KEY_PLACE.get(second);
  if (!one || !two) return false;
  return Math.abs(one[0] - two[0]) <= 1 && Math.abs(one[1] - two[1]) <= 1;
}

function typoCost(typed: string, word: string): number {
  const rows = typed.length + 1;
  const columns = word.length + 1;
  const table: number[][] = Array.from({ length: rows }, () => new Array<number>(columns).fill(0));
  const at = (row: number, column: number): number => table[row]?.[column] ?? 0;
  const set = (row: number, column: number, value: number): void => {
    const line = table[row];
    if (line) line[column] = value;
  };
  const gap = (text: string, position: number): number => (text[position] === text[position - 1] || text[position] === text[position + 1] ? DOUBLED_LETTER_COST : GAP_COST);
  for (let row = 1; row < rows; row += 1) set(row, 0, at(row - 1, 0) + gap(typed, row - 1));
  for (let column = 1; column < columns; column += 1) set(0, column, at(0, column - 1) + gap(word, column - 1));
  for (let row = 1; row < rows; row += 1) {
    for (let column = 1; column < columns; column += 1) {
      const same = typed[row - 1] === word[column - 1];
      const replaceCost = same ? 0 : nextKeys(typed[row - 1] ?? '', word[column - 1] ?? '') ? NEXT_KEY_COST : WRONG_LETTER_COST;
      let best = Math.min(at(row - 1, column) + gap(typed, row - 1), at(row, column - 1) + gap(word, column - 1), at(row - 1, column - 1) + replaceCost);
      const swapped = row > 1 && column > 1 && typed[row - 1] === word[column - 2] && typed[row - 2] === word[column - 1];
      if (swapped) best = Math.min(best, at(row - 2, column - 2) + SWAP_COST);
      set(row, column, best);
    }
  }
  return at(rows - 1, columns - 1);
}

interface Context {
  counts: Map<string, number>;
  total: number;
  kept: number;
  cutoff: number;
}

class Ngrams {
  readonly vocabulary = new Set<string>();
  private readonly contexts = new Map<string, Context>();
  private readonly seen = new Set<string>();

  load(vocabulary: string, lines: string, step: number): void {
    const words = vocabulary.trim().split(' ');
    for (const entry of words) this.vocabulary.add(entry);
    const word = (id: string): string => words[parseInt(id, 36)] ?? '';
    const count = (code: string): number => Math.pow(step, parseInt(code, 36));
    for (const line of lines.split('\n')) {
      const parts = line.split(' ');
      const ids = parts[0];
      if (!ids || parts.length < 4) continue;
      const counts = new Map<string, number>();
      let kept = 0;
      let cutoff = Infinity;
      for (let position = 2; position + 1 < parts.length; position += 2) {
        const value = count(parts[position + 1] ?? '0');
        counts.set(word(parts[position] ?? ''), value);
        kept += value;
        cutoff = Math.min(cutoff, value);
      }
      const total = count(parts[1] ?? '0');
      this.contexts.set(ids.split('.').map(word).join('_'), { counts, total: Math.max(total, kept), kept, cutoff: kept < total ? cutoff : Infinity });
    }
  }

  add(sentence: ReadonlyArray<string>, weight: number, once: boolean): void {
    for (let position = 1; position < sentence.length; position += 1) {
      const word = sentence[position] ?? '';
      for (let order = 1; order <= MAX_ORDER && position - order >= 0; order += 1) {
        const key = sentence.slice(position - order, position).join('_');
        const mark = `${key}>${word}`;
        if (once && this.seen.has(mark)) continue;
        this.seen.add(mark);
        const context = this.contexts.get(key) ?? { counts: new Map<string, number>(), total: 0, kept: 0, cutoff: Infinity };
        context.counts.set(word, (context.counts.get(word) ?? 0) + weight);
        context.total += weight;
        context.kept += weight;
        this.contexts.set(key, context);
      }
    }
  }

  get(key: string): Context | undefined {
    return this.contexts.get(key);
  }

  has(word: string): boolean {
    return this.vocabulary.has(word) || this.contexts.has(word);
  }
}

export interface CompleterSources {
  readonly labels?: ReadonlyArray<string>;
  readonly corpus?: ReadonlyArray<string>;
}

function rankedWords(labels: ReadonlyArray<string>): string[] {
  const general = new Map<string, number>();
  GENERAL_WORDS.forEach((word, index) => general.set(word, index + 1));
  const domain = new Set<string>([
    ...PROMPT_WORDS,
    ...labels.flatMap((label) => wordsIn(label)),
    ...PLAIN_WORDS.filter((entry) => !entry.includes(' ')),
  ]);
  const weight = new Map<string, number>(general);
  for (const word of domain) {
    if (word.length < 3) continue;
    const rank = general.get(word);
    weight.set(word, rank === undefined ? DOMAIN_DEFAULT_RANK : Math.min(rank / DOMAIN_BOOST, DOMAIN_DEFAULT_RANK));
  }
  return [...weight.entries()].sort((first, second) => first[1] - second[1]).map((entry) => entry[0]);
}

interface History {
  readonly keys: ReadonlyArray<string>;
  readonly previous: string;
}

export class Completer {
  private readonly tuning: CompleterTuning;
  private readonly words: ReadonlyArray<string>;
  private readonly rank = new Map<string, number>();
  private readonly index = new Map<string, number[]>();
  private readonly model = new Ngrams();
  private readonly proper = new Set<string>();
  private readonly apostrophes = new Map<string, string>();
  private readonly harmonic: number;
  private predictor: Predictor | null = null;
  private alive = true;
  private startTimer = 0;
  private learnTimer = 0;
  private readonly started: Promise<void>;
  private resolveStart: () => void = () => undefined;

  private readonly corpus: ReadonlyArray<string>;

  constructor(sources: CompleterSources = {}, tuning: Partial<CompleterTuning> = {}) {
    this.corpus = sources.corpus ?? [];
    this.tuning = { ...DEFAULT_TUNING, ...tuning };
    this.words = rankedWords(sources.labels ?? []);
    this.harmonic = Math.log(this.words.length) + 0.5772;
    this.words.forEach((word, position) => {
      this.rank.set(word, position + 1);
      for (const key of new Set([word.slice(0, 1), word.slice(0, INDEX_KEY_LENGTH)])) {
        const bucket = this.index.get(key);
        if (bucket) bucket.push(position);
        else this.index.set(key, [position]);
      }
    });
    this.started = new Promise((resolve) => {
      this.resolveStart = resolve;
    });
    this.startTimer = window.setTimeout(() => void this.start(), START_DELAY_MS);
  }

  whenReady(): Promise<void> {
    return this.started;
  }

  completeWord(typed: string, before: string): string | null {
    const prefix = typed.toLowerCase();
    const history = this.history(before);
    let best = '';
    let bestChance = 0;
    let total = 0;
    for (const word of this.candidates(prefix, history)) {
      const value = this.chance(word, history);
      total += value;
      if (value > bestChance) {
        best = word;
        bestChance = value;
      }
    }
    if (!best || best === prefix || total === 0) return null;
    const needed = this.tuning.confidenceByLength[Math.min(prefix.length, this.tuning.confidenceByLength.length) - 1] ?? this.tuning.completeConfidence;
    return bestChance / total >= needed ? this.natural(best) : null;
  }

  nextWord(before: string): string | null {
    const history = this.history(before);
    let best = '';
    let bestChance = this.tuning.nextConfidence;
    for (const word of this.followers(history)) {
      const value = this.chance(word, history);
      if (value >= bestChance) {
        best = word;
        bestChance = value;
      }
    }
    return best ? this.natural(best) : null;
  }

  phrase(before: string, first: string): string[] {
    const extra: string[] = [];
    let text = `${before}${first} `;
    while (extra.length < this.tuning.phraseLength) {
      const history = this.history(text);
      const longer = history.keys.slice(1).map((key) => this.model.get(key)).filter((context) => context !== undefined);
      let best = '';
      let bestChance = this.tuning.phraseConfidence;
      for (const word of this.followers(history)) {
        if (!longer.some((context) => context.counts.has(word))) continue;
        const value = this.chance(word, history);
        if (value >= bestChance) {
          best = word;
          bestChance = value;
        }
      }
      if (!best) break;
      extra.push(this.natural(best));
      text += `${best} `;
    }
    return extra;
  }

  guesses(before: string, prefix: string, count: number): string[] {
    const history = this.history(before);
    return [...this.candidates(prefix.toLowerCase(), history)]
      .filter((word) => /^[a-z']+$/.test(word))
      .map((word) => [word, this.chance(word, history)] as const)
      .sort((first, second) => second[1] - first[1])
      .slice(0, count)
      .map((entry) => this.natural(entry[0]));
  }

  fixWord(typed: string, before = ''): string | null {
    const wrong = typed.toLowerCase();
    if (!this.predictor || this.isWord(wrong)) return null;
    const restored = this.apostrophes.get(wrong);
    if (restored) return this.natural(restored);
    if (this.isWordForm(wrong)) return null;
    if (wrong.includes("'") || this.startingWith(wrong).length > 0) return null;
    if (wrong.length < FIX_MIN_LENGTH) return this.shortFix(wrong, before);
    const budget = wrong.length >= FIX_LONG_WORD ? FIX_LONG_BUDGET : FIX_SHORT_BUDGET;
    const history = this.history(before);
    let best = '';
    let bestCost = Infinity;
    const nearby = new Set<string>(this.predictor.predictWordCompletion(wrong).map((candidate) => candidate.text));
    for (let position = 0; position < wrong.length; position += 1) {
      nearby.add(wrong.slice(0, position) + wrong.slice(position + 1));
      nearby.add(wrong.slice(0, position) + wrong.charAt(position + 1) + wrong.charAt(position) + wrong.slice(position + 2));
    }
    for (const word of nearby) {
      if (!this.rank.has(word) || word[0] !== wrong[0]) continue;
      const distance = typoCost(wrong, word);
      if (distance > budget) continue;
      const cost = this.tuning.typoWeight * distance - Math.log(this.chance(word, history));
      if (cost < bestCost) {
        best = word;
        bestCost = cost;
      }
    }
    return best ? this.natural(best) : null;
  }

  private shortFix(wrong: string, before: string): string | null {
    const options = new Set<string>();
    for (let position = 0; position + 1 < wrong.length; position += 1) options.add(wrong.slice(0, position) + wrong.charAt(position + 1) + wrong.charAt(position) + wrong.slice(position + 2));
    for (let position = 1; position <= wrong.length; position += 1) for (const letter of 'abcdefghijklmnopqrstuvwxyz') options.add(wrong.slice(0, position) + letter + wrong.slice(position));
    for (let position = 0; position < wrong.length; position += 1) for (const letter of 'abcdefghijklmnopqrstuvwxyz') if (nextKeys(wrong.charAt(position), letter)) options.add(wrong.slice(0, position) + letter + wrong.slice(position + 1));
    const history = this.history(before);
    let best = '';
    let bestChance = 0;
    for (const word of options) {
      const rank = this.rank.get(word);
      if (rank === undefined || rank > SHORT_FIX_RANK) continue;
      const value = this.chance(word, history);
      if (value > bestChance) {
        best = word;
        bestChance = value;
      }
    }
    return best ? this.natural(best) : null;
  }

  learn(text: string): void {
    window.clearTimeout(this.learnTimer);
    this.learnTimer = window.setTimeout(() => this.learnNow(text), LEARN_DELAY_MS);
  }

  destroy(): void {
    this.alive = false;
    window.clearTimeout(this.startTimer);
    window.clearTimeout(this.learnTimer);
    this.predictor = null;
  }

  private natural(word: string): string {
    if (word === 'i' || word.startsWith("i'")) return `I${word.slice(1)}`;
    return this.proper.has(word) ? word.charAt(0).toUpperCase() + word.slice(1) : word;
  }

  private isWordForm(word: string): boolean {
    for (const ending of WORD_ENDINGS) {
      if (!word.endsWith(ending) || word.length - ending.length < 3) continue;
      const stem = word.slice(0, -ending.length);
      if (this.isWord(`${stem}e`)) return true;
      if (stem.length < 4) continue;
      if (this.isWord(stem) || (DOUBLING_ENDINGS.has(ending) && stem.at(-1) === stem.at(-2) && stem.at(-2) !== stem.at(-3) && this.isWord(stem.slice(0, -1)))) return true;
    }
    return false;
  }

  private isWord(word: string): boolean {
    return this.rank.has(word) || this.model.has(word);
  }

  private history(before: string): History {
    const plain = before.replace(ABBREVIATION, '$1 ');
    const sentence = plain.slice(plain.search(/[^.!?\n]*$/));
    const clauseStart = sentence.search(/[^,;:()"“”—]*$/);
    const words = wordsIn(sentence.slice(clauseStart));
    const opening = /[A-Za-z]/.test(sentence.slice(0, clauseStart)) ? words : [START, ...words];
    const tokens = opening[0] === START && words.length > 1 && GREETINGS.has(words[0] ?? '') ? [START, ...words.slice(1)] : opening;
    const keys: string[] = [];
    for (let order = 1; order <= MAX_ORDER && order <= tokens.length; order += 1) keys.push(tokens.slice(tokens.length - order).join('_'));
    return { keys, previous: words[words.length - 1] ?? '' };
  }

  private followers(history: History): Set<string> {
    const found = new Set<string>();
    for (const key of history.keys) for (const word of this.model.get(key)?.counts.keys() ?? []) found.add(word);
    return found;
  }

  private candidates(prefix: string, history: History): Set<string> {
    const found = new Set<string>(this.startingWith(prefix));
    if (this.isWord(prefix)) found.add(prefix);
    for (const word of this.followers(history)) if (word.startsWith(prefix) && /^[a-z']+$/.test(word)) found.add(word);
    return found;
  }

  private chance(word: string, history: History): number {
    let value = this.alone(word);
    for (const key of history.keys) {
      const context = this.model.get(key);
      if (!context || context.total === 0) continue;
      const count = context.counts.get(word);
      const keptAfterDiscount = Math.max(context.kept - this.tuning.discount * context.counts.size, 0);
      const fromLower = (1 - keptAfterDiscount / context.total) * value;
      if (count === undefined) value = Math.min(fromLower, context.cutoff / context.total);
      else value = Math.max(count - this.tuning.discount, 0) / context.total + fromLower;
    }
    return value * this.agreement(word, history.previous);
  }

  private agreement(word: string, previous: string): number {
    if (DETERMINERS.has(previous) && NEVER_AFTER_DETERMINER.has(word)) return this.tuning.determinerClash;
    if (QUANTIFIERS.has(previous) && PRONOUNS.has(word)) return this.tuning.determinerClash;
    const many = MANY.has(previous);
    if (!many && !ONE.has(previous) && !PLAIN_VERB_NEXT.has(previous)) return 1;
    const hasShorterForm = word.endsWith('s') && !word.endsWith('ss') && (this.rank.has(word.slice(0, -1)) || (word.endsWith('es') && this.rank.has(word.slice(0, -2))));
    const hasLongerForm = !word.endsWith('s') && (this.rank.has(`${word}s`) || this.rank.has(`${word}es`));
    if (many) return hasShorterForm ? AGREES : hasLongerForm ? DISAGREES : 1;
    return hasShorterForm ? DISAGREES : 1;
  }

  private alone(word: string): number {
    const unigrams = this.tuning.unigramFromData ? this.model.get(UNIGRAM_KEY) : undefined;
    const rank = this.rank.get(word);
    const fromRank = rank === undefined ? UNKNOWN_WORD_CHANCE : 1 / (rank * this.harmonic);
    if (!unigrams) return fromRank;
    const count = unigrams.counts.get(word);
    return count === undefined ? (1 - unigrams.kept / unigrams.total) * fromRank + UNSEEN_SHARE * fromRank : count / unigrams.total;
  }

  private startingWith(prefix: string): ReadonlyArray<string> {
    if (prefix.length === 0) return [];
    const bucket = this.index.get(prefix.slice(0, INDEX_KEY_LENGTH)) ?? [];
    const found: string[] = [];
    for (const position of bucket) {
      const word = this.words[position];
      if (word?.startsWith(prefix)) found.push(word);
      if (found.length === MAX_CANDIDATES) break;
    }
    return found;
  }

  private async start(): Promise<void> {
    const model = await import('../model/ngrams.js');
    if (!this.alive) return;
    this.model.load(model.VOCABULARY, model.NGRAMS, model.COUNT_STEP);
    for (const word of [...model.PROPER_NOUNS.split(' '), ...CALENDAR_NAMES]) this.proper.add(word);
    for (const word of this.model.vocabulary) {
      const bare = word.replace("'", '');
      if (word.includes("'") && !this.isWord(bare) && !this.apostrophes.has(bare)) this.apostrophes.set(bare, word);
    }
    for (const prompt of [...TRAINING_PROMPTS, ...EVERYDAY_SENTENCES, ...this.corpus]) this.model.add([START, ...wordsIn(prompt)], this.tuning.evidenceWeight, false);
    this.predictor = createErrorTolerantPredictor({ lexicon: [...this.words], maxEditDistance: 2, maxPredictions: 24 });
    this.resolveStart();
  }

  private learnNow(text: string): void {
    for (const part of text.split(/[.!?\n]+/)) {
      const sentence = wordsIn(part);
      const last = sentence[sentence.length - 1];
      if (last && !this.isWord(last)) sentence.pop();
      if (sentence.length > 0) this.model.add([START, ...sentence], this.tuning.evidenceWeight, true);
    }
  }
}
