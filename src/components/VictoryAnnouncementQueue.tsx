import React, { useEffect, useState } from 'react';
import { ChevronRight, Compass, FastForward } from 'lucide-react';
import {
  getVictoryUiCopy,
  type VictoryAnnouncementCard,
  type VictoryAnnouncementId,
} from '../game/victoryAnnouncements';
import type { LanguageCode } from '../i18n/translations';

interface VictoryAnnouncementQueueProps {
  cards: readonly VictoryAnnouncementCard[];
  language: LanguageCode;
  onMarkSeen: (id: VictoryAnnouncementId) => void;
  onCardAction: (card: VictoryAnnouncementCard) => void;
  onQueueDismissed?: () => void;
}

const AUTO_ADVANCE_MS = 4000;

export const VictoryAnnouncementQueue: React.FC<VictoryAnnouncementQueueProps> = React.memo(({
  cards,
  language,
  onMarkSeen,
  onCardAction,
  onQueueDismissed,
}) => {
  const [index, setIndex] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  const [pausedHover, setPausedHover] = useState(false);

  const cardSignature = cards.map((c) => c.id).join('|');

  useEffect(() => {
    setIndex(0);
    setDismissed(false);
  }, [cardSignature]);

  const activeCard = !dismissed && index < cards.length ? cards[index] : null;
  const copy = getVictoryUiCopy(language);

  useEffect(() => {
    if (!activeCard || pausedHover) return;
    if (index + 1 >= cards.length) return;
    const timer = window.setTimeout(() => {
      onMarkSeen(activeCard.id);
      setIndex((i) => i + 1);
    }, AUTO_ADVANCE_MS);
    return () => window.clearTimeout(timer);
  }, [activeCard, cards.length, index, onMarkSeen, pausedHover]);

  if (!activeCard) return null;

  const handleNext = () => {
    onMarkSeen(activeCard.id);
    if (index + 1 < cards.length) {
      setIndex((i) => i + 1);
    } else {
      setDismissed(true);
      onQueueDismissed?.();
    }
  };

  const handleSkip = () => {
    for (const c of cards) {
      onMarkSeen(c.id);
    }
    setDismissed(true);
    onQueueDismissed?.();
  };

  const handleCta = () => {
    onMarkSeen(activeCard.id);
    setDismissed(true);
    onCardAction(activeCard);
  };

  return (
    <section
      data-testid="victory-announcement-queue"
      data-announcement-id={activeCard.id}
      aria-live="polite"
      onMouseEnter={() => setPausedHover(true)}
      onMouseLeave={() => setPausedHover(false)}
      className="mb-3.5 rounded-xl border border-[#7BE0FF]/45 bg-gradient-to-br from-[#0F2344]/92 via-[#0B1732]/94 to-[#080F22]/96 p-3 text-left shadow-[0_8px_24px_rgba(3,9,24,0.65)]"
    >
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <Compass className="h-3.5 w-3.5 shrink-0 text-[#FFD27D]" />
          <h3 className="font-display truncate text-xs font-black tracking-[0.04em] text-[#FFF4D6] sm:text-sm">
            {activeCard.title}
          </h3>
        </div>
        {cards.length > 1 && (
          <span className="font-mono-num shrink-0 rounded-md border border-[#7BE0FF]/35 bg-[#09142B] px-1.5 py-0.5 text-[10px] font-bold text-[#9CE6FF]">
            {index + 1}/{cards.length}
          </span>
        )}
      </div>

      <p className="font-prose mb-2.5 text-xs leading-relaxed italic text-[#E7DEC8]/92">
        «{activeCard.body}»
      </p>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          data-testid={`announcement-cta-${activeCard.id}`}
          onClick={handleCta}
          className="btn-premium cursor-pointer rounded-lg border border-[#FFD27D]/80 bg-gradient-to-r from-[#1A4B7C] to-[#26719F] px-3 py-1.5 text-[11px] font-extrabold text-[#FFF9EC] hover:border-[#FFE5A8]"
        >
          {activeCard.ctaLabel}
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            data-testid="announcement-next-btn"
            onClick={handleNext}
            className="btn-premium inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#7BE0FF]/45 bg-[#0D1C3D] px-2.5 py-1.5 text-[11px] font-bold text-[#BEEFFF] hover:border-[#7BE0FF]"
          >
            <span>{copy.nextBtn}</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            data-testid="announcement-skip-btn"
            onClick={handleSkip}
            className="btn-premium inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/15 bg-[#090F22] px-2.5 py-1.5 text-[11px] font-semibold text-[#C8C3B8] hover:border-white/35 hover:text-white"
          >
            <FastForward className="h-3 w-3" />
            <span>{copy.skipBtn}</span>
          </button>
        </div>
      </div>
    </section>
  );
});
