export const BOSS_HP_THRESHOLDS = [0.75, 0.5, 0.25] as const;

export interface SpecularSample {
  mxPct: number;
  myPct: number;
  rx: number;
  ry: number;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/** O(1) unordered array removal via tail swap — eliminates mid-frame shift allocations/copies. */
export function swapPopAt<T>(arr: T[], index: number): void {
  const last = arr.length - 1;
  if (index < last) {
    arr[index] = arr[last];
  }
  arr.pop();
}

/** Zero-closure indexed lookup for compact array tables keyed by numeric `index`. */
export function findByNumericIndex<T extends { index: number }>(
  arr: readonly T[],
  index: number,
): T | undefined {
  for (let i = 0; i < arr.length; i += 1) {
    if (arr[i].index === index) return arr[i];
  }
  return undefined;
}

export function computeSpecularSample(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
  maxTiltDeg = 2.1,
): SpecularSample {
  const w = Math.max(1, rect.width);
  const h = Math.max(1, rect.height);
  const relX = clamp((clientX - rect.left) / w, 0, 1);
  const relY = clamp((clientY - rect.top) / h, 0, 1);
  const nx = relX * 2 - 1;
  const ny = relY * 2 - 1;
  return {
    mxPct: Number((relX * 100).toFixed(1)),
    myPct: Number((relY * 100).toFixed(1)),
    rx: Number((-ny * maxTiltDeg).toFixed(2)),
    ry: Number((nx * maxTiltDeg).toFixed(2)),
  };
}

export function getCrossedBossThresholds(
  prevHp: number | null,
  prevMaxHp: number | null,
  nextHp: number | null,
  nextMaxHp: number | null,
): number[] {
  if (
    prevHp === null ||
    prevMaxHp === null ||
    nextHp === null ||
    nextMaxHp === null ||
    prevMaxHp <= 0 ||
    nextMaxHp <= 0 ||
    prevMaxHp !== nextMaxHp ||
    nextHp >= prevHp
  ) {
    return [];
  }

  const prevRatio = prevHp / prevMaxHp;
  const nextRatio = nextHp / nextMaxHp;
  return BOSS_HP_THRESHOLDS.filter((t) => prevRatio > t && nextRatio <= t);
}

export function sampleQuadraticBezier(
  p0x: number,
  p0y: number,
  cx: number,
  cy: number,
  p1x: number,
  p1y: number,
  t: number,
): { x: number; y: number } {
  const u = clamp(t, 0, 1);
  const inv = 1 - u;
  return {
    x: inv * inv * p0x + 2 * inv * u * cx + u * u * p1x,
    y: inv * inv * p0y + 2 * inv * u * cy + u * u * p1y,
  };
}

export function applySpecularVarsToTarget(
  el: HTMLElement,
  clientX: number,
  clientY: number,
  maxTiltDeg = 2.1,
): SpecularSample {
  const sample = computeSpecularSample(
    clientX,
    clientY,
    el.getBoundingClientRect(),
    maxTiltDeg,
  );
  el.style.setProperty('--mx', `${sample.mxPct}%`);
  el.style.setProperty('--my', `${sample.myPct}%`);
  return sample;
}

export function dispatchSparkBurst(x: number, y: number, color = '#FFD27D'): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent('blackpennant:burst', {
      detail: { x, y, color },
    }),
  );
}

export function dispatchCoinFly(
  fromX: number,
  fromY: number,
  count = 5,
): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent('blackpennant:coin-fly', {
      detail: { fromX, fromY, count },
    }),
  );
}

export const STREAK_WINDOW_SEC = 8.0;

const CARDINAL_LABELS: Record<number, string> = {
  0: 'N',
  45: 'NE',
  90: 'E',
  135: 'SE',
  180: 'S',
  225: 'SW',
  270: 'W',
  315: 'NW',
};

export function getSignedAngleDiffDeg(targetDeg: number, referenceDeg: number): number {
  let diff = ((targetDeg - referenceDeg + 540) % 360) - 180;
  if (diff < -180) diff += 360;
  return diff;
}

export interface HeadingTick {
  deg: number;
  xPct: number;
  cardinal: string | null;
  major: boolean;
}

export function buildHeadingTicks(
  headingDeg: number,
  spanDeg = 130,
  stepDeg = 15,
): HeadingTick[] {
  const half = spanDeg * 0.5;
  const ticks: HeadingTick[] = [];
  for (let d = 0; d < 360; d += stepDeg) {
    const diff = getSignedAngleDiffDeg(d, headingDeg);
    if (Math.abs(diff) > half) continue;
    const xPct = Number((((diff + half) / spanDeg) * 100).toFixed(2));
    const cardinal = CARDINAL_LABELS[d] ?? null;
    ticks.push({
      deg: d,
      xPct,
      cardinal,
      major: cardinal !== null || d % 45 === 0,
    });
  }
  return ticks.sort((a, b) => a.xPct - b.xPct);
}

export interface WindTapeMarkers {
  windXPct: number;
  windVisible: boolean;
  sweetSpotsXPct: number[];
}

export function computeWindTapeOffsets(
  headingDeg: number,
  windDeg: number,
  spanDeg = 130,
): WindTapeMarkers {
  const half = spanDeg * 0.5;
  const windDiff = getSignedAngleDiffDeg(windDeg, headingDeg);
  const windVisible = Math.abs(windDiff) <= half;
  const windXPct = Number((((clamp(windDiff, -half, half) + half) / spanDeg) * 100).toFixed(2));

  // Ideal Beam / Broad Reach tacks sit at +/-108 deg from the wind axis
  const sweetSpotsXPct: number[] = [];
  for (const offset of [-108, 108]) {
    const idealHeading = (windDeg + offset + 360) % 360;
    const diff = getSignedAngleDiffDeg(idealHeading, headingDeg);
    if (Math.abs(diff) <= half) {
      sweetSpotsXPct.push(Number((((diff + half) / spanDeg) * 100).toFixed(2)));
    }
  }

  return { windXPct, windVisible, sweetSpotsXPct };
}

export function stepComboStreak(
  streak: number,
  timer: number,
  dt: number,
  scoredEvent = false,
): { streak: number; timer: number } {
  if (scoredEvent) {
    return {
      streak: Math.min(99, streak + 1),
      timer: STREAK_WINDOW_SEC,
    };
  }
  if (streak <= 0) {
    return { streak: 0, timer: 0 };
  }
  const nextTimer = Math.max(0, timer - Math.max(0, dt));
  return {
    streak: nextTimer > 0 ? streak : 0,
    timer: nextTimer,
  };
}

export interface OffscreenTargetIndicator {
  xPct: number;
  yPct: number;
  angleDeg: number;
  distMeters: number;
  isBoss: boolean;
}

export interface OffscreenEdgeProjection {
  visible: boolean;
  xPct: number;
  yPct: number;
  angleDeg: number;
}

export function computeOffscreenEdgeMarker(
  screenX: number,
  screenY: number,
  inFront: boolean,
  viewportW: number,
  viewportH: number,
  topSafePx = 112,
  bottomSafePx = 118,
  sideMarginPx = 38,
): OffscreenEdgeProjection {
  const w = Math.max(120, viewportW);
  const h = Math.max(240, viewportH);

  if (
    inFront &&
    screenX >= sideMarginPx &&
    screenX <= w - sideMarginPx &&
    screenY >= topSafePx &&
    screenY <= h - bottomSafePx
  ) {
    return { visible: false, xPct: 50, yPct: 50, angleDeg: 0 };
  }

  const cx = w * 0.5;
  const cy = h * 0.5;
  let dx = screenX - cx;
  let dy = screenY - cy;
  if (!inFront) {
    dx = -dx;
    dy = -dy;
  }

  const mag = Math.hypot(dx, dy);
  if (mag < 1e-4) {
    dy = 1;
    dx = 0;
  } else {
    dx /= mag;
    dy /= mag;
  }

  const minX = sideMarginPx;
  const maxX = Math.max(minX + 10, w - sideMarginPx);
  const minY = Math.min(cy - 10, topSafePx);
  const maxY = Math.max(cy + 10, h - bottomSafePx);

  let bestT = Infinity;
  if (dx > 1e-4) bestT = Math.min(bestT, (maxX - cx) / dx);
  if (dx < -1e-4) bestT = Math.min(bestT, (minX - cx) / dx);
  if (dy > 1e-4) bestT = Math.min(bestT, (maxY - cy) / dy);
  if (dy < -1e-4) bestT = Math.min(bestT, (minY - cy) / dy);
  if (!Number.isFinite(bestT)) bestT = 100;

  const px = clamp(cx + dx * bestT, minX, maxX);
  const py = clamp(cy + dy * bestT, minY, maxY);

  return {
    visible: true,
    xPct: Number(((px / w) * 100).toFixed(2)),
    yPct: Number(((py / h) * 100).toFixed(2)),
    angleDeg: Number(((Math.atan2(dy, dx) * 180) / Math.PI).toFixed(1)),
  };
}

export function classifyHullDelta(prevPct: number, nextPct: number): 'damage' | 'heal' | 'none' {
  if (nextPct < prevPct) return 'damage';
  if (nextPct > prevPct) return 'heal';
  return 'none';
}

export interface DeviceMobileOptions {
  viewportHeight?: number;
  hasCoarsePointer?: boolean;
  hasMobileUserAgent?: boolean;
}

export function computeDeviceIsMobile(
  viewportWidth: number,
  hasTouch: boolean,
  options: DeviceMobileOptions = {},
): boolean {
  const {
    viewportHeight = 900,
    hasCoarsePointer = false,
    hasMobileUserAgent = false,
  } = options;

  const hasMobileSignal = hasTouch || hasCoarsePointer || hasMobileUserAgent;
  if (!hasMobileSignal) return false;

  // Standard mobile & tablet widths (< 1024px)
  if (viewportWidth < 1024) return true;

  // Mobile landscape phones/tablets or short embedded frames with coarse/touch input
  if (viewportHeight > 0 && viewportHeight <= 600 && (hasCoarsePointer || hasMobileUserAgent || hasTouch)) {
    return true;
  }

  // Large iPads / Android tablets / high-DPI phones reporting mobile UA
  if (hasMobileUserAgent && viewportWidth <= 1366) return true;

  return false;
}

export function computeRadialWheelOffset(
  index: number,
  total: number,
  radiusPx = 122,
  startAngleDeg = -182,
  endAngleDeg = -84,
): { x: number; y: number } {
  const safeTotal = Math.max(1, total);
  const ratio = safeTotal === 1 ? 0.5 : clamp(index / (safeTotal - 1), 0, 1);
  const angleDeg = startAngleDeg + (endAngleDeg - startAngleDeg) * ratio;
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: Number((Math.cos(rad) * radiusPx).toFixed(1)),
    y: Number((Math.sin(rad) * radiusPx).toFixed(1)),
  };
}

export function computeUiScaleFactor(mode: 'compact' | 'normal' | 'large'): number {
  if (mode === 'compact') return 0.9;
  if (mode === 'large') return 1.12;
  return 1;
}

export function getColorblindAmmoShape(
  ammo: 'round' | 'chain' | 'grape' | 'incendiary' | 'mortar' | 'harpoonBolt' | 'cursed',
): string {
  switch (ammo) {
    case 'round':
      return '●';
    case 'chain':
      return '◆';
    case 'grape':
      return '▲';
    case 'incendiary':
      return '✦';
    case 'mortar':
      return '■';
    case 'harpoonBolt':
      return '⚓';
    case 'cursed':
      return '✶';
  }
}

export function getColorblindHullSymbol(hpPct: number): string {
  if (hpPct > 55) return '◆';
  if (hpPct > 28) return '▲';
  return '✖';
}

export interface CaptainSaveSummary {
  unlockedAct: number;
  doubloons: number;
  totalUpgradeLevel: number;
  hiredOfficersCount: number;
  endlessBestWave: number;
  bestScore: number;
  completedSecretsCount: number;
}

export function hasCaptainSave(summary: CaptainSaveSummary): boolean {
  return (
    summary.unlockedAct > 1 ||
    summary.doubloons > 0 ||
    summary.totalUpgradeLevel > 0 ||
    summary.hiredOfficersCount > 0 ||
    summary.endlessBestWave > 0 ||
    summary.bestScore > 0 ||
    summary.completedSecretsCount > 0
  );
}

export interface CannonballFlightTarget {
  dx: number;
  dy: number;
  angleDeg: number;
  distancePx: number;
}

export function computeCannonballFlightTarget(
  originX: number,
  originY: number,
  viewportW: number,
  viewportH: number,
  randX = Math.random(),
  randY = Math.random(),
): CannonballFlightTarget {
  const safeW = Math.max(320, viewportW);
  const safeH = Math.max(320, viewportH);
  const rx = clamp(randX, 0, 1);
  const ry = clamp(randY, 0, 1);

  const minTargetX = Math.min(safeW * 0.85, Math.max(originX + Math.max(120, safeW * 0.28), safeW * 0.36));
  const maxTargetX = Math.max(minTargetX + 20, safeW * 0.9);
  const targetX = minTargetX + (maxTargetX - minTargetX) * rx;

  const targetY = safeH * (0.14 + ry * 0.68);
  const dx = Number((targetX - originX).toFixed(1));
  const dy = Number((targetY - originY).toFixed(1));
  const angleDeg = Number(((Math.atan2(dy, dx) * 180) / Math.PI).toFixed(1));
  const distancePx = Number(Math.hypot(dx, dy).toFixed(1));

  return { dx, dy, angleDeg, distancePx };
}

export function computeCannonballBlastOutTrajectory(
  viewportW: number,
  viewportH: number,
): CannonballFlightTarget {
  const safeW = Math.max(320, viewportW);
  const safeH = Math.max(320, viewportH);
  const dx = Number(Math.max(180, safeW * 0.42).toFixed(1));
  const dy = Number((-Math.max(150, safeH * 0.38)).toFixed(1));
  const angleDeg = Number(((Math.atan2(dy, dx) * 180) / Math.PI).toFixed(1));
  const distancePx = Number(Math.hypot(dx, dy).toFixed(1));

  return { dx, dy, angleDeg, distancePx };
}

export function splitBannerTitleLines(title: string): [string, string?] {
  const trimmed = title.trim();
  if (!trimmed) return [''];
  const words = trimmed.split(/\s+/);
  if (words.length <= 1) return [trimmed];
  if (words.length === 2) return [words[0], words[1]];
  const mid = Math.ceil(words.length / 2);
  return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
}

export interface CannonballZigzagSample {
  dx: number;
  dy: number;
  angleDeg: number;
  scale: number;
  opacity: number;
}

function catmullRom(p0: number, p1: number, p2: number, p3: number, u: number): number {
  const u2 = u * u;
  const u3 = u2 * u;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * u +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * u3)
  );
}

export function sampleCannonballZigzagPoint(
  rawT: number,
  viewportW: number,
  viewportH: number,
): CannonballZigzagSample {
  const t = clamp(rawT, 0, 1);
  const w = Math.max(320, viewportW);
  const h = Math.max(320, viewportH);

  const pts: ReadonlyArray<readonly [number, number]> = [
    [0, 0],
    [-0.25 * w, 0.16 * h],
    [0.14 * w, 0.06 * h],
    [-0.2 * w, 0.25 * h],
    [0.16 * w, 0.03 * h],
    [0.35 * w, -0.18 * h],
  ];

  const evalPos = (s: number): [number, number] => {
    const cs = clamp(s, 0, 1);
    const segCount = pts.length - 1;
    const scaled = cs * segCount;
    const idx = Math.min(segCount - 1, Math.floor(scaled));
    const u = scaled - idx;
    const p0 = pts[Math.max(0, idx - 1)];
    const p1 = pts[idx];
    const p2 = pts[Math.min(segCount, idx + 1)];
    const p3 = pts[Math.min(segCount, idx + 2)];
    return [catmullRom(p0[0], p1[0], p2[0], p3[0], u), catmullRom(p0[1], p1[1], p2[1], p3[1], u)];
  };

  const [dx, dy] = evalPos(t);
  const eps = 0.012;
  const [xPrev, yPrev] = evalPos(Math.max(0, t - eps));
  const [xNext, yNext] = evalPos(Math.min(1, t + eps));
  const vx = xNext - xPrev;
  const vy = yNext - yPrev;
  const angleDeg =
    Math.hypot(vx, vy) > 0.01 ? Number(((Math.atan2(vy, vx) * 180) / Math.PI).toFixed(1)) : -35;

  const scale = Number((1.02 + 0.62 * Math.pow(t, 1.35)).toFixed(3));
  const opacity = t > 0.78 ? Number(Math.max(0, 1 - (t - 0.78) / 0.22).toFixed(3)) : 1;

  return {
    dx: Number(dx.toFixed(1)),
    dy: Number(dy.toFixed(1)),
    angleDeg,
    scale,
    opacity,
  };
}

export interface MobileAbilitiesStatusInput {
  doubleBroadsideCooldown: number;
  portCooldown: number;
  stbdCooldown: number;
  harpoonCooldown: number;
  harpoonActive: boolean;
  smokeCooldown: number;
  smokeActive: boolean;
  stormRage: number;
  stormWakeActive: boolean;
  mineCooldown: number;
  surgeCooldown: number;
  wingSailCooldown?: number;
  hasWingSail?: boolean;
}

export interface MobileAbilitiesSummary {
  totalCount: number;
  readyCount: number;
  anyActive: boolean;
  stormReady: boolean;
}

export function summarizeMobileAbilities(input: MobileAbilitiesStatusInput): MobileAbilitiesSummary {
  const doubleReady =
    input.doubleBroadsideCooldown <= 0.05 &&
    input.portCooldown <= 0.05 &&
    input.stbdCooldown <= 0.05;
  const harpoonReady = input.harpoonActive || input.harpoonCooldown <= 0.05;
  const smokeReady = input.smokeActive || input.smokeCooldown <= 0.05;
  const stormReady = input.stormWakeActive || input.stormRage >= 100;
  const mineReady = input.mineCooldown <= 0.05;
  const surgeReady = input.surgeCooldown <= 0.05;

  const hasWing = Boolean(input.hasWingSail);
  const totalCount = hasWing ? 7 : 6;
  const readyCount =
    (doubleReady ? 1 : 0) +
    (harpoonReady ? 1 : 0) +
    (smokeReady ? 1 : 0) +
    (stormReady ? 1 : 0) +
    (mineReady ? 1 : 0) +
    (surgeReady ? 1 : 0) +
    (hasWing && (input.wingSailCooldown ?? 0) <= 0.05 ? 1 : 0);

  return {
    totalCount,
    readyCount,
    anyActive: input.harpoonActive || input.smokeActive || input.stormWakeActive,
    stormReady,
  };
}

