import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';

import {
  disposeObject3D,
  isSharedAsset,
  markSharedAsset,
  markSharedAssets,
} from './threeDispose';

test('disposeObject3D disposes non-shared geometries, materials, and textures once while preserving shared assets', () => {
  const counts = {
    ownedGeo: 0,
    sharedGeo: 0,
    ownedMat: 0,
    sharedMat: 0,
    ownedTex: 0,
    sharedTex: 0,
    inst: 0,
  };

  const ownedGeo = new THREE.BoxGeometry(1, 1, 1);
  const origOwnedGeoDispose = ownedGeo.dispose.bind(ownedGeo);
  ownedGeo.dispose = () => {
    counts.ownedGeo += 1;
    origOwnedGeoDispose();
  };

  const sharedGeo = markSharedAsset(new THREE.BoxGeometry(1, 1, 1));
  const origSharedGeoDispose = sharedGeo.dispose.bind(sharedGeo);
  sharedGeo.dispose = () => {
    counts.sharedGeo += 1;
    origSharedGeoDispose();
  };

  const ownedTex = new THREE.Texture();
  const origOwnedTexDispose = ownedTex.dispose.bind(ownedTex);
  ownedTex.dispose = () => {
    counts.ownedTex += 1;
    origOwnedTexDispose();
  };

  const sharedTex = markSharedAsset(new THREE.Texture());
  const origSharedTexDispose = sharedTex.dispose.bind(sharedTex);
  sharedTex.dispose = () => {
    counts.sharedTex += 1;
    origSharedTexDispose();
  };

  const ownedMat = new THREE.MeshBasicMaterial({ map: ownedTex, alphaMap: sharedTex });
  const origOwnedMatDispose = ownedMat.dispose.bind(ownedMat);
  ownedMat.dispose = () => {
    counts.ownedMat += 1;
    origOwnedMatDispose();
  };

  const sharedMat = markSharedAsset(new THREE.MeshBasicMaterial({ map: sharedTex }));
  const origSharedMatDispose = sharedMat.dispose.bind(sharedMat);
  sharedMat.dispose = () => {
    counts.sharedMat += 1;
    origSharedMatDispose();
  };

  const group = new THREE.Group();
  const meshA = new THREE.Mesh(ownedGeo, [ownedMat, sharedMat]);
  const meshB = new THREE.Mesh(ownedGeo, ownedMat);
  const inst = new THREE.InstancedMesh(sharedGeo, sharedMat, 4);
  const origInstDispose = inst.dispose.bind(inst);
  inst.dispose = () => {
    counts.inst += 1;
    origInstDispose();
  };

  group.add(meshA, meshB, inst);
  disposeObject3D(group);

  assert.equal(counts.ownedGeo, 1);
  assert.equal(counts.ownedMat, 1);
  assert.equal(counts.ownedTex, 1);
  assert.equal(counts.sharedGeo, 0);
  assert.equal(counts.sharedMat, 0);
  assert.equal(counts.sharedTex, 0);
  assert.equal(counts.inst, 1);

  assert.equal(isSharedAsset(sharedGeo), true);
  assert.equal(isSharedAsset(sharedMat), true);
  assert.equal(isSharedAsset(sharedTex), true);
  assert.equal(isSharedAsset(ownedGeo), false);

  const bag = markSharedAssets({
    a: new THREE.SphereGeometry(1, 4, 4),
    b: new THREE.MeshBasicMaterial(),
  });
  assert.equal(isSharedAsset(bag.a), true);
  assert.equal(isSharedAsset(bag.b), true);

  // Null/undefined safe
  disposeObject3D(null);
  disposeObject3D(undefined);
});

test('disposeObject3D disposes non-shared ShaderMaterial texture uniforms while preserving shared uniform textures', () => {
  let ownedTexDisposed = 0;
  let sharedTexDisposed = 0;
  let shaderMatDisposed = 0;

  const ownedTex = new THREE.Texture();
  const origOwned = ownedTex.dispose.bind(ownedTex);
  ownedTex.dispose = () => {
    ownedTexDisposed += 1;
    origOwned();
  };

  const sharedTex = markSharedAsset(new THREE.Texture());
  const origShared = sharedTex.dispose.bind(sharedTex);
  sharedTex.dispose = () => {
    sharedTexDisposed += 1;
    origShared();
  };

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uOwned: { value: ownedTex },
      uShared: { value: sharedTex },
      uArr: { value: [ownedTex, sharedTex] },
    },
  });
  const origMat = mat.dispose.bind(mat);
  mat.dispose = () => {
    shaderMatDisposed += 1;
    origMat();
  };

  const geo = new THREE.PlaneGeometry(1, 1);
  const mesh = new THREE.Mesh(geo, mat);
  disposeObject3D(mesh);

  assert.equal(ownedTexDisposed, 1);
  assert.equal(sharedTexDisposed, 0);
  assert.equal(shaderMatDisposed, 1);
});
