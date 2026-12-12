import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CeremonialBanner } from './components/CeremonialBanner';
import { ChapterSelectModal } from './components/ChapterSelectModal';
import { ChronicleModal } from './components/ChronicleModal';
import { ControlsModal } from './components/ControlsModal';
import { CursorSparkOverlay } from './components/CursorSparkOverlay';
import { EncounterModal } from './components/EncounterModal';
import { GameHud } from './components/GameHud';
import { HarborModal } from './components/HarborModal';
import { LoadingProgressOverlay } from './components/LoadingProgressOverlay';
import { SecretsModal } from './components/SecretsModal';
import { StatusModal } from './components/StatusModal';
import { MainMenu } from './components/MainMenu';
import { TuningDock } from './components/TuningDock';
import { ViewportAtmosphereOverlay } from './components/ViewportAtmosphereOverlay';
import { useDeviceType } from './hooks/useDeviceType';
import { getBossUltimatumKey } from './game/lore';
import {
  getBossPhase2Key,
  type BlackContractId,
  type ShipCrestId,
} from './game/contracts';
import { computeUiScaleFactor, dispatchCoinFly, dispatchSparkBurst } from './game/uiEffects';
import {
  ACT_SPECS,
  WEATHER_SPECS,
  applyActCompletion,
  applyDefeatProgress,
  applyDlcSeaCompletion,
  applyEndlessResult,
  hireOrToggleOfficer,
  loadCaptainProfile,
  purchaseUpgrade,
  recordCalmCatch,
  recordCaptainLog,
  recordDlcSecretCompletion,
  recordRetroSecretCompletion,
  recordSecretCompletion,
  resetCaptainProfile,
  saveCaptainProfile,
  unlockCaptainPerk,
  unlockOrEquipCrest,
  unlockOrEquipFigurehead,
  unlockOrEquipHullModule,
  unlockOrEquipShipClass,
  type ActId,
  type CaptainProfile,
  type OfficerId,
  type PlayModeId,
  type UpgradeStat,
  type WeatherId,
} from './game/campaign';
import type {
  DlcSeaId,
  DlcSecretId,
  RetroSecretId,
} from './game/dlcSeas';
import {
  buyRumorMap,
  claimDailyLogEntry,
  claimWeeklyPilotTale,
  generateDailyContracts,
  generateWeeklyRotationContracts,
  getPortDayKey,
  getPortWeekKey,
  hireOrToggleTavernOfficer,
  isCrownTideActive,
  resolveGeneratedContractResult,
  syncDailyPortCycle,
  unlockOrEquipBanner,
  unlockOrEquipCosmetic,
  type BannerId,
  type CalmCatchEntry,
  type CursedStakeId,
  type GeneratedContract,
  type TavernOfficerId,
} from './game/retentionSystems';
import type {
  BoardingSpoilChoice,
  CaptainLogId,
  EndlessMutatorId,
  SeaRouteId,
} from './game/voyageSystems';
import {
  DEFAULT_SUBDUED_MUSIC_VOLUME,
  MUSIC_TRACKS,
  type MusicCarouselState,
} from './game/musicCatalog';
import { SECRET_QUEST_IDS, SECRET_QUEST_SPECS, type SecretQuestId } from './game/secrets';
import {
  DEFAULT_SEA_PARAMS,
  createInitialShipState,
  type AmmoType,
  type DifficultyLevel,
  type SeaParams,
} from './game/sailingPhysics';
import {
  loadGameSettings,
  saveGameSettings,
  type GameSettings,
} from './game/settings';
import type {
  CaptainPerkId,
  FigureheadId,
  HullModuleId,
  ShipClassId,
} from './game/shipClasses';
import {
  createDefaultRunMerchantBuffs,
  type MerchantOfferId,
  type WreckageChoice,
} from './game/encounters';
import { getExtraT } from './i18n/extraTranslations';
import { getRetentionTranslations } from './i18n/retentionTranslations';
import { TRANSLATIONS, type LanguageCode } from './i18n/translations';
import {
  computeVictoryAnnouncementQueue,
  evaluateVictoryScoreRecord,
  type VictoryAnnouncementCard,
  type VictoryAnnouncementId,
} from './game/victoryAnnouncements';
import {
  NavalGymScene,
  type ActCompletePayload,
  type DefeatSummaryPayload,
  type EndlessCompletePayload,
  type HudSnapshot,
  type SceneMode,
  type SeaEventKind,
} from './scene/NavalGymScene';
import type { LoadingProgressState } from './scene/assetLoader';

const INITIAL_HUD: HudSnapshot = {
  speedKnots: 5.8,
  windSpeedKnots: Math.round(DEFAULT_SEA_PARAMS.windSpeed * 1.45),
  sailLevel: createInitialShipState().sailLevel,
  headingRad: 0,
  windAngleRad: DEFAULT_SEA_PARAMS.windAngle,
  pointOfSail: 'beam',
  crestScore: 0.5,
  crestReady: false,
  ammo: 'round',
  portCooldown: 0,
  stbdCooldown: 0,
  portTargetInArc: false,
  stbdTargetInArc: false,
  surgeCooldown: 0,
  hullHp: 100,
  hullMaxHp: 100,
  sunkCount: 0,
  targetShips: 3,
  score: 0,
  wave: 1,
  act: 1,
  playMode: 'campaign',
  weather: 'tailwind',
  activeOfficers: [],
  activeContracts: [],
  bossKey: 'bossAct1',
  runDoubloonsBonus: 0,
  boardedCount: 0,
  canBoard: false,
  bossHp: null,
  bossMaxHp: null,
  bossEnraged: false,
  callout: TRANSLATIONS.en.calloutDefault,
  calloutSpeaker: null,
  harpoonCooldown: 0,
  harpoonActive: false,
  smokeCooldown: 0,
  smokeActive: false,
  stormRage: 35,
  stormWakeActive: false,
  stormWakeTimer: 0,
  comboStreak: 0,
  comboTimer: 0,
  reloadMaxTime: 1.65,
  offscreenTarget: null,
  morale: 75,
  mineCooldown: 0,
  shipClass: 'sloop',
  equippedFigurehead: 'none',
  equippedHullModule: 'standard',
  milesSailed: 0,
  shotsFired: 0,
  shotsHit: 0,
  monstersSunk: 0,
  bestiaryKillsInRun: {},
  nearbyInteract: null,
  activeEncounterModal: null,
  merchantBuffs: createDefaultRunMerchantBuffs(),
  fleetCharmBought: false,
  rogueWaveActive: false,
  waypointDistMeters: null,
  surgeonActive: false,
  equippedCrest: 'corsair',
  activeRelics: [],
  activeMutators: [],
  routeChoices: [],
  mutatorChoices: [],
  convoyHp: null,
  convoyMaxHp: null,
  treasureDistMeters: null,
  treasureBearingDeg: null,
  windGustActive: false,
  vortexBoostActive: false,
  waveBounty: null,
  activeSeaId: 'base1',
  ngPlusActive: false,
  generatedContract: null,
  contractProgress: 0,
  contractTarget: 0,
  contractTimedRemainingSec: null,
  tideState: null,
  frostFreezeSec: 0,
  wingSailCooldown: 0,
  activeTavernOfficers: [],
  activeSynergies: [],
  canCalmRitual: false,
  calmRitualResult: null,
  vexmoreAllyCooldown: null,
  bossPhase: 1,
  doubleBroadsideCooldown: 0,
  doubleBroadsideRecoilTimer: 0,
  doubleBroadsideSpreadPenalty: false,
  hasSuspendedBattle: false,
};

export function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<NavalGymScene | null>(null);
  const { isMobile } = useDeviceType();
  const isMobileRef = useRef(isMobile);

  useEffect(() => {
    isMobileRef.current = isMobile;
    document.documentElement.dataset.device = isMobile ? 'mobile' : 'desktop';
    sceneRef.current?.syncExternalState({
      isMobile,
      inputMode: isMobile ? 'touch' : 'keyboard',
    });
  }, [isMobile]);

  const [dayKey] = useState(() => getPortDayKey());
  const [weekKey] = useState(() => getPortWeekKey());
  const [mode, setMode] = useState<SceneMode>('title');
  const modeRef = useRef<SceneMode>(mode);
  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);
  const [language, setLanguage] = useState<LanguageCode>('en');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('normal');
  const [profile, setProfile] = useState<CaptainProfile>(() => {
    const loaded = loadCaptainProfile();
    const synced = syncDailyPortCycle(loaded, getPortDayKey(), getPortWeekKey());
    if (synced !== loaded) saveCaptainProfile(synced);
    return synced;
  });
  const profileRef = useRef<CaptainProfile>(profile);
  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);
  const [settings, setSettings] = useState<GameSettings>(() => loadGameSettings());
  const settingsRef = useRef<GameSettings>(settings);
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);
  const [selectedAct, setSelectedAct] = useState<ActId>(() => profileRef.current.unlockedAct);
  const selectedActRef = useRef<ActId>(selectedAct);
  useEffect(() => {
    selectedActRef.current = selectedAct;
  }, [selectedAct]);
  const [selectedMode, setSelectedMode] = useState<PlayModeId>('campaign');
  const selectedModeRef = useRef<PlayModeId>(selectedMode);
  useEffect(() => {
    selectedModeRef.current = selectedMode;
  }, [selectedMode]);
  const [activeContracts, setActiveContracts] = useState<BlackContractId[]>([]);
  const activeContractsRef = useRef<BlackContractId[]>(activeContracts);
  useEffect(() => {
    activeContractsRef.current = activeContracts;
  }, [activeContracts]);

  const dailyContracts = React.useMemo(() => generateDailyContracts(dayKey), [dayKey]);
  const weeklyContracts = React.useMemo(() => generateWeeklyRotationContracts(weekKey), [weekKey]);
  const crownTideActive = isCrownTideActive() || Boolean(profile.portState?.crownTideForced);
  const crownTideActiveRef = useRef(crownTideActive);
  useEffect(() => {
    crownTideActiveRef.current = crownTideActive;
  }, [crownTideActive]);
  const weekKeyRef = useRef(weekKey);
  useEffect(() => {
    weekKeyRef.current = weekKey;
  }, [weekKey]);

  const [selectedStake, setSelectedStake] = useState<CursedStakeId>('halfDoubloons');
  const [harborOpen, setHarborOpen] = useState(false);
  const [secretsOpen, setSecretsOpen] = useState(false);
  const [chronicleOpen, setChronicleOpen] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [chaptersOpen, setChaptersOpen] = useState(false);
  const [chaptersFocusTarget, setChaptersFocusTarget] = useState<'uncompleted' | 'ngPlus'>('uncompleted');
  const [voyageModalOpen, setVoyageModalOpen] = useState(false);
  const [lastVictoryReward, setLastVictoryReward] = useState(0);
  const [lastVictoryGlory, setLastVictoryGlory] = useState(0);
  const [lastVictoryScore, setLastVictoryScore] = useState<number | null>(null);
  const [victoryRecordInfo, setVictoryRecordInfo] = useState<{
    bestScore: number;
    isNewRecord: boolean;
  } | null>(null);
  const [victoryAnnouncements, setVictoryAnnouncements] = useState<VictoryAnnouncementCard[]>([]);
  const [ngPlusPendingVexmoreChoice, setNgPlusPendingVexmoreChoice] = useState(false);
  const [runBestCombo, setRunBestCombo] = useState(0);

  const [muted, setMuted] = useState(false);
  const [tuningOpen, setTuningOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [SeaParamsState, setSeaParams] = useState<SeaParams>({ ...DEFAULT_SEA_PARAMS });
  void SeaParamsState;
  const seaParams = SeaParamsState;
  const [bloomStrength, setBloomStrength] = useState(0.18);
  const [musicState, setMusicState] = useState<MusicCarouselState>({
    currentIndex: 0,
    playing: false,
    musicVolume: DEFAULT_SUBDUED_MUSIC_VOLUME,
    availableCount: 0,
    hasAudioFiles: false,
    blockedByAutoplay: false,
  });
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const hudRef = useRef<HudSnapshot>(hud);
  hudRef.current = hud;
  const [loadingState, setLoadingState] = useState<LoadingProgressState>({
    progress: 0.05,
    stageKey: 'loadingTextures',
    ready: false,
    usedOffscreenCanvas: false,
    ktx2Supported: false,
  });
  const [banner, setBanner] = useState<{
    id: number;
    kicker: string;
    title: string;
    accent: 'gold' | 'azure' | 'crimson';
  } | null>(null);
  const prevTrackRef = useRef<{ mode: SceneMode; wave: number; weather: WeatherId }>({
    mode: 'title',
    wave: 1,
    weather: 'tailwind',
  });

  const lastHoverElRef = useRef<Element | null>(null);
  const uiScaleFactor = computeUiScaleFactor(settings.uiScale);

  useEffect(() => {
    document.body.dataset.state = mode;
  }, [mode]);

  useEffect(() => {
    document.documentElement.dataset.reduceEffects = settings.reduceEffects ? '1' : '0';
    document.documentElement.dataset.uiScale = settings.uiScale;
    document.documentElement.style.setProperty('--hud-scale', String(uiScaleFactor));
  }, [settings.reduceEffects, settings.uiScale, uiScaleFactor]);

  useEffect(() => {
    document.body.dataset.modalOpen =
      harborOpen ||
      secretsOpen ||
      chronicleOpen ||
      controlsOpen ||
      chaptersOpen ||
      voyageModalOpen ||
      hud.activeEncounterModal !== null
        ? '1'
        : '0';
  }, [harborOpen, secretsOpen, chronicleOpen, controlsOpen, chaptersOpen, voyageModalOpen, hud.activeEncounterModal]);

  useEffect(() => {
    if (hud.comboStreak > runBestCombo) {
      setRunBestCombo(hud.comboStreak);
    }
  }, [hud.comboStreak, runBestCombo]);

  useEffect(() => {
    const prev = prevTrackRef.current;
    const t = TRANSLATIONS[language];
    let nextBanner: { kicker: string; title: string; accent: 'gold' | 'azure' | 'crimson' } | null =
      null;

    if (mode === 'playing' && prev.mode === 'title') {
      nextBanner =
        hud.playMode === 'endless'
          ? { kicker: t.endlessBadge, title: t.endlessName, accent: 'azure' }
          : {
              kicker: `${t.actLabel} ${hud.act}`,
              title: t[ACT_SPECS[hud.act].nameKey],
              accent: 'gold',
            };
    } else if (mode === 'playing' && prev.mode === 'playing') {
      if (hud.wave > prev.wave) {
        const isBoss = hud.bossHp !== null;
        if (!isBoss) {
          nextBanner = {
            kicker: `${t.waveLabel} ${hud.wave}`,
            title: `${t.waveLabel} ${hud.wave}`,
            accent: 'gold',
          };
        }
      } else if (hud.weather !== prev.weather) {
        const shortHint =
          language === 'en'
            ? 'Adjust your tack'
            : t.calloutWeatherShift.split('—')[1]?.trim() || t.calloutWeatherShift;
        nextBanner = {
          kicker: shortHint,
          title: t[WEATHER_SPECS[hud.weather].labelKey],
          accent: hud.weather === 'squall' ? 'crimson' : hud.weather === 'tailwind' ? 'azure' : 'gold',
        };
      }
    }

    prevTrackRef.current = { mode, wave: hud.wave, weather: hud.weather };

    if (nextBanner) {
      setBanner({ id: Date.now(), ...nextBanner });
    }
  }, [mode, hud.wave, hud.weather, hud.playMode, hud.act, hud.bossHp, language]);

  useEffect(() => {
    if (!banner) return;
    const timer = window.setTimeout(() => setBanner(null), 2650);
    return () => window.clearTimeout(timer);
  }, [banner]);

  const prevRunDoubloonsRef = useRef(0);
  useEffect(() => {
    if (mode !== 'playing') {
      prevRunDoubloonsRef.current = hud.runDoubloonsBonus;
      return;
    }
    const delta = hud.runDoubloonsBonus - prevRunDoubloonsRef.current;
    prevRunDoubloonsRef.current = hud.runDoubloonsBonus;
    if (delta > 0) {
      dispatchCoinFly(
        window.innerWidth * 0.5,
        window.innerHeight * 0.44,
        delta >= 40 ? 6 : 4,
      );
    }
  }, [mode, hud.runDoubloonsBonus]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const tryLockLandscapeOrientation = useCallback(() => {
    if (typeof screen === 'undefined') return;
    try {
      const orientation = screen.orientation as
        | (ScreenOrientation & { lock?: (orientation: string) => Promise<void> })
        | undefined;
      if (orientation && typeof orientation.lock === 'function') {
        void orientation.lock('landscape').catch((err: unknown) => {
          console.warn('[Orientation] screen.orientation.lock("landscape") skipped:', err);
        });
      }
    } catch (err) {
      console.warn('[Orientation] screen.orientation.lock("landscape") unsupported:', err);
    }
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      const fsPromise = document.documentElement.requestFullscreen?.();
      if (fsPromise) {
        void fsPromise
          .then(() => {
            if (isMobileRef.current) {
              tryLockLandscapeOrientation();
            }
          })
          .catch(() => undefined);
      }
    } else {
      void document.exitFullscreen?.().catch(() => undefined);
    }
  }, [tryLockLandscapeOrientation]);

  const keyModalRef = useRef({
    handleToggleFullscreen,
    controlsOpen,
    chaptersOpen,
    voyageModalOpen,
    harborOpen,
    secretsOpen,
    chronicleOpen,
    activeEncounterModal: hud.activeEncounterModal,
  });
  keyModalRef.current = {
    handleToggleFullscreen,
    controlsOpen,
    chaptersOpen,
    voyageModalOpen,
    harborOpen,
    secretsOpen,
    chronicleOpen,
    activeEncounterModal: hud.activeEncounterModal,
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const m = keyModalRef.current;
      if (document.body.dataset.modalOpen === '1') {
        if (e.code === 'Escape') {
          if (m.activeEncounterModal === 'wreckage' || m.activeEncounterModal === 'merchant') {
            sceneRef.current?.closeEncounterModal();
          } else if (m.activeEncounterModal !== null) {
            return;
          } else if (m.controlsOpen) setControlsOpen(false);
          else if (m.chaptersOpen) setChaptersOpen(false);
          else if (m.voyageModalOpen) setVoyageModalOpen(false);
          else if (m.harborOpen) setHarborOpen(false);
          else if (m.secretsOpen) setSecretsOpen(false);
          else if (m.chronicleOpen) setChronicleOpen(false);
        }
        return;
      }
      if (e.code === 'F11') {
        e.preventDefault();
        m.handleToggleFullscreen();
      } else if (e.code === 'KeyT' && document.body.dataset.state === 'playing') {
        setTuningOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const languageRef = useRef(language);
  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    let disposed = false;

    const handleActComplete = (payload: ActCompletePayload) => {
      setRunBestCombo(payload.bestComboInRun);
      setNgPlusPendingVexmoreChoice(payload.ngPlusPendingVexmoreChoice);
      const prev = profileRef.current;
      const { profile: updated, doubloonsEarned, gloryEarned, finalScore } = applyActCompletion(
        prev,
        payload.act,
        payload.score,
        payload.sunkCount,
        payload.boardedCount,
        payload.bonusGoldCollected,
        {
          activeContracts: activeContractsRef.current,
          bossesDefeatedInRun: payload.bossesDefeatedInRun,
          bestComboInRun: payload.bestComboInRun,
          milesSailed: payload.milesSailed,
          bestiaryKillsInRun: payload.bestiaryKillsInRun,
          ngPlusActive: payload.ngPlusActive,
        },
      );
      const recordEval = evaluateVictoryScoreRecord(finalScore, prev.bestScore);
      const contractBonusDoubloons = payload.generatedContractVictory?.doubloonsReward ?? 0;
      const contractBonusGlory = payload.generatedContractVictory
        ? payload.generatedContractVictory.gloryReward * (crownTideActiveRef.current ? 2 : 1)
        : 0;
      const cards = computeVictoryAnnouncementQueue({
        profile: updated,
        runContext: {
          isVictory: true,
          act: payload.act,
          activeSeaId: payload.act === 1 ? 'base1' : payload.act === 2 ? 'base2' : 'base3',
          playMode: 'campaign',
          hasGeneratedContract: Boolean(payload.generatedContractVictory),
        },
        language: languageRef.current,
      });
      profileRef.current = updated;
      saveCaptainProfile(updated);
      setProfile(updated);
      setLastVictoryReward(doubloonsEarned + contractBonusDoubloons);
      setLastVictoryGlory(gloryEarned + contractBonusGlory);
      setLastVictoryScore(finalScore);
      setVictoryRecordInfo({
        bestScore: Math.max(updated.bestScore, recordEval.bestScore),
        isNewRecord: recordEval.isNewRecord,
      });
      setVictoryAnnouncements(cards);
    };

    const handleEndlessComplete = (payload: EndlessCompletePayload) => {
      setRunBestCombo(payload.bestComboInRun);
      const prev = profileRef.current;
      const { profile: updated, doubloonsEarned, finalScore } = applyEndlessResult(
        prev,
        payload.waveReached,
        payload.score,
        payload.sunkCount,
        payload.boardedCount,
        payload.bonusGoldCollected,
        {
          activeContracts: activeContractsRef.current,
          bossesDefeatedInRun: payload.bossesDefeatedInRun,
          bestComboInRun: payload.bestComboInRun,
          milesSailed: payload.milesSailed,
          bestiaryKillsInRun: payload.bestiaryKillsInRun,
        },
      );
      const recordEval = evaluateVictoryScoreRecord(finalScore, prev.bestScore);
      profileRef.current = updated;
      saveCaptainProfile(updated);
      setProfile(updated);
      setLastVictoryReward(doubloonsEarned);
      setLastVictoryScore(finalScore);
      setVictoryRecordInfo({
        bestScore: Math.max(updated.bestScore, recordEval.bestScore),
        isNewRecord: recordEval.isNewRecord,
      });
      setVictoryAnnouncements([]);
    };

    const handleDefeatSummary = (payload: DefeatSummaryPayload) => {
      setRunBestCombo(payload.bestComboInRun);
      setProfile((prev) => {
        const updated = applyDefeatProgress(
          prev,
          payload.sunkCount,
          payload.boardedCount,
          payload.milesSailed,
          payload.bestComboInRun,
          payload.bestiaryKillsInRun,
        );
        saveCaptainProfile(updated);
        return updated;
      });
    };

    const handleSecretComplete = (secretId: SecretQuestId) => {
      setProfile((prev) => {
        const { profile: updated, newlyCompleted } = recordSecretCompletion(prev, secretId);
        if (newlyCompleted) {
          saveCaptainProfile(updated);
        }
        return updated;
      });
      const t = TRANSLATIONS[languageRef.current];
      setBanner({
        id: Date.now(),
        kicker: t.secretDiscoveredKicker,
        title: t[SECRET_QUEST_SPECS[secretId].titleKey],
        accent: 'gold',
      });
      dispatchSparkBurst(window.innerWidth * 0.5, 118, '#FFD27D');
    };

    const handleBossArrival = (actId: ActId, bossKey: 'bossAct1' | 'bossAct2' | 'bossAct3') => {
      const t = TRANSLATIONS[languageRef.current];
      setBanner({
        id: Date.now(),
        kicker: t[bossKey],
        title: t[getBossUltimatumKey(actId)],
        accent: 'crimson',
      });
    };

    const handleBossPhase2 = (actId: ActId) => {
      const t = TRANSLATIONS[languageRef.current];
      setBanner({
        id: Date.now(),
        kicker: t.bossPhase2Kicker,
        title: t[getBossPhase2Key(actId)],
        accent: 'crimson',
      });
    };

    const handleSeaEvent = (kind: SeaEventKind) => {
      const et = getExtraT(languageRef.current);
      const title =
        kind === 'salvage'
          ? et.eventSalvageTitle
          : kind === 'ambush'
            ? et.eventAmbushTitle
            : et.eventTidalTitle;
      const accent = kind === 'ambush' ? 'crimson' : kind === 'salvage' ? 'gold' : 'azure';
      setBanner({
        id: Date.now(),
        kicker: et.eventKicker,
        title,
        accent,
      });
    };

    const handleKrakenArrival = () => {
      const et = getExtraT(languageRef.current);
      setBanner({
        id: Date.now(),
        kicker: et.krakenArrivalKicker,
        title: et.krakenArrivalTitle,
        accent: 'crimson',
      });
    };

    const handleLogUnlock = (logId: CaptainLogId) => {
      setProfile((prev) => {
        const { profile: updated, newlyUnlocked } = recordCaptainLog(prev, logId);
        if (!newlyUnlocked) return prev;
        saveCaptainProfile(updated);
        const et = getExtraT(languageRef.current);
        const titleKey = `${logId}Title` as keyof ReturnType<typeof getExtraT>;
        setBanner({
          id: Date.now(),
          kicker: et.chronicleTabLog,
          title: et[titleKey],
          accent: 'gold',
        });
        return updated;
      });
    };

    const handleCalmCatch = (entry: CalmCatchEntry) => {
      setProfile((prev) => {
        const updated = recordCalmCatch(prev, entry);
        saveCaptainProfile(updated);
        return updated;
      });
    };

    const handleRetroSecretComplete = (retroId: RetroSecretId) => {
      setProfile((prev) => {
        const { profile: updated, newlyCompleted } = recordRetroSecretCompletion(prev, retroId);
        if (newlyCompleted) saveCaptainProfile(updated);
        return updated;
      });
      const rt = getRetentionTranslations(languageRef.current);
      const t = TRANSLATIONS[languageRef.current];
      setBanner({
        id: Date.now(),
        kicker: t.secretDiscoveredKicker,
        title: rt[`retro_${retroId}` as keyof typeof rt] ?? retroId,
        accent: 'gold',
      });
      dispatchSparkBurst(window.innerWidth * 0.5, 118, '#FFD27D');
    };

    const handleDlcSecretComplete = (secretId: DlcSecretId) => {
      setProfile((prev) => {
        const { profile: updated, newlyCompleted } = recordDlcSecretCompletion(prev, secretId);
        if (newlyCompleted) saveCaptainProfile(updated);
        return updated;
      });
      const rt = getRetentionTranslations(languageRef.current);
      const t = TRANSLATIONS[languageRef.current];
      setBanner({
        id: Date.now(),
        kicker: t.secretDiscoveredKicker,
        title: rt.dlcSecretsTitle,
        accent: 'azure',
      });
      dispatchSparkBurst(window.innerWidth * 0.5, 118, '#7BE0FF');
    };

    const handleDlcSeaComplete = (payload: {
      seaId: DlcSeaId;
      score: number;
      sunkCount: number;
      dlcBestiaryKills: Record<string, number>;
    }) => {
      setNgPlusPendingVexmoreChoice(false);
      const prev = profileRef.current;
      const { profile: updated, doubloonsEarned, gloryEarned } = applyDlcSeaCompletion(
        prev,
        payload.seaId,
        payload.score,
        payload.sunkCount,
        0,
        0,
        {
          dlcBestiaryKillsInRun: payload.dlcBestiaryKills,
          crownTideActive: crownTideActiveRef.current,
        },
      );
      const recordEval = evaluateVictoryScoreRecord(payload.score, prev.bestScore);
      const actForSea: ActId = payload.seaId === 'dlc1' ? 1 : payload.seaId === 'dlc2' ? 2 : 3;
      const cards = computeVictoryAnnouncementQueue({
        profile: updated,
        runContext: {
          isVictory: true,
          act: actForSea,
          activeSeaId: payload.seaId,
          playMode: 'campaign',
        },
        language: languageRef.current,
      });
      profileRef.current = updated;
      saveCaptainProfile(updated);
      setProfile(updated);
      setLastVictoryReward(doubloonsEarned);
      setLastVictoryGlory(gloryEarned);
      setLastVictoryScore(payload.score);
      setVictoryRecordInfo({
        bestScore: Math.max(updated.bestScore, recordEval.bestScore),
        isNewRecord: recordEval.isNewRecord,
      });
      setVictoryAnnouncements(cards);
    };

    const handleGeneratedContractEnd = (payload: {
      contract: GeneratedContract;
      outcome: 'victory' | 'defeat' | 'retreat';
      bonusDoubloons: number;
    }) => {
      setProfile((prev) => {
        const { profile: updated, doubloonsDelta, gloryDelta } = resolveGeneratedContractResult(
          prev,
          payload.contract,
          payload.outcome,
          {
            crownTideActive: crownTideActiveRef.current,
            weekKey: weekKeyRef.current,
          },
        );
        const withBonus: CaptainProfile =
          payload.bonusDoubloons > 0
            ? { ...updated, doubloons: updated.doubloons + payload.bonusDoubloons }
            : updated;
        saveCaptainProfile(withBonus);
        if (payload.outcome === 'retreat') {
          setLastVictoryReward(Math.max(0, doubloonsDelta + payload.bonusDoubloons));
          setLastVictoryGlory(Math.max(0, gloryDelta));
        }
        return withBonus;
      });
    };

    const initialProfile = profileRef.current;
    const initialSettings = settingsRef.current;
    const scene = new NavalGymScene(
      el,
      (snap) => {
        if (!disposed) setHud(snap);
      },
      (nextMode) => {
        if (!disposed) {
          document.body.dataset.state = nextMode;
          setMode(nextMode);
        }
      },
      handleActComplete,
      handleEndlessComplete,
      handleSecretComplete,
      handleBossArrival,
      handleBossPhase2,
      handleDefeatSummary,
      handleSeaEvent,
      handleKrakenArrival,
      handleLogUnlock,
      (nextLoading) => {
        if (!disposed) setLoadingState(nextLoading);
      },
      initialSettings.graphicsQuality,
    );
    scene.setRetentionCallbacks({
      onCalmCatch: handleCalmCatch,
      onRetroSecretComplete: handleRetroSecretComplete,
      onDlcSecretComplete: handleDlcSecretComplete,
      onDlcSeaComplete: handleDlcSeaComplete,
      onGeneratedContractEnd: handleGeneratedContractEnd,
    });
    scene.setUpgrades(initialProfile.upgrades);
    scene.setOfficers(initialProfile.activeOfficers);
    scene.setCrest(initialProfile.equippedCrest);
    scene.setShipLoadout(
      initialProfile.shipClass,
      initialProfile.equippedFigurehead,
      initialProfile.unlockedPerks,
      initialProfile.equippedHullModule,
    );
    scene.setRetentionLoadout({
      bannerId: initialProfile.equippedBanner,
      sailDye: initialProfile.equippedSailDye,
      lanternColor: initialProfile.equippedLantern,
      wakeTrail: initialProfile.equippedWake,
      activeTavernOfficers: initialProfile.activeTavernOfficers,
      ownedDlcTools: initialProfile.ownedDlcTools,
      hasPersonalFlag: (initialProfile.completedLoyalty?.length ?? 0) > 0,
      ngPlusActive: initialProfile.ngPlusActive,
    });
    scene.setBindings(initialSettings.bindings);
    scene.setMasterVolume(initialSettings.masterVolume);
    scene.setGraphicsQuality(initialSettings.graphicsQuality);
    scene.setReduceEffects(initialSettings.reduceEffects);
    if (initialProfile.unlockedAct > 1) {
      scene.setAct(initialProfile.unlockedAct);
    }
    sceneRef.current = scene;
    scene.syncExternalState({
      isMobile: isMobileRef.current,
      inputMode: isMobileRef.current ? 'touch' : 'keyboard',
    });
    setMusicState(scene.getMusicState());
    const unsubMusic = scene.subscribeMusicState((nextMusic) => {
      if (!disposed) setMusicState(nextMusic);
    });

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      scene.startPlay(false);
    }

    if (import.meta.env.DEV) {
      (window as unknown as { __bpDev?: unknown }).__bpDev = {
        finishCurrentSea: (scoreOverride?: number) => scene.debugFinishCurrentSea(scoreOverride),
        startSeaCampaign: (seaId: 'base1' | 'base2' | 'base3' | 'dlc1' | 'dlc2' | 'dlc3') =>
          scene.startSeaCampaign(seaId, {
            upgrades: profileRef.current.upgrades,
            officers: profileRef.current.activeOfficers,
            tavernOfficers: profileRef.current.activeTavernOfficers,
            contracts: [],
            ngPlusActive: profileRef.current.ngPlusActive,
            ownedDlcTools: profileRef.current.ownedDlcTools,
            fromUserGesture: true,
          }),
        jumpToWave2: () => scene.debugJumpToWave2(),
        triggerMastLightning: (preferEnemy?: boolean, immediate?: boolean) =>
          scene.debugTriggerMastLightning(preferEnemy, immediate),
        triggerAbyssalEyeJump: () => scene.debugTriggerAbyssalEyeJump(),
        triggerKrakenTeaser: (kind?: 'whirlpool' | 'vexmoreEscort') => scene.debugTriggerKrakenTeaser(kind),
        getMomentSnapshot: () => scene.debugGetMomentSnapshot(),
        setSailLevel: (lvl: 0 | 0.5 | 1) => scene.debugSetSailLevel(lvl),
        advanceSim: (seconds?: number) => scene.debugAdvanceSim(seconds),
        setAutoLoopPaused: (paused: boolean) => scene.debugSetAutoLoopPaused(paused),
        frameTarget: (kind?: 'boss' | 'escort' | 'whirlpool', dist?: number, yawOffset?: number) =>
          scene.debugFrameTargetInView(kind, dist, yawOffset),
        setCameraFraming: (distance?: number, pitch?: number) =>
          scene.debugSetCameraFraming(distance, pitch),
        stageDoubleBroadsideGauntlet: (spread?: number, camDistance?: number, camPitch?: number) =>
          scene.debugStageDoubleBroadsideGauntlet(spread, camDistance, camPitch),
        fireDoubleBroadside: () => scene.debugFireDoubleBroadside(),
        triggerSurge: () => scene.triggerSurge(),
      };
    }

    const loadingFailsafeTimer = window.setTimeout(() => {
      if (!disposed) {
        setLoadingState((prev) =>
          prev.ready ? prev : { ...prev, progress: 1, stageKey: 'loadingReady', ready: true },
        );
      }
    }, 3000);

    return () => {
      disposed = true;
      window.clearTimeout(loadingFailsafeTimer);
      if (import.meta.env.DEV) {
        delete (window as unknown as { __bpDev?: unknown }).__bpDev;
      }
      unsubMusic();
      scene.detachForPool();
      scene.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.setRetentionLoadout({
      bannerId: profile.equippedBanner,
      sailDye: profile.equippedSailDye,
      lanternColor: profile.equippedLantern,
      wakeTrail: profile.equippedWake,
      activeTavernOfficers: profile.activeTavernOfficers,
      ownedDlcTools: profile.ownedDlcTools,
      hasPersonalFlag: (profile.completedLoyalty?.length ?? 0) > 0,
      ngPlusActive: profile.ngPlusActive,
    });
  }, [
    profile.equippedBanner,
    profile.equippedSailDye,
    profile.equippedLantern,
    profile.equippedWake,
    profile.activeTavernOfficers,
    profile.ownedDlcTools,
    profile.completedLoyalty,
    profile.ngPlusActive,
  ]);

  const handleChangeLanguage = useCallback((lang: LanguageCode) => {
    setLanguage(lang);
    sceneRef.current?.setLanguage(lang);
  }, []);

  const handleChangeDifficulty = useCallback((diff: DifficultyLevel) => {
    setDifficulty(diff);
    sceneRef.current?.setDifficulty(diff);
  }, []);

  const handleChangeSettings = useCallback((next: GameSettings) => {
    setSettings((prev) => {
      if (prev.graphicsQuality !== next.graphicsQuality) {
        sceneRef.current?.setGraphicsQuality(next.graphicsQuality);
      }
      return next;
    });
    saveGameSettings(next);
    sceneRef.current?.setBindings(next.bindings);
    sceneRef.current?.setMasterVolume(next.masterVolume);
    sceneRef.current?.setReduceEffects(next.reduceEffects);
  }, []);

  const handleSelectAct = useCallback((actId: ActId) => {
    if (actId > profileRef.current.unlockedAct) return;
    setSelectedMode('campaign');
    setSelectedAct(actId);
    sceneRef.current?.setAct(actId);
  }, []);

  const handleSelectEndless = useCallback(() => {
    setSelectedMode('endless');
  }, []);

  const handleToggleContract = useCallback((id: BlackContractId) => {
    setActiveContracts((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      sceneRef.current?.setContracts(next);
      return next;
    });
  }, []);

  const markNgPlusEnteredIfNeeded = useCallback(() => {
    const p = profileRef.current;
    if (p.ngPlusActive && !p.ngPlusEnteredOnce) {
      const updated: CaptainProfile = { ...p, ngPlusEnteredOnce: true };
      profileRef.current = updated;
      saveCaptainProfile(updated);
      setProfile(updated);
    }
  }, []);

  const resetRunPresentationState = useCallback(() => {
    setLastVictoryScore(null);
    setLastVictoryGlory(0);
    setVictoryRecordInfo(null);
    setVictoryAnnouncements([]);
    setNgPlusPendingVexmoreChoice(false);
    setRunBestCombo(0);
  }, []);

  const syncSceneShipLoadout = useCallback((updated: CaptainProfile) => {
    sceneRef.current?.setShipLoadout(
      updated.shipClass,
      updated.equippedFigurehead,
      updated.unlockedPerks,
      updated.equippedHullModule,
    );
  }, []);

  const commitProfileChange = useCallback(
    (mutate: (prev: CaptainProfile) => CaptainProfile | null, afterSave?: (updated: CaptainProfile) => void) => {
      setProfile((prev) => {
        const updated = mutate(prev);
        if (!updated) return prev;
        saveCaptainProfile(updated);
        afterSave?.(updated);
        return updated;
      });
    },
    [],
  );

  const launchSelectedVoyage = useCallback(() => {
    setHarborOpen(false);
    setSecretsOpen(false);
    setChronicleOpen(false);
    setControlsOpen(false);
    setChaptersOpen(false);
    setVoyageModalOpen(false);
    resetRunPresentationState();
    const curProfile = profileRef.current;
    const curContracts = activeContractsRef.current;
    if (selectedModeRef.current === 'endless') {
      sceneRef.current?.startEndless(
        curProfile.upgrades,
        curProfile.activeOfficers,
        true,
        curContracts,
      );
    } else {
      markNgPlusEnteredIfNeeded();
      const act = selectedActRef.current;
      const seaId = act === 1 ? 'base1' : act === 2 ? 'base2' : 'base3';
      sceneRef.current?.startSeaCampaign(seaId, {
        upgrades: curProfile.upgrades,
        officers: curProfile.activeOfficers,
        tavernOfficers: curProfile.activeTavernOfficers,
        contracts: curContracts,
        ngPlusActive: curProfile.ngPlusActive,
        ownedDlcTools: curProfile.ownedDlcTools,
        fromUserGesture: true,
      });
    }
  }, [markNgPlusEnteredIfNeeded, resetRunPresentationState]);

  const handleContinueFromMenu = useCallback(() => {
    setHarborOpen(false);
    setSecretsOpen(false);
    setChronicleOpen(false);
    setControlsOpen(false);
    setChaptersOpen(false);
    setVoyageModalOpen(false);
    if (sceneRef.current?.hasSuspendedBattle()) {
      sceneRef.current.resumeSuspendedBattle();
      return;
    }
    launchSelectedVoyage();
  }, [launchSelectedVoyage]);

  const handleLaunchFromChapterModal = useCallback((targetMode: PlayModeId, actId?: ActId) => {
    setChaptersOpen(false);
    setHarborOpen(false);
    setControlsOpen(false);
    resetRunPresentationState();
    const curProfile = profileRef.current;
    const curContracts = activeContractsRef.current;
    if (targetMode === 'endless') {
      setSelectedMode('endless');
      sceneRef.current?.startEndless(
        curProfile.upgrades,
        curProfile.activeOfficers,
        true,
        curContracts,
      );
    } else {
      markNgPlusEnteredIfNeeded();
      const targetAct = actId ?? selectedActRef.current;
      setSelectedMode('campaign');
      setSelectedAct(targetAct);
      const seaId = targetAct === 1 ? 'base1' : targetAct === 2 ? 'base2' : 'base3';
      sceneRef.current?.startSeaCampaign(seaId, {
        upgrades: curProfile.upgrades,
        officers: curProfile.activeOfficers,
        tavernOfficers: curProfile.activeTavernOfficers,
        contracts: curContracts,
        ngPlusActive: curProfile.ngPlusActive,
        ownedDlcTools: curProfile.ownedDlcTools,
        fromUserGesture: true,
      });
    }
  }, [markNgPlusEnteredIfNeeded, resetRunPresentationState]);

  const handleLaunchDlcSea = useCallback((seaId: DlcSeaId) => {
    setChaptersOpen(false);
    setHarborOpen(false);
    setVoyageModalOpen(false);
    setControlsOpen(false);
    resetRunPresentationState();
    setSelectedMode('campaign');
    markNgPlusEnteredIfNeeded();
    const curProfile = profileRef.current;
    sceneRef.current?.startSeaCampaign(seaId, {
      upgrades: curProfile.upgrades,
      officers: curProfile.activeOfficers,
      tavernOfficers: curProfile.activeTavernOfficers,
      contracts: [],
      ngPlusActive: curProfile.ngPlusActive,
      ownedDlcTools: curProfile.ownedDlcTools,
      fromUserGesture: true,
    });
  }, [markNgPlusEnteredIfNeeded, resetRunPresentationState]);

  const handleLaunchGeneratedContract = useCallback((contract: GeneratedContract) => {
    setHarborOpen(false);
    setVoyageModalOpen(false);
    setChaptersOpen(false);
    resetRunPresentationState();
    setSelectedMode('campaign');
    setSelectedAct(contract.actId);
    markNgPlusEnteredIfNeeded();
    const curProfile = profileRef.current;
    const seaId = contract.actId === 1 ? 'base1' : contract.actId === 2 ? 'base2' : 'base3';
    sceneRef.current?.startSeaCampaign(seaId, {
      upgrades: curProfile.upgrades,
      officers: curProfile.activeOfficers,
      tavernOfficers: curProfile.activeTavernOfficers,
      contracts: activeContractsRef.current,
      generatedContract: contract,
      ngPlusActive: curProfile.ngPlusActive,
      ownedDlcTools: curProfile.ownedDlcTools,
      fromUserGesture: true,
    });
  }, [markNgPlusEnteredIfNeeded, resetRunPresentationState]);

  const handleRetreatContract = useCallback(() => {
    sceneRef.current?.retreatGeneratedContract();
    setHarborOpen(true);
    sceneRef.current?.playFreeCoveMusic();
  }, []);

  const handleNextAct = useCallback(() => {
    const next: ActId = hudRef.current.act === 1 ? 2 : 3;
    setSelectedMode('campaign');
    setSelectedAct(next);
    setHarborOpen(false);
    resetRunPresentationState();
    markNgPlusEnteredIfNeeded();
    const curProfile = profileRef.current;
    const seaId = next === 2 ? 'base2' : 'base3';
    sceneRef.current?.startSeaCampaign(seaId, {
      upgrades: curProfile.upgrades,
      officers: curProfile.activeOfficers,
      tavernOfficers: curProfile.activeTavernOfficers,
      contracts: activeContractsRef.current,
      ngPlusActive: curProfile.ngPlusActive,
      ownedDlcTools: curProfile.ownedDlcTools,
      fromUserGesture: true,
    });
  }, [markNgPlusEnteredIfNeeded, resetRunPresentationState]);

  const handleBuyUpgrade = useCallback(
    (stat: UpgradeStat) =>
      commitProfileChange(
        (prev) => {
          const res = purchaseUpgrade(prev, stat);
          return res.purchased ? res.profile : null;
        },
        (updated) => sceneRef.current?.setUpgrades(updated.upgrades),
      ),
    [commitProfileChange],
  );

  const handleSelectShipClass = useCallback(
    (shipClassId: ShipClassId) =>
      commitProfileChange((prev) => {
        const res = unlockOrEquipShipClass(prev, shipClassId);
        return res.changed ? res.profile : null;
      }, syncSceneShipLoadout),
    [commitProfileChange, syncSceneShipLoadout],
  );

  const handleHireOrToggleOfficer = useCallback(
    (officerId: OfficerId) =>
      commitProfileChange(
        (prev) => {
          const res = hireOrToggleOfficer(prev, officerId);
          return res.changed ? res.profile : null;
        },
        (updated) => sceneRef.current?.setOfficers(updated.activeOfficers),
      ),
    [commitProfileChange],
  );

  const handleUnlockPerk = useCallback(
    (perkId: CaptainPerkId) =>
      commitProfileChange((prev) => {
        const res = unlockCaptainPerk(prev, perkId);
        return res.changed ? res.profile : null;
      }, syncSceneShipLoadout),
    [commitProfileChange, syncSceneShipLoadout],
  );

  const handleSelectCrest = useCallback(
    (crestId: ShipCrestId) =>
      commitProfileChange(
        (prev) => {
          const res = unlockOrEquipCrest(prev, crestId);
          return res.changed ? res.profile : null;
        },
        (updated) => sceneRef.current?.setCrest(updated.equippedCrest),
      ),
    [commitProfileChange],
  );

  const handleSelectFigurehead = useCallback(
    (figureheadId: FigureheadId) =>
      commitProfileChange((prev) => {
        const res = unlockOrEquipFigurehead(prev, figureheadId);
        return res.changed ? res.profile : null;
      }, syncSceneShipLoadout),
    [commitProfileChange, syncSceneShipLoadout],
  );

  const handleSelectHullModule = useCallback(
    (moduleId: HullModuleId) =>
      commitProfileChange((prev) => {
        const res = unlockOrEquipHullModule(prev, moduleId);
        return res.changed ? res.profile : null;
      }, syncSceneShipLoadout),
    [commitProfileChange, syncSceneShipLoadout],
  );

  const handleToggleNgPlus = useCallback(
    () =>
      commitProfileChange((prev) =>
        prev.ngPlusUnlocked || prev.campaignCleared ? { ...prev, ngPlusActive: !prev.ngPlusActive } : null,
      ),
    [commitProfileChange],
  );

  const handleChooseVexmoreFate = useCallback(
    (choice: 'spare' | 'vanquish') => {
      setNgPlusPendingVexmoreChoice(false);
      commitProfileChange((prev) =>
        choice === 'spare'
          ? {
              ...prev,
              vexmoreSpared: true,
              hiredTavernOfficers: prev.hiredTavernOfficers.includes('vexmoreGhost')
                ? prev.hiredTavernOfficers
                : [...prev.hiredTavernOfficers, 'vexmoreGhost'],
            }
          : { ...prev, glory: prev.glory + 80 },
      );
    },
    [commitProfileChange],
  );

  const handleToggleBeacon = useCallback(
    () =>
      commitProfileChange((prev) => ({
        ...prev,
        portState: { ...prev.portState, lighthouseLit: !prev.portState.lighthouseLit },
      })),
    [commitProfileChange],
  );

  const handleBuyRumorMap = useCallback(
    (secretId: SecretQuestId) =>
      commitProfileChange((prev) => {
        const merchantAvailable = prev.portState.merchantDiscountUsedDay !== dayKey;
        const cost = merchantAvailable ? 81 : 90;
        const { profile: updated, purchased } = buyRumorMap(prev, secretId, cost);
        if (!purchased) return null;
        return merchantAvailable
          ? { ...updated, portState: { ...updated.portState, merchantDiscountUsedDay: dayKey } }
          : updated;
      }),
    [commitProfileChange, dayKey],
  );

  const handleClaimPilotTale = useCallback(
    () =>
      commitProfileChange((prev) => {
        const { profile: updated, claimed } = claimWeeklyPilotTale(prev, weekKey);
        return claimed ? updated : null;
      }),
    [commitProfileChange, weekKey],
  );

  const handleToggleCrownTide = useCallback(
    () =>
      commitProfileChange((prev) => ({
        ...prev,
        portState: { ...prev.portState, crownTideForced: !prev.portState.crownTideForced },
      })),
    [commitProfileChange],
  );

  const handleHireOrToggleTavernOfficer = useCallback(
    (id: TavernOfficerId) =>
      commitProfileChange(
        (prev) => {
          const res = hireOrToggleTavernOfficer(prev, id);
          return res.changed ? res.profile : null;
        },
        (updated) => sceneRef.current?.setOfficers(updated.activeOfficers),
      ),
    [commitProfileChange],
  );

  const handleUnlockOrEquipBanner = useCallback(
    (id: BannerId) =>
      commitProfileChange((prev) => {
        const res = unlockOrEquipBanner(prev, id);
        return res.changed ? res.profile : null;
      }),
    [commitProfileChange],
  );

  const handleUnlockOrEquipCosmetic = useCallback(
    (category: 'sail' | 'lantern' | 'wake', id: string) =>
      commitProfileChange((prev) => {
        const res = unlockOrEquipCosmetic(prev, category, id);
        return res.changed ? res.profile : null;
      }),
    [commitProfileChange],
  );

  const handleClaimDailyLog = useCallback(
    (targetDayKey: string) =>
      commitProfileChange((prev) => {
        const { profile: updated, gloryEarned } = claimDailyLogEntry(
          prev,
          targetDayKey,
          weekKey,
          SECRET_QUEST_IDS,
        );
        return gloryEarned > 0 ? updated : null;
      }),
    [commitProfileChange, weekKey],
  );

  const handleMarkAnnouncementSeen = useCallback(
    (id: VictoryAnnouncementId) =>
      commitProfileChange((prev) =>
        prev.seenVictoryAnnouncements.includes(id)
          ? null
          : { ...prev, seenVictoryAnnouncements: [...prev.seenVictoryAnnouncements, id] },
      ),
    [commitProfileChange],
  );

  const handleAnnouncementAction = useCallback(
    (card: VictoryAnnouncementCard) => {
      if (card.action === 'openEndless') {
        handleLaunchFromChapterModal('endless');
        return;
      }
      setChaptersFocusTarget(card.action === 'openMapNgPlus' ? 'ngPlus' : 'uncompleted');
      setChaptersOpen(true);
    },
    [handleLaunchFromChapterModal],
  );

  const handleResetCampaign = useCallback(() => {
    const fresh = syncDailyPortCycle(resetCaptainProfile(), dayKey, weekKey);
    profileRef.current = fresh;
    saveCaptainProfile(fresh);
    setProfile(fresh);
    setSelectedMode('campaign');
    setSelectedAct(1);
    setActiveContracts([]);
    setLastVictoryReward(0);
    resetRunPresentationState();
    sceneRef.current?.clearSuspendedBattle();
    sceneRef.current?.setUpgrades(fresh.upgrades);
    sceneRef.current?.setOfficers(fresh.activeOfficers);
    sceneRef.current?.setCrest(fresh.equippedCrest);
    syncSceneShipLoadout(fresh);
    sceneRef.current?.setContracts([]);
    sceneRef.current?.setAct(1);
  }, [dayKey, resetRunPresentationState, syncSceneShipLoadout, weekKey]);

  const handleReturnMenu = useCallback(() => {
    setTuningOpen(false);
    setHarborOpen(false);
    setControlsOpen(false);
    setChaptersOpen(false);
    setVoyageModalOpen(false);
    setNgPlusPendingVexmoreChoice(false);
    if (modeRef.current === 'paused' || modeRef.current === 'playing') {
      sceneRef.current?.suspendToMenu();
    } else {
      sceneRef.current?.returnToMenu();
    }
  }, []);

  const handleReset = useCallback(() => {
    resetRunPresentationState();
    sceneRef.current?.resetVoyage();
  }, [resetRunPresentationState]);

  const handleBuyMerchantOffer = useCallback((offerId: MerchantOfferId) => {
    const res = sceneRef.current?.buyMerchantOffer(offerId, profileRef.current.doubloons);
    if (res?.purchased && res.walletSpent > 0) {
      setProfile((prev) => {
        const updated: CaptainProfile = {
          ...prev,
          doubloons: Math.max(0, prev.doubloons - res.walletSpent),
        };
        saveCaptainProfile(updated);
        return updated;
      });
    }
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      sceneRef.current?.setMuted(next);
      return next;
    });
  }, []);

  const handleChangeParam = useCallback(<K extends keyof SeaParams>(key: K, val: SeaParams[K]) => {
    setSeaParams((prev) => ({ ...prev, [key]: val }));
    sceneRef.current?.setSeaParam(key, val);
  }, []);

  const handleChangeBloom = useCallback((val: number) => {
    setBloomStrength(val);
    sceneRef.current?.setBloomStrength(val);
  }, []);

  const handleStepSail = useCallback((d: -1 | 1) => sceneRef.current?.changeSail(d), []);
  const handleSelectAmmo = useCallback((a: AmmoType) => sceneRef.current?.setAmmo(a), []);
  const handleFire = useCallback((side: 'port' | 'starboard') => sceneRef.current?.fireBroadside(side), []);
  const handleFirePrimary = useCallback(() => sceneRef.current?.fireMobilePrimary(), []);
  const handleTriggerDoubleBroadside = useCallback(() => sceneRef.current?.triggerDoubleBroadside(), []);
  const handleTriggerSurge = useCallback(() => sceneRef.current?.triggerSurge(), []);
  const handleTriggerHarpoon = useCallback(() => sceneRef.current?.triggerHarpoon(), []);
  const handleTriggerSmoke = useCallback(() => sceneRef.current?.triggerSmoke(), []);
  const handleTriggerStormWake = useCallback(() => sceneRef.current?.triggerStormWake(), []);
  const handleTriggerCalmRitual = useCallback(() => sceneRef.current?.triggerCalmRitual(), []);
  const handleTriggerWingSail = useCallback(() => sceneRef.current?.triggerWingSailDash(), []);
  const handleDropMine = useCallback(() => sceneRef.current?.triggerMine(), []);
  const handleBoard = useCallback(() => sceneRef.current?.triggerBoarding(), []);
  const handleInteract = useCallback(() => sceneRef.current?.triggerInteract(), []);
  const handleClearWaypoint = useCallback(() => sceneRef.current?.clearWaypoint(), []);
  const handleTouchSteer = useCallback((steer: number) => sceneRef.current?.setTouchSteer(steer), []);
  const handleToggleTuning = useCallback(() => setTuningOpen((v) => !v), []);
  const handleCloseTuning = useCallback(() => setTuningOpen(false), []);
  const handleOpenControlsFromHud = useCallback(() => {
    if (modeRef.current === 'playing') sceneRef.current?.setMode('paused');
    setControlsOpen(true);
  }, []);
  const handleOpenChaptersFromHud = useCallback(() => {
    if (modeRef.current === 'playing') sceneRef.current?.setMode('paused');
    setChaptersOpen(true);
  }, []);
  const handlePause = useCallback(() => sceneRef.current?.setMode('paused'), []);
  const handleSelectTrack = useCallback((idx: number) => sceneRef.current?.selectMusicTrack(idx), []);
  const handleNextTrack = useCallback(() => sceneRef.current?.nextMusicTrack(), []);
  const handlePrevTrack = useCallback(() => sceneRef.current?.prevMusicTrack(), []);
  const handleToggleMusicPlay = useCallback(() => sceneRef.current?.toggleMusicPlay(), []);
  const handleChangeMusicVolume = useCallback((vol: number) => sceneRef.current?.setMusicVolume(vol), []);
  const handleSliderRustle = useCallback(() => sceneRef.current?.playSliderRustle(), []);
  const handleGramophoneClick = useCallback(() => sceneRef.current?.playGramophoneClick(), []);
  const handleUnlockAudio = useCallback(() => sceneRef.current?.unlockAudio(), []);
  const handleOpenVoyageModal = useCallback(() => setVoyageModalOpen(true), []);
  const handleCloseVoyageModal = useCallback(() => setVoyageModalOpen(false), []);
  const handleOpenHarborFromMenu = useCallback(() => {
    sceneRef.current?.playFreeCoveMusic();
    setHarborOpen(true);
  }, []);
  const handleOpenSecrets = useCallback(() => setSecretsOpen(true), []);
  const handleOpenChronicle = useCallback(() => setChronicleOpen(true), []);
  const handleOpenSettingsFromMenu = useCallback(() => setControlsOpen(true), []);
  const handleCloseHarbor = useCallback(() => setHarborOpen(false), []);
  const handleCloseSecrets = useCallback(() => setSecretsOpen(false), []);
  const handleCloseChronicle = useCallback(() => setChronicleOpen(false), []);
  const handleCloseControls = useCallback(() => setControlsOpen(false), []);
  const handleCloseChapters = useCallback(() => setChaptersOpen(false), []);
  const handleLaunchEndlessFromStatus = useCallback(
    () => handleLaunchFromChapterModal('endless'),
    [handleLaunchFromChapterModal],
  );
  const handleOpenChaptersFromStatus = useCallback(() => {
    setChaptersFocusTarget('uncompleted');
    setChaptersOpen(true);
  }, []);
  const handleOpenHarborFromStatus = useCallback(() => {
    const curHud = hudRef.current;
    if (
      modeRef.current === 'victory' &&
      curHud.playMode === 'campaign' &&
      !curHud.activeSeaId.startsWith('dlc') &&
      curHud.act < 3
    ) {
      const next: ActId = curHud.act === 1 ? 2 : 3;
      setSelectedMode('campaign');
      setSelectedAct(next);
      sceneRef.current?.setAct(next);
    }
    sceneRef.current?.playFreeCoveMusic();
    setHarborOpen(true);
  }, []);
  const handleStatusResumeOrReplay = useCallback(() => {
    resetRunPresentationState();
    if (modeRef.current === 'paused') {
      sceneRef.current?.setMode('playing');
      return;
    }
    const curHud = hudRef.current;
    const curProfile = profileRef.current;
    const curContracts = activeContractsRef.current;
    if (curHud.playMode === 'endless') {
      sceneRef.current?.startEndless(
        curProfile.upgrades,
        curProfile.activeOfficers,
        true,
        curContracts,
      );
    } else if (curHud.activeSeaId.startsWith('dlc')) {
      handleLaunchDlcSea(curHud.activeSeaId as DlcSeaId);
    } else {
      markNgPlusEnteredIfNeeded();
      const seaId = curHud.act === 1 ? 'base1' : curHud.act === 2 ? 'base2' : 'base3';
      sceneRef.current?.startSeaCampaign(seaId, {
        upgrades: curProfile.upgrades,
        officers: curProfile.activeOfficers,
        tavernOfficers: curProfile.activeTavernOfficers,
        contracts: curContracts,
        ngPlusActive: curProfile.ngPlusActive,
        ownedDlcTools: curProfile.ownedDlcTools,
        fromUserGesture: true,
      });
    }
  }, [handleLaunchDlcSea, markNgPlusEnteredIfNeeded, resetRunPresentationState]);
  const handleResolveWreckage = useCallback((choice: WreckageChoice) => sceneRef.current?.resolveActiveWreckageChoice(choice), []);
  const handleChooseRoute = useCallback((id: SeaRouteId) => sceneRef.current?.chooseSeaRoute(id), []);
  const handleChooseMutator = useCallback((id: EndlessMutatorId) => sceneRef.current?.chooseEndlessMutator(id), []);
  const handleResolveBoarding = useCallback((choice: BoardingSpoilChoice) => sceneRef.current?.resolveBoardingChoice(choice), []);
  const handleCloseEncounter = useCallback(() => sceneRef.current?.closeEncounterModal(), []);
  const handlePointerOverMain = useCallback((e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'touch') return;
    const targetEl = e.target instanceof Element ? e.target.closest('button:not(:disabled), select') : null;
    if (!targetEl) {
      lastHoverElRef.current = null;
      return;
    }
    if (lastHoverElRef.current !== targetEl) {
      lastHoverElRef.current = targetEl;
      sceneRef.current?.playUiHover();
    }
  }, []);
  const handleClickCaptureMain = useCallback((e: React.MouseEvent<HTMLElement>) => {
    const targetBtn =
      e.target instanceof Element ? e.target.closest('button:not(:disabled), [role="button"]') : null;
    if (!targetBtn) return;
    if (targetBtn.getAttribute('data-gramophone-btn') === 'true') return;
    sceneRef.current?.playUiClick();
  }, []);

  return (
    <main
      onPointerOver={handlePointerOverMain}
      onClickCapture={handleClickCaptureMain}
      className="relative h-full w-full overflow-hidden bg-[#070B18]"
    >
      <div ref={mountRef} data-testid="naval-canvas-mount" className="absolute inset-0 h-full w-full" />

      <LoadingProgressOverlay language={language} state={loadingState} />

      <ViewportAtmosphereOverlay
        mode={mode}
        weather={hud.weather}
        speedKnots={hud.speedKnots}
        crestReady={hud.crestReady}
        smokeActive={hud.smokeActive}
        stormWakeActive={hud.stormWakeActive}
        reduceEffects={settings.reduceEffects}
      />

      {mode === 'title' && (
        <MainMenu
          language={language}
          difficulty={difficulty}
          selectedAct={selectedAct}
          selectedMode={selectedMode}
          profile={profile}
          activeContracts={activeContracts}
          muted={muted}
          isFullscreen={isFullscreen}
          isMobile={isMobile}
          musicState={musicState}
          tracks={MUSIC_TRACKS}
          reduceEffects={settings.reduceEffects}
          hasSuspendedBattle={hud.hasSuspendedBattle}
          voyageModalOpen={voyageModalOpen}
          onToggleMute={handleToggleMute}
          onOpenVoyageModal={handleOpenVoyageModal}
          onCloseVoyageModal={handleCloseVoyageModal}
          onChangeLanguage={handleChangeLanguage}
          onChangeDifficulty={handleChangeDifficulty}
          onSelectAct={handleSelectAct}
          onSelectEndless={handleSelectEndless}
          onToggleNgPlus={handleToggleNgPlus}
          onLaunchDlcSea={handleLaunchDlcSea}
          onToggleContract={handleToggleContract}
          onOpenHarbor={handleOpenHarborFromMenu}
          onOpenSecrets={handleOpenSecrets}
          onOpenChronicle={handleOpenChronicle}
          onOpenSettings={handleOpenSettingsFromMenu}
          onResetCampaign={handleResetCampaign}
          onToggleFullscreen={handleToggleFullscreen}
          onSelectTrack={handleSelectTrack}
          onNextTrack={handleNextTrack}
          onPrevTrack={handlePrevTrack}
          onToggleMusicPlay={handleToggleMusicPlay}
          onChangeMusicVolume={handleChangeMusicVolume}
          onSliderRustle={handleSliderRustle}
          onGramophoneClick={handleGramophoneClick}
          onUnlockAudio={handleUnlockAudio}
          onContinue={handleContinueFromMenu}
          onStartNewGame={launchSelectedVoyage}
        />
      )}

      {mode !== 'title' && (
        <GameHud
          hud={hud}
          language={language}
          doubloons={profile.doubloons}
          glory={profile.glory}
          ownedDlcTools={profile.ownedDlcTools}
          bindings={settings.bindings}
          muted={muted}
          tuningOpen={tuningOpen}
          isFullscreen={isFullscreen}
          isMobile={isMobile}
          colorblindMode={settings.colorblindMode}
          reduceEffects={settings.reduceEffects}
          uiScaleFactor={uiScaleFactor}
          onChangeLanguage={handleChangeLanguage}
          onStepSail={handleStepSail}
          onSelectAmmo={handleSelectAmmo}
          onFire={handleFire}
          onFirePrimary={handleFirePrimary}
          onTriggerDoubleBroadside={handleTriggerDoubleBroadside}
          onTriggerSurge={handleTriggerSurge}
          onTriggerHarpoon={handleTriggerHarpoon}
          onTriggerSmoke={handleTriggerSmoke}
          onTriggerStormWake={handleTriggerStormWake}
          onTriggerCalmRitual={handleTriggerCalmRitual}
          onTriggerWingSail={handleTriggerWingSail}
          onRetreatContract={handleRetreatContract}
          onDropMine={handleDropMine}
          onBoard={handleBoard}
          onInteract={handleInteract}
          onClearWaypoint={handleClearWaypoint}
          onTouchSteer={handleTouchSteer}
          onToggleTuning={handleToggleTuning}
          onOpenControls={handleOpenControlsFromHud}
          onOpenChapters={handleOpenChaptersFromHud}
          onToggleMute={handleToggleMute}
          onToggleFullscreen={handleToggleFullscreen}
          onReset={handleReset}
          onReturnMenu={handleReturnMenu}
          onPause={handlePause}
          musicState={musicState}
          tracks={MUSIC_TRACKS}
          onSelectTrack={handleSelectTrack}
          onNextTrack={handleNextTrack}
          onPrevTrack={handlePrevTrack}
          onToggleMusicPlay={handleToggleMusicPlay}
          onChangeMusicVolume={handleChangeMusicVolume}
          onSliderRustle={handleSliderRustle}
          onGramophoneClick={handleGramophoneClick}
        />
      )}

      {mode === 'playing' && tuningOpen && (
        <TuningDock
          language={language}
          params={seaParams}
          bloomStrength={bloomStrength}
          onChangeParam={handleChangeParam}
          onChangeBloom={handleChangeBloom}
          onSliderRustle={handleSliderRustle}
          onClose={handleCloseTuning}
        />
      )}

      {(mode === 'paused' || mode === 'victory' || mode === 'defeat') &&
        !harborOpen &&
        !controlsOpen &&
        !chaptersOpen && (
          <StatusModal
            mode={mode}
            language={language}
            act={hud.act}
            playMode={hud.playMode}
            wave={hud.wave}
            score={lastVictoryScore ?? hud.score}
            bestScore={victoryRecordInfo?.bestScore ?? profile.bestScore}
            isNewRecord={victoryRecordInfo?.isNewRecord ?? false}
            doubloonsEarned={lastVictoryReward}
            gloryEarned={lastVictoryGlory}
            milesSailed={hud.milesSailed}
            sunkCount={hud.sunkCount}
            shotsFired={hud.shotsFired}
            shotsHit={hud.shotsHit}
            bestComboInRun={Math.max(runBestCombo, hud.comboStreak)}
            morale={hud.morale}
            activeSeaId={hud.activeSeaId}
            ngPlusActive={hud.ngPlusActive}
            ngPlusPendingVexmoreChoice={ngPlusPendingVexmoreChoice}
            generatedContract={hud.generatedContract}
            announcementCards={victoryAnnouncements}
            onMarkAnnouncementSeen={handleMarkAnnouncementSeen}
            onAnnouncementAction={handleAnnouncementAction}
            onLaunchDlcSea={handleLaunchDlcSea}
            onLaunchEndless={handleLaunchEndlessFromStatus}
            onChooseVexmoreFate={handleChooseVexmoreFate}
            onRetreatContract={handleRetreatContract}
            onResumeOrReplay={handleStatusResumeOrReplay}
            onNextAct={handleNextAct}
            onOpenHarbor={handleOpenHarborFromStatus}
            onOpenChapters={handleOpenChaptersFromStatus}
            onOpenControls={handleOpenSettingsFromMenu}
            onReturnMenu={handleReturnMenu}
          />
        )}

      {harborOpen && (
        <HarborModal
          language={language}
          profile={profile}
          difficulty={difficulty}
          activeContracts={activeContracts}
          selectedAct={selectedAct}
          selectedMode={selectedMode}
          dayKey={dayKey}
          weekKey={weekKey}
          dailyContracts={dailyContracts}
          weeklyContracts={weeklyContracts}
          crownTideActive={crownTideActive}
          selectedStake={selectedStake}
          onSelectCustomStake={setSelectedStake}
          onToggleBeacon={handleToggleBeacon}
          onBuyRumorMap={handleBuyRumorMap}
          onClaimPilotTale={handleClaimPilotTale}
          onToggleCrownTide={handleToggleCrownTide}
          onHireOrToggleTavernOfficer={handleHireOrToggleTavernOfficer}
          onUnlockOrEquipBanner={handleUnlockOrEquipBanner}
          onUnlockOrEquipCosmetic={handleUnlockOrEquipCosmetic}
          onLaunchGeneratedContract={handleLaunchGeneratedContract}
          onBuyUpgrade={handleBuyUpgrade}
          onSelectShipClass={handleSelectShipClass}
          onHireOrToggleOfficer={handleHireOrToggleOfficer}
          onUnlockPerk={handleUnlockPerk}
          onSelectCrest={handleSelectCrest}
          onSelectFigurehead={handleSelectFigurehead}
          onSelectHullModule={handleSelectHullModule}
          onSailSelectedAct={launchSelectedVoyage}
          onClose={handleCloseHarbor}
        />
      )}

      {secretsOpen && (
        <SecretsModal
          language={language}
          profile={profile}
          onClose={handleCloseSecrets}
        />
      )}

      {chronicleOpen && (
        <ChronicleModal
          language={language}
          profile={profile}
          onClaimDailyLog={handleClaimDailyLog}
          onClose={handleCloseChronicle}
        />
      )}

      {controlsOpen && (
        <ControlsModal
          language={language}
          settings={settings}
          musicState={musicState}
          tracks={MUSIC_TRACKS}
          onToggleMusicPlay={handleToggleMusicPlay}
          onPrevTrack={handlePrevTrack}
          onNextTrack={handleNextTrack}
          onChangeMusicVolume={handleChangeMusicVolume}
          onChangeSettings={handleChangeSettings}
          onSliderRustle={handleSliderRustle}
          onClose={handleCloseControls}
        />
      )}

      {chaptersOpen && (
        <ChapterSelectModal
          language={language}
          profile={profile}
          inMidVoyage={mode === 'playing' || mode === 'paused' || hud.hasSuspendedBattle}
          initialFocusTarget={chaptersFocusTarget}
          onLaunchChapter={handleLaunchFromChapterModal}
          onLaunchDlcSea={handleLaunchDlcSea}
          onToggleNgPlus={handleToggleNgPlus}
          onClose={handleCloseChapters}
        />
      )}

      {mode === 'playing' && hud.activeEncounterModal !== null && (
        <EncounterModal
          kind={hud.activeEncounterModal}
          language={language}
          spendableDoubloons={profile.doubloons + hud.runDoubloonsBonus}
          merchantBuffs={hud.merchantBuffs}
          fleetCharmBought={hud.fleetCharmBought}
          routeChoices={hud.routeChoices}
          mutatorChoices={hud.mutatorChoices}
          onResolveWreckage={handleResolveWreckage}
          onBuyOffer={handleBuyMerchantOffer}
          onChooseRoute={handleChooseRoute}
          onChooseMutator={handleChooseMutator}
          onResolveBoarding={handleResolveBoarding}
          onClose={handleCloseEncounter}
        />
      )}

      {mode === 'playing' && banner && (
        <CeremonialBanner
          id={banner.id}
          kicker={banner.kicker}
          title={banner.title}
          accent={banner.accent}
        />
      )}

      <CursorSparkOverlay
        trailEnabled={
          !settings.reduceEffects &&
          (mode === 'title' ||
            voyageModalOpen ||
            harborOpen ||
            secretsOpen ||
            chronicleOpen ||
            controlsOpen ||
            chaptersOpen ||
            hud.activeEncounterModal !== null ||
            mode === 'paused' ||
            mode === 'victory' ||
            mode === 'defeat')
        }
      />
    </main>
  );
}

export default App;
