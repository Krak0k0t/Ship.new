import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computePlayerStats,
  createDefaultProfile,
  loadCaptainProfile,
  unlockOrEquipHullModule,
} from './campaign';
import {
  createDefaultRunMerchantBuffs,
  purchaseMerchantOffer,
} from './encounters';
import {
  computeCompassBearingDeg,
  stepWhirlpoolSlingshot,
} from './sailingPhysics';
import { HULL_MODULE_SPECS } from './shipClasses';
import { advanceWaveBounty, pickWaveBounty } from './voyageSystems';

test('Hull modules unlock, equip, and grant ram/icebreaker/sail bonuses', () => {
  const base = createDefaultProfile();
  assert.equal(base.equippedHullModule, 'standard');
  assert.deepEqual(base.ownedHullModules, ['standard']);

  const wealthy = { ...base, doubloons: 600 };
  const boughtRam = unlockOrEquipHullModule(wealthy, 'ironRam');
  assert.equal(boughtRam.changed, true);
  assert.equal(boughtRam.action, 'unlocked');
  assert.equal(boughtRam.profile.equippedHullModule, 'ironRam');
  assert.equal(boughtRam.profile.doubloons, 600 - HULL_MODULE_SPECS.ironRam.cost);

  const statsRam = computePlayerStats('normal', boughtRam.profile.upgrades, [], [], {
    hullModule: 'ironRam',
    figurehead: 'ram',
  });
  assert.ok(statsRam.ramBonusMult >= 1.7);
  assert.ok(statsRam.obstacleDamageReduction >= 0.27);

  const statsIce = computePlayerStats('normal', base.upgrades, [], [], {
    hullModule: 'icebreaker',
    figurehead: 'serpent',
  });
  assert.equal(statsIce.obstacleDamageReduction, 0.45);
  assert.equal(statsIce.dreadAuraSlow, 0.22);

  const statsAux = computePlayerStats('normal', base.upgrades, [], [], {
    hullModule: 'auxSails',
  });
  assert.ok(statsAux.speedMult > 1.05);
  assert.ok(statsAux.turnMult > 1.08);
});

test('Legacy CaptainProfile without hullModule fields migrates safely', () => {
  const store = {
    data: new Map<string, string>(),
    getItem(k: string) {
      return this.data.get(k) ?? null;
    },
    setItem(k: string, v: string) {
      this.data.set(k, v);
    },
    removeItem(k: string) {
      this.data.delete(k);
    },
  };
  store.setItem(
    'black_pennant_captain_profile_v1',
    JSON.stringify({ unlockedAct: 2, doubloons: 120 }),
  );
  const loaded = loadCaptainProfile(store);
  assert.equal(loaded.unlockedAct, 2);
  assert.equal(loaded.equippedHullModule, 'standard');
  assert.deepEqual(loaded.ownedHullModules, ['standard']);
});

test('computeCompassBearingDeg returns exact 0..359 cardinal bearings', () => {
  assert.equal(computeCompassBearingDeg(0, 0, 0, -50), 0);
  assert.equal(computeCompassBearingDeg(0, 0, 50, 0), 90);
  assert.equal(computeCompassBearingDeg(0, 0, 0, 50), 180);
  assert.equal(computeCompassBearingDeg(0, 0, -50, 0), 270);
  const ne = computeCompassBearingDeg(0, 0, 40, -40);
  assert.equal(ne, 45);
});

test('stepWhirlpoolSlingshot charges in outer ring and triggers speed boost on exit', () => {
  let charge = 0;
  let boost = 0;
  let res = stepWhirlpoolSlingshot(charge, boost, true, false, 1.0);
  assert.ok(res.charge >= 0.6);
  assert.equal(res.justTriggered, false);

  charge = res.charge;
  boost = res.boostTimer;
  res = stepWhirlpoolSlingshot(charge, boost, false, false, 0.016);
  assert.equal(res.justTriggered, true);
  assert.ok(res.boostTimer > 3.0);
  assert.equal(res.charge, 0);
});

test('Expanded WaveBountyId supports huntCaptain, destroyBeacon, and stormHold', () => {
  const captainOrder = pickWaveBounty(2, 2, 4 / 7 + 0.01);
  assert.equal(captainOrder.id, 'huntCaptain');
  assert.equal(captainOrder.target, 1);
  const done = advanceWaveBounty(captainOrder, 'huntCaptain', 1);
  assert.equal(done.justCompleted, true);
  assert.equal(done.nextState?.completed, true);

  const beaconOrder = pickWaveBounty(1, 3, 5 / 7 + 0.01);
  assert.equal(beaconOrder.id, 'destroyBeacon');
  assert.equal(beaconOrder.target, 1);

  const stormOrder = pickWaveBounty(2, 3, 6 / 7 + 0.01);
  assert.equal(stormOrder.id, 'stormHold');
  assert.ok(stormOrder.target >= 10);
});

test('Smuggler mid-run merchant offers cursedVolley and smugglerArmor work cleanly', () => {
  const buffs = createDefaultRunMerchantBuffs();
  const r1 = purchaseMerchantOffer({
    offerId: 'cursedVolley',
    spendableDoubloons: 120,
    buffs,
    hullHp: 60,
    hullMaxHp: 100,
    morale: 75,
  });
  assert.equal(r1.purchased, true);
  assert.equal(r1.nextBuffs.armorPierceBonus, 0.25);
  assert.ok(r1.nextBuffs.damageMult > 1.15);

  const r2 = purchaseMerchantOffer({
    offerId: 'smugglerArmor',
    spendableDoubloons: 60,
    buffs: r1.nextBuffs,
    hullHp: 50,
    hullMaxHp: 100,
    morale: 75,
  });
  assert.equal(r2.purchased, true);
  assert.equal(r2.nextHullHp, 80);
  assert.equal(r2.nextBuffs.collisionReduction, 0.25);
});
