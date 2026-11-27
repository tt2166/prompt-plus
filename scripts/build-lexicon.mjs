import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { words as wikipedia } from 'popular-english-words';

const require = createRequire(import.meta.url);
const spoken = require('subtlex-word-frequencies').map((entry) => String(entry.word).toLowerCase());
const filterList = require('naughty-words').en;

const KEEP = 20000;
const MISSING = 80000;
const SPOKEN_ONLY_LIMIT = 20000;
const WRITTEN_ONLY_LIMIT = 12000;

const BLOCKED_STEMS = ['fuck', 'shit', 'bitch', 'cunt', 'nigg', 'fagg', 'whore', 'slut', 'porn', 'asshole', 'motherf', 'bullshit', 'wank', 'twat', 'retard', 'bastard', 'jackass', 'dumbass', 'goddam'];
const BLOCKED = new Set([
  ...filterList.filter((entry) => /^[a-z]+$/.test(entry)),
  'rape', 'raped', 'rapes', 'rapist', 'raping', 'dick', 'dicks', 'cock', 'cocks', 'pussy', 'penis', 'vagina', 'tits', 'boobs', 'boob', 'sexy', 'sex', 'sexual', 'sexually', 'nude', 'naked', 'horny',
  'ass', 'asses', 'crap', 'piss', 'pissed', 'damn', 'damned', 'dammit', 'screwed', 'suicide', 'suicidal', 'nazi', 'nazis', 'hitler', 'fag', 'fags', 'homo', 'dyke', 'spic', 'chink', 'gook', 'kike', 'tranny',
  'dont', 'cant', 'wont', 'isnt', 'didnt', 'doesnt', 'ive', 'thats', 'whats', 'theres', 'wasnt', 'couldnt', 'wouldnt', 'shouldnt', 'havent', 'arent', 'hasnt', 'hadnt', 'werent', 'youre', 'theyre', 'youll', 'youve', 'theyve', 'theyll', 'weve', 'itll', 'heres', 'whos', 'thatll', 'aint',
  'didn', 'doesn', 'couldn', 'wouldn', 'shouldn', 'haven', 'hasn', 'hadn', 'isn', 'aren', 'wasn', 'weren', 'mustn', 'needn', 'ain', 'shan',
  'wikipedia', 'wiki', 'http', 'https', 'www', 'com', 'org', 'html', 'utc', 'isbn', 'pdf', 'jpg', 'png', 'svg', 'url', 'ref', 'nbsp', 'contribs', 'infobox', 'thumb', 'stub', 'redirect', 'unsigned', 'notability',
]);

const rankIn = (list) => {
  const ranks = new Map();
  list.forEach((word, index) => {
    if (!ranks.has(word)) ranks.set(word, index + 1);
  });
  return ranks;
};

const writtenRank = rankIn(wikipedia.getAll());
const spokenRank = rankIn(spoken);
const scored = [];
for (const word of new Set([...writtenRank.keys(), ...spokenRank.keys()])) {
  if (!/^[a-z]{3,16}$/.test(word) || /(.)\1\1/.test(word)) continue;
  if (BLOCKED.has(word) || BLOCKED_STEMS.some((stem) => word.startsWith(stem))) continue;
  const written = writtenRank.get(word) ?? MISSING;
  const said = spokenRank.get(word) ?? MISSING;
  if (written === MISSING && said > SPOKEN_ONLY_LIMIT) continue;
  if (said === MISSING && written > WRITTEN_ONLY_LIMIT) continue;
  scored.push([word, Math.sqrt(written * said)]);
}
scored.sort((first, second) => first[1] - second[1]);
const kept = scored.slice(0, KEEP).map((entry) => entry[0]);

const lines = [];
let line = '';
for (const word of kept) {
  if (line.length + word.length + 1 > 150) {
    lines.push(line);
    line = '';
  }
  line += (line ? ' ' : '') + word;
}
lines.push(line);

const out = resolve(new URL('.', import.meta.url).pathname, '../src/model/lexicon.ts');
writeFileSync(out, `export const GENERAL_WORDS: ReadonlyArray<string> = \`\n${lines.join('\n')}\n\`\n  .trim()\n  .split(/\\s+/);\n`);
console.log(`build-lexicon: ${kept.length} words, most likely first -> ${out}`);
