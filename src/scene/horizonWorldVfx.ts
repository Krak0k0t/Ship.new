import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  createFoamSpriteTexture,
} from './engravingTextures';
import {
  OUTER_LIGHTHOUSE_BEACONS,
  generateMidOceanPropClusters,
  type BlockadeHorizonState,
  type StormFrontSample,
  type StormFrontState,
} from './worldScaleConfig';
import { sampleWaveHeight } from '../game/sailingPhysics';

export interface SpeedSpraySystem {
  points: THREE.Points;
  update: (
    dt: number,
    shipX: number,
    shipZ: number,
    shipHeading: number,
    shipSpeed: number,
    waterHeight: number,
    activeBudget: number,
    pixelRatio: number,
  ) => void;
  reset: () => void;
  dispose: () => void;
}

const MAX_SPEED_SPRAY = 100;

// unlit: пена/брызги
export function createSpeedSpraySystem(): SpeedSpraySystem {
  const positions = new Float32Array(MAX_SPEED_SPRAY * 3);
  const colors = new Float32Array(MAX_SPEED_SPRAY * 3);
  const sizes = new Float32Array(MAX_SPEED_SPRAY);
  const alphas = new Float32Array(MAX_SPEED_SPRAY);

  const velX = new Float32Array(MAX_SPEED_SPRAY);
  const velY = new Float32Array(MAX_SPEED_SPRAY);
  const velZ = new Float32Array(MAX_SPEED_SPRAY);
  const life = new Float32Array(MAX_SPEED_SPRAY);
  const maxLife = new Float32Array(MAX_SPEED_SPRAY);
  const startSize = new Float32Array(MAX_SPEED_SPRAY);
  const endSize = new Float32Array(MAX_SPEED_SPRAY);

  for (let i = 0; i < MAX_SPEED_SPRAY; i += 1) {
    positions[i * 3 + 1] = -999;
    colors[i * 3] = 0.92;
    colors[i * 3 + 1] = 0.97;
    colors[i * 3 + 2] = 1.0;
  }

  const geo = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(positions, 3);
  const colAttr = new THREE.BufferAttribute(colors, 3);
  const sizeAttr = new THREE.BufferAttribute(sizes, 1);
  const alphaAttr = new THREE.BufferAttribute(alphas, 1);
  posAttr.setUsage(THREE.DynamicDrawUsage);
  colAttr.setUsage(THREE.DynamicDrawUsage);
  sizeAttr.setUsage(THREE.DynamicDrawUsage);
  alphaAttr.setUsage(THREE.DynamicDrawUsage);

  geo.setAttribute('position', posAttr);
  geo.setAttribute('color', colAttr);
  geo.setAttribute('aSize', sizeAttr);
  geo.setAttribute('aAlpha', alphaAttr);

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uMap: { value: createFoamSpriteTexture() },
      uPixelRatio: { value: 1 },
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute float aAlpha;
      attribute vec3 color;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vColor = color;
        vAlpha = aAlpha;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        float dist = max(1.0, -mvPosition.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (260.0 / dist), 1.5, 64.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        if (vAlpha <= 0.005) discard;
        vec4 tex = texture2D(uMap, gl_PointCoord);
        float alpha = tex.a * vAlpha;
        if (alpha <= 0.01) discard;
        gl_FragColor = vec4(vColor * tex.rgb, alpha);
      }
    `,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 4;

  let cursor = 0;
  let emitAccum = 0;
  let randSeed = 4219;
  let lastBudget = MAX_SPEED_SPRAY;
  let lastSprayPixelRatio = Number.NaN;

  const nextRand = (): number => {
    randSeed = (randSeed * 1664525 + 1013904223) >>> 0;
    return randSeed / 4294967296;
  };

  return {
    points,
    update(dt, shipX, shipZ, shipHeading, shipSpeed, waterHeight, activeBudget, pixelRatio) {
      const budget = Math.max(1, Math.min(MAX_SPEED_SPRAY, activeBudget));
      if (budget !== lastBudget) {
        for (let i = budget; i < MAX_SPEED_SPRAY; i += 1) {
          life[i] = 0;
          alphas[i] = 0;
          positions[i * 3 + 1] = -999;
        }
        geo.setDrawRange(0, budget);
        lastBudget = budget;
      }
      if (pixelRatio !== lastSprayPixelRatio) {
        lastSprayPixelRatio = pixelRatio;
        mat.uniforms.uPixelRatio.value = pixelRatio;
      }

      let colDirtyMin = budget;
      let colDirtyMax = -1;

      // Speed sensor emission: sleeps below 0.8 m/s
      if (shipSpeed >= 0.8) {
        const speedNorm = Math.min(1.4, (shipSpeed - 0.8) / 11.5);
        const rate = (12 + speedNorm * 54) * (budget / MAX_SPEED_SPRAY);
        emitAccum += rate * dt;

        const dirX = Math.sin(shipHeading);
        const dirZ = -Math.cos(shipHeading);
        const rightX = -dirZ;
        const rightZ = dirX;

        while (emitAccum >= 1) {
          emitAccum -= 1;
          const idx = cursor % budget;
          cursor = (cursor + 1) % budget;
          if (idx < colDirtyMin) colDirtyMin = idx;
          if (idx > colDirtyMax) colDirtyMax = idx;

          const zone = idx & 3; // 0: bow cutwater, 1: flank spray, 2: stern wake, 3: angled V-wake curl
          const side = nextRand() < 0.5 ? -1 : 1;
          const jitter = (nextRand() - 0.5) * 0.8;

          if (zone === 0) {
            // Bow cutwater spray bursting outward with crisp white-crest splash
            positions[idx * 3] = shipX + dirX * 3.25 + rightX * side * 0.72;
            positions[idx * 3 + 1] = waterHeight + 0.28 + nextRand() * 0.24;
            positions[idx * 3 + 2] = shipZ + dirZ * 3.25 + rightZ * side * 0.72;
            velX[idx] = rightX * side * (1.85 + speedNorm * 2.3) - dirX * (0.9 + jitter);
            velY[idx] = 1.15 + speedNorm * 1.7 + nextRand() * 0.75;
            velZ[idx] = rightZ * side * (1.85 + speedNorm * 2.3) - dirZ * (0.9 + jitter);
            startSize[idx] = 1.15 + speedNorm * 0.7;
            endSize[idx] = 2.45 + speedNorm * 1.4;
            maxLife[idx] = 0.36 + nextRand() * 0.18;
            colors[idx * 3] = 0.94;
            colors[idx * 3 + 1] = 0.98;
            colors[idx * 3 + 2] = 1.0;
          } else if (zone === 1) {
            // Mid-hull waterline shear foam
            const along = (nextRand() - 0.5) * 3.8;
            positions[idx * 3] = shipX + dirX * along + rightX * side * 1.48;
            positions[idx * 3 + 1] = waterHeight + 0.16;
            positions[idx * 3 + 2] = shipZ + dirZ * along + rightZ * side * 1.48;
            velX[idx] = rightX * side * (0.95 + speedNorm * 1.1) - dirX * 1.4;
            velY[idx] = 0.35 + speedNorm * 0.6;
            velZ[idx] = rightZ * side * (0.95 + speedNorm * 1.1) - dirZ * 1.4;
            startSize[idx] = 1.3 + speedNorm * 0.55;
            endSize[idx] = 2.9 + speedNorm * 1.1;
            maxLife[idx] = 0.44 + nextRand() * 0.2;
            colors[idx * 3] = 0.82;
            colors[idx * 3 + 1] = 0.94;
            colors[idx * 3 + 2] = 1.0;
          } else if (zone === 2) {
            // Stern wake boil
            positions[idx * 3] = shipX - dirX * (3.6 + nextRand() * 0.9) + rightX * jitter * 1.4;
            positions[idx * 3 + 1] = waterHeight + 0.14;
            positions[idx * 3 + 2] = shipZ - dirZ * (3.6 + nextRand() * 0.9) + rightZ * jitter * 1.4;
            velX[idx] = -dirX * (1.5 + speedNorm * 1.2) + rightX * jitter * 0.8;
            velY[idx] = 0.22 + nextRand() * 0.35;
            velZ[idx] = -dirZ * (1.5 + speedNorm * 1.2) + rightZ * jitter * 0.8;
            startSize[idx] = 1.55 + speedNorm * 0.75;
            endSize[idx] = 3.6 + speedNorm * 1.6;
            maxLife[idx] = 0.55 + nextRand() * 0.25;
            colors[idx * 3] = 0.72;
            colors[idx * 3 + 1] = 0.92;
            colors[idx * 3 + 2] = 0.99;
          } else {
            // Angled Kelvin V-wake curl trails sweeping diagonally astern
            const astern = 2.8 + nextRand() * 1.4;
            positions[idx * 3] = shipX - dirX * astern + rightX * side * (1.15 + nextRand() * 0.45);
            positions[idx * 3 + 1] = waterHeight + 0.15;
            positions[idx * 3 + 2] = shipZ - dirZ * astern + rightZ * side * (1.15 + nextRand() * 0.45);
            velX[idx] = rightX * side * (1.65 + speedNorm * 1.35) - dirX * (1.35 + speedNorm * 0.95);
            velY[idx] = 0.25 + nextRand() * 0.28;
            velZ[idx] = rightZ * side * (1.65 + speedNorm * 1.35) - dirZ * (1.35 + speedNorm * 0.95);
            startSize[idx] = 1.2 + speedNorm * 0.55;
            endSize[idx] = 3.2 + speedNorm * 1.35;
            maxLife[idx] = 0.62 + nextRand() * 0.26;
            colors[idx * 3] = 0.64;
            colors[idx * 3 + 1] = 0.9;
            colors[idx * 3 + 2] = 1.0;
          }
          life[idx] = maxLife[idx];
        }
      } else {
        emitAccum = 0;
      }

      if (colDirtyMax >= colDirtyMin) {
        const cSpan = colDirtyMax - colDirtyMin + 1;
        colAttr.clearUpdateRanges();
        colAttr.addUpdateRange(colDirtyMin * 3, cSpan * 3);
        colAttr.needsUpdate = true;
      }

      let dirtyMin = budget;
      let dirtyMax = -1;
      for (let i = 0; i < budget; i += 1) {
        if (life[i] <= 0) continue;
        if (i < dirtyMin) dirtyMin = i;
        if (i > dirtyMax) dirtyMax = i;
        life[i] -= dt;
        if (life[i] <= 0) {
          life[i] = 0;
          alphas[i] = 0;
          positions[i * 3 + 1] = -999;
          continue;
        }
        velY[i] -= 5.8 * dt;
        positions[i * 3] += velX[i] * dt;
        positions[i * 3 + 1] = Math.max(waterHeight + 0.08, positions[i * 3 + 1] + velY[i] * dt);
        positions[i * 3 + 2] += velZ[i] * dt;
        const progress = 1 - life[i] / maxLife[i];
        sizes[i] = startSize[i] + (endSize[i] - startSize[i]) * progress;
        alphas[i] = 0.78 * (1 - progress) * (1 - progress * 0.3);
      }

      if (dirtyMax >= dirtyMin) {
        const span = dirtyMax - dirtyMin + 1;
        posAttr.clearUpdateRanges();
        sizeAttr.clearUpdateRanges();
        alphaAttr.clearUpdateRanges();
        posAttr.addUpdateRange(dirtyMin * 3, span * 3);
        sizeAttr.addUpdateRange(dirtyMin, span);
        alphaAttr.addUpdateRange(dirtyMin, span);
        posAttr.needsUpdate = true;
        sizeAttr.needsUpdate = true;
        alphaAttr.needsUpdate = true;
      }
    },
    reset() {
      emitAccum = 0;
      cursor = 0;
      let dirtyMin = MAX_SPEED_SPRAY;
      let dirtyMax = -1;
      for (let i = 0; i < MAX_SPEED_SPRAY; i += 1) {
        if (life[i] > 0 || alphas[i] !== 0 || positions[i * 3 + 1] !== -999) {
          if (i < dirtyMin) dirtyMin = i;
          if (i > dirtyMax) dirtyMax = i;
        }
        life[i] = 0;
        alphas[i] = 0;
        positions[i * 3 + 1] = -999;
      }
      if (dirtyMax >= dirtyMin) {
        const span = dirtyMax - dirtyMin + 1;
        posAttr.clearUpdateRanges();
        alphaAttr.clearUpdateRanges();
        posAttr.addUpdateRange(dirtyMin * 3, span * 3);
        alphaAttr.addUpdateRange(dirtyMin, span);
        posAttr.needsUpdate = true;
        alphaAttr.needsUpdate = true;
      }
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}

export function createLighthouseBeamMaterial(
  colorHex: number,
  opacity: number,
): THREE.ShaderMaterial {
  // unlit: объемный луч маяка с мягким затуханием по краям конуса (без резкой границы)
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vNormalView = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        float ndotv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
        float edgeFade = pow(ndotv, 1.85);
        float lenT = clamp(vUv.y, 0.0, 1.0);
        float lengthFade = pow(lenT, 1.75) * smoothstep(0.0, 0.26, lenT);
        float alpha = uOpacity * edgeFade * lengthFade;
        if (alpha <= 0.004) discard;
        gl_FragColor = vec4(uColor * (0.85 + 0.45 * lenT), alpha);
      }
    `,
  });
}

export interface DistantHorizonSystem {
  group: THREE.Group;
  update: (
    time: number,
    waveHeight: number,
    swellScale: number,
    blockade: BlockadeHorizonState,
    beamsBudget: number,
    debrisVisible: boolean,
    pixelRatio: number,
  ) => void;
  dispose: () => void;
}

function buildDistantHulkSilhouetteGeometry(): THREE.BufferGeometry {
  // Single merged dark wrecked-ship silhouette geometry (hull + poop deck + bow + broken mainmast)
  const hull = new THREE.BoxGeometry(3.2, 2.2, 11.4);
  hull.translate(0, 0.85, 0);
  const stern = new THREE.BoxGeometry(3.0, 1.4, 3.2);
  stern.translate(0, 2.15, 3.9);
  const mast = new THREE.CylinderGeometry(0.18, 0.26, 7.6, 5);
  mast.rotateZ(0.14);
  mast.translate(0, 4.4, -0.6);
  const bow = new THREE.ConeGeometry(1.6, 4.2, 4);
  bow.rotateX(-Math.PI / 2);
  bow.translate(0, 1.25, -7.2);

  const merged = mergeGeometries([hull, stern, mast, bow], false);
  hull.dispose();
  stern.dispose();
  mast.dispose();
  bow.dispose();
  return merged ?? new THREE.BoxGeometry(3.2, 2.2, 11.4);
}

export function createDistantHorizonSystem(blockadeCount = 18): DistantHorizonSystem {
  const group = new THREE.Group();

  // 1. Blockade Horizon Lantern Chain + Distant Cannon Flashes (unlit THREE.Points, zero collision)
  const bPos = new Float32Array(blockadeCount * 3);
  const bCol = new Float32Array(blockadeCount * 3);
  const bSize = new Float32Array(blockadeCount);
  const bAlpha = new Float32Array(blockadeCount);
  for (let i = 0; i < blockadeCount; i += 1) {
    bPos[i * 3 + 1] = 3.2;
    bCol[i * 3] = 1.0;
    bCol[i * 3 + 1] = 0.68;
    bCol[i * 3 + 2] = 0.34;
    bSize[i] = 4.2;
    bAlpha[i] = 0.65;
  }
  const bGeo = new THREE.BufferGeometry();
  const bPosAttr = new THREE.BufferAttribute(bPos, 3);
  const bColAttr = new THREE.BufferAttribute(bCol, 3);
  const bSizeAttr = new THREE.BufferAttribute(bSize, 1);
  const bAlphaAttr = new THREE.BufferAttribute(bAlpha, 1);
  bPosAttr.setUsage(THREE.DynamicDrawUsage);
  bColAttr.setUsage(THREE.DynamicDrawUsage);
  bSizeAttr.setUsage(THREE.DynamicDrawUsage);
  bAlphaAttr.setUsage(THREE.DynamicDrawUsage);
  bGeo.setAttribute('position', bPosAttr);
  bGeo.setAttribute('color', bColAttr);
  bGeo.setAttribute('aSize', bSizeAttr);
  bGeo.setAttribute('aAlpha', bAlphaAttr);

  // unlit: фонари блокады на горизонте + вспышки дальних залпов
  const bMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uMap: { value: createFoamSpriteTexture() },
      uPixelRatio: { value: 1 },
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute float aAlpha;
      attribute vec3 color;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vColor = color;
        vAlpha = aAlpha;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        float dist = max(1.0, -mvPosition.z);
        gl_PointSize = clamp(aSize * uPixelRatio * (520.0 / dist), 3.0, 54.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        if (vAlpha <= 0.01) discard;
        vec4 tex = texture2D(uMap, gl_PointCoord);
        float alpha = tex.a * vAlpha;
        if (alpha <= 0.01) discard;
        gl_FragColor = vec4(vColor * tex.rgb, alpha);
      }
    `,
  });
  const blockadePoints = new THREE.Points(bGeo, bMat);
  blockadePoints.frustumCulled = false;
  blockadePoints.matrixAutoUpdate = false;
  blockadePoints.updateMatrix();
  group.add(blockadePoints);

  // 2. Outer Sea-Stack Lighthouse Towers (stepped Lathe spire + gallery ledge + cupola crown)
  const towerGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(4.6, -0.5),
      new THREE.Vector2(4.1, -0.34),
      new THREE.Vector2(3.15, -0.26),
      new THREE.Vector2(2.25, 0.22),
      new THREE.Vector2(1.85, 0.38),
      new THREE.Vector2(2.55, 0.42),
      new THREE.Vector2(2.55, 0.46),
      new THREE.Vector2(1.55, 0.48),
      new THREE.Vector2(1.55, 0.5),
    ],
    10,
  );
  const towerMat = new THREE.MeshStandardMaterial({
    color: 0x181f36,
    roughness: 0.9,
    metalness: 0.12,
  });
  const capLanternGeo = new THREE.OctahedronGeometry(1.05, 0);
  const capLanternMat = new THREE.MeshBasicMaterial({ color: 0xffe296 });
  const capCrownGeo = new THREE.ConeGeometry(1.9, 1.65, 8);

  const outerBeacons = OUTER_LIGHTHOUSE_BEACONS.map((spec) => {
    const tGroup = new THREE.Group();
    tGroup.position.set(spec.x, 0, spec.z);
    tGroup.matrixAutoUpdate = false;
    tGroup.updateMatrix();

    const spire = new THREE.Mesh(towerGeo, towerMat);
    spire.scale.set(1, spec.towerHeight, 1);
    spire.position.y = spec.towerHeight * 0.5 - 1.5;
    spire.matrixAutoUpdate = false;
    spire.updateMatrix();
    tGroup.add(spire);

    const lantern = new THREE.Mesh(capLanternGeo, capLanternMat);
    lantern.position.y = spec.towerHeight - 1.2;
    lantern.matrixAutoUpdate = false;
    lantern.updateMatrix();
    tGroup.add(lantern);

    const crown = new THREE.Mesh(capCrownGeo, towerMat);
    crown.position.y = spec.towerHeight + 0.55;
    crown.matrixAutoUpdate = false;
    crown.updateMatrix();
    tGroup.add(crown);

    const pivot = new THREE.Group();
    pivot.position.y = spec.towerHeight - 1.2;
    const beamGeo = new THREE.ConeGeometry(spec.beamRadius * 0.72, spec.beamLength, 24, 1, true);
    beamGeo.translate(0, -spec.beamLength * 0.5, 0);
    beamGeo.rotateX(Math.PI / 2);
    const beamMat = createLighthouseBeamMaterial(
      spec.priorityOrder === 1 ? 0xffe19c : 0xffcb78,
      spec.priorityOrder === 1 ? 0.52 : 0.42,
    );
    const beamMesh = new THREE.Mesh(beamGeo, beamMat);
    beamMesh.rotation.x = 0.08;
    beamMesh.matrixAutoUpdate = false;
    beamMesh.updateMatrix();
    pivot.add(beamMesh);
    tGroup.add(pivot);
    group.add(tGroup);

    return { spec, pivot, beamMesh, beamGeo, beamMat };
  });

  // 3. Three Non-Colliding Mid-Ocean Prop Clusters (1 InstancedMesh per type)
  const clusters = generateMidOceanPropClusters(26, 34, 10);
  const dummy = new THREE.Object3D();

  const barrelGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.01, -0.66),
      new THREE.Vector2(0.46, -0.66),
      new THREE.Vector2(0.58, -0.34),
      new THREE.Vector2(0.64, 0),
      new THREE.Vector2(0.58, 0.34),
      new THREE.Vector2(0.46, 0.66),
      new THREE.Vector2(0.01, 0.66),
    ],
    10,
  );
  const barrelMat = new THREE.MeshStandardMaterial({
    color: 0x623b24,
    roughness: 0.84,
    metalness: 0.08,
  });
  const barrelsInst = new THREE.InstancedMesh(barrelGeo, barrelMat, clusters.barrels.length);
  barrelsInst.frustumCulled = false;
  barrelsInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  const flotsamShape = new THREE.Shape();
  flotsamShape.moveTo(-1.02, -0.26);
  flotsamShape.lineTo(0.95, -0.31);
  flotsamShape.lineTo(1.06, 0.24);
  flotsamShape.lineTo(-0.96, 0.3);
  flotsamShape.closePath();
  const flotsamGeo = new THREE.ExtrudeGeometry(flotsamShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 1,
  });
  flotsamGeo.center();
  flotsamGeo.rotateX(Math.PI / 2);
  const flotsamMat = new THREE.MeshStandardMaterial({
    color: 0x523726,
    roughness: 0.88,
    metalness: 0.05,
  });
  const flotsamInst = new THREE.InstancedMesh(flotsamGeo, flotsamMat, clusters.flotsam.length);
  flotsamInst.frustumCulled = false;
  flotsamInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  const hulkGeo = buildDistantHulkSilhouetteGeometry();
  const hulkMat = new THREE.MeshStandardMaterial({
    color: 0x1e2538,
    roughness: 0.9,
    metalness: 0.12,
  });
  const hulksInst = new THREE.InstancedMesh(hulkGeo, hulkMat, clusters.hulks.length);
  hulksInst.frustumCulled = false;

  // Bake static initial placement for hulks (tilted semi-sunken silhouettes)
  for (let i = 0; i < clusters.hulks.length; i += 1) {
    const h = clusters.hulks[i];
    dummy.position.set(h.x, -0.35, h.z);
    dummy.rotation.set(0.08 * ((i % 3) - 1), h.rotY, 0.24 * (i % 2 === 0 ? 1 : -1));
    dummy.scale.setScalar(h.scale);
    dummy.updateMatrix();
    hulksInst.setMatrixAt(i, dummy.matrix);
  }
  hulksInst.instanceMatrix.needsUpdate = true;

  for (let i = 0; i < clusters.barrels.length; i += 1) {
    const b = clusters.barrels[i];
    dummy.position.set(b.x, 0.05, b.z);
    dummy.rotation.set(0.18, b.rotY, 0.22);
    dummy.scale.setScalar(b.scale);
    dummy.updateMatrix();
    barrelsInst.setMatrixAt(i, dummy.matrix);
  }
  barrelsInst.instanceMatrix.needsUpdate = true;

  for (let i = 0; i < clusters.flotsam.length; i += 1) {
    const f = clusters.flotsam[i];
    dummy.position.set(f.x, 0.04, f.z);
    dummy.rotation.set(0, f.rotY, 0.04);
    dummy.scale.setScalar(f.scale);
    dummy.updateMatrix();
    flotsamInst.setMatrixAt(i, dummy.matrix);
  }
  flotsamInst.instanceMatrix.needsUpdate = true;

  barrelsInst.matrixAutoUpdate = false;
  barrelsInst.updateMatrix();
  flotsamInst.matrixAutoUpdate = false;
  flotsamInst.updateMatrix();
  hulksInst.matrixAutoUpdate = false;
  hulksInst.updateMatrix();
  group.add(barrelsInst, flotsamInst, hulksInst);

  let lastAnimStepTime = -10;
  let lastBlockadeCount = -1;
  let hadBlockadeFlash = true;
  let lastHorizonPixelRatio = Number.NaN;

  return {
    group,
    update(time, waveHeight, swellScale, blockade, beamsBudget, debrisVisible, pixelRatio) {
      if (pixelRatio !== lastHorizonPixelRatio) {
        lastHorizonPixelRatio = pixelRatio;
        bMat.uniforms.uPixelRatio.value = pixelRatio;
      }
      const count = Math.min(blockadeCount, blockade.ships.length);
      let anyFlash = false;
      const countChanged = count !== lastBlockadeCount;
      for (let i = 0; i < count; i += 1) {
        const s = blockade.ships[i];
        const flash = blockade.flashIntensity[i] ?? 0;
        if (flash > 0.001) anyFlash = true;
        const flicker = 0.72 + 0.28 * Math.sin(time * 2.1 + s.phase);
        if (countChanged) {
          bPos[i * 3] = s.x;
          bPos[i * 3 + 2] = s.z;
          bCol[i * 3] = 1.0;
        }
        bPos[i * 3 + 1] = s.lanternOffsetY + Math.sin(time * 0.7 + s.phase) * 0.28;
        bCol[i * 3 + 1] = 0.62 + flash * 0.32;
        bCol[i * 3 + 2] = 0.28 + flash * 0.56;
        bSize[i] = 4.2 + flash * 16.5;
        bAlpha[i] = Math.min(1, 0.58 * flicker + flash * 0.95);
      }
      lastBlockadeCount = count;
      if (count > 0) {
        bPosAttr.clearUpdateRanges();
        bPosAttr.addUpdateRange(0, count * 3);
        bPosAttr.needsUpdate = true;
        if (anyFlash || hadBlockadeFlash || countChanged) {
          bColAttr.clearUpdateRanges();
          bColAttr.addUpdateRange(0, count * 3);
          bColAttr.needsUpdate = true;
          bSizeAttr.clearUpdateRanges();
          bSizeAttr.addUpdateRange(0, count);
          bSizeAttr.needsUpdate = true;
        }
        bAlphaAttr.clearUpdateRanges();
        bAlphaAttr.addUpdateRange(0, count);
        bAlphaAttr.needsUpdate = true;
      }
      hadBlockadeFlash = anyFlash;

      for (const ob of outerBeacons) {
        // beamsBudget: 0 = off, 1 = outer #1 (priority 1), 2 = outer #1 + headland lighthouse, 3 = all 3
        ob.beamMesh.visible = beamsBudget >= ob.spec.priorityOrder;
        if (ob.beamMesh.visible) {
          ob.pivot.rotation.y = time * ob.spec.sweepSpeed + ob.spec.phaseOffset;
        }
      }

      barrelsInst.visible = debrisVisible;
      flotsamInst.visible = debrisVisible;
      hulksInst.visible = true; // Distant ship silhouettes remain readable across presets

      // Update barrel/flotsam gentle swell bob at ~15Hz cadence to keep GPU upload tiny
      if (debrisVisible && Math.abs(time - lastAnimStepTime) > 0.065) {
        lastAnimStepTime = time;
        for (let i = 0; i < clusters.barrels.length; i += 1) {
          const b = clusters.barrels[i];
          const wy = sampleWaveHeight(b.x, b.z, time, waveHeight, null, swellScale);
          dummy.position.set(b.x, wy - 0.06, b.z);
          dummy.rotation.set(0.18 + Math.sin(time * 1.4 + i) * 0.14, b.rotY, 0.22);
          dummy.scale.setScalar(b.scale);
          dummy.updateMatrix();
          barrelsInst.setMatrixAt(i, dummy.matrix);
        }
        barrelsInst.instanceMatrix.needsUpdate = true;

        for (let i = 0; i < clusters.flotsam.length; i += 1) {
          const f = clusters.flotsam[i];
          const wy = sampleWaveHeight(f.x, f.z, time, waveHeight, null, swellScale);
          dummy.position.set(f.x, wy + 0.02, f.z);
          dummy.rotation.set(Math.sin(time * 1.1 + i) * 0.06, f.rotY, 0.04);
          dummy.scale.setScalar(f.scale);
          dummy.updateMatrix();
          flotsamInst.setMatrixAt(i, dummy.matrix);
        }
        flotsamInst.instanceMatrix.needsUpdate = true;
      }
    },
    dispose() {
      bGeo.dispose();
      bMat.dispose();
      towerGeo.dispose();
      towerMat.dispose();
      capLanternGeo.dispose();
      capLanternMat.dispose();
      capCrownGeo.dispose();
      for (const ob of outerBeacons) {
        ob.beamGeo.dispose();
        ob.beamMat.dispose();
      }
      barrelsInst.dispose();
      barrelGeo.dispose();
      barrelMat.dispose();
      flotsamInst.dispose();
      flotsamGeo.dispose();
      flotsamMat.dispose();
      hulksInst.dispose();
      hulkGeo.dispose();
      hulkMat.dispose();
    },
  };
}

export interface StormFrontVisualSystem {
  group: THREE.Group;
  update: (
    dt: number,
    front: StormFrontState,
    sample: StormFrontSample,
    camX: number,
    camY: number,
    camZ: number,
    frontEnabled: boolean,
    rainEnabled: boolean,
    reduceEffects: boolean,
  ) => void;
  dispose: () => void;
}

const MAX_RAIN_STREAKS = 220;

export function createStormFrontVisualSystem(): StormFrontVisualSystem {
  const group = new THREE.Group();

  // Soft feathered squall curtain band sweeping along the storm front (unlit: фронт шторма)
  const wallGeo = new THREE.PlaneGeometry(980, 140, 1, 1);
  const wallMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uOpacity: { value: 0.45 },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float edgeX = smoothstep(0.0, 0.24, vUv.x) * smoothstep(1.0, 0.76, vUv.x);
        float edgeY = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.42, vUv.y);
        float billow = 0.78 + 0.22 * sin(vUv.x * 22.0 + uTime * 0.28) * cos(vUv.y * 6.0 - uTime * 0.18);
        float streak = 0.82 + 0.18 * sin(vUv.x * 42.0 + vUv.y * 4.5 + uTime * 0.5);
        float sheetFlash = pow(max(0.0, sin(uTime * 1.65 + vUv.x * 11.0) * sin(uTime * 4.1 + 1.3)), 12.0) * 0.45 * smoothstep(0.25, 0.75, vUv.y);
        float alpha = uOpacity * edgeX * edgeY * streak * billow;
        if (alpha <= 0.005) discard;
        vec3 baseCol = mix(vec3(0.032, 0.052, 0.115), vec3(0.085, 0.118, 0.215), vUv.y);
        vec3 col = baseCol + vec3(0.45, 0.58, 0.92) * sheetFlash;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const stormWall = new THREE.Mesh(wallGeo, wallMat);
  stormWall.position.y = 42;
  stormWall.matrixAutoUpdate = false;
  stormWall.updateMatrix();
  group.add(stormWall);

  // Pre-allocated 3D rain streaks for Ultra tier inside Storm Front (zero heap allocs/frame)
  const rainPositions = new Float32Array(MAX_RAIN_STREAKS * 6);
  const rainLocalX = new Float32Array(MAX_RAIN_STREAKS);
  const rainLocalY = new Float32Array(MAX_RAIN_STREAKS);
  const rainLocalZ = new Float32Array(MAX_RAIN_STREAKS);
  const rainSpeed = new Float32Array(MAX_RAIN_STREAKS);

  let seed = 8813;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < MAX_RAIN_STREAKS; i += 1) {
    rainLocalX[i] = (rnd() - 0.5) * 58;
    rainLocalY[i] = rnd() * 26;
    rainLocalZ[i] = (rnd() - 0.5) * 58;
    rainSpeed[i] = 28 + rnd() * 14;
  }

  const rainGeo = new THREE.BufferGeometry();
  const rainPosAttr = new THREE.BufferAttribute(rainPositions, 3);
  rainPosAttr.setUsage(THREE.DynamicDrawUsage);
  rainGeo.setAttribute('position', rainPosAttr);

  // unlit: дождь штормового фронта
  const rainMat = new THREE.LineBasicMaterial({
    color: 0x9fc2e8,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: true,
  });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.frustumCulled = false;
  rainLines.matrixAutoUpdate = false;
  rainLines.updateMatrix();
  group.add(rainLines);

  let lastWallOffset = Number.NaN;
  let lastWallDirX = Number.NaN;
  let lastWallDirZ = Number.NaN;

  return {
    group,
    update(dt, front, sample, camX, camY, camZ, frontEnabled, rainEnabled, reduceEffects) {
      stormWall.visible = frontEnabled;
      if (frontEnabled) {
        if (
          front.centerOffset !== lastWallOffset ||
          front.dirX !== lastWallDirX ||
          front.dirZ !== lastWallDirZ
        ) {
          lastWallOffset = front.centerOffset;
          lastWallDirX = front.dirX;
          lastWallDirZ = front.dirZ;
          stormWall.position.set(
            front.dirX * front.centerOffset,
            40,
            front.dirZ * front.centerOffset,
          );
          stormWall.rotation.set(0, Math.atan2(front.dirX, front.dirZ), 0);
          stormWall.updateMatrix();
        }
        const nextWallOpacity = 0.34 + sample.intensity * 0.24;
        if (Math.abs(wallMat.uniforms.uOpacity.value - nextWallOpacity) > 0.002) {
          wallMat.uniforms.uOpacity.value = nextWallOpacity;
        }
        wallMat.uniforms.uTime.value += dt;
      }

      const showRain =
        frontEnabled &&
        rainEnabled &&
        !reduceEffects &&
        sample.rainWeight > 0.14;
      rainLines.visible = showRain;
      if (showRain) {
        const targetOpacity = Math.min(0.45, sample.rainWeight * 0.42);
        if (Math.abs(rainMat.opacity - targetOpacity) > 0.002) {
          rainMat.opacity = targetOpacity;
        }
        const slantX = front.dirX * 1.1;
        const slantZ = front.dirZ * 1.1;
        for (let i = 0; i < MAX_RAIN_STREAKS; i += 1) {
          rainLocalY[i] -= rainSpeed[i] * dt;
          if (rainLocalY[i] < -2) {
            rainLocalY[i] += 26;
          }
          const wx = camX + rainLocalX[i];
          const wy = Math.max(0.2, camY - 8 + rainLocalY[i]);
          const wz = camZ + rainLocalZ[i];
          const base = i * 6;
          rainPositions[base] = wx;
          rainPositions[base + 1] = wy + 1.55;
          rainPositions[base + 2] = wz;
          rainPositions[base + 3] = wx + slantX;
          rainPositions[base + 4] = wy;
          rainPositions[base + 5] = wz + slantZ;
        }
        rainPosAttr.needsUpdate = true;
      }
    },
    dispose() {
      wallGeo.dispose();
      wallMat.dispose();
      rainGeo.dispose();
      rainMat.dispose();
    },
  };
}
