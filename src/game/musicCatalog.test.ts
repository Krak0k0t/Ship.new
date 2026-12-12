import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SUBDUED_MUSIC_VOLUME,
  MUSIC_TRACKS,
  buildTrackAudioUrl,
  clampMusicVolume,
  findNextCarouselIndex,
  getMp3CompanionFilename,
  isTrackAvailable,
  pickInitialTrackIndex,
  resolvePlayableTrackFilename,
  resolvePlayableTrackUrls,
  stepCarouselIndex,
} from './musicCatalog';

test('MUSIC_TRACKS uses clean lowercase ASCII snake_case filenames safe for itch.io CDN', () => {
  assert.equal(MUSIC_TRACKS.length, 6);
  const filenames = MUSIC_TRACKS.map((t) => t.filename);
  assert.deepEqual(filenames, [
    'drums_of_the_scarlet_witch.ogg',
    'krig_i_havet.ogg',
    'leviathan.ogg',
    'var_ara_var_plikt.ogg',
    'aquatic_assault_theme.ogg',
    'battle_at_the_gates.ogg',
  ]);
  for (const track of MUSIC_TRACKS) {
    assert.match(track.filename, /^[a-z0-9_]+\.ogg$/);
    assert.ok(track.defaultTitle.length > 3);
    assert.ok(track.defaultSituation.length > 3);
  }
});

test('buildTrackAudioUrl builds relative ./music/ paths with zero leading slashes', () => {
  const url = buildTrackAudioUrl('var_ara_var_plikt.ogg');
  assert.equal(url, './music/var_ara_var_plikt.ogg');
  assert.equal(url.startsWith('/'), false);
});

test('stepCarouselIndex wraps cleanly in both directions', () => {
  assert.equal(stepCarouselIndex(0, -1, 6), 5);
  assert.equal(stepCarouselIndex(5, 1, 6), 0);
  assert.equal(stepCarouselIndex(2, 1, 6), 3);
});

test('findNextCarouselIndex skips missing files when partial set is available and steps normally otherwise', () => {
  const partial = ['drums_of_the_scarlet_witch.ogg', 'leviathan.ogg'];
  assert.equal(findNextCarouselIndex(0, 1, partial), 2);
  assert.equal(findNextCarouselIndex(2, -1, partial), 0);
  assert.equal(isTrackAvailable(MUSIC_TRACKS[3], partial), false);
  assert.equal(findNextCarouselIndex(0, 1, []), 1);
});

test('MP3 companions and ordered source arrays resolve cleanly for Safari/itch.io compatibility', () => {
  assert.equal(
    getMp3CompanionFilename('var_ara_var_plikt.ogg'),
    'var_ara_var_plikt.mp3',
  );
  const both = [
    'drums_of_the_scarlet_witch.ogg',
    'drums_of_the_scarlet_witch.mp3',
    'leviathan.mp3',
  ];
  assert.equal(
    resolvePlayableTrackFilename('drums_of_the_scarlet_witch.ogg', both, false),
    'drums_of_the_scarlet_witch.ogg',
  );
  assert.equal(
    resolvePlayableTrackFilename('drums_of_the_scarlet_witch.ogg', both, true),
    'drums_of_the_scarlet_witch.mp3',
  );
  assert.deepEqual(
    resolvePlayableTrackUrls('drums_of_the_scarlet_witch.ogg', both, false),
    ['./music/drums_of_the_scarlet_witch.ogg', './music/drums_of_the_scarlet_witch.mp3'],
  );
  assert.deepEqual(
    resolvePlayableTrackUrls('drums_of_the_scarlet_witch.ogg', both, true),
    ['./music/drums_of_the_scarlet_witch.mp3', './music/drums_of_the_scarlet_witch.ogg'],
  );
  assert.equal(
    resolvePlayableTrackFilename('leviathan.ogg', both, false),
    'leviathan.mp3',
  );
  assert.equal(isTrackAvailable(MUSIC_TRACKS[2], ['leviathan.mp3']), true);
  assert.equal(resolvePlayableTrackFilename('krig_i_havet.ogg', both, true), null);
});

test('subdued music volume defaults around 28% and clamps cleanly', () => {
  assert.ok(DEFAULT_SUBDUED_MUSIC_VOLUME > 0 && DEFAULT_SUBDUED_MUSIC_VOLUME <= 0.3);
  assert.equal(clampMusicVolume(-0.5), 0);
  assert.equal(clampMusicVolume(1.8), 1);
  assert.equal(clampMusicVolume(Number.NaN), DEFAULT_SUBDUED_MUSIC_VOLUME);
});

test('pickInitialTrackIndex selects uniformly from installed tracks or full catalog fallback', () => {
  const subset = ['krig_i_havet.ogg', 'battle_at_the_gates.mp3'];
  assert.equal(pickInitialTrackIndex(subset, MUSIC_TRACKS, 0.0), 1);
  assert.equal(pickInitialTrackIndex(subset, MUSIC_TRACKS, 0.75), 5);
  assert.equal(pickInitialTrackIndex([], MUSIC_TRACKS, 0.5), 3);
  assert.equal(pickInitialTrackIndex([], MUSIC_TRACKS, 1.5), 5);
});

