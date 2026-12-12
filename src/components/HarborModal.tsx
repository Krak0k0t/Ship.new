import React, { useState } from 'react';
import {
  Anchor,
  Check,
  Coins,
  Compass,
  Crosshair,
  Crown,
  Flame,
  Flag,
  Hammer,
  HeartPulse,
  Map as MapIcon,
  Palette,
  Play,
  ScrollText,
  Shield,
  Ship,
  Skull,
  Sparkles,
  Sun,
  Users,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import {
  ACT_SPECS,
  MAX_ACTIVE_OFFICERS,
  OFFICER_IDS,
  OFFICER_SPECS,
  UPGRADE_STATS,
  clampLevel,
  getShipyardStatsBreakdown,
  getUpgradeCost,
  type ActId,
  type CaptainProfile,
  type OfficerId,
  type PlayModeId,
  type UpgradeStat,
} from '../game/campaign';
import {
  SHIP_CREST_IDS,
  SHIP_CREST_SPECS,
  type BlackContractId,
  type ShipCrestId,
} from '../game/contracts';
import { DLC_TOOL_IDS } from '../game/dlcSeas';
import {
  BANNER_IDS,
  BANNER_SPECS,
  CURSED_STAKE_IDS,
  LANTERN_COLOR_IDS,
  LANTERN_COLOR_SPECS,
  OFFICER_SYNERGY_IDS,
  OFFICER_SYNERGY_SPECS,
  SAIL_DYE_IDS,
  SAIL_DYE_SPECS,
  TAVERN_OFFICER_IDS,
  TAVERN_OFFICER_SPECS,
  WAKE_TRAIL_IDS,
  WAKE_TRAIL_SPECS,
  buildCaptainShowcaseCard,
  computeActiveSynergies,
  type BannerId,
  type CursedStakeId,
  type GeneratedContract,
  type TavernOfficerId,
} from '../game/retentionSystems';
import { SECRET_QUEST_IDS, SECRET_QUEST_SPECS, type SecretQuestId } from '../game/secrets';
import type { DifficultyLevel } from '../game/sailingPhysics';
import {
  CAPTAIN_PERK_IDS,
  CAPTAIN_PERK_SPECS,
  FIGUREHEAD_IDS,
  FIGUREHEAD_SPECS,
  HULL_MODULE_IDS,
  HULL_MODULE_SPECS,
  SHIP_CLASS_IDS,
  SHIP_CLASS_SPECS,
  type CaptainPerkId,
  type FigureheadId,
  type HullModuleId,
  type ShipClassId,
} from '../game/shipClasses';
import { slicePage } from '../game/modalPagination';
import { applySpecularVarsToTarget } from '../game/uiEffects';
import { useModalViewportFit } from '../game/useModalViewportFit';
import { getExtraT } from '../i18n/extraTranslations';
import { getRetentionTranslations } from '../i18n/retentionTranslations';
import { TRANSLATIONS, getLanguageMeta, type LanguageCode } from '../i18n/translations';
import { BrassCorners } from './BrassCorners';
import { ModalPager } from './ModalPager';
import { RollingNumber } from './RollingNumber';

interface HarborModalProps {
  language: LanguageCode;
  profile: CaptainProfile;
  difficulty: DifficultyLevel;
  activeContracts: BlackContractId[];
  selectedAct: ActId;
  selectedMode: PlayModeId;
  dayKey: string;
  weekKey: string;
  dailyContracts: GeneratedContract[];
  weeklyContracts: GeneratedContract[];
  crownTideActive: boolean;
  selectedStake: CursedStakeId;
  onSelectCustomStake: (stake: CursedStakeId) => void;
  onToggleBeacon: () => void;
  onBuyRumorMap: (secretId: SecretQuestId) => void;
  onClaimPilotTale: () => void;
  onToggleCrownTide: () => void;
  onHireOrToggleTavernOfficer: (id: TavernOfficerId) => void;
  onUnlockOrEquipBanner: (id: BannerId) => void;
  onUnlockOrEquipCosmetic: (category: 'sail' | 'lantern' | 'wake', id: string) => void;
  onLaunchGeneratedContract: (contract: GeneratedContract) => void;
  onBuyUpgrade: (stat: UpgradeStat) => void;
  onSelectShipClass: (shipClassId: ShipClassId) => void;
  onHireOrToggleOfficer: (officerId: OfficerId) => void;
  onUnlockPerk: (perkId: CaptainPerkId) => void;
  onSelectCrest: (crestId: ShipCrestId) => void;
  onSelectFigurehead: (figureheadId: FigureheadId) => void;
  onSelectHullModule: (moduleId: HullModuleId) => void;
  onSailSelectedAct: () => void;
  onClose: () => void;
}

type HarborTab =
  | 'upgrades'
  | 'classes'
  | 'officers'
  | 'tavern'
  | 'contracts'
  | 'perks'
  | 'flagship'
  | 'cosmetics';

export const HarborModal: React.FC<HarborModalProps> = React.memo(({
  language,
  profile,
  difficulty,
  activeContracts,
  selectedAct,
  selectedMode,
  dayKey,
  weekKey,
  dailyContracts,
  weeklyContracts,
  crownTideActive,
  selectedStake,
  onSelectCustomStake,
  onToggleBeacon,
  onBuyRumorMap,
  onClaimPilotTale,
  onToggleCrownTide,
  onHireOrToggleTavernOfficer,
  onUnlockOrEquipBanner,
  onUnlockOrEquipCosmetic,
  onLaunchGeneratedContract,
  onBuyUpgrade,
  onSelectShipClass,
  onHireOrToggleOfficer,
  onUnlockPerk,
  onSelectCrest,
  onSelectFigurehead,
  onSelectHullModule,
  onSailSelectedAct,
  onClose,
}) => {
  const t = TRANSLATIONS[language];
  const et = getExtraT(language);
  const rt = getRetentionTranslations(language);
  const rtl = getLanguageMeta(language).rtl;
  const { isCompactWidth, isShortHeight, isTightViewport } = useModalViewportFit();
  const [tab, setTab] = useState<HarborTab>('upgrades');
  const [page, setPage] = useState(0);

  const handleSelectTab = (nextTab: HarborTab) => {
    setTab(nextTab);
    setPage(0);
  };

  const breakdown = getShipyardStatsBreakdown(profile, difficulty, activeContracts);
  const upgradeCap = breakdown.upgradeCap;
  const combinedActiveOfficers =
    profile.activeOfficers.length + (profile.activeTavernOfficers?.length ?? 0);
  const activeSynergies = computeActiveSynergies(profile.activeTavernOfficers ?? []);
  const showcaseCard = buildCaptainShowcaseCard(profile);
  const portState = profile.portState;
  const merchantAvailable = portState.merchantDiscountUsedDay !== dayKey;
  const rumorCost = merchantAvailable ? 81 : 90;
  const pilotClaimed = portState.pilotTaleClaimedWeek === weekKey;

  const statMeta: Record<
    UpgradeStat,
    { title: string; desc: string; icon: React.ReactNode; getDeltaLabel: () => string | null }
  > = {
    hull: {
      title: t.upgHull,
      desc: t.upgHullDesc,
      icon: <Shield className="h-4 w-4 text-emerald-300" />,
      getDeltaLabel: () => {
        const nxt = breakdown.next.hull;
        if (!nxt) return null;
        return `+${nxt.maxHp - breakdown.current.maxHp} HP`;
      },
    },
    cannons: {
      title: t.upgCannons,
      desc: t.upgCannonsDesc,
      icon: <Crosshair className="h-4 w-4 text-amber-300" />,
      getDeltaLabel: () => {
        const nxt = breakdown.next.cannons;
        if (!nxt) return null;
        const dmgDelta = Math.round((nxt.damageMult - breakdown.current.damageMult) * 100);
        const relDelta = Number((breakdown.current.reloadTime - nxt.reloadTime).toFixed(2));
        return `+${dmgDelta}% / -${relDelta}s`;
      },
    },
    sails: {
      title: t.upgSails,
      desc: t.upgSailsDesc,
      icon: <Wind className="h-4 w-4 text-sky-300" />,
      getDeltaLabel: () => {
        const nxt = breakdown.next.sails;
        if (!nxt) return null;
        const spdDelta = Math.round((nxt.speedMult - breakdown.current.speedMult) * 100);
        return `+${spdDelta}%`;
      },
    },
    rigging: {
      title: t.upgRigging,
      desc: t.upgRiggingDesc,
      icon: <Zap className="h-4 w-4 text-orange-300" />,
      getDeltaLabel: () => {
        const nxt = breakdown.next.rigging;
        if (!nxt) return null;
        const surgeDelta = Number((breakdown.current.surgeCooldown - nxt.surgeCooldown).toFixed(2));
        return `-${surgeDelta}s`;
      },
    },
  };

  const officerIcons: Record<OfficerId, React.ReactNode> = {
    gunner: <Crosshair className="h-4 w-4 text-amber-300" />,
    bosun: <Hammer className="h-4 w-4 text-emerald-300" />,
    navigator: <Compass className="h-4 w-4 text-sky-300" />,
    surgeon: <HeartPulse className="h-4 w-4 text-emerald-300" />,
  };

  const crestPassives: Record<ShipCrestId, string> = {
    corsair: et.crestCorsairPassive,
    crimson: et.crestCrimsonPassive,
    ashen: et.crestAshenPassive,
    abyssal: et.crestAbyssalPassive,
  };

  const classLabel: Record<ShipClassId, { name: string; desc: string }> = {
    sloop: { name: et.classSloopName, desc: et.classSloopDesc },
    brigantine: { name: rt.classBrigantineName, desc: rt.classBrigantineDesc },
    frigate: { name: et.classFrigateName, desc: et.classFrigateDesc },
    manowar: { name: et.classManowarName, desc: et.classManowarDesc },
  };

  const figLabel: Record<FigureheadId, { name: string; desc: string }> = {
    none: { name: et.figNoneName, desc: et.figNoneDesc },
    ram: { name: et.figRamName, desc: et.figRamDesc },
    serpent: { name: et.figSerpentName, desc: et.figSerpentDesc },
    phoenix: { name: et.figPhoenixName, desc: et.figPhoenixDesc },
  };

  const moduleLabel: Record<HullModuleId, { name: string; desc: string }> = {
    standard: { name: et.modStandardName, desc: et.modStandardDesc },
    ironRam: { name: et.modIronRamName, desc: et.modIronRamDesc },
    icebreaker: { name: et.modIcebreakerName, desc: et.modIcebreakerDesc },
    auxSails: { name: et.modAuxSailsName, desc: et.modAuxSailsDesc },
  };

  const perkLabel: Record<CaptainPerkId, { name: string; desc: string }> = {
    ironDiscipline: { name: et.perkIronName, desc: et.perkIronDesc },
    greekFiremaster: { name: et.perkFireName, desc: et.perkFireDesc },
    krakenbane: { name: et.perkKrakenName, desc: et.perkKrakenDesc },
    tempestRider: { name: et.perkTempestName, desc: et.perkTempestDesc },
    corsairGreed: { name: et.perkGreedName, desc: et.perkGreedDesc },
  };

  const actTitle =
    selectedMode === 'endless' ? t.endlessName : t[ACT_SPECS[selectedAct].nameKey];

  // Compute pagination descriptors per tab based on viewport dimensions
  const upgPageSize = isTightViewport ? 2 : UPGRADE_STATS.length;
  const upgSlice = slicePage(UPGRADE_STATS, page, upgPageSize);

  const offPageSize = isTightViewport ? 2 : OFFICER_IDS.length;
  const offSlice = slicePage(OFFICER_IDS, page, offPageSize);

  const perkPageSize = isShortHeight || isCompactWidth ? 2 : CAPTAIN_PERK_IDS.length;
  const perkSlice = slicePage(CAPTAIN_PERK_IDS, page, perkPageSize);

  type ClassTabPage =
    | { kind: 'classes'; items: ShipClassId[] }
    | { kind: 'hull'; items: HullModuleId[] };
  const classTabPages: ClassTabPage[] = isTightViewport
    ? [
        { kind: 'classes', items: SHIP_CLASS_IDS.slice(0, 2) },
        { kind: 'classes', items: SHIP_CLASS_IDS.slice(2, 4) },
        { kind: 'hull', items: HULL_MODULE_IDS.slice(0, 2) },
        { kind: 'hull', items: HULL_MODULE_IDS.slice(2, 4) },
      ]
    : [
        { kind: 'classes', items: [...SHIP_CLASS_IDS] },
        { kind: 'hull', items: [...HULL_MODULE_IDS] },
      ];
  const classPageIdx = Math.min(classTabPages.length - 1, Math.max(0, page));
  const activeClassPage = classTabPages[classPageIdx];

  type FlagshipTabPage =
    | { kind: 'crests'; items: ShipCrestId[] }
    | { kind: 'figureheads'; items: FigureheadId[] };
  const flagshipTabPages: FlagshipTabPage[] = isTightViewport
    ? [
        { kind: 'crests', items: SHIP_CREST_IDS.slice(0, 2) },
        { kind: 'crests', items: SHIP_CREST_IDS.slice(2, 4) },
        { kind: 'figureheads', items: FIGUREHEAD_IDS.slice(0, 2) },
        { kind: 'figureheads', items: FIGUREHEAD_IDS.slice(2, 4) },
      ]
    : [
        { kind: 'crests', items: [...SHIP_CREST_IDS] },
        { kind: 'figureheads', items: [...FIGUREHEAD_IDS] },
      ];
  const flagshipPageIdx = Math.min(flagshipTabPages.length - 1, Math.max(0, page));
  const activeFlagshipPage = flagshipTabPages[flagshipPageIdx];

  type TavernTabPage =
    | { kind: 'officers'; items: TavernOfficerId[] }
    | { kind: 'rumors'; items: SecretQuestId[] };
  const tavernPerPage = isTightViewport ? 2 : 4;
  const tavernOfficerChunks: TavernTabPage[] = [];
  for (let i = 0; i < TAVERN_OFFICER_IDS.length; i += tavernPerPage) {
    tavernOfficerChunks.push({ kind: 'officers', items: TAVERN_OFFICER_IDS.slice(i, i + tavernPerPage) });
  }
  const rumorPerPage = isTightViewport ? 3 : 6;
  const rumorChunks: TavernTabPage[] = [];
  for (let i = 0; i < SECRET_QUEST_IDS.length; i += rumorPerPage) {
    rumorChunks.push({ kind: 'rumors', items: SECRET_QUEST_IDS.slice(i, i + rumorPerPage) });
  }
  const tavernPages: TavernTabPage[] = [...tavernOfficerChunks, ...rumorChunks];
  const tavernPageIdx = Math.min(tavernPages.length - 1, Math.max(0, page));
  const activeTavernPage = tavernPages[tavernPageIdx];

  type ContractTabPage = { kind: 'daily' | 'weekly'; items: GeneratedContract[] };
  const contractChunkSize = isTightViewport ? 1 : 3;
  const contractPages: ContractTabPage[] = [];
  for (let i = 0; i < dailyContracts.length; i += contractChunkSize) {
    contractPages.push({ kind: 'daily', items: dailyContracts.slice(i, i + contractChunkSize) });
  }
  for (let i = 0; i < weeklyContracts.length; i += contractChunkSize) {
    contractPages.push({ kind: 'weekly', items: weeklyContracts.slice(i, i + contractChunkSize) });
  }
  const contractPageIdx = Math.min(Math.max(0, contractPages.length - 1), Math.max(0, page));
  const activeContractPage = contractPages[contractPageIdx] ?? { kind: 'daily', items: [] };

  type CosmeticsTabPage =
    | { kind: 'banners' }
    | { kind: 'sailsLanterns' }
    | { kind: 'wakesShowcase' };
  const cosmeticsPages: CosmeticsTabPage[] = [
    { kind: 'banners' },
    { kind: 'sailsLanterns' },
    { kind: 'wakesShowcase' },
  ];
  const cosmeticsPageIdx = Math.min(cosmeticsPages.length - 1, Math.max(0, page));
  const activeCosmeticsPage = cosmeticsPages[cosmeticsPageIdx];

  const tabTotalPages =
    tab === 'upgrades'
      ? upgSlice.totalPages
      : tab === 'classes'
        ? classTabPages.length
        : tab === 'officers'
          ? offSlice.totalPages
          : tab === 'tavern'
            ? tavernPages.length
            : tab === 'contracts'
              ? Math.max(1, contractPages.length)
              : tab === 'perks'
                ? perkSlice.totalPages
                : tab === 'flagship'
                  ? flagshipTabPages.length
                  : cosmeticsPages.length;
  const activePage = Math.min(tabTotalPages - 1, Math.max(0, page));

  return (
    <div
      dir={rtl ? 'rtl' : 'ltr'}
      role="dialog"
      aria-modal="true"
      aria-labelledby="harbor-modal-title"
      data-testid="harbor-modal"
      className="pointer-events-auto animate-backdrop-in absolute inset-0 z-40 flex items-center justify-center bg-[#040712]/82 p-2.5 sm:p-4"
    >
      <div
        onPointerMove={(e) => {
          if (e.pointerType !== 'touch') {
            applySpecularVarsToTarget(e.currentTarget, e.clientX, e.clientY);
          }
        }}
        className="landscape-modal-card glass-obsidian-strong specular-glass animate-panel-in relative flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl p-3.5 sm:p-4"
      >
        <BrassCorners size={15} />
        <div className="mb-2 flex shrink-0 flex-wrap items-start justify-between gap-2 sm:flex-nowrap">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#FFD27D]/60 bg-gradient-to-br from-[#232F5C] to-[#0D132B] text-[#FFD27D] glow-amber sm:h-10 sm:w-10">
              <Anchor className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="harbor-modal-title"
                className="font-display truncate text-base font-black tracking-[0.04em] text-[#FFF8EA] sm:text-xl"
              >
                {rt.freeCoveTitle}
              </h2>
              <p className="text-[11px] leading-snug text-[#E2D9C8]/85 sm:text-xs">{rt.freeCoveSub}</p>
            </div>
          </div>

          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
            <div
              data-doubloons-wallet="true"
              className="flex items-center gap-1 rounded-xl border border-[#FFD27D]/45 bg-[#090E22]/90 px-2.5 py-1 text-xs font-bold whitespace-nowrap text-[#FFD27D] sm:px-3 sm:py-1.5"
            >
              <Coins className="h-3.5 w-3.5 text-[#FFB84D]" />
              <span className="hidden md:inline">{t.doubloonsLabel}:</span>
              <span data-testid="harbor-doubloons">
                <RollingNumber
                  value={profile.doubloons}
                  className="font-mono-num text-xs font-black text-[#FFF8EA] sm:text-sm"
                />
              </span>
            </div>

            <div
              data-glory-wallet="true"
              className="flex items-center gap-1 rounded-xl border border-[#7BE0FF]/45 bg-[#091529]/90 px-2.5 py-1 text-xs font-bold whitespace-nowrap text-[#7BE0FF] sm:px-3 sm:py-1.5"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#7BE0FF]" />
              <span className="hidden md:inline">{rt.gloryCurrency}:</span>
              <span data-testid="harbor-glory">
                <RollingNumber
                  value={profile.glory}
                  className="font-mono-num text-xs font-black text-[#FFF8EA] sm:text-sm"
                />
              </span>
            </div>

            <button
              type="button"
              data-testid="harbor-close-btn"
              aria-label={t.close}
              onClick={onClose}
              className="btn-premium cursor-pointer rounded-xl border border-[#F4C97A]/25 bg-[#0E1532]/90 p-1.5 text-[#D8D0C2] hover:border-[#FFB84D] hover:text-white sm:p-2"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Free Cove Daily/Weekly Port Cycle Bar */}
        <div
          data-testid="free-cove-cycle-strip"
          className="mb-2 flex shrink-0 flex-wrap items-center justify-between gap-1.5 rounded-xl border border-[#F4C97A]/20 bg-[#080E22]/90 px-2.5 py-1.5 text-[10px]"
        >
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono-num rounded-md border border-[#F4C97A]/30 bg-[#101836] px-2 py-0.5 font-extrabold text-[#FFE082]">
              {rt.portDayLabel} #{portState.portDayCount}
            </span>
            <button
              type="button"
              data-testid="port-beacon-btn"
              onClick={onToggleBeacon}
              className={`flex cursor-pointer items-center gap-1 rounded-md border px-2 py-0.5 font-bold transition ${
                portState.lighthouseLit
                  ? 'border-amber-300/65 bg-amber-950/60 text-amber-200'
                  : 'border-[#F4C97A]/25 bg-[#0E1630] text-[#D8D0C2] hover:border-[#FFD27D]'
              }`}
            >
              <Flame className="h-3 w-3 text-[#FFB84D]" />
              <span>{portState.lighthouseLit ? rt.lighthouseLit : rt.lighthouseDuskBtn}</span>
            </button>
            <span
              data-testid="port-merchant-status"
              className={`rounded-md border px-2 py-0.5 font-bold ${
                merchantAvailable
                  ? 'border-emerald-400/45 bg-emerald-950/40 text-emerald-200'
                  : 'border-white/10 bg-[#0D142B] text-[#9DA5BA]'
              }`}
            >
              {merchantAvailable ? rt.merchantBrigReady : rt.merchantBrigVisited}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              data-testid="port-pilot-tale-btn"
              disabled={pilotClaimed}
              onClick={onClaimPilotTale}
              className={`flex cursor-pointer items-center gap-1 rounded-md border px-2 py-0.5 font-bold transition ${
                pilotClaimed
                  ? 'border-emerald-400/35 bg-emerald-950/40 text-emerald-200 opacity-75'
                  : 'border-[#7BE0FF]/55 bg-[#102647] text-[#9CE6FF] hover:border-[#7BE0FF]'
              }`}
            >
              <ScrollText className="h-3 w-3" />
              <span>{pilotClaimed ? rt.pilotTaleClaimed : rt.pilotTaleBtn}</span>
            </button>
            <button
              type="button"
              data-testid="port-crown-tide-btn"
              onClick={onToggleCrownTide}
              className={`flex cursor-pointer items-center gap-1 rounded-md border px-2 py-0.5 font-bold transition ${
                crownTideActive
                  ? 'border-rose-400/65 bg-rose-950/60 text-rose-200'
                  : 'border-[#F4C97A]/25 bg-[#0E1630] text-[#D8D0C2] hover:border-[#FFD27D]'
              }`}
            >
              <Sun className="h-3 w-3 text-[#FF9C7A]" />
              <span>{crownTideActive ? rt.crownTideActive : rt.crownTideInactive}</span>
            </button>
          </div>
        </div>

        {/* Tab Bar */}
        <div className="mb-2 flex shrink-0 flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1 rounded-xl border border-[#F4C97A]/20 bg-[#080C1E]/90 p-1">
            <button
              type="button"
              data-testid="tab-upgrades"
              onClick={() => handleSelectTab('upgrades')}
              className={`btn-premium flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold sm:px-2.5 sm:text-xs ${
                tab === 'upgrades'
                  ? 'bg-gradient-to-r from-[#B82D24] to-[#E0792C] text-[#FFF8EC] glow-amber'
                  : 'text-[#D8D0C2] hover:text-white'
              }`}
            >
              <Anchor className="h-3.5 w-3.5" />
              <span>{t.tabUpgrades}</span>
            </button>

            <button
              type="button"
              data-testid="tab-classes"
              onClick={() => handleSelectTab('classes')}
              className={`btn-premium flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold sm:px-2.5 sm:text-xs ${
                tab === 'classes'
                  ? 'bg-gradient-to-r from-[#B82D24] to-[#E0792C] text-[#FFF8EC] glow-amber'
                  : 'text-[#D8D0C2] hover:text-white'
              }`}
            >
              <Ship className="h-3.5 w-3.5" />
              <span>{et.tabClasses}</span>
            </button>

            <button
              type="button"
              data-testid="tab-officers"
              onClick={() => handleSelectTab('officers')}
              className={`btn-premium flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold sm:px-2.5 sm:text-xs ${
                tab === 'officers'
                  ? 'bg-gradient-to-r from-[#B82D24] to-[#E0792C] text-[#FFF8EC] glow-amber'
                  : 'text-[#D8D0C2] hover:text-white'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              <span>{t.tabOfficers}</span>
              <span className="font-mono-num rounded bg-[#070B19]/60 px-1 py-0.5 text-[10px] text-[#FFD27D]">
                {combinedActiveOfficers}/{MAX_ACTIVE_OFFICERS}
              </span>
            </button>

            <button
              type="button"
              data-testid="tab-tavern"
              onClick={() => handleSelectTab('tavern')}
              className={`btn-premium flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold sm:px-2.5 sm:text-xs ${
                tab === 'tavern'
                  ? 'bg-gradient-to-r from-[#B82D24] to-[#E0792C] text-[#FFF8EC] glow-amber'
                  : 'text-[#D8D0C2] hover:text-white'
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              <span>{rt.tabTavern}</span>
            </button>

            <button
              type="button"
              data-testid="tab-contracts"
              onClick={() => handleSelectTab('contracts')}
              className={`btn-premium flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold sm:px-2.5 sm:text-xs ${
                tab === 'contracts'
                  ? 'bg-gradient-to-r from-[#B82D24] to-[#E0792C] text-[#FFF8EC] glow-amber'
                  : 'text-[#D8D0C2] hover:text-white'
              }`}
            >
              <Skull className="h-3.5 w-3.5" />
              <span>{rt.tabContracts}</span>
            </button>

            <button
              type="button"
              data-testid="tab-perks"
              onClick={() => handleSelectTab('perks')}
              className={`btn-premium flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold sm:px-2.5 sm:text-xs ${
                tab === 'perks'
                  ? 'bg-gradient-to-r from-[#B82D24] to-[#E0792C] text-[#FFF8EC] glow-amber'
                  : 'text-[#D8D0C2] hover:text-white'
              }`}
            >
              <Crown className="h-3.5 w-3.5" />
              <span>{et.tabPerks}</span>
            </button>

            <button
              type="button"
              data-testid="tab-flagship"
              onClick={() => handleSelectTab('flagship')}
              className={`btn-premium flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold sm:px-2.5 sm:text-xs ${
                tab === 'flagship'
                  ? 'bg-gradient-to-r from-[#B82D24] to-[#E0792C] text-[#FFF8EC] glow-amber'
                  : 'text-[#D8D0C2] hover:text-white'
              }`}
            >
              <Flag className="h-3.5 w-3.5" />
              <span>{t.tabFlagship}</span>
            </button>

            <button
              type="button"
              data-testid="tab-cosmetics"
              onClick={() => handleSelectTab('cosmetics')}
              className={`btn-premium flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold sm:px-2.5 sm:text-xs ${
                tab === 'cosmetics'
                  ? 'bg-gradient-to-r from-[#B82D24] to-[#E0792C] text-[#FFF8EC] glow-amber'
                  : 'text-[#D8D0C2] hover:text-white'
              }`}
            >
              <Palette className="h-3.5 w-3.5" />
              <span>{rt.tabCosmetics}</span>
            </button>
          </div>
        </div>

        {/* Live Telemetry Summary Strip */}
        <div
          data-testid="shipyard-telemetry-strip"
          className="mb-2 shrink-0 rounded-xl border border-[#7BE0FF]/25 bg-[#080E24]/88 px-3 py-1.5"
        >
          <div className="mb-1 flex items-center justify-between text-[10px] font-extrabold tracking-[0.12em] text-[#8CE2FF] uppercase">
            <span>{et.shipyardSummaryTitle}</span>
            <span className="text-[#FFD27D]">{classLabel[profile.shipClass].name}</span>
          </div>
          <div className="grid grid-cols-5 gap-1.5 text-center sm:gap-2">
            <div className="rounded-lg bg-[#0D1634]/85 px-1.5 py-1">
              <p className="text-[9px] font-bold text-[#B8C4DC] uppercase">{et.statHp}</p>
              <p className="font-mono-num text-xs font-black text-emerald-300">
                {breakdown.current.maxHp}
              </p>
            </div>
            <div className="rounded-lg bg-[#0D1634]/85 px-1.5 py-1">
              <p className="text-[9px] font-bold text-[#B8C4DC] uppercase">{et.statDmg}</p>
              <p className="font-mono-num text-xs font-black text-amber-300">
                {Math.round(breakdown.current.damageMult * 100)}%
              </p>
            </div>
            <div className="rounded-lg bg-[#0D1634]/85 px-1.5 py-1">
              <p className="text-[9px] font-bold text-[#B8C4DC] uppercase">{et.statReload}</p>
              <p className="font-mono-num text-xs font-black text-[#FFF7E6]">
                {breakdown.current.reloadTime.toFixed(2)}s
              </p>
            </div>
            <div className="rounded-lg bg-[#0D1634]/85 px-1.5 py-1">
              <p className="text-[9px] font-bold text-[#B8C4DC] uppercase">{et.statSpeed}</p>
              <p className="font-mono-num text-xs font-black text-sky-300">
                {Math.round(breakdown.current.speedMult * 100)}%
              </p>
            </div>
            <div className="rounded-lg bg-[#0D1634]/85 px-1.5 py-1">
              <p className="text-[9px] font-bold text-[#B8C4DC] uppercase">{et.statSalvo}</p>
              <p className="font-mono-num text-xs font-black text-[#FFD27D]">
                {3 + breakdown.current.extraProjectiles}
              </p>
            </div>
          </div>
        </div>

        {/* Paginated Tab Body */}
        <div className="min-h-0 flex-1 overflow-hidden">
          {/* Tab 1: Upgrades */}
          {tab === 'upgrades' && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
              {upgSlice.items.map((stat) => {
                const level = clampLevel(profile.upgrades[stat], upgradeCap);
                const cost = getUpgradeCost(stat, level, upgradeCap);
                const isMax = cost === null;
                const canAfford = cost !== null && profile.doubloons >= cost;
                const meta = statMeta[stat];
                const deltaText = meta.getDeltaLabel();

                return (
                  <div
                    key={stat}
                    className="flex flex-col justify-between rounded-xl border border-[#F4C97A]/22 bg-gradient-to-b from-[#11193A]/88 to-[#080D20]/92 p-3 sm:p-3.5"
                  >
                    <div>
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {meta.icon}
                          <h3 className="text-sm font-extrabold text-[#FFF7E6]">{meta.title}</h3>
                        </div>
                        <span className="font-mono-num text-[11px] font-bold text-[#F4C97A]">
                          {t.upgTier} {level}/{upgradeCap}
                        </span>
                      </div>
                      <p className="mb-1.5 text-xs text-[#D7CEBE]/85">{meta.desc}</p>
                      {deltaText && (
                        <p className="mb-2 inline-flex items-center gap-1 rounded-md border border-[#7BE0FF]/30 bg-[#0D1F3F]/85 px-2 py-0.5 text-[10px] font-bold text-[#9CE6FF]">
                          <span>{et.statNextDelta}:</span>
                          <span className="font-mono-num text-[#FFF7E6]">{deltaText}</span>
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1">
                        {Array.from({ length: upgradeCap }).map((_, idx) => (
                          <span
                            key={idx}
                            className={`h-2 w-4 rounded-full transition-all sm:w-5 ${
                              idx < level
                                ? 'bg-gradient-to-r from-[#FF9838] to-[#FFE082] shadow-[0_0_8px_rgba(255,184,77,0.55)]'
                                : 'bg-[#182247]'
                            }`}
                          />
                        ))}
                      </div>

                      <button
                        type="button"
                        data-testid={`upgrade-${stat}`}
                        data-spark-burst="true"
                        disabled={isMax || !canAfford}
                        onClick={() => onBuyUpgrade(stat)}
                        className={`btn-premium font-mono-num flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-extrabold ${
                          isMax
                            ? 'border-emerald-400/35 bg-emerald-950/50 text-emerald-300'
                            : canAfford
                              ? 'border-[#FFD27D]/75 bg-gradient-to-r from-[#B82D24] to-[#E0792C] text-[#FFF8EC] glow-amber'
                              : 'border-[#F4C97A]/18 bg-[#0D1430]/80 text-[#9DA5BA] opacity-55'
                        }`}
                      >
                        {isMax ? (
                          <span>{t.upgMaxed}</span>
                        ) : (
                          <>
                            <Coins className="h-3.5 w-3.5 text-[#FFE082]" />
                            <span>{cost}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Tab 2: Ship Classes + Reinforced Hull Modules (Paginated Section View) */}
          {tab === 'classes' && activeClassPage.kind === 'classes' && (
            <div className={`grid grid-cols-1 gap-2 sm:gap-2.5 ${isTightViewport ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-4'}`}>
              {activeClassPage.items.map((classId) => {
                const spec = SHIP_CLASS_SPECS[classId];
                const owned = profile.ownedShipClasses.includes(classId);
                const equipped = profile.shipClass === classId;
                const canAfford = profile.doubloons >= spec.cost;

                return (
                  <div
                    key={classId}
                    data-testid={`ship-class-card-${classId}`}
                    className={`flex flex-col justify-between rounded-xl border p-2.5 sm:p-3 transition-all ${
                      equipped
                        ? 'border-[#FFD27D]/80 bg-gradient-to-b from-[#251A2A]/90 to-[#0C1026]/95 glow-amber'
                        : 'border-[#F4C97A]/22 bg-gradient-to-b from-[#11193A]/88 to-[#080D20]/92'
                    }`}
                  >
                    <div>
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Ship className="h-4 w-4 text-[#FFD27D]" />
                          <h3 className="text-sm font-extrabold text-[#FFF7E6]">
                            {classLabel[classId].name}
                          </h3>
                        </div>
                        {equipped && <Check className="h-4 w-4 text-emerald-300" />}
                      </div>
                      <p className="mb-1.5 text-xs leading-snug text-[#D7CEBE]/90">
                        {classLabel[classId].desc}
                      </p>
                      <div className="mb-2 grid grid-cols-2 gap-1 text-[10px] font-bold text-[#9CE6FF]">
                        <span>HP +{spec.hpBonus}</span>
                        <span>{et.statDmg} {Math.round(spec.damageMult * 100)}%</span>
                        <span>{et.statSalvo} +{spec.extraProjectiles}</span>
                        <span>Max {t.upgTier} {spec.upgradeCap}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      data-testid={`ship-class-btn-${classId}`}
                      disabled={equipped || (!owned && !canAfford)}
                      onClick={() => onSelectShipClass(classId)}
                      className={`btn-premium flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-extrabold ${
                        equipped
                          ? 'border-emerald-400/60 bg-emerald-950/60 text-emerald-200'
                          : owned
                            ? 'border-[#7BE0FF]/55 bg-[#102446]/90 text-[#9CE6FF] hover:border-[#9CE6FF]'
                            : canAfford
                              ? 'border-[#FFD27D]/75 bg-gradient-to-r from-[#B82D24] to-[#E0792C] text-[#FFF8EC] glow-amber'
                              : 'border-[#F4C97A]/18 bg-[#0D1430]/80 text-[#9DA5BA] opacity-55'
                      }`}
                    >
                      {equipped ? (
                        <span>{t.crestEquippedBtn}</span>
                      ) : owned ? (
                        <span>{t.crestEquipBtn}</span>
                      ) : (
                        <>
                          <Coins className="h-3.5 w-3.5 text-[#FFE082]" />
                          <span className="font-mono-num">{spec.cost}</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'classes' && activeClassPage.kind === 'hull' && (
            <div>
              <div className="mb-2 flex items-center gap-2 text-xs font-bold tracking-[0.1em] text-[#7BE0FF] uppercase">
                <Shield className="h-3.5 w-3.5" />
                <span>{et.hullModulesTitle}</span>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
                {activeClassPage.items.map((modId) => {
                  const spec = HULL_MODULE_SPECS[modId];
                  const owned = profile.ownedHullModules.includes(modId);
                  const equipped = profile.equippedHullModule === modId;
                  const canAfford = profile.doubloons >= spec.cost;

                  return (
                    <div
                      key={modId}
                      data-testid={`hull-module-card-${modId}`}
                      className={`flex flex-col justify-between rounded-xl border p-3.5 transition-all ${
                        equipped
                          ? 'border-[#7BE0FF]/80 bg-gradient-to-b from-[#13253D]/92 to-[#091022]/95'
                          : 'border-[#F4C97A]/22 bg-gradient-to-b from-[#11193A]/88 to-[#080D20]/92'
                      }`}
                    >
                      <div>
                        <div className="mb-1 flex items-center justify-between gap-2">
                          <h4 className="text-sm font-extrabold text-[#FFF7E6]">
                            {moduleLabel[modId].name}
                          </h4>
                          {equipped && <Check className="h-4 w-4 text-emerald-300" />}
                        </div>
                        <p className="mb-2.5 text-xs leading-relaxed text-[#D7CEBE]/90">
                          {moduleLabel[modId].desc}
                        </p>
                      </div>

                      <button
                        type="button"
                        data-testid={`hull-module-btn-${modId}`}
                        disabled={equipped || (!owned && !canAfford)}
                        onClick={() => onSelectHullModule(modId)}
                        className={`btn-premium flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-extrabold ${
                          equipped
                            ? 'border-emerald-400/60 bg-emerald-950/60 text-emerald-200'
                            : owned
                              ? 'border-[#7BE0FF]/55 bg-[#102446]/90 text-[#9CE6FF] hover:border-[#9CE6FF]'
                              : canAfford
                                ? 'border-[#FFD27D]/75 bg-gradient-to-r from-[#B82D24] to-[#E0792C] text-[#FFF8EC] glow-amber'
                                : 'border-[#F4C97A]/18 bg-[#0D1430]/80 text-[#9DA5BA] opacity-55'
                        }`}
                      >
                        {equipped ? (
                          <span>{t.crestEquippedBtn}</span>
                        ) : owned ? (
                          <span>{t.crestEquipBtn}</span>
                        ) : (
                          <>
                            <Coins className="h-3.5 w-3.5 text-[#FFE082]" />
                            <span className="font-mono-num">{spec.cost}</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tab 3: Officers */}
          {tab === 'officers' && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
              {offSlice.items.map((officerId) => {
                const spec = OFFICER_SPECS[officerId];
                const isHired = profile.hiredOfficers.includes(officerId);
                const isActive = profile.activeOfficers.includes(officerId);
                const canAfford = profile.doubloons >= spec.cost;

                return (
                  <div
                    key={officerId}
                    className={`flex flex-col justify-between rounded-xl border p-3.5 transition-all ${
                      isActive
                        ? 'border-[#FFD27D]/80 bg-gradient-to-b from-[#251A2A]/90 to-[#0C1026]/95 glow-amber'
                        : 'border-[#F4C97A]/22 bg-gradient-to-b from-[#11193A]/88 to-[#080D20]/92'
                    }`}
                  >
                    <div>
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {officerIcons[officerId]}
                          <h3 className="text-sm font-extrabold text-[#FFF7E6]">
                            {spec.nameKey in et
                              ? et[spec.nameKey as keyof typeof et]
                              : t[spec.nameKey as keyof typeof t]}
                          </h3>
                        </div>
                        {isActive && <Check className="h-4 w-4 text-emerald-300" />}
                      </div>
                      <p className="mb-3 text-xs leading-relaxed text-[#D7CEBE]/90">
                        {spec.descKey in et
                          ? et[spec.descKey as keyof typeof et]
                          : t[spec.descKey as keyof typeof t]}
                      </p>
                    </div>

                    <button
                      type="button"
                      data-testid={`officer-${officerId}`}
                      data-spark-burst="true"
                      disabled={!isHired && !canAfford}
                      onClick={() => onHireOrToggleOfficer(officerId)}
                      className={`btn-premium flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-extrabold ${
                        isActive
                          ? 'border-emerald-400/60 bg-emerald-950/60 text-emerald-200'
                          : isHired
                            ? 'border-[#7BE0FF]/55 bg-[#102446]/90 text-[#9CE6FF] hover:border-[#9CE6FF]'
                            : canAfford
                              ? 'border-[#FFD27D]/75 bg-gradient-to-r from-[#B82D24] to-[#E0792C] text-[#FFF8EC] glow-amber'
                              : 'border-[#F4C97A]/18 bg-[#0D1430]/80 text-[#9DA5BA] opacity-55'
                      }`}
                    >
                      {isHired ? (
                        <span>{isActive ? t.equippedLabel : t.equipBtn}</span>
                      ) : (
                        <>
                          <span>{t.hireBtn}</span>
                          <span className="font-mono-num flex items-center gap-1 text-[#FFE082]">
                            <Coins className="h-3.5 w-3.5" />
                            {spec.cost}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Tab 4: Captain Perks */}
          {tab === 'perks' && (
            <div
              className={`grid grid-cols-1 gap-2.5 sm:gap-3 ${
                isCompactWidth || isShortHeight ? 'sm:grid-cols-2' : 'sm:grid-cols-3'
              }`}
            >
              {perkSlice.items.map((perkId) => {
                const spec = CAPTAIN_PERK_SPECS[perkId];
                const unlocked = profile.unlockedPerks.includes(perkId);
                const canAfford = profile.doubloons >= spec.cost;

                return (
                  <div
                    key={perkId}
                    data-testid={`perk-card-${perkId}`}
                    className={`flex flex-col justify-between rounded-xl border p-3.5 transition-all ${
                      unlocked
                        ? 'border-emerald-400/55 bg-gradient-to-b from-[#122624]/90 to-[#08101E]/95'
                        : 'border-[#F4C97A]/22 bg-gradient-to-b from-[#11193A]/88 to-[#080D20]/92'
                    }`}
                  >
                    <div>
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <Crown
                            className={`h-4 w-4 shrink-0 ${unlocked ? 'text-emerald-300' : 'text-[#FFD27D]'}`}
                          />
                          <h3 className="text-xs font-extrabold text-[#FFF7E6] sm:text-sm">
                            {perkLabel[perkId].name}
                          </h3>
                        </div>
                        {unlocked && <Check className="h-4 w-4 shrink-0 text-emerald-300" />}
                      </div>
                      <p className="mb-2.5 text-[11px] leading-snug text-[#D7CEBE]/90 sm:text-xs">
                        {perkLabel[perkId].desc}
                      </p>
                    </div>

                    <button
                      type="button"
                      data-testid={`perk-btn-${perkId}`}
                      disabled={unlocked || !canAfford}
                      onClick={() => onUnlockPerk(perkId)}
                      className={`btn-premium flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-extrabold ${
                        unlocked
                          ? 'border-emerald-400/60 bg-emerald-950/60 text-emerald-200'
                          : canAfford
                            ? 'border-[#FFD27D]/75 bg-gradient-to-r from-[#B82D24] to-[#E0792C] text-[#FFF8EC] glow-amber'
                            : 'border-[#F4C97A]/18 bg-[#0D1430]/80 text-[#9DA5BA] opacity-55'
                      }`}
                    >
                      {unlocked ? (
                        <span>{et.perkUnlocked}</span>
                      ) : (
                        <>
                          <Coins className="h-3.5 w-3.5 text-[#FFE082]" />
                          <span className="font-mono-num">{spec.cost}</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Tab 5: Flagship (Paginated Crests & 3D Bow Figureheads) */}
          {tab === 'flagship' && activeFlagshipPage.kind === 'crests' && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
              {activeFlagshipPage.items.map((crestId) => {
                const spec = SHIP_CREST_SPECS[crestId];
                const owned = profile.ownedCrests.includes(crestId);
                const equipped = profile.equippedCrest === crestId;
                const canAfford = profile.doubloons >= spec.cost;
                const toCssHex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

                return (
                  <div
                    key={crestId}
                    className={`flex flex-col justify-between rounded-xl border p-2.5 transition-all ${
                      equipped
                        ? 'border-[#FFD27D]/80 bg-gradient-to-b from-[#251A2A]/90 to-[#0C1026]/95 glow-amber'
                        : 'border-[#F4C97A]/22 bg-gradient-to-b from-[#11193A]/88 to-[#080D20]/92'
                    }`}
                  >
                    <div>
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-1 rounded-md border border-white/15 bg-[#070B18]/85 px-1.5 py-0.5">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: toCssHex(spec.sailHex) }}
                            />
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: toCssHex(spec.pennantHex) }}
                            />
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: toCssHex(spec.lanternHex) }}
                            />
                          </div>
                          <h3 className="text-sm font-extrabold text-[#FFF7E6]">
                            {t[spec.nameKey]}
                          </h3>
                        </div>
                        {equipped && <Check className="h-4 w-4 text-emerald-300" />}
                      </div>
                      <p className="mb-1 text-xs leading-snug text-[#D7CEBE]/90">
                        {t[spec.descKey]}
                      </p>
                      <p className="mb-1.5 rounded-lg border border-[#7BE0FF]/25 bg-[#0A1432]/85 px-2 py-1 text-[11px] font-bold text-[#9CE6FF]">
                        {crestPassives[crestId]}
                      </p>
                    </div>

                    <button
                      type="button"
                      data-testid={`crest-${crestId}`}
                      data-spark-burst="true"
                      disabled={equipped || (!owned && !canAfford)}
                      onClick={() => onSelectCrest(crestId)}
                      className={`btn-premium flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-extrabold ${
                        equipped
                          ? 'border-emerald-400/60 bg-emerald-950/60 text-emerald-200'
                          : owned
                            ? 'border-[#7BE0FF]/55 bg-[#102446]/90 text-[#9CE6FF] hover:border-[#9CE6FF]'
                            : canAfford
                              ? 'border-[#FFD27D]/75 bg-gradient-to-r from-[#B82D24] to-[#E0792C] text-[#FFF8EC] glow-amber'
                              : 'border-[#F4C97A]/18 bg-[#0D1430]/80 text-[#9DA5BA] opacity-55'
                      }`}
                    >
                      {equipped ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>{t.crestEquippedBtn}</span>
                        </>
                      ) : owned ? (
                        <span>{t.crestEquipBtn}</span>
                      ) : (
                        <>
                          <Coins className="h-3.5 w-3.5 text-[#FFE082]" />
                          <span className="font-mono-num">{spec.cost}</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'flagship' && activeFlagshipPage.kind === 'figureheads' && (
            <div>
              <div className="mb-2 flex items-center gap-2 text-xs font-bold tracking-[0.1em] text-[#FFD27D] uppercase">
                <Sparkles className="h-3.5 w-3.5" />
                <span>{et.figureheadsTitle}</span>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
                {activeFlagshipPage.items.map((figId) => {
                  const spec = FIGUREHEAD_SPECS[figId];
                  const owned = profile.ownedFigureheads.includes(figId);
                  const equipped = profile.equippedFigurehead === figId;
                  const canAfford = profile.doubloons >= spec.cost;

                  return (
                    <div
                      key={figId}
                      data-testid={`figurehead-card-${figId}`}
                      className={`flex flex-col justify-between rounded-xl border p-3.5 transition-all ${
                        equipped
                          ? 'border-[#FFD27D]/80 bg-gradient-to-b from-[#251A2A]/90 to-[#0C1026]/95 glow-amber'
                          : 'border-[#F4C97A]/22 bg-gradient-to-b from-[#11193A]/88 to-[#080D20]/92'
                      }`}
                    >
                      <div>
                        <div className="mb-1 flex items-center justify-between gap-2">
                          <h4 className="text-sm font-extrabold text-[#FFF7E6]">
                            {figLabel[figId].name}
                          </h4>
                          {equipped && <Check className="h-4 w-4 text-emerald-300" />}
                        </div>
                        <p className="mb-2.5 text-xs leading-relaxed text-[#D7CEBE]/90">
                          {figLabel[figId].desc}
                        </p>
                      </div>

                      <button
                        type="button"
                        data-testid={`figurehead-btn-${figId}`}
                        disabled={equipped || (!owned && !canAfford)}
                        onClick={() => onSelectFigurehead(figId)}
                        className={`btn-premium flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-extrabold ${
                          equipped
                            ? 'border-emerald-400/60 bg-emerald-950/60 text-emerald-200'
                            : owned
                              ? 'border-[#7BE0FF]/55 bg-[#102446]/90 text-[#9CE6FF] hover:border-[#9CE6FF]'
                              : canAfford
                                ? 'border-[#FFD27D]/75 bg-gradient-to-r from-[#B82D24] to-[#E0792C] text-[#FFF8EC] glow-amber'
                                : 'border-[#F4C97A]/18 bg-[#0D1430]/80 text-[#9DA5BA] opacity-55'
                        }`}
                      >
                        {equipped ? (
                          <span>{t.crestEquippedBtn}</span>
                        ) : owned ? (
                          <span>{t.crestEquipBtn}</span>
                        ) : (
                          <>
                            <Coins className="h-3.5 w-3.5 text-[#FFE082]" />
                            <span className="font-mono-num">{spec.cost}</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tab: Extinguished Lighthouse Tavern Officers & Rumor Charts */}
          {tab === 'tavern' && (
            <div className="space-y-2">
              {activeTavernPage.kind === 'officers' && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px]">
                    <span className="font-extrabold tracking-[0.1em] text-[#FFD27D] uppercase">
                      {rt.tavernTitle} · {combinedActiveOfficers}/{MAX_ACTIVE_OFFICERS}
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {OFFICER_SYNERGY_IDS.map((synId) => {
                        const active = activeSynergies.includes(synId);
                        const name = rt[`syn_${synId}Name` as keyof typeof rt];
                        return (
                          <span
                            key={synId}
                            title={rt[`syn_${synId}Desc` as keyof typeof rt]}
                            className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                              active
                                ? 'border border-emerald-400/60 bg-emerald-950/60 text-emerald-200'
                                : 'border border-white/10 bg-[#0B1228] text-[#9DA5BA]'
                            }`}
                          >
                            {name}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {activeTavernPage.items.map((offId) => {
                      const spec = TAVERN_OFFICER_SPECS[offId];
                      const unlocked = spec.requiresNgPlusVexmoreSpare
                        ? profile.vexmoreSpared
                        : spec.requiredSecret
                          ? profile.completedSecrets.includes(spec.requiredSecret)
                          : true;
                      const isHired = profile.hiredTavernOfficers.includes(offId);
                      const isActive = profile.activeTavernOfficers.includes(offId);
                      const canAfford = profile.glory >= spec.gloryCost;
                      const name = rt[`tav_${offId}Name` as keyof typeof rt];
                      const desc = rt[`tav_${offId}Desc` as keyof typeof rt];
                      const reqLabel = spec.requiresNgPlusVexmoreSpare
                        ? rt.ngPlusTitle
                        : spec.requiredSecret
                          ? t[SECRET_QUEST_SPECS[spec.requiredSecret].titleKey]
                          : '';

                      return (
                        <div
                          key={offId}
                          data-testid={`tavern-officer-card-${offId}`}
                          className={`flex flex-col justify-between rounded-xl border p-2.5 transition-all ${
                            isActive
                              ? 'border-[#7BE0FF]/80 bg-gradient-to-b from-[#13293F]/90 to-[#080F22]/95'
                              : 'border-[#F4C97A]/20 bg-gradient-to-b from-[#11193A]/88 to-[#080D20]/92'
                          }`}
                        >
                          <div>
                            <div className="mb-1 flex items-center justify-between gap-2">
                              <h4 className="truncate text-xs font-extrabold text-[#FFF7E6] sm:text-sm">
                                {name}
                              </h4>
                              {isActive && <Check className="h-3.5 w-3.5 shrink-0 text-emerald-300" />}
                            </div>
                            <p className="mb-1 text-[11px] leading-snug text-[#D7CEBE]/90">{desc}</p>
                            {!unlocked && reqLabel && (
                              <p className="mb-1.5 text-[10px] font-bold text-[#F4C97A]/80">
                                {t.lockedLabel}: {reqLabel}
                              </p>
                            )}
                          </div>

                          <button
                            type="button"
                            data-testid={`tavern-officer-${offId}`}
                            disabled={!unlocked || (!isHired && !canAfford)}
                            onClick={() => onHireOrToggleTavernOfficer(offId)}
                            className={`btn-premium flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-extrabold ${
                              !unlocked
                                ? 'border-white/10 bg-[#0B1024]/70 text-[#8F98B0] opacity-60'
                                : isActive
                                  ? 'border-emerald-400/60 bg-emerald-950/60 text-emerald-200'
                                  : isHired
                                    ? 'border-[#7BE0FF]/55 bg-[#102446]/90 text-[#9CE6FF]'
                                    : canAfford
                                      ? 'border-[#7BE0FF]/75 bg-gradient-to-r from-[#1A4E80] to-[#2B7DB8] text-[#FFF8EC]'
                                      : 'border-[#F4C97A]/18 bg-[#0D1430]/80 text-[#9DA5BA] opacity-55'
                            }`}
                          >
                            {!unlocked ? (
                              <span>{t.lockedLabel}</span>
                            ) : isHired ? (
                              <span>{isActive ? t.equippedLabel : t.equipBtn}</span>
                            ) : (
                              <>
                                <span>{t.hireBtn}</span>
                                <span className="font-mono-num flex items-center gap-1 text-[#7BE0FF]">
                                  <Sparkles className="h-3 w-3" />
                                  {spec.gloryCost}
                                </span>
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}

              {activeTavernPage.kind === 'rumors' && (
                <>
                  <div className="flex items-center justify-between text-[11px] font-extrabold text-[#FFD27D]">
                    <span className="flex items-center gap-1.5 uppercase">
                      <MapIcon className="h-3.5 w-3.5" />
                      {rt.rumorMapsTitle}
                    </span>
                    <span className="font-mono-num text-[#9CE6FF]">{rumorCost}g</span>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {activeTavernPage.items.map((secId) => {
                      const revealed = portState.rumorMappedSecrets.includes(secId);
                      const completed = profile.completedSecrets.includes(secId);
                      const canAfford = profile.doubloons >= rumorCost;
                      return (
                        <div
                          key={secId}
                          data-testid={`rumor-card-${secId}`}
                          className={`flex flex-col justify-between rounded-xl border p-2.5 ${
                            revealed || completed
                              ? 'border-emerald-400/45 bg-emerald-950/35'
                              : 'border-[#F4C97A]/22 bg-[#0D1533]/90'
                          }`}
                        >
                          <p className="mb-1.5 text-xs font-extrabold text-[#FFF7E6]">
                            {t[SECRET_QUEST_SPECS[secId].titleKey]}
                          </p>
                          <button
                            type="button"
                            data-testid={`rumor-map-${secId}`}
                            disabled={revealed || completed || !canAfford}
                            onClick={() => onBuyRumorMap(secId)}
                            className={`btn-premium flex w-full cursor-pointer items-center justify-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-extrabold ${
                              revealed || completed
                                ? 'border-emerald-400/50 bg-emerald-950/60 text-emerald-200'
                                : canAfford
                                  ? 'border-[#FFD27D]/70 bg-gradient-to-r from-[#B82D24] to-[#E0792C] text-[#FFF8EC]'
                                  : 'border-white/15 bg-[#0A1024] text-[#9DA5BA] opacity-55'
                            }`}
                          >
                            {revealed || completed ? (
                              <span>{rt.rumorRevealed}</span>
                            ) : (
                              <>
                                <span>{rt.rumorBuyBtn}</span>
                                <span className="font-mono-num">{rumorCost}g</span>
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}

          {/* Tab: Procedural Daily & Weekly Black Contracts */}
          {tab === 'contracts' && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px]">
                <span className="font-extrabold tracking-[0.1em] text-[#FF9C7A] uppercase">
                  {activeContractPage.kind === 'weekly'
                    ? rt.contractsWeeklyTitle
                    : rt.contractsDailyTitle}
                </span>
                <div className="flex flex-wrap items-center gap-1">
                  <span className="font-bold text-[#F4C97A]">{rt.stakeLabel}:</span>
                  {CURSED_STAKE_IDS.map((stakeId) => (
                    <button
                      key={stakeId}
                      type="button"
                      data-testid={`stake-select-${stakeId}`}
                      onClick={() => onSelectCustomStake(stakeId)}
                      className={`cursor-pointer rounded border px-1.5 py-0.5 text-[9px] font-bold transition ${
                        selectedStake === stakeId
                          ? 'border-rose-400/80 bg-rose-950/75 text-rose-100'
                          : 'border-white/15 bg-[#0B1228] text-[#B8C4DC]'
                      }`}
                    >
                      {rt[`stake_${stakeId}` as keyof typeof rt]}
                    </button>
                  ))}
                </div>
              </div>

              <div className={`grid grid-cols-1 gap-2.5 ${isTightViewport ? '' : 'sm:grid-cols-3'}`}>
                {activeContractPage.items.map((contract) => {
                  const riskLabel =
                    contract.risk === 'cursed'
                      ? rt.riskCursed
                      : contract.risk === 'stormy'
                        ? rt.riskStormy
                        : rt.riskNormal;
                  const objLabel = rt[`obj_${contract.objective}` as keyof typeof rt];
                  const effectiveContract: GeneratedContract =
                    contract.risk === 'cursed' ? { ...contract, stake: selectedStake } : contract;
                  return (
                    <div
                      key={contract.id}
                      data-testid={`generated-contract-${contract.id}`}
                      className={`flex flex-col justify-between rounded-xl border p-3 ${
                        contract.risk === 'cursed'
                          ? 'border-rose-400/60 bg-gradient-to-b from-[#3A1018]/90 to-[#110814]/95'
                          : contract.risk === 'stormy'
                            ? 'border-amber-400/55 bg-gradient-to-b from-[#291C10]/90 to-[#0C1022]/95'
                            : 'border-[#7BE0FF]/35 bg-gradient-to-b from-[#111D3B]/90 to-[#080E20]/95'
                      }`}
                    >
                      <div>
                        <div className="mb-1 flex items-center justify-between gap-1 text-[10px] font-extrabold uppercase">
                          <span
                            className={
                              contract.risk === 'cursed'
                                ? 'text-rose-300'
                                : contract.risk === 'stormy'
                                  ? 'text-amber-300'
                                  : 'text-[#8CE2FF]'
                            }
                          >
                            {riskLabel}
                          </span>
                          <span className="font-mono-num text-[#F4C97A]">
                            {t.actLabel} {contract.actId}
                          </span>
                        </div>
                        <p className="mb-1.5 text-xs font-extrabold leading-snug text-[#FFF7E6]">
                          {objLabel} ({contract.targetCount})
                        </p>
                        <div className="mb-2 flex flex-wrap gap-1">
                          {contract.seaLaws.map((law) => (
                            <span
                              key={law}
                              className="rounded border border-white/15 bg-[#070C1B]/80 px-1.5 py-0.5 text-[9px] text-[#D7CEBE]"
                            >
                              {rt[`law_${law}` as keyof typeof rt]}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-extrabold">
                          <span className="font-mono-num text-[#FFE082]">
                            +{contract.doubloonsReward}g
                          </span>
                          <span className="font-mono-num text-[#7BE0FF]">
                            +{contract.gloryReward * (crownTideActive ? 2 : 1)} ★
                          </span>
                        </div>
                        {contract.isWeekly && (
                          <p className="text-[9px] font-bold text-emerald-300">{rt.weeklyRewardTag}</p>
                        )}
                        <button
                          type="button"
                          data-testid={`launch-contract-${contract.id}`}
                          onClick={() => onLaunchGeneratedContract(effectiveContract)}
                          className="btn-premium sheen-gold flex w-full cursor-pointer items-center justify-center gap-1 rounded-lg border border-[#FFD27D]/80 bg-gradient-to-r from-[#B82D24] to-[#E0792C] px-2.5 py-1.5 text-[11px] font-extrabold text-[#FFF8EC]"
                        >
                          <Play className="h-3 w-3" />
                          <span>{rt.launchContractBtn}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tab: Banners, Sail Dyes, Lanterns, Wakes & Showcase Card */}
          {tab === 'cosmetics' && activeCosmeticsPage.kind === 'banners' && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {BANNER_IDS.map((bannerId) => {
                const spec = BANNER_SPECS[bannerId];
                const owned = profile.ownedBanners.includes(bannerId);
                const equipped = profile.equippedBanner === bannerId;
                const locked =
                  !owned &&
                  ((Boolean(spec.requiresNgPlus) &&
                    profile.ngPlusClearedCount === 0 &&
                    !profile.ngPlusUnlocked) ||
                    (Boolean(spec.requiresDlc) &&
                      !profile.clearedDlcSeas.includes(spec.requiresDlc!)));
                const canAfford = profile.glory >= spec.gloryCost;
                const toCssHex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
                return (
                  <div
                    key={bannerId}
                    data-testid={`banner-card-${bannerId}`}
                    className={`flex flex-col justify-between rounded-xl border p-2.5 ${
                      equipped
                        ? 'border-[#FFD27D]/80 bg-[#251A2A]/90'
                        : 'border-[#F4C97A]/20 bg-[#0E1532]/90'
                    }`}
                  >
                    <div className="mb-1.5 flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/25"
                          style={{ backgroundColor: toCssHex(spec.pennantHex) }}
                        />
                        <span className="truncate text-xs font-extrabold text-[#FFF7E6]">
                          {rt[`banner_${bannerId}` as keyof typeof rt]}
                        </span>
                      </div>
                      {equipped && <Check className="h-3.5 w-3.5 shrink-0 text-emerald-300" />}
                    </div>
                    <button
                      type="button"
                      data-testid={`banner-btn-${bannerId}`}
                      disabled={equipped || locked || (!owned && !canAfford)}
                      onClick={() => onUnlockOrEquipBanner(bannerId)}
                      className={`btn-premium flex w-full cursor-pointer items-center justify-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-extrabold ${
                        equipped
                          ? 'border-emerald-400/60 bg-emerald-950/60 text-emerald-200'
                          : locked
                            ? 'border-white/10 bg-[#0A1024] text-[#8F98B0] opacity-60'
                            : owned
                              ? 'border-[#7BE0FF]/55 bg-[#102446] text-[#9CE6FF]'
                              : canAfford
                                ? 'border-[#7BE0FF]/75 bg-gradient-to-r from-[#1A4E80] to-[#2B7DB8] text-[#FFF8EC]'
                                : 'border-white/15 bg-[#0A1024] text-[#9DA5BA] opacity-55'
                      }`}
                    >
                      {equipped ? (
                        <span>{t.crestEquippedBtn}</span>
                      ) : locked ? (
                        <span>{t.lockedLabel}</span>
                      ) : owned ? (
                        <span>{t.crestEquipBtn}</span>
                      ) : (
                        <span className="font-mono-num">★ {spec.gloryCost}</span>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'cosmetics' && activeCosmeticsPage.kind === 'sailsLanterns' && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="rounded-xl border border-[#F4C97A]/20 bg-[#0B122A]/90 p-2.5">
                <p className="mb-1.5 text-[11px] font-extrabold text-[#FFD27D] uppercase">
                  {rt.cosmeticsSailsTitle}
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {SAIL_DYE_IDS.map((id) => {
                    const spec = SAIL_DYE_SPECS[id];
                    const owned = profile.ownedSailDyes.includes(id);
                    const equipped = profile.equippedSailDye === id;
                    const canAfford = profile.glory >= spec.gloryCost;
                    return (
                      <button
                        key={id}
                        type="button"
                        data-testid={`sail-dye-btn-${id}`}
                        disabled={equipped || (!owned && !canAfford)}
                        onClick={() => onUnlockOrEquipCosmetic('sail', id)}
                        className={`flex cursor-pointer items-center justify-between gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold ${
                          equipped
                            ? 'border-emerald-400/70 bg-emerald-950/60 text-emerald-200'
                            : owned
                              ? 'border-[#7BE0FF]/45 bg-[#112244] text-[#DDF4FF]'
                              : 'border-white/15 bg-[#080E20] text-[#D7CEBE]'
                        }`}
                      >
                        <span className="truncate">{rt[`sail_${id}` as keyof typeof rt]}</span>
                        <span className="font-mono-num shrink-0 text-[#7BE0FF]">
                          {equipped ? '✓' : owned ? t.equipBtn : `★${spec.gloryCost}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-xl border border-[#F4C97A]/20 bg-[#0B122A]/90 p-2.5">
                <p className="mb-1.5 text-[11px] font-extrabold text-[#7BE0FF] uppercase">
                  {rt.cosmeticsLanternsTitle}
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {LANTERN_COLOR_IDS.map((id) => {
                    const spec = LANTERN_COLOR_SPECS[id];
                    const owned = profile.ownedLanterns.includes(id);
                    const equipped = profile.equippedLantern === id;
                    const canAfford = profile.glory >= spec.gloryCost;
                    return (
                      <button
                        key={id}
                        type="button"
                        data-testid={`lantern-btn-${id}`}
                        disabled={equipped || (!owned && !canAfford)}
                        onClick={() => onUnlockOrEquipCosmetic('lantern', id)}
                        className={`flex cursor-pointer items-center justify-between gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold ${
                          equipped
                            ? 'border-emerald-400/70 bg-emerald-950/60 text-emerald-200'
                            : owned
                              ? 'border-[#7BE0FF]/45 bg-[#112244] text-[#DDF4FF]'
                              : 'border-white/15 bg-[#080E20] text-[#D7CEBE]'
                        }`}
                      >
                        <span className="truncate">{rt[`lantern_${id}` as keyof typeof rt]}</span>
                        <span className="font-mono-num shrink-0 text-[#7BE0FF]">
                          {equipped ? '✓' : owned ? t.equipBtn : `★${spec.gloryCost}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'cosmetics' && activeCosmeticsPage.kind === 'wakesShowcase' && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="rounded-xl border border-[#F4C97A]/20 bg-[#0B122A]/90 p-2.5">
                <p className="mb-1.5 text-[11px] font-extrabold text-[#FFD27D] uppercase">
                  {rt.cosmeticsWakesTitle}
                </p>
                <div className="grid grid-cols-1 gap-1.5">
                  {WAKE_TRAIL_IDS.map((id) => {
                    const spec = WAKE_TRAIL_SPECS[id];
                    const owned = profile.ownedWakes.includes(id);
                    const equipped = profile.equippedWake === id;
                    const canAfford = profile.glory >= spec.gloryCost;
                    return (
                      <button
                        key={id}
                        type="button"
                        data-testid={`wake-btn-${id}`}
                        disabled={equipped || (!owned && !canAfford)}
                        onClick={() => onUnlockOrEquipCosmetic('wake', id)}
                        className={`flex cursor-pointer items-center justify-between gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold ${
                          equipped
                            ? 'border-emerald-400/70 bg-emerald-950/60 text-emerald-200'
                            : owned
                              ? 'border-[#7BE0FF]/45 bg-[#112244] text-[#DDF4FF]'
                              : 'border-white/15 bg-[#080E20] text-[#D7CEBE]'
                        }`}
                      >
                        <span className="truncate">{rt[`wake_${id}` as keyof typeof rt]}</span>
                        <span className="font-mono-num shrink-0 text-[#7BE0FF]">
                          {equipped ? '✓' : owned ? t.equipBtn : `★${spec.gloryCost}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div
                data-testid="captain-showcase-card"
                className="flex flex-col justify-between rounded-xl border border-[#7BE0FF]/35 bg-gradient-to-b from-[#10203E]/92 to-[#070D1F]/95 p-3"
              >
                <div>
                  <p className="mb-1 text-[11px] font-extrabold text-[#8CE2FF] uppercase">
                    {rt.showcaseCardTitle}
                  </p>
                  <p className="text-xs font-extrabold text-[#FFF7E6]">
                    {rt[`banner_${showcaseCard.bannerId}` as keyof typeof rt]} · {classLabel[showcaseCard.shipClass].name}
                  </p>
                  <p className="mt-1 font-mono-num text-[11px] text-[#D7CEBE]">
                    ★ {showcaseCard.glory} · {t.endlessBadge}: {showcaseCard.endlessBestWave} · {t.secretsBtn}: {showcaseCard.secretsCompleted}/9 · NG+: {showcaseCard.ngPlusClearedCount}
                  </p>
                  {showcaseCard.hasOfficerPersonalFlag && (
                    <p className="mt-1 text-[10px] font-bold text-emerald-300">
                      {rt.personalFlagActive}
                    </p>
                  )}
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {DLC_TOOL_IDS.map((toolId) => {
                    const hasTool = profile.ownedDlcTools.includes(toolId);
                    return (
                      <span
                        key={toolId}
                        className={`rounded border px-1.5 py-0.5 text-[9px] font-bold ${
                          hasTool
                            ? 'border-emerald-400/55 bg-emerald-950/60 text-emerald-200'
                            : 'border-white/10 bg-[#0A1024] text-[#8F98B0]'
                        }`}
                      >
                        {rt[`tool_${toolId}` as keyof typeof rt]}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer with Pagination & Actions */}
        <div className="mt-3 flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#F4C97A]/15 pt-2.5">
          <div className="text-xs text-[#D8D0C2]/80">
            {selectedMode === 'endless' ? (
              <span className="font-bold text-[#9CE6FF]">{actTitle}</span>
            ) : (
              <>
                <span className="font-bold text-[#F4C97A]">
                  {t.actLabel} {selectedAct}:
                </span>{' '}
                <span>{actTitle}</span>
              </>
            )}
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-2">
            <ModalPager
              page={activePage}
              totalPages={tabTotalPages}
              prevLabel={et.prevPageBtn}
              nextLabel={et.nextPageBtn}
              onPrev={() => setPage((p) => Math.max(0, p - 1))}
              onNext={() => setPage((p) => Math.min(tabTotalPages - 1, p + 1))}
            />
            <button
              type="button"
              onClick={onClose}
              className="btn-premium cursor-pointer rounded-xl border border-[#F4C97A]/30 bg-[#10183A]/90 px-3.5 py-2 text-xs font-bold tracking-wider text-[#F5EAD2] uppercase hover:border-[#FFB84D]"
            >
              {t.close}
            </button>
            <button
              type="button"
              onClick={onSailSelectedAct}
              className="btn-premium sheen-gold glow-crimson flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#FFD27D]/80 bg-gradient-to-r from-[#B82D24] via-[#DA422B] to-[#E0792C] px-4 py-2 text-xs font-extrabold tracking-[0.12em] text-[#FFF8EC] uppercase"
            >
              <Play className="h-3.5 w-3.5" />
              <span>{t.sailSelectedAct}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});
