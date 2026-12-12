/**
 * Tactile Combat Feedback helpers:
 * 1. HitStop timer (50-100ms impact micro-freeze with smooth sim timescale).
 * 2. Multi-axis trauma^2 camera positional + rotational shake with clean exponential decay.
 */
export const HITSTOP_MIN_SEC = 0.05;
export const HITSTOP_MAX_SEC = 0.1;

export interface CameraShakeSample {
  posX: number;
  posY: number;
  posZ: number;
  rotPitch: number;
  rotYaw: number;
  rotRoll: number;
}

/**
 * Arms a tactile hitstop freeze clamped cleanly into [50ms, 100ms]
 * (or 0 when reduceEffects accessibility mode is active).
 */
export function triggerTactileHitstop(
  currentHitstopTimer: number,
  durationSec: number,
  reduceEffects = false,
): number {
  if (reduceEffects) return 0;
  const clamped = Math.max(HITSTOP_MIN_SEC, Math.min(HITSTOP_MAX_SEC, durationSec));
  return Math.max(currentHitstopTimer, clamped);
}

export interface HitstopStepOut {
  nextHitstopTimer: number;
  nextTrauma: number;
  simTimeScale: number;
  isFrozen: boolean;
}

export function stepHitstopAndTraumaInto(
  hitstopTimer: number,
  trauma: number,
  rawDt: number,
  reduceEffects: boolean,
  out: HitstopStepOut,
): HitstopStepOut {
  const dt = Math.min(0.05, Math.max(0.001, rawDt));
  out.nextTrauma = reduceEffects ? 0 : Math.max(0, trauma - dt * 1.95);
  if (reduceEffects || hitstopTimer <= 0) {
    out.nextHitstopTimer = 0;
    out.simTimeScale = 1;
    out.isFrozen = false;
    return out;
  }
  out.nextHitstopTimer = Math.max(0, hitstopTimer - dt);
  // Crisp 4% crawl during 50-100ms freeze window preserves smooth camera recoil without physics jump
  out.simTimeScale = 0.04;
  out.isFrozen = true;
  return out;
}

/**
 * Advances hitstop and trauma decay cleanly over real frame delta without locking HUD/input.
 */
export function stepHitstopAndTrauma(
  hitstopTimer: number,
  trauma: number,
  rawDt: number,
  reduceEffects = false,
): HitstopStepOut {
  return stepHitstopAndTraumaInto(hitstopTimer, trauma, rawDt, reduceEffects, {
    nextHitstopTimer: 0,
    nextTrauma: 0,
    simTimeScale: 1,
    isFrozen: false,
  });
}

export function computeCameraShakeSampleInto(
  trauma: number,
  elapsedSec: number,
  reduceEffects: boolean,
  out: CameraShakeSample,
): CameraShakeSample {
  if (reduceEffects || trauma <= 0.001) {
    out.posX = 0;
    out.posY = 0;
    out.posZ = 0;
    out.rotPitch = 0;
    out.rotYaw = 0;
    out.rotRoll = 0;
    return out;
  }
  const clamped = Math.min(1.4, Math.max(0, trauma));
  const intensity = clamped * clamped;

  out.posX = Math.sin(elapsedSec * 47.3) * intensity * 0.62;
  out.posY = Math.cos(elapsedSec * 53.7 + 1.1) * intensity * 0.48;
  out.posZ = Math.sin(elapsedSec * 61.9 + 2.4) * intensity * 0.34;
  out.rotPitch = Math.sin(elapsedSec * 39.1 + 0.7) * intensity * 0.022;
  out.rotYaw = Math.cos(elapsedSec * 44.3 + 1.9) * intensity * 0.018;
  out.rotRoll = Math.sin(elapsedSec * 51.7 + 2.9) * intensity * 0.028;
  return out;
}

/**
 * Computes damped trauma^2 positional + rotational camera offsets using deterministic
 * multi-harmonic oscillation (avoids white-noise jitter jumps across variable frame rates).
 */
export function computeCameraShakeSample(
  trauma: number,
  elapsedSec: number,
  reduceEffects = false,
): CameraShakeSample {
  return computeCameraShakeSampleInto(trauma, elapsedSec, reduceEffects, {
    posX: 0,
    posY: 0,
    posZ: 0,
    rotPitch: 0,
    rotYaw: 0,
    rotRoll: 0,
  });
}

export interface CameraRecoilState {
  offsetX: number;
  offsetZ: number;
  fovKick: number;
}

export function createCameraRecoilState(): CameraRecoilState {
  return { offsetX: 0, offsetZ: 0, fovKick: 0 };
}

export function triggerCameraImpulse(
  state: CameraRecoilState,
  worldImpulseX: number,
  worldImpulseZ: number,
  fovKickDeg: number,
  reduceEffects = false,
): void {
  if (reduceEffects) {
    state.offsetX = 0;
    state.offsetZ = 0;
    state.fovKick = 0;
    return;
  }
  state.offsetX = Math.max(-1.85, Math.min(1.85, state.offsetX + worldImpulseX));
  state.offsetZ = Math.max(-1.85, Math.min(1.85, state.offsetZ + worldImpulseZ));
  state.fovKick = Math.max(-4.2, Math.min(4.8, state.fovKick + fovKickDeg));
}

export function triggerBroadsideCameraRecoil(
  state: CameraRecoilState,
  heading: number,
  side: 'port' | 'starboard' | 'both',
  strength = 1,
  reduceEffects = false,
): void {
  const s = Math.max(0.2, Math.min(2, strength));
  if (side === 'both') {
    // Double broadside kicks camera slightly aft and punches FOV outward briefly
    const aftX = -Math.sin(heading) * 0.62 * s;
    const aftZ = Math.cos(heading) * 0.62 * s;
    triggerCameraImpulse(state, aftX, aftZ, 2.2 * s, reduceEffects);
    return;
  }
  // Port fires along (-cos, -sin), so camera recoils opposite (+cos, +sin); starboard opposite
  const sign = side === 'port' ? 1 : -1;
  const rx = Math.cos(heading) * sign * 0.56 * s;
  const rz = Math.sin(heading) * sign * 0.56 * s;
  triggerCameraImpulse(state, rx, rz, 1.35 * s, reduceEffects);
}

export function stepCameraRecoil(
  state: CameraRecoilState,
  rawDt: number,
  reduceEffects = false,
): void {
  if (reduceEffects) {
    state.offsetX = 0;
    state.offsetZ = 0;
    state.fovKick = 0;
    return;
  }
  const dt = Math.min(0.05, Math.max(0.001, rawDt));
  const decay = Math.exp(-dt * 8.5);
  state.offsetX *= decay;
  state.offsetZ *= decay;
  state.fovKick *= decay;
  if (Math.abs(state.offsetX) < 1e-4) state.offsetX = 0;
  if (Math.abs(state.offsetZ) < 1e-4) state.offsetZ = 0;
  if (Math.abs(state.fovKick) < 1e-3) state.fovKick = 0;
}

