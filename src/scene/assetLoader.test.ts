import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  disposeCachedProceduralAssets,
  getCachedProceduralTexture,
  getCachedTextureCount,
  getCharacterPbrTextures,
  NavalAssetManager,
  runEngineWarmupPipeline,
} from './assetLoader';

test('procedural PBR texture cache memoizes textures without recomputation when OffscreenCanvas is available', () => {
  disposeCachedProceduralAssets();
  const prevOffscreen = globalThis.OffscreenCanvas;

  class MockOffscreenCanvas {
    width: number;
    height: number;
    constructor(w: number, h: number) {
      this.width = w;
      this.height = h;
    }
    getContext() {
      return {
        fillStyle: '',
        strokeStyle: '',
        lineWidth: 1,
        fillRect() {},
        beginPath() {},
        arc() {},
        fill() {},
        moveTo() {},
        lineTo() {},
        stroke() {},
        createRadialGradient() {
          return { addColorStop() {} };
        },
      };
    }
  }

  (globalThis as { OffscreenCanvas: unknown }).OffscreenCanvas = MockOffscreenCanvas;
  try {
    let calls = 0;
    const first = getCachedProceduralTexture('test-key', 32, () => {
      calls += 1;
    });
    const second = getCachedProceduralTexture('test-key', 32, () => {
      calls += 1;
    });
    assert.equal(calls, 1);
    assert.equal(first.usedOffscreen, true);
    assert.equal(first.texture, second.texture);

    const pbrA = getCharacterPbrTextures();
    const pbrB = getCharacterPbrTextures();
    assert.equal(pbrA, pbrB);
    assert.equal(pbrA.skinAlbedo.colorSpace, THREE.SRGBColorSpace);
    assert.equal(pbrA.eyeIris.colorSpace, THREE.SRGBColorSpace);
    assert.equal(pbrA.clothBump.colorSpace, THREE.NoColorSpace);
    assert.ok(getCachedTextureCount() >= 6);
  } finally {
    disposeCachedProceduralAssets();
    (globalThis as { OffscreenCanvas: unknown }).OffscreenCanvas = prevOffscreen;
  }
});

test('runEngineWarmupPipeline steps through ship/world texture warmups cleanly', async () => {
  disposeCachedProceduralAssets();
  const prevOffscreen = globalThis.OffscreenCanvas;
  class MockOffscreenCanvas {
    width: number;
    height: number;
    constructor(w: number, h: number) {
      this.width = w;
      this.height = h;
    }
    getContext() {
      return {
        fillStyle: '',
        strokeStyle: '',
        lineWidth: 1,
        fillRect() {},
        beginPath() {},
        arc() {},
        fill() {},
        moveTo() {},
        lineTo() {},
        stroke() {},
        createRadialGradient() {
          return { addColorStop() {} };
        },
      };
    }
  }
  (globalThis as { OffscreenCanvas: unknown }).OffscreenCanvas = MockOffscreenCanvas;
  try {
    const stages: string[] = [];
    let shipWarmed = false;
    let worldWarmed = false;
    await runEngineWarmupPipeline({
      renderer: {} as THREE.WebGLRenderer,
      scene: {} as THREE.Scene,
      camera: {} as THREE.Camera,
      assetManager: new NavalAssetManager(),
      isSoftwareGl: true,
      isDisposed: () => false,
      onProgress: (s) => stages.push(s.stageKey),
      warmupShipTextures: () => {
        shipWarmed = true;
      },
      warmupWorldTextures: () => {
        worldWarmed = true;
      },
    });
    assert.equal(shipWarmed, true);
    assert.equal(worldWarmed, true);
    assert.deepEqual(stages, [
      'loadingTextures',
      'loadingKtx2',
      'loadingWorld',
      'loadingShaders',
      'loadingReady',
    ]);
  } finally {
    disposeCachedProceduralAssets();
    (globalThis as { OffscreenCanvas: unknown }).OffscreenCanvas = prevOffscreen;
  }
});

test('runEngineWarmupPipeline avoids compileAsync when KHR_parallel_shader_compile is unsupported', async () => {
  disposeCachedProceduralAssets();
  const prevOffscreen = globalThis.OffscreenCanvas;
  (globalThis as { OffscreenCanvas: unknown }).OffscreenCanvas = undefined;
  const prevDoc = (globalThis as { document?: unknown }).document;
  (globalThis as { document?: unknown }).document = {
    createElement: () => ({
      width: 0,
      height: 0,
      getContext: () => ({
        fillStyle: '',
        strokeStyle: '',
        lineWidth: 1,
        fillRect() {},
        beginPath() {},
        arc() {},
        fill() {},
        moveTo() {},
        lineTo() {},
        stroke() {},
        createRadialGradient() {
          return { addColorStop() {} };
        },
      }),
    }),
  };
  try {
    let compileCalled = 0;
    let compileAsyncCalled = 0;
    const stages: string[] = [];
    await runEngineWarmupPipeline({
      renderer: {
        extensions: { has: () => false },
        compile: () => {
          compileCalled += 1;
          return new Set();
        },
        compileAsync: async () => {
          compileAsyncCalled += 1;
          return new Set();
        },
      } as unknown as THREE.WebGLRenderer,
      scene: {} as THREE.Scene,
      camera: {} as THREE.Camera,
      assetManager: new NavalAssetManager(),
      isSoftwareGl: false,
      isDisposed: () => false,
      cachedKtx2Supported: false,
      onProgress: (s) => stages.push(s.stageKey),
    });
    assert.equal(compileCalled, 1);
    assert.equal(compileAsyncCalled, 0);
    assert.equal(stages[stages.length - 1], 'loadingReady');

    compileCalled = 0;
    compileAsyncCalled = 0;
    await runEngineWarmupPipeline({
      renderer: {
        extensions: { has: (name: string) => name === 'KHR_parallel_shader_compile' },
        compile: () => {
          compileCalled += 1;
          return new Set();
        },
        compileAsync: async () => {
          compileAsyncCalled += 1;
          return new Set();
        },
      } as unknown as THREE.WebGLRenderer,
      scene: {} as THREE.Scene,
      camera: {} as THREE.Camera,
      assetManager: new NavalAssetManager(),
      isSoftwareGl: false,
      isDisposed: () => false,
      cachedKtx2Supported: false,
      onProgress: () => undefined,
    });
    assert.equal(compileCalled, 0);
    assert.equal(compileAsyncCalled, 1);
  } finally {
    disposeCachedProceduralAssets();
    (globalThis as { OffscreenCanvas: unknown }).OffscreenCanvas = prevOffscreen;
    (globalThis as { document?: unknown }).document = prevDoc;
  }
});

