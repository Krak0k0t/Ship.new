import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import type { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import type { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import {
  acquireThreeRenderer,
  releaseThreeRenderer,
  restorePooledRendererAfterContextLost,
  type PooledThreeRenderer,
} from './threeRendererPool';
import { disposeObject3D, markSharedAsset } from './threeDispose';
import { NavalAudioEngine, type MusicCondition } from '../audio/navalAudio';
import type { MusicCarouselState } from '../game/musicCatalog';
import {
  ACT_SPECS,
  WEATHER_CYCLE,
  WEATHER_SPECS,
  computePlayerStats,
  getCrewMoraleReloadMult,
  getTotalUpgradeLevel,
  pickWaveArchetypes,
  type ActId,
  type EnemyArchetype,
  type OfficerId,
  type PlayModeId,
  type PlayerComputedStats,
  type ShipUpgrades,
  type WeatherId,
} from '../game/campaign';
import {
  DEFAULT_SEA_PARAMS,
  DIFFICULTY_SPECS,
  MINE_COOLDOWN_SEC,
  computeBroadsideAlignmentInto,
  computeBroadsideShot,
  computeCompassBearingDeg,
  computePlungingRamBonus,
  computeRakingShotMultiplier,
  computeRockfallSplash,
  computeWaveCrestScore,
  computeWindEfficiency,
  createInitialShipState,
  normalizeAngle,
  sampleRogueWaveOffset,
  sampleWaveHeight,
  stepSailLevel,
  stepShipStateInPlace,
  stepWhirlpoolSlingshot,
  triggerWaveSurge,
  resolveShipPairCollisionInto,
  resolveStaticObstacleCollisionInto,
  computeAmmoEffect,
  canBoardEnemy,
  computeWhirlpoolPullInto,
  computeExplosionFalloff,
  type AmmoType,
  type BroadsideAlignmentResult,
  type DifficultyLevel,
  type PointOfSail,
  type RogueWaveState,
  type SailLevel,
  type SeaParams,
  type ShipCollisionResult,
  type ShipState,
  type StaticObstacleCollision,
  type WhirlpoolPull,
} from '../game/sailingPhysics';
import {
  advanceWaveBounty,
  computeEndlessMutatorModifiers,
  computeRelicModifiers,
  isInsideWindGust,
  pickEndlessMutators,
  pickRandomUnownedRelic,
  pickRouteChoices,
  pickWaveBounty,
  resolveBoardingSpoils,
  spawnWindGust,
  type BoardingSpoilChoice,
  type CaptainLogId,
  type EndlessMutatorId,
  type RunRelicId,
  type SeaRouteId,
  type WaveBountyId,
  type WaveBountyState,
  type WindGustZone,
} from '../game/voyageSystems';
import {
  createDefaultRunMerchantBuffs,
  purchaseMerchantOffer,
  resolveWreckageChoice,
  type MerchantOfferId,
  type RunMerchantBuffs,
  type WreckageChoice,
} from '../game/encounters';
import {
  HARPOON_CHEST_TARGET_ID,
  SECRET_QUEST_SPECS,
  canHarpoonReefChest,
  checkShoalBrazierVisit,
  didChainShotStrikeStormBuoy,
  didStormWakeShatterRift,
  getBeamBellPosition,
  getFogHulkPosition,
  getLighthouseRelicPosition,
  getReefChestPosition,
  getShadowStraitBuoys,
  getStormBuoyPosition,
  getStormRiftPosition,
  isBeamIlluminatingPoint,
  isBeamSweepingBell,
  isNearLighthouseRelic,
  isSurgeOverMaelstrom,
  stepFogHulkHold,
  stepShadowStraitPass,
  type SecretQuestId,
} from '../game/secrets';
import {
  getActStoryDirectiveKey,
  getBattleStoryDirectiveKey,
  pickOfficerBark,
  type OfficerBarkEvent,
} from '../game/lore';
import {
  computeContractModifiers,
  type BlackContractId,
  type ShipCrestId,
} from '../game/contracts';
import {
  BESTIARY_IDS,
  DLC_BESTIARY_IDS,
  type BestiaryId,
  type CaptainPerkId,
  type DlcBestiaryId,
  type FigureheadId,
  type HullModuleId,
  type ShipClassId,
} from '../game/shipClasses';
import {
  DLC_SEA_SPECS,
  DLC_SECRET_IDS,
  DLC_SECRET_SPECS,
  DLC_TOOL_SPECS,
  NG_PLUS_AFFIX_SPECS,
  RETRO_SECRET_IDS,
  RETRO_SECRET_SPECS,
  computeTideState,
  pickNgPlusAffix,
  stepFrostFreeze,
  type DlcSeaId,
  type DlcSecretId,
  type DlcToolId,
  type NgPlusAffixId,
  type RetroSecretId,
  type SeaCampaignId,
  type TideState,
} from '../game/dlcSeas';
import {
  WAKE_TRAIL_SPECS,
  computeActiveSynergies,
  computeGeneratedContractMods,
  getPortDayKey,
  rollCalmRitualCatch,
  type BannerId,
  type CalmCatchEntry,
  type GeneratedContract,
  type LanternColorId,
  type OfficerSynergyId,
  type SailDyeId,
  type TavernOfficerId,
  type WakeTrailId,
} from '../game/retentionSystems';
import {
  DEFAULT_KEY_BINDINGS,
  GRAPHICS_PRESETS,
  computeEffectivePixelRatio,
  computeSeaMeshAnchorInto,
  matchActionCode,
  shouldCaptureGameplayKey,
  shouldRunDynamicResolution,
  shouldUseComposer,
  type GraphicsQuality,
  type KeyBindings,
} from '../game/settings';
import {
  DOUBLE_BROADSIDE_PUNISH_RANGE,
  DOUBLE_BROADSIDE_SPEED_MULT,
  HARPOON_DURATION_SEC,
  HARPOON_REEL_DAMAGE,
  SMOKE_RELOAD_SPEED_MULT,
  STORM_WAKE_MAX_RAGE,
  activateDoubleBroadsideAbility,
  activateSmokeAbility,
  activateStormWakeAbility,
  computeHarpoonReelPull,
  computeHarpoonTetherForcesInto,
  computeRecoilPunishSteeringInto,
  consumeNextBroadsideSpreadPenalty,
  createInitialAbilityState,
  findHarpoonTarget,
  gainStormRage,
  stepAbilityStateInPlace,
  type AbilityState,
  type RecoilPunishSteering,
  type TetherForces,
} from '../game/abilities';
import {
  computeOffscreenEdgeMarker,
  dispatchCoinFly,
  findByNumericIndex,
  stepComboStreak,
  swapPopAt,
  type OffscreenTargetIndicator,
} from '../game/uiEffects';
import { getExtraT } from '../i18n/extraTranslations';
import { getRetentionTranslations } from '../i18n/retentionTranslations';
import { TRANSLATIONS, type LanguageCode } from '../i18n/translations';
import {
  ARENA_PLAYABLE_RADIUS,
  BOSS_ENGAGE_RANGE,
  ENEMY_CLAMP_RADIUS,
  ENEMY_ENGAGE_RANGE,
  OCEAN_MESH_SIZE,
  RADAR_MAP_RANGE,
  ROGUE_WAVE_DESPAWN_RADIUS,
  ROGUE_WAVE_SPAWN_DIST,
} from '../game/worldBounds';
import {
  NavalAssetManager,
  runEngineWarmupPipeline,
  type LoadingProgressState,
} from './assetLoader';
import {
  computeCameraShakeSampleInto,
  createCameraRecoilState,
  stepCameraRecoil,
  stepHitstopAndTraumaInto,
  triggerBroadsideCameraRecoil,
  triggerCameraImpulse,
  triggerTactileHitstop,
  type CameraShakeSample,
  type HitstopStepOut,
} from './cameraFeedback';
import {
  createEngravedOakTexture,
  createEngravedSeaTexture,
  createFoamSpriteTexture,
  setProceduralTextureAnisotropy,
  warmupShipPbrTextures,
  warmupWorldPbrTextures,
} from './engravingTextures';
import {
  createFlotsamPool,
  isCastawayHailing,
  selectLivingWorldFocus,
  spawnFlotsamDebris,
  stepFlotsamPool,
} from '../game/worldStorytelling';
import { createOceanMaterial, type OceanSurfaceController } from './oceanMaterial';
import {
  createHarpoonTetherRig,
  createLightningCoronaGeometry,
  createMortarBeaconShaderMaterial,
  createSculptedOrdnanceShellGeometry,
  createSculptedSmokeCloudGeometry,
  disposeHarpoonTetherRig,
  updateHarpoonTetherRig,
  type HarpoonTetherRig,
  type MortarBeacon3D,
} from './combatVfx3d';
import {
  SCRATCH_STORM_SAMPLE,
  SHIP_VIEW_CAMERA,
  computeTargetShipFov,
  createBlockadeHorizonState,
  createStormFrontState,
  sampleStormFrontEffect,
  stepBlockadeHorizonState,
  stepStormFrontState,
} from './worldScaleConfig';
import {
  createDistantHorizonSystem,
  createSpeedSpraySystem,
  createStormFrontVisualSystem,
  type DistantHorizonSystem,
  type SpeedSpraySystem,
  type StormFrontVisualSystem,
} from './horizonWorldVfx';
import {
  LIGHTNING_SILHOUETTE_FLASH_SEC,
  LIGHTNING_WARNING_SEC,
  activateAbyssalEyeEffect,
  computeLightningStrikeOutcome,
  computeWhirlpoolRimEjection,
  createAbyssalEyeState,
  createIdleKrakenTeaserState,
  evaluateTentacleSlamHit,
  isStormLightningEligible,
  pickStormLightningInterval,
  pickTallestMastTarget,
  pickVexmoreEscortTarget,
  startKrakenTeaserSequence,
  stepAbyssalEyeStateInto,
  stepKrakenTeaserState,
  type AbyssalEyeEffectState,
  type AbyssalEyeStepOut,
  type KrakenTeaserState,
  type MastStrikeCandidate,
} from '../game/signatureMoments';
import {
  buildAtmosphericVfx,
  buildCorsairShip,
  buildEngravedHeadland,
  buildFallingBoulderMesh,
  buildFloatingMineBuoy,
  buildFloatingProp,
  buildDolphinPod,
  buildKrakenBoss,
  buildKrakenTeaserTentacle,
  buildMerchantSkiff,
  buildRelicBuoy,
  buildSeaFortress,
  buildSeagullFlock,
  type DolphinPod,
  buildShadowStraitBuoy,
  buildStormConductorBuoy,
  buildStormEyeZone,
  buildStormRiftPillar,
  buildSunkenBellBuoy,
  buildSunkenHulk,
  buildSunkenReefChest,
  buildTwilightParallaxEnvironment,
  buildWaypointBeacon,
  buildWhirlpoolVortex,
  buildWreckageCluster,
  type AtmosphericVfxSystem,
  type BuiltFloatingMineBuoy,
  type BuiltFloatingProp,
  type BuiltKrakenBoss,
  type BuiltKrakenTeaserTentacle,
  type BuiltMerchantSkiff,
  type BuiltRelicBuoy,
  type BuiltSeaFortress,
  type BuiltSecretProp,
  type BuiltShip,
  type BuiltStormEyeZone,
  type BuiltWaypointBeacon,
  type BuiltWhirlpool,
  type BuiltWreckageCluster,
  type FloatingPropKind,
  type HeadlandBeacon,
  type ParallaxEnvironment,
  type SeagullFlock,
} from './shipBuilder';
import {
  buildSwimmerCharacter,
  type BuiltSwimmerCharacter,
} from './crewCharacterBuilder';

export interface HudSnapshot {
  speedKnots: number;
  windSpeedKnots: number;
  sailLevel: SailLevel;
  headingRad: number;
  windAngleRad: number;
  pointOfSail: PointOfSail;
  crestScore: number;
  crestReady: boolean;
  ammo: AmmoType;
  portCooldown: number;
  stbdCooldown: number;
  portTargetInArc: boolean;
  stbdTargetInArc: boolean;
  surgeCooldown: number;
  hullHp: number;
  hullMaxHp: number;
  sunkCount: number;
  targetShips: number;
  score: number;
  wave: number;
  act: ActId;
  playMode: PlayModeId;
  weather: WeatherId;
  activeOfficers: OfficerId[];
  activeContracts: BlackContractId[];
  bossKey: 'bossAct1' | 'bossAct2' | 'bossAct3';
  runDoubloonsBonus: number;
  boardedCount: number;
  canBoard: boolean;
  bossHp: number | null;
  bossMaxHp: number | null;
  bossEnraged: boolean;
  callout: string;
  calloutSpeaker: OfficerId | null;
  harpoonCooldown: number;
  harpoonActive: boolean;
  smokeCooldown: number;
  smokeActive: boolean;
  stormRage: number;
  stormWakeActive: boolean;
  stormWakeTimer: number;
  comboStreak: number;
  comboTimer: number;
  reloadMaxTime: number;
  offscreenTarget: OffscreenTargetIndicator | null;
  morale: number;
  mineCooldown: number;
  shipClass: ShipClassId;
  equippedFigurehead: FigureheadId;
  equippedHullModule: HullModuleId;
  milesSailed: number;
  shotsFired: number;
  shotsHit: number;
  monstersSunk: number;
  bestiaryKillsInRun: Partial<Record<BestiaryId, number>>;
  nearbyInteract: 'wreckage' | 'merchant' | null;
  activeEncounterModal: 'wreckage' | 'merchant' | 'route' | 'mutator' | 'boarding' | null;
  merchantBuffs: RunMerchantBuffs;
  fleetCharmBought: boolean;
  rogueWaveActive: boolean;
  waypointDistMeters: number | null;
  surgeonActive: boolean;
  equippedCrest: ShipCrestId;
  activeRelics: RunRelicId[];
  activeMutators: EndlessMutatorId[];
  routeChoices: SeaRouteId[];
  mutatorChoices: EndlessMutatorId[];
  convoyHp: number | null;
  convoyMaxHp: number | null;
  treasureDistMeters: number | null;
  treasureBearingDeg: number | null;
  windGustActive: boolean;
  vortexBoostActive: boolean;
  waveBounty: WaveBountyState | null;
  activeSeaId: SeaCampaignId;
  ngPlusActive: boolean;
  generatedContract: GeneratedContract | null;
  contractProgress: number;
  contractTarget: number;
  contractTimedRemainingSec: number | null;
  tideState: TideState | null;
  frostFreezeSec: number;
  wingSailCooldown: number;
  activeTavernOfficers: TavernOfficerId[];
  activeSynergies: OfficerSynergyId[];
  canCalmRitual: boolean;
  calmRitualResult: CalmCatchEntry | null;
  vexmoreAllyCooldown: number | null;
  bossPhase: 1 | 2 | 3;
  doubleBroadsideCooldown: number;
  doubleBroadsideRecoilTimer: number;
  doubleBroadsideSpreadPenalty: boolean;
  hasSuspendedBattle: boolean;
}

function offscreenTargetsEqual(
  a: OffscreenTargetIndicator | null,
  b: OffscreenTargetIndicator | null,
): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.xPct === b.xPct &&
    a.yPct === b.yPct &&
    a.angleDeg === b.angleDeg &&
    a.distMeters === b.distMeters &&
    a.isBoss === b.isBoss
  );
}

function tideStatesEqual(a: TideState | null, b: TideState | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return a.phase === b.phase && a.level === b.level && a.lowTideOpen === b.lowTideOpen;
}

function waveBountiesEqual(a: WaveBountyState | null, b: WaveBountyState | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.id === b.id &&
    a.progress === b.progress &&
    a.target === b.target &&
    a.completed === b.completed &&
    a.doubloonsReward === b.doubloonsReward &&
    a.moraleReward === b.moraleReward
  );
}

function areHudSnapshotsEqual(a: HudSnapshot, b: HudSnapshot): boolean {
  return (
    a.speedKnots === b.speedKnots &&
    a.windSpeedKnots === b.windSpeedKnots &&
    a.sailLevel === b.sailLevel &&
    a.headingRad === b.headingRad &&
    a.windAngleRad === b.windAngleRad &&
    a.pointOfSail === b.pointOfSail &&
    a.crestScore === b.crestScore &&
    a.crestReady === b.crestReady &&
    a.ammo === b.ammo &&
    a.portCooldown === b.portCooldown &&
    a.stbdCooldown === b.stbdCooldown &&
    a.portTargetInArc === b.portTargetInArc &&
    a.stbdTargetInArc === b.stbdTargetInArc &&
    a.surgeCooldown === b.surgeCooldown &&
    a.hullHp === b.hullHp &&
    a.hullMaxHp === b.hullMaxHp &&
    a.sunkCount === b.sunkCount &&
    a.targetShips === b.targetShips &&
    a.score === b.score &&
    a.wave === b.wave &&
    a.act === b.act &&
    a.playMode === b.playMode &&
    a.weather === b.weather &&
    a.activeOfficers === b.activeOfficers &&
    a.activeContracts === b.activeContracts &&
    a.bossKey === b.bossKey &&
    a.runDoubloonsBonus === b.runDoubloonsBonus &&
    a.boardedCount === b.boardedCount &&
    a.canBoard === b.canBoard &&
    a.bossHp === b.bossHp &&
    a.bossMaxHp === b.bossMaxHp &&
    a.bossEnraged === b.bossEnraged &&
    a.callout === b.callout &&
    a.calloutSpeaker === b.calloutSpeaker &&
    a.harpoonCooldown === b.harpoonCooldown &&
    a.harpoonActive === b.harpoonActive &&
    a.smokeCooldown === b.smokeCooldown &&
    a.smokeActive === b.smokeActive &&
    a.stormRage === b.stormRage &&
    a.stormWakeActive === b.stormWakeActive &&
    a.stormWakeTimer === b.stormWakeTimer &&
    a.comboStreak === b.comboStreak &&
    a.comboTimer === b.comboTimer &&
    a.reloadMaxTime === b.reloadMaxTime &&
    a.morale === b.morale &&
    a.mineCooldown === b.mineCooldown &&
    a.shipClass === b.shipClass &&
    a.equippedFigurehead === b.equippedFigurehead &&
    a.equippedHullModule === b.equippedHullModule &&
    a.milesSailed === b.milesSailed &&
    a.shotsFired === b.shotsFired &&
    a.shotsHit === b.shotsHit &&
    a.monstersSunk === b.monstersSunk &&
    a.bestiaryKillsInRun === b.bestiaryKillsInRun &&
    a.nearbyInteract === b.nearbyInteract &&
    a.activeEncounterModal === b.activeEncounterModal &&
    a.merchantBuffs === b.merchantBuffs &&
    a.fleetCharmBought === b.fleetCharmBought &&
    a.rogueWaveActive === b.rogueWaveActive &&
    a.waypointDistMeters === b.waypointDistMeters &&
    a.surgeonActive === b.surgeonActive &&
    a.equippedCrest === b.equippedCrest &&
    a.activeRelics === b.activeRelics &&
    a.activeMutators === b.activeMutators &&
    a.routeChoices === b.routeChoices &&
    a.mutatorChoices === b.mutatorChoices &&
    a.convoyHp === b.convoyHp &&
    a.convoyMaxHp === b.convoyMaxHp &&
    a.treasureDistMeters === b.treasureDistMeters &&
    a.treasureBearingDeg === b.treasureBearingDeg &&
    a.windGustActive === b.windGustActive &&
    a.vortexBoostActive === b.vortexBoostActive &&
    a.activeSeaId === b.activeSeaId &&
    a.ngPlusActive === b.ngPlusActive &&
    a.generatedContract === b.generatedContract &&
    a.contractProgress === b.contractProgress &&
    a.contractTarget === b.contractTarget &&
    a.contractTimedRemainingSec === b.contractTimedRemainingSec &&
    a.frostFreezeSec === b.frostFreezeSec &&
    a.wingSailCooldown === b.wingSailCooldown &&
    a.activeTavernOfficers === b.activeTavernOfficers &&
    a.activeSynergies === b.activeSynergies &&
    a.canCalmRitual === b.canCalmRitual &&
    a.calmRitualResult === b.calmRitualResult &&
    a.vexmoreAllyCooldown === b.vexmoreAllyCooldown &&
    a.bossPhase === b.bossPhase &&
    a.doubleBroadsideCooldown === b.doubleBroadsideCooldown &&
    a.doubleBroadsideRecoilTimer === b.doubleBroadsideRecoilTimer &&
    a.doubleBroadsideSpreadPenalty === b.doubleBroadsideSpreadPenalty &&
    a.hasSuspendedBattle === b.hasSuspendedBattle &&
    offscreenTargetsEqual(a.offscreenTarget, b.offscreenTarget) &&
    tideStatesEqual(a.tideState, b.tideState) &&
    waveBountiesEqual(a.waveBounty, b.waveBounty)
  );
}

export type SceneMode = 'title' | 'playing' | 'paused' | 'victory' | 'defeat';

export type SeaEventKind = 'salvage' | 'ambush' | 'tidalBoon';

export interface ActCompletePayload {
  act: ActId;
  score: number;
  sunkCount: number;
  boardedCount: number;
  bonusGoldCollected: number;
  bossesDefeatedInRun: number;
  bestComboInRun: number;
  milesSailed: number;
  shotsFired: number;
  shotsHit: number;
  morale: number;
  bestiaryKillsInRun: Partial<Record<BestiaryId, number>>;
  ngPlusActive: boolean;
  ngPlusPendingVexmoreChoice: boolean;
  generatedContractVictory: GeneratedContract | null;
}

export interface EndlessCompletePayload {
  waveReached: number;
  score: number;
  sunkCount: number;
  boardedCount: number;
  bonusGoldCollected: number;
  bossesDefeatedInRun: number;
  bestComboInRun: number;
  milesSailed: number;
  shotsFired: number;
  shotsHit: number;
  morale: number;
  bestiaryKillsInRun: Partial<Record<BestiaryId, number>>;
}

export interface DefeatSummaryPayload {
  sunkCount: number;
  boardedCount: number;
  milesSailed: number;
  bestComboInRun: number;
  shotsFired: number;
  shotsHit: number;
  morale: number;
  bestiaryKillsInRun: Partial<Record<BestiaryId, number>>;
}

function mapDlcBestiaryToArchetype(id: DlcBestiaryId): EnemyArchetype {
  switch (id) {
    case 'mangroveFireship':
    case 'iceRammer':
      return 'fireship';
    case 'icebergMortar':
    case 'templeCultist':
      return 'mortar';
    case 'swampBarge':
    case 'auroraProphet':
    case 'saltCrust':
      return 'healer';
    case 'subIceStalker':
    case 'saltMirage':
    case 'saltWhirlwind':
      return 'wraith';
    case 'leviathanShoals':
    case 'chilledThrone':
    case 'maelstromHeart':
      return 'boss';
    default:
      return 'brig';
  }
}

interface EnemyShip {
  id: number;
  archetype: EnemyArchetype;
  dlcKind?: DlcBestiaryId;
  ngPlusAffix?: NgPlusAffixId | null;
  bossPhase3?: boolean;
  isContractTarget?: boolean;
  isShadowFlagship?: boolean;
  isBoss: boolean;
  bossEnraged: boolean;
  shieldBroken: boolean;
  scale: number;
  built: BuiltShip;
  fort?: BuiltSeaFortress;
  kraken?: BuiltKrakenBoss;
  x: number;
  z: number;
  heading: number;
  speed: number;
  currentSpeed: number;
  orbitRadius: number;
  orbitAngle: number;
  hp: number;
  maxHp: number;
  fireTimer: number;
  telegraphTimer: number;
  specialTimer: number;
  playerCollisionCooldown: number;
  sailDebuffTimer: number;
  crewDebuffTimer: number;
  armorRendTimer: number;
  whirlpoolDamageCd: number;
  alive: boolean;
  hitFlash: number;
  squashY: number;
  squashVel: number;
  pitch: number;
  roll: number;
  burnTimer: number;
  burnDps: number;
  burnTickAccum: number;
  lightningBurnTimer: number;
  lightningCharred: boolean;
  fireSpawnTimer: number;
  wakeTimer: number;
  surfaceY: number;
  isBountyCaptain?: boolean;
  isBountyBeacon?: boolean;
}

interface WreckageSite {
  id: number;
  x: number;
  z: number;
  built: BuiltWreckageCluster;
  active: boolean;
}

interface MerchantSite {
  id: number;
  x: number;
  z: number;
  heading: number;
  speed: number;
  built: BuiltMerchantSkiff;
  active: boolean;
  life: number;
}

interface FloatingMineHazard {
  id: number;
  x: number;
  z: number;
  built: BuiltFloatingMineBuoy;
  alive: boolean;
  life: number;
}

interface FallingBoulder {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  splashed: boolean;
}

interface SeaMine {
  x: number;
  z: number;
  armTimer: number;
  life: number;
  mesh: THREE.Group;
  emberMat: THREE.MeshBasicMaterial;
}

interface MortarTargetZone {
  x: number;
  z: number;
  radius: number;
  timer: number;
  maxTimer: number;
  damage: number;
  beacon3D: MortarBeacon3D | null;
}

interface FloatingProp {
  id: number;
  kind: FloatingPropKind;
  x: number;
  z: number;
  built: BuiltFloatingProp;
  alive: boolean;
}

interface WhirlpoolZone {
  x: number;
  z: number;
  built: BuiltWhirlpool;
  coreDamageCd: number;
}

interface Projectile {
  slot: number;
  scale: number;
  colorHex: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  gravity: number;
  damage: number;
  crestBoosted: boolean;
  fromEnemy: boolean;
  ammo: AmmoType;
  life: number;
  trailX: Float32Array;
  trailY: Float32Array;
  trailZ: Float32Array;
  trailHead: number;
  trailCount: number;
  appliesFrost: boolean;
}

interface InstBurstParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  r: number;
  g: number;
  b: number;
}

interface InstSplinterParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  rvx: number;
  rvy: number;
  rvz: number;
  life: number;
  maxLife: number;
}

interface FoamPointParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  startSize: number;
  endSize: number;
  baseAlpha: number;
  r: number;
  g: number;
  b: number;
  gravity: number;
  onWater: boolean;
}

interface FloatingText {
  x: number;
  y: number;
  z: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

interface FlashRing {
  x: number;
  y: number;
  z: number;
  color: string;
  life: number;
  maxLife: number;
  maxRadius: number;
}

interface WakeNode {
  x: number;
  y: number;
  z: number;
  life: number;
  maxLife: number;
  size: number;
  storm?: boolean;
}

interface SmokePuff3D {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  vx: number;
  vy: number;
  vz: number;
  rotY: number;
  rotX: number;
  life: number;
  maxLife: number;
  baseScale: number;
}

interface PooledLightningBolt3D {
  group: THREE.Group;
  coreMat: THREE.MeshBasicMaterial;
  glowMat: THREE.MeshBasicMaterial;
  coronaMat: THREE.MeshBasicMaterial;
  coronaMesh: THREE.Mesh;
  coreMeshes: THREE.Mesh[];
  glowMeshes: THREE.Mesh[];
  life: number;
  maxLife: number;
}

export interface SuspendedEnemySnapshot {
  id: number;
  archetype: EnemyArchetype;
  dlcKind?: DlcBestiaryId;
  ngPlusAffix?: NgPlusAffixId | null;
  bossPhase3?: boolean;
  isContractTarget?: boolean;
  isShadowFlagship?: boolean;
  bossEnraged: boolean;
  shieldBroken: boolean;
  scale: number;
  x: number;
  z: number;
  heading: number;
  speed: number;
  currentSpeed: number;
  orbitRadius: number;
  orbitAngle: number;
  hp: number;
  maxHp: number;
  fireTimer: number;
  telegraphTimer: number;
  specialTimer: number;
  sailDebuffTimer: number;
  crewDebuffTimer: number;
  armorRendTimer: number;
  burnTimer: number;
  burnDps: number;
  isBountyCaptain?: boolean;
  isBountyBeacon?: boolean;
}

export interface SuspendedBattleSnapshot {
  activeSeaId: SeaCampaignId;
  act: ActId;
  playMode: PlayModeId;
  difficulty: DifficultyLevel;
  ngPlusActive: boolean;
  activeGeneratedContract: GeneratedContract | null;
  contractProgress: number;
  contractTimedRemainingSec: number | null;
  contractStealthBroken: boolean;
  ship: ShipState;
  hullHp: number;
  hullMaxHp: number;
  score: number;
  wave: number;
  sunkCount: number;
  targetShips: number;
  runDoubloonsBonus: number;
  boardedCount: number;
  runBossesDefeated: number;
  runBestCombo: number;
  comboStreak: number;
  comboTimer: number;
  morale: number;
  milesSailed: number;
  shotsFired: number;
  shotsHit: number;
  monstersSunk: number;
  bestiaryKillsInRun: Partial<Record<BestiaryId, number>>;
  dlcBestiaryKillsInRun: Partial<Record<DlcBestiaryId, number>>;
  ammo: AmmoType;
  portCooldown: number;
  stbdCooldown: number;
  mineCooldown: number;
  abilities: AbilityState;
  weather: WeatherId;
  weatherTimer: number;
  merchantBuffs: RunMerchantBuffs;
  fleetCharmBought: boolean;
  activeRelics: RunRelicId[];
  activeMutators: EndlessMutatorId[];
  waveGoldBonusMult: number;
  waveBounty: WaveBountyState | null;
  triggeredSecrets: SecretQuestId[];
  enemies: SuspendedEnemySnapshot[];
}

export class NavalGymScene {
  private container: HTMLElement;
  private rendererPoolEntry: PooledThreeRenderer;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private smaaPass: SMAAPass | null = null;
  private envTexture: THREE.Texture | null = null;
  private isSoftwareGl = false;
  private isMobileDevice = false;
  private inputMode: 'touch' | 'keyboard' = 'keyboard';

  private vfxCanvas: HTMLCanvasElement;
  private vfxCtx: CanvasRenderingContext2D;

  private seaMesh!: THREE.Mesh;
  private currentSeaSegments = 120;
  private oceanCtrl!: OceanSurfaceController;
  private parallaxEnv!: ParallaxEnvironment;
  private atmosphericVfx: AtmosphericVfxSystem | null = null;
  private seagullFlock: SeagullFlock | null = null;
  private dolphinPod: DolphinPod | null = null;
  private readonly boundSampleOceanY = (x: number, z: number): number => this.sampleOceanY(x, z);
  private hemiLight!: THREE.HemisphereLight;
  private sunLight!: THREE.DirectionalLight;
  private moonRimLight!: THREE.DirectionalLight;
  private lastShadowSnapX = Number.NaN;
  private lastShadowSnapZ = Number.NaN;
  private sternLight: THREE.PointLight | null = null;
  private flashLight: THREE.PointLight | null = null;
  private flashLightIntensity = 0;
  private headlands: HeadlandBeacon[] = [];
  private headlandObstacles: Array<{ x: number; z: number; radius: number }> = [];
  private lighthouseRelic: {
    x: number;
    z: number;
    built: BuiltRelicBuoy;
    collected: boolean;
  } | null = null;
  private lighthouseCenter: { x: number; z: number } | null = null;
  private beamBellProp: {
    x: number;
    z: number;
    built: BuiltSecretProp;
    completed: boolean;
  } | null = null;
  private fogHulkProp: {
    x: number;
    z: number;
    built: BuiltSecretProp;
    completed: boolean;
  } | null = null;
  private stormBuoyProp: {
    x: number;
    z: number;
    built: BuiltSecretProp;
    completed: boolean;
  } | null = null;
  private reefChestProp: {
    x: number;
    z: number;
    built: BuiltSecretProp;
    completed: boolean;
  } | null = null;
  private shadowStraitBuoys: Array<{
    index: number;
    x: number;
    z: number;
    built: BuiltSecretProp;
  }> = [];
  private litShadowStraitIndices = new Set<number>();
  private stormRiftProp: {
    x: number;
    z: number;
    built: BuiltSecretProp;
    completed: boolean;
  } | null = null;
  private broadsideFiredThisTick = false;
  private fogHulkHoldSec = 0;
  private fogHulkPrompted = false;
  private shoalSpots: Array<{ index: number; x: number; z: number; headlandIdx: number }> = [];
  private litShoalIndices = new Set<number>();
  private triggeredSecrets = new Set<SecretQuestId>();
  private reefDamageCooldown = 0;
  private enemyPairCooldowns = new Map<number, number>();
  private reduceEffects = false;
  private castawaySwimmer: {
    anchorX: number;
    anchorZ: number;
    built: BuiltSwimmerCharacter;
  } | null = null;
  private stormBaseFogColor = new THREE.Color(0x101834);
  private stormBaseBgColor = new THREE.Color(0x0b1024);
  private stormFogWorkColor = new THREE.Color();
  private stormBgWorkColor = new THREE.Color();
  private stormFlashColor = new THREE.Color(0xbcd6ff);
  private stormSquallTint = new THREE.Color(0x091124);
  private stormBaseFogDensity = 0.0044;
  private highMoraleAnnounced = false;

  private playerBuilt!: BuiltShip;
  private ship: ShipState = createInitialShipState();
  private seaParams: SeaParams = { ...DEFAULT_SEA_PARAMS };
  private difficulty: DifficultyLevel = 'normal';
  private playMode: PlayModeId = 'campaign';
  private act: ActId = 1;
  private upgrades: ShipUpgrades = { hull: 0, cannons: 0, sails: 0, rigging: 0 };
  private activeOfficers: OfficerId[] = [];
  private activeContracts: BlackContractId[] = [];
  private equippedCrest: ShipCrestId = 'corsair';
  private shipClass: ShipClassId = 'sloop';
  private equippedFigurehead: FigureheadId = 'none';
  private equippedHullModule: HullModuleId = 'standard';
  private unlockedPerks: CaptainPerkId[] = [];
  private bindings: KeyBindings = { ...DEFAULT_KEY_BINDINGS };
  private graphicsQuality: GraphicsQuality = 'high';
  private appliedGraphicsKey: string | null = null;
  private runBossesDefeated = 0;
  private runBestCombo = 0;
  private playerStats: PlayerComputedStats = computePlayerStats('normal', {
    hull: 0,
    cannons: 0,
    sails: 0,
    rigging: 0,
  });
  private weather: WeatherId = 'tailwind';
  private weatherTimer = 36;
  private baseActWaveHeight = ACT_SPECS[1].waveHeight;
  private baseActWindSpeed = ACT_SPECS[1].windSpeed;
  private language: LanguageCode = 'en';
  private bloomStrength = 0.18;

  private enemies: EnemyShip[] = [];
  private mortarZones: MortarTargetZone[] = [];
  private activeMines: SeaMine[] = [];
  private floatingMines: FloatingMineHazard[] = [];
  private wreckageSites: WreckageSite[] = [];
  private merchantSite: MerchantSite | null = null;
  private fallingBoulders: FallingBoulder[] = [];
  private floatingProps: FloatingProp[] = [];
  private propIdSeq = 1;
  private whirlpools: WhirlpoolZone[] = [];
  private projectiles: Projectile[] = [];
  private floatingTexts: FloatingText[] = [];
  private freeFloatingTextPool: FloatingText[] = [];
  private flashRings: FlashRing[] = [];
  private freeFlashRingPool: FlashRing[] = [];
  private wakeNodes: WakeNode[] = [];
  private freeWakeNodePool: WakeNode[] = [];
  private smokePuffs: SmokePuff3D[] = [];
  private smokePuffPool: SmokePuff3D[] = [];
  private readonly maxInstBurst = 220;
  private readonly maxInstSplinter = 140;
  private readonly maxInstProjectiles = 160;
  private readonly maxInstFlotsam = 18;
  private instBurstMesh!: THREE.InstancedMesh;
  private instSplinterMesh!: THREE.InstancedMesh;
  private instProjMesh!: THREE.InstancedMesh;
  private instFlotsamMesh!: THREE.InstancedMesh;
  private instBurstMat!: THREE.MeshBasicMaterial;
  private instSplinterMat!: THREE.MeshStandardMaterial;
  private instProjMat!: THREE.MeshStandardMaterial;
  private instFlotsamMat!: THREE.MeshStandardMaterial;
  private instBurstPool: InstBurstParticle[] = [];
  private instSplinterPool: InstSplinterParticle[] = [];
  private flotsamPool = createFlotsamPool(this.maxInstFlotsam);
  private readonly flotsamSlotVisible = new Uint8Array(this.maxInstFlotsam);
  private flotsamNeedsClear = false;
  private flotsamSeedSeq = 1;
  private freeProjSlots: number[] = [];
  private projColorDirty = false;
  private projColorMin = 160;
  private projColorMax = -1;
  private projDirtyMin = 160;
  private projDirtyMax = -1;
  private instBurstCursor = 0;
  private instSplinterCursor = 0;
  private playerMixer: THREE.AnimationMixer | null = null;
  private playerAnimActions: Partial<Record<'idle' | 'sail' | 'combat' | 'surge', THREE.AnimationAction>> = {};
  private activePlayerAnim: 'idle' | 'sail' | 'combat' | 'surge' = 'idle';
  private recentCombatTimer = 0;
  private readonly tmpDummy = new THREE.Object3D();
  private readonly tmpColor = new THREE.Color();
  private vortexCharge = 0;
  private vortexBoostTimer = 0;
  private stormEyeZone: { x: number; z: number; built: BuiltStormEyeZone; holdAccum: number } | null = null;
  private smokeSpawnTimer = 0;
  private bowSprayTimer = 0;
  private activeEncounterModal: 'wreckage' | 'merchant' | 'route' | 'mutator' | 'boarding' | null = null;
  private merchantBuffs: RunMerchantBuffs = createDefaultRunMerchantBuffs();
  private fleetCharmBought = false;
  private merchantSpawnTimer = 18;
  private rogueWave: RogueWaveState = {
    active: false,
    x: 0,
    z: 0,
    radius: 44,
    amplitude: 0,
    dirX: 1,
    dirZ: 0,
  };
  private rogueWaveTimer = 19;
  private courseWaypoint: { x: number; z: number } | null = null;
  private waypointBeacon: BuiltWaypointBeacon | null = null;
  private surgeonHealAccum = 0;
  private drsScale = 1.0;
  private drsTimer = 0;
  private drsFrameAccum = 0;
  private drsFrameCount = 0;
  private clubhaulCreakCd = 0;
  private activeRelics: RunRelicId[] = [];
  private activeMutators: EndlessMutatorId[] = [];
  private cachedRelicMods = computeRelicModifiers([]);
  private cachedMutatorMods = computeEndlessMutatorModifiers([]);
  private cachedContractMods = computeContractModifiers([]);
  private cachedSynergies = computeActiveSynergies([]);
  private routeChoices: SeaRouteId[] = [];
  private mutatorChoices: EndlessMutatorId[] = [];
  private pendingNextWaveMode: 'campaignWave2' | 'endlessNext' | null = null;
  private pendingBoardingTargetId: number | null = null;
  private waveGoldBonusMult = 1;
  private oilSlicks: Array<{
    x: number;
    z: number;
    radius: number;
    life: number;
    maxLife: number;
    ignited: boolean;
    igniteTimer: number;
    tickAccum: number;
  }> = [];
  private lightningArcs: Array<{
    ax: number;
    ay: number;
    az: number;
    bx: number;
    by: number;
    bz: number;
    life: number;
  }> = [];
  private treasureSpot: { x: number; z: number; collected: boolean } | null = null;
  private escortConvoy: {
    x: number;
    z: number;
    heading: number;
    speed: number;
    hp: number;
    maxHp: number;
    built: BuiltShip;
    alive: boolean;
    hitFlash: number;
  } | null = null;

  // Shared GPU geometries & material caches (prevents runtime GC & shader recompiles)
  private readonly sharedBurstGeo = markSharedAsset(new THREE.DodecahedronGeometry(0.24, 0));
  private readonly sharedSplinterGeo = markSharedAsset(
    (() => {
      const s = new THREE.Shape();
      s.moveTo(-0.07, -0.28);
      s.lineTo(0.05, -0.32);
      s.lineTo(0.08, 0.24);
      s.lineTo(-0.04, 0.34);
      s.closePath();
      const geo = new THREE.ExtrudeGeometry(s, {
        depth: 0.055,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.012,
        bevelSegments: 1,
      });
      geo.center();
      geo.rotateX(Math.PI / 2);
      return geo;
    })(),
  );
  private readonly sharedFlotsamGeo = markSharedAsset(
    (() => {
      const s = new THREE.Shape();
      s.moveTo(-0.56, -0.17);
      s.lineTo(0.52, -0.2);
      s.lineTo(0.58, 0.16);
      s.lineTo(-0.52, 0.19);
      s.closePath();
      const geo = new THREE.ExtrudeGeometry(s, {
        depth: 0.16,
        bevelEnabled: true,
        bevelThickness: 0.035,
        bevelSize: 0.035,
        bevelSegments: 1,
      });
      geo.center();
      geo.rotateX(Math.PI / 2);
      return geo;
    })(),
  );
  private readonly sharedSmokeGeo = markSharedAsset(createSculptedSmokeCloudGeometry());
  private readonly sharedMortarDiscGeo = markSharedAsset(
    (() => {
      const geo = new THREE.PlaneGeometry(2, 2);
      geo.rotateX(-Math.PI / 2);
      return geo;
    })(),
  );
  private mortarBeaconPool: MortarBeacon3D[] = [];
  private harpoonTetherRig: HarpoonTetherRig | null = null;
  private readonly sharedBallGeo = markSharedAsset(createSculptedOrdnanceShellGeometry());
  private readonly sharedMineKegGeo = markSharedAsset(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.01, -0.58),
        new THREE.Vector2(0.46, -0.58),
        new THREE.Vector2(0.58, -0.3),
        new THREE.Vector2(0.64, 0),
        new THREE.Vector2(0.58, 0.3),
        new THREE.Vector2(0.46, 0.58),
        new THREE.Vector2(0.01, 0.58),
      ],
      12,
    ),
  );
  private readonly sharedMineBandGeo = markSharedAsset(
    (() => {
      const topHoop = new THREE.TorusGeometry(0.58, 0.055, 6, 14);
      topHoop.translate(0, 0, -0.3);
      const botHoop = new THREE.TorusGeometry(0.58, 0.055, 6, 14);
      botHoop.translate(0, 0, 0.3);
      const merged = mergeGeometries([topHoop, botHoop], false);
      topHoop.dispose();
      botHoop.dispose();
      return merged ?? new THREE.TorusGeometry(0.62, 0.06, 6, 12);
    })(),
  );
  private readonly sharedMineEmberGeo = markSharedAsset(new THREE.OctahedronGeometry(0.26, 0));
  private readonly sharedMineKegMat = markSharedAsset(new THREE.MeshStandardMaterial({ color: 0x3b261d, roughness: 0.78 }));
  private readonly sharedMineBandMat = markSharedAsset(new THREE.MeshStandardMaterial({ color: 0x262c38, metalness: 0.85, roughness: 0.38 }));
  private readonly maxFoamParticles = 640;
  private activeFoamLimit = 480;
  private foamPool: FoamPointParticle[] = [];
  private foamCursor = 0;
  private foamPoints!: THREE.Points;
  private foamGeometry!: THREE.BufferGeometry;
  private foamMaterial!: THREE.ShaderMaterial;
  private foamTexture!: THREE.Texture;
  private readonly glowSpriteByPair = new Map<string, Map<string, HTMLCanvasElement>>();
  private glowSpriteCount = 0;
  private readonly floatingFontCache = new Map<number, string>();
  private cachedVigGrad: CanvasGradient | null = null;
  private cachedVigW = 0;
  private cachedVigH = 0;
  private builtArenaKey = '';
  private radarStaticCanvas: HTMLCanvasElement | null = null;
  private radarStaticRadius = 0;
  private readonly aimPtsOuter: Array<{ x: number; y: number }> = Array.from({ length: 13 }, () => ({ x: 0, y: 0 }));
  private readonly aimPtsInner: Array<{ x: number; y: number }> = Array.from({ length: 13 }, () => ({ x: 0, y: 0 }));
  private readonly tmpScreenPt = { x: 0, y: 0, visible: false };
  private readonly tmpScreenPtA = { x: 0, y: 0, visible: false };
  private readonly tmpScreenPtB = { x: 0, y: 0, visible: false };
  private static readonly DASH_EMPTY: number[] = [];
  private static readonly DASH_GUST: number[] = [8, 6];
  private static readonly DASH_MORTAR: number[] = [6, 4];
  private static readonly DASH_AIM: number[] = [6, 5];
  private static readonly DASH_WAYPOINT: number[] = [3, 3];
  private readonly wakePortPts: Array<{ x: number; y: number; alpha: number; storm: boolean }> = Array.from(
    { length: 96 },
    () => ({ x: 0, y: 0, alpha: 0, storm: false }),
  );
  private readonly wakeStbdPts: Array<{ x: number; y: number; alpha: number; storm: boolean }> = Array.from(
    { length: 96 },
    () => ({ x: 0, y: 0, alpha: 0, storm: false }),
  );
  private freeProjectileObjs: Projectile[] = [];
  private foamColorDirty = false;
  private foamHasGpuData = false;
  private cachedCrestScore = 0;
  private cachedPortInArc = false;
  private cachedStbdInArc = false;
  private readonly scratchOceanWake = { x: 0, z: 0, heading: 0, speed: 0 };
  private readonly scratchCrewExtra = {
    surgeY: 0,
    roll: 0,
    turnInput: 0,
    moraleRatio: 1,
    windAngleRelative: 0,
  };
  private readonly scratchEnemyCrewExtra = {
    roll: 0,
    moraleRatio: 1,
    windAngleRelative: 0,
  };
  private readonly scratchHitstopStep: HitstopStepOut = {
    nextHitstopTimer: 0,
    nextTrauma: 0,
    simTimeScale: 1,
    isFrozen: false,
  };
  private readonly scratchCameraShake: CameraShakeSample = {
    posX: 0,
    posY: 0,
    posZ: 0,
    rotPitch: 0,
    rotYaw: 0,
    rotRoll: 0,
  };
  private readonly scratchSeaAnchor = { x: 0, z: 0 };
  private readonly scratchShipCol: ShipCollisionResult = {
    ax: 0,
    az: 0,
    bx: 0,
    bz: 0,
    nx: 0,
    nz: 0,
    contactX: 0,
    contactZ: 0,
    damageToA: 0,
    damageToB: 0,
    aRamming: false,
    bRamming: false,
    closingSpeed: 0,
  };
  private readonly scratchObsCol: StaticObstacleCollision = {
    x: 0,
    z: 0,
    nx: 0,
    nz: 0,
    contactX: 0,
    contactZ: 0,
    damage: 0,
  };
  private readonly scratchWhirlpoolPull: WhirlpoolPull = {
    fx: 0,
    fz: 0,
    inCore: false,
    strength: 0,
  };
  private readonly scratchBroadsideAlign: BroadsideAlignmentResult = {
    inPortArc: false,
    inStbdArc: false,
    dist: 0,
    localRight: 0,
    localForward: 0,
  };
  private readonly scratchRecoilPunish: RecoilPunishSteering = {
    punishing: false,
    desiredHeading: null,
    speedMult: 1,
  };
  private readonly scratchTetherForces: TetherForces = {
    playerPullX: 0,
    playerPullZ: 0,
    enemyPullX: 0,
    enemyPullZ: 0,
    snapped: false,
    dist: 0,
  };
  private foamPosAttr!: THREE.BufferAttribute;
  private foamColAttr!: THREE.BufferAttribute;
  private foamSizeAttr!: THREE.BufferAttribute;
  private foamAlphaAttr!: THREE.BufferAttribute;
  private abilities: AbilityState = createInitialAbilityState();
  private grappleVfx: { ax: number; az: number; bx: number; bz: number; life: number } | null = null;
  private rainStreaks = Array.from({ length: 76 }, () => ({
    x: Math.random(),
    y: Math.random(),
    len: 14 + Math.random() * 18,
    speed: 1.15 + Math.random() * 0.7,
  }));
  private ambientMotes = Array.from({ length: 28 }, (_, i) => ({
    x: Math.random(),
    y: 0.15 + Math.random() * 0.75,
    r: 1.4 + (i % 3) * 0.8,
    phase: Math.random() * Math.PI * 2,
    speed: 0.012 + (i % 4) * 0.004,
  }));
  private contextLost = false;
  private lightningAlpha = 0;
  private readonly sharedBoltCoreGeo = markSharedAsset(new THREE.CylinderGeometry(0.11, 0.24, 1, 6));
  private readonly sharedBoltGlowGeo = markSharedAsset(new THREE.CylinderGeometry(0.36, 0.72, 1, 6));
  private readonly sharedBoltCoronaGeo = markSharedAsset(createLightningCoronaGeometry());
  private mastLightning: {
    nextTimer: number;
    warningTimer: number;
    targetKind: 'player' | 'enemy' | 'ally';
    targetEnemyId: number | null;
    silhouetteTimer: number;
  } = {
    nextTimer: 16,
    warningTimer: 0,
    targetKind: 'enemy',
    targetEnemyId: null,
    silhouetteTimer: 0,
  };
  private playerSailBurnTimer = 0;
  private playerSailBurnTickAccum = 0;
  private playerSailFlameSpawnTimer = 0;
  private playerSailCharred = false;
  private lightningBolts3D: PooledLightningBolt3D[] = [];
  private lightningBoltPool: PooledLightningBolt3D[] = [];
  private readonly mastTargetCandidates: MastStrikeCandidate[] = [];

  private abyssalEyeState: AbyssalEyeEffectState = createAbyssalEyeState();
  private readonly abyssalEyeStep: AbyssalEyeStepOut = {
    timeScale: 1,
    cameraCrouchFactor: 1,
    splashAlpha: 0,
    flashAlpha: 0,
  };
  private abyssalEyeCooldown = 0;
  private abyssalFlashOrigin = { x: 0, z: 0 };
  private readonly abyssalSplashDrops = Array.from({ length: 28 }, (_, i) => {
    const ang = (i / 28) * Math.PI * 2 + (i % 3) * 0.19;
    const ring = 0.35 + (i % 4) * 0.045;
    return {
      nx: Math.max(0.03, Math.min(0.97, 0.5 + Math.cos(ang) * ring * 1.12)),
      ny: Math.max(0.05, Math.min(0.95, 0.5 + Math.sin(ang) * ring * 0.96)),
      r: 3.0 + (i % 4) * 2.1,
      streakLen: 12 + (i % 5) * 6,
    };
  });

  private devAutoLoopPaused = false;
  private krakenTentacle: BuiltKrakenTeaserTentacle | null = null;
  private krakenWave2DelayTimer = 0;
  private krakenTeaser: {
    state: KrakenTeaserState;
    eventKind: 'whirlpool' | 'vexmoreEscort';
    originX: number;
    originZ: number;
    targetX: number;
    targetZ: number;
    targetEnemyId: number | null;
    triggersLeftInFight: number;
    nextWhirlpoolTimer: number;
    vexmoreTriggered: boolean;
  } = {
    state: createIdleKrakenTeaserState(),
    eventKind: 'whirlpool',
    originX: 0,
    originZ: 0,
    targetX: 0,
    targetZ: 0,
    targetEnemyId: null,
    triggersLeftInFight: 0,
    nextWhirlpoolTimer: 11,
    vexmoreTriggered: false,
  };

  private ammo: AmmoType = 'round';
  private portCooldown = 0;
  private stbdCooldown = 0;
  private mineCooldown = 0;
  private doubleBroadsideLurchTimer = 0;
  private doubleBroadsidePunishAnnounced = false;
  private morale = 75;
  private mutinyWarned = false;
  private goldDrainAccum = 0;
  private seaEventTimer = 26;
  private seaEventSeq = 0;
  private milesSailed = 0;
  private shotsFired = 0;
  private shotsHit = 0;
  private monstersSunk = 0;
  private bestiaryKillsInRun: Partial<Record<BestiaryId, number>> = {};
  private hullHp = 100;
  private hullMaxHp = 100;
  private wave = 1;
  private sunkCount = 0;
  private targetShips = 3;
  private score = 0;
  private runDoubloonsBonus = 0;
  private boardedCount = 0;
  private comboStreak = 0;
  private comboTimer = 0;
  private callout = '';
  private calloutSpeaker: OfficerId | null = null;
  private calloutTimer = 0;
  private lastOfficerBarkSec = -99;
  private lowHullBarkSent = false;
  private screenShake = 0;
  private hitstopTimer = 0;
  private readonly cameraRecoil = createCameraRecoilState();
  private realElapsed = 0;
  private assetManager = new NavalAssetManager();
  private wakeSpawnTimer = 0;
  private windGust: WindGustZone | null = null;
  private windGustSpawnTimer = 6.5;
  private windGustSeq = 1;
  private windGustRiddenCount = 0;
  private wasInWindGust = false;
  private windGustBountyAccum = 0;
  private waveBounty: WaveBountyState | null = pickWaveBounty(1, 1, 0.15);

  private mode: SceneMode = 'title';
  private audio = new NavalAudioEngine();
  private keys = new Set<string>();
  private touchSteer = 0;

  private camYawOffset = 0;
  private camPitch: number = SHIP_VIEW_CAMERA.pitch;
  private camDistance: number = SHIP_VIEW_CAMERA.distance;
  private draggingCamera = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private speedSpray!: SpeedSpraySystem;
  private distantHorizon!: DistantHorizonSystem;
  private stormFrontVisual!: StormFrontVisualSystem;
  private readonly blockadeHorizonState = createBlockadeHorizonState(18);
  private readonly stormFrontState = createStormFrontState();
  private stormFrontBossHookReady = false;
  private currentSwellScale = 1;
  private effectivePixelRatio = 1;
  private readonly stormFrontToneColor = new THREE.Color(0x0c1324);

  private sampleOceanY(x: number, z: number): number {
    return sampleWaveHeight(
      x,
      z,
      this.elapsed,
      this.seaParams.waveHeight,
      this.rogueWave,
      Math.max(0.5, this.currentSwellScale),
    );
  }

  private sampleHullBuoyancyY(x: number, z: number, heading: number, scale = 1): number {
    const dirX = Math.sin(heading);
    const dirZ = -Math.cos(heading);
    const halfLen = 3.8 * scale;
    const center = this.sampleOceanY(x, z);
    const bow = this.sampleOceanY(x + dirX * halfLen, z + dirZ * halfLen);
    const stern = this.sampleOceanY(x - dirX * halfLen, z - dirZ * halfLen);
    return center * 0.45 + Math.max(bow, stern) * 0.3 + (bow + stern) * 0.125;
  }

  private pendingRafId: number | null = null;
  private pendingAfterDrawTimerId: number | null = null;
  private pendingAfterDrawSync: WebGLSync | null = null;
  private afterDrawPollQueued = false;
  private eventsBound = false;
  private suspendedBattle: SuspendedBattleSnapshot | null = null;
  private disposed = false;
  private resizeObserver: ResizeObserver | null = null;
  private elapsed = 0;
  private lastFrameMs = 0;
  private hudEmitTimer = 0;
  private lastEmittedHud: HudSnapshot | null = null;

  private onHudUpdate: (snap: HudSnapshot) => void;
  private onModeChange: (mode: SceneMode) => void;
  private onActComplete?: (payload: ActCompletePayload) => void;
  private onEndlessEnd?: (payload: EndlessCompletePayload) => void;
  private onSecretComplete?: (secretId: SecretQuestId) => void;
  private onBossArrival?: (actId: ActId, bossKey: 'bossAct1' | 'bossAct2' | 'bossAct3') => void;
  private onBossPhase2?: (actId: ActId, bossKey: 'bossAct1' | 'bossAct2' | 'bossAct3') => void;
  private onDefeatSummary?: (payload: DefeatSummaryPayload) => void;
  private onSeaEvent?: (kind: SeaEventKind) => void;
  private onKrakenArrival?: () => void;
  private onLogUnlock?: (logId: CaptainLogId) => void;
  private onLoadingProgress?: (state: LoadingProgressState) => void;

  private activeSeaId: SeaCampaignId = 'base1';
  private ngPlusActive = false;
  private activeGeneratedContract: GeneratedContract | null = null;
  private contractProgress = 0;
  private contractTimedRemainingSec: number | null = null;
  private contractStealthBroken = false;
  private hunterSpawnTimer = 0;
  private lightningHazardTimer = 14;
  private dlcBestiaryKillsInRun: Partial<Record<DlcBestiaryId, number>> = {};
  private activeTavernOfficers: TavernOfficerId[] = [];
  private ownedDlcTools: DlcToolId[] = [];
  private equippedBanner: BannerId = 'blackPennant';
  private equippedSailDye: SailDyeId = 'canvas';
  private equippedLantern: LanternColorId = 'amber';
  private equippedWake: WakeTrailId = 'standard';
  private hasPersonalFlag = false;
  private frostFreezeSec = 0;
  private wingSailCooldown = 0;
  private calmRitualCooldown = 0;
  private calmRitualResult: CalmCatchEntry | null = null;
  private tideState: TideState | null = null;
  private vexmoreAlly: {
    x: number;
    z: number;
    heading: number;
    fireTimer: number;
    orbitAngle: number;
    built: BuiltShip;
  } | null = null;
  private retroSecretNodes: Array<{
    id: RetroSecretId;
    x: number;
    z: number;
    built: BuiltSecretProp;
    collected: boolean;
  }> = [];
  private dlcSecretNodes: Array<{
    id: DlcSecretId;
    x: number;
    z: number;
    built: BuiltSecretProp;
    collected: boolean;
  }> = [];
  private contractPropNodes: Array<{
    index: number;
    x: number;
    z: number;
    built: BuiltSecretProp;
    collected: boolean;
  }> = [];
  private extraEscortConvoys: Array<{
    x: number;
    z: number;
    heading: number;
    speed: number;
    hp: number;
    maxHp: number;
    built: BuiltShip;
    alive: boolean;
  }> = [];
  private onCalmCatch?: (entry: CalmCatchEntry) => void;
  private onRetroSecretComplete?: (secretId: RetroSecretId) => void;
  private onDlcSecretComplete?: (secretId: DlcSecretId) => void;
  private onDlcSeaComplete?: (payload: {
    seaId: DlcSeaId;
    score: number;
    sunkCount: number;
    dlcBestiaryKills: Record<string, number>;
  }) => void;
  private onGeneratedContractEnd?: (payload: {
    contract: GeneratedContract;
    outcome: 'victory' | 'defeat' | 'retreat';
    bonusDoubloons: number;
  }) => void;

  private readonly tmpVec = new THREE.Vector3();
  private readonly tmpDir = new THREE.Vector3();
  private readonly tmpUp = new THREE.Vector3(0, 1, 0);
  private readonly tmpForward = new THREE.Vector3(0, 0, 1);
  private readonly tmpQuat = new THREE.Quaternion();
  private readonly tmpMuzzle = new THREE.Vector3();
  private readonly tmpP0 = new THREE.Vector3();
  private readonly tmpP1 = new THREE.Vector3();

  constructor(
    container: HTMLElement,
    onHudUpdate: (snap: HudSnapshot) => void,
    onModeChange: (mode: SceneMode) => void,
    onActComplete?: (payload: ActCompletePayload) => void,
    onEndlessEnd?: (payload: EndlessCompletePayload) => void,
    onSecretComplete?: (secretId: SecretQuestId) => void,
    onBossArrival?: (actId: ActId, bossKey: 'bossAct1' | 'bossAct2' | 'bossAct3') => void,
    onBossPhase2?: (actId: ActId, bossKey: 'bossAct1' | 'bossAct2' | 'bossAct3') => void,
    onDefeatSummary?: (payload: DefeatSummaryPayload) => void,
    onSeaEvent?: (kind: SeaEventKind) => void,
    onKrakenArrival?: () => void,
    onLogUnlock?: (logId: CaptainLogId) => void,
    onLoadingProgress?: (state: LoadingProgressState) => void,
    initialGraphicsQuality: GraphicsQuality = 'high',
  ) {
    this.disposed = false;
    this.container = container;
    this.graphicsQuality = initialGraphicsQuality;
    const initPreset = GRAPHICS_PRESETS[initialGraphicsQuality] ?? GRAPHICS_PRESETS.high;
    this.currentSeaSegments = initPreset.seaSegments;
    this.currentSwellScale = initPreset.swellMultiplier;
    this.onHudUpdate = onHudUpdate;
    this.onModeChange = onModeChange;
    this.onActComplete = onActComplete;
    this.onEndlessEnd = onEndlessEnd;
    this.onSecretComplete = onSecretComplete;
    this.onBossArrival = onBossArrival;
    this.onBossPhase2 = onBossPhase2;
    this.onDefeatSummary = onDefeatSummary;
    this.onSeaEvent = onSeaEvent;
    this.onKrakenArrival = onKrakenArrival;
    this.onLogUnlock = onLogUnlock;
    this.onLoadingProgress = onLoadingProgress;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x090d1f);
    this.scene.fog = new THREE.FogExp2(0x101834, 0.0032);

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(
      SHIP_VIEW_CAMERA.fovBase,
      w / h,
      SHIP_VIEW_CAMERA.near,
      SHIP_VIEW_CAMERA.far,
    );

    this.rendererPoolEntry = acquireThreeRenderer({
      width: w,
      height: h,
      bloomStrength: this.bloomStrength,
      scene: this.scene,
      camera: this.camera,
    });
    this.renderer = this.rendererPoolEntry.renderer;
    this.syncRendererPoolReferences(this.rendererPoolEntry);
    this.scene.environmentIntensity = 0.36;
    this.isSoftwareGl = this.rendererPoolEntry.isSoftwareGl;
    setProceduralTextureAnisotropy(this.renderer.capabilities.getMaxAnisotropy());

    this.renderer.domElement.tabIndex = -1;
    this.renderer.domElement.style.outline = 'none';
    this.renderer.domElement.style.position = 'absolute';
    this.renderer.domElement.style.inset = '0';
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // Overlaid 2D VFX Canvas (additive bloom halos, trails, combat text, vignette)
    this.vfxCanvas = document.createElement('canvas');
    this.vfxCanvas.style.position = 'absolute';
    this.vfxCanvas.style.inset = '0';
    this.vfxCanvas.style.width = '100%';
    this.vfxCanvas.style.height = '100%';
    this.vfxCanvas.style.pointerEvents = 'none';
    this.vfxCanvas.width = w;
    this.vfxCanvas.height = h;
    container.appendChild(this.vfxCanvas);
    const vctx = this.vfxCanvas.getContext('2d');
    if (!vctx) throw new Error('VFX 2D context unavailable');
    vctx.imageSmoothingEnabled = true;
    vctx.imageSmoothingQuality = this.graphicsQuality === 'low' ? 'low' : 'high';
    this.vfxCtx = vctx;

    this.setupLighting();
    this.setupEnvironment();
    this.setupPlayerAndFleet();
    this.bindEvents();
    this.emitHud();

    this.startWarmupPipeline();

    this.lastFrameMs = performance.now();
    this.scheduleNextFrame();
  }

  private setupLighting(): void {
    const preset = GRAPHICS_PRESETS[this.graphicsQuality] ?? GRAPHICS_PRESETS.high;
    const shadowsActive = !this.isSoftwareGl && preset.shadows;
    this.renderer.shadowMap.enabled = shadowsActive;

    this.hemiLight = new THREE.HemisphereLight(0x9bb5ff, 0x2b3e6e, 0.88);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffc680, 1.24);
    this.sunLight.position.set(-58, 46, -92);
    this.sunLight.castShadow = shadowsActive;
    this.sunLight.shadow.mapSize.set(preset.shadowMapSize, preset.shadowMapSize);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 260;
    const frustum = 64;
    this.sunLight.shadow.camera.left = -frustum;
    this.sunLight.shadow.camera.right = frustum;
    this.sunLight.shadow.camera.top = frustum;
    this.sunLight.shadow.camera.bottom = -frustum;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.035;
    this.sunLight.shadow.radius = 2.5;
    this.sunLight.matrixAutoUpdate = false;
    this.sunLight.target.matrixAutoUpdate = false;
    this.sunLight.updateMatrix();
    this.sunLight.target.updateMatrix();
    this.lastShadowSnapX = Number.NaN;
    this.lastShadowSnapZ = Number.NaN;
    this.scene.add(this.sunLight.target);
    this.scene.add(this.sunLight);

    // Subtle cool moonlight rim elevated so South headings keep sharp silhouettes without water glare
    this.moonRimLight = new THREE.DirectionalLight(0xaec6ff, 0.36);
    this.moonRimLight.position.set(36, 72, 64);
    this.moonRimLight.matrixAutoUpdate = false;
    this.moonRimLight.updateMatrix();
    this.scene.add(this.moonRimLight);

    // Pooled transient combat flash light for broadside blasts, explosions & storm lightning
    this.flashLight = new THREE.PointLight(0xffaa48, 0, 28, 2);
    this.flashLight.castShadow = false;
    this.scene.add(this.flashLight);
  }

  private setupEnvironment(): void {
    this.parallaxEnv = buildTwilightParallaxEnvironment();
    this.scene.add(this.parallaxEnv.group);

    this.atmosphericVfx = buildAtmosphericVfx();
    this.scene.add(this.atmosphericVfx.group);

    // Procedural PBR ocean mesh (waves + multi-octave capillary normals + reef surf)
    const seaGeo = new THREE.PlaneGeometry(
      OCEAN_MESH_SIZE,
      OCEAN_MESH_SIZE,
      this.currentSeaSegments,
      this.currentSeaSegments,
    );
    seaGeo.rotateX(-Math.PI / 2);
    this.oceanCtrl = createOceanMaterial();
    this.oceanCtrl.setLowQuality(this.graphicsQuality === 'low');
    this.seaMesh = new THREE.Mesh(seaGeo, this.oceanCtrl.material);
    const preset = GRAPHICS_PRESETS[this.graphicsQuality] ?? GRAPHICS_PRESETS.high;
    this.seaMesh.receiveShadow = !this.isSoftwareGl && preset.shadows;
    this.scene.add(this.seaMesh);

    this.setupInstancedParticles();
    this.setupFoamPointsSystem();
    this.speedSpray = createSpeedSpraySystem();
    this.scene.add(this.speedSpray.points);
    this.distantHorizon = createDistantHorizonSystem(18);
    this.scene.add(this.distantHorizon.group);
    this.stormFrontVisual = createStormFrontVisualSystem();
    this.scene.add(this.stormFrontVisual.group);
    this.seagullFlock = buildSeagullFlock(8);
    this.scene.add(this.seagullFlock.group);
    this.dolphinPod = buildDolphinPod(4);
    this.scene.add(this.dolphinPod.group);
    this.krakenTentacle = buildKrakenTeaserTentacle();
    this.scene.add(this.krakenTentacle.group);
    this.harpoonTetherRig = createHarpoonTetherRig();
    this.scene.add(this.harpoonTetherRig.group);

    this.rebuildActArena(this.act);
  }

  private setupInstancedParticles(): void {
    this.instBurstMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.instBurstMesh = new THREE.InstancedMesh(
      this.sharedBurstGeo,
      this.instBurstMat,
      this.maxInstBurst,
    );
    this.instBurstMesh.frustumCulled = false;
    this.instBurstMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    this.instSplinterMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.85,
      metalness: 0.05,
    });
    this.instSplinterMesh = new THREE.InstancedMesh(
      this.sharedSplinterGeo,
      this.instSplinterMat,
      this.maxInstSplinter,
    );
    this.instSplinterMesh.frustumCulled = false;
    this.instSplinterMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    this.tmpDummy.position.set(0, -999, 0);
    this.tmpDummy.scale.setScalar(0);
    this.tmpDummy.updateMatrix();

    this.instBurstPool = [];
    this.tmpColor.setHex(0xffb84d);
    for (let i = 0; i < this.maxInstBurst; i += 1) {
      this.instBurstPool.push({
        active: false,
        x: 0,
        y: -999,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        r: 1,
        g: 0.72,
        b: 0.3,
      });
      this.instBurstMesh.setMatrixAt(i, this.tmpDummy.matrix);
      this.instBurstMesh.setColorAt(i, this.tmpColor);
    }
    this.instBurstMesh.instanceMatrix.needsUpdate = true;
    if (this.instBurstMesh.instanceColor) this.instBurstMesh.instanceColor.needsUpdate = true;

    const oakPalette = [0x6e3f24, 0x8e5632, 0x4b2916];
    this.instSplinterPool = [];
    for (let i = 0; i < this.maxInstSplinter; i += 1) {
      this.instSplinterPool.push({
        active: false,
        x: 0,
        y: -999,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        ry: 0,
        rz: 0,
        rvx: 0,
        rvy: 0,
        rvz: 0,
        life: 0,
        maxLife: 1,
      });
      this.instSplinterMesh.setMatrixAt(i, this.tmpDummy.matrix);
      this.tmpColor.setHex(oakPalette[i % oakPalette.length]);
      this.instSplinterMesh.setColorAt(i, this.tmpColor);
    }
    this.instSplinterMesh.instanceMatrix.needsUpdate = true;
    if (this.instSplinterMesh.instanceColor) this.instSplinterMesh.instanceColor.needsUpdate = true;

    this.instProjMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.32,
      metalness: 0.48,
      emissive: 0x3f2612,
      emissiveIntensity: 0.46,
    });
    this.instProjMesh = new THREE.InstancedMesh(
      this.sharedBallGeo,
      this.instProjMat,
      this.maxInstProjectiles,
    );
    this.instProjMesh.frustumCulled = false;
    this.instProjMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.freeProjSlots = [];
    this.tmpColor.setHex(0xffffff);
    for (let i = this.maxInstProjectiles - 1; i >= 0; i -= 1) {
      this.freeProjSlots.push(i);
      this.instProjMesh.setMatrixAt(i, this.tmpDummy.matrix);
      this.instProjMesh.setColorAt(i, this.tmpColor);
    }
    this.instProjMesh.instanceMatrix.needsUpdate = true;
    if (this.instProjMesh.instanceColor) this.instProjMesh.instanceColor.needsUpdate = true;

    this.instFlotsamMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.84,
      metalness: 0.08,
    });
    this.instFlotsamMesh = new THREE.InstancedMesh(
      this.sharedFlotsamGeo,
      this.instFlotsamMat,
      this.maxInstFlotsam,
    );
    this.instFlotsamMesh.frustumCulled = false;
    this.instFlotsamMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const flotsamPalette = [0x6e3f24, 0x8e5932, 0x4b2c1a];
    for (let i = 0; i < this.maxInstFlotsam; i += 1) {
      this.instFlotsamMesh.setMatrixAt(i, this.tmpDummy.matrix);
      this.tmpColor.setHex(flotsamPalette[i % flotsamPalette.length]);
      this.instFlotsamMesh.setColorAt(i, this.tmpColor);
    }
    this.instFlotsamMesh.instanceMatrix.needsUpdate = true;
    if (this.instFlotsamMesh.instanceColor) this.instFlotsamMesh.instanceColor.needsUpdate = true;

    this.scene.add(this.instBurstMesh);
    this.scene.add(this.instSplinterMesh);
    this.scene.add(this.instProjMesh);
    this.scene.add(this.instFlotsamMesh);
  }

  private flushInstancedMatrixRange(
    mesh: THREE.InstancedMesh,
    minSlot: number,
    maxSlot: number,
  ): void {
    mesh.instanceMatrix.clearUpdateRanges();
    if (maxSlot >= minSlot) {
      mesh.instanceMatrix.addUpdateRange(minSlot * 16, (maxSlot - minSlot + 1) * 16);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  private refreshInstancedMeshOnRestore(mesh: THREE.InstancedMesh | undefined): void {
    if (!mesh) return;
    mesh.instanceMatrix.clearUpdateRanges();
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  private flushFoamBufferAttr(
    attr: THREE.BufferAttribute,
    activeCount: number,
    itemSize: number,
    minIdx = 0,
  ): void {
    attr.clearUpdateRanges();
    if (minIdx > 0 || activeCount < this.maxFoamParticles) {
      attr.addUpdateRange(minIdx * itemSize, (activeCount - minIdx) * itemSize);
    }
    attr.needsUpdate = true;
  }

  private acquireProjectileSlot(
    x: number,
    y: number,
    z: number,
    scale: number,
    colorHex: number,
  ): number | null {
    const slot = this.freeProjSlots.pop();
    if (slot === undefined) return null;
    this.tmpDummy.position.set(x, y, z);
    this.tmpDummy.rotation.set(0, 0, 0);
    this.tmpDummy.scale.setScalar(scale);
    this.tmpDummy.updateMatrix();
    this.instProjMesh.setMatrixAt(slot, this.tmpDummy.matrix);
    this.tmpColor.setHex(colorHex);
    this.instProjMesh.setColorAt(slot, this.tmpColor);
    if (slot < this.projDirtyMin) this.projDirtyMin = slot;
    if (slot > this.projDirtyMax) this.projDirtyMax = slot;
    if (slot < this.projColorMin) this.projColorMin = slot;
    if (slot > this.projColorMax) this.projColorMax = slot;
    this.instProjMesh.instanceMatrix.needsUpdate = true;
    this.projColorDirty = true;
    return slot;
  }

  private releaseProjectileSlot(slot: number): void {
    this.tmpDummy.position.set(0, -999, 0);
    this.tmpDummy.rotation.set(0, 0, 0);
    this.tmpDummy.scale.setScalar(0);
    this.tmpDummy.updateMatrix();
    this.instProjMesh.setMatrixAt(slot, this.tmpDummy.matrix);
    if (slot < this.projDirtyMin) this.projDirtyMin = slot;
    if (slot > this.projDirtyMax) this.projDirtyMax = slot;
    this.instProjMesh.instanceMatrix.needsUpdate = true;
    this.freeProjSlots.push(slot);
  }

  private pushProjectile(
    slot: number,
    scale: number,
    colorHex: number,
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    gravity: number,
    damage: number,
    crestBoosted: boolean,
    fromEnemy: boolean,
    ammo: AmmoType,
    life: number,
    appliesFrost = false,
  ): void {
    let proj = this.freeProjectileObjs.pop();
    if (!proj) {
      proj = {
        slot,
        scale,
        colorHex,
        x,
        y,
        z,
        vx,
        vy,
        vz,
        gravity,
        damage,
        crestBoosted,
        fromEnemy,
        ammo,
        life,
        trailX: new Float32Array(9),
        trailY: new Float32Array(9),
        trailZ: new Float32Array(9),
        trailHead: 1,
        trailCount: 1,
        appliesFrost,
      };
    } else {
      proj.slot = slot;
      proj.scale = scale;
      proj.colorHex = colorHex;
      proj.x = x;
      proj.y = y;
      proj.z = z;
      proj.vx = vx;
      proj.vy = vy;
      proj.vz = vz;
      proj.gravity = gravity;
      proj.damage = damage;
      proj.crestBoosted = crestBoosted;
      proj.fromEnemy = fromEnemy;
      proj.ammo = ammo;
      proj.life = life;
      proj.trailHead = 1;
      proj.trailCount = 1;
      proj.appliesFrost = appliesFrost;
    }
    proj.trailX[0] = x;
    proj.trailY[0] = y;
    proj.trailZ[0] = z;
    this.projectiles.push(proj);
  }

  private triggerFlashLight(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    intensity: number,
  ): void {
    if (!this.flashLight) return;
    if (intensity >= this.flashLightIntensity * 0.65) {
      this.flashLight.position.set(x, y, z);
      this.flashLight.color.setHex(colorHex);
      this.flashLightIntensity = Math.min(8.5, intensity);
      this.flashLight.intensity = this.flashLightIntensity;
    }
  }

  private setupFoamPointsSystem(): void {
    this.foamTexture = createFoamSpriteTexture();
    const count = this.maxFoamParticles;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const alphas = new Float32Array(count);

    this.foamPool = Array.from({ length: count }, () => ({
      active: false,
      x: 0,
      y: -999,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
      maxLife: 1,
      startSize: 1,
      endSize: 2,
      baseAlpha: 0.7,
      r: 0.9,
      g: 0.96,
      b: 1,
      gravity: 0,
      onWater: true,
    }));

    this.foamGeometry = new THREE.BufferGeometry();
    this.foamPosAttr = new THREE.BufferAttribute(positions, 3);
    this.foamColAttr = new THREE.BufferAttribute(colors, 3);
    this.foamSizeAttr = new THREE.BufferAttribute(sizes, 1);
    this.foamAlphaAttr = new THREE.BufferAttribute(alphas, 1);
    this.foamPosAttr.setUsage(THREE.DynamicDrawUsage);
    this.foamColAttr.setUsage(THREE.DynamicDrawUsage);
    this.foamSizeAttr.setUsage(THREE.DynamicDrawUsage);
    this.foamAlphaAttr.setUsage(THREE.DynamicDrawUsage);

    this.foamGeometry.setAttribute('position', this.foamPosAttr);
    this.foamGeometry.setAttribute('color', this.foamColAttr);
    this.foamGeometry.setAttribute('aSize', this.foamSizeAttr);
    this.foamGeometry.setAttribute('aAlpha', this.foamAlphaAttr);

    this.foamMaterial = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uMap: { value: this.foamTexture },
        uPixelRatio: { value: this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2) },
      },
      vertexShader: /* glsl */ `
        attribute float aSize;
        attribute float aAlpha;
        attribute vec3 color;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vColor = color;
          vAlpha = aAlpha;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          float dist = max(1.0, -mvPosition.z);
          gl_PointSize = clamp(aSize * uPixelRatio * (270.0 / dist), 1.5, 92.0);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          if (vAlpha <= 0.005) discard;
          vec4 tex = texture2D(uMap, gl_PointCoord);
          float alpha = tex.a * vAlpha;
          if (alpha <= 0.01) discard;
          gl_FragColor = vec4(vColor * tex.rgb, alpha);
        }
      `,
    });

    this.foamPoints = new THREE.Points(this.foamGeometry, this.foamMaterial);
    this.foamPoints.frustumCulled = false;
    this.foamPoints.renderOrder = 3;
    this.scene.add(this.foamPoints);
  }

  private emitFoam(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    life: number,
    startSize: number,
    endSize: number,
    alpha: number,
    r: number,
    g: number,
    b: number,
    gravity = 0,
    onWater = false,
  ): void {
    const limit = Math.max(1, Math.min(this.maxFoamParticles, this.activeFoamLimit));
    const idx = this.foamCursor % limit;
    const p = this.foamPool[idx];
    this.foamCursor = (this.foamCursor + 1) % limit;
    p.active = true;
    p.x = x;
    p.y = y;
    p.z = z;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.life = life;
    p.maxLife = life;
    p.startSize = startSize;
    p.endSize = endSize;
    p.baseAlpha = alpha;
    p.r = r;
    p.g = g;
    p.b = b;
    p.gravity = gravity;
    p.onWater = onWater;
    if (this.foamColAttr) {
      const col = this.foamColAttr.array as Float32Array;
      const i3 = idx * 3;
      col[i3] = r;
      col[i3 + 1] = g;
      col[i3 + 2] = b;
      this.foamColorDirty = true;
    }
    this.foamHasGpuData = true;
  }

  private rebuildActArena(actId: ActId): void {
    const isDlcSea = this.activeSeaId.startsWith('dlc');
    const actSpec = isDlcSea ? DLC_SEA_SPECS[this.activeSeaId as DlcSeaId] : ACT_SPECS[actId];
    const pal = actSpec.palette;

    const genMods = this.activeGeneratedContract
      ? computeGeneratedContractMods(this.activeGeneratedContract)
      : null;

    this.stormBaseBgColor.setHex(pal.bgColor);
    this.stormBaseFogColor.setHex(pal.fogColor);
    this.stormBaseFogDensity = Number(
      (pal.fogDensity * 0.96 * (genMods?.fogDensityMult ?? 1)).toFixed(5),
    );

    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.setHex(pal.bgColor);
    } else {
      this.scene.background = new THREE.Color(pal.bgColor);
    }
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setHex(pal.fogColor);
      this.scene.fog.density = this.stormBaseFogDensity;
    } else {
      this.scene.fog = new THREE.FogExp2(pal.fogColor, this.stormBaseFogDensity);
    }
    this.hemiLight.color.setHex(pal.hemiSky);
    this.hemiLight.groundColor.setHex(pal.hemiGround);
    this.sunLight.color.setHex(pal.sunLightColor);
    this.oceanCtrl.setActTheme(actId, pal);
    this.parallaxEnv.setBiomeTheme(pal);

    this.baseActWaveHeight = actSpec.waveHeight;
    this.baseActWindSpeed = actSpec.windSpeed;
    const wSpec = WEATHER_SPECS[this.weather];
    this.seaParams.waveHeight = Number((this.baseActWaveHeight * wSpec.waveMult).toFixed(2));
    this.seaParams.windSpeed = Number((this.baseActWindSpeed * wSpec.windMult * (genMods?.windMult ?? 1)).toFixed(2));
    this.seaParams.windAngle = actSpec.windAngle;

    const arenaKey = `${actId}_${this.activeSeaId}_${this.ownedDlcTools.join(',')}`;
    if (this.builtArenaKey === arenaKey && this.headlands.length > 0) {
      const activePreset = GRAPHICS_PRESETS[this.graphicsQuality] ?? GRAPHICS_PRESETS.high;
      for (const h of this.headlands) {
        h.setBeamVisible?.(activePreset.lighthouseBeams >= 2);
      }
      return;
    }
    this.builtArenaKey = arenaKey;

    for (const h of this.headlands) this.removeAndDispose(h.group);
    this.headlands = [];
    this.headlandObstacles = [];
    this.shoalSpots = [];
    this.litShoalIndices.clear();
    let shoalIndex = 0;
    this.lighthouseCenter = null;
    for (let i = 0; i < actSpec.headlands.length; i += 1) {
      const hSpec = actSpec.headlands[i];
      const built = buildEngravedHeadland(
        hSpec.x,
        hSpec.z,
        hSpec.lighthouse,
        actId === 3 || this.activeSeaId === 'dlc2',
      );
      this.scene.add(built.group);
      this.headlands.push(built);
      this.headlandObstacles.push({ x: hSpec.x, z: hSpec.z, radius: 12.2 });
      if (hSpec.lighthouse) {
        this.lighthouseCenter = { x: hSpec.x, z: hSpec.z };
      } else {
        this.shoalSpots.push({
          index: shoalIndex,
          x: hSpec.x,
          z: hSpec.z,
          headlandIdx: i,
        });
        shoalIndex += 1;
      }
    }
    const activePreset = GRAPHICS_PRESETS[this.graphicsQuality] ?? GRAPHICS_PRESETS.high;
    for (const h of this.headlands) {
      h.setBeamVisible?.(activePreset.lighthouseBeams >= 2);
    }

    if (this.lighthouseRelic) {
      this.removeAndDispose(this.lighthouseRelic.built.group);
      this.lighthouseRelic = null;
    }
    const relicPos = getLighthouseRelicPosition(actSpec.headlands);
    if (relicPos) {
      const builtRelic = buildRelicBuoy();
      builtRelic.group.position.set(relicPos.x, 0, relicPos.z);
      this.scene.add(builtRelic.group);
      this.lighthouseRelic = {
        x: relicPos.x,
        z: relicPos.z,
        built: builtRelic,
        collected: false,
      };
    }

    if (this.beamBellProp) {
      this.removeAndDispose(this.beamBellProp.built.group);
      this.beamBellProp = null;
    }
    const bellPos = getBeamBellPosition(actSpec.headlands, actSpec.whirlpools);
    if (bellPos) {
      const builtBell = buildSunkenBellBuoy();
      builtBell.group.position.set(bellPos.x, 0, bellPos.z);
      this.scene.add(builtBell.group);
      this.beamBellProp = {
        x: bellPos.x,
        z: bellPos.z,
        built: builtBell,
        completed: false,
      };
    }

    if (this.fogHulkProp) {
      this.removeAndDispose(this.fogHulkProp.built.group);
      this.fogHulkProp = null;
    }
    const hulkPos = getFogHulkPosition(actSpec.headlands, actSpec.whirlpools);
    const builtHulk = buildSunkenHulk();
    builtHulk.group.position.set(hulkPos.x, 0, hulkPos.z);
    this.scene.add(builtHulk.group);
    this.fogHulkProp = {
      x: hulkPos.x,
      z: hulkPos.z,
      built: builtHulk,
      completed: false,
    };

    if (this.stormBuoyProp) {
      this.removeAndDispose(this.stormBuoyProp.built.group);
      this.stormBuoyProp = null;
    }
    const stormPos = getStormBuoyPosition(actSpec.headlands, actSpec.whirlpools);
    const builtStorm = buildStormConductorBuoy();
    builtStorm.group.position.set(stormPos.x, 0, stormPos.z);
    this.scene.add(builtStorm.group);
    this.stormBuoyProp = {
      x: stormPos.x,
      z: stormPos.z,
      built: builtStorm,
      completed: false,
    };

    if (this.reefChestProp) {
      this.removeAndDispose(this.reefChestProp.built.group);
      this.reefChestProp = null;
    }
    const chestPos = getReefChestPosition(actSpec.headlands, actSpec.whirlpools);
    if (chestPos) {
      const builtChest = buildSunkenReefChest();
      builtChest.group.position.set(chestPos.x, 0, chestPos.z);
      this.scene.add(builtChest.group);
      this.reefChestProp = {
        x: chestPos.x,
        z: chestPos.z,
        built: builtChest,
        completed: false,
      };
    }

    if (this.castawaySwimmer) {
      this.removeAndDispose(this.castawaySwimmer.built.group);
      this.castawaySwimmer = null;
    }
    const swimAnchor = this.isClearOfHeadlands(13.5, -4.5, 5, true)
      ? { x: 13.5, z: -4.5 }
      : chestPos
        ? { x: chestPos.x + 4.5, z: chestPos.z + 3.5 }
        : { x: -12, z: -8 };
    const builtSwimmer = buildSwimmerCharacter();
    builtSwimmer.group.position.set(swimAnchor.x, 0, swimAnchor.z);
    this.scene.add(builtSwimmer.group);
    this.castawaySwimmer = {
      anchorX: swimAnchor.x,
      anchorZ: swimAnchor.z,
      built: builtSwimmer,
    };

    for (const sb of this.shadowStraitBuoys) this.removeAndDispose(sb.built.group);
    this.shadowStraitBuoys = [];
    this.litShadowStraitIndices.clear();
    const straitPosList = getShadowStraitBuoys(actSpec.headlands, actSpec.whirlpools);
    for (const sp of straitPosList) {
      const builtStrait = buildShadowStraitBuoy();
      builtStrait.group.position.set(sp.x, 0, sp.z);
      this.scene.add(builtStrait.group);
      this.shadowStraitBuoys.push({
        index: sp.index,
        x: sp.x,
        z: sp.z,
        built: builtStrait,
      });
    }

    if (this.stormRiftProp) {
      this.removeAndDispose(this.stormRiftProp.built.group);
      this.stormRiftProp = null;
    }
    const riftPos = getStormRiftPosition(actSpec.headlands, actSpec.whirlpools);
    const builtRift = buildStormRiftPillar();
    builtRift.group.position.set(riftPos.x, 0, riftPos.z);
    this.scene.add(builtRift.group);
    this.stormRiftProp = {
      x: riftPos.x,
      z: riftPos.z,
      built: builtRift,
      completed: false,
    };

    for (const rn of this.retroSecretNodes) this.removeAndDispose(rn.built.group);
    this.retroSecretNodes = [];
    if (!isDlcSea) {
      for (const rId of RETRO_SECRET_IDS) {
        const spec = RETRO_SECRET_SPECS[rId];
        if (spec.actId === actId && this.ownedDlcTools.includes(spec.requiredTool)) {
          const built = buildStormConductorBuoy();
          built.group.position.set(spec.x, 0, spec.z);
          built.setHighlight?.(true);
          this.scene.add(built.group);
          this.retroSecretNodes.push({
            id: rId,
            x: spec.x,
            z: spec.z,
            built,
            collected: false,
          });
        }
      }
    }

    for (const dn of this.dlcSecretNodes) this.removeAndDispose(dn.built.group);
    this.dlcSecretNodes = [];
    if (isDlcSea) {
      for (const dId of DLC_SECRET_IDS) {
        const spec = DLC_SECRET_SPECS[dId];
        if (spec.seaId === this.activeSeaId) {
          const built = buildSunkenBellBuoy();
          built.group.position.set(spec.x, 0, spec.z);
          built.setHighlight?.(true);
          this.scene.add(built.group);
          this.dlcSecretNodes.push({
            id: dId,
            x: spec.x,
            z: spec.z,
            built,
            collected: false,
          });
        }
      }
    }

    for (const wp of this.whirlpools) this.removeAndDispose(wp.built.group);
    this.whirlpools = [];
    for (const [wx, wz] of actSpec.whirlpools) {
      const built = buildWhirlpoolVortex(16);
      built.group.position.set(wx, 0, wz);
      this.scene.add(built.group);
      this.whirlpools.push({ x: wx, z: wz, built, coreDamageCd: 0 });
    }
    this.oceanCtrl.setHazards(this.headlandObstacles, this.whirlpools);
  }

  private setupPlayerAndFleet(): void {
    this.playerBuilt = buildCorsairShip({
      isEnemy: false,
      scale: 1,
      crestId: this.equippedCrest,
    });
    this.playerBuilt.setUpgradeTier(getTotalUpgradeLevel(this.upgrades));
    this.playerBuilt.setShipLoadoutStyle?.(
      this.shipClass,
      this.equippedFigurehead,
      this.equippedHullModule,
    );
    this.sternLight = new THREE.PointLight(0xffb454, 1.9, 13, 2);
    this.sternLight.position.set(0, 2.85, 3.85);
    this.sternLight.matrixAutoUpdate = false;
    this.sternLight.updateMatrix();
    this.playerBuilt.visualBody.add(this.sternLight);
    this.scene.add(this.playerBuilt.root);
    this.setupPlayerAnimationMixer();
    this.spawnEnemiesForDifficulty();
    this.spawnArenaBarrels();
  }

  private setupPlayerAnimationMixer(): void {
    this.playerMixer?.stopAllAction();
    if (this.playerBuilt?.visualBody) {
      this.playerMixer?.uncacheRoot(this.playerBuilt.visualBody);
    }
    this.playerMixer = new THREE.AnimationMixer(this.playerBuilt.visualBody);
    this.playerAnimActions = {};

    const makeQuatTrack = (
      nodeName: string,
      times: number[],
      eulers: Array<[number, number, number]>,
    ): THREE.QuaternionKeyframeTrack => {
      const values: number[] = [];
      const q = new THREE.Quaternion();
      const e = new THREE.Euler();
      for (const [rx, ry, rz] of eulers) {
        e.set(rx, ry, rz);
        q.setFromEuler(e);
        values.push(q.x, q.y, q.z, q.w);
      }
      return new THREE.QuaternionKeyframeTrack(`${nodeName}.quaternion`, times, values);
    };

    const idleClip = new THREE.AnimationClip('idle', 4.0, [
      makeQuatTrack('rigPivot', [0, 1.0, 2.0, 3.0, 4.0], [
        [0, 0, -0.012],
        [0.006, 0, 0.012],
        [0, 0, 0.014],
        [-0.006, 0, -0.01],
        [0, 0, -0.012],
      ]),
      makeQuatTrack('sailPivot', [0, 2.0, 4.0], [
        [0, -0.014, 0],
        [0, 0.014, 0],
        [0, -0.014, 0],
      ]),
      makeQuatTrack('helmPivot', [0, 2.0, 4.0], [
        [0, 0, -0.08],
        [0, 0, 0.08],
        [0, 0, -0.08],
      ]),
      makeQuatTrack('pennantPivot', [0, 1.0, 2.0, 3.0, 4.0], [
        [0, -0.08, 0],
        [0.02, 0.09, 0],
        [0, -0.07, 0],
        [-0.02, 0.08, 0],
        [0, -0.08, 0],
      ]),
    ]);

    const sailClip = new THREE.AnimationClip('sail', 2.4, [
      makeQuatTrack('rigPivot', [0, 0.6, 1.2, 1.8, 2.4], [
        [0.01, 0, -0.022],
        [0.016, 0, 0.02],
        [0.01, 0, 0.024],
        [0.005, 0, -0.018],
        [0.01, 0, -0.022],
      ]),
      makeQuatTrack('sailPivot', [0, 1.2, 2.4], [
        [0, -0.032, 0],
        [0, 0.032, 0],
        [0, -0.032, 0],
      ]),
      makeQuatTrack('helmPivot', [0, 0.8, 1.6, 2.4], [
        [0, 0, -0.15],
        [0, 0, 0.16],
        [0, 0, -0.12],
        [0, 0, -0.15],
      ]),
      makeQuatTrack('pennantPivot', [0, 0.6, 1.2, 1.8, 2.4], [
        [0, -0.18, 0],
        [0.03, 0.2, 0],
        [0, -0.19, 0],
        [-0.03, 0.18, 0],
        [0, -0.18, 0],
      ]),
    ]);

    const combatClip = new THREE.AnimationClip('combat', 1.6, [
      makeQuatTrack('rigPivot', [0, 0.4, 0.8, 1.2, 1.6], [
        [0.014, 0, -0.034],
        [-0.012, 0, 0.034],
        [0.016, 0, 0.028],
        [-0.01, 0, -0.03],
        [0.014, 0, -0.034],
      ]),
      makeQuatTrack('sailPivot', [0, 0.8, 1.6], [
        [0, -0.048, 0],
        [0, 0.048, 0],
        [0, -0.048, 0],
      ]),
      makeQuatTrack('helmPivot', [0, 0.4, 0.8, 1.2, 1.6], [
        [0, 0, -0.32],
        [0, 0, 0.34],
        [0, 0, -0.26],
        [0, 0, 0.28],
        [0, 0, -0.32],
      ]),
      makeQuatTrack('pennantPivot', [0, 0.4, 0.8, 1.2, 1.6], [
        [0, -0.25, 0],
        [0.04, 0.26, 0],
        [0, -0.24, 0],
        [-0.04, 0.25, 0],
        [0, -0.25, 0],
      ]),
    ]);

    const surgeClip = new THREE.AnimationClip('surge', 1.0, [
      makeQuatTrack('rigPivot', [0, 0.25, 0.5, 0.75, 1.0], [
        [0.035, 0, -0.045],
        [-0.028, 0, 0.045],
        [0.032, 0, 0.038],
        [-0.025, 0, -0.04],
        [0.035, 0, -0.045],
      ]),
      makeQuatTrack('sailPivot', [0, 0.5, 1.0], [
        [0.02, -0.06, 0],
        [-0.015, 0.06, 0],
        [0.02, -0.06, 0],
      ]),
      makeQuatTrack('helmPivot', [0, 0.5, 1.0], [
        [0, 0, -0.42],
        [0, 0, 0.42],
        [0, 0, -0.42],
      ]),
      makeQuatTrack('pennantPivot', [0, 0.25, 0.5, 0.75, 1.0], [
        [0, -0.34, 0],
        [0.06, 0.36, 0],
        [0, -0.34, 0],
        [-0.06, 0.36, 0],
        [0, -0.34, 0],
      ]),
    ]);

    this.playerAnimActions = {
      idle: this.playerMixer.clipAction(idleClip),
      sail: this.playerMixer.clipAction(sailClip),
      combat: this.playerMixer.clipAction(combatClip),
      surge: this.playerMixer.clipAction(surgeClip),
    };
    this.activePlayerAnim = 'idle';
    this.playerAnimActions.idle?.play();
  }

  private spawnArenaBarrels(): void {
    for (const prop of this.floatingProps) {
      this.removeAndDispose(prop.built.group);
    }
    this.floatingProps = [];
    const barrelPositions = this.activeSeaId.startsWith('dlc')
      ? DLC_SEA_SPECS[this.activeSeaId as DlcSeaId].barrels
      : ACT_SPECS[this.act].barrels;
    for (const [bx, bz] of barrelPositions) {
      this.spawnProp('barrel', bx, bz);
    }
  }

  private spawnProp(kind: FloatingPropKind, x: number, z: number): void {
    const built = buildFloatingProp(kind);
    built.group.position.set(x, this.sampleOceanY(x, z), z);
    this.scene.add(built.group);
    this.floatingProps.push({
      id: this.propIdSeq++,
      kind,
      x,
      z,
      built,
      alive: true,
    });
  }

  private createStubBuiltForSpecial(
    root: THREE.Group,
    visualBody: THREE.Group,
    lanternWorldTarget: THREE.Object3D,
    setHitFlash: (a: number) => void,
    setTelegraphFlash: (a: number) => void,
    onUpdate: (time: number) => void,
  ): BuiltShip {
    const emptyMesh = new THREE.Mesh();
    return {
      root,
      visualBody,
      shadowDisc: emptyMesh,
      sailMesh: emptyMesh,
      extraSailMeshes: [],
      pennantMesh: emptyMesh,
      lanternGlowMesh: emptyMesh,
      lanternWorldTarget,
      mastTopTarget: lanternWorldTarget,
      mastTopLocalY: 6,
      crestAuraMesh: emptyMesh,
      cannonMuzzlesPort: [],
      cannonMuzzlesStbd: [],
      setSailAmount: () => undefined,
      setCrestGlow: () => undefined,
      setSailDamaged: () => undefined,
      setUpgradeTier: () => undefined,
      setAbilityVfx: () => undefined,
      setHitFlash,
      setTelegraphFlash,
      updateAnimation(time: number) {
        onUpdate(time);
      },
    };
  }

  private createEnemyShip(params: {
    id: number;
    archetype: EnemyArchetype;
    dlcKind?: DlcBestiaryId;
    ngPlusAffix?: NgPlusAffixId | null;
    isContractTarget?: boolean;
    isShadowFlagship?: boolean;
    scale: number;
    x: number;
    z: number;
    hp: number;
    speed: number;
    orbitRadius: number;
    orbitAngle: number;
    fireTimer: number;
  }): EnemyShip {
    const isBoss = params.archetype === 'boss';
    let built: BuiltShip;
    let fort: BuiltSeaFortress | undefined;
    let kraken: BuiltKrakenBoss | undefined;

    const initY = this.sampleOceanY(params.x, params.z);
    if (params.archetype === 'seafort') {
      fort = buildSeaFortress();
      fort.root.position.set(params.x, initY, params.z);
      this.scene.add(fort.root);
      built = this.createStubBuiltForSpecial(
        fort.root,
        fort.visualBody,
        fort.lanternWorldTarget,
        (a) => fort?.setHitFlash(a),
        (a) => fort?.setTelegraphFlash(a),
        (time) => fort?.update(time, this.ship.x, this.ship.z),
      );
    } else if (params.archetype === 'kraken') {
      kraken = buildKrakenBoss();
      kraken.root.position.set(params.x, initY, params.z);
      this.scene.add(kraken.root);
      built = this.createStubBuiltForSpecial(
        kraken.root,
        kraken.visualBody,
        kraken.lanternWorldTarget,
        (a) => kraken?.setHitFlash(a),
        (a) => kraken?.setTelegraphFlash(a),
        (time) => kraken?.update(time),
      );
    } else {
      built = buildCorsairShip({
        isEnemy: true,
        isBoss,
        archetype: params.archetype,
        actId: this.act,
        scale: params.scale,
      });
      if (params.ngPlusAffix) {
        built.setNgPlusAffix?.(params.ngPlusAffix);
      }
      built.root.position.set(params.x, initY, params.z);
      this.scene.add(built.root);
    }

    const shielded =
      params.archetype === 'wraith' ||
      params.archetype === 'kraken' ||
      params.dlcKind === 'chilledThrone' ||
      params.dlcKind === 'saltCrust';
    return {
      id: params.id,
      archetype: params.archetype,
      dlcKind: params.dlcKind,
      ngPlusAffix: params.ngPlusAffix ?? null,
      bossPhase3: false,
      isContractTarget: params.isContractTarget,
      isShadowFlagship: params.isShadowFlagship,
      isBoss,
      bossEnraged: false,
      shieldBroken: !shielded,
      scale: params.scale,
      built,
      fort,
      kraken,
      x: params.x,
      z: params.z,
      heading: normalizeAngle(-params.orbitAngle),
      speed: params.speed,
      currentSpeed: params.speed,
      orbitRadius: params.orbitRadius,
      orbitAngle: params.orbitAngle,
      hp: params.hp,
      maxHp: params.hp,
      fireTimer: params.fireTimer,
      telegraphTimer: 0,
      specialTimer:
        params.archetype === 'healer'
          ? 4.2
          : params.archetype === 'fireship'
            ? 0.25
            : params.archetype === 'kraken'
              ? 6.2
              : 2.5,
      playerCollisionCooldown: 0,
      sailDebuffTimer: 0,
      crewDebuffTimer: 0,
      armorRendTimer: 0,
      whirlpoolDamageCd: 0,
      alive: true,
      hitFlash: 0,
      squashY: 1,
      squashVel: 0,
      pitch: 0,
      roll: 0,
      burnTimer: 0,
      burnDps: 5,
      burnTickAccum: 0,
      lightningBurnTimer: 0,
      lightningCharred: false,
      fireSpawnTimer: 0,
      wakeTimer: Math.random() * 0.12,
      surfaceY: 0,
    };
  }

  private refreshCachedModifiers(): void {
    this.cachedRelicMods = computeRelicModifiers(this.activeRelics);
    this.cachedMutatorMods = computeEndlessMutatorModifiers(this.activeMutators);
    this.cachedContractMods = computeContractModifiers(this.activeContracts);
    this.cachedSynergies = computeActiveSynergies(this.activeTavernOfficers);
  }

  private recomputePlayerStats(): void {
    this.refreshCachedModifiers();
    const base = computePlayerStats(
      this.difficulty,
      this.upgrades,
      this.activeOfficers,
      this.activeContracts,
      {
        shipClass: this.shipClass,
        figurehead: this.equippedFigurehead,
        hullModule: this.equippedHullModule,
        crestId: this.equippedCrest,
        perks: this.unlockedPerks,
        morale: this.morale,
      },
    );
    const relicMods = this.cachedRelicMods;
    const mutMods = this.cachedMutatorMods;
    const genMods = this.activeGeneratedContract
      ? computeGeneratedContractMods(this.activeGeneratedContract)
      : null;

    // 9 Tavern Officers + Vexmore + 5 Pair Synergies
    const tav = new Set(this.activeTavernOfficers);
    const syns = new Set(this.cachedSynergies);
    let tavDamageMult = 1;
    let tavReloadMult = 1;
    let tavSpeedMult = 1;
    let tavGoldMult = 1;
    let tavRamMult = 1;
    let tavHeadwindBoost = 0;
    let tavRageMult = 1;
    let tavArmorPierce = 0;
    let tavObsReduction = 0;

    if (tav.has('haldor')) tavDamageMult *= 1.08;
    if (tav.has('depthChild')) tavHeadwindBoost += 0.14;
    if (tav.has('marlo')) tavGoldMult *= 1.18;
    if (tav.has('eyeAstronomer')) tavDamageMult *= 1.06;
    if (tav.has('ingrid')) tavSpeedMult *= 1.07;
    if (tav.has('askold')) tavRageMult *= 1.22;
    if (tav.has('pierce')) tavRamMult *= 1.15;
    if (tav.has('veil')) tavReloadMult *= 0.94;
    if (tav.has('petrel')) tavRageMult *= 1.25;
    if (tav.has('vexmoreGhost')) {
      tavDamageMult *= 1.12;
      tavArmorPierce += 0.18;
    }

    if (syns.has('lighthouseSalvo')) tavDamageMult *= 1.1;
    if (syns.has('stormRam')) tavRamMult *= 1.25;
    if (syns.has('ghostDrift')) tavSpeedMult *= 1.08;
    if (syns.has('marloBattery')) {
      tavReloadMult *= 0.9;
      tavGoldMult *= 1.2;
    }
    if (syns.has('stormChild')) tavSpeedMult *= 1.08;

    // DLC Tools passive bonuses
    for (const toolId of this.ownedDlcTools) {
      const tSpec = DLC_TOOL_SPECS[toolId];
      if (!tSpec) continue;
      tavRamMult *= tSpec.ramMultBonus;
      tavObsReduction += tSpec.obstacleDamageReduction;
    }

    const moraleSurgeReload = this.morale >= 80 ? 0.9 : 1.0;
    if (this.morale < 65) {
      this.highMoraleAnnounced = false;
    } else if (this.mode === 'playing' && this.morale >= 80 && !this.highMoraleAnnounced) {
      this.highMoraleAnnounced = true;
      this.setCallout(this.et()[getBattleStoryDirectiveKey('moraleSurge')], 3.0);
    }

    this.playerStats = {
      ...base,
      damageMult: Number(
        (
          base.damageMult *
          this.merchantBuffs.damageMult *
          relicMods.damageBonusMult *
          mutMods.damageMult *
          tavDamageMult
        ).toFixed(2),
      ),
      reloadTime: Number(
        Math.max(
          0.55,
          base.reloadTime *
            this.merchantBuffs.reloadMult *
            mutMods.reloadMult *
            moraleSurgeReload *
            tavReloadMult *
            (genMods?.reloadMult ?? 1),
        ).toFixed(2),
      ),
      speedMult: Number(
        (
          base.speedMult *
          this.merchantBuffs.speedMult *
          relicMods.speedBonusMult *
          mutMods.speedMult *
          tavSpeedMult *
          (genMods?.speedMult ?? 1)
        ).toFixed(2),
      ),
      burnDamageMult: Number((base.burnDamageMult * this.merchantBuffs.splashBurnMult).toFixed(2)),
      ramBonusMult: Number((base.ramBonusMult * relicMods.ramBonusMult * tavRamMult).toFixed(2)),
      headwindBoost: Number(Math.min(1, base.headwindBoost + tavHeadwindBoost).toFixed(2)),
      rageGainMult: Number((base.rageGainMult * tavRageMult).toFixed(2)),
      armorPierceBonus: Number(Math.min(1, base.armorPierceBonus + tavArmorPierce).toFixed(2)),
      obstacleDamageReduction: Number(
        Math.min(0.8, base.obstacleDamageReduction + tavObsReduction).toFixed(2),
      ),
      doubloonGainMult: Number(
        (
          base.doubloonGainMult *
          relicMods.doubloonBonusMult *
          mutMods.doubloonMult *
          this.waveGoldBonusMult *
          tavGoldMult *
          (genMods?.enemyDoubloonMult ?? 1)
        ).toFixed(2),
      ),
      surgeCooldown: Number((base.surgeCooldown * relicMods.cooldownMult).toFixed(2)),
    };
  }

  private spawnPooledSmokePuff(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    life: number,
    baseScale: number,
    colorHex: number,
  ): void {
    let sp = this.smokePuffPool.pop();
    const rotY = (Math.random() - 0.5) * 1.4;
    const rotX = (Math.random() - 0.5) * 0.9;
    if (!sp) {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.sharedSmokeGeo, mat);
      this.scene.add(mesh);
      sp = { mesh, mat, vx, vy, vz, rotY, rotX, life, maxLife: life, baseScale };
    } else {
      sp.mat.color.setHex(colorHex);
      sp.mat.opacity = 0.62;
      sp.vx = vx;
      sp.vy = vy;
      sp.vz = vz;
      sp.rotY = rotY;
      sp.rotX = rotX;
      sp.life = life;
      sp.maxLife = life;
      sp.baseScale = baseScale;
      sp.mesh.visible = true;
    }
    sp.mesh.position.set(x, y, z);
    sp.mesh.rotation.set(Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28);
    sp.mesh.scale.setScalar(baseScale);
    this.smokePuffs.push(sp);
  }

  private releaseSmokePuff(sp: SmokePuff3D): void {
    sp.mesh.visible = false;
    if (this.smokePuffPool.length < 64) {
      this.smokePuffPool.push(sp);
    } else {
      this.scene.remove(sp.mesh);
      sp.mat.dispose();
    }
  }

  private acquireMortarBeacon3D(x: number, y: number, z: number, radius: number): MortarBeacon3D {
    let beacon = this.mortarBeaconPool.pop();
    if (!beacon) {
      const mat = createMortarBeaconShaderMaterial();
      const mesh = new THREE.Mesh(this.sharedMortarDiscGeo, mat);
      this.scene.add(mesh);
      beacon = { mesh, mat };
    } else {
      beacon.mesh.visible = true;
    }
    beacon.mesh.position.set(x, y, z);
    beacon.mesh.scale.setScalar(radius);
    beacon.mat.uniforms.uTime.value = this.elapsed;
    beacon.mat.uniforms.uProgress.value = 0;
    return beacon;
  }

  private releaseMortarBeacon3D(beacon: MortarBeacon3D | null): void {
    if (!beacon) return;
    beacon.mesh.visible = false;
    if (this.mortarBeaconPool.length < 12) {
      this.mortarBeaconPool.push(beacon);
    } else {
      this.scene.remove(beacon.mesh);
      beacon.mat.dispose();
    }
  }

  private removeAndDispose(obj: THREE.Object3D | null | undefined): void {
    if (!obj) return;
    this.scene.remove(obj);
    disposeObject3D(obj);
  }

  private spawnOilSlick(x: number, z: number, radius: number, ignited = false): void {
    const life = ignited ? 7.5 : 16;
    const maxLife = ignited ? 7.5 : 16;
    const igniteTimer = ignited ? 6.0 : 0;
    if (this.oilSlicks.length >= 14) {
      let oldestIdx = 0;
      let minLife = this.oilSlicks[0].life;
      for (let i = 1; i < this.oilSlicks.length; i += 1) {
        if (this.oilSlicks[i].life < minLife) {
          minLife = this.oilSlicks[i].life;
          oldestIdx = i;
        }
      }
      const slot = this.oilSlicks[oldestIdx];
      slot.x = x;
      slot.z = z;
      slot.radius = radius;
      slot.life = life;
      slot.maxLife = maxLife;
      slot.ignited = ignited;
      slot.igniteTimer = igniteTimer;
      slot.tickAccum = 0;
      return;
    }
    this.oilSlicks.push({
      x,
      z,
      radius,
      life,
      maxLife,
      ignited,
      igniteTimer,
      tickAccum: 0,
    });
  }

  private findAliveEnemyById(id: number | null): EnemyShip | null {
    if (id === null) return null;
    for (let i = 0; i < this.enemies.length; i += 1) {
      const e = this.enemies[i];
      if (e.alive && e.id === id) return e;
    }
    return null;
  }

  private findFirstAliveBoss(): EnemyShip | null {
    for (let i = 0; i < this.enemies.length; i += 1) {
      const e = this.enemies[i];
      if (e.alive && e.isBoss) return e;
    }
    return null;
  }

  private hasAliveEnemy(): boolean {
    for (let i = 0; i < this.enemies.length; i += 1) {
      if (this.enemies[i].alive) return true;
    }
    return false;
  }

  private countAliveEnemies(): number {
    let count = 0;
    for (let i = 0; i < this.enemies.length; i += 1) {
      if (this.enemies[i].alive) count += 1;
    }
    return count;
  }

  private isClearOfHeadlands(
    x: number,
    z: number,
    clearance: number,
    includeObstacleRadius = false,
  ): boolean {
    for (let i = 0; i < this.headlandObstacles.length; i += 1) {
      const obs = this.headlandObstacles[i];
      const dx = x - obs.x;
      const dz = z - obs.z;
      const minDist = includeObstacleRadius ? obs.radius + clearance : clearance;
      if (dx * dx + dz * dz <= minDist * minDist) return false;
    }
    return true;
  }

  private igniteOilSlicks(x: number, z: number, triggerRadius: number): boolean {
    let ignitedAny = false;
    for (const slick of this.oilSlicks) {
      if (slick.ignited) continue;
      const dx = slick.x - x;
      const dz = slick.z - z;
      const r = slick.radius + triggerRadius;
      if (dx * dx + dz * dz <= r * r) {
        slick.ignited = true;
        slick.igniteTimer = 5.8;
        slick.life = Math.max(slick.life, 6.0);
        ignitedAny = true;
        const sy = this.sampleOceanY(slick.x, slick.z);
        this.spawnBurst(slick.x, sy + 1.2, slick.z, 0xff6228, 12);
        this.spawnRing(slick.x, sy + 0.5, slick.z, '#FF7B2E', slick.radius, 0.5);
        this.spawnFloatingText(slick.x, sy + 4.4, slick.z, this.et().combatOilIgnite, '#FF9E44', 1.15);
      }
    }
    if (ignitedAny) {
      this.audio.playFireShot();
      this.setCallout(this.et().barkOilIgnite, 3.0, 'gunner');
    }
    return ignitedAny;
  }

  private spawnEscortConvoy(): void {
    if (this.escortConvoy) {
      this.removeAndDispose(this.escortConvoy.built.root);
      this.escortConvoy = null;
    }
    const cx = Math.max(-88, Math.min(88, this.ship.x - Math.sin(this.ship.heading) * 18 - 14));
    const cz = Math.max(-88, Math.min(88, this.ship.z + Math.cos(this.ship.heading) * 18 + 10));
    const built = buildCorsairShip({
      isEnemy: false,
      archetype: 'healer',
      isConvoyEscort: true,
      scale: 0.94,
    });
    const cy = this.sampleOceanY(cx, cz);
    built.root.position.set(cx, cy, cz);
    this.scene.add(built.root);
    this.escortConvoy = {
      x: cx,
      z: cz,
      heading: this.ship.heading,
      speed: 4.9,
      hp: 165,
      maxHp: 165,
      built,
      alive: true,
      hitFlash: 0,
    };
    this.setCallout(this.et().calloutConvoySpawned, 3.8, 'bosun');
  }

  public chooseSeaRoute(routeId: SeaRouteId): void {
    this.activeEncounterModal = null;
    this.routeChoices = [];
    this.waveGoldBonusMult = 1;
    this.audio.playUiClick();

    if (routeId === 'calmChannel') {
      const wSpec = WEATHER_SPECS.calm;
      this.weather = 'calm';
      this.weatherTimer = 38;
      this.seaParams = {
        ...this.seaParams,
        waveHeight: Number((this.baseActWaveHeight * wSpec.waveMult).toFixed(2)),
        windSpeed: Number((this.baseActWindSpeed * wSpec.windMult).toFixed(2)),
      };
      this.hullHp = Math.min(this.hullMaxHp, this.hullHp + Math.round(this.hullMaxHp * 0.22));
      this.morale = Math.min(100, this.morale + 15);
      this.recomputePlayerStats();
      this.spawnMerchantSite();
    } else if (routeId === 'smugglerReefs') {
      const rx1 = Math.max(-96, Math.min(96, this.ship.x + 34));
      const rz1 = Math.max(-96, Math.min(96, this.ship.z - 28));
      const rx2 = Math.max(-96, Math.min(96, this.ship.x - 36));
      const rz2 = Math.max(-96, Math.min(96, this.ship.z + 24));
      this.spawnWreckageSite(rx1, rz1);
      this.spawnWreckageSite(rx2, rz2);
      this.spawnProp('bottle', Math.max(-92, Math.min(92, this.ship.x + 18)), Math.max(-92, Math.min(92, this.ship.z - 16)));
    } else if (routeId === 'stormTrench') {
      const wSpec = WEATHER_SPECS.squall;
      this.weather = 'squall';
      this.weatherTimer = 38;
      this.seaParams = {
        ...this.seaParams,
        waveHeight: Number((this.baseActWaveHeight * wSpec.waveMult).toFixed(2)),
        windSpeed: Number((this.baseActWindSpeed * wSpec.windMult).toFixed(2)),
      };
      this.waveGoldBonusMult = 1.35;
      const relic = pickRandomUnownedRelic(this.activeRelics, Math.random());
      if (relic) {
        this.activeRelics = [...this.activeRelics, relic];
      }
      this.rogueWaveTimer = 1.0;
      this.recomputePlayerStats();
    } else if (routeId === 'escortConvoy') {
      this.spawnEscortConvoy();
    }

    const nextMode = this.pendingNextWaveMode;
    this.pendingNextWaveMode = null;
    if (nextMode === 'campaignWave2') {
      this.spawnWave2Flagship();
    } else if (nextMode === 'endlessNext') {
      this.spawnEndlessNextWave();
    } else {
      this.emitHud();
    }
  }

  public chooseEndlessMutator(mutId: EndlessMutatorId): void {
    this.activeEncounterModal = null;
    this.mutatorChoices = [];
    if (!this.activeMutators.includes(mutId)) {
      this.activeMutators = [...this.activeMutators, mutId];
    }
    this.recomputePlayerStats();
    this.audio.playPickup();
    const nextMode = this.pendingNextWaveMode;
    this.pendingNextWaveMode = null;
    if (nextMode === 'endlessNext') {
      this.spawnEndlessNextWave();
    } else {
      this.emitHud();
    }
  }

  private syncWaveBountyGoals(): void {
    if (this.stormEyeZone) {
      this.removeAndDispose(this.stormEyeZone.built.group);
      this.stormEyeZone = null;
    }
    if (!this.waveBounty) return;

    if (this.waveBounty.id === 'huntCaptain') {
      let capTarget: EnemyShip | null = null;
      let fallbackTarget: EnemyShip | null = null;
      for (let i = 0; i < this.enemies.length; i += 1) {
        const e = this.enemies[i];
        if (!e.alive) continue;
        if (!fallbackTarget) fallbackTarget = e;
        if (!e.isBoss && e.archetype !== 'seafort' && e.archetype !== 'kraken') {
          capTarget = e;
          break;
        }
      }
      capTarget = capTarget ?? fallbackTarget;
      if (capTarget) {
        capTarget.isBountyCaptain = true;
        capTarget.hp = Math.round(capTarget.hp * 1.25);
        capTarget.maxHp = capTarget.hp;
        capTarget.built.setCrestGlow(true);
      }
    } else if (this.waveBounty.id === 'destroyBeacon') {
      const candidates: Array<[number, number]> = [
        [24, -24],
        [-28, -32],
        [34, 18],
        [-34, 16],
      ];
      let bx = 24;
      let bz = -24;
      for (const [cx, cz] of candidates) {
        if (this.isClearOfHeadlands(cx, cz, 20)) {
          bx = cx;
          bz = cz;
          break;
        }
      }
      const spec = DIFFICULTY_SPECS[this.difficulty];
      const beaconEnemy = this.createEnemyShip({
        id: 8000 + this.wave * 10,
        archetype: 'seafort',
        scale: 0.72,
        x: bx,
        z: bz,
        hp: Math.round(78 * spec.enemyHpMultiplier),
        speed: 0,
        orbitRadius: 999,
        orbitAngle: 0,
        fireTimer: 3.1,
      });
      beaconEnemy.isBountyBeacon = true;
      this.enemies.push(beaconEnemy);
      this.targetShips += 1;
    } else if (this.waveBounty.id === 'stormHold') {
      const candidates: Array<[number, number]> = [
        [0, -28],
        [28, -14],
        [-28, -14],
        [0, 18],
      ];
      let zx = 0;
      let zz = -28;
      for (const [cx, cz] of candidates) {
        if (this.isClearOfHeadlands(cx, cz, 22)) {
          zx = cx;
          zz = cz;
          break;
        }
      }
      const built = buildStormEyeZone(22);
      built.group.position.set(zx, 0, zz);
      this.scene.add(built.group);
      this.stormEyeZone = { x: zx, z: zz, built, holdAccum: 0 };
    }
  }

  private spawnEnemiesForDifficulty(): void {
    for (const e of this.enemies) {
      this.removeAndDispose(e.built.root);
    }
    this.enemies = [];
    if (this.vexmoreAlly) {
      this.removeAndDispose(this.vexmoreAlly.built.root);
      this.vexmoreAlly = null;
    }
    for (const ec of this.extraEscortConvoys) {
      this.removeAndDispose(ec.built.root);
    }
    this.extraEscortConvoys = [];
    for (const cn of this.contractPropNodes) {
      this.removeAndDispose(cn.built.group);
    }
    this.contractPropNodes = [];

    this.wave = 1;
    this.waveBounty = pickWaveBounty(1, this.act, Math.random());

    const spec = DIFFICULTY_SPECS[this.difficulty];
    const isDlcSea = this.activeSeaId.startsWith('dlc');
    const dlcSpec = isDlcSea ? DLC_SEA_SPECS[this.activeSeaId as DlcSeaId] : null;
    const actSpec = ACT_SPECS[this.act];
    this.recomputePlayerStats();
    const genContract = this.activeGeneratedContract;
    const genMods = genContract ? computeGeneratedContractMods(genContract) : null;
    const baseEnemyList = dlcSpec ? dlcSpec.wave1Enemies : null;
    const wave1Count = dlcSpec
      ? dlcSpec.wave1Enemies.length
      : this.playMode === 'endless'
        ? spec.enemyCount
        : spec.enemyCount + actSpec.wave1CountBonus + (genMods?.extraEscorts ?? 0);
    this.targetShips = wave1Count;
    this.hullMaxHp = this.playerStats.maxHp;
    this.hullHp = this.playerStats.maxHp;

    const archetypes = pickWaveArchetypes(this.act, 1, wave1Count, this.playMode);
    const ngPlusMult = this.ngPlusActive ? 1.26 : 1;
    for (let i = 0; i < wave1Count; i += 1) {
      const dlcKind = baseEnemyList ? baseEnemyList[i % baseEnemyList.length] : undefined;
      const archetype: EnemyArchetype = dlcKind
        ? mapDlcBestiaryToArchetype(dlcKind)
        : genContract?.objective === 'seafortClear' && i === 0
          ? 'seafort'
          : (archetypes[i] ?? 'brig');
      const affix = !dlcKind && this.ngPlusActive ? pickNgPlusAffix(1, i, true) : null;
      const scale = archetype === 'fireship' ? 0.88 : archetype === 'mortar' ? 1.06 : 0.96 + (i % 2) * 0.08;
      const angle = (i / wave1Count) * Math.PI * 2 + 0.45;
      const radius = archetype === 'mortar' ? 68 : 42 + (i % 3) * 16;
      const ex = Math.cos(angle) * radius;
      const ez = -24 + Math.sin(angle) * radius * 0.72;
      const hpMult = archetype === 'fireship' ? 0.72 : archetype === 'mortar' ? 1.15 : 1.0;
      const seaHpMult = dlcSpec ? dlcSpec.enemyHpMult : actSpec.enemyHpMult;
      const maxHp = Math.round(90 * spec.enemyHpMultiplier * seaHpMult * hpMult * ngPlusMult);
      const speed =
        archetype === 'seafort'
          ? 0
          : archetype === 'fireship'
            ? 8.4 + (this.act - 1) * 0.35
            : archetype === 'mortar'
              ? 4.6
              : 6.0 + (i % 2) * 1.0 + (this.act - 1) * 0.4;

      this.enemies.push(
        this.createEnemyShip({
          id: i + 1,
          archetype,
          dlcKind,
          ngPlusAffix: affix,
          isContractTarget:
            (genContract?.objective === 'eliteHunt' && i === 0) ||
            (genContract?.objective === 'seafortClear' && archetype === 'seafort'),
          scale,
          x: ex,
          z: ez,
          hp: genContract?.objective === 'eliteHunt' && i === 0 ? Math.round(maxHp * 1.65) : maxHp,
          speed,
          orbitRadius: radius,
          orbitAngle: angle,
          fireTimer: 2.8 + i * 1.1,
        }),
      );
      if (affix === 'royal') {
        const escortA = angle + 0.25;
        this.enemies.push(
          this.createEnemyShip({
            id: 400 + i,
            archetype: 'brig',
            ngPlusAffix: null,
            scale: 0.9,
            x: Math.cos(escortA) * (radius + 10),
            z: -24 + Math.sin(escortA) * (radius + 10) * 0.72,
            hp: Math.round(maxHp * 0.68),
            speed: speed * 1.05,
            orbitRadius: radius + 8,
            orbitAngle: escortA,
            fireTimer: 3.4,
          }),
        );
        this.targetShips += 1;
      }
    }

    // DLC 3 Ghost Vexmore Ally Ship
    if (this.activeSeaId === 'dlc3') {
      const allyBuilt = buildCorsairShip({
        isEnemy: false,
        isConvoyEscort: true,
        isVexmoreAlly: true,
        scale: 1.04,
      });
      allyBuilt.setTranslucentSpirit?.(true);
      allyBuilt.root.position.set(this.ship.x - 16, 0, this.ship.z + 10);
      this.scene.add(allyBuilt.root);
      this.vexmoreAlly = {
        x: this.ship.x - 16,
        z: this.ship.z + 10,
        heading: this.ship.heading,
        fireTimer: 2.6,
        orbitAngle: 0,
        built: allyBuilt,
      };
    }

    // Contract Objectives setup
    if (genContract) {
      this.contractProgress = 0;
      this.contractStealthBroken = false;
      this.contractTimedRemainingSec = genContract.objective === 'timedBreakthrough' ? 75 : null;
      if (genContract.objective === 'escort' || genContract.objective === 'convoy') {
        this.spawnEscortConvoy();
        if (genContract.objective === 'convoy') {
          const built2 = buildCorsairShip({ isEnemy: false, archetype: 'healer', isConvoyEscort: true, scale: 0.9 });
          built2.root.position.set(this.ship.x + 18, 0, this.ship.z + 14);
          this.scene.add(built2.root);
          this.extraEscortConvoys.push({
            x: this.ship.x + 18,
            z: this.ship.z + 14,
            heading: this.ship.heading,
            speed: 4.8,
            hp: 165,
            maxHp: 165,
            built: built2,
            alive: true,
          });
        }
      } else if (
        genContract.objective === 'rescue' ||
        genContract.objective === 'quietBraziers' ||
        genContract.objective === 'stealthPass' ||
        genContract.objective === 'timedBreakthrough'
      ) {
        const count =
          genContract.objective === 'timedBreakthrough'
            ? 1
            : genContract.objective === 'stealthPass'
              ? 3
              : genContract.targetCount;
        for (let idx = 0; idx < count; idx += 1) {
          const ang = (idx / Math.max(1, count)) * Math.PI * 2 + 0.6;
          const rad = genContract.objective === 'timedBreakthrough' ? 88 : 36 + (idx % 3) * 18;
          const px = Math.cos(ang) * rad;
          const pz = -12 + Math.sin(ang) * rad * 0.72;
          const built = buildStormConductorBuoy();
          built.group.position.set(px, 0, pz);
          built.setHighlight?.(true);
          this.scene.add(built.group);
          this.contractPropNodes.push({ index: idx, x: px, z: pz, built, collected: false });
        }
      }
    } else {
      this.contractProgress = 0;
      this.contractTimedRemainingSec = null;
    }

    this.syncWaveBountyGoals();
  }

  private spawnWave2Flagship(): void {
    for (const e of this.enemies) {
      this.removeAndDispose(e.built.root);
    }
    this.enemies = [];
    this.wave = 2;
    this.waveBounty = pickWaveBounty(2, this.act, Math.random());

    const spec = DIFFICULTY_SPECS[this.difficulty];
    const isDlcSea = this.activeSeaId.startsWith('dlc');
    const dlcSpec = isDlcSea ? DLC_SEA_SPECS[this.activeSeaId as DlcSeaId] : null;
    const actSpec = ACT_SPECS[this.act];
    const hasFort = !dlcSpec && this.act === 2;
    const hasKraken = !dlcSpec && this.act === 3;
    const escortCount = dlcSpec ? dlcSpec.bossEscort.length : actSpec.escortCount;
    this.targetShips += 1 + escortCount + (hasFort ? 1 : 0) + (hasKraken ? 1 : 0);

    const ngPlusMult = this.ngPlusActive ? 1.32 : 1;
    const bossMaxHp = Math.round((dlcSpec ? dlcSpec.bossHp : actSpec.bossHp) * spec.enemyHpMultiplier * ngPlusMult);
    this.enemies.push(
      this.createEnemyShip({
        id: 100,
        archetype: 'boss',
        dlcKind: dlcSpec?.bossArchetype,
        ngPlusAffix: !dlcSpec && this.ngPlusActive ? 'royal' : null,
        isShadowFlagship: this.activeGeneratedContract?.objective === 'flagshipShadow',
        scale: 1.48,
        x: 0,
        z: -80,
        hp: bossMaxHp,
        speed: 5.5 + (this.act - 1) * 0.35,
        orbitRadius: 56,
        orbitAngle: -Math.PI * 0.5,
        fireTimer: 2.3,
      }),
    );

    if (hasFort) {
      this.enemies.push(
        this.createEnemyShip({
          id: 150,
          archetype: 'seafort',
          scale: 1.0,
          x: 26,
          z: -48,
          hp: Math.round(240 * spec.enemyHpMultiplier),
          speed: 0,
          orbitRadius: 999,
          orbitAngle: 0,
          fireTimer: 2.9,
        }),
      );
    }

    if (hasKraken) {
      this.enemies.push(
        this.createEnemyShip({
          id: 160,
          archetype: 'kraken',
          scale: 1.15,
          x: -36,
          z: -48,
          hp: Math.round(280 * spec.enemyHpMultiplier),
          speed: 4.9,
          orbitRadius: 38,
          orbitAngle: 1.1,
          fireTimer: 3.4,
        }),
      );
      this.audio.playKrakenRoar();
      this.onKrakenArrival?.();
    }

    const escortTypes = pickWaveArchetypes(this.act, 2, escortCount, 'campaign');
    for (let i = 0; i < escortCount; i += 1) {
      const dlcKind = dlcSpec ? dlcSpec.bossEscort[i] : undefined;
      const archetype: EnemyArchetype = dlcKind
        ? mapDlcBestiaryToArchetype(dlcKind)
        : (escortTypes[i] ?? 'brig');
      const ex = i % 2 === 0 ? 38 : -40;
      const ez = -26 - i * 12;
      const hpMult =
        archetype === 'healer'
          ? 0.95
          : archetype === 'mortar'
            ? 1.1
            : archetype === 'wraith'
              ? 1.12
              : 1.0;
      const seaHpMult = dlcSpec ? dlcSpec.enemyHpMult : actSpec.enemyHpMult;
      const escortHp = Math.round(95 * spec.enemyHpMultiplier * seaHpMult * hpMult * ngPlusMult);
      this.enemies.push(
        this.createEnemyShip({
          id: 101 + i,
          archetype,
          dlcKind,
          ngPlusAffix: !dlcKind && this.ngPlusActive ? pickNgPlusAffix(2, i, true) : null,
          scale: archetype === 'mortar' ? 1.08 : 1.02,
          x: ex,
          z: ez,
          hp: escortHp,
          speed: archetype === 'fireship' ? 8.6 : 6.6 + (this.act - 1) * 0.35,
          orbitRadius: archetype === 'mortar' ? 50 : 36 + i * 6,
          orbitAngle: 0.2 + i * 2.2,
          fireTimer: 3.1 + i * 0.9,
        }),
      );
    }

    this.syncWaveBountyGoals();
    this.krakenTeaser.vexmoreTriggered = false;
    this.krakenWave2DelayTimer = 3.2;
    if (this.act === 3 && this.playMode === 'campaign' && !this.activeSeaId.startsWith('dlc')) {
      this.krakenTeaser.triggersLeftInFight = Math.max(this.krakenTeaser.triggersLeftInFight, 2);
      this.krakenTeaser.nextWhirlpoolTimer = 11;
    }
    this.audio.playBossHorn();
    this.screenShake = Math.max(this.screenShake, 0.72);
    this.lightningAlpha = Math.max(this.lightningAlpha, 0.58);
    if (dlcSpec) {
      const rt = getRetentionTranslations(this.language);
      const bossName =
        dlcSpec.id === 'dlc1' ? rt.dlc1Boss : dlcSpec.id === 'dlc2' ? rt.dlc2Boss : rt.dlc3Boss;
      this.setCallout(bossName, 4.2);
    } else {
      this.setCallout(hasFort ? this.et().seafortSpotted : this.t().calloutWave2, 4.0);
    }
    this.onBossArrival?.(this.act, ACT_SPECS[this.act].bossKey);
    this.updateMusicCondition();
    this.emitHud();
  }

  private spawnEndlessNextWave(): void {
    for (const e of this.enemies) {
      this.removeAndDispose(e.built.root);
    }
    this.enemies = [];
    this.wave += 1;
    this.waveBounty = pickWaveBounty(this.wave, this.act, Math.random());

    const spec = DIFFICULTY_SPECS[this.difficulty];
    const scaleFactor = 1 + (this.wave - 1) * 0.14;
    const isBossWave = this.wave % 3 === 0;
    const isKrakenWave = this.wave >= 6 && this.wave % 6 === 0;
    const isFortWave = this.wave >= 4 && this.wave % 4 === 0;
    const escortCount = isBossWave
      ? Math.min(4, 1 + Math.floor(this.wave / 3))
      : Math.min(6, spec.enemyCount + Math.floor((this.wave - 1) / 2));

    this.targetShips += (isBossWave ? 1 : 0) + (isKrakenWave ? 1 : 0) + (isFortWave ? 1 : 0) + escortCount;
    this.score += 350 + this.wave * 75;
    this.runDoubloonsBonus += 25 + Math.floor(this.wave / 2) * 5;

    // Reward wave clear with a fresh supply crate nearby
    this.spawnProp(this.wave % 2 === 0 ? 'repair' : 'powder', (Math.random() - 0.5) * 26, (Math.random() - 0.5) * 26);

    if (isBossWave) {
      const bossHp = Math.round((240 + this.wave * 42) * spec.enemyHpMultiplier);
      this.enemies.push(
        this.createEnemyShip({
          id: this.wave * 100,
          archetype: 'boss',
          scale: 1.48,
          x: 0,
          z: -82,
          hp: bossHp,
          speed: 5.8 + Math.min(1.8, this.wave * 0.14),
          orbitRadius: 58,
          orbitAngle: -Math.PI * 0.5,
          fireTimer: 2.1,
        }),
      );
      this.audio.playBossHorn();
      this.screenShake = Math.max(this.screenShake, 0.75);
      this.lightningAlpha = Math.max(this.lightningAlpha, 0.6);
      this.setCallout(this.t().calloutWave2, 3.8);
      this.onBossArrival?.(this.act, ACT_SPECS[this.act].bossKey);
    } else {
      this.setCallout(`${this.t().waveLabel} ${this.wave}`, 2.8);
    }

    if (isFortWave) {
      this.enemies.push(
        this.createEnemyShip({
          id: this.wave * 100 + 88,
          archetype: 'seafort',
          scale: 1.0,
          x: 28,
          z: -48,
          hp: Math.round(230 * scaleFactor * spec.enemyHpMultiplier),
          speed: 0,
          orbitRadius: 999,
          orbitAngle: 0,
          fireTimer: 2.7,
        }),
      );
    }

    if (isKrakenWave) {
      this.enemies.push(
        this.createEnemyShip({
          id: this.wave * 100 + 99,
          archetype: 'kraken',
          scale: 1.18,
          x: -38,
          z: -44,
          hp: Math.round(260 * scaleFactor * spec.enemyHpMultiplier),
          speed: 5.0,
          orbitRadius: 44,
          orbitAngle: 0.7,
          fireTimer: 3.2,
        }),
      );
      this.audio.playKrakenRoar();
      this.onKrakenArrival?.();
    }

    const archetypes = pickWaveArchetypes(this.act, this.wave, escortCount, 'endless');
    for (let i = 0; i < escortCount; i += 1) {
      const archetype = archetypes[i] ?? 'brig';
      const angle = (i / Math.max(1, escortCount)) * Math.PI * 2 + this.wave * 0.4;
      const radius = archetype === 'mortar' ? 68 : 42 + (i % 3) * 14;
      const ex = Math.cos(angle) * radius;
      const ez = -20 + Math.sin(angle) * radius * 0.75;
      const hpMult = archetype === 'fireship' ? 0.74 : archetype === 'mortar' ? 1.12 : 1.0;
      const hp = Math.round(92 * spec.enemyHpMultiplier * scaleFactor * hpMult);
      this.enemies.push(
        this.createEnemyShip({
          id: this.wave * 100 + i + 1,
          archetype,
          scale: archetype === 'fireship' ? 0.88 : archetype === 'mortar' ? 1.08 : 0.98,
          x: ex,
          z: ez,
          hp,
          speed:
            archetype === 'fireship'
              ? 8.5 + Math.min(1.6, this.wave * 0.15)
              : archetype === 'mortar'
                ? 4.8
                : 6.2 + Math.min(1.5, this.wave * 0.12),
          orbitRadius: radius,
          orbitAngle: angle,
          fireTimer: 2.6 + i * 0.8,
        }),
      );
    }

    this.syncWaveBountyGoals();
    this.updateMusicCondition();
    this.emitHud();
  }

  private bindEvents(): void {
    if (this.eventsBound) return;
    this.eventsBound = true;
    window.addEventListener('resize', this.handleResize);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }
    window.addEventListener('keydown', this.handleKeyDown, true);
    window.addEventListener('keypress', this.handleKeyAux, true);
    window.addEventListener('keyup', this.handleKeyUp, true);
    window.addEventListener('auxclick', this.handleAuxClick, true);
    window.addEventListener('blur', this.handleWindowBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('wheel', this.handleWheel, { passive: true });
    dom.addEventListener('contextmenu', this.handleContextMenu);
    dom.addEventListener('webglcontextlost', this.handleContextLost);
    dom.addEventListener('webglcontextrestored', this.handleContextRestored);
  }

  private unbindEvents(): void {
    if (!this.eventsBound) return;
    this.eventsBound = false;
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown, true);
    window.removeEventListener('keypress', this.handleKeyAux, true);
    window.removeEventListener('keyup', this.handleKeyUp, true);
    window.removeEventListener('auxclick', this.handleAuxClick, true);
    window.removeEventListener('blur', this.handleWindowBlur);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    dom.removeEventListener('wheel', this.handleWheel);
    dom.removeEventListener('contextmenu', this.handleContextMenu);
    dom.removeEventListener('webglcontextlost', this.handleContextLost);
    dom.removeEventListener('webglcontextrestored', this.handleContextRestored);
  }

  private handleWindowBlur = (): void => {
    this.keys.clear();
    this.touchSteer = 0;
    this.draggingCamera = false;
  };

  private handleVisibilityChange = (): void => {
    if (document.hidden) {
      this.handleWindowBlur();
    }
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
    this.keys.clear();
    this.touchSteer = 0;
    this.draggingCamera = false;
    this.stopFrameLoop();
  };

  private syncRendererPoolReferences(entry: PooledThreeRenderer): void {
    this.renderer = entry.renderer;
    this.envTexture = entry.envTexture;
    this.scene.environment = this.envTexture;
    this.composer = entry.composer;
    this.bloomPass = entry.bloomPass;
    this.smaaPass = entry.smaaPass;
  }

  private handleContextRestored = (): void => {
    this.contextLost = false;
    this.lastShadowSnapX = Number.NaN;
    this.lastShadowSnapZ = Number.NaN;
    if (this.sunLight?.shadow.map) {
      this.sunLight.shadow.map.dispose();
      this.sunLight.shadow.map = null;
    }
    if (this.rendererPoolEntry) {
      const w = Math.max(1, this.container.clientWidth);
      const h = Math.max(1, this.container.clientHeight);
      restorePooledRendererAfterContextLost(this.rendererPoolEntry, {
        width: w,
        height: h,
        bloomStrength: this.bloomStrength,
        scene: this.scene,
        camera: this.camera,
      });
      this.syncRendererPoolReferences(this.rendererPoolEntry);
    }
    this.refreshInstancedMeshOnRestore(this.instProjMesh);
    this.refreshInstancedMeshOnRestore(this.instBurstMesh);
    this.refreshInstancedMeshOnRestore(this.instSplinterMesh);
    this.refreshInstancedMeshOnRestore(this.instFlotsamMesh);
    if (this.foamPosAttr && this.foamColAttr && this.foamSizeAttr && this.foamAlphaAttr) {
      this.flushFoamBufferAttr(this.foamPosAttr, this.maxFoamParticles, 3);
      this.flushFoamBufferAttr(this.foamColAttr, this.maxFoamParticles, 3);
      this.flushFoamBufferAttr(this.foamSizeAttr, this.maxFoamParticles, 1);
      this.flushFoamBufferAttr(this.foamAlphaAttr, this.maxFoamParticles, 1);
    }
    this.setGraphicsQuality(this.graphicsQuality, true);
    this.handleResize();
    if (!this.disposed && !this.devAutoLoopPaused && !this.isFrameLoopActive()) {
      this.lastFrameMs = performance.now();
      this.scheduleNextFrame();
    }
  };

  private handleContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private handleResize = (): void => {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.vfxCanvas.width = w;
    this.vfxCanvas.height = h;
    this.vfxCtx.imageSmoothingEnabled = true;
    this.vfxCtx.imageSmoothingQuality = this.graphicsQuality === 'low' ? 'low' : 'high';
    if (this.composer && this.isComposerActive()) {
      this.composer.setSize(w, h);
    }
  };

  private triggerAction(action: string, e?: KeyboardEvent | PointerEvent): boolean {
    switch (action) {
      case 'sailUp':
        this.changeSail(1);
        return true;
      case 'sailDown':
        this.changeSail(-1);
        return true;
      case 'ammo1':
        this.setAmmo('round');
        return true;
      case 'ammo2':
        this.setAmmo('chain');
        return true;
      case 'ammo3':
        this.setAmmo('grape');
        return true;
      case 'ammo4':
        this.setAmmo('incendiary');
        return true;
      case 'ammo5':
        this.setAmmo('mortar');
        return true;
      case 'ammo6':
        this.setAmmo('harpoonBolt');
        return true;
      case 'ammo7':
        this.setAmmo('cursed');
        return true;
      case 'interact':
        this.triggerInteract();
        return true;
      case 'firePort':
        this.fireBroadside('port');
        return true;
      case 'fireStbd':
        this.fireBroadside('starboard');
        return true;
      case 'fireBoth':
        e?.preventDefault?.();
        this.triggerDoubleBroadside();
        return true;
      case 'board':
        this.triggerBoarding();
        return true;
      case 'harpoon':
        this.triggerHarpoon();
        return true;
      case 'smoke':
        this.triggerSmoke();
        return true;
      case 'stormWake':
        this.triggerStormWake();
        return true;
      case 'dropMine':
        this.triggerMine();
        return true;
      case 'surge':
        this.triggerSurge();
        return true;
      default:
        return false;
    }
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    this.audio.unlock();

    const targetEl = e.target as HTMLElement | null;
    const isFormControl =
      targetEl instanceof HTMLInputElement ||
      targetEl instanceof HTMLTextAreaElement ||
      targetEl instanceof HTMLSelectElement ||
      Boolean(targetEl?.isContentEditable);

    const decision = shouldCaptureGameplayKey(this.bindings, e.code, {
      mode: this.mode,
      modalOpen: document.body.dataset.modalOpen === '1',
      isFormControl,
      ctrlKey: e.ctrlKey,
      metaKey: e.metaKey,
      altKey: e.altKey,
    });

    if (decision.preventDefault) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }

    if (!decision.handle) {
      return;
    }

    this.keys.add(e.code);

    if (this.mode === 'title') {
      if (e.code === 'Enter' || e.code === 'Space') {
        this.startPlay();
      }
      return;
    }

    const mapped = decision.mapped;
    if (mapped === 'pause' || e.code === 'Escape' || e.code === 'KeyP') {
      if (this.mode === 'playing') {
        this.setMode('paused');
      } else if (this.mode === 'paused') {
        this.setMode('playing');
      }
      return;
    }

    if (this.mode !== 'playing') return;

    if (mapped && this.triggerAction(mapped, e)) return;

    if (e.code === 'KeyF') {
      this.triggerCalmRitual();
      return;
    }
    if (e.code === 'KeyG') {
      this.triggerWingSailDash();
      return;
    }
    if (e.code === 'ArrowUp') {
      this.changeSail(1);
    } else if (e.code === 'ArrowDown') {
      this.changeSail(-1);
    } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      this.triggerSurge();
    }
  };

  private isCapturedGameplayKey(e: KeyboardEvent): boolean {
    const targetEl = e.target as HTMLElement | null;
    const isFormControl =
      targetEl instanceof HTMLInputElement ||
      targetEl instanceof HTMLTextAreaElement ||
      targetEl instanceof HTMLSelectElement ||
      Boolean(targetEl?.isContentEditable);
    return shouldCaptureGameplayKey(this.bindings, e.code, {
      mode: this.mode,
      modalOpen: document.body.dataset.modalOpen === '1',
      isFormControl,
      ctrlKey: e.ctrlKey,
      metaKey: e.metaKey,
      altKey: e.altKey,
    }).preventDefault;
  }

  private handleKeyAux = (e: KeyboardEvent): void => {
    if (this.isCapturedGameplayKey(e)) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
    if (this.isCapturedGameplayKey(e)) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  };

  private handleAuxClick = (e: MouseEvent): void => {
    if (this.mode === 'playing' && (e.button === 3 || e.button === 4)) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  };

  private handlePointerDown = (e: PointerEvent): void => {
    this.audio.unlock();
    if (this.mode === 'playing' && (e.button === 3 || e.button === 4)) {
      e.preventDefault();
      return;
    }
    if (document.body.dataset.modalOpen === '1') return;
    if (
      document.activeElement instanceof HTMLElement &&
      document.activeElement !== document.body &&
      document.activeElement !== this.renderer.domElement &&
      !(document.activeElement instanceof HTMLInputElement) &&
      !(document.activeElement instanceof HTMLTextAreaElement) &&
      !(document.activeElement instanceof HTMLSelectElement)
    ) {
      document.activeElement.blur();
    }
    this.renderer.domElement.focus({ preventScroll: true });

    if (this.mode === 'playing' && (e.button === 0 || e.button === 2) && this.activeEncounterModal === null) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      const localX = e.clientX - rect.left;
      const localY = e.clientY - rect.top;
      const radar = this.getRadarGeometry(rect.width, rect.height);
      const dxR = localX - radar.cx;
      const dyR = localY - radar.cy;
      if (Math.hypot(dxR, dyR) <= radar.radius + 4) {
        if (e.button === 2) {
          e.preventDefault();
          if (this.courseWaypoint) {
            this.clearWaypoint();
            this.audio.playUiClick();
          }
          return;
        }
        const wx = Math.max(-132, Math.min(132, dxR / radar.scale));
        const wz = Math.max(-132, Math.min(132, dyR / radar.scale));
        if (
          this.courseWaypoint &&
          Math.hypot(wx - this.courseWaypoint.x, wz - this.courseWaypoint.z) < 18
        ) {
          this.clearWaypoint();
        } else {
          this.courseWaypoint = { x: wx, z: wz };
          if (!this.waypointBeacon) {
            this.waypointBeacon = buildWaypointBeacon();
            this.scene.add(this.waypointBeacon.group);
          }
          const wy = this.sampleOceanY(wx, wz);
          this.waypointBeacon.group.position.set(wx, wy, wz);
          this.audio.playUiClick();
          this.setCallout(this.et().waypointSetCallout, 2.6);
          this.emitHud();
        }
        return;
      }
    }

    const code = e.button === 0 ? 'Mouse0' : e.button === 1 ? 'Mouse1' : e.button === 2 ? 'Mouse2' : '';
    const mapped = code ? matchActionCode(this.bindings, code) : null;

    if (e.button === 2) {
      e.preventDefault();
      if (this.mode === 'playing') {
        if (mapped) {
          this.triggerAction(mapped, e);
        } else {
          this.triggerSurge();
        }
      }
      return;
    }
    if (this.mode === 'playing' && mapped && e.button === 1) {
      e.preventDefault();
      this.triggerAction(mapped, e);
      return;
    }
    if (this.mode === 'playing' && mapped && e.button === 0) {
      this.triggerAction(mapped, e);
    }
    if (e.button === 0) {
      this.draggingCamera = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (!this.draggingCamera) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.camYawOffset -= dx * 0.006;
    this.camPitch = Math.max(0.12, Math.min(0.95, this.camPitch + dy * 0.004));
  };

  private handlePointerUp = (): void => {
    this.draggingCamera = false;
  };

  private handleWheel = (e: WheelEvent): void => {
    this.camDistance = Math.max(18, Math.min(54, this.camDistance + e.deltaY * 0.02));
  };

  private t() {
    return TRANSLATIONS[this.language] ?? TRANSLATIONS.en;
  }

  private et() {
    return getExtraT(this.language);
  }

  private setCallout(msg: string, duration = 2.6, speaker: OfficerId | null = null): void {
    this.callout = msg;
    this.calloutSpeaker = speaker;
    this.calloutTimer = duration;
    this.emitHud();
  }

  private tryOfficerBark(event: OfficerBarkEvent): boolean {
    const selection = pickOfficerBark(
      this.activeOfficers,
      event,
      this.elapsed,
      this.lastOfficerBarkSec,
    );
    if (!selection) return false;
    this.lastOfficerBarkSec = this.elapsed;
    this.setCallout(this.t()[selection.textKey], 3.4, selection.officer);
    return true;
  }

  public setLanguage(lang: LanguageCode): void {
    this.language = lang;
    this.emitHud();
  }

  public setDifficulty(diff: DifficultyLevel): void {
    this.difficulty = diff;
    this.resetVoyage();
  }

  public setBindings(bindings: KeyBindings): void {
    this.bindings = { ...bindings };
  }

  public setMasterVolume(vol: number): void {
    this.audio.setMasterVolume(vol);
  }

  public setReduceEffects(enabled: boolean): void {
    this.reduceEffects = enabled;
    if (enabled) {
      this.screenShake = 0;
      this.lightningAlpha = 0;
      stepCameraRecoil(this.cameraRecoil, 0.016, true);
    }
  }

  public playUiClick(): void {
    this.audio.playUiClick();
  }

  public playUiHover(): void {
    this.audio.playUiHover();
  }

  public playGramophoneClick(): void {
    this.audio.playGramophoneClick();
  }

  public playSliderRustle(): void {
    this.audio.playSliderRustle();
  }

  public unlockAudio(): void {
    this.audio.unlock();
  }

  public getMusicState(): MusicCarouselState {
    return this.audio.getMusicState();
  }

  public subscribeMusicState(cb: (state: MusicCarouselState) => void): () => void {
    return this.audio.subscribeMusicState(cb);
  }

  public selectMusicTrack(index: number): void {
    this.audio.selectMusicTrack(index);
  }

  public nextMusicTrack(): void {
    this.audio.nextMusicTrack();
  }

  public prevMusicTrack(): void {
    this.audio.prevMusicTrack();
  }

  public toggleMusicPlay(): void {
    this.audio.toggleMusicPlay();
  }

  public setMusicVolume(vol: number): void {
    this.audio.setMusicVolume(vol);
  }

  private advanceBountyProgress(kind: WaveBountyId, amount = 1): void {
    if (this.mode !== 'playing' || !this.waveBounty) return;
    const { nextState, justCompleted } = advanceWaveBounty(this.waveBounty, kind, amount);
    this.waveBounty = nextState;
    if (justCompleted && nextState) {
      const gold = Math.round(nextState.doubloonsReward * this.playerStats.doubloonGainMult);
      this.runDoubloonsBonus += gold;
      this.morale = Math.min(100, this.morale + nextState.moraleReward);
      this.score += 180;
      this.recomputePlayerStats();
      this.audio.playPickup();
      this.emitWorldCoinFly(this.ship.x, this.ship.heave + 2.4, this.ship.z, 6);
      this.spawnFloatingText(
        this.ship.x,
        this.ship.heave + 5.8,
        this.ship.z,
        `+${gold}g · +${nextState.moraleReward} ${this.et().moraleLabel}`,
        '#54F2A8',
        1.22,
      );
      this.setCallout(this.et().waveBountyCompletedCallout, 3.2);
    }
  }

  private isComposerActive(): boolean {
    return shouldUseComposer({
      hasComposer: this.composer !== null,
      isSoftwareGl: this.isSoftwareGl,
      bloomEnabled: Boolean(this.bloomPass?.enabled),
      smaaEnabled: Boolean(this.smaaPass?.enabled),
    });
  }

  public syncExternalState(state: { isMobile: boolean; inputMode: 'touch' | 'keyboard' }): void {
    const mobileChanged = this.isMobileDevice !== state.isMobile;
    this.isMobileDevice = state.isMobile;
    this.inputMode = state.inputMode;
    if (mobileChanged || this.appliedGraphicsKey === null) {
      this.setGraphicsQuality(this.graphicsQuality);
    }
  }

  public setGraphicsQuality(quality: GraphicsQuality, force = false): void {
    const key = `${quality}|${this.isMobileDevice ? 1 : 0}`;
    if (!force && this.appliedGraphicsKey === key) return;
    this.appliedGraphicsKey = key;
    this.graphicsQuality = quality;
    this.drsScale = 1.0;
    this.drsTimer = 0;
    this.drsFrameAccum = 0;
    this.drsFrameCount = 0;

    const preset = GRAPHICS_PRESETS[quality] ?? GRAPHICS_PRESETS.high;
    this.currentSwellScale = preset.swellMultiplier;
    this.activeFoamLimit =
      quality === 'low' ? 180 : quality === 'medium' ? 320 : quality === 'high' ? 480 : 640;
    this.foamCursor = this.foamCursor % this.activeFoamLimit;
    if (this.foamPosAttr && this.foamAlphaAttr) {
      const posArr = this.foamPosAttr.array as Float32Array;
      const alphaArr = this.foamAlphaAttr.array as Float32Array;
      for (let i = this.activeFoamLimit; i < this.maxFoamParticles; i += 1) {
        if (this.foamPool[i]) this.foamPool[i].active = false;
        alphaArr[i] = 0;
        posArr[i * 3 + 1] = -999;
      }
      this.foamPosAttr.needsUpdate = true;
      this.foamAlphaAttr.needsUpdate = true;
    }
    this.foamGeometry?.setDrawRange(0, this.activeFoamLimit);
    const pr = computeEffectivePixelRatio(
      quality,
      window.devicePixelRatio || 1,
      1.0,
      this.isMobileDevice,
      this.isSoftwareGl,
    );
    this.effectivePixelRatio = pr;
    this.renderer.setPixelRatio(pr);
    if (this.foamMaterial?.uniforms?.uPixelRatio) {
      this.foamMaterial.uniforms.uPixelRatio.value = pr;
    }
    this.oceanCtrl?.setLowQuality(quality === 'low');
    for (const h of this.headlands) {
      h.setBeamVisible?.(preset.lighthouseBeams >= 2);
    }
    const shadowsActive = !this.isSoftwareGl && preset.shadows;
    this.renderer.shadowMap.enabled = shadowsActive;
    if (this.sunLight) {
      this.sunLight.castShadow = shadowsActive;
      this.lastShadowSnapX = Number.NaN;
      this.lastShadowSnapZ = Number.NaN;
      if (this.sunLight.shadow.mapSize.x !== preset.shadowMapSize) {
        this.sunLight.shadow.mapSize.set(preset.shadowMapSize, preset.shadowMapSize);
        this.sunLight.shadow.map?.dispose();
        this.sunLight.shadow.map = null;
      }
    }
    if (this.seaMesh) {
      this.seaMesh.receiveShadow = shadowsActive;
      if (this.currentSeaSegments !== preset.seaSegments) {
        this.currentSeaSegments = preset.seaSegments;
        const oldGeo = this.seaMesh.geometry;
        const nextGeo = new THREE.PlaneGeometry(
          OCEAN_MESH_SIZE,
          OCEAN_MESH_SIZE,
          preset.seaSegments,
          preset.seaSegments,
        );
        nextGeo.rotateX(-Math.PI / 2);
        this.seaMesh.geometry = nextGeo;
        oldGeo.dispose();
      }
    }
    if (this.bloomPass) {
      this.bloomPass.enabled = !this.isMobileDevice && preset.bloomEnabled;
    }
    if (this.smaaPass) {
      this.smaaPass.enabled = !this.isMobileDevice && quality !== 'low';
    }
    this.vfxCtx.imageSmoothingQuality = quality === 'low' ? 'low' : 'high';
    if (this.composer && this.isComposerActive()) {
      this.composer.setPixelRatio(pr);
    }
    this.handleResize();
  }

  public setShipLoadout(
    shipClass: ShipClassId,
    figurehead: FigureheadId,
    perks: CaptainPerkId[],
    hullModule: HullModuleId = this.equippedHullModule,
  ): void {
    this.shipClass = shipClass;
    this.equippedFigurehead = figurehead;
    this.equippedHullModule = hullModule;
    this.unlockedPerks = [...perks];
    this.recomputePlayerStats();
    this.playerBuilt?.setShipLoadoutStyle?.(shipClass, figurehead, hullModule);
    if (this.mode === 'title') {
      this.hullMaxHp = this.playerStats.maxHp;
      this.hullHp = this.playerStats.maxHp;
    }
    this.emitHud();
  }

  public setUpgrades(upgrades: ShipUpgrades): void {
    this.upgrades = { ...upgrades };
    this.recomputePlayerStats();
    this.playerBuilt?.setUpgradeTier(getTotalUpgradeLevel(this.upgrades));
    if (this.mode === 'title') {
      this.hullMaxHp = this.playerStats.maxHp;
      this.hullHp = this.playerStats.maxHp;
    }
    this.emitHud();
  }

  public setOfficers(officers: OfficerId[]): void {
    this.activeOfficers = [...officers];
    this.recomputePlayerStats();
    if (this.mode === 'title') {
      this.hullMaxHp = this.playerStats.maxHp;
      this.hullHp = this.playerStats.maxHp;
    }
    this.emitHud();
  }

  public setCrest(crestId: ShipCrestId): void {
    this.equippedCrest = crestId;
    this.recomputePlayerStats();
    this.playerBuilt?.setCrestStyle?.(crestId);
    if (this.mode === 'title') {
      this.hullMaxHp = this.playerStats.maxHp;
      this.hullHp = this.playerStats.maxHp;
    }
    this.emitHud();
  }

  public setContracts(contracts: BlackContractId[]): void {
    this.activeContracts = [...contracts];
    this.recomputePlayerStats();
    if (this.mode === 'title') {
      this.hullMaxHp = this.playerStats.maxHp;
      this.hullHp = this.playerStats.maxHp;
    }
    this.emitHud();
  }

  public setRetentionCallbacks(cbs: {
    onCalmCatch?: (entry: CalmCatchEntry) => void;
    onRetroSecretComplete?: (secretId: RetroSecretId) => void;
    onDlcSecretComplete?: (secretId: DlcSecretId) => void;
    onDlcSeaComplete?: (payload: {
      seaId: DlcSeaId;
      score: number;
      sunkCount: number;
      dlcBestiaryKills: Record<string, number>;
    }) => void;
    onGeneratedContractEnd?: (payload: {
      contract: GeneratedContract;
      outcome: 'victory' | 'defeat' | 'retreat';
      bonusDoubloons: number;
    }) => void;
  }): void {
    this.onCalmCatch = cbs.onCalmCatch;
    this.onRetroSecretComplete = cbs.onRetroSecretComplete;
    this.onDlcSecretComplete = cbs.onDlcSecretComplete;
    this.onDlcSeaComplete = cbs.onDlcSeaComplete;
    this.onGeneratedContractEnd = cbs.onGeneratedContractEnd;
  }

  public setRetentionLoadout(loadout: {
    bannerId: BannerId;
    sailDye: SailDyeId;
    lanternColor: LanternColorId;
    wakeTrail: WakeTrailId;
    activeTavernOfficers: TavernOfficerId[];
    ownedDlcTools: DlcToolId[];
    hasPersonalFlag: boolean;
    ngPlusActive: boolean;
  }): void {
    this.equippedBanner = loadout.bannerId;
    this.equippedSailDye = loadout.sailDye;
    this.equippedLantern = loadout.lanternColor;
    this.equippedWake = loadout.wakeTrail;
    this.activeTavernOfficers = [...loadout.activeTavernOfficers];
    this.ownedDlcTools = [...loadout.ownedDlcTools];
    this.hasPersonalFlag = loadout.hasPersonalFlag;
    this.ngPlusActive = loadout.ngPlusActive;
    this.playerBuilt?.setCosmeticStyle?.({
      bannerId: this.equippedBanner,
      sailDye: this.equippedSailDye,
      lanternColor: this.equippedLantern,
      hasPersonalFlag: this.hasPersonalFlag,
    });
    this.recomputePlayerStats();
    if (this.mode === 'title') {
      this.hullMaxHp = this.playerStats.maxHp;
      this.hullHp = this.playerStats.maxHp;
    }
    this.emitHud();
  }

  public playFreeCoveMusic(): void {
    this.audio.playFreeCoveLeitmotif();
  }

  public startSeaCampaign(
    seaId: SeaCampaignId,
    opts?: {
      upgrades?: ShipUpgrades;
      officers?: OfficerId[];
      tavernOfficers?: TavernOfficerId[];
      contracts?: BlackContractId[];
      generatedContract?: GeneratedContract | null;
      ngPlusActive?: boolean;
      ownedDlcTools?: DlcToolId[];
      fromUserGesture?: boolean;
    },
  ): void {
    this.playMode = 'campaign';
    this.activeSeaId = seaId;
    this.activeGeneratedContract = opts?.generatedContract ?? null;
    this.ngPlusActive = Boolean(opts?.ngPlusActive);
    if (opts?.upgrades) this.upgrades = { ...opts.upgrades };
    if (opts?.officers) this.activeOfficers = [...opts.officers];
    if (opts?.tavernOfficers) this.activeTavernOfficers = [...opts.tavernOfficers];
    if (opts?.contracts) this.activeContracts = [...opts.contracts];
    if (opts?.ownedDlcTools) this.ownedDlcTools = [...opts.ownedDlcTools];
    this.refreshCachedModifiers();

    const actId: ActId =
      this.activeGeneratedContract?.actId ??
      (seaId === 'base1' || seaId === 'dlc1' ? 1 : seaId === 'base2' || seaId === 'dlc2' ? 2 : 3);
    this.act = actId;

    const mods = this.cachedContractMods;
    const genMods = this.activeGeneratedContract
      ? computeGeneratedContractMods(this.activeGeneratedContract)
      : null;
    this.weather = genMods?.forceCalm
      ? 'calm'
      : mods.forceSquall || genMods?.lightningMastHazard
        ? 'squall'
        : 'tailwind';
    this.weatherTimer = 36;
    this.hunterSpawnTimer = genMods?.hunterIntervalSec ?? 0;

    this.rebuildActArena(actId);
    this.resetVoyage();
    this.startPlay(opts?.fromUserGesture ?? true);
  }

  public retreatGeneratedContract(): void {
    if (!this.activeGeneratedContract) {
      this.returnToMenu();
      return;
    }
    const contract = this.activeGeneratedContract;
    const bonus = Math.round(this.runDoubloonsBonus * 0.5);
    this.activeGeneratedContract = null;
    this.audio.playUiClick();
    this.onGeneratedContractEnd?.({ contract, outcome: 'retreat', bonusDoubloons: bonus });
    this.resetVoyage();
    this.setMode('title');
  }

  public triggerCalmRitual(): void {
    if (this.mode !== 'playing') return;
    if (this.ship.sailLevel !== 0 && this.weather !== 'calm') return;
    if (this.calmRitualCooldown > 0) return;

    this.calmRitualCooldown = 4.0;
    const entry = rollCalmRitualCatch(this.activeSeaId, Math.random(), getPortDayKey());
    this.calmRitualResult = entry;
    this.runDoubloonsBonus += entry.doubloonsEarned;
    this.audio.playPickup();
    this.spawnRing(this.ship.x, this.ship.heave + 0.4, this.ship.z, '#5CE8D8', 7.2, 0.5);
    this.spawnBurst(this.ship.x, this.ship.heave + 1.0, this.ship.z, 0x7be0ff, 12);
    const rt = getRetentionTranslations(this.language);
    const catchName = rt[`catch_${entry.catchId}` as keyof typeof rt] ?? entry.catchId;
    this.spawnFloatingText(
      this.ship.x,
      this.ship.heave + 5.2,
      this.ship.z,
      `+${entry.gloryEarned} ★ · ${catchName}`,
      '#7BE0FF',
      1.18,
    );
    this.setCallout(`${catchName} (+${entry.gloryEarned} / +${entry.doubloonsEarned}g)`, 3.2);
    this.onCalmCatch?.(entry);
    this.emitHud();
  }

  public triggerWingSailDash(): void {
    if (this.mode !== 'playing') return;
    if (!this.ownedDlcTools.includes('wingSail') && this.activeSeaId !== 'dlc3') return;
    if (this.wingSailCooldown > 0) return;

    this.wingSailCooldown = DLC_TOOL_SPECS.wingSail.dashCooldownSec;
    this.ship = {
      ...this.ship,
      speed: Math.min(27, this.ship.speed + 9.2),
      surgeY: Math.max(this.ship.surgeY, 1.75),
      squashY: 1.18,
      squashVel: -1.4,
    };
    this.audio.playSurge();
    this.screenShake = Math.max(this.screenShake, 0.36);
    this.spawnRing(this.ship.x, this.ship.heave + 0.6, this.ship.z, '#E6E1D5', 8.8, 0.48);
    this.spawnBurst(this.ship.x, this.ship.heave + 1.2, this.ship.z, 0xffe59c, 16);
    this.setCallout(getRetentionTranslations(this.language).tool_wingSail, 2.4);
    this.emitHud();
  }

  public setAct(actId: ActId): void {
    this.playMode = 'campaign';
    this.activeSeaId = actId === 1 ? 'base1' : actId === 2 ? 'base2' : 'base3';
    this.activeGeneratedContract = null;
    if (this.act === actId) return;
    this.act = actId;
    this.rebuildActArena(actId);
    this.resetVoyage();
  }

  public startAct(
    actId: ActId,
    upgrades?: ShipUpgrades,
    officers?: OfficerId[],
    fromUserGesture = true,
    contracts?: BlackContractId[],
  ): void {
    this.playMode = 'campaign';
    this.activeSeaId = actId === 1 ? 'base1' : actId === 2 ? 'base2' : 'base3';
    this.activeGeneratedContract = null;
    if (upgrades) this.upgrades = { ...upgrades };
    if (officers) this.activeOfficers = [...officers];
    if (contracts) this.activeContracts = [...contracts];
    this.refreshCachedModifiers();
    const mods = this.cachedContractMods;
    this.weather = mods.forceSquall ? 'squall' : 'tailwind';
    this.weatherTimer = 36;
    this.act = actId;
    this.rebuildActArena(actId);
    this.resetVoyage();
    this.startPlay(fromUserGesture);
  }

  public startEndless(
    upgrades?: ShipUpgrades,
    officers?: OfficerId[],
    fromUserGesture = true,
    contracts?: BlackContractId[],
  ): void {
    this.playMode = 'endless';
    this.activeSeaId = 'base3';
    this.activeGeneratedContract = null;
    if (upgrades) this.upgrades = { ...upgrades };
    if (officers) this.activeOfficers = [...officers];
    if (contracts) this.activeContracts = [...contracts];
    this.refreshCachedModifiers();
    const mods = this.cachedContractMods;
    this.weather = mods.forceSquall ? 'squall' : 'tailwind';
    this.weatherTimer = 34;
    this.act = 3;
    this.rebuildActArena(3);
    this.resetVoyage();
    this.startPlay(fromUserGesture);
  }

  public setMode(mode: SceneMode): void {
    this.mode = mode;
    this.onModeChange(mode);
    this.updateMusicCondition();
    if (mode === 'paused') {
      this.setCallout(this.t().calloutPaused, 2);
    }
    this.emitHud();
  }

  private triggerPlayerDefeat(): void {
    this.setCallout(this.t().calloutDefeat, 4.0);
    if (this.activeGeneratedContract) {
      const c = this.activeGeneratedContract;
      this.activeGeneratedContract = null;
      this.onGeneratedContractEnd?.({ contract: c, outcome: 'defeat', bonusDoubloons: 0 });
    }
    if (this.playMode === 'endless') {
      this.onEndlessEnd?.({
        waveReached: this.wave,
        score: this.score,
        sunkCount: this.sunkCount,
        boardedCount: this.boardedCount,
        bonusGoldCollected: this.runDoubloonsBonus,
        bossesDefeatedInRun: this.runBossesDefeated,
        bestComboInRun: this.runBestCombo,
        milesSailed: Number(this.milesSailed.toFixed(1)),
        shotsFired: this.shotsFired,
        shotsHit: this.shotsHit,
        morale: Math.round(this.morale),
        bestiaryKillsInRun: { ...this.bestiaryKillsInRun },
      });
    } else {
      this.onDefeatSummary?.({
        sunkCount: this.sunkCount,
        boardedCount: this.boardedCount,
        milesSailed: Number(this.milesSailed.toFixed(1)),
        bestComboInRun: this.runBestCombo,
        shotsFired: this.shotsFired,
        shotsHit: this.shotsHit,
        morale: Math.round(this.morale),
        bestiaryKillsInRun: { ...this.bestiaryKillsInRun },
      });
    }
    this.setMode('defeat');
  }

  public startPlay(fromUserGesture = true): void {
    if (fromUserGesture) {
      this.audio.unlock();
      this.audio.playUiClick();
    }
    if (this.mode === 'victory' || this.mode === 'defeat') {
      this.resetVoyage();
    }
    this.setMode('playing');
    this.renderer.domElement.focus({ preventScroll: true });
    this.onLogUnlock?.('logFirstSail');
    const storySpeaker = this.activeOfficers.includes('navigator')
      ? 'navigator'
      : this.activeOfficers.includes('bosun')
        ? 'bosun'
        : null;
    this.setCallout(
      this.et()[getActStoryDirectiveKey(this.act, 'opening')],
      4.2,
      storySpeaker,
    );
  }

  public hasSuspendedBattle(): boolean {
    return this.suspendedBattle !== null;
  }

  public clearSuspendedBattle(): void {
    if (!this.suspendedBattle) return;
    this.suspendedBattle = null;
    this.emitHud();
  }

  public suspendToMenu(): void {
    this.audio.playUiClick();
    if (this.mode === 'playing' || this.mode === 'paused') {
      const enemySnapshots: SuspendedEnemySnapshot[] = [];
      for (let i = 0; i < this.enemies.length; i += 1) {
        const e = this.enemies[i];
        if (!e.alive) continue;
        enemySnapshots.push({
          id: e.id,
          archetype: e.archetype,
          dlcKind: e.dlcKind,
          ngPlusAffix: e.ngPlusAffix,
          bossPhase3: e.bossPhase3,
          isContractTarget: e.isContractTarget,
          isShadowFlagship: e.isShadowFlagship,
          bossEnraged: e.bossEnraged,
          shieldBroken: e.shieldBroken,
          scale: e.scale,
          x: e.x,
          z: e.z,
          heading: e.heading,
          speed: e.speed,
          currentSpeed: e.currentSpeed,
          orbitRadius: e.orbitRadius,
          orbitAngle: e.orbitAngle,
          hp: e.hp,
          maxHp: e.maxHp,
          fireTimer: e.fireTimer,
          telegraphTimer: e.telegraphTimer,
          specialTimer: e.specialTimer,
          sailDebuffTimer: e.sailDebuffTimer,
          crewDebuffTimer: e.crewDebuffTimer,
          armorRendTimer: e.armorRendTimer,
          burnTimer: e.burnTimer,
          burnDps: e.burnDps,
          isBountyCaptain: e.isBountyCaptain,
          isBountyBeacon: e.isBountyBeacon,
        });
      }
      this.suspendedBattle = {
        activeSeaId: this.activeSeaId,
        act: this.act,
        playMode: this.playMode,
        difficulty: this.difficulty,
        ngPlusActive: this.ngPlusActive,
        activeGeneratedContract: this.activeGeneratedContract,
        contractProgress: this.contractProgress,
        contractTimedRemainingSec: this.contractTimedRemainingSec,
        contractStealthBroken: this.contractStealthBroken,
        ship: { ...this.ship },
        hullHp: this.hullHp,
        hullMaxHp: this.hullMaxHp,
        score: this.score,
        wave: this.wave,
        sunkCount: this.sunkCount,
        targetShips: this.targetShips,
        runDoubloonsBonus: this.runDoubloonsBonus,
        boardedCount: this.boardedCount,
        runBossesDefeated: this.runBossesDefeated,
        runBestCombo: this.runBestCombo,
        comboStreak: this.comboStreak,
        comboTimer: this.comboTimer,
        morale: this.morale,
        milesSailed: this.milesSailed,
        shotsFired: this.shotsFired,
        shotsHit: this.shotsHit,
        monstersSunk: this.monstersSunk,
        bestiaryKillsInRun: { ...this.bestiaryKillsInRun },
        dlcBestiaryKillsInRun: { ...this.dlcBestiaryKillsInRun },
        ammo: this.ammo,
        portCooldown: this.portCooldown,
        stbdCooldown: this.stbdCooldown,
        mineCooldown: this.mineCooldown,
        abilities: { ...this.abilities },
        weather: this.weather,
        weatherTimer: this.weatherTimer,
        merchantBuffs: { ...this.merchantBuffs },
        fleetCharmBought: this.fleetCharmBought,
        activeRelics: [...this.activeRelics],
        activeMutators: [...this.activeMutators],
        waveGoldBonusMult: this.waveGoldBonusMult,
        waveBounty: this.waveBounty ? { ...this.waveBounty } : null,
        triggeredSecrets: Array.from(this.triggeredSecrets),
        enemies: enemySnapshots,
      };
    }
    this.activeEncounterModal = null;
    this.keys.clear();
    this.touchSteer = 0;
    this.draggingCamera = false;
    this.clearVfx();
    for (const e of this.enemies) {
      this.removeAndDispose(e.built.root);
    }
    this.enemies = [];
    this.ship = createInitialShipState();
    this.playerBuilt?.setHullDamageRatio?.(1);
    this.setMode('title');
  }

  public resumeSuspendedBattle(): boolean {
    if (!this.suspendedBattle) return false;
    const snap = this.suspendedBattle;
    this.suspendedBattle = null;
    this.audio.unlock();
    this.audio.playUiClick();

    this.clearVfx();
    for (const e of this.enemies) {
      this.removeAndDispose(e.built.root);
    }
    this.enemies = [];

    const arenaChanged = this.act !== snap.act || this.activeSeaId !== snap.activeSeaId;
    this.activeSeaId = snap.activeSeaId;
    this.act = snap.act;
    this.playMode = snap.playMode;
    this.difficulty = snap.difficulty;
    this.ngPlusActive = snap.ngPlusActive;
    this.activeGeneratedContract = snap.activeGeneratedContract;
    this.contractProgress = snap.contractProgress;
    this.contractTimedRemainingSec = snap.contractTimedRemainingSec;
    this.contractStealthBroken = snap.contractStealthBroken;

    if (arenaChanged) {
      this.rebuildActArena(snap.act);
    }

    this.ship = { ...snap.ship };
    this.hullHp = snap.hullHp;
    this.hullMaxHp = snap.hullMaxHp;
    this.score = snap.score;
    this.wave = snap.wave;
    this.sunkCount = snap.sunkCount;
    this.targetShips = snap.targetShips;
    this.runDoubloonsBonus = snap.runDoubloonsBonus;
    this.boardedCount = snap.boardedCount;
    this.runBossesDefeated = snap.runBossesDefeated;
    this.runBestCombo = snap.runBestCombo;
    this.comboStreak = snap.comboStreak;
    this.comboTimer = snap.comboTimer;
    this.morale = snap.morale;
    this.milesSailed = snap.milesSailed;
    this.shotsFired = snap.shotsFired;
    this.shotsHit = snap.shotsHit;
    this.monstersSunk = snap.monstersSunk;
    this.bestiaryKillsInRun = { ...snap.bestiaryKillsInRun };
    this.dlcBestiaryKillsInRun = { ...snap.dlcBestiaryKillsInRun };
    this.ammo = snap.ammo;
    this.portCooldown = snap.portCooldown;
    this.stbdCooldown = snap.stbdCooldown;
    this.mineCooldown = snap.mineCooldown;
    this.abilities = { ...snap.abilities };
    this.weather = snap.weather;
    this.weatherTimer = snap.weatherTimer;
    this.merchantBuffs = { ...snap.merchantBuffs };
    this.fleetCharmBought = snap.fleetCharmBought;
    this.activeRelics = [...snap.activeRelics];
    this.activeMutators = [...snap.activeMutators];
    this.waveGoldBonusMult = snap.waveGoldBonusMult;
    this.waveBounty = snap.waveBounty ? { ...snap.waveBounty } : null;
    this.triggeredSecrets = new Set(snap.triggeredSecrets);

    this.recomputePlayerStats();
    this.playerBuilt?.setHullDamageRatio?.(this.hullHp / Math.max(1, this.hullMaxHp));

    for (const eSnap of snap.enemies) {
      const restored = this.createEnemyShip({
        id: eSnap.id,
        archetype: eSnap.archetype,
        dlcKind: eSnap.dlcKind,
        ngPlusAffix: eSnap.ngPlusAffix,
        isContractTarget: eSnap.isContractTarget,
        isShadowFlagship: eSnap.isShadowFlagship,
        scale: eSnap.scale,
        x: eSnap.x,
        z: eSnap.z,
        hp: eSnap.maxHp,
        speed: eSnap.speed,
        orbitRadius: eSnap.orbitRadius,
        orbitAngle: eSnap.orbitAngle,
        fireTimer: eSnap.fireTimer,
      });
      restored.hp = eSnap.hp;
      restored.heading = eSnap.heading;
      restored.currentSpeed = eSnap.currentSpeed;
      restored.bossEnraged = eSnap.bossEnraged;
      restored.bossPhase3 = eSnap.bossPhase3;
      restored.shieldBroken = eSnap.shieldBroken;
      restored.telegraphTimer = eSnap.telegraphTimer;
      restored.specialTimer = eSnap.specialTimer;
      restored.sailDebuffTimer = eSnap.sailDebuffTimer;
      restored.crewDebuffTimer = eSnap.crewDebuffTimer;
      restored.armorRendTimer = eSnap.armorRendTimer;
      restored.burnTimer = eSnap.burnTimer;
      restored.burnDps = eSnap.burnDps;
      restored.isBountyCaptain = eSnap.isBountyCaptain;
      restored.isBountyBeacon = eSnap.isBountyBeacon;
      restored.built.root.position.set(restored.x, 0, restored.z);
      restored.built.root.rotation.y = restored.heading;
      this.enemies.push(restored);
    }

    this.setMode('playing');
    this.emitHud();
    return true;
  }

  public debugFinishCurrentSea(scoreOverride?: number): void {
    if (!import.meta.env.DEV) return;
    if (typeof scoreOverride === 'number' && Number.isFinite(scoreOverride)) {
      this.score = scoreOverride;
    } else {
      this.score += 800;
    }
    this.sunkCount = Math.max(this.sunkCount, this.targetShips);
    this.setCallout(this.t().calloutVictory, 4.0);
    if (this.activeSeaId.startsWith('dlc')) {
      this.onDlcSeaComplete?.({
        seaId: this.activeSeaId as DlcSeaId,
        score: this.score,
        sunkCount: this.sunkCount,
        dlcBestiaryKills: { ...this.dlcBestiaryKillsInRun },
      });
    } else {
      const finishedContract = this.activeGeneratedContract;
      if (finishedContract) {
        this.onGeneratedContractEnd?.({
          contract: finishedContract,
          outcome: 'victory',
          bonusDoubloons: this.runDoubloonsBonus,
        });
        this.activeGeneratedContract = null;
      }
      this.onActComplete?.({
        act: this.act,
        score: this.score,
        sunkCount: this.sunkCount,
        boardedCount: this.boardedCount,
        bonusGoldCollected: this.runDoubloonsBonus,
        bossesDefeatedInRun: this.runBossesDefeated,
        bestComboInRun: this.runBestCombo,
        milesSailed: Number(this.milesSailed.toFixed(1)),
        shotsFired: this.shotsFired,
        shotsHit: this.shotsHit,
        morale: Math.round(this.morale),
        bestiaryKillsInRun: { ...this.bestiaryKillsInRun },
        ngPlusActive: this.ngPlusActive,
        ngPlusPendingVexmoreChoice: this.ngPlusActive && this.act === 3,
        generatedContractVictory: finishedContract,
      });
    }
    this.setMode('victory');
    this.emitHud();
  }

  public returnToMenu(): void {
    this.audio.playUiClick();
    this.suspendedBattle = null;
    this.resetVoyage();
    this.setMode('title');
  }

  public resetVoyage(): void {
    this.suspendedBattle = null;
    this.ship = createInitialShipState();
    this.portCooldown = 0;
    this.stbdCooldown = 0;
    this.mineCooldown = 0;
    this.morale = 75;
    this.mutinyWarned = false;
    this.goldDrainAccum = 0;
    this.seaEventTimer = 24;
    this.merchantSpawnTimer = 18;
    this.rogueWaveTimer = 19;
    this.rogueWave = {
      active: false,
      x: 0,
      z: 0,
      radius: 44,
      amplitude: 0,
      dirX: 1,
      dirZ: 0,
    };
    this.activeEncounterModal = null;
    this.merchantBuffs = createDefaultRunMerchantBuffs();
    this.fleetCharmBought = false;
    this.surgeonHealAccum = 0;
    this.activeRelics = [];
    this.activeMutators = [];
    this.refreshCachedModifiers();
    this.routeChoices = [];
    this.mutatorChoices = [];
    this.pendingNextWaveMode = null;
    this.pendingBoardingTargetId = null;
    this.windGust = null;
    this.windGustSpawnTimer = 6.5;
    this.windGustRiddenCount = 0;
    this.wasInWindGust = false;
    this.windGustBountyAccum = 0;
    this.waveGoldBonusMult = 1;
    this.vortexCharge = 0;
    this.vortexBoostTimer = 0;
    this.treasureSpot = null;
    this.oilSlicks = [];
    this.lightningArcs = [];
    if (this.escortConvoy) {
      this.removeAndDispose(this.escortConvoy.built.root);
      this.escortConvoy = null;
    }
    this.milesSailed = 0;
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.monstersSunk = 0;
    this.bestiaryKillsInRun = {};
    this.dlcBestiaryKillsInRun = {};
    this.frostFreezeSec = 0;
    this.wingSailCooldown = 0;
    this.calmRitualCooldown = 0;
    this.calmRitualResult = null;
    this.tideState = this.activeSeaId === 'dlc1' ? computeTideState(0) : null;
    this.abilities = createInitialAbilityState();
    this.doubleBroadsideLurchTimer = 0;
    this.doubleBroadsidePunishAnnounced = false;
    this.smokeSpawnTimer = 0;
    this.reefDamageCooldown = 0;
    this.enemyPairCooldowns.clear();
    for (const wp of this.whirlpools) wp.coreDamageCd = 0;
    this.sunkCount = 0;
    this.score = 0;
    this.runDoubloonsBonus = 0;
    this.boardedCount = 0;
    this.runBossesDefeated = 0;
    this.runBestCombo = 0;
    this.comboStreak = 0;
    this.comboTimer = 0;
    this.triggeredSecrets.clear();
    this.litShoalIndices.clear();
    this.broadsideFiredThisTick = false;
    this.fogHulkHoldSec = 0;
    this.fogHulkPrompted = false;
    for (const h of this.headlands) h.setBrazierLit(false);
    if (this.lighthouseRelic) {
      this.lighthouseRelic.collected = false;
      this.lighthouseRelic.built.group.visible = true;
    }
    if (this.beamBellProp) {
      this.beamBellProp.completed = false;
      this.beamBellProp.built.group.visible = true;
      this.beamBellProp.built.setHighlight?.(false);
    }
    if (this.fogHulkProp) {
      this.fogHulkProp.completed = false;
      this.fogHulkProp.built.group.visible = true;
    }
    if (this.stormBuoyProp) {
      this.stormBuoyProp.completed = false;
      this.stormBuoyProp.built.group.visible = true;
      this.stormBuoyProp.built.setHighlight?.(false);
    }
    if (this.reefChestProp) {
      this.reefChestProp.completed = false;
      this.reefChestProp.built.group.visible = true;
      this.reefChestProp.built.setHighlight?.(false);
    }
    this.litShadowStraitIndices.clear();
    for (const sb of this.shadowStraitBuoys) {
      sb.built.group.visible = true;
      sb.built.setHighlight?.(false);
    }
    if (this.stormRiftProp) {
      this.stormRiftProp.completed = false;
      this.stormRiftProp.built.group.visible = true;
      this.stormRiftProp.built.setHighlight?.(false);
    }
    for (const rn of this.retroSecretNodes) {
      rn.collected = false;
      rn.built.group.visible = true;
    }
    for (const dn of this.dlcSecretNodes) {
      dn.collected = false;
      dn.built.group.visible = true;
    }
    this.screenShake = 0;
    this.hitstopTimer = 0;
    stepCameraRecoil(this.cameraRecoil, 0.016, true);
    this.lightningAlpha = 0;
    this.mastLightning = {
      nextTimer: 16,
      warningTimer: 0,
      targetKind: 'enemy',
      targetEnemyId: null,
      silhouetteTimer: 0,
    };
    this.playerSailBurnTimer = 0;
    this.playerSailBurnTickAccum = 0;
    this.playerSailFlameSpawnTimer = 0;
    this.playerSailCharred = false;
    this.playerBuilt?.setLightningSailState?.('none');
    this.abyssalEyeState = createAbyssalEyeState();
    this.abyssalEyeStep.timeScale = 1;
    this.abyssalEyeStep.cameraCrouchFactor = 1;
    this.abyssalEyeStep.splashAlpha = 0;
    this.abyssalEyeStep.flashAlpha = 0;
    this.abyssalEyeCooldown = 0;
    this.krakenWave2DelayTimer = 0;
    this.krakenTeaser = {
      state: createIdleKrakenTeaserState(),
      eventKind: 'whirlpool',
      originX: 0,
      originZ: 0,
      targetX: 0,
      targetZ: 0,
      targetEnemyId: null,
      triggersLeftInFight:
        this.act === 3 && this.playMode === 'campaign' && !this.activeSeaId.startsWith('dlc') ? 3 : 0,
      nextWhirlpoolTimer: 10.5,
      vexmoreTriggered: false,
    };
    if (this.krakenTentacle) {
      this.krakenTentacle.group.visible = false;
    }
    this.highMoraleAnnounced = false;
    const contractMods = this.cachedContractMods;
    const genMods = this.activeGeneratedContract
      ? computeGeneratedContractMods(this.activeGeneratedContract)
      : null;
    this.weather = genMods?.forceCalm
      ? 'calm'
      : contractMods.forceSquall || genMods?.lightningMastHazard
        ? 'squall'
        : 'tailwind';
    this.weatherTimer = 36;
    const wSpec = WEATHER_SPECS[this.weather];
    this.seaParams = {
      ...this.seaParams,
      waveHeight: Number((this.baseActWaveHeight * wSpec.waveMult).toFixed(2)),
      windSpeed: Number((this.baseActWindSpeed * wSpec.windMult * (genMods?.windMult ?? 1)).toFixed(2)),
    };
    this.clearVfx();
    this.playerBuilt?.setUpgradeTier(getTotalUpgradeLevel(this.upgrades));
    this.playerBuilt?.setCrestStyle?.(this.equippedCrest);
    this.playerBuilt?.setCosmeticStyle?.({
      bannerId: this.equippedBanner,
      sailDye: this.equippedSailDye,
      lanternColor: this.equippedLantern,
      hasPersonalFlag: this.hasPersonalFlag,
    });
    this.playerBuilt?.setShipLoadoutStyle?.(
      this.shipClass,
      this.equippedFigurehead,
      this.equippedHullModule,
    );
    this.playerBuilt?.setHullDamageRatio?.(1);
    this.spawnEnemiesForDifficulty();
    this.spawnArenaBarrels();
    this.callout = this.t().calloutDefault;
    this.calloutSpeaker = null;
    this.lastOfficerBarkSec = -99;
    this.lowHullBarkSent = false;
    this.updateMusicCondition();
    this.emitHud();
  }

  private clearVfx(): void {
    for (const p of this.projectiles) {
      this.releaseProjectileSlot(p.slot);
      if (this.freeProjectileObjs.length < this.maxInstProjectiles) {
        this.freeProjectileObjs.push(p);
      }
    }
    for (const sp of this.smokePuffs) this.releaseSmokePuff(sp);
    for (const m of this.activeMines) {
      this.removeAndDispose(m.mesh);
    }
    for (const fm of this.floatingMines) this.removeAndDispose(fm.built.group);
    for (const ws of this.wreckageSites) this.removeAndDispose(ws.built.group);
    if (this.merchantSite) {
      this.removeAndDispose(this.merchantSite.built.root);
      this.merchantSite = null;
    }
    if (this.escortConvoy) {
      this.removeAndDispose(this.escortConvoy.built.root);
      this.escortConvoy = null;
    }
    for (const ec of this.extraEscortConvoys) {
      this.removeAndDispose(ec.built.root);
    }
    this.extraEscortConvoys = [];
    if (this.stormEyeZone) {
      this.removeAndDispose(this.stormEyeZone.built.group);
      this.stormEyeZone = null;
    }
    for (const b of this.fallingBoulders) {
      this.removeAndDispose(b.mesh);
    }
    if (this.waypointBeacon) {
      this.removeAndDispose(this.waypointBeacon.group);
      this.waypointBeacon = null;
    }
    this.tmpDummy.position.set(0, -999, 0);
    this.tmpDummy.scale.setScalar(0);
    this.tmpDummy.updateMatrix();
    if (this.instBurstMesh) {
      let burstMin = this.maxInstBurst;
      let burstMax = -1;
      for (let i = 0; i < this.maxInstBurst; i += 1) {
        const pt = this.instBurstPool[i];
        if (!pt?.active) continue;
        pt.active = false;
        this.instBurstMesh.setMatrixAt(i, this.tmpDummy.matrix);
        if (i < burstMin) burstMin = i;
        if (i > burstMax) burstMax = i;
      }
      if (burstMax >= burstMin) {
        this.flushInstancedMatrixRange(this.instBurstMesh, burstMin, burstMax);
      }
    }
    if (this.instSplinterMesh) {
      let splinterMin = this.maxInstSplinter;
      let splinterMax = -1;
      for (let i = 0; i < this.maxInstSplinter; i += 1) {
        const pt = this.instSplinterPool[i];
        if (!pt?.active) continue;
        pt.active = false;
        this.instSplinterMesh.setMatrixAt(i, this.tmpDummy.matrix);
        if (i < splinterMin) splinterMin = i;
        if (i > splinterMax) splinterMax = i;
      }
      if (splinterMax >= splinterMin) {
        this.flushInstancedMatrixRange(this.instSplinterMesh, splinterMin, splinterMax);
      }
    }
    if (this.instProjMesh) {
      this.instProjMesh.instanceMatrix.clearUpdateRanges();
      this.projDirtyMin = this.maxInstProjectiles;
      this.projDirtyMax = -1;
      this.projColorMin = this.maxInstProjectiles;
      this.projColorMax = -1;
      this.projColorDirty = false;
    }
    if (this.instFlotsamMesh) {
      let flotsamMin = this.maxInstFlotsam;
      let flotsamMax = -1;
      for (let i = 0; i < this.maxInstFlotsam; i += 1) {
        if (this.flotsamPool.items[i]) this.flotsamPool.items[i].active = false;
        if (this.flotsamSlotVisible[i]) {
          this.flotsamSlotVisible[i] = 0;
          this.instFlotsamMesh.setMatrixAt(i, this.tmpDummy.matrix);
          if (i < flotsamMin) flotsamMin = i;
          if (i > flotsamMax) flotsamMax = i;
        }
      }
      if (flotsamMax >= flotsamMin) {
        this.flushInstancedMatrixRange(this.instFlotsamMesh, flotsamMin, flotsamMax);
      }
      this.flotsamNeedsClear = false;
    }
    this.foamCursor = 0;
    this.foamColorDirty = false;
    if (this.foamHasGpuData && this.foamPosAttr && this.foamAlphaAttr) {
      const pos = this.foamPosAttr.array as Float32Array;
      const alpha = this.foamAlphaAttr.array as Float32Array;
      let foamMin = this.maxFoamParticles;
      let foamMax = -1;
      for (let i = 0; i < this.foamPool.length; i += 1) {
        const p = this.foamPool[i];
        if (p.active || alpha[i] !== 0 || pos[i * 3 + 1] !== -999) {
          p.active = false;
          p.life = 0;
          alpha[i] = 0;
          pos[i * 3 + 1] = -999;
          if (i < foamMin) foamMin = i;
          if (i > foamMax) foamMax = i;
        }
      }
      if (foamMax >= foamMin) {
        const endIdx = foamMax + 1;
        this.flushFoamBufferAttr(this.foamPosAttr, endIdx, 3, foamMin);
        this.flushFoamBufferAttr(this.foamAlphaAttr, endIdx, 1, foamMin);
      }
    } else {
      for (let i = 0; i < this.foamPool.length; i += 1) {
        this.foamPool[i].active = false;
        this.foamPool[i].life = 0;
      }
    }
    this.foamHasGpuData = false;
    this.speedSpray?.reset();
    this.lightningAlpha = 0;
    this.flashLightIntensity = 0;
    if (this.flashLight) this.flashLight.intensity = 0;
    this.courseWaypoint = null;
    this.treasureSpot = null;
    this.oilSlicks = [];
    this.lightningArcs = [];
    for (const bolt of this.lightningBolts3D) {
      this.releaseLightningBolt3D(bolt);
    }
    this.lightningBolts3D.length = 0;
    if (this.krakenTentacle) {
      this.krakenTentacle.group.visible = false;
    }
    this.krakenTeaser.state = createIdleKrakenTeaserState();
    this.playerBuilt?.setLightningSailState?.('none');
    this.projectiles.length = 0;
    for (let i = 0; i < this.mortarZones.length; i += 1) {
      this.releaseMortarBeacon3D(this.mortarZones[i].beacon3D);
    }
    this.mortarZones = [];
    this.activeMines = [];
    this.floatingMines = [];
    this.wreckageSites = [];
    this.fallingBoulders = [];
    for (let i = 0; i < this.smokePuffs.length; i += 1) {
      this.releaseSmokePuff(this.smokePuffs[i]);
    }
    this.smokePuffs.length = 0;
    this.enemyPairCooldowns.clear();
    for (let i = 0; i < this.floatingTexts.length; i += 1) {
      if (this.freeFloatingTextPool.length < 96) this.freeFloatingTextPool.push(this.floatingTexts[i]);
    }
    this.floatingTexts.length = 0;
    for (let i = 0; i < this.flashRings.length; i += 1) {
      if (this.freeFlashRingPool.length < 48) this.freeFlashRingPool.push(this.flashRings[i]);
    }
    this.flashRings.length = 0;
    for (let i = 0; i < this.wakeNodes.length; i += 1) {
      if (this.freeWakeNodePool.length < 96) this.freeWakeNodePool.push(this.wakeNodes[i]);
    }
    this.wakeNodes.length = 0;
    this.grappleVfx = null;
    if (this.harpoonTetherRig) {
      this.harpoonTetherRig.group.visible = false;
    }
  }

  public setMuted(muted: boolean): void {
    this.audio.setMuted(muted);
  }

  public setSeaParam<K extends keyof SeaParams>(key: K, value: SeaParams[K]): void {
    this.seaParams[key] = value;
    this.updateMusicCondition();
    this.emitHud();
  }

  public setBloomStrength(strength: number): void {
    this.bloomStrength = strength;
    if (this.bloomPass) {
      this.bloomPass.strength = strength;
    }
  }

  public setTouchSteer(steer: number): void {
    this.touchSteer = Math.max(-1, Math.min(1, steer));
  }

  public changeSail(delta: -1 | 1): void {
    this.ship = { ...this.ship, sailLevel: stepSailLevel(this.ship.sailLevel, delta) };
    this.playerBuilt.setSailAmount(this.ship.sailLevel);
    this.audio.playUiClick();
    this.emitHud();
  }

  public setAmmo(ammo: AmmoType): void {
    this.ammo = ammo;
    this.audio.playUiClick();
    this.emitHud();
  }

  public triggerMine(): void {
    if (this.mode !== 'playing' || this.mineCooldown > 0.05) return;
    const sternX = this.ship.x - Math.sin(this.ship.heading) * 4.6;
    const sternZ = this.ship.z + Math.cos(this.ship.heading) * 4.6;
    const wy = this.sampleOceanY(sternX, sternZ);

    const group = new THREE.Group();
    const keg = new THREE.Mesh(this.sharedMineKegGeo, this.sharedMineKegMat);
    group.add(keg);
    const band = new THREE.Mesh(this.sharedMineBandGeo, this.sharedMineBandMat);
    band.rotation.x = Math.PI / 2;
    group.add(band);
    const emberMat = new THREE.MeshBasicMaterial({ color: 0xff6228 });
    const ember = new THREE.Mesh(this.sharedMineEmberGeo, emberMat);
    ember.position.y = 0.78;
    group.add(ember);

    group.position.set(sternX, wy + 0.15, sternZ);
    this.scene.add(group);
    this.activeMines.push({
      x: sternX,
      z: sternZ,
      armTimer: 0.55,
      life: 28,
      mesh: group,
      emberMat,
    });
    this.mineCooldown = MINE_COOLDOWN_SEC;
    this.audio.playMineDrop();
    this.spawnRing(sternX, wy + 0.25, sternZ, '#FF8A42', 4.2, 0.36);
    this.setCallout(this.et().calloutMineDropped, 2.4);
    this.emitHud();
  }

  private getRadarGeometry(w: number, h: number) {
    const isShort = h < 520;
    const isNarrow = w < 768;
    const radius = isShort ? 24 : isNarrow ? 26 : 46;
    const cx = isShort ? 34 : isNarrow ? 38 : 66;
    const cy = isShort
      ? Math.round(h * 0.45)
      : isNarrow
        ? Math.max(180, h - 148)
        : h - 72;
    const mapRange = RADAR_MAP_RANGE;
    const scale = (radius - 5) / mapRange;
    return { cx, cy, radius, mapRange, scale };
  }

  private getNearbyInteractKind():
    | { kind: 'wreckage'; site: WreckageSite }
    | { kind: 'merchant'; site: MerchantSite }
    | null {
    for (const ws of this.wreckageSites) {
      if (!ws.active) continue;
      const dx = ws.x - this.ship.x;
      const dz = ws.z - this.ship.z;
      if (dx * dx + dz * dz <= 12.2 * 12.2) {
        return { kind: 'wreckage', site: ws };
      }
    }
    if (this.merchantSite && this.merchantSite.active) {
      const dx = this.merchantSite.x - this.ship.x;
      const dz = this.merchantSite.z - this.ship.z;
      if (dx * dx + dz * dz <= 13.8 * 13.8) {
        return { kind: 'merchant', site: this.merchantSite };
      }
    }
    return null;
  }

  public triggerInteract(): void {
    if (this.mode !== 'playing' || this.activeEncounterModal !== null) return;
    const found = this.getNearbyInteractKind();
    if (!found) return;
    this.keys.clear();
    this.touchSteer = 0;
    this.draggingCamera = false;
    this.activeEncounterModal = found.kind;
    this.audio.playUiClick();
    this.emitHud();
  }

  public resolveActiveWreckageChoice(choice: WreckageChoice): void {
    let found: WreckageSite | null = null;
    let fallbackSite: WreckageSite | null = null;
    for (let i = 0; i < this.wreckageSites.length; i += 1) {
      const ws = this.wreckageSites[i];
      if (!ws.active) continue;
      if (!fallbackSite) fallbackSite = ws;
      const dx = ws.x - this.ship.x;
      const dz = ws.z - this.ship.z;
      if (dx * dx + dz * dz <= 22 * 22) {
        found = ws;
        break;
      }
    }
    found = found ?? fallbackSite;

    if (!found) {
      this.activeEncounterModal = null;
      this.emitHud();
      return;
    }

    found.active = false;
    this.removeAndDispose(found.built.group);

    const outcome = resolveWreckageChoice(choice, this.act, Math.random());
    const goldEarned = Math.round(outcome.doubloonsGain * this.playerStats.doubloonGainMult);
    this.runDoubloonsBonus += goldEarned;
    this.score += choice === 'risk' ? 240 : 120;
    const healAmt = Math.round(this.hullMaxHp * outcome.healRatio);
    this.hullHp = Math.min(this.hullMaxHp, this.hullHp + healAmt);
    this.morale = Math.max(15, Math.min(100, this.morale + outcome.moraleDelta));
    this.recomputePlayerStats();

    const wy = this.sampleOceanY(found.x, found.z);
    this.spawnBurst(found.x, wy + 2.0, found.z, 0xffd257, 18);
    this.spawnRing(found.x, wy + 0.7, found.z, '#FFD257', 9.5, 0.52);
    this.emitWorldCoinFly(found.x, wy + 2.0, found.z, choice === 'risk' ? 8 : 5);
    this.spawnFloatingText(
      found.x,
      wy + 5.2,
      found.z,
      `+${goldEarned}g  +${healAmt} HP`,
      '#FFE082',
      1.26,
    );

    if (outcome.ambushSpawnCount > 0) {
      this.audio.playBossHorn();
      this.screenShake = Math.max(this.screenShake, 0.65);
      const aliveCount = this.countAliveEnemies();
      if (aliveCount < 7) {
        const spec = DIFFICULTY_SPECS[this.difficulty];
        const ang = Math.random() * Math.PI * 2;
        const ax = Math.max(-108, Math.min(108, found.x + Math.cos(ang) * 32));
        const az = Math.max(-108, Math.min(108, found.z + Math.sin(ang) * 32));
        this.targetShips += 1;
        this.enemies.push(
          this.createEnemyShip({
            id: 750 + this.propIdSeq++,
            archetype: 'brig',
            scale: 1.0,
            x: ax,
            z: az,
            hp: Math.round(92 * spec.enemyHpMultiplier * ACT_SPECS[this.act].enemyHpMult),
            speed: 7.1,
            orbitRadius: 34,
            orbitAngle: ang,
            fireTimer: 2.0,
          }),
        );
      }
      this.setCallout(this.et().wreckageTrapCallout, 3.6);
    } else {
      this.audio.playBoarding();
      this.setCallout(this.et().wreckageSafeCallout, 3.2);
    }

    for (let m = 0; m < outcome.armExtraMines; m += 1) {
      const a = Math.random() * Math.PI * 2;
      const dist = 10 + m * 5;
      this.spawnFloatingMineHazard(
        Math.max(-114, Math.min(114, found.x + Math.cos(a) * dist)),
        Math.max(-114, Math.min(114, found.z + Math.sin(a) * dist)),
      );
    }

    this.activeEncounterModal = null;
    this.emitHud();
  }

  public buyMerchantOffer(
    offerId: MerchantOfferId,
    walletGold: number,
  ): { purchased: boolean; walletSpent: number; runSpent: number } {
    const spendable = Math.max(0, walletGold) + Math.max(0, this.runDoubloonsBonus);
    const res = purchaseMerchantOffer({
      offerId,
      spendableDoubloons: spendable,
      buffs: this.merchantBuffs,
      hullHp: this.hullHp,
      hullMaxHp: this.hullMaxHp,
      morale: this.morale,
      fleetCharmBought: this.fleetCharmBought,
    });
    if (!res.purchased) {
      return { purchased: false, walletSpent: 0, runSpent: 0 };
    }
    const runSpent = Math.min(this.runDoubloonsBonus, res.cost);
    const walletSpent = res.cost - runSpent;
    this.runDoubloonsBonus -= runSpent;
    this.merchantBuffs = res.nextBuffs;
    this.hullHp = res.nextHullHp;
    this.morale = res.nextMorale;
    this.fleetCharmBought = res.fleetCharmBought;
    this.recomputePlayerStats();
    this.audio.playPickup();
    this.spawnBurst(this.ship.x, this.ship.heave + 2.2, this.ship.z, 0x54f2a8, 12);
    this.spawnRing(this.ship.x, this.ship.heave + 0.6, this.ship.z, '#54F2A8', 6.5, 0.45);
    this.emitHud();
    return { purchased: true, walletSpent, runSpent };
  }

  public closeEncounterModal(): void {
    if (this.activeEncounterModal === 'merchant') {
      this.setCallout(this.et().merchantDockedCallout, 2.6);
    }
    this.activeEncounterModal = null;
    this.emitHud();
  }

  public clearWaypoint(): void {
    this.courseWaypoint = null;
    if (this.waypointBeacon) {
      this.removeAndDispose(this.waypointBeacon.group);
      this.waypointBeacon = null;
    }
    this.setCallout(this.et().waypointClearedCallout, 2.0);
    this.emitHud();
  }

  private spawnWreckageSite(x: number, z: number): void {
    const built = buildWreckageCluster();
    const wy = this.sampleOceanY(x, z);
    built.group.position.set(x, wy, z);
    this.scene.add(built.group);
    this.wreckageSites.push({
      id: this.propIdSeq++,
      x,
      z,
      built,
      active: true,
    });
    // Flank drifting wreckage with 2 visible crimson sea-mine buoys
    this.spawnFloatingMineHazard(
      Math.max(-114, Math.min(114, x - 9.5)),
      Math.max(-114, Math.min(114, z + 5.5)),
    );
    this.spawnFloatingMineHazard(
      Math.max(-114, Math.min(114, x + 9.5)),
      Math.max(-114, Math.min(114, z - 5.5)),
    );
  }

  private spawnFloatingMineHazard(x: number, z: number): void {
    const built = buildFloatingMineBuoy();
    const wy = this.sampleOceanY(x, z);
    built.group.position.set(x, wy, z);
    this.scene.add(built.group);
    this.floatingMines.push({
      id: this.propIdSeq++,
      x,
      z,
      built,
      alive: true,
      life: 55,
    });
  }

  private spawnMerchantSite(): void {
    if (this.merchantSite) {
      this.removeAndDispose(this.merchantSite.built.root);
      this.merchantSite = null;
    }
    const angle = this.ship.heading + (Math.random() > 0.5 ? 0.6 : -0.6);
    const mx = Math.max(-100, Math.min(100, this.ship.x + Math.sin(angle) * 44));
    const mz = Math.max(-100, Math.min(100, this.ship.z - Math.cos(angle) * 44));
    const built = buildMerchantSkiff();
    const my = this.sampleOceanY(mx, mz);
    built.root.position.set(mx, my, mz);
    this.scene.add(built.root);
    this.merchantSite = {
      id: this.propIdSeq++,
      x: mx,
      z: mz,
      heading: normalizeAngle(angle + Math.PI * 0.5),
      speed: 2.7,
      built,
      active: true,
      life: 56,
    };
    this.audio.playPickup();
    this.setCallout(this.et().merchantEventTitle, 3.6);
  }

  private triggerCliffRockfall(ix: number, iz: number, obsX: number, obsZ: number): void {
    const outX = ix - obsX;
    const outZ = iz - obsZ;
    const len = Math.max(0.01, Math.hypot(outX, outZ));
    const nx = outX / len;
    const nz = outZ / len;

    this.audio.playCollision(true);
    this.screenShake = Math.max(this.screenShake, 0.72);
    this.setCallout(this.et().calloutRockfall, 3.0);
    this.spawnBurst(ix, 11, iz, 0x8ea2c8, 12);

    for (let i = 0; i < 4; i += 1) {
      const mesh = buildFallingBoulderMesh(this.act === 3);
      const spreadX = (Math.random() - 0.5) * 6.5;
      const spreadZ = (Math.random() - 0.5) * 6.5;
      const bx = ix + spreadX;
      const by = 13 + Math.random() * 5;
      const bz = iz + spreadZ;
      mesh.position.set(bx, by, bz);
      this.scene.add(mesh);
      this.fallingBoulders.push({
        mesh,
        x: bx,
        y: by,
        z: bz,
        vx: nx * (6 + Math.random() * 5) + (Math.random() - 0.5) * 3.5,
        vy: 1.5 + Math.random() * 2.5,
        vz: nz * (6 + Math.random() * 5) + (Math.random() - 0.5) * 3.5,
        life: 3.5,
        splashed: false,
      });
    }
  }

  public triggerSurge(): void {
    if (this.mode !== 'playing') return;
    const { ship, triggered } = triggerWaveSurge(this.ship, this.playerStats.surgeCooldown);
    if (!triggered) return;
    this.ship = ship;
    const frostRes = stepFrostFreeze(this.frostFreezeSec, 0, true);
    if (frostRes.brokeFree) {
      this.frostFreezeSec = 0;
      const rt = getRetentionTranslations(this.language);
      this.spawnBurst(this.ship.x, this.ship.heave + 1.4, this.ship.z, 0x9ce6ff, 16);
      this.spawnFloatingText(this.ship.x, this.ship.heave + 5.6, this.ship.z, rt.hudFrostBreak, '#9CE6FF', 1.24);
    }
    this.audio.playSurge();
    this.screenShake = Math.max(this.screenShake, 0.25);
    this.setCallout(this.t().calloutWaveSurge, 2.0);
    this.spawnFloatingText(
      this.ship.x,
      this.ship.heave + 4.4,
      this.ship.z,
      this.t().combatSurge,
      '#7BE0FF',
      1.15,
    );
    this.spawnRing(this.ship.x, this.ship.heave + 0.4, this.ship.z, '#7BE0FF', 5.2, 0.42);
    this.spawnBurst(this.ship.x, this.ship.heave + 0.8, this.ship.z, 0x8be4ff, 12);
    if (this.abyssalEyeCooldown <= 0) {
      for (const wp of this.whirlpools) {
        if (Math.hypot(this.ship.x - wp.x, this.ship.z - wp.z) <= 10.5) {
          this.activateAbyssalEyeJump(wp.x, wp.z);
          break;
        }
      }
    }
    this.emitHud();
  }

  public triggerHarpoon(): void {
    if (this.mode !== 'playing') return;

    // Second press while latched performs winch reel-in snap (ship or sunken reef chest)!
    if (this.abilities.harpoonActiveTimer > 0 && this.abilities.harpoonTargetId !== null) {
      if (this.abilities.harpoonTargetId === HARPOON_CHEST_TARGET_ID) {
        if (this.reefChestProp && !this.reefChestProp.completed && !this.triggeredSecrets.has('reefChest')) {
          this.reefChestProp.completed = true;
          this.reefChestProp.built.group.visible = false;
          this.triggeredSecrets.add('reefChest');

          const spec = SECRET_QUEST_SPECS.reefChest;
          this.score += spec.rewardScore;
          this.runDoubloonsBonus += 45;
          this.abilities = {
            ...this.abilities,
            harpoonActiveTimer: 0,
            harpoonTargetId: null,
            stormRage: STORM_WAKE_MAX_RAGE,
          };

          const cy = this.sampleOceanY(this.reefChestProp.x, this.reefChestProp.z);
          this.audio.playHarpoon(true);
          this.audio.playBoarding();
          this.screenShake = Math.max(this.screenShake, 0.72);
          this.spawnBurst(this.reefChestProp.x, cy + 2.0, this.reefChestProp.z, 0x3ef09c, 22);
          this.spawnBurst(this.ship.x, this.ship.heave + 2.0, this.ship.z, 0xffe082, 16);
          this.spawnRing(this.reefChestProp.x, cy + 0.7, this.reefChestProp.z, '#3EF09C', 11.5, 0.58);
          this.spawnFloatingText(
            this.ship.x,
            this.ship.heave + 5.4,
            this.ship.z,
            this.t().secret7Title,
            '#3EF09C',
            1.3,
          );
          this.setCallout(this.t().secret7Reward, 3.8);
          this.emitWorldCoinFly(this.reefChestProp.x, cy + 2.0, this.reefChestProp.z, 6);
          this.onSecretComplete?.('reefChest');
          this.emitHud();
          return;
        }
        this.abilities = { ...this.abilities, harpoonActiveTimer: 0, harpoonTargetId: null };
      }

      const target = this.findAliveEnemyById(this.abilities.harpoonTargetId);
      if (target) {
        const reel = computeHarpoonReelPull(this.ship.x, this.ship.z, target.x, target.z);
        this.ship = { ...this.ship, x: reel.playerX, z: reel.playerZ, squashY: 0.86, squashVel: 1.9 };
        const isMythic = target.archetype === 'kraken' || target.archetype === 'wraith';
        const reelDmg = Math.round(
          HARPOON_REEL_DAMAGE * (isMythic ? this.playerStats.harpoonMonsterMult : 1),
        );
        const wy = this.sampleOceanY(target.x, target.z);
        if (!target.shieldBroken) {
          this.breakEnemyArmor(target, wy);
        }
        target.x = reel.enemyX;
        target.z = reel.enemyZ;
        target.hp -= reelDmg;
        target.hitFlash = 1;
        target.sailDebuffTimer = Math.max(target.sailDebuffTimer, 2.2);
        target.squashY = 0.8;
        target.squashVel = 2.4;

        this.audio.playHarpoon(true);
        this.screenShake = Math.max(this.screenShake, 0.65);
        this.spawnBurst(reel.midX, wy + 1.8, reel.midZ, 0xffd27d, 16);
        this.spawnRing(target.x, wy + 0.7, target.z, '#FFB84D', 6.8, 0.45);
        this.spawnFloatingText(
          target.x,
          wy + 4.8,
          target.z,
          `${this.t().combatHarpoon} -${reelDmg}`,
          '#FFE082',
          1.2,
        );
        this.abilities = gainStormRage(
          { ...this.abilities, harpoonActiveTimer: 0, harpoonTargetId: null },
          Math.round(14 * this.playerStats.rageGainMult),
        );
        this.setCallout(this.t().calloutHarpoonReel, 2.6);
        if (target.hp <= 0) {
          this.handleEnemyDefeated(target, wy, false);
        }
        this.emitHud();
        return;
      }
      this.abilities = { ...this.abilities, harpoonActiveTimer: 0, harpoonTargetId: null };
    }

    if (this.abilities.harpoonCooldown > 0.05) return;

    const chestCheck = canHarpoonReefChest(
      this.ship.x,
      this.ship.z,
      this.ship.heading,
      this.reefChestProp,
      Boolean(this.reefChestProp?.completed || this.triggeredSecrets.has('reefChest')),
    );
    const harpoonRange =
      54 + (this.ownedDlcTools.includes('anchorHook') ? DLC_TOOL_SPECS.anchorHook.harpoonRangeBonus : 0);
    const candidate = findHarpoonTarget(
      this.ship.x,
      this.ship.z,
      this.ship.heading,
      this.enemies,
      harpoonRange,
    );
    const candidateDist = candidate
      ? Math.hypot(candidate.x - this.ship.x, candidate.z - this.ship.z)
      : Infinity;

    if (chestCheck.canLatch && this.reefChestProp && (!candidate || chestCheck.dist <= candidateDist + 8)) {
      this.abilities = {
        ...this.abilities,
        harpoonTargetId: HARPOON_CHEST_TARGET_ID,
        harpoonActiveTimer: HARPOON_DURATION_SEC,
        harpoonCooldown: 7.5,
      };
      this.reefChestProp.built.setHighlight?.(true);
      const cy = this.sampleOceanY(this.reefChestProp.x, this.reefChestProp.z);
      this.audio.playHarpoon(false);
      this.screenShake = Math.max(this.screenShake, 0.34);
      this.spawnBurst(this.reefChestProp.x, cy + 1.8, this.reefChestProp.z, 0x3ef09c, 16);
      this.spawnRing(this.reefChestProp.x, cy + 0.7, this.reefChestProp.z, '#FFE082', 6.2, 0.46);
      this.spawnFloatingText(this.reefChestProp.x, cy + 4.8, this.reefChestProp.z, this.t().combatHarpoon, '#3EF09C', 1.2);
      this.setCallout(this.t().calloutReefChestLatch, 3.2);
      this.emitHud();
      return;
    }

    if (!candidate) {
      this.setCallout(this.t().calloutHarpoonNoTarget, 1.8);
      return;
    }

    const target = this.findAliveEnemyById(candidate.id);
    if (!target) return;

    this.abilities = {
      ...this.abilities,
      harpoonTargetId: target.id,
      harpoonActiveTimer: HARPOON_DURATION_SEC,
      harpoonCooldown: 7.5,
    };
    target.hitFlash = 0.9;
    target.sailDebuffTimer = Math.max(target.sailDebuffTimer, HARPOON_DURATION_SEC);

    const wy = this.sampleOceanY(target.x, target.z);
    if (!target.shieldBroken) {
      this.breakEnemyArmor(target, wy);
    }
    this.audio.playHarpoon(false);
    this.screenShake = Math.max(this.screenShake, 0.36);
    this.spawnBurst(target.x, wy + 1.8, target.z, 0xffb84d, 14);
    this.spawnRing(target.x, wy + 0.7, target.z, '#FFB84D', 5.8, 0.42);
    this.spawnFloatingText(target.x, wy + 5.0, target.z, this.t().combatHarpoon, '#FFD27D', 1.18);
    this.setCallout(this.t().calloutHarpoonLatch, 3.0);
    this.emitHud();
  }

  private breakEnemyArmor(enemy: EnemyShip, waterY: number): void {
    if (enemy.shieldBroken) return;
    enemy.shieldBroken = true;
    enemy.built.setSpecialShieldBroken?.(true);
    enemy.kraken?.setArmorBroken(true);
    this.spawnRing(enemy.x, waterY + 0.9, enemy.z, '#FFE082', 10.5, 0.55);
    this.spawnBurst(enemy.x, waterY + 2.5, enemy.z, 0xffe082, 16);
    if (enemy.archetype === 'kraken') {
      this.setCallout(this.et().krakenArmorBroken, 3.2);
    } else if (enemy.archetype === 'wraith') {
      this.setCallout(this.et().wraithVeilBroken, 3.2);
    }
  }

  public triggerSmoke(): void {
    if (this.mode !== 'playing') return;
    const { state, triggered } = activateSmokeAbility(this.abilities);
    if (!triggered) return;
    const relicMods = this.cachedRelicMods;
    const syns = this.cachedSynergies;
    const smokeDurationMult =
      this.activeTavernOfficers.includes('veil') || syns.includes('ghostDrift') ? 1.65 : 1;
    this.abilities = {
      ...state,
      smokeTimer: Number((state.smokeTimer * smokeDurationMult).toFixed(2)),
      smokeCooldown: Number((state.smokeCooldown * relicMods.cooldownMult).toFixed(2)),
    };
    this.smokeSpawnTimer = 0;

    this.audio.playSmoke();
    this.screenShake = Math.max(this.screenShake, 0.22);
    for (let i = 0; i < 8; i += 1) {
      this.spawnSmokePuff(true);
    }
    this.spawnRing(this.ship.x, this.ship.heave + 0.5, this.ship.z, '#5CE8D8', 8.5, 0.55);
    this.spawnFloatingText(
      this.ship.x,
      this.ship.heave + 4.8,
      this.ship.z,
      this.t().combatSmoke,
      '#6CE8D6',
      1.2,
    );
    this.setCallout(this.t().calloutSmoke, 3.2);
    this.emitHud();
  }

  public triggerStormWake(): void {
    if (this.mode !== 'playing') return;
    const { state, triggered } = activateStormWakeAbility(this.abilities);
    if (!triggered) return;
    this.abilities = state;

    this.audio.playStormWake();
    this.lightningAlpha = Math.max(this.lightningAlpha, 0.72);
    this.screenShake = Math.max(this.screenShake, 0.78);
    this.triggerFlashLight(this.ship.x, this.ship.heave + 3.2, this.ship.z, 0x7be0ff, 6.8);
    this.ship = {
      ...this.ship,
      speed: Math.min(26, this.ship.speed + 5.5),
      squashY: 1.2,
      squashVel: -1.2,
    };
    this.spawnBurst(this.ship.x, this.ship.heave + 1.5, this.ship.z, 0x7be0ff, 22);
    this.spawnRing(this.ship.x, this.ship.heave + 0.6, this.ship.z, '#7BE0FF', 13, 0.62);
    this.spawnRing(this.ship.x, this.ship.heave + 0.8, this.ship.z, '#FFE082', 9.5, 0.52);
    const syns = this.cachedSynergies;
    const stormThunder = syns.includes('stormRam') || this.activeTavernOfficers.includes('askold');
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      const dist = Math.hypot(enemy.x - this.ship.x, enemy.z - this.ship.z);
      const ey = this.sampleOceanY(enemy.x, enemy.z);
      if (dist <= 32 && !enemy.shieldBroken) {
        this.breakEnemyArmor(enemy, ey);
      }
      if (dist <= 44 && (enemy.dlcKind === 'maelstromHeart' || stormThunder)) {
        const boltDmg = enemy.dlcKind === 'maelstromHeart' ? 55 : 28;
        enemy.hp -= boltDmg;
        enemy.hitFlash = 1;
        this.lightningArcs.push({
          ax: this.ship.x,
          ay: this.ship.heave + 3.0,
          az: this.ship.z,
          bx: enemy.x,
          by: ey + 2.6,
          bz: enemy.z,
          life: 0.35,
        });
        this.spawnFloatingText(enemy.x, ey + 5.2, enemy.z, `-${boltDmg}`, '#7BE0FF', 1.2);
        if (enemy.hp <= 0) {
          this.handleEnemyDefeated(enemy, ey, false);
        }
      }
    }
    this.spawnFloatingText(
      this.ship.x,
      this.ship.heave + 5.4,
      this.ship.z,
      this.t().combatStormWake,
      '#FFE082',
      1.32,
    );
    this.setCallout(this.t().calloutStormWake, 3.6);
    this.emitHud();
  }

  private spawnSmokePuff(initialBurst = false): void {
    const sternX = this.ship.x - Math.sin(this.ship.heading) * (initialBurst ? 2.8 : 4.2);
    const sternZ = this.ship.z + Math.cos(this.ship.heading) * (initialBurst ? 2.8 : 4.2);
    const wy = this.sampleOceanY(sternX, sternZ);
    const spread = initialBurst ? 4.4 : 2.6;
    const px = sternX + (Math.random() - 0.5) * spread;
    const pz = sternZ + (Math.random() - 0.5) * spread;
    const isTeal = Math.random() < 0.35;
    const baseScale = initialBurst ? 1.55 + Math.random() * 0.7 : 1.25 + Math.random() * 0.6;
    const life = initialBurst ? 2.4 : 2.1;
    this.spawnPooledSmokePuff(
      px,
      wy + 1.1 + Math.random() * 0.7,
      pz,
      Math.sin(this.seaParams.windAngle) * 1.4 + (Math.random() - 0.5) * 1.6,
      0.55 + Math.random() * 0.45,
      -Math.cos(this.seaParams.windAngle) * 1.4 + (Math.random() - 0.5) * 1.6,
      life,
      baseScale,
      isTeal ? 0x2a6d78 : 0x1e2b4d,
    );
  }

  private findBoardableEnemy(): EnemyShip | null {
    let best: EnemyShip | null = null;
    let bestDist = Infinity;
    for (const e of this.enemies) {
      if (!e.alive || e.archetype === 'seafort' || e.archetype === 'kraken') continue;
      const maxDist = e.isBoss ? 17.0 : 14.5;
      if (canBoardEnemy(this.ship.x, this.ship.z, e.x, e.z, e.hp, e.maxHp, e.sailDebuffTimer, maxDist)) {
        const d = Math.hypot(e.x - this.ship.x, e.z - this.ship.z);
        if (d < bestDist) {
          bestDist = d;
          best = e;
        }
      }
    }
    return best;
  }

  public triggerBoarding(): void {
    if (this.mode !== 'playing' || this.activeEncounterModal !== null) return;
    const target = this.findBoardableEnemy();
    if (!target) return;

    this.audio.playBoarding();
    this.screenShake = Math.max(this.screenShake, 0.78);
    this.hitstopTimer = triggerTactileHitstop(this.hitstopTimer, 0.068, this.reduceEffects);
    this.grappleVfx = {
      ax: this.ship.x,
      az: this.ship.z,
      bx: target.x,
      bz: target.z,
      life: 0.65,
    };
    this.playerBuilt.triggerBoardingDuel?.();
    this.keys.clear();
    this.touchSteer = 0;
    this.draggingCamera = false;
    this.pendingBoardingTargetId = target.id;
    this.activeEncounterModal = 'boarding';
    this.emitHud();
  }

  public resolveBoardingChoice(choice: BoardingSpoilChoice): void {
    this.activeEncounterModal = null;
    const targetId = this.pendingBoardingTargetId;
    this.pendingBoardingTargetId = null;

    const baseGold = Math.round(25 * this.playerStats.doubloonGainMult);
    const res = resolveBoardingSpoils(choice, this.hullHp, this.hullMaxHp, this.abilities.stormRage, baseGold);
    this.hullHp = res.nextHullHp;
    this.runDoubloonsBonus += res.doubloonsGain;
    this.abilities = { ...this.abilities, stormRage: res.nextStormRage };
    if (res.resetCooldowns) {
      this.portCooldown = 0;
      this.stbdCooldown = 0;
      this.abilities = { ...this.abilities, harpoonCooldown: 0, smokeCooldown: 0 };
      this.ship = { ...this.ship, surgeCooldown: 0 };
    } else {
      this.portCooldown *= 0.5;
      this.stbdCooldown *= 0.5;
    }

    this.score += 150;
    this.boardedCount += 1;
    this.morale = Math.min(100, this.morale + 12);
    this.recomputePlayerStats();
    this.playerBuilt.triggerBoardingDuel?.();

    const target = this.findAliveEnemyById(targetId);
    if (target) {
      const waterY = this.sampleOceanY(target.x, target.z);
      this.spawnFloatingText(
        this.ship.x,
        this.ship.heave + 5.2,
        this.ship.z,
        `${this.t().combatBoarded} (+${res.doubloonsGain}g)`,
        '#FFE082',
        1.28,
      );
      this.spawnBurst(target.x, waterY + 2.2, target.z, 0xffc857, 16);
      this.spawnRing(target.x, waterY + 0.7, target.z, '#FFD257', 7.5, 0.5);
      this.setCallout(this.et()[getBattleStoryDirectiveKey('boardDuel')] || this.t().calloutBoardSuccess, 3.2);
      this.handleEnemyDefeated(target, waterY, true);
      this.advanceBountyProgress('ramOrBoard', 1);
    }
    this.emitHud();
  }

  public fireMobilePrimary(): void {
    if (this.mode !== 'playing') return;
    let portLocked = false;
    let stbdLocked = false;
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      const align = computeBroadsideAlignmentInto(
        this.ship.x,
        this.ship.z,
        this.ship.heading,
        enemy.x,
        enemy.z,
        48,
        0.44,
        this.scratchBroadsideAlign,
      );
      if (align.inPortArc) portLocked = true;
      if (align.inStbdArc) stbdLocked = true;
    }
    if (portLocked && !stbdLocked && this.portCooldown <= 0) {
      this.fireBroadside('port');
    } else if (stbdLocked && !portLocked && this.stbdCooldown <= 0) {
      this.fireBroadside('starboard');
    } else if (this.portCooldown <= 0) {
      this.fireBroadside('port');
    } else if (this.stbdCooldown <= 0) {
      this.fireBroadside('starboard');
    } else {
      this.fireBroadside('port');
    }
  }

  public fireBroadside(side: 'port' | 'starboard'): void {
    if (this.mode !== 'playing') return;
    this.audio.unlock();

    const wantPort = side === 'port';
    const wantStbd = side === 'starboard';
    const canPort = wantPort && this.portCooldown <= 0;
    const canStbd = wantStbd && this.stbdCooldown <= 0;

    if (!canPort && !canStbd) {
      this.setCallout(this.t().calloutReloading, 1.3);
      return;
    }

    this.executeBroadsideVolley(canPort, canStbd, false);
  }

  public triggerDoubleBroadside(): void {
    if (this.mode !== 'playing') return;
    this.audio.unlock();
    const rt = getRetentionTranslations(this.language);

    const res = activateDoubleBroadsideAbility(this.abilities, this.portCooldown, this.stbdCooldown);
    if (!res.triggered) {
      if (this.abilities.doubleBroadsideCooldown > 0.05) {
        this.setCallout(
          `${rt.doubleBroadsideBtn.replace(/\s*\[.*?\]/, '')} · ${Math.ceil(this.abilities.doubleBroadsideCooldown)}s`,
          1.4,
        );
      } else {
        this.setCallout(this.t().calloutReloading, 1.4);
      }
      return;
    }

    // Fire both broadsides cleanly first, then apply recoil penalties & 75s cooldown
    this.executeBroadsideVolley(true, true, true);
    this.abilities = res.state;
    this.doubleBroadsideLurchTimer = 0.85;
    this.doubleBroadsidePunishAnnounced = false;
    this.ship = {
      ...this.ship,
      speed: this.ship.speed * DOUBLE_BROADSIDE_SPEED_MULT,
      pitch: Math.max(-0.35, Math.min(0.35, this.ship.pitch - 0.2)),
      roll: Math.max(-0.45, Math.min(0.45, this.ship.roll + 0.28)),
      squashY: 0.72,
      squashVel: -1.6,
    };
    const wy = this.ship.heave;
    const rightX = Math.cos(this.ship.heading);
    const rightZ = Math.sin(this.ship.heading);
    this.spawnRing(this.ship.x - rightX * 3.2, wy + 0.45, this.ship.z - rightZ * 3.2, '#FFB84D', 6.5, 0.42);
    this.spawnRing(this.ship.x + rightX * 3.2, wy + 0.45, this.ship.z + rightZ * 3.2, '#FFB84D', 6.5, 0.42);
    this.screenShake = Math.max(this.screenShake, 0.82);
    triggerBroadsideCameraRecoil(
      this.cameraRecoil,
      this.ship.heading,
      'both',
      1.45,
      this.reduceEffects,
    );
    this.setCallout(rt.calloutDoubleBroadside, 2.8);
    this.emitHud();
  }

  private executeBroadsideVolley(canPort: boolean, canStbd: boolean, isDoubleSalvo: boolean): void {
    const stormWakeActive = this.abilities.stormWakeTimer > 0;
    const crestScore = stormWakeActive
      ? 1.0
      : computeWaveCrestScore(
          this.ship.x,
          this.ship.z,
          this.elapsed,
          this.seaParams.waveHeight,
        );
    const effectiveCrestThreshold = Math.max(
      0.32,
      this.seaParams.crestThreshold + this.playerStats.crestThresholdOffset,
    );
    const relicMods = this.cachedRelicMods;
    const mutMods = this.cachedMutatorMods;
    const { pointOfSail } = computeWindEfficiency(
      this.ship.heading,
      this.seaParams.windAngle,
      this.playerStats.headwindBoost + relicMods.headwindSpeedBonus,
    );
    const genMods = this.activeGeneratedContract
      ? computeGeneratedContractMods(this.activeGeneratedContract)
      : null;
    if (genMods && genMods.selfDetonateChance > 0 && Math.random() < genMods.selfDetonateChance) {
      const misfireDmg = 12;
      this.hullHp = Math.max(0, this.hullHp - misfireDmg);
      this.screenShake = Math.max(this.screenShake, 0.65);
      this.audio.playExplosion();
      this.spawnBurst(this.ship.x, this.ship.heave + 2.0, this.ship.z, 0xff6b3d, 14);
      this.spawnFloatingText(this.ship.x, this.ship.heave + 5.2, this.ship.z, `-${misfireDmg}`, '#FF6B3D', 1.2);
      if (this.hullHp <= 0) {
        this.triggerPlayerDefeat();
        return;
      }
    }
    if (this.activeGeneratedContract?.objective === 'stealthPass' && this.abilities.smokeTimer <= 0) {
      this.contractStealthBroken = true;
    }

    const headwindDmgMult =
      (pointOfSail === 'irons' || pointOfSail === 'close') && relicMods.headwindDmgBonus > 0
        ? 1 + relicMods.headwindDmgBonus
        : 1;
    const rawSpec = computeBroadsideShot(
      this.ammo,
      crestScore,
      effectiveCrestThreshold,
      this.playerStats.damageMult * headwindDmgMult,
      this.playerStats.extraProjectiles,
    );
    const syns = this.cachedSynergies;
    const crestCritBoost =
      rawSpec.crestBoosted &&
      (syns.includes('lighthouseSalvo') ||
        this.activeTavernOfficers.includes('haldor') ||
        this.activeTavernOfficers.includes('eyeAstronomer'))
        ? 1.2
        : 1;
    let effectiveSpreadRad = rawSpec.spreadRad;
    if (!isDoubleSalvo && this.abilities.doubleBroadsideSpreadPenalty) {
      const consumed = consumeNextBroadsideSpreadPenalty(this.abilities, rawSpec.spreadRad);
      this.abilities = consumed.state;
      effectiveSpreadRad = consumed.spreadRad;
    }
    const spec = {
      ...rawSpec,
      spreadRad: effectiveSpreadRad,
      damagePerHit: crestCritBoost > 1 ? Math.round(rawSpec.damagePerHit * crestCritBoost) : rawSpec.damagePerHit,
    };

    if (canPort) {
      this.spawnBroadsideVolley('port', spec);
      this.portCooldown = this.playerStats.reloadTime;
    }
    if (canStbd) {
      this.spawnBroadsideVolley('starboard', spec);
      this.stbdCooldown = this.playerStats.reloadTime;
    }

    if (spec.crestBoosted) {
      this.advanceBountyProgress('crestHits', 1);
      if (!stormWakeActive) {
        const rageMult =
          this.cachedContractMods.rageGainMult *
          relicMods.rageGainMult *
          mutMods.rageGainMult;
        this.abilities = gainStormRage(this.abilities, Math.round(16 * rageMult));
      }
    }

    // Recoil roll, hull squash & camera shake
    if (!isDoubleSalvo) {
      const recoilRoll = canPort && !canStbd ? -0.15 : !canPort && canStbd ? 0.15 : 0;
      this.ship = {
        ...this.ship,
        roll: Math.max(-0.42, Math.min(0.42, this.ship.roll + recoilRoll)),
        squashY: Math.max(0.82, this.ship.squashY - 0.11),
        squashVel: 1.75,
      };
      this.screenShake = Math.max(this.screenShake, spec.crestBoosted ? 0.65 : 0.38);
      triggerBroadsideCameraRecoil(
        this.cameraRecoil,
        this.ship.heading,
        canPort && canStbd ? 'both' : canPort ? 'port' : 'starboard',
        spec.crestBoosted ? 1.25 : 0.9,
        this.reduceEffects,
      );
    }
    this.audio.playCannon(spec.crestBoosted || isDoubleSalvo);
    this.playerBuilt.triggerBroadsideRecoil?.(
      canPort && canStbd ? 'both' : canPort ? 'port' : 'starboard',
    );

    if (!isDoubleSalvo) {
      if (spec.crestBoosted) {
        this.setCallout(this.t().calloutCrestBonus, 2.5);
        this.spawnFloatingText(
          this.ship.x,
          this.ship.heave + 5.2,
          this.ship.z,
          this.t().combatCrest,
          '#FFB84D',
          1.25,
        );
      } else {
        this.setCallout(
          canPort && !canStbd ? this.t().calloutPortFired : this.t().calloutStbdFired,
          1.8,
        );
      }
    }

    this.broadsideFiredThisTick = true;
    this.recentCombatTimer = 3.2;
    this.emitHud();
  }

  private spawnBroadsideVolley(
    side: 'port' | 'starboard',
    spec: ReturnType<typeof computeBroadsideShot>,
  ): void {
    const muzzles =
      side === 'port' ? this.playerBuilt.cannonMuzzlesPort : this.playerBuilt.cannonMuzzlesStbd;
    const baseDirX = side === 'port' ? -1 : 1;
    const hexRing = spec.crestBoosted ? '#FFB84D' : '#FF8442';

    for (let i = 0; i < spec.projectiles; i += 1) {
      this.shotsFired += 1;
      const muzzleLocal = this.tmpMuzzle.copy(muzzles[i % muzzles.length]);
      muzzleLocal.applyAxisAngle(this.tmpUp, -this.ship.heading);
      const wx = this.ship.x + muzzleLocal.x;
      const wy = this.ship.heave + muzzleLocal.y;
      const wz = this.ship.z + muzzleLocal.z;

      const spread = (Math.random() - 0.5) * spec.spreadRad;
      const dir = this.tmpDir
        .set(baseDirX, 0.14, 0)
        .applyAxisAngle(this.tmpUp, -this.ship.heading + spread)
        .normalize();

      const ballColor =
        spec.ammo === 'incendiary'
          ? 0xff5e28
          : spec.ammo === 'mortar'
            ? 0xff9a3c
            : spec.ammo === 'harpoonBolt'
              ? 0x5ce8d8
              : spec.ammo === 'cursed'
                ? 0xc77dff
                : spec.crestBoosted
                  ? 0xffb84d
                  : spec.ammo === 'chain'
                    ? 0x7bd4ff
                    : 0xff7638;
      const ballScale = spec.crestBoosted || spec.ammo === 'mortar' ? 1.28 : 1.0;
      const slot = this.acquireProjectileSlot(wx, wy, wz, ballScale, ballColor);

      const isMortar = spec.ammo === 'mortar';
      const isBolt = spec.ammo === 'harpoonBolt';
      if (slot !== null) {
        this.pushProjectile(
          slot,
          ballScale,
          ballColor,
          wx,
          wy,
          wz,
          dir.x * spec.speed,
          isMortar ? 14.5 + dir.y * spec.speed : isBolt ? 1.4 : dir.y * spec.speed + 2.2,
          dir.z * spec.speed,
          isMortar ? 10.5 : isBolt ? 3.2 : 8.4,
          spec.damagePerHit,
          spec.crestBoosted,
          false,
          spec.ammo,
          isMortar ? 3.4 : isBolt ? 2.6 : 3.1,
        );
      }

      this.spawnBurst(wx, wy, wz, 0xffd084, 3);
      // Warm glowing muzzle-blast ember sparks flying out of the gunport
      for (let sp = 0; sp < 2; sp += 1) {
        this.emitFoam(
          wx,
          wy,
          wz,
          dir.x * (8 + Math.random() * 6) + (Math.random() - 0.5) * 2.4,
          1.4 + Math.random() * 2.2,
          dir.z * (8 + Math.random() * 6) + (Math.random() - 0.5) * 2.4,
          0.24 + Math.random() * 0.14,
          1.35,
          0.3,
          0.95,
          1.0,
          spec.crestBoosted ? 0.85 : 0.62,
          0.22,
          5.5,
          false,
        );
      }
      // Billowing grey cannon smoke cloud drifting from the gunport
      this.spawnCannonSmokePuff(wx, wy, wz, dir.x, dir.z, spec.crestBoosted);
      if (i === 0) {
        this.spawnRing(wx, wy, wz, hexRing, spec.crestBoosted ? 3.2 : 2.1, 0.25);
        this.triggerFlashLight(wx, wy + 0.5, wz, spec.crestBoosted ? 0xffc864 : 0xff9a44, spec.crestBoosted ? 5.6 : 3.8);
      }
    }
    if (spec.ammo === 'incendiary' || spec.ammo === 'mortar') {
      this.audio.playFireShot();
    }
  }

  private spawnEnemyShot(enemy: EnemyShip): void {
    if (enemy.archetype === 'fireship') return;
    if (enemy.archetype === 'mortar') {
      this.spawnMortarStrike(enemy);
      return;
    }

    const spec = DIFFICULTY_SPECS[this.difficulty];
    const toPlayerX = this.ship.x - enemy.x;
    const toPlayerZ = this.ship.z - enemy.z;
    const distSq = toPlayerX * toPlayerX + toPlayerZ * toPlayerZ;
    const maxShotRange = enemy.isBoss || enemy.archetype === 'seafort' ? 122 : 95;
    if (distSq > maxShotRange * maxShotRange) return;
    const dist = Math.sqrt(distSq);

    const dirX = toPlayerX / Math.max(0.01, dist);
    const dirZ = toPlayerZ / Math.max(0.01, dist);
    const startY =
      this.sampleOceanY(enemy.x, enemy.z) +
      (enemy.archetype === 'seafort' ? 4.4 : enemy.isBoss ? 2.1 : 1.4);

    const smokeScatter = this.abilities.smokeTimer > 0 ? 0.58 : 0;
    const volleyCount = enemy.isBoss || enemy.archetype === 'seafort' ? 2 : 1;
    for (let v = 0; v < volleyCount; v += 1) {
      const spreadAngle =
        (volleyCount === 2 ? (v === 0 ? -0.09 : 0.09) : 0) +
        (smokeScatter > 0 ? (Math.random() - 0.5) * smokeScatter : 0);
      const vxDir = dirX * Math.cos(spreadAngle) - dirZ * Math.sin(spreadAngle);
      const vzDir = dirX * Math.sin(spreadAngle) + dirZ * Math.cos(spreadAngle);

      const isFrostShot = enemy.dlcKind === 'frostWand' || enemy.dlcKind === 'chilledThrone';
      const ballColor = isFrostShot
        ? 0x7be0ff
        : enemy.archetype === 'kraken'
          ? 0x62f2ff
          : enemy.isBoss
            ? 0xff7636
            : 0xff4936;
      const ballScale = enemy.isBoss || enemy.archetype === 'seafort' ? 1.28 : 1.0;
      const slot = this.acquireProjectileSlot(enemy.x, startY, enemy.z, ballScale, ballColor);

      const enemyDmgMult = this.cachedContractMods.enemyDmgMult;
      const affixMult = enemy.ngPlusAffix ? NG_PLUS_AFFIX_SPECS[enemy.ngPlusAffix].damageMult : 1;
      const phase3Mult = enemy.bossPhase3 ? 1.25 : 1;
      const speed = enemy.isBoss || enemy.archetype === 'seafort' ? 34 : 31;
      if (slot !== null) {
        this.pushProjectile(
          slot,
          ballScale,
          ballColor,
          enemy.x,
          startY,
          enemy.z,
          vxDir * speed + (Math.random() - 0.5) * 2.8,
          2.6,
          vzDir * speed + (Math.random() - 0.5) * 2.8,
          8.4,
          Math.round(
            (enemy.isBoss || enemy.archetype === 'seafort' ? 16 : 12) *
              spec.enemyDamageMultiplier *
              enemyDmgMult *
              affixMult *
              phase3Mult,
          ),
          false,
          true,
          'round',
          3.4,
          isFrostShot,
        );
      }
    }
    enemy.built.triggerBroadsideRecoil?.('both');
    this.spawnRing(enemy.x, startY, enemy.z, '#FF4936', enemy.isBoss ? 3.4 : 2.4, 0.25);
  }

  private spawnMortarStrike(enemy: EnemyShip): void {
    const spec = DIFFICULTY_SPECS[this.difficulty];
    const enemyDmgMult = this.cachedContractMods.enemyDmgMult;
    const dxM = this.ship.x - enemy.x;
    const dzM = this.ship.z - enemy.z;
    if (dxM * dxM + dzM * dzM > 118 * 118) return;

    const leadSec = 1.45;
    const smokeOffX = this.abilities.smokeTimer > 0 ? (Math.random() - 0.5) * 34 : 0;
    const smokeOffZ = this.abilities.smokeTimer > 0 ? (Math.random() - 0.5) * 34 : 0;
    const tx = Math.max(
      -124,
      Math.min(124, this.ship.x + Math.sin(this.ship.heading) * this.ship.speed * leadSec + smokeOffX),
    );
    const tz = Math.max(
      -124,
      Math.min(124, this.ship.z - Math.cos(this.ship.heading) * this.ship.speed * leadSec + smokeOffZ),
    );
    const startY = this.sampleOceanY(enemy.x, enemy.z) + 2.4;

    const endY = this.sampleOceanY(tx, tz);
    this.mortarZones.push({
      x: tx,
      z: tz,
      radius: 5.8,
      timer: 2.0,
      maxTimer: 2.0,
      damage: Math.round(20 * spec.enemyDamageMultiplier * enemyDmgMult),
      beacon3D: this.acquireMortarBeacon3D(tx, endY + 0.24, tz, 5.8),
    });

    const ballColor = 0xc76bff;
    const ballScale = 1.28;
    const slot = this.acquireProjectileSlot(enemy.x, startY, enemy.z, ballScale, ballColor);

    const flight = 2.0;
    const vx = (tx - enemy.x) / flight;
    const vz = (tz - enemy.z) / flight;
    const vy = (endY - startY + 0.5 * 8.4 * flight * flight) / flight;

    if (slot !== null) {
      this.pushProjectile(
        slot,
        ballScale,
        ballColor,
        enemy.x,
        startY,
        enemy.z,
        vx,
        vy,
        vz,
        8.4,
        0,
        false,
        true,
        'round',
        flight + 0.05,
      );
    }

    this.spawnRing(enemy.x, startY, enemy.z, '#C76BFF', 3.4, 0.35);
    this.spawnFloatingText(enemy.x, startY + 4.4, enemy.z, this.t().combatMortar, '#D98CFF', 1.05);
  }

  private detonatePlayerMortar(
    x: number,
    waterY: number,
    z: number,
    baseDamage: number,
    radius: number,
    directEnemyId: number,
  ): void {
    const relicMods = this.cachedRelicMods;
    const effRadius = radius * relicMods.aoeRadiusMult;
    this.audio.playExplosion();
    this.screenShake = Math.max(this.screenShake, 0.68);
    this.spawnBurst(x, waterY + 1.5, z, 0xff8c38, 16);
    this.spawnRing(x, waterY + 0.55, z, '#FFB84D', effRadius * 1.15, 0.46);
    this.igniteOilSlicks(x, z, effRadius * 0.9);
    for (const enemy of this.enemies) {
      if (!enemy.alive || enemy.id === directEnemyId) continue;
      const d = Math.hypot(enemy.x - x, enemy.z - z);
      const splashDmg = computeExplosionFalloff(d, effRadius, Math.round(baseDamage * 0.85));
      if (splashDmg > 0) {
        this.shotsHit += 1;
        const ey = this.sampleOceanY(enemy.x, enemy.z);
        const armored =
          (enemy.archetype === 'wraith' || enemy.archetype === 'kraken') && !enemy.shieldBroken;
        const actual = armored ? Math.max(2, Math.round(splashDmg * 0.35)) : splashDmg;
        enemy.hp -= actual;
        enemy.hitFlash = 0.9;
        enemy.burnTimer = Math.max(enemy.burnTimer, 2.2 + this.playerStats.burnDurationBonus * 0.4);
        enemy.burnDps = Math.max(enemy.burnDps, 5.0 * this.playerStats.burnDamageMult);
        this.spawnFloatingText(enemy.x, ey + 4.6, enemy.z, `-${actual}`, '#FFB84D', 1.06);
        if (enemy.hp <= 0) {
          this.handleEnemyDefeated(enemy, ey, false);
        }
      }
    }
  }

  private detonateFireship(enemy: EnemyShip): void {
    const wy = this.sampleOceanY(enemy.x, enemy.z);
    this.audio.playExplosion();
    this.screenShake = Math.max(this.screenShake, 1.0);
    this.spawnBurst(enemy.x, wy + 2, enemy.z, 0xff7b2e, 20);
    this.spawnRing(enemy.x, wy + 0.7, enemy.z, '#FF8B2E', 11.5, 0.52);
    this.spawnFloatingText(enemy.x, wy + 5.2, enemy.z, this.t().combatBoom, '#FF9E44', 1.28);

    for (const other of this.enemies) {
      if (!other.alive || other.id === enemy.id) continue;
      const d = Math.hypot(other.x - enemy.x, other.z - enemy.z);
      const dmg = computeExplosionFalloff(d, 16, 44);
      if (dmg > 0) {
        other.hp -= dmg;
        other.hitFlash = 1;
        this.spawnFloatingText(other.x, wy + 4.6, other.z, `-${dmg}`, '#FFB84D', 1.12);
        if (other.hp <= 0) {
          this.handleEnemyDefeated(other, wy, false);
        }
      }
    }

    if (this.mode === 'playing') {
      const dp = Math.hypot(this.ship.x - enemy.x, this.ship.z - enemy.z);
      const pdmg = computeExplosionFalloff(dp, 15, 28);
      if (pdmg > 0) {
        this.hullHp = Math.max(0, this.hullHp - pdmg);
        this.ship = { ...this.ship, squashY: 0.78, squashVel: 2.5 };
        this.spawnFloatingText(this.ship.x, this.ship.heave + 4.8, this.ship.z, `-${pdmg}`, '#FF5A4E', 1.2);
        this.setCallout(this.t().calloutFireship, 2.5);
        if (this.hullHp <= 0) {
          this.triggerPlayerDefeat();
        }
      }
    }
  }

  private spawnBurst(x: number, y: number, z: number, color: number, count: number): void {
    this.tmpColor.setHex(color);
    let minCol = this.maxInstBurst;
    let maxCol = -1;
    for (let i = 0; i < count; i += 1) {
      const idx = this.instBurstCursor % this.maxInstBurst;
      this.instBurstCursor = (this.instBurstCursor + 1) % this.maxInstBurst;
      if (idx < minCol) minCol = idx;
      if (idx > maxCol) maxCol = idx;
      const pt = this.instBurstPool[idx];
      pt.active = true;
      pt.x = x;
      pt.y = y;
      pt.z = z;
      pt.vx = (Math.random() - 0.5) * 9;
      pt.vy = Math.random() * 6 + 1.5;
      pt.vz = (Math.random() - 0.5) * 9;
      pt.life = 0.48 + Math.random() * 0.28;
      pt.maxLife = 0.72;
      pt.r = this.tmpColor.r;
      pt.g = this.tmpColor.g;
      pt.b = this.tmpColor.b;
      this.instBurstMesh.setColorAt(idx, this.tmpColor);
    }
    if (this.instBurstMesh?.instanceColor && maxCol >= minCol) {
      this.instBurstMesh.instanceColor.clearUpdateRanges();
      this.instBurstMesh.instanceColor.addUpdateRange(minCol * 3, (maxCol - minCol + 1) * 3);
      this.instBurstMesh.instanceColor.needsUpdate = true;
    }
  }

  private spawnSplinters(x: number, y: number, z: number, count: number): void {
    for (let i = 0; i < count; i += 1) {
      const idx = this.instSplinterCursor % this.maxInstSplinter;
      this.instSplinterCursor = (this.instSplinterCursor + 1) % this.maxInstSplinter;
      const pt = this.instSplinterPool[idx];
      pt.active = true;
      pt.x = x;
      pt.y = y;
      pt.z = z;
      pt.vx = (Math.random() - 0.5) * 13;
      pt.vy = 3.5 + Math.random() * 6.5;
      pt.vz = (Math.random() - 0.5) * 13;
      pt.rx = Math.random() * 3;
      pt.ry = Math.random() * 3;
      pt.rz = Math.random() * 3;
      pt.rvx = (Math.random() - 0.5) * 18;
      pt.rvy = (Math.random() - 0.5) * 18;
      pt.rvz = (Math.random() - 0.5) * 18;
      pt.life = 0.65 + Math.random() * 0.35;
      pt.maxLife = 1.0;
    }
  }

  private spawnCannonSmokePuff(
    x: number,
    y: number,
    z: number,
    dirX: number,
    dirZ: number,
    crestBoosted: boolean,
  ): void {
    const windVx = -Math.sin(this.seaParams.windAngle) * 2.4;
    const windVz = Math.cos(this.seaParams.windAngle) * 2.4;
    const puffCount = crestBoosted ? 6 : 5;
    for (let c = 0; c < puffCount; c += 1) {
      if (c === 0) {
        // Hot muzzle-flash ember core right at gunport mouth
        this.emitFoam(
          x + dirX * 0.45,
          y,
          z + dirZ * 0.45,
          dirX * 5.2 + windVx * 0.3,
          0.55,
          dirZ * 5.2 + windVz * 0.3,
          0.32,
          1.45,
          3.2,
          0.95,
          1.0,
          crestBoosted ? 0.72 : 0.56,
          crestBoosted ? 0.28 : 0.18,
          0.2,
          false,
        );
        continue;
      }
      const shade = 0.54 + (c % 3) * 0.14;
      this.emitFoam(
        x + dirX * (0.4 + c * 0.45) + (Math.random() - 0.5) * 0.9,
        y + (Math.random() - 0.5) * 0.45,
        z + dirZ * (0.4 + c * 0.45) + (Math.random() - 0.5) * 0.9,
        dirX * (4.4 + Math.random() * 2.6) + windVx + (Math.random() - 0.5) * 1.5,
        0.75 + Math.random() * 1.15,
        dirZ * (4.4 + Math.random() * 2.6) + windVz + (Math.random() - 0.5) * 1.5,
        1.55 + Math.random() * 0.6,
        (crestBoosted ? 3.2 : 2.5) + Math.random() * 0.9,
        (crestBoosted ? 7.8 : 6.2) + Math.random() * 1.6,
        0.68,
        shade + 0.02,
        shade + 0.03,
        shade + 0.08,
        -0.35,
        false,
      );
    }
  }

  private spawnFloatingText(
    x: number,
    y: number,
    z: number,
    text: string,
    color: string,
    scale = 1,
  ): void {
    const pooled = this.freeFloatingTextPool.pop();
    if (pooled) {
      pooled.x = x;
      pooled.y = y;
      pooled.z = z;
      pooled.text = text;
      pooled.color = color;
      pooled.life = 1.15;
      pooled.maxLife = 1.15;
      pooled.scale = scale;
      this.floatingTexts.push(pooled);
      return;
    }
    this.floatingTexts.push({
      x,
      y,
      z,
      text,
      color,
      life: 1.15,
      maxLife: 1.15,
      scale,
    });
  }

  private spawnRing(
    x: number,
    y: number,
    z: number,
    color: string,
    maxRadius: number,
    maxLife: number,
  ): void {
    const pooled = this.freeFlashRingPool.pop();
    if (pooled) {
      pooled.x = x;
      pooled.y = y;
      pooled.z = z;
      pooled.color = color;
      pooled.life = maxLife;
      pooled.maxLife = maxLife;
      pooled.maxRadius = maxRadius;
      this.flashRings.push(pooled);
      return;
    }
    this.flashRings.push({ x, y, z, color, life: maxLife, maxLife, maxRadius });
  }

  private updateMusicCondition(): void {
    if (this.mode === 'title') {
      this.audio.setMusicCondition('title');
      return;
    }
    if (this.seaParams.waveHeight >= 1.55 || this.wave === 2) {
      this.audio.setMusicCondition('storm');
      return;
    }
    let nearEnemy = false;
    for (let i = 0; i < this.enemies.length; i += 1) {
      const e = this.enemies[i];
      if (!e.alive) continue;
      const dx = e.x - this.ship.x;
      const dz = e.z - this.ship.z;
      if (dx * dx + dz * dz < 62 * 62) {
        nearEnemy = true;
        break;
      }
    }
    this.audio.setMusicCondition(nearEnemy ? 'combat' : 'cruising');
  }

  private readonly isWarmupDisposed = (): boolean => this.disposed;

  private readonly onWarmupShadersCompiled = (): void => {
    this.rendererPoolEntry.shadersCompiled = true;
  };

  private readonly onWarmupKtx2Detected = (supported: boolean): void => {
    this.rendererPoolEntry.ktx2SupportedCache = supported;
  };

  private readonly onWarmupProgress = (state: LoadingProgressState): void => {
    this.onLoadingProgress?.(state);
  };

  private startWarmupPipeline(): void {
    void runEngineWarmupPipeline({
      renderer: this.renderer,
      scene: this.scene,
      camera: this.camera,
      assetManager: this.assetManager,
      isSoftwareGl: this.isSoftwareGl,
      isDisposed: this.isWarmupDisposed,
      shadersAlreadyCompiled: this.rendererPoolEntry.shadersCompiled,
      onShadersCompiled: this.onWarmupShadersCompiled,
      cachedKtx2Supported: this.rendererPoolEntry.ktx2SupportedCache,
      onKtx2Detected: this.onWarmupKtx2Detected,
      onProgress: this.onWarmupProgress,
      warmupShipTextures: warmupShipPbrTextures,
      warmupWorldTextures: warmupWorldPbrTextures,
    });
  }

  private isFrameLoopActive(): boolean {
    return this.pendingRafId !== null || this.pendingAfterDrawTimerId !== null;
  }

  private stopFrameLoop(): void {
    if (this.pendingRafId !== null) {
      cancelAnimationFrame(this.pendingRafId);
      this.pendingRafId = null;
    }
    if (this.pendingAfterDrawTimerId !== null) {
      window.clearTimeout(this.pendingAfterDrawTimerId);
      this.pendingAfterDrawTimerId = null;
    }
    if (this.pendingAfterDrawSync) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.deleteSync === 'function') {
        gl.deleteSync(this.pendingAfterDrawSync);
      }
      this.pendingAfterDrawSync = null;
    }
    this.afterDrawPollQueued = false;
  }

  private scheduleNextFrame(): void {
    if (this.disposed || this.devAutoLoopPaused || this.pendingRafId !== null) return;
    this.pendingRafId = requestAnimationFrame(this.frame);
  }

  private readonly afterDrawSchedule = (): void => {
    this.pendingAfterDrawTimerId = null;
    this.afterDrawPollQueued = false;
    this.scheduleNextFrame();
  };

  private readonly afterDrawPoll = (): void => {
    this.pendingAfterDrawTimerId = null;
    if (this.disposed || this.devAutoLoopPaused || !this.afterDrawPollQueued) {
      this.stopFrameLoop();
      return;
    }
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const state = this.pendingAfterDrawSync
      ? gl.getSyncParameter(this.pendingAfterDrawSync, gl.SYNC_STATUS)
      : gl.SIGNALED;
    if (state === gl.UNSIGNALED) {
      this.pendingAfterDrawTimerId = window.setTimeout(this.afterDrawPoll, 4);
      return;
    }
    if (this.pendingAfterDrawSync && typeof gl.deleteSync === 'function') {
      gl.deleteSync(this.pendingAfterDrawSync);
      this.pendingAfterDrawSync = null;
    }
    this.pendingAfterDrawTimerId = window.setTimeout(this.afterDrawSchedule, 24);
  };

  private scheduleSoftwareAfterDraw(): void {
    if (this.disposed || this.devAutoLoopPaused) return;
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== 'function') {
      this.pendingAfterDrawTimerId = window.setTimeout(this.afterDrawSchedule, 24);
      return;
    }
    this.pendingAfterDrawSync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    this.afterDrawPollQueued = true;
    this.pendingAfterDrawTimerId = window.setTimeout(this.afterDrawPoll, 4);
  }

  private frame = (nowMs: number): void => {
    this.pendingRafId = null;
    if (this.disposed || this.devAutoLoopPaused) {
      this.stopFrameLoop();
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, (nowMs - this.lastFrameMs) / 1000));
    this.lastFrameMs = nowMs;

    if (this.mode !== 'paused' && this.activeEncounterModal === null) {
      this.realElapsed += dt;
      const fb = stepHitstopAndTraumaInto(
        this.hitstopTimer,
        this.screenShake,
        dt,
        this.reduceEffects,
        this.scratchHitstopStep,
      );
      this.hitstopTimer = fb.nextHitstopTimer;
      this.screenShake = fb.nextTrauma;
      stepCameraRecoil(this.cameraRecoil, dt, this.reduceEffects);
      stepAbyssalEyeStateInto(this.abyssalEyeState, dt, this.reduceEffects, this.abyssalEyeStep);
      this.abyssalEyeCooldown = Math.max(0, this.abyssalEyeCooldown - dt);
      const simDt = dt * Math.min(fb.simTimeScale, this.abyssalEyeStep.timeScale);
      this.elapsed += simDt;
      this.stepSimulation(simDt, dt);
    }
    this.renderAll();

    if (this.isSoftwareGl) {
      this.scheduleSoftwareAfterDraw();
    } else {
      this.scheduleNextFrame();
    }
  };

  private stepSimulation(dt: number, realDt = dt): void {
    // -1. Dynamic Resolution Scaling (disabled on software WebGL and low preset to prevent buffer reallocation hitches)
    if (shouldRunDynamicResolution(this.graphicsQuality, this.isSoftwareGl)) {
      this.drsFrameAccum += realDt;
      this.drsFrameCount += 1;
      this.drsTimer += realDt;
      if (this.drsTimer >= 1.2 && this.drsFrameCount > 0) {
        const avgFps = this.drsFrameCount / Math.max(0.05, this.drsFrameAccum);
        let nextDrs = this.drsScale;
        if (avgFps < 46) nextDrs = Math.max(0.68, this.drsScale - 0.08);
        else if (avgFps > 57) nextDrs = Math.min(1.0, this.drsScale + 0.05);
        if (Math.abs(nextDrs - this.drsScale) >= 0.01) {
          this.drsScale = nextDrs;
          const pr = computeEffectivePixelRatio(
            this.graphicsQuality,
            window.devicePixelRatio || 1,
            this.drsScale,
            this.isMobileDevice,
            this.isSoftwareGl,
          );
          this.renderer.setPixelRatio(pr);
          if (this.composer && this.isComposerActive()) {
            this.composer.setPixelRatio(pr);
          }
          if (this.foamMaterial?.uniforms?.uPixelRatio) {
            this.foamMaterial.uniforms.uPixelRatio.value = pr;
          }
        }
        this.drsTimer = 0;
        this.drsFrameAccum = 0;
        this.drsFrameCount = 0;
      }
    }

    // 0. Traveling Rogue Swell lifecycle
    if (this.mode === 'playing') {
      if (this.rogueWave.active) {
        this.rogueWave.x += this.rogueWave.dirX * 14 * dt;
        this.rogueWave.z += this.rogueWave.dirZ * 14 * dt;
        if (
          this.rogueWave.x * this.rogueWave.x + this.rogueWave.z * this.rogueWave.z >
          ROGUE_WAVE_DESPAWN_RADIUS * ROGUE_WAVE_DESPAWN_RADIUS
        ) {
          this.rogueWave.active = false;
          this.rogueWave.amplitude = 0;
          this.rogueWaveTimer = 24 + Math.random() * 10;
        }
      } else {
        this.rogueWaveTimer -= dt;
        if (this.rogueWaveTimer <= 0) {
          const angle = this.seaParams.windAngle + (Math.random() - 0.5) * 0.7;
          const dirX = -Math.sin(angle);
          const dirZ = Math.cos(angle);
          this.rogueWave = {
            active: true,
            x: -dirX * ROGUE_WAVE_SPAWN_DIST,
            z: -dirZ * ROGUE_WAVE_SPAWN_DIST,
            radius: 46,
            amplitude: this.weather === 'squall' ? 3.4 : 2.6,
            dirX,
            dirZ,
          };
          this.audio.playSurge();
          this.setCallout(this.et().calloutRogueWave, 3.6);
        }
      }
    }

    // 1. Update GPU-synced ocean mesh waves, shadow frustum & storm intensity
    const seaAnchor = computeSeaMeshAnchorInto(
      this.ship.x,
      this.ship.z,
      this.graphicsQuality,
      OCEAN_MESH_SIZE,
      this.currentSeaSegments,
      this.scratchSeaAnchor,
    );
    this.seaMesh.position.set(seaAnchor.x, 0, seaAnchor.z);
    if (this.sunLight.castShadow) {
      const texelStep = 128 / Math.max(256, this.sunLight.shadow.mapSize.x);
      const snapX = Math.round(this.ship.x / texelStep) * texelStep;
      const snapZ = Math.round(this.ship.z / texelStep) * texelStep;
      if (snapX !== this.lastShadowSnapX || snapZ !== this.lastShadowSnapZ) {
        this.lastShadowSnapX = snapX;
        this.lastShadowSnapZ = snapZ;
        this.sunLight.target.position.set(snapX, 0, snapZ);
        this.sunLight.position.set(snapX - 58, 46, snapZ - 92);
        this.sunLight.updateMatrix();
        this.sunLight.target.updateMatrix();
        this.sunLight.target.updateMatrixWorld();
      }
    }
    if (this.sternLight) {
      const stormActive = this.abilities.stormWakeTimer > 0;
      const smokeActive = this.abilities.smokeTimer > 0;
      this.sternLight.color.setHex(
        stormActive ? 0x7be0ff : smokeActive ? 0x5ce8d8 : 0xffb454,
      );
      this.sternLight.intensity =
        (stormActive ? 2.2 : 1.9) + Math.sin(this.elapsed * 6.4) * 0.22;
    }
    if (this.flashLight && this.flashLightIntensity > 0) {
      this.flashLightIntensity = Math.max(0, this.flashLightIntensity - dt * 16);
      this.flashLight.intensity = this.flashLightIntensity;
    }
    this.mastLightning.silhouetteTimer = Math.max(0, this.mastLightning.silhouetteTimer - realDt);
    const silhouetteWeight =
      !this.reduceEffects && this.mastLightning.silhouetteTimer > 0
        ? this.mastLightning.silhouetteTimer / LIGHTNING_SILHOUETTE_FLASH_SEC
        : 0;
    const effectiveLightning = Math.max(this.lightningAlpha, silhouetteWeight * 0.92);
    const preset = GRAPHICS_PRESETS[this.graphicsQuality] ?? GRAPHICS_PRESETS.high;
    stepStormFrontState(this.stormFrontState, dt, preset.stormFrontEnabled);
    const frontSample = sampleStormFrontEffect(
      this.stormFrontState,
      this.ship.x,
      this.ship.z,
      preset.stormFrontEnabled,
      SCRATCH_STORM_SAMPLE,
    );
    this.stormFrontBossHookReady = frontSample.bossEncounterHookReady;
    const effectiveSwellScale = preset.swellMultiplier * frontSample.swellBoostMult;
    this.currentSwellScale = effectiveSwellScale;

    const stormIntensityNow = Math.min(1, this.getStormIntensity() + frontSample.intensity * 0.28);
    const stormFogLerp = Math.min(0.65, stormIntensityNow * 0.58);
    const flashBoost = effectiveLightning * 0.46;
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.stormFogWorkColor
        .copy(this.stormBaseFogColor)
        .lerp(this.stormSquallTint, stormFogLerp)
        .lerp(this.stormFrontToneColor, frontSample.horizonDarken)
        .lerp(this.stormFlashColor, flashBoost);
      this.scene.fog.color.copy(this.stormFogWorkColor);
      this.scene.fog.density =
        this.stormBaseFogDensity *
        (1 + stormIntensityNow * 0.55) *
        frontSample.fogDensityMult *
        (1 - flashBoost * 0.35);
    }
    if (this.scene.background instanceof THREE.Color) {
      this.stormBgWorkColor
        .copy(this.stormBaseBgColor)
        .lerp(this.stormSquallTint, stormFogLerp)
        .lerp(this.stormFrontToneColor, frontSample.horizonDarken)
        .lerp(this.stormFlashColor, flashBoost * 0.78);
      this.scene.background.copy(this.stormBgWorkColor);
    }
    this.hemiLight.intensity =
      0.88 * (1 - stormIntensityNow * 0.28 - frontSample.horizonDarken * 0.22) +
      this.lightningAlpha * 0.75 +
      silhouetteWeight * 2.4;
    this.sunLight.intensity =
      1.24 * (1 - stormIntensityNow * 0.32 - frontSample.horizonDarken * 0.25) +
      this.lightningAlpha * 1.15 +
      silhouetteWeight * 3.1;

    this.scratchOceanWake.x = this.ship.x;
    this.scratchOceanWake.z = this.ship.z;
    this.scratchOceanWake.heading = this.ship.heading;
    this.scratchOceanWake.speed = this.ship.speed;
    this.oceanCtrl.update(
      this.elapsed,
      this.seaParams.waveHeight,
      this.seaParams.windAngle,
      stormIntensityNow,
      this.rogueWave,
      this.abilities.stormWakeTimer > 0 ? 1.0 : 0.28 + stormIntensityNow * 0.45,
      this.lightningAlpha,
      this.scratchOceanWake,
      effectiveSwellScale,
    );
    this.audio.updateSeaAmbience(this.ship.speed / 12, stormIntensityNow);
    this.playerBuilt.setHullDamageRatio?.(this.hullHp / Math.max(1, this.hullMaxHp));

    // 2. Headlands + Parallax + Distant Horizon Life
    for (const h of this.headlands) {
      h.update(this.elapsed);
    }
    const blockadeAudio = stepBlockadeHorizonState(
      this.blockadeHorizonState,
      dt,
      preset.blockadeFlashesEnabled,
      this.ship.x,
      this.ship.z,
    );
    if (blockadeAudio.audioShouldPlay && this.mode === 'playing') {
      this.audio.playThunder(blockadeAudio.audioGain);
    }
    this.distantHorizon.update(
      this.elapsed,
      this.seaParams.waveHeight,
      effectiveSwellScale,
      this.blockadeHorizonState,
      preset.lighthouseBeams,
      preset.debrisVisible,
      this.effectivePixelRatio,
    );

    // 2a. Atmospheric God Rays + Instanced Twilight Motes + 3D Wind Streaks
    this.atmosphericVfx?.update(
      this.elapsed,
      this.ship.x,
      this.ship.z,
      preset.godRays,
      preset.motesCount,
      preset.debrisVisible,
      this.seaParams.windAngle,
      this.seaParams.windSpeed,
    );

    // 3. Player ship physics
    let steer = this.touchSteer;
    if (this.mode === 'playing') {
      if (this.keys.has(this.bindings.steerPort) || this.keys.has('ArrowLeft')) steer -= 1;
      if (this.keys.has(this.bindings.steerStbd) || this.keys.has('ArrowRight')) steer += 1;
    } else {
      // Gentle scenic auto-helm on title screen
      steer = Math.sin(this.elapsed * 0.22) * 0.14;
    }

    this.wingSailCooldown = Math.max(0, this.wingSailCooldown - dt);
    this.calmRitualCooldown = Math.max(0, this.calmRitualCooldown - dt);
    const frostStep = stepFrostFreeze(this.frostFreezeSec, dt, false);
    this.frostFreezeSec = frostStep.frostSec;
    this.tideState = this.activeSeaId === 'dlc1' ? computeTideState(this.elapsed) : null;

    const stormWakeActive = this.abilities.stormWakeTimer > 0;
    const smokeActive = this.abilities.smokeTimer > 0;
    const inWindGust =
      this.mode === 'playing' && isInsideWindGust(this.ship.x, this.ship.z, this.windGust);
    const relicMods = this.cachedRelicMods;
    const mutMods = this.cachedMutatorMods;

    const crestNow = computeWaveCrestScore(
      this.ship.x,
      this.ship.z,
      this.elapsed,
      this.seaParams.waveHeight,
      this.rogueWave,
    );
    const effCrest = Math.max(0.32, this.seaParams.crestThreshold + this.playerStats.crestThresholdOffset);
    this.audio.setSeaMusicIntensity(this.ship.sailLevel, crestNow >= effCrest, stormIntensityNow);

    const recoilSlowActive = this.abilities.doubleBroadsideRecoilTimer > 0;
    const shipSpeedMult =
      this.playerStats.speedMult *
      (stormWakeActive ? 1.45 : 1) *
      (inWindGust ? 1.28 : 1) *
      (this.vortexBoostTimer > 0 ? 1.32 : 1) *
      (this.frostFreezeSec > 0 ? 0.25 : 1) *
      (recoilSlowActive ? DOUBLE_BROADSIDE_SPEED_MULT : 1);
    const shipTurnMult = this.playerStats.turnMult * (stormWakeActive ? 1.18 : 1);
    const shipHeadwindBoost =
      this.activeSeaId === 'dlc3'
        ? 1.0
        : stormWakeActive
          ? 0.72
          : this.playerStats.headwindBoost + relicMods.headwindSpeedBonus;
    stepShipStateInPlace(
      this.ship,
      steer,
      dt,
      this.seaParams,
      this.elapsed,
      shipSpeedMult,
      shipTurnMult,
      shipHeadwindBoost,
      this.rogueWave,
      effectiveSwellScale,
    );
    if (this.doubleBroadsideLurchTimer > 0) {
      this.doubleBroadsideLurchTimer = Math.max(0, this.doubleBroadsideLurchTimer - dt);
      const decay = this.doubleBroadsideLurchTimer / 0.85;
      const rollLurch = Math.sin(this.doubleBroadsideLurchTimer * 18) * 0.26 * decay;
      const pitchLurch = Math.cos(this.doubleBroadsideLurchTimer * 15) * 0.14 * decay;
      this.ship.roll = Math.max(-0.48, Math.min(0.48, this.ship.roll + rollLurch));
      this.ship.pitch = Math.max(-0.36, Math.min(0.36, this.ship.pitch + pitchLurch));
    }
    this.clubhaulCreakCd = Math.max(0, this.clubhaulCreakCd - dt);
    if (
      this.mode === 'playing' &&
      this.ship.sailLevel === 0 &&
      this.ship.speed > 2.2 &&
      Math.abs(steer) > 0.2
    ) {
      const cDirX = Math.sin(this.ship.heading);
      const cDirZ = -Math.cos(this.ship.heading);
      const cRightX = -cDirZ;
      const cRightZ = cDirX;
      const anchorX = this.ship.x - cDirX * 3.8;
      const anchorZ = this.ship.z - cDirZ * 3.8;
      const anchorY = this.sampleOceanY(anchorX, anchorZ) + 0.3;
      if (Math.random() < 0.6) {
        this.emitFoam(
          anchorX + (Math.random() - 0.5) * 0.8,
          anchorY,
          anchorZ + (Math.random() - 0.5) * 0.8,
          -cRightX * Math.sign(steer) * 3.4,
          1.8 + Math.random() * 1.4,
          -cRightZ * Math.sign(steer) * 3.4,
          0.45,
          1.5,
          3.2,
          0.82,
          0.9,
          0.96,
          1.0,
          9.5,
          false,
        );
      }
      if (this.clubhaulCreakCd <= 0) {
        this.audio.playWoodCreak(0.62);
        this.clubhaulCreakCd = 1.1;
      }
    }
    if (this.mode === 'playing') {
      this.milesSailed += this.ship.speed * dt * 0.018;
      if (this.hullHp > 0 && this.hullHp < this.hullMaxHp && this.playerStats.hullRegenPerSec > 0) {
        this.surgeonHealAccum += this.playerStats.hullRegenPerSec * dt;
        if (this.surgeonHealAccum >= 1) {
          const healPts = Math.floor(this.surgeonHealAccum);
          this.surgeonHealAccum -= healPts;
          this.hullHp = Math.min(this.hullMaxHp, this.hullHp + healPts);
          if (
            this.activeOfficers.includes('surgeon') &&
            this.hullHp <= this.hullMaxHp * 0.55 &&
            this.elapsed - this.lastOfficerBarkSec >= 11
          ) {
            this.lastOfficerBarkSec = this.elapsed;
            this.setCallout(this.et().barkSurgeonHeal, 3.0, 'surgeon');
          }
        }
      }
    }

    // Keep player inside expanded bounded sea arena
    if (this.ship.x * this.ship.x + this.ship.z * this.ship.z > ARENA_PLAYABLE_RADIUS * ARENA_PLAYABLE_RADIUS) {
      this.ship.heading = normalizeAngle(Math.atan2(-this.ship.x, this.ship.z));
    }

    const crestScore = computeWaveCrestScore(
      this.ship.x,
      this.ship.z,
      this.elapsed,
      this.seaParams.waveHeight,
      this.rogueWave,
    );
    this.cachedCrestScore = crestScore;
    const effectiveCrestThreshold = Math.max(
      0.32,
      this.seaParams.crestThreshold + this.playerStats.crestThresholdOffset,
    );
    this.playerBuilt.setSailAmount(this.ship.sailLevel);
    this.playerBuilt.setCrestGlow(stormWakeActive || crestScore >= effectiveCrestThreshold);
    this.playerBuilt.setAbilityVfx({ smokeActive, stormWakeActive });
    this.playerBuilt.root.position.set(this.ship.x, this.ship.heave, this.ship.z);
    this.playerBuilt.root.rotation.set(0, -this.ship.heading, 0);
    this.playerBuilt.visualBody.rotation.set(this.ship.pitch, 0, this.ship.roll);
    // Keep contact shadow grounded on water surface even during Wave Surge leaps
    this.playerBuilt.shadowDisc.position.y = -this.ship.surgeY + 0.08;
    const shadowScale = Math.max(0.5, 1 - this.ship.surgeY * 0.11);
    this.playerBuilt.shadowDisc.scale.setScalar(shadowScale);
    (this.playerBuilt.shadowDisc.material as THREE.MeshBasicMaterial).opacity =
      0.75 * shadowScale;
    this.scratchCrewExtra.surgeY = this.ship.surgeY;
    this.scratchCrewExtra.roll = this.ship.roll;
    this.scratchCrewExtra.turnInput = steer;
    this.scratchCrewExtra.moraleRatio = this.morale / 100;
    this.scratchCrewExtra.windAngleRelative = normalizeAngle(this.seaParams.windAngle - this.ship.heading);
    this.playerBuilt.updateAnimation(
      this.elapsed,
      this.ship.squashY,
      this.ship.speed,
      this.camera.position.distanceTo(this.playerBuilt.root.position),
      dt,
      this.scratchCrewExtra,
    );

    // Engine-owned AnimationMixer for hero flagship rigs, sails, helm wheel & pennant
    this.recentCombatTimer = Math.max(0, this.recentCombatTimer - dt);
    const desiredAnim: 'idle' | 'sail' | 'combat' | 'surge' =
      this.ship.surgeY > 0.12 || stormWakeActive
        ? 'surge'
        : this.recentCombatTimer > 0
          ? 'combat'
          : this.mode === 'playing' || this.ship.speed >= 2.2
            ? 'sail'
            : 'idle';
    if (desiredAnim !== this.activePlayerAnim) {
      const prev = this.playerAnimActions[this.activePlayerAnim];
      const next = this.playerAnimActions[desiredAnim];
      if (next) {
        next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
        if (prev && prev !== next) {
          prev.crossFadeTo(next, 0.35, true);
        }
        this.activePlayerAnim = desiredAnim;
      }
    }
    this.playerMixer?.update(dt);

    // Volumetric 3D stern V-wake foam ribbon + white bow spray (THREE.Points)
    const dirX = Math.sin(this.ship.heading);
    const dirZ = -Math.cos(this.ship.heading);
    const rightX = -dirZ;
    const rightZ = dirX;

    this.wakeSpawnTimer -= dt;
    if (this.wakeSpawnTimer <= 0 && (this.ship.speed > 1.2 || stormWakeActive)) {
      this.wakeSpawnTimer = stormWakeActive ? 0.02 : 0.028;
      const sternX = this.ship.x - dirX * 4.05;
      const sternZ = this.ship.z - dirZ * 4.05;
      const speedNorm = Math.min(1.5, this.ship.speed / 9.5);

      const wakeHex = WAKE_TRAIL_SPECS[this.equippedWake]?.hex ?? 0xeffaff;
      const wr = ((wakeHex >> 16) & 255) / 255;
      const wg = ((wakeHex >> 8) & 255) / 255;
      const wb = (wakeHex & 255) / 255;
      for (let sideIdx = 0; sideIdx < 2; sideIdx += 1) {
        const sideSign = sideIdx === 0 ? -1 : 1;
        const px = sternX + rightX * sideSign * 0.98 + (Math.random() - 0.5) * 0.28;
        const pz = sternZ + rightZ * sideSign * 0.98 + (Math.random() - 0.5) * 0.28;
        const py = this.sampleOceanY(px, pz) + 0.18;
        this.emitFoam(
          px,
          py,
          pz,
          rightX * sideSign * (1.35 + speedNorm * 0.95) - dirX * 0.5,
          0.06,
          rightZ * sideSign * (1.35 + speedNorm * 0.95) - dirZ * 0.5,
          stormWakeActive ? 1.85 : 1.55,
          stormWakeActive ? 2.8 : 2.25 + speedNorm * 0.75,
          stormWakeActive ? 6.4 : 5.2 + speedNorm * 1.5,
          stormWakeActive ? 0.88 : 0.72,
          stormWakeActive ? 0.55 : wr,
          stormWakeActive ? 0.94 : wg,
          stormWakeActive ? 1.0 : wb,
          0,
          true,
        );
      }

      const wakeY = this.sampleOceanY(sternX, sternZ) + 0.12;
      const wakeLife = stormWakeActive ? 1.65 : 1.25;
      const wakeSize = (stormWakeActive ? 9 : 5.5) + this.ship.speed * 0.4;
      const pooledWake = this.freeWakeNodePool.pop();
      if (pooledWake) {
        pooledWake.x = sternX;
        pooledWake.y = wakeY;
        pooledWake.z = sternZ;
        pooledWake.life = wakeLife;
        pooledWake.maxLife = wakeLife;
        pooledWake.size = wakeSize;
        pooledWake.storm = stormWakeActive;
        this.wakeNodes.push(pooledWake);
      } else {
        this.wakeNodes.push({
          x: sternX,
          y: wakeY,
          z: sternZ,
          life: wakeLife,
          maxLife: wakeLife,
          size: wakeSize,
          storm: stormWakeActive,
        });
      }
    }

    // White bow splash spray droplets arcing off the prow when slicing through waves
    this.bowSprayTimer -= dt;
    if (this.bowSprayTimer <= 0 && this.ship.speed > 2.8 && this.ship.surgeY < 0.75) {
      this.bowSprayTimer = 0.032;
      const bowX = this.ship.x + dirX * 5.2;
      const bowZ = this.ship.z + dirZ * 5.2;
      const bowY = this.sampleOceanY(bowX, bowZ) + 0.75;
      const sprayMult = Math.min(1.5, this.ship.speed / 8.5);
      for (let sideIdx = 0; sideIdx < 2; sideIdx += 1) {
        const sideSign = sideIdx === 0 ? -1 : 1;
        this.emitFoam(
          bowX + rightX * sideSign * 0.58,
          bowY,
          bowZ + rightZ * sideSign * 0.58,
          rightX * sideSign * (2.6 + Math.random() * 1.9) * sprayMult + dirX * this.ship.speed * 0.25,
          (2.6 + Math.random() * 2.2) * sprayMult,
          rightZ * sideSign * (2.6 + Math.random() * 1.9) * sprayMult + dirZ * this.ship.speed * 0.25,
          0.48 + Math.random() * 0.22,
          1.3 + sprayMult * 0.5,
          2.5 + sprayMult * 0.7,
          0.9,
          0.96,
          0.99,
          1.0,
          11.5,
          false,
        );
      }
    }

    // 4. Cooldowns, abilities, dynamic weather shifts, whirlpools, storm lightning & callouts
    if (this.mode === 'playing') {
      const contractMods = this.cachedContractMods;
      if (contractMods.forceSquall || mutMods.forceSquall) {
        if (this.weather !== 'squall') {
          this.weather = 'squall';
          const wSpec = WEATHER_SPECS.squall;
          this.seaParams.waveHeight = Number((this.baseActWaveHeight * wSpec.waveMult * mutMods.waveHeightMult).toFixed(2));
          this.seaParams.windSpeed = Number((this.baseActWindSpeed * wSpec.windMult).toFixed(2));
        }
      } else {
        this.weatherTimer -= dt;
        if (this.weatherTimer <= 0) {
          const nextIdx = (WEATHER_CYCLE.indexOf(this.weather) + 1) % WEATHER_CYCLE.length;
          this.weather = WEATHER_CYCLE[nextIdx];
          this.weatherTimer = 36;
          const wSpec = WEATHER_SPECS[this.weather];
          this.seaParams.waveHeight = Number((this.baseActWaveHeight * wSpec.waveMult * mutMods.waveHeightMult).toFixed(2));
          this.seaParams.windSpeed = Number((this.baseActWindSpeed * wSpec.windMult).toFixed(2));
          if (this.weather !== 'squall' || !this.tryOfficerBark('squall')) {
            this.setCallout(`${this.t().calloutWeatherShift}: ${this.t()[wSpec.labelKey]}`, 3.2);
          }
        }
      }
      stepAbilityStateInPlace(this.abilities, dt, this.weather === 'squall');

      if (this.abilities.smokeTimer > 0) {
        this.smokeSpawnTimer -= dt;
        if (this.smokeSpawnTimer <= 0) {
          this.smokeSpawnTimer = 0.11;
          this.spawnSmokePuff(false);
        }
      }

      // Dynamic Trade Wind Gust Corridors
      if (this.windGust) {
        this.windGust.life -= dt;
        if (this.windGust.life <= 0) {
          this.windGust = null;
          this.windGustSpawnTimer = 8.5 + Math.random() * 5.0;
        }
      } else {
        this.windGustSpawnTimer -= dt;
        if (this.windGustSpawnTimer <= 0) {
          this.windGust = spawnWindGust(
            this.windGustSeq++,
            this.ship.x,
            this.ship.z,
            this.seaParams.windAngle,
            Math.random(),
          );
        }
      }

      if (inWindGust && !this.wasInWindGust) {
        this.audio.playSurge();
        this.setCallout(this.et().calloutWindGustCaught, 2.8);
        this.windGustRiddenCount += 1;
        if (this.windGustRiddenCount >= 3) {
          this.onLogUnlock?.('logWindMastery');
        }
      }
      this.wasInWindGust = inWindGust;
      if (inWindGust) {
        this.windGustBountyAccum += dt;
        if (this.windGustBountyAccum >= 1) {
          const secs = Math.floor(this.windGustBountyAccum);
          this.windGustBountyAccum -= secs;
          this.advanceBountyProgress('rideGusts', secs);
        }
      }
    }

    this.mineCooldown = Math.max(0, this.mineCooldown - dt);

    // 4a. Stern Sea Mines bobbing & proximity detonation
    for (let i = this.activeMines.length - 1; i >= 0; i -= 1) {
      const m = this.activeMines[i];
      m.armTimer = Math.max(0, m.armTimer - dt);
      m.life -= dt;
      const my = this.sampleOceanY(m.x, m.z);
      m.mesh.position.set(m.x, my + 0.15, m.z);
      m.mesh.rotation.y += dt * 0.8;
      m.emberMat.color.setHex(m.armTimer > 0 ? 0xffa642 : (Math.sin(this.elapsed * 9) > 0 ? 0xff4928 : 0xff9238));

      let detonated = false;
      if (m.armTimer <= 0) {
        for (const enemy of this.enemies) {
          if (!enemy.alive) continue;
          const triggerDist = enemy.isBoss || enemy.archetype === 'kraken' ? 8.8 : 7.5;
          const dx = enemy.x - m.x;
          const dz = enemy.z - m.z;
          if (dx * dx + dz * dz < triggerDist * triggerDist) {
            detonated = true;
            break;
          }
        }
      }

      if (detonated) {
        this.audio.playExplosion();
        this.screenShake = Math.max(this.screenShake, 0.96);
        this.hitstopTimer = triggerTactileHitstop(this.hitstopTimer, 0.072, this.reduceEffects);
        this.spawnBurst(m.x, my + 1.8, m.z, 0xff6228, 22);
        this.spawnRing(m.x, my + 0.7, m.z, '#FF7D42', 14, 0.56);
        this.spawnFloatingText(m.x, my + 5.2, m.z, this.t().combatBoom, '#FF9E44', 1.25);
        this.setCallout(this.et().calloutMineBoom, 2.8);
        this.advanceBountyProgress('kegOrMine', 1);
        for (const enemy of this.enemies) {
          if (!enemy.alive) continue;
          const d = Math.hypot(enemy.x - m.x, enemy.z - m.z);
          const dmg = computeExplosionFalloff(d, 16, Math.round(58 * this.playerStats.damageMult));
          if (dmg > 0) {
            this.shotsHit += 1;
            const ey = this.sampleOceanY(enemy.x, enemy.z);
            if (!enemy.shieldBroken) {
              this.breakEnemyArmor(enemy, ey);
            }
            enemy.hp -= dmg;
            enemy.hitFlash = 1;
            enemy.burnTimer = Math.max(enemy.burnTimer, 5.5 + this.playerStats.burnDurationBonus);
            enemy.burnDps = Math.max(enemy.burnDps, 6.5 * this.playerStats.burnDamageMult);
            enemy.sailDebuffTimer = Math.max(enemy.sailDebuffTimer, 3.2);
            this.spawnFloatingText(enemy.x, ey + 4.8, enemy.z, `-${dmg}`, '#FFB84D', 1.18);
            if (enemy.hp <= 0) {
              this.handleEnemyDefeated(enemy, ey, false);
            }
          }
        }
      }

      if (detonated || m.life <= 0) {
        this.removeAndDispose(m.mesh);
        swapPopAt(this.activeMines, i);
      }
    }

    // 4a-2. Floating Mine Hazards, Drifting Wreckage Sites, Merchant Trade Brig & Course Waypoint
    for (let i = this.floatingMines.length - 1; i >= 0; i -= 1) {
      const fm = this.floatingMines[i];
      fm.life -= dt;
      const my = this.sampleOceanY(fm.x, fm.z);
      fm.built.group.position.set(fm.x, my, fm.z);
      fm.built.update(this.elapsed + fm.id);

      const fmDx = fm.x - this.ship.x;
      const fmDz = fm.z - this.ship.z;
      if (
        this.mode === 'playing' &&
        fm.alive &&
        this.ship.surgeY < 1.15 &&
        fmDx * fmDx + fmDz * fmDz < 3.4 * 3.4
      ) {
        fm.alive = false;
        const mineDmg = Math.round(24 * DIFFICULTY_SPECS[this.difficulty].enemyDamageMultiplier);
        this.hullHp = Math.max(0, this.hullHp - mineDmg);
        this.ship.squashY = 0.78;
        this.ship.squashVel = 2.5;
        this.audio.playExplosion();
        this.screenShake = Math.max(this.screenShake, 0.88);
        triggerCameraImpulse(
          this.cameraRecoil,
          (this.ship.x - fm.x) / 3.4,
          (this.ship.z - fm.z) / 3.4,
          1.9,
          this.reduceEffects,
        );
        this.spawnBurst(fm.x, my + 1.4, fm.z, 0xff6228, 18);
        this.spawnRing(fm.x, my + 0.5, fm.z, '#FF7D42', 11, 0.5);
        this.spawnFloatingText(this.ship.x, this.ship.heave + 5.0, this.ship.z, `-${mineDmg}`, '#FF5A4E', 1.2);
        this.setCallout(this.et().calloutMineBoom, 2.6);
        if (this.hullHp <= 0) {
          this.triggerPlayerDefeat();
        }
      }

      if (!fm.alive || fm.life <= 0) {
        this.removeAndDispose(fm.built.group);
        swapPopAt(this.floatingMines, i);
      }
    }

    for (const ws of this.wreckageSites) {
      if (!ws.active) continue;
      const wy = this.sampleOceanY(ws.x, ws.z);
      const dx = ws.x - this.ship.x;
      const dz = ws.z - this.ship.z;
      const inRange = dx * dx + dz * dz <= 12.2 * 12.2;
      ws.built.group.position.set(ws.x, wy, ws.z);
      ws.built.update(this.elapsed + ws.id, inRange);
    }

    if (this.courseWaypoint && this.waypointBeacon) {
      const wy = this.sampleOceanY(this.courseWaypoint.x, this.courseWaypoint.z);
      this.waypointBeacon.group.position.set(this.courseWaypoint.x, wy, this.courseWaypoint.z);
      this.waypointBeacon.update(this.elapsed);
      const wdx = this.courseWaypoint.x - this.ship.x;
      const wdz = this.courseWaypoint.z - this.ship.z;
      if (wdx * wdx + wdz * wdz < 64) {
        this.clearWaypoint();
      }
    }

    if (this.mode === 'playing') {
      if (this.merchantSite && this.merchantSite.active) {
        this.merchantSite.life -= dt;
        this.merchantSite.x += Math.sin(this.merchantSite.heading) * this.merchantSite.speed * dt;
        this.merchantSite.z -= Math.cos(this.merchantSite.heading) * this.merchantSite.speed * dt;
        if (this.merchantSite.x * this.merchantSite.x + this.merchantSite.z * this.merchantSite.z > 108 * 108) {
          this.merchantSite.heading = normalizeAngle(Math.atan2(-this.merchantSite.x, this.merchantSite.z));
        }
        const my = this.sampleOceanY(this.merchantSite.x, this.merchantSite.z);
        const mdx = this.merchantSite.x - this.ship.x;
        const mdz = this.merchantSite.z - this.ship.z;
        const inRange = mdx * mdx + mdz * mdz <= 13.8 * 13.8;
        this.merchantSite.built.root.position.set(this.merchantSite.x, my, this.merchantSite.z);
        this.merchantSite.built.root.rotation.y = -this.merchantSite.heading;
        this.merchantSite.built.update(
          this.elapsed,
          inRange,
          this.camera.position.distanceTo(this.merchantSite.built.root.position),
        );
        if (this.merchantSite.life <= 0) {
          this.removeAndDispose(this.merchantSite.built.root);
          this.merchantSite = null;
          this.merchantSpawnTimer = 38;
        }
      } else {
        this.merchantSpawnTimer -= dt;
        if (this.merchantSpawnTimer <= 0) {
          this.spawnMerchantSite();
        }
      }
    }

    // 4a-3. Falling Storm Cliff Boulders
    for (let i = this.fallingBoulders.length - 1; i >= 0; i -= 1) {
      const b = this.fallingBoulders[i];
      b.life -= dt;
      b.vy -= 18 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      b.mesh.position.set(b.x, b.y, b.z);
      b.mesh.rotation.x += 2.6 * dt;
      b.mesh.rotation.z += 1.9 * dt;
      const wy = this.sampleOceanY(b.x, b.z);
      if (!b.splashed && b.y <= wy) {
        b.splashed = true;
        this.audio.playExplosion();
        this.spawnBurst(b.x, wy + 1.0, b.z, 0x9ec6ff, 14);
        this.spawnRing(b.x, wy + 0.4, b.z, '#8ED6FF', 12, 0.5);
        for (const enemy of this.enemies) {
          if (!enemy.alive) continue;
          const d = Math.hypot(enemy.x - b.x, enemy.z - b.z);
          const dmg = computeRockfallSplash(d, 18, Math.round(44 * this.playerStats.damageMult));
          if (dmg > 0) {
            this.shotsHit += 1;
            const ey = this.sampleOceanY(enemy.x, enemy.z);
            enemy.hp -= dmg;
            enemy.hitFlash = 1;
            this.spawnFloatingText(enemy.x, ey + 5.0, enemy.z, `-${dmg}`, '#9CE6FF', 1.2);
            if (enemy.hp <= 0) {
              this.handleEnemyDefeated(enemy, ey, false);
            }
          }
        }
      }
      if (b.splashed || b.life <= 0) {
        this.removeAndDispose(b.mesh);
        swapPopAt(this.fallingBoulders, i);
      }
    }

    // 4b. Cursed Hold contract drain & Random Mid-Voyage Sea Events
    if (this.mode === 'playing') {
      const contractMods = this.cachedContractMods;
      if (contractMods.goldDrainPerSec > 0) {
        this.goldDrainAccum += contractMods.goldDrainPerSec * dt;
        if (this.goldDrainAccum >= 1) {
          const drain = Math.floor(this.goldDrainAccum);
          this.goldDrainAccum -= drain;
          this.runDoubloonsBonus = Math.max(0, this.runDoubloonsBonus - drain);
        }
        const prevMorale = Math.floor(this.morale);
        this.morale = Math.max(20, this.morale - 0.35 * dt);
        if (Math.floor(this.morale) !== prevMorale) {
          this.recomputePlayerStats();
        }
        if (this.morale < 40 && !this.mutinyWarned) {
          this.mutinyWarned = true;
          this.setCallout(this.et().calloutMutinyRisk, 3.5);
        }
      }

      this.seaEventTimer -= dt;
      if (this.seaEventTimer <= 0) {
        this.seaEventTimer = 34;
        const kindIdx = this.seaEventSeq % 3;
        this.seaEventSeq += 1;
        const eventKind: SeaEventKind = kindIdx === 0 ? 'salvage' : kindIdx === 1 ? 'ambush' : 'tidalBoon';
        const fx = Math.max(-105, Math.min(105, this.ship.x + Math.sin(this.ship.heading) * 28));
        const fz = Math.max(-105, Math.min(105, this.ship.z - Math.cos(this.ship.heading) * 28));
        if (eventKind === 'salvage') {
          this.spawnWreckageSite(fx, fz);
        } else if (eventKind === 'ambush') {
          const aliveCount = this.countAliveEnemies();
          if (aliveCount < 6) {
            const spec = DIFFICULTY_SPECS[this.difficulty];
            const ax = Math.max(-105, Math.min(105, this.ship.x + (Math.random() > 0.5 ? 42 : -42)));
            const az = Math.max(-105, Math.min(105, this.ship.z - 28));
            this.targetShips += 1;
            this.enemies.push(
              this.createEnemyShip({
                id: 700 + this.seaEventSeq,
                archetype: 'brig',
                scale: 1.0,
                x: ax,
                z: az,
                hp: Math.round(92 * spec.enemyHpMultiplier * ACT_SPECS[this.act].enemyHpMult),
                speed: 6.8,
                orbitRadius: 36,
                orbitAngle: Math.random() * Math.PI * 2,
                fireTimer: 2.2,
              }),
            );
          }
        } else {
          this.morale = Math.min(100, this.morale + 15);
          this.ship.surgeCooldown = 0;
          this.abilities = gainStormRage(this.abilities, 30);
          this.recomputePlayerStats();
        }
        this.onSeaEvent?.(eventKind);
      }

      // Procedural Black Contract Sea Laws & Timers
      if (this.activeGeneratedContract) {
        const genMods = computeGeneratedContractMods(this.activeGeneratedContract);
        if (this.contractTimedRemainingSec !== null) {
          this.contractTimedRemainingSec = Math.max(0, this.contractTimedRemainingSec - dt);
          if (
            this.contractTimedRemainingSec <= 0 &&
            this.contractProgress < this.activeGeneratedContract.targetCount
          ) {
            this.triggerPlayerDefeat();
            return;
          }
        }
        if (genMods.hunterIntervalSec > 0) {
          this.hunterSpawnTimer -= dt;
          if (this.hunterSpawnTimer <= 0) {
            this.hunterSpawnTimer = genMods.hunterIntervalSec;
            const aliveCount = this.countAliveEnemies();
            if (aliveCount < 7) {
              const spec = DIFFICULTY_SPECS[this.difficulty];
              const ang = Math.random() * Math.PI * 2;
              this.targetShips += 1;
              this.enemies.push(
                this.createEnemyShip({
                  id: 820 + this.propIdSeq++,
                  archetype: 'brig',
                  scale: 1.04,
                  x: Math.cos(ang) * 58,
                  z: -16 + Math.sin(ang) * 48,
                  hp: Math.round(108 * spec.enemyHpMultiplier * ACT_SPECS[this.act].enemyHpMult),
                  speed: 7.4,
                  orbitRadius: 42,
                  orbitAngle: ang,
                  fireTimer: 2.0,
                }),
              );
              this.setCallout(getRetentionTranslations(this.language).law_hunterFleet, 2.8);
            }
          }
        }
        if (genMods.lightningMastHazard) {
          this.lightningHazardTimer -= dt;
          if (this.lightningHazardTimer <= 0) {
            this.lightningHazardTimer = 11 + Math.random() * 6;
            this.lightningAlpha = 0.85;
            this.audio.playThunder();
            if (this.abilities.smokeTimer <= 0 && this.ship.surgeY < 0.7) {
              this.hullHp = Math.max(0, this.hullHp - 10);
              this.screenShake = Math.max(this.screenShake, 0.52);
              this.spawnFloatingText(this.ship.x, this.ship.heave + 5.2, this.ship.z, '-10', '#7BE0FF', 1.15);
              if (this.hullHp <= 0) {
                this.triggerPlayerDefeat();
                return;
              }
            }
          }
        }
      }
    }

    const baseReloadTick = this.abilities.smokeTimer > 0 ? dt * SMOKE_RELOAD_SPEED_MULT : dt;
    const reloadTick = inWindGust ? baseReloadTick * 1.33 : baseReloadTick;
    this.portCooldown = Math.max(0, this.portCooldown - reloadTick);
    this.stbdCooldown = Math.max(0, this.stbdCooldown - reloadTick);
    if (this.mode === 'playing' && this.comboStreak > 0) {
      const nextStreak = stepComboStreak(this.comboStreak, this.comboTimer, dt, false);
      this.comboStreak = nextStreak.streak;
      this.comboTimer = nextStreak.timer;
    }
    this.reefDamageCooldown = Math.max(0, this.reefDamageCooldown - dt);
    if (this.enemyPairCooldowns.size > 0) {
      for (const [pairKey, cd] of this.enemyPairCooldowns.entries()) {
        if (cd - dt <= 0) this.enemyPairCooldowns.delete(pairKey);
        else this.enemyPairCooldowns.set(pairKey, cd - dt);
      }
    }

    // Harpoon tether physics & orbital constraint (enemy hull or sunken reef chest)
    if (this.abilities.harpoonActiveTimer > 0 && this.abilities.harpoonTargetId !== null) {
      if (this.abilities.harpoonTargetId === HARPOON_CHEST_TARGET_ID) {
        if (!this.reefChestProp || this.reefChestProp.completed) {
          this.abilities.harpoonActiveTimer = 0;
          this.abilities.harpoonTargetId = null;
        } else {
          const forces = computeHarpoonTetherForcesInto(
            this.ship.x,
            this.ship.z,
            this.reefChestProp.x,
            this.reefChestProp.z,
            dt,
            this.scratchTetherForces,
          );
          if (forces.snapped) {
            this.reefChestProp.built.setHighlight?.(false);
            this.abilities.harpoonActiveTimer = 0;
            this.abilities.harpoonTargetId = null;
          } else {
            this.ship.x += forces.playerPullX * 0.55;
            this.ship.z += forces.playerPullZ * 0.55;
          }
        }
      } else {
        const target = this.findAliveEnemyById(this.abilities.harpoonTargetId);
        if (!target) {
          this.abilities.harpoonActiveTimer = 0;
          this.abilities.harpoonTargetId = null;
        } else {
          const forces = computeHarpoonTetherForcesInto(
            this.ship.x,
            this.ship.z,
            target.x,
            target.z,
            dt,
            this.scratchTetherForces,
          );
          if (forces.snapped) {
            this.abilities.harpoonActiveTimer = 0;
            this.abilities.harpoonTargetId = null;
          } else {
            this.ship.x += forces.playerPullX;
            this.ship.z += forces.playerPullZ;
            target.x += forces.enemyPullX;
            target.z += forces.enemyPullZ;
            target.sailDebuffTimer = Math.max(target.sailDebuffTimer, 0.25);
          }
        }
      }
    }

    // 4c. Storm Eye Zone hold bounty
    if (this.stormEyeZone) {
      const seDx = this.ship.x - this.stormEyeZone.x;
      const seDz = this.ship.z - this.stormEyeZone.z;
      const inStormEye = this.mode === 'playing' && seDx * seDx + seDz * seDz <= 22 * 22;
      this.stormEyeZone.built.update(this.elapsed, inStormEye);
      if (inStormEye && this.waveBounty?.id === 'stormHold' && !this.waveBounty.completed) {
        this.stormEyeZone.holdAccum += dt;
        if (this.stormEyeZone.holdAccum >= 1) {
          const secs = Math.floor(this.stormEyeZone.holdAccum);
          this.stormEyeZone.holdAccum -= secs;
          this.advanceBountyProgress('stormHold', secs);
        }
      }
    }

    let inWpOuter = false;
    let inWpCore = false;
    for (const wp of this.whirlpools) {
      const wpWaveY = this.sampleOceanY(wp.x, wp.z);
      wp.built.group.position.y = wpWaveY;
      wp.built.update(this.elapsed);
      wp.coreDamageCd = Math.max(0, wp.coreDamageCd - dt);
      if (this.ship.surgeY < 0.7 && this.ship.surgeVelY <= 0.1 && this.abyssalEyeCooldown <= 0.8) {
        if (
          computeWhirlpoolPullInto(
            this.ship.x,
            this.ship.z,
            wp.x,
            wp.z,
            16,
            4.6,
            this.scratchWhirlpoolPull,
          )
        ) {
          inWpOuter = true;
          if (this.scratchWhirlpoolPull.inCore) inWpCore = true;
          this.ship.x += this.scratchWhirlpoolPull.fx * dt;
          this.ship.z += this.scratchWhirlpoolPull.fz * dt;
          if (this.scratchWhirlpoolPull.inCore && wp.coreDamageCd <= 0 && this.mode === 'playing') {
            wp.coreDamageCd = 1.25;
            const eject = computeWhirlpoolRimEjection(
              this.ship.x,
              this.ship.z,
              wp.x,
              wp.z,
              16,
              this.hullHp,
              this.hullMaxHp,
            );
            this.hullHp = eject.nextHp;
            this.ship.x = eject.ejectX;
            this.ship.z = eject.ejectZ;
            this.ship.speed = Math.max(this.ship.speed, 11.5);
            this.ship.squashY = 0.82;
            this.ship.squashVel = 2.2;
            this.audio.playCollision(false);
            this.screenShake = Math.max(this.screenShake, 0.48);
            this.spawnBurst(wp.x, this.ship.heave + 1.0, wp.z, 0x7be0ff, 18);
            this.spawnRing(wp.x, this.ship.heave + 0.5, wp.z, '#7BE0FF', 13, 0.55);
            if (eject.damage > 0) {
              this.spawnFloatingText(
                this.ship.x,
                this.ship.heave + 4.8,
                this.ship.z,
                `-${eject.damage}`,
                '#7BE0FF',
                1.15,
              );
            }
            this.setCallout(this.et().whirlpoolEjectCallout, 2.8);
          }
        }
      }
      if (this.mode === 'playing' && this.ship.surgeY >= 0.72 && this.abyssalEyeCooldown <= 0) {
        const aeDx = this.ship.x - wp.x;
        const aeDz = this.ship.z - wp.z;
        if (aeDx * aeDx + aeDz * aeDz <= 10.5 * 10.5) {
          this.activateAbyssalEyeJump(wp.x, wp.z);
        }
      }
      for (const enemy of this.enemies) {
        if (!enemy.alive || enemy.archetype === 'seafort') continue;
        if (computeWhirlpoolPullInto(enemy.x, enemy.z, wp.x, wp.z, 16, 4.6, this.scratchWhirlpoolPull)) {
          enemy.x += this.scratchWhirlpoolPull.fx * dt;
          enemy.z += this.scratchWhirlpoolPull.fz * dt;
          if (this.scratchWhirlpoolPull.inCore && enemy.whirlpoolDamageCd <= 0 && this.mode === 'playing') {
            enemy.whirlpoolDamageCd = 1.25;
            enemy.hp -= 8;
            enemy.hitFlash = 0.85;
            const ey = this.sampleOceanY(enemy.x, enemy.z);
            this.spawnFloatingText(enemy.x, ey + 4.4, enemy.z, '-8', '#7BE0FF', 1.0);
            if (enemy.hp <= 0) {
              this.handleEnemyDefeated(enemy, ey, false);
            }
          }
        }
      }
    }

    if (this.mode === 'playing') {
      const sling = stepWhirlpoolSlingshot(
        this.vortexCharge,
        this.vortexBoostTimer,
        inWpOuter && this.ship.surgeY < 0.7,
        inWpCore && this.ship.surgeY < 0.7,
        dt,
      );
      this.vortexCharge = sling.charge;
      this.vortexBoostTimer = sling.boostTimer;
      if (sling.justTriggered) {
        this.ship.speed = Math.min(25, this.ship.speed + 5.2);
        this.audio.playSurge();
        this.spawnRing(this.ship.x, this.ship.heave + 0.5, this.ship.z, '#7BE0FF', 9.5, 0.5);
        this.spawnBurst(this.ship.x, this.ship.heave + 1.2, this.ship.z, 0x7be0ff, 14);
        this.setCallout(this.et().calloutVortexBoost, 2.8);
        this.triggerFlashLight(this.ship.x, this.ship.heave + 2.2, this.ship.z, 0x7be0ff, 5.5);
      }
    }

    this.stepSecretQuests(dt);

    this.lightningAlpha = this.reduceEffects ? 0 : Math.max(0, this.lightningAlpha - dt * 1.9);
    this.stepMastLightning(dt);
    this.stepKrakenTeaser(dt);

    if (this.calloutTimer > 0) {
      this.calloutTimer -= dt;
      if (this.calloutTimer <= 0 && this.mode === 'playing') {
        this.callout = this.t().calloutDefault;
        this.calloutSpeaker = null;
      }
    }
    if (this.mode === 'playing') {
      if (this.hullHp > 0 && this.hullHp <= this.hullMaxHp * 0.35) {
        if (!this.lowHullBarkSent && this.tryOfficerBark('lowHull')) {
          this.lowHullBarkSent = true;
        }
      } else if (this.hullHp > this.hullMaxHp * 0.45) {
        this.lowHullBarkSent = false;
      }
    }

    // 5. Enemies physical patrol, archetype AI, ammo debuffs & broadsides
    const contractEnemyReloadMult = this.cachedContractMods.enemyReloadMult;
    const reloadMult = DIFFICULTY_SPECS[this.difficulty].enemyReloadMultiplier * contractEnemyReloadMult;
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      if (
        (enemy.isBoss || enemy.archetype === 'kraken' || (enemy.archetype === 'wraith' && enemy.id < 9000)) &&
        !enemy.bossEnraged &&
        enemy.hp > 0 &&
        enemy.hp <= enemy.maxHp * 0.5
      ) {
        enemy.bossEnraged = true;
        enemy.speed *= 1.18;
        enemy.built.setBossEnraged?.(true);
        const by = this.sampleOceanY(enemy.x, enemy.z);
        const ringColor =
          enemy.archetype === 'kraken' ? '#62F2FF' : enemy.archetype === 'wraith' ? '#8CE2FF' : '#FF3B2E';
        this.spawnRing(enemy.x, by + 1.0, enemy.z, ringColor, 14.5, 0.72);
        this.spawnBurst(enemy.x, by + 3.0, enemy.z, enemy.archetype === 'kraken' ? 0x2a6d78 : 0xff4936, 18);
        this.screenShake = Math.max(this.screenShake, 0.85);
        if (enemy.archetype === 'kraken') {
          this.audio.playKrakenRoar();
          for (let k = 0; k < 7; k += 1) {
            this.spawnPooledSmokePuff(
              enemy.x + (Math.random() - 0.5) * 6,
              by + 1.5 + Math.random() * 1.4,
              enemy.z + (Math.random() - 0.5) * 6,
              (Math.random() - 0.5) * 3.6,
              0.7 + Math.random() * 0.6,
              (Math.random() - 0.5) * 3.6,
              2.6,
              1.8,
              0x131b2e,
            );
          }
          this.ship.speed *= 0.72;
        } else if (enemy.archetype === 'wraith' && this.mode === 'playing') {
          this.audio.playBossHorn();
          const decoyX = Math.max(
            -ENEMY_CLAMP_RADIUS,
            Math.min(ENEMY_CLAMP_RADIUS, enemy.x + (Math.random() > 0.5 ? 16 : -16)),
          );
          const decoyZ = Math.max(
            -ENEMY_CLAMP_RADIUS,
            Math.min(ENEMY_CLAMP_RADIUS, enemy.z + 12),
          );
          const decoy = this.createEnemyShip({
            id: 9000 + enemy.id,
            archetype: 'wraith',
            scale: 0.92,
            x: decoyX,
            z: decoyZ,
            hp: Math.max(30, Math.round(enemy.maxHp * 0.42)),
            speed: enemy.speed * 1.05,
            orbitRadius: Math.max(24, enemy.orbitRadius - 6),
            orbitAngle: enemy.orbitAngle + 0.8,
            fireTimer: 2.2,
          });
          decoy.shieldBroken = true;
          decoy.built.setSpecialShieldBroken?.(true);
          this.enemies.push(decoy);
          this.targetShips += 1;
        } else if (enemy.isBoss) {
          this.audio.playBossHorn();
          this.lightningAlpha = Math.max(this.lightningAlpha, 0.72);
          if (this.mode === 'playing') {
            this.spawnEnemyShot(enemy);
            this.setCallout(this.et()[getActStoryDirectiveKey(this.act, 'phase2')], 3.8);
            this.onBossPhase2?.(this.act, ACT_SPECS[this.act].bossKey);
          }
        }
        this.emitHud();
      }
      if (
        enemy.isBoss &&
        this.ngPlusActive &&
        !enemy.bossPhase3 &&
        enemy.hp > 0 &&
        enemy.hp <= enemy.maxHp * 0.35
      ) {
        enemy.bossPhase3 = true;
        enemy.speed *= 1.15;
        const b3y = this.sampleOceanY(enemy.x, enemy.z);
        this.audio.playBossHorn();
        this.audio.playThunder();
        this.lightningAlpha = 0.9;
        this.screenShake = Math.max(this.screenShake, 0.92);
        this.spawnRing(enemy.x, b3y + 1.0, enemy.z, '#FF3B2E', 18, 0.72);
        this.spawnBurst(enemy.x, b3y + 3.0, enemy.z, 0xd9383a, 24);
        this.spawnOilSlick(enemy.x, enemy.z, 10, true);
        if (this.mode === 'playing') {
          const aliveCount = this.countAliveEnemies();
          if (aliveCount < 7) {
            for (let f = 0; f < 2; f += 1) {
              const ang = (f === 0 ? 1 : -1) * 0.55;
              this.targetShips += 1;
              this.enemies.push(
                this.createEnemyShip({
                  id: 950 + this.propIdSeq++,
                  archetype: 'fireship',
                  ngPlusAffix: 'scarlet',
                  scale: 0.9,
                  x: enemy.x + Math.cos(ang) * 14,
                  z: enemy.z + Math.sin(ang) * 14,
                  hp: 65,
                  speed: 9.2,
                  orbitRadius: 28,
                  orbitAngle: ang,
                  fireTimer: 99,
                }),
              );
            }
          }
          this.setCallout(getRetentionTranslations(this.language).bossPhase3Badge, 3.8);
        }
        this.emitHud();
      }
      if (enemy.ngPlusAffix === 'salted' && enemy.hp > 0 && enemy.hp < enemy.maxHp && this.mode === 'playing') {
        enemy.hp = Math.min(enemy.maxHp, enemy.hp + NG_PLUS_AFFIX_SPECS.salted.regenPerSec * dt);
      }
      enemy.playerCollisionCooldown = Math.max(0, enemy.playerCollisionCooldown - dt);
      enemy.sailDebuffTimer = Math.max(0, enemy.sailDebuffTimer - dt);
      enemy.crewDebuffTimer = Math.max(0, enemy.crewDebuffTimer - dt);
      enemy.armorRendTimer = Math.max(0, enemy.armorRendTimer - dt);
      enemy.whirlpoolDamageCd = Math.max(0, enemy.whirlpoolDamageCd - dt);
      enemy.built.setSailDamaged(enemy.sailDebuffTimer > 0);

      const sailSlowFactor = enemy.sailDebuffTimer > 0 ? 0.45 : 1;
      let targetSpeed = enemy.archetype === 'seafort' ? 0 : enemy.speed * sailSlowFactor;
      let desiredHeading = enemy.heading;
      let punishActiveForEnemy = false;
      let ehCenter = 0;

      if (enemy.archetype === 'seafort') {
        enemy.currentSpeed = 0;
        enemy.pitch = 0;
        enemy.roll = 0;
        ehCenter = this.sampleOceanY(enemy.x, enemy.z);
        enemy.surfaceY = ehCenter;
      } else {
        if (enemy.archetype === 'fireship' && this.mode === 'playing') {
          desiredHeading = normalizeAngle(Math.atan2(this.ship.x - enemy.x, -(this.ship.z - enemy.z)));
          if (this.abilities.doubleBroadsideRecoilTimer > 0 && this.abilities.smokeTimer <= 0) {
            const punish = computeRecoilPunishSteeringInto(
              enemy.x,
              enemy.z,
              enemy.heading,
              this.ship.x,
              this.ship.z,
              true,
              DOUBLE_BROADSIDE_PUNISH_RANGE,
              this.scratchRecoilPunish,
            );
            if (punish.punishing) {
              targetSpeed *= punish.speedMult;
              punishActiveForEnemy = true;
            }
          }
          enemy.specialTimer -= dt;
          if (enemy.specialTimer <= 0) {
            enemy.specialTimer = 0.24;
            const ey = this.sampleOceanY(enemy.x, enemy.z);
            this.spawnBurst(enemy.x, ey + 1.5, enemy.z, 0xff7b2e, 2);
          }
        } else {
          const punish =
            this.mode === 'playing' &&
            this.abilities.doubleBroadsideRecoilTimer > 0 &&
            this.abilities.smokeTimer <= 0
              ? computeRecoilPunishSteeringInto(
                  enemy.x,
                  enemy.z,
                  enemy.heading,
                  this.ship.x,
                  this.ship.z,
                  true,
                  DOUBLE_BROADSIDE_PUNISH_RANGE,
                  this.scratchRecoilPunish,
                )
              : null;
          if (punish && punish.punishing && punish.desiredHeading !== null) {
            desiredHeading = punish.desiredHeading;
            targetSpeed *= punish.speedMult;
            punishActiveForEnemy = true;
          } else {
            enemy.orbitAngle += (targetSpeed / enemy.orbitRadius) * dt;
            const targetX = Math.cos(enemy.orbitAngle) * enemy.orbitRadius;
            const targetZ = -24 + Math.sin(enemy.orbitAngle) * enemy.orbitRadius * 0.72;
            desiredHeading = normalizeAngle(Math.atan2(targetX - enemy.x, -(targetZ - enemy.z)));
          }
        }

        if (punishActiveForEnemy) {
          enemy.telegraphTimer = Math.max(enemy.telegraphTimer, 0.38);
          if (!this.doubleBroadsidePunishAnnounced) {
            this.doubleBroadsidePunishAnnounced = true;
            this.setCallout(getRetentionTranslations(this.language).calloutEnemyPunish, 2.4);
          }
        }

        const turnDiff = normalizeAngle(desiredHeading - enemy.heading);
        const turnRate = punishActiveForEnemy ? 2.45 : enemy.archetype === 'fireship' ? 2.2 : 1.6;
        const appliedTurn = Math.max(-turnRate * dt, Math.min(turnRate * dt, turnDiff));
        enemy.heading = normalizeAngle(enemy.heading + appliedTurn);
        enemy.currentSpeed += (targetSpeed - enemy.currentSpeed) * Math.min(1, dt * 2.2);
        const eDirX = Math.sin(enemy.heading);
        const eDirZ = -Math.cos(enemy.heading);
        enemy.x += eDirX * enemy.currentSpeed * dt;
        enemy.z += eDirZ * enemy.currentSpeed * dt;

        // Enemy buoyancy pitch, wave roll & turn banking
        ehCenter = this.sampleOceanY(enemy.x, enemy.z);
        enemy.surfaceY = ehCenter;
        const ehBow = this.sampleOceanY(enemy.x + eDirX * 2.5, enemy.z + eDirZ * 2.5);
        const ehStbd = this.sampleOceanY(enemy.x - eDirZ * 1.4, enemy.z + eDirX * 1.4);
        const pitchTarget = Math.max(
          -0.25,
          Math.min(0.25, (ehBow - ehCenter) * 0.15 + Math.sin(this.elapsed * 2.0 + enemy.id) * 0.03),
        );
        const enemyTurnBank = -Math.max(-1, Math.min(1, turnDiff * 1.6)) * 0.14;
        const rollTarget =
          (ehStbd - ehCenter) * 0.14 +
          enemyTurnBank +
          Math.cos(this.elapsed * 1.55 + enemy.id) * 0.045;
        enemy.pitch += (pitchTarget - enemy.pitch) * Math.min(1, dt * 5.5);
        enemy.roll += (rollTarget - enemy.roll) * Math.min(1, dt * 5.0);

        // Enemy stern wake foam
        enemy.wakeTimer -= dt;
        if (enemy.wakeTimer <= 0 && enemy.currentSpeed > 1.8 && enemy.archetype !== 'kraken') {
          enemy.wakeTimer = 0.095;
          const eRightX = -eDirZ;
          const eRightZ = eDirX;
          const estX = enemy.x - eDirX * 3.8 * enemy.scale;
          const estZ = enemy.z - eDirZ * 3.8 * enemy.scale;
          this.emitFoam(
            estX + (Math.random() - 0.5) * 0.8,
            ehCenter + 0.14,
            estZ + (Math.random() - 0.5) * 0.8,
            (Math.random() - 0.5) * eRightX * 1.1,
            0,
            (Math.random() - 0.5) * eRightZ * 1.1,
            1.25,
            1.45 * enemy.scale,
            3.6 * enemy.scale,
            0.48,
            0.85,
            0.94,
            1.0,
            0,
            true,
          );
        }
      }

      // Kraken tentacle shockwave slam
      if (enemy.archetype === 'kraken' && this.mode === 'playing') {
        enemy.specialTimer -= dt;
        if (enemy.specialTimer <= 0.7 && enemy.specialTimer > 0) {
          enemy.telegraphTimer = Math.max(enemy.telegraphTimer, 1 - enemy.specialTimer / 0.7);
        }
        if (enemy.specialTimer <= 0) {
          enemy.specialTimer = 7.2;
          this.spawnRing(enemy.x, ehCenter + 0.8, enemy.z, '#62F2FF', 21, 0.68);
          this.spawnBurst(enemy.x, ehCenter + 2.4, enemy.z, 0x62f2ff, 20);
          this.audio.playKrakenRoar();
          const dPlayer = Math.hypot(this.ship.x - enemy.x, this.ship.z - enemy.z);
          if (dPlayer < 22 && this.ship.surgeY < 0.75) {
            const spec = DIFFICULTY_SPECS[this.difficulty];
            const cMods = this.cachedContractMods;
            const slamDmg = Math.round(18 * spec.enemyDamageMultiplier * cMods.enemyDmgMult);
            this.hullHp = Math.max(0, this.hullHp - slamDmg);
            const nx = (this.ship.x - enemy.x) / Math.max(1, dPlayer);
            const nz = (this.ship.z - enemy.z) / Math.max(1, dPlayer);
            this.ship.x += nx * 6.5;
            this.ship.z += nz * 6.5;
            this.ship.squashY = 0.78;
            this.ship.squashVel = 2.5;
            this.screenShake = Math.max(this.screenShake, 0.95);
            this.morale = Math.max(15, this.morale - 4);
            this.recomputePlayerStats();
            this.spawnFloatingText(this.ship.x, this.ship.heave + 5.0, this.ship.z, `-${slamDmg}`, '#62F2FF', 1.25);
            if (this.hullHp <= 0) {
              this.triggerPlayerDefeat();
            }
          }
        }
      }

      // Damaged / hit deck fire, rising smoke, Lightning Sail Burn & Charred state
      if (enemy.lightningBurnTimer > 0) {
        enemy.lightningBurnTimer = Math.max(0, enemy.lightningBurnTimer - dt);
        enemy.built.setLightningSailState?.('burning');
        if (enemy.lightningBurnTimer <= 0 && enemy.lightningCharred) {
          enemy.built.setLightningSailState?.('charred');
        }
      } else if (enemy.lightningCharred) {
        enemy.built.setLightningSailState?.('charred');
      }
      if (enemy.burnTimer > 0) {
        enemy.burnTimer = Math.max(0, enemy.burnTimer - dt);
        if (enemy.burnDps > 0 && this.mode === 'playing') {
          enemy.burnTickAccum += enemy.burnDps * dt;
          if (enemy.burnTickAccum >= 4) {
            const burnDmg = Math.floor(enemy.burnTickAccum);
            enemy.burnTickAccum -= burnDmg;
            enemy.hp -= burnDmg;
            this.spawnFloatingText(enemy.x, ehCenter + 4.4, enemy.z, `-${burnDmg}`, '#FF8A3D', 0.95);
            if (enemy.hp <= 0) {
              this.handleEnemyDefeated(enemy, ehCenter, false);
              continue;
            }
          }
        }
      }
      const isBurning = enemy.burnTimer > 0 || enemy.lightningBurnTimer > 0 || enemy.hp <= enemy.maxHp * 0.65;
      if (isBurning) {
        enemy.fireSpawnTimer -= dt;
        if (enemy.fireSpawnTimer <= 0) {
          enemy.fireSpawnTimer = enemy.lightningBurnTimer > 0 || enemy.hp <= enemy.maxHp * 0.4 ? 0.14 : 0.28;
          const fx = enemy.x + (Math.random() - 0.5) * 1.6 * enemy.scale;
          const fz = enemy.z + (Math.random() - 0.5) * 2.2 * enemy.scale;
          const fy = ehCenter + (enemy.lightningBurnTimer > 0 ? 4.4 : 1.55) * enemy.scale;
          // Flame spark & dark smoke plume
          this.emitFoam(
            fx,
            fy,
            fz,
            -Math.sin(this.seaParams.windAngle) * 1.6 + (Math.random() - 0.5) * 0.8,
            2.2 + Math.random() * 1.4,
            Math.cos(this.seaParams.windAngle) * 1.6 + (Math.random() - 0.5) * 0.8,
            0.55 + Math.random() * 0.25,
            1.25 * enemy.scale,
            2.1 * enemy.scale,
            0.88,
            1.0,
            0.48 + Math.random() * 0.28,
            0.14,
            -1.5,
            false,
          );
          this.emitFoam(
            fx,
            fy + 0.7,
            fz,
            -Math.sin(this.seaParams.windAngle) * 2.4 + (Math.random() - 0.5) * 1.0,
            2.4 + Math.random() * 1.2,
            Math.cos(this.seaParams.windAngle) * 2.4 + (Math.random() - 0.5) * 1.0,
            1.15 + Math.random() * 0.45,
            1.5 * enemy.scale,
            4.2 * enemy.scale,
            0.55,
            0.28,
            0.3,
            0.36,
            -0.6,
            false,
          );
        }
      }

      if (this.mode === 'playing') {
        const crewSlowFactor = enemy.crewDebuffTimer > 0 ? 1.85 : 1;
        if (enemy.archetype === 'healer') {
          enemy.specialTimer -= dt;
          if (enemy.specialTimer <= 0 && enemy.crewDebuffTimer <= 0) {
            enemy.specialTimer = 5.6;
            let healedAny = false;
            for (const ally of this.enemies) {
              if (!ally.alive || ally.id === enemy.id || ally.hp >= ally.maxHp) continue;
              const hDx = ally.x - enemy.x;
              const hDz = ally.z - enemy.z;
              if (hDx * hDx + hDz * hDz < 52 * 52) {
                const amt = 18;
                ally.hp = Math.min(ally.maxHp, ally.hp + amt);
                const ay = this.sampleOceanY(ally.x, ally.z);
                this.spawnRing(ally.x, ay + 0.7, ally.z, '#3EF09C', 5.4, 0.45);
                this.spawnFloatingText(ally.x, ay + 5.0, ally.z, `${this.t().combatHealPulse} +${amt}`, '#3EF09C', 1.1);
                healedAny = true;
              }
            }
            if (healedAny) {
              const hy = this.sampleOceanY(enemy.x, enemy.z);
              this.spawnRing(enemy.x, hy + 0.8, enemy.z, '#3EF09C', 8.5, 0.5);
              this.setCallout(this.t().calloutHealerPulse, 2.4);
            }
          }
        }

        if (enemy.archetype !== 'fireship') {
          const rangeLimit = enemy.isBoss ? BOSS_ENGAGE_RANGE : ENEMY_ENGAGE_RANGE;
          const pDx = this.ship.x - enemy.x;
          const pDz = this.ship.z - enemy.z;
          const distToPlayerSq = pDx * pDx + pDz * pDz;
          const dreadMult =
            this.playerStats.dreadAuraSlow > 0 && distToPlayerSq <= 36 * 36
              ? Math.max(0.45, 1 - this.playerStats.dreadAuraSlow)
              : 1;
          enemy.fireTimer -= dt * dreadMult;
          if (enemy.fireTimer > 0 && enemy.fireTimer <= 0.55 && distToPlayerSq <= rangeLimit * rangeLimit) {
            enemy.telegraphTimer = Math.min(1, (0.55 - enemy.fireTimer) / 0.55);
          } else {
            enemy.telegraphTimer = 0;
          }
          if (enemy.fireTimer <= 0) {
            enemy.telegraphTimer = 0;
            this.spawnEnemyShot(enemy);
            enemy.built.triggerBroadsideRecoil?.('both');
            const rageReload = enemy.bossEnraged ? 0.76 : 1;
            const baseInterval = enemy.archetype === 'mortar' ? 4.8 : 3.4 + Math.random() * 1.8;
            enemy.fireTimer = baseInterval * reloadMult * crewSlowFactor * rageReload;
          }
        }
      } else {
        enemy.telegraphTimer = 0;
      }
    }

    // 5a. Mortar impact zones countdown + ocean-surface 3D telegraph beacons
    for (let i = this.mortarZones.length - 1; i >= 0; i -= 1) {
      const z = this.mortarZones[i];
      z.timer -= dt;
      const wy = this.sampleOceanY(z.x, z.z);
      if (z.beacon3D) {
        z.beacon3D.mesh.position.set(z.x, wy + 0.24, z.z);
        z.beacon3D.mat.uniforms.uTime.value = this.elapsed;
        z.beacon3D.mat.uniforms.uProgress.value = 1 - Math.max(0, z.timer / z.maxTimer);
      }
      if (z.timer <= 0) {
        this.releaseMortarBeacon3D(z.beacon3D);
        z.beacon3D = null;
        this.audio.playExplosion();
        this.spawnBurst(z.x, wy + 1.2, z.z, 0xc76bff, 14);
        this.spawnRing(z.x, wy + 0.6, z.z, '#D98CFF', z.radius * 1.4, 0.48);
        if (this.mode === 'playing' && this.ship.surgeY < 1.35) {
          const dxM = this.ship.x - z.x;
          const dzM = this.ship.z - z.z;
          if (dxM * dxM + dzM * dzM < z.radius * z.radius) {
            this.hullHp = Math.max(0, this.hullHp - z.damage);
            this.ship.squashY = 0.78;
            this.ship.squashVel = 2.5;
            this.screenShake = Math.max(this.screenShake, 0.85);
            this.spawnFloatingText(this.ship.x, this.ship.heave + 5.0, this.ship.z, `-${z.damage}`, '#FF5A4E', 1.2);
            if (this.hullHp <= 0) {
              this.triggerPlayerDefeat();
            }
          }
        }
        swapPopAt(this.mortarZones, i);
      }
    }

    // 5b. Ship-to-ship & reef collision resolution (hard separation + ramming damage)
    this.resolveCollisions();

    // 5c. Floating loot crates & fire-oil barrels (+ Bosun magnet perk)
    for (let i = this.floatingProps.length - 1; i >= 0; i -= 1) {
      const prop = this.floatingProps[i];
      if (!prop.alive) {
        swapPopAt(this.floatingProps, i);
        continue;
      }

      if (
        prop.kind !== 'barrel' &&
        this.mode === 'playing' &&
        this.playerStats.lootMagnetRadius > 0
      ) {
        const mDx = this.ship.x - prop.x;
        const mDz = this.ship.z - prop.z;
        const dMagSq = mDx * mDx + mDz * mDz;
        const magR = this.playerStats.lootMagnetRadius;
        if (dMagSq > 1.44 && dMagSq < magR * magR) {
          const dMag = Math.sqrt(dMagSq);
          const pull = 10.5 * dt;
          prop.x += (mDx / dMag) * pull;
          prop.z += (mDz / dMag) * pull;
        }
      }

      const py = this.sampleOceanY(prop.x, prop.z);
      prop.built.group.position.set(prop.x, py, prop.z);
      prop.built.update(this.elapsed + prop.id);

      const pDx = this.ship.x - prop.x;
      const pDz = this.ship.z - prop.z;
      const distPSq = pDx * pDx + pDz * pDz;
      if (prop.kind === 'barrel') {
        if (distPSq < 3.9 * 3.9 && this.ship.surgeY < 1.2) {
          this.detonateBarrel(prop);
        }
      } else if (distPSq < 4.4 * 4.4 && this.mode === 'playing') {
        prop.alive = false;
        this.removeAndDispose(prop.built.group);
        this.audio.playPickup();
        if (prop.kind === 'repair') {
          const healAmt = Math.round(24 * this.playerStats.healCrateMult);
          this.hullHp = Math.min(this.hullMaxHp, this.hullHp + healAmt);
          this.spawnFloatingText(prop.x, py + 4.2, prop.z, `${this.t().combatHeal} +${healAmt}`, '#54F2A8', 1.18);
          this.spawnRing(prop.x, py + 0.5, prop.z, '#54F2A8', 4.6, 0.4);
          this.spawnBurst(prop.x, py + 1.2, prop.z, 0x54f2a8, 10);
        } else if (prop.kind === 'powder') {
          this.portCooldown = 0;
          this.stbdCooldown = 0;
          this.ship.surgeCooldown = 0;
          this.abilities = gainStormRage(
            {
              ...this.abilities,
              harpoonCooldown: this.abilities.harpoonCooldown * 0.4,
              smokeCooldown: this.abilities.smokeCooldown * 0.4,
            },
            40,
          );
          this.spawnFloatingText(prop.x, py + 4.2, prop.z, this.t().combatPowder, '#7BE0FF', 1.18);
          this.spawnRing(prop.x, py + 0.5, prop.z, '#7BE0FF', 4.6, 0.4);
          this.spawnBurst(prop.x, py + 1.2, prop.z, 0x7be0ff, 10);
        } else if (prop.kind === 'bottle') {
          let tx = Math.max(-96, Math.min(96, this.ship.x + (Math.random() > 0.5 ? 46 : -46)));
          let tz = Math.max(-96, Math.min(96, this.ship.z + (Math.random() > 0.5 ? -38 : 38)));
          for (const obs of this.headlandObstacles) {
            const oDx = tx - obs.x;
            const oDz = tz - obs.z;
            const minR = obs.radius + 9;
            if (oDx * oDx + oDz * oDz < minR * minR) {
              tx = tx > 0 ? -42 : 42;
              tz = -18;
            }
          }
          this.treasureSpot = { x: tx, z: tz, collected: false };
          this.setCallout(this.et().calloutBottlePicked, 4.0, 'navigator');
          this.spawnFloatingText(prop.x, py + 4.4, prop.z, 'X', '#FFE082', 1.3);
          this.spawnRing(prop.x, py + 0.5, prop.z, '#FFE082', 5.2, 0.45);
          this.spawnBurst(prop.x, py + 1.2, prop.z, 0xffe082, 12);
        } else {
          this.score += 180;
          this.runDoubloonsBonus += 45;
          this.emitWorldCoinFly(prop.x, py + 1.5, prop.z, 6);
          this.spawnFloatingText(prop.x, py + 4.2, prop.z, this.t().combatGold, '#FFD257', 1.18);
          this.spawnRing(prop.x, py + 0.5, prop.z, '#FFD257', 4.6, 0.4);
          this.spawnBurst(prop.x, py + 1.2, prop.z, 0xffd257, 10);
        }
      }
    }

    // 5d. Treasure Spot excavation, Oil Slick burning, Chain Lightning arcs, Escort Convoy
    if (this.treasureSpot && !this.treasureSpot.collected && this.mode === 'playing') {
      const tDx = this.treasureSpot.x - this.ship.x;
      const tDz = this.treasureSpot.z - this.ship.z;
      if (tDx * tDx + tDz * tDz < 8.5 * 8.5) {
        this.treasureSpot.collected = true;
        const ty = this.sampleOceanY(this.treasureSpot.x, this.treasureSpot.z);
        const newRelic = pickRandomUnownedRelic(this.activeRelics, Math.random());
        if (newRelic) {
          this.activeRelics = [...this.activeRelics, newRelic];
          this.recomputePlayerStats();
        }
        const bonus = Math.round(55 * this.playerStats.doubloonGainMult);
        this.runDoubloonsBonus += bonus;
        this.score += 320;
        this.audio.playBoarding();
        this.emitWorldCoinFly(this.treasureSpot.x, ty + 1.6, this.treasureSpot.z, 8);
        this.spawnRing(this.treasureSpot.x, ty + 0.6, this.treasureSpot.z, '#FFE082', 9.0, 0.55);
        this.spawnBurst(this.treasureSpot.x, ty + 2.0, this.treasureSpot.z, 0xffd257, 20);
        this.spawnFloatingText(
          this.treasureSpot.x,
          ty + 4.8,
          this.treasureSpot.z,
          `+${bonus}g`,
          '#FFE082',
          1.28,
        );
        this.onLogUnlock?.('logBottleTreasure');
        if (this.elapsed - this.lastOfficerBarkSec >= 11) {
          this.lastOfficerBarkSec = this.elapsed;
          this.setCallout(this.et().barkTreasureFound, 3.4, 'navigator');
        } else {
          this.setCallout(this.et().calloutTreasureDug, 3.4);
        }
        this.emitHud();
      }
    }

    for (let i = this.oilSlicks.length - 1; i >= 0; i -= 1) {
      const slick = this.oilSlicks[i];
      slick.life -= dt;
      if (slick.ignited) {
        slick.igniteTimer -= dt;
        if (Math.random() < 0.45) {
          const ang = Math.random() * Math.PI * 2;
          const rad = Math.random() * slick.radius * 0.75;
          const fx = slick.x + Math.cos(ang) * rad;
          const fz = slick.z + Math.sin(ang) * rad;
          const fy = this.sampleOceanY(fx, fz) + 0.35;
          this.emitFoam(
            fx,
            fy,
            fz,
            (Math.random() - 0.5) * 1.4,
            2.2 + Math.random() * 1.8,
            (Math.random() - 0.5) * 1.4,
            0.48,
            1.8,
            0.6,
            0.85,
            1.0,
            0.45 + Math.random() * 0.25,
            0.12,
            -1.2,
            false,
          );
        }
        if (this.mode === 'playing') {
          slick.tickAccum += dt;
          const doTick = slick.tickAccum >= 0.45;
          if (doTick) slick.tickAccum -= 0.45;
          const slickRadius = slick.radius + 3.5;
          const slickRadiusSq = slickRadius * slickRadius;
          for (const enemy of this.enemies) {
            if (!enemy.alive) continue;
            const sDx = enemy.x - slick.x;
            const sDz = enemy.z - slick.z;
            if (sDx * sDx + sDz * sDz <= slickRadiusSq) {
              const dps = 9 * this.playerStats.burnDamageMult * dt;
              enemy.hp -= dps;
              if (doTick) {
                const ey = this.sampleOceanY(enemy.x, enemy.z);
                this.spawnFloatingText(
                  enemy.x,
                  ey + 4.4,
                  enemy.z,
                  `-${Math.max(1, Math.round(9 * this.playerStats.burnDamageMult * 0.45))}`,
                  '#FF8A3D',
                  0.95,
                );
              }
              if (enemy.hp <= 0) {
                const ey = this.sampleOceanY(enemy.x, enemy.z);
                this.handleEnemyDefeated(enemy, ey, false);
              }
            }
          }
        }
        if (slick.igniteTimer <= 0) {
          swapPopAt(this.oilSlicks, i);
          continue;
        }
      }
      if (slick.life <= 0) {
        swapPopAt(this.oilSlicks, i);
      }
    }

    for (let i = this.lightningArcs.length - 1; i >= 0; i -= 1) {
      this.lightningArcs[i].life -= dt;
      if (this.lightningArcs[i].life <= 0) {
        swapPopAt(this.lightningArcs, i);
      }
    }

    if (this.escortConvoy && this.escortConvoy.alive) {
      const targetX = Math.max(-94, Math.min(94, this.ship.x - Math.sin(this.ship.heading) * 18));
      const targetZ = Math.max(-94, Math.min(94, this.ship.z + Math.cos(this.ship.heading) * 18));
      const dx = targetX - this.escortConvoy.x;
      const dz = targetZ - this.escortConvoy.z;
      const distC = Math.hypot(dx, dz);
      if (distC > 6.5) {
        const desiredHeading = normalizeAngle(Math.atan2(dx, -dz));
        const diff = normalizeAngle(desiredHeading - this.escortConvoy.heading);
        this.escortConvoy.heading = normalizeAngle(
          this.escortConvoy.heading + Math.max(-1.4 * dt, Math.min(1.4 * dt, diff)),
        );
        this.escortConvoy.x += Math.sin(this.escortConvoy.heading) * this.escortConvoy.speed * dt;
        this.escortConvoy.z -= Math.cos(this.escortConvoy.heading) * this.escortConvoy.speed * dt;
      }
      if (this.activeOfficers.includes('surgeon') && this.escortConvoy.hp < this.escortConvoy.maxHp) {
        this.escortConvoy.hp = Math.min(this.escortConvoy.maxHp, this.escortConvoy.hp + 1.2 * dt);
      }
      this.escortConvoy.hitFlash = Math.max(0, this.escortConvoy.hitFlash - dt * 4);
      this.escortConvoy.built.setHitFlash?.(this.escortConvoy.hitFlash);
      const cy = this.sampleHullBuoyancyY(this.escortConvoy.x, this.escortConvoy.z, this.escortConvoy.heading, 0.92);
      this.escortConvoy.built.root.position.set(this.escortConvoy.x, cy, this.escortConvoy.z);
      this.escortConvoy.built.root.rotation.set(0, -this.escortConvoy.heading, 0);
      this.escortConvoy.built.visualBody.rotation.set(
        Math.sin(this.elapsed * 2 + 1) * 0.04,
        0,
        Math.cos(this.elapsed * 1.6) * 0.04,
      );
      this.scratchEnemyCrewExtra.roll = Math.cos(this.elapsed * 1.6) * 0.04;
      this.scratchEnemyCrewExtra.moraleRatio = this.morale / 100;
      this.scratchEnemyCrewExtra.windAngleRelative = 0;
      this.escortConvoy.built.updateAnimation(
        this.elapsed + 3.1,
        1,
        distC > 6.5 ? this.escortConvoy.speed : 1.2,
        this.camera.position.distanceTo(this.escortConvoy.built.root.position),
        dt,
        this.scratchEnemyCrewExtra,
      );
    }

    for (const ec of this.extraEscortConvoys) {
      if (!ec.alive) continue;
      const targetX = Math.max(-94, Math.min(94, this.ship.x + Math.sin(this.ship.heading) * 16));
      const targetZ = Math.max(-94, Math.min(94, this.ship.z + Math.cos(this.ship.heading) * 16));
      const dx = targetX - ec.x;
      const dz = targetZ - ec.z;
      const distE = Math.hypot(dx, dz);
      if (distE > 6.5) {
        const desiredHeading = normalizeAngle(Math.atan2(dx, -dz));
        const diff = normalizeAngle(desiredHeading - ec.heading);
        ec.heading = normalizeAngle(ec.heading + Math.max(-1.4 * dt, Math.min(1.4 * dt, diff)));
        ec.x += Math.sin(ec.heading) * ec.speed * dt;
        ec.z -= Math.cos(ec.heading) * ec.speed * dt;
      }
      const cy = this.sampleHullBuoyancyY(ec.x, ec.z, ec.heading, 0.9);
      ec.built.root.position.set(ec.x, cy, ec.z);
      ec.built.root.rotation.set(0, -ec.heading, 0);
      this.scratchEnemyCrewExtra.roll = Math.cos(this.elapsed * 1.4) * 0.04;
      this.scratchEnemyCrewExtra.moraleRatio = this.morale / 100;
      this.scratchEnemyCrewExtra.windAngleRelative = 0;
      ec.built.updateAnimation(
        this.elapsed + 2.2,
        1,
        distE > 6.5 ? ec.speed : 1.2,
        this.camera.position.distanceTo(ec.built.root.position),
        dt,
        this.scratchEnemyCrewExtra,
      );
    }

    if (this.vexmoreAlly) {
      this.vexmoreAlly.orbitAngle += dt * 0.35;
      const tx = Math.max(-96, Math.min(96, this.ship.x + Math.cos(this.vexmoreAlly.orbitAngle) * 16));
      const tz = Math.max(-96, Math.min(96, this.ship.z + Math.sin(this.vexmoreAlly.orbitAngle) * 16));
      const dx = tx - this.vexmoreAlly.x;
      const dz = tz - this.vexmoreAlly.z;
      const desiredH = normalizeAngle(Math.atan2(dx, -dz));
      const diff = normalizeAngle(desiredH - this.vexmoreAlly.heading);
      this.vexmoreAlly.heading = normalizeAngle(this.vexmoreAlly.heading + Math.max(-1.8 * dt, Math.min(1.8 * dt, diff)));
      this.vexmoreAlly.x += Math.sin(this.vexmoreAlly.heading) * 6.8 * dt;
      this.vexmoreAlly.z -= Math.cos(this.vexmoreAlly.heading) * 6.8 * dt;
      const vy = this.sampleHullBuoyancyY(this.vexmoreAlly.x, this.vexmoreAlly.z, this.vexmoreAlly.heading, 1.0);
      this.vexmoreAlly.built.root.position.set(this.vexmoreAlly.x, vy, this.vexmoreAlly.z);
      this.vexmoreAlly.built.root.rotation.set(0, -this.vexmoreAlly.heading, 0);
      this.scratchEnemyCrewExtra.roll = Math.cos(this.elapsed * 1.6) * 0.04;
      this.scratchEnemyCrewExtra.moraleRatio = 1;
      this.scratchEnemyCrewExtra.windAngleRelative = 0;
      this.vexmoreAlly.built.updateAnimation(
        this.elapsed + 1.4,
        1,
        6.8,
        this.camera.position.distanceTo(this.vexmoreAlly.built.root.position),
        dt,
        this.scratchEnemyCrewExtra,
      );
      if (this.mode === 'playing') {
        this.vexmoreAlly.fireTimer -= dt;
        if (this.vexmoreAlly.fireTimer <= 0) {
          this.vexmoreAlly.fireTimer = 3.6;
          let nearest: EnemyShip | null = null;
          let bestD = 78;
          for (const e of this.enemies) {
            if (!e.alive) continue;
            const d = Math.hypot(e.x - this.vexmoreAlly.x, e.z - this.vexmoreAlly.z);
            if (d < bestD) {
              bestD = d;
              nearest = e;
            }
          }
          if (nearest) {
            const adx = nearest.x - this.vexmoreAlly.x;
            const adz = nearest.z - this.vexmoreAlly.z;
            const d = Math.max(0.1, Math.hypot(adx, adz));
            const slot = this.acquireProjectileSlot(this.vexmoreAlly.x, vy + 1.8, this.vexmoreAlly.z, 1.05, 0x7be0ff);
            if (slot !== null) {
              this.pushProjectile(
                slot,
                1.05,
                0x7be0ff,
                this.vexmoreAlly.x,
                vy + 1.8,
                this.vexmoreAlly.z,
                (adx / d) * 38,
                2.2,
                (adz / d) * 38,
                6.8,
                28,
                false,
                false,
                'cursed',
                2.6,
              );
              this.spawnRing(this.vexmoreAlly.x, vy + 1.8, this.vexmoreAlly.z, '#7BE0FF', 3.4, 0.3);
            }
          }
        }
      }
    }

    // Update player & enemy transforms after collision & whirlpool resolution
    this.playerBuilt.root.position.set(this.ship.x, this.ship.heave, this.ship.z);
    this.playerBuilt.root.rotation.set(0, -this.ship.heading, 0);

    let portInArc = false;
    let stbdInArc = false;
    const checkBroadside = this.mode === 'playing';
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      if (checkBroadside && !(portInArc && stbdInArc)) {
        const align = computeBroadsideAlignmentInto(
          this.ship.x,
          this.ship.z,
          this.ship.heading,
          enemy.x,
          enemy.z,
          48,
          0.44,
          this.scratchBroadsideAlign,
        );
        if (align.inPortArc) portInArc = true;
        if (align.inStbdArc) stbdInArc = true;
      }
      const ey =
        enemy.archetype === 'kraken'
          ? this.sampleOceanY(enemy.x, enemy.z)
          : this.sampleHullBuoyancyY(enemy.x, enemy.z, enemy.heading, enemy.scale);
      const sqForce = (1 - enemy.squashY) * 42 - enemy.squashVel * 8;
      enemy.squashVel += sqForce * dt;
      enemy.squashY = Math.max(0.75, Math.min(1.25, enemy.squashY + enemy.squashVel * dt));
      enemy.hitFlash = Math.max(0, enemy.hitFlash - dt * 4.2);
      enemy.built.setHitFlash?.(enemy.hitFlash);
      enemy.built.setTelegraphFlash?.(enemy.telegraphTimer);
      enemy.built.setHullDamageRatio?.(enemy.hp / Math.max(1, enemy.maxHp));

      enemy.built.root.position.set(enemy.x, ey, enemy.z);
      enemy.built.root.rotation.set(0, -enemy.heading, 0);
      enemy.built.visualBody.rotation.set(enemy.pitch, 0, enemy.roll);
      this.scratchEnemyCrewExtra.roll = enemy.roll;
      this.scratchEnemyCrewExtra.moraleRatio = enemy.bossEnraged ? 0.96 : 0.72;
      this.scratchEnemyCrewExtra.windAngleRelative = normalizeAngle(this.seaParams.windAngle - enemy.heading);
      enemy.built.updateAnimation(
        this.elapsed + enemy.id,
        enemy.squashY,
        enemy.currentSpeed,
        this.camera.position.distanceTo(enemy.built.root.position),
        dt,
        this.scratchEnemyCrewExtra,
      );
    }
    this.cachedPortInArc = portInArc;
    this.cachedStbdInArc = stbdInArc;

    // 6. Projectiles (InstancedMesh object pool) + white water trails + collisions (enemies, barrels, rockfalls, mines, player)
    let projMatrixDirty = false;
    for (let i = this.projectiles.length - 1; i >= 0; i -= 1) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.vy -= p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.trailX[p.trailHead] = p.x;
      p.trailY[p.trailHead] = p.y;
      p.trailZ[p.trailHead] = p.z;
      p.trailHead = (p.trailHead + 1) % 9;
      if (p.trailCount < 9) p.trailCount += 1;

      let remove = false;
      const waterY = this.sampleOceanY(p.x, p.z);
      // Glowing amber/violet embers behind wave-crest-boosted, incendiary, mortar or cursed cannonballs
      if (
        !p.fromEnemy &&
        (p.crestBoosted || p.ammo === 'incendiary' || p.ammo === 'mortar' || p.ammo === 'cursed') &&
        Math.random() < 0.72
      ) {
        const isCursed = p.ammo === 'cursed';
        const isFire = p.ammo === 'incendiary';
        this.emitFoam(
          p.x + (Math.random() - 0.5) * 0.18,
          p.y + (Math.random() - 0.5) * 0.18,
          p.z + (Math.random() - 0.5) * 0.18,
          (Math.random() - 0.5) * 1.4,
          0.4 + Math.random() * 0.8,
          (Math.random() - 0.5) * 1.4,
          0.3,
          1.05,
          0.35,
          0.9,
          isCursed ? 0.78 : 1.0,
          isCursed ? 0.46 : isFire ? 0.45 : 0.78,
          isCursed ? 1.0 : isFire ? 0.15 : 0.32,
          0,
          false,
        );
      }
      // White wake / spray ribbon behind cannonballs flying near or skimming the waves
      if (p.y < waterY + 3.4) {
        this.emitFoam(
          p.x + (Math.random() - 0.5) * 0.25,
          p.y < waterY + 1.2 ? waterY + 0.16 : p.y,
          p.z + (Math.random() - 0.5) * 0.25,
          (Math.random() - 0.5) * 0.8,
          p.y < waterY + 1.2 ? 1.1 : 0.2,
          (Math.random() - 0.5) * 0.8,
          0.42,
          0.95,
          2.35,
          0.72,
          0.92,
          0.97,
          1.0,
          0,
          p.y < waterY + 1.2,
        );
      }

      // Explosive barrel check
      if (p.y < 3.6) {
        for (const prop of this.floatingProps) {
          if (!prop.alive || prop.kind !== 'barrel') continue;
          const bdx = p.x - prop.x;
          const bdz = p.z - prop.z;
          if (bdx * bdx + bdz * bdz < 2.6 * 2.6) {
            this.detonateBarrel(prop);
            remove = true;
            break;
          }
        }
      }

      // Secret Quest 6: Thunder on the Chains (Chain Shot hits copper storm buoy during Squall or Wave Crest)
      if (
        !remove &&
        this.stormBuoyProp &&
        !this.stormBuoyProp.completed &&
        !this.triggeredSecrets.has('thunderChain') &&
        didChainShotStrikeStormBuoy(
          p.x,
          p.z,
          p.ammo,
          p.fromEnemy,
          p.crestBoosted,
          this.weather,
          this.stormBuoyProp,
        )
      ) {
        this.stormBuoyProp.completed = true;
        this.stormBuoyProp.built.group.visible = false;
        this.triggeredSecrets.add('thunderChain');
        const spec = SECRET_QUEST_SPECS.thunderChain;
        this.score += spec.rewardScore;
        this.runDoubloonsBonus += 45;
        this.ship.surgeCooldown = 0;

        this.lightningAlpha = this.reduceEffects ? 0 : 1.0;
        this.mastLightning.silhouetteTimer = LIGHTNING_SILHOUETTE_FLASH_SEC;
        this.spawn3DLightningBolt(this.stormBuoyProp.x, waterY + 2.2, this.stormBuoyProp.z);
        this.audio.playLightningImpactAndThunder(0.18);
        this.audio.playExplosion();
        this.audio.playBoarding();
        this.screenShake = Math.max(this.screenShake, 0.95);
        this.spawnBurst(this.stormBuoyProp.x, waterY + 2.4, this.stormBuoyProp.z, 0x9ce6ff, 26);
        this.spawnRing(this.stormBuoyProp.x, waterY + 0.9, this.stormBuoyProp.z, '#7BE0FF', 22, 0.7);
        this.spawnFloatingText(
          this.stormBuoyProp.x,
          waterY + 6.0,
          this.stormBuoyProp.z,
          this.t().secret6Title,
          '#9CE6FF',
          1.35,
        );

        for (const enemy of this.enemies) {
          if (!enemy.alive) continue;
          const dist = Math.hypot(enemy.x - this.stormBuoyProp.x, enemy.z - this.stormBuoyProp.z);
          if (dist < 54) {
            const dmg = 55;
            enemy.hp -= dmg;
            enemy.hitFlash = 1;
            enemy.squashY = 0.78;
            enemy.squashVel = 2.6;
            const ey = this.sampleOceanY(enemy.x, enemy.z);
            this.spawnFloatingText(enemy.x, ey + 5.2, enemy.z, `-${dmg}`, '#9CE6FF', 1.2);
            this.spawnRing(enemy.x, ey + 0.8, enemy.z, '#7BE0FF', 5.5, 0.42);
            if (enemy.hp <= 0) {
              this.handleEnemyDefeated(enemy, ey, false);
            }
          }
        }

        this.setCallout(this.t().secret6Reward, 3.8);
        this.emitWorldCoinFly(this.stormBuoyProp.x, waterY + 2.4, this.stormBuoyProp.z, 6);
        this.onSecretComplete?.('thunderChain');
        this.emitHud();
        remove = true;
      }

      // Storm Cliff Rockfalls / Glacial Calving (shots hitting headland cliffs during Squall, Storm Wake, Act 3 glacial seas, or heavy/crest shots)
      if (
        !remove &&
        !p.fromEnemy &&
        p.y < 14 &&
        (this.weather === 'squall' ||
          this.abilities.stormWakeTimer > 0 ||
          p.ammo === 'mortar' ||
          p.crestBoosted ||
          this.act === 3)
      ) {
        for (const obs of this.headlandObstacles) {
          const hdx = p.x - obs.x;
          const hdz = p.z - obs.z;
          const hr = obs.radius + 0.9;
          if (hdx * hdx + hdz * hdz < hr * hr) {
            this.triggerCliffRockfall(p.x, p.z, obs.x, obs.z);
            remove = true;
            break;
          }
        }
      }

      // Floating Sea Mines cleared by cannon fire
      if (!remove && !p.fromEnemy && p.y < waterY + 3.2) {
        for (const fm of this.floatingMines) {
          if (!fm.alive) continue;
          const fdx = p.x - fm.x;
          const fdz = p.z - fm.z;
          if (fdx * fdx + fdz * fdz < 2.8 * 2.8) {
            fm.alive = false;
            this.audio.playExplosion();
            this.spawnBurst(fm.x, waterY + 1.4, fm.z, 0xff6228, 16);
            this.spawnRing(fm.x, waterY + 0.5, fm.z, '#FF7D42', 11, 0.45);
            this.triggerFlashLight(fm.x, waterY + 2.2, fm.z, 0xff6a28, 6.2);
            this.score += 65;
            remove = true;
            break;
          }
        }
      }

      if (!remove && !p.fromEnemy) {
        for (const enemy of this.enemies) {
          if (!enemy.alive) continue;
          const isLargeTarget = enemy.isBoss || enemy.archetype === 'seafort' || enemy.archetype === 'kraken';
          if (p.y >= (enemy.isBoss || enemy.archetype === 'seafort' ? 8.6 : 6.5)) continue;
          const hitRadius = isLargeTarget ? 5.8 : 4.1;
          const edx = p.x - enemy.x;
          const edz = p.z - enemy.z;
          if (edx * edx + edz * edz < hitRadius * hitRadius) {
            this.shotsHit += 1;
            const eff = computeAmmoEffect(p.ammo);
            if ((p.ammo === 'incendiary' || eff.piercesShield) && !enemy.shieldBroken) {
              this.breakEnemyArmor(enemy, waterY);
            }
            const armored =
              ((enemy.archetype === 'wraith' || enemy.archetype === 'kraken') && !enemy.shieldBroken) ||
              (enemy.dlcKind === 'chilledThrone' && !enemy.shieldBroken);
            const auroraPierced =
              enemy.dlcKind === 'chilledThrone' && (p.ammo === 'chain' || p.ammo === 'cursed');
            const pierceRatio = Math.min(
              1,
              0.25 + this.playerStats.armorPierceBonus + this.merchantBuffs.armorPierceBonus,
            );
            const rendMult = enemy.armorRendTimer > 0 ? 1.22 : 1.0;
            const baseActual =
              armored && !eff.piercesShield && !auroraPierced
                ? Math.max(2, Math.round(p.damage * pierceRatio))
                : p.damage;
            let dlcVulnMult = 1;
            if (enemy.dlcKind === 'leviathanShoals' && this.tideState?.lowTideOpen) {
              dlcVulnMult *= 1.35;
            }
            if (this.activeSeaId === 'dlc1' && p.ammo === 'incendiary') {
              dlcVulnMult *= 1.45;
            }
            if (
              enemy.dlcKind === 'maelstromHeart' &&
              this.abilities.stormWakeTimer <= 0 &&
              p.ammo !== 'cursed'
            ) {
              dlcVulnMult *= 0.65;
            }
            const rakeMult = computeRakingShotMultiplier(p.vx, p.vz, enemy.heading);
            const actualDmg = Math.round(baseActual * rendMult * rakeMult * dlcVulnMult);

            enemy.hp -= actualDmg;
            enemy.hitFlash = 1;
            if (eff.burnDuration > 0) {
              enemy.burnTimer = Math.max(
                enemy.burnTimer,
                eff.burnDuration + this.playerStats.burnDurationBonus,
              );
              enemy.burnDps = Math.max(enemy.burnDps, 6.5 * this.playerStats.burnDamageMult);
            } else {
              enemy.burnTimer = Math.max(enemy.burnTimer, 5.5);
            }
            if (eff.armorRendDuration > 0 && enemy.hp > 0) {
              enemy.armorRendTimer = Math.max(enemy.armorRendTimer, eff.armorRendDuration);
            }
            if (
              eff.pullForce > 0 &&
              enemy.hp > 0 &&
              !enemy.isBoss &&
              enemy.archetype !== 'seafort' &&
              enemy.archetype !== 'kraken'
            ) {
              const pdx = this.ship.x - enemy.x;
              const pdz = this.ship.z - enemy.z;
              const pd = Math.max(1, Math.hypot(pdx, pdz));
              const pull = Math.min(Math.max(0, pd - 5), eff.pullForce * 0.45);
              if (pull > 0) {
                enemy.x += (pdx / pd) * pull;
                enemy.z += (pdz / pd) * pull;
              }
            }
            enemy.squashY = 0.8;
            enemy.squashVel = 2.4;
            this.score += p.crestBoosted ? 35 : 20;
            this.audio.playHit();
            if (rakeMult > 1.1) {
              this.audio.playRakingCrit();
              this.spawnFloatingText(
                enemy.x,
                waterY + 6.8,
                enemy.z,
                `${this.et().combatRake} ×${rakeMult.toFixed(1)}`,
                '#FFE082',
                1.22,
              );
              if (this.elapsed - this.lastOfficerBarkSec >= 11) {
                this.lastOfficerBarkSec = this.elapsed;
                this.setCallout(this.et().barkRakingCrit, 3.0, 'gunner');
              }
            }
            if (p.ammo === 'incendiary' || p.ammo === 'mortar') {
              this.igniteOilSlicks(p.x, p.z, 5.5);
            }
            this.screenShake = Math.max(this.screenShake, p.crestBoosted ? 0.65 : 0.36);
            if (p.crestBoosted || rakeMult > 1.1) {
              this.hitstopTimer = triggerTactileHitstop(this.hitstopTimer, 0.056, this.reduceEffects);
            }
            this.spawnBurst(
              p.x,
              p.y,
              p.z,
              p.ammo === 'cursed' ? 0xc77dff : p.ammo === 'incendiary' ? 0xff5e28 : 0xff9e44,
              8,
            );
            this.spawnSplinters(p.x, p.y + 0.4, p.z, p.crestBoosted ? 12 : 8);
            this.spawnRing(
              p.x,
              p.y,
              p.z,
              p.ammo === 'cursed' ? '#C77DFF' : p.crestBoosted ? '#FFB84D' : '#FF6B3D',
              4.2,
              0.35,
            );
            this.spawnFloatingText(
              enemy.x,
              waterY + 4.8,
              enemy.z,
              armored && !eff.piercesShield
                ? `-${actualDmg} (ARMR)`
                : `-${actualDmg}${p.crestBoosted ? '!' : ''}`,
              p.ammo === 'cursed'
                ? '#D6A3FF'
                : armored && !eff.piercesShield
                  ? '#7BE0FF'
                  : p.crestBoosted
                    ? '#FFB84D'
                    : '#FFE0A3',
              p.crestBoosted ? 1.25 : 1.0,
            );

            // Ammo tactical specialization effects
            if (eff.sailSlowDuration > 0 && enemy.hp > 0) {
              const wasTorn = enemy.sailDebuffTimer > 0;
              enemy.sailDebuffTimer = Math.max(enemy.sailDebuffTimer, eff.sailSlowDuration);
              enemy.built.setSailDamaged(true);
              if (!wasTorn) {
                this.spawnFloatingText(
                  enemy.x,
                  waterY + 6.4,
                  enemy.z,
                  this.t().combatTornSails,
                  '#7BE0FF',
                  1.05,
                );
              }
            }
            if (eff.crewSlowDuration > 0 && enemy.hp > 0) {
              const wasStunned = enemy.crewDebuffTimer > 0;
              enemy.crewDebuffTimer = Math.max(enemy.crewDebuffTimer, eff.crewSlowDuration);
              if (!wasStunned) {
                this.spawnFloatingText(
                  enemy.x,
                  waterY + 6.4,
                  enemy.z,
                  this.t().combatCrewHit,
                  '#FFB84D',
                  1.05,
                );
              }
            }

            if (p.ammo === 'mortar' && eff.splashRadius > 0) {
              this.detonatePlayerMortar(p.x, waterY, p.z, p.damage, eff.splashRadius, enemy.id);
            }

            if (
              (p.ammo === 'chain' || p.ammo === 'harpoonBolt') &&
              (this.weather === 'squall' || stormWakeActive || relicMods.squallChainLightningDmg > 0)
            ) {
              let chainTarget: EnemyShip | null = null;
              let chainBest = 26;
              for (const other of this.enemies) {
                if (!other.alive || other.id === enemy.id) continue;
                const d = Math.hypot(other.x - enemy.x, other.z - enemy.z);
                if (d < chainBest) {
                  chainBest = d;
                  chainTarget = other;
                }
              }
              if (chainTarget) {
                const arcDmg = Math.round(
                  (relicMods.squallChainLightningDmg || 22) * this.playerStats.damageMult,
                );
                chainTarget.hp -= arcDmg;
                chainTarget.hitFlash = 1;
                const cy = this.sampleOceanY(chainTarget.x, chainTarget.z);
                this.lightningArcs.push({
                  ax: enemy.x,
                  ay: waterY + 2.6,
                  az: enemy.z,
                  bx: chainTarget.x,
                  by: cy + 2.6,
                  bz: chainTarget.z,
                  life: 0.28,
                });
                this.audio.playLightningZap();
                this.spawnFloatingText(
                  chainTarget.x,
                  cy + 5.2,
                  chainTarget.z,
                  `${this.et().combatArcZap} -${arcDmg}`,
                  '#7BE0FF',
                  1.12,
                );
                if (chainTarget.hp <= 0) {
                  this.handleEnemyDefeated(chainTarget, cy, false);
                }
              }
            }

            if (enemy.hp <= 0) {
              this.handleEnemyDefeated(enemy, waterY, false);
            }
            remove = true;
            break;
          }
        }
      } else if (!remove && this.mode === 'playing') {
        if (this.escortConvoy && this.escortConvoy.alive && p.y < 5.5) {
          const cdx = p.x - this.escortConvoy.x;
          const cdz = p.z - this.escortConvoy.z;
          if (cdx * cdx + cdz * cdz < 3.6 * 3.6) {
            this.escortConvoy.hp = Math.max(0, this.escortConvoy.hp - p.damage);
            this.escortConvoy.hitFlash = 1;
            this.audio.playHit();
            this.spawnBurst(p.x, p.y, p.z, 0xff9e44, 8);
            this.spawnFloatingText(
              this.escortConvoy.x,
              p.y + 3.4,
              this.escortConvoy.z,
              `-${p.damage}`,
              '#FF9C7A',
              1.05,
            );
            if (this.escortConvoy.hp <= 0) {
              this.escortConvoy.alive = false;
              this.removeAndDispose(this.escortConvoy.built.root);
              this.escortConvoy = null;
              this.setCallout(this.et().calloutConvoyLost, 3.6);
            }
            remove = true;
          }
        }
        // Wave Surge leaps cleanly over low enemy shots!
        const pdx = p.x - this.ship.x;
        const pdz = p.z - this.ship.z;
        if (!remove && this.ship.surgeY < 1.35 && p.y < 5.5 && pdx * pdx + pdz * pdz < 3.6 * 3.6) {
          const playerHitDmg = Math.round(p.damage * (1 + mutMods.armorPenalty));
          this.hullHp = Math.max(0, this.hullHp - playerHitDmg);
          if (playerHitDmg >= 12) {
            this.morale = Math.max(15, this.morale - 3);
            this.recomputePlayerStats();
          }
          this.ship.squashY = 0.82;
          this.ship.squashVel = 2.2;
          this.audio.playHit();
          this.screenShake = Math.max(this.screenShake, 0.65);
          this.spawnBurst(p.x, p.y, p.z, 0xff4936, 10);
          this.spawnRing(p.x, p.y, p.z, '#FF4936', 4.4, 0.35);
          this.spawnFloatingText(
            this.ship.x,
            this.ship.heave + 4.8,
            this.ship.z,
            `-${playerHitDmg}`,
            '#FF5A4E',
            1.15,
          );
          if (p.appliesFrost) {
            this.frostFreezeSec = 3.0;
            this.spawnBurst(this.ship.x, this.ship.heave + 2.0, this.ship.z, 0x7be0ff, 14);
            this.spawnFloatingText(
              this.ship.x,
              this.ship.heave + 6.0,
              this.ship.z,
              getRetentionTranslations(this.language).hudFrostFrozen,
              '#7BE0FF',
              1.18,
            );
          }
          if (this.hullHp <= 0) {
            this.triggerPlayerDefeat();
          }
          remove = true;
        }
      }

      if (!remove && p.y <= waterY) {
        if (!p.fromEnemy && p.ammo === 'mortar') {
          this.detonatePlayerMortar(p.x, waterY, p.z, p.damage, 9.5, -1);
        } else {
          this.audio.playSplash();
          this.spawnBurst(p.x, waterY + 0.3, p.z, 0x8dc2eb, 5);
          this.spawnRing(p.x, waterY + 0.15, p.z, '#8DC2EB', 2.8, 0.32);
        }
        for (let s = 0; s < 5; s += 1) {
          this.emitFoam(
            p.x + (Math.random() - 0.5) * 0.6,
            waterY + 0.25,
            p.z + (Math.random() - 0.5) * 0.6,
            (Math.random() - 0.5) * 4.5,
            3.2 + Math.random() * 2.8,
            (Math.random() - 0.5) * 4.5,
            0.55 + Math.random() * 0.25,
            1.25,
            2.8,
            0.85,
            0.92,
            0.97,
            1.0,
            11.5,
            false,
          );
        }
        remove = true;
      }

      if (remove || p.life <= 0) {
        this.releaseProjectileSlot(p.slot);
        projMatrixDirty = true;
        swapPopAt(this.projectiles, i);
        if (this.freeProjectileObjs.length < this.maxInstProjectiles) {
          this.freeProjectileObjs.push(p);
        }
      } else {
        this.tmpDummy.position.set(p.x, p.y, p.z);
        this.tmpDir.set(p.vx, p.vy, p.vz);
        const velSq = this.tmpDir.lengthSq();
        if (velSq > 0.001) {
          this.tmpDir.multiplyScalar(1 / Math.sqrt(velSq));
          this.tmpQuat.setFromUnitVectors(this.tmpForward, this.tmpDir);
          this.tmpDummy.quaternion.copy(this.tmpQuat);
        } else {
          this.tmpDummy.quaternion.identity();
        }
        if (p.ammo === 'mortar') {
          this.tmpDummy.scale.setScalar(p.scale * 1.15);
        } else {
          this.tmpDummy.scale.set(p.scale * 0.86, p.scale * 0.86, p.scale * 1.92);
        }
        this.tmpDummy.updateMatrix();
        this.instProjMesh.setMatrixAt(p.slot, this.tmpDummy.matrix);
        if (p.slot < this.projDirtyMin) this.projDirtyMin = p.slot;
        if (p.slot > this.projDirtyMax) this.projDirtyMax = p.slot;
        projMatrixDirty = true;
      }
    }
    if (projMatrixDirty || this.projDirtyMax >= this.projDirtyMin) {
      this.flushInstancedMatrixRange(this.instProjMesh, this.projDirtyMin, this.projDirtyMax);
      this.projDirtyMin = this.maxInstProjectiles;
      this.projDirtyMax = -1;
    }
    if (this.projColorDirty && this.instProjMesh.instanceColor) {
      this.instProjMesh.instanceColor.clearUpdateRanges();
      if (this.projColorMax >= this.projColorMin) {
        this.instProjMesh.instanceColor.addUpdateRange(
          this.projColorMin * 3,
          (this.projColorMax - this.projColorMin + 1) * 3,
        );
      }
      this.instProjMesh.instanceColor.needsUpdate = true;
      this.projColorMin = this.maxInstProjectiles;
      this.projColorMax = -1;
      this.projColorDirty = false;
    }

    // 7. Instanced 3D Burst/Splinter Particles, GPU Foam Points & 2D VFX lifetimes
    this.stepInstancedParticles(dt);

    this.stepFoamParticles(dt);

    for (let i = this.floatingTexts.length - 1; i >= 0; i -= 1) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y += 2.6 * dt;
      if (ft.life <= 0) {
        if (this.freeFloatingTextPool.length < 96) this.freeFloatingTextPool.push(ft);
        swapPopAt(this.floatingTexts, i);
      }
    }

    for (let i = this.flashRings.length - 1; i >= 0; i -= 1) {
      const r = this.flashRings[i];
      r.life -= dt;
      if (r.life <= 0) {
        if (this.freeFlashRingPool.length < 48) this.freeFlashRingPool.push(r);
        swapPopAt(this.flashRings, i);
      }
    }

    // In-place compaction preserves chronological ribbon order without repeated splice shifts
    let wakeWrite = 0;
    for (let i = 0; i < this.wakeNodes.length; i += 1) {
      const w = this.wakeNodes[i];
      w.life -= dt;
      if (w.life <= 0) {
        if (this.freeWakeNodePool.length < 96) this.freeWakeNodePool.push(w);
      } else {
        if (wakeWrite !== i) {
          this.wakeNodes[wakeWrite] = w;
        }
        wakeWrite += 1;
      }
    }
    this.wakeNodes.length = wakeWrite;

    for (let i = this.smokePuffs.length - 1; i >= 0; i -= 1) {
      const sp = this.smokePuffs[i];
      sp.life -= dt;
      sp.mesh.position.x += sp.vx * dt;
      sp.mesh.position.y += sp.vy * dt;
      sp.mesh.position.z += sp.vz * dt;
      sp.mesh.rotation.y += sp.rotY * dt;
      sp.mesh.rotation.x += sp.rotX * dt;
      const ratio = Math.max(0, sp.life / sp.maxLife);
      const grow = sp.baseScale * (1 + (1 - ratio) * 1.45);
      sp.mesh.scale.setScalar(grow);
      sp.mat.opacity = ratio * 0.52;
      if (sp.life <= 0) {
        this.releaseSmokePuff(sp);
        swapPopAt(this.smokePuffs, i);
      }
    }

    if (this.grappleVfx) {
      this.grappleVfx.life -= dt;
      if (this.grappleVfx.life <= 0) this.grappleVfx = null;
    }

    if (this.harpoonTetherRig) {
      if (this.grappleVfx) {
        const ay = this.sampleOceanY(this.grappleVfx.ax, this.grappleVfx.az) + 2.35;
        const by = this.sampleOceanY(this.grappleVfx.bx, this.grappleVfx.bz) + 2.25;
        updateHarpoonTetherRig(
          this.harpoonTetherRig,
          true,
          this.grappleVfx.ax,
          ay,
          this.grappleVfx.az,
          this.grappleVfx.bx,
          by,
          this.grappleVfx.bz,
          this.elapsed,
          true,
          this.tmpUp,
          this.tmpP0,
          this.tmpP1,
          this.tmpDir,
        );
      } else if (this.abilities.harpoonActiveTimer > 0 && this.abilities.harpoonTargetId !== null) {
        const chestTarget =
          this.abilities.harpoonTargetId === HARPOON_CHEST_TARGET_ID &&
          this.reefChestProp &&
          !this.reefChestProp.completed
            ? this.reefChestProp
            : null;
        const enemyTarget = !chestTarget ? this.findAliveEnemyById(this.abilities.harpoonTargetId) : null;
        const anchorTarget = chestTarget ?? enemyTarget;
        if (anchorTarget) {
          const bowX = this.ship.x + Math.sin(this.ship.heading) * 4.4;
          const bowZ = this.ship.z - Math.cos(this.ship.heading) * 4.4;
          const ey = this.sampleOceanY(anchorTarget.x, anchorTarget.z);
          updateHarpoonTetherRig(
            this.harpoonTetherRig,
            true,
            bowX,
            this.ship.heave + 1.35,
            bowZ,
            anchorTarget.x,
            ey + 1.55,
            anchorTarget.z,
            this.elapsed,
            false,
            this.tmpUp,
            this.tmpP0,
            this.tmpP1,
            this.tmpDir,
          );
        } else {
          this.harpoonTetherRig.group.visible = false;
        }
      } else {
        this.harpoonTetherRig.group.visible = false;
      }
    }

    // 8. Speed Spray Sensor Pool + Storm Front Rain/Wall + Smooth SHIP_VIEW_CAMERA Framing
    this.speedSpray.update(
      dt,
      this.ship.x,
      this.ship.z,
      this.ship.heading,
      this.ship.speed,
      this.ship.heave - this.ship.surgeY,
      preset.speedSprayCount,
      this.effectivePixelRatio,
    );

    const topSpeedApprox =
      this.seaParams.windSpeed *
      1.08 *
      this.playerStats.speedMult *
      (this.abilities.stormWakeTimer > 0 ? 1.45 : 1);
    const targetFov = computeTargetShipFov(
      this.ship.speed,
      topSpeedApprox,
      this.ship.surgeY,
      this.abilities.stormWakeTimer > 0,
      this.cameraRecoil.fovKick,
    );
    if (Math.abs(this.camera.fov - targetFov) > 0.04) {
      this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 4.2);
      this.camera.updateProjectionMatrix();
    }

    if (this.reduceEffects) this.screenShake = 0;
    const camYaw = this.ship.heading + this.camYawOffset;
    const horizDist = Math.cos(this.camPitch) * this.camDistance;
    const crouchFactor = this.abyssalEyeStep.cameraCrouchFactor;
    const camY = (Math.sin(this.camPitch) * this.camDistance + SHIP_VIEW_CAMERA.height) * crouchFactor;
    const shake = computeCameraShakeSampleInto(
      this.screenShake,
      this.realElapsed,
      this.reduceEffects,
      this.scratchCameraShake,
    );

    this.camera.position.set(
      this.ship.x - Math.sin(camYaw) * horizDist + shake.posX + this.cameraRecoil.offsetX,
      camY + this.ship.heave * 0.28 + shake.posY,
      this.ship.z + Math.cos(camYaw) * horizDist + shake.posZ + this.cameraRecoil.offsetZ,
    );
    this.camera.lookAt(
      this.ship.x +
        dirX * SHIP_VIEW_CAMERA.lookAheadDist +
        this.cameraRecoil.offsetX * 0.35,
      this.ship.heave * 0.4 + SHIP_VIEW_CAMERA.lookAheadY - (1 - crouchFactor) * 4.2,
      this.ship.z +
        dirZ * SHIP_VIEW_CAMERA.lookAheadDist +
        this.cameraRecoil.offsetZ * 0.35,
    );
    if (this.screenShake > 0.001 && !this.reduceEffects) {
      this.camera.rotateX(shake.rotPitch);
      this.camera.rotateY(shake.rotYaw);
      this.camera.rotateZ(shake.rotRoll);
    }

    this.stormFrontVisual.update(
      dt,
      this.stormFrontState,
      frontSample,
      this.camera.position.x,
      this.camera.position.y,
      this.camera.position.z,
      preset.stormFrontEnabled,
      preset.stormFrontRainEnabled,
      this.reduceEffects,
    );

    this.parallaxEnv.update(this.elapsed, this.camera.position.x, this.camera.position.z);
    let activeWreck: WreckageSite | undefined;
    for (let wi = 0; wi < this.wreckageSites.length; wi += 1) {
      if (this.wreckageSites[wi].active) {
        activeWreck = this.wreckageSites[wi];
        break;
      }
    }
    const gullTarget = selectLivingWorldFocus({
      ship: this.ship,
      castaway: this.castawaySwimmer ? this.castawaySwimmer.built.group.position : null,
      flotsamPool: this.flotsamPool,
      treasureSpot: this.treasureSpot,
      activeWreck,
      lighthouseCenter: this.lighthouseCenter,
    });
    this.seagullFlock?.update(this.elapsed, gullTarget.x, gullTarget.z);
    this.dolphinPod?.update(
      this.elapsed,
      this.ship.x,
      this.ship.z,
      this.ship.heading,
      this.ship.speed,
      this.boundSampleOceanY,
      !this.reduceEffects && this.graphicsQuality !== 'low',
    );

    this.hudEmitTimer += realDt;
    if (this.hudEmitTimer >= 0.08) {
      this.hudEmitTimer = 0;
      this.updateMusicCondition();
      if (this.mode === 'playing') {
        this.emitHud();
      }
    }
  }

  private stepInstancedParticles(dt: number): void {
    let burstMin = this.maxInstBurst;
    let burstMax = -1;
    for (let i = 0; i < this.maxInstBurst; i += 1) {
      const pt = this.instBurstPool[i];
      if (!pt.active) continue;
      if (i < burstMin) burstMin = i;
      if (i > burstMax) burstMax = i;
      pt.life -= dt;
      if (pt.life <= 0) {
        pt.active = false;
        this.tmpDummy.position.set(0, -999, 0);
        this.tmpDummy.scale.setScalar(0);
        this.tmpDummy.updateMatrix();
        this.instBurstMesh.setMatrixAt(i, this.tmpDummy.matrix);
        continue;
      }
      pt.vy -= 14 * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.z += pt.vz * dt;
      this.tmpDummy.position.set(pt.x, pt.y, pt.z);
      this.tmpDummy.rotation.set(0, 0, 0);
      this.tmpDummy.scale.setScalar(Math.max(0.05, pt.life / pt.maxLife));
      this.tmpDummy.updateMatrix();
      this.instBurstMesh.setMatrixAt(i, this.tmpDummy.matrix);
    }
    if (burstMax >= burstMin) {
      this.flushInstancedMatrixRange(this.instBurstMesh, burstMin, burstMax);
    }

    let splinterMin = this.maxInstSplinter;
    let splinterMax = -1;
    for (let i = 0; i < this.maxInstSplinter; i += 1) {
      const pt = this.instSplinterPool[i];
      if (!pt.active) continue;
      if (i < splinterMin) splinterMin = i;
      if (i > splinterMax) splinterMax = i;
      pt.life -= dt;
      if (pt.life <= 0) {
        pt.active = false;
        this.tmpDummy.position.set(0, -999, 0);
        this.tmpDummy.scale.setScalar(0);
        this.tmpDummy.updateMatrix();
        this.instSplinterMesh.setMatrixAt(i, this.tmpDummy.matrix);
        continue;
      }
      pt.vy -= 16 * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.z += pt.vz * dt;
      if (pt.y <= 0.05) {
        // Splinters hitting waves skim & damp rather than falling linearly underwater
        pt.y = 0.05;
        pt.vx *= Math.max(0, 1 - dt * 5);
        pt.vz *= Math.max(0, 1 - dt * 5);
        pt.vy = 0;
        pt.rvx *= 0.85;
        pt.rvy *= 0.85;
        pt.rvz *= 0.85;
      }
      pt.rx += pt.rvx * dt;
      pt.ry += pt.rvy * dt;
      pt.rz += pt.rvz * dt;
      this.tmpDummy.position.set(pt.x, pt.y, pt.z);
      this.tmpDummy.rotation.set(pt.rx, pt.ry, pt.rz);
      const lifeRatio = Math.max(0.05, pt.life / pt.maxLife);
      this.tmpDummy.scale.set(lifeRatio, lifeRatio, lifeRatio * 1.2);
      this.tmpDummy.updateMatrix();
      this.instSplinterMesh.setMatrixAt(i, this.tmpDummy.matrix);
    }
    if (splinterMax >= splinterMin) {
      this.flushInstancedMatrixRange(this.instSplinterMesh, splinterMin, splinterMax);
    }

    const hadActiveFlotsam = this.flotsamNeedsClear;
    const anyFlotsamActive = stepFlotsamPool(this.flotsamPool, dt);
    if (anyFlotsamActive || hadActiveFlotsam) {
      let flotsamMin = this.maxInstFlotsam;
      let flotsamMax = -1;
      for (let i = 0; i < this.maxInstFlotsam; i += 1) {
        const item = this.flotsamPool.items[i];
        if (!item.active) {
          if (this.flotsamSlotVisible[i]) {
            this.flotsamSlotVisible[i] = 0;
            this.tmpDummy.position.set(0, -999, 0);
            this.tmpDummy.scale.setScalar(0);
            this.tmpDummy.updateMatrix();
            this.instFlotsamMesh.setMatrixAt(i, this.tmpDummy.matrix);
            if (i < flotsamMin) flotsamMin = i;
            if (i > flotsamMax) flotsamMax = i;
          }
          continue;
        }
        this.flotsamSlotVisible[i] = 1;
        if (i < flotsamMin) flotsamMin = i;
        if (i > flotsamMax) flotsamMax = i;
        const wy = this.sampleOceanY(item.x, item.z);
        const fadeScale = item.life < 2.5 ? Math.max(0.05, item.life / 2.5) : 1;
        this.tmpDummy.position.set(item.x, wy + 0.04, item.z);
        this.tmpDummy.rotation.set(
          Math.sin(this.elapsed * 2.1 + i) * 0.14,
          item.yaw,
          Math.cos(this.elapsed * 1.7 + i) * 0.16,
        );
        const s = item.scale * fadeScale;
        if (item.variant === 1) {
          this.tmpDummy.scale.set(s * 0.72, s * 1.65, s * 1.55); // floating crate silhouette
        } else if (item.variant === 2) {
          this.tmpDummy.scale.set(s * 1.35, s * 0.85, s * 0.85); // broken spar timber
        } else {
          this.tmpDummy.scale.set(s, s, s);
        }
        this.tmpDummy.updateMatrix();
        this.instFlotsamMesh.setMatrixAt(i, this.tmpDummy.matrix);
      }
      if (flotsamMax >= flotsamMin) {
        this.flushInstancedMatrixRange(this.instFlotsamMesh, flotsamMin, flotsamMax);
      }
      this.flotsamNeedsClear = anyFlotsamActive;
    }
  }

  private stepFoamParticles(dt: number): void {
    if (!this.foamHasGpuData) return;

    const pos = this.foamPosAttr.array as Float32Array;
    const size = this.foamSizeAttr.array as Float32Array;
    const alpha = this.foamAlphaAttr.array as Float32Array;

    const limit = Math.max(1, Math.min(this.maxFoamParticles, this.activeFoamLimit));
    const waterDrag = 1 - Math.min(1, dt * 1.4);
    let anyActive = false;
    let foamDirtyMin = limit;
    let foamDirtyMax = -1;
    for (let i = 0; i < limit; i += 1) {
      const p = this.foamPool[i];
      const i3 = i * 3;
      if (!p.active) {
        if (alpha[i] !== 0) {
          alpha[i] = 0;
          pos[i3 + 1] = -999;
          if (i < foamDirtyMin) foamDirtyMin = i;
          if (i > foamDirtyMax) foamDirtyMax = i;
        }
        continue;
      }
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        alpha[i] = 0;
        pos[i3 + 1] = -999;
        if (i < foamDirtyMin) foamDirtyMin = i;
        if (i > foamDirtyMax) foamDirtyMax = i;
        continue;
      }

      anyActive = true;
      p.vy -= p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.onWater) {
        p.vx *= waterDrag;
        p.vz *= waterDrag;
        p.y = this.sampleOceanY(p.x, p.z) + 0.14;
      }

      const t = 1 - p.life / p.maxLife;
      pos[i3] = p.x;
      pos[i3 + 1] = p.y;
      pos[i3 + 2] = p.z;
      size[i] = p.startSize + (p.endSize - p.startSize) * t;
      alpha[i] = p.baseAlpha * (1 - t) * (1 - t * 0.35);
      if (i < foamDirtyMin) foamDirtyMin = i;
      if (i > foamDirtyMax) foamDirtyMax = i;
    }

    this.foamHasGpuData = anyActive;
    if (foamDirtyMax >= foamDirtyMin) {
      const endIdx = foamDirtyMax + 1;
      this.flushFoamBufferAttr(this.foamPosAttr, endIdx, 3, foamDirtyMin);
      if (this.foamColorDirty) {
        this.flushFoamBufferAttr(this.foamColAttr, endIdx, 3, foamDirtyMin);
        this.foamColorDirty = false;
      }
      this.flushFoamBufferAttr(this.foamSizeAttr, endIdx, 1, foamDirtyMin);
      this.flushFoamBufferAttr(this.foamAlphaAttr, endIdx, 1, foamDirtyMin);
    } else if (this.foamColorDirty) {
      this.flushFoamBufferAttr(this.foamColAttr, limit, 3);
      this.foamColorDirty = false;
    }
  }

  private stepSecretQuests(dt: number): void {
    if (this.lighthouseRelic && !this.lighthouseRelic.collected) {
      const ry = this.sampleOceanY(this.lighthouseRelic.x, this.lighthouseRelic.z);
      this.lighthouseRelic.built.group.position.set(
        this.lighthouseRelic.x,
        ry,
        this.lighthouseRelic.z,
      );
      this.lighthouseRelic.built.update(this.elapsed);
    }

    const beamRotY = this.headlands[0]?.beaconGroup.rotation.y ?? 0;
    const beamOnBell =
      this.beamBellProp && !this.beamBellProp.completed
        ? isBeamIlluminatingPoint(this.lighthouseCenter, this.beamBellProp, beamRotY)
        : false;

    if (this.beamBellProp && !this.beamBellProp.completed) {
      const by = this.sampleOceanY(this.beamBellProp.x, this.beamBellProp.z);
      this.beamBellProp.built.group.position.set(this.beamBellProp.x, by, this.beamBellProp.z);
      this.beamBellProp.built.setHighlight?.(beamOnBell);
      this.beamBellProp.built.update(this.elapsed);
    }

    if (this.fogHulkProp && !this.fogHulkProp.completed) {
      const hy = this.sampleOceanY(this.fogHulkProp.x, this.fogHulkProp.z);
      this.fogHulkProp.built.group.position.set(this.fogHulkProp.x, hy, this.fogHulkProp.z);
      this.fogHulkProp.built.update(this.elapsed);
    }

    if (this.stormBuoyProp && !this.stormBuoyProp.completed) {
      const sy = this.sampleOceanY(this.stormBuoyProp.x, this.stormBuoyProp.z);
      const crestScoreNow = this.cachedCrestScore;
      const energized =
        this.weather === 'squall' ||
        crestScoreNow >= Math.max(0.32, this.seaParams.crestThreshold + this.playerStats.crestThresholdOffset);
      this.stormBuoyProp.built.group.position.set(this.stormBuoyProp.x, sy, this.stormBuoyProp.z);
      this.stormBuoyProp.built.setHighlight?.(energized);
      this.stormBuoyProp.built.update(this.elapsed);
    }

    if (this.reefChestProp && !this.reefChestProp.completed) {
      const cy = this.sampleOceanY(this.reefChestProp.x, this.reefChestProp.z);
      this.reefChestProp.built.group.position.set(this.reefChestProp.x, cy - 0.15, this.reefChestProp.z);
      this.reefChestProp.built.setHighlight?.(
        this.abilities.harpoonActiveTimer > 0 && this.abilities.harpoonTargetId === HARPOON_CHEST_TARGET_ID,
      );
      this.reefChestProp.built.update(this.elapsed);
    }

    if (this.castawaySwimmer) {
      const orbitA = this.elapsed * 0.48;
      const sx = this.castawaySwimmer.anchorX + Math.cos(orbitA) * 4.2;
      const sz = this.castawaySwimmer.anchorZ + Math.sin(orbitA) * 4.2;
      const sy = this.sampleOceanY(sx, sz);
      this.castawaySwimmer.built.group.position.set(sx, sy - 0.12, sz);
      this.castawaySwimmer.built.group.rotation.y = -orbitA + Math.PI;
      const hailing = isCastawayHailing(this.ship.x, this.ship.z, sx, sz, 36);
      this.castawaySwimmer.built.update(
        this.elapsed,
        this.camera.position.distanceTo(this.castawaySwimmer.built.group.position),
        hailing,
        dt,
      );
    }

    for (const sb of this.shadowStraitBuoys) {
      if (!sb.built.group.visible) continue;
      const by = this.sampleOceanY(sb.x, sb.z);
      sb.built.group.position.set(sb.x, by, sb.z);
      sb.built.setHighlight?.(this.litShadowStraitIndices.has(sb.index));
      sb.built.update(this.elapsed);
    }

    if (this.stormRiftProp && !this.stormRiftProp.completed) {
      const ry = this.sampleOceanY(this.stormRiftProp.x, this.stormRiftProp.z);
      this.stormRiftProp.built.group.position.set(this.stormRiftProp.x, ry, this.stormRiftProp.z);
      this.stormRiftProp.built.setHighlight?.(this.abilities.stormWakeTimer > 0 || this.weather === 'squall');
      this.stormRiftProp.built.update(this.elapsed);
    }

    if (this.mode !== 'playing') {
      this.broadsideFiredThisTick = false;
      return;
    }

    // 1. Secret Quest 1: The Lighthouse Watch (Hidden Relic Buoy behind lighthouse cliff)
    if (
      this.lighthouseRelic &&
      !this.lighthouseRelic.collected &&
      !this.triggeredSecrets.has('lighthouse') &&
      isNearLighthouseRelic(this.ship.x, this.ship.z, this.lighthouseRelic)
    ) {
      this.lighthouseRelic.collected = true;
      this.lighthouseRelic.built.group.visible = false;
      this.triggeredSecrets.add('lighthouse');

      const spec = SECRET_QUEST_SPECS.lighthouse;
      const healAmt = Math.round(this.hullMaxHp * 0.35);
      this.hullHp = Math.min(this.hullMaxHp, this.hullHp + healAmt);
      this.portCooldown = 0;
      this.stbdCooldown = 0;
      this.score += spec.rewardScore;
      this.runDoubloonsBonus += 20;

      const ry = this.sampleOceanY(this.lighthouseRelic.x, this.lighthouseRelic.z);
      this.audio.playBoarding();
      this.screenShake = Math.max(this.screenShake, 0.55);
      this.spawnBurst(this.lighthouseRelic.x, ry + 1.8, this.lighthouseRelic.z, 0xffe082, 18);
      this.spawnRing(this.lighthouseRelic.x, ry + 0.6, this.lighthouseRelic.z, '#FFD27D', 9.0, 0.55);
      this.spawnFloatingText(
        this.ship.x,
        this.ship.heave + 5.2,
        this.ship.z,
        `${this.t().secret1Title} (+${healAmt})`,
        '#FFE082',
        1.25,
      );
      this.setCallout(this.t().secret1Reward, 3.6);
      this.emitWorldCoinFly(this.lighthouseRelic.x, ry + 1.8, this.lighthouseRelic.z, 5);
      this.onSecretComplete?.('lighthouse');
      this.emitHud();
    }

    // 2. Secret Quest 2: Eye of the Maelstrom (Wave Surge leap directly over any whirlpool center)
    if (!this.triggeredSecrets.has('maelstrom')) {
      const surgeCenter = isSurgeOverMaelstrom(
        this.ship.x,
        this.ship.z,
        this.ship.surgeY,
        this.whirlpools,
      );
      if (surgeCenter) {
        this.triggeredSecrets.add('maelstrom');
        const spec = SECRET_QUEST_SPECS.maelstrom;
        this.score += spec.rewardScore;
        this.runDoubloonsBonus += 25;
        this.portCooldown = 0;
        this.stbdCooldown = 0;

        const wy = this.sampleOceanY(surgeCenter.x, surgeCenter.z);
        this.audio.playBoarding();
        this.screenShake = Math.max(this.screenShake, 0.85);
        this.spawnBurst(surgeCenter.x, wy + 2.2, surgeCenter.z, 0x7be0ff, 22);
        this.spawnRing(surgeCenter.x, wy + 0.8, surgeCenter.z, '#7BE0FF', 16, 0.65);
        this.spawnFloatingText(
          this.ship.x,
          this.ship.heave + 5.5,
          this.ship.z,
          this.t().secret2Title,
          '#8CE2FF',
          1.3,
        );

        for (const enemy of this.enemies) {
          if (!enemy.alive) continue;
          const d = Math.hypot(enemy.x - surgeCenter.x, enemy.z - surgeCenter.z);
          if (d < 34) {
            const dmg = 45;
            enemy.hp -= dmg;
            enemy.hitFlash = 1;
            enemy.squashY = 0.78;
            enemy.squashVel = 2.5;
            const ey = this.sampleOceanY(enemy.x, enemy.z);
            this.spawnFloatingText(enemy.x, ey + 4.8, enemy.z, `-${dmg}`, '#7BE0FF', 1.18);
            if (enemy.hp <= 0) {
              this.handleEnemyDefeated(enemy, ey, false);
            }
          }
        }

        this.setCallout(this.t().secret2Reward, 3.6);
        this.emitWorldCoinFly(surgeCenter.x, wy + 2.2, surgeCenter.z, 5);
        this.onSecretComplete?.('maelstrom');
        this.emitHud();
      }
    }

    // 3. Secret Quest 3: Lanterns of the Silent Shoals (Sail near all non-lighthouse headland braziers)
    if (!this.triggeredSecrets.has('shoals') && this.shoalSpots.length > 0) {
      const visit = checkShoalBrazierVisit(
        this.ship.x,
        this.ship.z,
        this.shoalSpots,
        this.litShoalIndices,
      );
      if (visit.newlyLitIndices.length > 0) {
        for (const idx of visit.newlyLitIndices) {
          this.litShoalIndices.add(idx);
          const spot = findByNumericIndex(this.shoalSpots, idx);
          if (spot) {
            this.headlands[spot.headlandIdx]?.setBrazierLit(true);
            const sy = this.sampleOceanY(spot.x, spot.z);
            this.audio.playPickup();
            this.spawnBurst(spot.x, sy + 9.2, spot.z, 0xffcb68, 14);
            this.spawnRing(spot.x, sy + 9.2, spot.z, '#FFD27D', 7.5, 0.5);
            this.spawnFloatingText(
              spot.x,
              sy + 11.4,
              spot.z,
              `${this.litShoalIndices.size}/${this.shoalSpots.length}`,
              '#FFE082',
              1.25,
            );
          }
        }

        if (visit.allLit) {
          this.triggeredSecrets.add('shoals');
          const spec = SECRET_QUEST_SPECS.shoals;
          this.score += spec.rewardScore;
          this.runDoubloonsBonus += 30;
          this.ship = { ...this.ship, surgeCooldown: 0 };

          // Spawn two smugglers' golden crates near the vessel
          const fwdX = Math.sin(this.ship.heading);
          const fwdZ = -Math.cos(this.ship.heading);
          this.spawnProp('gold', this.ship.x + fwdX * 11 - fwdZ * 4, this.ship.z + fwdZ * 11 + fwdX * 4);
          this.spawnProp('gold', this.ship.x + fwdX * 11 + fwdZ * 4, this.ship.z + fwdZ * 11 - fwdX * 4);

          this.audio.playBoarding();
          this.screenShake = Math.max(this.screenShake, 0.65);
          this.setCallout(this.t().secret3Reward, 3.8);
          this.emitWorldCoinFly(this.ship.x, this.ship.heave + 2.4, this.ship.z, 6);
          this.onSecretComplete?.('shoals');
        } else {
          this.setCallout(
            `${this.t().calloutSecretProgress} (${this.litShoalIndices.size}/${this.shoalSpots.length})`,
            2.6,
          );
        }
        this.emitHud();
      }
    }

    // 4. Secret Quest 4: The Lighthouse Sweep (Fire broadside near the sunken bell inside lighthouse beam)
    if (
      this.beamBellProp &&
      !this.beamBellProp.completed &&
      !this.triggeredSecrets.has('beamBell') &&
      isBeamSweepingBell(
        this.lighthouseCenter,
        this.beamBellProp,
        beamRotY,
        this.ship.x,
        this.ship.z,
        this.broadsideFiredThisTick,
      )
    ) {
      this.beamBellProp.completed = true;
      this.beamBellProp.built.group.visible = false;
      this.triggeredSecrets.add('beamBell');
      const spec = SECRET_QUEST_SPECS.beamBell;
      this.score += spec.rewardScore;
      this.runDoubloonsBonus += 35;

      const by = this.sampleOceanY(this.beamBellProp.x, this.beamBellProp.z);
      this.audio.playBoarding();
      this.screenShake = Math.max(this.screenShake, 0.72);
      this.spawnBurst(this.beamBellProp.x, by + 2.2, this.beamBellProp.z, 0xffe082, 22);
      this.spawnRing(this.beamBellProp.x, by + 0.8, this.beamBellProp.z, '#FFE082', 18, 0.65);
      this.spawnFloatingText(
        this.ship.x,
        this.ship.heave + 5.5,
        this.ship.z,
        this.t().secret4Title,
        '#FFE082',
        1.3,
      );

      for (const enemy of this.enemies) {
        if (!enemy.alive) continue;
        const bDx = enemy.x - this.beamBellProp.x;
        const bDz = enemy.z - this.beamBellProp.z;
        if (bDx * bDx + bDz * bDz < 48 * 48) {
          const dmg = 28;
          enemy.hp -= dmg;
          enemy.hitFlash = 1;
          enemy.sailDebuffTimer = Math.max(enemy.sailDebuffTimer, 5.0);
          enemy.crewDebuffTimer = Math.max(enemy.crewDebuffTimer, 5.0);
          enemy.built.setSailDamaged(true);
          const ey = this.sampleOceanY(enemy.x, enemy.z);
          this.spawnFloatingText(enemy.x, ey + 4.8, enemy.z, `-${dmg}`, '#6CE8D6', 1.15);
          if (enemy.hp <= 0) {
            this.handleEnemyDefeated(enemy, ey, false);
          }
        }
      }

      this.setCallout(this.t().secret4Reward, 3.8);
      this.emitWorldCoinFly(this.beamBellProp.x, by + 2.2, this.beamBellProp.z, 6);
      this.onSecretComplete?.('beamBell');
      this.emitHud();
    }

    // 5. Secret Quest 5: Sunken Hulk at Fog Edge (Drop sails to 0% beside the sunken wreck)
    if (
      this.fogHulkProp &&
      !this.fogHulkProp.completed &&
      !this.triggeredSecrets.has('fogHulk')
    ) {
      const holdRes = stepFogHulkHold(
        this.fogHulkHoldSec,
        dt,
        this.ship.x,
        this.ship.z,
        this.ship.sailLevel,
        this.fogHulkProp,
      );
      this.fogHulkHoldSec = holdRes.holdSec;

      if (holdRes.inZoneMoving && !this.fogHulkPrompted) {
        this.fogHulkPrompted = true;
        this.setCallout(`${this.t().secret5Title} · ${this.t().calloutFogHulkAnchor}`, 2.8);
      } else if (!holdRes.inZoneMoving && !holdRes.inZoneAnchored) {
        this.fogHulkPrompted = false;
      }

      if (holdRes.triggered) {
        this.fogHulkProp.completed = true;
        this.fogHulkProp.built.group.visible = false;
        this.triggeredSecrets.add('fogHulk');

        const spec = SECRET_QUEST_SPECS.fogHulk;
        this.score += spec.rewardScore;
        this.runDoubloonsBonus += 40;
        this.hullHp = this.hullMaxHp;

        const fwdX = Math.sin(this.ship.heading);
        const fwdZ = -Math.cos(this.ship.heading);
        this.spawnProp('gold', this.ship.x + fwdX * 10, this.ship.z + fwdZ * 10);

        const hy = this.sampleOceanY(this.fogHulkProp.x, this.fogHulkProp.z);
        this.audio.playBoarding();
        this.screenShake = Math.max(this.screenShake, 0.55);
        this.spawnBurst(this.fogHulkProp.x, hy + 2.5, this.fogHulkProp.z, 0x54f2a8, 22);
        this.spawnRing(this.fogHulkProp.x, hy + 0.8, this.fogHulkProp.z, '#54F2A8', 12, 0.6);
        this.spawnFloatingText(
          this.ship.x,
          this.ship.heave + 5.4,
          this.ship.z,
          `${this.t().secret5Title} (100%)`,
          '#54F2A8',
          1.28,
        );
        this.setCallout(this.t().secret5Reward, 3.8);
        this.emitWorldCoinFly(this.fogHulkProp.x, hy + 2.5, this.fogHulkProp.z, 6);
        this.onSecretComplete?.('fogHulk');
        this.emitHud();
      }
    }

    // 8. Secret Quest 8: Passage of Shadows (Thread all 3 channel buoys under one Phantom Smoke veil)
    if (!this.triggeredSecrets.has('shadowStrait') && this.shadowStraitBuoys.length > 0) {
      const passRes = stepShadowStraitPass(
        this.shadowStraitBuoys,
        this.litShadowStraitIndices,
        this.ship.x,
        this.ship.z,
        this.abilities.smokeTimer > 0,
      );
      if (passRes.reset) {
        this.litShadowStraitIndices.clear();
        for (const sb of this.shadowStraitBuoys) sb.built.setHighlight?.(false);
        this.setCallout(this.t().calloutShadowReset, 2.5);
        this.emitHud();
      } else if (passRes.newlyLitIndices.length > 0) {
        for (const idx of passRes.newlyLitIndices) {
          this.litShadowStraitIndices.add(idx);
          const sb = findByNumericIndex(this.shadowStraitBuoys, idx);
          if (sb) {
            sb.built.setHighlight?.(true);
            const by = this.sampleOceanY(sb.x, sb.z);
            this.audio.playPickup();
            this.spawnBurst(sb.x, by + 2.4, sb.z, 0x5ce8d8, 14);
            this.spawnRing(sb.x, by + 0.6, sb.z, '#5CE8D8', 8.0, 0.5);
            this.spawnFloatingText(
              sb.x,
              by + 4.8,
              sb.z,
              `${this.litShadowStraitIndices.size}/${this.shadowStraitBuoys.length}`,
              '#5CE8D8',
              1.25,
            );
          }
        }
        if (passRes.allLit) {
          this.triggeredSecrets.add('shadowStrait');
          for (const sb of this.shadowStraitBuoys) sb.built.group.visible = false;
          const spec = SECRET_QUEST_SPECS.shadowStrait;
          this.score += spec.rewardScore;
          this.runDoubloonsBonus += 40;
          this.abilities = gainStormRage(
            { ...this.abilities, harpoonCooldown: 0, smokeCooldown: 0 },
            35,
          );
          this.audio.playBoarding();
          this.screenShake = Math.max(this.screenShake, 0.6);
          this.spawnFloatingText(
            this.ship.x,
            this.ship.heave + 5.4,
            this.ship.z,
            this.t().secret8Title,
            '#5CE8D8',
            1.3,
          );
          this.setCallout(this.t().secret8Reward, 3.8);
          this.emitWorldCoinFly(this.ship.x, this.ship.heave + 2.4, this.ship.z, 6);
          this.onSecretComplete?.('shadowStrait');
        } else {
          this.setCallout(
            `${this.t().calloutShadowProgress} (${this.litShadowStraitIndices.size}/${this.shadowStraitBuoys.length})`,
            2.4,
          );
        }
        this.emitHud();
      }
    }

    // 9. Secret Quest 9: Eye of the Tempest (Cut through Storm Rift with Storm Wake Overdrive active)
    if (
      this.stormRiftProp &&
      !this.stormRiftProp.completed &&
      !this.triggeredSecrets.has('stormEye') &&
      didStormWakeShatterRift(
        this.ship.x,
        this.ship.z,
        this.abilities.stormWakeTimer > 0,
        this.broadsideFiredThisTick,
        this.stormRiftProp,
      )
    ) {
      this.stormRiftProp.completed = true;
      this.stormRiftProp.built.group.visible = false;
      this.triggeredSecrets.add('stormEye');

      const spec = SECRET_QUEST_SPECS.stormEye;
      this.score += spec.rewardScore;
      this.runDoubloonsBonus += 50;
      this.hullHp = Math.min(this.hullMaxHp, this.hullHp + 35);

      const ry = this.sampleOceanY(this.stormRiftProp.x, this.stormRiftProp.z);
      this.lightningAlpha = 1.0;
      this.audio.playThunder();
      this.audio.playBoarding();
      this.screenShake = Math.max(this.screenShake, 0.95);
      this.spawnBurst(this.stormRiftProp.x, ry + 3.0, this.stormRiftProp.z, 0xffe082, 26);
      this.spawnRing(this.stormRiftProp.x, ry + 0.8, this.stormRiftProp.z, '#7BE0FF', 22, 0.72);
      this.spawnRing(this.stormRiftProp.x, ry + 1.0, this.stormRiftProp.z, '#FFE082', 16, 0.62);
      this.spawnFloatingText(
        this.ship.x,
        this.ship.heave + 5.6,
        this.ship.z,
        `${this.t().secret9Title} (+35 HP)`,
        '#FFE082',
        1.35,
      );

      for (const enemy of this.enemies) {
        if (!enemy.alive) continue;
        const rDx = enemy.x - this.stormRiftProp.x;
        const rDz = enemy.z - this.stormRiftProp.z;
        if (rDx * rDx + rDz * rDz < 52 * 52) {
          const dmg = 38;
          enemy.hp -= dmg;
          enemy.hitFlash = 1;
          enemy.sailDebuffTimer = Math.max(enemy.sailDebuffTimer, 4.5);
          enemy.squashY = 0.76;
          enemy.squashVel = 2.6;
          const ey = this.sampleOceanY(enemy.x, enemy.z);
          this.spawnFloatingText(enemy.x, ey + 5.0, enemy.z, `-${dmg}`, '#FFE082', 1.2);
          if (enemy.hp <= 0) {
            this.handleEnemyDefeated(enemy, ey, false);
          }
        }
      }

      this.setCallout(this.t().secret9Reward, 4.0);
      this.emitWorldCoinFly(this.stormRiftProp.x, ry + 3.0, this.stormRiftProp.z, 7);
      this.onSecretComplete?.('stormEye');
      this.emitHud();
    }

    // 10. Retroactive DLC-Tool Secrets (base acts with DLC tools owned)
    for (const rn of this.retroSecretNodes) {
      if (rn.collected) continue;
      const ry = this.sampleOceanY(rn.x, rn.z);
      rn.built.group.position.set(rn.x, ry, rn.z);
      rn.built.update(this.elapsed);
      const rDx = rn.x - this.ship.x;
      const rDz = rn.z - this.ship.z;
      if (rDx * rDx + rDz * rDz <= 13.5 * 13.5) {
        rn.collected = true;
        rn.built.group.visible = false;
        const spec = RETRO_SECRET_SPECS[rn.id];
        this.runDoubloonsBonus += spec.rewardDoubloons;
        this.score += 360;
        this.audio.playBoarding();
        this.spawnBurst(rn.x, ry + 2.2, rn.z, 0xffe082, 18);
        this.spawnRing(rn.x, ry + 0.7, rn.z, '#FFE082', 11, 0.55);
        const rt = getRetentionTranslations(this.language);
        const label = rt[`retro_${rn.id}` as keyof typeof rt] ?? rn.id;
        this.spawnFloatingText(this.ship.x, this.ship.heave + 5.2, this.ship.z, label, '#FFE082', 1.25);
        this.setCallout(`${label} (+${spec.rewardDoubloons}g / +${spec.rewardGlory})`, 3.6);
        this.onRetroSecretComplete?.(rn.id);
        this.emitHud();
      }
    }

    // 11. DLC Sea Secrets (3 per DLC sea)
    for (const dn of this.dlcSecretNodes) {
      if (dn.collected) continue;
      const dy = this.sampleOceanY(dn.x, dn.z);
      dn.built.group.position.set(dn.x, dy, dn.z);
      dn.built.update(this.elapsed);
      const dDx = dn.x - this.ship.x;
      const dDz = dn.z - this.ship.z;
      if (dDx * dDx + dDz * dDz <= 13.0 * 13.0) {
        dn.collected = true;
        dn.built.group.visible = false;
        const spec = DLC_SECRET_SPECS[dn.id];
        this.runDoubloonsBonus += spec.rewardDoubloons;
        this.score += 380;
        this.audio.playBoarding();
        this.spawnBurst(dn.x, dy + 2.2, dn.z, 0x5ce8d8, 18);
        this.spawnRing(dn.x, dy + 0.7, dn.z, '#5CE8D8', 11, 0.55);
        const rt = getRetentionTranslations(this.language);
        const label = rt[`dlcSecret_${dn.id}` as keyof typeof rt] ?? dn.id;
        this.spawnFloatingText(this.ship.x, this.ship.heave + 5.2, this.ship.z, label, '#5CE8D8', 1.25);
        this.setCallout(`${label} (+${spec.rewardDoubloons}g / +${spec.rewardGlory})`, 3.6);
        this.onDlcSecretComplete?.(dn.id);
        this.emitHud();
      }
    }

    // 12. Procedural Contract Field Objectives (rescue, quietBraziers, stealthPass, timedBreakthrough)
    for (const cn of this.contractPropNodes) {
      if (cn.collected) continue;
      const cy = this.sampleOceanY(cn.x, cn.z);
      cn.built.group.position.set(cn.x, cy, cn.z);
      cn.built.update(this.elapsed);
      const cDx = cn.x - this.ship.x;
      const cDz = cn.z - this.ship.z;
      if (cDx * cDx + cDz * cDz <= 12.0 * 12.0) {
        if (this.activeGeneratedContract?.objective === 'stealthPass' && this.contractStealthBroken) {
          continue;
        }
        cn.collected = true;
        cn.built.group.visible = false;
        this.contractProgress += 1;
        this.runDoubloonsBonus += 25;
        this.audio.playPickup();
        this.spawnBurst(cn.x, cy + 1.8, cn.z, 0x54f2a8, 14);
        this.spawnRing(cn.x, cy + 0.6, cn.z, '#54F2A8', 8.0, 0.45);
        this.emitHud();
      }
    }

    this.broadsideFiredThisTick = false;
  }

  private getStormIntensity(): number {
    const base =
      this.wave >= 2
        ? Math.min(1, Math.max(0.75, (this.seaParams.waveHeight - 0.75) / 1.4))
        : Math.min(1, Math.max(0, (this.seaParams.waveHeight - 1.35) / 0.85));
    return Math.min(1, base + WEATHER_SPECS[this.weather].stormBoost);
  }

  private detonateBarrel(prop: FloatingProp): void {
    if (!prop.alive) return;
    prop.alive = false;
    this.removeAndDispose(prop.built.group);

    const relicMods = this.cachedRelicMods;
    this.spawnOilSlick(prop.x, prop.z, 9.2 * relicMods.aoeRadiusMult, true);
    const waterY = this.sampleOceanY(prop.x, prop.z);
    this.audio.playExplosion();
    this.screenShake = Math.max(this.screenShake, 1.05);
    this.hitstopTimer = triggerTactileHitstop(this.hitstopTimer, 0.072, this.reduceEffects);
    this.spawnBurst(prop.x, waterY + 2, prop.z, 0xff5a2c, 22);
    this.spawnRing(prop.x, waterY + 0.8, prop.z, '#FF6B3D', 13, 0.55);
    this.spawnFloatingText(prop.x, waterY + 5.4, prop.z, this.t().combatBoom, '#FF8A42', 1.3);
    this.setCallout(this.t().calloutBarrelBoom, 2.8);
    this.advanceBountyProgress('kegOrMine', 1);

    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      const d = Math.hypot(enemy.x - prop.x, enemy.z - prop.z);
      const dmg = computeExplosionFalloff(d, 18 * relicMods.aoeRadiusMult, 52);
      if (dmg > 0) {
        enemy.hp -= dmg;
        enemy.hitFlash = 1;
        enemy.squashY = 0.78;
        enemy.squashVel = 2.6;
        this.score += 35;
        this.spawnFloatingText(enemy.x, waterY + 4.8, enemy.z, `-${dmg}`, '#FFB84D', 1.2);
        if (enemy.hp <= 0) {
          this.handleEnemyDefeated(enemy, waterY, false);
        }
      }
    }

    if (this.mode === 'playing' && !relicMods.barrelImmunity) {
      const dp = Math.hypot(this.ship.x - prop.x, this.ship.z - prop.z);
      const pdmg = computeExplosionFalloff(dp, 15, 26);
      if (pdmg > 0) {
        this.hullHp = Math.max(0, this.hullHp - pdmg);
        this.ship = { ...this.ship, squashY: 0.8, squashVel: 2.3 };
        this.spawnFloatingText(this.ship.x, this.ship.heave + 4.8, this.ship.z, `-${pdmg}`, '#FF5A4E', 1.15);
        if (this.hullHp <= 0) {
          this.triggerPlayerDefeat();
        }
      }
    }
  }

  private handleEnemyDefeated(enemy: EnemyShip, waterY: number, viaBoarding: boolean): void {
    if (!enemy.alive) return;
    enemy.alive = false;
    this.removeAndDispose(enemy.built.root);
    this.sunkCount += 1;
    if (BESTIARY_IDS.includes(enemy.archetype as BestiaryId)) {
      const bKey = enemy.archetype as BestiaryId;
      this.bestiaryKillsInRun = {
        ...this.bestiaryKillsInRun,
        [bKey]: (this.bestiaryKillsInRun[bKey] ?? 0) + 1,
      };
    }
    if (enemy.dlcKind && DLC_BESTIARY_IDS.includes(enemy.dlcKind)) {
      this.dlcBestiaryKillsInRun[enemy.dlcKind] = (this.dlcBestiaryKillsInRun[enemy.dlcKind] ?? 0) + 1;
    }
    if (enemy.ngPlusAffix === 'resonant') {
      this.spawnFloatingMineHazard(
        Math.max(-112, Math.min(112, enemy.x - 5)),
        Math.max(-112, Math.min(112, enemy.z + 4)),
      );
      this.spawnFloatingMineHazard(
        Math.max(-112, Math.min(112, enemy.x + 5)),
        Math.max(-112, Math.min(112, enemy.z - 4)),
      );
    }
    if (this.activeGeneratedContract) {
      const genMods = computeGeneratedContractMods(this.activeGeneratedContract);
      if (genMods.enemyDoubloonMult > 1) {
        this.runDoubloonsBonus += Math.round(16 * genMods.enemyDoubloonMult);
      }
      const obj = this.activeGeneratedContract.objective;
      if (obj === 'tonnage') {
        this.contractProgress += 1;
      } else if (obj === 'eliteHunt' && enemy.isContractTarget) {
        this.contractProgress += 1;
      } else if (obj === 'seafortClear' && enemy.archetype === 'seafort') {
        this.contractProgress += 1;
      } else if (obj === 'flagshipShadow' && enemy.isShadowFlagship) {
        this.contractProgress += 1;
      }
    }
    if (enemy.archetype === 'kraken' || enemy.archetype === 'wraith') {
      this.monstersSunk += 1;
    }
    if (enemy.archetype === 'kraken') {
      this.onLogUnlock?.('logKrakenSlain');
    }
    this.spawnOilSlick(enemy.x, enemy.z, enemy.isBoss ? 11 : 7.5, false);
    const relicMods = this.cachedRelicMods;
    if (relicMods.healPerKill > 0 && this.hullHp > 0) {
      this.hullHp = Math.min(this.hullMaxHp, this.hullHp + relicMods.healPerKill);
    }
    this.morale = Math.min(100, this.morale + 8);
    this.recomputePlayerStats();
    if (enemy.isBoss) {
      this.runBossesDefeated += 1;
      this.audio.startBossSilenceWindow(20);
      if (this.act === 1) this.onLogUnlock?.('logCrimsonFang');
      else if (this.act === 2) this.onLogUnlock?.('logAshenPyre');
      else if (this.act === 3) this.onLogUnlock?.('logBlackSovereign');
    }
    this.score += enemy.isBoss || enemy.archetype === 'kraken' ? 500 : enemy.archetype === 'seafort' ? 400 : 250;
    const nextStreak = stepComboStreak(this.comboStreak, this.comboTimer, 0, true);
    this.comboStreak = nextStreak.streak;
    this.comboTimer = nextStreak.timer;
    this.runBestCombo = Math.max(this.runBestCombo, this.comboStreak);
    if (this.comboStreak >= 2) {
      this.score += (this.comboStreak - 1) * 50;
    }
    const rageGainMult =
      this.cachedContractMods.rageGainMult *
      relicMods.rageGainMult *
      this.cachedMutatorMods.rageGainMult;
    this.abilities = gainStormRage(
      this.abilities,
      Math.round((viaBoarding ? 35 : 28) * rageGainMult),
    );
    if (this.abilities.harpoonTargetId === enemy.id) {
      this.abilities = { ...this.abilities, harpoonTargetId: null, harpoonActiveTimer: 0 };
    }
    this.screenShake = Math.max(this.screenShake, enemy.isBoss ? 1.25 : 0.95);
    this.hitstopTimer = triggerTactileHitstop(
      this.hitstopTimer,
      enemy.isBoss ? 0.095 : 0.064,
      this.reduceEffects,
    );
    const recoilDx = this.ship.x - enemy.x;
    const recoilDz = this.ship.z - enemy.z;
    const recoilDist = Math.max(1, Math.hypot(recoilDx, recoilDz));
    triggerCameraImpulse(
      this.cameraRecoil,
      (recoilDx / recoilDist) * (enemy.isBoss ? 0.75 : 0.48),
      (recoilDz / recoilDist) * (enemy.isBoss ? 0.75 : 0.48),
      enemy.isBoss ? 2.4 : 1.35,
      this.reduceEffects,
    );
    spawnFlotsamDebris(
      this.flotsamPool,
      enemy.x,
      enemy.z,
      enemy.isBoss ? 5 : 3,
      (this.flotsamSeedSeq += 1),
    );
    this.flotsamNeedsClear = true;
    this.emitWorldCoinFly(enemy.x, waterY + 2.4, enemy.z, viaBoarding ? 7 : enemy.isBoss ? 8 : 5);
    this.spawnBurst(enemy.x, waterY + 2, enemy.z, 0xff5a2c, enemy.isBoss ? 28 : 20);
    this.spawnRing(enemy.x, waterY + 0.6, enemy.z, '#FFB84D', enemy.isBoss ? 13 : 9.5, 0.65);
    this.triggerFlashLight(enemy.x, waterY + 2.8, enemy.z, 0xff7a28, enemy.isBoss ? 7.8 : 5.8);

    if (enemy.isBountyCaptain || enemy.isBoss) {
      this.advanceBountyProgress('huntCaptain', 1);
    }
    if (enemy.isBountyBeacon) {
      this.advanceBountyProgress('destroyBeacon', 1);
    }

    if (enemy.archetype === 'fireship' && !viaBoarding) {
      this.detonateFireship(enemy);
    }

    const barkedCombo = this.comboStreak >= 2 ? this.tryOfficerBark('combo') : false;
    if (!viaBoarding) {
      this.spawnFloatingText(
        enemy.x,
        waterY + 6.5,
        enemy.z,
        this.t().combatSunk,
        '#FFD27D',
        enemy.isBoss ? 1.55 : 1.38,
      );
      if (!barkedCombo) {
        this.setCallout(this.t().calloutSunk, 3.0);
      }
    }

    // Drop glowing supply / powder / gold crate + Message-in-a-Bottle treasure clue
    const lootTable: Array<'repair' | 'powder' | 'gold'> = ['repair', 'powder', 'gold'];
    const lootKind = lootTable[this.sunkCount % lootTable.length];
    this.spawnProp(lootKind, enemy.x, enemy.z);
    if (!this.treasureSpot && (enemy.isBoss || enemy.isBountyCaptain || this.sunkCount % 4 === 1)) {
      this.spawnProp('bottle', enemy.x + 4, enemy.z - 3);
    }

    if (this.mode !== 'playing') return;
    if (!this.hasAliveEnemy()) {
      if (this.escortConvoy && this.escortConvoy.alive) {
        const reward = Math.round(90 * this.playerStats.doubloonGainMult);
        this.runDoubloonsBonus += reward;
        this.score += 450;
        if (this.activeGeneratedContract && (this.activeGeneratedContract.objective === 'escort' || this.activeGeneratedContract.objective === 'convoy')) {
          this.contractProgress += 1;
        }
        const bonusRelic = pickRandomUnownedRelic(this.activeRelics, Math.random());
        if (bonusRelic) {
          this.activeRelics = [...this.activeRelics, bonusRelic];
          this.recomputePlayerStats();
        }
        this.onLogUnlock?.('logConvoyEscorted');
        this.emitWorldCoinFly(this.escortConvoy.x, 3, this.escortConvoy.z, 8);
        this.removeAndDispose(this.escortConvoy.built.root);
        this.escortConvoy = null;
        this.setCallout(this.et().barkConvoySafe, 3.8, 'bosun');
      }

      if (this.playMode === 'endless') {
        if ((this.wave + 1) % 3 === 0) {
          this.mutatorChoices = pickEndlessMutators(this.activeMutators, Math.random());
          this.pendingNextWaveMode = 'endlessNext';
          this.activeEncounterModal = 'mutator';
          this.keys.clear();
          this.touchSteer = 0;
          this.emitHud();
        } else if ((this.wave + 1) % 2 === 1) {
          this.routeChoices = pickRouteChoices(Math.random());
          this.pendingNextWaveMode = 'endlessNext';
          this.activeEncounterModal = 'route';
          this.keys.clear();
          this.touchSteer = 0;
          this.emitHud();
        } else {
          this.spawnEndlessNextWave();
        }
      } else if (this.wave === 1) {
        this.routeChoices = pickRouteChoices(Math.random());
        this.pendingNextWaveMode = 'campaignWave2';
        this.activeEncounterModal = 'route';
        this.keys.clear();
        this.touchSteer = 0;
        this.emitHud();
      } else {
        this.score += 800;
        this.setCallout(this.t().calloutVictory, 4.0);
        if (this.activeSeaId.startsWith('dlc')) {
          this.onDlcSeaComplete?.({
            seaId: this.activeSeaId as DlcSeaId,
            score: this.score,
            sunkCount: this.sunkCount,
            dlcBestiaryKills: { ...this.dlcBestiaryKillsInRun },
          });
        } else {
          const finishedContract = this.activeGeneratedContract;
          if (finishedContract) {
            this.onGeneratedContractEnd?.({
              contract: finishedContract,
              outcome: 'victory',
              bonusDoubloons: this.runDoubloonsBonus,
            });
            this.activeGeneratedContract = null;
          }
          this.onActComplete?.({
            act: this.act,
            score: this.score,
            sunkCount: this.sunkCount,
            boardedCount: this.boardedCount,
            bonusGoldCollected: this.runDoubloonsBonus,
            bossesDefeatedInRun: this.runBossesDefeated,
            bestComboInRun: this.runBestCombo,
            milesSailed: Number(this.milesSailed.toFixed(1)),
            shotsFired: this.shotsFired,
            shotsHit: this.shotsHit,
            morale: Math.round(this.morale),
            bestiaryKillsInRun: { ...this.bestiaryKillsInRun },
            ngPlusActive: this.ngPlusActive,
            ngPlusPendingVexmoreChoice: this.ngPlusActive && this.act === 3,
            generatedContractVictory: finishedContract,
          });
        }
        this.setMode('victory');
      }
    }
  }

  private resolveCollisions(): void {
    // 1. Player vs. Enemy ships (hard separation + ramming/scraping damage)
    const col = this.scratchShipCol;
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      if (
        !resolveShipPairCollisionInto(
          this.ship.x,
          this.ship.z,
          this.ship.heading,
          this.ship.speed,
          this.ship.surgeY,
          enemy.x,
          enemy.z,
          enemy.heading,
          enemy.currentSpeed,
          0,
          enemy.isBoss ? 2.75 : 2.15,
          enemy.isBoss ? 3.0 : 2.35,
          col,
        )
      ) {
        continue;
      }

      this.ship.x = col.ax;
      this.ship.z = col.az;
      this.ship.speed = Math.min(this.ship.speed, Math.max(1.6, this.ship.speed * 0.44));
      this.ship.squashY = 0.8;
      this.ship.squashVel = 2.5;
      enemy.x = col.bx;
      enemy.z = col.bz;
      enemy.currentSpeed = Math.max(1.4, enemy.currentSpeed * 0.42);
      enemy.squashY = 0.8;
      enemy.squashVel = 2.5;

      if (enemy.playerCollisionCooldown <= 0) {
        enemy.playerCollisionCooldown = 0.65;
        const waterY = this.sampleOceanY(col.contactX, col.contactZ);
        const heavy = col.aRamming || col.bRamming || col.closingSpeed > 6.5;
        this.audio.playCollision(heavy);
        this.screenShake = Math.max(this.screenShake, heavy ? 0.82 : 0.48);
        triggerCameraImpulse(
          this.cameraRecoil,
          -col.nx * (heavy ? 0.85 : 0.45),
          -col.nz * (heavy ? 0.85 : 0.45),
          heavy ? 1.75 : 0.95,
          this.reduceEffects,
        );
        if (heavy) {
          this.hitstopTimer = triggerTactileHitstop(this.hitstopTimer, 0.06, this.reduceEffects);
        }
        this.spawnBurst(col.contactX, waterY + 1.5, col.contactZ, 0xffb259, heavy ? 14 : 9);
        this.spawnSplinters(col.contactX, waterY + 1.4, col.contactZ, heavy ? 12 : 7);
        this.spawnRing(
          col.contactX,
          waterY + 0.6,
          col.contactZ,
          col.aRamming ? '#FFB84D' : '#FF6B3D',
          heavy ? 6.4 : 4.2,
          0.42,
        );

        if (this.mode === 'playing') {
          if (enemy.archetype === 'fireship') {
            this.handleEnemyDefeated(enemy, waterY, false);
            continue;
          }

          const stormRamMult = this.abilities.stormWakeTimer > 0 ? 2.2 : 1;
          const vortexRamMult = this.vortexBoostTimer > 0 ? 1.4 : 1;
          const rogueLift = sampleRogueWaveOffset(this.ship.x, this.ship.z, this.rogueWave);
          const plungingMult = computePlungingRamBonus(this.ship.surgeY, rogueLift);
          const ramDmgToEnemy = Math.round(
            col.damageToB * this.playerStats.ramBonusMult * stormRamMult * vortexRamMult * plungingMult,
          );
          const colReduction = Math.min(
            0.75,
            this.cachedRelicMods.collisionReduction +
              this.merchantBuffs.collisionReduction +
              this.playerStats.obstacleDamageReduction,
          );
          const ramSelfDmg = Math.round(
            (this.abilities.stormWakeTimer > 0 ? col.damageToA * 0.25 : col.damageToA) *
              (1 - colReduction),
          );
          enemy.hp -= ramDmgToEnemy;
          enemy.hitFlash = 1;
          this.score += col.aRamming ? 30 : 15;
          if (col.aRamming || stormRamMult > 1 || plungingMult > 1) {
            this.advanceBountyProgress('ramOrBoard', 1);
          }
          this.hullHp = Math.max(0, this.hullHp - ramSelfDmg);

          this.spawnFloatingText(
            enemy.x,
            waterY + 4.8,
            enemy.z,
            col.aRamming || stormRamMult > 1 || plungingMult > 1
              ? `${this.t().combatRam} -${ramDmgToEnemy}`
              : `-${ramDmgToEnemy}`,
            col.aRamming || stormRamMult > 1 || plungingMult > 1 ? '#FFB84D' : '#FFE0A3',
            col.aRamming || stormRamMult > 1 || plungingMult > 1 ? 1.25 : 1.05,
          );
          this.spawnFloatingText(
            this.ship.x,
            this.ship.heave + 4.4,
            this.ship.z,
            `-${ramSelfDmg}`,
            '#FF5A4E',
            1.1,
          );
          if (plungingMult >= 1.25 && col.aRamming) {
            this.setCallout(this.et().calloutPlungingRam, 2.8);
          } else {
            this.setCallout(this.t().calloutRam, 2.2);
          }

          if (enemy.hp <= 0) {
            this.handleEnemyDefeated(enemy, waterY, false);
          }
          if (this.hullHp <= 0 && this.mode === 'playing') {
            this.triggerPlayerDefeat();
          }
        }
      }
    }

    // 2. Enemy vs. Enemy ships (never ghost through each other)
    for (let i = 0; i < this.enemies.length; i += 1) {
      const a = this.enemies[i];
      if (!a.alive) continue;
      for (let j = i + 1; j < this.enemies.length; j += 1) {
        const b = this.enemies[j];
        if (!b.alive) continue;
        if (
          !resolveShipPairCollisionInto(
            a.x,
            a.z,
            a.heading,
            a.currentSpeed,
            0,
            b.x,
            b.z,
            b.heading,
            b.currentSpeed,
            0,
            2.15,
            2.35,
            col,
          )
        ) {
          continue;
        }
        a.x = col.ax;
        a.z = col.az;
        a.currentSpeed = Math.max(1.4, a.currentSpeed * 0.5);
        b.x = col.bx;
        b.z = col.bz;
        b.currentSpeed = Math.max(1.4, b.currentSpeed * 0.5);

        const pairKey = a.id < b.id ? a.id * 65536 + b.id : b.id * 65536 + a.id;
        if (!this.enemyPairCooldowns.has(pairKey)) {
          this.enemyPairCooldowns.set(pairKey, 0.8);
          const waterY = this.sampleOceanY(col.contactX, col.contactZ);
          this.spawnBurst(col.contactX, waterY + 1.2, col.contactZ, 0xff9e44, 6);
        }
      }
    }

    // 3. Player & Enemies vs. Coastal Headland Reefs
    const obsCol = this.scratchObsCol;
    for (const obs of this.headlandObstacles) {
      if (
        resolveStaticObstacleCollisionInto(
          this.ship.x,
          this.ship.z,
          this.ship.heading,
          this.ship.speed,
          obs.x,
          obs.z,
          obs.radius,
          2.0,
          2.2,
          obsCol,
        )
      ) {
        const tangentHeading = normalizeAngle(Math.atan2(-obsCol.nz, -obsCol.nx));
        this.ship.x = obsCol.x;
        this.ship.z = obsCol.z;
        this.ship.heading = normalizeAngle(this.ship.heading + normalizeAngle(tangentHeading - this.ship.heading) * 0.25);
        this.ship.speed = Math.min(this.ship.speed, Math.max(1.2, this.ship.speed * 0.36));
        this.ship.squashY = 0.82;
        this.ship.squashVel = 2.3;
        if (this.reefDamageCooldown <= 0) {
          this.reefDamageCooldown = 0.75;
          const waterY = this.sampleOceanY(obsCol.contactX, obsCol.contactZ);
          this.audio.playCollision(false);
          this.screenShake = Math.max(this.screenShake, 0.55);
          this.spawnBurst(obsCol.contactX, waterY + 1.2, obsCol.contactZ, 0x9ab0d6, 9);
          this.spawnRing(obsCol.contactX, waterY + 0.5, obsCol.contactZ, '#FF7D4D', 4.5, 0.38);

          if (this.mode === 'playing') {
            const colReduction = Math.min(
              0.75,
              this.cachedRelicMods.collisionReduction +
                this.merchantBuffs.collisionReduction +
                this.playerStats.obstacleDamageReduction,
            );
            const reefDmg = Math.round(obsCol.damage * (1 - colReduction));
            this.hullHp = Math.max(0, this.hullHp - reefDmg);
            this.spawnFloatingText(
              this.ship.x,
              this.ship.heave + 4.6,
              this.ship.z,
              `${this.t().combatReef} -${reefDmg}`,
              '#FF6D4D',
              1.1,
            );
            this.setCallout(this.t().calloutReef, 2.2);
            if (this.hullHp <= 0) {
              this.triggerPlayerDefeat();
            }
          }
        }
      }

      for (const enemy of this.enemies) {
        if (!enemy.alive) continue;
        if (
          resolveStaticObstacleCollisionInto(
            enemy.x,
            enemy.z,
            enemy.heading,
            enemy.currentSpeed,
            obs.x,
            obs.z,
            obs.radius,
            2.0,
            2.2,
            obsCol,
          )
        ) {
          enemy.x = obsCol.x;
          enemy.z = obsCol.z;
          enemy.currentSpeed = Math.max(1.5, enemy.currentSpeed * 0.45);
        }
      }
    }
  }

  private projectToScreen(
    wx: number,
    wy: number,
    wz: number,
    out = this.tmpScreenPt,
  ): { x: number; y: number; visible: boolean } {
    this.tmpVec.set(wx, wy, wz).project(this.camera);
    const w = this.vfxCanvas.width;
    const h = this.vfxCanvas.height;
    out.x = (this.tmpVec.x * 0.5 + 0.5) * w;
    out.y = (-this.tmpVec.y * 0.5 + 0.5) * h;
    out.visible = this.tmpVec.z >= -1 && this.tmpVec.z <= 1;
    return out;
  }

  private emitWorldCoinFly(wx: number, wy: number, wz: number, count = 5): void {
    const sp = this.projectToScreen(wx, wy, wz);
    if (!sp.visible) return;
    const rect = this.vfxCanvas.getBoundingClientRect();
    dispatchCoinFly(rect.left + sp.x, rect.top + sp.y, count);
  }

  private drawGlowHalo(x: number, y: number, radius: number, innerColor: string, outerColor: string): void {
    let sub = this.glowSpriteByPair.get(innerColor);
    let sprite = sub?.get(outerColor);
    if (!sprite) {
      if (this.glowSpriteCount >= 48) {
        this.glowSpriteByPair.clear();
        this.glowSpriteCount = 0;
        sub = undefined;
      }
      if (!sub) {
        sub = new Map();
        this.glowSpriteByPair.set(innerColor, sub);
      }
      sprite = document.createElement('canvas');
      sprite.width = 64;
      sprite.height = 64;
      const sctx = sprite.getContext('2d');
      if (sctx) {
        const grad = sctx.createRadialGradient(32, 32, 0, 32, 32, 32);
        grad.addColorStop(0, innerColor);
        grad.addColorStop(0.45, outerColor);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        sctx.fillStyle = grad;
        sctx.fillRect(0, 0, 64, 64);
      }
      sub.set(outerColor, sprite);
      this.glowSpriteCount += 1;
    }
    this.vfxCtx.drawImage(sprite, x - radius, y - radius, radius * 2, radius * 2);
  }

  private renderAll(): void {
    if (!this.contextLost) {
      if (this.composer && this.isComposerActive()) {
        this.composer.render();
      } else {
        this.renderer.render(this.scene, this.camera);
      }
    }

    const ctx = this.vfxCtx;
    const w = this.vfxCanvas.width;
    const h = this.vfxCanvas.height;
    ctx.clearRect(0, 0, w, h);

    // 1. Soft atmospheric Vignette + subtle twilight mesh rim (cached per viewport dimensions)
    if (!this.cachedVigGrad || this.cachedVigW !== w || this.cachedVigH !== h) {
      const vig = ctx.createRadialGradient(
        w * 0.5,
        h * 0.46,
        Math.min(w, h) * 0.36,
        w * 0.5,
        h * 0.5,
        Math.max(w, h) * 0.76,
      );
      vig.addColorStop(0, 'rgba(5, 8, 20, 0)');
      vig.addColorStop(0.7, 'rgba(6, 10, 26, 0.06)');
      vig.addColorStop(1, 'rgba(4, 7, 18, 0.24)');
      this.cachedVigGrad = vig;
      this.cachedVigW = w;
      this.cachedVigH = h;
    }
    ctx.fillStyle = this.cachedVigGrad;
    ctx.fillRect(0, 0, w, h);

    // 1b. Subtle drifting golden twilight motes (skipped on low preset where motesCount === 0)
    if ((GRAPHICS_PRESETS[this.graphicsQuality]?.motesCount ?? 0) > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = '#FFCE80';
      for (let i = 0; i < this.ambientMotes.length; i += 1) {
        const m = this.ambientMotes[i];
        const mx = ((m.x + this.elapsed * m.speed) % 1) * w;
        const my = (m.y + Math.sin(this.elapsed * 0.7 + m.phase) * 0.025) * h;
        ctx.globalAlpha = 0.14 + 0.14 * Math.sin(this.elapsed * 1.9 + m.phase);
        ctx.beginPath();
        ctx.arc(mx, my, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
    }

    // 2. Continuous dual V-Wake Ribbon behind ship (turquoise-gold glow during Storm Wake)
    if (this.wakeNodes.length >= 2) {
      let portCount = 0;
      let stbdCount = 0;
      for (let i = 0; i < this.wakeNodes.length; i += 1) {
        const node = this.wakeNodes[i];
        const prev = this.wakeNodes[Math.max(0, i - 1)];
        const next = this.wakeNodes[Math.min(this.wakeNodes.length - 1, i + 1)];
        const tx = next.x - prev.x;
        const tz = next.z - prev.z;
        const lenSq = tx * tx + tz * tz;
        const len = lenSq > 0.0001 ? Math.sqrt(lenSq) : 0.01;
        const nx = -tz / len;
        const nz = tx / len;
        const ratio = Math.max(0, Math.min(1, node.life / node.maxLife));
        const halfSpread = 1.05 + (1 - ratio) * (node.storm ? 4.4 : 3.2);
        const pL = this.projectToScreen(
          node.x - nx * halfSpread,
          node.y,
          node.z - nz * halfSpread,
          this.tmpScreenPtA,
        );
        const pR = this.projectToScreen(
          node.x + nx * halfSpread,
          node.y,
          node.z + nz * halfSpread,
          this.tmpScreenPtB,
        );
        if (pL.visible) {
          let dst = this.wakePortPts[portCount];
          if (!dst) {
            dst = { x: 0, y: 0, alpha: 0, storm: false };
            this.wakePortPts[portCount] = dst;
          }
          dst.x = pL.x;
          dst.y = pL.y;
          dst.alpha = ratio;
          dst.storm = Boolean(node.storm);
          portCount += 1;
        }
        if (pR.visible) {
          let dst = this.wakeStbdPts[stbdCount];
          if (!dst) {
            dst = { x: 0, y: 0, alpha: 0, storm: false };
            this.wakeStbdPts[stbdCount] = dst;
          }
          dst.x = pR.x;
          dst.y = pR.y;
          dst.alpha = ratio;
          dst.storm = Boolean(node.storm);
          stbdCount += 1;
        }
      }
      if (portCount >= 2 || stbdCount >= 2) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        let prevStorm: boolean | null = null;
        for (let side = 0; side < 2; side += 1) {
          const pts = side === 0 ? this.wakePortPts : this.wakeStbdPts;
          const count = side === 0 ? portCount : stbdCount;
          for (let i = 1; i < count; i += 1) {
            const a = pts[i - 1];
            const b = pts[i];
            if (b.storm !== prevStorm) {
              prevStorm = b.storm;
              ctx.strokeStyle = b.storm ? '#7BE0FF' : '#B0DEFA';
            }
            ctx.globalAlpha = b.alpha * (b.storm ? 0.62 : 0.36);
            ctx.lineWidth = (b.storm ? 4.2 : 2.8) + (1 - b.alpha) * 2.4;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
        ctx.restore();
      }
    }

    // 2a-0. Oil Slicks on water surface (dark iridescent sheen or flickering fire ring)
    if (this.oilSlicks.length > 0) {
      for (const slick of this.oilSlicks) {
        const dxS = slick.x - this.ship.x;
        const dzS = slick.z - this.ship.z;
        if (dxS * dxS + dzS * dzS > 22500) continue;
        const sy = this.sampleOceanY(slick.x, slick.z);
        const center = this.projectToScreen(slick.x, sy + 0.16, slick.z, this.tmpScreenPtA);
        if (!center.visible) continue;
        const edge = this.projectToScreen(slick.x + slick.radius, sy + 0.16, slick.z, this.tmpScreenPtB);
        const edx = edge.x - center.x;
        const edy = edge.y - center.y;
        const rx = Math.max(12, Math.min(115, Math.sqrt(edx * edx + edy * edy)));
        const ry = rx * 0.56;
        ctx.beginPath();
        ctx.ellipse(center.x, center.y, rx, ry, 0, 0, Math.PI * 2);
        if (slick.ignited) {
          const flicker = 0.42 + 0.18 * Math.sin(this.elapsed * 16 + slick.x);
          ctx.fillStyle = '#FF7024';
          ctx.globalAlpha = flicker * 0.42;
          ctx.fill();
          ctx.strokeStyle = '#FFC656';
          ctx.lineWidth = 2.2;
          ctx.globalAlpha = Math.min(1, flicker + 0.25);
          ctx.stroke();
        } else {
          const fade = Math.min(1, slick.life / Math.max(1, slick.maxLife));
          ctx.fillStyle = '#181426';
          ctx.globalAlpha = 0.42 * fade;
          ctx.fill();
          ctx.strokeStyle = '#7462B2';
          ctx.lineWidth = 1.4;
          ctx.globalAlpha = 0.38 * fade;
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }

    // 2a-1. Treasure X spot on water surface
    if (this.treasureSpot && !this.treasureSpot.collected) {
      const ty = this.sampleOceanY(this.treasureSpot.x, this.treasureSpot.z);
      const ts = this.projectToScreen(this.treasureSpot.x, ty + 0.3, this.treasureSpot.z);
      if (ts.visible) {
        const pulse = 1 + Math.sin(this.elapsed * 5.2) * 0.14;
        const r = 11 * pulse;
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 224, 130, 0.94)';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ts.x - r, ts.y - r * 0.7);
        ctx.lineTo(ts.x + r, ts.y + r * 0.7);
        ctx.moveTo(ts.x + r, ts.y - r * 0.7);
        ctx.lineTo(ts.x - r, ts.y + r * 0.7);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 2a-2. Shimmering Trade Wind Gust Corridor on the sea
    if (this.windGust && this.mode === 'playing') {
      const wg = this.windGust;
      const wy = this.sampleOceanY(wg.x, wg.z);
      const center = this.projectToScreen(wg.x, wy + 0.25, wg.z, this.tmpScreenPtA);
      const edge = this.projectToScreen(wg.x + wg.radius, wy + 0.25, wg.z, this.tmpScreenPtB);
      if (center.visible) {
        const gdx = edge.x - center.x;
        const gdy = edge.y - center.y;
        const rx = Math.max(24, Math.min(180, Math.sqrt(gdx * gdx + gdy * gdy)));
        const ry = rx * 0.56;
        const fade = Math.min(1, wg.life / 2.2) * Math.min(1, (wg.maxLife - wg.life) * 1.4 + 0.25);
        ctx.save();
        ctx.strokeStyle = '#7BE0FF';
        ctx.fillStyle = '#54D2FF';
        ctx.lineWidth = 2.0;
        ctx.setLineDash(NavalGymScene.DASH_GUST);
        ctx.beginPath();
        ctx.ellipse(center.x, center.y, rx, ry, 0, 0, Math.PI * 2);
        ctx.globalAlpha = 0.1 * fade;
        ctx.fill();
        ctx.globalAlpha = 0.58 * fade;
        ctx.stroke();
        ctx.setLineDash(NavalGymScene.DASH_EMPTY);
        ctx.lineWidth = 2.2;
        for (let s = -1; s <= 1; s += 1) {
          const shift = ((this.elapsed * 0.9 + (s + 1) * 0.33) % 1) - 0.5;
          const sx = wg.x + wg.dirX * shift * wg.radius * 0.95 - wg.dirZ * s * 4.5;
          const sz = wg.z + wg.dirZ * shift * wg.radius * 0.95 + wg.dirX * s * 4.5;
          const sy = this.sampleOceanY(sx, sz) + 0.45;
          const p0 = this.projectToScreen(sx - wg.dirX * 3.4, sy, sz - wg.dirZ * 3.4, this.tmpScreenPtA);
          const p1 = this.projectToScreen(sx + wg.dirX * 3.4, sy, sz + wg.dirZ * 3.4, this.tmpScreenPtB);
          if (p0.visible && p1.visible) {
            ctx.strokeStyle = s === 0 ? '#FFE082' : '#9CEAFF';
            ctx.globalAlpha = (s === 0 ? 0.72 : 0.65) * fade;
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.stroke();
          }
        }
        ctx.restore();
      }
    }

    // 2a. Tactical Broadside Firing Arcs projected on the water surface during combat
    if (this.mode === 'playing') {
      this.renderBroadsideAimArcs(ctx);
    }

    // 3. Additive Bloom / Glow Halos & Ribbon Trails ('lighter')
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glowScale = Math.max(0.55, Math.min(1.25, this.bloomStrength / 0.18));
    const maxHaloDistSq = 150 * 150;
    const camPos = this.camera.position;

    // Player stern lantern glow (compressed radius to prevent water glare washout)
    this.playerBuilt.lanternWorldTarget.getWorldPosition(this.tmpVec);
    const plScreen = this.projectToScreen(this.tmpVec.x, this.tmpVec.y, this.tmpVec.z);
    if (plScreen.visible) {
      this.drawGlowHalo(
        plScreen.x,
        plScreen.y,
        18 * glowScale,
        'rgba(255, 212, 128, 0.28)',
        'rgba(255, 160, 56, 0.08)',
      );
    }

    // Lighthouse beacon glow & Secret Relic / Lit Shoal Brazier halos
    for (let i = 0; i < this.headlands.length; i += 1) {
      const h = this.headlands[i];
      if (i === 0) {
        h.beaconWorldTarget.getWorldPosition(this.tmpVec);
        const bScreen = this.projectToScreen(this.tmpVec.x, this.tmpVec.y, this.tmpVec.z);
        if (bScreen.visible) {
          this.drawGlowHalo(
            bScreen.x,
            bScreen.y,
            58 * glowScale,
            'rgba(255, 232, 165, 0.68)',
            'rgba(255, 178, 72, 0.22)',
          );
        }
      }
      if (h.brazierWorldTarget) {
        let lit = false;
        for (let s = 0; s < this.shoalSpots.length; s += 1) {
          if (this.shoalSpots[s].headlandIdx === i) {
            lit = this.litShoalIndices.has(this.shoalSpots[s].index);
            break;
          }
        }
        h.brazierWorldTarget.getWorldPosition(this.tmpVec);
        if (this.tmpVec.distanceToSquared(camPos) <= maxHaloDistSq) {
          const bs = this.projectToScreen(this.tmpVec.x, this.tmpVec.y, this.tmpVec.z);
          if (bs.visible) {
            this.drawGlowHalo(
              bs.x,
              bs.y,
              (lit ? 42 : 18) * glowScale,
              lit ? 'rgba(255, 224, 130, 0.78)' : 'rgba(138, 108, 210, 0.34)',
              lit ? 'rgba(255, 146, 48, 0.24)' : 'rgba(84, 58, 150, 0.1)',
            );
          }
        }
      }
    }

    if (this.lighthouseRelic && !this.lighthouseRelic.collected) {
      this.lighthouseRelic.built.beaconWorldTarget.getWorldPosition(this.tmpVec);
      if (this.tmpVec.distanceToSquared(camPos) <= maxHaloDistSq) {
        const rs = this.projectToScreen(this.tmpVec.x, this.tmpVec.y, this.tmpVec.z);
        if (rs.visible) {
          this.drawGlowHalo(
            rs.x,
            rs.y,
            36 * glowScale,
            'rgba(255, 232, 150, 0.8)',
            'rgba(255, 174, 62, 0.28)',
          );
        }
      }
    }

    if (this.beamBellProp && !this.beamBellProp.completed) {
      this.beamBellProp.built.beaconWorldTarget.getWorldPosition(this.tmpVec);
      if (this.tmpVec.distanceToSquared(camPos) <= maxHaloDistSq) {
        const bbs = this.projectToScreen(this.tmpVec.x, this.tmpVec.y, this.tmpVec.z);
        if (bbs.visible) {
          this.drawGlowHalo(
            bbs.x,
            bbs.y,
            34 * glowScale,
            'rgba(108, 232, 214, 0.78)',
            'rgba(60, 178, 170, 0.25)',
          );
        }
      }
    }

    if (this.fogHulkProp && !this.fogHulkProp.completed) {
      this.fogHulkProp.built.beaconWorldTarget.getWorldPosition(this.tmpVec);
      if (this.tmpVec.distanceToSquared(camPos) <= maxHaloDistSq) {
        const fhs = this.projectToScreen(this.tmpVec.x, this.tmpVec.y, this.tmpVec.z);
        if (fhs.visible) {
          this.drawGlowHalo(
            fhs.x,
            fhs.y,
            38 * glowScale,
            'rgba(84, 242, 168, 0.72)',
            'rgba(32, 165, 108, 0.24)',
          );
        }
      }
    }

    if (this.stormBuoyProp && !this.stormBuoyProp.completed) {
      this.stormBuoyProp.built.beaconWorldTarget.getWorldPosition(this.tmpVec);
      if (this.tmpVec.distanceToSquared(camPos) <= maxHaloDistSq) {
        const sbs = this.projectToScreen(this.tmpVec.x, this.tmpVec.y, this.tmpVec.z);
        if (sbs.visible) {
          this.drawGlowHalo(
            sbs.x,
            sbs.y,
            38 * glowScale,
            'rgba(140, 226, 255, 0.82)',
            'rgba(78, 168, 255, 0.26)',
          );
        }
      }
    }

    // Enemy stern lanterns (archetype tinted) + floating prop beacons (distance-culled >150m)
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      enemy.built.lanternWorldTarget.getWorldPosition(this.tmpVec);
      if (this.tmpVec.distanceToSquared(camPos) > maxHaloDistSq) continue;
      const es = this.projectToScreen(this.tmpVec.x, this.tmpVec.y, this.tmpVec.z);
      if (es.visible) {
        const inner =
          enemy.archetype === 'healer'
            ? 'rgba(62, 240, 156, 0.58)'
            : enemy.archetype === 'mortar'
              ? 'rgba(199, 107, 255, 0.58)'
              : enemy.archetype === 'fireship'
                ? 'rgba(255, 148, 48, 0.65)'
                : 'rgba(255, 110, 72, 0.52)';
        const outer =
          enemy.archetype === 'healer'
            ? 'rgba(32, 168, 102, 0.18)'
            : enemy.archetype === 'mortar'
              ? 'rgba(130, 56, 200, 0.18)'
              : 'rgba(218, 48, 38, 0.16)';
        this.drawGlowHalo(es.x, es.y, (enemy.isBoss ? 44 : 28) * glowScale, inner, outer);
      }
    }

    for (const prop of this.floatingProps) {
      if (!prop.alive) continue;
      prop.built.beaconWorldTarget.getWorldPosition(this.tmpVec);
      if (this.tmpVec.distanceToSquared(camPos) > maxHaloDistSq) continue;
      const ps = this.projectToScreen(this.tmpVec.x, this.tmpVec.y, this.tmpVec.z);
      if (ps.visible) {
        this.drawGlowHalo(
          ps.x,
          ps.y,
          26 * glowScale,
          prop.built.glowInner,
          prop.built.glowOuter,
        );
      }
    }

    for (const ws of this.wreckageSites) {
      if (!ws.active) continue;
      ws.built.beaconWorldTarget.getWorldPosition(this.tmpVec);
      if (this.tmpVec.distanceToSquared(camPos) > maxHaloDistSq) continue;
      const wps = this.projectToScreen(this.tmpVec.x, this.tmpVec.y, this.tmpVec.z);
      if (wps.visible) {
        this.drawGlowHalo(
          wps.x,
          wps.y,
          36 * glowScale,
          'rgba(255, 224, 130, 0.78)',
          'rgba(244, 178, 56, 0.25)',
        );
      }
    }

    if (this.merchantSite && this.merchantSite.active) {
      this.merchantSite.built.beaconWorldTarget.getWorldPosition(this.tmpVec);
      if (this.tmpVec.distanceToSquared(camPos) <= maxHaloDistSq) {
        const ms = this.projectToScreen(this.tmpVec.x, this.tmpVec.y, this.tmpVec.z);
        if (ms.visible) {
          this.drawGlowHalo(
            ms.x,
            ms.y,
            40 * glowScale,
            'rgba(84, 242, 168, 0.78)',
            'rgba(255, 214, 112, 0.26)',
          );
        }
      }
    }

    // Grapple rope burst VFX during boarding
    if (this.grappleVfx) {
      const ay = this.sampleOceanY(this.grappleVfx.ax, this.grappleVfx.az) + 2.4;
      const by = this.sampleOceanY(this.grappleVfx.bx, this.grappleVfx.bz) + 2.4;
      const aScreen = this.projectToScreen(this.grappleVfx.ax, ay, this.grappleVfx.az, this.tmpScreenPtA);
      const bScreen = this.projectToScreen(this.grappleVfx.bx, by, this.grappleVfx.bz, this.tmpScreenPtB);
      if (aScreen.visible && bScreen.visible) {
        ctx.strokeStyle = 'rgba(255, 224, 130, 0.92)';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(aScreen.x, aScreen.y);
        ctx.lineTo(bScreen.x, bScreen.y);
        ctx.stroke();
      }
    }

    // Active Harpoon Chain Tether (catenary glowing links + target vulnerability reticle)
    if (this.abilities.harpoonActiveTimer > 0 && this.abilities.harpoonTargetId !== null) {
      const chestTarget =
        this.abilities.harpoonTargetId === HARPOON_CHEST_TARGET_ID &&
        this.reefChestProp &&
        !this.reefChestProp.completed
          ? this.reefChestProp
          : null;
      const enemyTarget =
        !chestTarget
          ? this.findAliveEnemyById(this.abilities.harpoonTargetId)
          : null;
      const anchorTarget = chestTarget ?? enemyTarget;

      if (anchorTarget) {
        const bowX = this.ship.x + Math.sin(this.ship.heading) * 4.4;
        const bowZ = this.ship.z - Math.cos(this.ship.heading) * 4.4;
        const ey = this.sampleOceanY(anchorTarget.x, anchorTarget.z);
        const aScreen = this.projectToScreen(bowX, this.ship.heave + 1.35, bowZ, this.tmpScreenPtA);
        const bScreen = this.projectToScreen(anchorTarget.x, ey + 1.45, anchorTarget.z, this.tmpScreenPtB);
        if (aScreen.visible && bScreen.visible) {
          const midX = (aScreen.x + bScreen.x) * 0.5;
          const hdx = bScreen.x - aScreen.x;
          const hdy = bScreen.y - aScreen.y;
          const dist2d = Math.sqrt(hdx * hdx + hdy * hdy);
          const sag = Math.min(34, dist2d * 0.14);
          const midY = (aScreen.y + bScreen.y) * 0.5 + sag;

          // Molten golden-copper chain core
          ctx.strokeStyle = chestTarget ? 'rgba(62, 240, 156, 0.9)' : 'rgba(255, 196, 86, 0.88)';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(aScreen.x, aScreen.y);
          ctx.quadraticCurveTo(midX, midY, bScreen.x, bScreen.y);
          ctx.stroke();

          // Shimmering individual chain links
          const links = 14;
          ctx.fillStyle = '#FFF0B9';
          for (let li = 1; li < links; li += 1) {
            const u = li / links;
            const inv = 1 - u;
            const lx = inv * inv * aScreen.x + 2 * inv * u * midX + u * u * bScreen.x;
            const ly = inv * inv * aScreen.y + 2 * inv * u * midY + u * u * bScreen.y;
            ctx.globalAlpha = 0.55 + 0.45 * Math.sin(this.elapsed * 16 - li * 0.7);
            ctx.beginPath();
            ctx.arc(lx, ly, li % 2 === 0 ? 2.6 : 1.9, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;

          // Copper / emerald lock ring around target
          this.drawGlowHalo(
            bScreen.x,
            bScreen.y,
            34 * glowScale,
            chestTarget ? 'rgba(62, 240, 156, 0.65)' : 'rgba(255, 200, 95, 0.65)',
            chestTarget ? 'rgba(20, 140, 90, 0.22)' : 'rgba(235, 110, 42, 0.2)',
          );
          ctx.save();
          ctx.translate(bScreen.x, bScreen.y);
          ctx.rotate(this.elapsed * 1.8);
          ctx.strokeStyle = chestTarget ? 'rgba(130, 255, 200, 0.92)' : 'rgba(255, 214, 112, 0.9)';
          ctx.lineWidth = 2;
          const rLock = 22;
          ctx.beginPath();
          ctx.arc(0, 0, rLock, 0, Math.PI * 0.35);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0, rLock, Math.PI * 0.5, Math.PI * 0.85);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0, rLock, Math.PI, Math.PI * 1.35);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0, rLock, Math.PI * 1.5, Math.PI * 1.85);
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    // Projectile glowing trails & bloom orbs
    for (const proj of this.projectiles) {
      const head = this.projectToScreen(proj.x, proj.y, proj.z, this.tmpScreenPtA);
      if (proj.trailCount >= 2) {
        ctx.strokeStyle = proj.fromEnemy
          ? 'rgba(255, 78, 56, 0.72)'
          : proj.ammo === 'cursed'
            ? 'rgba(199, 125, 255, 0.85)'
            : proj.ammo === 'harpoonBolt'
              ? 'rgba(92, 232, 216, 0.85)'
              : proj.ammo === 'mortar'
                ? 'rgba(255, 168, 72, 0.88)'
                : proj.crestBoosted
                  ? 'rgba(255, 206, 98, 0.85)'
                  : proj.ammo === 'chain'
                    ? 'rgba(123, 224, 255, 0.78)'
                    : 'rgba(255, 152, 64, 0.72)';
        ctx.lineWidth = proj.crestBoosted ? 4.2 : 2.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        let started = false;
        const startIdx = (proj.trailHead - proj.trailCount + 9) % 9;
        for (let k = 0; k < proj.trailCount; k += 1) {
          const idx = (startIdx + k) % 9;
          const sp = this.projectToScreen(proj.trailX[idx], proj.trailY[idx], proj.trailZ[idx], this.tmpScreenPtB);
          if (!sp.visible) continue;
          if (!started) {
            ctx.moveTo(sp.x, sp.y);
            started = true;
          } else {
            ctx.lineTo(sp.x, sp.y);
          }
        }
        ctx.stroke();
      }
      if (head.visible) {
        this.drawGlowHalo(
          head.x,
          head.y,
          (proj.crestBoosted ? 36 : 26) * glowScale,
          proj.fromEnemy ? 'rgba(255, 120, 90, 0.75)' : 'rgba(255, 232, 160, 0.85)',
          proj.fromEnemy ? 'rgba(220, 42, 32, 0.25)' : 'rgba(255, 148, 48, 0.28)',
        );
      }
    }

    // Chain Lightning jagged arcs
    if (this.lightningArcs.length > 0) {
      ctx.strokeStyle = '#8CE8FF';
      ctx.lineWidth = 2.8;
      for (const arc of this.lightningArcs) {
        const aScreen = this.projectToScreen(arc.ax, arc.ay, arc.az, this.tmpScreenPtA);
        const bScreen = this.projectToScreen(arc.bx, arc.by, arc.bz, this.tmpScreenPtB);
        if (!aScreen.visible || !bScreen.visible) continue;
        ctx.globalAlpha = Math.max(0, Math.min(1, arc.life / 0.28));
        ctx.beginPath();
        ctx.moveTo(aScreen.x, aScreen.y);
        const segs = 4;
        for (let s = 1; s < segs; s += 1) {
          const u = s / segs;
          const jx = (Math.random() - 0.5) * 18;
          const jy = (Math.random() - 0.5) * 18;
          ctx.lineTo(aScreen.x + (bScreen.x - aScreen.x) * u + jx, aScreen.y + (bScreen.y - aScreen.y) * u + jy);
        }
        ctx.lineTo(bScreen.x, bScreen.y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // Expanding water-surface hit/muzzle shockwave ellipses
    for (const r of this.flashRings) {
      const sp = this.projectToScreen(r.x, r.y, r.z);
      if (!sp.visible) continue;
      const prog = 1 - r.life / r.maxLife;
      const rad = (7 + prog * r.maxRadius * 11) * glowScale;
      ctx.globalAlpha = Math.max(0, 1 - prog);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 3.2 * (1 - prog * 0.6);
      ctx.beginPath();
      ctx.ellipse(sp.x, sp.y, rad, rad * 0.56, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // 3a. Mortar Strike Target Water Zones (crisp dashed outer brass ring + crosshair ticks + pulsing inner blast zone)
    if (this.mortarZones.length > 0) {
      ctx.save();
      for (const mz of this.mortarZones) {
        const wy = this.sampleOceanY(mz.x, mz.z);
        const center = this.projectToScreen(mz.x, wy + 0.25, mz.z, this.tmpScreenPtA);
        const edge = this.projectToScreen(mz.x + mz.radius, wy + 0.25, mz.z, this.tmpScreenPtB);
        if (!center.visible) continue;
        const mdx = edge.x - center.x;
        const mdy = edge.y - center.y;
        const rx = Math.max(14, Math.min(130, Math.sqrt(mdx * mdx + mdy * mdy)));
        const ry = rx * 0.56;
        const prog = 1 - Math.max(0, mz.timer / mz.maxTimer);

        ctx.setLineDash(NavalGymScene.DASH_MORTAR);
        ctx.strokeStyle = 'rgba(255, 212, 128, 0.85)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.ellipse(center.x, center.y, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash(NavalGymScene.DASH_EMPTY);

        // Crosshair compass ticks at impact perimeter
        ctx.strokeStyle = 'rgba(224, 120, 255, 0.9)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(center.x - rx - 4, center.y);
        ctx.lineTo(center.x - rx + 5, center.y);
        ctx.moveTo(center.x + rx - 5, center.y);
        ctx.lineTo(center.x + rx + 4, center.y);
        ctx.moveTo(center.x, center.y - ry - 3);
        ctx.lineTo(center.x, center.y - ry + 4);
        ctx.moveTo(center.x, center.y + ry - 4);
        ctx.lineTo(center.x, center.y + ry + 3);
        ctx.stroke();

        ctx.fillStyle = '#C76BFF';
        ctx.globalAlpha = 0.18 + prog * 0.24;
        ctx.beginPath();
        ctx.ellipse(center.x, center.y, rx * prog, ry * prog, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }

    // 3b. Dynamic Storm Rain Streaks & Lightning Flash
    const stormLevel = this.getStormIntensity();
    if (stormLevel > 0.12) {
      const count = Math.round(stormLevel * this.rainStreaks.length);
      ctx.save();
      ctx.strokeStyle = '#AAD0FF';
      ctx.globalAlpha = 0.12 + stormLevel * 0.18;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      for (let i = 0; i < count; i += 1) {
        const s = this.rainStreaks[i];
        const rx = ((s.x + this.elapsed * 0.12 * s.speed) % 1) * w;
        const ry = ((s.y + this.elapsed * 1.45 * s.speed) % 1) * h;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 5, ry + s.len);
      }
      ctx.stroke();
      ctx.restore();
    }
    if (this.lightningAlpha > 0.01) {
      ctx.fillStyle = '#D2E4FF';
      ctx.globalAlpha = this.lightningAlpha * 0.36;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
    }

    // 3c. Abyssal Eye radial sub-hull flash & post-leap lens water droplets
    if (this.abyssalEyeStep.flashAlpha > 0.01) {
      const fa = this.abyssalEyeStep.flashAlpha;
      const wy = this.sampleOceanY(this.abyssalFlashOrigin.x, this.abyssalFlashOrigin.z);
      const sp = this.projectToScreen(this.abyssalFlashOrigin.x, wy + 0.4, this.abyssalFlashOrigin.z);
      if (sp.visible) {
        const rad = (120 + (1 - fa) * 210) * glowScale;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = fa;
        this.drawGlowHalo(
          sp.x,
          sp.y,
          rad,
          'rgba(220, 255, 255, 0.88)',
          'rgba(98, 242, 255, 0.56)',
        );
        ctx.strokeStyle = '#C3FCFF';
        ctx.globalAlpha = fa * 0.85;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.ellipse(sp.x, sp.y, rad * 0.82, rad * 0.44, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
    if (this.abyssalEyeStep.splashAlpha > 0.01 && !this.reduceEffects) {
      const sa = this.abyssalEyeStep.splashAlpha;
      const slide = (1 - sa) * 26;
      ctx.save();
      ctx.fillStyle = '#AAE8FF';
      ctx.globalAlpha = sa * 0.24;
      ctx.beginPath();
      for (const drop of this.abyssalSplashDrops) {
        const dx = drop.nx * w;
        const dy = drop.ny * h + slide;
        ctx.moveTo(dx, dy - drop.r * 1.45);
        ctx.quadraticCurveTo(dx + drop.r * 1.05, dy + drop.r * 0.15, dx, dy + drop.r);
        ctx.quadraticCurveTo(dx - drop.r * 1.05, dy + drop.r * 0.15, dx, dy - drop.r * 1.45);
      }
      ctx.fill();

      ctx.fillStyle = '#F5FDFF';
      ctx.globalAlpha = sa * 0.52;
      ctx.beginPath();
      for (const drop of this.abyssalSplashDrops) {
        const dx = drop.nx * w;
        const dy = drop.ny * h + slide;
        const hr = Math.max(1.0, drop.r * 0.24);
        const hx = dx - drop.r * 0.25;
        const hy = dy + drop.r * 0.15;
        ctx.moveTo(hx + hr, hy);
        ctx.arc(hx, hy, hr, 0, Math.PI * 2);
      }
      ctx.fill();

      ctx.strokeStyle = '#CDF5FF';
      ctx.globalAlpha = sa * 0.22;
      ctx.lineWidth = 1.0;
      const streakFactor = 0.35 + sa * 0.65;
      ctx.beginPath();
      for (const drop of this.abyssalSplashDrops) {
        const dx = drop.nx * w;
        const dy = drop.ny * h + slide;
        ctx.moveTo(dx, dy - drop.r * 1.3);
        ctx.lineTo(dx, dy - drop.r * 1.3 - drop.streakLen * streakFactor);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 4. Floating enemy HP bars, attack telegraphs, boarding brackets & combat text
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      const ey = enemy.surfaceY;
      const boardable =
        this.mode === 'playing' &&
        enemy.archetype !== 'seafort' &&
        enemy.archetype !== 'kraken' &&
        canBoardEnemy(
          this.ship.x,
          this.ship.z,
          enemy.x,
          enemy.z,
          enemy.hp,
          enemy.maxHp,
          enemy.sailDebuffTimer,
          enemy.isBoss ? 17.0 : 14.5,
        );

      if (enemy.telegraphTimer > 0.05) {
        const dangerPos = this.projectToScreen(enemy.x, ey + 2.2 * enemy.scale, enemy.z);
        if (dangerPos.visible) {
          const pulse = 1 + Math.sin(this.elapsed * 28) * 0.14;
          const r = (20 + enemy.telegraphTimer * 10) * enemy.scale * pulse;
          ctx.strokeStyle = '#FF4836';
          ctx.globalAlpha = 0.45 + enemy.telegraphTimer * 0.5;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.ellipse(dangerPos.x, dangerPos.y, r, r * 0.58, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }

      if (boardable) {
        const bp = this.projectToScreen(enemy.x, ey + 2.6 * enemy.scale, enemy.z);
        if (bp.visible) {
          const rot = this.elapsed * 1.9;
          const size = 20 * enemy.scale;
          ctx.setTransform(1, 0, 0, 1, bp.x, bp.y);
          ctx.rotate(rot);
          ctx.strokeStyle = 'rgba(255, 214, 112, 0.94)';
          ctx.lineWidth = 2.4;
          ctx.strokeRect(-size * 0.5, -size * 0.5, size, size);
          ctx.setTransform(1, 0, 0, 1, 0, 0);
        }
      }

      const showShield = (enemy.archetype === 'wraith' || enemy.archetype === 'kraken') && !enemy.shieldBroken;
      if (enemy.hp >= enemy.maxHp && !showShield) continue;
      const sp = this.projectToScreen(enemy.x, ey + (enemy.isBoss ? 12.2 : 8.8), enemy.z);
      if (!sp.visible) continue;
      const barW = enemy.isBoss || enemy.archetype === 'kraken' ? 86 : 54;
      const ratio = Math.max(0, enemy.hp / enemy.maxHp);
      ctx.fillStyle = 'rgba(7, 11, 24, 0.78)';
      ctx.fillRect(sp.x - barW / 2 - 1, sp.y - 1, barW + 2, 7);
      ctx.fillStyle = showShield ? '#62F2FF' : enemy.isBoss ? '#F4C97A' : '#D94336';
      ctx.fillRect(sp.x - barW / 2, sp.y, barW * ratio, 5);
    }

    // Escort Convoy emerald HP bar
    if (this.escortConvoy && this.escortConvoy.alive) {
      const cy = this.sampleOceanY(this.escortConvoy.x, this.escortConvoy.z);
      const cp = this.projectToScreen(this.escortConvoy.x, cy + 8.6, this.escortConvoy.z);
      if (cp.visible) {
        const barW = 62;
        const ratio = Math.max(0, this.escortConvoy.hp / this.escortConvoy.maxHp);
        ctx.fillStyle = 'rgba(7, 11, 24, 0.8)';
        ctx.fillRect(cp.x - barW / 2 - 1, cp.y - 1, barW + 2, 7);
        ctx.fillStyle = '#54F2A8';
        ctx.fillRect(cp.x - barW / 2, cp.y, barW * ratio, 5);
      }
    }

    // Offscreen directional threat chevrons for offscreen alive enemies
    if (this.mode === 'playing') {
      const cxV = w * 0.5;
      const cyV = h * 0.5;
      let usedChevronXform = false;
      for (const enemy of this.enemies) {
        if (!enemy.alive) continue;
        const sp = this.projectToScreen(enemy.x, 3.0, enemy.z);
        if (sp.visible && sp.x >= 24 && sp.x <= w - 24 && sp.y >= 96 && sp.y <= h - 108) {
          continue;
        }
        const dx = sp.visible ? sp.x - cxV : -(sp.x - cxV);
        const dy = sp.visible ? sp.y - cyV : -(sp.y - cyV);
        const ang = Math.atan2(dy, dx);
        const rx = Math.max(34, Math.min(w - 34, cxV + Math.cos(ang) * (w * 0.44)));
        const ry = Math.max(106, Math.min(h - 114, cyV + Math.sin(ang) * (h * 0.39)));
        ctx.setTransform(1, 0, 0, 1, rx, ry);
        ctx.rotate(ang);
        ctx.fillStyle = enemy.isBoss ? 'rgba(255, 184, 77, 0.88)' : 'rgba(255, 86, 68, 0.78)';
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(-5, -5);
        ctx.lineTo(-2, 0);
        ctx.lineTo(-5, 5);
        ctx.closePath();
        ctx.fill();
        usedChevronXform = true;
      }
      if (usedChevronXform) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
      }
    }

    if (this.floatingTexts.length > 0) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(5, 8, 20, 0.92)';
      let lastFontPx = -1;
      for (const ft of this.floatingTexts) {
        const sp = this.projectToScreen(ft.x, ft.y, ft.z);
        if (!sp.visible) continue;
        ctx.globalAlpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
        const fontPx = Math.round(19 * ft.scale);
        if (fontPx !== lastFontPx) {
          lastFontPx = fontPx;
          let fontStr = this.floatingFontCache.get(fontPx);
          if (!fontStr) {
            fontStr = `800 ${fontPx}px 'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif`;
            this.floatingFontCache.set(fontPx, fontStr);
          }
          ctx.font = fontStr;
        }
        ctx.strokeText(ft.text, sp.x, sp.y);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, sp.x, sp.y);
      }
      ctx.restore();
    }

    // 5. Nautical Tactical Radar (during active voyage)
    if (this.mode === 'playing') {
      this.renderTacticalRadar(ctx, w, h);
    }
  }

  private renderBroadsideAimArcs(ctx: CanvasRenderingContext2D): void {
    const crestScore = this.cachedCrestScore;
    const effectiveCrestThreshold = Math.max(
      0.32,
      this.seaParams.crestThreshold + this.playerStats.crestThresholdOffset,
    );
    const crestActive = this.abilities.stormWakeTimer > 0 || crestScore >= effectiveCrestThreshold;

    const portLocked = this.cachedPortInArc;
    const stbdLocked = this.cachedStbdInArc;

    const rInner = 4.0;
    const rOuter = 22;
    const halfAngle = 0.42;
    const steps = 12;

    for (let sideIdx = 0; sideIdx < 2; sideIdx += 1) {
      const side = sideIdx === 0 ? -1 : 1;
      const locked = side === -1 ? portLocked : stbdLocked;
      const cd = side === -1 ? this.portCooldown : this.stbdCooldown;
      const ready = cd <= 0.05;
      const sideX = side * Math.cos(this.ship.heading);
      const sideZ = side * Math.sin(this.ship.heading);

      const ptsOuter = this.aimPtsOuter;
      const ptsInner = this.aimPtsInner;
      let validCount = 0;
      let allVisible = true;

      for (let i = 0; i <= steps; i += 1) {
        const theta = -halfAngle + (i / steps) * (halfAngle * 2);
        const c = Math.cos(theta);
        const s = Math.sin(theta);
        const dx = sideX * c - sideZ * s;
        const dz = sideX * s + sideZ * c;

        const ox = this.ship.x + dx * rOuter;
        const oz = this.ship.z + dz * rOuter;
        const oy = this.sampleOceanY(ox, oz) + 0.16;
        const po = this.projectToScreen(ox, oy, oz, this.tmpScreenPtA);

        const ix = this.ship.x + dx * rInner;
        const iz = this.ship.z + dz * rInner;
        const iy = this.sampleOceanY(ix, iz) + 0.16;
        const pi = this.projectToScreen(ix, iy, iz, this.tmpScreenPtB);

        if (!po.visible || !pi.visible) {
          allVisible = false;
          break;
        }
        ptsOuter[validCount].x = po.x;
        ptsOuter[validCount].y = po.y;
        ptsInner[validCount].x = pi.x;
        ptsInner[validCount].y = pi.y;
        validCount += 1;
      }

      if (!allVisible || validCount < 2) continue;

      ctx.beginPath();
      ctx.moveTo(ptsInner[0].x, ptsInner[0].y);
      for (let i = 0; i < validCount; i += 1) {
        ctx.lineTo(ptsOuter[i].x, ptsOuter[i].y);
      }
      for (let i = validCount - 1; i >= 0; i -= 1) {
        ctx.lineTo(ptsInner[i].x, ptsInner[i].y);
      }
      ctx.closePath();

      const fillAlpha = locked
        ? ready
          ? crestActive
            ? 0.2
            : 0.14
          : 0.06
        : ready
          ? crestActive
            ? 0.08
            : 0.045
          : 0.02;
      ctx.fillStyle = locked ? '#FFC252' : crestActive ? '#F4C97A' : '#7BD2FF';
      ctx.globalAlpha = fillAlpha;
      ctx.fill();
      ctx.globalAlpha = 1;

      if (!locked) {
        ctx.setLineDash(NavalGymScene.DASH_AIM);
      }
      ctx.lineWidth = locked ? 2.1 : 1.25;
      ctx.strokeStyle = locked
        ? ready
          ? 'rgba(255, 214, 112, 0.78)'
          : 'rgba(255, 176, 82, 0.36)'
        : ready
          ? crestActive
            ? 'rgba(255, 212, 128, 0.36)'
            : 'rgba(130, 212, 255, 0.24)'
          : 'rgba(130, 168, 210, 0.12)';
      ctx.beginPath();
      ctx.moveTo(ptsInner[0].x, ptsInner[0].y);
      ctx.lineTo(ptsOuter[0].x, ptsOuter[0].y);
      for (let i = 1; i < validCount; i += 1) {
        ctx.lineTo(ptsOuter[i].x, ptsOuter[i].y);
      }
      ctx.lineTo(ptsInner[validCount - 1].x, ptsInner[validCount - 1].y);
      ctx.stroke();
      if (!locked) {
        ctx.setLineDash(NavalGymScene.DASH_EMPTY);
      }
    }
  }

  private drawRadarSecretGlint(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    scale: number,
    sx: number,
    sz: number,
    color: string,
  ): void {
    const dx = sx - this.ship.x;
    const dz = sz - this.ship.z;
    if (dx * dx + dz * dz > 4096) return;
    const gx = cx + sx * scale;
    const gy = cy + sz * scale;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(gx, gy - 4);
    ctx.lineTo(gx + 3, gy);
    ctx.lineTo(gx, gy + 4);
    ctx.lineTo(gx - 3, gy);
    ctx.closePath();
    ctx.fill();
  }

  private renderTacticalRadar(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const { cx, cy, radius, scale } = this.getRadarGeometry(w, h);

    ctx.save();
    // Static obsidian chart disc + range rings + crosshairs cached in an offscreen canvas
    const dialSize = Math.ceil((radius + 4) * 2);
    if (!this.radarStaticCanvas || this.radarStaticRadius !== radius) {
      const off = document.createElement('canvas');
      off.width = dialSize;
      off.height = dialSize;
      const octx = off.getContext('2d');
      if (octx) {
        const oc = dialSize * 0.5;
        const bgGrad = octx.createRadialGradient(oc, oc - radius * 0.25, 2, oc, oc, radius);
        bgGrad.addColorStop(0, 'rgba(18, 28, 62, 0.86)');
        bgGrad.addColorStop(1, 'rgba(5, 8, 20, 0.92)');
        octx.fillStyle = bgGrad;
        octx.beginPath();
        octx.arc(oc, oc, radius, 0, Math.PI * 2);
        octx.fill();

        octx.strokeStyle = 'rgba(244, 201, 122, 0.55)';
        octx.lineWidth = 1.6;
        octx.stroke();

        octx.strokeStyle = 'rgba(244, 201, 122, 0.16)';
        octx.lineWidth = 1;
        octx.beginPath();
        octx.arc(oc, oc, radius * 0.55, 0, Math.PI * 2);
        octx.stroke();

        octx.beginPath();
        octx.moveTo(oc - radius + 4, oc);
        octx.lineTo(oc + radius - 4, oc);
        octx.moveTo(oc, oc - radius + 4);
        octx.lineTo(oc, oc + radius - 4);
        octx.stroke();
      }
      this.radarStaticCanvas = off;
      this.radarStaticRadius = radius;
    }
    ctx.drawImage(this.radarStaticCanvas, cx - dialSize * 0.5, cy - dialSize * 0.5);

    // Clip objects cleanly inside chart circle
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 2, 0, Math.PI * 2);
    ctx.clip();

    // Trade Wind Gust corridor ring & Storm Eye zone on radar
    if (this.windGust && this.mode === 'playing') {
      const gx = cx + this.windGust.x * scale;
      const gy = cy + this.windGust.z * scale;
      ctx.strokeStyle = 'rgba(123, 224, 255, 0.72)';
      ctx.fillStyle = 'rgba(84, 210, 255, 0.16)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(gx, gy, Math.max(4, this.windGust.radius * scale), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    if (this.stormEyeZone && this.mode === 'playing') {
      const sx = cx + this.stormEyeZone.x * scale;
      const sy = cy + this.stormEyeZone.z * scale;
      ctx.strokeStyle = 'rgba(84, 242, 168, 0.85)';
      ctx.fillStyle = 'rgba(84, 242, 168, 0.14)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(5, 22 * scale), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Headland reefs (single batched path)
    if (this.headlandObstacles.length > 0) {
      ctx.fillStyle = 'rgba(148, 166, 198, 0.65)';
      ctx.beginPath();
      for (const obs of this.headlandObstacles) {
        const rx = cx + obs.x * scale;
        const ry = cy + obs.z * scale;
        const r = Math.max(2.5, obs.radius * scale);
        ctx.moveTo(rx + r, ry);
        ctx.arc(rx, ry, r, 0, Math.PI * 2);
      }
      ctx.fill();
    }

    // Whirlpools (cyan spiral vector icon)
    ctx.strokeStyle = 'rgba(110, 210, 255, 0.85)';
    ctx.lineWidth = 1.3;
    const wpA0 = this.elapsed * 2;
    for (const wp of this.whirlpools) {
      const wx = cx + wp.x * scale;
      const wy = cy + wp.z * scale;
      ctx.beginPath();
      ctx.arc(wx, wy, 4.6, wpA0, wpA0 + Math.PI * 1.45);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(wx, wy, 2.3, wpA0 + 1.2, wpA0 + 1.2 + Math.PI * 1.3);
      ctx.stroke();
    }

    // Subtle proximity shimmer for undiscovered Secret Quests (< 64m)
    const glintPulse = 0.55 + 0.45 * Math.sin(this.elapsed * 5.2);
    ctx.globalAlpha = glintPulse;
    if (this.lighthouseRelic && !this.lighthouseRelic.collected) {
      this.drawRadarSecretGlint(ctx, cx, cy, scale, this.lighthouseRelic.x, this.lighthouseRelic.z, '#FFE082');
    }
    if (!this.triggeredSecrets.has('shoals')) {
      for (const spot of this.shoalSpots) {
        if (!this.litShoalIndices.has(spot.index)) {
          this.drawRadarSecretGlint(ctx, cx, cy, scale, spot.x, spot.z, '#FFD27D');
        }
      }
    }
    if (!this.triggeredSecrets.has('maelstrom')) {
      for (const wp of this.whirlpools) {
        this.drawRadarSecretGlint(ctx, cx, cy, scale, wp.x, wp.z, '#7BE0FF');
      }
    }
    if (this.beamBellProp && !this.beamBellProp.completed) {
      this.drawRadarSecretGlint(ctx, cx, cy, scale, this.beamBellProp.x, this.beamBellProp.z, '#6CE8D6');
    }
    if (this.fogHulkProp && !this.fogHulkProp.completed) {
      this.drawRadarSecretGlint(ctx, cx, cy, scale, this.fogHulkProp.x, this.fogHulkProp.z, '#54F2A8');
    }
    if (this.stormBuoyProp && !this.stormBuoyProp.completed) {
      this.drawRadarSecretGlint(ctx, cx, cy, scale, this.stormBuoyProp.x, this.stormBuoyProp.z, '#9CE6FF');
    }
    if (this.reefChestProp && !this.reefChestProp.completed) {
      this.drawRadarSecretGlint(ctx, cx, cy, scale, this.reefChestProp.x, this.reefChestProp.z, '#3EF09C');
    }
    if (!this.triggeredSecrets.has('shadowStrait')) {
      for (const sb of this.shadowStraitBuoys) {
        if (!this.litShadowStraitIndices.has(sb.index)) {
          this.drawRadarSecretGlint(ctx, cx, cy, scale, sb.x, sb.z, '#5CE8D8');
        }
      }
    }
    if (this.stormRiftProp && !this.stormRiftProp.completed) {
      this.drawRadarSecretGlint(ctx, cx, cy, scale, this.stormRiftProp.x, this.stormRiftProp.z, '#FFE082');
    }
    ctx.globalAlpha = 1;

    // Barrels & loot crates (gold crates drawn as mini chests)
    for (const prop of this.floatingProps) {
      if (!prop.alive) continue;
      const px = cx + prop.x * scale;
      const py = cy + prop.z * scale;
      if (prop.kind === 'gold') {
        ctx.fillStyle = '#FFD257';
        ctx.fillRect(px - 2.4, py - 1.8, 4.8, 3.6);
        ctx.fillStyle = '#8C5216';
        ctx.fillRect(px - 2.4, py - 0.3, 4.8, 0.8);
      } else {
        ctx.fillStyle =
          prop.kind === 'barrel' ? '#FF7D4D' : prop.kind === 'repair' ? '#54F2A8' : '#7BE0FF';
        ctx.fillRect(px - 1.6, py - 1.6, 3.2, 3.2);
      }
    }

    // Drifting Wreckage clusters (Gold Chest vector icon)
    for (const ws of this.wreckageSites) {
      if (!ws.active) continue;
      const wx = cx + ws.x * scale;
      const wy = cy + ws.z * scale;
      ctx.fillStyle = '#FFD257';
      ctx.fillRect(wx - 3.2, wy - 2.4, 6.4, 4.8);
      ctx.strokeStyle = '#6B3B0C';
      ctx.lineWidth = 1;
      ctx.strokeRect(wx - 3.2, wy - 2.4, 6.4, 4.8);
      ctx.fillStyle = '#FFF7D6';
      ctx.fillRect(wx - 0.8, wy - 0.6, 1.6, 1.4);
    }

    // Floating Armed Sea-Mine Buoys (batched crosshairs + crimson cores)
    if (this.floatingMines.length > 0) {
      ctx.strokeStyle = '#FF7B54';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (const fm of this.floatingMines) {
        if (!fm.alive) continue;
        const fx = cx + fm.x * scale;
        const fy = cy + fm.z * scale;
        ctx.moveTo(fx - 2.8, fy);
        ctx.lineTo(fx + 2.8, fy);
        ctx.moveTo(fx, fy - 2.8);
        ctx.lineTo(fx, fy + 2.8);
      }
      ctx.stroke();

      ctx.fillStyle = '#FF4238';
      ctx.beginPath();
      for (const fm of this.floatingMines) {
        if (!fm.alive) continue;
        const fx = cx + fm.x * scale;
        const fy = cy + fm.z * scale;
        ctx.moveTo(fx + 1.8, fy);
        ctx.arc(fx, fy, 1.8, 0, Math.PI * 2);
      }
      ctx.fill();
    }

    // Neutral Floating Merchant Brig (emerald-gold diamond badge)
    if (this.merchantSite && this.merchantSite.active) {
      const mx = cx + this.merchantSite.x * scale;
      const my = cy + this.merchantSite.z * scale;
      ctx.fillStyle = '#54F2A8';
      ctx.strokeStyle = '#FFE082';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(mx, my - 4.2);
      ctx.lineTo(mx + 3.8, my);
      ctx.lineTo(mx, my + 4.2);
      ctx.lineTo(mx - 3.8, my);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Treasure X spot on radar
    if (this.treasureSpot && !this.treasureSpot.collected) {
      const tx = cx + this.treasureSpot.x * scale;
      const ty = cy + this.treasureSpot.z * scale;
      ctx.strokeStyle = '#FFE082';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(tx - 3.2, ty - 3.2);
      ctx.lineTo(tx + 3.2, ty + 3.2);
      ctx.moveTo(tx + 3.2, ty - 3.2);
      ctx.lineTo(tx - 3.2, ty + 3.2);
      ctx.stroke();
    }

    // Escort Convoy Brig (emerald-white diamond badge)
    if (this.escortConvoy && this.escortConvoy.alive) {
      const ex = cx + this.escortConvoy.x * scale;
      const ey = cy + this.escortConvoy.z * scale;
      ctx.fillStyle = '#54F2A8';
      ctx.strokeStyle = '#FFF7E6';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(ex, ey - 3.8);
      ctx.lineTo(ex + 3.2, ey);
      ctx.lineTo(ex, ey + 3.8);
      ctx.lineTo(ex - 3.2, ey);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Mortar warning rings on radar (single batched stroke)
    if (this.mortarZones.length > 0) {
      ctx.strokeStyle = 'rgba(217, 140, 255, 0.85)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (const mz of this.mortarZones) {
        const mx = cx + mz.x * scale;
        const my = cy + mz.z * scale;
        const mr = Math.max(2.6, mz.radius * scale);
        ctx.moveTo(mx + mr, my);
        ctx.arc(mx, my, mr, 0, Math.PI * 2);
      }
      ctx.stroke();
    }

    // Enemy vessels color-coded by archetype + Skull vector icons for Boss / Kraken
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      const ex = cx + enemy.x * scale;
      const ey = cy + enemy.z * scale;
      if (enemy.isBoss || enemy.archetype === 'kraken') {
        const col = enemy.archetype === 'kraken' ? '#62F2FF' : '#FFD257';
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(ex, ey - 0.8, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(ex - 2.0, ey + 1.4, 4.0, 2.2);
        ctx.fillStyle = '#090D1F';
        ctx.fillRect(ex - 1.7, ey - 1.6, 1.2, 1.3);
        ctx.fillRect(ex + 0.5, ey - 1.6, 1.2, 1.3);
      } else {
        ctx.fillStyle =
          enemy.archetype === 'seafort'
            ? '#F4A261'
            : enemy.archetype === 'wraith'
              ? '#7BE0FF'
              : enemy.archetype === 'fireship'
                ? '#FF8B2E'
                : enemy.archetype === 'mortar'
                  ? '#C76BFF'
                  : enemy.archetype === 'healer'
                    ? '#3EF09C'
                    : '#FF4D42';
        ctx.beginPath();
        ctx.arc(ex, ey, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const plX = cx + Math.max(-radius + 6, Math.min(radius - 6, this.ship.x * scale));
    const plY = cy + Math.max(-radius + 6, Math.min(radius - 6, this.ship.z * scale));

    // Plotted Course Waypoint (dashed golden route + pulsing crosshair)
    if (this.courseWaypoint) {
      const wpx = cx + Math.max(-radius + 5, Math.min(radius - 5, this.courseWaypoint.x * scale));
      const wpy = cy + Math.max(-radius + 5, Math.min(radius - 5, this.courseWaypoint.z * scale));
      ctx.setLineDash(NavalGymScene.DASH_WAYPOINT);
      ctx.strokeStyle = 'rgba(255, 210, 112, 0.82)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(plX, plY);
      ctx.lineTo(wpx, wpy);
      ctx.stroke();
      ctx.setLineDash(NavalGymScene.DASH_EMPTY);
      const pulse = 3.2 + Math.sin(this.elapsed * 6) * 0.9;
      ctx.strokeStyle = '#FFE082';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(wpx, wpy, pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#FFD257';
      ctx.beginPath();
      ctx.arc(wpx, wpy, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player vessel chevron at real world coords
    ctx.translate(plX, plY);
    ctx.rotate(this.ship.heading);
    ctx.fillStyle = '#FFF7E6';
    ctx.beginPath();
    ctx.moveTo(0, -4.5);
    ctx.lineTo(3.4, 3.5);
    ctx.lineTo(0, 1.8);
    ctx.lineTo(-3.4, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private emitHud(): void {
    const { pointOfSail } = computeWindEfficiency(
      this.ship.heading,
      this.seaParams.windAngle,
      this.playerStats.headwindBoost,
    );
    const crestScore = this.cachedCrestScore;
    const effectiveCrestThreshold = Math.max(
      0.32,
      this.seaParams.crestThreshold + this.playerStats.crestThresholdOffset,
    );
    let boss: EnemyShip | null = null;
    for (let i = 0; i < this.enemies.length; i += 1) {
      const e = this.enemies[i];
      if (e.isBoss && e.alive) {
        boss = e;
        break;
      }
    }
    const boardTarget = this.mode === 'playing' ? this.findBoardableEnemy() : null;

    let offscreenTarget: OffscreenTargetIndicator | null = null;
    if (this.mode === 'playing') {
      let focusEnemy = boss;
      let focusDistSq = Infinity;
      if (focusEnemy) {
        const fdx = focusEnemy.x - this.ship.x;
        const fdz = focusEnemy.z - this.ship.z;
        focusDistSq = fdx * fdx + fdz * fdz;
      } else {
        for (const enemy of this.enemies) {
          if (!enemy.alive) continue;
          const edx = enemy.x - this.ship.x;
          const edz = enemy.z - this.ship.z;
          const dSq = edx * edx + edz * edz;
          if (dSq < focusDistSq) {
            focusDistSq = dSq;
            focusEnemy = enemy;
          }
        }
      }
      if (focusEnemy) {
        this.tmpVec.set(focusEnemy.x, 3.2, focusEnemy.z).project(this.camera);
        const w = Math.max(1, this.vfxCanvas.width);
        const h = Math.max(1, this.vfxCanvas.height);
        const inFront = this.tmpVec.z >= -1 && this.tmpVec.z <= 1;
        const sx = (this.tmpVec.x * 0.5 + 0.5) * w;
        const sy = (-this.tmpVec.y * 0.5 + 0.5) * h;
        const topSafe = h < 520 ? Math.round(h * 0.16) : w < 768 ? 96 : 112;
        const bottomSafe = h < 520 ? Math.round(h * 0.28) : w < 768 ? 148 : 118;
        const sideMargin = w < 768 ? 28 : 38;
        const edge = computeOffscreenEdgeMarker(sx, sy, inFront, w, h, topSafe, bottomSafe, sideMargin);
        if (edge.visible) {
          offscreenTarget = {
            xPct: edge.xPct,
            yPct: edge.yPct,
            angleDeg: edge.angleDeg,
            distMeters: Math.round(Math.sqrt(focusDistSq)),
            isBoss: focusEnemy.isBoss,
          };
        }
      }
    }

    const portTargetInArc = this.mode === 'playing' ? this.cachedPortInArc : false;
    const stbdTargetInArc = this.mode === 'playing' ? this.cachedStbdInArc : false;

    const quantStep = (v: number, step: number): number => Math.round(v / step) * step;

    const nextHud: HudSnapshot = {
      speedKnots: Number((this.ship.speed * 1.65).toFixed(1)),
      windSpeedKnots: Math.round(this.seaParams.windSpeed * 1.45),
      sailLevel: this.ship.sailLevel,
      headingRad: quantStep(this.ship.heading, 0.005),
      windAngleRad: quantStep(this.seaParams.windAngle, 0.005),
      pointOfSail,
      crestScore: Math.round(crestScore * 100) * 0.01,
      crestReady: crestScore >= effectiveCrestThreshold,
      ammo: this.ammo,
      portCooldown: this.portCooldown > 0 ? quantStep(this.portCooldown, 0.05) : 0,
      stbdCooldown: this.stbdCooldown > 0 ? quantStep(this.stbdCooldown, 0.05) : 0,
      portTargetInArc,
      stbdTargetInArc,
      surgeCooldown: this.ship.surgeCooldown > 0 ? quantStep(this.ship.surgeCooldown, 0.05) : 0,
      hullHp: Math.round(this.hullHp * 10) * 0.1,
      hullMaxHp: this.hullMaxHp,
      sunkCount: this.sunkCount,
      targetShips: this.targetShips,
      score: this.score,
      wave: this.wave,
      act: this.act,
      playMode: this.playMode,
      weather: this.weather,
      activeOfficers: this.activeOfficers,
      activeContracts: this.activeContracts,
      bossKey: ACT_SPECS[this.act].bossKey,
      runDoubloonsBonus: this.runDoubloonsBonus,
      boardedCount: this.boardedCount,
      canBoard: Boolean(boardTarget),
      bossHp: boss ? Math.max(0, Math.round(boss.hp)) : null,
      bossMaxHp: boss ? boss.maxHp : null,
      bossEnraged: Boolean(boss?.bossEnraged),
      callout: this.callout || this.t().calloutDefault,
      calloutSpeaker: this.calloutSpeaker,
      harpoonCooldown: this.abilities.harpoonCooldown > 0 ? quantStep(this.abilities.harpoonCooldown, 0.05) : 0,
      harpoonActive: this.abilities.harpoonActiveTimer > 0 && this.abilities.harpoonTargetId !== null,
      smokeCooldown: this.abilities.smokeCooldown > 0 ? quantStep(this.abilities.smokeCooldown, 0.05) : 0,
      smokeActive: this.abilities.smokeTimer > 0,
      stormRage: Math.round(this.abilities.stormRage),
      stormWakeActive: this.abilities.stormWakeTimer > 0,
      stormWakeTimer: this.abilities.stormWakeTimer > 0 ? quantStep(this.abilities.stormWakeTimer, 0.05) : 0,
      comboStreak: this.comboStreak,
      comboTimer: this.comboTimer > 0 ? quantStep(this.comboTimer, 0.05) : 0,
      reloadMaxTime: this.playerStats.reloadTime,
      offscreenTarget,
      morale: Math.round(this.morale),
      mineCooldown: this.mineCooldown > 0 ? quantStep(this.mineCooldown, 0.05) : 0,
      shipClass: this.shipClass,
      equippedFigurehead: this.equippedFigurehead,
      equippedHullModule: this.equippedHullModule,
      milesSailed: Number(this.milesSailed.toFixed(1)),
      shotsFired: this.shotsFired,
      shotsHit: this.shotsHit,
      monstersSunk: this.monstersSunk,
      bestiaryKillsInRun: this.bestiaryKillsInRun,
      nearbyInteract: this.mode === 'playing' ? (this.getNearbyInteractKind()?.kind ?? null) : null,
      activeEncounterModal: this.activeEncounterModal,
      merchantBuffs: this.merchantBuffs,
      fleetCharmBought: this.fleetCharmBought,
      rogueWaveActive: this.rogueWave.active,
      waypointDistMeters: this.courseWaypoint
        ? Math.round(Math.hypot(this.courseWaypoint.x - this.ship.x, this.courseWaypoint.z - this.ship.z))
        : null,
      surgeonActive: this.activeOfficers.includes('surgeon'),
      equippedCrest: this.equippedCrest,
      activeRelics: this.activeRelics,
      activeMutators: this.activeMutators,
      routeChoices: this.routeChoices,
      mutatorChoices: this.mutatorChoices,
      convoyHp: this.escortConvoy?.alive ? Math.max(0, Math.round(this.escortConvoy.hp)) : null,
      convoyMaxHp: this.escortConvoy?.alive ? this.escortConvoy.maxHp : null,
      treasureDistMeters:
        this.treasureSpot && !this.treasureSpot.collected
          ? Math.round(Math.hypot(this.treasureSpot.x - this.ship.x, this.treasureSpot.z - this.ship.z))
          : null,
      treasureBearingDeg:
        this.treasureSpot && !this.treasureSpot.collected
          ? computeCompassBearingDeg(this.ship.x, this.ship.z, this.treasureSpot.x, this.treasureSpot.z)
          : null,
      windGustActive:
        this.mode === 'playing' && isInsideWindGust(this.ship.x, this.ship.z, this.windGust),
      vortexBoostActive: this.vortexBoostTimer > 0,
      waveBounty: this.waveBounty,
      activeSeaId: this.activeSeaId,
      ngPlusActive: this.ngPlusActive,
      generatedContract: this.activeGeneratedContract,
      contractProgress: this.contractProgress,
      contractTarget: this.activeGeneratedContract?.targetCount ?? 0,
      contractTimedRemainingSec: this.contractTimedRemainingSec,
      tideState: this.tideState,
      frostFreezeSec: Number(this.frostFreezeSec.toFixed(1)),
      wingSailCooldown: Number(this.wingSailCooldown.toFixed(1)),
      activeTavernOfficers: this.activeTavernOfficers,
      activeSynergies: this.cachedSynergies,
      canCalmRitual:
        this.mode === 'playing' &&
        (this.ship.sailLevel === 0 || this.weather === 'calm') &&
        this.calmRitualCooldown <= 0,
      calmRitualResult: this.calmRitualResult,
      vexmoreAllyCooldown: this.vexmoreAlly
        ? Math.max(0, Number(this.vexmoreAlly.fireTimer.toFixed(1)))
        : null,
      bossPhase: boss?.bossPhase3 ? 3 : boss?.bossEnraged ? 2 : 1,
      doubleBroadsideCooldown:
        this.abilities.doubleBroadsideCooldown > 0
          ? quantStep(this.abilities.doubleBroadsideCooldown, 0.05)
          : 0,
      doubleBroadsideRecoilTimer:
        this.abilities.doubleBroadsideRecoilTimer > 0
          ? quantStep(this.abilities.doubleBroadsideRecoilTimer, 0.05)
          : 0,
      doubleBroadsideSpreadPenalty: this.abilities.doubleBroadsideSpreadPenalty,
      hasSuspendedBattle: this.suspendedBattle !== null,
    };

    this.hudEmitTimer = 0;
    if (this.lastEmittedHud && areHudSnapshotsEqual(this.lastEmittedHud, nextHud)) {
      return;
    }
    this.lastEmittedHud = nextHud;
    this.onHudUpdate(nextHud);
  }

  public attachToMount(
    mountEl: HTMLElement,
    quality?: GraphicsQuality,
    onLoadingProgress?: (state: LoadingProgressState) => void,
  ): void {
    this.disposed = false;
    this.container = mountEl;
    if (onLoadingProgress) {
      this.onLoadingProgress = onLoadingProgress;
    }

    const w = Math.max(1, mountEl.clientWidth);
    const h = Math.max(1, mountEl.clientHeight);
    this.rendererPoolEntry = acquireThreeRenderer({
      width: w,
      height: h,
      bloomStrength: this.bloomStrength,
      scene: this.scene,
      camera: this.camera,
    });
    this.syncRendererPoolReferences(this.rendererPoolEntry);

    if (this.renderer.domElement.parentNode !== mountEl) {
      mountEl.appendChild(this.renderer.domElement);
    }
    if (this.vfxCanvas.parentNode !== mountEl) {
      mountEl.appendChild(this.vfxCanvas);
    }

    this.bindEvents();
    this.setGraphicsQuality(quality ?? this.graphicsQuality, true);

    if (!this.isFrameLoopActive()) {
      this.lastFrameMs = performance.now();
      this.scheduleNextFrame();
    }

    if (this.onLoadingProgress) {
      this.startWarmupPipeline();
    }
  }

  public detachForPool(): void {
    this.stopFrameLoop();
    this.unbindEvents();
    this.keys.clear();
    this.touchSteer = 0;
    this.draggingCamera = false;
    if (this.vfxCanvas.parentNode) {
      this.vfxCanvas.parentNode.removeChild(this.vfxCanvas);
    }
    releaseThreeRenderer(this.rendererPoolEntry);
  }

  public dispose(): void {
    this.disposed = true;
    this.stopFrameLoop();
    this.unbindEvents();
    this.playerMixer?.stopAllAction();
    if (this.playerBuilt?.visualBody) {
      this.playerMixer?.uncacheRoot(this.playerBuilt.visualBody);
    }
    this.playerMixer = null;
    this.playerAnimActions = {};
    if (this.vexmoreAlly) {
      this.removeAndDispose(this.vexmoreAlly.built.root);
      this.vexmoreAlly = null;
    }
    for (const ec of this.extraEscortConvoys) this.removeAndDispose(ec.built.root);
    this.extraEscortConvoys = [];
    for (const rn of this.retroSecretNodes) this.removeAndDispose(rn.built.group);
    this.retroSecretNodes = [];
    for (const dn of this.dlcSecretNodes) this.removeAndDispose(dn.built.group);
    this.dlcSecretNodes = [];
    for (const cn of this.contractPropNodes) this.removeAndDispose(cn.built.group);
    this.contractPropNodes = [];
    for (const e of this.enemies) this.removeAndDispose(e.built.root);
    this.enemies = [];
    for (const prop of this.floatingProps) this.removeAndDispose(prop.built.group);
    this.floatingProps = [];
    for (const h of this.headlands) this.removeAndDispose(h.group);
    this.headlands = [];
    for (const wp of this.whirlpools) this.removeAndDispose(wp.built.group);
    this.whirlpools = [];
    this.removeAndDispose(this.lighthouseRelic?.built.group);
    this.lighthouseRelic = null;
    this.removeAndDispose(this.beamBellProp?.built.group);
    this.beamBellProp = null;
    this.removeAndDispose(this.fogHulkProp?.built.group);
    this.fogHulkProp = null;
    this.removeAndDispose(this.stormBuoyProp?.built.group);
    this.stormBuoyProp = null;
    this.removeAndDispose(this.reefChestProp?.built.group);
    this.reefChestProp = null;
    this.removeAndDispose(this.castawaySwimmer?.built.group);
    this.castawaySwimmer = null;
    for (const sb of this.shadowStraitBuoys) this.removeAndDispose(sb.built.group);
    this.shadowStraitBuoys = [];
    this.removeAndDispose(this.stormRiftProp?.built.group);
    this.stormRiftProp = null;
    if (this.playerBuilt) {
      this.removeAndDispose(this.playerBuilt.root);
    }
    this.clearVfx();
    this.vfxCanvas.remove();
    this.releaseCanvasBackingStore(this.vfxCanvas);
    releaseThreeRenderer(this.rendererPoolEntry);
    if (this.parallaxEnv) this.removeAndDispose(this.parallaxEnv.group);
    this.seagullFlock?.dispose();
    this.dolphinPod?.dispose();
    this.atmosphericVfx?.dispose();
    this.speedSpray?.dispose();
    this.distantHorizon?.dispose();
    this.stormFrontVisual?.dispose();
    this.seaMesh?.geometry?.dispose();
    this.oceanCtrl?.material?.dispose();
    this.foamGeometry?.dispose();
    this.foamMaterial?.dispose();
    this.instBurstMesh?.dispose();
    this.instSplinterMesh?.dispose();
    this.instProjMesh?.dispose();
    this.instFlotsamMesh?.dispose();
    this.sharedBurstGeo.dispose();
    this.sharedSplinterGeo.dispose();
    this.sharedFlotsamGeo.dispose();
    this.instBurstMat?.dispose();
    this.instSplinterMat?.dispose();
    this.instProjMat?.dispose();
    this.instFlotsamMat?.dispose();
    this.sharedSmokeGeo.dispose();
    this.sharedMortarDiscGeo.dispose();
    this.sharedBallGeo.dispose();
    this.sharedMineKegGeo.dispose();
    this.sharedMineBandGeo.dispose();
    this.sharedMineEmberGeo.dispose();
    this.sharedMineKegMat.dispose();
    this.sharedMineBandMat.dispose();
    this.sharedBoltCoreGeo.dispose();
    this.sharedBoltGlowGeo.dispose();
    this.sharedBoltCoronaGeo.dispose();
    if (this.sunLight?.shadow.map) {
      this.sunLight.shadow.map.dispose();
      this.sunLight.shadow.map = null;
    }
    this.hemiLight?.dispose?.();
    this.sunLight?.dispose?.();
    this.moonRimLight?.dispose?.();
    this.flashLight?.dispose?.();
    if (this.krakenTentacle) {
      this.removeAndDispose(this.krakenTentacle.group);
      this.krakenTentacle = null;
    }
    if (this.harpoonTetherRig) {
      this.scene.remove(this.harpoonTetherRig.group);
      disposeHarpoonTetherRig(this.harpoonTetherRig);
      this.harpoonTetherRig = null;
    }
    for (const beacon of this.mortarBeaconPool) {
      this.scene.remove(beacon.mesh);
      beacon.mat.dispose();
    }
    this.mortarBeaconPool.length = 0;
    for (const sp of this.smokePuffPool) {
      this.scene.remove(sp.mesh);
      sp.mat.dispose();
    }
    this.smokePuffPool.length = 0;
    for (const bolt of this.lightningBoltPool) {
      this.disposeLightningBolt3D(bolt);
    }
    this.lightningBoltPool.length = 0;
    for (const bolt of this.lightningBolts3D) {
      this.disposeLightningBolt3D(bolt);
    }
    this.lightningBolts3D.length = 0;
    this.freeFloatingTextPool.length = 0;
    this.freeFlashRingPool.length = 0;
    this.freeWakeNodePool.length = 0;
    this.freeProjectileObjs.length = 0;
    this.freeProjSlots.length = 0;
    this.instBurstPool.length = 0;
    this.instSplinterPool.length = 0;
    this.foamPool.length = 0;
    this.floatingMines.length = 0;
    this.activeMines.length = 0;
    this.wreckageSites.length = 0;
    this.fallingBoulders.length = 0;
    this.mortarZones.length = 0;
    this.oilSlicks.length = 0;
    this.lightningArcs.length = 0;
    this.projectiles.length = 0;
    this.floatingTexts.length = 0;
    this.flashRings.length = 0;
    this.wakeNodes.length = 0;
    this.smokePuffs.length = 0;
    this.shoalSpots.length = 0;
    this.headlandObstacles.length = 0;
    this.mastTargetCandidates.length = 0;
    this.litShoalIndices.clear();
    this.litShadowStraitIndices.clear();
    this.triggeredSecrets.clear();
    this.enemyPairCooldowns.clear();
    this.keys.clear();
    this.lastEmittedHud = null;
    this.onLoadingProgress = undefined;
    this.envTexture = null;
    this.scene.environment = null;
    this.scene.clear();
    this.builtArenaKey = '';
    for (const pairMap of this.glowSpriteByPair.values()) {
      for (const spriteCanvas of pairMap.values()) {
        this.releaseCanvasBackingStore(spriteCanvas);
      }
    }
    this.glowSpriteByPair.clear();
    this.glowSpriteCount = 0;
    this.floatingFontCache.clear();
    this.cachedVigGrad = null;
    if (this.radarStaticCanvas) {
      this.releaseCanvasBackingStore(this.radarStaticCanvas);
      this.radarStaticCanvas = null;
    }
    this.assetManager.dispose();
    this.audio.dispose();
  }

  private releaseCanvasBackingStore(canvas: HTMLCanvasElement): void {
    canvas.width = 0;
    canvas.height = 0;
  }

  private disposeLightningBolt3D(bolt: PooledLightningBolt3D): void {
    this.scene.remove(bolt.group);
    bolt.coreMat.dispose();
    bolt.glowMat.dispose();
    bolt.coronaMat.dispose();
  }

  private getMastStrikeCandidates(): MastStrikeCandidate[] {
    this.mastTargetCandidates.length = 0;
    const w = Math.max(1, this.vfxCanvas.width);
    const h = Math.max(1, this.vfxCanvas.height);

    this.playerBuilt.mastTopTarget.getWorldPosition(this.tmpVec);
    const playerScreen = this.projectToScreen(this.tmpVec.x, this.tmpVec.y, this.tmpVec.z);
    this.mastTargetCandidates.push({
      id: 0,
      kind: 'player',
      x: this.ship.x,
      z: this.ship.z,
      mastTopY: this.tmpVec.y,
      sailLevel: this.ship.sailLevel,
      maxHp: this.hullMaxHp,
      inFrame:
        playerScreen.visible &&
        playerScreen.x >= 0 &&
        playerScreen.x <= w &&
        playerScreen.y >= 0 &&
        playerScreen.y <= h,
    });

    if (this.vexmoreAlly) {
      this.vexmoreAlly.built.mastTopTarget.getWorldPosition(this.tmpVec);
      const allyScreen = this.projectToScreen(this.tmpVec.x, this.tmpVec.y, this.tmpVec.z);
      this.mastTargetCandidates.push({
        id: -1,
        kind: 'ally',
        x: this.vexmoreAlly.x,
        z: this.vexmoreAlly.z,
        mastTopY: this.tmpVec.y,
        sailLevel: 1,
        maxHp: 220,
        inFrame:
          allyScreen.visible &&
          allyScreen.x >= 0 &&
          allyScreen.x <= w &&
          allyScreen.y >= 0 &&
          allyScreen.y <= h,
      });
    }

    for (const enemy of this.enemies) {
      if (!enemy.alive || enemy.archetype === 'seafort' || enemy.archetype === 'kraken') continue;
      enemy.built.mastTopTarget.getWorldPosition(this.tmpVec);
      const es = this.projectToScreen(this.tmpVec.x, this.tmpVec.y, this.tmpVec.z);
      this.mastTargetCandidates.push({
        id: enemy.id,
        kind: 'enemy',
        isBoss: enemy.isBoss,
        x: enemy.x,
        z: enemy.z,
        mastTopY: this.tmpVec.y,
        sailLevel: enemy.sailDebuffTimer > 0 ? 0.35 : 1,
        maxHp: enemy.maxHp,
        inFrame: es.visible && es.x >= 0 && es.x <= w && es.y >= 0 && es.y <= h,
      });
    }

    return this.mastTargetCandidates;
  }

  private getMastTargetShipHandle(
    kind: 'player' | 'enemy' | 'ally',
    enemyId: number | null,
  ): {
    built: BuiltShip;
    x: number;
    z: number;
    sailLevel: number;
    maxHp: number;
    enemy: EnemyShip | null;
  } | null {
    if (kind === 'player') {
      return {
        built: this.playerBuilt,
        x: this.ship.x,
        z: this.ship.z,
        sailLevel: this.ship.sailLevel,
        maxHp: this.hullMaxHp,
        enemy: null,
      };
    }
    if (kind === 'ally') {
      if (!this.vexmoreAlly) return null;
      return {
        built: this.vexmoreAlly.built,
        x: this.vexmoreAlly.x,
        z: this.vexmoreAlly.z,
        sailLevel: 1,
        maxHp: 220,
        enemy: null,
      };
    }
    const enemy = this.findAliveEnemyById(enemyId);
    if (!enemy) return null;
    return {
      built: enemy.built,
      x: enemy.x,
      z: enemy.z,
      sailLevel: enemy.sailDebuffTimer > 0 ? 0.35 : 1,
      maxHp: enemy.maxHp,
      enemy,
    };
  }

  private acquireLightningBolt3D(): PooledLightningBolt3D {
    const recycled = this.lightningBoltPool.pop();
    if (recycled) {
      recycled.coreMat.opacity = 0.96;
      recycled.glowMat.opacity = 0.62;
      recycled.coronaMat.opacity = 0.92;
      recycled.life = 0.28;
      recycled.maxLife = 0.28;
      recycled.group.visible = true;
      return recycled;
    }
    const group = new THREE.Group();
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xf4fcff,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0x5ed0ff,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const coronaMat = new THREE.MeshBasicMaterial({
      color: 0xc2f2ff,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const coronaMesh = new THREE.Mesh(this.sharedBoltCoronaGeo, coronaMat);
    group.add(coronaMesh);
    // 7 main trunk segments + 2 forked branches = 9 pre-allocated core/glow pairs
    const coreMeshes: THREE.Mesh[] = [];
    const glowMeshes: THREE.Mesh[] = [];
    for (let s = 0; s < 9; s += 1) {
      const core = new THREE.Mesh(this.sharedBoltCoreGeo, coreMat);
      const glow = new THREE.Mesh(this.sharedBoltGlowGeo, glowMat);
      group.add(core);
      group.add(glow);
      coreMeshes.push(core);
      glowMeshes.push(glow);
    }
    this.scene.add(group);
    return {
      group,
      coreMat,
      glowMat,
      coronaMat,
      coronaMesh,
      coreMeshes,
      glowMeshes,
      life: 0.28,
      maxLife: 0.28,
    };
  }

  private releaseLightningBolt3D(bolt: PooledLightningBolt3D): void {
    bolt.group.visible = false;
    if (this.lightningBoltPool.length < 8) {
      this.lightningBoltPool.push(bolt);
    } else {
      this.disposeLightningBolt3D(bolt);
    }
  }

  private spawn3DLightningBolt(tx: number, ty: number, tz: number): void {
    if (this.reduceEffects) return;
    const bolt = this.acquireLightningBolt3D();
    bolt.coronaMesh.position.set(tx, ty + 0.3, tz);
    bolt.coronaMesh.rotation.set(Math.PI * 0.28, Math.random() * Math.PI * 2, Math.random() * 0.6);
    bolt.coronaMesh.scale.setScalar(1.35);

    const segments = 7;
    const skyY = Math.max(ty + 34, 52);
    let prevX = tx + (Math.random() - 0.5) * 4.2;
    let prevY = skyY;
    let prevZ = tz + (Math.random() - 0.5) * 4.2;
    const up = this.tmpUp.set(0, 1, 0);
    const dir = this.tmpDir;
    let branchIdx = 7;

    for (let i = 1; i <= segments; i += 1) {
      const u = i / segments;
      const jitter = (1 - u) * 2.6;
      const nextX = i === segments ? tx : tx + (Math.random() - 0.5) * jitter * 2;
      const nextY = skyY + (ty - skyY) * u;
      const nextZ = i === segments ? tz : tz + (Math.random() - 0.5) * jitter * 2;

      dir.set(nextX - prevX, nextY - prevY, nextZ - prevZ);
      const len = Math.max(0.2, dir.length());
      dir.multiplyScalar(1 / len);

      const core = bolt.coreMeshes[i - 1];
      core.position.set((prevX + nextX) * 0.5, (prevY + nextY) * 0.5, (prevZ + nextZ) * 0.5);
      core.quaternion.setFromUnitVectors(up, dir);
      core.scale.set(1, len, 1);

      const glow = bolt.glowMeshes[i - 1];
      glow.position.copy(core.position);
      glow.quaternion.copy(core.quaternion);
      glow.scale.set(1, len, 1);

      // Forked side branches off upper/mid bolt segments for jagged storm silhouette
      if (i === 2 || i === 4) {
        const bAngle = i === 2 ? 0.55 : -0.62;
        const bLen = len * (i === 2 ? 0.85 : 0.72);
        const bx = nextX + Math.sin(bAngle) * bLen * 1.1;
        const by = nextY - bLen * 0.78;
        const bz = nextZ + Math.cos(bAngle) * bLen * 0.6;
        dir.set(bx - nextX, by - nextY, bz - nextZ);
        const segLen = Math.max(0.2, dir.length());
        dir.multiplyScalar(1 / segLen);
        const bCore = bolt.coreMeshes[branchIdx];
        bCore.position.set((nextX + bx) * 0.5, (nextY + by) * 0.5, (nextZ + bz) * 0.5);
        bCore.quaternion.setFromUnitVectors(up, dir);
        bCore.scale.set(0.55, segLen, 0.55);
        const bGlow = bolt.glowMeshes[branchIdx];
        bGlow.position.copy(bCore.position);
        bGlow.quaternion.copy(bCore.quaternion);
        bGlow.scale.set(0.55, segLen, 0.55);
        branchIdx += 1;
      }

      prevX = nextX;
      prevY = nextY;
      prevZ = nextZ;
    }

    this.lightningBolts3D.push(bolt);
    this.triggerFlashLight(tx, ty + 2.5, tz, 0x9ce6ff, 9.5);
  }

  private executeMastLightningStrike(
    targetKind: 'player' | 'enemy' | 'ally',
    targetEnemyId: number | null,
  ): void {
    const handle = this.getMastTargetShipHandle(targetKind, targetEnemyId);
    if (!handle) return;

    handle.built.mastTopTarget.getWorldPosition(this.tmpVec);
    const tx = this.tmpVec.x;
    const ty = this.tmpVec.y;
    const tz = this.tmpVec.z;

    this.lightningAlpha = this.reduceEffects ? 0 : 1.0;
    this.mastLightning.silhouetteTimer = LIGHTNING_SILHOUETTE_FLASH_SEC;
    this.screenShake = Math.max(this.screenShake, 0.72);
    this.spawn3DLightningBolt(tx, ty, tz);
    this.spawnBurst(tx, ty, tz, 0xb8f0ff, 20);
    this.spawnRing(tx, Math.max(0.5, ty - 4.0), tz, '#8CE2FF', 11, 0.48);

    const distToCamera = Math.hypot(tx - this.camera.position.x, tz - this.camera.position.z);
    const outcome = computeLightningStrikeOutcome({
      targetKind,
      maxHp: handle.maxHp,
      sailLevel: handle.sailLevel,
      distToCamera,
    });
    this.audio.playLightningImpactAndThunder(outcome.thunderDelaySec);

    if (outcome.countered) {
      handle.built.setLightningSailState?.(this.playerSailCharred ? 'charred' : 'none');
      this.spawnFloatingText(tx, ty + 2.0, tz, this.et().lightningAvertedCallout, '#7BE0FF', 1.25);
      this.setCallout(this.et().lightningAvertedCallout, 2.8);
      return;
    }

    if (targetKind === 'player') {
      this.playerSailBurnTimer = outcome.burnSec;
      this.playerSailBurnTickAccum = 0;
      this.playerSailFlameSpawnTimer = 0;
      this.playerSailCharred = outcome.shouldChar;
      this.playerBuilt.setLightningSailState?.('burning');
      this.hullHp = Math.max(0, this.hullHp - outcome.damage);
      this.ship.squashY = 0.84;
      this.ship.squashVel = 2.0;
      this.spawnFloatingText(tx, ty + 1.8, tz, `-${outcome.damage}`, '#9CE6FF', 1.28);
      this.setCallout(this.et().lightningStruckCallout, 3.0);
      if (this.hullHp <= 0) {
        this.triggerPlayerDefeat();
      }
      this.emitHud();
      return;
    }

    if (targetKind === 'enemy' && handle.enemy) {
      const enemy = handle.enemy;
      enemy.hp -= outcome.damage;
      enemy.hitFlash = 1;
      enemy.squashY = 0.8;
      enemy.squashVel = 2.4;
      enemy.lightningBurnTimer = outcome.burnSec;
      enemy.lightningCharred = outcome.shouldChar;
      enemy.burnTimer = Math.max(enemy.burnTimer, outcome.burnSec);
      enemy.burnDps = Math.max(enemy.burnDps, Math.max(6, Math.round(enemy.maxHp * 0.015)));
      enemy.built.setLightningSailState?.('burning');
      const wy = this.sampleOceanY(enemy.x, enemy.z);
      this.spawnFloatingText(tx, ty + 1.8, tz, `-${outcome.damage}`, '#9CE6FF', 1.28);
      this.setCallout(this.et().lightningStruckCallout, 3.0);
      if (enemy.hp <= 0) {
        this.handleEnemyDefeated(enemy, wy, false);
      }
      this.emitHud();
      return;
    }

    if (targetKind === 'ally') {
      handle.built.setLightningSailState?.('burning');
      this.spawnFloatingText(tx, ty + 1.8, tz, '⚡', '#9CE6FF', 1.2);
    }
  }

  private stepMastLightning(dt: number): void {
    for (let i = this.lightningBolts3D.length - 1; i >= 0; i -= 1) {
      const bolt = this.lightningBolts3D[i];
      bolt.life -= dt;
      const ratio = Math.max(0, bolt.life / bolt.maxLife);
      const flicker = ratio > 0.45 && ratio < 0.6 ? 0.35 : 1.0;
      bolt.coreMat.opacity = ratio * flicker;
      bolt.glowMat.opacity = ratio * 0.65 * flicker;
      bolt.coronaMat.opacity = ratio * 0.92 * flicker;
      bolt.coronaMesh.scale.setScalar(1.35 + (1 - ratio) * 1.45);
      bolt.coronaMesh.rotation.z += dt * 9.0;
      if (bolt.life <= 0) {
        this.releaseLightningBolt3D(bolt);
        swapPopAt(this.lightningBolts3D, i);
      }
    }

    if (this.mode === 'playing' && this.playerSailBurnTimer > 0) {
      this.playerSailBurnTimer = Math.max(0, this.playerSailBurnTimer - dt);
      this.playerBuilt.setLightningSailState?.('burning');
      this.playerSailFlameSpawnTimer -= dt;
      if (this.playerSailFlameSpawnTimer <= 0) {
        this.playerSailFlameSpawnTimer = 0.16;
        this.playerBuilt.mastTopTarget.getWorldPosition(this.tmpVec);
        this.emitFoam(
          this.tmpVec.x + (Math.random() - 0.5) * 1.4,
          this.tmpVec.y - 2.2 + Math.random() * 1.2,
          this.tmpVec.z + (Math.random() - 0.5) * 1.4,
          -Math.sin(this.seaParams.windAngle) * 2.0 + (Math.random() - 0.5),
          2.4 + Math.random() * 1.4,
          Math.cos(this.seaParams.windAngle) * 2.0 + (Math.random() - 0.5),
          0.55,
          1.35,
          2.4,
          0.88,
          1.0,
          0.45 + Math.random() * 0.25,
          0.12,
          -1.4,
          false,
        );
      }
      this.playerSailBurnTickAccum += Math.max(3.5, this.hullMaxHp * 0.011) * dt;
      if (this.playerSailBurnTickAccum >= 4) {
        const bDmg = Math.floor(this.playerSailBurnTickAccum);
        this.playerSailBurnTickAccum -= bDmg;
        this.hullHp = Math.max(1, this.hullHp - bDmg);
        this.spawnFloatingText(this.ship.x, this.ship.heave + 5.2, this.ship.z, `-${bDmg}`, '#FF8A3D', 0.95);
      }
      if (this.playerSailBurnTimer <= 0 && this.playerSailCharred) {
        this.playerBuilt.setLightningSailState?.('charred');
      }
    } else if (this.playerSailCharred && this.mastLightning.warningTimer <= 0) {
      this.playerBuilt.setLightningSailState?.('charred');
    }

    const stormIntensity = this.getStormIntensity();
    const eligible = isStormLightningEligible({
      act: this.act,
      weather: this.weather,
      activeSeaId: this.activeSeaId,
      stormIntensity,
    });

    if (this.mode !== 'playing' || !eligible) {
      if (this.mastLightning.warningTimer > 0) {
        const handle = this.getMastTargetShipHandle(
          this.mastLightning.targetKind,
          this.mastLightning.targetEnemyId,
        );
        handle?.built.setLightningSailState?.('none');
        this.mastLightning.warningTimer = 0;
      }
      return;
    }

    if (this.mastLightning.warningTimer > 0) {
      this.mastLightning.warningTimer -= dt;
      const handle = this.getMastTargetShipHandle(
        this.mastLightning.targetKind,
        this.mastLightning.targetEnemyId,
      );
      if (!handle) {
        this.mastLightning.warningTimer = 0;
        return;
      }
      handle.built.setLightningSailState?.('warning');
      if (Math.random() < 0.45) {
        handle.built.mastTopTarget.getWorldPosition(this.tmpVec);
        this.emitFoam(
          this.tmpVec.x + (Math.random() - 0.5) * 0.7,
          this.tmpVec.y + (Math.random() - 0.5) * 0.6,
          this.tmpVec.z + (Math.random() - 0.5) * 0.7,
          (Math.random() - 0.5) * 1.5,
          1.2 + Math.random(),
          (Math.random() - 0.5) * 1.5,
          0.25,
          0.65,
          1.25,
          0.92,
          0.58,
          0.92,
          1.0,
          -0.5,
          false,
        );
      }
      if (this.mastLightning.warningTimer <= 0) {
        this.executeMastLightningStrike(
          this.mastLightning.targetKind,
          this.mastLightning.targetEnemyId,
        );
      }
      return;
    }

    const frontRateMult = GRAPHICS_PRESETS[this.graphicsQuality]?.stormFrontEnabled
      ? sampleStormFrontEffect(
          this.stormFrontState,
          this.ship.x,
          this.ship.z,
          true,
          SCRATCH_STORM_SAMPLE,
        ).lightningRateMult
      : 1;
    this.mastLightning.nextTimer -= dt * frontRateMult;
    if (this.mastLightning.nextTimer <= 0) {
      this.mastLightning.nextTimer = pickStormLightningInterval(Math.random());
      const candidates = this.getMastStrikeCandidates();
      const target = pickTallestMastTarget(candidates);
      if (target) {
        this.mastLightning.targetKind = target.kind;
        this.mastLightning.targetEnemyId = target.kind === 'enemy' ? target.id : null;
        this.mastLightning.warningTimer = LIGHTNING_WARNING_SEC;
        const handle = this.getMastTargetShipHandle(target.kind, this.mastLightning.targetEnemyId);
        handle?.built.setLightningSailState?.('warning');
        this.audio.playLightningPreCrackle();
        if (target.kind === 'player') {
          this.setCallout(this.et().lightningWarningCallout, 2.2);
        }
      }
    }
  }

  private activateAbyssalEyeJump(wpX: number, wpZ: number): void {
    this.abyssalEyeCooldown = 1.3;
    this.abyssalEyeState = activateAbyssalEyeEffect(this.reduceEffects);
    this.abyssalEyeStep.timeScale = 0.4;
    this.abyssalEyeStep.cameraCrouchFactor = this.reduceEffects ? 1 : 0.85;
    this.abyssalEyeStep.splashAlpha = 1;
    this.abyssalEyeStep.flashAlpha = 1;
    this.abyssalFlashOrigin.x = wpX;
    this.abyssalFlashOrigin.z = wpZ;
    this.ship.surgeCooldown = 0;
    this.ship.speed = Math.min(25, this.ship.speed + 5.6);
    this.vortexBoostTimer = Math.max(this.vortexBoostTimer, 6.0);
    this.audio.playAbyssalEyeBoom();
    this.screenShake = Math.max(this.screenShake, 0.92);
    const wy = this.sampleOceanY(wpX, wpZ);
    this.triggerFlashLight(this.ship.x, this.ship.heave + 1.4, this.ship.z, 0x62f2ff, 11.0);
    this.spawnRing(wpX, wy + 0.6, wpZ, '#62F2FF', 19, 0.68);
    this.spawnBurst(this.ship.x, this.ship.heave + 0.5, this.ship.z, 0x7be0ff, 26);
    this.setCallout(this.et().abyssalEyeCallout, 3.2);
    this.onLogUnlock?.('logAbyssalPulse');
    this.emitHud();
  }

  private stepKrakenTeaser(dt: number): void {
    if (!this.krakenTentacle) return;
    if (this.mode !== 'playing') {
      if (this.krakenTeaser.state.phase !== 'idle') {
        this.krakenTeaser.state = createIdleKrakenTeaserState();
        this.krakenTentacle.group.visible = false;
      }
      return;
    }

    if (this.krakenWave2DelayTimer > 0) {
      this.krakenWave2DelayTimer = Math.max(0, this.krakenWave2DelayTimer - dt);
    }

    if (this.krakenTeaser.state.phase === 'idle') {
      const isAct3Base =
        this.act === 3 && this.playMode === 'campaign' && !this.activeSeaId.startsWith('dlc');

      if (
        isAct3Base &&
        this.wave >= 2 &&
        !this.krakenTeaser.vexmoreTriggered &&
        this.krakenWave2DelayTimer <= 0
      ) {
        const boss = this.findFirstAliveBoss();
        const escort = pickVexmoreEscortTarget(this.enemies);
        if (boss && escort) {
          this.krakenTeaser.vexmoreTriggered = true;
          this.krakenTeaser.eventKind = 'vexmoreEscort';
          this.krakenTeaser.originX = boss.x - Math.sin(boss.heading) * 14;
          this.krakenTeaser.originZ = boss.z + Math.cos(boss.heading) * 14;
          this.krakenTeaser.targetX = escort.x;
          this.krakenTeaser.targetZ = escort.z;
          this.krakenTeaser.targetEnemyId = escort.id;
          this.krakenTeaser.state = startKrakenTeaserSequence();
          this.audio.playAbyssalDrone();
          this.setCallout(this.et().krakenTeaserCallout, 3.4);
          this.onLogUnlock?.('logDepthAwakened');
        }
      } else if (
        isAct3Base &&
        this.krakenTeaser.triggersLeftInFight > 0 &&
        this.whirlpools.length > 0 &&
        (this.weather === 'squall' || this.getStormIntensity() >= 0.45)
      ) {
        this.krakenTeaser.nextWhirlpoolTimer -= dt;
        if (this.krakenTeaser.nextWhirlpoolTimer <= 0) {
          let nearestWp = this.whirlpools[0];
          let nearestDist = Infinity;
          for (const wp of this.whirlpools) {
            const d = Math.hypot(wp.x - this.ship.x, wp.z - this.ship.z);
            if (d < nearestDist) {
              nearestDist = d;
              nearestWp = wp;
            }
          }
          this.krakenTeaser.triggersLeftInFight -= 1;
          this.krakenTeaser.nextWhirlpoolTimer = 17 + Math.random() * 7;
          this.krakenTeaser.eventKind = 'whirlpool';
          this.krakenTeaser.originX = nearestWp.x;
          this.krakenTeaser.originZ = nearestWp.z;
          const dx = this.ship.x - nearestWp.x;
          const dz = this.ship.z - nearestWp.z;
          const len = Math.max(0.01, Math.hypot(dx, dz));
          const reach = Math.min(22, Math.max(10, len));
          this.krakenTeaser.targetX = nearestWp.x + (dx / len) * reach;
          this.krakenTeaser.targetZ = nearestWp.z + (dz / len) * reach;
          this.krakenTeaser.targetEnemyId = null;
          this.krakenTeaser.state = startKrakenTeaserSequence();
          this.audio.playAbyssalDrone();
          this.setCallout(this.et().krakenTeaserCallout, 3.2);
          this.onLogUnlock?.('logDepthAwakened');
        }
      }
      if (this.krakenTeaser.state.phase === 'idle') {
        this.krakenTentacle.group.visible = false;
        return;
      }
    }

    if (
      this.krakenTeaser.state.phase === 'telegraph' ||
      this.krakenTeaser.state.phase === 'emerge'
    ) {
      if (this.krakenTeaser.eventKind === 'vexmoreEscort' && this.krakenTeaser.targetEnemyId !== null) {
        const escort = this.findAliveEnemyById(this.krakenTeaser.targetEnemyId);
        if (escort) {
          this.krakenTeaser.targetX = escort.x;
          this.krakenTeaser.targetZ = escort.z;
        }
      } else {
        const dx = this.ship.x - this.krakenTeaser.originX;
        const dz = this.ship.z - this.krakenTeaser.originZ;
        const len = Math.max(0.01, Math.hypot(dx, dz));
        const reach = Math.min(22, Math.max(10, len));
        this.krakenTeaser.targetX = this.krakenTeaser.originX + (dx / len) * reach;
        this.krakenTeaser.targetZ = this.krakenTeaser.originZ + (dz / len) * reach;
      }
    }

    const res = stepKrakenTeaserState(this.krakenTeaser.state, dt);
    this.krakenTeaser.state = res.nextState;

    const originWy = this.sampleOceanY(this.krakenTeaser.originX, this.krakenTeaser.originZ);
    this.krakenTentacle.group.position.set(
      this.krakenTeaser.originX,
      originWy,
      this.krakenTeaser.originZ,
    );
    this.krakenTentacle.updatePose(
      res.nextState.phase,
      res.phaseProgress,
      this.krakenTeaser.targetX - this.krakenTeaser.originX,
      this.krakenTeaser.targetZ - this.krakenTeaser.originZ,
      this.elapsed,
    );

    if (res.nextState.phase === 'telegraph' && Math.random() < 0.5) {
      const ty = this.sampleOceanY(this.krakenTeaser.targetX, this.krakenTeaser.targetZ);
      this.emitFoam(
        this.krakenTeaser.targetX + (Math.random() - 0.5) * 4.5,
        ty + 0.15,
        this.krakenTeaser.targetZ + (Math.random() - 0.5) * 4.5,
        (Math.random() - 0.5) * 1.4,
        1.6 + Math.random() * 1.2,
        (Math.random() - 0.5) * 1.4,
        0.45,
        1.1,
        2.3,
        0.85,
        0.45,
        0.92,
        1.0,
        2.8,
        false,
      );
    }

    if (res.slamImpactNow) {
      const slamX = this.krakenTeaser.targetX;
      const slamZ = this.krakenTeaser.targetZ;
      const slamWy = this.sampleOceanY(slamX, slamZ);
      this.audio.playTentacleSlam();
      this.screenShake = Math.max(this.screenShake, 1.0);
      this.hitstopTimer = triggerTactileHitstop(this.hitstopTimer, 0.08, this.reduceEffects);
      this.spawnBurst(slamX, slamWy + 1.8, slamZ, 0x62f2ff, 30);
      this.spawnRing(slamX, slamWy + 0.6, slamZ, '#62F2FF', 22, 0.72);
      this.triggerFlashLight(slamX, slamWy + 2.4, slamZ, 0x62f2ff, 8.5);

      const playerHit = evaluateTentacleSlamHit({
        targetX: this.ship.x,
        targetZ: this.ship.z,
        slamX,
        slamZ,
        slamRadius: 12.5,
        surgeY: this.ship.surgeY,
        isPlayer: true,
        baseDamage: 22,
      });
      if (playerHit.dodged) {
        this.spawnFloatingText(
          this.ship.x,
          this.ship.heave + 5.6,
          this.ship.z,
          this.et().krakenDodgedCallout,
          '#7BE0FF',
          1.3,
        );
        this.setCallout(this.et().krakenDodgedCallout, 2.8);
      } else if (playerHit.hit && this.krakenTeaser.eventKind === 'whirlpool') {
        this.hullHp = Math.max(0, this.hullHp - playerHit.damage);
        this.ship.squashY = 0.76;
        this.ship.squashVel = 2.6;
        this.spawnFloatingText(
          this.ship.x,
          this.ship.heave + 5.2,
          this.ship.z,
          `-${playerHit.damage}`,
          '#62F2FF',
          1.28,
        );
        if (this.hullHp <= 0) {
          this.triggerPlayerDefeat();
          return;
        }
      }

      if (
        this.krakenTeaser.eventKind === 'vexmoreEscort' &&
        this.krakenTeaser.targetEnemyId !== null
      ) {
        const escort = this.findAliveEnemyById(this.krakenTeaser.targetEnemyId);
        if (escort) {
          const crushDmg = Math.max(120, Math.round(escort.maxHp * 0.95));
          escort.hp -= crushDmg;
          escort.hitFlash = 1;
          escort.squashY = 0.75;
          escort.squashVel = 2.8;
          const ey = this.sampleOceanY(escort.x, escort.z);
          this.spawnFloatingText(escort.x, ey + 5.5, escort.z, `-${crushDmg}`, '#62F2FF', 1.35);
          if (escort.hp <= 0) {
            this.handleEnemyDefeated(escort, ey, false);
          }
        }
      } else {
        for (const enemy of this.enemies) {
          if (!enemy.alive || enemy.isBoss) continue;
          const eHit = evaluateTentacleSlamHit({
            targetX: enemy.x,
            targetZ: enemy.z,
            slamX,
            slamZ,
            slamRadius: 12.5,
            surgeY: 0,
            isPlayer: false,
            baseDamage: 48,
          });
          if (eHit.hit) {
            enemy.hp -= eHit.damage;
            enemy.hitFlash = 1;
            enemy.squashY = 0.78;
            enemy.squashVel = 2.4;
            const ey = this.sampleOceanY(enemy.x, enemy.z);
            this.spawnFloatingText(enemy.x, ey + 5.0, enemy.z, `-${eHit.damage}`, '#62F2FF', 1.2);
            if (enemy.hp <= 0) {
              this.handleEnemyDefeated(enemy, ey, false);
            }
          }
        }
      }
      this.emitHud();
    }
  }

  public debugJumpToWave2(): void {
    if (!import.meta.env.DEV || this.mode !== 'playing') return;
    this.spawnWave2Flagship();
  }

  public debugTriggerMastLightning(preferEnemy = true, immediate = false): boolean {
    if (!import.meta.env.DEV || this.mode !== 'playing') return false;
    if (this.weather !== 'squall') {
      this.weather = 'squall';
      const wSpec = WEATHER_SPECS.squall;
      this.seaParams = {
        ...this.seaParams,
        waveHeight: Number((this.baseActWaveHeight * wSpec.waveMult).toFixed(2)),
        windSpeed: Number((this.baseActWindSpeed * wSpec.windMult).toFixed(2)),
      };
    }
    const candidates = this.getMastStrikeCandidates();
    const filtered = preferEnemy ? candidates.filter((c) => c.kind === 'enemy') : candidates;
    const target = pickTallestMastTarget(filtered.length > 0 ? filtered : candidates);
    if (!target) return false;
    this.mastLightning.targetKind = target.kind;
    this.mastLightning.targetEnemyId = target.kind === 'enemy' ? target.id : null;
    if (immediate) {
      this.mastLightning.warningTimer = 0;
      this.executeMastLightningStrike(target.kind, this.mastLightning.targetEnemyId);
      return true;
    }
    this.mastLightning.warningTimer = 0.35;
    const handle = this.getMastTargetShipHandle(target.kind, this.mastLightning.targetEnemyId);
    handle?.built.setLightningSailState?.('warning');
    this.audio.playLightningPreCrackle();
    return true;
  }

  public debugTriggerAbyssalEyeJump(): boolean {
    if (!import.meta.env.DEV || this.mode !== 'playing' || this.whirlpools.length === 0) return false;
    const wp = this.whirlpools[0];
    this.ship = {
      ...this.ship,
      x: wp.x,
      z: wp.z,
      sailLevel: 1,
      surgeCooldown: 0,
      surgeY: 0,
      surgeVelY: 0,
    };
    this.abyssalEyeCooldown = 0;
    this.triggerSurge();
    return true;
  }

  public debugTriggerKrakenTeaser(kind: 'whirlpool' | 'vexmoreEscort' = 'whirlpool'): boolean {
    if (!import.meta.env.DEV || this.mode !== 'playing') return false;
    if (kind === 'vexmoreEscort') {
      const boss = this.enemies.find((e) => e.alive && e.isBoss);
      const escort = pickVexmoreEscortTarget(this.enemies);
      if (boss && escort) {
        this.krakenTeaser.vexmoreTriggered = true;
        this.krakenTeaser.eventKind = 'vexmoreEscort';
        this.krakenTeaser.originX = boss.x - Math.sin(boss.heading) * 14;
        this.krakenTeaser.originZ = boss.z + Math.cos(boss.heading) * 14;
        this.krakenTeaser.targetX = escort.x;
        this.krakenTeaser.targetZ = escort.z;
        this.krakenTeaser.targetEnemyId = escort.id;
        this.krakenTeaser.state = startKrakenTeaserSequence();
        this.audio.playAbyssalDrone();
        this.onLogUnlock?.('logDepthAwakened');
        return true;
      }
    }
    const origin = this.whirlpools[0] ?? { x: this.ship.x + 14, z: this.ship.z - 12 };
    this.krakenTeaser.eventKind = 'whirlpool';
    this.krakenTeaser.originX = origin.x;
    this.krakenTeaser.originZ = origin.z;
    this.krakenTeaser.targetX = this.ship.x;
    this.krakenTeaser.targetZ = this.ship.z;
    this.krakenTeaser.targetEnemyId = null;
    this.krakenTeaser.state = startKrakenTeaserSequence();
    this.audio.playAbyssalDrone();
    this.onLogUnlock?.('logDepthAwakened');
    return true;
  }

  public debugSetSailLevel(lvl: SailLevel): void {
    if (!import.meta.env.DEV) return;
    this.ship = { ...this.ship, sailLevel: lvl };
    this.playerBuilt.setSailAmount(lvl);
    this.emitHud();
  }

  public debugSetAutoLoopPaused(paused: boolean): void {
    if (!import.meta.env.DEV) return;
    this.devAutoLoopPaused = paused;
    if (paused) {
      this.stopFrameLoop();
    } else if (!this.isFrameLoopActive() && !this.disposed) {
      this.lastFrameMs = performance.now();
      this.scheduleNextFrame();
    }
  }

  public debugFrameTargetInView(
    targetKind: 'boss' | 'escort' | 'whirlpool' = 'boss',
    dist = 42,
    yawOffset = 0.22,
  ): boolean {
    if (!import.meta.env.DEV || this.mode !== 'playing') return false;
    let tx = this.ship.x;
    let tz = this.ship.z;
    if (targetKind === 'boss') {
      const boss = this.enemies.find((e) => e.alive && e.isBoss) ?? this.enemies.find((e) => e.alive);
      if (!boss) return false;
      tx = boss.x;
      tz = boss.z;
    } else if (targetKind === 'escort') {
      const escort = pickVexmoreEscortTarget(this.enemies) ?? this.enemies.find((e) => e.alive);
      if (!escort) return false;
      tx = escort.x;
      tz = escort.z;
    } else {
      const wp = this.whirlpools[0];
      if (!wp) return false;
      tx = wp.x;
      tz = wp.z;
    }
    const baseAngle = Math.atan2(tx - this.ship.x, -(tz - this.ship.z)) + yawOffset;
    const px = tx - Math.sin(baseAngle) * dist;
    const pz = tz + Math.cos(baseAngle) * dist;
    const heading = Math.atan2(tx - px, -(tz - pz));
    this.camYawOffset = 0;
    this.ship = {
      ...this.ship,
      x: px,
      z: pz,
      heading,
      surgeY: 0,
      surgeVelY: 0,
      surgeCooldown: 0,
    };
    this.renderAll();
    return true;
  }

  public debugSetCameraFraming(
    distance: number = SHIP_VIEW_CAMERA.distance,
    pitch: number = SHIP_VIEW_CAMERA.pitch,
  ): void {
    if (!import.meta.env.DEV) return;
    this.camDistance = Math.max(18, Math.min(54, distance));
    this.camPitch = Math.max(0.12, Math.min(0.95, pitch));
    this.renderAll();
  }

  public debugStageDoubleBroadsideGauntlet(
    spread = 15.5,
    camDistance: number = SHIP_VIEW_CAMERA.distance,
    camPitch: number = SHIP_VIEW_CAMERA.pitch,
  ): boolean {
    if (!import.meta.env.DEV || this.mode !== 'playing') return false;
    const alive = this.enemies.filter((e) => e.alive);
    if (alive.length < 2) return false;
    this.hullHp = this.hullMaxHp;
    this.camYawOffset = 0;
    this.camPitch = Math.max(0.12, Math.min(0.95, camPitch));
    this.camDistance = Math.max(18, Math.min(54, camDistance));
    this.portCooldown = 0;
    this.stbdCooldown = 0;
    this.abilities = {
      ...this.abilities,
      doubleBroadsideCooldown: 0,
      doubleBroadsideRecoilTimer: 0,
      doubleBroadsideSpreadPenalty: false,
    };
    this.ship = {
      ...this.ship,
      heading: 0,
      sailLevel: 1,
      speed: Math.max(this.ship.speed, 11),
      surgeY: 0,
      surgeVelY: 0,
      roll: 0,
      pitch: 0,
    };
    this.playerBuilt.setSailAmount(1);
    const portShip = alive[0];
    const stbdShip = alive[1];
    portShip.x = this.ship.x - spread;
    portShip.z = this.ship.z - 12;
    portShip.heading = Math.PI;
    portShip.hp = Math.max(portShip.hp, portShip.maxHp * 0.85);
    portShip.fireTimer = 4.0;
    stbdShip.x = this.ship.x + spread;
    stbdShip.z = this.ship.z - 12;
    stbdShip.heading = Math.PI;
    stbdShip.hp = Math.max(stbdShip.hp, stbdShip.maxHp * 0.85);
    stbdShip.fireTimer = 4.0;
    for (let i = 2; i < alive.length; i += 1) {
      alive[i].x = this.ship.x + (i % 2 === 0 ? -70 : 70);
      alive[i].z = this.ship.z - 90;
    }
    this.renderAll();
    return true;
  }

  public debugFireDoubleBroadside(): void {
    if (!import.meta.env.DEV || this.mode !== 'playing') return;
    this.portCooldown = 0;
    this.stbdCooldown = 0;
    this.abilities = {
      ...this.abilities,
      doubleBroadsideCooldown: 0,
    };
    this.triggerDoubleBroadside();
  }

  public debugAdvanceSim(seconds = 0.5): void {
    if (!import.meta.env.DEV || this.mode !== 'playing') return;
    const total = Math.max(0, Math.min(12, seconds));
    let remaining = total;
    while (remaining > 0.0001) {
      const dt = Math.min(0.05, remaining);
      remaining -= dt;
      this.realElapsed += dt;
      const fb = stepHitstopAndTraumaInto(
        this.hitstopTimer,
        this.screenShake,
        dt,
        this.reduceEffects,
        this.scratchHitstopStep,
      );
      this.hitstopTimer = fb.nextHitstopTimer;
      this.screenShake = fb.nextTrauma;
      stepCameraRecoil(this.cameraRecoil, dt, this.reduceEffects);
      stepAbyssalEyeStateInto(this.abyssalEyeState, dt, this.reduceEffects, this.abyssalEyeStep);
      this.abyssalEyeCooldown = Math.max(0, this.abyssalEyeCooldown - dt);
      const simDt = dt * Math.min(fb.simTimeScale, this.abyssalEyeStep.timeScale);
      this.elapsed += simDt;
      this.stepSimulation(simDt, dt);
    }
    this.renderAll();
  }

  public debugGetMomentSnapshot(): Record<string, unknown> {
    return {
      act: this.act,
      wave: this.wave,
      weather: this.weather,
      graphicsQuality: this.graphicsQuality,
      cameraFov: this.camera.fov,
      ship: {
        x: this.ship.x,
        z: this.ship.z,
        speed: this.ship.speed,
        surgeY: this.ship.surgeY,
        sailLevel: this.ship.sailLevel,
        surgeCooldown: this.ship.surgeCooldown,
      },
      stormFront: {
        centerOffset: this.stormFrontState.centerOffset,
        halfWidth: this.stormFrontState.halfWidth,
        swellScale: this.currentSwellScale,
        bossHookReady: this.stormFrontBossHookReady,
      },
      abyssalEye: { ...this.abyssalEyeState, ...this.abyssalEyeStep },
      mastLightning: {
        ...this.mastLightning,
        activeBolts: this.lightningBolts3D.length,
        playerSailBurnTimer: this.playerSailBurnTimer,
        playerSailCharred: this.playerSailCharred,
      },
      krakenTeaser: {
        ...this.krakenTeaser.state,
        eventKind: this.krakenTeaser.eventKind,
        targetEnemyId: this.krakenTeaser.targetEnemyId,
      },
      enemies: this.enemies.map((e) => ({
        id: e.id,
        archetype: e.archetype,
        isBoss: e.isBoss,
        alive: e.alive,
        hp: e.hp,
        lightningBurnTimer: e.lightningBurnTimer,
        lightningCharred: e.lightningCharred,
      })),
    };
  }
}
