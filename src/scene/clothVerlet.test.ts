import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  createCapeClothSimFromPositions,
  createPennantClothGeoAndSim,
  stepCapeClothSim,
  stepPennantClothSim,
  syncCapeBufferGeometry,
} from './clothVerlet';

test('Verlet cape pins collar vertices and billows free hem backward with wind & speed', () => {
  const geo = new THREE.PlaneGeometry(0.58, 0.88, 6, 8);
  const posAttr = geo.attributes.position as THREE.BufferAttribute;
  const sim = createCapeClothSimFromPositions(posAttr.array as Float32Array, 7, 9);

  const restTopZ = sim.pos[2];
  const restHemZ = sim.pos[(9 * 7 - 4) * 3 + 2];

  for (let step = 0; step < 25; step += 1) {
    stepCapeClothSim(sim, {
      dt: 0.016,
      time: step * 0.016,
      shipSpeed: 11,
      turnInput: 0.65,
      shipRoll: 0.12,
      surgeY: 0,
      windAngleRelative: 0.4,
      combatIntensity: 0.6,
    });
  }

  // Collar row stays anchored to shoulders
  assert.equal(sim.pos[0], sim.restX[0]);
  assert.equal(sim.pos[1], sim.restY[1]);
  assert.equal(sim.pos[2], restTopZ);

  // Hem vertices billow backward (+Z) and stay finite without penetrating forward torso
  const hemCenterIdx = 8 * 7 + 3;
  assert.ok(sim.pos[hemCenterIdx * 3 + 2] > restHemZ + 0.04, 'hem billows backward in wind');
  assert.ok(Number.isFinite(sim.pos[hemCenterIdx * 3]), 'hem X remains finite');
  assert.ok(Math.abs(sim.pos[hemCenterIdx * 3] - sim.restX[hemCenterIdx]) > 0.01, 'turn deflects cape laterally');

  syncCapeBufferGeometry(sim, geo, true);
  assert.equal((geo.attributes.position as THREE.BufferAttribute).getZ(hemCenterIdx), sim.pos[hemCenterIdx * 3 + 2]);
});

test('Verlet cape lifts during airborne wave surge leap and maintains segment distances', () => {
  const geo = new THREE.PlaneGeometry(0.58, 0.88, 6, 8);
  const posAttr = geo.attributes.position as THREE.BufferAttribute;
  const sim = createCapeClothSimFromPositions(posAttr.array as Float32Array, 7, 9);

  for (let step = 0; step < 20; step += 1) {
    stepCapeClothSim(sim, {
      dt: 0.016,
      time: step * 0.016,
      shipSpeed: 9,
      turnInput: 0,
      shipRoll: 0,
      surgeY: 1.5,
    });
  }

  // Distance between adjacent vertical vertices along spine remains close to rest segment length
  const topSpine = 3;
  const midSpine = 4 * 7 + 3;
  const dy = sim.pos[midSpine * 3 + 1] - sim.pos[topSpine * 3 + 1];
  const dz = sim.pos[midSpine * 3 + 2] - sim.pos[topSpine * 3 + 2];
  const span = Math.hypot(dy, dz);
  assert.ok(span > 0.35 && span < 0.6, `spine cloth length conserved, got ${span}`);
});

test('Verlet swallowtail pennant pins mast hoist column, preserves UVs, and flutters in crosswind', () => {
  const { geometry, sim } = createPennantClothGeoAndSim(7, 3);
  const uvAttr = geometry.attributes.uv as THREE.BufferAttribute;
  assert.equal(sim.pinned[0], 1);
  assert.equal(sim.pinned[7], 1);
  assert.equal(uvAttr.getX(0), 0);
  assert.ok(uvAttr.getX(6) > 0.99);

  for (let step = 0; step < 30; step += 1) {
    stepPennantClothSim(sim, {
      dt: 0.016,
      time: step * 0.016,
      shipSpeed: 10,
      turnInput: 0.5,
      shipRoll: 0.1,
      surgeY: 0,
      windAngleRelative: 0.55,
      combatIntensity: 0.4,
    });
  }

  // Hoist edge stays fixed at z=0
  assert.equal(sim.pos[0], sim.restX[0]);
  assert.equal(sim.pos[2], sim.restZ[0]);

  // Tip vertices flutter laterally and stay trailing aft (+Z)
  const tipCenterIdx = 1 * 7 + 6;
  assert.ok(sim.pos[tipCenterIdx * 3 + 2] > 1.2, 'pennant streams aft behind mast');
  assert.ok(Math.abs(sim.pos[tipCenterIdx * 3]) > 0.01, 'pennant tail flutters laterally in crosswind');
  syncCapeBufferGeometry(sim, geometry, true);
  assert.equal(
    (geometry.attributes.position as THREE.BufferAttribute).getX(tipCenterIdx),
    sim.pos[tipCenterIdx * 3],
  );
});

