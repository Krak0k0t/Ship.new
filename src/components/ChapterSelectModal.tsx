import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Coins,
  Crown,
  Infinity as InfinityIcon,
  Lock,
  Map as MapIcon,
  Play,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ACT_IDS,
  ACT_SPECS,
  type ActId,
  type CaptainProfile,
} from '../game/campaign';
import {
  DLC_SEA_IDS,
  DLC_SEA_SPECS,
  type DlcSeaId,
} from '../game/dlcSeas';
import { slicePage } from '../game/modalPagination';
import { useModalViewportFit } from '../game/useModalViewportFit';
import { applySpecularVarsToTarget } from '../game/uiEffects';
import {
  findFirstUncompletedChapterIndex,
  getVictoryUiCopy,
  isDlcSeaUnlocked,
  type ChapterMapItem,
} from '../game/victoryAnnouncements';
import { getExtraT } from '../i18n/extraTranslations';
import { getRetentionTranslations } from '../i18n/retentionTranslations';
import { TRANSLATIONS, getLanguageMeta, type LanguageCode } from '../i18n/translations';
import { BrassCorners } from './BrassCorners';
import { ModalPager } from './ModalPager';

interface ChapterSelectModalProps {
  language: LanguageCode;
  profile: CaptainProfile;
  inMidVoyage: boolean;
  initialFocusTarget?: 'uncompleted' | 'ngPlus';
  onLaunchChapter: (mode: 'campaign' | 'endless', actId?: ActId) => void;
  onLaunchDlcSea?: (seaId: DlcSeaId) => void;
  onToggleNgPlus?: () => void;
  onClose: () => void;
}

export const ChapterSelectModal: React.FC<ChapterSelectModalProps> = React.memo(({
  language,
  profile,
  inMidVoyage,
  initialFocusTarget = 'uncompleted',
  onLaunchChapter,
  onLaunchDlcSea,
  onToggleNgPlus,
  onClose,
}) => {
  const t = TRANSLATIONS[language];
  const et = getExtraT(language);
  const rt = getRetentionTranslations(language);
  const victoryCopy = getVictoryUiCopy(language);
  const rtl = getLanguageMeta(language).rtl;
  const { isCompactWidth, isShortHeight } = useModalViewportFit();

  const ngPlusAvailable = Boolean(profile.ngPlusUnlocked || profile.campaignCleared);

  const chapterItems: ChapterMapItem[] = [
    ...ACT_IDS.map((actId): ChapterMapItem => ({ kind: 'act', actId })),
    ...(ngPlusAvailable ? [{ kind: 'ngPlus' as const }] : []),
    { kind: 'endless' },
    ...DLC_SEA_IDS.map((seaId): ChapterMapItem => ({ kind: 'dlc', seaId })),
  ];

  const pageSize = isCompactWidth || isShortHeight ? 2 : 4;

  const ngIdx = initialFocusTarget === 'ngPlus'
    ? chapterItems.findIndex((it) => it.kind === 'ngPlus')
    : -1;
  const targetFocusIndex = ngIdx >= 0
    ? ngIdx
    : findFirstUncompletedChapterIndex(chapterItems, profile);

  const [page, setPage] = useState(() => Math.floor(targetFocusIndex / pageSize));
  const [pendingTarget, setPendingTarget] = useState<{
    mode: 'campaign' | 'endless' | 'dlc';
    actId?: ActId;
    seaId?: DlcSeaId;
  } | null>(null);

  const focusCardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setPage(Math.floor(targetFocusIndex / pageSize));
  }, [targetFocusIndex, pageSize]);

  useEffect(() => {
    const el = focusCardRef.current;
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    const btn = el.querySelector<HTMLButtonElement>('button:not(:disabled)');
    btn?.focus({ preventScroll: true });
  }, [page]);

  const paged = slicePage(chapterItems, page, pageSize);
  const focusedItem = chapterItems[targetFocusIndex];
  const getItemKey = (item: ChapterMapItem): string =>
    item.kind === 'act'
      ? `act-${item.actId}`
      : item.kind === 'dlc'
        ? `dlc-${item.seaId}`
        : item.kind;
  const focusedKey = focusedItem ? getItemKey(focusedItem) : '';

  const handleChoose = (mode: 'campaign' | 'endless', actId?: ActId) => {
    if (inMidVoyage) {
      setPendingTarget({ mode, actId });
      return;
    }
    onLaunchChapter(mode, actId);
  };

  const handleChooseDlc = (seaId: DlcSeaId) => {
    if (!isDlcSeaUnlocked(seaId, profile.clearedDlcSeas)) return;
    if (inMidVoyage) {
      setPendingTarget({ mode: 'dlc', seaId });
      return;
    }
    onLaunchDlcSea?.(seaId);
  };

  const dlcCopy: Record<DlcSeaId, { name: string; desc: string; boss: string; accent: string }> = {
    dlc1: { name: rt.dlc1Name, desc: rt.dlc1Desc, boss: rt.dlc1Boss, accent: 'border-emerald-400/45 from-[#0E2924]/92 to-[#071112]/95' },
    dlc2: { name: rt.dlc2Name, desc: rt.dlc2Desc, boss: rt.dlc2Boss, accent: 'border-[#7BE0FF]/45 from-[#0D213F]/92 to-[#070E20]/95' },
    dlc3: { name: rt.dlc3Name, desc: rt.dlc3Desc, boss: rt.dlc3Boss, accent: 'border-[#F4E6C8]/45 from-[#2E2921]/92 to-[#13120F]/95' },
  };

  return (
    <div
      dir={rtl ? 'rtl' : 'ltr'}
      role="dialog"
      aria-modal="true"
      aria-labelledby="chapters-modal-title"
      data-testid="chapters-modal"
      className="pointer-events-auto animate-backdrop-in absolute inset-0 z-50 flex items-center justify-center bg-[#040712]/76 p-2.5 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget && !pendingTarget) onClose();
      }}
    >
      <div
        onPointerMove={(e) => {
          if (e.pointerType !== 'touch') {
            applySpecularVarsToTarget(e.currentTarget, e.clientX, e.clientY);
          }
        }}
        className="landscape-modal-card glass-obsidian-strong specular-glass animate-panel-in relative box-border flex max-h-[92dvh] w-full max-w-[min(52rem,calc(100vw-1rem))] min-w-0 flex-col overflow-hidden rounded-2xl p-4 sm:p-5"
      >
        <BrassCorners size={15} />

        {/* Header */}
        <div className="mb-3 flex shrink-0 items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#FFD27D]/55 bg-gradient-to-br from-[#232F5C] to-[#0D132B] text-[#FFD27D] glow-amber sm:h-10 sm:w-10">
              <MapIcon className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="chapters-modal-title"
                className="font-display truncate text-lg font-black tracking-[0.04em] text-[#FFF8EA] sm:text-xl"
              >
                {et.chaptersTitle}
              </h2>
              <p className="truncate text-[11px] text-[#E2D9C8]/85 sm:text-xs">{et.chaptersSub}</p>
            </div>
          </div>

          <button
            type="button"
            aria-label={t.close}
            onClick={onClose}
            className="btn-premium shrink-0 cursor-pointer rounded-xl border border-[#F4C97A]/25 bg-[#0E1532]/90 p-2 text-[#D8D0C2] hover:border-[#FFB84D] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mid-Voyage Switch Confirmation */}
        {pendingTarget ? (
          <div
            data-testid="chapter-switch-confirm"
            className="mb-3 rounded-xl border border-[#FF7B54]/70 bg-gradient-to-r from-[#4B1814]/92 to-[#220B10]/95 p-4 glow-crimson"
          >
            <div className="mb-1.5 flex items-center gap-2 text-sm font-black text-[#FFE0C4]">
              <AlertTriangle className="h-4 w-4 text-[#FF8A5C]" />
              <span>{et.switchConfirmTitle}</span>
            </div>
            <p className="mb-3 text-xs leading-relaxed text-[#E7D8CD]">{et.switchConfirmBody}</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                data-testid="confirm-chapter-switch-btn"
                onClick={() => {
                  const chosen = pendingTarget;
                  setPendingTarget(null);
                  if (chosen.mode === 'dlc' && chosen.seaId) {
                    onLaunchDlcSea?.(chosen.seaId);
                  } else if (chosen.mode !== 'dlc') {
                    onLaunchChapter(chosen.mode, chosen.actId);
                  }
                }}
                className="btn-premium cursor-pointer rounded-lg border border-[#FFD27D]/80 bg-gradient-to-r from-[#B82D24] to-[#E0792C] px-3.5 py-1.5 text-xs font-extrabold text-[#FFF8EC]"
              >
                {et.confirmSwitchBtn}
              </button>
              <button
                type="button"
                onClick={() => setPendingTarget(null)}
                className="btn-premium cursor-pointer rounded-lg border border-white/20 bg-[#0D132B]/90 px-3.5 py-1.5 text-xs font-bold text-[#E2D9C8]"
              >
                {et.cancelBtn}
              </button>
            </div>
          </div>
        ) : (
          /* Acts 1–3 + NG+ Act Card + Endless + DLC I–III */
          <div className="grid min-h-0 flex-1 grid-cols-1 gap-2.5 overflow-y-auto modal-scroll-obsidian sm:grid-cols-2 sm:gap-3">
            {paged.items.map((item) => {
              const itemKey = getItemKey(item);
              const isFocusTarget = itemKey === focusedKey;

              if (item.kind === 'ngPlus') {
                const showReshapedBadge = !profile.ngPlusEnteredOnce;
                return (
                  <div
                    key="ngPlus"
                    ref={isFocusTarget ? focusCardRef : undefined}
                    data-testid="chapter-modal-ngplus"
                    className={`relative flex flex-col justify-between rounded-xl border p-3.5 sm:p-4 ${
                      profile.ngPlusActive
                        ? 'border-[#FF7B54]/85 bg-gradient-to-br from-[#521818]/92 to-[#1D0B12]/95 glow-crimson'
                        : 'border-[#FFD27D]/45 bg-gradient-to-br from-[#2C1826]/92 to-[#0D1124]/95'
                    }`}
                  >
                    <div>
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1 text-[11px] font-extrabold tracking-[0.14em] text-[#FFD27D] uppercase">
                          <Crown className="h-3.5 w-3.5" />
                          <span>NG+</span>
                        </span>
                        {showReshapedBadge ? (
                          <span
                            data-testid="ngplus-reshaped-badge"
                            className="animate-dlc-pulse inline-flex items-center gap-1 rounded-md border border-[#FFD27D]/70 bg-[#5C1E1B]/85 px-2 py-0.5 text-[10px] font-extrabold text-[#FFE69A] uppercase"
                          >
                            {victoryCopy.ngPlusMapBadge}
                          </span>
                        ) : profile.ngPlusActive ? (
                          <span className="inline-flex items-center gap-1 rounded-md border border-[#FF7B54]/70 bg-[#5C1E1B]/85 px-2 py-0.5 text-[10px] font-extrabold text-[#FFD27D] uppercase">
                            {rt.ngPlusActiveBadge}
                          </span>
                        ) : null}
                      </div>
                      <h3 className="font-display mb-1 text-sm font-black text-[#FFF8EA] sm:text-base">
                        {rt.ngPlusTitle}
                      </h3>
                      <p className="font-prose mb-2.5 line-clamp-2 text-xs leading-relaxed text-[#D8D0C2]/88">
                        {rt.ngPlusDesc}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-num text-xs font-bold text-[#7BE0FF]">
                        +250★
                      </span>
                      {onToggleNgPlus && (
                        <button
                          type="button"
                          data-testid="chapters-ngplus-toggle"
                          aria-pressed={profile.ngPlusActive}
                          onClick={onToggleNgPlus}
                          className={`btn-premium flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-extrabold ${
                            profile.ngPlusActive
                              ? 'border-[#FFD27D] bg-gradient-to-r from-[#B82D24] to-[#E0792C] text-[#FFF8EC]'
                              : 'border-[#F4C97A]/55 bg-[#191E3A] text-[#FFD27D] hover:border-[#FFD27D]'
                          }`}
                        >
                          <Crown className="h-3.5 w-3.5" />
                          <span>{profile.ngPlusActive ? rt.ngPlusActiveBadge : rt.ngPlusEnable}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              }

              if (item.kind === 'endless') {
                return (
                  <div
                    key="endless"
                    ref={isFocusTarget ? focusCardRef : undefined}
                    data-testid="chapter-modal-endless"
                    className="flex flex-col justify-between rounded-xl border border-[#7BE0FF]/40 bg-gradient-to-br from-[#0F2448]/92 to-[#070E22]/95 p-3.5 sm:p-4"
                  >
                    <div>
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1 text-[11px] font-extrabold tracking-[0.14em] text-[#8CE2FF] uppercase">
                          <InfinityIcon className="h-3.5 w-3.5" />
                          {t.endlessBadge}
                        </span>
                        {profile.endlessBestWave > 0 && (
                          <span className="font-mono-num rounded-md border border-[#FFD27D]/35 bg-[#090F24] px-2 py-0.5 text-[10px] font-extrabold text-[#FFD27D]">
                            {t.bestWaveLabel}: {profile.endlessBestWave}
                          </span>
                        )}
                      </div>
                      <h3 className="font-display mb-1 text-sm font-black text-[#FFF8EA] sm:text-base">
                        {t.endlessName}
                      </h3>
                      <p className="font-prose mb-2.5 line-clamp-2 text-xs leading-relaxed text-[#D8D0C2]/85">
                        {t.endlessDesc}
                      </p>
                    </div>

                    <div className="flex items-center justify-end">
                      <button
                        type="button"
                        data-testid="chapter-play-endless"
                        onClick={() => handleChoose('endless')}
                        className="btn-premium flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#7BE0FF]/70 bg-gradient-to-r from-[#1A4B7C] to-[#2778A8] px-3.5 py-1.5 text-xs font-extrabold text-[#FFF8EA] glow-azure"
                      >
                        <Play className="h-3.5 w-3.5" />
                        <span>{et.playChapterBtn}</span>
                      </button>
                    </div>
                  </div>
                );
              }

              if (item.kind === 'dlc') {
                const seaSpec = DLC_SEA_SPECS[item.seaId];
                const copy = dlcCopy[item.seaId];
                const cleared = profile.clearedDlcSeas.includes(item.seaId);
                const unlocked = isDlcSeaUnlocked(item.seaId, profile.clearedDlcSeas);
                const showPulse = unlocked && !cleared;
                return (
                  <div
                    key={item.seaId}
                    ref={isFocusTarget ? focusCardRef : undefined}
                    data-testid={`chapter-modal-${item.seaId}`}
                    data-completed={cleared ? '1' : '0'}
                    className={`relative flex flex-col justify-between rounded-xl border bg-gradient-to-br p-3.5 transition-opacity sm:p-4 ${copy.accent} ${
                      cleared ? 'opacity-55' : !unlocked ? 'opacity-65' : ''
                    }`}
                  >
                    <div>
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1 text-[11px] font-extrabold tracking-[0.14em] text-[#FFE082] uppercase">
                          <Sparkles className="h-3.5 w-3.5" />
                          {rt[`tool_${seaSpec.grantedTool}` as keyof typeof rt]}
                        </span>
                        {cleared ? (
                          <span className="inline-flex items-center gap-1 rounded-md border border-emerald-400/45 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-extrabold text-emerald-300 uppercase">
                            <CheckCircle2 className="h-3 w-3" />
                            {et.statusCleared}
                          </span>
                        ) : !unlocked ? (
                          <span
                            data-testid={`dlc-locked-${item.seaId}`}
                            className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-[#0A0E1E] px-2 py-0.5 text-[10px] font-extrabold text-[#9AA5BE] uppercase"
                          >
                            <Lock className="h-3 w-3" />
                            {et.statusLocked}
                          </span>
                        ) : showPulse ? (
                          <span
                            data-testid={`dlc-pulse-badge-${item.seaId}`}
                            className="animate-dlc-pulse inline-flex items-center gap-1 rounded-md border border-[#7BE0FF]/80 bg-[#12335C]/90 px-2 py-0.5 text-[10px] font-extrabold text-[#CFF4FF] uppercase"
                          >
                            {victoryCopy.unchartedBadge}
                          </span>
                        ) : null}
                      </div>
                      <h3 className="font-display mb-1 text-sm font-black text-[#FFF8EA] sm:text-base">
                        {copy.name}
                      </h3>
                      <p className="font-prose mb-2 line-clamp-2 text-xs leading-relaxed text-[#D8D0C2]/88">
                        {unlocked ? copy.desc : victoryCopy.dlc3LockCaption}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-[#FFE082]">
                        <span className="font-mono-num">+{seaSpec.rewardDoubloons}g</span>
                        <span className="font-mono-num text-[#7BE0FF]">+{seaSpec.rewardGlory}★</span>
                      </div>

                      <button
                        type="button"
                        data-testid={`chapter-play-${item.seaId}`}
                        disabled={!unlocked}
                        onClick={() => handleChooseDlc(item.seaId)}
                        className={`btn-premium flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-extrabold ${
                          unlocked
                            ? 'cursor-pointer border-[#FFD27D]/75 bg-gradient-to-r from-[#1A544A] to-[#237B67] text-[#FFF8EC]'
                            : 'cursor-not-allowed border-white/10 bg-[#0D132B]/70 text-[#8F98B0] opacity-55'
                        }`}
                      >
                        {unlocked ? <Play className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                        <span>{unlocked ? et.playChapterBtn : et.statusLocked}</span>
                      </button>
                    </div>
                  </div>
                );
              }

              const actId = item.actId;
              const spec = ACT_SPECS[actId];
              const cleared =
                actId < profile.unlockedAct || (actId === 3 && profile.campaignCleared);
              const available = actId <= profile.unlockedAct;

              return (
                <div
                  key={actId}
                  ref={isFocusTarget ? focusCardRef : undefined}
                  data-testid={`chapter-modal-act-${actId}`}
                  data-completed={cleared ? '1' : '0'}
                  className={`flex flex-col justify-between rounded-xl border p-3.5 transition-opacity sm:p-4 ${
                    cleared
                      ? 'border-[#F4C97A]/22 bg-gradient-to-br from-[#121C40]/85 to-[#080D20]/90 opacity-55'
                      : available
                        ? 'border-[#F4C97A]/35 bg-gradient-to-br from-[#121C40]/92 to-[#080D20]/95'
                        : 'border-white/10 bg-[#070B18]/85 opacity-65'
                  }`}
                >
                  <div>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold tracking-[0.14em] text-[#FFD27D] uppercase">
                        {t.actLabel} {actId}
                      </span>
                      {cleared ? (
                        <span className="inline-flex items-center gap-1 rounded-md border border-emerald-400/45 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-extrabold text-emerald-300 uppercase">
                          <CheckCircle2 className="h-3 w-3" />
                          {et.statusCleared}
                        </span>
                      ) : available ? (
                        <span className="inline-flex items-center gap-1 rounded-md border border-[#7BE0FF]/45 bg-[#12305A]/60 px-2 py-0.5 text-[10px] font-extrabold text-[#9CE6FF] uppercase">
                          {et.statusAvailable}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-[#0A0E1E] px-2 py-0.5 text-[10px] font-extrabold text-[#9AA5BE] uppercase">
                          <Lock className="h-3 w-3" />
                          {et.statusLocked}
                        </span>
                      )}
                    </div>

                    <h3 className="font-display mb-1 text-sm font-black text-[#FFF8EA] sm:text-base">
                      {available ? t[spec.nameKey] : `${t.actLabel} ${actId} · ${et.statusLocked}`}
                    </h3>
                    <p className="font-prose mb-2.5 line-clamp-2 text-xs leading-relaxed text-[#D8D0C2]/85">
                      {available ? t[spec.descKey] : et.lockedTeaser}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#FFE082]">
                      <Coins className="h-3.5 w-3.5 text-[#FFB84D]" />
                      <span>{et.rewardLabel}:</span>
                      <span className="font-mono-num">{spec.rewardDoubloons}</span>
                    </div>

                    <button
                      type="button"
                      data-testid={`chapter-play-${actId}`}
                      disabled={!available}
                      onClick={() => handleChoose('campaign', actId)}
                      className={`btn-premium flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-extrabold ${
                        available
                          ? 'cursor-pointer border-[#FFD27D]/75 bg-gradient-to-r from-[#B82D24] to-[#E0792C] text-[#FFF8EC] glow-amber'
                          : 'border-white/10 bg-[#0D132B]/70 text-[#8F98B0] opacity-50'
                      }`}
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>{et.playChapterBtn}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-3.5 flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#F4C97A]/15 pt-3">
          {!pendingTarget && (
            <ModalPager
              page={paged.page}
              totalPages={paged.totalPages}
              prevLabel={et.prevPageBtn}
              nextLabel={et.nextPageBtn}
              onPrev={() => setPage((p) => Math.max(0, p - 1))}
              onNext={() => setPage((p) => Math.min(paged.totalPages - 1, p + 1))}
            />
          )}

          <button
            type="button"
            data-testid="chapters-close-btn"
            onClick={onClose}
            className="btn-premium ml-auto cursor-pointer rounded-xl border border-[#F4C97A]/35 bg-gradient-to-b from-[#131C3E] to-[#090E22] px-5 py-2 text-xs font-extrabold tracking-[0.08em] text-[#F4C97A] uppercase hover:border-[#FFB84D] hover:text-white"
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
});


