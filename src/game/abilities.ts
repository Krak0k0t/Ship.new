export const HARPOON_COOLDOWN_SEC = 7.5;
export const HARPOON_DURATION_SEC = 3.5;
export const HARPOON_MAX_RANGE = 54;
export const HARPOON_SNAP_RANGE = 68;
export const HARPOON_REEL_DAMAGE = 16;

export const SMOKE_COOLDOWN_SEC = 11.0;
export const SMOKE_DURATION_SEC = 5.0;
export const SMOKE_RELOAD_SPEED_MULT = 1.35;

export const STORM_WAKE_DURATION_SEC = 4.5;
export const STORM_WAKE_INITIAL_RAGE = 35;
export const STORM_WAKE_MAX_RAGE = 100;

export const DOUBLE_BROADSIDE_COOLDOWN_SEC = 75.0;
export const DOUBLE_BROADSIDE_RECOIL_SEC = 5.0;
export const DOUBLE_BROADSIDE_SPEED_MULT = 0.8;
export const DOUBLE_BROADSIDE_SPREAD_MULT = 1.5;
export const DOUBLE_BROADSIDE_PUNISH_RANGE = 105;
export const DOUBLE_BROADSIDE_PUNISH_SPEED_MULT = 1.25;

export interface AbilityState {
  harpoonTargetId: number | null;
  harpoonActiveTimer: number;
  harpoonCooldown: number;
  smokeTimer: number;
  smokeCooldown: number;
  stormRage: number;
  stormWakeTimer: number;
  doubleBroadsideCooldown: number;
  doubleBroadsideRecoilTimer: number;
  doubleBroadsideSpreadPenalty: boolean;
}

export function createInitialAbilityState(): AbilityState {
  return {
    harpoonTargetId: null,
    harpoonActiveTimer: 0,
    harpoonCooldown: 0,
    smokeTimer: 0,
    smokeCooldown: 0,
    stormRage: STORM_WAKE_INITIAL_RAGE,
    stormWakeTimer: 0,
    doubleBroadsideCooldown: 0,
    doubleBroadsideRecoilTimer: 0,
    doubleBroadsideSpreadPenalty: false,
  };
}

export interface HarpoonCandidate {
  id: number;
  x: number;
  z: number;
  alive: boolean;
}

export function findHarpoonTarget(
  playerX: number,
  playerZ: number,
  playerHeading: number,
  candidates: HarpoonCandidate[],
  maxRange = HARPOON_MAX_RANGE,
): HarpoonCandidate | null {
  const fwdX = Math.sin(playerHeading);
  const fwdZ = -Math.cos(playerHeading);

  let best: HarpoonCandidate | null = null;
  let bestScore = Infinity;

  for (const c of candidates) {
    if (!c.alive) continue;
    const dx = c.x - playerX;
    const dz = c.z - playerZ;
    const dist = Math.hypot(dx, dz);
    if (dist > maxRange || dist < 0.01) continue;

    const dot = (dx * fwdX + dz * fwdZ) / dist;
    // Favor targets in front/broadside arc; still allow rear targets at a modest penalty
    const arcPenalty = dot >= -0.2 ? (1 - dot) * 14 : 28 + Math.abs(dot) * 10;
    const score = dist + arcPenalty;
    if (score < bestScore) {
      bestScore = score;
      best = c;
    }
  }

  return best;
}

export function stepAbilityStateInPlace(
  state: AbilityState,
  dt: number,
  isSquall = false,
): void {
  const step = Math.max(0, dt);
  state.harpoonActiveTimer = Math.max(0, state.harpoonActiveTimer - step);
  if (state.harpoonActiveTimer <= 0) {
    state.harpoonTargetId = null;
  }
  state.harpoonCooldown = Math.max(0, state.harpoonCooldown - step);
  state.smokeTimer = Math.max(0, state.smokeTimer - step);
  state.smokeCooldown = Math.max(0, state.smokeCooldown - step);
  state.stormWakeTimer = Math.max(0, state.stormWakeTimer - step);
  state.doubleBroadsideCooldown = Math.max(0, state.doubleBroadsideCooldown - step);
  state.doubleBroadsideRecoilTimer = Math.max(0, state.doubleBroadsideRecoilTimer - step);

  if (state.stormWakeTimer <= 0 && isSquall) {
    state.stormRage = Math.min(STORM_WAKE_MAX_RAGE, state.stormRage + 4.5 * step);
  }
}

export function stepAbilityState(
  state: AbilityState,
  dt: number,
  isSquall = false,
): AbilityState {
  const next: AbilityState = { ...state };
  stepAbilityStateInPlace(next, dt, isSquall);
  return next;
}

export function gainStormRage(state: AbilityState, amount: number): AbilityState {
  if (state.stormWakeTimer > 0 || amount <= 0) return state;
  return {
    ...state,
    stormRage: Math.min(STORM_WAKE_MAX_RAGE, state.stormRage + amount),
  };
}

export function activateSmokeAbility(state: AbilityState): {
  state: AbilityState;
  triggered: boolean;
} {
  if (state.smokeCooldown > 0.05 || state.smokeTimer > 0.05) {
    return { state, triggered: false };
  }
  return {
    triggered: true,
    state: {
      ...state,
      smokeTimer: SMOKE_DURATION_SEC,
      smokeCooldown: SMOKE_COOLDOWN_SEC,
    },
  };
}

export function activateStormWakeAbility(state: AbilityState): {
  state: AbilityState;
  triggered: boolean;
} {
  if (state.stormWakeTimer > 0.05 || state.stormRage < STORM_WAKE_MAX_RAGE) {
    return { state, triggered: false };
  }
  return {
    triggered: true,
    state: {
      ...state,
      stormRage: 0,
      stormWakeTimer: STORM_WAKE_DURATION_SEC,
    },
  };
}

export function canActivateDoubleBroadside(
  state: AbilityState,
  portCooldown: number,
  stbdCooldown: number,
): boolean {
  return (
    state.doubleBroadsideCooldown <= 0.01 &&
    portCooldown <= 0.01 &&
    stbdCooldown <= 0.01
  );
}

export function activateDoubleBroadsideAbility(
  state: AbilityState,
  portCooldown: number,
  stbdCooldown: number,
): { state: AbilityState; triggered: boolean } {
  if (!canActivateDoubleBroadside(state, portCooldown, stbdCooldown)) {
    return { state, triggered: false };
  }
  return {
    triggered: true,
    state: {
      ...state,
      doubleBroadsideCooldown: DOUBLE_BROADSIDE_COOLDOWN_SEC,
      doubleBroadsideRecoilTimer: DOUBLE_BROADSIDE_RECOIL_SEC,
      doubleBroadsideSpreadPenalty: true,
    },
  };
}

export function consumeNextBroadsideSpreadPenalty(
  state: AbilityState,
  baseSpreadRad: number,
): { state: AbilityState; spreadRad: number } {
  if (!state.doubleBroadsideSpreadPenalty) {
    return { state, spreadRad: baseSpreadRad };
  }
  return {
    state: {
      ...state,
      doubleBroadsideSpreadPenalty: false,
    },
    spreadRad: baseSpreadRad * DOUBLE_BROADSIDE_SPREAD_MULT,
  };
}

export interface RecoilPunishSteering {
  punishing: boolean;
  desiredHeading: number | null;
  speedMult: number;
}

function normalizeRad(rad: number): number {
  let a = rad % (Math.PI * 2);
  if (a > Math.PI) a -= Math.PI * 2;
  if (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function computeRecoilPunishSteeringInto(
  enemyX: number,
  enemyZ: number,
  enemyHeading: number,
  playerX: number,
  playerZ: number,
  recoilActive: boolean,
  punishRange: number,
  out: RecoilPunishSteering,
): RecoilPunishSteering {
  if (!recoilActive) {
    out.punishing = false;
    out.desiredHeading = null;
    out.speedMult = 1;
    return out;
  }
  const dx = playerX - enemyX;
  const dz = playerZ - enemyZ;
  const distSq = dx * dx + dz * dz;
  if (distSq > punishRange * punishRange || distSq < 0.0001) {
    out.punishing = false;
    out.desiredHeading = null;
    out.speedMult = 1;
    return out;
  }

  const dist = Math.sqrt(distSq);
  const bearingToPlayer = normalizeRad(Math.atan2(dx, -dz));
  if (dist > 28) {
    out.punishing = true;
    out.desiredHeading = bearingToPlayer;
    out.speedMult = DOUBLE_BROADSIDE_PUNISH_SPEED_MULT;
    return out;
  }

  // Within broadside range: turn broadside-on to punish the slowed player
  const candA = normalizeRad(bearingToPlayer + Math.PI * 0.5);
  const candB = normalizeRad(bearingToPlayer - Math.PI * 0.5);
  const diffA = Math.abs(normalizeRad(candA - enemyHeading));
  const diffB = Math.abs(normalizeRad(candB - enemyHeading));
  out.punishing = true;
  out.desiredHeading = diffA <= diffB ? candA : candB;
  out.speedMult = 1.15;
  return out;
}

export function computeRecoilPunishSteering(
  enemyX: number,
  enemyZ: number,
  enemyHeading: number,
  playerX: number,
  playerZ: number,
  recoilActive: boolean,
  punishRange = DOUBLE_BROADSIDE_PUNISH_RANGE,
): RecoilPunishSteering {
  return computeRecoilPunishSteeringInto(
    enemyX,
    enemyZ,
    enemyHeading,
    playerX,
    playerZ,
    recoilActive,
    punishRange,
    { punishing: false, desiredHeading: null, speedMult: 1 },
  );
}

export interface TetherForces {
  playerPullX: number;
  playerPullZ: number;
  enemyPullX: number;
  enemyPullZ: number;
  snapped: boolean;
  dist: number;
}

export function computeHarpoonTetherForcesInto(
  playerX: number,
  playerZ: number,
  enemyX: number,
  enemyZ: number,
  dt: number,
  out: TetherForces,
): TetherForces {
  const dx = enemyX - playerX;
  const dz = enemyZ - playerZ;
  const dist = Math.hypot(dx, dz);
  if (dist > HARPOON_SNAP_RANGE || dist < 0.01) {
    out.playerPullX = 0;
    out.playerPullZ = 0;
    out.enemyPullX = 0;
    out.enemyPullZ = 0;
    out.snapped = dist > HARPOON_SNAP_RANGE;
    out.dist = dist;
    return out;
  }

  const nx = dx / dist;
  const nz = dz / dist;
  // Gentle tension pull keeping enemy close enough for tight broadside / boarding orbit
  const tension = dist > 20 ? Math.min(1, (dist - 20) / 26) : 0;
  const enemyPull = (2.6 + tension * 4.8) * dt;
  const playerPull = tension * 2.4 * dt;

  out.playerPullX = nx * playerPull;
  out.playerPullZ = nz * playerPull;
  out.enemyPullX = -nx * enemyPull;
  out.enemyPullZ = -nz * enemyPull;
  out.snapped = false;
  out.dist = dist;
  return out;
}

export function computeHarpoonTetherForces(
  playerX: number,
  playerZ: number,
  enemyX: number,
  enemyZ: number,
  dt: number,
): TetherForces {
  return computeHarpoonTetherForcesInto(playerX, playerZ, enemyX, enemyZ, dt, {
    playerPullX: 0,
    playerPullZ: 0,
    enemyPullX: 0,
    enemyPullZ: 0,
    snapped: false,
    dist: 0,
  });
}

export interface HarpoonReelResult {
  playerX: number;
  playerZ: number;
  enemyX: number;
  enemyZ: number;
  midX: number;
  midZ: number;
}

export function computeHarpoonReelPull(
  playerX: number,
  playerZ: number,
  enemyX: number,
  enemyZ: number,
): HarpoonReelResult {
  const dx = enemyX - playerX;
  const dz = enemyZ - playerZ;
  const dist = Math.hypot(dx, dz);
  if (dist <= 7.5 || dist < 0.01) {
    return {
      playerX,
      playerZ,
      enemyX,
      enemyZ,
      midX: (playerX + enemyX) * 0.5,
      midZ: (playerZ + enemyZ) * 0.5,
    };
  }
  const nx = dx / dist;
  const nz = dz / dist;
  const pullTotal = Math.min(dist - 7.0, 12.5);
  const pShift = pullTotal * 0.42;
  const eShift = pullTotal * 0.58;
  const px = playerX + nx * pShift;
  const pz = playerZ + nz * pShift;
  const ex = enemyX - nx * eShift;
  const ez = enemyZ - nz * eShift;
  return {
    playerX: px,
    playerZ: pz,
    enemyX: ex,
    enemyZ: ez,
    midX: (px + ex) * 0.5,
    midZ: (pz + ez) * 0.5,
  };
}
