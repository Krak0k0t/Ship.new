export type MusicTrackId =
  | 'scarletDrums'
  | 'krigIHavet'
  | 'leviathan'
  | 'varAraVarPlikt'
  | 'aquaticAssault'
  | 'battleAtGates';

export interface MusicTrackSpec {
  id: MusicTrackId;
  filename: string;
  titleKey:
    | 'trackScarletTitle'
    | 'trackKrigTitle'
    | 'trackLeviathanTitle'
    | 'trackHonorTitle'
    | 'trackAquaticTitle'
    | 'trackGatesTitle';
  situationKey:
    | 'trackScarletSit'
    | 'trackKrigSit'
    | 'trackLeviathanSit'
    | 'trackHonorSit'
    | 'trackAquaticSit'
    | 'trackGatesSit';
  defaultTitle: string;
  defaultSituation: string;
  mood: 'raid' | 'skirmish' | 'abyss' | 'watch' | 'storm' | 'siege';
}

export const DEFAULT_SUBDUED_MUSIC_VOLUME = 0.28;

export const MUSIC_TRACKS: MusicTrackSpec[] = [
  {
    id: 'scarletDrums',
    filename: 'drums_of_the_scarlet_witch.ogg',
    titleKey: 'trackScarletTitle',
    situationKey: 'trackScarletSit',
    defaultTitle: 'Scarlet Witch’s War Drums',
    defaultSituation: 'Dusk Raid & Ritual Waters',
    mood: 'raid',
  },
  {
    id: 'krigIHavet',
    filename: 'krig_i_havet.ogg',
    titleKey: 'trackKrigTitle',
    situationKey: 'trackKrigSit',
    defaultTitle: 'Tempest of the Northern Sea',
    defaultSituation: 'Open-Sea Broadside Skirmish',
    mood: 'skirmish',
  },
  {
    id: 'leviathan',
    filename: 'leviathan.ogg',
    titleKey: 'trackLeviathanTitle',
    situationKey: 'trackLeviathanSit',
    defaultTitle: 'Awakening of the Leviathan',
    defaultSituation: 'Abyssal Trench & Kraken Hunt',
    mood: 'abyss',
  },
  {
    id: 'varAraVarPlikt',
    filename: 'var_ara_var_plikt.ogg',
    titleKey: 'trackHonorTitle',
    situationKey: 'trackHonorSit',
    defaultTitle: 'Our Honor, Our Duty',
    defaultSituation: 'Twilight Armada & Flagship Watch',
    mood: 'watch',
  },
  {
    id: 'aquaticAssault',
    filename: 'aquatic_assault_theme.ogg',
    titleKey: 'trackAquaticTitle',
    situationKey: 'trackAquaticSit',
    defaultTitle: 'Stormbreaker Assault',
    defaultSituation: 'Squall Charge & Wave Surge',
    mood: 'storm',
  },
  {
    id: 'battleAtGates',
    filename: 'battle_at_the_gates.ogg',
    titleKey: 'trackGatesTitle',
    situationKey: 'trackGatesSit',
    defaultTitle: 'Siege at the Sea Gates',
    defaultSituation: 'Fortress Battery & Final Stand',
    mood: 'siege',
  },
];

export interface MusicCarouselState {
  currentIndex: number;
  playing: boolean;
  musicVolume: number;
  availableCount: number;
  hasAudioFiles: boolean;
  blockedByAutoplay: boolean;
}

export function clampMusicVolume(vol: number): number {
  if (!Number.isFinite(vol)) return DEFAULT_SUBDUED_MUSIC_VOLUME;
  return Math.max(0, Math.min(1, vol));
}

export function stepCarouselIndex(
  current: number,
  delta: number,
  total: number = MUSIC_TRACKS.length,
): number {
  if (total <= 0) return 0;
  const normalized = ((Math.trunc(current) + Math.trunc(delta)) % total + total) % total;
  return normalized;
}

export function buildTrackAudioUrl(filename: string): string {
  const baseUrl =
    (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? './';
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  return `${normalizedBase}music/${encodeURIComponent(filename)}`;
}

declare const __AVAILABLE_MUSIC_FILES__: string[] | undefined;

export function getInstalledMusicFiles(override?: readonly string[]): string[] {
  if (override) return [...override];
  try {
    if (typeof __AVAILABLE_MUSIC_FILES__ !== 'undefined' && Array.isArray(__AVAILABLE_MUSIC_FILES__)) {
      return __AVAILABLE_MUSIC_FILES__.filter((x): x is string => typeof x === 'string');
    }
  } catch {
    // Fallback for unit-test runtimes where Vite `define` does not run
  }
  const g = globalThis as { __AVAILABLE_MUSIC_FILES__?: unknown };
  if (Array.isArray(g.__AVAILABLE_MUSIC_FILES__)) {
    return g.__AVAILABLE_MUSIC_FILES__.filter((x): x is string => typeof x === 'string');
  }
  return [];
}

export function getMp3CompanionFilename(oggFilename: string): string {
  return oggFilename.replace(/\.ogg$/i, '.mp3');
}

export function resolvePlayableTrackFilename(
  trackFilename: string,
  availableFiles: readonly string[],
  preferMp3: boolean = false,
): string | null {
  const mp3Filename = getMp3CompanionFilename(trackFilename);
  const hasOgg = availableFiles.includes(trackFilename);
  const hasMp3 = availableFiles.includes(mp3Filename);
  if (preferMp3) {
    if (hasMp3) return mp3Filename;
    if (hasOgg) return trackFilename;
    return null;
  }
  if (hasOgg) return trackFilename;
  if (hasMp3) return mp3Filename;
  return null;
}

export function resolvePlayableTrackUrls(
  trackFilename: string,
  availableFiles: readonly string[],
  preferMp3: boolean = false,
): string[] {
  const mp3Filename = getMp3CompanionFilename(trackFilename);
  const hasOgg = availableFiles.includes(trackFilename);
  const hasMp3 = availableFiles.includes(mp3Filename);
  const ordered: string[] = [];
  if (preferMp3) {
    if (hasMp3) ordered.push(mp3Filename);
    if (hasOgg) ordered.push(trackFilename);
  } else {
    if (hasOgg) ordered.push(trackFilename);
    if (hasMp3) ordered.push(mp3Filename);
  }
  return ordered.map((f) => buildTrackAudioUrl(f));
}

export function isTrackAvailable(
  track: MusicTrackSpec,
  availableFiles: readonly string[],
): boolean {
  return (
    availableFiles.includes(track.filename) ||
    availableFiles.includes(getMp3CompanionFilename(track.filename))
  );
}

export function findNextCarouselIndex(
  current: number,
  delta: number,
  availableFiles: readonly string[],
  tracks: readonly MusicTrackSpec[] = MUSIC_TRACKS,
): number {
  if (tracks.length === 0) return 0;
  const dir = delta >= 0 ? 1 : -1;
  if (availableFiles.length === 0) {
    return stepCarouselIndex(current, dir, tracks.length);
  }
  for (let step = 1; step <= tracks.length; step += 1) {
    const candidate = stepCarouselIndex(current, dir * step, tracks.length);
    if (isTrackAvailable(tracks[candidate], availableFiles)) {
      return candidate;
    }
  }
  return stepCarouselIndex(current, dir, tracks.length);
}

export function pickInitialTrackIndex(
  availableFiles: readonly string[],
  tracks: readonly MusicTrackSpec[] = MUSIC_TRACKS,
  randomValue: number = Math.random(),
): number {
  if (tracks.length === 0) return 0;
  const availableIndices: number[] = [];
  if (availableFiles.length > 0) {
    for (let i = 0; i < tracks.length; i += 1) {
      if (isTrackAvailable(tracks[i], availableFiles)) {
        availableIndices.push(i);
      }
    }
  }
  const pool =
    availableIndices.length > 0
      ? availableIndices
      : tracks.map((_t, idx) => idx);
  const safeRand = Number.isFinite(randomValue)
    ? Math.max(0, Math.min(0.9999999, randomValue))
    : 0;
  return pool[Math.floor(safeRand * pool.length)];
}

