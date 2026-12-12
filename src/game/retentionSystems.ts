import type { SecretQuestId } from './secrets';
import type { ActId, OfficerId } from './campaign';
import type { DlcSeaId } from './dlcSeas';
import type { ShipClassId } from './shipClasses';
import type { VictoryAnnouncementId } from './victoryAnnouncements';

// ---------------------------------------------------------------------------
// 1. Date & Port Cycle Helpers (Free Cove "Вольная Бухта")
// ---------------------------------------------------------------------------

export function getPortDayKey(nowMs = Date.now()): string {
  const d = new Date(nowMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getPortWeekKey(nowMs = Date.now()): string {
  const d = new Date(nowMs);
  const utc = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function isCrownTideActive(nowMs = Date.now()): boolean {
  // Active Friday-Sunday UTC as weekly Crown Tide blockade window
  const day = new Date(nowMs).getUTCDay();
  return day === 0 || day === 5 || day === 6;
}

export interface PortState {
  lastDayKey: string;
  lastWeekKey: string;
  portDayCount: number;
  lighthouseLit: boolean;
  merchantDiscountUsedDay: string;
  pilotTaleClaimedWeek: string;
  revealedSecretId: SecretQuestId | null;
  rumorMappedSecrets: SecretQuestId[];
  crownTideForced: boolean;
}

export function createDefaultPortState(): PortState {
  return {
    lastDayKey: '',
    lastWeekKey: '',
    portDayCount: 1,
    lighthouseLit: false,
    merchantDiscountUsedDay: '',
    pilotTaleClaimedWeek: '',
    revealedSecretId: null,
    rumorMappedSecrets: [],
    crownTideForced: false,
  };
}

// ---------------------------------------------------------------------------
// 2. Procedural Black Contracts (Appendix A)
// ---------------------------------------------------------------------------

export type ContractObjectiveId =
  | 'tonnage'
  | 'escort'
  | 'convoy'
  | 'seafortClear'
  | 'timedBreakthrough'
  | 'eliteHunt'
  | 'rescue'
  | 'quietBraziers'
  | 'stealthPass'
  | 'flagshipShadow';

export const CONTRACT_OBJECTIVE_IDS: ContractObjectiveId[] = [
  'tonnage',
  'escort',
  'convoy',
  'seafortClear',
  'timedBreakthrough',
  'eliteHunt',
  'rescue',
  'quietBraziers',
  'stealthPass',
  'flagshipShadow',
];

export interface ContractObjectiveSpec {
  id: ContractObjectiveId;
  baseDoubloons: number;
  baseGlory: number;
  defaultTarget: number;
}

export const CONTRACT_OBJECTIVE_SPECS: Record<ContractObjectiveId, ContractObjectiveSpec> = {
  tonnage: { id: 'tonnage', baseDoubloons: 220, baseGlory: 30, defaultTarget: 8 },
  escort: { id: 'escort', baseDoubloons: 300, baseGlory: 40, defaultTarget: 1 },
  convoy: { id: 'convoy', baseDoubloons: 260, baseGlory: 35, defaultTarget: 2 },
  seafortClear: { id: 'seafortClear', baseDoubloons: 340, baseGlory: 45, defaultTarget: 1 },
  timedBreakthrough: { id: 'timedBreakthrough', baseDoubloons: 240, baseGlory: 30, defaultTarget: 1 },
  eliteHunt: { id: 'eliteHunt', baseDoubloons: 320, baseGlory: 50, defaultTarget: 1 },
  rescue: { id: 'rescue', baseDoubloons: 200, baseGlory: 45, defaultTarget: 10 },
  quietBraziers: { id: 'quietBraziers', baseDoubloons: 230, baseGlory: 40, defaultTarget: 4 },
  stealthPass: { id: 'stealthPass', baseDoubloons: 280, baseGlory: 50, defaultTarget: 1 },
  flagshipShadow: { id: 'flagshipShadow', baseDoubloons: 420, baseGlory: 60, defaultTarget: 1 },
};

export type SeaLawId =
  | 'curseFog'
  | 'crystalPowder'
  | 'hunterFleet'
  | 'goldenArmada'
  | 'lightningSea'
  | 'hurricaneTailwind'
  | 'deadWater'
  | 'doubleStorm';

export const SEA_LAW_IDS: SeaLawId[] = [
  'curseFog',
  'crystalPowder',
  'hunterFleet',
  'goldenArmada',
  'lightningSea',
  'hurricaneTailwind',
  'deadWater',
  'doubleStorm',
];

export interface SeaLawSpec {
  id: SeaLawId;
  multiplier: number;
  fogDensityMult: number;
  reloadMult: number;
  selfDetonateChance: number;
  hunterIntervalSec: number;
  enemyDoubloonMult: number;
  lightningMastHazard: boolean;
  speedMult: number;
  windMult: number;
  forceCalm: boolean;
}

export const SEA_LAW_SPECS: Record<SeaLawId, SeaLawSpec> = {
  curseFog: {
    id: 'curseFog',
    multiplier: 1.2,
    fogDensityMult: 1.65,
    reloadMult: 1,
    selfDetonateChance: 0,
    hunterIntervalSec: 0,
    enemyDoubloonMult: 1,
    lightningMastHazard: false,
    speedMult: 1,
    windMult: 1,
    forceCalm: false,
  },
  crystalPowder: {
    id: 'crystalPowder',
    multiplier: 1.3,
    fogDensityMult: 1,
    reloadMult: 0.7,
    selfDetonateChance: 0.16,
    hunterIntervalSec: 0,
    enemyDoubloonMult: 1,
    lightningMastHazard: false,
    speedMult: 1,
    windMult: 1,
    forceCalm: false,
  },
  hunterFleet: {
    id: 'hunterFleet',
    multiplier: 1.5,
    fogDensityMult: 1,
    reloadMult: 1,
    selfDetonateChance: 0,
    hunterIntervalSec: 180,
    enemyDoubloonMult: 1,
    lightningMastHazard: false,
    speedMult: 1,
    windMult: 1,
    forceCalm: false,
  },
  goldenArmada: {
    id: 'goldenArmada',
    multiplier: 1.4,
    fogDensityMult: 1,
    reloadMult: 1,
    selfDetonateChance: 0,
    hunterIntervalSec: 0,
    enemyDoubloonMult: 2,
    lightningMastHazard: false,
    speedMult: 1,
    windMult: 1,
    forceCalm: false,
  },
  lightningSea: {
    id: 'lightningSea',
    multiplier: 1.5,
    fogDensityMult: 1,
    reloadMult: 1,
    selfDetonateChance: 0,
    hunterIntervalSec: 0,
    enemyDoubloonMult: 1,
    lightningMastHazard: true,
    speedMult: 1,
    windMult: 1.15,
    forceCalm: false,
  },
  hurricaneTailwind: {
    id: 'hurricaneTailwind',
    multiplier: 1.3,
    fogDensityMult: 1,
    reloadMult: 1,
    selfDetonateChance: 0,
    hunterIntervalSec: 0,
    enemyDoubloonMult: 1,
    lightningMastHazard: false,
    speedMult: 1.25,
    windMult: 1.25,
    forceCalm: false,
  },
  deadWater: {
    id: 'deadWater',
    multiplier: 1.2,
    fogDensityMult: 1,
    reloadMult: 1,
    selfDetonateChance: 0,
    hunterIntervalSec: 0,
    enemyDoubloonMult: 1,
    lightningMastHazard: false,
    speedMult: 0.65,
    windMult: 0.35,
    forceCalm: true,
  },
  doubleStorm: {
    id: 'doubleStorm',
    multiplier: 2.2,
    fogDensityMult: 1.25,
    reloadMult: 0.9,
    selfDetonateChance: 0.08,
    hunterIntervalSec: 180,
    enemyDoubloonMult: 1.25,
    lightningMastHazard: true,
    speedMult: 1.12,
    windMult: 1.2,
    forceCalm: false,
  },
};

export type ContractRiskTier = 'normal' | 'stormy' | 'cursed';
export type CursedStakeId = 'halfDoubloons' | 'rollbackUpgrade' | 'officerLeave' | 'resetBanner';

export const CURSED_STAKE_IDS: CursedStakeId[] = [
  'halfDoubloons',
  'rollbackUpgrade',
  'officerLeave',
  'resetBanner',
];

export interface GeneratedContract {
  id: string;
  isWeekly: boolean;
  weekKey?: string;
  dayKey?: string;
  actId: ActId;
  objective: ContractObjectiveId;
  targetCount: number;
  seaLaws: SeaLawId[];
  risk: ContractRiskTier;
  stake?: CursedStakeId;
  doubloonsReward: number;
  gloryReward: number;
  weeklyCosmeticId?: SailDyeId | LanternColorId | WakeTrailId;
  shadowBossAct?: 1 | 2;
}

export interface ComputedGeneratedContractMods {
  rewardMult: number;
  fogDensityMult: number;
  reloadMult: number;
  selfDetonateChance: number;
  hunterIntervalSec: number;
  enemyDoubloonMult: number;
  lightningMastHazard: boolean;
  speedMult: number;
  windMult: number;
  forceCalm: boolean;
  extraEscorts: number;
  allowPlayerSink: boolean;
}

export function computeGeneratedContractMods(
  contract: Pick<GeneratedContract, 'seaLaws' | 'risk'>,
): ComputedGeneratedContractMods {
  let lawMult = 1;
  let fogDensityMult = 1;
  let reloadMult = 1;
  let selfDetonateChance = 0;
  let hunterIntervalSec = 0;
  let enemyDoubloonMult = 1;
  let lightningMastHazard = false;
  let speedMult = 1;
  let windMult = 1;
  let forceCalm = false;

  const hasDoubleStorm = contract.seaLaws.includes('doubleStorm');
  for (const lawId of contract.seaLaws) {
    const spec = SEA_LAW_SPECS[lawId];
    if (!spec) continue;
    lawMult *= spec.multiplier;
    fogDensityMult = Math.max(fogDensityMult, spec.fogDensityMult);
    reloadMult *= spec.reloadMult;
    selfDetonateChance = Math.max(selfDetonateChance, spec.selfDetonateChance);
    if (spec.hunterIntervalSec > 0) {
      hunterIntervalSec =
        hunterIntervalSec > 0
          ? Math.min(hunterIntervalSec, spec.hunterIntervalSec)
          : spec.hunterIntervalSec;
    }
    enemyDoubloonMult = Math.max(enemyDoubloonMult, spec.enemyDoubloonMult);
    lightningMastHazard = lightningMastHazard || spec.lightningMastHazard;
    speedMult *= spec.speedMult;
    windMult *= spec.windMult;
    forceCalm = forceCalm || spec.forceCalm;
  }

  if (hasDoubleStorm) {
    lawMult = Math.max(lawMult, 2.2);
  }

  const riskMult = contract.risk === 'cursed' ? 3 : contract.risk === 'stormy' ? 2 : 1;
  return {
    rewardMult: Number((lawMult * riskMult).toFixed(2)),
    fogDensityMult: Number(fogDensityMult.toFixed(2)),
    reloadMult: Number(reloadMult.toFixed(2)),
    selfDetonateChance,
    hunterIntervalSec,
    enemyDoubloonMult,
    lightningMastHazard,
    speedMult: Number(speedMult.toFixed(2)),
    windMult: Number(windMult.toFixed(2)),
    forceCalm,
    extraEscorts: contract.risk === 'cursed' ? 2 : contract.risk === 'stormy' ? 1 : 0,
    allowPlayerSink: contract.risk !== 'cursed',
  };
}

function pickFrom<T>(arr: readonly T[], seed: number, offset: number): T {
  return arr[(seed + offset * 7) % arr.length];
}

export function buildGeneratedContract(
  id: string,
  seed: number,
  risk: ContractRiskTier,
  options?: { isWeekly?: boolean; weekKey?: string; dayKey?: string },
): GeneratedContract {
  const objective = pickFrom(CONTRACT_OBJECTIVE_IDS, seed, 1);
  const objSpec = CONTRACT_OBJECTIVE_SPECS[objective];
  const targetCount =
    objective === 'tonnage'
      ? 6 + (seed % 7)
      : objective === 'rescue'
        ? 8 + (seed % 7)
        : objective === 'quietBraziers'
          ? 3 + (seed % 3)
          : objSpec.defaultTarget;

  const nonDoubleLaws = SEA_LAW_IDS.filter((l) => l !== 'doubleStorm');
  const lawCount = risk === 'normal' ? 1 : risk === 'stormy' ? 2 : 2 + (seed % 2);
  const laws: SeaLawId[] = [];
  for (let i = 0; i < lawCount; i += 1) {
    const candidate = pickFrom(nonDoubleLaws, seed, 3 + i * 5);
    if (!laws.includes(candidate)) laws.push(candidate);
  }
  if (risk === 'cursed' && laws.length >= 2 && seed % 3 === 0 && !laws.includes('doubleStorm')) {
    laws.push('doubleStorm');
  }

  const mods = computeGeneratedContractMods({ seaLaws: laws, risk });
  const actId = ([1, 2, 3] as ActId[])[seed % 3];
  const isWeekly = Boolean(options?.isWeekly);
  const doubloonsReward = Math.round(objSpec.baseDoubloons * mods.rewardMult);
  const gloryReward = isWeekly
    ? 100
    : Math.round(objSpec.baseGlory * (risk === 'cursed' ? 1.5 : risk === 'stormy' ? 1.25 : 1));

  const weeklyCosmetics: Array<SailDyeId | LanternColorId | WakeTrailId> = [
    'midnight',
    'scarlet',
    'emerald',
    'aurora',
    'crimsonWake',
  ];

  return {
    id,
    isWeekly,
    weekKey: options?.weekKey,
    dayKey: options?.dayKey,
    actId,
    objective,
    targetCount,
    seaLaws: laws,
    risk,
    stake: risk === 'cursed' ? 'halfDoubloons' : undefined,
    doubloonsReward,
    gloryReward,
    weeklyCosmeticId: isWeekly ? weeklyCosmetics[seed % weeklyCosmetics.length] : undefined,
    shadowBossAct: objective === 'flagshipShadow' ? (seed % 2 === 0 ? 1 : 2) : undefined,
  };
}

export function generateDailyContracts(dayKey: string): GeneratedContract[] {
  const baseSeed = hashSeed(`daily:${dayKey}`);
  const risks: ContractRiskTier[] = ['normal', 'stormy', 'cursed'];
  return risks.map((risk, idx) =>
    buildGeneratedContract(`daily-${dayKey}-${idx}`, baseSeed + idx * 97, risk, {
      isWeekly: false,
      dayKey,
    }),
  );
}

export function generateWeeklyRotationContracts(weekKey: string): GeneratedContract[] {
  const baseSeed = hashSeed(`weekly:${weekKey}`);
  const risks: ContractRiskTier[] = ['normal', 'stormy', 'cursed'];
  return risks.map((risk, idx) =>
    buildGeneratedContract(`weekly-${weekKey}-${idx}`, baseSeed + idx * 131, risk, {
      isWeekly: true,
      weekKey,
    }),
  );
}

// ---------------------------------------------------------------------------
// 3. Expanded Officer Roster (9 Secret Captains + Vexmore) & 5 Pair Synergies
// ---------------------------------------------------------------------------

export type TavernOfficerId =
  | 'haldor'
  | 'depthChild'
  | 'marlo'
  | 'eyeAstronomer'
  | 'ingrid'
  | 'askold'
  | 'pierce'
  | 'veil'
  | 'petrel'
  | 'vexmoreGhost';

export const TAVERN_OFFICER_IDS: TavernOfficerId[] = [
  'haldor',
  'depthChild',
  'marlo',
  'eyeAstronomer',
  'ingrid',
  'askold',
  'pierce',
  'veil',
  'petrel',
  'vexmoreGhost',
];

export interface TavernOfficerSpec {
  id: TavernOfficerId;
  requiredSecret: SecretQuestId | null;
  requiresNgPlusVexmoreSpare?: boolean;
  gloryCost: number;
}

export const TAVERN_OFFICER_SPECS: Record<TavernOfficerId, TavernOfficerSpec> = {
  haldor: { id: 'haldor', requiredSecret: 'lighthouse', gloryCost: 120 },
  depthChild: { id: 'depthChild', requiredSecret: 'maelstrom', gloryCost: 150 },
  marlo: { id: 'marlo', requiredSecret: 'shoals', gloryCost: 160 },
  eyeAstronomer: { id: 'eyeAstronomer', requiredSecret: 'beamBell', gloryCost: 180 },
  ingrid: { id: 'ingrid', requiredSecret: 'fogHulk', gloryCost: 190 },
  askold: { id: 'askold', requiredSecret: 'thunderChain', gloryCost: 200 },
  pierce: { id: 'pierce', requiredSecret: 'reefChest', gloryCost: 220 },
  veil: { id: 'veil', requiredSecret: 'shadowStrait', gloryCost: 230 },
  petrel: { id: 'petrel', requiredSecret: 'stormEye', gloryCost: 250 },
  vexmoreGhost: {
    id: 'vexmoreGhost',
    requiredSecret: null,
    requiresNgPlusVexmoreSpare: true,
    gloryCost: 280,
  },
};

export type OfficerSynergyId =
  | 'lighthouseSalvo'
  | 'stormRam'
  | 'ghostDrift'
  | 'marloBattery'
  | 'stormChild';

export const OFFICER_SYNERGY_IDS: OfficerSynergyId[] = [
  'lighthouseSalvo',
  'stormRam',
  'ghostDrift',
  'marloBattery',
  'stormChild',
];

export interface OfficerSynergySpec {
  id: OfficerSynergyId;
  pair: [TavernOfficerId, TavernOfficerId];
}

export const OFFICER_SYNERGY_SPECS: Record<OfficerSynergyId, OfficerSynergySpec> = {
  lighthouseSalvo: { id: 'lighthouseSalvo', pair: ['haldor', 'eyeAstronomer'] },
  stormRam: { id: 'stormRam', pair: ['askold', 'petrel'] },
  ghostDrift: { id: 'ghostDrift', pair: ['ingrid', 'veil'] },
  marloBattery: { id: 'marloBattery', pair: ['marlo', 'pierce'] },
  stormChild: { id: 'stormChild', pair: ['depthChild', 'petrel'] },
};

export function computeActiveSynergies(
  activeTavernOfficers: readonly TavernOfficerId[],
): OfficerSynergyId[] {
  const active = new Set(activeTavernOfficers);
  return OFFICER_SYNERGY_IDS.filter((synId) => {
    const [a, b] = OFFICER_SYNERGY_SPECS[synId].pair;
    return active.has(a) && active.has(b);
  });
}

// ---------------------------------------------------------------------------
// 4. Banners & Cosmetics Showcase (Appendix F)
// ---------------------------------------------------------------------------

export type BannerId =
  | 'blackPennant'
  | 'twiceSworn'
  | 'sovereignShadow'
  | 'emeraldCrown'
  | 'auroraThrone'
  | 'saltReborn';

export const BANNER_IDS: BannerId[] = [
  'blackPennant',
  'twiceSworn',
  'sovereignShadow',
  'emeraldCrown',
  'auroraThrone',
  'saltReborn',
];

export interface BannerSpec {
  id: BannerId;
  gloryCost: number;
  sailHex: number;
  pennantHex: number;
  trimHex: number;
  requiresNgPlus?: boolean;
  requiresDlc?: DlcSeaId;
}

export const BANNER_SPECS: Record<BannerId, BannerSpec> = {
  blackPennant: {
    id: 'blackPennant',
    gloryCost: 0,
    sailHex: 0x222634,
    pennantHex: 0xf4c97a,
    trimHex: 0xd9a84e,
  },
  twiceSworn: {
    id: 'twiceSworn',
    gloryCost: 180,
    sailHex: 0x6e1f26,
    pennantHex: 0xffd166,
    trimHex: 0xf2a65a,
    requiresNgPlus: true,
  },
  sovereignShadow: {
    id: 'sovereignShadow',
    gloryCost: 240,
    sailHex: 0x161a2e,
    pennantHex: 0xc77dff,
    trimHex: 0x9d75ff,
    requiresNgPlus: true,
  },
  emeraldCrown: {
    id: 'emeraldCrown',
    gloryCost: 140,
    sailHex: 0x1e5c4a,
    pennantHex: 0x7be8b8,
    trimHex: 0x52c496,
    requiresDlc: 'dlc1',
  },
  auroraThrone: {
    id: 'auroraThrone',
    gloryCost: 160,
    sailHex: 0x1c496e,
    pennantHex: 0x8ef5e3,
    trimHex: 0x63d6e8,
    requiresDlc: 'dlc2',
  },
  saltReborn: {
    id: 'saltReborn',
    gloryCost: 220,
    sailHex: 0xede6d6,
    pennantHex: 0xffe59c,
    trimHex: 0xe6d3a7,
    requiresDlc: 'dlc3',
  },
};

export type SailDyeId = 'canvas' | 'midnight' | 'scarlet' | 'emerald' | 'frostgold' | 'saltwhite';
export type LanternColorId = 'amber' | 'crimson' | 'emerald' | 'aurora' | 'ghostTeal';
export type WakeTrailId = 'standard' | 'saltWake' | 'phosphorWake' | 'crimsonWake' | 'auroraWake';

export const SAIL_DYE_IDS: SailDyeId[] = ['canvas', 'midnight', 'scarlet', 'emerald', 'frostgold', 'saltwhite'];
export const LANTERN_COLOR_IDS: LanternColorId[] = ['amber', 'crimson', 'emerald', 'aurora', 'ghostTeal'];
export const WAKE_TRAIL_IDS: WakeTrailId[] = ['standard', 'saltWake', 'phosphorWake', 'crimsonWake', 'auroraWake'];

export const SAIL_DYE_SPECS: Record<SailDyeId, { id: SailDyeId; gloryCost: number; hex: number; emissiveHex: number }> = {
  canvas: { id: 'canvas', gloryCost: 0, hex: 0xffffff, emissiveHex: 0x3b2c1a },
  midnight: { id: 'midnight', gloryCost: 60, hex: 0x2a3352, emissiveHex: 0x17203d },
  scarlet: { id: 'scarlet', gloryCost: 75, hex: 0xb83735, emissiveHex: 0x5c1414 },
  emerald: { id: 'emerald', gloryCost: 75, hex: 0x2f8769, emissiveHex: 0x114030 },
  frostgold: { id: 'frostgold', gloryCost: 90, hex: 0x8ad9eb, emissiveHex: 0x226b80 },
  saltwhite: { id: 'saltwhite', gloryCost: 110, hex: 0xf4efe4, emissiveHex: 0x6b6457 },
};

export const LANTERN_COLOR_SPECS: Record<LanternColorId, { id: LanternColorId; gloryCost: number; hex: number }> = {
  amber: { id: 'amber', gloryCost: 0, hex: 0xffc65c },
  crimson: { id: 'crimson', gloryCost: 75, hex: 0xff4949 },
  emerald: { id: 'emerald', gloryCost: 65, hex: 0x45e8a7 },
  aurora: { id: 'aurora', gloryCost: 85, hex: 0x73f2ff },
  ghostTeal: { id: 'ghostTeal', gloryCost: 95, hex: 0x6efce0 },
};

export const WAKE_TRAIL_SPECS: Record<WakeTrailId, { id: WakeTrailId; gloryCost: number; hex: number }> = {
  standard: { id: 'standard', gloryCost: 0, hex: 0xd6ecff },
  saltWake: { id: 'saltWake', gloryCost: 90, hex: 0xf5f2e6 },
  phosphorWake: { id: 'phosphorWake', gloryCost: 120, hex: 0x52ffca },
  crimsonWake: { id: 'crimsonWake', gloryCost: 85, hex: 0xff6e54 },
  auroraWake: { id: 'auroraWake', gloryCost: 100, hex: 0x86e8ff },
};

export interface CaptainShowcaseCard {
  bannerId: BannerId;
  shipClass: ShipClassId;
  sailDye: SailDyeId;
  lanternColor: LanternColorId;
  wakeTrail: WakeTrailId;
  glory: number;
  endlessBestWave: number;
  endlessBestScore: number;
  secretsCompleted: number;
  ngPlusClearedCount: number;
  hasOfficerPersonalFlag: boolean;
}

// ---------------------------------------------------------------------------
// 5. Daily Captain's Logs (Appendix E) & Calm Ritual Catches
// ---------------------------------------------------------------------------

export type DailyLogTemplateId =
  | 'wreckBoat'
  | 'bottleMap'
  | 'ghostLight'
  | 'whaleReef'
  | 'calmWater'
  | 'wreckMuskets'
  | 'mailBeacon'
  | 'ghostSong'
  | 'whaleKraken'
  | 'calmRainbow';

export const DAILY_LOG_TEMPLATE_IDS: DailyLogTemplateId[] = [
  'wreckBoat',
  'bottleMap',
  'ghostLight',
  'whaleReef',
  'calmWater',
  'wreckMuskets',
  'mailBeacon',
  'ghostSong',
  'whaleKraken',
  'calmRainbow',
];

export interface DailyLogEntry {
  dayKey: string;
  templateId: DailyLogTemplateId;
  claimed: boolean;
  grantedClueSecret?: SecretQuestId | null;
}

export function generateDailyLogEntry(dayKey: string): DailyLogEntry {
  const seed = hashSeed(`log:${dayKey}`);
  const templateId = DAILY_LOG_TEMPLATE_IDS[seed % DAILY_LOG_TEMPLATE_IDS.length];
  return {
    dayKey,
    templateId,
    claimed: false,
    grantedClueSecret: null,
  };
}

export type CalmCatchId =
  | 'ambergris'
  | 'silverTuna'
  | 'bottleChart'
  | 'sunkenAstrolabe'
  | 'abyssalCoral'
  | 'crownSignet';

export const CALM_CATCH_IDS: CalmCatchId[] = [
  'ambergris',
  'silverTuna',
  'bottleChart',
  'sunkenAstrolabe',
  'abyssalCoral',
  'crownSignet',
];

export interface CalmCatchEntry {
  catchId: CalmCatchId;
  gloryEarned: number;
  doubloonsEarned: number;
  dayKey: string;
}

export function rollCalmRitualCatch(
  seaId: string,
  seed: number,
  dayKey: string,
): CalmCatchEntry {
  const idx = Math.abs(Math.floor(seed * CALM_CATCH_IDS.length)) % CALM_CATCH_IDS.length;
  const catchId = CALM_CATCH_IDS[idx];
  const seaBonus = seaId.startsWith('dlc') ? 4 : 0;
  return {
    catchId,
    gloryEarned: 8 + (idx % 4) * 3 + seaBonus,
    doubloonsEarned: 22 + idx * 7,
    dayKey,
  };
}

// ---------------------------------------------------------------------------
// 6. Extended Retention Profile State & Pure Actions
// ---------------------------------------------------------------------------

export type ExtraChronicleLogId =
  | 'logNgPlus'
  | 'logDlc1'
  | 'logDlc2'
  | 'logDlc3'
  | 'logFinaleVii';

export const EXTRA_CHRONICLE_LOG_IDS: ExtraChronicleLogId[] = [
  'logNgPlus',
  'logDlc1',
  'logDlc2',
  'logDlc3',
  'logFinaleVii',
];

export interface RetentionProfileFields {
  glory: number;
  ngPlusUnlocked: boolean;
  ngPlusActive: boolean;
  ngPlusClearedCount: number;
  vexmoreSpared: boolean;
  ownedDlcTools: Array<'anchorHook' | 'icebreakerProw' | 'wingSail'>;
  completedRetroSecrets: string[];
  completedDlcSecrets: string[];
  clearedDlcSeas: Array<'dlc1' | 'dlc2' | 'dlc3'>;
  dlcBestiaryKills: Record<string, number>;
  hiredTavernOfficers: TavernOfficerId[];
  activeTavernOfficers: TavernOfficerId[];
  ownedBanners: BannerId[];
  equippedBanner: BannerId;
  ownedSailDyes: SailDyeId[];
  equippedSailDye: SailDyeId;
  ownedLanterns: LanternColorId[];
  equippedLantern: LanternColorId;
  ownedWakes: WakeTrailId[];
  equippedWake: WakeTrailId;
  portState: PortState;
  dailyLogs: DailyLogEntry[];
  weeklyClueWeekKey: string;
  calmCatches: CalmCatchEntry[];
  completedWeeklyContractIds: string[];
  awayOfficerUntilWeek: string;
  unlockedExtraLogs: ExtraChronicleLogId[];
  seenVictoryAnnouncements: VictoryAnnouncementId[];
  ngPlusEnteredOnce: boolean;
}

export function createDefaultRetentionFields(): RetentionProfileFields {
  return {
    glory: 0,
    ngPlusUnlocked: false,
    ngPlusActive: false,
    ngPlusClearedCount: 0,
    vexmoreSpared: false,
    ownedDlcTools: [],
    completedRetroSecrets: [],
    completedDlcSecrets: [],
    clearedDlcSeas: [],
    dlcBestiaryKills: {},
    hiredTavernOfficers: [],
    activeTavernOfficers: [],
    ownedBanners: ['blackPennant'],
    equippedBanner: 'blackPennant',
    ownedSailDyes: ['canvas'],
    equippedSailDye: 'canvas',
    ownedLanterns: ['amber'],
    equippedLantern: 'amber',
    ownedWakes: ['standard'],
    equippedWake: 'standard',
    portState: createDefaultPortState(),
    dailyLogs: [],
    weeklyClueWeekKey: '',
    calmCatches: [],
    completedWeeklyContractIds: [],
    awayOfficerUntilWeek: '',
    unlockedExtraLogs: [],
    seenVictoryAnnouncements: [],
    ngPlusEnteredOnce: false,
  };
}

export type ProfileWithRetention = RetentionProfileFields & {
  doubloons: number;
  upgrades: Record<'hull' | 'cannons' | 'sails' | 'rigging', number>;
  activeOfficers: OfficerId[];
  completedSecrets: SecretQuestId[];
  shipClass: ShipClassId;
  endlessBestWave: number;
  endlessBestScore: number;
  completedLoyalty: OfficerId[];
};

export function syncDailyPortCycle<T extends ProfileWithRetention>(
  profile: T,
  dayKey: string,
  weekKey: string,
): T {
  const existingLogs = profile.dailyLogs ?? [];
  const hasTodayLog = existingLogs.some((entry) => entry.dayKey === dayKey);
  const nextLogs = hasTodayLog
    ? existingLogs.slice(0, 7)
    : [generateDailyLogEntry(dayKey), ...existingLogs].slice(0, 7);

  const prevPort = profile.portState ?? createDefaultPortState();
  const isNewDay = prevPort.lastDayKey !== dayKey;
  const isNewWeek = prevPort.lastWeekKey !== weekKey;

  const awayOfficerUntilWeek =
    profile.awayOfficerUntilWeek && profile.awayOfficerUntilWeek !== weekKey
      ? ''
      : profile.awayOfficerUntilWeek;

  if (!isNewDay && !isNewWeek && hasTodayLog && awayOfficerUntilWeek === profile.awayOfficerUntilWeek) {
    return profile;
  }

  return {
    ...profile,
    awayOfficerUntilWeek,
    dailyLogs: nextLogs,
    portState: {
      ...prevPort,
      lastDayKey: dayKey,
      lastWeekKey: weekKey,
      portDayCount: isNewDay && prevPort.lastDayKey !== '' ? prevPort.portDayCount + 1 : prevPort.portDayCount,
    },
  };
}

export function claimDailyLogEntry<T extends ProfileWithRetention>(
  profile: T,
  dayKey: string,
  weekKey: string,
  allSecrets: readonly SecretQuestId[],
): { profile: T; gloryEarned: number; revealedSecret: SecretQuestId | null } {
  const logs = profile.dailyLogs ?? [];
  const targetIdx = logs.findIndex((e) => e.dayKey === dayKey);
  if (targetIdx < 0 || logs[targetIdx].claimed) {
    return { profile, gloryEarned: 0, revealedSecret: null };
  }

  let revealedSecret: SecretQuestId | null = null;
  let nextWeeklyClueWeek = profile.weeklyClueWeekKey;
  let nextPortState = profile.portState ?? createDefaultPortState();

  if (nextWeeklyClueWeek !== weekKey) {
    const uncompleted = allSecrets.filter((id) => !profile.completedSecrets.includes(id));
    if (uncompleted.length > 0) {
      const idx = hashSeed(`clue:${weekKey}:${dayKey}`) % uncompleted.length;
      revealedSecret = uncompleted[idx];
      nextWeeklyClueWeek = weekKey;
      const mapped = new Set<SecretQuestId>(nextPortState.rumorMappedSecrets);
      mapped.add(revealedSecret);
      nextPortState = {
        ...nextPortState,
        revealedSecretId: revealedSecret,
        rumorMappedSecrets: Array.from(mapped),
      };
    }
  }

  const nextLogs = logs.map((entry, idx) =>
    idx === targetIdx ? { ...entry, claimed: true, grantedClueSecret: revealedSecret } : entry,
  );

  return {
    gloryEarned: 1,
    revealedSecret,
    profile: {
      ...profile,
      glory: profile.glory + 1,
      dailyLogs: nextLogs,
      weeklyClueWeekKey: nextWeeklyClueWeek,
      portState: nextPortState,
    },
  };
}

export function buyRumorMap<T extends ProfileWithRetention>(
  profile: T,
  secretId: SecretQuestId,
  costDoubloons = 90,
): { profile: T; purchased: boolean } {
  const port = profile.portState ?? createDefaultPortState();
  if (port.rumorMappedSecrets.includes(secretId) || profile.doubloons < costDoubloons) {
    return { profile, purchased: false };
  }
  return {
    purchased: true,
    profile: {
      ...profile,
      doubloons: profile.doubloons - costDoubloons,
      portState: {
        ...port,
        revealedSecretId: secretId,
        rumorMappedSecrets: [...port.rumorMappedSecrets, secretId],
      },
    },
  };
}

export function claimWeeklyPilotTale<T extends ProfileWithRetention>(
  profile: T,
  weekKey: string,
): { profile: T; claimed: boolean; gloryEarned: number } {
  const port = profile.portState ?? createDefaultPortState();
  if (port.pilotTaleClaimedWeek === weekKey) {
    return { profile, claimed: false, gloryEarned: 0 };
  }
  return {
    claimed: true,
    gloryEarned: 15,
    profile: {
      ...profile,
      glory: profile.glory + 15,
      portState: {
        ...port,
        pilotTaleClaimedWeek: weekKey,
      },
    },
  };
}

export function hireOrToggleTavernOfficer<T extends ProfileWithRetention>(
  profile: T,
  officerId: TavernOfficerId,
  maxActiveTotal = 3,
): {
  profile: T;
  changed: boolean;
  action: 'hired' | 'equipped' | 'unequipped' | 'locked' | 'denied';
} {
  const spec = TAVERN_OFFICER_SPECS[officerId];
  const isUnlocked = spec.requiresNgPlusVexmoreSpare
    ? profile.vexmoreSpared
    : spec.requiredSecret
      ? profile.completedSecrets.includes(spec.requiredSecret)
      : true;

  if (!isUnlocked) {
    return { profile, changed: false, action: 'locked' };
  }

  const isHired = profile.hiredTavernOfficers.includes(officerId);
  if (!isHired) {
    if (profile.glory < spec.gloryCost) {
      return { profile, changed: false, action: 'denied' };
    }
    const nextHired = [...profile.hiredTavernOfficers, officerId];
    const totalActive = profile.activeOfficers.length + profile.activeTavernOfficers.length;
    const nextActiveTavern =
      totalActive < maxActiveTotal
        ? [...profile.activeTavernOfficers, officerId]
        : profile.activeTavernOfficers;
    return {
      changed: true,
      action: 'hired',
      profile: {
        ...profile,
        glory: profile.glory - spec.gloryCost,
        hiredTavernOfficers: nextHired,
        activeTavernOfficers: nextActiveTavern,
      },
    };
  }

  if (profile.activeTavernOfficers.includes(officerId)) {
    return {
      changed: true,
      action: 'unequipped',
      profile: {
        ...profile,
        activeTavernOfficers: profile.activeTavernOfficers.filter((id) => id !== officerId),
      },
    };
  }

  let nextActiveBase = [...profile.activeOfficers];
  let nextActiveTavern = [...profile.activeTavernOfficers];
  while (nextActiveBase.length + nextActiveTavern.length >= maxActiveTotal) {
    if (nextActiveTavern.length > 0) {
      nextActiveTavern = nextActiveTavern.slice(1);
    } else if (nextActiveBase.length > 0) {
      nextActiveBase = nextActiveBase.slice(1);
    } else {
      break;
    }
  }
  nextActiveTavern.push(officerId);

  return {
    changed: true,
    action: 'equipped',
    profile: {
      ...profile,
      activeOfficers: nextActiveBase,
      activeTavernOfficers: nextActiveTavern,
    },
  };
}

export function unlockOrEquipBanner<T extends ProfileWithRetention>(
  profile: T,
  bannerId: BannerId,
): { profile: T; changed: boolean; action: 'unlocked' | 'equipped' | 'locked' | 'denied' } {
  const spec = BANNER_SPECS[bannerId];
  if (profile.ownedBanners.includes(bannerId)) {
    if (profile.equippedBanner === bannerId) {
      return { profile, changed: false, action: 'equipped' };
    }
    return {
      changed: true,
      action: 'equipped',
      profile: { ...profile, equippedBanner: bannerId },
    };
  }
  if (spec.requiresNgPlus && profile.ngPlusClearedCount === 0 && !profile.ngPlusUnlocked) {
    return { profile, changed: false, action: 'locked' };
  }
  if (spec.requiresDlc && !profile.clearedDlcSeas.includes(spec.requiresDlc)) {
    return { profile, changed: false, action: 'locked' };
  }
  if (profile.glory < spec.gloryCost) {
    return { profile, changed: false, action: 'denied' };
  }
  return {
    changed: true,
    action: 'unlocked',
    profile: {
      ...profile,
      glory: profile.glory - spec.gloryCost,
      ownedBanners: [...profile.ownedBanners, bannerId],
      equippedBanner: bannerId,
    },
  };
}

export function unlockOrEquipCosmetic<T extends ProfileWithRetention>(
  profile: T,
  category: 'sail' | 'lantern' | 'wake',
  id: string,
): { profile: T; changed: boolean; action: 'unlocked' | 'equipped' | 'denied' } {
  if (category === 'sail') {
    const sailId = id as SailDyeId;
    const spec = SAIL_DYE_SPECS[sailId];
    if (!spec) return { profile, changed: false, action: 'denied' };
    if (profile.ownedSailDyes.includes(sailId)) {
      if (profile.equippedSailDye === sailId) return { profile, changed: false, action: 'equipped' };
      return { changed: true, action: 'equipped', profile: { ...profile, equippedSailDye: sailId } };
    }
    if (profile.glory < spec.gloryCost) return { profile, changed: false, action: 'denied' };
    return {
      changed: true,
      action: 'unlocked',
      profile: {
        ...profile,
        glory: profile.glory - spec.gloryCost,
        ownedSailDyes: [...profile.ownedSailDyes, sailId],
        equippedSailDye: sailId,
      },
    };
  }

  if (category === 'lantern') {
    const lanternId = id as LanternColorId;
    const spec = LANTERN_COLOR_SPECS[lanternId];
    if (!spec) return { profile, changed: false, action: 'denied' };
    if (profile.ownedLanterns.includes(lanternId)) {
      if (profile.equippedLantern === lanternId) return { profile, changed: false, action: 'equipped' };
      return { changed: true, action: 'equipped', profile: { ...profile, equippedLantern: lanternId } };
    }
    if (profile.glory < spec.gloryCost) return { profile, changed: false, action: 'denied' };
    return {
      changed: true,
      action: 'unlocked',
      profile: {
        ...profile,
        glory: profile.glory - spec.gloryCost,
        ownedLanterns: [...profile.ownedLanterns, lanternId],
        equippedLantern: lanternId,
      },
    };
  }

  const wakeId = id as WakeTrailId;
  const spec = WAKE_TRAIL_SPECS[wakeId];
  if (!spec) return { profile, changed: false, action: 'denied' };
  if (profile.ownedWakes.includes(wakeId)) {
    if (profile.equippedWake === wakeId) return { profile, changed: false, action: 'equipped' };
    return { changed: true, action: 'equipped', profile: { ...profile, equippedWake: wakeId } };
  }
  if (profile.glory < spec.gloryCost) return { profile, changed: false, action: 'denied' };
  return {
    changed: true,
    action: 'unlocked',
    profile: {
      ...profile,
      glory: profile.glory - spec.gloryCost,
      ownedWakes: [...profile.ownedWakes, wakeId],
      equippedWake: wakeId,
    },
  };
}

export function resolveGeneratedContractResult<T extends ProfileWithRetention>(
  profile: T,
  contract: GeneratedContract,
  outcome: 'victory' | 'defeat' | 'retreat',
  options?: { crownTideActive?: boolean; weekKey?: string },
): {
  profile: T;
  doubloonsDelta: number;
  gloryDelta: number;
  stakeLost?: CursedStakeId;
  unlockedCosmetic?: string;
} {
  const crownMult = options?.crownTideActive ? 2 : 1;
  if (outcome === 'retreat') {
    const halfD = Math.round(contract.doubloonsReward * 0.5);
    const halfG = Math.round(contract.gloryReward * 0.5) * crownMult;
    return {
      doubloonsDelta: halfD,
      gloryDelta: halfG,
      profile: {
        ...profile,
        doubloons: profile.doubloons + halfD,
        glory: profile.glory + halfG,
      },
    };
  }

  if (outcome === 'defeat') {
    if (contract.risk !== 'cursed' || !contract.stake) {
      return { profile, doubloonsDelta: 0, gloryDelta: 0 };
    }
    const stake = contract.stake;
    if (stake === 'halfDoubloons') {
      const lost = Math.floor(profile.doubloons * 0.5);
      return {
        doubloonsDelta: -lost,
        gloryDelta: 0,
        stakeLost: stake,
        profile: { ...profile, doubloons: profile.doubloons - lost },
      };
    }
    if (stake === 'rollbackUpgrade') {
      const stats: Array<'hull' | 'cannons' | 'sails' | 'rigging'> = ['cannons', 'hull', 'sails', 'rigging'];
      let highestStat: 'hull' | 'cannons' | 'sails' | 'rigging' = 'hull';
      let highestLv = -1;
      for (const s of stats) {
        if (profile.upgrades[s] > highestLv) {
          highestLv = profile.upgrades[s];
          highestStat = s;
        }
      }
      const nextLv = Math.max(0, highestLv);
      return {
        doubloonsDelta: 0,
        gloryDelta: 0,
        stakeLost: stake,
        profile: {
          ...profile,
          upgrades: {
            ...profile.upgrades,
            [highestStat]: Math.max(0, nextLv - 1),
          },
        },
      };
    }
    if (stake === 'officerLeave') {
      const weekKey = options?.weekKey ?? getPortWeekKey();
      return {
        doubloonsDelta: 0,
        gloryDelta: 0,
        stakeLost: stake,
        profile: {
          ...profile,
          activeOfficers: profile.activeOfficers.slice(1),
          awayOfficerUntilWeek: weekKey,
        },
      };
    }
    // resetBanner
    const gloryLoss = Math.min(profile.glory, 40);
    return {
      doubloonsDelta: 0,
      gloryDelta: -gloryLoss,
      stakeLost: stake,
      profile: {
        ...profile,
        glory: profile.glory - gloryLoss,
        equippedBanner: 'blackPennant',
      },
    };
  }

  // Victory
  const doubloonsEarned = contract.doubloonsReward;
  const alreadyClaimedWeekly =
    contract.isWeekly && profile.completedWeeklyContractIds.includes(contract.id);
  const gloryBase = alreadyClaimedWeekly ? Math.round(contract.gloryReward * 0.35) : contract.gloryReward;
  const gloryEarned = gloryBase * crownMult;

  let nextSailDyes = profile.ownedSailDyes;
  let nextLanterns = profile.ownedLanterns;
  let nextWakes = profile.ownedWakes;
  let unlockedCosmetic: string | undefined;

  if (contract.weeklyCosmeticId && !alreadyClaimedWeekly) {
    const cid = contract.weeklyCosmeticId;
    if (SAIL_DYE_IDS.includes(cid as SailDyeId) && !nextSailDyes.includes(cid as SailDyeId)) {
      nextSailDyes = [...nextSailDyes, cid as SailDyeId];
      unlockedCosmetic = cid;
    } else if (LANTERN_COLOR_IDS.includes(cid as LanternColorId) && !nextLanterns.includes(cid as LanternColorId)) {
      nextLanterns = [...nextLanterns, cid as LanternColorId];
      unlockedCosmetic = cid;
    } else if (WAKE_TRAIL_IDS.includes(cid as WakeTrailId) && !nextWakes.includes(cid as WakeTrailId)) {
      nextWakes = [...nextWakes, cid as WakeTrailId];
      unlockedCosmetic = cid;
    }
  } else if (contract.risk === 'stormy') {
    // Weekly stormy cosmetic bonus if not owned
    const firstUnownedSail = SAIL_DYE_IDS.find((s) => !nextSailDyes.includes(s));
    if (firstUnownedSail) {
      nextSailDyes = [...nextSailDyes, firstUnownedSail];
      unlockedCosmetic = firstUnownedSail;
    }
  }

  return {
    doubloonsDelta: doubloonsEarned,
    gloryDelta: gloryEarned,
    unlockedCosmetic,
    profile: {
      ...profile,
      doubloons: profile.doubloons + doubloonsEarned,
      glory: profile.glory + gloryEarned,
      ownedSailDyes: nextSailDyes,
      ownedLanterns: nextLanterns,
      ownedWakes: nextWakes,
      completedWeeklyContractIds:
        contract.isWeekly && !alreadyClaimedWeekly
          ? [...profile.completedWeeklyContractIds, contract.id].slice(-12)
          : profile.completedWeeklyContractIds,
    },
  };
}

export function buildCaptainShowcaseCard(profile: ProfileWithRetention): CaptainShowcaseCard {
  return {
    bannerId: profile.equippedBanner,
    shipClass: profile.shipClass,
    sailDye: profile.equippedSailDye,
    lanternColor: profile.equippedLantern,
    wakeTrail: profile.equippedWake,
    glory: profile.glory,
    endlessBestWave: profile.endlessBestWave,
    endlessBestScore: profile.endlessBestScore,
    secretsCompleted: profile.completedSecrets.length,
    ngPlusClearedCount: profile.ngPlusClearedCount,
    hasOfficerPersonalFlag: (profile.completedLoyalty?.length ?? 0) > 0,
  };
}
