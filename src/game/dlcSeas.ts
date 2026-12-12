import type { ActId, BiomePalette } from './campaign';
import type { DlcBestiaryId } from './shipClasses';
import { DLC_MAP_LAYOUTS } from '../scene/worldScaleConfig';

export type DlcSeaId = 'dlc1' | 'dlc2' | 'dlc3';
export type SeaCampaignId = 'base1' | 'base2' | 'base3' | DlcSeaId;

export type DlcToolId = 'anchorHook' | 'icebreakerProw' | 'wingSail';

export const DLC_SEA_IDS: DlcSeaId[] = ['dlc1', 'dlc2', 'dlc3'];
export const DLC_TOOL_IDS: DlcToolId[] = ['anchorHook', 'icebreakerProw', 'wingSail'];

export interface DlcToolSpec {
  id: DlcToolId;
  unlockedBySea: DlcSeaId;
  costGlory: number;
  ramMultBonus: number;
  obstacleDamageReduction: number;
  harpoonRangeBonus: number;
  dashCooldownSec: number;
  retroSecretIds: RetroSecretId[];
}

export type RetroSecretId =
  | 'retroMangroveCoffer'
  | 'retroCalderaAnchor'
  | 'retroGlacierBreach'
  | 'retroBasaltSpur'
  | 'retroSkyRift'
  | 'retroEmberDraft';

export const RETRO_SECRET_IDS: RetroSecretId[] = [
  'retroMangroveCoffer',
  'retroCalderaAnchor',
  'retroGlacierBreach',
  'retroBasaltSpur',
  'retroSkyRift',
  'retroEmberDraft',
];

export interface RetroSecretSpec {
  id: RetroSecretId;
  actId: ActId;
  requiredTool: DlcToolId;
  rewardDoubloons: number;
  rewardGlory: number;
  x: number;
  z: number;
}

export const RETRO_SECRET_SPECS: Record<RetroSecretId, RetroSecretSpec> = {
  retroMangroveCoffer: {
    id: 'retroMangroveCoffer',
    actId: 1,
    requiredTool: 'anchorHook',
    rewardDoubloons: 140,
    rewardGlory: 45,
    x: 68,
    z: -42,
  },
  retroCalderaAnchor: {
    id: 'retroCalderaAnchor',
    actId: 2,
    requiredTool: 'anchorHook',
    rewardDoubloons: 160,
    rewardGlory: 50,
    x: -54,
    z: 38,
  },
  retroGlacierBreach: {
    id: 'retroGlacierBreach',
    actId: 3,
    requiredTool: 'icebreakerProw',
    rewardDoubloons: 180,
    rewardGlory: 55,
    x: 56,
    z: 48,
  },
  retroBasaltSpur: {
    id: 'retroBasaltSpur',
    actId: 1,
    requiredTool: 'icebreakerProw',
    rewardDoubloons: 150,
    rewardGlory: 45,
    x: -64,
    z: 44,
  },
  retroSkyRift: {
    id: 'retroSkyRift',
    actId: 3,
    requiredTool: 'wingSail',
    rewardDoubloons: 200,
    rewardGlory: 60,
    x: -44,
    z: -18,
  },
  retroEmberDraft: {
    id: 'retroEmberDraft',
    actId: 2,
    requiredTool: 'wingSail',
    rewardDoubloons: 170,
    rewardGlory: 50,
    x: 34,
    z: -62,
  },
};

export const DLC_TOOL_SPECS: Record<DlcToolId, DlcToolSpec> = {
  anchorHook: {
    id: 'anchorHook',
    unlockedBySea: 'dlc1',
    costGlory: 0,
    ramMultBonus: 1.0,
    obstacleDamageReduction: 0.1,
    harpoonRangeBonus: 18,
    dashCooldownSec: 0,
    retroSecretIds: ['retroMangroveCoffer', 'retroCalderaAnchor'],
  },
  icebreakerProw: {
    id: 'icebreakerProw',
    unlockedBySea: 'dlc2',
    costGlory: 0,
    ramMultBonus: 1.4,
    obstacleDamageReduction: 0.45,
    harpoonRangeBonus: 0,
    dashCooldownSec: 0,
    retroSecretIds: ['retroGlacierBreach', 'retroBasaltSpur'],
  },
  wingSail: {
    id: 'wingSail',
    unlockedBySea: 'dlc3',
    costGlory: 0,
    ramMultBonus: 1.0,
    obstacleDamageReduction: 0.15,
    harpoonRangeBonus: 0,
    dashCooldownSec: 6.5,
    retroSecretIds: ['retroSkyRift', 'retroEmberDraft'],
  },
};

export type DlcSecretId =
  | 'dlc1Deserters'
  | 'dlc1SunkenGalleon'
  | 'dlc1TideBrazier'
  | 'dlc2FrozenSchooner'
  | 'dlc2WhiteWhale'
  | 'dlc2HeatBeacons'
  | 'dlc3SaltCrypts'
  | 'dlc3SaltRain'
  | 'dlc3LivingWell';

export const DLC_SECRET_IDS: DlcSecretId[] = [
  'dlc1Deserters',
  'dlc1SunkenGalleon',
  'dlc1TideBrazier',
  'dlc2FrozenSchooner',
  'dlc2WhiteWhale',
  'dlc2HeatBeacons',
  'dlc3SaltCrypts',
  'dlc3SaltRain',
  'dlc3LivingWell',
];

export interface DlcSecretSpec {
  id: DlcSecretId;
  seaId: DlcSeaId;
  rewardGlory: number;
  rewardDoubloons: number;
  x: number;
  z: number;
}

export const DLC_SECRET_SPECS: Record<DlcSecretId, DlcSecretSpec> = {
  dlc1Deserters: { id: 'dlc1Deserters', seaId: 'dlc1', rewardGlory: 45, rewardDoubloons: 120, x: -58, z: -26 },
  dlc1SunkenGalleon: { id: 'dlc1SunkenGalleon', seaId: 'dlc1', rewardGlory: 45, rewardDoubloons: 150, x: 52, z: -48 },
  dlc1TideBrazier: { id: 'dlc1TideBrazier', seaId: 'dlc1', rewardGlory: 45, rewardDoubloons: 110, x: 14, z: 62 },
  dlc2FrozenSchooner: { id: 'dlc2FrozenSchooner', seaId: 'dlc2', rewardGlory: 45, rewardDoubloons: 140, x: -64, z: 32 },
  dlc2WhiteWhale: { id: 'dlc2WhiteWhale', seaId: 'dlc2', rewardGlory: 45, rewardDoubloons: 130, x: 46, z: 54 },
  dlc2HeatBeacons: { id: 'dlc2HeatBeacons', seaId: 'dlc2', rewardGlory: 45, rewardDoubloons: 120, x: 58, z: -38 },
  dlc3SaltCrypts: { id: 'dlc3SaltCrypts', seaId: 'dlc3', rewardGlory: 45, rewardDoubloons: 160, x: -60, z: -44 },
  dlc3SaltRain: { id: 'dlc3SaltRain', seaId: 'dlc3', rewardGlory: 45, rewardDoubloons: 140, x: 54, z: -22 },
  dlc3LivingWell: { id: 'dlc3LivingWell', seaId: 'dlc3', rewardGlory: 55, rewardDoubloons: 180, x: -12, z: 68 },
};

export interface DlcSeaSpec {
  id: DlcSeaId;
  grantedTool: DlcToolId;
  bossArchetype: Extract<DlcBestiaryId, 'leviathanShoals' | 'chilledThrone' | 'maelstromHeart'>;
  wave1Enemies: Exclude<DlcBestiaryId, 'leviathanShoals' | 'chilledThrone' | 'maelstromHeart'>[];
  bossEscort: Exclude<DlcBestiaryId, 'leviathanShoals' | 'chilledThrone' | 'maelstromHeart'>[];
  waveHeight: number;
  windSpeed: number;
  windAngle: number;
  windIndependent: boolean;
  enemyHpMult: number;
  bossHp: number;
  rewardDoubloons: number;
  rewardGlory: number;
  rewardBannerId: 'emeraldCrown' | 'auroraThrone' | 'saltReborn';
  rewardLogId: 'logDlc1' | 'logDlc2' | 'logDlc3' | 'logFinaleVii';
  headlands: Array<{ x: number; z: number; lighthouse: boolean }>;
  whirlpools: Array<[number, number]>;
  barrels: Array<[number, number]>;
  palette: BiomePalette;
}

export const DLC_SEA_SPECS: Record<DlcSeaId, DlcSeaSpec> = {
  dlc1: {
    id: 'dlc1',
    grantedTool: 'anchorHook',
    bossArchetype: 'leviathanShoals',
    wave1Enemies: [
      'mangroveFireship',
      'mangroveFireship',
      'swampBarge',
      'templeCultist',
      'harpoonVine',
      'drownedBoarder',
    ],
    bossEscort: ['shoalHunter', 'shoalHunter'],
    waveHeight: 0.92,
    windSpeed: 12.2,
    windAngle: 0.45,
    windIndependent: false,
    enemyHpMult: 1.32,
    bossHp: 380,
    rewardDoubloons: 420,
    rewardGlory: 140,
    rewardBannerId: 'emeraldCrown',
    rewardLogId: 'logDlc1',
    headlands: DLC_MAP_LAYOUTS.dlc1.headlands,
    whirlpools: DLC_MAP_LAYOUTS.dlc1.whirlpools,
    barrels: DLC_MAP_LAYOUTS.dlc1.barrels,
    palette: {
      bgColor: 0x0b2521,
      fogColor: 0x16423a,
      fogDensity: 0.0024,
      seaTint: 0x4db89b,
      zenith: [0.03, 0.11, 0.09],
      midSky: [0.08, 0.25, 0.20],
      horizon: [0.22, 0.46, 0.34],
      sunColor: [0.78, 0.92, 0.56],
      mistColor: [0.12, 0.34, 0.27],
      farRidgeColor: 0x183d33,
      nearRidgeColor: 0x0f2b24,
      cloudColor: 0x265445,
      mistRingColor: 0x1e4d3f,
      hemiSky: 0x8de0bf,
      hemiGround: 0x183d32,
      sunLightColor: 0xdcf7b2,
    },
  },
  dlc2: {
    id: 'dlc2',
    grantedTool: 'icebreakerProw',
    bossArchetype: 'chilledThrone',
    wave1Enemies: [
      'iceRammer',
      'frostWand',
      'icebergMortar',
      'subIceStalker',
      'auroraProphet',
    ],
    bossEscort: ['iceRammer', 'auroraProphet'],
    waveHeight: 1.42,
    windSpeed: 15.8,
    windAngle: -0.7,
    windIndependent: false,
    enemyHpMult: 1.52,
    bossHp: 460,
    rewardDoubloons: 520,
    rewardGlory: 165,
    rewardBannerId: 'auroraThrone',
    rewardLogId: 'logDlc2',
    headlands: DLC_MAP_LAYOUTS.dlc2.headlands,
    whirlpools: DLC_MAP_LAYOUTS.dlc2.whirlpools,
    barrels: DLC_MAP_LAYOUTS.dlc2.barrels,
    palette: {
      bgColor: 0x081326,
      fogColor: 0x112545,
      fogDensity: 0.0022,
      seaTint: 0x8ad4ff,
      zenith: [0.02, 0.05, 0.14],
      midSky: [0.07, 0.20, 0.32],
      horizon: [0.16, 0.56, 0.58],
      sunColor: [0.58, 0.96, 0.88],
      mistColor: [0.11, 0.30, 0.44],
      farRidgeColor: 0x1b3b5e,
      nearRidgeColor: 0x10243d,
      cloudColor: 0x265475,
      mistRingColor: 0x1e4c6b,
      hemiSky: 0x9ceeff,
      hemiGround: 0x173252,
      sunLightColor: 0x9cf7e4,
    },
  },
  dlc3: {
    id: 'dlc3',
    grantedTool: 'wingSail',
    bossArchetype: 'maelstromHeart',
    wave1Enemies: [
      'saltDriveShip',
      'saltDriveShip',
      'saltCrust',
      'saltMirage',
      'saltMelter',
      'saltWhirlwind',
    ],
    bossEscort: ['saltDriveShip', 'saltMelter'],
    waveHeight: 0.65,
    windSpeed: 18.0,
    windAngle: 1.15,
    windIndependent: true,
    enemyHpMult: 1.72,
    bossHp: 560,
    rewardDoubloons: 680,
    rewardGlory: 220,
    rewardBannerId: 'saltReborn',
    rewardLogId: 'logFinaleVii',
    headlands: DLC_MAP_LAYOUTS.dlc3.headlands,
    whirlpools: DLC_MAP_LAYOUTS.dlc3.whirlpools,
    barrels: DLC_MAP_LAYOUTS.dlc3.barrels,
    palette: {
      bgColor: 0x2b2824,
      fogColor: 0x5c584f,
      fogDensity: 0.0020,
      seaTint: 0xe6e1d5,
      zenith: [0.16, 0.16, 0.19],
      midSky: [0.35, 0.34, 0.32],
      horizon: [0.76, 0.72, 0.66],
      sunColor: [1.0, 0.94, 0.80],
      mistColor: [0.55, 0.53, 0.48],
      farRidgeColor: 0x6b675e,
      nearRidgeColor: 0x45423b,
      cloudColor: 0x858075,
      mistRingColor: 0x706c62,
      hemiSky: 0xf5efe2,
      hemiGround: 0x59554c,
      sunLightColor: 0xfff2d6,
    },
  },
};

// NG+ "Legend of the Captain" (Appendix D)
export const NG_PLUS_ACT_ORDER: ActId[] = [2, 1, 3];

export type NgPlusAffixId = 'scarlet' | 'salted' | 'resonant' | 'royal';

export const NG_PLUS_AFFIX_IDS: NgPlusAffixId[] = ['scarlet', 'salted', 'resonant', 'royal'];

export interface NgPlusAffixSpec {
  id: NgPlusAffixId;
  damageMult: number;
  regenPerSec: number;
  dropMinesOnDeath: boolean;
  escortCount: number;
  visualTintHex: number;
}

export const NG_PLUS_AFFIX_SPECS: Record<NgPlusAffixId, NgPlusAffixSpec> = {
  scarlet: {
    id: 'scarlet',
    damageMult: 1.3,
    regenPerSec: 0,
    dropMinesOnDeath: false,
    escortCount: 0,
    visualTintHex: 0xd9383a,
  },
  salted: {
    id: 'salted',
    damageMult: 1.0,
    regenPerSec: 3.2,
    dropMinesOnDeath: false,
    escortCount: 0,
    visualTintHex: 0xe8edea,
  },
  resonant: {
    id: 'resonant',
    damageMult: 1.08,
    regenPerSec: 0,
    dropMinesOnDeath: true,
    escortCount: 0,
    visualTintHex: 0x161b26,
  },
  royal: {
    id: 'royal',
    damageMult: 1.15,
    regenPerSec: 0,
    dropMinesOnDeath: false,
    escortCount: 2,
    visualTintHex: 0xffd257,
  },
};

export function pickNgPlusAffix(waveNum: number, enemyIdx: number, ngPlusActive: boolean): NgPlusAffixId | null {
  if (!ngPlusActive) return null;
  if (enemyIdx === 0 && waveNum >= 1) {
    return NG_PLUS_AFFIX_IDS[(waveNum + enemyIdx) % NG_PLUS_AFFIX_IDS.length];
  }
  if (enemyIdx % 2 === 1) {
    return NG_PLUS_AFFIX_IDS[(waveNum * 2 + enemyIdx) % NG_PLUS_AFFIX_IDS.length];
  }
  return null;
}

export interface TideState {
  phase: 'high' | 'ebbing' | 'low' | 'rising';
  level: number; // -1.25 (low tide) to +1.0 (high tide)
  lowTideOpen: boolean;
}

export function computeTideState(elapsedSec: number): TideState {
  // 150s (2.5 min) full cycle per Appendix H.2
  const cycleSec = 150;
  const t = ((elapsedSec % cycleSec) + cycleSec) % cycleSec;
  const norm = t / cycleSec;
  const level = Math.cos(norm * Math.PI * 2) * 1.1 - 0.1;
  const lowTideOpen = level <= -0.35;
  const phase: TideState['phase'] =
    norm < 0.25 ? 'high' : norm < 0.5 ? 'ebbing' : norm < 0.75 ? 'low' : 'rising';
  return {
    phase,
    level: Number(level.toFixed(2)),
    lowTideOpen,
  };
}

export function stepFrostFreeze(
  currentFrostSec: number,
  dt: number,
  surgeTriggeredThisTick: boolean,
): { frostSec: number; frozen: boolean; brokeFree: boolean } {
  if (currentFrostSec <= 0) {
    return { frostSec: 0, frozen: false, brokeFree: false };
  }
  if (surgeTriggeredThisTick) {
    return { frostSec: 0, frozen: false, brokeFree: true };
  }
  const next = Math.max(0, currentFrostSec - dt);
  return {
    frostSec: Number(next.toFixed(3)),
    frozen: next > 0,
    brokeFree: next === 0,
  };
}
