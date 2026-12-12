import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDolphinPod, createDolphinGeometries } from './shipBuilder';

test('createDolphinGeometries builds valid sculpted Lathe/Extrude dolphin parts oriented toward -Z', () => {
  const geos = createDolphinGeometries();
  const parts = [
    geos.bodyGeo,
    geos.bellyGeo,
    geos.dorsalGeo,
    geos.pectoralGeo,
    geos.flukeGeo,
    geos.eyeGeo,
    geos.splashGeo,
  ];
  for (const g of parts) {
    const pos = g.getAttribute('position');
    assert.ok(pos && pos.count >= 12);
    for (let i = 0; i < pos.count; i += 1) {
      assert.ok(Number.isFinite(pos.getX(i)));
      assert.ok(Number.isFinite(pos.getY(i)));
      assert.ok(Number.isFinite(pos.getZ(i)));
    }
  }
  const bodyPos = geos.bodyGeo.getAttribute('position');
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < bodyPos.count; i += 1) {
    const z = bodyPos.getZ(i);
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  assert.ok(minZ < -1.0, `Expected forward rostrum toward -Z (< -1.0), got ${minZ}`);
  assert.ok(maxZ > 0.85, `Expected peduncle tail toward +Z (> 0.85), got ${maxZ}`);
  for (const g of parts) g.dispose();
});

test('buildDolphinPod animates leaping breach heights and disposes cleanly', () => {
  const pod = buildDolphinPod(4);
  assert.equal(pod.group.children.length, 8); // 4 dolphins + 4 splash rings
  pod.update(1.4, 12, -8, 0.4, 9.5, () => 0.3, true);
  let breachedAboveWater = false;
  for (let i = 0; i < pod.group.children.length; i += 2) {
    if (pod.group.children[i].position.y > 0.5) {
      breachedAboveWater = true;
    }
  }
  assert.ok(breachedAboveWater, 'At least one dolphin should arch above the wave surface');
  pod.update(1.4, 12, -8, 0.4, 9.5, () => 0.3, false);
  assert.equal(pod.group.visible, false);
  pod.dispose();
});
