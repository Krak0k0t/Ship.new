import type { LanguageCode } from './translations';

export type ExtraTranslationKeys = {
  // New Black Contracts
  contractCursedName: string;
  contractCursedDesc: string;
  contractCalmName: string;
  contractCalmDesc: string;

  // Ammo 4 & Stern Mine & Morale
  ammoFire: string;
  mineBtn: string;
  moraleLabel: string;
  moraleHigh: string;
  moraleLow: string;
  calloutMineDropped: string;
  calloutMineBoom: string;
  calloutMutinyRisk: string;

  // Random Sea Events
  eventKicker: string;
  eventSalvageTitle: string;
  eventAmbushTitle: string;
  eventTidalTitle: string;

  // Enemies & Mythic Monsters (Kraken, Spectral Wraith, Sea Fort)
  bestiaryTab: string;
  bestiaryKillsLabel: string;
  bestiaryWeaknessLabel: string;
  bestiaryBrigName: string;
  bestiaryBrigLore: string;
  bestiaryBrigWeak: string;
  bestiaryFireshipName: string;
  bestiaryFireshipLore: string;
  bestiaryFireshipWeak: string;
  bestiaryMortarName: string;
  bestiaryMortarLore: string;
  bestiaryMortarWeak: string;
  bestiaryHealerName: string;
  bestiaryHealerLore: string;
  bestiaryHealerWeak: string;
  bestiaryWraithName: string;
  bestiaryWraithLore: string;
  bestiaryWraithWeak: string;
  bestiarySeafortName: string;
  bestiarySeafortLore: string;
  bestiarySeafortWeak: string;
  bestiaryKrakenName: string;
  bestiaryKrakenLore: string;
  bestiaryKrakenWeak: string;
  bestiaryBossName: string;
  bestiaryBossLore: string;
  bestiaryBossWeak: string;

  // Kraken & Sea Fort In-Game Alerts
  krakenArrivalKicker: string;
  krakenArrivalTitle: string;
  krakenArmorBroken: string;
  wraithVeilBroken: string;
  seafortSpotted: string;

  // Ship Classes, Figureheads, Captain Perks, Shipyard Breakdown
  tabClasses: string;
  tabPerks: string;
  classSloopName: string;
  classSloopDesc: string;
  classFrigateName: string;
  classFrigateDesc: string;
  classManowarName: string;
  classManowarDesc: string;
  figureheadsTitle: string;
  figNoneName: string;
  figNoneDesc: string;
  figRamName: string;
  figRamDesc: string;
  figSerpentName: string;
  figSerpentDesc: string;
  figPhoenixName: string;
  figPhoenixDesc: string;
  perkIronName: string;
  perkIronDesc: string;
  perkFireName: string;
  perkFireDesc: string;
  perkKrakenName: string;
  perkKrakenDesc: string;
  perkTempestName: string;
  perkTempestDesc: string;
  perkGreedName: string;
  perkGreedDesc: string;
  perkUnlocked: string;
  shipyardSummaryTitle: string;
  statHp: string;
  statDmg: string;
  statReload: string;
  statSpeed: string;
  statSalvo: string;
  statNextDelta: string;

  // Controls, Graphics & Audio Modal
  controlsBtn: string;
  controlsTitle: string;
  controlsSub: string;
  graphicsLabel: string;
  gfxLow: string;
  gfxMedium: string;
  gfxHigh: string;
  gfxUltra: string;
  masterVolLabel: string;
  keybindsTitle: string;
  rebindPrompt: string;
  resetDefaultsBtn: string;
  actSteerPort: string;
  actSteerStbd: string;
  actSailUp: string;
  actSailDown: string;
  actFirePort: string;
  actFireStbd: string;
  actFireBoth: string;
  actSurge: string;
  actHarpoon: string;
  actSmoke: string;
  actStormWake: string;
  actDropMine: string;
  actBoard: string;
  actAmmo1: string;
  actAmmo2: string;
  actAmmo3: string;
  actAmmo4: string;
  actPause: string;
  accTitle: string;
  accUiScaleLabel: string;
  accScaleCompact: string;
  accScaleNormal: string;
  accScaleLarge: string;
  accColorblindLabel: string;
  accReduceEffectsLabel: string;
  gramophoneLabel: string;
  continueBtn: string;
  newVoyageBtn: string;
  voyageModalTitle: string;
  voyageModalSub: string;
  storyAct1Opening: string;
  storyAct2Opening: string;
  storyAct3Opening: string;
  storyAct1Phase2: string;
  storyAct2Phase2: string;
  storyAct3Phase2: string;
  storyBoardDuel: string;
  storyMoraleSurge: string;

  // Chapter Select Modal
  chaptersBtn: string;
  chaptersTitle: string;
  chaptersSub: string;
  statusCleared: string;
  statusAvailable: string;
  statusLocked: string;
  lockedTeaser: string;
  rewardLabel: string;
  playChapterBtn: string;
  switchConfirmTitle: string;
  switchConfirmBody: string;
  confirmSwitchBtn: string;
  cancelBtn: string;

  // Post-Voyage Stats
  statsHeader: string;
  statMiles: string;
  statSunk: string;
  statAccuracy: string;
  statCombo: string;
  statMorale: string;

  // HUD Skill Tooltips & New Ammo 5-7
  ammoMortar: string;
  ammoHarpoonBolt: string;
  ammoCursed: string;
  tipRound: string;
  tipChain: string;
  tipGrape: string;
  tipFire: string;
  tipMortar: string;
  tipHarpoonBolt: string;
  tipCursed: string;
  tipHarpoon: string;
  tipSmoke: string;
  tipStorm: string;
  tipMine: string;
  tipSurge: string;
  tipMorale: string;

  // Controls for Interact & Ammo 5-7
  actInteract: string;
  actAmmo5: string;
  actAmmo6: string;
  actAmmo7: string;

  // Surgeon Officer & Pennant Passives
  officerSurgeonName: string;
  officerSurgeonDesc: string;
  crestCorsairPassive: string;
  crestCrimsonPassive: string;
  crestAshenPassive: string;
  crestAbyssalPassive: string;

  // Interactive Sea Encounters (Wreckage & Floating Merchant)
  wreckagePrompt: string;
  wreckageModalKicker: string;
  wreckageModalTitle: string;
  wreckageModalBody: string;
  wreckageRiskBtn: string;
  wreckageRiskDesc: string;
  wreckageSafeBtn: string;
  wreckageSafeDesc: string;
  wreckageTrapCallout: string;
  wreckageSafeCallout: string;

  merchantEventTitle: string;
  merchantPrompt: string;
  merchantKicker: string;
  merchantTitle: string;
  merchantSub: string;
  merchantWalletLabel: string;
  merchantBuffsActive: string;
  merchantBoughtBtn: string;
  merchantDockedCallout: string;
  offerHullName: string;
  offerHullDesc: string;
  offerPowderName: string;
  offerPowderDesc: string;
  offerPitchName: string;
  offerPitchDesc: string;
  offerFeastName: string;
  offerFeastDesc: string;
  offerCharmName: string;
  offerCharmDesc: string;

  // Elemental & Tactical Navigation
  calloutRogueWave: string;
  calloutRockfall: string;
  calloutPlungingRam: string;
  waypointSetCallout: string;
  waypointClearedCallout: string;
  waypointDistLabel: string;
  radarHint: string;

  // Surgeon Dossier, Captain's Log, Loyalty, Relics, Routes, Mutators, Boarding Spoils
  chronicleOfficerSurgeonLore: string;
  chronicleTabLog: string;
  loyaltyLabel: string;
  loyaltyDone: string;
  loyaltyGunner: string;
  loyaltyBosun: string;
  loyaltyNav: string;
  loyaltySurgeon: string;

  barkSurgeonHeal: string;
  barkRakingCrit: string;
  barkOilIgnite: string;
  barkTreasureFound: string;
  barkConvoySafe: string;

  combatRake: string;
  combatOilIgnite: string;
  combatArcZap: string;
  calloutBottlePicked: string;
  calloutTreasureDug: string;
  calloutConvoySpawned: string;
  calloutConvoySaved: string;
  calloutConvoyLost: string;
  convoyHpLabel: string;
  treasureDistLabel: string;
  hudRelicsLabel: string;

  relicStormCompassName: string;
  relicStormCompassDesc: string;
  relicAlchemistPowderName: string;
  relicAlchemistPowderDesc: string;
  relicVampiricTimberName: string;
  relicVampiricTimberDesc: string;
  relicThunderRodName: string;
  relicThunderRodDesc: string;
  relicCorsairBountyName: string;
  relicCorsairBountyDesc: string;
  relicIronKeelName: string;
  relicIronKeelDesc: string;
  relicPhantomSailsName: string;
  relicPhantomSailsDesc: string;
  relicCursedLedgerName: string;
  relicCursedLedgerDesc: string;

  routeModalKicker: string;
  routeModalTitle: string;
  routeModalSub: string;
  routeCalmName: string;
  routeCalmDesc: string;
  routeSmugglerName: string;
  routeSmugglerDesc: string;
  routeStormName: string;
  routeStormDesc: string;
  routeConvoyName: string;
  routeConvoyDesc: string;

  mutatorModalKicker: string;
  mutatorModalTitle: string;
  mutatorModalSub: string;
  mutatorGaleName: string;
  mutatorGaleDesc: string;
  mutatorGlassName: string;
  mutatorGlassDesc: string;
  mutatorGoldenName: string;
  mutatorGoldenDesc: string;
  mutatorLightningName: string;
  mutatorLightningDesc: string;

  boardingModalKicker: string;
  boardingModalTitle: string;
  boardingModalSub: string;
  boardingRepairBtn: string;
  boardingRepairDesc: string;
  boardingPlunderBtn: string;
  boardingPlunderDesc: string;
  boardingPowderBtn: string;
  boardingPowderDesc: string;

  logFirstSailTitle: string;
  logFirstSailBody: string;
  logCrimsonFangTitle: string;
  logCrimsonFangBody: string;
  logAshenPyreTitle: string;
  logAshenPyreBody: string;
  logBlackSovereignTitle: string;
  logBlackSovereignBody: string;
  logKrakenSlainTitle: string;
  logKrakenSlainBody: string;
  logBottleTreasureTitle: string;
  logBottleTreasureBody: string;
  logConvoyEscortedTitle: string;
  logConvoyEscortedBody: string;
  logWindMasteryTitle: string;
  logWindMasteryBody: string;
  logAbyssalPulseTitle: string;
  logAbyssalPulseBody: string;
  logDepthAwakenedTitle: string;
  logDepthAwakenedBody: string;
  lightningWarningCallout: string;
  lightningAvertedCallout: string;
  lightningStruckCallout: string;
  abyssalEyeCallout: string;
  whirlpoolEjectCallout: string;
  krakenTeaserCallout: string;
  krakenDodgedCallout: string;

  trackScarletTitle: string;
  trackScarletSit: string;
  trackKrigTitle: string;
  trackKrigSit: string;
  trackLeviathanTitle: string;
  trackLeviathanSit: string;
  trackHonorTitle: string;
  trackHonorSit: string;
  trackAquaticTitle: string;
  trackAquaticSit: string;
  trackGatesTitle: string;
  trackGatesSit: string;

  musicCarouselTitle: string;
  musicVolLabel: string;
  musicPrevTrack: string;
  musicNextTrack: string;
  musicPlay: string;
  musicPause: string;
  musicListToggle: string;
  musicAwaitingFiles: string;
  musicAutoCarouselTag: string;

  windGustActiveLabel: string;
  calloutWindGustCaught: string;
  waveBountyHeader: string;
  waveBountyReward: string;
  waveBountyCompletedCallout: string;
  bountyCrestHits: string;
  bountyRamOrBoard: string;
  bountyRideGusts: string;
  bountyKegOrMine: string;
  bountyHuntCaptain: string;
  bountyDestroyBeacon: string;
  bountyStormHold: string;

  hullModulesTitle: string;
  modStandardName: string;
  modStandardDesc: string;
  modIronRamName: string;
  modIronRamDesc: string;
  modIcebreakerName: string;
  modIcebreakerDesc: string;
  modAuxSailsName: string;
  modAuxSailsDesc: string;

  offerCursedName: string;
  offerCursedDesc: string;
  offerArmorName: string;
  offerArmorDesc: string;

  vortexBoostLabel: string;
  calloutVortexBoost: string;

  minimapLegendBtn: string;
  minimapLegendTitle: string;
  legendEnemy: string;
  legendBoss: string;
  legendMerchant: string;
  legendWreck: string;
  legendTreasure: string;
  legendWhirlpool: string;
  legendMine: string;
  legendReef: string;

  mobileFireBtn: string;
  mobileAmmoWheel: string;
  mobileAbilitiesBtn: string;
  mobileHelmStick: string;
  nextPageBtn: string;
  prevPageBtn: string;
  loadingTextures: string;
  loadingKtx2: string;
  loadingWorld: string;
  loadingShaders: string;
  loadingReady: string;
};

const EN: ExtraTranslationKeys = {
  contractCursedName: 'Cursed Hold',
  contractCursedDesc: '+45% cannon dmg & +8% reload; gold slowly drains at sea, foes +15% dmg',
  contractCalmName: 'Dead Calm',
  contractCalmDesc: '2x cannon damage & +25% ramming; top ship speed reduced by 45%',

  ammoFire: '[4] Fire',
  mineBtn: 'Mine [F]',
  moraleLabel: 'Morale',
  moraleHigh: 'Fierce',
  moraleLow: 'Restless',
  calloutMineDropped: 'Powder mine astern! Lure pursuers into the blast!',
  calloutMineBoom: 'Sea mine detonated! Hull timbers shattered!',
  calloutMutinyRisk: 'Low morale slows reloading—sink foes or raise morale!',

  eventKicker: 'Sea Encounter',
  eventSalvageTitle: 'Drifting Wreckage Sighted — Doubloons & Timbers!',
  eventAmbushTitle: 'Corsair Flanker Emerging From Mist!',
  eventTidalTitle: 'Favorable Twilight Swell — Crew Morale Rises!',

  bestiaryTab: 'Bestiary',
  bestiaryKillsLabel: 'Sunk',
  bestiaryWeaknessLabel: 'Weakness',
  bestiaryBrigName: 'Corsair Brig',
  bestiaryBrigLore: 'Swift twin-masted raiders hunting merchant convoys along twilight reefs.',
  bestiaryBrigWeak: 'Broadside at wave crest or ram mid-hull',
  bestiaryFireshipName: 'Ash Fireship',
  bestiaryFireshipLore: 'Unmanned pitch-soaked hulks packed with black powder barrels.',
  bestiaryFireshipWeak: 'Detonate from afar or leap over blast with Wave Surge',
  bestiaryMortarName: 'Siege Mortar Brig',
  bestiaryMortarLore: 'Heavily ballasted artillery ketches lobbing high-arcing shells.',
  bestiaryMortarWeak: 'Chain shot to shred sails, then board at close range',
  bestiaryHealerName: 'Aegis Repair Ketch',
  bestiaryHealerLore: 'Lantern-lit support vessels stitching allied hulls mid-battle.',
  bestiaryHealerWeak: 'Focus early with Fire or Harpoon pull',
  bestiaryWraithName: 'Spectral Wraith',
  bestiaryWraithLore: 'Phantasmic galleons cloaked in astral fog that deflects cold iron.',
  bestiaryWraithWeak: 'Harpoon [R], Storm Wake [X], or Fire [4] shatters spectral veil',
  bestiarySeafortName: 'Obsidian Sea Fort',
  bestiarySeafortLore: 'Bastion Citadel anchored atop volcanic shoals guarding Ember Strait.',
  bestiarySeafortWeak: 'Circle outside twin arcs with Fire & Wave-Crest salvoes',
  bestiaryKrakenName: 'Abyssal Kraken',
  bestiaryKrakenLore: 'Ancient armored leviathan whose chitin shrugs off normal iron shot.',
  bestiaryKrakenWeak: 'Pierce carapace with Harpoon [R], Fire [4], or Storm Wake [X]',
  bestiaryBossName: 'Dread Flagship',
  bestiaryBossLore: 'Admiral warships leading each Act blockade with enraged phase-two volleys.',
  bestiaryBossWeak: 'Bait enraged broadsides, leap with Surge, strike on crest',

  krakenArrivalKicker: 'Leviathan Awakens',
  krakenArrivalTitle: 'Abyssal Kraken — Strike With Harpoon [R], Fire [4] or Storm [X]!',
  krakenArmorBroken: 'Carapace shattered! All cannons deal full damage!',
  wraithVeilBroken: 'Spectral veil pierced! Full broadside damage unlocked!',
  seafortSpotted: 'Obsidian Sea Fort ahead — watch its twin mortar batteries!',

  tabClasses: 'Vessels',
  tabPerks: 'Perks',
  classSloopName: 'Corsair Sloop',
  classSloopDesc: 'Nimble turning & rapid Wave Surge; up to Tier 3 upgrades.',
  classFrigateName: 'War Frigate',
  classFrigateDesc: 'Twin masts, +35 Hull HP, +12% dmg, +1 shot; Tier 4 upgrades.',
  classManowarName: 'Sovereign Man-o’-War',
  classManowarDesc: 'Triple-mast juggernaut: +75 HP, +24% dmg, +2 shots; Tier 5 upgrades.',
  figureheadsTitle: 'Bow Figureheads',
  figNoneName: 'Oaken Prow',
  figNoneDesc: 'Standard carved bow with balanced handling.',
  figRamName: 'Iron Beak Ram',
  figRamDesc: '+35% ramming damage & +15 Hull HP.',
  figSerpentName: 'Gilded Sea Serpent',
  figSerpentDesc: '+18% Doubloons, +10% ramming & Dread Aura (-22% enemy reload within 36m).',
  figPhoenixName: 'Ember Phoenix',
  figPhoenixDesc: '+45% Fire burn damage, +20 HP & +10% Gold.',
  perkIronName: 'Iron Discipline',
  perkIronDesc: '10% faster cannon reload across all vessels.',
  perkFireName: 'Greek Firemaster',
  perkFireDesc: 'Fire shot burns +2.5s longer and pierces monster hides.',
  perkKrakenName: 'Krakenbane Harpoon',
  perkKrakenDesc: '+45% damage vs Krakens, Wraiths & Sea Forts.',
  perkTempestName: 'Tempest Rider',
  perkTempestDesc: '+35% Storm Wake charge gain.',
  perkGreedName: 'Corsair’s Greed',
  perkGreedDesc: '+25% extra Doubloons from kills & completions.',
  perkUnlocked: 'Active',
  shipyardSummaryTitle: 'Current Vessel Telemetry',
  statHp: 'Hull',
  statDmg: 'Power',
  statReload: 'Reload',
  statSpeed: 'Speed',
  statSalvo: 'Salvo',
  statNextDelta: 'Next tier',

  controlsBtn: 'Settings',
  controlsTitle: 'Helm, Graphics & Sound',
  controlsSub: 'Customize key bindings, graphics preset, and master volume.',
  graphicsLabel: 'Graphics Quality',
  gfxLow: 'Low',
  gfxMedium: 'Medium',
  gfxHigh: 'High',
  gfxUltra: 'Ultra',
  masterVolLabel: 'Master Volume',
  keybindsTitle: 'Key & Mouse Bindings',
  rebindPrompt: 'Press key / click...',
  resetDefaultsBtn: 'Reset Defaults',
  actSteerPort: 'Turn Port',
  actSteerStbd: 'Turn Starboard',
  actSailUp: 'Raise Sails',
  actSailDown: 'Lower Sails',
  actFirePort: 'Fire Port',
  actFireStbd: 'Fire Starboard',
  actFireBoth: 'Dual Broadside',
  actSurge: 'Wave Surge',
  actHarpoon: 'Harpoon',
  actSmoke: 'Phantom Smoke',
  actStormWake: 'Storm Wake',
  actDropMine: 'Drop Sea Mine',
  actBoard: 'Board Enemy',
  actAmmo1: 'Ammo: Round',
  actAmmo2: 'Ammo: Chain',
  actAmmo3: 'Ammo: Grape',
  actAmmo4: 'Ammo: Fire',
  actPause: 'Pause / Menu',

  chaptersBtn: 'Sea Chart',
  chaptersTitle: 'Campaign Sea Chart',
  chaptersSub: 'Replay cleared seas for doubloons or chart newly unlocked waters.',
  statusCleared: 'Cleared',
  statusAvailable: 'Available',
  statusLocked: 'Locked',
  lockedTeaser: 'Uncharted waters—defeat the current Act flagship to open this passage.',
  rewardLabel: 'Bounty',
  playChapterBtn: 'Sail Chapter',
  switchConfirmTitle: 'Abandon Current Voyage?',
  switchConfirmBody: 'Switching chapters now forfeits active wave progress and launches the chosen sea.',
  confirmSwitchBtn: 'Switch Sea',
  cancelBtn: 'Stay',

  statsHeader: 'Voyage Log',
  statMiles: 'Nautical Miles',
  statSunk: 'Threats Sunk',
  statAccuracy: 'Shot Accuracy',
  statCombo: 'Peak Combo',
  statMorale: 'Final Morale',

  ammoMortar: '[5] Mortar',
  ammoHarpoonBolt: '[6] Bolt',
  ammoCursed: '[7] Cursed',
  tipRound: 'Heavy iron shot — highest direct hull damage.',
  tipChain: 'Shreds sails (-55% enemy speed) to set up boarding.',
  tipGrape: 'Wide scatter tearing enemy gun crews & reload.',
  tipFire: 'Ignites timber (Burn DoT) and pierces Wraiths & Kraken armor.',
  tipMortar: 'High-arcing explosive shell with AoE splash blast.',
  tipHarpoonBolt: 'Barbed bolt that reels smaller ships closer & shreds sails.',
  tipCursed: 'Hexed iron piercing spectral/kraken armor & slowing enemy reload.',
  tipHarpoon: 'Reels targets into broadsides & shatters Kraken/Wraith armor.',
  tipSmoke: 'Cloaks your vessel in spectral mist, breaking enemy aim.',
  tipStorm: '100% Rage unleashes lightning shockwaves around your hull.',
  tipMine: 'Drops an explosive keg astern that blasts chasing vessels.',
  tipSurge: 'Leaps over incoming cannonballs and mines.',
  tipMorale: 'High crew morale speeds up cannon reload.',

  actInteract: 'Salvage / Trade',
  actAmmo5: 'Ammo: Mortar',
  actAmmo6: 'Ammo: Bolt',
  actAmmo7: 'Ammo: Cursed',

  officerSurgeonName: 'Ship’s Surgeon',
  officerSurgeonDesc: 'Passively stitches planks at sea (+1.6 Hull HP/s) & guards crew health.',
  crestCorsairPassive: 'Passive: +10% Doubloon bounty from battles & contracts.',
  crestCrimsonPassive: 'Passive: +12% Cannon Damage & +8% Storm Rage gain.',
  crestAshenPassive: 'Passive: +10% Ship Speed & +20% Storm Rage gain.',
  crestAbyssalPassive: 'Passive: +20% Armor Pierce vs Kraken/Wraiths, +20% Burn & +8% Gold.',

  wreckagePrompt: 'Salvage Wreckage [G]',
  wreckageModalKicker: 'Drifting Debris',
  wreckageModalTitle: 'Shattered Galleon Wreckage',
  wreckageModalBody: 'Floating chests gleam beside armed powder buoys. Dive deep for the captain’s coffer or skim the drifting crates safely?',
  wreckageRiskBtn: 'Dive Deep for Hold',
  wreckageRiskDesc: 'High Doubloon bounty & +25% Hull repair — risks armed sea mines or a Corsair ambush!',
  wreckageSafeBtn: 'Skim Surface & Depart',
  wreckageSafeDesc: 'Safe modest Doubloons, +12% Hull patch & +8 Crew Morale with zero ambush.',
  wreckageTrapCallout: 'Ambush! Armed mines & raiders erupted from the wreckage!',
  wreckageSafeCallout: 'Surface crates salvaged cleanly — crew spirits rise!',

  merchantEventTitle: 'Neutral Trade Brig Sighted — Open Sea Bazaar!',
  merchantPrompt: 'Hail Merchant [G]',
  merchantKicker: 'Twilight Sea Bazaar',
  merchantTitle: 'Wandering Trade Brig',
  merchantSub: 'Spend Doubloons mid-voyage on hull repairs and temporary fleet buffs for this run.',
  merchantWalletLabel: 'Spendable Doubloons',
  merchantBuffsActive: 'Active Run Buffs',
  merchantBoughtBtn: 'Acquired',
  merchantDockedCallout: 'Merchant departed after a brisk midnight bargain!',
  offerHullName: 'Pitch & Oak Patch',
  offerHullDesc: 'Immediately repairs +45% of your maximum Hull HP.',
  offerPowderName: 'Tempered Black Powder',
  offerPowderDesc: '+18% cannon damage for the remainder of this voyage.',
  offerPitchName: 'Alchemical Greek Pitch',
  offerPitchDesc: '+25% burn & mortar splash power for this voyage.',
  offerFeastName: 'Captain’s Rum Feast',
  offerFeastDesc: 'Restores +25 Crew Morale immediately.',
  offerCharmName: 'Sovereign Wind Charm',
  offerCharmDesc: '+12% Ship Speed and -20% Reload Time for this voyage.',

  calloutRogueWave: 'Rogue Swell rising! Ride the wall of water for plunging rams & mine leaps!',
  calloutRockfall: 'Storm Rockfall! Cliff boulders crushed nearby vessels!',
  calloutPlungingRam: 'Plunging Wave Ram! Massive top-down hull impact!',
  waypointSetCallout: 'Course plotted on chart — follow golden beacon!',
  waypointClearedCallout: 'Chart waypoint cleared.',
  waypointDistLabel: 'WP',
  radarHint: 'Click chart to plot course',

  chronicleOfficerSurgeonLore:
    'Former Crown navy sawbones who burned his commission when Admiral Vance starved wounded prisoners. Keeps oak splints, rum-soaked bandages, and apothecary fire within arm’s reach.',
  chronicleTabLog: 'Captain’s Log',
  loyaltyLabel: 'Loyalty Trial',
  loyaltyDone: 'Sworn (+10% Mastery)',
  loyaltyGunner: 'Sink 18 vessels',
  loyaltyBosun: 'Board 6 enemy ships',
  loyaltyNav: 'Sail 12 nautical miles',
  loyaltySurgeon: 'Uncover 3 Sea Secrets',

  barkSurgeonHeal: 'Surgeon: Keep steady, Captain — planks patched and bleeding staunched!',
  barkRakingCrit: 'Raking Broadside! Timber shattered straight down her keel!',
  barkOilIgnite: 'Sea Ablaze! Oil slick ignited beneath their hull!',
  barkTreasureFound: 'X Marks the Spot! Buried Corsair coffer & Sea Relic hauled aboard!',
  barkConvoySafe: 'Trade Brig escorted safely — Captain’s bounty & Relic awarded!',

  combatRake: 'RAKE ×1.55!',
  combatOilIgnite: 'OIL BLAZE!',
  combatArcZap: 'ARC ZAP!',
  calloutBottlePicked: 'Message in a Bottle! Check your radar for the golden X treasure mark!',
  calloutTreasureDug: 'Treasure salvaged from the marked shoal — Relic & Doubloons gained!',
  calloutConvoySpawned: 'Friendly Trade Brig joining formation — protect her hull across this wave!',
  calloutConvoySaved: 'Trade Brig survived the gauntlet! +90 Doubloons & Relic earned!',
  calloutConvoyLost: 'Our escorted Trade Brig was lost to the raiders...',
  convoyHpLabel: 'Escort',
  treasureDistLabel: 'X Mark',
  hudRelicsLabel: 'Relics',

  relicStormCompassName: 'Storm Compass',
  relicStormCompassDesc: '+24% speed & +18% cannon dmg when sailing close-hauled into wind.',
  relicAlchemistPowderName: 'Alchemist Powder',
  relicAlchemistPowderDesc: 'Barrel & oil blasts spare your hull; +25% AoE radius & +8% cannon dmg.',
  relicVampiricTimberName: 'Siphon Timber',
  relicVampiricTimberDesc: 'Restores +12 Hull HP every time you sink or board an enemy vessel.',
  relicThunderRodName: 'Tempest Lightning Rod',
  relicThunderRodDesc: 'Chain & Bolt shots during Squalls arc +30 lightning dmg to nearby ships.',
  relicCorsairBountyName: 'Corsair Ledger',
  relicCorsairBountyDesc: '+32% Doubloons gained from all battles, wrecks, and buried chests.',
  relicIronKeelName: 'Ironclad Keel',
  relicIronKeelDesc: '-25% reef/collision damage and +35% bow ramming impact.',
  relicPhantomSailsName: 'Phantom Silk',
  relicPhantomSailsDesc: '+15% ship speed and -22% cooldown on Wave Surge & Smoke.',
  relicCursedLedgerName: 'Abyssal Powder Horn',
  relicCursedLedgerDesc: '+24% cannon damage, +20% Storm Rage gain, and +10% Doubloons.',

  routeModalKicker: 'Chart Navigation',
  routeModalTitle: 'Choose Your Sea Route',
  routeModalSub: 'Plot the next sector’s hazards, weather, and spoils before enemy raiders close in.',
  routeCalmName: 'Calm Trade Channel',
  routeCalmDesc: 'Guarantees a Friendly Merchant Brig, +22% Hull patch & +15 Crew Morale.',
  routeSmugglerName: 'Smuggler’s Reefs',
  routeSmugglerDesc: 'Spawns 2 Drifting Wreckages and a Message-in-a-Bottle Treasure Map among mines.',
  routeStormName: 'Eye of the Tempest',
  routeStormDesc: 'Heavy Squall & Rogue Swell ahead — awards an immediate Sea Relic & +35% wave gold!',
  routeConvoyName: 'Escort Trade Brig',
  routeConvoyDesc: 'Protect a friendly merchant across this wave for +90 Doubloons & a Sea Relic.',

  mutatorModalKicker: 'Endless Maelstrom',
  mutatorModalTitle: 'Choose Wave Mutator',
  mutatorModalSub: 'Select one escalating sea law to bind this endless run:',
  mutatorGaleName: 'Trade Gale Force',
  mutatorGaleDesc: '+25% Ship Speed, -15% Reload Time, +22% Wave Swell, +15% Gold.',
  mutatorGlassName: 'Volatile Glass Powder',
  mutatorGlassDesc: '+40% All Cannon Damage & +20% Gold, but -16% Hull Armor.',
  mutatorGoldenName: 'Gilded Armada',
  mutatorGoldenDesc: '+55% Doubloons from all sources, enemies gain +18% Hull HP.',
  mutatorLightningName: 'Lightning Sea',
  mutatorLightningDesc: 'Frequent Squalls, +35% Storm Rage gain, +12% Damage & +20% Gold.',

  boardingModalKicker: 'Grappling Victory',
  boardingModalTitle: 'Claim Boarding Spoils',
  boardingModalSub: 'Your crew controls the enemy quarterdeck. Order how to strip the prize:',
  boardingRepairBtn: 'Strip Oak & Patch Hull',
  boardingRepairDesc: 'Restore +34% Max Hull HP immediately and salvage modest gold.',
  boardingPlunderBtn: 'Seize Captain’s Coffer',
  boardingPlunderDesc: 'Claim 2x Doubloon plunder and +12% Hull patch.',
  boardingPowderBtn: 'Loot Powder & Storm Charge',
  boardingPowderDesc: 'Reset all broadside/ability cooldowns immediately and gain +35% Storm Rage.',

  logFirstSailTitle: 'Entry I · Hoisting the Black Pennant',
  logFirstSailBody: 'Free Cove lit the dusk beacon tonight. With oak hull freshly tarred and brass cannons run out, we swear to break the Iron Crown blockade.',
  logCrimsonFangTitle: 'Entry II · Fall of Crimson Fang',
  logCrimsonFangBody: 'Captain Varn’s scarlet brigantine went down in Twilight Archipelagos. His charts spoke of volcanic embers and a war-frigate guarding the Ash Strait.',
  logAshenPyreTitle: 'Entry III · Embers of Ashen Pyre',
  logAshenPyreBody: 'Through raining cinder and basalt cliffs we shattered the Ashen Pyre. Beyond the smoke lies only the howling Maelstrom.',
  logBlackSovereignTitle: 'Entry IV · Dawn Over the Free Sea',
  logBlackSovereignBody: 'Black Sovereign is broken. Every lighthouse burns bright once more, and the Pennant flies unchallenged across all three seas.',
  logKrakenSlainTitle: 'Entry V · Leviathan of the Trench',
  logKrakenSlainBody: 'We faced the Abyssal Kraken itself and drove harpoons straight through its armored mantle. Even the deep fears our broadsides.',
  logBottleTreasureTitle: 'Entry VI · Charted in Glass',
  logBottleTreasureBody: 'A corked bottle led us to a drowned corsair’s shoal—proving the sea still hides fortunes for captains sharp enough to read the radar.',
  logConvoyEscortedTitle: 'Entry VII · Oath of the Trade Lane',
  logConvoyEscortedBody: 'No pirate thrives when merchants starve. By bringing the Wandering Brig safely through raider fire, Free Cove’s harbors thrive anew.',
  logWindMasteryTitle: 'Entry VIII · Rider of the Trade Gusts',
  logWindMasteryBody: 'Trimming canvas straight into silver trade-wind corridors turns the sea itself into a slingshot—outpacing squadrons and halving reload cycles.',

  trackScarletTitle: 'Scarlet Witch’s War Drums',
  trackScarletSit: 'Dusk Raid & Ritual Waters',
  trackKrigTitle: 'Tempest of the Northern Sea',
  trackKrigSit: 'Open-Sea Broadside Skirmish',
  trackLeviathanTitle: 'Awakening of the Leviathan',
  trackLeviathanSit: 'Abyssal Trench & Kraken Hunt',
  trackHonorTitle: 'Our Honor, Our Duty',
  trackHonorSit: 'Twilight Armada & Flagship Watch',
  trackAquaticTitle: 'Stormbreaker Assault',
  trackAquaticSit: 'Squall Charge & Wave Surge',
  trackGatesTitle: 'Siege at the Sea Gates',
  trackGatesSit: 'Fortress Battery & Final Stand',

  musicCarouselTitle: 'Voyage Soundtrack',
  musicVolLabel: 'Music',
  musicPrevTrack: 'Previous track',
  musicNextTrack: 'Next track',
  musicPlay: 'Play',
  musicPause: 'Pause',
  musicListToggle: 'Playlist',
  musicAwaitingFiles: 'Place the 6 .ogg files in public/music/ to enable playback',
  musicAutoCarouselTag: 'Subdued Carousel',

  windGustActiveLabel: 'Trade Gust +28% Spd',
  calloutWindGustCaught: 'Trade Wind Gust caught! +28% speed & faster cannon reload!',
  waveBountyHeader: 'Wave Order',
  waveBountyReward: '+Doubloons & Morale',
  waveBountyCompletedCallout: 'Wave Order completed! Crew cheers & coffers swell!',
  bountyCrestHits: 'Land Wave-Crest broadsides',
  bountyRamOrBoard: 'Ram or board enemy ships',
  bountyRideGusts: 'Sail in Trade Wind Gusts (s)',
  bountyKegOrMine: 'Detonate sea mines or barrels',
  bountyHuntCaptain: 'Sink Bounty Raider Captain',
  bountyDestroyBeacon: 'Destroy Cliff Signal Beacon',
  bountyStormHold: 'Hold Storm Eye Zone (s)',

  hullModulesTitle: 'Reinforced Hull Modules',
  modStandardName: 'Standard Oak Cutwater',
  modStandardDesc: 'Unmodified hull lines with balanced speed and maneuverability.',
  modIronRamName: 'Ironclad Beak Ram',
  modIronRamDesc: '+30% bow ramming impact & -12% reef damage (-2% speed).',
  modIcebreakerName: 'Armored Icebreaker Prow',
  modIcebreakerDesc: '-45% reef, rockfall & iceberg collision damage; +10% ram.',
  modAuxSailsName: 'Auxiliary Studding Sails',
  modAuxSailsDesc: '+10% top sailing speed & +12% rudder turn responsiveness.',

  offerCursedName: 'Abyssal Cursed Shot',
  offerCursedDesc: '+20% cannon damage & +25% armor pierce vs monsters/forts.',
  offerArmorName: 'Smuggler Iron Plating',
  offerArmorDesc: '+30% Hull repair immediately & -25% reef/ice collision damage.',

  vortexBoostLabel: 'Vortex Slingshot +32%',
  calloutVortexBoost: 'Whirlpool Slingshot! +32% speed & +40% ramming surge!',

  minimapLegendBtn: 'Legend',
  minimapLegendTitle: 'Radar Chart Legend',
  legendEnemy: 'Raider / Escort Foe',
  legendBoss: 'Boss / Bounty / Kraken',
  legendMerchant: 'Trade Brig / Merchant',
  legendWreck: 'Drifting Wreckage',
  legendTreasure: 'X Treasure / Bottle',
  legendWhirlpool: 'Whirlpool / Storm Eye',
  legendMine: 'Armed Sea Mine',
  legendReef: 'Reef / Cliff / Iceberg',

  mobileFireBtn: 'FIRE',
  mobileAmmoWheel: 'Ammo',
  mobileAbilitiesBtn: 'Skills',
  mobileHelmStick: 'Helm',
  accTitle: 'Accessibility & Legibility',
  accUiScaleLabel: 'UI Scale',
  accScaleCompact: 'Compact',
  accScaleNormal: 'Standard',
  accScaleLarge: 'Large',
  accColorblindLabel: 'Colorblind Shapes',
  accReduceEffectsLabel: 'Reduce Shake & Flashes',
  gramophoneLabel: 'Ship Gramophone',
  continueBtn: 'Continue',
  newVoyageBtn: 'New Voyage',
  voyageModalTitle: 'Chart New Voyage',
  voyageModalSub: 'Choose sea act, difficulty, and optional black contracts before casting off.',
  nextPageBtn: 'Next',
  prevPageBtn: 'Back',
  storyAct1Opening: 'Smuggler Shoals ahead! Break the Crimson Fang blockade before dawn.',
  storyAct2Opening: 'Ash rains on the Caldera! Scatter the Pyre scouts and watch the sea fort!',
  storyAct3Opening: 'Into the Abyssal Frost — shatter the Crown vanguard and wake the Kraken!',
  storyAct1Phase2: 'Crimson Fang raises the blood-standard — brace for desperate broadsides!',
  storyAct2Phase2: 'Ashen Pyre kindles pitch-cauldrons! Avoid the burning wake!',
  storyAct3Phase2: 'The Black Sovereign crowns the storm — strike before the Maelstrom closes!',
  storyBoardDuel: 'Steel rings across the bulwarks — duel won and deck secured!',
  storyMoraleSurge: 'Crew roars a corsair anthem — gunners load at breakneck speed!',
  loadingTextures: 'Caching procedural PBR textures...',
  loadingKtx2: 'Initializing KTX2 GPU pipeline...',
  loadingWorld: 'Charting expanded sea horizon...',
  loadingShaders: 'Compiling ocean & ship shaders...',
  logAbyssalPulseTitle: 'Entry IX · Abyssal Pulse Awakened',
  logAbyssalPulseBody: 'We launched a Wave Surge straight across the Abyssal Eye — time slowed, the funnel flashed beneath our keel, and the deep recharged our surge.',
  logDepthAwakenedTitle: 'Entry X · The Deep Awakened',
  logDepthAwakenedBody: 'A colossal tentacle breached the storm swells and smashed across the battle line — the abyss looked upon us, then sank back below.',
  lightningWarningCallout: 'Static crackle in the rigging — drop sails!',
  lightningAvertedCallout: 'Sails dropped — lightning passed harmlessly!',
  lightningStruckCallout: 'Lightning struck the tallest mast!',
  abyssalEyeCallout: 'Abyssal Eye · Deep Pulse Awakened!',
  whirlpoolEjectCallout: 'The whirlpool hurled the hull to the rim!',
  krakenTeaserCallout: 'The Deep Awakened — watch the tentacle!',
  krakenDodgedCallout: 'Leapt clear of the Abyssal Slam!',
  loadingReady: 'Ready to set sail!',
};

const RU: ExtraTranslationKeys = {
  contractCursedName: 'Проклятый трюм',
  contractCursedDesc: '+45% к урону пушек и +8% к перезарядке; золото тает в море, враги +15% к урону',
  contractCalmName: 'Штиль',
  contractCalmDesc: '2x урон пушек и +25% таран; максимальная скорость снижена на 45%',

  ammoFire: '[4] Огонь',
  mineBtn: 'Мина [F]',
  moraleLabel: 'Мораль',
  moraleHigh: 'Боевой дух',
  moraleLow: 'Ропот',
  calloutMineDropped: 'Морская мина за кормой! Заманите преследователей на взрыв!',
  calloutMineBoom: 'Мина сработала! Борта врага разнесены в щепки!',
  calloutMutinyRisk: 'Низкая мораль замедляет перезарядку — топите врагов или берите бонусы!',

  eventKicker: 'Случайное событие',
  eventSalvageTitle: 'Дрейфующие обломки — дублоны и доски!',
  eventAmbushTitle: 'Пиратская засада из сумеречного тумана!',
  eventTidalTitle: 'Попутная зыбь — мораль команды растет!',

  bestiaryTab: 'Бестиарий',
  bestiaryKillsLabel: 'Потоплено',
  bestiaryWeaknessLabel: 'Уязвимость',
  bestiaryBrigName: 'Корсарский бриг',
  bestiaryBrigLore: 'Быстрый двухмачтовый рейдер, охотящийся вдоль рифов.',
  bestiaryBrigWeak: 'Залп с гребня волны или таран в центр борта',
  bestiaryFireshipName: 'Огненный брандер',
  bestiaryFireshipLore: 'Беспилотный корпус, набитый порохом и смолой.',
  bestiaryFireshipWeak: 'Взорвать издалека или перепрыгнуть взрыв рывком',
  bestiaryMortarName: 'Осадная мортира',
  bestiaryMortarLore: 'Тяжелый кеч, обрушивающий навесные разрывные снаряды.',
  bestiaryMortarWeak: 'Книппели по парусам, затем сближение и абордаж',
  bestiaryHealerName: 'Корабль-лекарь Эгида',
  bestiaryHealerLore: 'Судно поддержки, латающее обшивку союзных рейдеров.',
  bestiaryHealerWeak: 'Уничтожать в первую очередь огнем или гарпуном',
  bestiaryWraithName: 'Призрачный корабль',
  bestiaryWraithLore: 'Фантом в астральной дымке — обычные ядра почти не берут его.',
  bestiaryWraithWeak: 'Гарпун [R], Шторм [X] или Огонь [4] снимают призрачную броню',
  bestiarySeafortName: 'Обсидиановый морской форт',
  bestiarySeafortLore: 'Каменная бастилия на вулканической мели с двойными батареями.',
  bestiarySeafortWeak: 'Обходить вне сектора залпа, бить огнем с гребня волны',
  bestiaryKrakenName: 'Кракен Бездны',
  bestiaryKrakenLore: 'Древний бронированный левиафан — холодное железо отскакивает от хитина.',
  bestiaryKrakenWeak: 'Пробить панцирь Гарпуном [R], Огнем [4] или Штормом [X]',
  bestiaryBossName: 'Флагман армады',
  bestiaryBossLore: 'Линейный гигант, возглавляющий блокаду каждого Акта.',
  bestiaryBossWeak: 'Уклоняться прыжком во 2-й фазе и бить в борт с гребня',

  krakenArrivalKicker: 'Пробуждение левиафана',
  krakenArrivalTitle: 'Кракен Бездны — бейте Гарпуном [R], Огнем [4] или Штормом [X]!',
  krakenArmorBroken: 'Панцирь пробит! Все пушки наносят полный урон!',
  wraithVeilBroken: 'Пелена снята! Призрак уязвим для всех ядер!',
  seafortSpotted: 'Впереди Обсидиановый форт — берегитесь двойных батарей!',

  tabClasses: 'Классы судов',
  tabPerks: 'Перки',
  classSloopName: 'Корсарский шлюп',
  classSloopDesc: 'Острый разворот и быстрый прыжок; апгрейды до Ур. 3.',
  classFrigateName: 'Боевой фрегат',
  classFrigateDesc: 'Две мачты, +35 ХП, +12% урона, +1 ядро в залпе; до Ур. 4.',
  classManowarName: 'Линейный корабль',
  classManowarDesc: 'Трёхмачтовый флагман: +75 ХП, +24% урона, +2 ядра; до Ур. 5.',
  figureheadsTitle: 'Носовые фигуры',
  figNoneName: 'Дубовый форштевень',
  figNoneDesc: 'Классический резной нос без модификаторов.',
  figRamName: 'Железный таран',
  figRamDesc: '+35% урона от тарана и +15 ХП корпуса.',
  figSerpentName: 'Золотой морской змей',
  figSerpentDesc: '+18% дублонов, +10% тарана и Аура ужаса (-22% перезарядки врагов в 36м).',
  figPhoenixName: 'Огненный феникс',
  figPhoenixDesc: '+45% урона от горения, +20 ХП и +10% золота.',
  perkIronName: 'Железная дисциплина',
  perkIronDesc: 'Ускоряет перезарядку пушек на 10% на любом судне.',
  perkFireName: 'Мастер греческого огня',
  perkFireDesc: 'Поджог горит на 2.5с дольше и жжет броню монстров.',
  perkKrakenName: 'Охотник на Кракена',
  perkKrakenDesc: '+45% урона по Кракену, Призракам и Форту.',
  perkTempestName: 'Всадник бури',
  perkTempestDesc: '+35% к скорости накопления Штормовой ярости.',
  perkGreedName: 'Корсарская жажда',
  perkGreedDesc: '+25% дополнительных дублонов за победы и трофеи.',
  perkUnlocked: 'Активен',
  shipyardSummaryTitle: 'Характеристики судна',
  statHp: 'Корпус',
  statDmg: 'Урон',
  statReload: 'Перезарядка',
  statSpeed: 'Скорость',
  statSalvo: 'Залп',
  statNextDelta: 'След. ур.',

  controlsBtn: 'Управление',
  controlsTitle: 'Штурвал, графика и звук',
  controlsSub: 'Переназначение клавиш, пресеты графики и общая громкость.',
  graphicsLabel: 'Качество графики',
  gfxLow: 'Низкое',
  gfxMedium: 'Среднее',
  gfxHigh: 'Высокое',
  gfxUltra: 'Ультра',
  masterVolLabel: 'Общая громкость',
  keybindsTitle: 'Клавиши и кнопки мыши',
  rebindPrompt: 'Нажмите клавишу / мышь...',
  resetDefaultsBtn: 'Сбросить по умолчанию',
  actSteerPort: 'Поворот влево',
  actSteerStbd: 'Поворот вправо',
  actSailUp: 'Поднять паруса',
  actSailDown: 'Убрать паруса',
  actFirePort: 'Залп с левого борта',
  actFireStbd: 'Залп с правого борта',
  actFireBoth: 'Двойной залп',
  actSurge: 'Рывок по волне',
  actHarpoon: 'Гарпун',
  actSmoke: 'Призрачный дым',
  actStormWake: 'Штормовой след',
  actDropMine: 'Сбросить мину',
  actBoard: 'Абордаж',
  actAmmo1: 'Снаряд: Ядра',
  actAmmo2: 'Снаряд: Книппели',
  actAmmo3: 'Снаряд: Картечь',
  actAmmo4: 'Снаряд: Зажигательные',
  actPause: 'Пауза / Меню',

  chaptersBtn: 'Главы',
  chaptersTitle: 'Морская карта кампании',
  chaptersSub: 'Перепроходите открытые акты ради дублонов или откройте новые воды.',
  statusCleared: 'Пройден',
  statusAvailable: 'Доступен',
  statusLocked: 'Закрыт',
  lockedTeaser: 'Неизведанные воды — победите флагмана текущего Акта, чтобы открыть пролив.',
  rewardLabel: 'Награда',
  playChapterBtn: 'Отплыть в акт',
  switchConfirmTitle: 'Прервать текущее плавание?',
  switchConfirmBody: 'Переход к другой главе сбросит текущую волну и запустит выбранный акт.',
  confirmSwitchBtn: 'Сменить море',
  cancelBtn: 'Остаться',

  statsHeader: 'Итоги заплыва',
  statMiles: 'Морских миль',
  statSunk: 'Потоплено врагов',
  statAccuracy: 'Точность',
  statCombo: 'Макс. серия',
  statMorale: 'Мораль команды',

  ammoMortar: '[5] Мортира',
  ammoHarpoonBolt: '[6] Болт',
  ammoCursed: '[7] Проклят.',
  tipRound: 'Тяжелые ядра — максимальный прямой урон корпусу.',
  tipChain: 'Рвет паруса (-55% скорости врага) для абордажа.',
  tipGrape: 'Широкий веер дроби, замедляющий перезарядку врага.',
  tipFire: 'Поджигает дерево (урон во времени) и пробивает броню Призраков и Кракена.',
  tipMortar: 'Навесная разрывная бомба с мощным взрывом по площади.',
  tipHarpoonBolt: 'Гарпунный болт: притягивает малые суда ближе и рвет паруса.',
  tipCursed: 'Проклятые ядра: пробивают щиты Призраков/Кракена и замедляют залп врага.',
  tipHarpoon: 'Притягивает цель к борту и срывает броню с Кракена и Призраков.',
  tipSmoke: 'Скрывает корабль в призрачном тумане, сбивая прицел врагов.',
  tipStorm: 'При 100% ярости выпускает молниевый вихрь вокруг корпуса.',
  tipMine: 'Сбрасывает за корму бочку с порохом, подрывающую преследователей.',
  tipSurge: 'Прыжок на гребне для уклонения от вражеских залпов и мин.',
  tipMorale: 'Высокая мораль экипажа ускоряет перезарядку пушек.',

  actInteract: 'Добыча / Торговля',
  actAmmo5: 'Снаряд: Мортира',
  actAmmo6: 'Снаряд: Гарпун-болт',
  actAmmo7: 'Снаряд: Проклятые',

  officerSurgeonName: 'Судовой врач',
  officerSurgeonDesc: 'Пассивно чинит обшивку в море (+1.6 ХП/с) и бережет экипаж.',
  crestCorsairPassive: 'Пассив: +10% дублонов за бои и контракты.',
  crestCrimsonPassive: 'Пассив: +12% урона пушек и +8% накопления Шторма.',
  crestAshenPassive: 'Пассив: +10% скорости судна и +20% накопления Шторма.',
  crestAbyssalPassive: 'Пассив: +20% пробития брони монстров, +20% горения и +8% золота.',

  wreckagePrompt: 'Обыскать обломки [G]',
  wreckageModalKicker: 'Дрейфующие обломки',
  wreckageModalTitle: 'Разбитый галеон среди буев',
  wreckageModalBody: 'Среди обломков видны сундуки и красные минные буи. Нырнуть глубже за главным кладом или аккуратно собрать верхние ящики?',
  wreckageRiskBtn: 'Рискнуть и забрать трюм',
  wreckageRiskDesc: 'Много дублонов и +25% починки, но высокий риск пиратской засады и мин!',
  wreckageSafeBtn: 'Собрать верх и уйти',
  wreckageSafeDesc: 'Безопасные дублоны, +12% починки корпуса и +8 морали экипажа.',
  wreckageTrapCallout: 'Засада! Из тумана вышли корсары и всплыли мины!',
  wreckageSafeCallout: 'Обломки аккуратно подняты на борт — мораль растет!',

  merchantEventTitle: 'Нейтральный купеческий бриг — плавучий базар!',
  merchantPrompt: 'Торговать с купцом [G]',
  merchantKicker: 'Сумеречный базар',
  merchantTitle: 'Странствующий торговец',
  merchantSub: 'Потратьте дублоны прямо в заплыве на починку и временные усиления.',
  merchantWalletLabel: 'Доступно дублонов',
  merchantBuffsActive: 'Активные баффы заплыва',
  merchantBoughtBtn: 'Куплено',
  merchantDockedCallout: 'Торговец отчалил после выгодной сделки!',
  offerHullName: 'Смола и дубовые латки',
  offerHullDesc: 'Мгновенно восстанавливает +45% максимального ХП корпуса.',
  offerPowderName: 'Каленый черный порох',
  offerPowderDesc: '+18% к урону пушек до конца текущего заплыва.',
  offerPitchName: 'Алхимическая смола',
  offerPitchDesc: '+25% к урону огня и мортирного взрыва в этом заплыве.',
  offerFeastName: 'Капитанский пир с ромом',
  offerFeastDesc: 'Мгновенно поднимает мораль команды на +25.',
  offerCharmName: 'Оберег попутного ветра',
  offerCharmDesc: '+12% к скорости и -20% времени перезарядки на этот заплыв.',

  calloutRogueWave: 'Волна-убийца! Используйте гребень для прыжка над минами и тарана сверху!',
  calloutRockfall: 'Штормовой камнепад! Валуны со скал обрушились на врагов!',
  calloutPlungingRam: 'Сокрушительный таран сверху с гребня волны!',
  waypointSetCallout: 'Курс проложен по карте — следуйте за золотым маяком!',
  waypointClearedCallout: 'Путевая точка сброшена.',
  waypointDistLabel: 'Точка',
  radarHint: 'Клик по карте — курс',

  chronicleOfficerSurgeonLore:
    'Бывший флотский лекарь Короны, сжегший патент после жестокости адмирала Ванса. Держит дубовые скобы, ром и алхимические мази наготове под огнем.',
  chronicleTabLog: 'Судовой журнал',
  loyaltyLabel: 'Испытание верности',
  loyaltyDone: 'Присягнул (+10% мастерство)',
  loyaltyGunner: 'Потопить 18 судов',
  loyaltyBosun: 'Взять на абордаж 6 судов',
  loyaltyNav: 'Пройти 12 морских миль',
  loyaltySurgeon: 'Открыть 3 тайны морей',

  barkSurgeonHeal: 'Врач: Держись, капитан — пробоины залатаны, команда в строю!',
  barkRakingCrit: 'Продольный залп! Ядра прошили корабль от носа до кормы!',
  barkOilIgnite: 'Море горит! Нефтяное пятно вспыхнуло под вражеским килем!',
  barkTreasureFound: 'Крест на карте! Поднят пиратский сундук и морская реликвия!',
  barkConvoySafe: 'Купеческий бриг спасен — получены дублоны и реликвия!',

  combatRake: 'ПРОШИВ ×1.55!',
  combatOilIgnite: 'ПОЖАР НЕФТИ!',
  combatArcZap: 'РАЗРЯД!',
  calloutBottlePicked: 'Бутылочная почта! На радаре отмечен золотой крест X с кладом!',
  calloutTreasureDug: 'Клад поднят с отмели — получена реликвия и дублоны!',
  calloutConvoySpawned: 'Дружественный купеческий бриг вышел на курс — прикройте его до конца волны!',
  calloutConvoySaved: 'Купец прорвался через блокаду! +90 дублонов и реликвия!',
  calloutConvoyLost: 'Сопровождаемый купец пошел ко дну...',
  convoyHpLabel: 'Конвой',
  treasureDistLabel: 'Клад X',
  hudRelicsLabel: 'Реликвии',

  relicStormCompassName: 'Компас шторма',
  relicStormCompassDesc: '+24% скорости и +18% урона пушек при ходе круто к ветру.',
  relicAlchemistPowderName: 'Порох алхимика',
  relicAlchemistPowderDesc: 'Свои бочки и нефть не ранят корпус; +25% радиус взрыва и +8% урона.',
  relicVampiricTimberName: 'Кровавый дуб',
  relicVampiricTimberDesc: 'Восстанавливает +12 ХП корпуса за каждое потопление или абордаж.',
  relicThunderRodName: 'Громоотвод мачты',
  relicThunderRodDesc: 'Книппели и гарпун-болты в шквал бьют цепной молнией (+30 урона) по соседям.',
  relicCorsairBountyName: 'Счетная книга корсара',
  relicCorsairBountyDesc: '+32% дублонов из всех боев, обломков и найденных кладов.',
  relicIronKeelName: 'Кованый киль',
  relicIronKeelDesc: '-25% урона от рифов и столкновений и +35% урона от тарана носом.',
  relicPhantomSailsName: 'Призрачный шелк',
  relicPhantomSailsDesc: '+15% скорости хода и -22% перезарядки Прыжка и Дыма.',
  relicCursedLedgerName: 'Проклятая пороховница',
  relicCursedLedgerDesc: '+24% урона пушек, +20% накопления Шторма и +10% золота.',

  routeModalKicker: 'Штурманская карта',
  routeModalTitle: 'Выберите морской маршрут',
  routeModalSub: 'Определите погоду, опасности и добычу следующего сектора перед новой волной.',
  routeCalmName: 'Тихий торговый фарватер',
  routeCalmDesc: 'Гарантированный купеческий бриг, +22% починки корпуса и +15 морали.',
  routeSmugglerName: 'Рифы контрабандистов',
  routeSmugglerDesc: '2 скопления обломков и бутылочная карта клада среди плавучих мин.',
  routeStormName: 'Око бури',
  routeStormDesc: 'Сильный шквал и волна-убийца — сразу дает морскую реликвию и +35% золота волны!',
  routeConvoyName: 'Эскорт купца',
  routeConvoyDesc: 'Защитите мирный бриг в новой волне ради +90 дублонов и реликвии.',

  mutatorModalKicker: 'Бесконечный Мальстрем',
  mutatorModalTitle: 'Выберите закон моря',
  mutatorModalSub: 'Усиливающееся правило действует до конца заплыва:',
  mutatorGaleName: 'Ураганный попутный',
  mutatorGaleDesc: '+25% скорости, -15% перезарядки, +22% высоты волн и +15% золота.',
  mutatorGlassName: 'Хрустальный порох',
  mutatorGlassDesc: '+40% урона всех орудий и +20% золота, но броня слабее на 16%.',
  mutatorGoldenName: 'Золотая армада',
  mutatorGoldenDesc: '+55% дублонов из всех источников, но враги прочнее на 18%.',
  mutatorLightningName: 'Молниевое море',
  mutatorLightningDesc: 'Частые шквалы, +35% накопления Шторма, +12% урона и +20% золота.',

  boardingModalKicker: 'Абордаж успешен',
  boardingModalTitle: 'Выберите трофеи',
  boardingModalSub: 'Палуба врага захвачена. Прикажите команде, что забрать первым:',
  boardingRepairBtn: 'Снять дуб и залатать борт',
  boardingRepairDesc: 'Мгновенно восстанавливает +34% макс. ХП корпуса и дает немного золота.',
  boardingPlunderBtn: 'Забрать капитанский ларь',
  boardingPlunderDesc: 'Двойная добыча дублонов и +12% починки корпуса.',
  boardingPowderBtn: 'Захватить порох и заряд бури',
  boardingPowderDesc: 'Мгновенно сбрасывает перезарядку залпов/умений и дает +35% Шторма.',

  logFirstSailTitle: 'Запись I · Черный вымпел поднят',
  logFirstSailBody: 'Вольная Бухта зажгла маяк в сумерках. Дубовый корпус просмолен, пушки заряжены — мы идем ломать блокаду Железной Короны.',
  logCrimsonFangTitle: 'Запись II · Гибель Багрового Клыка',
  logCrimsonFangBody: 'Алый бригантин капитана Варна ушел под воду. Его карты ведут к вулканическим утесам и фрегату Пепельного пролива.',
  logAshenPyreTitle: 'Запись III · Угли Пепельного Костра',
  logAshenPyreBody: 'Сквозь пепел и базальтовые скалы мы пробили дорогу к сердцу бури. Впереди остался лишь Мальстрем.',
  logBlackSovereignTitle: 'Запись IV · Рассвет над Свободным морем',
  logBlackSovereignBody: 'Черный Властелин повержен. Все маяки горят вновь, и Черный вымпел свободно реет над тремя морями.',
  logKrakenSlainTitle: 'Запись V · Чудовище глубин',
  logKrakenSlainBody: 'Мы сошлись с самим Кракеном и пробили его панцирь гарпунами. Даже бездна запомнит наши залпы.',
  logBottleTreasureTitle: 'Запись VI · Карта в стекле',
  logBottleTreasureBody: 'Запечатанная бутылка вывела нас к затонувшему кладу — море щедро к тем, кто умеет читать радар.',
  logConvoyEscortedTitle: 'Запись VII · Закон торговой пути',
  logConvoyEscortedBody: 'Свободная бухта живет морской торговлей. Прикрыв купеческий бриг от рейдеров, мы укрепили свою славу.',
  logWindMasteryTitle: 'Запись VIII · Всадник пассатных порывов',
  logWindMasteryBody: 'Поймав серебряный коридор пассатного ветра, мы превратили саму стихию в пращу — быстрее эскадры и залпов.',

  trackScarletTitle: 'Боевые барабаны Алой Ведьмы',
  trackScarletSit: 'Сумеречный рейд и проклятые воды',
  trackKrigTitle: 'Буря Северного моря',
  trackKrigSit: 'Залпы в открытом море',
  trackLeviathanTitle: 'Пробуждение Левиафана',
  trackLeviathanSit: 'Глубинный разлом и Кракен',
  trackHonorTitle: 'Наша честь, наш долг',
  trackHonorSit: 'Дозор и эскадра на закате',
  trackAquaticTitle: 'Штурм сквозь шквал',
  trackAquaticSit: 'Атака под парусом на гребне',
  trackGatesTitle: 'Осада Морских Врат',
  trackGatesSit: 'Штурм бастионов и финал',

  musicCarouselTitle: 'Саундтрек похода',
  musicVolLabel: 'Громк.',
  musicPrevTrack: 'Предыдущий трек',
  musicNextTrack: 'Следующий трек',
  musicPlay: 'Играть',
  musicPause: 'Пауза',
  musicListToggle: 'Плейлист',
  musicAwaitingFiles: 'Поместите 6 файлов .ogg в public/music/ для воспроизведения',
  musicAutoCarouselTag: 'Тихая карусель',

  windGustActiveLabel: 'Пассат +28% ход',
  calloutWindGustCaught: 'Попутный пассат! +28% скорости и быстрая перезарядка!',
  waveBountyHeader: 'Приказ волны',
  waveBountyReward: '+Дублоны и мораль',
  waveBountyCompletedCallout: 'Приказ волны выполнен! Команда ликует!',
  bountyCrestHits: 'Залпы с гребня волны',
  bountyRamOrBoard: 'Таран или абордаж кораблей',
  bountyRideGusts: 'Пройти по пассатам (сек)',
  bountyKegOrMine: 'Подорвать мины или бочки',
  bountyHuntCaptain: 'Потопить Капитана-добычу',
  bountyDestroyBeacon: 'Уничтожить маяк на скале',
  bountyStormHold: 'Удержать Око шторма (сек)',

  hullModulesTitle: 'Модули усиления корпуса',
  modStandardName: 'Стандартный форштевень',
  modStandardDesc: 'Базовый дубовый киль со сбалансированным ходом и разворотом.',
  modIronRamName: 'Тяжелый железный таран',
  modIronRamDesc: '+30% урона от тарана носом и -12% урона от скал (-2% скорости).',
  modIcebreakerName: 'Ледокольный нос и скулы',
  modIcebreakerDesc: '-45% урона от рифов, льдин и камнепада; +10% урона от тарана.',
  modAuxSailsName: 'Боковые лисели (паруса)',
  modAuxSailsDesc: '+10% максимальной скорости хода и +12% маневренности руля.',

  offerCursedName: 'Проклятые заряды бездны',
  offerCursedDesc: '+20% урона пушек и +25% пробития брони Кракена/Призраков.',
  offerArmorName: 'Контрабандная обшивка',
  offerArmorDesc: '+30% починки корпуса сразу и -25% урона от рифов и айсбергов.',

  vortexBoostLabel: 'Праща вихря +32%',
  calloutVortexBoost: 'Водоворотная праща! +32% к скорости и +40% к тарану!',

  minimapLegendBtn: 'Легенда',
  minimapLegendTitle: 'Легенда радара',
  legendEnemy: 'Враг / Конвой',
  legendBoss: 'Босс / Капитан / Кракен',
  legendMerchant: 'Торговый бриг',
  legendWreck: 'Дрейфующие обломки',
  legendTreasure: 'Клад X / Бутылка',
  legendWhirlpool: 'Водоворот / Око шторма',
  legendMine: 'Морская мина',
  legendReef: 'Риф / Скала / Айсберг',

  mobileFireBtn: 'ОГОНЬ',
  mobileAmmoWheel: 'Заряд',
  mobileAbilitiesBtn: 'Навыки',
  mobileHelmStick: 'Штурвал',
  accTitle: 'Доступность и читаемость',
  accUiScaleLabel: 'Масштаб UI',
  accScaleCompact: 'Компакт',
  accScaleNormal: 'Норма',
  accScaleLarge: 'Крупный',
  accColorblindLabel: 'Режим дальтоников',
  accReduceEffectsLabel: 'Убрать тряску и вспышки',
  gramophoneLabel: 'Судовой граммофон',
  continueBtn: 'Продолжить',
  newVoyageBtn: 'Новое плавание',
  voyageModalTitle: 'Подготовка к плаванию',
  voyageModalSub: 'Выберите акт, сложность и чёрные контракты перед выходом в море.',
  nextPageBtn: 'Дальше',
  prevPageBtn: 'Назад',
  storyAct1Opening: 'Впереди Рифы Контрабандистов! Прорвите блокаду «Багрового Клыка» до рассвета.',
  storyAct2Opening: 'Пепел над Кальдерой! Разбейте дозор «Костра» и берегитесь форта!',
  storyAct3Opening: 'К Бездне Льда — сокрушите авангард Короны, даже если проснётся Кракен!',
  storyAct1Phase2: '«Багровый Клык» поднял алый штандарт — держите строй под шквалом!',
  storyAct2Phase2: '«Пепельный Костёр» запалил смоляные котлы — уходите из огненного кильватера!',
  storyAct3Phase2: '«Чёрный Суверен» повелевает бурей — бейте в борт, пока не сомкнулся Вихрь!',
  storyBoardDuel: 'Сталь звенит у борта — дуэль на абордаже выиграна!',
  storyMoraleSurge: 'Боевой клич окрыляет команду — канониры заряжают вдвое проворнее!',
  loadingTextures: 'Кэширование PBR-текстур...',
  loadingKtx2: 'Инициализация KTX2-конвейера...',
  loadingWorld: 'Построение расширенного горизонта...',
  loadingShaders: 'Компиляция шейдеров океана и судов...',
  logAbyssalPulseTitle: 'Запись IX · Импульс глубин пробуждён',
  logAbyssalPulseBody: 'Мы прыгнули Волновым рывком прямо над Оком Бездны — время замерло, воронка взорвалась под килем, и сам океан перезарядил наш штурм.',
  logDepthAwakenedTitle: 'Запись X · Глубина проснулась',
  logDepthAwakenedBody: 'Колоссальное щупальце поднялось из пучины и обрушилось на эскадру в шторм — глубина смотрела на нас и отвернулась.',
  lightningWarningCallout: 'Треск в такелаже — спустите паруса!',
  lightningAvertedCallout: 'Паруса спущены — молния прошла мимо!',
  lightningStruckCallout: 'Молния ударила в самую высокую мачту!',
  abyssalEyeCallout: 'Око Бездны · Импульс глубин пробуждён!',
  whirlpoolEjectCallout: 'Водоворот выбросил судно к краю!',
  krakenTeaserCallout: 'Глубина проснулась — берегитесь щупальца!',
  krakenDodgedCallout: 'Прыжок над ударом Бездны!',
  loadingReady: 'Корабль готов к отплытию!',
};

// Provide complete overrides per language while cleanly reusing concise terms where appropriate
const FR: ExtraTranslationKeys = {
  ...EN,
  contractCursedName: 'Cale Maudite',
  contractCursedDesc: '+45% dégâts & +8% cadence; l’or fond en mer, ennemis +15% dégâts',
  contractCalmName: 'Calme Plat',
  contractCalmDesc: '2x dégâts des canons & +25% éperonnage; vitesse réduite de 45%',
  ammoFire: '[4] Feu',
  mineBtn: 'Mine [F]',
  moraleLabel: 'Moral',
  moraleHigh: 'Ardent',
  moraleLow: 'Agité',
  calloutMineDropped: 'Mine larguée à la poupe ! Attirez vos poursuivants !',
  calloutMineBoom: 'Mine navale détonée ! Coque ennemie brisée !',
  bestiaryTab: 'Bestiaire',
  bestiaryKillsLabel: 'Coulés',
  bestiaryWeaknessLabel: 'Point faible',
  tabClasses: 'Navires',
  tabPerks: 'Atouts',
  controlsBtn: 'Paramètres',
  controlsTitle: 'Gouvernail, Graphismes & Son',
  graphicsLabel: 'Qualité Graphique',
  gfxLow: 'Bas',
  gfxMedium: 'Moyen',
  gfxHigh: 'Élevé',
  gfxUltra: 'Ultra',
  masterVolLabel: 'Volume Général',
  resetDefaultsBtn: 'Réinitialiser',
  chaptersBtn: 'Chapitres',
  chaptersTitle: 'Carte des Actes',
  statusCleared: 'Terminé',
  statusAvailable: 'Disponible',
  statusLocked: 'Verrouillé',
  playChapterBtn: 'Naviguer',
  switchConfirmTitle: 'Quitter la traversée ?',
  confirmSwitchBtn: 'Changer de mer',
  cancelBtn: 'Rester',
  statsHeader: 'Journal de Bord',
  statMiles: 'Milles Nautiques',
  statSunk: 'Navires Coulés',
  statAccuracy: 'Précision',
  statCombo: 'Combo Max',
  statMorale: 'Moral Final',
  nextPageBtn: 'Suivant',
  prevPageBtn: 'Retour',
};

const DE: ExtraTranslationKeys = {
  ...EN,
  contractCursedName: 'Verfluchter Laderaum',
  contractCursedDesc: '+45% Schaden & +8% Nachladen; Gold schwindet auf See, Gegner +15% Schaden',
  contractCalmName: 'Flaute',
  contractCalmDesc: '2x Kanonenschaden & +25% Rammstoß; Höchsttempo um 45% gesenkt',
  ammoFire: '[4] Feuer',
  mineBtn: 'Mine [F]',
  moraleLabel: 'Moral',
  bestiaryTab: 'Bestiarium',
  tabClasses: 'Schiffsklassen',
  tabPerks: 'Talente',
  controlsBtn: 'Steuerung',
  controlsTitle: 'Steuerung, Grafik & Audio',
  graphicsLabel: 'Grafikqualität',
  gfxLow: 'Niedrig',
  gfxMedium: 'Mittel',
  gfxHigh: 'Hoch',
  gfxUltra: 'Ultra',
  masterVolLabel: 'Gesamtlautstärke',
  resetDefaultsBtn: 'Zurücksetzen',
  chaptersBtn: 'Kapitel',
  chaptersTitle: 'Seekarte der Kapitel',
  statusCleared: 'Abgeschlossen',
  statusAvailable: 'Verfügbar',
  statusLocked: 'Gesperrt',
  playChapterBtn: 'Segeln',
  switchConfirmTitle: 'Aktuelle Fahrt abbrechen?',
  confirmSwitchBtn: 'See wechseln',
  cancelBtn: 'Bleiben',
  statsHeader: 'Fahrtbericht',
  statMiles: 'Seemeilen',
  statSunk: 'Versenkt',
  statAccuracy: 'Trefferquote',
  statCombo: 'Max. Kombo',
  statMorale: 'Endmoral',
  nextPageBtn: 'Weiter',
  prevPageBtn: 'Zurück',
};

const ES: ExtraTranslationKeys = {
  ...EN,
  contractCursedName: 'Bodega Maldita',
  contractCursedDesc: '+45% daño y +8% recarga; el oro mengua en el mar, enemigos +15% daño',
  contractCalmName: 'Calma Chicha',
  contractCalmDesc: '2x daño de cañón y +25% embestida; velocidad reducida un 45%',
  ammoFire: '[4] Fuego',
  mineBtn: 'Mina [F]',
  moraleLabel: 'Moral',
  bestiaryTab: 'Bestiario',
  tabClasses: 'Barcos',
  tabPerks: 'Pericias',
  controlsBtn: 'Ajustes',
  controlsTitle: 'Controles, Gráficos y Audio',
  graphicsLabel: 'Calidad Gráfica',
  gfxLow: 'Baja',
  gfxMedium: 'Media',
  gfxHigh: 'Alta',
  gfxUltra: 'Ultra',
  masterVolLabel: 'Volumen Maestro',
  resetDefaultsBtn: 'Restaurar',
  chaptersBtn: 'Capítulos',
  chaptersTitle: 'Carta de Campaña',
  statusCleared: 'Completado',
  statusAvailable: 'Disponible',
  statusLocked: 'Bloqueado',
  playChapterBtn: 'Zarpar',
  switchConfirmTitle: '¿Abandonar travesía actual?',
  confirmSwitchBtn: 'Cambiar de mar',
  cancelBtn: 'Quedarse',
  statsHeader: 'Bitácora de Viaje',
  statMiles: 'Millas Náuticas',
  statSunk: 'Hundidos',
  statAccuracy: 'Precisión',
  statCombo: 'Combo Máx.',
  statMorale: 'Moral Final',
  nextPageBtn: 'Siguiente',
  prevPageBtn: 'Atrás',
};

const PT: ExtraTranslationKeys = {
  ...EN,
  contractCursedName: 'Porão Amaldiçoado',
  contractCursedDesc: '+45% dano e +8% recarga; ouro drena no mar, inimigos +15% dano',
  contractCalmName: 'Calmaria Mortal',
  contractCalmDesc: '2x dano de canhão e +25% abalroamento; velocidade reduzida em 45%',
  ammoFire: '[4] Fogo',
  mineBtn: 'Mina [F]',
  moraleLabel: 'Moral',
  bestiaryTab: 'Bestiário',
  tabClasses: 'Navios',
  tabPerks: 'Perícias',
  controlsBtn: 'Opções',
  controlsTitle: 'Comandos, Gráficos e Som',
  graphicsLabel: 'Qualidade Gráfica',
  gfxLow: 'Baixa',
  gfxMedium: 'Média',
  gfxHigh: 'Alta',
  gfxUltra: 'Ultra',
  masterVolLabel: 'Volume Geral',
  resetDefaultsBtn: 'Padrão',
  chaptersBtn: 'Capítulos',
  chaptersTitle: 'Carta Náutica',
  statusCleared: 'Concluído',
  statusAvailable: 'Disponível',
  statusLocked: 'Bloqueado',
  playChapterBtn: 'Navegar',
  switchConfirmTitle: 'Abandonar viagem atual?',
  confirmSwitchBtn: 'Trocar de mar',
  cancelBtn: 'Ficar',
  statsHeader: 'Diário de Bordo',
  statMiles: 'Milhas Náuticas',
  statSunk: 'Afundados',
  statAccuracy: 'Precisão',
  statCombo: 'Combo Máx.',
  statMorale: 'Moral Final',
  nextPageBtn: 'Próximo',
  prevPageBtn: 'Voltar',
};

const UK: ExtraTranslationKeys = {
  ...RU,
  contractCursedName: 'Проклятий трюм',
  contractCursedDesc: '+45% до шкоди гармат і +8% до перезарядки; золото тане в морі, вороги +15% шкоди',
  contractCalmName: 'Мертвий штиль',
  contractCalmDesc: '2x шкода гармат і +25% таран; максимальна швидкість знижена на 45%',
  ammoFire: '[4] Вогонь',
  mineBtn: 'Міна [F]',
  moraleLabel: 'Мораль',
  bestiaryTab: 'Бестіарій',
  tabClasses: 'Судна',
  tabPerks: 'Перки',
  controlsBtn: 'Керування',
  controlsTitle: 'Штурвал, графіка та звук',
  graphicsLabel: 'Якість графіки',
  gfxLow: 'Низька',
  gfxMedium: 'Середня',
  gfxHigh: 'Висока',
  gfxUltra: 'Ультра',
  masterVolLabel: 'Загальна гучність',
  resetDefaultsBtn: 'Скинути',
  chaptersBtn: 'Розділи',
  chaptersTitle: 'Морська карта кампанії',
  statusCleared: 'Пройдено',
  statusAvailable: 'Доступно',
  statusLocked: 'Закрито',
  playChapterBtn: 'Вирушити',
  switchConfirmTitle: 'Перервати поточне плавання?',
  confirmSwitchBtn: 'Змінити море',
  cancelBtn: 'Лишитись',
  statsHeader: 'Підсумки рейсу',
  statMiles: 'Морських миль',
  statSunk: 'Потоплено',
  statAccuracy: 'Влучність',
  statCombo: 'Макс. серія',
  statMorale: 'Фінальна мораль',
  nextPageBtn: 'Далі',
  prevPageBtn: 'Назад',
};

const ZH: ExtraTranslationKeys = {
  ...EN,
  contractCursedName: '诅咒货舱',
  contractCursedDesc: '+45% 炮击伤害与 +8% 装填；出海持续损耗金币，敌方伤害 +15%',
  contractCalmName: '死水无风',
  contractCalmDesc: '双倍火炮伤害与 +25% 撞击；最高航速降低 45%',
  ammoFire: '[4] 燃烧弹',
  mineBtn: '水雷 [F]',
  moraleLabel: '士气',
  bestiaryTab: '海怪图鉴',
  tabClasses: '舰船分级',
  tabPerks: '船长天赋',
  controlsBtn: '设置',
  controlsTitle: '操控、画质与音量',
  graphicsLabel: '画质预设',
  gfxLow: '低',
  gfxMedium: '中',
  gfxHigh: '高',
  gfxUltra: '极高',
  masterVolLabel: '主音量',
  resetDefaultsBtn: '恢复默认',
  chaptersBtn: '章节',
  chaptersTitle: '战役海图',
  statusCleared: '已通关',
  statusAvailable: '可航行',
  statusLocked: '未解锁',
  playChapterBtn: '起航',
  switchConfirmTitle: '放弃当前航程？',
  confirmSwitchBtn: '切换海域',
  cancelBtn: '继续留守',
  statsHeader: '航行统计',
  statMiles: '航行海里',
  statSunk: '击沉敌舰',
  statAccuracy: '命中率',
  statCombo: '最高连击',
  statMorale: '最终士气',
  nextPageBtn: '下一页',
  prevPageBtn: '上一页',
};

const JA: ExtraTranslationKeys = {
  ...EN,
  contractCursedName: '呪われた船倉',
  contractCursedDesc: '砲撃+45% & 装填+8%；航海中ゴールド減少、敵火力+15%',
  contractCalmName: '死の凪',
  contractCalmDesc: '砲撃ダメージ2倍 & 衝角+25%；最大速度45%低下',
  ammoFire: '[4] 焼夷弾',
  mineBtn: '機雷 [F]',
  moraleLabel: '士気',
  bestiaryTab: '魔獣図鑑',
  tabClasses: '艦級',
  tabPerks: '艦長特性',
  controlsBtn: '設定',
  controlsTitle: '操作・画質・音量',
  graphicsLabel: '画質プリセット',
  gfxLow: '低',
  gfxMedium: '中',
  gfxHigh: '高',
  gfxUltra: '最高',
  masterVolLabel: 'マスター音量',
  resetDefaultsBtn: '初期化',
  chaptersBtn: '章選択',
  chaptersTitle: '海戦チャプター',
  statusCleared: '制覇済み',
  statusAvailable: '出撃可能',
  statusLocked: '未開放',
  playChapterBtn: '出航',
  switchConfirmTitle: '現在の航海を中断しますか？',
  confirmSwitchBtn: '海域を変更',
  cancelBtn: '続ける',
  statsHeader: '航海戦果',
  statMiles: '航行海里',
  statSunk: '撃沈数',
  statAccuracy: '命中率',
  statCombo: '最大コンボ',
  statMorale: '最終士気',
  nextPageBtn: '次へ',
  prevPageBtn: '戻る',
};

const AR: ExtraTranslationKeys = {
  ...EN,
  contractCursedName: 'عنبر ملعون',
  contractCursedDesc: '+45% ضرر المدافع و+8% تلقيم؛ يتناقص الذهب في البحر وأعداء +15% ضرر',
  contractCalmName: 'سكون قاتل',
  contractCalmDesc: 'ضرر مدفعي مضاعف و+25% صدم؛ تنخفض السرعة القصوى 45%',
  ammoFire: '[4] حارق',
  mineBtn: 'لغم [F]',
  moraleLabel: 'المعنويات',
  bestiaryTab: 'سجل الوحوش',
  tabClasses: 'السفن',
  tabPerks: 'المهارات',
  controlsBtn: 'الإعدادات',
  controlsTitle: 'التحكم والرسوميات والصوت',
  graphicsLabel: 'جودة الرسوميات',
  gfxLow: 'منخفضة',
  gfxMedium: 'متوسطة',
  gfxHigh: 'عالية',
  gfxUltra: 'فائقة',
  masterVolLabel: 'مستوى الصوت',
  chaptersBtn: 'الفصول',
  chaptersTitle: 'خريطة الحملة',
  statusCleared: 'مكتمل',
  statusAvailable: 'متاح',
  statusLocked: 'مقفل',
  playChapterBtn: 'أبحر',
  switchConfirmTitle: 'مغادرة الرحلة الحالية؟',
  confirmSwitchBtn: 'تبديل البحر',
  cancelBtn: 'البقاء',
  statsHeader: 'إحصاءات الإبحار',
  statMiles: 'أميال بحرية',
  statSunk: 'غرقى',
  statAccuracy: 'الدقة',
  statCombo: 'أعلى تتابع',
  statMorale: 'المعنويات',
  nextPageBtn: 'التالي',
  prevPageBtn: 'رجوع',
};

const PL: ExtraTranslationKeys = {
  ...EN,
  contractCursedName: 'Przeklęta Ładownia',
  contractCursedDesc: '+45% obrażeń i +8% przeładowania; złoto ubywa na morzu, wrogowie +15% obrażeń',
  contractCalmName: 'Martwa Cisza',
  contractCalmDesc: '2x obrażenia dział i +25% taran; prędkość maksymalna -45%',
  ammoFire: '[4] Ogień',
  mineBtn: 'Mina [F]',
  moraleLabel: 'Morale',
  bestiaryTab: 'Bestiariusz',
  tabClasses: 'Okręty',
  tabPerks: 'Talenty',
  controlsBtn: 'Sterowanie',
  controlsTitle: 'Sterowanie, Grafika i Dźwięk',
  graphicsLabel: 'Jakość grafiki',
  gfxLow: 'Niska',
  gfxMedium: 'Średnia',
  gfxHigh: 'Wysoka',
  gfxUltra: 'Ultra',
  masterVolLabel: 'Głośność główna',
  chaptersBtn: 'Rozdziały',
  chaptersTitle: 'Mapa Kampanii',
  statusCleared: 'Ukończono',
  statusAvailable: 'Dostępny',
  statusLocked: 'Zablokowany',
  playChapterBtn: 'Wypłyń',
  switchConfirmTitle: 'Porzucić obecny rejs?',
  confirmSwitchBtn: 'Zmień morze',
  cancelBtn: 'Zostań',
  statsHeader: 'Raport z Rejsu',
  statMiles: 'Mile Morskie',
  statSunk: 'Zatopieni',
  statAccuracy: 'Celność',
  statCombo: 'Maks. seria',
  statMorale: 'Morale końcowe',
  nextPageBtn: 'Dalej',
  prevPageBtn: 'Wstecz',
};

const IT: ExtraTranslationKeys = {
  ...EN,
  contractCursedName: 'Stiva Maledetta',
  contractCursedDesc: '+45% danni e +8% ricarica; l’oro cala in mare, nemici +15% danni',
  contractCalmName: 'Bonaccia Mortale',
  contractCalmDesc: '2x danni cannoni e +25% speronamento; velocità ridotta del 45%',
  ammoFire: '[4] Fuoco',
  mineBtn: 'Mina [F]',
  moraleLabel: 'Morale',
  bestiaryTab: 'Bestiario',
  tabClasses: 'Vascelli',
  tabPerks: 'Talenti',
  controlsBtn: 'Comandi',
  controlsTitle: 'Comandi, Grafica e Audio',
  graphicsLabel: 'Qualità Grafica',
  gfxLow: 'Bassa',
  gfxMedium: 'Media',
  gfxHigh: 'Alta',
  gfxUltra: 'Ultra',
  masterVolLabel: 'Volume Principale',
  chaptersBtn: 'Capitoli',
  chaptersTitle: 'Carta della Campagna',
  statusCleared: 'Completato',
  statusAvailable: 'Disponibile',
  statusLocked: 'Bloccato',
  playChapterBtn: 'Salpa',
  switchConfirmTitle: 'Abbandonare la rotta attuale?',
  confirmSwitchBtn: 'Cambia mare',
  cancelBtn: 'Resta',
  statsHeader: 'Diario di Bordo',
  statMiles: 'Miglia Nautiche',
  statSunk: 'Affondati',
  statAccuracy: 'Precisione',
  statCombo: 'Combo Max',
  statMorale: 'Morale Finale',
  nextPageBtn: 'Avanti',
  prevPageBtn: 'Indietro',
};

const VI: ExtraTranslationKeys = {
  ...EN,
  contractCursedName: 'Khoang Bị Nguyền',
  contractCursedDesc: '+45% sát thương & +8% nạp đạn; vàng hao mòn trên biển, địch +15% sát thương',
  contractCalmName: 'Biển Lặng Chết Chóc',
  contractCalmDesc: 'Gấp đôi sát thương đại bác & +25% húc; tốc độ tối đa giảm 45%',
  ammoFire: '[4] Đạn Cháy',
  mineBtn: 'Thủy Lôi [F]',
  moraleLabel: 'Sĩ Khí',
  bestiaryTab: 'Quái Thú',
  tabClasses: 'Chiến Hạm',
  tabPerks: 'Thiên Phú',
  controlsBtn: 'Điều Khiển',
  controlsTitle: 'Phím, Đồ Họa & Âm Thanh',
  graphicsLabel: 'Chất Lượng Đồ Họa',
  gfxLow: 'Thấp',
  gfxMedium: 'Trung Bình',
  gfxHigh: 'Cao',
  gfxUltra: 'Cực Cao',
  masterVolLabel: 'Âm Lượng Tổng',
  chaptersBtn: 'Chương',
  chaptersTitle: 'Hải Đồ Chiến Dịch',
  statusCleared: 'Đã Vượt',
  statusAvailable: 'Khả Dụng',
  statusLocked: 'Đã Khóa',
  playChapterBtn: 'Ra Khơi',
  switchConfirmTitle: 'Hủy hải trình hiện tại?',
  confirmSwitchBtn: 'Đổi Vùng Biển',
  cancelBtn: 'Ở Lại',
  statsHeader: 'Tổng Kết Hải Trình',
  statMiles: 'Hải Lý',
  statSunk: 'Đã Đánh Chìm',
  statAccuracy: 'Độ Chính Xác',
  statCombo: 'Chuỗi Cao Nhất',
  statMorale: 'Sĩ Khí Cuối',
  nextPageBtn: 'Tiếp',
  prevPageBtn: 'Quay lại',
};

const FA: ExtraTranslationKeys = {
  ...EN,
  contractCursedName: 'انبار نفرین‌شده',
  contractCursedDesc: '+45% آسیب توپ و +8% بارگذاری؛ طلا در دریا کم می‌شود، دشمن +15% آسیب',
  contractCalmName: 'آرامش مرگبار',
  contractCalmDesc: '۲ برابر آسیب توپ و +25% کوبش؛ بیشینه سرعت ۴۵٪ کاهش می‌یابد',
  ammoFire: '[4] آتشین',
  mineBtn: 'مین [F]',
  moraleLabel: 'روحیه',
  bestiaryTab: 'هیولانامه',
  tabClasses: 'کشتی‌ها',
  tabPerks: 'مهارت‌ها',
  controlsBtn: 'تنظیمات',
  controlsTitle: 'کلیدها، گرافیک و صدا',
  graphicsLabel: 'کیفیت گرافیک',
  gfxLow: 'پایین',
  gfxMedium: 'متوسط',
  gfxHigh: 'بالا',
  gfxUltra: 'بیشینه',
  masterVolLabel: 'صدای کل',
  chaptersBtn: 'فصل‌ها',
  chaptersTitle: 'نقشه نبرد',
  statusCleared: 'تکمیل‌شده',
  statusAvailable: 'دردسترس',
  statusLocked: 'قفل',
  playChapterBtn: 'بادبان بکش',
  switchConfirmTitle: 'سفر فعلی رها شود؟',
  confirmSwitchBtn: 'تغییر دریا',
  cancelBtn: 'ماندن',
  statsHeader: 'گزارش سفر',
  statMiles: 'مایل دریایی',
  statSunk: 'غرق‌شده‌ها',
  statAccuracy: 'دقت',
  statCombo: 'اوج زنجیره',
  statMorale: 'روحیه نهایی',
  nextPageBtn: 'بعدی',
  prevPageBtn: 'قبلی',
};

const QYA: ExtraTranslationKeys = {
  ...EN,
  contractCursedName: 'Ráca Húro',
  contractCursedDesc: '+45% macil & +8% síma; malta firuva earëssë',
  contractCalmName: 'Quildë Earë',
  contractCalmDesc: '2x alca & +25% ram; linta nuinë 45%',
  ammoFire: '[4] Nárë',
  mineBtn: 'Mína [F]',
  moraleLabel: 'Órë',
  bestiaryTab: 'Móri',
  tabClasses: 'Ciryar',
  tabPerks: 'Curu',
  controlsBtn: 'Tengwë',
  chaptersBtn: 'Centa',
  statusCleared: 'Telyana',
  statusAvailable: 'Lerta',
  statusLocked: 'Panta',
  statsHeader: 'Centa Earë',
};

const ORK: ExtraTranslationKeys = {
  ...EN,
  contractCursedName: 'Kursed ’Old',
  contractCursedDesc: '+45% dakka! Gold leaks out, git-foes hit +15% ’arder!',
  contractCalmName: 'Dead Kalm',
  contractCalmDesc: '2x big boomz & +25% rammin’! Boat moves 45% slower!',
  ammoFire: '[4] Burna',
  mineBtn: 'Boom-Keg [F]',
  moraleLabel: 'Waaagh!',
  bestiaryTab: 'Beastz',
  tabClasses: 'Kroozerz',
  tabPerks: 'Tricks',
  controlsBtn: 'Buttonz',
  chaptersBtn: 'Waaagh Map',
  statusCleared: 'Krumped',
  statusAvailable: 'Ready',
  statusLocked: 'Locked',
  statsHeader: 'Loot Report',
};

export const EXTRA_TRANSLATIONS: Record<LanguageCode, ExtraTranslationKeys> = {
  en: EN,
  fr: FR,
  de: DE,
  es: ES,
  pt: PT,
  zh: ZH,
  ar: AR,
  uk: UK,
  ru: RU,
  ja: JA,
  pl: PL,
  it: IT,
  vi: VI,
  fa: FA,
  qya: QYA,
  ork: ORK,
};

export function getExtraT(lang: LanguageCode): ExtraTranslationKeys {
  return EXTRA_TRANSLATIONS[lang] ?? EN;
}
