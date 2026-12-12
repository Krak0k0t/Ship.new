import * as THREE from 'three';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { markSharedAsset } from './threeDispose';

export type LoadingStageKey =
  | 'loadingTextures'
  | 'loadingKtx2'
  | 'loadingWorld'
  | 'loadingShaders'
  | 'loadingReady';

export interface LoadingProgressState {
  progress: number;
  stageKey: LoadingStageKey;
  ready: boolean;
  usedOffscreenCanvas: boolean;
  ktx2Supported: boolean;
}

export interface CharacterPbrTextures {
  skinAlbedo: THREE.Texture;
  eyeIris: THREE.Texture;
  clothBump: THREE.Texture;
  leatherBump: THREE.Texture;
  metalBump: THREE.Texture;
  usedOffscreenCanvas: boolean;
}

type Draw2dContext = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

const proceduralTextureCache = new Map<string, THREE.Texture>();
const ktx2TextureCache = new Map<string, Promise<THREE.CompressedTexture | null>>();
const ktx2ResolvedTextures = new Set<THREE.CompressedTexture>();
const imageBitmapCache = new Map<string, ImageBitmap>();
let cachedCharacterPbr: CharacterPbrTextures | null = null;
let cachedKtx2Loader: KTX2Loader | null = null;

function createSeededRand(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s * 1664525 + 1013904223) | 0;
    return ((s >>> 0) % 10000) / 10000;
  };
}

function createProceduralSurface(
  size: number,
  drawFn: (ctx: Draw2dContext, s: number) => void,
): { image: HTMLCanvasElement | OffscreenCanvas; usedOffscreen: boolean } {
  if (typeof OffscreenCanvas !== 'undefined') {
    const offscreen = new OffscreenCanvas(size, size);
    const ctx = offscreen.getContext('2d');
    if (ctx) {
      drawFn(ctx, size);
      return { image: offscreen, usedOffscreen: true };
    }
  }
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    drawFn(ctx, size);
  }
  return { image: canvas, usedOffscreen: false };
}

/**
 * Generates & caches a procedural Canvas/OffscreenCanvas texture with optional
 * ImageBitmap caching so repeated NPC/ship spawns never recompute pixel maps.
 */
export function getCachedProceduralTexture(
  cacheKey: string,
  size: number,
  drawFn: (ctx: Draw2dContext, s: number) => void,
  opts: {
    colorSpace?: THREE.ColorSpace;
    repeatX?: number;
    repeatY?: number;
    wrapRepeat?: boolean;
  } = {},
): { texture: THREE.Texture; usedOffscreen: boolean } {
  const existing = proceduralTextureCache.get(cacheKey);
  if (existing) {
    return {
      texture: existing,
      usedOffscreen: typeof OffscreenCanvas !== 'undefined',
    };
  }

  const { image, usedOffscreen } = createProceduralSurface(size, drawFn);
  const tex = markSharedAsset(new THREE.Texture(image as unknown as HTMLCanvasElement));
  if (opts.wrapRepeat !== false) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  if (opts.repeatX || opts.repeatY) {
    tex.repeat.set(opts.repeatX ?? 1, opts.repeatY ?? 1);
  }
  tex.colorSpace = opts.colorSpace ?? THREE.NoColorSpace;
  tex.anisotropy = 4;

  // Promote OffscreenCanvas -> GPU-friendly ImageBitmap asynchronously if available
  if (
    usedOffscreen &&
    typeof createImageBitmap === 'function' &&
    image instanceof OffscreenCanvas
  ) {
    try {
      const bitmap = image.transferToImageBitmap();
      imageBitmapCache.set(cacheKey, bitmap);
      tex.image = bitmap as unknown as HTMLCanvasElement;
    } catch {
      // Safe fallback: OffscreenCanvas image stays bound directly
    }
  }

  tex.needsUpdate = true;
  proceduralTextureCache.set(cacheKey, tex);
  return { texture: tex, usedOffscreen };
}

/**
 * Memoized character PBR textures (`skinAlbedo`, `eyeIris`, `clothBump`, `leatherBump`, `metalBump`)
 * cached via OffscreenCanvas / ImageBitmap.
 */
export function getCharacterPbrTextures(): CharacterPbrTextures {
  if (cachedCharacterPbr) return cachedCharacterPbr;

  const skinRes = getCachedProceduralTexture(
    'char-skin-albedo-v1',
    128,
    (ctx, s) => {
      // Neutral-light warm base so MeshPhysicalMaterial.color tints each role accurately
      ctx.fillStyle = '#f6ece6';
      ctx.fillRect(0, 0, s, s);

      const rand = createSeededRand(1847);
      // Subtle dermal micro-pores & weather warmth
      for (let i = 0; i < 680; i += 1) {
        const x = rand() * s;
        const y = rand() * s;
        const warm = rand() > 0.45;
        ctx.fillStyle = warm ? 'rgba(232, 184, 162, 0.22)' : 'rgba(255, 248, 242, 0.20)';
        ctx.beginPath();
        ctx.arc(x, y, 0.6 + rand() * 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
      // Sun-weathered freckles & subtle crease mottling
      for (let i = 0; i < 64; i += 1) {
        ctx.fillStyle = 'rgba(182, 126, 98, 0.16)';
        ctx.beginPath();
        ctx.arc(rand() * s, rand() * s, 1.0 + rand() * 2.0, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    { colorSpace: THREE.SRGBColorSpace, repeatX: 1, repeatY: 1 },
  );

  const irisRes = getCachedProceduralTexture(
    'char-eye-iris-v1',
    128,
    (ctx, s) => {
      const cx = s * 0.5;
      const cy = s * 0.5;
      const rad = s * 0.48;

      const radial = ctx.createRadialGradient(cx, cy, rad * 0.12, cx, cy, rad);
      radial.addColorStop(0, '#ffffff');
      radial.addColorStop(0.55, '#dce6f2');
      radial.addColorStop(0.84, '#92a5bd');
      radial.addColorStop(1, '#394659');
      ctx.fillStyle = radial;
      ctx.fillRect(0, 0, s, s);

      // Fine radial iris fibers
      const rand = createSeededRand(7331);
      for (let i = 0; i < 96; i += 1) {
        const a = (i / 96) * Math.PI * 2 + (rand() - 0.5) * 0.04;
        const inner = rad * (0.2 + rand() * 0.12);
        const outer = rad * (0.76 + rand() * 0.18);
        ctx.strokeStyle = i % 3 === 0 ? 'rgba(255, 245, 224, 0.42)' : 'rgba(72, 92, 118, 0.35)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
        ctx.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
        ctx.stroke();
      }
    },
    { colorSpace: THREE.SRGBColorSpace, wrapRepeat: false },
  );

  const clothRes = getCachedProceduralTexture(
    'char-cloth-bump-v1',
    64,
    (ctx, s) => {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 2) {
        for (let x = 0; x < s; x += 2) {
          const diag = (x + y) % 8 === 0 ? 168 : (x - y + s) % 8 === 0 ? 105 : 128;
          ctx.fillStyle = `rgb(${diag},${diag},${diag})`;
          ctx.fillRect(x, y, 2, 2);
        }
      }
    },
    { colorSpace: THREE.NoColorSpace, repeatX: 3, repeatY: 3 },
  );

  const leatherRes = getCachedProceduralTexture(
    'char-leather-bump-v1',
    64,
    (ctx, s) => {
      ctx.fillStyle = '#7e7e7e';
      ctx.fillRect(0, 0, s, s);
      const rand = createSeededRand(4219);
      for (let i = 0; i < 420; i += 1) {
        const v = Math.floor(96 + rand() * 68);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(rand() * s, rand() * s, 2 + rand() * 3, 1 + rand() * 2);
      }
    },
    { colorSpace: THREE.NoColorSpace, repeatX: 3, repeatY: 3 },
  );

  const metalRes = getCachedProceduralTexture(
    'char-metal-bump-v1',
    64,
    (ctx, s) => {
      ctx.fillStyle = '#868686';
      ctx.fillRect(0, 0, s, s);
      const rand = createSeededRand(9187);
      for (let i = 0; i < 180; i += 1) {
        const v = Math.floor(110 + rand() * 45);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.beginPath();
        ctx.arc(rand() * s, rand() * s, 1 + rand() * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    { colorSpace: THREE.NoColorSpace, repeatX: 3, repeatY: 3 },
  );

  cachedCharacterPbr = {
    skinAlbedo: skinRes.texture,
    eyeIris: irisRes.texture,
    clothBump: clothRes.texture,
    leatherBump: leatherRes.texture,
    metalBump: metalRes.texture,
    usedOffscreenCanvas:
      skinRes.usedOffscreen ||
      irisRes.usedOffscreen ||
      clothRes.usedOffscreen ||
      leatherRes.usedOffscreen ||
      metalRes.usedOffscreen,
  };
  return cachedCharacterPbr;
}

export function getCachedTextureCount(): number {
  return proceduralTextureCache.size;
}

/**
 * Manages THREE.LoadingManager + KTX2Loader (Basis Universal) compressed PBR texture
 * loading alongside cached procedural textures without causing startup 404 requests.
 */
export class NavalAssetManager {
  public readonly loadingManager: THREE.LoadingManager;
  private ktx2Loader: KTX2Loader | null = null;
  private ktx2Supported = false;

  constructor(transcoderPath = 'https://cdn.jsdelivr.net/npm/three@0.175.0/examples/jsm/libs/basis/') {
    this.loadingManager = new THREE.LoadingManager();
    if (cachedKtx2Loader) {
      this.ktx2Loader = cachedKtx2Loader;
    } else {
      this.ktx2Loader = new KTX2Loader(this.loadingManager);
      this.ktx2Loader.setTranscoderPath(transcoderPath);
      cachedKtx2Loader = this.ktx2Loader;
    }
  }

  public detectKtx2Support(renderer: THREE.WebGLRenderer, cachedResult?: boolean | null): boolean {
    if (cachedResult !== undefined && cachedResult !== null) {
      this.ktx2Supported = cachedResult;
      return cachedResult;
    }
    if (!this.ktx2Loader) return false;
    try {
      this.ktx2Loader.detectSupport(renderer);
      const gl = renderer.getContext();
      this.ktx2Supported = Boolean(
        gl.getExtension('WEBGL_compressed_texture_s3tc') ||
          gl.getExtension('WEBGL_compressed_texture_etc') ||
          gl.getExtension('WEBGL_compressed_texture_astc') ||
          gl.getExtension('EXT_texture_compression_bptc'),
      );
      return this.ktx2Supported;
    } catch {
      this.ktx2Supported = false;
      return false;
    }
  }

  public isKtx2Supported(): boolean {
    return this.ktx2Supported;
  }

  public async loadKtx2PbrTexture(
    url: string,
    opts: { isColorMap?: boolean; repeat?: number } = {},
  ): Promise<THREE.CompressedTexture | null> {
    const loader = this.ktx2Loader;
    if (!loader) return null;
    const key = `${url}|${opts.isColorMap ? 1 : 0}|${opts.repeat ?? 1}`;
    const existing = ktx2TextureCache.get(key);
    if (existing) return existing;

    const pending = loader
      .loadAsync(url)
      .then((tex) => {
        markSharedAsset(tex);
        tex.colorSpace = opts.isColorMap ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        if (opts.repeat && opts.repeat > 1) {
          tex.repeat.set(opts.repeat, opts.repeat);
        }
        tex.needsUpdate = true;
        ktx2ResolvedTextures.add(tex);
        return tex;
      })
      .catch(() => {
        ktx2TextureCache.delete(key);
        return null;
      });
    ktx2TextureCache.set(key, pending);
    return pending;
  }

  public dispose(): void {
    // Keep cachedKtx2Loader pooled across screen transitions; only drop local ref
    this.ktx2Loader = null;
  }
}

export function disposeCachedProceduralAssets(): void {
  for (const tex of proceduralTextureCache.values()) {
    tex.dispose();
  }
  proceduralTextureCache.clear();
  for (const tex of ktx2ResolvedTextures) {
    tex.dispose();
  }
  ktx2ResolvedTextures.clear();
  ktx2TextureCache.clear();
  for (const bmp of imageBitmapCache.values()) {
    bmp.close?.();
  }
  imageBitmapCache.clear();
  cachedCharacterPbr = null;
  cachedKtx2Loader?.dispose();
  cachedKtx2Loader = null;
}

function yieldPaintFrame(): Promise<void> {
  return new Promise((resolve) => {
    let settled = false;
    let rafId: number | null = null;
    let timerId: ReturnType<typeof setTimeout> | null = null;
    const finish = () => {
      if (settled) return;
      settled = true;
      if (rafId !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafId);
      }
      if (timerId !== null) {
        clearTimeout(timerId);
      }
      resolve();
    };
    timerId = setTimeout(finish, 32);
    if (typeof requestAnimationFrame === 'function') {
      rafId = requestAnimationFrame(finish);
    }
  });
}

/**
 * Executes real initialization warmup (cached procedural PBR textures, KTX2 capability
 * detection, one-time shader pre-compilation) while streaming accurate 0..1 progress to the UI.
 */
export async function runEngineWarmupPipeline(options: {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.Camera;
  assetManager: NavalAssetManager;
  isSoftwareGl: boolean;
  isDisposed: () => boolean;
  onProgress: (state: LoadingProgressState) => void;
  warmupExtra?: () => void;
  warmupShipTextures?: () => void;
  warmupWorldTextures?: () => void;
  shadersAlreadyCompiled?: boolean;
  onShadersCompiled?: () => void;
  cachedKtx2Supported?: boolean | null;
  onKtx2Detected?: (supported: boolean) => void;
}): Promise<void> {
  const {
    renderer,
    scene,
    camera,
    assetManager,
    isSoftwareGl,
    isDisposed,
    onProgress,
    warmupExtra,
    warmupShipTextures,
    warmupWorldTextures,
    shadersAlreadyCompiled = false,
    onShadersCompiled,
    cachedKtx2Supported = null,
    onKtx2Detected,
  } = options;

  let usedOffscreenCanvas = false;
  let ktx2Supported = cachedKtx2Supported ?? false;
  let emittedReady = false;

  const emit = (progress: number, stageKey: LoadingStageKey, ready = false) => {
    if (isDisposed()) return;
    if (ready) emittedReady = true;
    onProgress({
      progress: Math.max(0, Math.min(1, progress)),
      stageKey,
      ready,
      usedOffscreenCanvas,
      ktx2Supported,
    });
  };

  try {
    if (shadersAlreadyCompiled && cachedKtx2Supported !== null) {
      const pbr = getCharacterPbrTextures();
      usedOffscreenCanvas = pbr.usedOffscreenCanvas;
      warmupShipTextures?.();
      warmupWorldTextures?.();
      warmupExtra?.();
      emit(1, 'loadingReady', true);
      return;
    }

    emit(0.12, 'loadingTextures');
    const pbr = getCharacterPbrTextures();
    usedOffscreenCanvas = pbr.usedOffscreenCanvas;
    warmupShipTextures?.();
    await yieldPaintFrame();
    if (isDisposed()) return;

    emit(0.42, 'loadingKtx2');
    ktx2Supported = assetManager.detectKtx2Support(renderer, cachedKtx2Supported);
    onKtx2Detected?.(ktx2Supported);
    warmupWorldTextures?.();
    warmupExtra?.();
    await yieldPaintFrame();
    if (isDisposed()) return;

    emit(0.72, 'loadingWorld');
    await yieldPaintFrame();
    if (isDisposed()) return;

    emit(0.88, 'loadingShaders');
    if (!isSoftwareGl && !shadersAlreadyCompiled) {
      try {
        const rendererWithAsync = renderer as THREE.WebGLRenderer & {
          compileAsync?: (s: THREE.Scene, c: THREE.Camera) => Promise<Set<THREE.Material> | void>;
          compile?: (s: THREE.Scene, c: THREE.Camera) => Set<THREE.Material> | void;
          extensions?: { has?: (name: string) => boolean };
        };
        const hasParallelCompile = Boolean(
          rendererWithAsync.extensions?.has?.('KHR_parallel_shader_compile'),
        );
        if (hasParallelCompile && typeof rendererWithAsync.compileAsync === 'function') {
          await rendererWithAsync.compileAsync(scene, camera);
        } else if (typeof rendererWithAsync.compile === 'function') {
          rendererWithAsync.compile(scene, camera);
        }
        onShadersCompiled?.();
      } catch {
        try {
          renderer.compile?.(scene, camera);
        } catch {
          // Ignore compile fallback error
        }
        onShadersCompiled?.();
      }
    } else if (!shadersAlreadyCompiled) {
      onShadersCompiled?.();
    }
    if (isDisposed()) return;

    emit(1, 'loadingReady', true);
  } finally {
    if (!emittedReady && !isDisposed()) {
      emit(1, 'loadingReady', true);
    }
  }
}
