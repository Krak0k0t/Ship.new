import type { MinimalStorage } from './campaign';

export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';

export interface GraphicsPresetSpec {
  id: GraphicsQuality;
  pixelRatioCap: number;
  shadows: boolean;
  shadowMapSize: number;
  bloomEnabled: boolean;
  godRays: boolean;
  motesCount: number;
  seaSegments: number;
  debrisVisible: boolean;
  swellMultiplier: number;
  speedSprayCount: number;
  lighthouseBeams: number;
  stormFrontEnabled: boolean;
  stormFrontRainEnabled: boolean;
  blockadeFlashesEnabled: boolean;
}

export const GRAPHICS_QUALITY_IDS: GraphicsQuality[] = ['low', 'medium', 'high', 'ultra'];

export const GRAPHICS_PRESETS: Record<GraphicsQuality, GraphicsPresetSpec> = {
  low: {
    id: 'low',
    pixelRatioCap: 1.0,
    shadows: false,
    shadowMapSize: 512,
    bloomEnabled: false,
    godRays: false,
    motesCount: 0,
    seaSegments: 64,
    debrisVisible: false,
    swellMultiplier: 1,
    speedSprayCount: 30,
    lighthouseBeams: 0,
    stormFrontEnabled: false,
    stormFrontRainEnabled: false,
    blockadeFlashesEnabled: false,
  },
  medium: {
    id: 'medium',
    pixelRatioCap: 1.15,
    shadows: true,
    shadowMapSize: 1024,
    bloomEnabled: true,
    godRays: false,
    motesCount: 64,
    seaSegments: 88,
    debrisVisible: true,
    swellMultiplier: 2,
    speedSprayCount: 60,
    lighthouseBeams: 1,
    stormFrontEnabled: true,
    stormFrontRainEnabled: false,
    blockadeFlashesEnabled: false,
  },
  high: {
    id: 'high',
    pixelRatioCap: 1.5,
    shadows: true,
    shadowMapSize: 2048,
    bloomEnabled: true,
    godRays: true,
    motesCount: 140,
    seaSegments: 120,
    debrisVisible: true,
    swellMultiplier: 3,
    speedSprayCount: 80,
    lighthouseBeams: 2,
    stormFrontEnabled: true,
    stormFrontRainEnabled: false,
    blockadeFlashesEnabled: true,
  },
  ultra: {
    id: 'ultra',
    pixelRatioCap: 2.0,
    shadows: true,
    shadowMapSize: 2048,
    bloomEnabled: true,
    godRays: true,
    motesCount: 240,
    seaSegments: 144,
    debrisVisible: true,
    swellMultiplier: 5,
    speedSprayCount: 100,
    lighthouseBeams: 3,
    stormFrontEnabled: true,
    stormFrontRainEnabled: true,
    blockadeFlashesEnabled: true,
  },
};

export function shouldUseComposer(options: {
  hasComposer: boolean;
  isSoftwareGl: boolean;
  bloomEnabled: boolean;
  smaaEnabled: boolean;
}): boolean {
  return (
    options.hasComposer &&
    !options.isSoftwareGl &&
    (options.bloomEnabled || options.smaaEnabled)
  );
}

export function shouldRunDynamicResolution(
  quality: GraphicsQuality,
  isSoftwareGl: boolean,
): boolean {
  return !isSoftwareGl && quality !== 'low';
}

export function computeEffectivePixelRatio(
  quality: GraphicsQuality,
  devicePixelRatio: number,
  drsScale: number,
  isMobile: boolean,
  isSoftwareGl: boolean,
): number {
  if (isSoftwareGl) return 1;
  const preset = GRAPHICS_PRESETS[quality] ?? GRAPHICS_PRESETS.high;
  const prCap = isMobile ? Math.min(preset.pixelRatioCap, 1.5) : preset.pixelRatioCap;
  const dpr = Math.max(0.5, Number.isFinite(devicePixelRatio) ? devicePixelRatio : 1);
  const scale = quality === 'low' ? 1 : drsScale;
  return Math.min(dpr, prCap) * scale;
}

export function computeSeaMeshAnchorInto(
  shipX: number,
  shipZ: number,
  quality: GraphicsQuality,
  meshSize: number,
  segments: number,
  out: { x: number; z: number },
): { x: number; z: number } {
  if (quality !== 'low' || segments <= 0 || meshSize <= 0) {
    out.x = shipX;
    out.z = shipZ;
    return out;
  }
  const step = meshSize / segments;
  out.x = Math.round(shipX / step) * step;
  out.z = Math.round(shipZ / step) * step;
  return out;
}

export function computeSeaMeshAnchor(
  shipX: number,
  shipZ: number,
  quality: GraphicsQuality,
  meshSize: number,
  segments: number,
): { x: number; z: number } {
  return computeSeaMeshAnchorInto(shipX, shipZ, quality, meshSize, segments, { x: 0, z: 0 });
}

export type KeybindAction =
  | 'steerPort'
  | 'steerStbd'
  | 'sailUp'
  | 'sailDown'
  | 'firePort'
  | 'fireStbd'
  | 'fireBoth'
  | 'surge'
  | 'harpoon'
  | 'smoke'
  | 'stormWake'
  | 'dropMine'
  | 'board'
  | 'interact'
  | 'ammo1'
  | 'ammo2'
  | 'ammo3'
  | 'ammo4'
  | 'ammo5'
  | 'ammo6'
  | 'ammo7'
  | 'pause';

export const KEYBIND_ACTIONS: KeybindAction[] = [
  'steerPort',
  'steerStbd',
  'sailUp',
  'sailDown',
  'firePort',
  'fireStbd',
  'fireBoth',
  'surge',
  'harpoon',
  'smoke',
  'stormWake',
  'dropMine',
  'board',
  'interact',
  'ammo1',
  'ammo2',
  'ammo3',
  'ammo4',
  'ammo5',
  'ammo6',
  'ammo7',
  'pause',
];

export type KeyBindings = Record<KeybindAction, string>;

export const DEFAULT_KEY_BINDINGS: KeyBindings = {
  steerPort: 'KeyA',
  steerStbd: 'KeyD',
  sailUp: 'KeyW',
  sailDown: 'KeyS',
  firePort: 'KeyQ',
  fireStbd: 'KeyE',
  fireBoth: 'Space',
  surge: 'Mouse2',
  harpoon: 'KeyR',
  smoke: 'KeyC',
  stormWake: 'KeyX',
  dropMine: 'KeyF',
  board: 'KeyB',
  interact: 'KeyG',
  ammo1: 'Digit1',
  ammo2: 'Digit2',
  ammo3: 'Digit3',
  ammo4: 'Digit4',
  ammo5: 'Digit5',
  ammo6: 'Digit6',
  ammo7: 'Digit7',
  pause: 'Escape',
};

export type UiScaleMode = 'compact' | 'normal' | 'large';
export const UI_SCALE_MODES: UiScaleMode[] = ['compact', 'normal', 'large'];

export interface GameSettings {
  graphicsQuality: GraphicsQuality;
  masterVolume: number;
  uiScale: UiScaleMode;
  colorblindMode: boolean;
  reduceEffects: boolean;
  bindings: KeyBindings;
}

export function createDefaultSettings(): GameSettings {
  return {
    graphicsQuality: 'high',
    masterVolume: 0.72,
    uiScale: 'normal',
    colorblindMode: false,
    reduceEffects: false,
    bindings: { ...DEFAULT_KEY_BINDINGS },
  };
}

export function formatBindingLabel(code: string): string {
  if (code === 'Mouse0') return 'LMB';
  if (code === 'Mouse1') return 'MMB';
  if (code === 'Mouse2') return 'RMB';
  if (code === 'Space') return 'Space';
  if (code === 'Escape') return 'Esc';
  if (code === 'ShiftLeft' || code === 'ShiftRight') return 'Shift';
  if (code === 'ArrowUp') return '↑';
  if (code === 'ArrowDown') return '↓';
  if (code === 'ArrowLeft') return '←';
  if (code === 'ArrowRight') return '→';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  return code;
}

export function rebindAction(
  bindings: KeyBindings,
  action: KeybindAction,
  newCode: string,
): KeyBindings {
  const prevCode = bindings[action];
  if (prevCode === newCode) return bindings;
  const next: KeyBindings = { ...bindings, [action]: newCode };
  // Swap cleanly if another action already uses this key so nothing becomes unbound
  for (const k of KEYBIND_ACTIONS) {
    if (k !== action && bindings[k] === newCode) {
      next[k] = prevCode;
    }
  }
  return next;
}

export function matchActionCode(
  bindings: KeyBindings,
  code: string,
): KeybindAction | null {
  for (const action of KEYBIND_ACTIONS) {
    if (bindings[action] === code) return action;
  }
  return null;
}

export interface GameplayKeyGuardContext {
  mode: 'title' | 'playing' | 'paused' | 'victory' | 'defeat';
  modalOpen: boolean;
  isFormControl: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
}

export interface GameplayKeyDecision {
  handle: boolean;
  preventDefault: boolean;
  mapped: KeybindAction | null;
}

const FALLBACK_GAMEPLAY_CODES = new Set([
  'KeyF',
  'KeyG',
  'KeyP',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ShiftLeft',
  'ShiftRight',
]);

const SCROLL_AND_HOTKEY_GUARD_CODES = new Set([
  'Space',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'KeyQ',
  'KeyE',
]);

export function shouldCaptureGameplayKey(
  bindings: KeyBindings,
  code: string,
  ctx: GameplayKeyGuardContext,
): GameplayKeyDecision {
  if (ctx.modalOpen || ctx.isFormControl || ctx.ctrlKey || ctx.metaKey || ctx.altKey) {
    return { handle: false, preventDefault: false, mapped: null };
  }

  const mapped = matchActionCode(bindings, code);
  const shouldGuardDefault =
    mapped !== null ||
    SCROLL_AND_HOTKEY_GUARD_CODES.has(code) ||
    FALLBACK_GAMEPLAY_CODES.has(code);

  if (ctx.mode === 'title') {
    const startHit = code === 'Enter' || code === 'Space';
    return {
      handle: startHit,
      preventDefault: startHit || shouldGuardDefault,
      mapped: null,
    };
  }

  const isPauseKey = mapped === 'pause' || code === 'Escape' || code === 'KeyP';

  if (ctx.mode === 'paused') {
    return {
      handle: isPauseKey,
      preventDefault: isPauseKey || shouldGuardDefault,
      mapped: isPauseKey ? mapped : null,
    };
  }

  if (ctx.mode !== 'playing') {
    return {
      handle: false,
      preventDefault: shouldGuardDefault,
      mapped: null,
    };
  }

  if (mapped !== null || FALLBACK_GAMEPLAY_CODES.has(code)) {
    return { handle: true, preventDefault: true, mapped };
  }

  return { handle: false, preventDefault: false, mapped: null };
}

const SETTINGS_STORAGE_KEY = 'black_pennant_settings_v1';

function getStorage(storage?: MinimalStorage): MinimalStorage | null {
  if (storage) return storage;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function isValidGraphics(v: unknown): v is GraphicsQuality {
  return v === 'low' || v === 'medium' || v === 'high' || v === 'ultra';
}

function isValidUiScale(v: unknown): v is UiScaleMode {
  return v === 'compact' || v === 'normal' || v === 'large';
}

export function loadGameSettings(storage?: MinimalStorage): GameSettings {
  const store = getStorage(storage);
  if (!store) return createDefaultSettings();
  try {
    const raw = store.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return createDefaultSettings();
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    const def = createDefaultSettings();
    const bindings: KeyBindings = { ...def.bindings };
    if (parsed.bindings && typeof parsed.bindings === 'object') {
      for (const action of KEYBIND_ACTIONS) {
        const val = (parsed.bindings as Record<string, unknown>)[action];
        if (typeof val === 'string' && val.length > 0 && val.length <= 24) {
          bindings[action] = val;
        }
      }
    }
    return {
      graphicsQuality: isValidGraphics(parsed.graphicsQuality)
        ? parsed.graphicsQuality
        : def.graphicsQuality,
      masterVolume:
        typeof parsed.masterVolume === 'number' && Number.isFinite(parsed.masterVolume)
          ? Math.max(0, Math.min(1, parsed.masterVolume))
          : def.masterVolume,
      uiScale: isValidUiScale(parsed.uiScale) ? parsed.uiScale : def.uiScale,
      colorblindMode:
        typeof parsed.colorblindMode === 'boolean'
          ? parsed.colorblindMode
          : def.colorblindMode,
      reduceEffects:
        typeof parsed.reduceEffects === 'boolean'
          ? parsed.reduceEffects
          : def.reduceEffects,
      bindings,
    };
  } catch {
    return createDefaultSettings();
  }
}

export function saveGameSettings(settings: GameSettings, storage?: MinimalStorage): void {
  const store = getStorage(storage);
  if (!store) return;
  try {
    store.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota / privacy errors
  }
}
