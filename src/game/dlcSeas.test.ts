import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DLC_SEA_IDS,
  DLC_SEA_SPECS,
  DLC_TOOL_IDS,
  DLC_TOOL_SPECS,
  NG_PLUS_ACT_ORDER,
  NG_PLUS_AFFIX_IDS,
  RETRO_SECRET_IDS,
  computeTideState,
  pickNgPlusAffix,
  stepFrostFreeze,
} from './dlcSeas';
import {
  applyDlcSeaCompletion,
  createDefaultProfile,
  recordRetroSecretCompletion,
} from './campaign';

test('All 3 DLC seas define unique biomes, enemies, tools, and completion unlocks', () => {
  assert.deepEqual(DLC_SEA_IDS, ['dlc1', 'dlc2', 'dlc3']);
  assert.deepEqual(DLC_TOOL_IDS, ['anchorHook', 'icebreakerProw', 'wingSail']);
  assert.equal(RETRO_SECRET_IDS.length, 6);
  assert.deepEqual(NG_PLUS_ACT_ORDER, [2, 1, 3]);
  assert.equal(NG_PLUS_AFFIX_IDS.length, 4);

  assert.notEqual(DLC_SEA_SPECS.dlc1.palette.seaTint, DLC_SEA_SPECS.dlc2.palette.seaTint);
  assert.notEqual(DLC_SEA_SPECS.dlc2.palette.seaTint, DLC_SEA_SPECS.dlc3.palette.seaTint);
  assert.equal(DLC_SEA_SPECS.dlc3.windIndependent, true);

  let profile = createDefaultProfile();
  const c1 = applyDlcSeaCompletion(profile, 'dlc1', 4200, 10, 2, 100);
  assert.equal(c1.grantedTool, 'anchorHook');
  assert.ok(c1.profile.ownedDlcTools.includes('anchorHook'));
  assert.ok(c1.profile.ownedBanners.includes('emeraldCrown'));
  assert.ok(c1.profile.unlockedExtraLogs.includes('logDlc1'));

  const retro = recordRetroSecretCompletion(c1.profile, 'retroMangroveCoffer');
  assert.equal(retro.newlyCompleted, true);
  assert.equal(retro.gloryEarned, 45);
  assert.equal(DLC_TOOL_SPECS.anchorHook.retroSecretIds.length, 2);

  const c3 = applyDlcSeaCompletion(retro.profile, 'dlc3', 9800, 16, 4, 200, {
    crownTideActive: true,
  });
  assert.equal(c3.grantedTool, 'wingSail');
  assert.equal(c3.gloryEarned, DLC_SEA_SPECS.dlc3.rewardGlory * 2);
  assert.ok(c3.profile.unlockedExtraLogs.includes('logFinaleVii'));
});

test('DLC 1 tide cycle, DLC 2 frost break, and NG+ affixes operate deterministically', () => {
  const high = computeTideState(0);
  const low = computeTideState(75);
  assert.equal(high.phase, 'high');
  assert.equal(high.lowTideOpen, false);
  assert.equal(low.phase, 'low');
  assert.equal(low.lowTideOpen, true);

  const frostTick = stepFrostFreeze(3.0, 0.5, false);
  assert.equal(frostTick.frozen, true);
  assert.equal(frostTick.frostSec, 2.5);

  const frostBreak = stepFrostFreeze(2.5, 0.016, true);
  assert.equal(frostBreak.frozen, false);
  assert.equal(frostBreak.brokeFree, true);

  assert.equal(pickNgPlusAffix(1, 0, false), null);
  assert.ok(pickNgPlusAffix(1, 0, true) !== null);
});
