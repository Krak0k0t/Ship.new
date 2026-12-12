import React from 'react';
import {
  Anchor,
  BookOpen,
  Coins,
  Compass,
  Disc3,
  Globe,
  Infinity as InfinityIcon,
  ListMusic,
  Lock,
  Map as MapIcon,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Shield,
  Ship,
  SkipBack,
  SkipForward,
  Skull,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { MusicCarouselState, MusicTrackSpec } from '../game/musicCatalog';
import {
  ACT_IDS,
  ACT_SPECS,
  MAX_ACTIVE_OFFICERS,
  getTotalUpgradeLevel,
  type ActId,
  type CaptainProfile,
  type PlayModeId,
} from '../game/campaign';
import { SECRET_QUEST_IDS } from '../game/secrets';
import { TOTAL_LORE_ENTRIES, countUnlockedLoreEntries } from '../game/lore';
import {
  BLACK_CONTRACT_IDS,
  BLACK_CONTRACT_SPECS,
  computeContractModifiers,
  type BlackContractId,
} from '../game/contracts';
import { DLC_SEA_IDS, type DlcSeaId } from '../game/dlcSeas';
import { getVictoryUiCopy, isDlcSeaUnlocked } from '../game/victoryAnnouncements';
import type { DifficultyLevel } from '../game/sailingPhysics';
import {
  applySpecularVarsToTarget,
  dispatchSparkBurst,
  hasCaptainSave,
  sampleCannonballZigzagPoint,
  splitBannerTitleLines,
} from '../game/uiEffects';
import { useModalViewportFit } from '../game/useModalViewportFit';
import { getExtraT } from '../i18n/extraTranslations';
import { getRetentionTranslations } from '../i18n/retentionTranslations';
import {
  LANGUAGE_OPTIONS,
  TRANSLATIONS,
  getLanguageMeta,
  type LanguageCode,
} from '../i18n/translations';
import { BrassCorners } from './BrassCorners';
import { ModalPager } from './ModalPager';
import { RollingNumber } from './RollingNumber';

export interface MainMenuProps {
  language: LanguageCode;
  difficulty: DifficultyLevel;
  selectedAct: ActId;
  selectedMode: PlayModeId;
  profile: CaptainProfile;
  activeContracts: BlackContractId[];
  muted?: boolean;
  isFullscreen: boolean;
  isMobile?: boolean;
  musicState: MusicCarouselState;
  tracks: readonly MusicTrackSpec[];
  reduceEffects?: boolean;
  hasSuspendedBattle?: boolean;
  voyageModalOpen: boolean;
  onToggleMute?: () => void;
  onOpenVoyageModal: () => void;
  onCloseVoyageModal: () => void;
  onChangeLanguage: (lang: LanguageCode) => void;
  onChangeDifficulty: (diff: DifficultyLevel) => void;
  onSelectAct: (actId: ActId) => void;
  onSelectEndless: () => void;
  onToggleNgPlus?: () => void;
  onLaunchDlcSea?: (seaId: DlcSeaId) => void;
  onToggleContract: (id: BlackContractId) => void;
  onOpenHarbor: () => void;
  onOpenSecrets: () => void;
  onOpenChronicle: () => void;
  onOpenSettings: () => void;
  onResetCampaign: () => void;
  onToggleFullscreen: () => void;
  onSelectTrack: (index: number) => void;
  onNextTrack: () => void;
  onPrevTrack: () => void;
  onToggleMusicPlay: () => void;
  onChangeMusicVolume: (vol: number) => void;
  onSliderRustle: () => void;
  onGramophoneClick?: () => void;
  onUnlockAudio?: () => void;
  onContinue: () => void;
  onStartNewGame: () => void;
}

const DIFF_IDS: DifficultyLevel[] = ['easy', 'normal', 'hard', 'nightmare'];

export const MainMenu: React.FC<MainMenuProps> = React.memo(({
  language,
  difficulty,
  selectedAct,
  selectedMode,
  profile,
  activeContracts,
  muted = false,
  isFullscreen,
  isMobile = false,
  musicState,
  tracks,
  reduceEffects = false,
  hasSuspendedBattle = false,
  voyageModalOpen,
  onToggleMute,
  onOpenVoyageModal,
  onCloseVoyageModal,
  onChangeLanguage,
  onChangeDifficulty,
  onSelectAct,
  onSelectEndless,
  onToggleNgPlus,
  onLaunchDlcSea,
  onToggleContract,
  onOpenHarbor,
  onOpenSecrets,
  onOpenChronicle,
  onOpenSettings,
  onResetCampaign,
  onToggleFullscreen,
  onSelectTrack,
  onNextTrack,
  onPrevTrack,
  onToggleMusicPlay,
  onChangeMusicVolume,
  onSliderRustle,
  onGramophoneClick,
  onUnlockAudio,
  onContinue,
  onStartNewGame,
}) => {
  const t = TRANSLATIONS[language];
  const et = getExtraT(language);
  const rt = getRetentionTranslations(language);
  const victoryCopy = getVictoryUiCopy(language);
  const rtl = getLanguageMeta(language).rtl;
  const contractMods = computeContractModifiers(activeContracts);
  const { isCompactWidth, isShortHeight, isTightViewport } = useModalViewportFit();
  const [playlistOpen, setPlaylistOpen] = React.useState(false);
  const [gramophoneOpen, setGramophoneOpen] = React.useState(false);
  const [voyagePage, setVoyagePage] = React.useState(0);
  const [pennantActive, setPennantActive] = React.useState(false);
  const [cannonActive, setCannonActive] = React.useState(false);
  const cannonBtnRef = React.useRef<HTMLButtonElement | null>(null);
  const tailRef = React.useRef<HTMLSpanElement | null>(null);
  const fireTimerRef = React.useRef<number | null>(null);
  const flightRafRef = React.useRef<number | null>(null);
  const [cannonShot, setCannonShot] = React.useState<{
    angleDeg: number;
  } | null>(null);

  React.useEffect(() => {
    if (voyageModalOpen) {
      setVoyagePage(0);
    }
  }, [voyageModalOpen]);

  const voyageTotalPages = isTightViewport ? (isShortHeight && isCompactWidth ? 3 : 2) : 1;
  const activeVoyagePage = Math.min(voyageTotalPages - 1, Math.max(0, voyagePage));

  const clearFlightTimers = () => {
    if (flightRafRef.current !== null) {
      cancelAnimationFrame(flightRafRef.current);
      flightRafRef.current = null;
    }
    if (fireTimerRef.current !== null) {
      window.clearTimeout(fireTimerRef.current);
      fireTimerRef.current = null;
    }
  };

  React.useEffect(() => {
    if (!voyageModalOpen) {
      clearFlightTimers();
      const btn = cannonBtnRef.current;
      if (btn) {
        btn.style.transform = '';
        btn.style.opacity = '';
      }
      setCannonShot(null);
      setCannonActive(false);
    }
  }, [voyageModalOpen]);

  React.useEffect(() => {
    return () => {
      clearFlightTimers();
    };
  }, []);

  const handleFireCannonball = () => {
    onUnlockAudio?.();
    if (hasSuspendedBattle) {
      clearFlightTimers();
      onContinue();
      return;
    }
    if (cannonShot) return;
    const btn = cannonBtnRef.current;
    const rect = btn?.getBoundingClientRect();
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
    const originX = rect ? rect.left + rect.width * 0.5 : vw * 0.5;
    const originY = rect ? rect.top + rect.height * 0.5 : 88;
    const initialSample = sampleCannonballZigzagPoint(0, vw, vh);

    dispatchSparkBurst(originX, originY, '#FF8A3D');
    setCannonShot({
      angleDeg: initialSample.angleDeg,
    });

    const FLIGHT_DURATION_MS = 1120;
    const startMs = performance.now();
    let finished = false;
    let lastSparkStep = -1;

    const applyFlightFrame = () => {
      const elapsed = performance.now() - startMs;
      const t = Math.min(1, Math.max(0, elapsed / FLIGHT_DURATION_MS));
      const sample = sampleCannonballZigzagPoint(t, vw, vh);

      if (btn) {
        btn.style.transform = `translate3d(${sample.dx}px, ${sample.dy}px, 0px) scale(${sample.scale})`;
        btn.style.opacity = String(sample.opacity);
      }
      if (tailRef.current) {
        tailRef.current.style.transform = `rotate(${sample.angleDeg}deg)`;
      }

      const sparkStep = Math.floor(t * 7);
      if (sparkStep > lastSparkStep && t < 0.85) {
        lastSparkStep = sparkStep;
        dispatchSparkBurst(originX + sample.dx, originY + sample.dy, '#FF8A3D');
      }

      if (t >= 1 && !finished) {
        finished = true;
        clearFlightTimers();
        if (canContinue) {
          onContinue();
        } else {
          onOpenVoyageModal();
        }
      }
    };

    applyFlightFrame();

    const tickRaf = () => {
      if (finished) return;
      applyFlightFrame();
      if (!finished) {
        flightRafRef.current = requestAnimationFrame(tickRaf);
      }
    };
    flightRafRef.current = requestAnimationFrame(tickRaf);
  };

  const currentLangLabel =
    LANGUAGE_OPTIONS.find((opt) => opt.code === language)?.nativeLabel ?? language.toUpperCase();

  const activeTrack = tracks[musicState.currentIndex] ?? tracks[0];

  const shipClassName =
    profile.shipClass === 'brigantine'
      ? rt.classBrigantineName
      : profile.shipClass === 'frigate'
        ? et.classFrigateName
        : profile.shipClass === 'manowar'
          ? et.classManowarName
          : et.classSloopName;
  const combinedOfficersCount =
    profile.activeOfficers.length + (profile.activeTavernOfficers?.length ?? 0);

  const diffLabels: Record<DifficultyLevel, string> = {
    easy: t.diffEasy,
    normal: t.diffNormal,
    hard: t.diffHard,
    nightmare: t.diffNightmare,
  };

  const getContractCopy = (id: BlackContractId) => {
    if (id === 'cursedHold') return { name: et.contractCursedName, desc: et.contractCursedDesc };
    if (id === 'deadCalm') return { name: et.contractCalmName, desc: et.contractCalmDesc };
    const spec = BLACK_CONTRACT_SPECS[id];
    const base = t as Record<string, string>;
    return { name: base[spec.nameKey], desc: base[spec.descKey] };
  };

  const totalUpgradeLevel = getTotalUpgradeLevel(profile.upgrades);
  const hasSave = hasCaptainSave({
    unlockedAct: profile.unlockedAct,
    doubloons: profile.doubloons,
    totalUpgradeLevel,
    hiredOfficersCount: profile.hiredOfficers.length,
    endlessBestWave: profile.endlessBestWave,
    bestScore: profile.bestScore,
    completedSecretsCount: profile.completedSecrets.length,
  });
  const canContinue = hasSave || hasSuspendedBattle;

  const actHoverGlow: Record<ActId, string> = {
    1: 'hover:border-[#FFD27D]/65 hover:shadow-[0_0_20px_rgba(255,184,77,0.22)]',
    2: 'hover:border-[#FF7B54]/65 hover:shadow-[0_0_20px_rgba(224,78,44,0.26)]',
    3: 'hover:border-[#8CE2FF]/65 hover:shadow-[0_0_20px_rgba(116,184,255,0.26)]',
  };

  const selectedTargetLabel =
    selectedMode === 'endless' ? t.endlessName : `${t.actLabel} ${selectedAct} · ${t[ACT_SPECS[selectedAct].nameKey]}`;

  const titleLines = splitBannerTitleLines(t.title);

  return (
    <div
      dir={rtl ? 'rtl' : 'ltr'}
      className={`pointer-events-none absolute inset-0 z-20 flex flex-col justify-between overflow-hidden ${
        isMobile ? 'p-2.5 sm:p-3.5' : 'p-3 sm:p-5 lg:p-7'
      }`}
    >
      {/* Top Area: Top-Left Waving Black Pennant Title + Single Top-Right Settings Icon */}
      <header className="relative flex w-full items-start justify-between gap-2">
        {/* Top-Left Waving Black Pennant Banner with 2-Line Larger Serif Title & Glowing Skull on Hover/Touch */}
        <div
          role="button"
          tabIndex={0}
          data-testid="title-pennant-banner"
          aria-label={t.title}
          onMouseEnter={() => setPennantActive(true)}
          onMouseLeave={() => setPennantActive(false)}
          onFocus={() => setPennantActive(true)}
          onBlur={() => setPennantActive(false)}
          onPointerDown={(e) => {
            if (e.pointerType !== 'mouse') {
              setPennantActive((v) => !v);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setPennantActive((v) => !v);
            }
          }}
          className="pointer-events-auto group relative inline-flex cursor-pointer items-stretch select-none focus:outline-none"
        >
          {/* Brass-Capped Mast Staff on the Left */}
          <div
            aria-hidden="true"
            className="relative z-20 flex w-2 shrink-0 flex-col items-center sm:w-2.5"
          >
            <span className="h-2.5 w-2.5 rounded-full border border-[#FFE5A8]/80 bg-gradient-to-br from-[#FFF4CC] via-[#D8A143] to-[#744D12] shadow-[0_0_10px_rgba(255,204,102,0.55)] sm:h-3 sm:w-3" />
            <span className="w-1.5 flex-1 rounded-b-full bg-gradient-to-r from-[#584534] via-[#2A1F17] to-[#120D0A] shadow-[2px_0_8px_rgba(0,0,0,0.85)]" />
          </div>

          {/* Billowing Black Cloth Pennant */}
          <div
            className={`relative -ml-0.5 overflow-visible ${
              reduceEffects ? '' : 'pennant-flag-wave'
            }`}
          >
            {/* Waving Swallow-Tail Black Cloth SVG Backdrop */}
            <svg
              viewBox="0 0 430 164"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-[114%] max-w-none drop-shadow-[0_14px_26px_rgba(0,0,0,0.88)]"
            >
              <defs>
                <linearGradient id="pennantClothGrad" x1="0%" y1="15%" x2="100%" y2="85%">
                  <stop offset="0%" stopColor="#141928" stopOpacity="0.96" />
                  <stop offset="28%" stopColor="#090C15" stopOpacity="0.96" />
                  <stop offset="56%" stopColor="#192136" stopOpacity="0.94" />
                  <stop offset="80%" stopColor="#070910" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#111624" stopOpacity="0.92" />
                </linearGradient>
                <linearGradient id="pennantFoldGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.06" />
                  <stop offset="25%" stopColor="#000000" stopOpacity="0.35" />
                  <stop offset="52%" stopColor="#9DB7FF" stopOpacity="0.1" />
                  <stop offset="76%" stopColor="#000000" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#FFE2A3" stopOpacity="0.06" />
                </linearGradient>
              </defs>
              <path
                d="M 2 10 Q 112 2 225 13 Q 332 23 424 12 L 368 81 L 420 151 Q 325 140 220 150 Q 110 160 2 149 Z"
                fill="url(#pennantClothGrad)"
              />
              <path
                d="M 2 10 Q 112 2 225 13 Q 332 23 424 12 L 368 81 L 420 151 Q 325 140 220 150 Q 110 160 2 149 Z"
                fill="url(#pennantFoldGrad)"
              />
              <path
                d="M 2 10 Q 112 2 225 13 Q 332 23 424 12 L 368 81 L 420 151 Q 325 140 220 150 Q 110 160 2 149 Z"
                fill="none"
                stroke="#C9A258"
                strokeOpacity="0.34"
                strokeWidth="1.6"
              />
            </svg>

            {/* Subtle Traveling Wind-Fold Sheen across Cloth */}
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute inset-y-2 left-0 w-24 bg-gradient-to-r from-transparent via-white/10 to-transparent blur-sm ${
                reduceEffects ? 'hidden' : 'pennant-cloth-sheen'
              }`}
            />

            {/* Soft Ethereal Spectral Mist Halo Behind the Apparition */}
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute top-1/2 right-0 z-10 h-24 w-24 -translate-y-1/2 rounded-full transition-all duration-500 ease-out sm:right-1 sm:h-32 sm:w-32 ${
                pennantActive
                  ? 'scale-105 opacity-70'
                  : 'scale-75 opacity-0 group-hover:scale-105 group-hover:opacity-70'
              }`}
              style={{
                background:
                  'radial-gradient(circle, rgba(145, 224, 255, 0.34) 0%, rgba(168, 225, 255, 0.14) 42%, rgba(255, 212, 138, 0.06) 66%, transparent 76%)',
                filter: 'blur(10px)',
              }}
            />

            {/* Translucent Ghostly Spirit Skull Revealed on Hover or Touch */}
            <svg
              viewBox="0 0 140 140"
              aria-hidden="true"
              data-testid="pennant-hover-skull"
              data-revealed={pennantActive ? '1' : '0'}
              className={`pointer-events-none absolute top-1/2 right-1.5 z-10 h-20 w-20 mix-blend-screen transition-all duration-500 ease-out sm:right-2.5 sm:h-28 sm:w-28 ${
                pennantActive
                  ? `scale-105 opacity-[0.46] ${reduceEffects ? '-translate-y-1/2' : 'skull-ghost-float'}`
                  : '-translate-y-1/2 scale-90 opacity-0 group-hover:scale-105 group-hover:opacity-[0.46]'
              }`}
              style={{
                filter:
                  'drop-shadow(0 0 8px rgba(165, 228, 255, 0.62)) drop-shadow(0 0 20px rgba(120, 206, 255, 0.36)) drop-shadow(0 0 34px rgba(255, 214, 140, 0.18))',
              }}
            >
              <defs>
                {/* Radial wispy mask so bones and skull dissolve softly like ectoplasmic mist */}
                <radialGradient id="ghostMaskGrad" cx="50%" cy="48%" r="50%">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
                  <stop offset="56%" stopColor="#FFFFFF" stopOpacity="0.88" />
                  <stop offset="82%" stopColor="#FFFFFF" stopOpacity="0.46" />
                  <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                </radialGradient>
                <mask id="skullGhostMask">
                  <rect x="0" y="0" width="140" height="140" fill="url(#ghostMaskGrad)" />
                </mask>

                <radialGradient id="skullBoneGrad" cx="44%" cy="32%" r="68%">
                  <stop offset="0%" stopColor="#F2FCFF" stopOpacity="0.92" />
                  <stop offset="44%" stopColor="#B8E4FF" stopOpacity="0.72" />
                  <stop offset="76%" stopColor="#6AAED9" stopOpacity="0.42" />
                  <stop offset="100%" stopColor="#35618A" stopOpacity="0.16" />
                </radialGradient>
                <linearGradient id="skullJawGrad" x1="50%" y1="0%" x2="50%" y2="100%">
                  <stop offset="0%" stopColor="#8CC7EB" stopOpacity="0.46" />
                  <stop offset="48%" stopColor="#CBEFFF" stopOpacity="0.72" />
                  <stop offset="100%" stopColor="#4679A8" stopOpacity="0.24" />
                </linearGradient>
                <linearGradient id="femurBoneGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#DDF4FF" stopOpacity="0.62" />
                  <stop offset="52%" stopColor="#87C3E8" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#3D6B94" stopOpacity="0.14" />
                </linearGradient>
                <radialGradient id="orbitHollowGrad" cx="50%" cy="46%" r="54%">
                  <stop offset="0%" stopColor="#050914" stopOpacity="0.72" />
                  <stop offset="68%" stopColor="#0B1930" stopOpacity="0.52" />
                  <stop offset="100%" stopColor="#3F74A1" stopOpacity="0.2" />
                </radialGradient>
                <radialGradient id="eyeWispGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#FFF7DC" stopOpacity="1" />
                  <stop offset="40%" stopColor="#9CE6FF" stopOpacity="0.82" />
                  <stop offset="100%" stopColor="#7BE0FF" stopOpacity="0" />
                </radialGradient>
              </defs>

              <g mask="url(#skullGhostMask)">
                {/* Spectral Crossed Femur Bones */}
                <g opacity="0.64">
                  <path
                    d="M22 108 C17 104 18 97 23 95 C24 90 31 90 34 95 L106 33 C106 27 113 24 117 29 C123 31 124 38 119 42 C117 47 110 47 107 43 L37 105 C36 111 29 114 25 109 Z"
                    fill="url(#femurBoneGrad)"
                    stroke="#BCE9FF"
                    strokeOpacity="0.34"
                    strokeWidth="0.9"
                  />
                  <path
                    d="M118 108 C123 104 122 97 117 95 C116 90 109 90 106 95 L34 33 C34 27 27 24 23 29 C17 31 16 38 21 42 C23 47 30 47 33 43 L103 105 C104 111 111 114 115 109 Z"
                    fill="url(#femurBoneGrad)"
                    stroke="#BCE9FF"
                    strokeOpacity="0.34"
                    strokeWidth="0.9"
                  />
                </g>

                {/* Articulated Lower Mandible */}
                <path
                  d="M44 88 L47 108 Q50 118 60 122 L80 122 Q90 118 93 108 L96 88 L88 92 L85 104 L55 104 L52 92 Z"
                  fill="url(#skullJawGrad)"
                  stroke="#B8E8FF"
                  strokeOpacity="0.32"
                  strokeWidth="1"
                />

                {/* Translucent Cranium & Cheekbones */}
                <path
                  d="M70 16
                     C45 16 28 32 28 53
                     C28 60 30 65 27 71
                     C24 77 27 83 34 86
                     L42 88 L45 96
                     Q57 101 70 101
                     Q83 101 95 96
                     L98 88 L106 86
                     C113 83 116 77 113 71
                     C110 65 112 60 112 53
                     C112 32 95 16 70 16 Z"
                  fill="url(#skullBoneGrad)"
                  stroke="#D9F4FF"
                  strokeOpacity="0.45"
                  strokeWidth="1.1"
                />

                {/* Soft Ethereal Temporal & Brow Shading */}
                <path
                  d="M32 54 C35 46 43 44 50 47 C43 52 38 60 35 68 C31 64 30 59 32 54 Z"
                  fill="#0D223D"
                  fillOpacity="0.28"
                />
                <path
                  d="M108 54 C105 46 97 44 90 47 C97 52 102 60 105 68 C109 64 110 59 108 54 Z"
                  fill="#0D223D"
                  fillOpacity="0.28"
                />
                <path
                  d="M40 49 Q54 44 67 51 Q70 53 73 51 Q86 44 100 49"
                  fill="none"
                  stroke="#2B527A"
                  strokeOpacity="0.38"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />

                {/* Zygomatic Cheekbone Hollows */}
                <path
                  d="M34 81 Q42 78 48 84 L46 90 Q39 87 34 81 Z"
                  fill="#0B1B33"
                  fillOpacity="0.32"
                />
                <path
                  d="M106 81 Q98 78 92 84 L94 90 Q101 87 106 81 Z"
                  fill="#0B1B33"
                  fillOpacity="0.32"
                />

                {/* Delicate Cranial Sutures */}
                <path
                  d="M70 17 L69 24 L72 28 L69 33 L71 38"
                  fill="none"
                  stroke="#D6F3FF"
                  strokeOpacity="0.28"
                  strokeWidth="0.9"
                  strokeLinecap="round"
                />
                <path
                  d="M44 26 L48 31 L46 37 L51 42"
                  fill="none"
                  stroke="#D6F3FF"
                  strokeOpacity="0.24"
                  strokeWidth="0.8"
                  strokeLinecap="round"
                />
                <path
                  d="M93 30 L89 35 L92 39"
                  fill="none"
                  stroke="#D6F3FF"
                  strokeOpacity="0.22"
                  strokeWidth="0.8"
                  strokeLinecap="round"
                />

                {/* Eye Orbits with Gentle Spectral Wisp Glow */}
                <path
                  d="M39 58 C40 50 53 49 62 55 C64 60 61 70 53 71 C44 72 38 66 39 58 Z"
                  fill="url(#orbitHollowGrad)"
                  stroke="#82CCF5"
                  strokeOpacity="0.25"
                  strokeWidth="1"
                />
                <path
                  d="M101 58 C100 50 87 49 78 55 C76 60 79 70 87 71 C96 72 102 66 101 58 Z"
                  fill="url(#orbitHollowGrad)"
                  stroke="#82CCF5"
                  strokeOpacity="0.25"
                  strokeWidth="1"
                />
                <circle cx="51" cy="60" r="6.5" fill="url(#eyeWispGlow)" />
                <circle cx="89" cy="60" r="6.5" fill="url(#eyeWispGlow)" />
                <circle cx="51" cy="60" r="1.4" fill="#FFFDF4" fillOpacity="0.92" />
                <circle cx="89" cy="60" r="1.4" fill="#FFFDF4" fillOpacity="0.92" />

                {/* Nasal Cavity */}
                <path
                  d="M70 64 C66 69 62 76 64 82 C66 84 68 83 70 80 C72 83 74 84 76 82 C78 76 74 69 70 64 Z"
                  fill="#071122"
                  fillOpacity="0.58"
                  stroke="#82CCF5"
                  strokeOpacity="0.22"
                  strokeWidth="0.8"
                />
                <line x1="70" y1="67" x2="70" y2="81" stroke="#BFEAFF" strokeOpacity="0.52" strokeWidth="1" />

                {/* Translucent Oral Hollow & Ghostly Teeth */}
                <path d="M51 94 L89 94 L87 109 L53 109 Z" fill="#071224" fillOpacity="0.42" />

                <rect x="52" y="92" width="4.4" height="8.5" rx="1.6" fill="#DAF4FF" fillOpacity="0.65" stroke="#6FAED9" strokeOpacity="0.35" strokeWidth="0.6" />
                <rect x="57" y="93" width="4.8" height="9.2" rx="1.6" fill="#E8F9FF" fillOpacity="0.72" stroke="#6FAED9" strokeOpacity="0.35" strokeWidth="0.6" />
                <rect x="62.4" y="93.5" width="5.2" height="9.5" rx="1.5" fill="#F2FBFF" fillOpacity="0.76" stroke="#6FAED9" strokeOpacity="0.35" strokeWidth="0.6" />
                <rect x="68.2" y="93.5" width="5.2" height="9.5" rx="1.5" fill="#F2FBFF" fillOpacity="0.76" stroke="#6FAED9" strokeOpacity="0.35" strokeWidth="0.6" />
                <rect x="74" y="93" width="4.8" height="9.2" rx="1.6" fill="#E8F9FF" fillOpacity="0.72" stroke="#6FAED9" strokeOpacity="0.35" strokeWidth="0.6" />
                <rect x="79.4" y="92" width="4.4" height="8.5" rx="1.6" fill="#DAF4FF" fillOpacity="0.65" stroke="#6FAED9" strokeOpacity="0.35" strokeWidth="0.6" />
                <rect x="84.2" y="91" width="3.8" height="7.4" rx="1.4" fill="#B5E3FA" fillOpacity="0.52" stroke="#6FAED9" strokeOpacity="0.3" strokeWidth="0.6" />

                <rect x="55" y="103" width="4.4" height="7" rx="1.4" fill="#C4ECFF" fillOpacity="0.55" stroke="#6FAED9" strokeOpacity="0.3" strokeWidth="0.6" />
                <rect x="60" y="103.5" width="4.6" height="7.4" rx="1.4" fill="#DAF4FF" fillOpacity="0.62" stroke="#6FAED9" strokeOpacity="0.3" strokeWidth="0.6" />
                <rect x="65.2" y="103.8" width="4.6" height="7.4" rx="1.4" fill="#E6F8FF" fillOpacity="0.68" stroke="#6FAED9" strokeOpacity="0.3" strokeWidth="0.6" />
                <rect x="70.4" y="103.8" width="4.6" height="7.4" rx="1.4" fill="#E6F8FF" fillOpacity="0.68" stroke="#6FAED9" strokeOpacity="0.3" strokeWidth="0.6" />
                <rect x="75.6" y="103.5" width="4.6" height="7.4" rx="1.4" fill="#DAF4FF" fillOpacity="0.62" stroke="#6FAED9" strokeOpacity="0.3" strokeWidth="0.6" />
                <rect x="80.8" y="103" width="4.2" height="7" rx="1.4" fill="#C4ECFF" fillOpacity="0.55" stroke="#6FAED9" strokeOpacity="0.3" strokeWidth="0.6" />

                <path
                  d="M59 116 Q70 119 81 116"
                  fill="none"
                  stroke="#9EDBFF"
                  strokeOpacity="0.32"
                  strokeWidth="1.1"
                  strokeLinecap="round"
                />
              </g>
            </svg>

            {/* Two-Line Large Engraved Serif Title */}
            <h1
              data-testid="main-menu-logo"
              className="font-display relative z-20 flex flex-col items-start py-3 pr-14 pl-4 text-left font-black tracking-[0.06em] text-[#FFF9EC] sm:py-4 sm:pr-24 sm:pl-6"
              style={{
                textShadow:
                  '0 4px 12px rgba(0, 0, 0, 0.96), 0 8px 26px rgba(2, 5, 16, 0.92), 0 0 22px rgba(244, 201, 122, 0.25)',
              }}
            >
              <span className="block text-[clamp(1.75rem,6.6vw,2.45rem)] leading-[0.94] sm:text-[clamp(2.55rem,4.5vw,3.65rem)]">
                {titleLines[0]}
              </span>
              {titleLines[1] && (
                <span className="block text-[clamp(1.55rem,5.8vw,2.15rem)] leading-[1.02] text-[#F7DDA6] sm:text-[clamp(2.25rem,4vw,3.25rem)]">
                  {titleLines[1]}
                </span>
              )}
            </h1>
          </div>
        </div>

        {/* Top-Right: Clean Single Settings Icon */}
        <button
          type="button"
          data-testid="open-controls-btn"
          aria-label={et.controlsBtn}
          title={et.controlsBtn}
          onClick={onOpenSettings}
          className="hud-tip-host pointer-events-auto flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#F4C97A]/28 bg-[#080E22]/52 text-[#FFD27D] shadow-[0_6px_18px_rgba(2,5,16,0.45)] backdrop-blur-md transition-all duration-200 hover:scale-105 hover:border-[#FFD27D]/70 hover:text-white active:scale-95 sm:h-10 sm:w-10"
        >
          <Settings className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
          <span className="hud-tooltip hud-tooltip-down-right">{et.controlsBtn}</span>
        </button>
      </header>

      {/* Upper-Right Sky Stage: 20%-Smaller Realistic Cannonball Placed Between Screen Center and Settings */}
      <div className="relative flex w-full flex-1 items-start pt-2 md:static md:pt-0">
        <div className="pointer-events-auto relative left-[72%] flex -translate-x-1/2 items-center justify-center md:absolute md:top-7 md:left-[73%]">
          {/* Subtle Ambient Ready Pulse Ring Around Cannonball */}
          {!cannonShot && (
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute -inset-2 rounded-full bg-[radial-gradient(circle,rgba(255,112,24,0.36)_0%,rgba(255,100,0,0)_72%)] transition-opacity duration-200 ${
                cannonActive ? 'opacity-100' : 'cannon-idle-pulse group-hover:opacity-100'
              }`}
            />
          )}

          {/* Muzzle Blast Ring at Launch Spot */}
          {cannonShot && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-1/2 z-0 h-[90px] w-[90px] -translate-x-1/2 -translate-y-1/2 animate-ping rounded-full border-2 border-[#FFB84D]/85 bg-[#FF7B29]/30"
            />
          )}

          <button
            ref={cannonBtnRef}
            type="button"
            data-testid={canContinue ? 'continue-voyage-btn' : 'new-voyage-btn'}
            data-start={canContinue ? 'true' : undefined}
            data-cannonball="true"
            data-firing={cannonShot ? '1' : '0'}
            aria-label={canContinue ? `${et.continueBtn} — FIRE!` : `${t.setSail} — FIRE!`}
            title={canContinue ? et.continueBtn : et.newVoyageBtn}
            onMouseEnter={() => setCannonActive(true)}
            onMouseLeave={() => setCannonActive(false)}
            onPointerDown={() => setCannonActive(true)}
            onPointerUp={() => setCannonActive(false)}
            onClick={handleFireCannonball}
            className={`hud-tip-host group relative isolate flex h-[76px] w-[76px] cursor-pointer items-center justify-center rounded-full bg-transparent text-center sm:h-[85px] sm:w-[85px] ${
              cannonShot
                ? 'pointer-events-none z-45 will-change-transform'
                : 'z-10 transition-transform duration-200 hover:scale-108 active:scale-95'
            }`}
          >
            {/* Dynamic Sculpted Tapered Comet-Flame Exhaust Trail Following Live Zig-Zag Heading */}
            {cannonShot && (
              <span
                ref={tailRef}
                aria-hidden="true"
                data-testid="cannonball-fire-tail"
                style={{
                  transform: `rotate(${cannonShot.angleDeg}deg)`,
                  transformOrigin: 'right center',
                }}
                className="pointer-events-none absolute top-1/2 right-1/2 z-0 flex h-20 w-60 -translate-y-1/2 items-center justify-end sm:h-[90px] sm:w-72"
              >
                <svg
                  viewBox="0 0 360 112"
                  preserveAspectRatio="none"
                  className="cannon-flame-tail h-full w-full origin-right overflow-visible"
                >
                  <defs>
                    <linearGradient id="cometFlameOuterGrad" x1="100%" y1="50%" x2="0%" y2="50%">
                      <stop offset="0%" stopColor="#FFF7B8" stopOpacity="0.98" />
                      <stop offset="22%" stopColor="#FF9124" stopOpacity="0.92" />
                      <stop offset="56%" stopColor="#E13B16" stopOpacity="0.62" />
                      <stop offset="85%" stopColor="#7C140A" stopOpacity="0.2" />
                      <stop offset="100%" stopColor="#450A05" stopOpacity="0" />
                    </linearGradient>
                    <linearGradient id="cometFlameCoreGrad" x1="100%" y1="50%" x2="0%" y2="50%">
                      <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
                      <stop offset="35%" stopColor="#FFE17D" stopOpacity="0.92" />
                      <stop offset="72%" stopColor="#FF7A1C" stopOpacity="0.35" />
                      <stop offset="100%" stopColor="#FF4800" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  {/* Sculpted Tapered Outer Flame Plume */}
                  <path
                    d="M 358 14 C 296 18 228 32 146 40 C 88 46 38 52 2 56 C 46 61 94 67 148 73 C 232 82 298 95 358 98 C 344 74 344 38 358 14 Z"
                    fill="url(#cometFlameOuterGrad)"
                    style={{ filter: 'blur(3px)' }}
                  />
                  {/* Flickering Side Flame Tongues */}
                  <path
                    d="M 346 24 C 284 20 218 28 164 23 C 216 36 278 40 344 41 Z"
                    fill="#FF7B1C"
                    fillOpacity="0.45"
                    style={{ filter: 'blur(2px)' }}
                  />
                  <path
                    d="M 346 88 C 284 92 218 84 164 89 C 216 76 278 72 344 71 Z"
                    fill="#FF7B1C"
                    fillOpacity="0.45"
                    style={{ filter: 'blur(2px)' }}
                  />
                  {/* White-Hot Inner Incandescent Core */}
                  <path
                    d="M 354 34 C 310 38 258 45 190 50 C 148 53 114 55 86 56 C 116 58 152 60 194 63 C 260 67 310 74 354 78 C 346 64 346 48 354 34 Z"
                    fill="url(#cometFlameCoreGrad)"
                    style={{ filter: 'blur(1px)' }}
                  />
                </svg>
              </span>
            )}

            {/* Realistic Forged Cast-Iron Naval Cannonball Sphere */}
            <span
              className={`relative z-10 flex h-full w-full items-center justify-center rounded-full shadow-[0_18px_36px_rgba(0,0,0,0.9),0_0_24px_rgba(255,112,28,0.28)] transition-shadow duration-200 hover:shadow-[0_0_30px_rgba(255,100,0,0.6)] group-hover:shadow-[0_0_32px_rgba(255,100,0,0.74),0_0_62px_rgba(255,156,42,0.38)] ${
                cannonActive
                  ? 'shadow-[0_0_32px_rgba(255,100,0,0.74),0_0_62px_rgba(255,156,42,0.38)]'
                  : ''
              }`}
            >
              {/* Detailed Forged Iron SVG Surface: Pitting, Mold Seam, Sky Highlight, Sea Rim Light & Hemp Fuse */}
              <svg
                viewBox="0 0 120 120"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
              >
                <defs>
                  <radialGradient id="castIronSphereGrad" cx="34%" cy="28%" r="72%">
                    <stop offset="0%" stopColor="#A9B5CE" />
                    <stop offset="16%" stopColor="#657089" />
                    <stop offset="40%" stopColor="#2D3445" />
                    <stop offset="68%" stopColor="#121621" />
                    <stop offset="88%" stopColor="#07090F" />
                    <stop offset="100%" stopColor="#030407" />
                  </radialGradient>
                  <radialGradient id="castIronRimBounce" cx="78%" cy="80%" r="55%">
                    <stop offset="0%" stopColor="#6FA6D8" stopOpacity="0.28" />
                    <stop offset="65%" stopColor="#3B5B82" stopOpacity="0.08" />
                    <stop offset="100%" stopColor="#000000" stopOpacity="0" />
                  </radialGradient>
                  <linearGradient id="hempFuseGrad" x1="0%" y1="100%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#4B3824" />
                    <stop offset="55%" stopColor="#9A7A4E" />
                    <stop offset="100%" stopColor="#E4BE7D" />
                  </linearGradient>
                </defs>

                {/* Base Spherical Cast-Iron Body */}
                <circle
                  cx="60"
                  cy="60"
                  r="57"
                  fill="url(#castIronSphereGrad)"
                  stroke="#5E6982"
                  strokeOpacity="0.55"
                  strokeWidth="1.5"
                />

                {/* Cool Twilight Sea Rim Bounce Light */}
                <circle cx="60" cy="60" r="56.5" fill="url(#castIronRimBounce)" />

                {/* Subtle Forged Casting Mold Seam */}
                <path
                  d="M 8 44 Q 60 64 112 46"
                  fill="none"
                  stroke="#05070D"
                  strokeOpacity="0.48"
                  strokeWidth="1.8"
                />
                <path
                  d="M 8 45.2 Q 60 65.2 112 47.2"
                  fill="none"
                  stroke="#8D9BB8"
                  strokeOpacity="0.16"
                  strokeWidth="0.9"
                />

                {/* Authentic Cast-Iron Forging Pits & Micro-Craters */}
                <ellipse cx="32" cy="36" rx="4.2" ry="2.6" transform="rotate(-24 32 36)" fill="#0B0E16" fillOpacity="0.42" />
                <ellipse cx="44" cy="24" rx="2.4" ry="1.6" fill="#0B0E16" fillOpacity="0.35" />
                <ellipse cx="83" cy="41" rx="3.4" ry="2.3" transform="rotate(18 83 41)" fill="#06080E" fillOpacity="0.52" />
                <ellipse cx="26" cy="72" rx="3.8" ry="2.7" transform="rotate(14 26 72)" fill="#05070D" fillOpacity="0.55" />
                <ellipse cx="77" cy="84" rx="4.5" ry="2.8" transform="rotate(-16 77 84)" fill="#04060B" fillOpacity="0.58" />
                <circle cx="94" cy="66" r="2.2" fill="#06080E" fillOpacity="0.48" />
                <circle cx="48" cy="92" r="2.6" fill="#04060B" fillOpacity="0.52" />

                {/* Specular Metallic Dome Highlight */}
                <ellipse
                  cx="40"
                  cy="31"
                  rx="16"
                  ry="8.5"
                  transform="rotate(-28 40 31)"
                  fill="#FFF5DF"
                  fillOpacity="0.22"
                />
                <ellipse
                  cx="36"
                  cy="27"
                  rx="7"
                  ry="3.4"
                  transform="rotate(-28 36 27)"
                  fill="#FFFFFF"
                  fillOpacity="0.32"
                />

                {/* Recessed Iron Touchhole Collar & Twisted Hemp Fuse */}
                <ellipse cx="88" cy="18" rx="6.5" ry="3.8" transform="rotate(34 88 18)" fill="#0B0E15" stroke="#6E788E" strokeWidth="1.2" />
                <path
                  d="M 88 18 Q 95 6 102 2"
                  fill="none"
                  stroke="url(#hempFuseGrad)"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                <path
                  d="M 88 18 Q 95 6 102 2"
                  fill="none"
                  stroke="#362516"
                  strokeOpacity="0.55"
                  strokeWidth="1.3"
                  strokeDasharray="2 3"
                  strokeLinecap="round"
                />
              </svg>

              {/* Animated Fuse Ember Spark at Fuse Tip */}
              <span
                aria-hidden="true"
                className={`cannon-fuse-spark pointer-events-none absolute -top-1 right-2 block h-3.5 w-3.5 rounded-full bg-[radial-gradient(circle,#FFFBE0_0%,#FF9838_55%,rgba(232,68,28,0)_100%)] shadow-[0_0_14px_#FF8A3D] ${
                  cannonShot ? 'scale-150' : ''
                }`}
              />

              {/* High-Contrast Engraved Gold FIRE! Label */}
              <span
                className={`relative z-20 px-1 text-[11px] leading-none font-black tracking-[0.16em] text-[#FFD76E] uppercase sm:text-[13px] ${
                  !cannonShot ? 'group-hover:animate-pulse' : ''
                }`}
                style={{
                  textShadow:
                    '0 2px 6px rgba(0, 0, 0, 1), 0 0 14px rgba(255, 184, 62, 0.58)',
                }}
              >
                FIRE!
              </span>
            </span>

            {!cannonShot && (
              <span className="hud-tooltip hud-tooltip-down z-30">
                {canContinue
                  ? `${et.continueBtn} (${t.actLabel} ${selectedAct})`
                  : et.newVoyageBtn}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Bottom HUD Bar: Left Gramophone · Centered Action Dock · Right Doubloons Pill */}
      <footer className="relative flex w-full items-end justify-between gap-1.5 sm:gap-2">
        {/* Bottom-Left: Icon-Only Gramophone Toggle (Desktop & Mobile) */}
        <div className="flex min-w-0 shrink-0 items-end justify-start md:flex-1">
          {activeTrack ? (
            <div className="pointer-events-auto relative">
              {gramophoneOpen && (
                <div
                  data-testid="soundtrack-carousel-dock"
                  className="absolute bottom-11 left-0 z-30 flex w-[268px] max-w-[calc(100vw-1.5rem)] flex-col gap-1.5 rounded-2xl border border-[#F4C97A]/30 bg-[#090F24]/92 px-3 py-2.5 shadow-[0_14px_34px_rgba(2,5,16,0.78)] backdrop-blur-md sm:bottom-12 sm:w-[296px]"
                >
                  <div className="flex items-center justify-between gap-2 text-[10px] font-bold tracking-[0.08em] text-[#F4C97A]/85 uppercase">
                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                      <Disc3
                        data-testid="gramophone-disc"
                        className={`h-3.5 w-3.5 shrink-0 text-[#FFB84D] ${
                          musicState.playing && !reduceEffects ? 'animate-gramophone-spin' : ''
                        }`}
                      />
                      {et.gramophoneLabel}
                    </span>
                    <span className="font-mono-num whitespace-nowrap text-[#D6D0C4]/80">
                      {musicState.currentIndex + 1}/{tracks.length}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <p
                      data-testid="soundtrack-current-title"
                      className="min-w-0 flex-1 truncate text-xs font-extrabold text-[#FFF7E6]"
                    >
                      {et[activeTrack.titleKey] ?? activeTrack.defaultTitle}
                    </p>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        data-testid="soundtrack-prev-btn"
                        data-gramophone-btn="true"
                        aria-label={et.musicPrevTrack}
                        onClick={() => {
                          onGramophoneClick?.();
                          onPrevTrack();
                        }}
                        className="cursor-pointer rounded-lg p-1 text-[#E5DEC9] transition-all hover:scale-105 hover:bg-white/10 hover:text-[#FFF7E6]"
                      >
                        <SkipBack className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        data-testid="soundtrack-play-btn"
                        data-gramophone-btn="true"
                        aria-label={musicState.playing ? et.musicPause : et.musicPlay}
                        onClick={() => {
                          onGramophoneClick?.();
                          onToggleMusicPlay();
                        }}
                        className="cursor-pointer rounded-lg border border-[#F4C97A]/40 bg-[#1B1626]/80 p-1 text-[#FFE082] transition-all hover:scale-105 hover:border-[#FFB84D] hover:text-white"
                      >
                        {musicState.playing ? (
                          <Pause className="h-3.5 w-3.5" />
                        ) : (
                          <Play className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        data-testid="soundtrack-next-btn"
                        data-gramophone-btn="true"
                        aria-label={et.musicNextTrack}
                        onClick={() => {
                          onGramophoneClick?.();
                          onNextTrack();
                        }}
                        className="cursor-pointer rounded-lg p-1 text-[#E5DEC9] transition-all hover:scale-105 hover:bg-white/10 hover:text-[#FFF7E6]"
                      >
                        <SkipForward className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        data-testid="soundtrack-playlist-toggle"
                        data-gramophone-btn="true"
                        aria-label={et.musicListToggle}
                        aria-expanded={playlistOpen}
                        onClick={() => {
                          onGramophoneClick?.();
                          setPlaylistOpen((v) => !v);
                        }}
                        className={`cursor-pointer rounded-lg p-1 transition-all hover:scale-105 ${
                          playlistOpen
                            ? 'bg-[#12253E] text-[#8CE2FF]'
                            : 'text-[#D2CCC0] hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        <ListMusic className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-[10px] font-bold text-[#D6D0C4]">
                    <Volume2 className="h-3 w-3 shrink-0 text-[#F4C97A]" />
                    <input
                      type="range"
                      data-testid="soundtrack-volume-slider"
                      aria-label={et.musicVolLabel}
                      min={0}
                      max={100}
                      value={Math.round(musicState.musicVolume * 100)}
                      onChange={(e) => {
                        onChangeMusicVolume(Number(e.target.value) / 100);
                        onSliderRustle();
                      }}
                      className="wax-slider w-full cursor-pointer"
                    />
                    <span className="font-mono-num w-7 text-right text-[#FFE082]">
                      {Math.round(musicState.musicVolume * 100)}%
                    </span>
                  </label>

                  {playlistOpen && (
                    <div
                      data-testid="soundtrack-playlist-drawer"
                      className="absolute bottom-full left-0 mb-2 flex w-full flex-col gap-1 overflow-hidden rounded-2xl border border-[#F4C97A]/35 bg-[#090F24]/92 p-1.5 shadow-[0_12px_32px_rgba(2,5,16,0.8)] backdrop-blur-md"
                    >
                      {tracks.map((tr, idx) => {
                        const selected = idx === musicState.currentIndex;
                        return (
                          <button
                            key={tr.id}
                            type="button"
                            data-testid={`soundtrack-item-${tr.id}`}
                            data-gramophone-btn="true"
                            onClick={() => {
                              onGramophoneClick?.();
                              onSelectTrack(idx);
                            }}
                            className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border px-2 py-1 text-left transition ${
                              selected
                                ? 'border-[#F4C97A]/60 bg-[#1B172C] text-[#FFF7E6]'
                                : 'border-white/5 bg-[#0D132B]/70 text-[#D0CABF] hover:border-white/20 hover:text-white'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="truncate text-[11px] font-bold leading-tight">
                                {idx + 1}. {et[tr.titleKey] ?? tr.defaultTitle}
                              </p>
                              <p className="truncate text-[9px] text-[#8CE2FF]/80 leading-tight">
                                {et[tr.situationKey] ?? tr.defaultSituation}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                data-testid="soundtrack-toggle-btn"
                aria-label={et.gramophoneLabel}
                aria-expanded={gramophoneOpen}
                title={et.gramophoneLabel}
                onClick={() => {
                  onGramophoneClick?.();
                  setGramophoneOpen((v) => !v);
                }}
                className="hud-tip-host flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#F4C97A]/28 bg-[#090F24]/60 text-[#FFB84D] shadow-[0_6px_18px_rgba(2,5,16,0.45)] backdrop-blur-md transition-all hover:scale-105 hover:border-[#FFD27D] active:scale-95 sm:h-9 sm:w-9"
              >
                <Disc3
                  data-testid="gramophone-disc"
                  className={`h-4 w-4 ${
                    musicState.playing && !reduceEffects ? 'animate-gramophone-spin' : ''
                  }`}
                />
                <span className="hud-tooltip" style={{ left: 0, transform: 'none' }}>
                  {et.gramophoneLabel}
                </span>
              </button>
            </div>
          ) : null}
        </div>

        {/* Bottom-Center Wider Balanced Icon Dock: Shipyard, Secrets, Chronicle, Language, Sound, Settings, Fullscreen */}
        <nav
          aria-label={t.harborBtn}
          data-testid="menu-bottom-dock"
          className="pointer-events-auto flex min-w-0 shrink-0 items-center justify-center gap-0.5 rounded-2xl border border-[#F4C97A]/22 bg-black/45 px-1.5 py-1.5 shadow-[0_8px_22px_rgba(0,0,0,0.45)] backdrop-blur-md sm:gap-4 sm:px-5 sm:py-2 md:gap-5"
        >
          {canContinue && (
            <button
              type="button"
              data-testid="new-voyage-btn"
              aria-label={et.newVoyageBtn}
              title={et.newVoyageBtn}
              onClick={onOpenVoyageModal}
              className="hud-tip-host flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#FFD27D] transition-all duration-200 hover:scale-105 hover:bg-white/10 hover:text-white active:scale-95 sm:h-9 sm:w-9"
            >
              <Compass className="h-4 w-4" />
              <span className="hud-tooltip">{et.newVoyageBtn}</span>
            </button>
          )}

          <button
            type="button"
            data-testid="open-harbor-btn"
            aria-label={t.harborBtn}
            title={t.harborBtn}
            onClick={onOpenHarbor}
            className="hud-tip-host flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#F4C97A] transition-all duration-200 hover:scale-105 hover:bg-white/10 hover:text-white active:scale-95 sm:h-9 sm:w-9"
          >
            <Anchor className="h-4 w-4" />
            <span className="hud-tooltip">
              {rt.freeCoveDockBtn}
              {combinedOfficersCount > 0
                ? ` · ${combinedOfficersCount}/${MAX_ACTIVE_OFFICERS}`
                : ''}
            </span>
          </button>

          <button
            type="button"
            data-testid="open-secrets-btn"
            aria-label={t.secretsBtn}
            title={t.secretsBtn}
            onClick={onOpenSecrets}
            className="hud-tip-host flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#FFD27D] transition-all duration-200 hover:scale-105 hover:bg-white/10 hover:text-white active:scale-95 sm:h-9 sm:w-9"
          >
            <Sparkles className="h-4 w-4" />
            <span className="hud-tooltip">
              {t.secretsBtn} · {profile.completedSecrets.length}/{SECRET_QUEST_IDS.length}
            </span>
          </button>

          <button
            type="button"
            data-testid="open-chronicle-btn"
            aria-label={t.chronicleBtn}
            title={t.chronicleBtn}
            onClick={onOpenChronicle}
            className="hud-tip-host flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#FFE082] transition-all duration-200 hover:scale-105 hover:bg-white/10 hover:text-white active:scale-95 sm:h-9 sm:w-9"
          >
            <BookOpen className="h-4 w-4" />
            <span className="hud-tooltip">
              {t.chronicleBtn} · {countUnlockedLoreEntries(profile)}/{TOTAL_LORE_ENTRIES}
            </span>
          </button>

          <div className="hud-tip-host relative flex h-8 w-8 items-center justify-center rounded-lg text-[#F4C97A]/90 transition-all duration-200 hover:scale-105 hover:bg-white/10 hover:text-white active:scale-95 sm:h-9 sm:w-9">
            <Globe className="pointer-events-none h-4 w-4" aria-hidden="true" />
            <label htmlFor="title-lang-select" className="sr-only">
              {t.languageLabel}
            </label>
            <select
              id="title-lang-select"
              aria-label={t.languageLabel}
              title={`${t.languageLabel}: ${currentLangLabel}`}
              value={language}
              onChange={(e) => onChangeLanguage(e.target.value as LanguageCode)}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code} className="bg-[#0B1024] text-[#F5EAD2]">
                  {opt.nativeLabel}
                </option>
              ))}
            </select>
            <span className="hud-tooltip">
              {t.languageLabel} · {currentLangLabel}
            </span>
          </div>

          <button
            type="button"
            data-testid="menu-sound-btn"
            aria-label={muted ? t.unmute : t.mute}
            title={muted ? t.unmute : t.mute}
            onClick={onToggleMute}
            className={`hud-tip-host flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg transition-all duration-200 hover:scale-105 hover:bg-white/10 active:scale-95 sm:h-9 sm:w-9 ${
              muted ? 'text-rose-400 hover:text-rose-300' : 'text-[#9CE6FF]/90 hover:text-white'
            }`}
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            <span className="hud-tooltip">{muted ? t.unmute : t.mute}</span>
          </button>

          <button
            type="button"
            data-testid="dock-settings-btn"
            aria-label={et.controlsBtn}
            title={et.controlsBtn}
            onClick={onOpenSettings}
            className="hud-tip-host hidden h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#FFD27D]/90 transition-all duration-200 hover:scale-105 hover:bg-white/10 hover:text-white active:scale-95 sm:flex sm:h-9 sm:w-9"
          >
            <Settings className="h-4 w-4" />
            <span className="hud-tooltip">{et.controlsBtn}</span>
          </button>

          <button
            type="button"
            aria-label={isFullscreen ? t.exitFullscreen : t.fullscreen}
            title={isFullscreen ? t.exitFullscreen : t.fullscreen}
            onClick={onToggleFullscreen}
            className="hud-tip-host hidden h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#E5DEC9]/85 transition-all duration-200 hover:scale-105 hover:bg-white/10 hover:text-white active:scale-95 sm:inline-flex sm:h-9 sm:w-9"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            <span className="hud-tooltip">
              {isFullscreen ? t.exitFullscreen : t.fullscreen}
            </span>
          </button>

          {hasSave && (
            <button
              type="button"
              title={t.newCampaignBtn}
              aria-label={t.newCampaignBtn}
              onClick={onResetCampaign}
              className="hud-tip-host flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#C2C8D8] transition-all duration-200 hover:scale-105 hover:bg-white/10 hover:text-rose-300 active:scale-95 sm:h-9 sm:w-9"
            >
              <RotateCcw className="h-4 w-4" />
              <span className="hud-tooltip">{t.newCampaignBtn}</span>
            </button>
          )}
        </nav>

        {/* Bottom-Right Compact Glory + Doubloons Balance Pills */}
        <div className="flex min-w-0 shrink-0 items-end justify-end gap-1.5 md:flex-1">
          <div
            data-glory-wallet="true"
            data-testid="menu-glory-badge"
            title={rt.gloryCurrency}
            className="hud-tip-host pointer-events-auto flex items-center gap-1 rounded-full border border-[#7BE0FF]/35 bg-[#081226]/65 px-2.5 py-1.5 text-xs font-extrabold text-[#7BE0FF] shadow-[0_8px_22px_rgba(2,5,16,0.5)] backdrop-blur-md sm:px-3 sm:text-sm"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#7BE0FF] sm:h-4 sm:w-4" />
            <RollingNumber
              value={profile.glory}
              className="font-mono-num text-[#FFF8EA]"
            />
            <span className="hud-tooltip" style={{ left: 'auto', right: 0, transform: 'none' }}>
              {rt.gloryCurrency}
            </span>
          </div>

          <div
            data-doubloons-wallet="true"
            data-testid="menu-doubloons-badge"
            title={t.doubloonsLabel}
            className="hud-tip-host pointer-events-auto flex items-center gap-1.5 rounded-full border border-[#FFD27D]/32 bg-[#080E22]/60 px-2.5 py-1.5 text-xs font-extrabold text-[#FFD27D] shadow-[0_8px_22px_rgba(2,5,16,0.5)] backdrop-blur-md sm:px-3.5 sm:text-sm"
          >
            <Coins className="h-3.5 w-3.5 text-[#FFB84D] sm:h-4 sm:w-4" />
            <RollingNumber
              value={profile.doubloons}
              className="font-mono-num text-[#FFF8EA]"
            />
            <span className="hud-tooltip" style={{ left: 'auto', right: 0, transform: 'none' }}>
              {t.doubloonsLabel}
            </span>
          </div>
        </div>
      </footer>

      {/* New Voyage Setup Modal: Pinned Top Launch Bar + Act, Difficulty & Black Contracts */}
      {voyageModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="voyage-setup-title"
          data-testid="voyage-setup-modal"
          className="pointer-events-auto animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#040712]/78 p-2 sm:p-5"
          onClick={(e) => {
            if (e.target === e.currentTarget) onCloseVoyageModal();
          }}
        >
          <div
            onPointerMove={(e) => {
              if (e.pointerType !== 'touch') {
                applySpecularVarsToTarget(e.currentTarget, e.clientX, e.clientY);
              }
            }}
            className="landscape-modal-card glass-obsidian-strong specular-glass animate-panel-in relative box-border flex max-h-[94dvh] w-full max-w-[min(42rem,calc(100vw-1rem))] min-w-0 flex-col overflow-hidden rounded-2xl sm:max-h-[90dvh]"
          >
            <BrassCorners size={14} />

            {/* Pinned Top Header + Launch Campaign Button Bar */}
            <div className="relative z-10 shrink-0 border-b border-[#F4C97A]/20 bg-[#0A1026]/95 px-3 pt-2.5 pb-2 sm:px-5 sm:pt-3.5 sm:pb-3">
              <div className="mb-2 flex min-w-0 items-center justify-between gap-2">
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#FFD27D]/60 bg-gradient-to-br from-[#D94332] via-[#B42820] to-[#7A1815] text-[#FFF4DC] glow-crimson sm:h-9 sm:w-9">
                    <MapIcon className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2
                      id="voyage-setup-title"
                      className="font-display truncate text-base font-black tracking-[0.04em] text-[#FFF8EA] sm:text-lg"
                    >
                      {et.voyageModalTitle}
                    </h2>
                    {!isMobile && (
                      <p className="truncate text-xs text-[#E2D9C8]/85">
                        {et.voyageModalSub}
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  data-testid="close-voyage-modal-btn"
                  aria-label={t.close}
                  onClick={onCloseVoyageModal}
                  className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#F4C97A]/25 bg-[#0E1532]/90 text-[#D8D0C2] transition-all hover:scale-105 hover:border-[#FFB84D] hover:text-white active:scale-95 sm:h-9 sm:w-9"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Top Campaign Launch Row (Always visible & clickable at top!) */}
              <div className="flex min-w-0 flex-col gap-1.5 rounded-xl border border-[#F4C97A]/25 bg-[#070B1C]/85 p-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-3 sm:py-1.5">
                <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11px] font-extrabold text-[#FFF8EA] sm:text-xs">
                      {selectedTargetLabel}
                    </p>
                    <p className="truncate text-[10px] font-semibold text-[#F4C97A]/85">
                      {diffLabels[difficulty]}
                      {activeContracts.length > 0
                        ? ` · +${contractMods.doubloonBonusPct}% ${t.doubloonsLabel}`
                        : ''}
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#F4C97A]/25 bg-[#090F24]/90 px-2 py-0.5 text-[10px] font-bold text-[#FFE082]">
                    <Ship className="h-3 w-3 shrink-0 text-[#7BE0FF]" />
                    <span className="max-w-[96px] truncate">{shipClassName}</span>
                  </span>
                </div>

                <button
                  type="button"
                  data-testid="launch-voyage-btn"
                  data-start="true"
                  onClick={onStartNewGame}
                  className="sheen-gold glow-crimson flex min-h-[38px] w-full shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#FFD27D]/90 bg-gradient-to-r from-[#AE261E] via-[#DA422B] to-[#E58A35] px-5 py-1.5 text-xs font-extrabold tracking-[0.14em] text-[#FFF9EC] uppercase transition-all duration-200 hover:scale-[1.03] active:scale-95 sm:w-auto sm:min-w-[160px] sm:text-sm"
                >
                  {t.setSail}
                </button>
              </div>
            </div>

            {/* Single-Window / Paginated Campaign Configuration Body */}
            <div className="min-h-0 flex-1 overflow-hidden px-3 py-2.5 sm:px-5 sm:py-3">
              {/* Sea Chart: Acts 1–3 + Endless Maelstrom */}
              {(voyageTotalPages === 1 || activeVoyagePage === 0) && (
                <div className="mb-2.5 sm:mb-3">
                  <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold tracking-[0.12em] text-[#F4C97A] uppercase sm:text-[11px]">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <MapIcon className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{t.seaChartLabel}</span>
                    </div>
                    {(profile.ngPlusUnlocked || profile.campaignCleared) && onToggleNgPlus && (
                      <button
                        type="button"
                        data-testid="voyage-ngplus-toggle"
                        onClick={onToggleNgPlus}
                        className={`cursor-pointer rounded-md border px-2 py-0.5 text-[10px] font-extrabold transition ${
                          profile.ngPlusActive
                            ? 'border-[#FFD27D] bg-[#8E2620]/85 text-[#FFF8EA]'
                            : 'border-[#F4C97A]/35 bg-[#101836] text-[#F4C97A]'
                        }`}
                      >
                        {profile.ngPlusActive ? rt.ngPlusActiveBadge : rt.ngPlusEnable}
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-1.5 min-[360px]:grid-cols-2 sm:gap-2">
                    {ACT_IDS.map((actId) => {
                      const spec = ACT_SPECS[actId];
                      const unlocked = actId <= profile.unlockedAct;
                      const active = selectedMode === 'campaign' && selectedAct === actId;
                      return (
                        <button
                          key={actId}
                          type="button"
                          data-testid={`act-card-${actId}`}
                          disabled={!unlocked}
                          aria-pressed={active}
                          onClick={() => onSelectAct(actId)}
                          className={`flex min-w-0 w-full flex-col items-start rounded-xl border p-2 text-left transition-all duration-200 sm:p-2.5 ${
                            !unlocked
                              ? 'cursor-not-allowed border-[#F4C97A]/12 bg-[#070B1A]/75 opacity-55'
                              : active
                                ? 'sheen-gold cursor-pointer border-[#FFD27D]/85 bg-gradient-to-b from-[#9E241C]/90 to-[#3D1214]/90 text-[#FFF8EA] glow-crimson'
                                : `cursor-pointer border-[#F4C97A]/22 bg-gradient-to-b from-[#111938]/85 to-[#090E22]/85 text-[#D8D0C2] ${actHoverGlow[actId]} hover:text-white`
                          }`}
                        >
                          <div className="mb-0.5 flex w-full items-center justify-between gap-1 text-[10px] font-extrabold tracking-wider uppercase">
                            <span className="truncate text-[#FFD27D]">
                              {t.actLabel} {actId}
                            </span>
                            {!unlocked && <Lock className="h-3 w-3 shrink-0 text-[#B6BDD1]" />}
                          </div>
                          <span className="w-full truncate text-xs font-extrabold leading-snug text-[#FFF8EA] sm:text-sm">
                            {t[spec.nameKey]}
                          </span>
                          <span className="mt-0.5 line-clamp-1 text-[10px] leading-snug text-[#D8D0C2]/80">
                            {unlocked ? t[spec.descKey] : t.lockedLabel}
                          </span>
                        </button>
                      );
                    })}

                    {/* Endless Maelstrom */}
                    <button
                      type="button"
                      data-testid="endless-card"
                      aria-pressed={selectedMode === 'endless'}
                      onClick={onSelectEndless}
                      className={`flex min-w-0 w-full flex-col items-start rounded-xl border p-2 text-left transition-all duration-200 sm:p-2.5 ${
                        selectedMode === 'endless'
                          ? 'sheen-gold cursor-pointer border-[#7BE0FF]/85 bg-gradient-to-b from-[#173A6B]/95 to-[#0B1732]/95 text-[#FFF8EA] glow-azure'
                          : 'cursor-pointer border-[#7BE0FF]/28 bg-gradient-to-b from-[#0E1E3F]/88 to-[#070D20]/88 text-[#D8D0C2] hover:border-[#7BE0FF]/75 hover:shadow-[0_0_20px_rgba(123,224,255,0.24)] hover:text-white'
                      }`}
                    >
                      <div className="mb-0.5 flex w-full items-center justify-between gap-1 text-[10px] font-extrabold tracking-wider uppercase">
                        <span className="flex min-w-0 items-center gap-1 truncate text-[#8CE2FF]">
                          <InfinityIcon className="h-3 w-3 shrink-0" />
                          <span className="truncate">{t.endlessBadge}</span>
                        </span>
                        {profile.endlessBestWave > 0 && (
                          <span className="font-mono-num shrink-0 text-[10px] text-[#FFD27D]">
                            {t.bestWaveLabel}: {profile.endlessBestWave}
                          </span>
                        )}
                      </div>
                      <span className="w-full truncate text-xs font-extrabold leading-snug text-[#FFF8EA] sm:text-sm">
                        {t.endlessName}
                      </span>
                      <span className="mt-0.5 line-clamp-1 text-[10px] leading-snug text-[#D8D0C2]/80">
                        {t.endlessDesc}
                      </span>
                    </button>
                  </div>

                  {/* Roadmapped DLC Seas I-III Launch Row */}
                  {onLaunchDlcSea && (
                    <div className="mt-2 grid grid-cols-3 gap-1.5">
                      {DLC_SEA_IDS.map((seaId) => {
                        const cleared = profile.clearedDlcSeas.includes(seaId);
                        const unlocked = isDlcSeaUnlocked(seaId, profile.clearedDlcSeas);
                        const label =
                          seaId === 'dlc1' ? rt.dlc1Name : seaId === 'dlc2' ? rt.dlc2Name : rt.dlc3Name;
                        return (
                          <button
                            key={seaId}
                            type="button"
                            data-testid={`voyage-dlc-card-${seaId}`}
                            disabled={!unlocked}
                            title={!unlocked && seaId === 'dlc3' ? victoryCopy.dlc3LockCaption : label}
                            onClick={() => {
                              if (unlocked) onLaunchDlcSea(seaId);
                            }}
                            className={`flex min-w-0 items-center justify-between gap-1 rounded-lg border px-2 py-1 text-left text-[10px] font-bold transition ${
                              !unlocked
                                ? 'cursor-not-allowed border-[#7BE0FF]/12 bg-[#070B1A]/75 text-[#B6BDD1]/65 opacity-60'
                                : cleared
                                  ? 'cursor-pointer border-emerald-400/55 bg-emerald-950/50 text-emerald-100 hover:border-emerald-300'
                                  : 'cursor-pointer border-[#7BE0FF]/35 bg-[#0D1E3B]/90 text-[#DFF6FF] hover:border-[#7BE0FF]'
                            }`}
                          >
                            <span className="truncate">{label}</span>
                            {unlocked ? (
                              <Play className="h-3 w-3 shrink-0 text-[#FFD27D]" />
                            ) : (
                              <Lock className="h-3 w-3 shrink-0 text-[#B6BDD1]" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Difficulty Selector */}
              {(voyageTotalPages === 1 || (voyageTotalPages === 2 && activeVoyagePage === 0) || (voyageTotalPages === 3 && activeVoyagePage === 1)) && (
                <div className={voyageTotalPages === 1 ? 'mb-2.5 sm:mb-3' : 'mb-1'}>
                  <div className="mb-1 flex items-center gap-1.5 text-[10px] font-bold tracking-[0.12em] text-[#F4C97A] uppercase sm:text-[11px]">
                    <Shield className="h-3.5 w-3.5 shrink-0" />
                    <span>{t.difficultyLabel}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 sm:gap-2">
                    {DIFF_IDS.map((id) => {
                      const active = difficulty === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          data-testid={`difficulty-btn-${id}`}
                          aria-pressed={active}
                          onClick={() => onChangeDifficulty(id)}
                          className={`min-h-[34px] min-w-0 w-full cursor-pointer truncate rounded-xl border px-2.5 py-1 text-xs font-bold transition-all duration-200 ${
                            active
                              ? 'border-[#FFD27D]/85 bg-gradient-to-b from-[#D43E2D] to-[#9E211A] text-[#FFF8EA] glow-crimson'
                              : 'border-[#F4C97A]/20 bg-gradient-to-b from-[#111938]/85 to-[#090E22]/85 text-[#D8D0C2] hover:border-[#F4C97A]/55 hover:text-white'
                          }`}
                        >
                          {diffLabels[id]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Black Contracts (Optional Risk/Reward Pacts) */}
              {(voyageTotalPages === 1 || activeVoyagePage === voyageTotalPages - 1) && (
                <div>
                  <div className="mb-1 flex flex-wrap items-center justify-between gap-1.5 text-[10px] font-bold tracking-[0.12em] text-[#FF9C7A] uppercase sm:text-[11px]">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <Skull className="h-3.5 w-3.5 shrink-0 text-[#FF7B54]" />
                      <span className="truncate">{t.contractsTitle}</span>
                    </div>
                    <span
                      className={`font-mono-num text-[10px] font-extrabold ${
                        activeContracts.length > 0 ? 'text-[#FFE082]' : 'normal-case text-[#D8D0C2]/75'
                      }`}
                    >
                      {activeContracts.length > 0
                        ? `+${contractMods.doubloonBonusPct}% ${t.doubloonsLabel} · +${contractMods.scoreBonusPct}% ${t.score}`
                        : t.contractsHint}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5 min-[440px]:grid-cols-2 lg:grid-cols-3">
                    {BLACK_CONTRACT_IDS.map((id) => {
                      const spec = BLACK_CONTRACT_SPECS[id];
                      const copy = getContractCopy(id);
                      const active = activeContracts.includes(id);
                      return (
                        <button
                          key={id}
                          type="button"
                          data-testid={`contract-toggle-${id}`}
                          aria-pressed={active}
                          onClick={() => onToggleContract(id)}
                          className={`flex min-w-0 w-full cursor-pointer flex-col items-start rounded-xl border p-2 text-left transition-all duration-200 ${
                            active
                              ? 'border-[#FF7B54]/85 bg-gradient-to-b from-[#5E1614]/90 to-[#23090C]/95 text-[#FFF8EA] glow-crimson'
                              : 'border-[#F4C97A]/20 bg-gradient-to-b from-[#111938]/82 to-[#080C1E]/88 text-[#D8D0C2] hover:border-[#FF7B54]/55 hover:text-white'
                          }`}
                        >
                          <div className="mb-0.5 flex w-full min-w-0 items-center justify-between gap-1 text-[11px] font-extrabold">
                            <span className={`truncate ${active ? 'text-[#FFD27D]' : 'text-[#FFF7E6]'}`}>
                              {copy.name}
                            </span>
                            <span className="font-mono-num shrink-0 text-[10px] text-[#FFE082]">
                              +{spec.doubloonBonusPct}%
                            </span>
                          </div>
                          <span className="line-clamp-2 text-[10px] leading-tight text-[#D8D0C2]/80">
                            {copy.desc}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {voyageTotalPages > 1 && (
              <div className="relative z-10 flex shrink-0 items-center justify-end border-t border-[#F4C97A]/15 bg-[#0A1026]/90 px-3 py-2 sm:px-5">
                <ModalPager
                  page={activeVoyagePage}
                  totalPages={voyageTotalPages}
                  prevLabel={et.prevPageBtn}
                  nextLabel={et.nextPageBtn}
                  onPrev={() => setVoyagePage((p) => Math.max(0, p - 1))}
                  onNext={() => setVoyagePage((p) => Math.min(voyageTotalPages - 1, p + 1))}
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
});
