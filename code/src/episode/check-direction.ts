import assert from 'node:assert/strict';
import {PerspectiveCamera, Vector3} from 'three';
import {direction, frameFor} from './Direction';
import timeline from './timeline-estimated.json';

const camera = new PerspectiveCamera(36, 9 / 16, .10, 52);
for (let frame = 0; frame < timeline.frameCount; frame++) {
  const shot = direction(frame);
  assert(shot.scene.startFrame <= frame && frame < shot.scene.endFrame);
  assert([...shot.position, ...shot.target, shot.fov].every(Number.isFinite));
  assert(shot.fov >= 24 && shot.fov <= 46 && shot.captionY <= 84);
  const word = timeline.words.find(({endFrame}) => frame < endFrame);
  assert(word && word.startFrame <= frame);
  if (!shot.detail) continue;
  camera.position.set(...shot.position);
  camera.lookAt(...shot.target);
  camera.fov = shot.fov;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  const object = shot.detail === 'coin' ? new Vector3(-.20, 1.01, .43) : new Vector3(.34, 1.08, .38);
  object.project(camera);
  assert(Math.abs(object.x) < .76 && Math.abs(object.y) < .76, `Lost ${shot.detail} at frame ${frame}`);
}

assert.equal(direction(0).detail, 'coin');
assert.equal(direction(frameFor('turns its hands')).detail, 'watch');
