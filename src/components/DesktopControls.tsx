import React from 'react';
import {
  Anchor,
  Bomb,
  CloudFog,
  Coins,
  Crosshair,
  Flame,
  HeartPulse,
  PackageOpen,
  Skull,
  Sparkles,
  Store,
  Swords,
  Waves,
  Wind,
  Zap,
} from 'lucide-react';
import { DOUBLE_BROADSIDE_COOLDOWN_SEC } from '../game/abilities';
import type { DlcToolId } from '../game/dlcSeas';
import type { AmmoType } from '../game/sailingPhysics';
import { formatBindingLabel, type KeyBindings } from '../game/settings';
import { getColorblindAmmoShape } from '../game/uiEffects';
import { getExtraT } from '../i18n/extraTranslations';
import { getRetentionTranslations } from '../i18n/retentionTranslations';
import { TRANSLATIONS, type LanguageCode } from '../i18n/translations';
import type { HudSnapshot } from '../scene/NavalGymScene';

export interface AdaptiveHudControlsProps {
  hud: HudSnapshot;
  language: LanguageCode;
  bindings: KeyBindings;
  portBtnRef: React.RefObject<HTMLButtonElement | null>;
  stbdBtnRef: React.RefObject<HTMLButtonElement | null>;
  portLockedReady: boolean;
  stbdLockedReady: boolean;
  portCrestReady: boolean;
  stbdCrestReady: boolean;
  portFusePct: number;
  stbdFusePct: number;
  harpoonFusePct: number;
  smokeFusePct: number;
  mineFusePct: number;
  readyFlash: { port: boolean; stbd: boolean; harpoon: boolean; smoke: boolean };
  recoil: { port: boolean; stbd: boolean };
  colorblindMode?: boolean;
  uiScaleFactor?: number;
  ownedDlcTools?: readonly DlcToolId[];
  onSelectAmmo: (ammo: AmmoType) => void;
  onFire: (side: 'port' | 'starboard') => void;
  onFirePrimary: () => void;
  onTriggerDoubleBroadside?: () => void;
  onTriggerSurge: () => void;
  onTriggerHarpoon: () => void;
  onTriggerSmoke: () => void;
  onTriggerStormWake: () => void;
  onTriggerCalmRitual?: () => void;
  onTriggerWingSail?: () => void;
  onDropMine: () => void;
  onBoard: () => void;
  onInteract: () => void;
  onTouchSteer: (steer: number) => void;
  onStepSail: (delta: -1 | 1) => void;
}

const DESKTOP_AMMO_TYPES: readonly AmmoType[] = [
  'round',
  'chain',
  'grape',
  'incendiary',
  'mortar',
  'harpoonBolt',
  'cursed',
];

export const DesktopControls: React.FC<AdaptiveHudControlsProps> = React.memo(({
  hud,
  language,
  bindings,
  portBtnRef,
  stbdBtnRef,
  portLockedReady,
  stbdLockedReady,
  portCrestReady,
  stbdCrestReady,
  portFusePct,
  stbdFusePct,
  harpoonFusePct,
  smokeFusePct,
  mineFusePct,
  readyFlash,
  recoil,
  colorblindMode = false,
  uiScaleFactor = 1,
  ownedDlcTools = [],
  onSelectAmmo,
  onFire,
  onTriggerDoubleBroadside,
  onTriggerSurge,
  onTriggerHarpoon,
  onTriggerSmoke,
  onTriggerStormWake,
  onTriggerCalmRitual,
  onTriggerWingSail,
  onDropMine,
  onBoard,
  onInteract,
}) => {
  const t = TRANSLATIONS[language];
  const et = getExtraT(language);
  const rt = getRetentionTranslations(language);
  const hasWingSail = hud.activeSeaId === 'dlc3' || ownedDlcTools.includes('wingSail');
  const replaceKeyTag = (text: string, code: string) =>
    text.replace(/\[.*?\]/, `[${formatBindingLabel(code)}]`);

  return (
    <div
      data-testid="desktop-controls"
      style={{
        transform: uiScaleFactor !== 1 ? `scale(${uiScaleFactor})` : undefined,
        transformOrigin: 'bottom center',
      }}
      className="landscape-hud-bottom pointer-events-none flex max-w-[calc(100vw-1rem)] flex-col items-center gap-1.5"
    >
      {/* Frost Freeze Warning */}
      {hud.frostFreezeSec > 0.05 && (
        <div
          data-testid="hud-frost-freeze-banner"
          className="pointer-events-none flex items-center gap-2 rounded-xl border border-[#8CE2FF]/80 bg-[#0D2B4B]/92 px-3 py-1 text-xs font-extrabold text-[#DFF6FF] shadow-[0_6px_18px_rgba(0,0,0,0.65)]"
        >
          <Sparkles className="h-3.5 w-3.5 text-[#8CE2FF]" />
          <span>{rt.frostBreakHint}</span>
        </div>
      )}

      {/* Contextual [E] Wreckage / Floating Merchant Interact CTA */}
      {hud.nearbyInteract !== null && (
        <button
          type="button"
          data-testid="hud-interact-btn"
          data-spark-burst="true"
          onClick={onInteract}
          className={`pointer-events-auto btn-premium sheen-gold flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-1.5 text-xs font-black tracking-wide text-[#FFF8EA] shadow-[0_10px_28px_rgba(2,5,16,0.78)] ${
            hud.nearbyInteract === 'merchant'
              ? 'border-emerald-300/85 bg-gradient-to-r from-[#134A42] via-[#1C6B5B] to-[#94641B]'
              : 'border-[#FFD27D]/90 bg-gradient-to-r from-[#7C3914] via-[#B8541E] to-[#DF8B2B]'
          }`}
        >
          {hud.nearbyInteract === 'merchant' ? (
            <Store className="h-3.5 w-3.5 text-emerald-200" />
          ) : (
            <PackageOpen className="h-3.5 w-3.5 text-[#FFE082]" />
          )}
          <span>
            {replaceKeyTag(
              hud.nearbyInteract === 'merchant' ? et.merchantPrompt : et.wreckagePrompt,
              bindings.interact,
            )}
          </span>
        </button>
      )}

      {/* Compact Tactical Callout Strip (+ Officer Bark Badge) — hidden when idle default */}
      {(Boolean(hud.calloutSpeaker) ||
        (hud.callout.trim().length > 0 && hud.callout !== t.calloutDefault)) && (
        <div
          data-testid="hud-callout-pill"
          className={`landscape-hud-callout pointer-events-none flex max-w-[min(86vw,440px)] items-center justify-center gap-1.5 rounded-full border bg-[#060916]/72 px-3 py-0.5 text-center text-[11px] font-semibold tracking-wide backdrop-blur-sm ${
            hud.calloutSpeaker === 'gunner'
              ? 'border-[#FF7B54]/40 text-[#FFE0C4]'
              : hud.calloutSpeaker === 'bosun'
                ? 'border-emerald-400/40 text-[#CFFFE8]'
                : hud.calloutSpeaker === 'surgeon'
                  ? 'border-emerald-400/50 text-[#D4FFEB]'
                  : hud.calloutSpeaker === 'navigator'
                    ? 'border-[#7BE0FF]/40 text-[#D2F4FF]'
                    : 'border-[#F4C97A]/22 text-[#F4C97A]/95'
          }`}
        >
          {hud.calloutSpeaker && (
            <span
              data-testid="officer-bark-badge"
              className={`inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-[1px] text-[9.5px] font-extrabold uppercase ${
                hud.calloutSpeaker === 'gunner'
                  ? 'bg-[#4A1814]/85 text-[#FFB48A]'
                  : hud.calloutSpeaker === 'bosun'
                    ? 'bg-[#0F3526]/85 text-emerald-300'
                    : hud.calloutSpeaker === 'surgeon'
                      ? 'bg-[#0C332B]/90 text-emerald-200'
                      : 'bg-[#102B4A]/85 text-[#8CE2FF]'
              }`}
            >
              {hud.calloutSpeaker === 'gunner' ? (
                <Crosshair className="h-2.5 w-2.5" />
              ) : hud.calloutSpeaker === 'bosun' ? (
                <Coins className="h-2.5 w-2.5" />
              ) : hud.calloutSpeaker === 'surgeon' ? (
                <HeartPulse className="h-2.5 w-2.5" />
              ) : (
                <Crosshair className="h-2.5 w-2.5" />
              )}
              <span>
                {hud.calloutSpeaker === 'gunner'
                  ? t.officerGunnerName
                  : hud.calloutSpeaker === 'bosun'
                    ? t.officerBosunName
                    : hud.calloutSpeaker === 'surgeon'
                      ? et.officerSurgeonName
                      : t.officerNavName}
              </span>
            </span>
          )}
          <span className="truncate">{hud.callout}</span>
        </div>
      )}

      {/* Unified Captain Special Abilities Bar: Double Broadside · Harpoon · Smoke · Storm · Mine · Surge · Board */}
      <div
        data-testid="abilities-bar"
        className="landscape-hud-abilities pointer-events-auto glass-obsidian animate-panel-in flex flex-nowrap items-center justify-center gap-1 rounded-xl px-1.5 py-1 sm:gap-1.5 sm:px-2"
      >
        <button
          type="button"
          data-testid="ability-double-broadside-btn"
          disabled={
            hud.doubleBroadsideCooldown > 0.05 ||
            hud.portCooldown > 0.05 ||
            hud.stbdCooldown > 0.05
          }
          onMouseDown={(e) => e.preventDefault()}
          onClick={onTriggerDoubleBroadside}
          className={`hud-tip-host btn-premium font-mono-num relative flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-extrabold whitespace-nowrap transition-all disabled:opacity-55 lg:px-2.5 lg:text-[11px] ${
            hud.doubleBroadsideCooldown <= 0.05 &&
            hud.portCooldown <= 0.05 &&
            hud.stbdCooldown <= 0.05
              ? 'border-[#FF9C54]/70 bg-gradient-to-b from-[#642414]/95 to-[#33100A]/95 text-[#FFF5E2] hover:border-[#FFD27D] hover:shadow-[0_0_14px_rgba(255,156,84,0.38)]'
              : 'border-[#F4C97A]/25 bg-gradient-to-b from-[#131C3F]/90 to-[#090E22]/90 text-[#CBD4E6]'
          }`}
        >
          {hud.doubleBroadsideCooldown > 0.05 && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[2.5px] overflow-hidden rounded-b-lg bg-[#060916]/85"
            >
              <span
                className="relative block h-full bg-gradient-to-r from-[#C84318] via-[#FF9844] to-[#FFE29C]"
                style={{
                  width: `${Math.max(
                    0,
                    Math.min(100, (1 - hud.doubleBroadsideCooldown / DOUBLE_BROADSIDE_COOLDOWN_SEC) * 100),
                  )}%`,
                }}
              />
            </span>
          )}
          <Flame className="h-3 w-3 shrink-0 text-[#FF9C54]" />
          <span>
            {hud.doubleBroadsideCooldown > 0.05
              ? `${replaceKeyTag(rt.doubleBroadsideBtn, bindings.fireBoth)} · ${Math.ceil(hud.doubleBroadsideCooldown)}s`
              : replaceKeyTag(rt.doubleBroadsideBtn, bindings.fireBoth)}
          </span>
          <span className="hud-tooltip">{rt.tipDoubleBroadside}</span>
        </button>

        <button
          type="button"
          data-testid="ability-harpoon-btn"
          disabled={!hud.harpoonActive && hud.harpoonCooldown > 0.05}
          onMouseDown={(e) => e.preventDefault()}
          onClick={onTriggerHarpoon}
          className={`hud-tip-host btn-premium font-mono-num relative flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold whitespace-nowrap transition-all disabled:opacity-65 lg:px-2.5 lg:text-[11px] ${
            hud.harpoonActive
              ? 'crest-ready-btn border-[#FFD27D] bg-gradient-to-b from-[#6B3B12]/95 to-[#3D1D08]/95 text-[#FFF7E6]'
              : 'border-[#F4C97A]/35 bg-gradient-to-b from-[#131C3F]/90 to-[#090E22]/90 text-[#F7EEDB] hover:border-[#FFB84D]'
          } ${readyFlash.harpoon ? 'fuse-ready-flash' : ''}`}
        >
          {!hud.harpoonActive && hud.harpoonCooldown > 0.05 && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[2.5px] overflow-hidden rounded-b-lg bg-[#060916]/85"
            >
              <span
                className="relative block h-full bg-gradient-to-r from-[#C85A18] via-[#FFB84D] to-[#FFF2B2]"
                style={{ width: `${harpoonFusePct}%` }}
              />
            </span>
          )}
          <Anchor className="h-3 w-3 shrink-0 text-[#FFD27D]" />
          <span>
            {hud.harpoonActive
              ? t.harpoonReelBtn
              : hud.harpoonCooldown > 0.05
                ? `${replaceKeyTag(t.harpoonBtn, bindings.harpoon)} · ${hud.harpoonCooldown.toFixed(1)}s`
                : replaceKeyTag(t.harpoonBtn, bindings.harpoon)}
          </span>
          <span className="hud-tooltip">{et.tipHarpoon}</span>
        </button>

        <button
          type="button"
          data-testid="ability-smoke-btn"
          disabled={!hud.smokeActive && hud.smokeCooldown > 0.05}
          onMouseDown={(e) => e.preventDefault()}
          onClick={onTriggerSmoke}
          className={`hud-tip-host btn-premium font-mono-num relative flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold whitespace-nowrap transition-all disabled:opacity-65 lg:px-2.5 lg:text-[11px] ${
            hud.smokeActive
              ? 'border-[#5CE8D8] bg-gradient-to-b from-[#10494A]/95 to-[#09292E]/95 text-[#C6FFF6] shadow-[0_0_16px_rgba(92,232,216,0.45)]'
              : 'border-[#5CE8D8]/35 bg-gradient-to-b from-[#131C3F]/90 to-[#090E22]/90 text-[#D8F9F4] hover:border-[#5CE8D8]'
          } ${readyFlash.smoke ? 'fuse-ready-flash' : ''}`}
        >
          {!hud.smokeActive && hud.smokeCooldown > 0.05 && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[2.5px] overflow-hidden rounded-b-lg bg-[#060916]/85"
            >
              <span
                className="relative block h-full bg-gradient-to-r from-[#1A7A76] via-[#5CE8D8] to-[#D6FFF8]"
                style={{ width: `${smokeFusePct}%` }}
              />
            </span>
          )}
          <CloudFog className="h-3 w-3 shrink-0 text-[#6CE8D6]" />
          <span>
            {hud.smokeActive
              ? `${replaceKeyTag(t.smokeBtn, bindings.smoke)} · ON`
              : hud.smokeCooldown > 0.05
                ? `${replaceKeyTag(t.smokeBtn, bindings.smoke)} · ${hud.smokeCooldown.toFixed(1)}s`
                : replaceKeyTag(t.smokeBtn, bindings.smoke)}
          </span>
          <span className="hud-tooltip">{et.tipSmoke}</span>
        </button>

        <button
          type="button"
          data-testid="ability-storm-btn"
          disabled={!hud.stormWakeActive && hud.stormRage < 100}
          onMouseDown={(e) => e.preventDefault()}
          onClick={onTriggerStormWake}
          className={`hud-tip-host btn-premium font-mono-num relative flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-extrabold whitespace-nowrap transition-all lg:px-2.5 lg:text-[11px] ${
            hud.stormWakeActive
              ? 'crest-ready-btn border-[#7BE0FF] bg-gradient-to-r from-[#13426B] via-[#1B5E7A] to-[#8F5914] text-[#FFF8EA] shadow-[0_0_20px_rgba(123,224,255,0.55)]'
              : hud.stormRage >= 100
                ? 'sheen-gold crest-ready-btn border-[#FFD27D] bg-gradient-to-r from-[#193B68] to-[#8D4F12] text-[#FFF8EA]'
                : 'border-white/15 bg-[#0A1024]/90 text-[#CBD8EE] disabled:opacity-80'
          }`}
        >
          {!hud.stormWakeActive && hud.stormRage < 100 && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 rounded-l-lg bg-gradient-to-r from-[#3A84D6]/35 to-[#7BE0FF]/45 transition-all duration-200"
              style={{ width: `${Math.max(0, Math.min(100, hud.stormRage))}%` }}
            />
          )}
          <Zap
            className={`relative h-3 w-3 shrink-0 ${
              hud.stormWakeActive || hud.stormRage >= 100 ? 'text-[#FFE082]' : 'text-[#7BE0FF]'
            }`}
          />
          <span className="relative">
            {hud.stormWakeActive
              ? `${replaceKeyTag(t.stormWakeBtn, bindings.stormWake)} · ${hud.stormWakeTimer.toFixed(1)}s`
              : hud.stormRage >= 100
                ? replaceKeyTag(t.stormWakeBtn, bindings.stormWake)
                : `${replaceKeyTag(t.stormWakeBtn, bindings.stormWake)} · ${hud.stormRage}%`}
          </span>
          <span className="hud-tooltip">{et.tipStorm}</span>
        </button>

        <button
          type="button"
          data-testid="ability-mine-btn"
          disabled={hud.mineCooldown > 0.05}
          onMouseDown={(e) => e.preventDefault()}
          onClick={onDropMine}
          className="hud-tip-host btn-premium font-mono-num relative flex cursor-pointer items-center gap-1 rounded-lg border border-[#FF7B54]/45 bg-gradient-to-b from-[#2A1416]/92 to-[#12090C]/92 px-2 py-1 text-[10px] font-bold whitespace-nowrap text-[#FFE0C4] transition-all hover:border-[#FF9C7A] disabled:opacity-65 lg:px-2.5 lg:text-[11px]"
        >
          {hud.mineCooldown > 0.05 && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[2.5px] overflow-hidden rounded-b-lg bg-[#060916]/85"
            >
              <span
                className="relative block h-full bg-gradient-to-r from-[#C83B18] via-[#FF7B54] to-[#FFD27D]"
                style={{ width: `${mineFusePct}%` }}
              />
            </span>
          )}
          <Skull className="h-3 w-3 shrink-0 text-[#FF8A5C]" />
          <span>
            {hud.mineCooldown > 0.05
              ? `${replaceKeyTag(et.mineBtn, bindings.dropMine)} · ${hud.mineCooldown.toFixed(1)}s`
              : replaceKeyTag(et.mineBtn, bindings.dropMine)}
          </span>
          <span className="hud-tooltip">{et.tipMine}</span>
        </button>

        <span aria-hidden="true" className="hidden h-4 w-px bg-[#F4C97A]/25 md:block" />

        <button
          type="button"
          disabled={hud.surgeCooldown > 0.05}
          onMouseDown={(e) => e.preventDefault()}
          onClick={onTriggerSurge}
          className="hud-tip-host landscape-hide btn-premium font-mono-num hidden cursor-pointer items-center justify-center gap-1 rounded-lg border border-[#6CD4FF]/45 bg-gradient-to-b from-[#132E54]/95 to-[#0B1C36]/95 px-2 py-1 text-[10px] font-bold whitespace-nowrap text-[#9CE6FF] hover:border-[#9CE6FF] hover:shadow-[0_0_14px_rgba(108,212,255,0.35)] disabled:opacity-45 md:flex lg:px-2.5 lg:text-[11px]"
        >
          <Waves className="h-3 w-3 shrink-0" />
          <span>
            {hud.surgeCooldown > 0.05
              ? `${hud.surgeCooldown.toFixed(1)}s`
              : /\[.*?\]/.test(t.surge)
                ? replaceKeyTag(t.surge, bindings.surge)
                : `${t.surge} [${formatBindingLabel(bindings.surge)}]`}
          </span>
          <span className="hud-tooltip">{et.tipSurge}</span>
        </button>

        {hasWingSail && onTriggerWingSail && (
          <button
            type="button"
            data-testid="ability-wingsail-btn"
            disabled={hud.wingSailCooldown > 0.05}
            onClick={onTriggerWingSail}
            className="btn-premium font-mono-num relative flex cursor-pointer items-center gap-1 rounded-lg border border-[#F5E6C8]/55 bg-gradient-to-b from-[#3A3528]/92 to-[#1D1B15]/92 px-2 py-1 text-[10px] font-bold whitespace-nowrap text-[#FFF7E6] transition-all hover:border-[#FFD27D] disabled:opacity-55 lg:px-2.5 lg:text-[11px]"
          >
            <Wind className="h-3 w-3 shrink-0 text-[#FFE082]" />
            <span>
              {hud.wingSailCooldown > 0.05
                ? `${hud.wingSailCooldown.toFixed(1)}s`
                : rt.wingSailBtn}
            </span>
          </button>
        )}

        {hud.canCalmRitual && onTriggerCalmRitual && (
          <button
            type="button"
            data-testid="ability-calm-ritual-btn"
            onClick={onTriggerCalmRitual}
            className="btn-premium sheen-gold flex cursor-pointer items-center gap-1 rounded-lg border border-[#5CE8D8]/75 bg-gradient-to-r from-[#103F4B] to-[#175B62] px-2.5 py-1 text-[10px] font-extrabold whitespace-nowrap text-[#D6FFF9] lg:text-[11px]"
          >
            <Anchor className="h-3 w-3 shrink-0 text-[#7BE0FF]" />
            <span>{rt.calmRitualBtn}</span>
          </button>
        )}

        {hud.canBoard && (
          <button
            type="button"
            data-spark-burst="true"
            onClick={onBoard}
            className="landscape-hide btn-premium sheen-gold glow-crimson hidden cursor-pointer items-center gap-1 rounded-lg border border-[#FFD27D] bg-gradient-to-r from-[#C83228] via-[#DF532B] to-[#E8842E] px-2.5 py-1 text-[10px] font-black whitespace-nowrap text-[#FFF7E6] md:flex lg:text-[11px]"
          >
            <Swords className="h-3 w-3 shrink-0" />
            <span>{replaceKeyTag(t.boardBtn, bindings.board)}</span>
          </button>
        )}
      </div>

      {/* Symmetrical Single-Row Bottom Firing Console: Port | Ammo 1..7 | Swell | Stbd */}
      <div
        style={{ transform: `translateY(${((hud.crestScore - 0.5) * -3).toFixed(1)}px)` }}
        className="landscape-hud-console pointer-events-auto glass-obsidian-strong animate-panel-in flex flex-nowrap items-center justify-center gap-1.5 rounded-2xl px-2 py-1.5 transition-transform duration-150 lg:gap-2"
      >
        <button
          ref={portBtnRef}
          type="button"
          data-target-locked={portLockedReady ? 'true' : undefined}
          disabled={hud.portCooldown > 0.05}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onFire('port')}
          className={`landscape-hud-btn btn-premium font-mono-num relative min-w-[78px] shrink-0 cursor-pointer overflow-hidden rounded-xl border px-2.5 py-1.5 text-[11px] font-bold whitespace-nowrap text-[#FFF7E6] hover:border-[#FFB84D] hover:shadow-[0_0_16px_rgba(255,184,77,0.3)] disabled:opacity-65 lg:min-w-[90px] lg:px-3 lg:text-xs ${
            portLockedReady
              ? 'border-[#FFD27D] bg-gradient-to-b from-[#4B2910]/95 to-[#221208]/95 shadow-[0_0_18px_rgba(255,196,86,0.45)]'
              : 'border-[#F4C97A]/35 bg-gradient-to-b from-[#131C3F]/95 to-[#090E22]/95'
          } ${portCrestReady ? 'crest-ready-btn' : ''} ${readyFlash.port ? 'fuse-ready-flash' : ''} ${
            recoil.port ? 'btn-recoil-left' : ''
          }`}
        >
          {hud.portCooldown > 0.05 && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-[#060916]/85"
            >
              <span
                className="relative block h-full bg-gradient-to-r from-[#C85A18] via-[#FFB84D] to-[#FFF2B2]"
                style={{ width: `${portFusePct}%` }}
              >
                <span className="absolute top-1/2 -right-0.5 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-[#FFF7D6] shadow-[0_0_6px_#FFD27D]" />
              </span>
            </span>
          )}
          <span className="relative inline-flex items-center justify-center gap-1">
            {portLockedReady && <Crosshair className="h-3 w-3 shrink-0 text-[#FFD27D]" />}
            {hud.portCooldown > 0.05
              ? `${hud.portCooldown.toFixed(1)}s`
              : replaceKeyTag(t.portBtn, bindings.firePort)}
          </span>
        </button>

        <div className="flex min-w-0 flex-nowrap items-center justify-center gap-0.5 rounded-xl border border-white/10 bg-[#060A18]/90 p-0.5 lg:gap-1 lg:p-1">
          {DESKTOP_AMMO_TYPES.map((type) => {
            const active = hud.ammo === type;
            const label =
              type === 'round'
                ? replaceKeyTag(t.ammoRound, bindings.ammo1)
                : type === 'chain'
                  ? replaceKeyTag(t.ammoChain, bindings.ammo2)
                  : type === 'grape'
                    ? replaceKeyTag(t.ammoGrape, bindings.ammo3)
                    : type === 'incendiary'
                      ? replaceKeyTag(et.ammoFire, bindings.ammo4)
                      : type === 'mortar'
                        ? replaceKeyTag(et.ammoMortar, bindings.ammo5)
                        : type === 'harpoonBolt'
                          ? replaceKeyTag(et.ammoHarpoonBolt, bindings.ammo6)
                          : replaceKeyTag(et.ammoCursed, bindings.ammo7);
            const tip =
              type === 'round'
                ? et.tipRound
                : type === 'chain'
                  ? et.tipChain
                  : type === 'grape'
                    ? et.tipGrape
                    : type === 'incendiary'
                      ? et.tipFire
                      : type === 'mortar'
                        ? et.tipMortar
                        : type === 'harpoonBolt'
                          ? et.tipHarpoonBolt
                          : et.tipCursed;
            const activeClasses =
              type === 'incendiary'
                ? 'bg-gradient-to-b from-[#DF6520] to-[#A62916] text-[#FFF7E6] glow-crimson'
                : type === 'mortar'
                  ? 'bg-gradient-to-b from-[#C87624] to-[#8C3616] text-[#FFF7E6] glow-amber'
                  : type === 'harpoonBolt'
                    ? 'bg-gradient-to-b from-[#1E8A8C] to-[#114A5E] text-[#E6FFFC] shadow-[0_0_14px_rgba(92,232,216,0.45)]'
                    : type === 'cursed'
                      ? 'bg-gradient-to-b from-[#8A3EC8] to-[#4A1C7C] text-[#F9EEFF] shadow-[0_0_14px_rgba(199,125,255,0.5)]'
                      : 'bg-gradient-to-b from-[#D9432F] to-[#A6221B] text-[#FFF7E6] glow-crimson';
            return (
              <button
                key={type}
                type="button"
                data-testid={`ammo-${type}-btn`}
                aria-pressed={active}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => onSelectAmmo(type)}
                className={`hud-tip-host landscape-hud-btn btn-premium cursor-pointer rounded-lg px-1.5 py-1 text-[10.5px] font-bold whitespace-nowrap lg:px-2 lg:py-1.5 lg:text-xs ${
                  active ? activeClasses : 'text-[#D7CEBE] hover:bg-[#17224B]/80 hover:text-white'
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  {colorblindMode && (
                    <span
                      data-testid={`colorblind-ammo-shape-${type}`}
                      aria-hidden="true"
                      className="font-mono-num text-[10px] leading-none text-[#FFE082]"
                    >
                      {getColorblindAmmoShape(type)}
                    </span>
                  )}
                  {type === 'incendiary' && <Flame className="hidden h-3 w-3 text-[#FFB84D] lg:inline" />}
                  {type === 'mortar' && <Bomb className="hidden h-3 w-3 text-[#FFD27D] lg:inline" />}
                  {type === 'harpoonBolt' && <Anchor className="hidden h-3 w-3 text-[#7BE0FF] lg:inline" />}
                  {type === 'cursed' && <Sparkles className="hidden h-3 w-3 text-[#D99BFF] lg:inline" />}
                  {label}
                </span>
                <span className="hud-tooltip">{tip}</span>
              </button>
            );
          })}
        </div>

        {/* Swell Crest Meter */}
        <div className="flex w-[66px] shrink-0 flex-col gap-0.5 px-1 lg:w-[88px] lg:px-1.5">
          <div className="flex items-center justify-between text-[10px] font-bold lg:text-[11px]">
            <span className={hud.crestReady ? 'text-[#FFB84D]' : 'text-[#D7CEBE]'}>{t.swell}</span>
            <span className="font-mono-num text-[#FFF7E6]">{Math.round(hud.crestScore * 100)}%</span>
          </div>
          <div className="ui-rope-track h-1.5 w-full overflow-hidden rounded-full p-[1px] ring-1 ring-white/10 lg:h-2">
            <div
              className={`h-full rounded-full transition-all duration-150 ${
                hud.crestReady
                  ? 'bg-gradient-to-r from-[#FF9838] to-[#FFE082] shadow-[0_0_10px_#FFB84D]'
                  : 'bg-gradient-to-r from-[#3D76C4] to-[#7CC4FF]'
              }`}
              style={{ width: `${Math.round(hud.crestScore * 100)}%` }}
            />
          </div>
        </div>

        <button
          ref={stbdBtnRef}
          type="button"
          data-target-locked={stbdLockedReady ? 'true' : undefined}
          disabled={hud.stbdCooldown > 0.05}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onFire('starboard')}
          className={`landscape-hud-btn btn-premium font-mono-num relative min-w-[78px] shrink-0 cursor-pointer overflow-hidden rounded-xl border px-2.5 py-1.5 text-[11px] font-bold whitespace-nowrap text-[#FFF7E6] hover:border-[#FFB84D] hover:shadow-[0_0_16px_rgba(255,184,77,0.3)] disabled:opacity-65 lg:min-w-[90px] lg:px-3 lg:text-xs ${
            stbdLockedReady
              ? 'border-[#FFD27D] bg-gradient-to-b from-[#4B2910]/95 to-[#221208]/95 shadow-[0_0_18px_rgba(255,196,86,0.45)]'
              : 'border-[#F4C97A]/35 bg-gradient-to-b from-[#131C3F]/95 to-[#090E22]/95'
          } ${stbdCrestReady ? 'crest-ready-btn' : ''} ${readyFlash.stbd ? 'fuse-ready-flash' : ''} ${
            recoil.stbd ? 'btn-recoil-right' : ''
          }`}
        >
          {hud.stbdCooldown > 0.05 && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-[#060916]/85"
            >
              <span
                className="relative block h-full bg-gradient-to-r from-[#C85A18] via-[#FFB84D] to-[#FFF2B2]"
                style={{ width: `${stbdFusePct}%` }}
              >
                <span className="absolute top-1/2 -right-0.5 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-[#FFF7D6] shadow-[0_0_6px_#FFD27D]" />
              </span>
            </span>
          )}
          <span className="relative inline-flex items-center justify-center gap-1">
            {stbdLockedReady && <Crosshair className="h-3 w-3 shrink-0 text-[#FFD27D]" />}
            {hud.stbdCooldown > 0.05
              ? `${hud.stbdCooldown.toFixed(1)}s`
              : replaceKeyTag(t.stbdBtn, bindings.fireStbd)}
          </span>
        </button>
      </div>
    </div>
  );
});
