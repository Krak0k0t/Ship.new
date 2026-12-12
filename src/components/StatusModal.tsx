import React, { useState } from 'react';
import { Anchor, Coins, Flag, Home, Map as MapIcon, Play, Skull, Sliders, Sparkles, Trophy } from 'lucide-react';
import type { ActId, PlayModeId } from '../game/campaign';
import type { GeneratedContract } from '../game/retentionSystems';
import type { DlcSeaId, SeaCampaignId } from '../game/dlcSeas';
import {
  getVictoryUiCopy,
  type VictoryAnnouncementCard,
  type VictoryAnnouncementId,
} from '../game/victoryAnnouncements';
import { useModalViewportFit } from '../game/useModalViewportFit';
import { applySpecularVarsToTarget } from '../game/uiEffects';
import { getExtraT } from '../i18n/extraTranslations';
import { getRetentionTranslations } from '../i18n/retentionTranslations';
import { TRANSLATIONS, getLanguageMeta, type LanguageCode } from '../i18n/translations';
import type { SceneMode } from '../scene/NavalGymScene';
import { AstrolabeCrest } from './AstrolabeCrest';
import { BrassCorners } from './BrassCorners';
import { ModalPager } from './ModalPager';
import { RollingNumber } from './RollingNumber';
import { VictoryAnnouncementQueue } from './VictoryAnnouncementQueue';

interface StatusModalProps {
  mode: Exclude<SceneMode, 'title' | 'playing'>;
  language: LanguageCode;
  act: ActId;
  playMode: PlayModeId;
  wave: number;
  score: number;
  bestScore?: number;
  isNewRecord?: boolean;
  doubloonsEarned: number;
  gloryEarned?: number;
  milesSailed: number;
  sunkCount: number;
  shotsFired: number;
  shotsHit: number;
  bestComboInRun: number;
  morale: number;
  activeSeaId?: SeaCampaignId;
  ngPlusActive?: boolean;
  ngPlusPendingVexmoreChoice?: boolean;
  generatedContract?: GeneratedContract | null;
  announcementCards?: readonly VictoryAnnouncementCard[];
  onMarkAnnouncementSeen?: (id: VictoryAnnouncementId) => void;
  onAnnouncementAction?: (card: VictoryAnnouncementCard) => void;
  onLaunchDlcSea?: (seaId: DlcSeaId) => void;
  onLaunchEndless?: () => void;
  onChooseVexmoreFate?: (choice: 'spare' | 'vanquish') => void;
  onRetreatContract?: () => void;
  onResumeOrReplay: () => void;
  onNextAct: () => void;
  onOpenHarbor: () => void;
  onOpenChapters: () => void;
  onOpenControls: () => void;
  onReturnMenu: () => void;
}

export const StatusModal: React.FC<StatusModalProps> = React.memo(({
  mode,
  language,
  act,
  playMode,
  wave,
  score,
  bestScore = 0,
  isNewRecord = false,
  doubloonsEarned,
  gloryEarned = 0,
  milesSailed,
  sunkCount,
  shotsFired,
  shotsHit,
  bestComboInRun,
  morale,
  activeSeaId = 'base1',
  ngPlusActive = false,
  ngPlusPendingVexmoreChoice = false,
  generatedContract = null,
  announcementCards = [],
  onMarkAnnouncementSeen,
  onAnnouncementAction,
  onLaunchDlcSea,
  onLaunchEndless,
  onChooseVexmoreFate,
  onRetreatContract,
  onResumeOrReplay,
  onNextAct,
  onOpenHarbor,
  onOpenChapters,
  onOpenControls,
  onReturnMenu,
}) => {
  const t = TRANSLATIONS[language];
  const et = getExtraT(language);
  const rt = getRetentionTranslations(language);
  const victoryCopy = getVictoryUiCopy(language);
  const rtl = getLanguageMeta(language).rtl;
  const { isShortHeight } = useModalViewportFit();
  const [page, setPage] = useState(0);

  const isVictory = mode === 'victory';
  const isDefeat = mode === 'defeat';
  const isPaused = mode === 'paused';
  const isEndlessDefeat = isDefeat && playMode === 'endless';
  const isDlcRun = activeSeaId.startsWith('dlc');
  const isFinalActVictory = isVictory && (act === 3 || activeSeaId === 'dlc3');
  const canAdvanceAct = isVictory && playMode === 'campaign' && !isDlcRun && !generatedContract && act < 3;
  const nextDlcSeaTarget: DlcSeaId | null =
    isVictory && playMode === 'campaign' && !generatedContract && onLaunchDlcSea
      ? !isDlcRun && act === 3
        ? 'dlc1'
        : activeSeaId === 'dlc1'
          ? 'dlc2'
          : activeSeaId === 'dlc2'
            ? 'dlc3'
            : null
      : null;

  const accuracyPct = shotsFired > 0 ? Math.min(100, Math.round((shotsHit / shotsFired) * 100)) : 0;
  const displayedBestScore = Math.max(bestScore, score);

  const heading = isFinalActVictory
    ? t.campaignVictoryTitle
    : isVictory
      ? t.victoryTitle
      : isEndlessDefeat
        ? t.endlessDefeatTitle
        : isDefeat
          ? t.defeatTitle
          : t.pausedTitle;

  const body = isFinalActVictory
    ? t.campaignVictoryBody
    : isVictory
      ? t.victoryBody
      : isEndlessDefeat
        ? t.endlessDefeatBody
        : isDefeat
          ? t.defeatBody
          : t.pausedBody;

  const nextDlcSeaName = nextDlcSeaTarget
    ? (rt[`${nextDlcSeaTarget}Name` as keyof typeof rt] as string)
    : '';

  const primaryLabel = canAdvanceAct
    ? t.nextActBtn
    : nextDlcSeaTarget
      ? `${victoryCopy.proceedToSeaPrefix} ${nextDlcSeaName}`
      : isVictory || isDefeat
        ? t.playAgain
        : t.resume;

  const handlePrimary = canAdvanceAct
    ? onNextAct
    : nextDlcSeaTarget && onLaunchDlcSea
      ? () => onLaunchDlcSea(nextDlcSeaTarget)
      : onResumeOrReplay;
  const splitStatsPage = isShortHeight && (isVictory || isDefeat);
  const totalPages = splitStatsPage ? 2 : 1;
  const clampedPage = Math.min(totalPages - 1, page);

  return (
    <div
      dir={rtl ? 'rtl' : 'ltr'}
      role="dialog"
      aria-modal="true"
      aria-labelledby="status-modal-title"
      data-testid="status-modal"
      className="pointer-events-auto animate-backdrop-in absolute inset-0 z-40 flex items-center justify-center overflow-hidden bg-[#040712]/80 p-3 sm:p-5"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <AstrolabeCrest
          className="h-[460px] w-[460px] opacity-[0.06]"
          color={isVictory ? '#FFD27D' : isDefeat ? '#FF7B6B' : '#8CE2FF'}
        />
        <AstrolabeCrest
          reverse
          className="absolute h-[320px] w-[320px] opacity-[0.05]"
          color="#F4C97A"
        />
      </div>
      <div
        onPointerMove={(e) => {
          if (e.pointerType !== 'touch') {
            applySpecularVarsToTarget(e.currentTarget, e.clientX, e.clientY);
          }
        }}
        className="landscape-modal-card glass-obsidian-strong specular-glass animate-panel-in relative flex max-h-[92dvh] w-full max-w-lg flex-col overflow-y-auto modal-scroll-obsidian rounded-2xl p-4 text-center sm:p-6"
      >
        <BrassCorners size={14} />

        {(!splitStatsPage || clampedPage === 0) && (
          <>
            <div
              className={`mx-auto mb-2.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border sm:mb-3 sm:h-12 sm:w-12 ${
                isVictory
                  ? 'border-[#FFD27D]/70 bg-gradient-to-br from-[#2B325E] to-[#121936] text-[#FFD27D] glow-amber'
                  : isDefeat
                    ? 'border-rose-400/60 bg-gradient-to-br from-[#4D1724] to-[#1A0B14] text-rose-300 glow-crimson'
                    : 'border-[#F4C97A]/50 bg-gradient-to-br from-[#19244D] to-[#0B1024] text-[#FFB84D] glow-amber'
              }`}
            >
              {isVictory ? (
                <Trophy className="h-5 w-5 sm:h-6 sm:w-6" />
              ) : isDefeat ? (
                <Skull className="h-5 w-5 sm:h-6 sm:w-6" />
              ) : (
                <Anchor className="h-5 w-5 sm:h-6 sm:w-6" />
              )}
            </div>

            <div className="mb-1 flex flex-wrap items-center justify-center gap-1.5">
              {ngPlusActive && (
                <span className="rounded-md border border-[#FF7B54]/60 bg-[#4A1718]/85 px-2 py-0.5 text-[10px] font-extrabold text-[#FFD27D] uppercase">
                  {rt.ngPlusActiveBadge}
                </span>
              )}
              {isDlcRun && (
                <span className="rounded-md border border-emerald-400/50 bg-emerald-950/60 px-2 py-0.5 text-[10px] font-extrabold text-emerald-200 uppercase">
                  {rt[`${activeSeaId}Name` as keyof typeof rt]}
                </span>
              )}
            </div>

            <h2
              id="status-modal-title"
              className="font-display mb-1.5 text-xl font-black tracking-[0.04em] text-[#FFF8EA] sm:text-2xl"
            >
              {heading}
            </h2>
            <p className="font-prose mb-3 text-xs leading-relaxed text-[#E2D9C8]/90 sm:text-sm">
              {body}
            </p>

            {/* NG+ Act 3 Vexmore Fate Choice */}
            {isVictory && ngPlusPendingVexmoreChoice && onChooseVexmoreFate && (
              <div
                data-testid="ngplus-vexmore-choice-card"
                className="mb-3 rounded-xl border border-[#7BE0FF]/65 bg-gradient-to-b from-[#0E243C]/92 to-[#08101E]/95 p-3"
              >
                <p className="mb-2 text-xs font-extrabold tracking-wide text-[#9CE6FF]">
                  {rt.ngPlusTitle}
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    data-testid="spare-vexmore-btn"
                    onClick={() => onChooseVexmoreFate('spare')}
                    className="btn-premium flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#7BE0FF]/80 bg-gradient-to-r from-[#134663] to-[#1D6A7A] px-3 py-2 text-xs font-extrabold text-[#E8FCFF]"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>{rt.spareVexmoreBtn}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="vanquish-vexmore-btn"
                    onClick={() => onChooseVexmoreFate('vanquish')}
                    className="btn-premium flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#FF7B54]/80 bg-gradient-to-r from-[#7C1D1B] to-[#B84724] px-3 py-2 text-xs font-extrabold text-[#FFF3E8]"
                  >
                    <Skull className="h-3.5 w-3.5" />
                    <span>{rt.vanquishVexmoreBtn}</span>
                  </button>
                </div>
              </div>
            )}

            <div className="mb-2 flex flex-wrap items-center justify-center gap-2">
              {isEndlessDefeat && (
                <div className="inline-flex items-center gap-2 rounded-xl border border-[#7BE0FF]/40 bg-[#0D1C3D]/90 px-3.5 py-1.5 text-xs font-bold text-[#9CE6FF]">
                  <span className="tracking-wider uppercase">{t.waveLabel}</span>
                  <span className="font-mono-num text-sm font-extrabold text-[#FFF7E6]">{wave}</span>
                </div>
              )}

              <div className="inline-flex items-center gap-2 rounded-xl border border-[#F4C97A]/30 bg-gradient-to-r from-[#0B1026]/90 to-[#141D42]/80 px-3.5 py-1.5 text-xs font-bold text-[#F4C97A]">
                <span className="tracking-wider uppercase">{t.score}</span>
                <span aria-hidden="true" className="text-[#F4C97A]/40">
                  ·
                </span>
                <RollingNumber value={score} className="font-mono-num text-sm font-extrabold text-[#FFF7E6]" />
              </div>

              {isVictory && (
                <div
                  data-testid="victory-best-score"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#7BE0FF]/35 bg-[#0C1834]/90 px-3 py-1.5 text-xs font-bold text-[#9CE6FF]"
                >
                  <span>{victoryCopy.recordPrefix}:</span>
                  <span className="font-mono-num font-extrabold text-[#FFF7E6]">{displayedBestScore}</span>
                  {isNewRecord && (
                    <span
                      data-testid="new-record-badge"
                      className="ml-1 rounded-md border border-[#FFD27D]/80 bg-[#8F281E]/90 px-1.5 py-0.5 text-[10px] font-extrabold text-[#FFE69A] uppercase"
                    >
                      {victoryCopy.newRecordBadge}
                    </span>
                  )}
                </div>
              )}

              {(isVictory || isEndlessDefeat) && doubloonsEarned > 0 && (
                <div className="inline-flex items-center gap-2 rounded-xl border border-[#FFD27D]/45 bg-[#121B3E]/90 px-3.5 py-1.5 text-xs font-bold text-[#FFE082]">
                  <Coins className="h-4 w-4 text-[#FFB84D]" />
                  <span className="font-mono-num text-sm font-extrabold text-[#FFF8EA]">
                    +<RollingNumber value={doubloonsEarned} />
                  </span>
                </div>
              )}

              {gloryEarned > 0 && (
                <div
                  data-testid="status-glory-earned"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#7BE0FF]/55 bg-[#0F2442]/90 px-3 py-1.5 text-xs font-bold text-[#9CE6FF]"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#7BE0FF]" />
                  <span className="font-mono-num text-sm font-extrabold text-[#FFF8EA]">
                    +{gloryEarned}
                  </span>
                </div>
              )}
            </div>

            {isVictory && (
              <div className="mb-3 flex justify-center">
                {onLaunchEndless ? (
                  <button
                    type="button"
                    data-testid="victory-maelstrom-ledger-link"
                    onClick={onLaunchEndless}
                    className="cursor-pointer text-[11px] font-semibold italic text-[#9CE6FF]/85 underline decoration-[#7BE0FF]/40 underline-offset-4 transition-colors hover:text-[#FFF8EA] hover:decoration-[#FFD27D]"
                  >
                    {victoryCopy.recordHint}
                  </button>
                ) : (
                  <p className="text-[11px] italic text-[#9CE6FF]/80">{victoryCopy.recordHint}</p>
                )}
              </div>
            )}
          </>
        )}

        {/* Post-Voyage Telemetry Grid on Victory / Defeat */}
        {(isVictory || isDefeat) && (!splitStatsPage || clampedPage === 1) && (
          <div
            data-testid="post-voyage-stats"
            className="mb-3.5 rounded-xl border border-[#F4C97A]/22 bg-[#080D21]/85 p-2.5 text-left sm:p-3"
          >
            <p className="mb-1.5 text-center text-[10px] font-extrabold tracking-[0.14em] text-[#F4C97A] uppercase">
              {et.statsHeader}
            </p>
            <div className="grid grid-cols-3 gap-1.5 text-center sm:grid-cols-5 sm:gap-2">
              <div className="rounded-lg bg-[#0E1634]/85 px-2 py-1.5">
                <p className="text-[9px] font-bold text-[#B8C4DC] uppercase">{et.statMiles}</p>
                <p className="font-mono-num text-xs font-black text-[#8CE2FF]">
                  {milesSailed.toFixed(1)}
                </p>
              </div>
              <div className="rounded-lg bg-[#0E1634]/85 px-2 py-1.5">
                <p className="text-[9px] font-bold text-[#B8C4DC] uppercase">{et.statSunk}</p>
                <p className="font-mono-num text-xs font-black text-[#FFF7E6]">{sunkCount}</p>
              </div>
              <div className="rounded-lg bg-[#0E1634]/85 px-2 py-1.5">
                <p className="text-[9px] font-bold text-[#B8C4DC] uppercase">{et.statAccuracy}</p>
                <p className="font-mono-num text-xs font-black text-amber-300">{accuracyPct}%</p>
              </div>
              <div className="rounded-lg bg-[#0E1634]/85 px-2 py-1.5">
                <p className="text-[9px] font-bold text-[#B8C4DC] uppercase">{et.statCombo}</p>
                <p className="font-mono-num text-xs font-black text-[#FFE082]">×{bestComboInRun}</p>
              </div>
              <div className="col-span-3 rounded-lg bg-[#0E1634]/85 px-2 py-1.5 sm:col-span-1">
                <p className="text-[9px] font-bold text-[#B8C4DC] uppercase">{et.statMorale}</p>
                <p className="font-mono-num text-xs font-black text-emerald-300">{Math.round(morale)}%</p>
              </div>
            </div>
          </div>
        )}

        {/* Shared Post-Victory Teaser Announcement Chain */}
        {isVictory &&
          announcementCards.length > 0 &&
          onMarkAnnouncementSeen &&
          onAnnouncementAction && (
            <VictoryAnnouncementQueue
              cards={announcementCards}
              language={language}
              onMarkSeen={onMarkAnnouncementSeen}
              onCardAction={onAnnouncementAction}
            />
          )}

        {/* Act 3 -> DLC I persistent invitation when announcement card isn't showing */}
        {isVictory &&
          nextDlcSeaTarget === 'dlc1' &&
          !announcementCards.some((c) => c.id === 'dlc1Teaser') && (
            <div
              data-testid="victory-next-sea-offer"
              className="mb-3 rounded-xl border border-emerald-400/50 bg-gradient-to-r from-[#0C2622]/90 via-[#0E1E38]/92 to-[#091224]/95 px-3.5 py-2.5 text-left"
            >
              <p className="text-[11px] font-extrabold tracking-[0.06em] text-emerald-200 uppercase">
                {rt.dlc1Name}
              </p>
              <p className="font-prose mt-0.5 text-xs leading-relaxed text-[#E7DEC8]/92">
                {victoryCopy.act3NextOfferHint}
              </p>
            </div>
          )}

        <div className="flex shrink-0 flex-col gap-2">
          <button
            type="button"
            data-start="true"
            data-testid={nextDlcSeaTarget ? `status-proceed-${nextDlcSeaTarget}-btn` : undefined}
            onClick={handlePrimary}
            className={`btn-premium sheen-gold flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-extrabold tracking-[0.12em] text-[#FFF8EC] uppercase ${
              nextDlcSeaTarget
                ? 'border-[#FFD27D]/85 bg-gradient-to-r from-[#1A5A4A] via-[#247D64] to-[#D4822A] glow-amber'
                : 'glow-crimson border-[#FFD27D]/80 bg-gradient-to-r from-[#B82D24] via-[#DA422B] to-[#E0792C]'
            }`}
          >
            <Play className="h-4 w-4 shrink-0" />
            <span className="truncate">{primaryLabel}</span>
          </button>

          {isVictory && (nextDlcSeaTarget || !canAdvanceAct) && (
            <div className="grid grid-cols-2 gap-2">
              {nextDlcSeaTarget ? (
                <button
                  type="button"
                  data-testid="status-replay-btn"
                  onClick={onResumeOrReplay}
                  className="btn-premium flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#F4C97A]/40 bg-gradient-to-b from-[#17234E]/95 to-[#0D132C]/95 px-3 py-2 text-xs font-bold tracking-[0.06em] text-[#FFD27D] uppercase hover:border-[#FFB84D]"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span className="truncate">{t.playAgain}</span>
                </button>
              ) : (
                <div className="hidden" />
              )}
              <button
                type="button"
                data-testid="status-chapters-btn"
                onClick={onOpenChapters}
                className={`btn-premium flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#7BE0FF]/40 bg-gradient-to-b from-[#12264D]/95 to-[#0A132A]/95 px-3 py-2 text-xs font-bold tracking-[0.06em] text-[#9CE6FF] uppercase hover:border-[#7BE0FF] ${
                  nextDlcSeaTarget ? '' : 'col-span-2'
                }`}
              >
                <MapIcon className="h-4 w-4" />
                <span className="truncate">{et.chaptersBtn}</span>
              </button>
            </div>
          )}

          {isPaused && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="pause-chapters-btn"
                onClick={onOpenChapters}
                className="btn-premium flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#7BE0FF]/40 bg-gradient-to-b from-[#12264D]/95 to-[#0A132A]/95 px-3 py-2 text-xs font-bold tracking-[0.06em] text-[#9CE6FF] uppercase hover:border-[#7BE0FF]"
              >
                <MapIcon className="h-4 w-4" />
                <span className="truncate">{et.chaptersBtn}</span>
              </button>
              <button
                type="button"
                data-testid="pause-controls-btn"
                onClick={onOpenControls}
                className="btn-premium flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#F4C97A]/40 bg-gradient-to-b from-[#17234E]/95 to-[#0D132C]/95 px-3 py-2 text-xs font-bold tracking-[0.06em] text-[#FFD27D] uppercase hover:border-[#FFB84D]"
              >
                <Sliders className="h-4 w-4" />
                <span className="truncate">{et.controlsBtn}</span>
              </button>
            </div>
          )}

          {isPaused && generatedContract && onRetreatContract && (
            <button
              type="button"
              data-testid="pause-retreat-contract-btn"
              onClick={onRetreatContract}
              className="btn-premium flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#7BE0FF]/55 bg-gradient-to-r from-[#112A46] to-[#0B192E] px-4 py-2 text-xs font-bold text-[#9CE6FF] hover:border-[#7BE0FF]"
            >
              <Flag className="h-4 w-4" />
              <span>{rt.retreatContractBtn}</span>
            </button>
          )}

          <div className={isVictory || isDefeat ? 'grid grid-cols-2 gap-2' : 'flex flex-col gap-2 sm:flex-row'}>
            {(isVictory || isDefeat) && (
              <button
                type="button"
                onClick={onOpenHarbor}
                className="btn-premium flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#F4C97A]/45 bg-gradient-to-b from-[#17234E]/95 to-[#0D132C]/95 px-3 py-2 text-xs font-bold tracking-[0.06em] text-[#FFD27D] uppercase hover:border-[#FFB84D]"
              >
                <Anchor className="h-4 w-4 shrink-0" />
                <span className="truncate">{rt.freeCoveDockBtn}</span>
              </button>
            )}

            <button
              type="button"
              data-testid="status-return-menu-btn"
              onClick={onReturnMenu}
              className="btn-premium flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#F4C97A]/35 bg-gradient-to-b from-[#131C3E]/95 to-[#0A0F24]/95 px-3 py-2 text-xs font-bold tracking-[0.06em] text-[#F5EAD2] uppercase hover:border-[#FFB84D]"
            >
              <Home className="h-4 w-4 shrink-0" />
              <span className="truncate">{t.backToMenu}</span>
            </button>
          </div>
        </div>

        {splitStatsPage && (
          <div className="mt-3 flex shrink-0 justify-center border-t border-[#F4C97A]/15 pt-2.5">
            <ModalPager
              page={clampedPage}
              totalPages={totalPages}
              prevLabel={et.prevPageBtn}
              nextLabel={et.nextPageBtn}
              onPrev={() => setPage((p) => Math.max(0, p - 1))}
              onNext={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            />
          </div>
        )}
      </div>
    </div>
  );
});


