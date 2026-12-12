import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface ModalPagerProps {
  page: number;
  totalPages: number;
  prevLabel: string;
  nextLabel: string;
  onPrev: () => void;
  onNext: () => void;
}

export const ModalPager: React.FC<ModalPagerProps> = React.memo(({
  page,
  totalPages,
  prevLabel,
  nextLabel,
  onPrev,
  onNext,
}) => {
  if (totalPages <= 1) return null;

  const isFirst = page <= 0;
  const isLast = page >= totalPages - 1;

  return (
    <div
      data-testid="modal-pager"
      className="flex items-center gap-1.5"
    >
      <button
        type="button"
        data-testid="modal-prev-btn"
        disabled={isFirst}
        onClick={onPrev}
        className={`btn-premium flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-extrabold tracking-wide uppercase sm:px-3 ${
          isFirst
            ? 'cursor-not-allowed border-white/10 bg-[#0A0E22]/55 text-[#8D96AC]/45'
            : 'cursor-pointer border-[#F4C97A]/35 bg-[#10183A]/90 text-[#F5EAD2] hover:border-[#FFB84D] hover:text-white'
        }`}
      >
        <ChevronLeft className="h-3.5 w-3.5" />
        <span>{prevLabel}</span>
      </button>

      <span
        data-testid="modal-page-indicator"
        className="font-mono-num min-w-[3.1rem] text-center text-xs font-extrabold text-[#FFD27D]"
      >
        {page + 1}/{totalPages}
      </span>

      <button
        type="button"
        data-testid="modal-next-btn"
        disabled={isLast}
        onClick={onNext}
        className={`btn-premium flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-extrabold tracking-wide uppercase sm:px-3.5 ${
          isLast
            ? 'cursor-not-allowed border-white/10 bg-[#0A0E22]/55 text-[#8D96AC]/45'
            : 'cursor-pointer border-[#FFD27D]/75 bg-gradient-to-r from-[#B82D24] to-[#E0792C] text-[#FFF8EC] glow-amber'
        }`}
      >
        <span>{nextLabel}</span>
        <ChevronRight className="h-3.5 w-3.5" />
      </button>
    </div>
  );
});
