import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {Color, Vector3} from 'three';
import {Character, CHARACTER_LAYER, handPoint, setCharTint, type ActName, type PersonP} from '../engine/chars/rig';
import {CashBox, Coin, FundMarker, GiftLight, SalesTable, Suitcase, Watch} from './Props';
import {Sets} from './Sets';
import timeline from './timeline-estimated.json';

import {direction, ease, frameFor, mix, unit, type Point} from './Direction';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const revealCoin = frameFor('one coin,');
const explainGift = frameFor('give that day');
const turnWatch = frameFor('turns its hands');
const takeBox = frameFor('snatches the');
const runAway = frameFor('runs away.');
const aging = frameFor('His hair');
const gift = frameFor('transfer a day');
const giveBack = frameFor('willingly gives');
const showCase = frameFor('full of money.');

const cashOnTable: Point = [.42, .917, .095];
const fundBox: Point = [.29, .917, .29];
const watchPoint: Point = [.32, 1.12, .63];
const patientHand: Point = [.52, 1.13, -.17];

function World({frame, width, height}: {frame: number; width: number; height: number}) {
  const {scene, position: camera, target, fov, place, detail} = direction(frame);
  const local = frame - scene.startFrame;
  const cameraVector = new Vector3(...camera);
  const hospital = place === 'hospital';
  const sunny = place === 'courtyard';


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
    case 'offer': {
      table = true;
      cash = cashOnTable;
      old.gaze = frame < 34 ? [-.2, .94, .43] : 'cam';
      old.beats = [[31, 'nod'], [58, 'blink']];
      stagePerson(old, 'handOut', 'happy', [-.03, 0, -.28]);
      const palm = handPoint(old, frame, cameraVector, 'R');
      const lift = frame < 11 ? .15 * (1 - unit(frame / 11) ** 2) : .045 * Math.sin(Math.PI * unit((frame - 11) / 11));
      const firstCoin: Point = [-.20, .937 + lift, .43];
      coin = mix(firstCoin, [palm[0], palm[1], palm[2] + .055], ease((frame - 23) / 15));
      break;
    }
    case 'terms': {
      table = true;
      cash = cashOnTable;
      stagePerson(old, 'point', 'neutral', [-.49, 0, -.24]);
      const shopper: PersonP = {...rich, who: 'shopper2', seed: 11, gaze: [0, 1.08, .0]};
      stagePerson(shopper, 'handOut', 'surprised', [.55, 0, .07]);
      coin = [.02, .861, .42];
      if (frame >= explainGift - 16) {
        const entrance = ease((frame - explainGift + 16) / 15);
        const second: PersonP = {who: 'youngman', p: [.04, 0, -.53 - (1 - entrance) * .65], seed: 9, gaze: [.55, 1.12, .07]};
        stagePerson(second, entrance < 1 ? 'walk' : 'handOut', 'happy', second.p, explainGift - 16);
        const nearHand = handPoint(shopper, frame, cameraVector, 'R');
        const farHand = handPoint(second, frame, cameraVector, 'R');
        stream = [nearHand, farHand, unit((frame - explainGift) / 53)];
      }
      break;
    }
    case 'suitcase': {
      table = true;
      cash = cashOnTable;
      const step = ease(local / 34);
      stagePerson(old, 'idle', 'neutral');
      old.beats = [[showCase + 9, 'squint']];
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
      const wristRaised = frame >= turnWatch - 18;
      rich.reach = [.34, 1.14, .57];
      rich.swapArms = true;
      stagePerson(rich, wristRaised ? 'reach' : 'handOut', 'surprised', [.48, 0, .33], wristRaised ? turnWatch - 23 : scene.startFrame);
      rich.gaze = watchPoint;
      rich.beats = [[turnWatch + 29, 'gasp']];
      const wrist = handPoint(rich, frame, cameraVector, 'R', 'hand');
      const strapped: Point = [wrist[0] - .014, wrist[1] - .024, wrist[2] + .055];
      old.reach = wristRaised ? strapped : [.02, .95, .36];
      stagePerson(old, 'reach', 'neutral', detail === 'watch' ? [-.03, 0, .48] : [-.49, 0, .12]);
      old.gaze = watchPoint;
      const hand = handPoint(old, frame, cameraVector, 'R');
      coin = mix([-.055, .99, .39], hand, ease((frame - revealCoin) / 10));
      if (frame >= turnWatch - 14) {
        coin = undefined;
        watch = strapped;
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
      old.beats = [[scene.startFrame + 30, 'lean'], [scene.endFrame - 24, 'nod']];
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
      mother.beats = [[gift + 49, 'gasp']];
      child.beats = [[gift + 55, 'nod']];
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
      stagePerson(old, 'handOut', 'happy', [-.62, 0, .12]);
      old.beats = [[scene.startFrame + 30, 'nod']];
      stagePerson(mother, 'bow', 'happy', [.59, 0, -.11]);
      stagePerson(child, 'handOut', 'happy', [.16, 0, .45]);
      break;
    case 'fund': {
      table = true;
      cash = fundBox;
      rich.gaze = [-.60, 1.34, -.10];
      stagePerson(rich, 'present', 'happy', [.40, 0, -.23]);
      stagePerson(nurse, 'handOut', 'happy', [-.62, 0, -.08]);
      const hand = handPoint(nurse, frame, cameraVector, 'R');
      const deposit = ease((local - 26) / 20);
      if (local < 46) {
        coin = mix([hand[0], hand[1], hand[2] + .035], [.29, .924, .31], deposit);
        coin[1] += .13 * Math.sin(Math.PI * deposit);
      }
      stagePerson({...mother, sit: false}, 'idle', 'happy', [.99, 0, -.82]);
      break;
    }
  }

  const tension = scene.id === 'queue' || scene.id === 'theft';
  const warmth = sunny ? '#ffd79e' : hospital ? '#e7fbff' : tension ? '#e4bf99' : '#ffd4a7';
  const sky = sunny ? '#b5dacc' : hospital ? '#6b8388' : tension ? '#a1999f' : '#dfb18c';
  const tint = sunny ? '#fff2df' : hospital ? '#ebf1fa' : tension ? '#eeefff' : '#fff6e8';
  const whitening = ease((frame - aging) / 8);
  const lightAt: Point = hospital ? [-3.8, 3.8, -.40] : sunny ? [2.8, 5.4, -.8] : [-3.8, 5.8, 4.0];
  const glow = stream ? Math.sin(stream[2] * Math.PI) : 0;
  const shadowSize = width >= 1000 ? 1536 : 1024;

  return <ThreeCanvas width={width} height={height} shadows
    gl={{antialias: true}}
    camera={{position: camera, fov, near: .1, far: 52}}
    onCreated={({gl}) => { gl.setClearAlpha(1); }}>
    <Camera position={camera} target={target} fov={fov} tint={tint} />
    <color attach="background" args={[sky]} />
    {!hospital && <fog attach="fog" args={[sky, 6, 19]} />}
    <hemisphereLight args={[hospital ? '#daeffa' : '#fff2d7', '#6d555e', hospital ? 1.02 : 1.32]} />
    <directionalLight position={lightAt} color={warmth} intensity={hospital ? 2.7 : 2.85} castShadow
      shadow-mapSize-width={shadowSize} shadow-mapSize-height={shadowSize}
      shadow-camera-left={-5} shadow-camera-right={5}
      shadow-camera-top={5} shadow-camera-bottom={-5}
      shadow-bias={-.0004} shadow-normalBias={.018} />
    <directionalLight position={[3.8, 3.8, -3.5]} color={hospital ? '#acc7ff' : '#b6dfed'} intensity={.78} />
    {stream && <pointLight position={stream[1]} color="#ffcf73" intensity={glow * 2.1} distance={2.1} />}
    <Sets place={place} />
    {table && <SalesTable />}
    {cash && <CashBox p={cash} slot={scene.id === 'fund'} />}
    {coin && <Coin p={coin} spin={frame * .038} />}
    {suitcase && <Suitcase p={suitcase} opening={opening} />}
    {watch && <Watch p={watch} angle={dial} scale={scene.id === 'return' ? .53 : detail === 'watch' ? .79 : .68} />}
    {stream && <GiftLight from={stream[0]} to={stream[1]} progress={stream[2]} />}
    {scene.id === 'fund' && <FundMarker />}
    {cast.map((actor) => <group key={actor.seed}>
      {!actor.sit && <Blob p={actor.p} size={actor.who === 'kid' ? .23 : .32} />}
      <Character c={actor.who === 'oldman' ? {...actor, hairLight: whitening} : actor} f={frame} cam={cameraVector} />
    </group>)}
  </ThreeCanvas>;
}

function Camera({position, target, fov, tint}: {position: Point; target: Point; fov: number; tint: string}) {
  const camera = useThree((state) => state.camera);
  camera.layers.enable(CHARACTER_LAYER);
  camera.position.set(...position);
  camera.lookAt(...target);
  if ('fov' in camera) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  camera.updateMatrixWorld();
  const color = new Color(tint).lerp(new Color('#ffffff'), .46);
  setCharTint(color);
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
    position: 'absolute', left: 0, right: 0, top: direction(frame).captionY + '%', textAlign: 'center',
    fontFamily: 'DejaVu Sans, Arial, sans-serif', fontSize: (active.w.length > 12 ? 70 : 83) * scale,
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
