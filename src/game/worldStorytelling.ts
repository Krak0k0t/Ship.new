export interface FlotsamItem {
  active: boolean;
  x: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  yawVel: number;
  life: number;
  maxLife: number;
  variant: 0 | 1 | 2;
  scale: number;
}

export interface FlotsamPoolState {
  readonly capacity: number;
  readonly items: FlotsamItem[];
  cursor: number;
}

export function createFlotsamPool(capacity = 18): FlotsamPoolState {
  const cap = Math.max(4, Math.floor(capacity));
  const items: FlotsamItem[] = [];
  for (let i = 0; i < cap; i += 1) {
    items.push({
      active: false,
      x: 0,
      z: 0,
      vx: 0,
      vz: 0,
      yaw: 0,
      yawVel: 0,
      life: 0,
      maxLife: 18,
      variant: (i % 3) as 0 | 1 | 2,
      scale: 1,
    });
  }
  return { capacity: cap, items, cursor: 0 };
}

function deterministicFrac(seed: number): number {
  const s = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
}

export function spawnFlotsamDebris(
  pool: FlotsamPoolState,
  originX: number,
  originZ: number,
  count = 4,
  seedBase = 1,
): void {
  const spawnCount = Math.max(1, Math.min(pool.capacity, count));
  for (let i = 0; i < spawnCount; i += 1) {
    const slot = pool.items[pool.cursor];
    pool.cursor = (pool.cursor + 1) % pool.capacity;

    const r1 = deterministicFrac(seedBase + i * 3.17);
    const r2 = deterministicFrac(seedBase + i * 7.41 + 1.9);
    const angle = (i / spawnCount) * Math.PI * 2 + r1 * 0.9;
    const radius = 1.6 + r2 * 2.8;
    const driftSpeed = 1.1 + r1 * 1.45;

    slot.active = true;
    slot.x = originX + Math.cos(angle) * radius;
    slot.z = originZ + Math.sin(angle) * radius;
    slot.vx = Math.cos(angle) * driftSpeed;
    slot.vz = Math.sin(angle) * driftSpeed;
    slot.yaw = r1 * Math.PI * 2;
    slot.yawVel = (r2 - 0.5) * 0.65;
    slot.maxLife = 15 + r1 * 5;
    slot.life = slot.maxLife;
    slot.variant = (i % 3) as 0 | 1 | 2;
    slot.scale = 0.85 + r2 * 0.45;
  }
}

export function stepFlotsamPool(pool: FlotsamPoolState, rawDt: number): boolean {
  const dt = Math.min(0.05, Math.max(0.001, rawDt));
  const drag = Math.exp(-dt * 1.35);
  let anyActive = false;

  for (let i = 0; i < pool.capacity; i += 1) {
    const item = pool.items[i];
    if (!item.active) continue;
    item.life -= dt;
    if (item.life <= 0) {
      item.active = false;
      continue;
    }
    anyActive = true;
    item.x += item.vx * dt;
    item.z += item.vz * dt;
    item.vx *= drag;
    item.vz *= drag;
    item.yaw += item.yawVel * dt;
  }

  return anyActive;
}

export function findNearestActiveFlotsam(
  pool: FlotsamPoolState,
  refX: number,
  refZ: number,
  maxDist = 85,
): { x: number; z: number } | null {
  let bestDistSq = maxDist * maxDist;
  let best: { x: number; z: number } | null = null;
  for (let i = 0; i < pool.capacity; i += 1) {
    const item = pool.items[i];
    if (!item.active || item.life < 2.0) continue;
    const dx = item.x - refX;
    const dz = item.z - refZ;
    const dSq = dx * dx + dz * dz;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      best = item;
    }
  }
  return best;
}

export function isCastawayHailing(
  shipX: number,
  shipZ: number,
  swimX: number,
  swimZ: number,
  hailRadius = 36,
): boolean {
  const dx = swimX - shipX;
  const dz = swimZ - shipZ;
  return dx * dx + dz * dz <= hailRadius * hailRadius;
}

export interface WorldPoint {
  x: number;
  z: number;
}

export function selectLivingWorldFocus(params: {
  ship: WorldPoint;
  castaway?: WorldPoint | null;
  flotsamPool?: FlotsamPoolState | null;
  treasureSpot?: (WorldPoint & { collected: boolean }) | null;
  activeWreck?: WorldPoint | null;
  lighthouseCenter?: WorldPoint | null;
}): WorldPoint {
  const { ship, castaway, flotsamPool, treasureSpot, activeWreck, lighthouseCenter } = params;

  if (castaway && isCastawayHailing(ship.x, ship.z, castaway.x, castaway.z, 68)) {
    return castaway;
  }

  if (flotsamPool) {
    const nearFlotsam = findNearestActiveFlotsam(flotsamPool, ship.x, ship.z, 85);
    if (nearFlotsam) return nearFlotsam;
  }

  if (treasureSpot && !treasureSpot.collected) {
    return treasureSpot;
  }

  if (activeWreck) {
    return activeWreck;
  }

  return lighthouseCenter ?? ship;
}
