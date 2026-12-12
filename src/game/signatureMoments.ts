import type { ActId, WeatherId } from './campaign';

export const STORM_LIGHTNING_MIN_INTERVAL = 15;
export const STORM_LIGHTNING_MAX_INTERVAL = 40;
export const LIGHTNING_WARNING_SEC = 2.0;
export const LIGHTNING_SILHOUETTE_FLASH_SEC = 0.16;
export const LIGHTNING_SAIL_BURN_SEC = 7.5;
export const LIGHTNING_SAIL_DROP_THRESHOLD = 0.1;

export const ABYSSAL_EYE_SLOWMO_SEC = 0.6;
export const ABYSSAL_EYE_TIME_SCALE = 0.4;
export const ABYSSAL_EYE_CAMERA_CROUCH = 0.15;
export const ABYSSAL_EYE_SPLASH_SEC = 1.15;
export const ABYSSAL_EYE_FLASH_SEC = 0.65;

export const KRAKEN_TELEGRAPH_SEC = 1.5;
export const KRAKEN_EMERGE_SEC = 0.55;
export const KRAKEN_OVERHANG_SEC = 0.45;
export const KRAKEN_SLAM_SEC = 0.28;
export const KRAKEN_RETREAT_SEC = 0.85;

export interface StormEligibilityInput {
  act: ActId | number;
  weather: WeatherId;
  activeSeaId: string;
  stormIntensity: number;
}

export function isStormLightningEligible(input: StormEligibilityInput): boolean {
  if (input.weather === 'squall') return true;
  if (input.act >= 2) return true;
  if (input.activeSeaId === 'dlc2') return true;
  return input.stormIntensity >= 0.45;
}

export function pickStormLightningInterval(seed: number): number {
  const s = Math.max(0, Math.min(1, Number.isFinite(seed) ? seed : 0.5));
  return STORM_LIGHTNING_MIN_INTERVAL + s * (STORM_LIGHTNING_MAX_INTERVAL - STORM_LIGHTNING_MIN_INTERVAL);
}

export interface MastStrikeCandidate {
  id: number;
  kind: 'player' | 'enemy' | 'ally';
  isBoss?: boolean;
  x: number;
  z: number;
  mastTopY: number;
  sailLevel: number;
  maxHp: number;
  inFrame: boolean;
}

export function pickTallestMastTarget(
  candidates: ReadonlyArray<MastStrikeCandidate>,
): MastStrikeCandidate | null {
  if (candidates.length === 0) return null;
  const visible = candidates.filter((c) => c.inFrame);
  const pool = visible.length > 0 ? visible : candidates;

  let best: MastStrikeCandidate | null = null;
  for (const c of pool) {
    if (!best) {
      best = c;
      continue;
    }
    const diff = c.mastTopY - best.mastTopY;
    if (diff > 0.05) {
      best = c;
    } else if (Math.abs(diff) <= 0.05 && c.isBoss && !best.isBoss) {
      best = c;
    }
  }
  return best;
}

export interface LightningOutcomeInput {
  targetKind: 'player' | 'enemy' | 'ally';
  maxHp: number;
  sailLevel: number;
  distToCamera: number;
}

export interface LightningStrikeOutcome {
  countered: boolean;
  damage: number;
  burnSec: number;
  shouldChar: boolean;
  thunderDelaySec: number;
}

export function computeLightningStrikeOutcome(
  input: LightningOutcomeInput,
): LightningStrikeOutcome {
  const dist = Math.max(0, Number.isFinite(input.distToCamera) ? input.distToCamera : 25);
  const thunderDelaySec = Number(Math.max(0.18, Math.min(1.35, dist / 85)).toFixed(3));

  if (input.targetKind === 'player' && input.sailLevel <= LIGHTNING_SAIL_DROP_THRESHOLD) {
    return {
      countered: true,
      damage: 0,
      burnSec: 0,
      shouldChar: false,
      thunderDelaySec,
    };
  }

  const damage = Math.max(8, Math.round(Math.max(1, input.maxHp) * 0.13));
  return {
    countered: false,
    damage,
    burnSec: LIGHTNING_SAIL_BURN_SEC,
    shouldChar: true,
    thunderDelaySec,
  };
}

export interface AbyssalEyeEffectState {
  slowMoTimer: number;
  splashTimer: number;
  flashTimer: number;
  crouchWeight: number;
}

export function createAbyssalEyeState(): AbyssalEyeEffectState {
  return {
    slowMoTimer: 0,
    splashTimer: 0,
    flashTimer: 0,
    crouchWeight: 0,
  };
}

export function activateAbyssalEyeEffect(
  reduceEffects = false,
): AbyssalEyeEffectState {
  return {
    slowMoTimer: ABYSSAL_EYE_SLOWMO_SEC,
    splashTimer: reduceEffects ? 0.5 : ABYSSAL_EYE_SPLASH_SEC,
    flashTimer: ABYSSAL_EYE_FLASH_SEC,
    crouchWeight: reduceEffects ? 0 : 1,
  };
}

export interface AbyssalEyeStepOut {
  timeScale: number;
  cameraCrouchFactor: number;
  splashAlpha: number;
  flashAlpha: number;
}

export function stepAbyssalEyeStateInto(
  stateInOut: AbyssalEyeEffectState,
  realDt: number,
  reduceEffects: boolean,
  out: AbyssalEyeStepOut,
): void {
  const dt = Math.max(0, Math.min(0.1, realDt));
  const nextSlow = Math.max(0, stateInOut.slowMoTimer - dt);
  const nextSplash = Math.max(0, stateInOut.splashTimer - dt);
  const nextFlash = Math.max(0, stateInOut.flashTimer - dt);
  const targetCrouch = nextSlow > 0 && !reduceEffects ? 1 : 0;
  const damp = 1 - Math.exp(-(nextSlow > 0 ? 18 : 7.5) * dt);
  const nextCrouch = stateInOut.crouchWeight + (targetCrouch - stateInOut.crouchWeight) * damp;

  stateInOut.slowMoTimer = nextSlow;
  stateInOut.splashTimer = nextSplash;
  stateInOut.flashTimer = nextFlash;
  stateInOut.crouchWeight = nextCrouch < 0.002 && targetCrouch === 0 ? 0 : nextCrouch;

  out.timeScale = nextSlow > 0 ? ABYSSAL_EYE_TIME_SCALE : 1;
  out.cameraCrouchFactor = 1 - ABYSSAL_EYE_CAMERA_CROUCH * stateInOut.crouchWeight;
  out.splashAlpha = Math.max(0, Math.min(1, nextSplash / ABYSSAL_EYE_SPLASH_SEC));
  out.flashAlpha = Math.max(0, Math.min(1, nextFlash / ABYSSAL_EYE_FLASH_SEC));
}

export function stepAbyssalEyeState(
  state: AbyssalEyeEffectState,
  realDt: number,
  reduceEffects = false,
): {
  nextState: AbyssalEyeEffectState;
  timeScale: number;
  cameraCrouchFactor: number;
  splashAlpha: number;
  flashAlpha: number;
} {
  const nextState: AbyssalEyeEffectState = { ...state };
  const step: AbyssalEyeStepOut = {
    timeScale: 1,
    cameraCrouchFactor: 1,
    splashAlpha: 0,
    flashAlpha: 0,
  };
  stepAbyssalEyeStateInto(nextState, realDt, reduceEffects, step);
  return {
    nextState,
    timeScale: step.timeScale,
    cameraCrouchFactor: step.cameraCrouchFactor,
    splashAlpha: step.splashAlpha,
    flashAlpha: step.flashAlpha,
  };
}

export interface WhirlpoolRimEjectionResult {
  damage: number;
  nextHp: number;
  ejectX: number;
  ejectZ: number;
  outDirX: number;
  outDirZ: number;
}

export function computeWhirlpoolRimEjection(
  shipX: number,
  shipZ: number,
  wpX: number,
  wpZ: number,
  wpRadius: number,
  currentHp: number,
  maxHp: number,
): WhirlpoolRimEjectionResult {
  const dx = shipX - wpX;
  const dz = shipZ - wpZ;
  const dist = Math.hypot(dx, dz);
  const outDirX = dist > 0.001 ? dx / dist : 1;
  const outDirZ = dist > 0.001 ? dz / dist : 0;
  const rimDist = Math.max(wpRadius * 1.08, dist + 6.5);
  const desiredDamage = Math.max(6, Math.min(16, Math.round(Math.max(1, maxHp) * 0.12)));
  // Bounded core penalty: never causes instant death
  const maxSafeDamage = Math.max(0, Math.floor(currentHp) - 1);
  const damage = Math.min(desiredDamage, maxSafeDamage);

  return {
    damage,
    nextHp: Math.max(1, currentHp - damage),
    ejectX: wpX + outDirX * rimDist,
    ejectZ: wpZ + outDirZ * rimDist,
    outDirX,
    outDirZ,
  };
}

export type KrakenTeaserPhase =
  | 'idle'
  | 'telegraph'
  | 'emerge'
  | 'overhang'
  | 'slam'
  | 'retreat';

export interface KrakenTeaserState {
  phase: KrakenTeaserPhase;
  phaseTime: number;
  phaseDuration: number;
  slamResolved: boolean;
}

export function createIdleKrakenTeaserState(): KrakenTeaserState {
  return {
    phase: 'idle',
    phaseTime: 0,
    phaseDuration: 0,
    slamResolved: false,
  };
}

export function startKrakenTeaserSequence(): KrakenTeaserState {
  return {
    phase: 'telegraph',
    phaseTime: 0,
    phaseDuration: KRAKEN_TELEGRAPH_SEC,
    slamResolved: false,
  };
}

function getNextKrakenPhase(
  phase: KrakenTeaserPhase,
): { phase: KrakenTeaserPhase; duration: number } {
  switch (phase) {
    case 'telegraph':
      return { phase: 'emerge', duration: KRAKEN_EMERGE_SEC };
    case 'emerge':
      return { phase: 'overhang', duration: KRAKEN_OVERHANG_SEC };
    case 'overhang':
      return { phase: 'slam', duration: KRAKEN_SLAM_SEC };
    case 'slam':
      return { phase: 'retreat', duration: KRAKEN_RETREAT_SEC };
    case 'retreat':
    case 'idle':
    default:
      return { phase: 'idle', duration: 0 };
  }
}

export function stepKrakenTeaserState(
  state: KrakenTeaserState,
  dt: number,
): {
  nextState: KrakenTeaserState;
  phaseProgress: number;
  slamImpactNow: boolean;
  finishedNow: boolean;
} {
  if (state.phase === 'idle') {
    return {
      nextState: state,
      phaseProgress: 0,
      slamImpactNow: false,
      finishedNow: false,
    };
  }

  let cur: KrakenTeaserState = {
    ...state,
    phaseTime: state.phaseTime + Math.max(0, dt),
  };
  let slamImpactNow = false;
  let finishedNow = false;

  if (cur.phase === 'slam' && !cur.slamResolved && cur.phaseTime >= cur.phaseDuration * 0.55) {
    cur.slamResolved = true;
    slamImpactNow = true;
  }

  while (cur.phase !== 'idle' && cur.phaseTime >= cur.phaseDuration) {
    if (cur.phase === 'slam' && !cur.slamResolved) {
      cur.slamResolved = true;
      slamImpactNow = true;
    }
    const overflow = cur.phaseTime - cur.phaseDuration;
    const next = getNextKrakenPhase(cur.phase);
    if (next.phase === 'idle') {
      cur = createIdleKrakenTeaserState();
      finishedNow = true;
      break;
    }
    cur = {
      phase: next.phase,
      phaseTime: overflow,
      phaseDuration: next.duration,
      slamResolved: cur.slamResolved,
    };
  }

  const phaseProgress =
    cur.phase === 'idle' || cur.phaseDuration <= 0
      ? 0
      : Math.max(0, Math.min(1, cur.phaseTime / cur.phaseDuration));

  return {
    nextState: cur,
    phaseProgress,
    slamImpactNow,
    finishedNow,
  };
}

export interface TentacleSlamCheckInput {
  targetX: number;
  targetZ: number;
  slamX: number;
  slamZ: number;
  slamRadius: number;
  surgeY: number;
  isPlayer: boolean;
  baseDamage: number;
}

export function evaluateTentacleSlamHit(input: TentacleSlamCheckInput): {
  inRange: boolean;
  dodged: boolean;
  hit: boolean;
  damage: number;
} {
  const dist = Math.hypot(input.targetX - input.slamX, input.targetZ - input.slamZ);
  const inRange = dist <= input.slamRadius;
  if (!inRange) {
    return { inRange: false, dodged: false, hit: false, damage: 0 };
  }
  if (input.isPlayer && input.surgeY >= 0.65) {
    return { inRange: true, dodged: true, hit: false, damage: 0 };
  }
  const falloff = Math.max(0.45, 1 - (dist / Math.max(1, input.slamRadius)) * 0.55);
  return {
    inRange: true,
    dodged: false,
    hit: true,
    damage: Math.max(1, Math.round(input.baseDamage * falloff)),
  };
}

export interface EscortCandidate {
  id: number;
  alive: boolean;
  isBoss: boolean;
  archetype: string;
  x: number;
  z: number;
}

export function pickVexmoreEscortTarget<T extends EscortCandidate>(
  enemies: ReadonlyArray<T>,
): T | null {
  for (const e of enemies) {
    if (e.alive && !e.isBoss && e.archetype !== 'seafort' && e.archetype !== 'kraken') {
      return e;
    }
  }
  return null;
}
