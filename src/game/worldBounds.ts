/**
 * World scale and expanded arena constants.
 * Landmarks sit 30-60s of full-speed sailing apart (~260-480m) inside a 340m playable radius
 * with proportional fog density, sky dome, and sea mesh sizing.
 */
export const ARENA_PLAYABLE_RADIUS = 340;
export const OCEAN_MESH_SIZE = 1200;
export const SKY_DOME_RADIUS = 1180;
export const FAR_RIDGE_RADIUS = 860;
export const NEAR_RIDGE_RADIUS = 680;
export const MIST_RING_RADIUS = 650;
export const PERIMETER_STACK_MIN_RADIUS = 430;
export const RADAR_MAP_RANGE = 345;
export const ENEMY_ENGAGE_RANGE = 230;
export const BOSS_ENGAGE_RANGE = 265;
export const ROGUE_WAVE_SPAWN_DIST = 265;
export const ROGUE_WAVE_DESPAWN_RADIUS = 360;
export const ENEMY_CLAMP_RADIUS = 315;

export function isInsidePlayableArena(x: number, z: number, margin = 0): boolean {
  const limit = Math.max(0, ARENA_PLAYABLE_RADIUS - margin);
  return Math.hypot(x, z) <= limit;
}

export function clampCoordToArena(
  x: number,
  z: number,
  maxRadius = ENEMY_CLAMP_RADIUS,
): { x: number; z: number } {
  const dist = Math.hypot(x, z);
  if (dist <= maxRadius || dist < 1e-5) {
    return { x, z };
  }
  const scale = maxRadius / dist;
  return {
    x: Number((x * scale).toFixed(3)),
    z: Number((z * scale).toFixed(3)),
  };
}
