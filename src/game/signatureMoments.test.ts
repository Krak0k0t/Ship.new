import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ABYSSAL_EYE_CAMERA_CROUCH,
  ABYSSAL_EYE_SLOWMO_SEC,
  ABYSSAL_EYE_TIME_SCALE,
  KRAKEN_TELEGRAPH_SEC,
  activateAbyssalEyeEffect,
  computeLightningStrikeOutcome,
  computeWhirlpoolRimEjection,
  createAbyssalEyeState,
  evaluateTentacleSlamHit,
  isStormLightningEligible,
  pickStormLightningInterval,
  pickTallestMastTarget,
  pickVexmoreEscortTarget,
  startKrakenTeaserSequence,
  stepAbyssalEyeState,
  stepKrakenTeaserState,
} from './signatureMoments';

test('storm lightning eligibility activates in squalls, Act 2-3, and storm seas', () => {
  assert.equal(
    isStormLightningEligible({ act: 1, weather: 'tailwind', activeSeaId: 'base1', stormIntensity: 0.1 }),
    false,
  );
  assert.equal(
    isStormLightningEligible({ act: 1, weather: 'squall', activeSeaId: 'base1', stormIntensity: 0.2 }),
    true,
  );
  assert.equal(
    isStormLightningEligible({ act: 2, weather: 'tailwind', activeSeaId: 'base2', stormIntensity: 0.2 }),
    true,
  );
  assert.equal(
    isStormLightningEligible({ act: 3, weather: 'tailwind', activeSeaId: 'base3', stormIntensity: 0.2 }),
    true,
  );
  assert.equal(
    isStormLightningEligible({ act: 1, weather: 'tailwind', activeSeaId: 'dlc2', stormIntensity: 0.2 }),
    true,
  );
});

test('storm lightning interval spans 15-40s and tallest mast target prefers highest visible mast', () => {
  assert.equal(pickStormLightningInterval(0), 15);
  assert.equal(pickStormLightningInterval(1), 40);

  const picked = pickTallestMastTarget([
    { id: 0, kind: 'player', x: 0, z: 0, mastTopY: 9.1, sailLevel: 1, maxHp: 120, inFrame: true },
    { id: 100, kind: 'enemy', isBoss: true, x: 18, z: -20, mastTopY: 10.4, sailLevel: 1, maxHp: 320, inFrame: true },
    { id: 101, kind: 'enemy', x: -12, z: -15, mastTopY: 6.2, sailLevel: 1, maxHp: 100, inFrame: true },
    { id: 102, kind: 'enemy', isBoss: true, x: 90, z: 90, mastTopY: 14.0, sailLevel: 1, maxHp: 320, inFrame: false },
  ]);
  assert.ok(picked);
  assert.equal(picked.id, 100);
});

test('sail-drop counterplay deflects player lightning strike; normal strike deals 10-15% and burns sails', () => {
  const deflected = computeLightningStrikeOutcome({
    targetKind: 'player',
    maxHp: 120,
    sailLevel: 0.05,
    distToCamera: 28,
  });
  assert.equal(deflected.countered, true);
  assert.equal(deflected.damage, 0);
  assert.equal(deflected.burnSec, 0);
  assert.equal(deflected.shouldChar, false);

  const hit = computeLightningStrikeOutcome({
    targetKind: 'enemy',
    maxHp: 300,
    sailLevel: 1,
    distToCamera: 68,
  });
  assert.equal(hit.countered, false);
  assert.ok(hit.damage >= 30 && hit.damage <= 45);
  assert.ok(hit.burnSec >= 5 && hit.burnSec <= 10);
  assert.equal(hit.shouldChar, true);
  assert.ok(hit.thunderDelaySec > 0.3);
});

test('Abyssal Eye applies 0.4 timeScale for 0.6s and 15% camera crouch, then recovers cleanly', () => {
  const active = activateAbyssalEyeEffect(false);
  const stepMid = stepAbyssalEyeState(active, 0.2, false);
  assert.equal(stepMid.timeScale, ABYSSAL_EYE_TIME_SCALE);
  assert.ok(Math.abs(stepMid.cameraCrouchFactor - (1 - ABYSSAL_EYE_CAMERA_CROUCH)) < 0.05);
  assert.ok(stepMid.splashAlpha > 0);

  let state = stepMid.nextState;
  for (let i = 0; i < 40; i += 1) {
    state = stepAbyssalEyeState(state, 0.05, false).nextState;
  }
  const settled = stepAbyssalEyeState(state, 0.05, false);
  assert.equal(settled.timeScale, 1);
  assert.equal(settled.cameraCrouchFactor, 1);
  assert.equal(settled.splashAlpha, 0);
  assert.equal(ABYSSAL_EYE_SLOWMO_SEC, 0.6);
});

test('whirlpool core rim ejection inflicts bounded non-lethal damage and pushes hull to outer rim', () => {
  const lowHp = computeWhirlpoolRimEjection(2, 0, 0, 0, 16, 4, 120);
  assert.equal(lowHp.nextHp, 1);
  assert.equal(lowHp.damage, 3);
  assert.ok(Math.hypot(lowHp.ejectX, lowHp.ejectZ) >= 16);

  const zeroLeft = computeWhirlpoolRimEjection(0, 0, 0, 0, 16, 1, 120);
  assert.equal(zeroLeft.nextHp, 1);
  assert.equal(zeroLeft.damage, 0);

  const idleCheck = stepAbyssalEyeState(createAbyssalEyeState(), 0.1, false);
  assert.equal(idleCheck.timeScale, 1);
});

test('Kraken teaser state machine runs telegraph -> emerge -> overhang -> slam -> retreat and respects Surge dodge', () => {
  let state = startKrakenTeaserSequence();
  assert.equal(state.phase, 'telegraph');
  assert.equal(KRAKEN_TELEGRAPH_SEC, 1.5);

  let step = stepKrakenTeaserState(state, 1.5);
  state = step.nextState;
  assert.equal(state.phase, 'emerge');
  assert.equal(step.slamImpactNow, false);

  step = stepKrakenTeaserState(state, 0.55);
  state = step.nextState;
  assert.equal(state.phase, 'overhang');

  step = stepKrakenTeaserState(state, 0.45);
  state = step.nextState;
  assert.equal(state.phase, 'slam');

  step = stepKrakenTeaserState(state, 0.2);
  state = step.nextState;
  assert.equal(step.slamImpactNow, true);

  const dodged = evaluateTentacleSlamHit({
    targetX: 10,
    targetZ: 10,
    slamX: 12,
    slamZ: 10,
    slamRadius: 15,
    surgeY: 1.1,
    isPlayer: true,
    baseDamage: 24,
  });
  assert.equal(dodged.dodged, true);
  assert.equal(dodged.hit, false);
  assert.equal(dodged.damage, 0);

  const struck = evaluateTentacleSlamHit({
    targetX: 10,
    targetZ: 10,
    slamX: 12,
    slamZ: 10,
    slamRadius: 15,
    surgeY: 0,
    isPlayer: true,
    baseDamage: 24,
  });
  assert.equal(struck.hit, true);
  assert.ok(struck.damage > 0);

  // Pick Vexmore escort skips boss and seafort
  const escort = pickVexmoreEscortTarget([
    { id: 100, alive: true, isBoss: true, archetype: 'boss', x: 0, z: -30 },
    { id: 101, alive: true, isBoss: false, archetype: 'brig', x: 35, z: -26 },
  ]);
  assert.equal(escort?.id, 101);
});
