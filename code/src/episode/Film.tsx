import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {Vector3} from 'three';
import {Character, CHARACTER_LAYER, handPoint, type ActName, type PersonP} from '../engine/chars/rig';
import {CashBox, Coin, FundMarker, GiftLight, SalesTable, Suitcase, Watch} from './Props';
import {Sets} from './Sets';
import timeline from './timeline-estimated.json';

type Point = [number, number, number];
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const unit = (value: number) => Math.max(0, Math.min(1, value));
const ease = (value: number) => { const t = unit(value); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const mix = (a: Point, b: Point, t: number): Point =>
  [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

type Shot = {
  place: 'square' | 'hospital' | 'courtyard';
  view: [Point, Point];
  target: Point;
};

const shots: Record<string, Shot> = {
  offer: {place: 'square', view: [[.37, 1.64, 4.98], [.12, 1.46, 4.13]], target: [0, 1.12, .05]},
  terms: {place: 'square', view: [[-.34, 1.59, 4.36], [-.11, 1.5, 4.05]], target: [.02, 1.12, .05]},
  suitcase: {place: 'square', view: [[.51, 1.5, 4.62], [.36, 1.56, 4.08]], target: [.08, 1.1, .08]},
  watch: {place: 'square', view: [[.17, 1.44, 4.09], [.04, 1.59, 2.83]], target: [.10, 1.15, .32]},
  queue: {place: 'square', view: [[-.25, 1.87, 6.90], [.58, 1.75, 6.23]], target: [.12, 1.00, -.16]},
  theft: {place: 'square', view: [[-.15, 1.42, 4.45], [.61, 1.63, 4.99]], target: [.31, 1.12, .16]},
  girl: {place: 'square', view: [[-.38, 1.36, 4.60], [-.32, 1.31, 3.55]], target: [-.25, .93, .18]},
  arrival: {place: 'hospital', view: [[-.21, 1.62, 5.76], [.24, 1.53, 5.30]], target: [.08, 1.12, -.02]},
  transfer: {place: 'hospital', view: [[.35, 1.59, 4.54], [.26, 1.64, 3.83]], target: [.29, 1.28, -.19]},
  sacrifice: {place: 'hospital', view: [[-.38, 1.46, 3.45], [-.42, 1.51, 3.04]], target: [-.35, 1.29, .04]},
  return: {place: 'hospital', view: [[.23, 1.52, 5.0], [.50, 1.50, 4.64]], target: [.08, 1.08, .04]},
  recovery: {place: 'hospital', view: [[.41, 1.60, 3.93], [.22, 1.62, 3.68]], target: [.66, 1.30, -.19]},
  thanks: {place: 'courtyard', view: [[-.30, 1.59, 5.47], [-.08, 1.50, 4.87]], target: [.01, 1.04, -.02]},
  fund: {place: 'courtyard', view: [[.30, 1.57, 4.76], [.10, 1.69, 4.89]], target: [.10, 1.12, .02]},
};

function frameFor(phrase: string) {
  const tokens = phrase.split(' ');
  const index = timeline.words.findIndex((_, i) => tokens.every((word, j) => timeline.words[i + j]?.w === word));
  if (index < 0) throw new Error('Missing scene cue ' + phrase);
  return timeline.words[index].startFrame;
}

const revealCoin = frameFor('one coin,');
const turnWatch = frameFor('turns its hands');
const takeBox = frameFor('snatches the');
const runAway = frameFor('runs away.');
const aging = frameFor('His hair');
const gift = frameFor('transfer a day');
const giveBack = frameFor('willingly gives');
const showCase = frameFor('full of money.');

const cashOnTable: Point = [.29, .917, .29];
const watchPoint: Point = [.32, 1.12, .63];
const patientHand: Point = [.52, 1.13, -.17];

function World({frame, width, height}: {frame: number; width: number; height: number}) {
  const scene = timeline.scenes.find(({endFrame}) => frame < endFrame) ?? timeline.scenes.at(-1)!;
  const shot = shots[scene.id];
  const local = frame - scene.startFrame;
  const progress = ease(local / (scene.endFrame - scene.startFrame - 1));
  const camera = mix(...shot.view, progress);
  const cameraVector = new Vector3(...camera);
  const hasHospital = shot.place === 'hospital';
  const sunny = shot.place === 'courtyard';
  const hospitalBed = shot.place === 'hospital';

  const old: PersonP = {
    who: 'oldman', p: [-.56, 0, -.10], act: 'idle', expr: 'neutral',
    gaze: [.52, 1.34, .15], seed: 12,
  };
  const rich: PersonP = {
    who: 'banker', p: [.64, 0, .28], act: 'idle', expr: 'smug',
    gaze: [-.53, 1.34, -.13], seed: 23,
  };
  const child: PersonP = {
    who: 'kid', p: [.13, 0, .38], act: 'idle', expr: 'worried',
    gaze: [-.55, 1.37, -.10], seed: 34,
  };
  const mother: PersonP = {
    who: 'youngwoman', p: [.91, .28, -.46], sit: true,
    act: 'tired', expr: 'tired', gaze: [-.43, 1.20, .14], seed: 45,
  };
  const nurse: PersonP = {
    who: 'nurse', p: [.85, 0, -.98], act: 'idle', expr: 'neutral',
    gaze: [-.14, 1.0, .35], seed: 56,
  };

  const cast: PersonP[] = [];
  let table = false;
  let cash: Point | undefined;
  let coin: Point | undefined;
  let suitcase: Point | undefined;
  let opening = 0;
  let watch: Point | undefined;
  let dial = 0;
  let stream: [Point, Point, number] | undefined;

  function stagePerson(person: PersonP, act: ActName, expr: PersonP['expr'], p = person.p, since = scene.startFrame) {
    Object.assign(person, {act, expr, p, lf: frame - since});
    cast.push(person);
  }

  switch (scene.id) {
    case 'offer':
      table = true;
      cash = cashOnTable;
      old.gaze = 'cam';
      stagePerson(old, 'handOut', 'happy', [-.03, 0, -.28]);
      coin = handPoint(old, frame, cameraVector, 'R');
      break;
    case 'terms':
      table = true;
      cash = cashOnTable;
      stagePerson(old, 'point', 'neutral', [-.49, 0, -.24]);
      stagePerson({...rich, who: 'shopper2', seed: 11}, 'handOut', 'surprised', [.61, 0, .02]);
      coin = [.02, .861, .42];
      break;
    case 'suitcase': {
      table = true;
      cash = cashOnTable;
      const step = ease(local / 34);
      stagePerson(old, 'idle', 'neutral');
      if (local < 34) { rich.view = 'side'; rich.dir = -1; }
      stagePerson(rich, local < 34 ? 'walk' : 'present', 'smug', mix([1.56, 0, -.30], [.65, 0, .19], step));
      const grip = handPoint(rich, frame, cameraVector, 'R', 'hand');
      suitcase = mix([grip[0], grip[1] - .08, grip[2]], [-.16, .91, .24], ease((local - 29) / 12));
      opening = ease((frame - showCase + 8) / 13) * 1.91;
      break;
    }
    case 'watch': {
      table = true;
      cash = cashOnTable;
      suitcase = [-.16, .91, .24];
      opening = 1.91;
      old.reach = frame < turnWatch - 10 ? [.02, .95, .36] : watchPoint;
      stagePerson(old, 'reach', 'neutral', [-.49, 0, .12]);
      stagePerson(rich, 'handOut', 'surprised', [.54, 0, .33]);
      const hand = handPoint(old, frame, cameraVector, 'R');
      coin = mix([-.055, .99, .39], hand, ease((frame - revealCoin) / 10));
      if (frame >= turnWatch - 14) {
        coin = undefined;
        watch = watchPoint;
        dial = ease((frame - turnWatch + 2) / 32) * 2 * Math.PI;
      }
      break;
    }
    case 'queue': {
      table = true;
      cash = cashOnTable;
      stagePerson(old, 'handOut', 'worried', [-.56, 0, -.24]);
      stagePerson(rich, local < 91 ? 'point' : 'fistShake', local < 91 ? 'proud' : 'angry', [1.16, 0, .27]);
      const neighbors: PersonP['who'][] = ['woman', 'mechanic', 'baker', 'teacher', 'shopper', 'paperboy', 'man', 'youngman'];
      neighbors.forEach((who, i) => {
        const faceAway = local > 83 + i * 4;
        const x = -.04 - (i % 4) * .75;
        const z = -.75 - i * .27;
        stagePerson({who, p: [x, 0, z], gaze: faceAway ? [-2, 1.3, -1] : [.96, 1.22, .22], seed: 77 + i}, faceAway ? 'headShake' : 'idle', faceAway ? 'worried' : 'neutral');
      });
      break;
    }
    case 'theft': {
      table = true;
      const escape = ease((frame - runAway + 7) / 30);
      rich.reach = cashOnTable;
      if (frame >= runAway - 7) { rich.view = 'side'; rich.dir = 1; rich.pace = 1.6; }
      stagePerson(old, frame < takeBox + 10 ? 'idle' : 'recoil', frame < takeBox + 10 ? 'worried' : 'surprised', [-.53, 0, -.14], takeBox + 8);
      stagePerson(rich, frame < runAway - 7 ? 'snatch' : 'walk', 'angry', mix([.59, 0, .38], [2.92, 0, -.28], escape), takeBox);
      const hand = handPoint(rich, frame, cameraVector, 'R', 'hand');
      cash = mix(cashOnTable, [hand[0], hand[1] - .05, hand[2]], ease((frame - takeBox - 7) / 5));
      break;
    }
    case 'girl': {
      const entrance = ease(local / 24);
      old.gaze = [.02, .85, .36];
      child.gaze = [-.59, 1.32, .12];
      if (local < 24) { child.view = 'side'; child.dir = -1; child.pace = 1.5; }
      stagePerson(old, 'bow', 'worried', [-.60, 0, .04]);
      stagePerson(child, local < 24 ? 'walk' : 'handOut', 'worried', mix([1.66, 0, .43], [.19, 0, .36], entrance));
      break;
    }
    case 'arrival': {
      const arrival = ease(local / 46);
      if (local < 46) for (const person of [rich, child, old]) { person.view = 'side'; person.dir = 1; }
      stagePerson(mother, 'tired', 'tired');
      stagePerson(rich, local < 46 ? 'walk' : 'lookSide', 'worried', mix([-2.45, 0, -.86], [-1.46, 0, -.65], arrival));
      const grip = handPoint(rich, frame, cameraVector, 'R', 'hand');
      cash = [grip[0], grip[1] - .06, grip[2]];
      stagePerson(child, local < 46 ? 'walk' : 'idle', 'worried', mix([-.98, 0, .47], [.17, 0, .45], arrival));
      stagePerson(old, local < 46 ? 'walk' : 'idle', 'worried', mix([-1.78, 0, .03], [-.49, 0, .08], arrival));
      break;
    }
    case 'transfer': {
      old.reach = patientHand;
      old.gaze = patientHand;
      child.gaze = [.68, 1.11, -.25];
      stagePerson(old, frame >= aging ? 'tired' : 'reach', frame >= aging ? 'tired' : 'worried', [-.41, 0, .05], frame >= aging ? aging : gift - 8);
      stagePerson(mother, 'handOut', frame >= gift + 51 ? 'happy' : 'tired');
      stagePerson(child, 'lookUp', 'worried', [.14, 0, .53]);
      const hand = handPoint(old, frame, cameraVector, 'R');
      stream = [hand, patientHand, unit((frame - gift) / 55)];
      break;
    }
    case 'sacrifice':
      old.gaze = [.90, 1.26, -.34];
      stagePerson(old, 'tired', 'tired', [-.4, 0, .14]);
      stagePerson(mother, 'idle', 'happy');
      stagePerson(child, 'idle', 'worried', [.45, 0, .51]);
      break;
    case 'return': {
      const transfer = frame >= giveBack - 3;
      rich.reach = transfer ? patientHand : [-.14, .93, .35];
      rich.gaze = [.82, 1.23, -.28];
      stagePerson(rich, 'reach', 'worried', [-.10, 0, .38], transfer ? giveBack - 4 : scene.startFrame);
      stagePerson(old, 'handOut', 'happy', [-.86, 0, .02]);
      stagePerson(mother, 'handOut', 'happy');
      const hand = handPoint(rich, frame, cameraVector, 'R');
      const oldHand = handPoint(old, frame, cameraVector, 'R');
      cash = mix([hand[0], hand[1] - .05, hand[2]], [oldHand[0], oldHand[1] -.07, oldHand[2]], ease((local - 24) / 14));
      stream = [hand, patientHand, unit((frame - giveBack) / 51)];
      if (transfer) watch = [hand[0] + .03, hand[1] - .09, hand[2] + .06];
      dial = Math.PI * 2 * (1 - ease((frame - giveBack) / 44));
      break;
    }
    case 'recovery':
      mother.gaze = [.0, .86, .53];
      stagePerson(mother, 'nod', 'happy');
      stagePerson(child, 'handOut', 'happy', [.13, 0, .46]);
      stagePerson(nurse, 'idle', 'happy', [1.32, 0, -.86]);
      break;
    case 'thanks':
      mother.sit = false;
      child.gaze = [-.57, 1.28, .02];
      stagePerson(old, 'handOut', 'happy', [-.72, 0, .12]);
      stagePerson(mother, 'bow', 'happy', [.59, 0, -.11]);
      stagePerson(child, 'handOut', 'happy', [.16, 0, .45]);
      break;
    case 'fund': {
      table = true;
      cash = cashOnTable;
      rich.gaze = [-.60, 1.34, -.10];
      stagePerson(rich, 'present', 'happy', [.40, 0, -.23]);
      stagePerson(nurse, 'handOut', 'happy', [-.62, 0, -.08]);
      const hand = handPoint(nurse, frame, cameraVector, 'R');
      coin = mix(hand, [.28, 1.013, .29], ease((local - 36) / 19));
      stagePerson({...mother, sit: false}, 'idle', 'happy', [.99, 0, -.82]);
      break;
    }
  }

  const sky = sunny ? '#b9d6cf' : hasHospital ? '#c0d3cc' : '#e5b890';
  const warmLight = sunny ? '#ffe0a8' : hasHospital ? '#fdf1d4' : '#ffcf99';
  const whitening = ease((frame - aging) / 8);

  return <ThreeCanvas width={width} height={height}
    gl={{antialias: true}}
    camera={{position: camera, fov: 34, near: .1, far: 52}}
    onCreated={({gl}) => { gl.setClearAlpha(1); }}>
    <Camera position={camera} target={shot.target} />
    <color attach="background" args={[sky]} />
    {!hospitalBed && <fog attach="fog" args={[sky, 7, 22]} />}
    <hemisphereLight args={['#fff5dc', '#847a80', 1.68]} />
    <directionalLight position={[-3.2, 5, 4.2]} color={warmLight} intensity={2.55} />
    <directionalLight position={[3.8, 3.8, -3.5]} color="#bbdfeb" intensity={1.01} />
    <Sets place={shot.place} />
    {table && <SalesTable />}
    {cash && <CashBox p={cash} />}
    {coin && <Coin p={coin} spin={frame * .038} />}
    {suitcase && <Suitcase p={suitcase} opening={opening} />}
    {watch && <Watch p={watch} angle={dial} scale={scene.id === 'return' ? .52 : 1} />}
    {stream && <GiftLight from={stream[0]} to={stream[1]} progress={stream[2]} />}
    {scene.id === 'fund' && <FundMarker />}
    {cast.map((actor) => <group key={actor.seed}>
      {!actor.sit && <Blob p={actor.p} size={actor.who === 'kid' ? .23 : .32} />}
      <Character c={actor.who === 'oldman' ? {...actor, hairLight: whitening} : actor} f={frame} cam={cameraVector} />
    </group>)}
  </ThreeCanvas>;
}

function Camera({position, target}: {position: Point; target: Point}) {
  const camera = useThree((state) => state.camera);
  camera.layers.enable(CHARACTER_LAYER);
  camera.position.set(...position);
  camera.lookAt(...target);
  camera.updateMatrixWorld();
  return null;
}

function Blob({p, size}: {p: Point; size: number}) {
  return <mesh position={[p[0], .013, p[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={[size, size * .58, 1]}>
    <circleGeometry args={[1, 28]} />
    <meshBasicMaterial color="#231f2a" transparent opacity={.17} depthWrite={false} />
  </mesh>;
}

function Word({frame, width}: {frame: number; width: number}) {
  const active = timeline.words.find(({endFrame}) => frame < endFrame);
  if (!active) return null;
  const scale = width / 1080;
  const pop = interpolate(frame - active.startFrame, [0, 2, 5], [.94, 1.035, 1], clamp);
  return <div style={{
    position: 'absolute', left: 0, right: 0, top: '74%', textAlign: 'center',
    fontFamily: 'DejaVu Sans, Arial, sans-serif', fontSize: (active.w.length > 15 ? 70 : 91) * scale,
    fontWeight: 800, letterSpacing: -1.9 * scale, whiteSpace: 'nowrap',
    color: '#fff3d2', WebkitTextStroke: (10 * scale) + 'px #211b25',
    paintOrder: 'stroke fill', textShadow: '0 ' + 5 * scale + 'px ' + 5 * scale + 'px #1a1821b3',
    transform: 'translateY(-50%) scale(' + pop + ')',
  }}>{active.w}</div>;
}

export function Film() {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  return <AbsoluteFill style={{background: '#d4c8b1'}}>
    <World frame={frame} width={width} height={height} />
    <AbsoluteFill style={{pointerEvents: 'none', background: 'radial-gradient(ellipse at 50% 44%, transparent 48%, #161b2b46 100%)'}} />
    <Word frame={frame} width={width} />
  </AbsoluteFill>;
}
