import timeline from './timeline-estimated.json';

export type Point = [number, number, number];
export type Place = 'square' | 'hospital' | 'courtyard';
type Key = {position: Point; target: Point; fov: number};
type Take = {place: Place; keys: [fraction: number, key: Key][]; captionY: number};

const view = (position: Point, target: Point, fov: number): Key => ({position, target, fov});
const wideTown = view([-1.45, 1.75, 5.50], [-.05, 1.10, -.10], 37);

// Match each camera arrival to the subject of the beat, with independent lens and aim.
const takes: Record<string, Take> = {
  offer: {place: 'square', captionY: 75, keys: [
    [0, view([.96, 1.52, 2.88], [0, 1.02, .28], 32)],
    [.36, view([.61, 1.35, 2.72], [-.05, 1.03, .29], 34)],
    [1, view([.29, 1.67, 4.26], [-.04, 1.10, .06], 35)],
  ]},
  terms: {place: 'square', captionY: 75, keys: [
    [0, view([-.53, 1.46, 4.66], [.00, 1.12, .04], 37)],
    [1, view([-.30, 1.38, 4.15], [.07, 1.10, .10], 39)],
  ]},
  suitcase: {place: 'square', captionY: 76, keys: [
    [0, view([.95, 1.51, 5.05], [.35, 1.02, .10], 40)],
    [.47, view([.39, 1.50, 4.75], [.11, 1.16, .12], 36)],
    [1, view([.20, 1.62, 3.28], [.06, .98, .21], 36)],
  ]},
  watch: {place: 'square', captionY: 77, keys: [
    [0, view([.15, 1.62, 4.40], [.07, 1.14, .18], 38)],
    [1, view([.41, 1.35, 4.27], [.08, 1.12, .16], 37)],
  ]},
  queue: {place: 'square', captionY: 75, keys: [
    [0, wideTown],
    [.43, view([-.61, 1.69, 5.90], [.08, 1.02, -.18], 40)],
    [1, view([.83, 1.51, 5.12], [.26, 1.08, .02], 41)],
  ]},
  theft: {place: 'square', captionY: 75, keys: [
    [0, view([.35, 1.46, 4.19], [.20, 1.10, .23], 38)],
    [.48, view([.76, 1.35, 4.23], [.46, 1.05, .29], 37)],
    [1, view([1.88, 1.48, 4.43], [1.85, .94, .0], 40)],
  ]},
  girl: {place: 'square', captionY: 75, keys: [
    [0, view([.67, 1.42, 4.69], [.38, .99, .21], 40)],
    [.40, view([-.18, 1.25, 4.47], [-.19, 1.00, .23], 35)],
    [1, view([-.52, 1.27, 3.85], [-.28, 1.03, .24], 38)],
  ]},
  arrival: {place: 'hospital', captionY: 77, keys: [
    [0, view([-.58, 1.57, 5.83], [-.39, 1.04, -.30], 40)],
    [1, view([.28, 1.68, 5.35], [.06, 1.19, -.29], 40)],
  ]},
  transfer: {place: 'hospital', captionY: 78, keys: [
    [0, view([.44, 1.52, 4.89], [.21, 1.18, -.13], 38)],
    [.53, view([.54, 1.70, 4.44], [.33, 1.23, -.18], 37)],
    [1, view([.08, 1.50, 4.55], [.04, 1.22, -.10], 37)],
  ]},
  sacrifice: {place: 'hospital', captionY: 79, keys: [
    [0, view([-.91, 1.43, 3.40], [-.41, 1.33, .12], 33)],
    [1, view([-.57, 1.51, 2.72], [-.41, 1.38, .17], 31)],
  ]},
  return: {place: 'hospital', captionY: 78, keys: [
    [0, view([-.32, 1.48, 5.20], [-.16, 1.13, .09], 37)],
    [.39, view([.08, 1.45, 4.38], [.04, 1.15, .10], 40)],
    [1, view([.49, 1.55, 4.72], [.41, 1.20, .02], 40)],
  ]},
  recovery: {place: 'hospital', captionY: 78, keys: [
    [0, view([.47, 1.67, 4.85], [.59, 1.24, -.17], 37)],
    [1, view([.78, 1.60, 4.25], [.55, 1.23, -.15], 39)],
  ]},
  thanks: {place: 'courtyard', captionY: 77, keys: [
    [0, view([-.75, 1.49, 5.15], [.03, .99, .14], 40)],
    [1, view([-.18, 1.41, 4.69], [.01, 1.01, .18], 38)],
  ]},
  fund: {place: 'courtyard', captionY: 77, keys: [
    [0, view([.54, 1.41, 4.88], [.05, 1.10, .18], 37)],
    [.58, view([.24, 1.63, 3.68], [.15, 1.08, .25], 38)],
    [1, view([.09, 1.87, 5.51], [.16, 1.08, .02], 39)],
  ]},
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const mix = (a: Point, b: Point, t: number): Point =>
  [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const unit = (value: number) => Math.max(0, Math.min(1, value));
export const ease = (value: number) => { const t = unit(value); return t * t * (3 - 2 * t); };

export function frameFor(phrase: string) {
  const tokens = phrase.split(' ');
  const index = timeline.words.findIndex((_, i) => tokens.every((word, j) => timeline.words[i + j]?.w === word));
  if (index < 0) throw new Error('Missing scene cue ' + phrase);
  return timeline.words[index].startFrame;
}

const watchTurn = frameFor('turns its hands');

export function direction(frame: number) {
  const scene = timeline.scenes.find(({endFrame}) => frame < endFrame) ?? timeline.scenes.at(-1)!;
  const take = takes[scene.id];
  const progress = unit((frame - scene.startFrame) / (scene.endFrame - scene.startFrame - 1));
  if (scene.id === 'watch' && frame >= watchTurn - 11 && frame < watchTurn + 34) {
    const close = ease((frame - watchTurn + 11) / 45);
    return {scene, place: take.place, captionY: 78, detail: 'watch' as const,
      ...view([.41, 1.39, 2.00 - close * .17], [.33, 1.13, .61], 26)};
  }
  if (scene.id === 'offer' && frame < 26) {
    return {scene, place: take.place, captionY: 76, detail: 'coin' as const,
      ...view([.08, 1.60, 1.98 - frame * .008], [-.19, 1.03, .41], 29)};
  }
  const right = take.keys.findIndex(([mark], i) => i > 0 && mark >= progress);
  const [start, a] = take.keys[right - 1];
  const [end, b] = take.keys[right];
  const blend = ease((progress - start) / (end - start));
  return {scene, place: take.place, captionY: take.captionY, detail: undefined,
    position: mix(a.position, b.position, blend),
    target: mix(a.target, b.target, blend),
    fov: lerp(a.fov, b.fov, blend)};
}
