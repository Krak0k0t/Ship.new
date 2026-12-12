/**
 * World-scale camera framing, spaced arena landmark layouts (30-60s sail spacing),
 * horizon blockade flash scheduling, drifting storm front simulation, and mid-ocean
 * non-colliding prop distribution. Pure, allocation-free update helpers.
 */

export const SHIP_VIEW_CAMERA = {
  fovBase: 58,
  fovSpeedBoost: 5,
  stormWakeFovBoost: 4.5,
  height: 1.65,
  pitch: 0.19,
  distance: 25,
  lookAheadDist: 11,
  lookAheadY: 3.8,
  near: 0.5,
  far: 1200,
} as const;

export function computeTargetShipFov(
  shipSpeed: number,
  topSpeed: number,
  surgeY: number,
  stormWakeActive: boolean,
  recoilFovKick: number,
): number {
  const safeTop = Math.max(4, topSpeed);
  const speedNorm = Math.max(0, Math.min(1, (shipSpeed - 0.8) / (safeTop - 0.8)));
  const speedFov = speedNorm * SHIP_VIEW_CAMERA.fovSpeedBoost;
  const surgeFov = Math.min(2.2, Math.max(0, surgeY) * 0.55);
  const stormFov = stormWakeActive ? SHIP_VIEW_CAMERA.stormWakeFovBoost : 0;
  return SHIP_VIEW_CAMERA.fovBase + speedFov + surgeFov + stormFov + recoilFovKick;
}

export interface LandmarkCoordinate {
  x: number;
  z: number;
  lighthouse: boolean;
}

export interface ArenaMapLayoutSpec {
  headlands: LandmarkCoordinate[];
  whirlpools: Array<[number, number]>;
  barrels: Array<[number, number]>;
}

/**
 * Spaced landmark configs (~300-490m pairwise separation -> 25-45s at full sail ~13 m/s)
 * extracted out of inline arrays so map cadence can be tuned in one place.
 */
export const ACT_MAP_LAYOUTS: Record<1 | 2 | 3, ArenaMapLayoutSpec> = {
  1: {
    headlands: [
      { x: 118, z: -235, lighthouse: true },
      { x: -204, z: -158, lighthouse: false },
      { x: 218, z: 146, lighthouse: false },
    ],
    whirlpools: [
      [-126, -34],
      [112, -138],
    ],
    barrels: [
      [-74, -46],
      [68, -98],
      [-42, 68],
      [108, 44],
      [-136, 128],
    ],
  },
  2: {
    headlands: [
      { x: -148, z: -226, lighthouse: true },
      { x: 186, z: -154, lighthouse: false },
      { x: -178, z: 152, lighthouse: false },
      { x: 204, z: 138, lighthouse: false },
    ],
    whirlpools: [
      [-104, 62],
      [134, -92],
    ],
    barrels: [
      [-64, -62],
      [76, -74],
      [-118, -18],
      [112, 62],
      [0, -148],
      [-52, 118],
    ],
  },
  3: {
    headlands: [
      { x: 0, z: -268, lighthouse: true },
      { x: -236, z: -98, lighthouse: false },
      { x: 242, z: -86, lighthouse: false },
      { x: -162, z: 212, lighthouse: false },
    ],
    whirlpools: [
      [-122, -48],
      [122, -48],
      [0, 108],
    ],
    barrels: [
      [-86, -94],
      [86, -94],
      [-54, 42],
      [62, 48],
      [0, -168],
    ],
  },
};

export const DLC_MAP_LAYOUTS: Record<'dlc1' | 'dlc2' | 'dlc3', ArenaMapLayoutSpec> = {
  dlc1: {
    headlands: [
      { x: 124, z: -228, lighthouse: true },
      { x: -192, z: -128, lighthouse: false },
      { x: 198, z: 134, lighthouse: false },
      { x: -158, z: 176, lighthouse: false },
    ],
    whirlpools: [
      [-94, -56],
      [118, 48],
    ],
    barrels: [
      [-62, -84],
      [74, -112],
      [-108, 62],
      [94, 98],
    ],
  },
  dlc2: {
    headlands: [
      { x: -138, z: -236, lighthouse: true },
      { x: 174, z: -158, lighthouse: false },
      { x: -194, z: 132, lighthouse: false },
      { x: 186, z: 148, lighthouse: false },
    ],
    whirlpools: [
      [-118, -24],
      [112, -94],
    ],
    barrels: [
      [-76, -74],
      [78, -68],
      [-46, 114],
      [96, 68],
    ],
  },
  dlc3: {
    headlands: [
      { x: 0, z: -248, lighthouse: true },
      { x: -206, z: -116, lighthouse: false },
      { x: 206, z: -116, lighthouse: false },
      { x: -172, z: 174, lighthouse: false },
    ],
    whirlpools: [
      [-128, -46],
      [128, -46],
      [0, 102],
    ],
    barrels: [
      [-92, -92],
      [92, -92],
      [-68, 66],
      [68, 66],
      [0, -156],
    ],
  },
};

export interface HorizonBeamBeaconSpec {
  id: number;
  x: number;
  z: number;
  towerHeight: number;
  beamRadius: number;
  beamLength: number;
  sweepSpeed: number;
  phaseOffset: number;
  priorityOrder: number; // 1 = strongest (always enabled at medium+), 2 = high+, 3 = ultra
}

/**
 * 2 outer perimeter sea-stack beacons complementing the Act headland lighthouse,
 * ordered by visual prominence so presets show 0 / 1 / 2 / 3 sweeping cones across water.
 */
export const OUTER_LIGHTHOUSE_BEACONS: HorizonBeamBeaconSpec[] = [
  {
    id: 1,
    x: -318,
    z: -326,
    towerHeight: 28,
    beamRadius: 21,
    beamLength: 178,
    sweepSpeed: 0.24,
    phaseOffset: 0.8,
    priorityOrder: 1,
  },
  {
    id: 2,
    x: 294,
    z: -246,
    towerHeight: 23,
    beamRadius: 16,
    beamLength: 126,
    sweepSpeed: -0.31,
    phaseOffset: 2.35,
    priorityOrder: 3,
  },
];

export interface BlockadeShipNode {
  x: number;
  z: number;
  lanternOffsetY: number;
  phase: number;
  distFromOrigin: number;
}

export interface BlockadeHorizonState {
  ships: BlockadeShipNode[];
  flashIntensity: Float32Array;
  nextFlashTimer: number;
  lastFlashedIndex: number;
  pendingAudioDelaySec: number;
  pendingAudioReady: boolean;
  seedState: number;
}

export function createBlockadeHorizonState(count = 18): BlockadeHorizonState {
  const ships: BlockadeShipNode[] = [];
  for (let i = 0; i < count; i += 1) {
    const t = count > 1 ? i / (count - 1) : 0.5;
    const angle = -0.92 + t * 1.84; // Northern/far horizon blockade arc
    const radius = 392 + (i % 3) * 18 + Math.sin(i * 2.1) * 10;
    const x = Number((Math.sin(angle) * radius).toFixed(2));
    const z = Number((-Math.cos(angle) * radius).toFixed(2));
    ships.push({
      x,
      z,
      lanternOffsetY: 2.4 + (i % 4) * 0.45,
      phase: i * 1.37,
      distFromOrigin: Math.hypot(x, z),
    });
  }
  return {
    ships,
    flashIntensity: new Float32Array(count),
    nextFlashTimer: 2.4,
    lastFlashedIndex: -1,
    pendingAudioDelaySec: -1,
    pendingAudioReady: false,
    seedState: 1337,
  };
}

function nextLcg(state: number): { next: number; value: number } {
  const next = (state * 1664525 + 1013904223) >>> 0;
  return { next, value: next / 4294967296 };
}

export function stepBlockadeHorizonState(
  state: BlockadeHorizonState,
  dt: number,
  flashesEnabled: boolean,
  playerX = 0,
  playerZ = 0,
): { audioShouldPlay: boolean; audioGain: number } {
  let audioShouldPlay = false;
  let audioGain = 0;

  for (let i = 0; i < state.flashIntensity.length; i += 1) {
    if (state.flashIntensity[i] > 0) {
      state.flashIntensity[i] = Math.max(0, state.flashIntensity[i] - dt * 3.8);
    }
  }

  if (state.pendingAudioDelaySec >= 0) {
    state.pendingAudioDelaySec -= dt;
    if (state.pendingAudioDelaySec <= 0) {
      state.pendingAudioDelaySec = -1;
      audioShouldPlay = true;
      audioGain = 0.24;
    }
  }

  if (!flashesEnabled || state.ships.length === 0) {
    return { audioShouldPlay: false, audioGain: 0 };
  }

  state.nextFlashTimer -= dt;
  if (state.nextFlashTimer <= 0) {
    const r1 = nextLcg(state.seedState);
    const r2 = nextLcg(r1.next);
    state.seedState = r2.next;
    const idx = Math.floor(r1.value * state.ships.length) % state.ships.length;
    state.flashIntensity[idx] = 1.0;
    state.lastFlashedIndex = idx;
    state.nextFlashTimer = 2.8 + r2.value * 4.4;

    const ship = state.ships[idx];
    const dist = Math.hypot(ship.x - playerX, ship.z - playerZ);
    // Sound travels ~340 m/s across open sea
    if (state.pendingAudioDelaySec < 0) {
      state.pendingAudioDelaySec = Math.max(0.45, Math.min(1.85, dist / 340));
    }
  }

  return { audioShouldPlay, audioGain };
}

export interface StormFrontState {
  dirX: number;
  dirZ: number;
  centerOffset: number;
  driftSpeed: number;
  minOffset: number;
  maxOffset: number;
  halfWidth: number;
  feather: number;
}

export interface StormFrontSample {
  intensity: number; // 0..1 inside the front band
  behindWeight: number; // 0..1 behind the front wall (deep squall wake)
  fogDensityMult: number;
  horizonDarken: number;
  swellBoostMult: number;
  lightningRateMult: number;
  rainWeight: number;
  bossEncounterHookReady: boolean;
}

export const SCRATCH_STORM_SAMPLE: StormFrontSample = {
  intensity: 0,
  behindWeight: 0,
  fogDensityMult: 1,
  horizonDarken: 0,
  swellBoostMult: 1,
  lightningRateMult: 1,
  rainWeight: 0,
  bossEncounterHookReady: false,
};

export function createStormFrontState(): StormFrontState {
  // Approaches obliquely from north-west toward south-east so horizon visibly shifts at anchor
  const ang = -0.52;
  return {
    dirX: Number(Math.sin(ang).toFixed(4)),
    dirZ: Number((-Math.cos(ang)).toFixed(4)),
    centerOffset: 175,
    driftSpeed: -5.8,
    minOffset: -360,
    maxOffset: 380,
    halfWidth: 110,
    feather: 85,
  };
}

export function stepStormFrontState(front: StormFrontState, dt: number, enabled: boolean): void {
  if (!enabled) return;
  front.centerOffset += front.driftSpeed * dt;
  if (front.centerOffset < front.minOffset) {
    front.centerOffset = front.maxOffset;
  } else if (front.centerOffset > front.maxOffset) {
    front.centerOffset = front.minOffset;
  }
}

export function sampleStormFrontEffect(
  front: StormFrontState,
  x: number,
  z: number,
  enabled: boolean,
  out: StormFrontSample = SCRATCH_STORM_SAMPLE,
): StormFrontSample {
  if (!enabled) {
    out.intensity = 0;
    out.behindWeight = 0;
    out.fogDensityMult = 1;
    out.horizonDarken = 0;
    out.swellBoostMult = 1;
    out.lightningRateMult = 1;
    out.rainWeight = 0;
    out.bossEncounterHookReady = false;
    return out;
  }

  // Signed coordinate along front direction: > centerOffset is ahead of front, < centerOffset is behind it
  const proj = x * front.dirX + z * front.dirZ;
  const rel = proj - front.centerOffset;
  const absRel = Math.abs(rel);

  let intensity = 0;
  if (absRel <= front.halfWidth) {
    intensity = 1;
  } else if (absRel < front.halfWidth + front.feather) {
    const t = 1 - (absRel - front.halfWidth) / front.feather;
    intensity = t * t * (3 - 2 * t);
  }

  // Behind the front wall: rel > 0 if front moves negative (from +380 -> -360, trailing wake is > centerOffset)
  let behindWeight = 0;
  const behindDist = front.driftSpeed < 0 ? rel : -rel;
  if (behindDist > -front.halfWidth * 0.4) {
    const ramp = (behindDist + front.halfWidth * 0.4) / (front.halfWidth + front.feather);
    behindWeight = Math.max(0, Math.min(1, ramp));
  }

  out.intensity = intensity;
  out.behindWeight = behindWeight;
  out.fogDensityMult = 1 + intensity * 0.34 + behindWeight * 0.22;
  out.horizonDarken = Math.min(0.45, intensity * 0.28 + behindWeight * 0.2);
  out.swellBoostMult = 1 + behindWeight * 0.38;
  out.lightningRateMult = 1 + behindWeight * 0.85;
  out.rainWeight = Math.min(1, intensity * 0.85 + behindWeight * 0.45);
  out.bossEncounterHookReady = behindWeight >= 0.45;
  return out;
}

export interface MidOceanClusterSeed {
  x: number;
  z: number;
  rotY: number;
  scale: number;
}

export function generateMidOceanPropClusters(
  barrelsCount = 26,
  flotsamCount = 34,
  hulksCount = 10,
): {
  barrels: MidOceanClusterSeed[];
  flotsam: MidOceanClusterSeed[];
  hulks: MidOceanClusterSeed[];
} {
  const barrels: MidOceanClusterSeed[] = [];
  const flotsam: MidOceanClusterSeed[] = [];
  const hulks: MidOceanClusterSeed[] = [];

  for (let i = 0; i < barrelsCount; i += 1) {
    const laneAngle = (i * 2.39996 + 0.4) % (Math.PI * 2);
    const radius = 88 + ((i * 53) % 190);
    barrels.push({
      x: Number((Math.sin(laneAngle) * radius).toFixed(2)),
      z: Number((Math.cos(laneAngle) * radius).toFixed(2)),
      rotY: (i * 1.17) % (Math.PI * 2),
      scale: 0.85 + (i % 3) * 0.16,
    });
  }

  for (let i = 0; i < flotsamCount; i += 1) {
    const laneAngle = (i * 2.39996 + 1.1) % (Math.PI * 2);
    const radius = 78 + ((i * 47) % 210);
    flotsam.push({
      x: Number((Math.sin(laneAngle) * radius).toFixed(2)),
      z: Number((Math.cos(laneAngle) * radius).toFixed(2)),
      rotY: (i * 0.89) % (Math.PI * 2),
      scale: 0.9 + (i % 4) * 0.22,
    });
  }

  for (let i = 0; i < hulksCount; i += 1) {
    const angle = (i / hulksCount) * Math.PI * 2 + 0.28;
    const radius = 195 + (i % 3) * 58;
    hulks.push({
      x: Number((Math.sin(angle) * radius).toFixed(2)),
      z: Number((Math.cos(angle) * radius).toFixed(2)),
      rotY: angle + Math.PI * 0.42,
      scale: 0.92 + (i % 3) * 0.18,
    });
  }

  return { barrels, flotsam, hulks };
}
