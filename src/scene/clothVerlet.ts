import * as THREE from 'three';

/**
 * Pure TypeScript Verlet Cloth Simulation for Hero Captain & Boss Admiral Capes.
 * Uses typed arrays in-place with zero per-frame allocations so GPU BufferGeometry
 * updates only active cloth vertices when the character is within visible LOD.
 */
export interface CapeClothSim {
  readonly cols: number;
  readonly rows: number;
  readonly count: number;
  readonly pos: Float32Array;
  readonly prev: Float32Array;
  readonly restX: Float32Array;
  readonly restY: Float32Array;
  readonly restZ: Float32Array;
  readonly pinned: Uint8Array;
  readonly constraintA: Uint16Array;
  readonly constraintB: Uint16Array;
  readonly constraintRestLen: Float32Array;
  readonly constraintCount: number;
}

export interface CapeForceParams {
  dt: number;
  time: number;
  shipSpeed: number;
  turnInput: number;
  shipRoll: number;
  surgeY: number;
  windAngleRelative?: number;
  combatIntensity?: number;
}

function addConstraintPair(
  pairsA: number[],
  pairsB: number[],
  lens: number[],
  restPos: Float32Array,
  a: number,
  b: number,
): void {
  const ax = restPos[a * 3];
  const ay = restPos[a * 3 + 1];
  const az = restPos[a * 3 + 2];
  const bx = restPos[b * 3];
  const by = restPos[b * 3 + 1];
  const bz = restPos[b * 3 + 2];
  const len = Math.hypot(bx - ax, by - ay, bz - az);
  if (len > 1e-5) {
    pairsA.push(a);
    pairsB.push(b);
    lens.push(len);
  }
}

export function createCapeClothSimFromPositions(
  positions: ArrayLike<number>,
  cols = 7,
  rows = 9,
): CapeClothSim {
  const count = cols * rows;
  const pos = new Float32Array(count * 3);
  const prev = new Float32Array(count * 3);
  const restX = new Float32Array(count);
  const restY = new Float32Array(count);
  const restZ = new Float32Array(count);
  const pinned = new Uint8Array(count);

  for (let i = 0; i < count; i += 1) {
    const x = Number(positions[i * 3] ?? 0);
    const y = Number(positions[i * 3 + 1] ?? 0);
    const z = Number(positions[i * 3 + 2] ?? 0);
    pos[i * 3] = x;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = z;
    prev[i * 3] = x;
    prev[i * 3 + 1] = y;
    prev[i * 3 + 2] = z;
    restX[i] = x;
    restY[i] = y;
    restZ[i] = z;
    // Pin top collar row (row 0) firmly to shoulders
    const row = Math.floor(i / cols);
    pinned[i] = row === 0 ? 1 : 0;
  }

  const pairsA: number[] = [];
  const pairsB: number[] = [];
  const lens: number[] = [];

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const idx = r * cols + c;
      if (c + 1 < cols) {
        addConstraintPair(pairsA, pairsB, lens, pos, idx, idx + 1);
      }
      if (r + 1 < rows) {
        addConstraintPair(pairsA, pairsB, lens, pos, idx, idx + cols);
      }
      // Diagonal shear springs prevent diamond collapse
      if (c + 1 < cols && r + 1 < rows) {
        addConstraintPair(pairsA, pairsB, lens, pos, idx, idx + cols + 1);
        addConstraintPair(pairsA, pairsB, lens, pos, idx + 1, idx + cols);
      }
      // Bend springs (skip-one vertical) keep rich silken curvature
      if (r + 2 < rows) {
        addConstraintPair(pairsA, pairsB, lens, pos, idx, idx + cols * 2);
      }
    }
  }

  return {
    cols,
    rows,
    count,
    pos,
    prev,
    restX,
    restY,
    restZ,
    pinned,
    constraintA: new Uint16Array(pairsA),
    constraintB: new Uint16Array(pairsB),
    constraintRestLen: new Float32Array(lens),
    constraintCount: pairsA.length,
  };
}

export function stepCapeClothSim(sim: CapeClothSim, params: CapeForceParams): void {
  const dt = Math.min(0.032, Math.max(0.002, params.dt));
  const dtSq = dt * dt;
  const damping = 0.94;
  const speedRatio = Math.min(1.6, Math.max(0, params.shipSpeed / 12));
  const combat = params.combatIntensity ?? 0.2;
  const windRel = params.windAngleRelative ?? 0.35;

  // Tailored wind + ship forward draft + turn swing + wave-leap lift
  const baseBackWind = 3.8 + speedRatio * 8.2 + combat * 2.4;
  const crossWind =
    Math.sin(windRel) * (1.8 + speedRatio * 2.2) -
    params.turnInput * (5.4 + speedRatio * 4.2) -
    params.shipRoll * 5.8;
  const gravityY = -9.6 + Math.min(6.4, params.surgeY * 3.8);

  const { count, pos, prev, restX, restY, restZ, pinned, cols, rows } = sim;
  const invRowsM1 = 1 / Math.max(1, rows - 1);
  const invColsM1 = 1 / Math.max(1, cols - 1);
  const invRows = 1 / Math.max(1, rows);
  const waveFreq = 5.4 + speedRatio * 4.2;
  const secondaryFreq = waveFreq * 1.45;

  for (let i = 0; i < count; i += 1) {
    const i3 = i * 3;
    if (pinned[i]) {
      pos[i3] = restX[i];
      pos[i3 + 1] = restY[i];
      pos[i3 + 2] = restZ[i];
      prev[i3] = restX[i];
      prev[i3 + 1] = restY[i];
      prev[i3 + 2] = restZ[i];
      continue;
    }

    const row = (i / cols) | 0;
    const col = i - row * cols;
    const tDown = row * invRowsM1;
    const uAcross = col * invColsM1 - 0.5;

    const x = pos[i3];
    const y = pos[i3 + 1];
    const z = pos[i3 + 2];

    const vx = (x - prev[i3]) * damping;
    const vy = (y - prev[i3 + 1]) * damping;
    const vz = (z - prev[i3 + 2]) * damping;

    prev[i3] = x;
    prev[i3 + 1] = y;
    prev[i3 + 2] = z;

    // Traveling gust wave ripples smoothly across hem
    const ripple = Math.sin(params.time * waveFreq - row * 0.72 + col * 0.65);
    const secondary = Math.cos(params.time * secondaryFreq + col * 1.15 - row * 0.4);

    const ax = crossWind * (0.45 + 0.55 * tDown) + ripple * 0.85 * tDown + uAcross * 0.45;
    const ay = gravityY + secondary * 0.9 * tDown;
    const az =
      baseBackWind * (0.4 + 0.75 * tDown) +
      ripple * (1.55 + speedRatio * 1.4) * tDown +
      Math.abs(params.turnInput) * 1.2;

    pos[i3] = x + vx + ax * dtSq;
    pos[i3 + 1] = y + vy + ay * dtSq;
    pos[i3 + 2] = z + vz + az * dtSq;
  }

  // Distance constraint solver (3 iterations + back-of-torso clearance)
  const { constraintA, constraintB, constraintRestLen, constraintCount } = sim;
  for (let iter = 0; iter < 3; iter += 1) {
    for (let k = 0; k < constraintCount; k += 1) {
      const a = constraintA[k];
      const b = constraintB[k];
      const a3 = a * 3;
      const b3 = b * 3;

      const dx = pos[b3] - pos[a3];
      const dy = pos[b3 + 1] - pos[a3 + 1];
      const dz = pos[b3 + 2] - pos[a3 + 2];
      const distSq = dx * dx + dy * dy + dz * dz;
      if (distSq < 1e-12) continue;
      const dist = Math.sqrt(distSq);

      const diff = (dist - constraintRestLen[k]) / dist;
      const pinA = pinned[a];
      const pinB = pinned[b];
      if (pinA && pinB) continue;

      if (pinA) {
        pos[b3] -= dx * diff;
        pos[b3 + 1] -= dy * diff;
        pos[b3 + 2] -= dz * diff;
      } else if (pinB) {
        pos[a3] += dx * diff;
        pos[a3 + 1] += dy * diff;
        pos[a3 + 2] += dz * diff;
      } else {
        const half = diff * 0.5;
        pos[a3] += dx * half;
        pos[a3 + 1] += dy * half;
        pos[a3 + 2] += dz * half;
        pos[b3] -= dx * half;
        pos[b3 + 1] -= dy * half;
        pos[b3 + 2] -= dz * half;
      }
    }

    // Keep cape behind captain's back/scabbard and gently anchored near rest bounds
    for (let i = 0; i < count; i += 1) {
      if (pinned[i]) continue;
      const i3 = i * 3;
      const row = (i / cols) | 0;
      const minZ = -0.02 + row * invRows * 0.04;
      if (pos[i3 + 2] < minZ) {
        pos[i3 + 2] = minZ;
      }
      if (pos[i3 + 1] < restY[i] - 0.14) {
        pos[i3 + 1] = restY[i] - 0.14;
      }
      // Anti-explosion bound
      if (!Number.isFinite(pos[i3]) || Math.abs(pos[i3] - restX[i]) > 1.2) {
        pos[i3] = restX[i];
        pos[i3 + 1] = restY[i];
        pos[i3 + 2] = restZ[i];
        prev[i3] = restX[i];
        prev[i3 + 1] = restY[i];
        prev[i3 + 2] = restZ[i];
      }
    }
  }
}

export function syncCapeBufferGeometry(
  sim: CapeClothSim,
  geometry: THREE.BufferGeometry,
  recomputeNormals = true,
): void {
  const attr = geometry.attributes.position as THREE.BufferAttribute | undefined;
  if (!attr) return;
  const arr = attr.array as Float32Array;
  const copyLen = Math.min(arr.length, sim.pos.length);
  for (let i = 0; i < copyLen; i += 1) {
    arr[i] = sim.pos[i];
  }
  attr.needsUpdate = true;
  if (recomputeNormals) {
    geometry.computeVertexNormals();
  }
}

export function createPennantClothGeoAndSim(
  cols = 7,
  rows = 3,
): { geometry: THREE.BufferGeometry; sim: CapeClothSim } {
  const count = cols * rows;
  const positions = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);
  const pos = new Float32Array(count * 3);
  const prev = new Float32Array(count * 3);
  const restX = new Float32Array(count);
  const restY = new Float32Array(count);
  const restZ = new Float32Array(count);
  const pinned = new Uint8Array(count);

  const midRow = Math.floor(rows / 2);
  for (let r = 0; r < rows; r += 1) {
    const v = r / Math.max(1, rows - 1);
    for (let c = 0; c < cols; c += 1) {
      const idx = r * cols + c;
      const u = c / Math.max(1, cols - 1);
      const isSwallowtailNotch = c === cols - 1 && r === midRow;
      const z = isSwallowtailNotch ? 1.52 : u * 1.85;
      const halfH = 0.24 - 0.13 * u;
      const y = (v * 2 - 1) * halfH;
      const x = 0;

      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;
      pos[idx * 3] = x;
      pos[idx * 3 + 1] = y;
      pos[idx * 3 + 2] = z;
      prev[idx * 3] = x;
      prev[idx * 3 + 1] = y;
      prev[idx * 3 + 2] = z;
      restX[idx] = x;
      restY[idx] = y;
      restZ[idx] = z;
      pinned[idx] = c === 0 ? 1 : 0;

      uvs[idx * 2] = THREE.MathUtils.clamp(z / 1.85, 0, 1);
      uvs[idx * 2 + 1] = THREE.MathUtils.clamp((y + 0.24) / 0.48, 0, 1);
    }
  }

  const indices: number[] = [];
  for (let r = 0; r < rows - 1; r += 1) {
    for (let c = 0; c < cols - 1; c += 1) {
      const a = r * cols + c;
      const b = a + 1;
      const d = (r + 1) * cols + c;
      const e = d + 1;
      indices.push(a, b, d, b, e, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(positions, 3);
  posAttr.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', posAttr);
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  const pairsA: number[] = [];
  const pairsB: number[] = [];
  const lens: number[] = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const idx = r * cols + c;
      if (c + 1 < cols) addConstraintPair(pairsA, pairsB, lens, pos, idx, idx + 1);
      if (r + 1 < rows) addConstraintPair(pairsA, pairsB, lens, pos, idx, idx + cols);
      if (c + 1 < cols && r + 1 < rows) {
        addConstraintPair(pairsA, pairsB, lens, pos, idx, idx + cols + 1);
        addConstraintPair(pairsA, pairsB, lens, pos, idx + 1, idx + cols);
      }
      if (c + 2 < cols) {
        addConstraintPair(pairsA, pairsB, lens, pos, idx, idx + 2);
      }
    }
  }

  return {
    geometry,
    sim: {
      cols,
      rows,
      count,
      pos,
      prev,
      restX,
      restY,
      restZ,
      pinned,
      constraintA: new Uint16Array(pairsA),
      constraintB: new Uint16Array(pairsB),
      constraintRestLen: new Float32Array(lens),
      constraintCount: pairsA.length,
    },
  };
}

export function stepPennantClothSim(sim: CapeClothSim, params: CapeForceParams): void {
  const dt = Math.min(0.032, Math.max(0.002, params.dt));
  const dtSq = dt * dt;
  const damping = 0.92;
  const speedRatio = Math.min(1.6, Math.max(0, params.shipSpeed / 12));
  const combat = params.combatIntensity ?? 0.2;
  const windRel = params.windAngleRelative ?? 0.35;

  const aftPull = 6.2 + speedRatio * 10.5 + combat * 2.5;
  const crossWind =
    Math.sin(windRel) * (2.6 + speedRatio * 2.8) -
    params.turnInput * (4.6 + speedRatio * 3.8) -
    params.shipRoll * 4.2;
  const gravityY = -2.2 + Math.min(3.5, params.surgeY * 2.2);

  const { count, pos, prev, restX, restY, restZ, pinned, cols } = sim;
  const invColsM1 = 1 / Math.max(1, cols - 1);
  const waveFreq = 7.4 + speedRatio * 5.2;
  const snapFreq = waveFreq * 1.55;

  for (let i = 0; i < count; i += 1) {
    const i3 = i * 3;
    if (pinned[i]) {
      pos[i3] = restX[i];
      pos[i3 + 1] = restY[i];
      pos[i3 + 2] = restZ[i];
      prev[i3] = restX[i];
      prev[i3 + 1] = restY[i];
      prev[i3 + 2] = restZ[i];
      continue;
    }

    const row = (i / cols) | 0;
    const col = i - row * cols;
    const tTail = col * invColsM1;

    const x = pos[i3];
    const y = pos[i3 + 1];
    const z = pos[i3 + 2];

    const vx = (x - prev[i3]) * damping;
    const vy = (y - prev[i3 + 1]) * damping;
    const vz = (z - prev[i3 + 2]) * damping;

    prev[i3] = x;
    prev[i3 + 1] = y;
    prev[i3 + 2] = z;

    const flutter = Math.sin(params.time * waveFreq - col * 0.95 + row * 0.42);
    const snap = Math.cos(params.time * snapFreq - col * 1.25);

    const ax = crossWind * (0.4 + 0.65 * tTail) + flutter * (2.8 + speedRatio * 2.4) * tTail;
    const ay = gravityY + snap * 1.15 * tTail;
    const az = aftPull * (0.5 + 0.85 * tTail);

    pos[i3] = x + vx + ax * dtSq;
    pos[i3 + 1] = y + vy + ay * dtSq;
    pos[i3 + 2] = z + vz + az * dtSq;
  }

  const { constraintA, constraintB, constraintRestLen, constraintCount } = sim;
  for (let iter = 0; iter < 3; iter += 1) {
    for (let k = 0; k < constraintCount; k += 1) {
      const a = constraintA[k];
      const b = constraintB[k];
      const a3 = a * 3;
      const b3 = b * 3;
      const dx = pos[b3] - pos[a3];
      const dy = pos[b3 + 1] - pos[a3 + 1];
      const dz = pos[b3 + 2] - pos[a3 + 2];
      const distSq = dx * dx + dy * dy + dz * dz;
      if (distSq < 1e-12) continue;
      const dist = Math.sqrt(distSq);
      const diff = (dist - constraintRestLen[k]) / dist;
      const pinA = pinned[a];
      const pinB = pinned[b];
      if (pinA && pinB) continue;
      if (pinA) {
        pos[b3] -= dx * diff;
        pos[b3 + 1] -= dy * diff;
        pos[b3 + 2] -= dz * diff;
      } else if (pinB) {
        pos[a3] += dx * diff;
        pos[a3 + 1] += dy * diff;
        pos[a3 + 2] += dz * diff;
      } else {
        const half = diff * 0.5;
        pos[a3] += dx * half;
        pos[a3 + 1] += dy * half;
        pos[a3 + 2] += dz * half;
        pos[b3] -= dx * half;
        pos[b3 + 1] -= dy * half;
        pos[b3 + 2] -= dz * half;
      }
    }

    for (let i = 0; i < count; i += 1) {
      if (pinned[i]) continue;
      const i3 = i * 3;
      if (pos[i3 + 2] < 0.02) {
        pos[i3 + 2] = 0.02;
      }
      if (!Number.isFinite(pos[i3]) || Math.abs(pos[i3] - restX[i]) > 2.0) {
        pos[i3] = restX[i];
        pos[i3 + 1] = restY[i];
        pos[i3 + 2] = restZ[i];
        prev[i3] = restX[i];
        prev[i3 + 1] = restY[i];
        prev[i3 + 2] = restZ[i];
      }
    }
  }
}

