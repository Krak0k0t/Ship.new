import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DOUBLE_BROADSIDE_COOLDOWN_SEC,
  DOUBLE_BROADSIDE_PUNISH_RANGE,
  DOUBLE_BROADSIDE_PUNISH_SPEED_MULT,
  DOUBLE_BROADSIDE_RECOIL_SEC,
  DOUBLE_BROADSIDE_SPEED_MULT,
  DOUBLE_BROADSIDE_SPREAD_MULT,
  HARPOON_COOLDOWN_SEC,
  HARPOON_DURATION_SEC,
  HARPOON_SNAP_RANGE,
  SMOKE_COOLDOWN_SEC,
  SMOKE_DURATION_SEC,
  STORM_WAKE_DURATION_SEC,
  STORM_WAKE_MAX_RAGE,
  activateDoubleBroadsideAbility,
  activateSmokeAbility,
  activateStormWakeAbility,
  canActivateDoubleBroadside,
  computeHarpoonReelPull,
  computeHarpoonTetherForces,
  computeRecoilPunishSteering,
  consumeNextBroadsideSpreadPenalty,
  createInitialAbilityState,
  findHarpoonTarget,
  gainStormRage,
  stepAbilityState,
} from './abilities';

test('findHarpoonTarget prefers alive enemies inside range and forward arc', () => {
  const target = findHarpoonTarget(0, 0, 0, [
    { id: 1, x: 0, z: 25, alive: true }, // directly behind (-cos(0) = -1, so +z is behind)
    { id: 2, x: 4, z: -28, alive: true }, // ahead
    { id: 3, x: 0, z: -12, alive: false }, // sunk
    { id: 4, x: 0, z: -80, alive: true }, // out of range
  ]);
  assert.equal(target?.id, 2);

  const none = findHarpoonTarget(0, 0, 0, [{ id: 4, x: 0, z: -80, alive: true }]);
  assert.equal(none, null);
});

test('harpoon tether forces pull ships closer and snap past max tether distance', () => {
  const pull = computeHarpoonTetherForces(0, 0, 0, -34, 0.5);
  assert.equal(pull.snapped, false);
  assert.ok(pull.playerPullZ < 0);
  assert.ok(pull.enemyPullZ > 0);

  const snap = computeHarpoonTetherForces(0, 0, 0, -(HARPOON_SNAP_RANGE + 4), 0.1);
  assert.equal(snap.snapped, true);

  const reel = computeHarpoonReelPull(0, 0, 0, -24);
  const newDist = Math.hypot(reel.enemyX - reel.playerX, reel.enemyZ - reel.playerZ);
  assert.ok(newDist < 24);
  assert.ok(newDist >= 7);
});

test('phantom smoke triggers once off cooldown and decays cleanly', () => {
  let state = createInitialAbilityState();
  const res1 = activateSmokeAbility(state);
  assert.equal(res1.triggered, true);
  assert.equal(res1.state.smokeTimer, SMOKE_DURATION_SEC);
  assert.equal(res1.state.smokeCooldown, SMOKE_COOLDOWN_SEC);

  const res2 = activateSmokeAbility(res1.state);
  assert.equal(res2.triggered, false);

  state = stepAbilityState(res1.state, SMOKE_COOLDOWN_SEC + 0.1, false);
  assert.equal(state.smokeTimer, 0);
  assert.equal(state.smokeCooldown, 0);
});

test('storm wake overdrive requires 100% rage, resets rage on use, and squall trickles charge', () => {
  let state = createInitialAbilityState();
  const early = activateStormWakeAbility(state);
  assert.equal(early.triggered, false);

  state = gainStormRage(state, 70);
  assert.equal(state.stormRage, STORM_WAKE_MAX_RAGE);

  const activated = activateStormWakeAbility(state);
  assert.equal(activated.triggered, true);
  assert.equal(activated.state.stormRage, 0);
  assert.equal(activated.state.stormWakeTimer, STORM_WAKE_DURATION_SEC);

  // Rage cannot recharge while overdrive is active, but trickles in squalls once ended
  const during = gainStormRage(activated.state, 50);
  assert.equal(during.stormRage, 0);

  const after = stepAbilityState(activated.state, STORM_WAKE_DURATION_SEC + 1.0, true);
  assert.equal(after.stormWakeTimer, 0);
  assert.ok(after.stormRage > 0);
});

test('harpoon active timer clears target id when duration expires', () => {
  const latched = {
    ...createInitialAbilityState(),
    harpoonTargetId: 42,
    harpoonActiveTimer: HARPOON_DURATION_SEC,
    harpoonCooldown: HARPOON_COOLDOWN_SEC,
  };
  const expired = stepAbilityState(latched, HARPOON_DURATION_SEC + 0.1, false);
  assert.equal(expired.harpoonActiveTimer, 0);
  assert.equal(expired.harpoonTargetId, null);
  assert.ok(expired.harpoonCooldown > 0);
});

test('double broadside requires BOTH sides reloaded and enforces separate 75s cooldown', () => {
  const base = createInitialAbilityState();
  assert.equal(canActivateDoubleBroadside(base, 0, 0), true);
  assert.equal(canActivateDoubleBroadside(base, 0.8, 0), false);
  assert.equal(canActivateDoubleBroadside(base, 0, 0.8), false);

  const blocked = activateDoubleBroadsideAbility(base, 0.4, 0);
  assert.equal(blocked.triggered, false);

  const fired = activateDoubleBroadsideAbility(base, 0, 0);
  assert.equal(fired.triggered, true);
  assert.equal(fired.state.doubleBroadsideCooldown, DOUBLE_BROADSIDE_COOLDOWN_SEC);
  assert.equal(fired.state.doubleBroadsideCooldown, 75);
  assert.equal(fired.state.doubleBroadsideRecoilTimer, DOUBLE_BROADSIDE_RECOIL_SEC);
  assert.equal(fired.state.doubleBroadsideRecoilTimer, 5);
  assert.equal(fired.state.doubleBroadsideSpreadPenalty, true);
  assert.equal(DOUBLE_BROADSIDE_SPEED_MULT, 0.8);

  // Even 60s later when both sides are completely reloaded (0s, 0s), ability cannot be reused
  const at60s = stepAbilityState(fired.state, 60, false);
  assert.equal(at60s.doubleBroadsideRecoilTimer, 0);
  assert.ok(at60s.doubleBroadsideCooldown >= 14.9);
  assert.equal(canActivateDoubleBroadside(at60s, 0, 0), false);

  const after75s = stepAbilityState(at60s, 15.1, false);
  assert.equal(after75s.doubleBroadsideCooldown, 0);
  assert.equal(canActivateDoubleBroadside(after75s, 0, 0), true);
});

test('double broadside spread penalty increases spread by 50% for next single salvo only', () => {
  const base = createInitialAbilityState();
  const fired = activateDoubleBroadsideAbility(base, 0, 0).state;
  assert.equal(DOUBLE_BROADSIDE_SPREAD_MULT, 1.5);

  const nextShot = consumeNextBroadsideSpreadPenalty(fired, 0.12);
  assert.ok(Math.abs(nextShot.spreadRad - 0.18) < 1e-6);
  assert.equal(nextShot.state.doubleBroadsideSpreadPenalty, false);

  const secondShot = consumeNextBroadsideSpreadPenalty(nextShot.state, 0.12);
  assert.ok(Math.abs(secondShot.spreadRad - 0.12) < 1e-6);
});

test('enemy AI punishes active recoil window by closing distance or angling broadside within range', () => {
  const idle = computeRecoilPunishSteering(0, -60, 0, 0, 0, false);
  assert.equal(idle.punishing, false);
  assert.equal(idle.speedMult, 1);

  const far = computeRecoilPunishSteering(0, -(DOUBLE_BROADSIDE_PUNISH_RANGE + 20), 0, 0, 0, true);
  assert.equal(far.punishing, false);

  const closing = computeRecoilPunishSteering(0, 60, 0, 0, 0, true);
  assert.equal(closing.punishing, true);
  assert.equal(closing.speedMult, DOUBLE_BROADSIDE_PUNISH_SPEED_MULT);
  assert.ok(closing.desiredHeading !== null && Math.abs(closing.desiredHeading) < 0.05);

  const closeBroadside = computeRecoilPunishSteering(20, 0, 0.1, 0, 0, true);
  assert.equal(closeBroadside.punishing, true);
  assert.ok(closeBroadside.desiredHeading !== null);
});
