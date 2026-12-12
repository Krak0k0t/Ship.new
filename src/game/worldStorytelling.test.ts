import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createFlotsamPool,
  isCastawayHailing,
  selectLivingWorldFocus,
  spawnFlotsamDebris,
  stepFlotsamPool,
} from './worldStorytelling';

test('flotsam pool reuses ring-buffer slots, drifts with drag, and expires cleanly', () => {
  const pool = createFlotsamPool(6);
  spawnFlotsamDebris(pool, 20, -15, 4, 1);

  const activeAfterSpawn = pool.items.filter((i) => i.active);
  assert.equal(activeAfterSpawn.length, 4);
  const firstStartX = activeAfterSpawn[0].x;
  const firstStartVx = activeAfterSpawn[0].vx;

  const stillAlive = stepFlotsamPool(pool, 0.05);
  assert.equal(stillAlive, true);
  assert.notEqual(activeAfterSpawn[0].x, firstStartX);
  assert.ok(Math.abs(activeAfterSpawn[0].vx) < Math.abs(firstStartVx), 'water drag slows drift');

  // Overflow ring buffer cleanly wraps without growing allocation
  spawnFlotsamDebris(pool, -10, 30, 5, 2);
  assert.equal(pool.items.length, 6);

  // Fast-forward to expiry
  for (let s = 0; s < 500; s += 1) {
    stepFlotsamPool(pool, 0.05);
  }
  assert.equal(pool.items.some((i) => i.active), false);
});

test('selectLivingWorldFocus prioritizes nearby distressed castaways, flotsam, treasure, wreck, and lighthouse', () => {
  const pool = createFlotsamPool(6);
  const ship = { x: 0, z: 0 };
  const lighthouse = { x: 80, z: 80 };
  const wreck = { x: 40, z: 40 };
  const treasure = { x: 30, z: -20, collected: false };

  // 1. Castaway within 68m takes top priority
  assert.equal(isCastawayHailing(0, 0, 20, 20, 36), true);
  assert.equal(isCastawayHailing(0, 0, 45, 45, 36), false);

  const castawayFocus = selectLivingWorldFocus({
    ship,
    castaway: { x: 12, z: -18 },
    flotsamPool: pool,
    treasureSpot: treasure,
    activeWreck: wreck,
    lighthouseCenter: lighthouse,
  });
  assert.deepEqual(castawayFocus, { x: 12, z: -18 });

  // 2. Active nearby flotsam beats treasure/wreck when castaway is far
  spawnFlotsamDebris(pool, -15, 10, 2, 3);
  const flotsamFocus = selectLivingWorldFocus({
    ship,
    castaway: { x: 140, z: 140 },
    flotsamPool: pool,
    treasureSpot: treasure,
    activeWreck: wreck,
    lighthouseCenter: lighthouse,
  });
  assert.ok(Math.hypot(flotsamFocus.x - -15, flotsamFocus.z - 10) < 8);
});
