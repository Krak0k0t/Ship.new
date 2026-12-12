import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HITSTOP_MAX_SEC,
  HITSTOP_MIN_SEC,
  computeCameraShakeSample,
  createCameraRecoilState,
  stepCameraRecoil,
  stepHitstopAndTrauma,
  triggerBroadsideCameraRecoil,
  triggerCameraImpulse,
  triggerTactileHitstop,
} from './cameraFeedback';

test('triggerTactileHitstop clamps impact pause to 50-100ms and respects reduceEffects', () => {
  assert.equal(triggerTactileHitstop(0, 0.02), HITSTOP_MIN_SEC);
  assert.equal(triggerTactileHitstop(0, 0.075), 0.075);
  assert.equal(triggerTactileHitstop(0, 0.25), HITSTOP_MAX_SEC);
  assert.equal(triggerTactileHitstop(0.085, 0.06), 0.085);
  assert.equal(triggerTactileHitstop(0.08, 0.07, true), 0);
});

test('stepHitstopAndTrauma holds sim crawl during freeze window and restores full speed cleanly', () => {
  const s1 = stepHitstopAndTrauma(0.08, 0.9, 0.016, false);
  assert.equal(s1.isFrozen, true);
  assert.ok(s1.simTimeScale < 0.1);
  assert.ok(s1.nextHitstopTimer > 0.06 && s1.nextHitstopTimer < 0.08);
  assert.ok(s1.nextTrauma < 0.9);

  const s2 = stepHitstopAndTrauma(0.01, 0.5, 0.016, false);
  assert.equal(s2.nextHitstopTimer, 0);

  const s3 = stepHitstopAndTrauma(0, 0.4, 0.016, false);
  assert.equal(s3.isFrozen, false);
  assert.equal(s3.simTimeScale, 1);
});

test('computeCameraShakeSample produces damped non-linear positional and rotational impulses', () => {
  const zero = computeCameraShakeSample(0, 2.5, false);
  assert.deepEqual(zero, { posX: 0, posY: 0, posZ: 0, rotPitch: 0, rotYaw: 0, rotRoll: 0 });

  const reduced = computeCameraShakeSample(1.0, 2.5, true);
  assert.deepEqual(reduced, zero);

  const mild = computeCameraShakeSample(0.4, 1.23, false);
  const heavy = computeCameraShakeSample(1.0, 1.23, false);
  assert.ok(Math.abs(heavy.posX) > Math.abs(mild.posX));
  assert.ok(Math.abs(heavy.rotRoll) > Math.abs(mild.rotRoll));
  assert.ok(Math.abs(heavy.rotRoll) > 0.0001 && Math.abs(heavy.rotRoll) <= 0.04);
});

test('camera recoil kicks opposite to firing broadside and decays smoothly to zero', () => {
  const portState = createCameraRecoilState();
  const stbdState = createCameraRecoilState();
  triggerBroadsideCameraRecoil(portState, 0, 'port', 1, false);
  triggerBroadsideCameraRecoil(stbdState, 0, 'starboard', 1, false);

  assert.ok(portState.offsetX > 0.2, 'port volley kicks camera toward starboard');
  assert.ok(stbdState.offsetX < -0.2, 'starboard volley kicks camera toward port');
  assert.ok(portState.fovKick > 0.5, 'broadside punches FOV slightly');

  for (let i = 0; i < 60; i += 1) {
    stepCameraRecoil(portState, 0.016, false);
  }
  assert.ok(Math.abs(portState.offsetX) < 0.01);
  assert.ok(Math.abs(portState.fovKick) < 0.05);

  triggerCameraImpulse(stbdState, 1, 1, 2, true);
  assert.deepEqual(stbdState, { offsetX: 0, offsetZ: 0, fovKick: 0 });
});

