import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildHeadingTicks,
  classifyHullDelta,
  computeCannonballBlastOutTrajectory,
  computeCannonballFlightTarget,
  computeDeviceIsMobile,
  computeOffscreenEdgeMarker,
  computeRadialWheelOffset,
  computeSpecularSample,
  computeUiScaleFactor,
  computeWindTapeOffsets,
  getColorblindAmmoShape,
  getColorblindHullSymbol,
  getCrossedBossThresholds,
  getSignedAngleDiffDeg,
  hasCaptainSave,
  sampleCannonballZigzagPoint,
  sampleQuadraticBezier,
  splitBannerTitleLines,
  stepComboStreak,
  summarizeMobileAbilities,
  swapPopAt,
  findByNumericIndex,
} from './uiEffects';

test('computeSpecularSample centers percentages and bounds tilt', () => {
  const center = computeSpecularSample(200, 150, {
    left: 100,
    top: 50,
    width: 200,
    height: 200,
  });
  assert.equal(center.mxPct, 50);
  assert.equal(center.myPct, 50);
  assert.equal(center.rx, 0);
  assert.equal(center.ry, 0);

  const corner = computeSpecularSample(999, -50, {
    left: 100,
    top: 50,
    width: 200,
    height: 200,
  });
  assert.equal(corner.mxPct, 100);
  assert.equal(corner.myPct, 0);
  assert.equal(corner.rx, 2.1);
  assert.equal(corner.ry, 2.1);
});

test('getCrossedBossThresholds detects single and multiple threshold breaks', () => {
  assert.deepEqual(getCrossedBossThresholds(100, 100, 80, 100), []);
  assert.deepEqual(getCrossedBossThresholds(80, 100, 72, 100), [0.75]);
  assert.deepEqual(getCrossedBossThresholds(80, 100, 20, 100), [0.75, 0.5, 0.25]);
  assert.deepEqual(getCrossedBossThresholds(null, null, 70, 100), []);
  assert.deepEqual(getCrossedBossThresholds(50, 100, 120, 120), []);
});

test('sampleQuadraticBezier hits endpoints and arched midpoint', () => {
  const start = sampleQuadraticBezier(10, 20, 60, 0, 110, 80, 0);
  assert.deepEqual(start, { x: 10, y: 20 });

  const end = sampleQuadraticBezier(10, 20, 60, 0, 110, 80, 1);
  assert.deepEqual(end, { x: 110, y: 80 });

  const mid = sampleQuadraticBezier(0, 100, 50, 0, 100, 100, 0.5);
  assert.equal(mid.x, 50);
  assert.equal(mid.y, 50);
});

test('heading chronometer tape wraps angles cleanly and projects cardinal ticks and wind sweet spots', () => {
  assert.equal(getSignedAngleDiffDeg(350, 10), -20);
  assert.equal(getSignedAngleDiffDeg(10, 350), 20);

  const ticks = buildHeadingTicks(0, 130, 15);
  const north = ticks.find((t) => t.deg === 0);
  assert.ok(north);
  assert.equal(north.cardinal, 'N');
  assert.equal(north.xPct, 50);

  const wind = computeWindTapeOffsets(108, 0, 130);
  assert.equal(wind.sweetSpotsXPct.includes(50), true);
});

test('combo streak increments on scored events and decays to zero after window expires', () => {
  const s1 = stepComboStreak(0, 0, 0.016, true);
  assert.equal(s1.streak, 1);
  assert.ok(s1.timer > 7);

  const s2 = stepComboStreak(s1.streak, s1.timer, 0.5, true);
  assert.equal(s2.streak, 2);

  const decayed = stepComboStreak(s2.streak, 0.4, 0.5, false);
  assert.equal(decayed.streak, 0);
  assert.equal(decayed.timer, 0);
});

test('computeOffscreenEdgeMarker hides onscreen targets and clamps offscreen & behind-camera bearings', () => {
  const onscreen = computeOffscreenEdgeMarker(720, 450, true, 1440, 900);
  assert.equal(onscreen.visible, false);

  const right = computeOffscreenEdgeMarker(2000, 450, true, 1440, 900);
  assert.equal(right.visible, true);
  assert.ok(right.xPct > 95);
  assert.equal(right.angleDeg, 0);

  const behind = computeOffscreenEdgeMarker(720, 100, false, 1440, 900);
  assert.equal(behind.visible, true);
  assert.ok(behind.yPct > 80);
  assert.equal(behind.angleDeg, 90);
});

test('classifyHullDelta distinguishes damage, heal, and unchanged states', () => {
  assert.equal(classifyHullDelta(80, 62), 'damage');
  assert.equal(classifyHullDelta(62, 86), 'heal');
  assert.equal(classifyHullDelta(86, 86), 'none');
});

test('computeDeviceIsMobile detects narrow touch, coarse pointer, mobile landscape, and mobile UA accurately', () => {
  assert.equal(computeDeviceIsMobile(390, true), true);
  assert.equal(computeDeviceIsMobile(844, true), true);
  assert.equal(computeDeviceIsMobile(1023, true), true);
  assert.equal(computeDeviceIsMobile(1024, true), false);
  assert.equal(computeDeviceIsMobile(1440, false), false);
  assert.equal(computeDeviceIsMobile(390, false), false);

  // Coarse pointer (e.g. mobile/touch emulator or WebView without ontouchstart)
  assert.equal(computeDeviceIsMobile(390, false, { viewportHeight: 844, hasCoarsePointer: true }), true);
  // Wide phone/tablet in short landscape (e.g. 1080x480)
  assert.equal(computeDeviceIsMobile(1080, true, { viewportHeight: 480, hasCoarsePointer: true }), true);
  // Mobile UA (e.g. Android/iPhone iframe reporting > 1024px CSS viewport or missing ontouchstart)
  assert.equal(computeDeviceIsMobile(1180, false, { viewportHeight: 820, hasMobileUserAgent: true }), true);
  // Desktop touchscreen laptop (fine pointer, non-mobile UA, tall height) remains desktop
  assert.equal(
    computeDeviceIsMobile(1366, true, {
      viewportHeight: 768,
      hasCoarsePointer: false,
      hasMobileUserAgent: false,
    }),
    false,
  );
});

test('computeRadialWheelOffset distributes radial ammo buttons cleanly upward and leftward', () => {
  const first = computeRadialWheelOffset(0, 7, 122);
  const last = computeRadialWheelOffset(6, 7, 122);
  assert.ok(first.x < -100);
  assert.ok(last.y < -100);
  assert.ok(Math.abs(Math.hypot(first.x, first.y) - 122) < 1);
  assert.ok(Math.abs(Math.hypot(last.x, last.y) - 122) < 1);
});

test('computeUiScaleFactor and colorblind symbols return distinct accessibility values', () => {
  assert.equal(computeUiScaleFactor('compact'), 0.9);
  assert.equal(computeUiScaleFactor('normal'), 1);
  assert.equal(computeUiScaleFactor('large'), 1.12);

  const shapes = new Set([
    getColorblindAmmoShape('round'),
    getColorblindAmmoShape('chain'),
    getColorblindAmmoShape('grape'),
    getColorblindAmmoShape('incendiary'),
    getColorblindAmmoShape('mortar'),
    getColorblindAmmoShape('harpoonBolt'),
    getColorblindAmmoShape('cursed'),
  ]);
  assert.equal(shapes.size, 7);
  assert.notEqual(getColorblindHullSymbol(80), getColorblindHullSymbol(40));
  assert.notEqual(getColorblindHullSymbol(40), getColorblindHullSymbol(15));
});

test('hasCaptainSave detects fresh empty profile vs any saved progression', () => {
  assert.equal(
    hasCaptainSave({
      unlockedAct: 1,
      doubloons: 0,
      totalUpgradeLevel: 0,
      hiredOfficersCount: 0,
      endlessBestWave: 0,
      bestScore: 0,
      completedSecretsCount: 0,
    }),
    false,
  );

  assert.equal(
    hasCaptainSave({
      unlockedAct: 1,
      doubloons: 533,
      totalUpgradeLevel: 0,
      hiredOfficersCount: 0,
      endlessBestWave: 0,
      bestScore: 0,
      completedSecretsCount: 0,
    }),
    true,
  );

  assert.equal(
    hasCaptainSave({
      unlockedAct: 2,
      doubloons: 0,
      totalUpgradeLevel: 0,
      hiredOfficersCount: 0,
      endlessBestWave: 0,
      bestScore: 0,
      completedSecretsCount: 0,
    }),
    true,
  );
});

test('computeCannonballFlightTarget projects random rightward trajectories across viewport', () => {
  const high = computeCannonballFlightTarget(64, 120, 1440, 900, 0.9, 0.1);
  const low = computeCannonballFlightTarget(64, 120, 1440, 900, 0.1, 0.95);
  assert.ok(high.dx > 400);
  assert.ok(low.dx > 350);
  assert.ok(low.dy > high.dy);
  assert.ok(Math.abs(high.angleDeg) < 80);
  assert.ok(high.distancePx >= high.dx);
});

test('computeCannonballBlastOutTrajectory shoots strictly up and right across desktop and mobile viewports', () => {
  const desktop = computeCannonballBlastOutTrajectory(1280, 720);
  assert.ok(desktop.dx > 300);
  assert.ok(desktop.dy < -200);
  assert.ok(desktop.angleDeg < -20 && desktop.angleDeg > -65);

  const mobile = computeCannonballBlastOutTrajectory(390, 844);
  assert.ok(mobile.dx >= 180);
  assert.ok(mobile.dy <= -150);
  assert.ok(mobile.angleDeg < 0);
});

test('splitBannerTitleLines splits multi-word titles onto two balanced lines', () => {
  assert.deepEqual(splitBannerTitleLines('Black Pennant'), ['Black', 'Pennant']);
  assert.deepEqual(splitBannerTitleLines('Чёрный Вымпел'), ['Чёрный', 'Вымпел']);
  assert.deepEqual(splitBannerTitleLines('La Bannière Noire'), ['La Bannière', 'Noire']);
  assert.deepEqual(splitBannerTitleLines('ブラックペナント'), ['ブラックペナント']);
});

test('sampleCannonballZigzagPoint carves multi-turn zig-zag reversals, scales up, and fades at end', () => {
  const s0 = sampleCannonballZigzagPoint(0, 1280, 720);
  const s1 = sampleCannonballZigzagPoint(0.2, 1280, 720);
  const s2 = sampleCannonballZigzagPoint(0.4, 1280, 720);
  const s3 = sampleCannonballZigzagPoint(0.6, 1280, 720);
  const s4 = sampleCannonballZigzagPoint(1.0, 1280, 720);

  assert.equal(s0.dx, 0);
  assert.equal(s0.dy, 0);
  assert.equal(s0.opacity, 1);

  // Verifies genuine zig-zag direction reversals (left -> right -> left -> far right-up)
  assert.ok(s1.dx < -100 && s1.dy > 40);
  assert.ok(s2.dx > 120);
  assert.ok(s3.dx < -40 && s3.dy > 100);
  assert.ok(s4.dx > 400 && s4.dy < -80);

  assert.ok(s4.scale > s2.scale && s2.scale > s0.scale);
  assert.equal(s4.opacity, 0);
});

test('summarizeMobileAbilities counts ready skills, active effects, and storm readiness accurately', () => {
  const allReady = summarizeMobileAbilities({
    doubleBroadsideCooldown: 0,
    portCooldown: 0,
    stbdCooldown: 0,
    harpoonCooldown: 0,
    harpoonActive: false,
    smokeCooldown: 0,
    smokeActive: false,
    stormRage: 100,
    stormWakeActive: false,
    mineCooldown: 0,
    surgeCooldown: 0,
  });
  assert.deepEqual(allReady, {
    totalCount: 6,
    readyCount: 6,
    anyActive: false,
    stormReady: true,
  });

  const midCombat = summarizeMobileAbilities({
    doubleBroadsideCooldown: 4.5,
    portCooldown: 0.9,
    stbdCooldown: 0,
    harpoonCooldown: 0,
    harpoonActive: true,
    smokeCooldown: 8.2,
    smokeActive: false,
    stormRage: 45,
    stormWakeActive: false,
    mineCooldown: 0,
    surgeCooldown: 3.1,
    wingSailCooldown: 0,
    hasWingSail: true,
  });
  assert.deepEqual(midCombat, {
    totalCount: 7,
    readyCount: 3, // harpoonActive + mine + wingSail
    anyActive: true,
    stormReady: false,
  });
});

test('swapPopAt removes middle and tail entries in O(1) and findByNumericIndex locates matching entry', () => {
  const list = [{ index: 10 }, { index: 20 }, { index: 30 }];
  swapPopAt(list, 1);
  assert.deepEqual(list, [{ index: 10 }, { index: 30 }]);
  assert.equal(findByNumericIndex(list, 30), list[1]);
  assert.equal(findByNumericIndex(list, 99), undefined);
  swapPopAt(list, 1);
  assert.deepEqual(list, [{ index: 10 }]);
});


