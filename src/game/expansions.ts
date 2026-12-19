import {
  AbilityState,
  ChapterId,
  EpicCampaignId,
  MarchActId,
  MarchBonusAggregate,
  MarchBranchId,
  MarchEncounterId,
  MirrorMissionId,
  OathId,
  UnitKind,
} from './types';

export interface MarchBranchDef {
  id: MarchBranchId;
  act: MarchActId;
  title: string;
  subtitle: string;
  effectText: string;
  bonus: Partial<MarchBonusAggregate>;
}

export interface MarchActDef {
  id: MarchActId;
  title: string;
  subtitle: string;
  unlockChapter: number;
  branches: MarchBranchDef[];
}

export interface MarchEncounterDef {
  id: MarchEncounterId;
  title: string;
  description: string;
  effectText: string;
  bonusGold: number;
  bonusWood: number;
  bonusFaith: number;
}

export const MARCH_ACTS: MarchActDef[] = [
  {
    id: 'act1_to_2',
    title: 'Переход к Волхову',
    subtitle: 'После Лунной Тайги дружина выбирает маршрут к Пепелищу Нави (гл. 1–4 → гл. 5)',
    unlockChapter: 1,
    branches: [
      {
        id: 'relief_sloboda',
        act: 'act1_to_2',
        title: 'Выручить осаждённую слободу',
        subtitle: 'Спасти мирный люд на лесной просеке',
        effectText: '+1 стартовый холоп и +120 злата к походу',
        bonus: { extraWorkers: 1, startingGoldBonus: 120 },
      },
      {
        id: 'intercept_convoy',
        act: 'act1_to_2',
        title: 'Перехватить обоз скверны',
        subtitle: 'Сжечь склады Нави на дальнем волоке',
        effectText: 'Волны Нави приходят на 15% медленнее',
        bonus: { waveDelayMult: 1.15 },
      },
      {
        id: 'consecrate_shrine',
        act: 'act1_to_2',
        title: 'Освятить древнее капище',
        subtitle: 'Принести дары Роду у старых дубов',
        effectText: '+20 стартовой Веры и +15% притока Веры',
        bonus: { startingFaithBonus: 20, faithRateBonus: 0.15 },
      },
    ],
  },
  {
    id: 'act2_to_3',
    title: 'Броды Посада и Погост',
    subtitle: 'На пути к Гостомыслу дружина готовится к штурму твердынь (гл. 5–8 → гл. 9)',
    unlockChapter: 5,
    branches: [
      {
        id: 'river_pilots',
        act: 'act2_to_3',
        title: 'Нанять волховских кормчих',
        subtitle: 'Провести ладьи тайными протоками',
        effectText: '+180 леса и +140 злата на старте глав',
        bonus: { startingWoodBonus: 180, startingGoldBonus: 140 },
      },
      {
        id: 'forest_scouts',
        act: 'act2_to_3',
        title: 'Послать пластунов Добрыни',
        subtitle: 'Сбить вражеские дозоры на шляхе',
        effectText: 'Волны приходят на 12% медленнее, +15 Веры',
        bonus: { waveDelayMult: 1.12, startingFaithBonus: 15 },
      },
      {
        id: 'smith_guild',
        act: 'act2_to_3',
        title: 'Ковать щиты в посадской кузне',
        subtitle: 'Укрепить доспехи героев перед Погостом',
        effectText: '+2 брони всем героям дружины',
        bonus: { heroArmorBonus: 2 },
      },
    ],
  },
  {
    id: 'act3_to_4',
    title: 'Спуск в Подземную Навь',
    subtitle: 'За корнями Гостомысла открываются затопленные штольни (гл. 12 → Акт IV)',
    unlockChapter: 12,
    branches: [
      {
        id: 'underground_lanterns',
        act: 'act3_to_4',
        title: 'Запасти янтарные факелы',
        subtitle: 'Развеять подземный мрак штолен',
        effectText: '+25 стартовой Веры и +150 злата',
        bonus: { startingFaithBonus: 25, startingGoldBonus: 150 },
      },
      {
        id: 'bone_breakers',
        act: 'act3_to_4',
        title: 'Взять камнебойные тараны',
        subtitle: 'Привлечь мастеров осады и землекопов',
        effectText: '+1 стартовый холоп и +150 леса',
        bonus: { extraWorkers: 1, startingWoodBonus: 150 },
      },
      {
        id: 'ancestor_vow',
        act: 'act3_to_4',
        title: 'Клятва у Истока',
        subtitle: 'Волхвы сплетают оберег от яда Полоза',
        effectText: '+2 брони героям и +20% притока Веры',
        bonus: { heroArmorBonus: 2, faithRateBonus: 0.2 },
      },
    ],
  },
  {
    id: 'act4_finale',
    title: 'Штурм Ока Полоза',
    subtitle: 'Последний переход к Истоку Нави (глава 16)',
    unlockChapter: 14,
    branches: [
      {
        id: 'final_vanguard',
        act: 'act4_finale',
        title: 'Авангард Святослава',
        subtitle: 'Бросок тяжёлого строя через главный пролом',
        effectText: '+200 злата и +150 леса на решающий бой',
        bonus: { startingGoldBonus: 200, startingWoodBonus: 150 },
      },
      {
        id: 'final_purification',
        act: 'act4_finale',
        title: 'Огненное очищение',
        subtitle: 'Солнце Ярилы сдерживает подземные орды',
        effectText: 'Волны на 15% реже и +20 Веры',
        bonus: { waveDelayMult: 1.15, startingFaithBonus: 20 },
      },
      {
        id: 'final_relics',
        act: 'act4_finale',
        title: 'Древний оберег Рода',
        subtitle: 'Дружина вступает в святилище под защитой предков',
        effectText: '+2 брони героям и +15% притока Веры',
        bonus: { heroArmorBonus: 2, faithRateBonus: 0.15 },
      },
    ],
  },
];

export const MARCH_ENCOUNTERS: MarchEncounterDef[] = [
  {
    id: 'enc_ambush',
    title: 'Разбойничья засада на просеке',
    description: 'Передовой разъезд перебил шайку упырей-мародёров и отбил сундук купеческого серебра.',
    effectText: '+120 казны похода и +100 стартового злата в миссиях',
    bonusGold: 100,
    bonusWood: 0,
    bonusFaith: 0,
  },
  {
    id: 'enc_caravan',
    title: 'Брошенный обоз лесорубов',
    description: 'На старом волоке найдены нетронутые возы сосновых брёвен и телега с припасами.',
    effectText: '+120 казны похода и +100 стартового леса в миссиях',
    bonusGold: 0,
    bonusWood: 100,
    bonusFaith: 0,
  },
  {
    id: 'enc_shrine',
    title: 'Тихий ключ у каменного идола',
    description: 'Вода подземного родника вернула силы раненым ратникам и разожгла лампады.',
    effectText: '+120 казны похода и +15 стартовой Веры в миссиях',
    bonusGold: 0,
    bonusWood: 0,
    bonusFaith: 15,
  },
];

export function aggregateMarchBonuses(
  choices: Partial<Record<MarchActId, MarchBranchId>>,
  encountersDone: MarchEncounterId[] = [],
): MarchBonusAggregate {
  const agg: MarchBonusAggregate = {
    extraWorkers: 0,
    waveDelayMult: 1,
    startingFaithBonus: 0,
    faithRateBonus: 0,
    startingGoldBonus: 0,
    startingWoodBonus: 0,
    heroArmorBonus: 0,
  };
  for (const act of MARCH_ACTS) {
    const selectedId = choices[act.id];
    if (!selectedId) continue;
    const branch = act.branches.find((b) => b.id === selectedId);
    if (!branch) continue;
    if (branch.bonus.extraWorkers) agg.extraWorkers += branch.bonus.extraWorkers;
    if (branch.bonus.waveDelayMult) agg.waveDelayMult *= branch.bonus.waveDelayMult;
    if (branch.bonus.startingFaithBonus) agg.startingFaithBonus += branch.bonus.startingFaithBonus;
    if (branch.bonus.faithRateBonus) agg.faithRateBonus += branch.bonus.faithRateBonus;
    if (branch.bonus.startingGoldBonus) agg.startingGoldBonus += branch.bonus.startingGoldBonus;
    if (branch.bonus.startingWoodBonus) agg.startingWoodBonus += branch.bonus.startingWoodBonus;
    if (branch.bonus.heroArmorBonus) agg.heroArmorBonus += branch.bonus.heroArmorBonus;
  }
  for (const encId of encountersDone) {
    const enc = MARCH_ENCOUNTERS.find((e) => e.id === encId);
    if (!enc) continue;
    agg.startingGoldBonus += enc.bonusGold;
    agg.startingWoodBonus += enc.bonusWood;
    agg.startingFaithBonus += enc.bonusFaith;
  }
  return agg;
}

export interface MirrorMissionDef {
  id: MirrorMissionId;
  chapterMap: ChapterId;
  title: string;
  subtitle: string;
  lore: string;
  startingGold: number;
  startingWood: number;
  heroes: Array<'boss_leshy' | 'boss_kikimora_pepelnaya'>;
  recruitableNav: UnitKind[];
  waves: Array<{
    delay: number;
    label: string;
    squad: Array<{ kind: UnitKind; count: number }>;
  }>;
  rewardGold: number;
}

export const MIRROR_RECRUITABLE_NAV: UnitKind[] = [
  'navka',
  'upyr',
  'kostnoy_griden',
  'volkolak',
  'chernava',
  'naviy_taran',
];

export const MIRROR_MISSIONS: MirrorMissionDef[] = [
  {
    id: 1,
    chapterMap: 1,
    title: 'I · Пробуждение Лешего',
    subtitle: 'Лунная Тайга · Отбить первый рубеж от разъездов Дружины',
    lore: 'Топоры смертных рубят вековые сосны Светлояра. Поднимите навок и сокрушите заставу воеводы.',
    startingGold: 550,
    startingWood: 380,
    heroes: ['boss_leshy'],
    recruitableNav: ['navka', 'upyr', 'kostnoy_griden'],
    waves: [
      { delay: 48, label: 'Разведка Дружины', squad: [{ kind: 'ratnik', count: 5 }, { kind: 'luchnik', count: 3 }] },
      { delay: 60, label: 'Копья Посада', squad: [{ kind: 'ratnik', count: 7 }, { kind: 'luchnik', count: 5 }] },
      { delay: 68, label: 'Ударный отряд Волхвов', squad: [{ kind: 'ratnik', count: 8 }, { kind: 'volkhv', count: 2 }] },
    ],
    rewardGold: 160,
  },
  {
    id: 2,
    chapterMap: 2,
    title: 'II · Ледяная Засада на Волхове',
    subtitle: 'Студёный Волхов · Прорвать мосты и утопить ладьи',
    lore: 'Дружина перешла Волхов и жжёт пограничные курганы. Окружите их переправы силами пепельных чар.',
    startingGold: 620,
    startingWood: 420,
    heroes: ['boss_leshy', 'boss_kikimora_pepelnaya'],
    recruitableNav: ['navka', 'upyr', 'kostnoy_griden', 'volkolak'],
    waves: [
      { delay: 50, label: 'Авангард на льду', squad: [{ kind: 'ratnik', count: 6 }, { kind: 'luchnik', count: 4 }] },
      { delay: 62, label: 'Стрельцы переправы', squad: [{ kind: 'luchnik', count: 7 }, { kind: 'volkhv', count: 2 }] },
      { delay: 70, label: 'Железный клин', squad: [{ kind: 'ratnik', count: 9 }, { kind: 'strelomet', count: 1 }] },
    ],
    rewardGold: 190,
  },
  {
    id: 3,
    chapterMap: 5,
    title: 'III · Пепел Поднят Снова',
    subtitle: 'Пепелище Нави · Вернуть стяги в тёмный бор',
    lore: 'Выжженные святилища зовут к мщению. Ведите волколаков и чернав в атаку на укреплённый стан врага.',
    startingGold: 680,
    startingWood: 460,
    heroes: ['boss_leshy', 'boss_kikimora_pepelnaya'],
    recruitableNav: ['navka', 'upyr', 'kostnoy_griden', 'volkolak', 'chernava'],
    waves: [
      { delay: 48, label: 'Вылазка огнемётчиков', squad: [{ kind: 'ratnik', count: 7 }, { kind: 'volkhv', count: 3 }] },
      { delay: 60, label: 'Тяжёлый строй Дружины', squad: [{ kind: 'ratnik', count: 10 }, { kind: 'luchnik', count: 6 }] },
      { delay: 70, label: 'Осадные стреломёты', squad: [{ kind: 'ratnik', count: 9 }, { kind: 'strelomet', count: 2 }] },
    ],
    rewardGold: 220,
  },
  {
    id: 4,
    chapterMap: 6,
    title: 'IV · Осада Вольного Посада',
    subtitle: 'Вольный Посад · Подведите Навьи тараны к частоколу',
    lore: 'Смертные прячутся за дубовыми стенами. Пробейте ворота Навьим тараном и сломайте детинец посада.',
    startingGold: 740,
    startingWood: 500,
    heroes: ['boss_leshy', 'boss_kikimora_pepelnaya'],
    recruitableNav: ['navka', 'upyr', 'kostnoy_griden', 'volkolak', 'chernava', 'naviy_taran'],
    waves: [
      { delay: 46, label: 'Гарнизон ворот', squad: [{ kind: 'ratnik', count: 8 }, { kind: 'luchnik', count: 6 }] },
      { delay: 58, label: 'Вылазка воинов', squad: [{ kind: 'ratnik', count: 10 }, { kind: 'volkhv', count: 3 }, { kind: 'strelomet', count: 1 }] },
      { delay: 68, label: 'Последний резерв посада', squad: [{ kind: 'ratnik', count: 12 }, { kind: 'luchnik', count: 8 }, { kind: 'strelomet', count: 2 }] },
    ],
    rewardGold: 250,
  },
  {
    id: 5,
    chapterMap: 11,
    title: 'V · Сумерки на Гостомысле',
    subtitle: 'Погост Гостомысл · Сорвать звон вечевого колокола',
    lore: 'Дружина вторглась на священный погост. Не дайте их знамёнам укрепиться на старых камнях.',
    startingGold: 820,
    startingWood: 540,
    heroes: ['boss_leshy', 'boss_kikimora_pepelnaya'],
    recruitableNav: ['navka', 'upyr', 'kostnoy_griden', 'volkolak', 'chernava', 'naviy_taran'],
    waves: [
      { delay: 45, label: 'Ополчение погоста', squad: [{ kind: 'ratnik', count: 9 }, { kind: 'luchnik', count: 7 }] },
      { delay: 58, label: 'Колонна Волхвов', squad: [{ kind: 'ratnik', count: 10 }, { kind: 'volkhv', count: 4 }, { kind: 'strelomet', count: 2 }] },
      { delay: 68, label: 'Походный полк', squad: [{ kind: 'ratnik', count: 14 }, { kind: 'luchnik', count: 8 }, { kind: 'strelomet', count: 2 }] },
    ],
    rewardGold: 290,
  },
  {
    id: 6,
    chapterMap: 14,
    title: 'VI · Подземный Приговор Яви',
    subtitle: 'Подземные Штольни · Вырвать свет из рук воеводы',
    lore: 'Храбрецы Дружины спустились в недра Нави. Разбейте их последний подземный лагерь навигатором тьмы!',
    startingGold: 920,
    startingWood: 600,
    heroes: ['boss_leshy', 'boss_kikimora_pepelnaya'],
    recruitableNav: ['navka', 'upyr', 'kostnoy_griden', 'volkolak', 'chernava', 'naviy_taran'],
    waves: [
      { delay: 45, label: 'Авангард Святослава', squad: [{ kind: 'ratnik', count: 10 }, { kind: 'luchnik', count: 8 }] },
      { delay: 56, label: 'Факельный отряд', squad: [{ kind: 'ratnik', count: 12 }, { kind: 'volkhv', count: 5 }, { kind: 'strelomet', count: 2 }] },
      { delay: 65, label: 'Княжий гвардейский клин', squad: [{ kind: 'ratnik', count: 14 }, { kind: 'luchnik', count: 10 }, { kind: 'strelomet', count: 3 }, { kind: 'voivode', count: 1 }] },
    ],
    rewardGold: 360,
  },
];

export const MIRROR_LESHY_ABILITIES: AbilityState[] = [
  {
    id: 'thunder_clap',
    key: 'Q',
    name: 'Сокрушение Корней',
    description: 'Мощный удар о землю: урон по области и замедление врагов',
    manaCost: 60,
    cooldown: 8,
    remainingCooldown: 0,
  },
  {
    id: 'war_cry',
    key: 'W',
    name: 'Клич Кургана',
    description: 'Вдохновляет орду Нави (+35% урона и +25% скорости)',
    manaCost: 50,
    cooldown: 12,
    remainingCooldown: 0,
  },
  {
    id: 'sunfire',
    key: 'E',
    name: 'Чёрная Благодать',
    description: 'Лечит союзную Навь и обжигает врагов вокруг Лешего',
    manaCost: 55,
    cooldown: 10,
    remainingCooldown: 0,
  },
];

export const MIRROR_KIKIMORA_ABILITIES: AbilityState[] = [
  {
    id: 'frost_nova',
    key: 'Q',
    name: 'Пепельный Смерч',
    description: 'Волна праха по области, ранящая и замедляющая Дружину',
    manaCost: 55,
    cooldown: 7,
    remainingCooldown: 0,
  },
  {
    id: 'summon_wolf',
    key: 'W',
    name: 'Призыв Лесных Тварей',
    description: 'Вызывает двух призрачных волков на сторону Нави',
    manaCost: 70,
    cooldown: 14,
    remainingCooldown: 0,
  },
  {
    id: 'ancestral_mend',
    key: 'E',
    name: 'Туман Болот',
    description: 'Восстанавливает здоровье и ману союзникам Нави рядом',
    manaCost: 55,
    cooldown: 10,
    remainingCooldown: 0,
  },
];

export function getMirrorMission(id?: MirrorMissionId): MirrorMissionDef {
  return MIRROR_MISSIONS.find((m) => m.id === id) ?? MIRROR_MISSIONS[0];
}

export interface EpicCampaignDef {
  id: EpicCampaignId;
  chapterMap: ChapterId;
  title: string;
  relicTitle: string;
  subtitle: string;
  lore: string;
  startingGold: number;
  startingWood: number;
  bossKind: UnitKind;
  rewardGold: number;
}

export const EPIC_CAMPAIGNS: EpicCampaignDef[] = [
  {
    id: 'epic_perun',
    chapterMap: 11,
    title: 'Гроза над Великой Твердыней',
    relicTitle: 'Реликвия Перуна · Молот Небес',
    subtitle: '3-фазный эпос · Броды → Буря и аванпосты → Штурм твердыни',
    lore: 'Навь окружила древнюю твердыню на стыке времён. Проведите дружину сквозь смену дня, ночной бури и решающую осаду.',
    startingGold: 850,
    startingWood: 550,
    bossKind: 'boss_kostyanoy_leshy',
    rewardGold: 320,
  },
  {
    id: 'epic_veles',
    chapterMap: 14,
    title: 'Копи Полоза и Серебряный Путь',
    relicTitle: 'Реликвия Велеса · Ожерелье Тайны',
    subtitle: '3-фазный эпос · Переправы → Ночная мгла → Кровавый алтарь',
    lore: 'В подземных и приграничных разломах копится медь Нави. Удержите переправы, зачистите заставы и разбейте Полоза.',
    startingGold: 900,
    startingWood: 560,
    bossKind: 'boss_poloz',
    rewardGold: 340,
  },
  {
    id: 'epic_svarog',
    chapterMap: 12,
    title: 'Кузня Сварога: Последняя Застава',
    relicTitle: 'Реликвия Сварога · Вечный Огонь',
    subtitle: '3-фазный эпос · Рубежи → Ледяная буря → Вечное Око',
    lore: 'Самая тяжёлая осада Порубежья: три волны бури и живой полк Марены под стенами Светлояра.',
    startingGold: 950,
    startingWood: 620,
    bossKind: 'boss_marena',
    rewardGold: 400,
  },
];

export function getEpicCampaign(id?: EpicCampaignId): EpicCampaignDef {
  return EPIC_CAMPAIGNS.find((e) => e.id === id) ?? EPIC_CAMPAIGNS[0];
}

export interface OathDef {
  id: OathId;
  title: string;
  penalty: string;
  reward: string;
  goldBonusMult: number;
  faithRateBonus: number;
  meleeDamageBonus: number;
  armorPenalty: number;
  speedBonus: number;
  waveDelayMult: number;
  blockRanged: boolean;
  eternalStorm: boolean;
}

export const OATH_DEFS: OathDef[] = [
  {
    id: 'oath_iron',
    title: 'Клятва Железа',
    penalty: 'Запрещены стрелки (лучники и стреломёты)',
    reward: '+35% урона в ближнем бою и +25% казны похода',
    goldBonusMult: 0.25,
    faithRateBonus: 0,
    meleeDamageBonus: 0.35,
    armorPenalty: 0,
    speedBonus: 0,
    waveDelayMult: 1,
    blockRanged: true,
    eternalStorm: false,
  },
  {
    id: 'oath_midnight',
    title: 'Клятва Полуночи',
    penalty: 'Вечная ночь и ледяная буря в бою',
    reward: '+40% казны похода и +30% притока Веры',
    goldBonusMult: 0.4,
    faithRateBonus: 0.3,
    meleeDamageBonus: 0,
    armorPenalty: 0,
    speedBonus: 0,
    waveDelayMult: 1,
    blockRanged: false,
    eternalStorm: true,
  },
  {
    id: 'oath_unshielded',
    title: 'Клятва Без Щитов',
    penalty: '−4 брони всем героям дружины',
    reward: '+25% скорости отряда и +25% притока Веры',
    goldBonusMult: 0.2,
    faithRateBonus: 0.25,
    meleeDamageBonus: 0,
    armorPenalty: 4,
    speedBonus: 0.25,
    waveDelayMult: 1,
    blockRanged: false,
    eternalStorm: false,
  },
  {
    id: 'oath_swift_fray',
    title: 'Клятва Скорой Сечи',
    penalty: 'Волны приходят на 28% быстрее',
    reward: '+45% казны похода и +30% опыта героям',
    goldBonusMult: 0.45,
    faithRateBonus: 0,
    meleeDamageBonus: 0,
    armorPenalty: 0,
    speedBonus: 0,
    waveDelayMult: 0.72,
    blockRanged: false,
    eternalStorm: false,
  },
];

export interface OathAggregate {
  goldBonusMult: number;
  faithRateBonus: number;
  meleeDamageBonus: number;
  armorPenalty: number;
  speedBonus: number;
  waveDelayMult: number;
  xpBonusMult: number;
  blockRanged: boolean;
  eternalStorm: boolean;
}

export function aggregateOathModifiers(oaths: OathId[] = []): OathAggregate {
  const res: OathAggregate = {
    goldBonusMult: 0,
    faithRateBonus: 0,
    meleeDamageBonus: 0,
    armorPenalty: 0,
    speedBonus: 0,
    waveDelayMult: 1,
    xpBonusMult: 0,
    blockRanged: false,
    eternalStorm: false,
  };
  for (const id of oaths) {
    const def = OATH_DEFS.find((o) => o.id === id);
    if (!def) continue;
    res.goldBonusMult += def.goldBonusMult;
    res.faithRateBonus += def.faithRateBonus;
    res.meleeDamageBonus += def.meleeDamageBonus;
    res.armorPenalty += def.armorPenalty;
    res.speedBonus += def.speedBonus;
    res.waveDelayMult *= def.waveDelayMult;
    if (id === 'oath_swift_fray') res.xpBonusMult += 0.3;
    if (def.blockRanged) res.blockRanged = true;
    if (def.eternalStorm) res.eternalStorm = true;
  }
  return res;
}
