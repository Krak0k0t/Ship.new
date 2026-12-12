import type { ActId, CaptainProfile, PlayModeId } from './campaign';
import type { DlcSeaId, SeaCampaignId } from './dlcSeas';
import type { LanguageCode } from '../i18n/translations';

export type VictoryAnnouncementId =
  | 'dlc1Teaser'
  | 'ngPlusTeaser'
  | 'dlc2Teaser'
  | 'dlc3Teaser'
  | 'endlessWaiting';

export const VICTORY_ANNOUNCEMENT_IDS: readonly VictoryAnnouncementId[] = [
  'dlc1Teaser',
  'ngPlusTeaser',
  'dlc2Teaser',
  'dlc3Teaser',
  'endlessWaiting',
];

export function isValidVictoryAnnouncementId(v: unknown): v is VictoryAnnouncementId {
  return (
    typeof v === 'string' &&
    VICTORY_ANNOUNCEMENT_IDS.includes(v as VictoryAnnouncementId)
  );
}

export type VictoryAnnouncementAction = 'openMap' | 'openMapNgPlus' | 'openEndless';

export interface VictoryAnnouncementCard {
  id: VictoryAnnouncementId;
  title: string;
  body: string;
  ctaLabel: string;
  action: VictoryAnnouncementAction;
}

export interface VictoryUiCopy {
  dlc1Title: string;
  dlc1Body: string;
  ngPlusTitle: string;
  ngPlusBody: string;
  ngPlusCta: string;
  dlc2Title: string;
  dlc2Body: string;
  dlc3Title: string;
  dlc3Body: string;
  endlessTitle: string;
  endlessBodyTemplate: string;
  openSeaMapCta: string;
  openEndlessCta: string;
  nextBtn: string;
  skipBtn: string;
  autoAdvanceLabel: string;
  recordPrefix: string;
  newRecordBadge: string;
  recordHint: string;
  dlc3LockCaption: string;
  ngPlusMapBadge: string;
  unchartedBadge: string;
  resumeBattleBtn: string;
  proceedToSeaPrefix: string;
  act3NextOfferHint: string;
}

const RU_COPY: VictoryUiCopy = {
  dlc1Title: 'За горизонтом — зелёная мгла',
  dlc1Body:
    'За горизонтом — зелёная мгла. Клара клянётся, что видела мангры там, где карта обещает только воду. Отмели зовут, капитан.',
  ngPlusTitle: 'Море пересобралось — Легенда капитана',
  ngPlusBody:
    'Маяки горят. Но море не забыло. Легенда капитана: порядок морей пересобран, флагманы вернулись с новыми фазами.',
  ngPlusCta: 'Смотреть',
  dlc2Title: 'DLC II · Ледяной Круг',
  dlc2Body: 'На севере молчат. Слишком тихо. Сорен говорит: там лёд поёт перед бурей.',
  dlc3Title: 'DLC III · Соляной Разлом',
  dlc3Body: 'Море, где некому плыть. Белая соль вместо волн. Хроника дрожит в руках.',
  endlessTitle: 'Бесконечный Мальстрём ждёт',
  endlessBodyTemplate: 'Лучший результат: {wave} волн · {score}. Таблица Мальстрёма помнит каждый залп.',
  openSeaMapCta: 'Открыть морскую карту',
  openEndlessCta: 'В Мальстрём',
  nextBtn: 'Дальше',
  skipBtn: 'Пропустить',
  autoAdvanceLabel: 'Автопереход через {sec}с',
  recordPrefix: 'Рекорд',
  newRecordBadge: 'Новый рекорд!',
  recordHint: 'Таблица Мальстрёма помнит каждый залп.',
  dlc3LockCaption: 'Финал. Откроется за Ледяным Кругом',
  ngPlusMapBadge: 'Море пересобралось',
  unchartedBadge: 'Новый курс',
  resumeBattleBtn: 'Продолжить бой',
  proceedToSeaPrefix: 'Перейти к',
  act3NextOfferHint:
    'Основная кампания покорена! Отправляйтесь прямо в DLC I — Изумрудные и мангровые отмели.',
};

const EN_COPY: VictoryUiCopy = {
  dlc1Title: 'Beyond the Horizon — Green Mist',
  dlc1Body:
    'Beyond the horizon lies a green mist. Clara swears she saw mangroves where the chart promises only water. The shoals are calling, Captain.',
  ngPlusTitle: 'The Sea Reshaped — Captain\'s Legend',
  ngPlusBody:
    'The beacons burn, yet the sea has not forgotten. Captain\'s Legend: the seas are reordered, and flagships return with new phases.',
  ngPlusCta: 'Inspect',
  dlc2Title: 'DLC II · Frozen Circle',
  dlc2Body: 'Silence to the north. Too quiet. Soren says the ice sings right before the storm.',
  dlc3Title: 'DLC III · Salt Rift',
  dlc3Body: 'A sea where no ship can sail. White salt instead of waves. The chronicle trembles in your hands.',
  endlessTitle: 'The Endless Maelstrom Awaits',
  endlessBodyTemplate: 'Best Run: Wave {wave} · {score}. The Maelstrom ledger remembers every broadside.',
  openSeaMapCta: 'Open Sea Chart',
  openEndlessCta: 'Enter Maelstrom',
  nextBtn: 'Next',
  skipBtn: 'Skip',
  autoAdvanceLabel: 'Next in {sec}s',
  recordPrefix: 'Best',
  newRecordBadge: 'New Record!',
  recordHint: 'The Maelstrom ledger remembers every broadside.',
  dlc3LockCaption: 'Finale. Unlocks beyond the Frozen Circle',
  ngPlusMapBadge: 'The Sea Reshaped',
  unchartedBadge: 'Uncharted',
  resumeBattleBtn: 'Resume Battle',
  proceedToSeaPrefix: 'Proceed to',
  act3NextOfferHint:
    'All three base seas conquered! Chart your next voyage directly into DLC I · Emerald Shoals.',
};

const EXTRA_COPY: Partial<Record<LanguageCode, Partial<VictoryUiCopy>>> = {
  uk: {
    dlc1Title: 'За обрієм — зелена імла',
    dlc1Body:
      'За обрієм — зелена імла. Клара клянеться, що бачила мангри там, де карта обіцяє лише воду. Мілини кличуть, капітане.',
    ngPlusTitle: 'Море перезібралось — Легенда капітана',
    ngPlusBody:
      'Маяки горять. Та море не забуло. Легенда капітана: порядок морів перезібрано, флагмани повернулися з новими фазами.',
    ngPlusCta: 'Дивитись',
    dlc2Title: 'DLC II · Крижане Коло',
    dlc2Body: 'На півночі мовчать. Надто тихо. Сорен каже: там лід співає перед бурею.',
    dlc3Title: 'DLC III · Соляний Розлом',
    dlc3Body: 'Море, де нікому пливти. Біла сіль замість хвиль. Хроніка тремтить у руках.',
    endlessTitle: 'Нескінченний Мальстрем чекає',
    endlessBodyTemplate: 'Найкращий результат: {wave} хвиль · {score}. Таблиця Мальстрему пам’ятає кожен залп.',
    openSeaMapCta: 'Відкрити морську карту',
    openEndlessCta: 'У Мальстрем',
    nextBtn: 'Далі',
    skipBtn: 'Пропустити',
    autoAdvanceLabel: 'Далі за {sec}с',
    recordPrefix: 'Рекорд',
    newRecordBadge: 'Новий рекорд!',
    recordHint: 'Таблиця Мальстрему пам’ятає кожен залп.',
    dlc3LockCaption: 'Фінал. Відкриється за Крижаним Колом',
    ngPlusMapBadge: 'Море перезібралось',
    unchartedBadge: 'Новий курс',
    resumeBattleBtn: 'Продовжити бій',
    proceedToSeaPrefix: 'Перейти до',
    act3NextOfferHint: 'Основну кампанію завершено! Вирушайте одразу до DLC I · Смарагдові мілини.',
  },
  de: {
    openSeaMapCta: 'Seekarte öffnen',
    ngPlusCta: 'Ansehen',
    nextBtn: 'Weiter',
    skipBtn: 'Überspringen',
    recordPrefix: 'Rekord',
    newRecordBadge: 'Neuer Rekord!',
    dlc3LockCaption: 'Finale. Schaltet sich hinter dem Eiskreis frei',
    ngPlusMapBadge: 'Die See formt sich neu',
    resumeBattleBtn: 'Gefecht fortsetzen',
    proceedToSeaPrefix: 'Weiter zu',
    act3NextOfferHint: 'Hauptkampagne abgeschlossen! Direkt weiter zu DLC I.',
  },
  fr: {
    openSeaMapCta: 'Ouvrir la carte marine',
    ngPlusCta: 'Voir',
    nextBtn: 'Suivant',
    skipBtn: 'Passer',
    recordPrefix: 'Record',
    newRecordBadge: 'Nouveau record !',
    dlc3LockCaption: 'Finale. Se débloque après le Cercle de Glace',
    ngPlusMapBadge: 'La mer s’est reformée',
    resumeBattleBtn: 'Reprendre le combat',
    proceedToSeaPrefix: 'Cap sur',
    act3NextOfferHint: 'Campagne principale terminée ! Cap direct sur DLC I.',
  },
  es: {
    openSeaMapCta: 'Abrir carta náutica',
    ngPlusCta: 'Ver',
    nextBtn: 'Siguiente',
    skipBtn: 'Omitir',
    recordPrefix: 'Récord',
    newRecordBadge: '¡Nuevo récord!',
    dlc3LockCaption: 'Final. Se desbloquea tras el Círculo Helado',
    ngPlusMapBadge: 'El mar se ha reordenado',
    resumeBattleBtn: 'Reanudar batalla',
    proceedToSeaPrefix: 'Zarpar a',
    act3NextOfferHint: '¡Campaña principal completada! Continúa al DLC I.',
  },
  pt: {
    openSeaMapCta: 'Abrir carta náutica',
    ngPlusCta: 'Ver',
    nextBtn: 'Avançar',
    skipBtn: 'Pular',
    recordPrefix: 'Recorde',
    newRecordBadge: 'Novo recorde!',
    dlc3LockCaption: 'Final. Desbloqueia além do Círculo Gelado',
    ngPlusMapBadge: 'O mar se refez',
    resumeBattleBtn: 'Continuar batalha',
    proceedToSeaPrefix: 'Zarpar para',
    act3NextOfferHint: 'Campanha principal concluída! Siga direto para o DLC I.',
  },
};

export function getVictoryUiCopy(language: LanguageCode): VictoryUiCopy {
  if (language === 'ru') return RU_COPY;
  if (language === 'en') return EN_COPY;
  const patch = EXTRA_COPY[language];
  return patch ? { ...EN_COPY, ...patch } : EN_COPY;
}

export function isDlcSeaUnlocked(
  seaId: DlcSeaId,
  clearedDlcSeas: readonly DlcSeaId[],
): boolean {
  if (seaId === 'dlc3') {
    return clearedDlcSeas.includes('dlc2');
  }
  return true;
}

export function evaluateVictoryScoreRecord(
  runScore: number,
  previousBestScore: number,
): {
  bestScore: number;
  previousBestScore: number;
  isNewRecord: boolean;
} {
  const safeRun = Math.max(0, Math.round(runScore));
  const safePrev = Math.max(0, Math.round(previousBestScore));
  const isNewRecord = safeRun > safePrev;
  return {
    bestScore: Math.max(safeRun, safePrev),
    previousBestScore: safePrev,
    isNewRecord,
  };
}

export function computeVictoryAnnouncementQueue(params: {
  profile: Pick<
    CaptainProfile,
    | 'campaignCleared'
    | 'ngPlusUnlocked'
    | 'clearedDlcSeas'
    | 'endlessBestWave'
    | 'endlessBestScore'
    | 'seenVictoryAnnouncements'
  >;
  runContext: {
    isVictory: boolean;
    act: ActId;
    activeSeaId: SeaCampaignId;
    playMode: PlayModeId;
    hasGeneratedContract?: boolean;
  };
  language: LanguageCode;
}): VictoryAnnouncementCard[] {
  const { profile, runContext, language } = params;
  if (!runContext.isVictory || runContext.hasGeneratedContract) {
    return [];
  }

  const copy = getVictoryUiCopy(language);
  const seen = profile.seenVictoryAnnouncements ?? [];
  const queue: VictoryAnnouncementCard[] = [];
  const clearedDlc = profile.clearedDlcSeas ?? [];

  const isBaseFinale =
    runContext.playMode === 'campaign' &&
    !runContext.activeSeaId.startsWith('dlc') &&
    runContext.act === 3;

  // 1. Base Act III first clear -> DLC I teaser + NG+ unlocked card
  if (
    (isBaseFinale || profile.campaignCleared) &&
    !clearedDlc.includes('dlc1') &&
    !seen.includes('dlc1Teaser') &&
    runContext.activeSeaId !== 'dlc1' &&
    runContext.activeSeaId !== 'dlc2' &&
    runContext.activeSeaId !== 'dlc3'
  ) {
    queue.push({
      id: 'dlc1Teaser',
      title: copy.dlc1Title,
      body: copy.dlc1Body,
      ctaLabel: copy.openSeaMapCta,
      action: 'openMap',
    });
  }

  // 2. NG+ unlocked -> "Море пересобралось — Легенда капитана"
  if (
    (profile.ngPlusUnlocked || profile.campaignCleared) &&
    !seen.includes('ngPlusTeaser') &&
    runContext.activeSeaId !== 'dlc1' &&
    runContext.activeSeaId !== 'dlc2' &&
    runContext.activeSeaId !== 'dlc3'
  ) {
    queue.push({
      id: 'ngPlusTeaser',
      title: copy.ngPlusTitle,
      body: copy.ngPlusBody,
      ctaLabel: copy.ngPlusCta,
      action: 'openMapNgPlus',
    });
  }

  // 3. DLC I cleared in this run (or saved) & DLC II not cleared -> DLC II teaser immediately
  if (
    clearedDlc.includes('dlc1') &&
    !clearedDlc.includes('dlc2') &&
    !seen.includes('dlc2Teaser')
  ) {
    queue.push({
      id: 'dlc2Teaser',
      title: copy.dlc2Title,
      body: copy.dlc2Body,
      ctaLabel: copy.openSeaMapCta,
      action: 'openMap',
    });
  }

  // 4. DLC II cleared & DLC III not cleared -> DLC III teaser immediately
  if (
    clearedDlc.includes('dlc2') &&
    !clearedDlc.includes('dlc3') &&
    !seen.includes('dlc3Teaser')
  ) {
    queue.push({
      id: 'dlc3Teaser',
      title: copy.dlc3Title,
      body: copy.dlc3Body,
      ctaLabel: copy.openSeaMapCta,
      action: 'openMap',
    });
  }

  // 5. Everything cleared (base finale + DLC I-III) -> Endless Maelstrom waits
  const allSeasCleared =
    profile.campaignCleared &&
    clearedDlc.includes('dlc1') &&
    clearedDlc.includes('dlc2') &&
    clearedDlc.includes('dlc3');
  if (allSeasCleared && !seen.includes('endlessWaiting')) {
    const waveStr = String(Math.max(1, profile.endlessBestWave || 1));
    const scoreStr = String(profile.endlessBestScore || 0);
    queue.push({
      id: 'endlessWaiting',
      title: copy.endlessTitle,
      body: copy.endlessBodyTemplate
        .replace('{wave}', waveStr)
        .replace('{score}', scoreStr),
      ctaLabel: copy.openEndlessCta,
      action: 'openEndless',
    });
  }

  return queue.slice(0, 3);
}

export type ChapterMapItem =
  | { kind: 'act'; actId: ActId }
  | { kind: 'ngPlus' }
  | { kind: 'endless' }
  | { kind: 'dlc'; seaId: DlcSeaId };

export function findFirstUncompletedChapterIndex(
  items: readonly ChapterMapItem[],
  profile: Pick<CaptainProfile, 'unlockedAct' | 'campaignCleared' | 'clearedDlcSeas'>,
): number {
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    if (item.kind === 'act') {
      const cleared =
        item.actId < profile.unlockedAct || (item.actId === 3 && profile.campaignCleared);
      const available = item.actId <= profile.unlockedAct;
      if (available && !cleared) return i;
    } else if (item.kind === 'dlc') {
      const unlocked = isDlcSeaUnlocked(item.seaId, profile.clearedDlcSeas);
      const cleared = profile.clearedDlcSeas.includes(item.seaId);
      if (unlocked && !cleared) return i;
    }
  }
  return 0;
}
