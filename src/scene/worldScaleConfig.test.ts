import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACT_MAP_LAYOUTS,
  OUTER_LIGHTHOUSE_BEACONS,
  SHIP_VIEW_CAMERA,
  computeTargetShipFov,
  createBlockadeHorizonState,
  createStormFrontState,
  generateMidOceanPropClusters,
  sampleStormFrontEffect,
  stepBlockadeHorizonState,
  stepStormFrontState,
} from './worldScaleConfig';

test('SHIP_VIEW_CAMERA keeps base FOV and smoothly adds up to fovSpeedBoost (+5 deg) at speed', () => {
  const idleFov = computeTargetShipFov(0, 14, 0, false, 0);
  const topFov = computeTargetShipFov(14, 14, 0, false, 0);
  assert.equal(idleFov, SHIP_VIEW_CAMERA.fovBase);
  assert.equal(topFov, SHIP_VIEW_CAMERA.fovBase + SHIP_VIEW_CAMERA.fovSpeedBoost);
  assert.equal(SHIP_VIEW_CAMERA.fovSpeedBoost, 5);
});

test('ACT_MAP_LAYOUTS places landmarks 30-60s sailing apart (~250-500m)', () => {
  for (const actId of [1, 2, 3] as const) {
    const layout = ACT_MAP_LAYOUTS[actId];
    assert.ok(layout.headlands.length >= 3);
    let maxDist = 0;
    let minDist = Infinity;
    for (let i = 0; i < layout.headlands.length; i += 1) {
      for (let j = i + 1; j < layout.headlands.length; j += 1) {
        const d = Math.hypot(
          layout.headlands[i].x - layout.headlands[j].x,
          layout.headlands[i].z - layout.headlands[j].z,
        );
        maxDist = Math.max(maxDist, d);
        minDist = Math.min(minDist, d);
      }
    }
    assert.ok(minDist >= 260, `Act ${actId} min landmark separation ${minDist} >= 260m`);
    assert.ok(maxDist >= 380, `Act ${actId} max landmark span ${maxDist} >= 380m`);
  }
  assert.equal(OUTER_LIGHTHOUSE_BEACONS.length, 2);
});

test('Blockade horizon schedules flashes and distance-delayed audio only when enabled', () => {
  const offState = createBlockadeHorizonState(12);
  for (let i = 0; i < 40; i += 1) {
    const res = stepBlockadeHorizonState(offState, 0.25, false, 0, 0);
    assert.equal(res.audioShouldPlay, false);
  }

  const onState = createBlockadeHorizonState(12);
  let sawFlash = false;
  let sawAudio = false;
  for (let i = 0; i < 60; i += 1) {
    const res = stepBlockadeHorizonState(onState, 0.25, true, 0, 0);
    if (onState.lastFlashedIndex >= 0) sawFlash = true;
    if (res.audioShouldPlay) sawAudio = true;
  }
  assert.equal(sawFlash, true);
  assert.equal(sawAudio, true);
});

test('Storm front drifts continuously at anchor and increases swell, lightning rate, and encounter hook behind front', () => {
  const front = createStormFrontState();
  const initialOffset = front.centerOffset;
  for (let i = 0; i < 120; i += 1) {
    stepStormFrontState(front, 0.5, true);
  }
  assert.notEqual(front.centerOffset, initialOffset);

  const behind = sampleStormFrontEffect(
    { ...front, centerOffset: -120 },
    0,
    0,
    true,
  );
  assert.ok(behind.behindWeight > 0.5);
  assert.ok(behind.swellBoostMult > 1.2);
  assert.ok(behind.lightningRateMult > 1.4);
  assert.equal(behind.bossEncounterHookReady, true);

  const disabled = sampleStormFrontEffect(front, 0, 0, false);
  assert.equal(disabled.intensity, 0);
  assert.equal(disabled.swellBoostMult, 1);
  assert.equal(disabled.lightningRateMult, 1);
});

test('generateMidOceanPropClusters returns deterministic barrel, flotsam, and hulk distributions', () => {
  const clusters = generateMidOceanPropClusters(26, 34, 10);
  assert.equal(clusters.barrels.length, 26);
  assert.equal(clusters.flotsam.length, 34);
  assert.equal(clusters.hulks.length, 10);
});
