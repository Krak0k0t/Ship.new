import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { disposeCachedProceduralAssets } from './assetLoader';
import { disposeProceduralEngravingTextures } from './engravingTextures';
import { forEachMaterialTexture } from './threeDispose';

export interface PooledThreeRenderer {
  renderer: THREE.WebGLRenderer;
  isSoftwareGl: boolean;
  envTexture: THREE.Texture;
  composer: EffectComposer | null;
  renderPass: RenderPass | null;
  bloomPass: UnrealBloomPass | null;
  smaaPass: SMAAPass | null;
  shadersCompiled: boolean;
  ktx2SupportedCache: boolean | null;
  inUse: boolean;
  mountCount: number;
}

let cachedSoftwareWebGL: boolean | null = null;
let sharedEntry: PooledThreeRenderer | null = null;

export function isSoftwareRendererString(rendererInfo: string): boolean {
  return /swiftshader|llvmpipe|software/i.test(rendererInfo);
}

/**
 * Detects whether WebGL runs on a software rasterizer (SwiftShader / llvmpipe / software)
 * and memoizes the result at module scope so transitions never recreate throwaway WebGL contexts.
 */
export function detectSoftwareWebGL(
  existingGl?: WebGLRenderingContext | WebGL2RenderingContext | null,
): boolean {
  if (cachedSoftwareWebGL !== null) {
    return cachedSoftwareWebGL;
  }

  let gl: WebGLRenderingContext | WebGL2RenderingContext | null = existingGl ?? null;
  let probeCanvas: HTMLCanvasElement | null = null;

  if (!gl && typeof document !== 'undefined') {
    probeCanvas = document.createElement('canvas');
    probeCanvas.width = 2;
    probeCanvas.height = 2;
    gl =
      (probeCanvas.getContext('webgl2') as WebGL2RenderingContext | null) ??
      (probeCanvas.getContext('webgl') as WebGLRenderingContext | null);
  }

  if (!gl) {
    cachedSoftwareWebGL = false;
    return cachedSoftwareWebGL;
  }

  try {
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererInfo = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    cachedSoftwareWebGL = isSoftwareRendererString(rendererInfo);
  } catch {
    cachedSoftwareWebGL = false;
  } finally {
    if (probeCanvas) {
      probeCanvas.width = 0;
      probeCanvas.height = 0;
    }
  }

  return cachedSoftwareWebGL;
}

function buildEnvironmentTexture(renderer: THREE.WebGLRenderer): THREE.Texture | null {
  try {
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRoom = new RoomEnvironment();
    const envTexture = pmremGenerator.fromScene(envRoom, 0.04).texture;
    envRoom.dispose();
    pmremGenerator.dispose();
    return envTexture;
  } catch {
    return null;
  }
}

function createComposerPipeline(
  renderer: THREE.WebGLRenderer,
  width: number,
  height: number,
  bloomStrength: number,
  scene: THREE.Scene,
  camera: THREE.Camera,
): {
  composer: EffectComposer;
  renderPass: RenderPass;
  bloomPass: UnrealBloomPass;
  smaaPass: SMAAPass;
} {
  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(width, height),
    bloomStrength,
    0.28,
    1.08,
  );
  composer.addPass(bloomPass);
  const smaaPass = new SMAAPass();
  composer.addPass(smaaPass);
  composer.addPass(new OutputPass());
  return { composer, renderPass, bloomPass, smaaPass };
}

export function markSceneTexturesDirty(root: THREE.Object3D): number {
  const visitedTextures = new Set<THREE.Texture>();
  const visitedMats = new Set<THREE.Material>();
  const touchMaterial = (mat: THREE.Material | undefined): void => {
    if (!mat || visitedMats.has(mat)) return;
    visitedMats.add(mat);
    forEachMaterialTexture(mat, (tex) => {
      if (!visitedTextures.has(tex)) {
        visitedTextures.add(tex);
        tex.needsUpdate = true;
      }
    });
  };
  root.traverse((obj) => {
    const matRef = (obj as { material?: THREE.Material | THREE.Material[] }).material;
    if (!matRef) return;
    if (Array.isArray(matRef)) {
      for (let i = 0; i < matRef.length; i += 1) {
        touchMaterial(matRef[i]);
      }
    } else {
      touchMaterial(matRef);
    }
  });
  return visitedTextures.size;
}

export function acquireThreeRenderer(options: {
  width: number;
  height: number;
  bloomStrength: number;
  scene: THREE.Scene;
  camera: THREE.Camera;
}): PooledThreeRenderer {
  const w = Math.max(1, options.width);
  const h = Math.max(1, options.height);

  if (sharedEntry) {
    sharedEntry.inUse = true;
    sharedEntry.mountCount += 1;
    sharedEntry.renderer.setSize(w, h);
    if (sharedEntry.renderPass) {
      sharedEntry.renderPass.scene = options.scene;
      sharedEntry.renderPass.camera = options.camera;
    }
    if (sharedEntry.bloomPass) {
      sharedEntry.bloomPass.strength = options.bloomStrength;
    }
    if (sharedEntry.composer) {
      sharedEntry.composer.setSize(w, h);
    }
    return sharedEntry;
  }

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setSize(w, h);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;

  const gl = renderer.getContext();
  const isSoftwareGl = detectSoftwareWebGL(gl);
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(typeof window !== 'undefined' ? window.devicePixelRatio : 1, 2));
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const envTexture = buildEnvironmentTexture(renderer) ?? new THREE.Texture();

  let composer: EffectComposer | null = null;
  let renderPass: RenderPass | null = null;
  let bloomPass: UnrealBloomPass | null = null;
  let smaaPass: SMAAPass | null = null;

  if (!isSoftwareGl) {
    const pipeline = createComposerPipeline(
      renderer,
      w,
      h,
      options.bloomStrength,
      options.scene,
      options.camera,
    );
    composer = pipeline.composer;
    renderPass = pipeline.renderPass;
    bloomPass = pipeline.bloomPass;
    smaaPass = pipeline.smaaPass;
  }

  sharedEntry = {
    renderer,
    isSoftwareGl,
    envTexture,
    composer,
    renderPass,
    bloomPass,
    smaaPass,
    shadersCompiled: false,
    ktx2SupportedCache: null,
    inUse: true,
    mountCount: 1,
  };

  return sharedEntry;
}

export function restorePooledRendererAfterContextLost(
  entry: PooledThreeRenderer,
  options: {
    width: number;
    height: number;
    bloomStrength: number;
    scene: THREE.Scene;
    camera: THREE.Camera;
  },
): PooledThreeRenderer {
  const w = Math.max(1, options.width);
  const h = Math.max(1, options.height);
  entry.shadersCompiled = false;
  entry.ktx2SupportedCache = null;

  const rebuiltEnv = buildEnvironmentTexture(entry.renderer);
  if (rebuiltEnv) {
    entry.envTexture.dispose();
    entry.envTexture = rebuiltEnv;
  }

  if (!entry.isSoftwareGl) {
    entry.composer?.dispose();
    try {
      const pipeline = createComposerPipeline(
        entry.renderer,
        w,
        h,
        options.bloomStrength,
        options.scene,
        options.camera,
      );
      entry.composer = pipeline.composer;
      entry.renderPass = pipeline.renderPass;
      entry.bloomPass = pipeline.bloomPass;
      entry.smaaPass = pipeline.smaaPass;
    } catch {
      entry.composer = null;
      entry.renderPass = null;
      entry.bloomPass = null;
      entry.smaaPass = null;
    }
  }

  markSceneTexturesDirty(options.scene);
  return entry;
}

export function releaseThreeRenderer(entry?: PooledThreeRenderer | null): void {
  const target = entry ?? sharedEntry;
  if (!target) return;
  const dom = target.renderer.domElement;
  if (dom.parentNode) {
    dom.parentNode.removeChild(dom);
  }
  target.inUse = false;
}

export function disposeSharedThreeRenderer(): void {
  if (!sharedEntry) return;
  const dom = sharedEntry.renderer.domElement;
  if (dom.parentNode) {
    dom.parentNode.removeChild(dom);
  }
  disposeCachedProceduralAssets();
  disposeProceduralEngravingTextures();
  sharedEntry.composer?.dispose();
  sharedEntry.envTexture.dispose();
  sharedEntry.renderer.dispose();
  sharedEntry = null;
}

export function getSharedRendererPoolStats(): {
  hasPooledRenderer: boolean;
  inUse: boolean;
  mountCount: number;
  shadersCompiled: boolean;
  softwareGlCached: boolean | null;
} {
  return {
    hasPooledRenderer: sharedEntry !== null,
    inUse: sharedEntry?.inUse ?? false,
    mountCount: sharedEntry?.mountCount ?? 0,
    shadersCompiled: sharedEntry?.shadersCompiled ?? false,
    softwareGlCached: cachedSoftwareWebGL,
  };
}

export function _setPooledRendererForTests(entry: PooledThreeRenderer | null): void {
  sharedEntry = entry;
}

export function _resetSoftwareWebGLCacheForTests(): void {
  cachedSoftwareWebGL = null;
}
