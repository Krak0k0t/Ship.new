import React from 'react';
import { Anchor } from 'lucide-react';
import { getExtraT } from '../i18n/extraTranslations';
import type { LanguageCode } from '../i18n/translations';
import type { LoadingProgressState } from '../scene/assetLoader';

export interface LoadingProgressOverlayProps {
  language: LanguageCode;
  state: LoadingProgressState;
}

export const LoadingProgressOverlay: React.FC<LoadingProgressOverlayProps> = React.memo(({
  language,
  state,
}) => {
  const [visible, setVisible] = React.useState(false);

  React.useEffect(() => {
    if (state.ready) {
      setVisible(false);
      return;
    }
    const timer = window.setTimeout(() => setVisible(true), 220);
    return () => window.clearTimeout(timer);
  }, [state.ready]);

  const et = getExtraT(language);
  const pct = Math.round(Math.max(0, Math.min(1, state.progress)) * 100);
  const stageText = et[state.stageKey];

  if (state.ready || !visible) {
    return null;
  }

  return (
    <div
      data-testid="loading-progress-overlay"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      aria-label={stageText}
      className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-[#060914]/94 px-6 transition-opacity duration-300"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#F4C97A]/45 bg-[#0A1024]/96 p-5 shadow-[0_18px_48px_rgba(2,5,16,0.85)]">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#F4C97A]/40 bg-[#141D3B] text-[#FFD27D]">
              <Anchor className="h-4 w-4" />
            </span>
            <span className="text-xs font-extrabold tracking-[0.14em] text-[#FFF3D6] uppercase">
              {stageText}
            </span>
          </div>
          <span className="font-mono-num text-sm font-extrabold text-[#FFD27D]">{pct}%</span>
        </div>

        <div className="h-2.5 w-full overflow-hidden rounded-full border border-[#F4C97A]/25 bg-[#050814]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#B86E22] via-[#F4C97A] to-[#FFE8B0] transition-[width] duration-150 ease-out"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    </div>
  );
});
