import test from 'node:test';
import assert from 'node:assert/strict';
import { computeModalPageLayout, slicePage } from './modalPagination';

test('slicePage slices items accurately and clamps out-of-range page numbers', () => {
  const items = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
  const p0 = slicePage(items, 0, 3);
  assert.deepEqual(p0.items, ['a', 'b', 'c']);
  assert.equal(p0.page, 0);
  assert.equal(p0.totalPages, 3);

  const p2 = slicePage(items, 2, 3);
  assert.deepEqual(p2.items, ['g']);
  assert.equal(p2.page, 2);

  const clampedHigh = slicePage(items, 99, 3);
  assert.equal(clampedHigh.page, 2);
  assert.deepEqual(clampedHigh.items, ['g']);

  const clampedLow = slicePage(items, -4, 3);
  assert.equal(clampedLow.page, 0);
  assert.deepEqual(clampedLow.items, ['a', 'b', 'c']);

  const empty = slicePage([], 0, 4);
  assert.equal(empty.totalPages, 1);
  assert.equal(empty.page, 0);
  assert.deepEqual(empty.items, []);
});

test('computeModalPageLayout classifies desktop, tablet, mobile, and short landscape viewports', () => {
  const desktop = computeModalPageLayout(1280, 720);
  assert.equal(desktop.isCompactWidth, false);
  assert.equal(desktop.isTabletOrNarrow, false);
  assert.equal(desktop.isShortHeight, false);
  assert.equal(desktop.isTightViewport, false);

  const mobile = computeModalPageLayout(390, 844);
  assert.equal(mobile.isCompactWidth, true);
  assert.equal(mobile.isTabletOrNarrow, true);
  assert.equal(mobile.isTightViewport, true);

  const shortLandscape = computeModalPageLayout(844, 390);
  assert.equal(shortLandscape.isShortHeight, true);
  assert.equal(shortLandscape.isTightViewport, true);
});
