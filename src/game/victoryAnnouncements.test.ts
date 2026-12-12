import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultProfile } from './campaign';
import {
  computeVictoryAnnouncementQueue,
  evaluateVictoryScoreRecord,
  findFirstUncompletedChapterIndex,
  isDlcSeaUnlocked,
  type ChapterMapItem,
} from './victoryAnnouncements';

test('Base Act 3 first finale queues DLC I teaser and NG+ card with exact Russian copy', () => {
  const profile = {
    ...createDefaultProfile(),
    unlockedAct: 3 as const,
    campaignCleared: true,
    ngPlusUnlocked: true,
    clearedDlcSeas: [],
    seenVictoryAnnouncements: [],
  };

  const queue = computeVictoryAnnouncementQueue({
    profile,
    runContext: { isVictory: true, act: 3, activeSeaId: 'base3', playMode: 'campaign' },
    language: 'ru',
  });

  assert.equal(queue.length, 2);
  assert.equal(queue[0].id, 'dlc1Teaser');
  assert.equal(
    queue[0].body,
    'За горизонтом — зелёная мгла. Клара клянётся, что видела мангры там, где карта обещает только воду. Отмели зовут, капитан.',
  );
  assert.equal(queue[0].ctaLabel, 'Открыть морскую карту');

  assert.equal(queue[1].id, 'ngPlusTeaser');
  assert.equal(queue[1].title, 'Море пересобралось — Легенда капитана');
  assert.equal(
    queue[1].body,
    'Маяки горят. Но море не забыло. Легенда капитана: порядок морей пересобран, флагманы вернулись с новыми фазами.',
  );
  assert.equal(queue[1].ctaLabel, 'Смотреть');
});

test('Already-seen announcements do not spam on repeat victories', () => {
  const profile = {
    ...createDefaultProfile(),
    unlockedAct: 3 as const,
    campaignCleared: true,
    ngPlusUnlocked: true,
    seenVictoryAnnouncements: ['dlc1Teaser', 'ngPlusTeaser'] as const,
  };

  const queue = computeVictoryAnnouncementQueue({
    profile: { ...profile, seenVictoryAnnouncements: [...profile.seenVictoryAnnouncements] },
    runContext: { isVictory: true, act: 3, activeSeaId: 'base3', playMode: 'campaign' },
    language: 'ru',
  });

  assert.equal(queue.length, 0);
});

test('DLC I victory immediately queues DLC II teaser in the same run', () => {
  const profile = {
    ...createDefaultProfile(),
    unlockedAct: 3 as const,
    campaignCleared: true,
    ngPlusUnlocked: true,
    clearedDlcSeas: ['dlc1' as const],
    seenVictoryAnnouncements: ['dlc1Teaser' as const, 'ngPlusTeaser' as const],
  };

  const queue = computeVictoryAnnouncementQueue({
    profile,
    runContext: { isVictory: true, act: 1, activeSeaId: 'dlc1', playMode: 'campaign' },
    language: 'ru',
  });

  assert.equal(queue.length, 1);
  assert.equal(queue[0].id, 'dlc2Teaser');
  assert.equal(
    queue[0].body,
    'На севере молчат. Слишком тихо. Сорен говорит: там лёд поёт перед бурей.',
  );
});

test('DLC II victory queues DLC III teaser and gates DLC III unlock behind DLC II', () => {
  assert.equal(isDlcSeaUnlocked('dlc1', []), true);
  assert.equal(isDlcSeaUnlocked('dlc2', []), true);
  assert.equal(isDlcSeaUnlocked('dlc3', ['dlc1']), false);
  assert.equal(isDlcSeaUnlocked('dlc3', ['dlc2']), true);

  const profile = {
    ...createDefaultProfile(),
    unlockedAct: 3 as const,
    campaignCleared: true,
    ngPlusUnlocked: true,
    clearedDlcSeas: ['dlc1' as const, 'dlc2' as const],
    seenVictoryAnnouncements: ['dlc1Teaser' as const, 'ngPlusTeaser' as const, 'dlc2Teaser' as const],
  };

  const queue = computeVictoryAnnouncementQueue({
    profile,
    runContext: { isVictory: true, act: 2, activeSeaId: 'dlc2', playMode: 'campaign' },
    language: 'ru',
  });

  assert.equal(queue.length, 1);
  assert.equal(queue[0].id, 'dlc3Teaser');
  assert.equal(
    queue[0].body,
    'Море, где некому плыть. Белая соль вместо волн. Хроника дрожит в руках.',
  );
});

test('Clearing base + all 3 DLCs queues Endless Maelstrom card with best wave/score', () => {
  const profile = {
    ...createDefaultProfile(),
    unlockedAct: 3 as const,
    campaignCleared: true,
    ngPlusUnlocked: true,
    clearedDlcSeas: ['dlc1' as const, 'dlc2' as const, 'dlc3' as const],
    endlessBestWave: 9,
    endlessBestScore: 14800,
    seenVictoryAnnouncements: [
      'dlc1Teaser' as const,
      'ngPlusTeaser' as const,
      'dlc2Teaser' as const,
      'dlc3Teaser' as const,
    ],
  };

  const queue = computeVictoryAnnouncementQueue({
    profile,
    runContext: { isVictory: true, act: 3, activeSeaId: 'dlc3', playMode: 'campaign' },
    language: 'ru',
  });

  assert.equal(queue.length, 1);
  assert.equal(queue[0].id, 'endlessWaiting');
  assert.equal(queue[0].title, 'Бесконечный Мальстрём ждёт');
  assert.ok(queue[0].body.includes('9 волн'));
  assert.ok(queue[0].body.includes('14800'));
});

test('evaluateVictoryScoreRecord detects new records accurately', () => {
  assert.deepEqual(evaluateVictoryScoreRecord(1250, 1000), {
    bestScore: 1250,
    previousBestScore: 1000,
    isNewRecord: true,
  });
  assert.deepEqual(evaluateVictoryScoreRecord(900, 1000), {
    bestScore: 1000,
    previousBestScore: 1000,
    isNewRecord: false,
  });
});

test('findFirstUncompletedChapterIndex focuses first uncompleted unlocked act or DLC', () => {
  const items: ChapterMapItem[] = [
    { kind: 'act', actId: 1 },
    { kind: 'act', actId: 2 },
    { kind: 'act', actId: 3 },
    { kind: 'ngPlus' },
    { kind: 'endless' },
    { kind: 'dlc', seaId: 'dlc1' },
    { kind: 'dlc', seaId: 'dlc2' },
    { kind: 'dlc', seaId: 'dlc3' },
  ];

  const baseCleared = {
    unlockedAct: 3 as const,
    campaignCleared: true,
    clearedDlcSeas: [] as ('dlc1' | 'dlc2' | 'dlc3')[],
  };
  assert.equal(findFirstUncompletedChapterIndex(items, baseCleared), 5); // dlc1

  const dlc1Cleared = {
    ...baseCleared,
    clearedDlcSeas: ['dlc1' as const],
  };
  assert.equal(findFirstUncompletedChapterIndex(items, dlc1Cleared), 6); // dlc2
});
