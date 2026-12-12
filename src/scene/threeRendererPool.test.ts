import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  _resetSoftwareWebGLCacheForTests,
  _setPooledRendererForTests,
  acquireThreeRenderer,
  detectSoftwareWebGL,
  disposeSharedThreeRenderer,
  getSharedRendererPoolStats,
  isSoftwareRendererString,
  markSceneTexturesDirty,
  releaseThreeRenderer,
  restorePooledRendererAfterContextLost,
  type PooledThreeRenderer,
} from './threeRendererPool';

test('detectSoftwareWebGL memoizes detection result and avoids repeated GL queries', () => {
  _resetSoftwareWebGLCacheForTests();
  let getParamCalls = 0;

  const mockGl = {
    getExtension(name: string) {
      return name === 'WEBGL_debug_renderer_info' ? { UNMASKED_RENDERER_WEBGL: 0x9246 } : null;
    },
    getParameter() {
      getParamCalls += 1;
      return 'Google SwiftShader';
    },
  } as unknown as WebGLRenderingContext;

  assert.equal(detectSoftwareWebGL(mockGl), true);
  assert.equal(detectSoftwareWebGL(mockGl), true);
  assert.equal(detectSoftwareWebGL(null), true);
  assert.equal(getParamCalls, 1);

  assert.equal(isSoftwareRendererString('ANGLE (NVIDIA RTX 4080)'), false);
  assert.equal(isSoftwareRendererString('llvmpipe (LLVM 15.0)'), true);
  _resetSoftwareWebGLCacheForTests();
});

test('renderer pool reuses entry on release/reacquire without calling renderer.dispose()', () => {
  _setPooledRendererForTests(null);
  let disposeCalls = 0;
  let envDisposeCalls = 0;
  let removedFromParent = 0;
  const fakeParent = {
    removeChild() {
      removedFromParent += 1;
    },
  };
  const fakeDom = { parentNode: fakeParent } as unknown as HTMLCanvasElement;
  const fakeEntry: PooledThreeRenderer = {
    renderer: {
      domElement: fakeDom,
      setSize() {},
      dispose() {
        disposeCalls += 1;
      },
    } as unknown as THREE.WebGLRenderer,
    isSoftwareGl: true,
    envTexture: {
      dispose() {
        envDisposeCalls += 1;
      },
    } as unknown as THREE.Texture,
    composer: null,
    renderPass: null,
    bloomPass: null,
    smaaPass: null,
    shadersCompiled: true,
    ktx2SupportedCache: false,
    inUse: true,
    mountCount: 1,
  };

  _setPooledRendererForTests(fakeEntry);
  releaseThreeRenderer(fakeEntry);
  assert.equal(disposeCalls, 0);
  assert.equal(envDisposeCalls, 0);
  assert.equal(removedFromParent, 1);
  assert.equal(getSharedRendererPoolStats().inUse, false);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera();
  const reacquired = acquireThreeRenderer({
    width: 1280,
    height: 720,
    bloomStrength: 0.2,
    scene,
    camera,
  });
  assert.equal(reacquired, fakeEntry);
  assert.equal(reacquired.inUse, true);
  assert.equal(reacquired.mountCount, 2);
  assert.equal(reacquired.shadersCompiled, true);

  disposeSharedThreeRenderer();
  assert.equal(disposeCalls, 1);
  assert.equal(envDisposeCalls, 1);
  assert.equal(getSharedRendererPoolStats().hasPooledRenderer, false);
});

test('restorePooledRendererAfterContextLost resets flags and marks scene + uniform textures dirty', () => {
  const stdTex = new THREE.Texture();
  const shaderTex = new THREE.Texture();
  const stdVersionBefore = stdTex.version;
  const shaderVersionBefore = shaderTex.version;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera();
  scene.add(
    new THREE.Mesh(
      new THREE.BufferGeometry(),
      new THREE.MeshStandardMaterial({ map: stdTex }),
    ),
  );
  scene.add(
    new THREE.Mesh(
      new THREE.BufferGeometry(),
      new THREE.ShaderMaterial({ uniforms: { uLookup: { value: shaderTex } } }),
    ),
  );

  let composerDisposed = 0;
  const fakeEntry: PooledThreeRenderer = {
    renderer: {} as THREE.WebGLRenderer,
    isSoftwareGl: false,
    envTexture: new THREE.Texture(),
    composer: {
      dispose() {
        composerDisposed += 1;
      },
    } as unknown as PooledThreeRenderer['composer'],
    renderPass: null,
    bloomPass: null,
    smaaPass: null,
    shadersCompiled: true,
    ktx2SupportedCache: true,
    inUse: true,
    mountCount: 1,
  };

  restorePooledRendererAfterContextLost(fakeEntry, {
    width: 1024,
    height: 768,
    bloomStrength: 0.18,
    scene,
    camera,
  });

  assert.equal(fakeEntry.shadersCompiled, false);
  assert.equal(fakeEntry.ktx2SupportedCache, null);
  assert.equal(composerDisposed, 1);
  assert.equal(stdTex.version, stdVersionBefore + 1);
  assert.equal(shaderTex.version, shaderVersionBefore + 1);
  assert.equal(markSceneTexturesDirty(scene), 2);
});
