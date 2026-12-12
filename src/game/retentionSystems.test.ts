import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BANNER_IDS,
  CONTRACT_OBJECTIVE_IDS,
  CURSED_STAKE_IDS,
  OFFICER_SYNERGY_IDS,
  SEA_LAW_IDS,
  TAVERN_OFFICER_IDS,
  buildCaptainShowcaseCard,
  buyRumorMap,
  claimDailyLogEntry,
  claimWeeklyPilotTale,
  computeActiveSynergies,
  computeGeneratedContractMods,
  generateDailyContracts,
  generateDailyLogEntry,
  generateWeeklyRotationContracts,
  hireOrToggleTavernOfficer,
  resolveGeneratedContractResult,
  rollCalmRitualCatch,
  syncDailyPortCycle,
  unlockOrEquipBanner,
  unlockOrEquipCosmetic,
} from './retentionSystems';
import {
  SHIP_CLASS_IDS,
  SHIP_CLASS_SPECS,
} from './shipClasses';
import {
  MAX_ACTIVE_OFFICERS,
  applyActCompletion,
  createDefaultProfile,
  getUpgradeCost,
  loadCaptainProfile,
  purchaseUpgrade,
  recordSecretCompletion,
  saveCaptainProfile,
  type MinimalStorage,
} from './campaign';
import { SECRET_QUEST_IDS } from './secrets';

function createMemoryStorage(): MinimalStorage {
  const data = new Map<string, string>();
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => {
      data.set(k, v);
    },
    removeItem: (k) => {
      data.delete(k);
    },
  };
}

test('Brigantine ship class and 5-tier upgrade economy match Appendix G specs', () => {
  assert.deepEqual(SHIP_CLASS_IDS, ['sloop', 'brigantine', 'frigate', 'manowar']);
  assert.equal(SHIP_CLASS_SPECS.brigantine.cost, 800);
  assert.equal(SHIP_CLASS_SPECS.brigantine.upgradeCap, 4);
  assert.equal(SHIP_CLASS_SPECS.frigate.cost, 2400);
  assert.equal(SHIP_CLASS_SPECS.frigate.upgradeCap, 5);
  assert.equal(SHIP_CLASS_SPECS.manowar.cost, 5600);
  assert.equal(SHIP_CLASS_SPECS.manowar.upgradeCap, 5);

  const costs = [0, 1, 2, 3, 4].map((lv) => getUpgradeCost('hull', lv, 5));
  assert.deepEqual(costs, [150, 300, 500, 800, 1200]);
  const lineSum = costs.reduce<number>((acc, c) => acc + (c ?? 0), 0);
  assert.equal(lineSum, 2950);
  assert.equal(lineSum * 4, 11800);

  let p = { ...createDefaultProfile(), doubloons: 6000, ownedShipClasses: ['sloop', 'brigantine'] as any, shipClass: 'brigantine' as const };
  const up1 = purchaseUpgrade(p, 'cannons');
  assert.equal(up1.purchased, true);
  assert.equal(up1.profile.doubloons, 5850);
});

test('All 9 secrets sum to 405 Glory and unlock phosphor wake when completed', () => {
  let profile = createDefaultProfile();
  let totalGlory = 0;
  for (const sId of SECRET_QUEST_IDS) {
    const res = recordSecretCompletion(profile, sId);
    assert.equal(res.newlyCompleted, true);
    totalGlory += res.gloryEarned;
    profile = res.profile;
  }
  assert.equal(totalGlory, 405);
  assert.equal(profile.glory, 405);
  assert.ok(profile.ownedWakes.includes('phosphorWake'));
});

test('Procedural Black Contracts cover all 10 objectives, 8 sea laws, weekly rotation, stakes, and retreat', () => {
  assert.equal(CONTRACT_OBJECTIVE_IDS.length, 10);
  assert.equal(SEA_LAW_IDS.length, 8);
  assert.equal(CURSED_STAKE_IDS.length, 4);

  const daily = generateDailyContracts('2026-12-01');
  assert.equal(daily.length, 3);
  assert.deepEqual(daily.map((c) => c.risk), ['normal', 'stormy', 'cursed']);

  const weekly = generateWeeklyRotationContracts('2026-W49');
  assert.equal(weekly.length, 3);
  assert.ok(weekly.every((c) => c.isWeekly && c.gloryReward === 100 && c.weeklyCosmeticId));

  const mods = computeGeneratedContractMods({
    seaLaws: ['crystalPowder', 'doubleStorm'],
    risk: 'cursed',
  });
  assert.ok(mods.reloadMult < 0.8);
  assert.ok(mods.selfDetonateChance > 0);
  assert.ok(mods.rewardMult >= 6);
  assert.equal(mods.allowPlayerSink, false);

  // Victory with Crown Tide 2x Glory
  let profile = { ...createDefaultProfile(), doubloons: 1000, glory: 50, upgrades: { hull: 3, cannons: 2, sails: 1, rigging: 1 } };
  const win = resolveGeneratedContractResult(profile, weekly[1], 'victory', {
    crownTideActive: true,
    weekKey: '2026-W49',
  });
  assert.equal(win.gloryDelta, 200);
  assert.ok(win.doubloonsDelta > 0);
  assert.ok(win.profile.completedWeeklyContractIds.includes(weekly[1].id));

  // Tactical retreat pays half reward without losing stake
  const cursed = { ...weekly[2], stake: 'halfDoubloons' as const };
  const retreat = resolveGeneratedContractResult(profile, cursed, 'retreat');
  assert.equal(retreat.doubloonsDelta, Math.round(cursed.doubloonsReward * 0.5));
  assert.equal(retreat.stakeLost, undefined);

  // Defeat on cursed executes selected stake
  const defeatGold = resolveGeneratedContractResult(profile, cursed, 'defeat');
  assert.equal(defeatGold.doubloonsDelta, -500);
  assert.equal(defeatGold.stakeLost, 'halfDoubloons');

  const defeatUpg = resolveGeneratedContractResult(
    profile,
    { ...cursed, stake: 'rollbackUpgrade' },
    'defeat',
  );
  assert.equal(defeatUpg.profile.upgrades.hull, 2);
});

test('Tavern secret officers require secrets, combine into 5 synergies, and respect 3-slot cap', () => {
  assert.equal(TAVERN_OFFICER_IDS.length, 10);
  assert.equal(OFFICER_SYNERGY_IDS.length, 5);

  let profile = createDefaultProfile();
  assert.equal(hireOrToggleTavernOfficer(profile, 'haldor').action, 'locked');

  profile = {
    ...profile,
    glory: 1000,
    completedSecrets: ['lighthouse', 'beamBell', 'thunderChain', 'stormEye'],
  };
  const h1 = hireOrToggleTavernOfficer(profile, 'haldor');
  assert.equal(h1.action, 'hired');
  profile = h1.profile;

  const h2 = hireOrToggleTavernOfficer(profile, 'eyeAstronomer');
  assert.equal(h2.action, 'hired');
  profile = h2.profile;

  assert.deepEqual(computeActiveSynergies(profile.activeTavernOfficers), ['lighthouseSalvo']);

  const h3 = hireOrToggleTavernOfficer(profile, 'askold');
  profile = h3.profile;
  const h4 = hireOrToggleTavernOfficer(profile, 'petrel');
  profile = h4.profile;
  assert.equal(
    profile.activeOfficers.length + profile.activeTavernOfficers.length,
    MAX_ACTIVE_OFFICERS,
  );
});

test('Daily port cycle, daily logs, rumor maps, weekly pilot tale, calm catches, and banners persist cleanly', () => {
  const mem = createMemoryStorage();
  let profile = syncDailyPortCycle(createDefaultProfile(), '2026-12-01', '2026-W49');
  assert.equal(profile.dailyLogs.length, 1);
  assert.equal(profile.dailyLogs[0].templateId, generateDailyLogEntry('2026-12-01').templateId);

  const claimed = claimDailyLogEntry(profile, '2026-12-01', '2026-W49', SECRET_QUEST_IDS);
  assert.equal(claimed.gloryEarned, 1);
  assert.ok(claimed.revealedSecret !== null);
  profile = { ...claimed.profile, doubloons: 300, glory: 400 };

  const rumor = buyRumorMap(profile, 'maelstrom', 90);
  assert.equal(rumor.purchased, true);
  assert.ok(rumor.profile.portState.rumorMappedSecrets.includes('maelstrom'));
  profile = rumor.profile;

  const pilot = claimWeeklyPilotTale(profile, '2026-W49');
  assert.equal(pilot.claimed, true);
  assert.equal(pilot.gloryEarned, 15);
  profile = pilot.profile;

  const catchEntry = rollCalmRitualCatch('base1', 0.4, '2026-12-01');
  assert.ok(catchEntry.gloryEarned >= 8);
  assert.ok(catchEntry.doubloonsEarned >= 22);

  // NG+ finale unlocks Chronicle Log V, banners, cosmetics, Vexmore spare, +250 Glory
  const ngEnd = applyActCompletion(profile, 3, 5000, 12, 3, 150, {
    ngPlusActive: true,
    vexmoreSpared: true,
  });
  assert.ok(ngEnd.gloryEarned >= 250);
  assert.ok(ngEnd.profile.unlockedExtraLogs.includes('logNgPlus'));
  assert.ok(ngEnd.profile.ownedBanners.includes('twiceSworn'));
  assert.ok(ngEnd.profile.ownedBanners.includes('sovereignShadow'));
  assert.ok(ngEnd.profile.ownedWakes.includes('saltWake'));
  assert.ok(ngEnd.profile.ownedLanterns.includes('crimson'));
  assert.equal(ngEnd.profile.vexmoreSpared, true);

  const eqBanner = unlockOrEquipBanner(ngEnd.profile, 'twiceSworn');
  assert.equal(eqBanner.action, 'equipped');
  const eqSail = unlockOrEquipCosmetic(eqBanner.profile, 'sail', 'scarlet');
  assert.equal(eqSail.action, 'unlocked');

  const card = buildCaptainShowcaseCard(eqSail.profile);
  assert.equal(card.bannerId, 'twiceSworn');
  assert.equal(card.sailDye, 'scarlet');
  assert.equal(BANNER_IDS.length, 6);

  saveCaptainProfile(eqSail.profile, mem);
  const loaded = loadCaptainProfile(mem);
  assert.deepEqual(loaded, eqSail.profile);
});
