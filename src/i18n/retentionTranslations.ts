import type { LanguageCode } from './translations';

export interface RetentionTranslations {
  freeCoveTitle: string;
  freeCoveSub: string;
  freeCoveDockBtn: string;
  gloryCurrency: string;
  doubloonsCurrency: string;
  portDayLabel: string;
  crownTideActive: string;
  crownTideInactive: string;
  crownTideToggle: string;
  lighthouseDuskBtn: string;
  lighthouseLit: string;
  merchantBrigReady: string;
  merchantBrigVisited: string;
  pilotTaleBtn: string;
  pilotTaleClaimed: string;
  rumorMapsTitle: string;
  rumorBuyBtn: string;
  rumorRevealed: string;

  tabShipyard: string;
  tabTavern: string;
  tabContracts: string;
  tabCosmetics: string;

  classBrigantineName: string;
  classBrigantineDesc: string;

  contractsDailyTitle: string;
  contractsWeeklyTitle: string;
  contractsActiveBar: string;
  riskNormal: string;
  riskStormy: string;
  riskCursed: string;
  stakeLabel: string;
  stake_halfDoubloons: string;
  stake_rollbackUpgrade: string;
  stake_officerLeave: string;
  stake_resetBanner: string;
  launchContractBtn: string;
  retreatContractBtn: string;
  weeklyRewardTag: string;

  obj_tonnage: string;
  obj_escort: string;
  obj_convoy: string;
  obj_seafortClear: string;
  obj_timedBreakthrough: string;
  obj_eliteHunt: string;
  obj_rescue: string;
  obj_quietBraziers: string;
  obj_stealthPass: string;
  obj_flagshipShadow: string;

  law_curseFog: string;
  law_crystalPowder: string;
  law_hunterFleet: string;
  law_goldenArmada: string;
  law_lightningSea: string;
  law_hurricaneTailwind: string;
  law_deadWater: string;
  law_doubleStorm: string;

  tavernTitle: string;
  synergiesTitle: string;
  tav_haldorName: string;
  tav_haldorDesc: string;
  tav_depthChildName: string;
  tav_depthChildDesc: string;
  tav_marloName: string;
  tav_marloDesc: string;
  tav_eyeAstronomerName: string;
  tav_eyeAstronomerDesc: string;
  tav_ingridName: string;
  tav_ingridDesc: string;
  tav_askoldName: string;
  tav_askoldDesc: string;
  tav_pierceName: string;
  tav_pierceDesc: string;
  tav_veilName: string;
  tav_veilDesc: string;
  tav_petrelName: string;
  tav_petrelDesc: string;
  tav_vexmoreGhostName: string;
  tav_vexmoreGhostDesc: string;

  syn_lighthouseSalvoName: string;
  syn_lighthouseSalvoDesc: string;
  syn_stormRamName: string;
  syn_stormRamDesc: string;
  syn_ghostDriftName: string;
  syn_ghostDriftDesc: string;
  syn_marloBatteryName: string;
  syn_marloBatteryDesc: string;
  syn_stormChildName: string;
  syn_stormChildDesc: string;

  cosmeticsBannersTitle: string;
  cosmeticsSailsTitle: string;
  cosmeticsLanternsTitle: string;
  cosmeticsWakesTitle: string;
  showcaseCardTitle: string;
  personalFlagActive: string;

  banner_blackPennant: string;
  banner_twiceSworn: string;
  banner_sovereignShadow: string;
  banner_emeraldCrown: string;
  banner_auroraThrone: string;
  banner_saltReborn: string;

  sail_canvas: string;
  sail_midnight: string;
  sail_scarlet: string;
  sail_emerald: string;
  sail_frostgold: string;
  sail_saltwhite: string;

  lantern_amber: string;
  lantern_crimson: string;
  lantern_emerald: string;
  lantern_aurora: string;
  lantern_ghostTeal: string;

  wake_standard: string;
  wake_saltWake: string;
  wake_phosphorWake: string;
  wake_crimsonWake: string;
  wake_auroraWake: string;

  ngPlusTitle: string;
  ngPlusDesc: string;
  ngPlusEnable: string;
  ngPlusActiveBadge: string;
  ngPlusAffix_scarlet: string;
  ngPlusAffix_salted: string;
  ngPlusAffix_resonant: string;
  ngPlusAffix_royal: string;
  spareVexmoreBtn: string;
  vanquishVexmoreBtn: string;
  vexmoreSparedTag: string;

  dlcSeasTitle: string;
  dlc1Name: string;
  dlc1Desc: string;
  dlc1Boss: string;
  dlc2Name: string;
  dlc2Desc: string;
  dlc2Boss: string;
  dlc3Name: string;
  dlc3Desc: string;
  dlc3Boss: string;
  tool_anchorHook: string;
  tool_icebreakerProw: string;
  tool_wingSail: string;
  tideHighLabel: string;
  tideLowLabel: string;
  frostBreakHint: string;
  hudFrostBreak: string;
  hudFrostFrozen: string;
  bossPhase3Badge: string;
  wingSailBtn: string;
  doubleBroadsideBtn: string;
  tipDoubleBroadside: string;
  recoilSlowBadge: string;
  recoilSpreadBadge: string;
  calloutDoubleBroadside: string;
  calloutEnemyPunish: string;

  calmRitualBtn: string;
  calmCatchesTitle: string;
  catch_ambergris: string;
  catch_silverTuna: string;
  catch_bottleChart: string;
  catch_sunkenAstrolabe: string;
  catch_abyssalCoral: string;
  catch_crownSignet: string;

  dailyLogsTitle: string;
  dailyLogClaimBtn: string;
  dailyLogClaimed: string;
  dailyLogClueTag: string;
  dlog_wreckBoat: string;
  dlog_bottleMap: string;
  dlog_ghostLight: string;
  dlog_whaleReef: string;
  dlog_calmWater: string;
  dlog_wreckMuskets: string;
  dlog_mailBeacon: string;
  dlog_ghostSong: string;
  dlog_whaleKraken: string;
  dlog_calmRainbow: string;

  logNgPlusTitle: string;
  logNgPlusBody: string;
  logDlc1Title: string;
  logDlc1Body: string;
  logDlc2Title: string;
  logDlc2Body: string;
  logDlc3Title: string;
  logDlc3Body: string;
  logFinaleViiTitle: string;
  logFinaleViiBody: string;

  retroSecretsTitle: string;
  dlcSecretsTitle: string;
  retro_retroMangroveCoffer: string;
  retro_retroCalderaAnchor: string;
  retro_retroGlacierBreach: string;
  retro_retroBasaltSpur: string;
  retro_retroSkyRift: string;
  retro_retroEmberDraft: string;
}

const EN: RetentionTranslations = {
  freeCoveTitle: 'Free Cove Port Hub',
  freeCoveSub: 'Voyage -> Port -> Voyage: outfit hulls, hear tavern rumors, and ink Black Contracts.',
  freeCoveDockBtn: 'Free Cove Port',
  gloryCurrency: 'Cove Glory',
  doubloonsCurrency: 'Doubloons',
  portDayLabel: 'Port Day',
  crownTideActive: 'Crown Tide Active (2x Glory)',
  crownTideInactive: 'Calm Blockade (Normal Glory)',
  crownTideToggle: 'Toggle Crown Tide Blockade',
  lighthouseDuskBtn: 'Light Dusk Beacon',
  lighthouseLit: 'Dusk Beacon Ablaze',
  merchantBrigReady: 'Wandering Merchant Brig in Port (-10% Rumor)',
  merchantBrigVisited: 'Merchant Brig Departed',
  pilotTaleBtn: 'Old Pilot Weekly Tale (+15 Glory)',
  pilotTaleClaimed: 'Pilot Tale Heard This Week',
  rumorMapsTitle: 'Tavern Rumor Charts (Doubloons -> Secret Clues)',
  rumorBuyBtn: 'Buy Chart',
  rumorRevealed: 'Chart Marked',

  tabShipyard: 'Shipyard',
  tabTavern: 'Extinguished Lighthouse',
  tabContracts: 'Black Contracts',
  tabCosmetics: 'Banners & Fleet',

  classBrigantineName: 'Brigantine',
  classBrigantineDesc: 'Twin-masted corsair brigantine bridging sloop agility and twin-gun broadsides.',

  contractsDailyTitle: 'Daily Procedural Voyages',
  contractsWeeklyTitle: 'Weekly Crown Rotation (100 Glory + Collection)',
  contractsActiveBar: 'Active Contract',
  riskNormal: 'Normal',
  riskStormy: 'Stormy x2',
  riskCursed: 'Cursed x3',
  stakeLabel: 'Cursed Stake',
  stake_halfDoubloons: '50% Doubloons',
  stake_rollbackUpgrade: 'Rollback 1 Upgrade Tier',
  stake_officerLeave: 'First Officer Leaves for Week',
  stake_resetBanner: 'Reset Banner & -40 Glory',
  launchContractBtn: 'Accept & Sail',
  retreatContractBtn: 'Tactical Retreat (Half Pay, Safe Stake)',
  weeklyRewardTag: '100 Glory + Collection',

  obj_tonnage: 'Tonnage Sweep: sink enemy squadrons',
  obj_escort: 'Merchant Escort: guide brig to Cove beacon',
  obj_convoy: 'Convoy Shield: protect 2 allied hulls',
  obj_seafortClear: 'Fort Demolition: shatter Crown sea fort',
  obj_timedBreakthrough: 'Storm Breakthrough: reach beacon buoy in time',
  obj_eliteHunt: 'Elite Hunt: sink named Crown Captain',
  obj_rescue: 'Sea Rescue: haul adrift sailors aboard',
  obj_quietBraziers: 'Silent Reef Fires: light shoal braziers cleanly',
  obj_stealthPass: 'Shadow Passage: cross checkpoints unseen',
  obj_flagshipShadow: 'Flagship Shadow: defeat cursed Shadow Flagship',

  law_curseFog: 'Curse Fog (60% vis, ghost raiders)',
  law_crystalPowder: 'Crystal Powder (-30% reload, powder risk)',
  law_hunterFleet: 'Hunter Fleet (pursuers every 3m)',
  law_goldenArmada: 'Golden Armada (2x enemy doubloons)',
  law_lightningSea: 'Lightning Sea (mast strikes in squall)',
  law_hurricaneTailwind: 'Hurricane Tailwind (+25% speed & rogue waves)',
  law_deadWater: 'Dead Water (dead calm, boarding focus)',
  law_doubleStorm: 'Double Storm (combined x2.2 threat)',

  tavernTitle: 'Secret Captains & Pair Synergies (Max 3 Active)',
  synergiesTitle: 'Active Pair Synergies',
  tav_haldorName: 'Haldor Jr., Keeper',
  tav_haldorDesc: '+15% damage against lighthouse-lit targets.',
  tav_depthChildName: 'Child of the Depths',
  tav_depthChildDesc: 'Wave Surge grants 2s post-leap speed burst.',
  tav_marloName: 'Marlo the Lanternist',
  tav_marloDesc: 'Lighting braziers speeds reload by +10% for 60s.',
  tav_eyeAstronomerName: 'Astronomer "Eye"',
  tav_eyeAstronomerDesc: 'Salvos fired inside the lighthouse beam guarantee crits.',
  tav_ingridName: 'Silent Ingrid',
  tav_ingridDesc: 'Enemies lose 30% accuracy while your sails are at 0%.',
  tav_askoldName: 'Thunder Askold',
  tav_askoldDesc: 'Chain shot ([2]) draws lightning strikes in squalls.',
  tav_pierceName: 'Locksmith Pierce',
  tav_pierceDesc: '+1 harpoon charge & single-pull chests.',
  tav_veilName: 'Smuggler Veil',
  tav_veilDesc: 'Phantom Smoke lasts 2x longer; foes miss inside.',
  tav_petrelName: 'Storm Petrel',
  tav_petrelDesc: 'Storm Wake ([X]) charges from all dealt damage.',
  tav_vexmoreGhostName: 'Ghost of Vexmore',
  tav_vexmoreGhostDesc: 'NG+ secret ally: +12% cannon power & +12% armor pierce.',

  syn_lighthouseSalvoName: 'Lighthouse Salvo',
  syn_lighthouseSalvoDesc: 'Haldor + Eye: every salvo inside beacon arc always crits.',
  syn_stormRamName: 'Thunder Ram',
  syn_stormRamDesc: 'Askold + Petrel: chain-shot lightning refills Storm Wake rapidly.',
  syn_ghostDriftName: 'Phantom Drift',
  syn_ghostDriftDesc: 'Ingrid + Veil: anchored smoke turns your ship nearly untouchable.',
  syn_marloBatteryName: 'Marlo Battery',
  syn_marloBatteryDesc: 'Marlo + Pierce: +20% total doubloon plunder across voyages.',
  syn_stormChildName: 'Storm Child',
  syn_stormChildDesc: 'Depth Child + Petrel: surge leaps ignite high-speed ram momentum.',

  cosmeticsBannersTitle: 'Captain Banners',
  cosmeticsSailsTitle: 'Sail Dyes',
  cosmeticsLanternsTitle: 'Hull Lantern Fires',
  cosmeticsWakesTitle: 'Wake Trails',
  showcaseCardTitle: 'Offline Captain Status Card',
  personalFlagActive: 'Officer Personal Flag Hoisted',

  banner_blackPennant: 'Black Pennant',
  banner_twiceSworn: 'Twice-Sworn (NG+)',
  banner_sovereignShadow: 'Shadow of the Sovereign (NG+)',
  banner_emeraldCrown: 'Emerald Shoal Crown (DLC 1)',
  banner_auroraThrone: 'Aurora Throne Pennant (DLC 2)',
  banner_saltReborn: 'Salt Rift Reborn (DLC 3)',

  sail_canvas: 'Weathered Canvas',
  sail_midnight: 'Midnight Indigo',
  sail_scarlet: 'Varn Scarlet',
  sail_emerald: 'Mangrove Emerald',
  sail_frostgold: 'Polar Frostgold',
  sail_saltwhite: 'Rift Saltwhite',

  lantern_amber: 'Cove Amber',
  lantern_crimson: 'Crimson Coal (NG+)',
  lantern_emerald: 'Temple Jade',
  lantern_aurora: 'Aurora Flame',
  lantern_ghostTeal: 'Vexmore Spectral Teal',

  wake_standard: 'White Foam',
  wake_saltWake: 'Salt Crust Wake (NG+)',
  wake_phosphorWake: 'Phosphor Maelstrom Wake (9/9 Secrets)',
  wake_crimsonWake: 'Ember Wake',
  wake_auroraWake: 'Polar Aurora Wake',

  ngPlusTitle: "Captain's Legend (NG+)",
  ngPlusDesc: 'Reordered acts (II -> I -> III), enemy affixes, Phase 3 flagships, +250 Glory & Log V.',
  ngPlusEnable: 'Sail in NG+ Legend Mode',
  ngPlusActiveBadge: 'NG+ Legend Active',
  ngPlusAffix_scarlet: 'Scarlet (+30% volley)',
  ngPlusAffix_salted: 'Salted (hull regen)',
  ngPlusAffix_resonant: 'Resonant (mines on sink)',
  ngPlusAffix_royal: 'Royal (2 escorts)',
  spareVexmoreBtn: 'Spare Vexmore (Recruit Ghost)',
  vanquishVexmoreBtn: 'Claim Crown & Vanquish',
  vexmoreSparedTag: 'Vexmore Spared in NG+',

  dlcSeasTitle: 'Roadmapped Seas (DLC I–III)',
  dlc1Name: 'DLC I · Emerald Shoals',
  dlc1Desc: 'Mangrove shallows, 2.5m tide cycle, and sunken temple Leviathan.',
  dlc1Boss: 'Leviathan of the Shoals',
  dlc2Name: 'DLC II · Frozen Circle',
  dlc2Desc: 'Polar night, ice floes, aurora shield & frost freeze.',
  dlc2Boss: 'Ice Commodore "Chilled Throne"',
  dlc3Name: 'DLC III · Salt Rift (Finale)',
  dlc3Desc: 'White salt flats, salt-drive squadrons & three-ring Maelstrom with Ghost Vexmore.',
  dlc3Boss: 'The Maelstrom',
  tool_anchorHook: 'Anchor-Hook',
  tool_icebreakerProw: 'Icebreaker Prow',
  tool_wingSail: 'Wing-Sail',
  tideHighLabel: 'High Tide',
  tideLowLabel: 'Low Tide · Shoals Exposed',
  frostBreakHint: 'Frozen! Trigger Wave Surge [Space]',
  hudFrostBreak: 'Thawed! Wave Surge!',
  hudFrostFrozen: 'Frozen in Polar Ice! [Space]',
  bossPhase3Badge: 'BOSS PHASE III · FINAL FURY',
  wingSailBtn: 'Wing-Sail Leap [G]',
  doubleBroadsideBtn: 'Double Broadside [Space]',
  tipDoubleBroadside: 'Fires both sides simultaneously (requires both reloaded, 75s CD). Slows -20% for 5s & next shot +50% spread.',
  recoilSlowBadge: 'Recoil -20%',
  recoilSpreadBadge: '+50% Spread',
  calloutDoubleBroadside: 'Double broadside away! Heavy hull recoil!',
  calloutEnemyPunish: 'Enemies are turning to punish our recoil!',

  calmRitualBtn: 'Calm Salvage [F]',
  calmCatchesTitle: 'Calm Ritual Salvage Log',
  catch_ambergris: 'Lump of Silver Ambergris',
  catch_silverTuna: 'Gilded Trench Tuna',
  catch_bottleChart: 'Sealed Bottle Drift Chart',
  catch_sunkenAstrolabe: 'Sunken Brass Astrolabe',
  catch_abyssalCoral: 'Glowing Abyssal Coral',
  catch_crownSignet: 'Royal Navy Signet Ring',

  dailyLogsTitle: "Daily Captain's Logs (7-Day Hold)",
  dailyLogClaimBtn: 'Read Entry (+1 Glory)',
  dailyLogClaimed: 'Read',
  dailyLogClueTag: 'Weekly Secret Clue Revealed',
  dlog_wreckBoat: 'Wreckage · Crown gig hull: "Someone rowed into the storm and fell silent."',
  dlog_bottleMap: 'Bottle Post · Chart with X: "Stranger ink, stranger gold. We sail anyway."',
  dlog_ghostLight: 'Phantom · Lantern hull in fog: "Matched our course till dawn. None hailed."',
  dlog_whaleReef: 'Leviathan · Deep whale crest by reef: "The sea breathed beside us."',
  dlog_calmWater: 'Dead Calm · Glass hour: "No wind, no guns—only creaking oak and rum."',
  dlog_wreckMuskets: 'Wreckage · Crown musket crate: "Vane recognized the stamps and stayed quiet."',
  dlog_mailBeacon: 'Post · Unaddressed note "Hold the beacon": "We lit every brazier along the bay."',
  dlog_ghostSong: 'Phantom · Song off a sinking brig: "Soren hummed the melody. Nobody else heard."',
  dlog_whaleKraken: 'Leviathan · Young Kraken by buoy: "The abyss stared back, then turned away."',
  dlog_calmRainbow: 'Dead Calm · Twin rainbow over Maelstrom: "Even the abyss apologizes sometimes."',

  logNgPlusTitle: 'Entry V · Twice-Sworn Legend',
  logNgPlusBody: 'Ash before twilight, and twilight before the abyss. Vexmore knelt beneath the three beacons.',
  logDlc1Title: 'Entry DLC I · Roots of the Emerald Temple',
  logDlc1Body: 'With the Anchor-Hook forged from mangrove iron, even low-tide temple trenches bow to Free Cove.',
  logDlc2Title: 'Entry DLC II · Crown Frozen in Aurora',
  logDlc2Body: 'The Chilled Throne shattered under our Icebreaker Prow, proving the Iron Crown died long ago.',
  logDlc3Title: 'Entry DLC III · Salt Across the Rift',
  logDlc3Body: 'Wing-Sails carried us across dry salt canyons where whole imperial armadas turned to crust.',
  logFinaleViiTitle: 'Entry VII · Where All Three Beacons Burn',
  logFinaleViiBody: 'Alongside Ghost Vexmore we broke the Maelstrom heart. The abyss let Free Cove go, and three beacons burn eternal.',

  retroSecretsTitle: 'Retroactive Base Secrets (Unlocked by DLC Tools)',
  dlcSecretsTitle: 'DLC Sea Encounters & Secrets',
  retro_retroMangroveCoffer: 'Sunken Shoal Coffer (Act I · Anchor-Hook)',
  retro_retroCalderaAnchor: 'Caldera Magma Anchor (Act II · Anchor-Hook)',
  retro_retroGlacierBreach: 'Abyssal Glacier Cache (Act III · Icebreaker)',
  retro_retroBasaltSpur: 'Brittle Basalt Spur (Act I · Icebreaker)',
  retro_retroSkyRift: 'Maelstrom Sky-Rift (Act III · Wing-Sail)',
  retro_retroEmberDraft: 'Thermal Caldera Vault (Act II · Wing-Sail)',
};

const RU: RetentionTranslations = {
  freeCoveTitle: 'Порт-хаб «Вольная Бухта»',
  freeCoveSub: 'Петля «рейс → порт → рейс»: верфь, слухи таверны и процедурные Чёрные контракты.',
  freeCoveDockBtn: 'Вольная Бухта',
  gloryCurrency: 'Слава Бухты',
  doubloonsCurrency: 'Дублоны',
  portDayLabel: 'День порта',
  crownTideActive: '«Прилив Короны» (2x Слава)',
  crownTideInactive: 'Обычная блокада (1x Слава)',
  crownTideToggle: 'Переключить «Прилив Короны»',
  lighthouseDuskBtn: 'Зажечь маяк на закате',
  lighthouseLit: 'Маяк Бухты горит',
  merchantBrigReady: 'В порту странствующий купеческий бриг (-10% карта)',
  merchantBrigVisited: 'Купеческий бриг ушёл в море',
  pilotTaleBtn: 'Недельный рассказ лоцмана (+15 Славы)',
  pilotTaleClaimed: 'Рассказ лоцмана прослушан',
  rumorMapsTitle: 'Карты слухов таверны (Дублоны → метки тайн)',
  rumorBuyBtn: 'Купить карту',
  rumorRevealed: 'Метка открыта',

  tabShipyard: 'Верфь',
  tabTavern: 'Таверна «Гашеный Маяк»',
  tabContracts: 'Чёрные контракты',
  tabCosmetics: 'Штандарты и флот',

  classBrigantineName: 'Бригантина',
  classBrigantineDesc: 'Двухмачтовый рейдер: быстрый отклик руля и усиленный бортовой залп.',

  contractsDailyTitle: 'Процедурные контракты дня',
  contractsWeeklyTitle: 'Недельная ротация (100 Славы + коллекция)',
  contractsActiveBar: 'Активный контракт',
  riskNormal: 'Обычный',
  riskStormy: 'Штормовой x2',
  riskCursed: 'Проклятый x3',
  stakeLabel: 'Ставка проклятия',
  stake_halfDoubloons: '50% дублонов',
  stake_rollbackUpgrade: 'Откат 1 ступени верфи',
  stake_officerLeave: 'Уход 1-го офицера на неделю',
  stake_resetBanner: 'Сброс штандарта и -40 Славы',
  launchContractBtn: 'Взять контракт и выйти',
  retreatContractBtn: 'Отступить в порт (полнаграды, ставка цела)',
  weeklyRewardTag: '100 Славы + коллекция',

  obj_tonnage: 'Тоннаж: потопить эскадру врага',
  obj_escort: 'Эскорт: довести купеческий бриг к маяку',
  obj_convoy: 'Караван: сберечь 2 союзных судна',
  obj_seafortClear: 'Зачистка форта: разрушить форт Короны',
  obj_timedBreakthrough: 'Прорыв на время: успеть к бую в бурю',
  obj_eliteHunt: 'Охота на элиту: потопить именного капитана',
  obj_rescue: 'Спасение: поднять моряков из воды',
  obj_quietBraziers: 'Огни рифов: зажечь жаровни без потерь',
  obj_stealthPass: 'Тихий проход: пройти маяки скрытно',
  obj_flagshipShadow: 'Тень флагмана: победить тень Варна или Костра',

  law_curseFog: 'Туман проклятия (видимость 60%, призраки)',
  law_crystalPowder: 'Хрустальный порох (-30% перезарядка, риск детонации)',
  law_hunterFleet: 'Флот-охотник (волна преследователей каждые 3м)',
  law_goldenArmada: 'Золотая армада (2x дублонов с врагов)',
  law_lightningSea: 'Молниевое море (разряд бьёт в мачту)',
  law_hurricaneTailwind: 'Ураганный попутный (+25% скорость и волны-убийцы)',
  law_deadWater: 'Мёртвая вода (штиль, упор на абордаж)',
  law_doubleStorm: 'Двойной шторм (комбинированный x2.2)',

  tavernTitle: 'Капитаны тайн и синергии (до 3 на борту)',
  synergiesTitle: 'Активные синергии пары',
  tav_haldorName: 'Халдор-младший, «Смотритель»',
  tav_haldorDesc: '+15% урона по целям в луче маяка.',
  tav_depthChildName: 'Дитя Глубин',
  tav_depthChildDesc: '2 сек ускорения после Волнового рывка.',
  tav_marloName: 'Фонарщица Марло',
  tav_marloDesc: 'Зажжённая жаровня ускоряет перезарядку на +10% на 60 сек.',
  tav_eyeAstronomerName: 'Наводчик-астроном «Око»',
  tav_eyeAstronomerDesc: 'Залп в луче маяка даёт гарантированный крит.',
  tav_ingridName: 'Молчаливая Ингрид',
  tav_ingridDesc: 'При парусах 0% враги теряют 30% точности.',
  tav_askoldName: 'Гроза Аскольд',
  tav_askoldDesc: 'Книппели ([2]) притягивают молнии в шквал.',
  tav_pierceName: 'Ключник Пирс',
  tav_pierceDesc: '+1 заряд лебёдки, сундуки вскрываются одним рывком.',
  tav_veilName: 'Контрабандистка Вейл',
  tav_veilDesc: '«Призрачный дым» длится вдвое дольше, враги мажут.',
  tav_petrelName: 'Буревестник',
  tav_petrelDesc: '«Ярость буруна» ([X]) заряжается от нанесённого урона.',
  tav_vexmoreGhostName: 'Призрак Вексмора',
  tav_vexmoreGhostDesc: 'Секрет NG+: +12% урона орудий и +12% бронебоя.',

  syn_lighthouseSalvoName: 'Маяковый залп',
  syn_lighthouseSalvoDesc: 'Смотритель + Око: залпы в луче маяка всегда критуют.',
  syn_stormRamName: 'Грозовой таран',
  syn_stormRamDesc: 'Аскольд + Буревестник: молнии книппелей быстро заряжают Ярость буруна.',
  syn_ghostDriftName: 'Призрачный дрейф',
  syn_ghostDriftDesc: 'Ингрид + Вейл: дым при 0% парусов делает корпус почти неуязвимым.',
  syn_marloBatteryName: 'Батарея Марло',
  syn_marloBatteryDesc: 'Марло + Пирс: +20% ко всем добытым дублонам.',
  syn_stormChildName: 'Дитя шторма',
  syn_stormChildDesc: 'Дитя Глубин + Буревестник: рывок и разгон усиливают таранный удар.',

  cosmeticsBannersTitle: 'Штандарты капитана',
  cosmeticsSailsTitle: 'Окрас парусов',
  cosmeticsLanternsTitle: 'Огни корпусных фонарей',
  cosmeticsWakesTitle: 'След кильватера',
  showcaseCardTitle: 'Оффлайн-карточка статуса капитана',
  personalFlagActive: 'Поднят личный флаг верного офицера',

  banner_blackPennant: 'Чёрный Вымпел',
  banner_twiceSworn: 'Дважды клятвенный (NG+)',
  banner_sovereignShadow: 'Тень Владыки (NG+)',
  banner_emeraldCrown: 'Венец Отмелей (DLC 1)',
  banner_auroraThrone: 'Стылый Престол (DLC 2)',
  banner_saltReborn: 'Рождённый Солью (DLC 3)',

  sail_canvas: 'Смолёный парус',
  sail_midnight: 'Полночный индиго',
  sail_scarlet: 'Алый Варна',
  sail_emerald: 'Мангровый изумруд',
  sail_frostgold: 'Полярное золото',
  sail_saltwhite: 'Соляная белизна',

  lantern_amber: 'Янтарь Бухты',
  lantern_crimson: 'Алые огни (NG+)',
  lantern_emerald: 'Нефрит Храма',
  lantern_aurora: 'Северное сияние',
  lantern_ghostTeal: 'Призрачный бирюзовый',

  wake_standard: 'Белая пена',
  wake_saltWake: 'Солевой кильватер (NG+)',
  wake_phosphorWake: 'Фосфорный кильватер (9/9 тайн)',
  wake_crimsonWake: 'Пепельный след',
  wake_auroraWake: 'Полярный след',

  ngPlusTitle: 'Легенда капитана (NG+)',
  ngPlusDesc: 'Новый порядок (Пепел → Сумерки → Мальстрём), аффиксы врагов, фаза 3 боссов, +250 Славы и Запись V.',
  ngPlusEnable: 'Режим «Легенда капитана (NG+)»',
  ngPlusActiveBadge: 'NG+ Активен',
  ngPlusAffix_scarlet: 'Алый (+30% урона)',
  ngPlusAffix_salted: 'Солёный (регенерация)',
  ngPlusAffix_resonant: 'Гулкий (мины при смерти)',
  ngPlusAffix_royal: 'Королевский (2 эскорта)',
  spareVexmoreBtn: 'Пощадить Вексмора (союзник-призрак)',
  vanquishVexmoreBtn: 'Добить и забрать корону',
  vexmoreSparedTag: 'Вексмор пощажён в NG+',

  dlcSeasTitle: 'Моря продолжений (DLC I–III)',
  dlc1Name: 'DLC I · Изумрудные отмели',
  dlc1Desc: 'Мангры, прилив каждые 2,5 мин и затопленный храмовый Левиафан.',
  dlc1Boss: 'Левиафан Отмелей',
  dlc2Name: 'DLC II · Ледяной Круг',
  dlc2Desc: 'Полярная ночь, таран айсбергов, щит-аурора и вмораживание.',
  dlc2Boss: 'Ледяной Командор «Стылый Престол»',
  dlc3Name: 'DLC III · Соляной Разлом (финал)',
  dlc3Desc: 'Белая соль без воды, три кольца-фазы Мальстрёма и призрак Вексмора рядом.',
  dlc3Boss: 'Мальстрём',
  tool_anchorHook: 'Якорь-хук',
  tool_icebreakerProw: 'Ледокол-наклонник',
  tool_wingSail: 'Парус-крыло',
  tideHighLabel: 'Прилив',
  tideLowLabel: 'Отлив · Тайники открыты',
  frostBreakHint: 'Корабль во льду! Волновой рывок [Пробел]',
  hudFrostBreak: 'Лёд расколот! Рывок!',
  hudFrostFrozen: 'Корабль вморожен! [Пробел]',
  bossPhase3Badge: 'ФАЗА III · ПОСЛЕДНЯЯ ЯРОСТЬ',
  wingSailBtn: 'Рывок крыла [G]',
  doubleBroadsideBtn: 'Двойной залп [Space]',
  tipDoubleBroadside: 'Залп с обоих бортов сразу (оба борта заряжены, КД 75с). Скорость -20% на 5с и +50% разброса след. залпа.',
  recoilSlowBadge: 'Отдача -20%',
  recoilSpreadBadge: '+50% разброс',
  calloutDoubleBroadside: 'Двойной залп! Мощная отдача по корпусу!',
  calloutEnemyPunish: 'Враги разворачиваются в атаку на нашу отдачу!',

  calmRitualBtn: 'Штилевой сбор [F]',
  calmCatchesTitle: 'Журнал штилевых находок',
  catch_ambergris: 'Слиток серой амбры',
  catch_silverTuna: 'Глубинный тунец',
  catch_bottleChart: 'Бутылочная карта',
  catch_sunkenAstrolabe: 'Латунная астролябия',
  catch_abyssalCoral: 'Светящийся коралл бездны',
  catch_crownSignet: 'Перстень адмирала Короны',

  dailyLogsTitle: 'Ежедневные «Записи в журнале» (7 дней)',
  dailyLogClaimBtn: 'Прочитать (+1 Славы)',
  dailyLogClaimed: 'Прочитано',
  dailyLogClueTag: 'Открыта метка тайны недели',
  dlog_wreckBoat: 'Обломки · Шлюпка с гербом Короны: «Кто-то грёб против шторма и стих»',
  dlog_bottleMap: 'Бутылка · Карта с крестом X: «Чужой почерк, чужое золото. Идём»',
  dlog_ghostLight: 'Призрак · Корабль-огонёк: «Шёл параллельным курсом всю ночь»',
  dlog_whaleReef: 'Кит · Горб глубинного кита: «Море дышало рядом. Клара смеялась»',
  dlog_calmWater: 'Штиль · Мёртвая вода: «Ни ветра, ни врагов — лишь скрип снастей и ром»',
  dlog_wreckMuskets: 'Обломки · Ящик мушкетов Короны: «Вейн молчал весь день — он узнал клейма»',
  dlog_mailBeacon: 'Почта · Письмо «Держи маяк»: «Мы зажгли все жаровни до единой»',
  dlog_ghostSong: 'Призрак · Песня с тонущего брига: «Сорен записал мотив. Никто больше не слышал»',
  dlog_whaleKraken: 'Кит · Кракен-мальок у буя: «Глубина посмотрела и отвернулась. Пока что»',
  dlog_calmRainbow: 'Штиль · Двойная радуга над Мальстрёмом: «Даже бездна иногда извиняется»',

  logNgPlusTitle: 'Запись V · Дважды клятвенный',
  logNgPlusBody: 'Пепел перед сумерками и сумерки перед бездной. Вексмор преклонил вымпел пред тремя маяками.',
  logDlc1Title: 'Запись DLC I · Корни Изумрудного храма',
  logDlc1Body: 'Якорь-хук вытянул древние сундуки с отмелей — даже прилив теперь служит Бухте.',
  logDlc2Title: 'Запись DLC II · Престол во льдах',
  logDlc2Body: 'Ледокол-наклонник расколол Стылый Престол: Корона давно мертва, правит лишь шторм.',
  logDlc3Title: 'Запись DLC III · Соль над Разломом',
  logDlc3Body: 'Парус-крыло пронёс нас над белой пустошью, где эскадры Короны обратились в соль.',
  logFinaleViiTitle: 'Запись VII · Маяки горят втройне',
  logFinaleViiBody: 'Вместе с призраком Вексмора мы разбили сердце Мальстрёма. Бухта свободна, маяки горят втройне.',

  retroSecretsTitle: 'Тайны в старых морях (открываются инструментами DLC)',
  dlcSecretsTitle: 'Тайны и события новых морей',
  retro_retroMangroveCoffer: 'Сундук отмели (Акт I · Якорь-хук)',
  retro_retroCalderaAnchor: 'Якорь кальдеры (Акт II · Якорь-хук)',
  retro_retroGlacierBreach: 'Ледовый тайник (Акт III · Ледокол)',
  retro_retroBasaltSpur: 'Базальтовый выступ (Акт I · Ледокол)',
  retro_retroSkyRift: 'Разлом бездны (Акт III · Парус-крыло)',
  retro_retroEmberDraft: 'Тепловой поток кальдеры (Акт II · Парус-крыло)',
};

// Concise, authentic localized overrides for the remaining 14 supported languages
function makeLang(overrides: Partial<RetentionTranslations>): RetentionTranslations {
  return { ...EN, ...overrides };
}

export const RETENTION_TRANSLATIONS: Record<LanguageCode, RetentionTranslations> = {
  en: EN,
  ru: RU,
  fr: makeLang({
    freeCoveTitle: 'Port de la Crique Franche',
    freeCoveSub: 'Boucle voyage -> port -> voyage : chantier naval, rumeurs et Contrats Noirs.',
    freeCoveDockBtn: 'Crique Franche',
    gloryCurrency: 'Gloire de la Crique',
    doubloonsCurrency: 'Doublons',
    portDayLabel: 'Jour au port',
    crownTideActive: 'Marée de la Couronne (2x Gloire)',
    crownTideInactive: 'Blocus calme (1x Gloire)',
    tabShipyard: 'Chantier',
    tabTavern: 'Taverne du Phare Éteint',
    tabContracts: 'Contrats Noirs',
    tabCosmetics: 'Bannières & Flotte',
    classBrigantineName: 'Brigantin',
    classBrigantineDesc: 'Brigantin deux-mâts alliant agilité et bordées doubles.',
    riskNormal: 'Normal',
    riskStormy: 'Orageux x2',
    riskCursed: 'Maudit x3',
    ngPlusTitle: 'Légende du Capitaine (NG+)',
    dlc1Name: 'DLC I · Bancs d’Émeraude',
    dlc2Name: 'DLC II · Cercle Polaire',
    dlc3Name: 'DLC III · Faille de Sel',
    calmRitualBtn: 'Pêche au calme [F]',
    dailyLogsTitle: 'Journal quotidien du Capitaine',
  }),
  de: makeLang({
    freeCoveTitle: 'Freihafen Freie Bucht',
    freeCoveSub: 'Reise -> Hafen -> Reise: Werft, Tavernen-Gerüchte und Schwarze Kontrakte.',
    freeCoveDockBtn: 'Freie Bucht',
    gloryCurrency: 'Ruhm der Bucht',
    doubloonsCurrency: 'Dublonen',
    portDayLabel: 'Hafentag',
    crownTideActive: 'Kronenflut aktiv (2x Ruhm)',
    crownTideInactive: 'Ruhige Blockade (1x Ruhm)',
    tabShipyard: 'Werft',
    tabTavern: 'Gelöschter Leuchtturm',
    tabContracts: 'Schwarze Kontrakte',
    tabCosmetics: 'Banner & Flotte',
    classBrigantineName: 'Brigantine',
    classBrigantineDesc: 'Zweimaster zwischen Schaluppen-Wendigkeit und schwerer Breitseite.',
    riskNormal: 'Normal',
    riskStormy: 'Stürmisch x2',
    riskCursed: 'Verflucht x3',
    ngPlusTitle: 'Legende des Kapitäns (NG+)',
    dlc1Name: 'DLC I · Smaragd-Untiefen',
    dlc2Name: 'DLC II · Eisiger Zirkel',
    dlc3Name: 'DLC III · Salzkluft',
    calmRitualBtn: 'Flauten-Bergung [F]',
    dailyLogsTitle: 'Tägliche Logbucheinträge',
  }),
  es: makeLang({
    freeCoveTitle: 'Puerto Cala Libre',
    freeCoveSub: 'Bucle viaje -> puerto -> viaje: astillero, rumores y Contratos Negros.',
    freeCoveDockBtn: 'Cala Libre',
    gloryCurrency: 'Gloria de Cala',
    doubloonsCurrency: 'Doblones',
    portDayLabel: 'Día de puerto',
    crownTideActive: 'Marea Real activa (2x Gloria)',
    crownTideInactive: 'Bloqueo en calma (1x Gloria)',
    tabShipyard: 'Astillero',
    tabTavern: 'Faro Apagado',
    tabContracts: 'Contratos Negros',
    tabCosmetics: 'Estandartes y Flota',
    classBrigantineName: 'Bergantín',
    classBrigantineDesc: 'Bergantín de dos mástiles rápido y con andanadas dobles.',
    riskNormal: 'Normal',
    riskStormy: 'Tormentoso x2',
    riskCursed: 'Maldito x3',
    ngPlusTitle: 'Leyenda del Capitán (NG+)',
    dlc1Name: 'DLC I · Bajíos Esmeralda',
    dlc2Name: 'DLC II · Círculo Helado',
    dlc3Name: 'DLC III · Grieta de Sal',
    calmRitualBtn: 'Pesca en calma [F]',
    dailyLogsTitle: 'Bitácora diaria del Capitán',
  }),
  pt: makeLang({
    freeCoveTitle: 'Porto Enseada Livre',
    freeCoveSub: 'Ciclo viagem -> porto -> viagem: estaleiro, rumores e Contratos Negros.',
    freeCoveDockBtn: 'Enseada Livre',
    gloryCurrency: 'Glória da Enseada',
    doubloonsCurrency: 'Dobrões',
    portDayLabel: 'Dia no porto',
    crownTideActive: 'Maré da Coroa (2x Glória)',
    crownTideInactive: 'Bloqueio calmo (1x Glória)',
    tabShipyard: 'Estaleiro',
    tabTavern: 'Farol Apagado',
    tabContracts: 'Contratos Negros',
    tabCosmetics: 'Estandartes e Frota',
    classBrigantineName: 'Bergantim',
    classBrigantineDesc: 'Veleiro ágil de dois mastros com salva dupla reforçada.',
    riskNormal: 'Normal',
    riskStormy: 'Tempestuoso x2',
    riskCursed: 'Amaldiçoado x3',
    ngPlusTitle: 'Lenda do Capitão (NG+)',
    dlc1Name: 'DLC I · Baixios Esmeralda',
    dlc2Name: 'DLC II · Círculo Gelado',
    dlc3Name: 'DLC III · Fenda de Sal',
    calmRitualBtn: 'Coleta na calmaria [F]',
    dailyLogsTitle: 'Diário de Bordo Diário',
  }),
  zh: makeLang({
    freeCoveTitle: '自由湾港口枢纽',
    freeCoveSub: '航行 -> 归港 -> 再航行：船坞、酒馆传闻与黑契约。',
    freeCoveDockBtn: '自由湾港口',
    gloryCurrency: '港湾声望',
    doubloonsCurrency: '金币',
    portDayLabel: '港口日',
    crownTideActive: '王冠狂潮 (双倍声望)',
    crownTideInactive: '常规封锁 (正常声望)',
    tabShipyard: '造船厂',
    tabTavern: '熄灯塔酒馆',
    tabContracts: '黑色契约',
    tabCosmetics: '旗帜与涂装',
    classBrigantineName: '双桅横帆船',
    classBrigantineDesc: '兼顾单桅帆船机动与双联齐射火力的两桅掠夺舰。',
    riskNormal: '普通',
    riskStormy: '风暴 x2',
    riskCursed: '诅咒 x3',
    ngPlusTitle: '船长传奇 (二周目)',
    dlc1Name: 'DLC I · 翡翠浅滩',
    dlc2Name: 'DLC II · 冰封极圈',
    dlc3Name: 'DLC III · 盐海裂隙',
    calmRitualBtn: '静水打捞 [F]',
    dailyLogsTitle: '每日航海日志',
  }),
  ar: makeLang({
    freeCoveTitle: 'ميناء الخليج الحر',
    freeCoveSub: 'رحلة -> ميناء -> رحلة: ترسانة السفن، حانة المنارة وعقود البحر.',
    freeCoveDockBtn: 'الخليج الحر',
    gloryCurrency: 'مجد الخليج',
    doubloonsCurrency: 'دبلون',
    portDayLabel: 'يوم الميناء',
    crownTideActive: 'مد التاج نشط (ضعف المجد)',
    crownTideInactive: 'حصار هادئ',
    tabShipyard: 'الترسانة',
    tabTavern: 'حانة المنارة المطفأة',
    tabContracts: 'العقود السوداء',
    tabCosmetics: 'الرايات والأسطول',
    classBrigantineName: 'بريغانتين',
    classBrigantineDesc: 'سفينة قرصنة بصاريتين تجمع الرشاقة والقصف المزدوج.',
    riskNormal: 'عادي',
    riskStormy: 'عاصف x2',
    riskCursed: 'ملعون x3',
    ngPlusTitle: 'أسطورة القبطان (NG+)',
    dlc1Name: 'DLC I · المياه الزمردية',
    dlc2Name: 'DLC II · الدائرة المتجمدة',
    dlc3Name: 'DLC III · صدع الملح',
    calmRitualBtn: 'صيد الهدوء [F]',
    dailyLogsTitle: 'سجلات القبطان اليومية',
  }),
  uk: makeLang({
    freeCoveTitle: 'Порт-хаб «Вільна Бухта»',
    freeCoveSub: 'Петля «рейс → порт → рейс»: верф, чутки таверни та Чорні контракти.',
    freeCoveDockBtn: 'Вільна Бухта',
    gloryCurrency: 'Слава Бухти',
    doubloonsCurrency: 'Дублони',
    portDayLabel: 'День порту',
    crownTideActive: '«Приплив Корони» (2x Слава)',
    crownTideInactive: 'Звичайна блокада (1x Слава)',
    tabShipyard: 'Верф',
    tabTavern: 'Згаслий Маяк',
    tabContracts: 'Чорні контракти',
    tabCosmetics: 'Штандарти й флот',
    classBrigantineName: 'Бригантина',
    classBrigantineDesc: 'Двощогловий рейдер зі швидким кермом і подвійним залпом.',
    riskNormal: 'Звичайний',
    riskStormy: 'Штормовий x2',
    riskCursed: 'Проклятий x3',
    ngPlusTitle: 'Легенда капітана (NG+)',
    dlc1Name: 'DLC I · Смарагдові мілини',
    dlc2Name: 'DLC II · Крижане Коло',
    dlc3Name: 'DLC III · Соляний Розлом',
    calmRitualBtn: 'Штильовий збір [F]',
    dailyLogsTitle: 'Щоденні записи в журналі',
  }),
  ja: makeLang({
    freeCoveTitle: '自由入江ポートハブ',
    freeCoveSub: '航海→寄港→航海のループ：造船所、酒場の噂、黒の契約。',
    freeCoveDockBtn: '自由入江港',
    gloryCurrency: '入江の名声',
    doubloonsCurrency: 'ダブロン',
    portDayLabel: '寄港日',
    crownTideActive: '王冠の潮（名声2倍）',
    crownTideInactive: '通常封鎖（名声1倍）',
    tabShipyard: '造船所',
    tabTavern: '消えた灯台酒場',
    tabContracts: '黒の契約',
    tabCosmetics: '軍旗と艦隊装飾',
    classBrigantineName: 'ブリガンティン',
    classBrigantineDesc: '機動性と2門斉射を両立した二本マストの海賊船。',
    riskNormal: '通常',
    riskStormy: '嵐 x2',
    riskCursed: '呪い x3',
    ngPlusTitle: '船長の伝説 (NG+)',
    dlc1Name: 'DLC I · 翡翠の浅瀬',
    dlc2Name: 'DLC II · 氷結の環',
    dlc3Name: 'DLC III · 塩の裂け目',
    calmRitualBtn: '凪のサルベージ [F]',
    dailyLogsTitle: '日替わり航海日誌',
  }),
  pl: makeLang({
    freeCoveTitle: 'Port Wolna Zatoka',
    freeCoveSub: 'Pętla rejs -> port -> rejs: stocznia, plotki w tawernie i Czarne Kontrakty.',
    freeCoveDockBtn: 'Wolna Zatoka',
    gloryCurrency: 'Chwała Zatoki',
    doubloonsCurrency: 'Dublony',
    portDayLabel: 'Dzień w porcie',
    crownTideActive: 'Przypływ Korony (2x Chwała)',
    crownTideInactive: 'Spokojna blokada (1x Chwała)',
    tabShipyard: 'Stocznia',
    tabTavern: 'Zgaszona Latarnia',
    tabContracts: 'Czarne Kontrakty',
    tabCosmetics: 'Sztandary i Flota',
    classBrigantineName: 'Brygantyna',
    classBrigantineDesc: 'Dwumasztowy korsarz łączący zwrotność z silną salwą burtową.',
    riskNormal: 'Zwykły',
    riskStormy: 'Sztormowy x2',
    riskCursed: 'Przeklęty x3',
    ngPlusTitle: 'Legenda Kapitana (NG+)',
    dlc1Name: 'DLC I · Szmaragdowe Mielizny',
    dlc2Name: 'DLC II · Lodowy Krąg',
    dlc3Name: 'DLC III · Solna Szczelina',
    calmRitualBtn: 'Połów w ciszy [F]',
    dailyLogsTitle: 'Codzienny dziennik pokładowy',
  }),
  it: makeLang({
    freeCoveTitle: 'Porto Baia Franca',
    freeCoveSub: 'Ciclo viaggio -> porto -> viaggio: cantiere, dicerie e Contratti Neri.',
    freeCoveDockBtn: 'Baia Franca',
    gloryCurrency: 'Gloria della Baia',
    doubloonsCurrency: 'Dobloni',
    portDayLabel: 'Giorno in porto',
    crownTideActive: 'Marea della Corona (2x Gloria)',
    crownTideInactive: 'Blocco calmo (1x Gloria)',
    tabShipyard: 'Cantiere',
    tabTavern: 'Faro Spento',
    tabContracts: 'Contratti Neri',
    tabCosmetics: 'Stendardi e Flotta',
    classBrigantineName: 'Brigantino',
    classBrigantineDesc: 'Vascello a due alberi agile con doppia bordata.',
    riskNormal: 'Normale',
    riskStormy: 'Tempestoso x2',
    riskCursed: 'Maledetto x3',
    ngPlusTitle: 'Leggenda del Capitano (NG+)',
    dlc1Name: 'DLC I · Secche di Smeraldo',
    dlc2Name: 'DLC II · Circolo Glaciale',
    dlc3Name: 'DLC III · Fenditura di Sale',
    calmRitualBtn: 'Recupero in bonaccia [F]',
    dailyLogsTitle: 'Diari giornalieri del Capitano',
  }),
  vi: makeLang({
    freeCoveTitle: 'Cảng Vịnh Tự Do',
    freeCoveSub: 'Vòng lặp chuyến đi -> cảng -> chuyến đi: xưởng tàu, tin đồn và Khế Ước Đen.',
    freeCoveDockBtn: 'Vịnh Tự Do',
    gloryCurrency: 'Danh Vọng Vịnh',
    doubloonsCurrency: 'Đồng Vàng',
    portDayLabel: 'Ngày tại cảng',
    crownTideActive: 'Thủy Triều Vương Miện (2x Danh Vọng)',
    crownTideInactive: 'Phong tỏa êm ả',
    tabShipyard: 'Xưởng tàu',
    tabTavern: 'Quán Hải Đăng Tắt',
    tabContracts: 'Khế Ước Đen',
    tabCosmetics: 'Cờ Hiệu & Hạm Đội',
    classBrigantineName: 'Thuyền Brigantine',
    classBrigantineDesc: 'Chiến thuyền hai cột buồm linh hoạt với loạt đại bác đôi.',
    riskNormal: 'Thường',
    riskStormy: 'Bão Tố x2',
    riskCursed: 'Nguyền Rủa x3',
    ngPlusTitle: 'Huyền Thoại Thuyền Trưởng (NG+)',
    dlc1Name: 'DLC I · Bãi Cạn Ngọc Lục Bảo',
    dlc2Name: 'DLC II · Vòng Băng Giá',
    dlc3Name: 'DLC III · Vết Nứt Muối',
    calmRitualBtn: 'Trục vớt lúc lặng sóng [F]',
    dailyLogsTitle: 'Nhật ký Thuyền trưởng mỗi ngày',
  }),
  fa: makeLang({
    freeCoveTitle: 'بندر خلیج آزاد',
    freeCoveSub: 'چرخه سفر -> بندر -> سفر: کارگاه کشتی، شایعات میخانه و قراردادهای سیاه.',
    freeCoveDockBtn: 'خلیج آزاد',
    gloryCurrency: 'شکوه خلیج',
    doubloonsCurrency: 'دوبلون',
    portDayLabel: 'روز بندر',
    crownTideActive: 'جزر و مد تاج فعال (۲ برابر شکوه)',
    crownTideInactive: 'محاصره آرام',
    tabShipyard: 'کشتی‌سازی',
    tabTavern: 'میخانه فانوس خاموش',
    tabContracts: 'قراردادهای سیاه',
    tabCosmetics: 'پرچم‌ها و ناوگان',
    classBrigantineName: 'بریگانتین',
    classBrigantineDesc: 'کشتی دودکله چابک با شلیک همزمان توپ‌های پهلو.',
    riskNormal: 'عادی',
    riskStormy: 'طوفانی x2',
    riskCursed: 'نفرین‌شده x3',
    ngPlusTitle: 'افسانه ناخدا (NG+)',
    dlc1Name: 'DLC I · آب‌های زمردین',
    dlc2Name: 'DLC II · حلقه یخبندان',
    dlc3Name: 'DLC III · شکاف نمک',
    calmRitualBtn: 'صید در آرامش [F]',
    dailyLogsTitle: 'یادداشت‌های روزانه ناخدا',
  }),
  qya: makeLang({
    freeCoveTitle: 'Hópë Mirwa · Lóna Port',
    freeCoveSub: 'Renië -> Hópë -> Renië: ciryacar, nyérë ar Morë Nurtar.',
    freeCoveDockBtn: 'Hópë Mirwa',
    gloryCurrency: 'Alcar Hópë',
    doubloonsCurrency: 'Maltar',
    portDayLabel: 'Aurë Hópë',
    crownTideActive: 'Ríë-celumë (2x Alcar)',
    crownTideInactive: 'Sérë-astë',
    tabShipyard: 'Ciryacar',
    tabTavern: 'Calma Fírë',
    tabContracts: 'Morë Nurtar',
    tabCosmetics: 'Lanci ar Ciryar',
    classBrigantineName: 'Atta-tarmë Cirya',
    classBrigantineDesc: 'Atta-tarmë cirya lintë ar calima.',
    riskNormal: 'Sanda',
    riskStormy: 'Alcarinqua x2',
    riskCursed: 'Úna x3',
    ngPlusTitle: 'Nárë Heru (NG+)',
    dlc1Name: 'DLC I · Laica Sirë',
    dlc2Name: 'DLC II · Helka Rinda',
    dlc3Name: 'DLC III · Singa Rína',
    calmRitualBtn: 'Sérë Hirnë [F]',
    dailyLogsTitle: 'Aurë Parma Heru',
  }),
  ork: makeLang({
    freeCoveTitle: 'Free Cove Boss Dock',
    freeCoveSub: 'Raid -> Port -> Raid: bigga hulls, tavern whispers, an Black Contrakts.',
    freeCoveDockBtn: 'Free Cove Dock',
    gloryCurrency: 'Cove Waaagh-Glory',
    doubloonsCurrency: 'Shiny Teef',
    portDayLabel: 'Dock Day',
    crownTideActive: 'Krown Tide Big Fight (2x Glory)',
    crownTideInactive: 'Kwiet Sea',
    tabShipyard: 'Mek Yard',
    tabTavern: 'Douse-Light Boozer',
    tabContracts: 'Black Contrakts',
    tabCosmetics: 'Bannas & Paint',
    classBrigantineName: 'Two-Mast Brigantine',
    classBrigantineDesc: 'Snappy two-mast raider wiv extra dakka broadsides.',
    riskNormal: 'Normal',
    riskStormy: 'Stormy x2',
    riskCursed: 'Kursed x3',
    ngPlusTitle: 'Kaptin Legend (NG+)',
    dlc1Name: 'DLC I · Green Swamp',
    dlc2Name: 'DLC II · Icy Circle',
    dlc3Name: 'DLC III · Salt Krack',
    calmRitualBtn: 'Kwiet Lootin [F]',
    dailyLogsTitle: 'Daily Kaptin Skratchins',
  }),
};

export function getRetentionTranslations(lang: LanguageCode): RetentionTranslations {
  return RETENTION_TRANSLATIONS[lang] ?? EN;
}
