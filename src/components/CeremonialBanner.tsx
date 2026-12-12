import React from 'react';

interface CeremonialBannerProps {
  id: number;
  kicker: string;
  title: string;
  accent?: 'gold' | 'azure' | 'crimson';
}

export const CeremonialBanner: React.FC<CeremonialBannerProps> = React.memo(({
  id,
  kicker,
  title,
  accent = 'gold',
}) => {
  const borderClass =
    accent === 'crimson'
      ? 'border-orange-400/50'
      : accent === 'azure'
        ? 'border-[#7BE0FF]/45'
        : 'border-[#F4C97A]/45';

  const subtitleClass =
    accent === 'crimson'
      ? 'text-orange-200/90'
      : accent === 'azure'
        ? 'text-[#9CE6FF]/90'
        : 'text-[#F5EAD2]/85';

  return (
    <div
      key={id}
      aria-live="polite"
      data-testid="ceremonial-banner"
      className="landscape-banner pointer-events-none absolute inset-x-0 top-[108px] z-30 flex justify-center px-3 sm:top-[116px] xl:top-[182px]"
    >
      <div
        className={`animate-banner-in flex max-w-[260px] flex-col items-center rounded-xl border bg-black/30 px-4 py-1.5 text-center shadow-[0_8px_24px_rgba(0,0,0,0.4)] backdrop-blur-md sm:max-w-[300px] ${borderClass}`}
      >
        <h2
          className="font-display text-xs font-black tracking-[0.14em] text-[#FFF8EA] uppercase drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)] sm:text-sm"
        >
          {title}
        </h2>
        {kicker && (
          <p className={`mt-0.5 text-[10px] leading-tight font-medium sm:text-[11px] ${subtitleClass}`}>
            {kicker}
          </p>
        )}
      </div>
    </div>
  );
});
