import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_KEY_BINDINGS,
  GRAPHICS_PRESETS,
  computeEffectivePixelRatio,
  computeSeaMeshAnchor,
  shouldCaptureGameplayKey,
  shouldRunDynamicResolution,
  shouldUseComposer,
} from './settings';

test('ultra graphics preset invariants remain completely untouched', () => {
  assert.deepEqual(GRAPHICS_PRESETS.ultra, {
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
  });

  assert.equal(GRAPHICS_PRESETS.low.swellMultiplier, 1);
  assert.equal(GRAPHICS_PRESETS.medium.swellMultiplier, 2);
  assert.equal(GRAPHICS_PRESETS.high.swellMultiplier, 3);
  assert.equal(GRAPHICS_PRESETS.ultra.swellMultiplier, 5);

  assert.equal(GRAPHICS_PRESETS.low.speedSprayCount, 30);
  assert.equal(GRAPHICS_PRESETS.medium.speedSprayCount, 60);
  assert.equal(GRAPHICS_PRESETS.high.speedSprayCount, 80);
  assert.equal(GRAPHICS_PRESETS.ultra.speedSprayCount, 100);

  assert.equal(GRAPHICS_PRESETS.low.lighthouseBeams, 0);
  assert.equal(GRAPHICS_PRESETS.medium.lighthouseBeams, 1);
  assert.equal(GRAPHICS_PRESETS.high.lighthouseBeams, 2);
  assert.equal(GRAPHICS_PRESETS.ultra.lighthouseBeams, 3);
});

test('low graphics preset bypasses EffectComposer, disables DRS thrashing, and caps pixelRatio at 1.0', () => {
  assert.equal(GRAPHICS_PRESETS.low.pixelRatioCap, 1.0);
  assert.equal(
    shouldUseComposer({
      hasComposer: true,
      isSoftwareGl: false,
      bloomEnabled: GRAPHICS_PRESETS.low.bloomEnabled,
      smaaEnabled: false,
    }),
    false,
  );
  assert.equal(
    shouldUseComposer({
      hasComposer: true,
      isSoftwareGl: false,
      bloomEnabled: GRAPHICS_PRESETS.ultra.bloomEnabled,
      smaaEnabled: true,
    }),
    true,
  );
  assert.equal(shouldRunDynamicResolution('low', false), false);
  assert.equal(shouldRunDynamicResolution('ultra', false), true);
  assert.equal(shouldRunDynamicResolution('ultra', true), false);
  assert.equal(computeEffectivePixelRatio('low', 2, 0.68, false, false), 1.0);
  assert.equal(computeEffectivePixelRatio('ultra', 2, 1.0, false, false), 2.0);
});

test('computeSeaMeshAnchor snaps ocean mesh position on low preset to prevent vertex swimming and leaves ultra exact', () => {
  const step = 740 / 64;
  const snapped = computeSeaMeshAnchor(13.4, -27.9, 'low', 740, 64);
  assert.equal(snapped.x, Math.round(13.4 / step) * step);
  assert.equal(snapped.z, Math.round(-27.9 / step) * step);

  const exactUltra = computeSeaMeshAnchor(13.4, -27.9, 'ultra', 740, 144);
  assert.deepEqual(exactUltra, { x: 13.4, z: -27.9 });
});

test('shouldCaptureGameplayKey intercepts Q/E with preventDefault while ignoring OS modifiers, modals, and inputs', () => {
  const baseCtx = {
    mode: 'playing' as const,
    modalOpen: false,
    isFormControl: false,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
  };

  const qRes = shouldCaptureGameplayKey(DEFAULT_KEY_BINDINGS, 'KeyQ', baseCtx);
  assert.deepEqual(qRes, { handle: true, preventDefault: true, mapped: 'firePort' });

  const eRes = shouldCaptureGameplayKey(DEFAULT_KEY_BINDINGS, 'KeyE', baseCtx);
  assert.deepEqual(eRes, { handle: true, preventDefault: true, mapped: 'fireStbd' });

  assert.equal(
    shouldCaptureGameplayKey(DEFAULT_KEY_BINDINGS, 'KeyQ', { ...baseCtx, ctrlKey: true }).handle,
    false,
  );
  assert.equal(
    shouldCaptureGameplayKey(DEFAULT_KEY_BINDINGS, 'KeyE', { ...baseCtx, altKey: true }).handle,
    false,
  );
  assert.equal(
    shouldCaptureGameplayKey(DEFAULT_KEY_BINDINGS, 'KeyQ', { ...baseCtx, modalOpen: true }).handle,
    false,
  );
  assert.equal(
    shouldCaptureGameplayKey(DEFAULT_KEY_BINDINGS, 'KeyE', { ...baseCtx, isFormControl: true }).handle,
    false,
  );
  assert.equal(
    shouldCaptureGameplayKey(DEFAULT_KEY_BINDINGS, 'KeyT', baseCtx).handle,
    false,
  );

  assert.deepEqual(
    shouldCaptureGameplayKey(DEFAULT_KEY_BINDINGS, 'ArrowDown', { ...baseCtx, mode: 'title' }),
    { handle: false, preventDefault: true, mapped: null },
  );
  assert.deepEqual(
    shouldCaptureGameplayKey(DEFAULT_KEY_BINDINGS, 'KeyQ', { ...baseCtx, mode: 'title' }),
    { handle: false, preventDefault: true, mapped: null },
  );
  assert.deepEqual(
    shouldCaptureGameplayKey(DEFAULT_KEY_BINDINGS, 'Space', { ...baseCtx, mode: 'paused' }),
    { handle: false, preventDefault: true, mapped: null },
  );
  assert.deepEqual(
    shouldCaptureGameplayKey(DEFAULT_KEY_BINDINGS, 'Space', { ...baseCtx, mode: 'victory' }),
    { handle: false, preventDefault: true, mapped: null },
  );
  assert.deepEqual(
    shouldCaptureGameplayKey(DEFAULT_KEY_BINDINGS, 'Escape', { ...baseCtx, mode: 'paused' }),
    { handle: true, preventDefault: true, mapped: 'pause' },
  );
});
