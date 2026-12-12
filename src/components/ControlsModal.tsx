import React, { useEffect, useState } from 'react';
import {
  Disc3,
  Eye,
  Keyboard,
  Monitor,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Sliders,
  Volume2,
  X,
} from 'lucide-react';
import type { MusicCarouselState, MusicTrackSpec } from '../game/musicCatalog';
import {
  GRAPHICS_QUALITY_IDS,
  KEYBIND_ACTIONS,
  UI_SCALE_MODES,
  createDefaultSettings,
  formatBindingLabel,
  rebindAction,
  type GameSettings,
  type GraphicsQuality,
  type KeybindAction,
  type UiScaleMode,
} from '../game/settings';
import { slicePage } from '../game/modalPagination';
import { useModalViewportFit } from '../game/useModalViewportFit';
import { applySpecularVarsToTarget } from '../game/uiEffects';
import { getExtraT } from '../i18n/extraTranslations';
import { TRANSLATIONS, getLanguageMeta, type LanguageCode } from '../i18n/translations';
import { BrassCorners } from './BrassCorners';
import { ModalPager } from './ModalPager';

interface ControlsModalProps {
  language: LanguageCode;
  settings: GameSettings;
  musicState?: MusicCarouselState;
  tracks?: readonly MusicTrackSpec[];
  onToggleMusicPlay?: () => void;
  onPrevTrack?: () => void;
  onNextTrack?: () => void;
  onChangeMusicVolume?: (vol: number) => void;
  onChangeSettings: (next: GameSettings) => void;
  onSliderRustle?: () => void;
  onClose: () => void;
}

const ACTION_LABEL_KEY: Record<
  KeybindAction,
  | 'actSteerPort'
  | 'actSteerStbd'
  | 'actSailUp'
  | 'actSailDown'
  | 'actFirePort'
  | 'actFireStbd'
  | 'actFireBoth'
  | 'actSurge'
  | 'actHarpoon'
  | 'actSmoke'
  | 'actStormWake'
  | 'actDropMine'
  | 'actBoard'
  | 'actInteract'
  | 'actAmmo1'
  | 'actAmmo2'
  | 'actAmmo3'
  | 'actAmmo4'
  | 'actAmmo5'
  | 'actAmmo6'
  | 'actAmmo7'
  | 'actPause'
> = {
  steerPort: 'actSteerPort',
  steerStbd: 'actSteerStbd',
  sailUp: 'actSailUp',
  sailDown: 'actSailDown',
  firePort: 'actFirePort',
  fireStbd: 'actFireStbd',
  fireBoth: 'actFireBoth',
  surge: 'actSurge',
  harpoon: 'actHarpoon',
  smoke: 'actSmoke',
  stormWake: 'actStormWake',
  dropMine: 'actDropMine',
  board: 'actBoard',
  interact: 'actInteract',
  ammo1: 'actAmmo1',
  ammo2: 'actAmmo2',
  ammo3: 'actAmmo3',
  ammo4: 'actAmmo4',
  ammo5: 'actAmmo5',
  ammo6: 'actAmmo6',
  ammo7: 'actAmmo7',
  pause: 'actPause',
};

const GFX_LABEL_KEY: Record<GraphicsQuality, 'gfxLow' | 'gfxMedium' | 'gfxHigh' | 'gfxUltra'> = {
  low: 'gfxLow',
  medium: 'gfxMedium',
  high: 'gfxHigh',
  ultra: 'gfxUltra',
};

const UI_SCALE_LABEL_KEY: Record<UiScaleMode, 'accScaleCompact' | 'accScaleNormal' | 'accScaleLarge'> = {
  compact: 'accScaleCompact',
  normal: 'accScaleNormal',
  large: 'accScaleLarge',
};

export const ControlsModal: React.FC<ControlsModalProps> = React.memo(({
  language,
  settings,
  musicState,
  tracks,
  onToggleMusicPlay,
  onPrevTrack,
  onNextTrack,
  onChangeMusicVolume,
  onChangeSettings,
  onSliderRustle,
  onClose,
}) => {
  const t = TRANSLATIONS[language];
  const et = getExtraT(language);
  const rtl = getLanguageMeta(language).rtl;
  const { isCompactWidth, isShortHeight, isTightViewport } = useModalViewportFit();
  const [capturingAction, setCapturingAction] = useState<KeybindAction | null>(null);
  const [page, setPage] = useState(0);
  const currentTrack =
    musicState && tracks && tracks.length > 0
      ? tracks[musicState.currentIndex] ?? tracks[0]
      : null;

  const keybindsPerPage = isShortHeight ? 6 : isCompactWidth ? 7 : isTightViewport ? 12 : KEYBIND_ACTIONS.length;
  const keybindPageCount = Math.max(1, Math.ceil(KEYBIND_ACTIONS.length / keybindsPerPage));
  const totalPages = 1 + keybindPageCount;
  const clampedPage = Math.min(totalPages - 1, Math.max(0, page));
  const keybindsSlice = slicePage(KEYBIND_ACTIONS, Math.max(0, clampedPage - 1), keybindsPerPage);

  useEffect(() => {
    if (!capturingAction) return;

    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape' && capturingAction !== 'pause') {
        setCapturingAction(null);
        return;
      }
      onChangeSettings({
        ...settings,
        bindings: rebindAction(settings.bindings, capturingAction, e.code),
      });
      setCapturingAction(null);
    };

    const onMouseDown = (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const mouseCode = `Mouse${e.button}`;
      onChangeSettings({
        ...settings,
        bindings: rebindAction(settings.bindings, capturingAction, mouseCode),
      });
      setCapturingAction(null);
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('mousedown', onMouseDown, true);
    window.addEventListener('contextmenu', onContextMenu, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('mousedown', onMouseDown, true);
      window.removeEventListener('contextmenu', onContextMenu, true);
    };
  }, [capturingAction, settings, onChangeSettings]);

  const handleResetDefaults = () => {
    setCapturingAction(null);
    onChangeSettings(createDefaultSettings());
  };

  return (
    <div
      dir={rtl ? 'rtl' : 'ltr'}
      role="dialog"
      aria-modal="true"
      aria-labelledby="controls-modal-title"
      data-testid="controls-modal"
      className="pointer-events-auto animate-backdrop-in absolute inset-0 z-50 flex items-center justify-center bg-[#040712]/76 p-2.5 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget && !capturingAction) onClose();
      }}
    >
      <div
        onPointerMove={(e) => {
          if (e.pointerType !== 'touch') {
            applySpecularVarsToTarget(e.currentTarget, e.clientX, e.clientY);
          }
        }}
        className="landscape-modal-card glass-obsidian-strong specular-glass animate-panel-in relative flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl p-4 sm:p-5"
      >
        <BrassCorners size={15} />

        {/* Header */}
        <div className="mb-3 flex shrink-0 items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#FFD27D]/55 bg-gradient-to-br from-[#232F5C] to-[#0D132B] text-[#FFD27D] glow-amber sm:h-10 sm:w-10">
              <Sliders className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="controls-modal-title"
                className="font-display truncate text-base font-black tracking-[0.04em] text-[#FFF8EA] sm:text-xl"
              >
                {et.controlsTitle}
              </h2>
              <p className="truncate text-[11px] text-[#E2D9C8]/85 sm:text-xs">{et.controlsSub}</p>
            </div>
          </div>

          <button
            type="button"
            aria-label={t.close}
            onClick={() => {
              setCapturingAction(null);
              onClose();
            }}
            className="btn-premium shrink-0 cursor-pointer rounded-xl border border-[#F4C97A]/25 bg-[#0E1532]/90 p-2 text-[#D8D0C2] hover:border-[#FFB84D] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Page 0: Graphics Quality, Master Volume & Accessibility */}
        {clampedPage === 0 && (
          <div className="flex min-h-0 flex-1 flex-col justify-center gap-3">
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#F4C97A]/22 bg-[#080D20]/85 p-3 sm:grid-cols-2">
              <div>
                <div className="mb-2 flex items-center gap-1.5 text-xs font-bold tracking-[0.08em] text-[#F4C97A] uppercase">
                  <Monitor className="h-3.5 w-3.5" />
                  <span>{et.graphicsLabel}</span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {GRAPHICS_QUALITY_IDS.map((qId) => {
                    const active = settings.graphicsQuality === qId;
                    return (
                      <button
                        key={qId}
                        type="button"
                        data-testid={`gfx-preset-${qId}`}
                        aria-pressed={active}
                        onClick={() => onChangeSettings({ ...settings, graphicsQuality: qId })}
                        className={`btn-premium cursor-pointer rounded-lg border px-1.5 py-2 text-xs font-extrabold ${
                          active
                            ? 'border-[#FFD27D]/85 bg-gradient-to-b from-[#B82D24] to-[#E0792C] text-[#FFF8EC] glow-amber'
                            : 'border-[#F4C97A]/20 bg-[#0D1430]/90 text-[#D8D0C2] hover:border-[#F4C97A]/55 hover:text-white'
                        }`}
                      >
                        {et[GFX_LABEL_KEY[qId]]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col justify-center">
                <div className="mb-2 flex items-center justify-between text-xs font-bold text-[#F4C97A]">
                  <span className="flex items-center gap-1.5 tracking-[0.08em] uppercase">
                    <Volume2 className="h-3.5 w-3.5" />
                    {et.masterVolLabel}
                  </span>
                  <span className="font-mono-num text-sm font-black text-[#FFF8EA]">
                    {Math.round(settings.masterVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  aria-label={et.masterVolLabel}
                  data-testid="master-volume-slider"
                  min={0}
                  max={1}
                  step={0.02}
                  value={settings.masterVolume}
                  onPointerDown={() => onSliderRustle?.()}
                  onChange={(e) => {
                    onSliderRustle?.();
                    onChangeSettings({ ...settings, masterVolume: Number(e.target.value) });
                  }}
                  className="wax-slider w-full"
                />
              </div>

              {musicState && currentTrack && (
                <div
                  data-testid="controls-music-row"
                  className="col-span-1 flex flex-col gap-1.5 border-t border-[#F4C97A]/15 pt-2.5 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                >
                  <div className="flex min-w-0 items-center justify-between gap-2 sm:flex-1">
                    <div className="flex min-w-0 items-center gap-2">
                      <Disc3
                        className={`h-4 w-4 shrink-0 text-[#FFB84D] ${
                          musicState.playing && !settings.reduceEffects ? 'animate-gramophone-spin' : ''
                        }`}
                      />
                      <span className="truncate text-xs font-bold text-[#FFF8EA]">
                        {et[currentTrack.titleKey] ?? currentTrack.defaultTitle}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        data-testid="controls-music-prev-btn"
                        aria-label={et.musicPrevTrack}
                        onClick={onPrevTrack}
                        className="cursor-pointer rounded-lg border border-white/10 bg-[#0D1430] p-1 text-[#E5DEC9] hover:border-[#F4C97A]/50 hover:text-white"
                      >
                        <SkipBack className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        data-testid="controls-music-play-btn"
                        aria-label={musicState.playing ? et.musicPause : et.musicPlay}
                        onClick={onToggleMusicPlay}
                        className="cursor-pointer rounded-lg border border-[#F4C97A]/45 bg-[#1B1626] p-1 text-[#FFE082] hover:border-[#FFB84D] hover:text-white"
                      >
                        {musicState.playing ? (
                          <Pause className="h-3.5 w-3.5" />
                        ) : (
                          <Play className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        data-testid="controls-music-next-btn"
                        aria-label={et.musicNextTrack}
                        onClick={onNextTrack}
                        className="cursor-pointer rounded-lg border border-white/10 bg-[#0D1430] p-1 text-[#E5DEC9] hover:border-[#F4C97A]/50 hover:text-white"
                      >
                        <SkipForward className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-[11px] font-bold text-[#D6D0C4] sm:w-52">
                    <span className="shrink-0 text-[#F4C97A]">{et.musicVolLabel}</span>
                    <input
                      type="range"
                      data-testid="controls-music-volume-slider"
                      aria-label={et.musicVolLabel}
                      min={0}
                      max={100}
                      value={Math.round(musicState.musicVolume * 100)}
                      onChange={(e) => {
                        onChangeMusicVolume?.(Number(e.target.value) / 100);
                        onSliderRustle?.();
                      }}
                      className="wax-slider w-full cursor-pointer"
                    />
                    <span className="font-mono-num w-8 text-right text-[#FFE082]">
                      {Math.round(musicState.musicVolume * 100)}%
                    </span>
                  </label>
                </div>
              )}
            </div>

            <div
              data-testid="accessibility-settings-card"
              className="grid grid-cols-1 gap-3 rounded-xl border border-[#7BE0FF]/25 bg-[#080F22]/85 p-3 sm:grid-cols-2"
            >
              <div>
                <div className="mb-2 flex items-center gap-1.5 text-xs font-bold tracking-[0.08em] text-[#7BE0FF] uppercase">
                  <Eye className="h-3.5 w-3.5" />
                  <span>{et.accUiScaleLabel}</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {UI_SCALE_MODES.map((scaleMode) => {
                    const active = settings.uiScale === scaleMode;
                    return (
                      <button
                        key={scaleMode}
                        type="button"
                        data-testid={`ui-scale-${scaleMode}`}
                        aria-pressed={active}
                        onClick={() => onChangeSettings({ ...settings, uiScale: scaleMode })}
                        className={`btn-premium cursor-pointer rounded-lg border px-2 py-2 text-xs font-extrabold ${
                          active
                            ? 'border-[#7BE0FF]/85 bg-gradient-to-b from-[#164A72] to-[#0D2746] text-[#F2FCFF] glow-azure'
                            : 'border-[#7BE0FF]/20 bg-[#0D1430]/90 text-[#D8D0C2] hover:border-[#7BE0FF]/55 hover:text-white'
                        }`}
                      >
                        {et[UI_SCALE_LABEL_KEY[scaleMode]]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col justify-center gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.08em] text-[#7BE0FF] uppercase">
                  <span>{et.accTitle}</span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    data-testid="toggle-colorblind"
                    aria-pressed={settings.colorblindMode}
                    onClick={() =>
                      onChangeSettings({ ...settings, colorblindMode: !settings.colorblindMode })
                    }
                    className={`btn-premium cursor-pointer rounded-lg border px-2.5 py-2 text-left text-xs font-bold ${
                      settings.colorblindMode
                        ? 'border-[#FFD27D]/85 bg-gradient-to-b from-[#5E3A14] to-[#291708] text-[#FFF8EA] glow-amber'
                        : 'border-white/15 bg-[#0D1430]/90 text-[#D8D0C2] hover:border-[#F4C97A]/50 hover:text-white'
                    }`}
                  >
                    {et.accColorblindLabel}: {settings.colorblindMode ? 'ON' : 'OFF'}
                  </button>

                  <button
                    type="button"
                    data-testid="toggle-reduce-effects"
                    aria-pressed={settings.reduceEffects}
                    onClick={() =>
                      onChangeSettings({ ...settings, reduceEffects: !settings.reduceEffects })
                    }
                    className={`btn-premium cursor-pointer rounded-lg border px-2.5 py-2 text-left text-xs font-bold ${
                      settings.reduceEffects
                        ? 'border-[#7BE0FF]/85 bg-gradient-to-b from-[#164A72] to-[#0D2746] text-[#F2FCFF] glow-azure'
                        : 'border-white/15 bg-[#0D1430]/90 text-[#D8D0C2] hover:border-[#7BE0FF]/50 hover:text-white'
                    }`}
                  >
                    {et.accReduceEffectsLabel}: {settings.reduceEffects ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Pages 1+: Key & Mouse Bindings */}
        {clampedPage >= 1 && (
          <div className="flex min-h-0 flex-1 flex-col justify-start">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold tracking-[0.08em] text-[#F4C97A] uppercase">
                <Keyboard className="h-3.5 w-3.5" />
                <span>{et.keybindsTitle}</span>
              </div>
              <button
                type="button"
                data-testid="reset-keybinds-btn"
                onClick={handleResetDefaults}
                className="btn-premium flex cursor-pointer items-center gap-1 rounded-lg border border-[#F4C97A]/25 bg-[#0C132D]/90 px-2.5 py-1 text-[11px] font-bold text-[#D8D0C2] hover:border-[#FFB84D] hover:text-white"
              >
                <RotateCcw className="h-3 w-3" />
                <span>{et.resetDefaultsBtn}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
              {keybindsSlice.items.map((action) => {
                const isCapturing = capturingAction === action;
                return (
                  <div
                    key={action}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[#F4C97A]/18 bg-[#0B1128]/90 px-2.5 py-1.5"
                  >
                    <span className="truncate text-xs font-semibold text-[#E5DCC9]">
                      {et[ACTION_LABEL_KEY[action]]}
                    </span>
                    <button
                      type="button"
                      data-testid={`rebind-${action}`}
                      onClick={() => setCapturingAction(isCapturing ? null : action)}
                      className={`btn-premium font-mono-num min-w-[68px] shrink-0 cursor-pointer rounded-lg border px-2 py-1 text-center text-[11px] font-extrabold ${
                        isCapturing
                          ? 'crest-ready-btn border-[#7BE0FF] bg-[#143058] text-[#FFF8EA]'
                          : 'border-[#F4C97A]/35 bg-[#121B3E] text-[#FFD27D] hover:border-[#FFB84D]'
                      }`}
                    >
                      {isCapturing ? et.rebindPrompt : formatBindingLabel(settings.bindings[action])}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Footer with Next / Back Pager */}
        <div className="mt-3.5 flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#F4C97A]/15 pt-3">
          <ModalPager
            page={clampedPage}
            totalPages={totalPages}
            prevLabel={et.prevPageBtn}
            nextLabel={et.nextPageBtn}
            onPrev={() => {
              setCapturingAction(null);
              setPage((p) => Math.max(0, p - 1));
            }}
            onNext={() => {
              setCapturingAction(null);
              setPage((p) => Math.min(totalPages - 1, p + 1));
            }}
          />

          <button
            type="button"
            onClick={() => {
              setCapturingAction(null);
              onClose();
            }}
            className="btn-premium ml-auto cursor-pointer rounded-xl border border-[#F4C97A]/35 bg-gradient-to-b from-[#131C3E] to-[#090E22] px-5 py-2 text-xs font-extrabold tracking-[0.08em] text-[#F4C97A] uppercase hover:border-[#FFB84D] hover:text-white"
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
});
