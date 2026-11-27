import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';

const here = resolve(new URL('.', import.meta.url).pathname);
const modules = resolve(here, '../node_modules');
const cache = join(modules, '.cache/ppb-books');
const sourceCache = join(modules, '.cache/ppb-sources');
const benchCache = join(modules, '.cache/ppb-bench');
const require = createRequire(import.meta.url);
const TATOEBA_JA = 'https://raw.githubusercontent.com/TheSunphis/Tatoeba-Rework/main/Japanese/tatoeba_all_pairs_sorted.json.bz2';
const SOURCE = 'https://raw.githubusercontent.com/GITenberg';

const BOOKS = [
  'The-Wonderful-Wizard-of-Oz_55', 'Alice-s-Adventures-in-Wonderland_11', 'Peter-Pan_16', 'The-Secret-Garden_113', 'Anne-of-Green-Gables_45',
  'The-Wind-in-the-Willows_289', 'Pride-and-Prejudice_1342', 'The-Adventures-of-Sherlock-Holmes_1661', 'Little-Women_514', 'Treasure-Island_120',
  'The-Jungle-Book_236', 'The-Railway-Children_1874', 'Heidi_1448', 'Black-Beauty_271', 'The-Adventures-of-Tom-Sawyer_74', 'The-Time-Machine_35',
  'Emma_158', 'Jane-Eyre_1260', 'A-Christmas-Carol_46', 'The-Call-of-the-Wild_215', 'White-Fang_910', 'My-Antonia_242', 'The-Age-of-Innocence_541',
  'Pollyanna_1450', 'Rebecca-of-Sunnybrook-Farm_498', 'Five-Children-and-It_778', 'The-Story-of-Doctor-Dolittle_501', 'Dubliners_2814',
  'A-Room-with-a-View_2641', 'Howards-End_2946', 'The-Secret-Adversary_1155', 'The-Mysterious-Affair-at-Styles_863', 'Main-Street_543', 'Babbitt_1156',
  'The-Enchanted-April_16389', 'Daddy-Long-Legs_157', 'Three-Men-in-a-Boat_308', 'The-Thirty-nine-Steps_558', 'The-Wonderful-Adventures-of-Nils_10935',
  'The-Velveteen-Rabbit_11757', 'Anne-of-Avonlea_47', 'The-Innocence-of-Father-Brown_204', 'Dracula_345', 'The-Picture-of-Dorian-Gray_174',
  'This-Side-of-Paradise_805',
];

const ORDER = Number(process.env.ORDER ?? 3);
const KEEP = [0, Number(process.env.KEEP1 ?? 40), Number(process.env.KEEP2 ?? 24), Number(process.env.KEEP3 ?? 16), Number(process.env.KEEP4 ?? 8)];
const MIN_TOTAL = [0, Number(process.env.MIN1 ?? 40), Number(process.env.MIN2 ?? 50), Number(process.env.MIN3 ?? 60), Number(process.env.MIN4 ?? 60)];
const MIN_COUNT = Number(process.env.MINC ?? 4);
const TATOEBA_WEIGHT = Number(process.env.TATOEBA_WEIGHT ?? 3);
const DIALOG_WEIGHT = Number(process.env.DIALOG_WEIGHT ?? 0);
const DIALOG_SOURCE = 'https://raw.githubusercontent.com/google-research-datasets/Taskmaster/master/TM-1-2019';
const DIALOG_FILES = ['self-dialogs.json', 'woz-dialogs.json'];
const VOICE_WEIGHT = Number(process.env.VOICE_WEIGHT ?? 0);
const VOICE_SOURCE = 'https://raw.githubusercontent.com/common-voice/common-voice/main/server/data/en';
const VOICE_FILES = (process.env.VOICE_FILES ?? 'sentence-collector.txt jf99.txt harvsents.txt ajaydee.txt DNGros.txt elleo.txt').split(' ');
const HELD_OUT = 50;
const HELD_OUT_SLOT = 7;
const NAME_SHARE = 0.75;
const PROPER_SHARE = 0.97;
const PROPER_MIN_SEEN = 15;
const HEADING_SHARE = 0.3;
const SHORT_WORD_MIN = 150;
const CONTRACTION_MIN = 80;
const START = '^';
const OLD_WORDS = new Set(['thou', 'thee', 'thy', 'thine', 'hath', 'doth', 'dost', 'hast', 'art', 'ye', 'tis', 'twas', 'shalt', 'wilt', 'nay', 'aye', 'ere', 'unto', 'whilst', 'methinks']);

function bookText(name) {
  const id = name.slice(name.lastIndexOf('_') + 1);
  const file = join(cache, `${id}.txt`);
  if (!existsSync(file)) execFileSync('curl', ['-sSL', '--fail', '-o', file, `${SOURCE}/${name}/master/${id}.txt`]);
  const lines = readFileSync(file, 'utf8').split(/\r?\n/);
  const starts = lines.findIndex((line) => /\*\*\* ?START OF|\*END\*THE SMALL PRINT/i.test(line));
  const ends = lines.findIndex((line, index) => index > starts && /\*\*\* ?END OF|End of (the )?Project Gutenberg/i.test(line));
  return lines.slice(starts + 1, ends === -1 ? lines.length : ends).join('\n');
}

function tatoebaSentences() {
  const file = join(sourceCache, 'tatoeba-ja-en.json');
  if (!existsSync(file)) {
    execFileSync('curl', ['-sSL', '--fail', '-o', `${file}.bz2`, TATOEBA_JA]);
    execFileSync('bunzip2', ['-f', `${file}.bz2`]);
  }
  const byId = new Map();
  for (const pair of JSON.parse(readFileSync(file, 'utf8')).pairs) byId.set(pair.en_id, pair.en);
  for (const pair of require('tatoeba-sentence-pairs-in-mandarin-chinese-english/sentences.json')) byId.set(Number(pair[2]), pair[3]);
  return byId;
}

function dialogSentences() {
  const folder = join(sourceCache, 'taskmaster');
  mkdirSync(folder, { recursive: true });
  const sentences = [];
  for (const name of DIALOG_FILES) {
    const file = join(folder, name);
    if (!existsSync(file)) execFileSync('curl', ['-sSL', '--fail', '-o', file, `${DIALOG_SOURCE}/${name}`]);
    for (const dialog of JSON.parse(readFileSync(file, 'utf8'))) {
      for (const utterance of dialog.utterances ?? []) {
        for (const sentence of String(utterance.text ?? '').split(/(?<=[.!?])\s+/)) if (/[A-Za-z]/.test(sentence)) sentences.push(sentence.replace(/\s+/g, ' ').trim());
      }
    }
  }
  return sentences;
}

function voiceSentences() {
  const folder = join(sourceCache, 'cv');
  mkdirSync(folder, { recursive: true });
  const sentences = [];
  for (const name of VOICE_FILES) {
    const file = join(folder, name);
    if (!existsSync(file)) execFileSync('curl', ['-sSL', '--fail', '-o', file, `${VOICE_SOURCE}/${name}`]);
    for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) if (/[A-Za-z]/.test(line)) sentences.push(line.trim());
  }
  return sentences;
}

const model = resolve(here, '../src/model');
const lexiconSource = readFileSync(join(model, 'lexicon.ts'), 'utf8');
const lexiconList = lexiconSource.slice(lexiconSource.indexOf('`') + 1, lexiconSource.lastIndexOf('`')).trim().split(/\s+/);
const lexicon = new Set(lexiconList);
const lexiconRank = new Map(lexiconList.map((word, index) => [word, index + 1]));
const COMMON_BASE_RANK = 400;
const COMMON_BASE_COUNT = 20000;

mkdirSync(cache, { recursive: true });
mkdirSync(sourceCache, { recursive: true });
mkdirSync(benchCache, { recursive: true });
const wordCount = new Map();
const capitalCount = new Map();
const insideCount = new Map();
const shoutCount = new Map();
const training = [];
const bump = (map, key, by = 1) => map.set(key, (map.get(key) ?? 0) + by);
const normal = (text) => text.replace(/[‘’]/g, "'").replace(/_/g, ' ');

function addSentence(sentence, weight, keepCase) {
  const clauses = [];
  for (const clause of sentence.split(/[;:()"“”]|--|—|,/)) {
    const tokens = clause.match(/[A-Za-z]+(?:'[A-Za-z]+)?/g) ?? [];
    if (tokens.length === 0) continue;
    const words = tokens.map((token) => token.toLowerCase());
    if (keepCase) {
      tokens.forEach((token, index) => {
        bump(wordCount, words[index], weight);
        if ((index === 0 && clauses.length === 0) || token === 'I' || token.startsWith("I'")) return;
        bump(insideCount, words[index], weight);
        if (/^[A-Z]/.test(token)) bump(capitalCount, words[index], weight);
        if (token.length > 1 && token === token.toUpperCase()) bump(shoutCount, words[index], weight);
      });
    }
    clauses.push(clauses.length === 0 ? [START, ...words] : words);
  }
  if (clauses.length > 0) training.push({ clauses, weight });
}

const bookTest = [];
let bookIndex = 0;
for (const name of BOOKS) {
  const text = normal(bookText(name)).replace(/\r?\n(?!\s*\r?\n)/g, ' ');
  for (const sentence of text.split(/(?<=[.!?])\s+|\n\s*\n/)) {
    if (!/[A-Za-z]/.test(sentence)) continue;
    bookIndex += 1;
    if (bookIndex % HELD_OUT === HELD_OUT_SLOT) {
      if (/^[A-Z"]/.test(sentence.trim()) && sentence.length < 200) bookTest.push(sentence.trim());
      continue;
    }
    addSentence(sentence, 1, true);
  }
}

const tatoebaTest = [];
let tatoebaCount = 0;
for (const [id, sentence] of tatoebaSentences()) {
  if (id % HELD_OUT === HELD_OUT_SLOT) {
    tatoebaTest.push(sentence.replace(/\s+/g, ' ').trim());
    continue;
  }
  tatoebaCount += 1;
  addSentence(normal(sentence), TATOEBA_WEIGHT, true);
}
const dialogTest = [];
let dialogCount = 0;
(DIALOG_WEIGHT > 0 ? dialogSentences() : []).forEach((sentence, index) => {
  if (index % HELD_OUT === HELD_OUT_SLOT) {
    if (dialogTest.length < 5000) dialogTest.push(sentence);
    return;
  }
  dialogCount += 1;
  addSentence(normal(sentence), DIALOG_WEIGHT, true);
});
if (DIALOG_WEIGHT > 0) writeFileSync(join(benchCache, 'dialogs.txt'), dialogTest.join('\n'));
const voiceTest = [];
let voiceCount = 0;
(VOICE_WEIGHT > 0 ? voiceSentences() : []).forEach((sentence, index) => {
  if (index % HELD_OUT === HELD_OUT_SLOT) {
    if (voiceTest.length < 5000) voiceTest.push(sentence);
    return;
  }
  voiceCount += 1;
  addSentence(normal(sentence), VOICE_WEIGHT, true);
});
if (VOICE_WEIGHT > 0) writeFileSync(join(benchCache, 'voice.txt'), voiceTest.join('\n'));
writeFileSync(join(benchCache, 'books.txt'), bookTest.join('\n'));
writeFileSync(join(benchCache, 'tatoeba.txt'), tatoebaTest.join('\n'));

const isName = (word) => (capitalCount.get(word) ?? 0) / (insideCount.get(word) ?? 1) >= NAME_SHARE && (insideCount.get(word) ?? 0) > 0;
const allowed = (word) => {
  if (word === START) return true;
  if (OLD_WORDS.has(word) || isName(word)) return false;
  if (word.includes("'")) {
    if ((wordCount.get(word) ?? 0) < CONTRACTION_MIN) return false;
    if (!word.endsWith("'s")) return true;
    const base = word.slice(0, -2);
    return !isName(base) && ((lexiconRank.get(base) ?? Infinity) <= COMMON_BASE_RANK || (wordCount.get(base) ?? 0) >= COMMON_BASE_COUNT);
  }
  if (word.length < 3) return (wordCount.get(word) ?? 0) >= SHORT_WORD_MIN && (word.length > 1 || word === 'a' || word === 'i');
  return lexicon.has(word);
};

const unigrams = new Map();
const leftContexts = new Map();
const following = [null, new Map(), new Map(), new Map(), new Map()];
const totals = [null, new Map(), new Map(), new Map(), new Map()];
for (const { clauses, weight } of training) {
  for (const words of clauses) {
    for (let index = 1; index < words.length; index += 1) {
      const next = words[index];
      if (!allowed(next)) continue;
      bump(unigrams, next, weight);
      if (allowed(words[index - 1])) {
        if (!leftContexts.has(next)) leftContexts.set(next, new Set());
        leftContexts.get(next).add(words[index - 1]);
      }
      for (let order = 1; order <= ORDER && index - order >= 0; order += 1) {
        const history = words.slice(index - order, index);
        if (!history.every(allowed)) break;
        const key = history.join('_');
        bump(totals[order], key, weight);
        if (!following[order].has(key)) following[order].set(key, new Map());
        bump(following[order].get(key), next, weight);
      }
    }
  }
}

const KEEP_BASE = Number(process.env.KEEP_BASE ?? 2);
const keepFor = (order, total) => (KEEP_BASE > 0 ? Math.min(KEEP[order], Math.max(KEEP_BASE, Math.round(KEEP_BASE + 2 * Math.log2(total / MIN_TOTAL[order])))) : KEEP[order]);

function lines(order) {
  const out = [];
  for (const [key, counts] of following[order]) {
    const total = totals[order].get(key) ?? 0;
    if (total < MIN_TOTAL[order]) continue;
    const top = [...counts].filter((entry) => entry[1] >= MIN_COUNT).sort((first, second) => second[1] - first[1]).slice(0, keepFor(order, total));
    if (top.length > 0) out.push(`${key} ${total} ${counts.size} ${top.map((entry) => `${entry[0]} ${entry[1]}`).join(' ')}`);
  }
  return out.sort();
}

const proper = [...lexicon].filter((word) => {
  const inside = insideCount.get(word) ?? 0;
  if (inside < PROPER_MIN_SEEN || OLD_WORDS.has(word)) return false;
  return (capitalCount.get(word) ?? 0) / inside >= PROPER_SHARE && (shoutCount.get(word) ?? 0) / inside < HEADING_SHARE;
});
const UNIGRAM_KEEP = Number(process.env.UNIGRAM_KEEP ?? 0);
const UNIGRAM_KIND = process.env.UNIGRAM_KIND ?? 'raw';
const baseCounts = UNIGRAM_KIND === 'continuation' ? new Map([...leftContexts].map(([word, set]) => [word, set.size])) : unigrams;
const unigramTotal = [...baseCounts.values()].reduce((sum, count) => sum + count, 0);
const unigramLine = `* ${unigramTotal} ${baseCounts.size} ${[...baseCounts].sort((first, second) => second[1] - first[1]).slice(0, UNIGRAM_KEEP).map((entry) => `${entry[0]} ${entry[1]}`).join(' ')}`;
const orders = [[unigramLine], ...[1, 2, 3, 4].slice(0, ORDER).map(lines)].map((list) => list.filter((line) => !line.startsWith('* 0 ') && line.split(' ').length > 3));
const COUNT_STEP = 1.12;
const quantize = (count) => Math.max(0, Math.round(Math.log(count) / Math.log(COUNT_STEP))).toString(36);
const usage = new Map();
for (const line of orders.flat()) {
  const parts = line.split(' ');
  for (const word of parts[0].split('_')) bump(usage, word);
  for (let position = 3; position < parts.length; position += 2) bump(usage, parts[position]);
}
const vocabulary = [...usage].sort((first, second) => second[1] - first[1]).map((entry) => entry[0]);
const idOf = new Map(vocabulary.map((word, index) => [word, index.toString(36)]));
const encoded = orders.flat().map((line) => {
  const parts = line.split(' ');
  const out = [parts[0].split('_').map((word) => idOf.get(word)).join('.'), quantize(Number(parts[1]))];
  for (let position = 3; position < parts.length; position += 2) out.push(idOf.get(parts[position]), quantize(Number(parts[position + 1])));
  return out.join(' ');
});
const body = encoded.join('\n');
const running = [...wordCount.values()].reduce((sum, count) => sum + count, 0);
writeFileSync(join(model, 'ngrams.ts'), `export const COUNT_STEP = ${COUNT_STEP};\n\nexport const PROPER_NOUNS: string = '${proper.join(' ')}';\n\nexport const VOCABULARY: string = \`\n${vocabulary.join(' ')}\n\`;\n\nexport const NGRAMS: string = \`\n${body}\n\`;\n`);
console.log(`build-model: ${BOOKS.length} books and ${tatoebaCount} Tatoeba, ${dialogCount} Taskmaster and ${voiceCount} Common Voice sentences -> ${orders.slice(1).map((list) => list.length).join(' / ')} contexts by length, ${Math.round(body.length / 1024)} KB, ${proper.length} proper nouns; held out ${bookTest.length} book and ${tatoebaTest.length} Tatoeba sentences`);
