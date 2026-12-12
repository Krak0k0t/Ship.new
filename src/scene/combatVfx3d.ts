import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export interface MortarBeacon3D {
  mesh: THREE.Mesh;
  mat: THREE.ShaderMaterial;
}

export interface HarpoonTetherRig {
  group: THREE.Group;
  hookGroup: THREE.Group;
  hookFlukeGeo: THREE.BufferGeometry;
  hookShankGeo: THREE.BufferGeometry;
  hookCollarGeo: THREE.BufferGeometry;
  hookIronMat: THREE.MeshStandardMaterial;
  hookCollarMat: THREE.MeshStandardMaterial;
  ropeSegGeo: THREE.BufferGeometry;
  ropeMat: THREE.MeshStandardMaterial;
  ropeSegments: THREE.Mesh[];
}

/**
 * Multi-lobe billowing cloud geometry replacing bare dodecahedron smoke puffs.
 */
export function createSculptedSmokeCloudGeometry(): THREE.BufferGeometry {
  const lobeSpecs: Array<{ r: number; x: number; y: number; z: number; sx: number; sy: number; sz: number }> = [
    { r: 0.92, x: 0.0, y: 0.14, z: 0.0, sx: 1.08, sy: 0.94, sz: 1.04 },
    { r: 0.68, x: 0.66, y: -0.06, z: 0.32, sx: 1.02, sy: 0.88, sz: 0.98 },
    { r: 0.66, x: -0.62, y: 0.04, z: 0.38, sx: 0.96, sy: 0.92, sz: 1.04 },
    { r: 0.62, x: 0.22, y: 0.44, z: -0.56, sx: 0.98, sy: 0.86, sz: 0.96 },
    { r: 0.64, x: -0.34, y: -0.22, z: -0.44, sx: 1.04, sy: 0.84, sz: 0.94 },
  ];

  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < lobeSpecs.length; i += 1) {
    const spec = lobeSpecs[i];
    const lobe = new THREE.IcosahedronGeometry(spec.r, 1);
    lobe.scale(spec.sx, spec.sy, spec.sz);
    lobe.translate(spec.x, spec.y, spec.z);
    parts.push(lobe);
  }

  const merged = mergeGeometries(parts, false) ?? new THREE.IcosahedronGeometry(1.05, 1);
  for (const part of parts) part.dispose();

  const posAttr = merged.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i += 1) {
    const px = posAttr.getX(i);
    const py = posAttr.getY(i);
    const pz = posAttr.getZ(i);
    const ripple =
      1 +
      0.09 * Math.sin(px * 3.1 + py * 2.4) +
      0.06 * Math.cos(pz * 3.7 - py * 2.9);
    posAttr.setXYZ(i, px * ripple, py * ripple, pz * ripple);
  }
  posAttr.needsUpdate = true;
  merged.computeVertexNormals();
  return merged;
}

/**
 * Multi-ray jagged starburst corona disc rendered at 3D mast lightning strike impact points.
 */
export function createLightningCoronaGeometry(): THREE.BufferGeometry {
  const star = new THREE.Shape();
  const points = 10;
  for (let i = 0; i < points * 2; i += 1) {
    const ang = (i / (points * 2)) * Math.PI * 2;
    const isOuter = i % 2 === 0;
    const rad = isOuter ? (i % 4 === 0 ? 1.55 : 1.18) : 0.36;
    const x = Math.cos(ang) * rad;
    const y = Math.sin(ang) * rad;
    if (i === 0) star.moveTo(x, y);
    else star.lineTo(x, y);
  }
  star.closePath();

  const geo = new THREE.ExtrudeGeometry(star, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 1,
  });
  geo.center();
  return geo;
}

/**
 * Forged Lathe naval ogive ordnance shell with machined driving band & tail tracer cone,
 * rotated so its pointed ogive tip points along +Z to match projectile velocity alignment.
 */
export function createSculptedOrdnanceShellGeometry(): THREE.BufferGeometry {
  const geo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.001, -0.34),
      new THREE.Vector2(0.18, -0.29),
      new THREE.Vector2(0.15, -0.21),
      new THREE.Vector2(0.26, -0.14),
      new THREE.Vector2(0.295, -0.07),
      new THREE.Vector2(0.295, 0.02),
      new THREE.Vector2(0.265, 0.08),
      new THREE.Vector2(0.24, 0.16),
      new THREE.Vector2(0.155, 0.27),
      new THREE.Vector2(0.001, 0.37),
    ],
    12,
  );
  geo.rotateX(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

export function createMortarBeaconShaderMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uProgress: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uProgress;
      varying vec2 vUv;

      void main() {
        float r = length(vUv);
        if (r > 1.0) discard;

        float angle = atan(vUv.y, vUv.x);
        float prog = clamp(uProgress, 0.0, 1.0);

        // Outer rotating brass-violet perimeter & compass ticks
        float ticks = smoothstep(0.25, 0.7, cos(angle * 12.0 + uTime * 1.4));
        float outerRing = smoothstep(0.055, 0.0, abs(r - 0.93)) * (0.42 + 0.58 * ticks);

        // Cardinal crosshair notches
        float axisTicks = (smoothstep(0.95, 0.995, abs(cos(angle * 2.0))) * smoothstep(0.76, 0.84, r) * smoothstep(0.98, 0.90, r));

        // Sweeping inward collapse ring synchronized with shell flight countdown
        float sweepR = mix(0.94, 0.08, prog);
        float sweepRing = smoothstep(0.065, 0.0, abs(r - sweepR)) * (0.65 + 0.35 * sin(uTime * 14.0));

        // Filling arcane core danger disc accelerating near detonation
        float innerMask = smoothstep(0.92, 0.12, r) * (0.14 + 0.48 * prog * prog);
        float edgeGlow = smoothstep(0.78, 0.95, r) * smoothstep(1.0, 0.95, r) * 0.32;

        vec3 violetCol = vec3(0.78, 0.42, 1.0);
        vec3 amberCol = vec3(1.0, 0.78, 0.38);

        vec3 col = mix(violetCol, amberCol, clamp(outerRing * 0.65 + sweepRing * (0.4 + 0.6 * prog), 0.0, 1.0));
        float alpha = (outerRing * 0.85 + axisTicks * 0.7 + sweepRing * 0.95 + innerMask + edgeGlow) * smoothstep(1.0, 0.94, r);

        gl_FragColor = vec4(col, clamp(alpha * 0.82, 0.0, 0.95));
      }
    `,
  });
}

export function createHarpoonTetherRig(): HarpoonTetherRig {
  const group = new THREE.Group();
  group.visible = false;

  const hookGroup = new THREE.Group();
  const hookIronMat = new THREE.MeshStandardMaterial({
    color: 0xb9c7d9,
    metalness: 0.88,
    roughness: 0.28,
    emissive: new THREE.Color(0x1e4a5f),
    emissiveIntensity: 0.45,
  });
  const hookCollarMat = new THREE.MeshStandardMaterial({
    color: 0x5ce8d8,
    metalness: 0.5,
    roughness: 0.25,
    emissive: new THREE.Color(0x5ce8d8),
    emissiveIntensity: 0.85,
  });

  // Forged Lathe harpoon shaft with flared collar & spear head
  const hookShankGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.001, -0.68),
      new THREE.Vector2(0.075, -0.64),
      new THREE.Vector2(0.095, -0.35),
      new THREE.Vector2(0.068, 0.1),
      new THREE.Vector2(0.11, 0.26),
      new THREE.Vector2(0.18, 0.44),
      new THREE.Vector2(0.001, 0.78),
    ],
    10,
  );
  const shankMesh = new THREE.Mesh(hookShankGeo, hookIronMat);
  hookGroup.add(shankMesh);

  // Beveled forged grappling flukes (4 angled barbed blades)
  const flukeShape = new THREE.Shape();
  flukeShape.moveTo(0.04, 0.18);
  flukeShape.quadraticCurveTo(0.46, 0.22, 0.56, -0.14);
  flukeShape.quadraticCurveTo(0.38, -0.02, 0.22, 0.02);
  flukeShape.lineTo(0.04, 0.0);
  flukeShape.closePath();

  const hookFlukeGeo = new THREE.ExtrudeGeometry(flukeShape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 1,
  });
  hookFlukeGeo.translate(0, 0, -0.0225);

  for (let i = 0; i < 4; i += 1) {
    const fluke = new THREE.Mesh(hookFlukeGeo, hookIronMat);
    fluke.rotation.y = (i / 4) * Math.PI * 2;
    hookGroup.add(fluke);
  }

  const hookCollarGeo = new THREE.TorusGeometry(0.14, 0.036, 8, 16);
  hookCollarGeo.rotateX(Math.PI / 2);
  const collar = new THREE.Mesh(hookCollarGeo, hookCollarMat);
  collar.position.y = -0.38;
  hookGroup.add(collar);

  hookGroup.scale.setScalar(1.38);
  group.add(hookGroup);

  // Sculpted beaded braided rope/chain segment geometry (reused across 10 catenary links)
  const ropeSegGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.035, -0.5),
      new THREE.Vector2(0.068, -0.3),
      new THREE.Vector2(0.054, 0.0),
      new THREE.Vector2(0.068, 0.3),
      new THREE.Vector2(0.035, 0.5),
    ],
    8,
  );
  const ropeMat = new THREE.MeshStandardMaterial({
    color: 0x9beee4,
    roughness: 0.42,
    metalness: 0.48,
    emissive: new THREE.Color(0x2d8a88),
    emissiveIntensity: 0.55,
  });

  const ropeSegments: THREE.Mesh[] = [];
  for (let i = 0; i < 10; i += 1) {
    const seg = new THREE.Mesh(ropeSegGeo, ropeMat);
    group.add(seg);
    ropeSegments.push(seg);
  }

  return {
    group,
    hookGroup,
    hookFlukeGeo,
    hookShankGeo,
    hookCollarGeo,
    hookIronMat,
    hookCollarMat,
    ropeSegGeo,
    ropeMat,
    ropeSegments,
  };
}

export function updateHarpoonTetherRig(
  rig: HarpoonTetherRig,
  visible: boolean,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  timeSec: number,
  isBoarding: boolean,
  upVec: THREE.Vector3,
  tmpP0: THREE.Vector3,
  tmpP1: THREE.Vector3,
  tmpDir: THREE.Vector3,
): void {
  rig.group.visible = visible;
  if (!visible) return;

  if (isBoarding) {
    rig.hookCollarMat.color.setHex(0xffd270);
    rig.hookCollarMat.emissive.setHex(0xffa833);
    rig.ropeMat.color.setHex(0xd4a45a);
    rig.ropeMat.emissive.setHex(0x6e4716);
  } else {
    rig.hookCollarMat.color.setHex(0x5ce8d8);
    rig.hookCollarMat.emissive.setHex(0x5ce8d8);
    rig.ropeMat.color.setHex(0x9beee4);
    rig.ropeMat.emissive.setHex(0x2d8a88);
  }

  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;
  const span = Math.sqrt(dx * dx + dy * dy + dz * dz);
  const sag = Math.min(2.6, span * 0.085) + Math.sin(timeSec * 8.5) * 0.08;

  // Position & orient embedded barbed iron grapple hook toward incoming cable tangent
  rig.hookGroup.position.set(bx, by, bz);
  tmpDir.set(dx, dy + sag * 1.4, dz);
  const dirLen = tmpDir.length();
  if (dirLen > 0.001) {
    tmpDir.multiplyScalar(1 / dirLen);
    rig.hookGroup.quaternion.setFromUnitVectors(upVec, tmpDir);
  }
  rig.hookGroup.rotateY(timeSec * (isBoarding ? 0.5 : 1.8));

  const n = rig.ropeSegments.length;
  for (let i = 0; i < n; i += 1) {
    const t0 = i / n;
    const t1 = (i + 1) / n;
    const sag0 = 4 * t0 * (1 - t0) * sag;
    const sag1 = 4 * t1 * (1 - t1) * sag;

    tmpP0.set(ax + dx * t0, ay + dy * t0 - sag0, az + dz * t0);
    tmpP1.set(ax + dx * t1, ay + dy * t1 - sag1, az + dz * t1);

    const seg = rig.ropeSegments[i];
    seg.position.set(
      (tmpP0.x + tmpP1.x) * 0.5,
      (tmpP0.y + tmpP1.y) * 0.5,
      (tmpP0.z + tmpP1.z) * 0.5,
    );
    tmpDir.subVectors(tmpP1, tmpP0);
    const segLen = Math.max(0.05, tmpDir.length());
    tmpDir.multiplyScalar(1 / segLen);
    seg.quaternion.setFromUnitVectors(upVec, tmpDir);
    const pulse = 1.0 + 0.14 * Math.sin(timeSec * 12.0 - t0 * 6.0);
    seg.scale.set(pulse, segLen * 1.04, pulse);
  }
}

export function disposeHarpoonTetherRig(rig: HarpoonTetherRig): void {
  rig.hookFlukeGeo.dispose();
  rig.hookShankGeo.dispose();
  rig.hookCollarGeo.dispose();
  rig.hookIronMat.dispose();
  rig.hookCollarMat.dispose();
  rig.ropeSegGeo.dispose();
  rig.ropeMat.dispose();
}
