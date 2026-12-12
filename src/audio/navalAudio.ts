import { Howl, Howler } from 'howler';
import {
  DEFAULT_SUBDUED_MUSIC_VOLUME,
  MUSIC_TRACKS,
  clampMusicVolume,
  findNextCarouselIndex,
  getInstalledMusicFiles,
  pickInitialTrackIndex,
  resolvePlayableTrackUrls,
  type MusicCarouselState,
} from '../game/musicCatalog';

export type MusicCondition = 'title' | 'cruising' | 'combat' | 'storm';

export class NavalAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private seaGain: GainNode | null = null;
  private seaFilter: BiquadFilterNode | null = null;
  private seaSource: AudioBufferSourceNode | null = null;
  private stateChangeHandler: (() => void) | null = null;
  private muted = false;
  private volumeLevel = 0.72;
  private lastHoverAt = 0;
  private lastRustleAt = 0;

  // Howler.js HTML5 Streaming Soundtrack Carousel (dual .ogg + .mp3 fallback)
  private availableFiles: string[] = getInstalledMusicFiles();
  private activeHowl: Howl | null = null;
  private activeSoundId: number | null = null;
  private loadedTrackIndex = -1;
  private currentTrackIndex = 0;
  private musicVolume = DEFAULT_SUBDUED_MUSIC_VOLUME;
  private musicPlaying = false;
  private userPausedMusic = false;
  private autoplayBlocked = false;
  private playPendingSince = 0;
  private forceMp3Fallback = false;
  private oggSupportedCache: boolean | null = null;
  private disposed = false;
  private gestureAttached = false;
  private boundGestureUnlock: ((ev: Event) => void) | null = null;
  private musicListeners = new Set<(state: MusicCarouselState) => void>();
  private bossSilenceUntilMs = 0;
  private musicDynamicGain = 1;
  private silenceRestoreTimer: number | null = null;
  private sharedNoiseBuffer: AudioBuffer | null = null;
  private cachedPreCrackleBuffer: AudioBuffer | null = null;
  private cachedThunderClapBuffer: AudioBuffer | null = null;

  constructor() {
    this.initMusicCarousel();
  }

  private supportsOggAudio(): boolean {
    if (this.forceMp3Fallback) return false;
    if (this.oggSupportedCache !== null) return this.oggSupportedCache;
    if (typeof Audio === 'undefined') {
      this.oggSupportedCache = true;
      return true;
    }
    try {
      const probe = new Audio();
      const canOpus = probe.canPlayType('audio/ogg; codecs="opus"');
      const canVorbis = probe.canPlayType('audio/ogg; codecs="vorbis"');
      const canOgg = probe.canPlayType('audio/ogg');
      this.oggSupportedCache =
        canOpus === 'probably' ||
        canVorbis === 'probably' ||
        canOgg === 'probably' ||
        canOgg === 'maybe';
      return this.oggSupportedCache;
    } catch {
      this.oggSupportedCache = false;
      return false;
    }
  }

  private initMusicCarousel(): void {
    if (typeof window === 'undefined') return;
    Howler.autoUnlock = true;
    Howler.html5PoolSize = 20;
    if (!this.supportsOggAudio()) {
      this.forceMp3Fallback = true;
    }
    this.currentTrackIndex = pickInitialTrackIndex(this.availableFiles);

    this.attachAutoplayUnlockListeners();
    if (this.availableFiles.length > 0) {
      const hasActivation =
        typeof navigator !== 'undefined' &&
        (navigator as { userActivation?: { hasBeenActive?: boolean } }).userActivation
          ?.hasBeenActive === true;
      // Only preload/autoplay HTML5 audio immediately when browser user activation already exists;
      // otherwise initialize the Howl shell without preloading so Howler does not exhaust/warn on
      // an empty HTML5 audio pool before the first click/tap/keypress.
      this.loadTrack(this.currentTrackIndex, hasActivation, hasActivation);
    }
  }

  private ensureAudioContext(): boolean {
    if (typeof window === 'undefined' || this.disposed) return false;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
      console.log('[NavalAudio] AudioContext created, state:', this.ctx.state);
      this.stateChangeHandler = () => {
        if (this.ctx && !this.disposed) {
          console.log('[NavalAudio] AudioContext state:', this.ctx.state);
        }
      };
      this.ctx.addEventListener('statechange', this.stateChangeHandler);
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volumeLevel;
      this.masterGain.connect(this.ctx.destination);

      this.startSeaBed();
    }
    return true;
  }

  private async resumeAudioContext(reason: string): Promise<void> {
    if (!this.ctx || this.disposed) return;
    console.log(`[NavalAudio] AudioContext state (${reason}):`, this.ctx.state);
    if (this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch (err) {
        console.warn(`[NavalAudio] AudioContext resume failed (${reason}):`, err);
      }
      if (this.ctx && !this.disposed) {
        console.log(`[NavalAudio] AudioContext state after resume (${reason}):`, this.ctx.state);
      }
    }
  }

  private attachAutoplayUnlockListeners(): void {
    if (this.gestureAttached || typeof window === 'undefined') return;
    this.gestureAttached = true;
    const onGesture = (ev: Event) => {
      if (this.disposed) {
        this.removeAutoplayUnlockListeners();
        return;
      }
      const targetEl = ev.target instanceof Element ? ev.target : null;
      const isTransportBtn = Boolean(
        targetEl?.closest(
          '[data-testid="soundtrack-play-btn"], [data-testid="soundtrack-next-btn"], [data-testid="soundtrack-prev-btn"], [data-testid="controls-music-play-btn"], [data-testid="controls-music-next-btn"], [data-testid="controls-music-prev-btn"], [data-testid="hud-soundtrack-play-btn"], [data-testid="hud-soundtrack-next-btn"], [data-testid="hud-soundtrack-prev-btn"]',
        ),
      );

      if (Howler.ctx && Howler.ctx.state === 'suspended') {
        void Howler.ctx.resume().catch(() => {});
      }

      if (this.ensureAudioContext() && this.ctx) {
        if (this.ctx.state === 'suspended') {
          void this.resumeAudioContext(`gesture:${ev.type}`);
        }
      }

      // Only trigger HTML5 audio.play() inside universally trusted W3C activation events
      // (click, touchend, keydown) so pointerdown/pointerup never fail and stall Howl.playing().
      const isActivationEvent =
        ev.type === 'click' || ev.type === 'touchend' || ev.type === 'keydown';

      if (
        isActivationEvent &&
        !isTransportBtn &&
        !this.musicPlaying &&
        !this.userPausedMusic &&
        this.availableFiles.length > 0
      ) {
        this.autoplayBlocked = false;
        this.resumeOrStartMusic();
      }
    };
    this.boundGestureUnlock = onGesture;
    // Bubble phase on window ensures Howler's document capture-phase unlock runs first and populates _html5AudioPool.
    window.addEventListener('click', onGesture, { capture: false, passive: true });
    window.addEventListener('touchend', onGesture, { capture: false, passive: true });
    window.addEventListener('keydown', onGesture, { capture: false, passive: true });
  }

  private removeAutoplayUnlockListeners(): void {
    if (!this.gestureAttached || !this.boundGestureUnlock || typeof window === 'undefined') return;
    window.removeEventListener('click', this.boundGestureUnlock, { capture: false });
    window.removeEventListener('touchend', this.boundGestureUnlock, { capture: false });
    window.removeEventListener('keydown', this.boundGestureUnlock, { capture: false });
    this.boundGestureUnlock = null;
    this.gestureAttached = false;
  }

  private computeHtmlMusicVolume(): number {
    if (this.muted || this.musicVolume <= 0) return 0;
    if (Date.now() < this.bossSilenceUntilMs) return 0;
    return Math.max(
      0,
      Math.min(1, this.volumeLevel * Math.pow(this.musicVolume, 0.5) * 0.92 * this.musicDynamicGain),
    );
  }

  private applyMusicVolume(): void {
    if (!this.activeHowl) return;
    this.activeHowl.mute(this.muted);
    this.activeHowl.volume(this.computeHtmlMusicVolume());
  }

  private unloadActiveHowl(): void {
    if (this.activeHowl) {
      try {
        this.activeHowl.stop();
        this.activeHowl.unload();
      } catch {
        // ignore cleanup error
      }
      this.activeHowl = null;
    }
    this.activeSoundId = null;
    this.loadedTrackIndex = -1;
  }

  private loadTrack(index: number, autoPlay: boolean, preload = true): void {
    const safeIdx = ((index % MUSIC_TRACKS.length) + MUSIC_TRACKS.length) % MUSIC_TRACKS.length;
    this.currentTrackIndex = safeIdx;
    this.unloadActiveHowl();
    this.musicPlaying = false;

    const track = MUSIC_TRACKS[safeIdx];
    const urls = resolvePlayableTrackUrls(
      track.filename,
      this.availableFiles,
      this.forceMp3Fallback || !this.supportsOggAudio(),
    );

    if (urls.length === 0) {
      this.notifyMusicListeners();
      return;
    }

    const howl = new Howl({
      src: urls,
      html5: true,
      preload,
      loop: false,
      mute: this.muted,
      volume: this.computeHtmlMusicVolume(),
      onplay: () => {
        if (this.disposed || this.activeHowl !== howl) return;
        this.musicPlaying = true;
        this.playPendingSince = 0;
        this.autoplayBlocked = false;
        console.log(
          '[NavalAudio] Playing music track:',
          track.filename,
          '| AudioContext state:',
          this.ctx?.state ?? 'uninitialized',
        );
        if (this.musicPlaying && (!this.ctx || this.ctx.state === 'running')) {
          this.removeAutoplayUnlockListeners();
        }
        this.notifyMusicListeners();
      },
      onpause: () => {
        if (this.disposed || this.activeHowl !== howl) return;
        this.musicPlaying = false;
        this.playPendingSince = 0;
        this.notifyMusicListeners();
      },
      onstop: () => {
        if (this.disposed || this.activeHowl !== howl) return;
        this.musicPlaying = false;
        this.playPendingSince = 0;
        this.notifyMusicListeners();
      },
      onend: () => {
        if (this.disposed || this.activeHowl !== howl || this.userPausedMusic) return;
        this.musicPlaying = false;
        this.playPendingSince = 0;
        this.nextMusicTrack();
      },
      onloaderror: (_id, err) => {
        console.error('[NavalAudio] Music load error:', track.filename, urls, err);
        if (this.disposed || this.activeHowl !== howl) return;
        this.musicPlaying = false;
        this.playPendingSince = 0;
        this.notifyMusicListeners();
      },
      onplayerror: (_id, err) => {
        console.warn('[NavalAudio] Music play blocked/error, waiting for gesture:', track.filename, err);
        if (this.disposed || this.activeHowl !== howl) return;
        try {
          howl.stop();
        } catch {
          // ignore
        }
        this.activeSoundId = null;
        this.autoplayBlocked = true;
        this.musicPlaying = false;
        this.playPendingSince = 0;
        this.attachAutoplayUnlockListeners();
        this.notifyMusicListeners();
      },
    });

    this.activeHowl = howl;
    this.loadedTrackIndex = safeIdx;
    this.notifyMusicListeners();

    if (autoPlay && !this.userPausedMusic) {
      this.playPendingSince = typeof performance !== 'undefined' ? performance.now() : Date.now();
      this.activeSoundId = howl.play();
    }
  }

  private isHowlerHtml5Ready(): boolean {
    const h = Howler as unknown as { _html5AudioPool?: unknown[]; _audioUnlocked?: boolean };
    return Boolean(h._audioUnlocked) || (Array.isArray(h._html5AudioPool) && h._html5AudioPool.length > 0);
  }

  private resumeOrStartMusic(): void {
    if (this.disposed || this.userPausedMusic || this.availableFiles.length === 0) return;

    if (!this.activeHowl || this.loadedTrackIndex !== this.currentTrackIndex) {
      this.loadTrack(this.currentTrackIndex, true);
      return;
    }

    if (this.activeHowl.state() === 'unloaded') {
      if (!this.isHowlerHtml5Ready()) return;
      this.activeHowl.load();
    }

    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const pendingTimedOut = this.playPendingSince > 0 && nowMs - this.playPendingSince > 400;

    if (!this.musicPlaying && (this.autoplayBlocked || !this.activeHowl.playing() || pendingTimedOut)) {
      if (this.activeHowl.playing() && !this.musicPlaying) {
        try {
          this.activeHowl.stop();
        } catch {
          // ignore
        }
        this.activeSoundId = null;
      }
      this.applyMusicVolume();
      this.playPendingSince = nowMs;
      this.activeSoundId = this.activeHowl.play(this.activeSoundId ?? undefined);
    }
  }

  public getMusicState(): MusicCarouselState {
    return {
      currentIndex: this.currentTrackIndex,
      playing: this.musicPlaying,
      musicVolume: this.musicVolume,
      availableCount: this.availableFiles.length,
      hasAudioFiles: this.availableFiles.length > 0,
      blockedByAutoplay: this.autoplayBlocked,
    };
  }

  public subscribeMusicState(listener: (state: MusicCarouselState) => void): () => void {
    this.musicListeners.add(listener);
    listener(this.getMusicState());
    return () => {
      this.musicListeners.delete(listener);
    };
  }

  private notifyMusicListeners(): void {
    const snap = this.getMusicState();
    for (const cb of this.musicListeners) cb(snap);
  }

  public selectMusicTrack(index: number): void {
    this.ensureAudioContext();
    if (this.ctx) {
      void this.resumeAudioContext('selectMusicTrack');
    }
    this.userPausedMusic = false;
    this.autoplayBlocked = false;
    this.loadTrack(index, true);
  }

  public nextMusicTrack(): void {
    this.ensureAudioContext();
    if (this.ctx) {
      void this.resumeAudioContext('nextMusicTrack');
    }
    this.userPausedMusic = false;
    this.autoplayBlocked = false;
    const nextIdx = findNextCarouselIndex(this.currentTrackIndex, 1, this.availableFiles);
    this.loadTrack(nextIdx, true);
  }

  public prevMusicTrack(): void {
    this.ensureAudioContext();
    if (this.ctx) {
      void this.resumeAudioContext('prevMusicTrack');
    }
    this.userPausedMusic = false;
    this.autoplayBlocked = false;
    const prevIdx = findNextCarouselIndex(this.currentTrackIndex, -1, this.availableFiles);
    this.loadTrack(prevIdx, true);
  }

  public toggleMusicPlay(): void {
    this.ensureAudioContext();
    if (this.ctx) {
      void this.resumeAudioContext('toggleMusicPlay');
    }
    if (this.musicPlaying) {
      this.userPausedMusic = true;
      this.activeHowl?.pause();
      this.musicPlaying = false;
      this.notifyMusicListeners();
    } else {
      this.userPausedMusic = false;
      this.autoplayBlocked = false;
      this.resumeOrStartMusic();
    }
  }

  public setMusicVolume(vol: number): void {
    this.musicVolume = clampMusicVolume(vol);
    this.applyMusicVolume();
    this.notifyMusicListeners();
  }

  public unlock(): void {
    if (Howler.ctx && Howler.ctx.state === 'suspended') {
      void Howler.ctx.resume().catch(() => {});
    }
    if (this.ensureAudioContext() && this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.resumeAudioContext('unlock');
      } else {
        console.log('[NavalAudio] AudioContext state (unlock):', this.ctx.state);
      }
    }
    if (!this.musicPlaying && !this.userPausedMusic && this.availableFiles.length > 0) {
      this.autoplayBlocked = false;
      this.resumeOrStartMusic();
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volumeLevel, this.ctx.currentTime, 0.06);
    }
    this.applyMusicVolume();
    if (!muted && !this.musicPlaying && !this.userPausedMusic && this.availableFiles.length > 0) {
      this.unlock();
    }
  }

  public setMasterVolume(vol: number): void {
    this.volumeLevel = Math.max(0, Math.min(1, Number.isFinite(vol) ? vol : 0.72));
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volumeLevel, this.ctx.currentTime, 0.05);
    }
    this.applyMusicVolume();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMusicCondition(_cond: MusicCondition): void {
    // Real OGG soundtrack streams in sequential carousel mode independently of synth moods.
  }

  public startBossSilenceWindow(seconds = 20): void {
    if (this.disposed) return;
    this.bossSilenceUntilMs = Date.now() + Math.max(1, seconds) * 1000;
    this.applyMusicVolume();
    if (typeof window !== 'undefined') {
      if (this.silenceRestoreTimer !== null) {
        window.clearTimeout(this.silenceRestoreTimer);
      }
      this.silenceRestoreTimer = window.setTimeout(() => {
        this.silenceRestoreTimer = null;
        if (!this.disposed) {
          this.bossSilenceUntilMs = 0;
          this.applyMusicVolume();
        }
      }, Math.max(1, seconds) * 1000);
    }
  }

  public setSeaMusicIntensity(sailLevel: number, onCrest: boolean, stormIntensity: number): void {
    const nextGain = Math.max(
      0.72,
      Math.min(1.05, 0.74 + sailLevel * 0.16 + (onCrest ? 0.08 : 0) + stormIntensity * 0.08),
    );
    if (Math.abs(nextGain - this.musicDynamicGain) > 0.03) {
      this.musicDynamicGain = nextGain;
      this.applyMusicVolume();
    }
  }

  public playFreeCoveLeitmotif(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    // Warm harbor dusk brass/harp cadence (F3 -> Ab3 -> C4 -> Eb4 -> G4)
    const freqs = [174.61, 207.65, 261.63, 311.13, 392.0];
    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const filt = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.24);
      filt.type = 'lowpass';
      filt.frequency.value = 920;
      g.gain.setValueAtTime(0.001, now + idx * 0.24);
      g.gain.linearRampToValueAtTime(0.085, now + idx * 0.24 + 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.24 + 0.95);
      osc.connect(filt);
      filt.connect(g);
      g.connect(this.masterGain);
      osc.start(now + idx * 0.24);
      osc.stop(now + idx * 0.24 + 1.0);
    });
  }

  private startSeaBed(): void {
    if (!this.ctx || !this.masterGain) return;
    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i += 1) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.02 * white) / 1.02;
      data[i] = lastOut * 2.4;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    this.seaFilter = filter;

    this.seaGain = this.ctx.createGain();
    this.seaGain.gain.value = 0.14;

    noise.connect(filter);
    filter.connect(this.seaGain);
    this.seaGain.connect(this.masterGain);
    noise.start();
    this.seaSource = noise;
  }

  private getSharedNoiseBuffer(): AudioBuffer | null {
    if (!this.ctx) return null;
    if (this.sharedNoiseBuffer && this.sharedNoiseBuffer.sampleRate === this.ctx.sampleRate) {
      return this.sharedNoiseBuffer;
    }
    const len = Math.floor(this.ctx.sampleRate * 2.0);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      ch[i] = Math.random() * 2 - 1;
    }
    this.sharedNoiseBuffer = buf;
    return buf;
  }

  private getPreCrackleBuffer(): AudioBuffer | null {
    if (!this.ctx) return null;
    if (this.cachedPreCrackleBuffer && this.cachedPreCrackleBuffer.sampleRate === this.ctx.sampleRate) {
      return this.cachedPreCrackleBuffer;
    }
    const len = Math.floor(this.ctx.sampleRate * 2.0);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      const t = i / len;
      const env = Math.pow(t, 1.8);
      const pop = i % 1400 < 24 || (t > 0.55 && i % 620 < 18) ? 1.8 : 0.45;
      ch[i] = (Math.random() * 2 - 1) * env * pop;
    }
    this.cachedPreCrackleBuffer = buf;
    return buf;
  }

  private getThunderClapBuffer(): AudioBuffer | null {
    if (!this.ctx) return null;
    if (this.cachedThunderClapBuffer && this.cachedThunderClapBuffer.sampleRate === this.ctx.sampleRate) {
      return this.cachedThunderClapBuffer;
    }
    const len = Math.floor(this.ctx.sampleRate * 1.65);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      const t = i / len;
      const crack = t < 0.08 ? Math.sin((t / 0.08) * Math.PI) * 1.4 : 0.72;
      ch[i] = (Math.random() * 2 - 1) * crack * Math.exp(-t * 2.3);
    }
    this.cachedThunderClapBuffer = buf;
    return buf;
  }

  private createNoiseSliceSource(durationSec: number, when: number): AudioBufferSourceNode | null {
    if (!this.ctx) return null;
    const buf = this.getSharedNoiseBuffer();
    if (!buf) return null;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const maxOffset = Math.max(0, buf.duration - durationSec - 0.02);
    const offset = maxOffset > 0 ? Math.random() * maxOffset : 0;
    src.start(when, offset, durationSec + 0.01);
    return src;
  }

  public updateSeaAmbience(speedRatio: number, stormIntensity: number): void {
    if (!this.ctx || !this.seaGain || !this.seaFilter || this.muted || this.ctx.state !== 'running') {
      return;
    }
    const clampedSpeed = Math.max(0, Math.min(1.4, speedRatio));
    const clampedStorm = Math.max(0, Math.min(1, stormIntensity));
    const targetCutoff = 280 + clampedSpeed * 420 + clampedStorm * 680;
    const targetGain = 0.1 + clampedSpeed * 0.08 + clampedStorm * 0.11;
    const now = this.ctx.currentTime;
    this.seaFilter.frequency.setTargetAtTime(targetCutoff, now, 0.18);
    this.seaGain.gain.setTargetAtTime(targetGain, now, 0.18);
  }

  public playCannon(crestBoosted: boolean): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    const thump = this.ctx.createOscillator();
    const tg = this.ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(crestBoosted ? 160 : 120, now);
    thump.frequency.exponentialRampToValueAtTime(32, now + 0.32);
    tg.gain.setValueAtTime(crestBoosted ? 0.45 : 0.32, now);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    thump.connect(tg);
    tg.connect(this.masterGain);
    thump.start(now);
    thump.stop(now + 0.36);

    const noise = this.createNoiseSliceSource(0.29, now);
    if (noise) {
      const nf = this.ctx.createBiquadFilter();
      nf.type = 'bandpass';
      nf.frequency.value = crestBoosted ? 760 : 520;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.32, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      noise.connect(nf);
      nf.connect(ng);
      ng.connect(this.masterGain);
    }
  }

  public playHit(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.22);
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playCollision(heavy: boolean): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    const thud = this.ctx.createOscillator();
    const tg = this.ctx.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(heavy ? 118 : 94, now);
    thud.frequency.exponentialRampToValueAtTime(28, now + 0.34);
    tg.gain.setValueAtTime(heavy ? 0.38 : 0.24, now);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    thud.connect(tg);
    tg.connect(this.masterGain);
    thud.start(now);
    thud.stop(now + 0.38);

    const noise = this.createNoiseSliceSource(0.25, now);
    if (noise) {
      const nf = this.ctx.createBiquadFilter();
      nf.type = 'bandpass';
      nf.frequency.value = heavy ? 420 : 320;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(heavy ? 0.3 : 0.18, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      noise.connect(nf);
      nf.connect(ng);
      ng.connect(this.masterGain);
    }
  }

  public playSplash(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.createNoiseSliceSource(0.23, now);
    if (!src) return;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'highpass';
    filt.frequency.value = 950;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.masterGain);
  }

  public playSurge(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.22);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.42);
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.46);
  }

  public playUiClick(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    // Tactile oak latch tap + taut hemp rope snap
    const wood = this.ctx.createOscillator();
    const wg = this.ctx.createGain();
    wood.type = 'triangle';
    wood.frequency.setValueAtTime(290, now);
    wood.frequency.exponentialRampToValueAtTime(118, now + 0.042);
    wg.gain.setValueAtTime(0.085, now);
    wg.gain.exponentialRampToValueAtTime(0.001, now + 0.048);
    wood.connect(wg);
    wg.connect(this.masterGain);
    wood.start(now);
    wood.stop(now + 0.052);

    const snap = this.createNoiseSliceSource(0.022, now);
    if (snap) {
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 2150;
      bp.Q.value = 2.4;
      const sg = this.ctx.createGain();
      sg.gain.setValueAtTime(0.048, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.02);
      snap.connect(bp);
      bp.connect(sg);
      sg.connect(this.masterGain);
    }
  }

  public playUiHover(): void {
    if (!this.ctx || !this.masterGain || this.muted || this.ctx.state !== 'running') return;
    const t = performance.now();
    if (t - this.lastHoverAt < 75) return;
    this.lastHoverAt = t;
    const now = this.ctx.currentTime;
    // Soft parchment / canvas sail rustle
    const src = this.createNoiseSliceSource(0.036, now);
    if (!src) return;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = 1480;
    filt.Q.value = 1.6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.005, now);
    g.gain.linearRampToValueAtTime(0.022, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.034);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.masterGain);
  }

  public playSliderRustle(): void {
    if (!this.ctx || !this.masterGain || this.muted || this.ctx.state !== 'running') return;
    const t = performance.now();
    if (t - this.lastRustleAt < 50) return;
    this.lastRustleAt = t;
    const now = this.ctx.currentTime;
    const src = this.createNoiseSliceSource(0.028, now);
    if (!src) return;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = 1950;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.035, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.masterGain);
  }

  public playGramophoneClick(): void {
    this.ensureAudioContext();
    if (this.ctx?.state === 'suspended') {
      void this.ctx.resume();
    }
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const brass = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    brass.type = 'sine';
    brass.frequency.setValueAtTime(1180, now);
    brass.frequency.exponentialRampToValueAtTime(420, now + 0.035);
    g.gain.setValueAtTime(0.055, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    brass.connect(g);
    g.connect(this.masterGain);
    brass.start(now);
    brass.stop(now + 0.045);
  }

  public playBoarding(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [293.66, 440, 587.33];
    notes.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now + idx * 0.07);
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 1800;
      g.gain.setValueAtTime(0.001, now + idx * 0.07);
      g.gain.linearRampToValueAtTime(0.14, now + idx * 0.07 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.28);
      osc.connect(filt);
      filt.connect(g);
      g.connect(this.masterGain);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.3);
    });
  }

  public playPickup(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const freqs = [523.25, 659.25, 783.99];
    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.055);
      g.gain.setValueAtTime(0.11, now + idx * 0.055);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.2);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.22);
    });
  }

  public playExplosion(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(98, now);
    sub.frequency.exponentialRampToValueAtTime(22, now + 0.65);
    sg.gain.setValueAtTime(0.5, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
    sub.connect(sg);
    sg.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.7);

    const noise = this.createNoiseSliceSource(0.56, now);
    if (noise) {
      const nf = this.ctx.createBiquadFilter();
      nf.type = 'lowpass';
      nf.frequency.value = 650;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.36, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      noise.connect(nf);
      nf.connect(ng);
      ng.connect(this.masterGain);
    }
  }

  public playThunder(gainScale = 1): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const scale = Math.max(0.05, Math.min(1.5, gainScale));
    const now = this.ctx.currentTime;
    const noise = this.createNoiseSliceSource(1.1, now);
    if (!noise) return;
    const nf = this.ctx.createBiquadFilter();
    nf.type = 'lowpass';
    nf.frequency.value = 260;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.28 * scale, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
    noise.connect(nf);
    nf.connect(ng);
    ng.connect(this.masterGain);
  }

  public playBossHorn(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    for (const freq of [73.42, 110.0]) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      const filt = this.ctx.createBiquadFilter();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.linearRampToValueAtTime(freq * 0.96, now + 1.1);
      filt.type = 'lowpass';
      filt.frequency.value = 420;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.18, now + 0.14);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.15);
      osc.connect(filt);
      filt.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 1.2);
    }
  }

  public playHarpoon(reelSnap = false): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    // Metallic chain clink & heavy launch thump
    const clinkFreqs = reelSnap ? [880, 1174, 1568] : [640, 960];
    clinkFreqs.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.04);
      osc.frequency.exponentialRampToValueAtTime(f * 0.65, now + idx * 0.04 + 0.14);
      g.gain.setValueAtTime(0.16, now + idx * 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.04 + 0.16);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + idx * 0.04);
      osc.stop(now + idx * 0.04 + 0.18);
    });
  }

  public playSmoke(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    const noise = this.createNoiseSliceSource(0.56, now);
    if (noise) {
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(1100, now);
      filt.frequency.exponentialRampToValueAtTime(320, now + 0.5);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.28, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.54);
      noise.connect(filt);
      filt.connect(ng);
      ng.connect(this.masterGain);
    }

    const chime = this.ctx.createOscillator();
    const cg = this.ctx.createGain();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(392, now);
    chime.frequency.exponentialRampToValueAtTime(246.94, now + 0.45);
    cg.gain.setValueAtTime(0.12, now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
    chime.connect(cg);
    cg.connect(this.masterGain);
    chime.start(now);
    chime.stop(now + 0.48);
  }

  public playStormWake(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const chord = [146.83, 220.0, 293.66, 440.0];
    chord.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = idx < 2 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(f * 0.85, now);
      osc.frequency.exponentialRampToValueAtTime(f * 1.15, now + 0.42);
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 1800;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
      osc.connect(filt);
      filt.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.75);
    });
  }

  public playFireShot(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const noise = this.createNoiseSliceSource(0.37, now);
    if (!noise) return;
    const nf = this.ctx.createBiquadFilter();
    nf.type = 'bandpass';
    nf.frequency.setValueAtTime(1150, now);
    nf.frequency.exponentialRampToValueAtTime(420, now + 0.34);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.3, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    noise.connect(nf);
    nf.connect(ng);
    ng.connect(this.masterGain);
  }

  public playMineDrop(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(86, now + 0.16);
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.19);
    this.playSplash();
  }

  public playKrakenRoar(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    for (const f of [58, 86]) {
      const osc = this.ctx.createOscillator();
      const filt = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f * 1.15, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.72, now + 1.25);
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(340, now);
      filt.frequency.exponentialRampToValueAtTime(120, now + 1.25);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.24, now + 0.16);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.3);
      osc.connect(filt);
      filt.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 1.35);
    }
  }

  public playWoodCreak(intensity = 0.6): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const amp = Math.max(0.1, Math.min(1, intensity));
    const osc = this.ctx.createOscillator();
    const filt = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(112 + Math.random() * 28, now);
    osc.frequency.linearRampToValueAtTime(78 + Math.random() * 18, now + 0.28);
    filt.type = 'bandpass';
    filt.frequency.value = 340;
    filt.Q.value = 4.2;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.075 * amp, now + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(filt);
    filt.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  public playRakingCrit(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [587.33, 880, 1174.66];
    notes.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.035);
      osc.frequency.exponentialRampToValueAtTime(f * 1.12, now + idx * 0.035 + 0.16);
      g.gain.setValueAtTime(0.14, now + idx * 0.035);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.035 + 0.18);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + idx * 0.035);
      osc.stop(now + idx * 0.035 + 0.2);
    });
  }

  public playLightningZap(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1480, now);
    osc.frequency.exponentialRampToValueAtTime(185, now + 0.22);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.25);

    const noise = this.createNoiseSliceSource(0.19, now);
    if (noise) {
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1600;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.16, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      noise.connect(hp);
      hp.connect(ng);
      ng.connect(this.masterGain);
    }
  }

  public playLightningPreCrackle(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const dur = 2.0;

    // Rising electrostatic corona hiss + crackle impulses over 2 seconds
    const buf = this.getPreCrackleBuffer();
    if (buf) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1200, now);
      bp.frequency.exponentialRampToValueAtTime(3800, now + dur);
      bp.Q.value = 2.6;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.02, now);
      g.gain.exponentialRampToValueAtTime(0.24, now + dur * 0.96);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      noise.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
      noise.start(now);
    }

    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + dur);
    og.gain.setValueAtTime(0.004, now);
    og.gain.exponentialRampToValueAtTime(0.085, now + dur * 0.94);
    og.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(og);
    og.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  public playLightningImpactAndThunder(delaySec = 0.35): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    // Sharp instantaneous arc discharge snap
    this.playLightningZap();

    // Distance-delayed rolling thunderclap
    const delay = Math.max(0.15, Math.min(1.5, delaySec));
    const start = now + delay;
    const dur = 1.65;
    const distAtten = Math.max(0.24, 0.56 - delay * 0.16);
    const buf = this.getThunderClapBuffer();
    if (buf) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(920, start);
      lp.frequency.exponentialRampToValueAtTime(140, start + dur);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(distAtten, start);
      ng.gain.exponentialRampToValueAtTime(0.001, start + dur);
      noise.connect(lp);
      lp.connect(ng);
      ng.connect(this.masterGain);
      noise.start(start);
    }

    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(68, start);
    sub.frequency.exponentialRampToValueAtTime(26, start + 0.85);
    sg.gain.setValueAtTime(distAtten * 0.72, start);
    sg.gain.exponentialRampToValueAtTime(0.001, start + 0.9);
    sub.connect(sg);
    sg.connect(this.masterGain);
    sub.start(start);
    sub.stop(start + 0.92);
  }

  public playAbyssalEyeBoom(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(112, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + 0.85);
    sg.gain.setValueAtTime(0.54, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    sub.connect(sg);
    sg.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.92);

    const chime = this.ctx.createOscillator();
    const cg = this.ctx.createGain();
    chime.type = 'triangle';
    chime.frequency.setValueAtTime(220, now);
    chime.frequency.exponentialRampToValueAtTime(440, now + 0.35);
    cg.gain.setValueAtTime(0.16, now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    chime.connect(cg);
    cg.connect(this.masterGain);
    chime.start(now);
    chime.stop(now + 0.58);

    this.playSplash();
  }

  public playAbyssalDrone(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const dur = 1.5;
    for (const f of [44, 65.4]) {
      const osc = this.ctx.createOscillator();
      const lp = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f * 0.92, now);
      osc.frequency.linearRampToValueAtTime(f * 1.12, now + dur);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(180, now);
      lp.frequency.linearRampToValueAtTime(340, now + dur);
      g.gain.setValueAtTime(0.002, now);
      g.gain.linearRampToValueAtTime(0.22, now + 0.45);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + dur + 0.04);
    }
  }

  public playTentacleSlam(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(92, now);
    sub.frequency.exponentialRampToValueAtTime(24, now + 0.72);
    sg.gain.setValueAtTime(0.56, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
    sub.connect(sg);
    sg.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.78);

    const noise = this.createNoiseSliceSource(0.49, now);
    if (noise) {
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(620, now);
      bp.frequency.exponentialRampToValueAtTime(180, now + 0.46);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.38, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
      noise.connect(bp);
      bp.connect(ng);
      ng.connect(this.masterGain);
    }
  }

  public dispose(): void {
    this.disposed = true;
    if (typeof window !== 'undefined' && this.silenceRestoreTimer !== null) {
      window.clearTimeout(this.silenceRestoreTimer);
      this.silenceRestoreTimer = null;
    }
    this.unloadActiveHowl();
    this.removeAutoplayUnlockListeners();
    this.musicListeners.clear();
    this.sharedNoiseBuffer = null;
    this.cachedPreCrackleBuffer = null;
    this.cachedThunderClapBuffer = null;
    if (this.seaSource) {
      try {
        this.seaSource.stop();
      } catch {
        // Ignore already-stopped source
      }
      this.seaSource.disconnect();
      this.seaSource = null;
    }
    this.seaFilter?.disconnect();
    this.seaGain?.disconnect();
    this.masterGain?.disconnect();
    if (this.ctx) {
      if (this.stateChangeHandler) {
        this.ctx.removeEventListener('statechange', this.stateChangeHandler);
        this.stateChangeHandler = null;
      }
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
      this.seaGain = null;
      this.seaFilter = null;
    }
  }
}
