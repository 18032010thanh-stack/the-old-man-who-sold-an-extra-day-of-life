import {readFileSync, writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

const duration = 60;
const fps = 30;
const scriptBytes = readFileSync(new URL('../../../inputs/script.txt', import.meta.url));
assert.equal(
  createHash('sha256').update(scriptBytes).digest('hex'),
  '52e7daaddacf096955915e41147e7783248cac5793bba7c6d6bc70cc5c934b3d',
  'Source script differs from the original input',
);
const source = scriptBytes.toString('utf8');
const titleEnd = source.indexOf('\n');
assert(titleEnd !== -1, 'Expected an opening title line');
const title = source.slice(0, titleEnd).trim();
assert.equal(title, title.toUpperCase());

const text = source.slice(titleEnd + 1).match(/\S+/gu) ?? [];
assert.equal(text.length, 235, 'Source word count changed');
const wordTime = (index) => index * duration / text.length;
const frameAt = (seconds) => Math.round(seconds * fps);
const words = text.map((w, index) => ({
  w,
  s: wordTime(index),
  e: wordTime(index + 1),
  startFrame: frameAt(wordTime(index)),
  endFrame: frameAt(wordTime(index + 1)),
}));

function phraseFrame(phrase) {
  const tokens = phrase.split(' ');
  const matches = text.flatMap((_, index) =>
    tokens.every((token, offset) => text[index + offset] === token) ? [index] : [],
  );
  assert.equal(matches.length, 1, 'Expected a unique cue: ' + phrase);
  return words[matches[0]].startFrame;
}

const sceneStarts = [
  ['offer', 'In this town,'],
  ['terms', 'Each person can'],
  ['suitcase', 'A wealthy man arrives'],
  ['watch', 'The old man takes'],
  ['queue', 'The wealthy man hires'],
  ['theft', 'Furious, he snatches'],
  ['girl', 'Just then,'],
  ['arrival', 'The wealthy man turns back,'],
  ['transfer', 'and watches the old man'],
  ['sacrifice', 'It turns out'],
  ['return', 'The wealthy man returns'],
  ['recovery', 'She now has'],
  ['thanks', 'A few weeks later,'],
  ['fund', 'Meanwhile, the wealthy man'],
].map(([id, cue]) => ({id, startFrame: phraseFrame(cue)}));

const frameCount = duration * fps;
const scenes = sceneStarts.map((scene, index) => {
  const endFrame = sceneStarts[index + 1]?.startFrame ?? frameCount;
  return {...scene, endFrame, reviewFrame: Math.floor((scene.startFrame + endFrame) / 2)};
});

const motion = [
  ['opening-coin', 'In this town,', 0, 43],
  ['case-opens', 'full of money.', 17, 22],
  ['watch-turn', 'turns its hands', 15, 37],
  ['box-theft', 'money box and runs', 23, 32],
  ['girl-arrives', 'Just then,', 0, 42],
  ['life-transfer', "the girl's mother.", 38, 44],
  ['return-box', 'returns the box', 10, 34],
  ['second-transfer', 'willingly gives', 10, 54],
  ['fund-coin', 'has started a fund', 14, 27],
].map(([id, cue, before, after]) => {
  const center = phraseFrame(cue);
  return {id, startFrame: center - before, endFrame: center + after};
});

assert.equal(words[0].startFrame, 0);
assert.equal(words.at(-1).e, duration);
assert.equal(words.at(-1).endFrame, frameCount);
assert(words.every((word, index) =>
  word.endFrame > word.startFrame && (!index || word.startFrame === words[index - 1].endFrame),
));
assert(scenes.every((scene) => scene.endFrame > scene.startFrame));
assert(motion.every((clip) => clip.startFrame >= 0 && clip.endFrame <= frameCount));

const output = new URL('./timeline-estimated.json', import.meta.url);
const json = JSON.stringify({
  status: 'ESTIMATED',
  title,
  duration,
  fps,
  frameCount,
  wordCount: text.length,
  secondsPerWord: duration / text.length,
  wordsPerSecond: text.length / duration,
  words,
  scenes,
  motion,
}, null, 2) + '\n';

if (process.argv.includes('--check')) {
  assert.equal(readFileSync(output, 'utf8').replace(/\r\n/g, '\n'), json);
} else {
  writeFileSync(output, json);
}
