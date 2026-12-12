import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  createHarpoonTetherRig,
  createLightningCoronaGeometry,
  createMortarBeaconShaderMaterial,
  createSculptedOrdnanceShellGeometry,
  createSculptedSmokeCloudGeometry,
  disposeHarpoonTetherRig,
  updateHarpoonTetherRig,
} from './combatVfx3d';

test('combatVfx3d sculpted geometries produce valid multi-lobe vertices and normals', () => {
  const smoke = createSculptedSmokeCloudGeometry();
  const smokePos = smoke.getAttribute('position');
  assert.ok(smokePos.count > 40);
  for (let i = 0; i < smokePos.count; i += 1) {
    assert.ok(Number.isFinite(smokePos.getX(i)));
    assert.ok(Number.isFinite(smokePos.getY(i)));
    assert.ok(Number.isFinite(smokePos.getZ(i)));
  }
  smoke.dispose();

  const corona = createLightningCoronaGeometry();
  const coronaPos = corona.getAttribute('position');
  assert.ok(coronaPos.count > 20);
  corona.dispose();

  const shell = createSculptedOrdnanceShellGeometry();
  const shellPos = shell.getAttribute('position');
  assert.ok(shellPos.count > 40);
  let maxZ = -Infinity;
  for (let i = 0; i < shellPos.count; i += 1) {
    const z = shellPos.getZ(i);
    assert.ok(Number.isFinite(z));
    if (z > maxZ) maxZ = z;
  }
  assert.ok(maxZ > 0.34);
  shell.dispose();
});

test('mortar shader material initializes uniforms cleanly and harpoon tether rig positions 10 catenary segments', () => {
  const mat = createMortarBeaconShaderMaterial();
  assert.equal(mat.uniforms.uTime.value, 0);
  assert.equal(mat.uniforms.uProgress.value, 0);
  mat.dispose();

  const rig = createHarpoonTetherRig();
  assert.equal(rig.ropeSegments.length, 10);
  assert.equal(rig.group.visible, false);

  const up = new THREE.Vector3(0, 1, 0);
  const p0 = new THREE.Vector3();
  const p1 = new THREE.Vector3();
  const dir = new THREE.Vector3();
  updateHarpoonTetherRig(rig, true, 0, 2, 0, 20, 3, -10, 1.5, false, up, p0, p1, dir);

  assert.equal(rig.group.visible, true);
  assert.equal(rig.hookGroup.position.x, 20);
  assert.equal(rig.hookGroup.position.z, -10);
  assert.ok(rig.ropeSegments[4].position.y < 2.5);

  disposeHarpoonTetherRig(rig);
});
