// Сказания Нави — единый источник правды кампании и мета-прогрессии.
// Основано на машинной спеке (TS), Библии сценария и таблицах баланса.

export type UnitId =
  | 'navka'
  | 'upyr'
  | 'kostnoy_griden'
  | 'poludennitsa'
  | 'zhevka'
  | 'volkolak'
  | 'mavka'
  | 'chernava'
  | 'kikimora'
  | 'naviy_taran'
  | 'kostyanaya_katapulta'
  | 'koromyslo'
  | 'boss_leshy'
  | 'boss_kostyanoy_leshy'
  | 'boss_marena'
  | 'boss_mokosh'
  | 'boss_kikimora_pepelnaya'
  | 'boss_vodyanoy'
  | 'boss_baba_v_snegu'
  | 'boss_kolesnitsa'
  | 'boss_poloz';

export interface WaveUnit {
  unit: UnitId;
  count: number;
}

export interface Wave {
  index: number;
  spawnDelaySec: number;
  composition: WaveUnit[];
  note?: string;
}

export interface Beat {
  id: string;
  trigger: 'intro' | 'stone_hp_50' | 'boss_hp_65' | 'boss_hp_30' | 'boss_death' | 'zone_enter' | 'timer';
  text: string;
}

export interface Quest {
  id: string;
  title: string;
  target: number;
  reward: string;
}

export interface Chapter {
  id: number;
  act: 1 | 2 | 3 | 4;
  title: string;
  mapSize: number;
  startingGold: number;
  startingTimber: number;
  heroes: string[];
  waves: Wave[];
  beats: Beat[];
  quests: Quest[];
  boss?: { unit: UnitId; hp: number; phases: string[] };
  defeat: string[];
  legacyReward: string;
  minPlaytimeMin: number;
}

export const CHAPTERS: Chapter[] = [
  {
    id: 1,
    act: 1,
    title: 'Лунная Тайга',
    mapSize: 96,
    startingGold: 500,
    startingTimber: 360,
    heroes: ['Svyatoslav'],
    waves: [
      { index: 1, spawnDelaySec: 180, composition: [{ unit: 'navka', count: 8 }] },
      { index: 2, spawnDelaySec: 200, composition: [{ unit: 'navka', count: 8 }, { unit: 'upyr', count: 4 }] },
      { index: 3, spawnDelaySec: 220, composition: [{ unit: 'navka', count: 12 }, { unit: 'kostnoy_griden', count: 2 }] },
      {
        index: 4,
        spawnDelaySec: 240,
        composition: [
          { unit: 'navka', count: 16 },
          { unit: 'upyr', count: 4 },
          { unit: 'boss_leshy', count: 1 },
        ],
        note: 'босс с фазами',
      },
    ],
    beats: [
      { id: 'b1', trigger: 'intro', text: 'Свиток с Совой пасхалкой' },
      { id: 'b2', trigger: 'stone_hp_50', text: 'Раскол Камня Нави, тряска экрана' },
      { id: 'b3', trigger: 'boss_death', text: 'Монолог Лешего, дроп Оберега Лешего (+5 брони)' },
    ],
    quests: [
      { id: 'q1', title: 'Маяки Дозора', target: 2, reward: 'Вера 20' },
      { id: 'q2', title: 'Очистить курганы', target: 2, reward: 'Реликвия' },
      { id: 'q3', title: 'Охота в темнолесье', target: 12, reward: 'Золото 200' },
      { id: 'q4', title: 'Элитные витязи Нави', target: 12, reward: 'Летопись' },
    ],
    boss: { unit: 'boss_leshy', hp: 2400, phases: ['ближний бой', '<50%: призыв 6 навок, скорость ×1.3'] },
    defeat: ['Детинец 0 HP', 'Святослав пал + камень не расколот 60 сек'],
    legacyReward: 'Кузня ур.1',
    minPlaytimeMin: 35,
  },
  {
    id: 2,
    act: 1,
    title: 'Студёный Волхов',
    mapSize: 116,
    startingGold: 500,
    startingTimber: 360,
    heroes: ['Svyatoslav'],
    waves: [
      { index: 1, spawnDelaySec: 180, composition: [{ unit: 'navka', count: 10 }], note: 'северный берег' },
      {
        index: 2,
        spawnDelaySec: 200,
        composition: [{ unit: 'navka', count: 10 }, { unit: 'zhevka', count: 3 }],
        note: 'южный берег',
      },
      {
        index: 3,
        spawnDelaySec: 210,
        composition: [
          { unit: 'navka', count: 8 },
          { unit: 'upyr', count: 8 },
          { unit: 'poludennitsa', count: 4 },
        ],
        note: 'мост',
      },
      { index: 4, spawnDelaySec: 230, composition: [{ unit: 'volkolak', count: 5 }], note: 'лёд трескается за 2 прохода' },
      {
        index: 5,
        spawnDelaySec: 260,
        composition: [{ unit: 'boss_leshy', count: 1 }],
        note: 'страж курганов, 3 фазы, бой уходит на мост',
      },
    ],
    beats: [
      { id: 'b1', trigger: 'zone_enter', text: 'Гонец с юга: «Костёр видел за рекой»' },
      { id: 'b2', trigger: 'timer', text: 'Треск льда на волне 4' },
      { id: 'b3', trigger: 'boss_death', text: 'Скрытый брод открывается навсегда (в Наследие)' },
    ],
    quests: [
      { id: 'q1', title: 'Маяки Дозора', target: 3, reward: 'Вера 30' },
      { id: 'q2', title: 'Очистить курганы', target: 2, reward: 'Реликвия' },
      { id: 'q3', title: 'Охота', target: 20, reward: 'Золото 300' },
      { id: 'q4', title: 'Спасти рыбаков', target: 4, reward: 'Провиант' },
    ],
    boss: { unit: 'boss_leshy', hp: 3200, phases: ['берег', '<50%: призыв', '<30%: лёд ломается'] },
    defeat: ['Детинец 0 HP', 'оба моста удержаны Навью 90 сек'],
    legacyReward: 'Амбар ур.1, Крюк Волхова',
    minPlaytimeMin: 40,
  },
  {
    id: 3,
    act: 1,
    title: 'Голодная Зима',
    mapSize: 112,
    startingGold: 400,
    startingTimber: 300,
    heroes: ['Svyatoslav', 'Lada'],
    waves: [
      { index: 1, spawnDelaySec: 240, composition: [{ unit: 'navka', count: 6 }], note: 'интервал = доставка обоза' },
      { index: 2, spawnDelaySec: 240, composition: [{ unit: 'upyr', count: 8 }], note: 'атака на дальний склад' },
      { index: 3, spawnDelaySec: 240, composition: [{ unit: 'volkolak', count: 6 }], note: 'засада на обратном пути' },
      {
        index: 4,
        spawnDelaySec: 240,
        composition: [{ unit: 'boss_baba_v_snegu', count: 1 }, { unit: 'navka', count: 8 }],
        note: 'метель каждые 90 сек, обзор −40%',
      },
    ],
    beats: [
      { id: 'b1', trigger: 'intro', text: 'Первый голодный град' },
      { id: 'b2', trigger: 'zone_enter', text: 'Диалог Лады о цене Веры' },
      { id: 'b3', trigger: 'boss_death', text: 'Найден Веретейник в снегу, играбелен с гл. 4' },
    ],
    quests: [
      { id: 'q1', title: 'Доставить обозы', target: 3, reward: 'Провиант' },
      { id: 'q2', title: 'Спасти беженцев', target: 12, reward: '+2 Supply на Стоянке' },
      { id: 'q3', title: 'Маяк', target: 1, reward: 'Вера 20' },
      { id: 'q4', title: 'Охота', target: 10, reward: 'Золото 200' },
    ],
    boss: { unit: 'boss_baba_v_snegu', hp: 1800, phases: ['заморозка героев 3 сек', 'вьюга-покров'] },
    defeat: ['Провиант 0 при волне', 'Детинец 0 HP'],
    legacyReward: 'Трапезная ур.1',
    minPlaytimeMin: 35,
  },
  {
    id: 4,
    act: 1,
    title: 'Курган Хмельника',
    mapSize: 116,
    startingGold: 550,
    startingTimber: 360,
    heroes: ['Svyatoslav', 'Lada', 'Vereteynik'],
    waves: [
      { index: 1, spawnDelaySec: 180, composition: [{ unit: 'navka', count: 10 }, { unit: 'chernava', count: 1 }] },
      {
        index: 2,
        spawnDelaySec: 200,
        composition: [
          { unit: 'navka', count: 10 },
          { unit: 'upyr', count: 6 },
          { unit: 'chernava', count: 2 },
        ],
      },
      {
        index: 3,
        spawnDelaySec: 220,
        composition: [{ unit: 'navka', count: 12 }, { unit: 'volkolak', count: 4 }],
        note: 'порча: враги в пятнах +30% урона',
      },
      { index: 4, spawnDelaySec: 240, composition: [{ unit: 'naviy_taran', count: 1 }, { unit: 'kostnoy_griden', count: 6 }] },
      {
        index: 5,
        spawnDelaySec: 260,
        composition: [{ unit: 'boss_leshy', count: 1 }, { unit: 'upyr', count: 8 }],
        note: 'Леший-Многоглавый, 3 фазы',
      },
    ],
    beats: [
      { id: 'b1', trigger: 'intro', text: 'Курган «дышит», ночь навсегда' },
      { id: 'b2', trigger: 'stone_hp_50', text: 'Раскол двух Камней Нави' },
      { id: 'b3', trigger: 'boss_death', text: 'Монолог Веретейника: кто наслал Навь (крючок акта II)' },
    ],
    quests: [
      { id: 'q1', title: 'Маяки', target: 2, reward: 'Вера 30' },
      { id: 'q2', title: 'Курганы', target: 3, reward: 'Реликвии ×3' },
      { id: 'q3', title: 'Выжечь порчу', target: 8, reward: 'Порча-Контра' },
      { id: 'q4', title: 'Охота', target: 25, reward: 'Летопись' },
    ],
    boss: { unit: 'boss_leshy', hp: 4000, phases: ['ближний бой', '65%: призыв 8 упырей', '30%: призыв 2 волколаков + ускорение'] },
    defeat: ['Детинец 0 HP', 'порча накрыла Детинец (8/8 пятен у базы)'],
    legacyReward: 'Капище ур.1',
    minPlaytimeMin: 45,
  },
  {
    id: 5,
    act: 2,
    title: 'Пепелище Нави',
    mapSize: 118,
    startingGold: 600,
    startingTimber: 400,
    heroes: ['Svyatoslav', 'Lada'],
    waves: [
      { index: 1, spawnDelaySec: 180, composition: [{ unit: 'navka', count: 12 }] },
      {
        index: 2,
        spawnDelaySec: 200,
        composition: [
          { unit: 'navka', count: 8 },
          { unit: 'kostnoy_griden', count: 4 },
          { unit: 'chernava', count: 2 },
        ],
      },
      { index: 3, spawnDelaySec: 220, composition: [{ unit: 'upyr', count: 10 }, { unit: 'volkolak', count: 5 }] },
      {
        index: 4,
        spawnDelaySec: 240,
        composition: [
          { unit: 'naviy_taran', count: 1 },
          { unit: 'navka', count: 14 },
          { unit: 'boss_mokosh', count: 1 },
        ],
        note: 'хоругвь +20% Нави в радиусе 10',
      },
    ],
    beats: [
      { id: 'b1', trigger: 'intro', text: 'Пепел дождём' },
      { id: 'b2', trigger: 'zone_enter', text: 'Обожжённая хоругвь (лор)' },
      { id: 'b3', trigger: 'boss_death', text: 'Лада: «Вожак ведёт их на Гостомысл»' },
    ],
    quests: [
      { id: 'q1', title: 'Маяки', target: 2, reward: 'Вера 30' },
      { id: 'q2', title: 'Курганы', target: 2, reward: 'Реликвия' },
      { id: 'q3', title: 'Охота', target: 20, reward: 'Золото 300' },
      { id: 'q4', title: 'Сорвать хоругви', target: 3, reward: 'Артефакт' },
    ],
    boss: { unit: 'boss_mokosh', hp: 2600, phases: ['хоругвь-аура', '<50%: призыв навок'] },
    defeat: ['Детинец 0 HP', 'оба Камня Нави простояли 120 сек'],
    legacyReward: 'Выбор бонуса акта II: стены ИЛИ разведка',
    minPlaytimeMin: 40,
  },
  {
    id: 6,
    act: 2,
    title: 'Городище на Грани',
    mapSize: 124,
    startingGold: 600,
    startingTimber: 500,
    heroes: ['Svyatoslav', 'Lada', 'Malusha'],
    waves: [
      { index: 1, spawnDelaySec: 90, composition: [{ unit: 'navka', count: 10 }], note: '60–90 сек на отстройку между волнами' },
      { index: 2, spawnDelaySec: 90, composition: [{ unit: 'naviy_taran', count: 1 }, { unit: 'kostnoy_griden', count: 8 }] },
      {
        index: 3,
        spawnDelaySec: 90,
        composition: [
          { unit: 'kostyanaya_katapulta', count: 1 },
          { unit: 'navka', count: 10 },
          { unit: 'poludennitsa', count: 6 },
        ],
      },
      { index: 4, spawnDelaySec: 90, composition: [{ unit: 'koromyslo', count: 1 }, { unit: 'upyr', count: 8 }], note: 'кран лезет через стену' },
      {
        index: 5,
        spawnDelaySec: 90,
        composition: [
          { unit: 'boss_vodyanoy', count: 1 },
          { unit: 'navka', count: 12 },
          { unit: 'volkolak', count: 4 },
        ],
        note: 'Выход из реки: тыл НЕ безопасен',
      },
    ],
    beats: [
      { id: 'b1', trigger: 'intro', text: 'Колокол посадника' },
      { id: 'b2', trigger: 'zone_enter', text: 'Падение стены: эскорт беженцев к Детинцу' },
      { id: 'b3', trigger: 'boss_death', text: 'Монолог Малуши о цене камня' },
    ],
    quests: [
      { id: 'q1', title: 'Отстроить стены', target: 3, reward: 'Осадные башни' },
      { id: 'q2', title: 'Маяки', target: 2, reward: 'Вера 30' },
      { id: 'q3', title: 'Охота', target: 20, reward: 'Золото 300' },
      { id: 'q4', title: 'Спасённые жители', target: 10, reward: 'Эхо решений в гл. 12' },
    ],
    boss: { unit: 'boss_vodyanoy', hp: 3000, phases: ['из реки', '<50%: волна-таран'] },
    defeat: ['Посадский двор 0 HP', 'Детинец 0 HP'],
    legacyReward: 'Гридница ур.2',
    minPlaytimeMin: 45,
  },
  {
    id: 7,
    act: 2,
    title: 'Болотная Хоругвь',
    mapSize: 134,
    startingGold: 650,
    startingTimber: 450,
    heroes: ['Svyatoslav', 'Dobrynya', 'Lada'],
    waves: [
      { index: 1, spawnDelaySec: 240, composition: [{ unit: 'navka', count: 8 }, { unit: 'kikimora', count: 2 }], note: 'волны лёгкие, между боссами' },
      { index: 2, spawnDelaySec: 240, composition: [{ unit: 'upyr', count: 8 }] },
      { index: 3, spawnDelaySec: 240, composition: [{ unit: 'mavka', count: 4 }, { unit: 'chernava', count: 2 }] },
      { index: 4, spawnDelaySec: 240, composition: [{ unit: 'volkolak', count: 6 }], note: 'гуси-лебеди перехватывают обозы постоянно' },
    ],
    beats: [
      { id: 'b1', trigger: 'intro', text: 'Туман войны жёсткий, 3 лагеря боссов' },
      { id: 'b2', trigger: 'boss_death', text: 'Порядок убийства боссов меняет арену гл. 11' },
    ],
    quests: [
      { id: 'q1', title: 'Мини-боссы', target: 3, reward: 'Артефакт за каждого' },
      { id: 'q2', title: 'Маяки', target: 3, reward: 'Вера 45' },
      { id: 'q3', title: 'Охота', target: 25, reward: 'Золото 350' },
      { id: 'q4', title: 'Священные камни', target: 4, reward: 'Вера +10/камень' },
    ],
    boss: { unit: 'boss_mokosh', hp: 2800, phases: ['призыв навок каждые 30 сек', 'туманный щит'] },
    defeat: ['Все герои пали', 'обозы потеряны 3/3'],
    legacyReward: '3 артефакта боссов',
    minPlaytimeMin: 50,
  },
  {
    id: 8,
    act: 2,
    title: 'Навий Шлях',
    mapSize: 134,
    startingGold: 650,
    startingTimber: 450,
    heroes: ['Svyatoslav', 'Dobrynya', 'Malusha'],
    waves: [
      { index: 1, spawnDelaySec: 90, composition: [{ unit: 'navka', count: 8 }], note: 'поток охраны колонны каждые 90 сек' },
      { index: 2, spawnDelaySec: 90, composition: [{ unit: 'kostnoy_griden', count: 4 }, { unit: 'poludennitsa', count: 4 }] },
      { index: 3, spawnDelaySec: 90, composition: [{ unit: 'volkolak', count: 5 }, { unit: 'chernava', count: 2 }] },
      { index: 4, spawnDelaySec: 90, composition: [{ unit: 'navka', count: 12 }, { unit: 'upyr', count: 8 }] },
      {
        index: 5,
        spawnDelaySec: 120,
        composition: [{ unit: 'boss_kolesnitsa', count: 1 }],
        note: 'Таймер: полнолуние 12 мин, колонна дошла = поражение',
      },
    ],
    beats: [
      { id: 'b1', trigger: 'intro', text: 'Перехват письма: имя водящего Навь' },
      { id: 'b2', trigger: 'boss_death', text: 'Разбитая колесница: Око Полоза' },
    ],
    quests: [
      { id: 'q1', title: 'Реликвии из обоза', target: 6, reward: 'Предметы' },
      { id: 'q2', title: 'Свой обоз цел', target: 1, reward: 'Наследие' },
      { id: 'q3', title: 'Охота', target: 20, reward: 'Золото 300' },
      { id: 'q4', title: 'Маяк', target: 1, reward: 'Вера 20' },
    ],
    boss: { unit: 'boss_kolesnitsa', hp: 3500, phases: ['едет, давит дружину', 'таранный разгон'] },
    defeat: ['Таймер 12 мин истёк', 'свой обоз 0 HP'],
    legacyReward: 'Сторожевая изба ур.2, разведка Стриха',
    minPlaytimeMin: 30,
  },
  {
    id: 9,
    act: 3,
    title: 'Костяной Леший',
    mapSize: 122,
    startingGold: 700,
    startingTimber: 500,
    heroes: ['Svyatoslav', 'Lada', 'Vereteynik'],
    waves: [
      { index: 1, spawnDelaySec: 180, composition: [{ unit: 'navka', count: 12 }, { unit: 'chernava', count: 2 }] },
      { index: 2, spawnDelaySec: 200, composition: [{ unit: 'upyr', count: 10 }, { unit: 'volkolak', count: 4 }] },
      { index: 3, spawnDelaySec: 220, composition: [{ unit: 'navka', count: 14 }, { unit: 'kostnoy_griden', count: 6 }] },
      {
        index: 4,
        spawnDelaySec: 240,
        composition: [{ unit: 'boss_kostyanoy_leshy', count: 1 }],
        note: 'курган выплёвывает волколака каждые 60 сек, пока не разрушен',
      },
    ],
    beats: [
      { id: 'b1', trigger: 'intro', text: 'Босс охраняет твердыню с самого начала' },
      { id: 'b2', trigger: 'boss_hp_65', text: 'Призыв упырей' },
      { id: 'b3', trigger: 'boss_hp_30', text: 'Корни из топи: immobilize героев 2 сек, корни ломаются' },
    ],
    quests: [
      { id: 'q1', title: 'Маяки', target: 2, reward: 'Вера 30' },
      { id: 'q2', title: 'Курганы', target: 2, reward: 'Реликвии' },
      { id: 'q3', title: 'Охота', target: 25, reward: 'Золото 400' },
      { id: 'q4', title: 'Сломать корни', target: 10, reward: 'Артефакт' },
    ],
    boss: { unit: 'boss_kostyanoy_leshy', hp: 5000, phases: ['бой', '65%: призыв', '30%: корни'] },
    defeat: ['Детинец 0 HP', 'все герои пали'],
    legacyReward: 'Сердце Костей',
    minPlaytimeMin: 45,
  },
  {
    id: 10,
    act: 3,
    title: 'Три Пути',
    mapSize: 96,
    startingGold: 0,
    startingTimber: 0,
    heroes: [],
    waves: [],
    beats: [{ id: 'b1', trigger: 'intro', text: 'Интерлюдия выбора: Родная Земля / Воля / Ведунья' }],
    quests: [{ id: 'q1', title: 'Выбрать путь', target: 1, reward: 'Бонус кампании' }],
    defeat: [],
    legacyReward: 'Путь фиксирует строения гл. 11 и финал гл. 12',
    minPlaytimeMin: 15,
  },
  {
    id: 11,
    act: 3,
    title: 'Погост Гостомысл',
    mapSize: 144,
    startingGold: 800,
    startingTimber: 600,
    heroes: ['Svyatoslav', 'Lada', 'Dobrynya', 'Vereteynik'],
    waves: [
      { index: 1, spawnDelaySec: 150, composition: [{ unit: 'navka', count: 12 }] },
      { index: 2, spawnDelaySec: 150, composition: [{ unit: 'navka', count: 12 }, { unit: 'upyr', count: 8 }] },
      { index: 3, spawnDelaySec: 150, composition: [{ unit: 'kostnoy_griden', count: 8 }, { unit: 'poludennitsa', count: 6 }] },
      { index: 4, spawnDelaySec: 150, composition: [{ unit: 'volkolak', count: 6 }, { unit: 'mavka', count: 4 }] },
      {
        index: 5,
        spawnDelaySec: 150,
        composition: [{ unit: 'boss_mokosh', count: 1 }, { unit: 'navka', count: 16 }],
        note: 'выжившие мини-боссы гл. 7 приходят тут',
      },
      {
        index: 6,
        spawnDelaySec: 150,
        composition: [
          { unit: 'naviy_taran', count: 1 },
          { unit: 'kostyanaya_katapulta', count: 1 },
          { unit: 'upyr', count: 12 },
        ],
      },
      {
        index: 7,
        spawnDelaySec: 150,
        composition: [
          { unit: 'navka', count: 20 },
          { unit: 'volkolak', count: 6 },
          { unit: 'chernava', count: 4 },
        ],
        note: 'две арены, переходы через 2 ворот',
      },
    ],
    beats: [
      { id: 'b1', trigger: 'intro', text: 'Погост просыпается' },
      { id: 'b2', trigger: 'zone_enter', text: 'Вторая арена открыта' },
    ],
    quests: [
      { id: 'q1', title: 'Колокол ополчения', target: 1, reward: '+10 юнитов' },
      { id: 'q2', title: 'Маяки', target: 4, reward: 'Вера 60' },
      { id: 'q3', title: 'Курганы', target: 3, reward: 'Реликвии' },
      { id: 'q4', title: 'Охота', target: 30, reward: 'Летопись' },
    ],
    defeat: ['Обе арены потеряны', 'все герои пали'],
    legacyReward: 'Реликвии погоста ×3',
    minPlaytimeMin: 55,
  },
  {
    id: 12,
    act: 3,
    title: 'Явь и Навь',
    mapSize: 144,
    startingGold: 800,
    startingTimber: 600,
    heroes: ['Svyatoslav', 'Lada', 'Dobrynya', 'Vereteynik', 'Malusha'],
    waves: [
      { index: 1, spawnDelaySec: 120, composition: [{ unit: 'navka', count: 12 }, { unit: 'upyr', count: 8 }] },
      { index: 2, spawnDelaySec: 120, composition: [{ unit: 'volkolak', count: 6 }, { unit: 'kostnoy_griden', count: 8 }] },
      {
        index: 3,
        spawnDelaySec: 120,
        composition: [{ unit: 'navka', count: 16 }, { unit: 'chernava', count: 4 }],
        note: 'Фаза 3: эхо решений — спасённые как союзники или призраки-враги',
      },
      {
        index: 4,
        spawnDelaySec: 60,
        composition: [{ unit: 'navka', count: 10 }],
        note: 'Фаза 4: ритуал 60 сек, волны без остановки, полоска Веры у Камня',
      },
    ],
    beats: [
      { id: 'b1', trigger: 'boss_hp_65', text: 'Мор: Навь-личина, телепорт + призыв 10 упырей' },
      { id: 'b2', trigger: 'boss_hp_30', text: 'Эхо решений по квестам спасения гл. 3/6' },
      { id: 'b3', trigger: 'boss_death', text: 'Три концовки + запись «Сказ о Воеводе», открываются Порубежье и NG+' },
    ],
    quests: [{ id: 'q1', title: 'Держать круг ритуала', target: 1, reward: 'Финал' }],
    boss: {
      unit: 'boss_marena',
      hp: 6500,
      phases: ['Явь-личина', 'Навь-личина: телепорт', 'Эхо решений', 'Ритуал: 60 сек обороны'],
    },
    defeat: ['ритуал сорван', 'все герои пали', 'Детинец 0 HP'],
    legacyReward: 'Открыты Порубежье и NG+',
    minPlaytimeMin: 55,
  },
  {
    id: 13,
    act: 4,
    title: 'Подземные Штольни',
    mapSize: 136,
    startingGold: 850,
    startingTimber: 620,
    heroes: ['Svyatoslav', 'Lada', 'Dobrynya', 'Vereteynik'],
    waves: [
      { index: 1, spawnDelaySec: 160, composition: [{ unit: 'navka', count: 14 }, { unit: 'upyr', count: 8 }] },
      { index: 2, spawnDelaySec: 160, composition: [{ unit: 'kostnoy_griden', count: 8 }, { unit: 'poludennitsa', count: 6 }] },
      { index: 3, spawnDelaySec: 160, composition: [{ unit: 'volkolak', count: 6 }, { unit: 'chernava', count: 3 }] },
      {
        index: 4,
        spawnDelaySec: 180,
        composition: [{ unit: 'boss_vodyanoy', count: 1 }, { unit: 'upyr', count: 12 }],
        note: 'затопленные штольни, подземная тьма',
      },
    ],
    beats: [
      { id: 'b1', trigger: 'intro', text: 'Подземная тьма гасит обзор — держите Маяки' },
      { id: 'b2', trigger: 'boss_death', text: 'Карстовый шлюз открыт — путь в Костяные Штольни' },
    ],
    quests: [
      { id: 'q1', title: 'Подземные маяки', target: 3, reward: 'Вера 45' },
      { id: 'q2', title: 'Очистить курганы', target: 2, reward: 'Реликвии' },
      { id: 'q3', title: 'Охота во мраке', target: 25, reward: 'Золото 400' },
    ],
    boss: { unit: 'boss_vodyanoy', hp: 4200, phases: ['подземный поток', '<50%: призыв упырей'] },
    defeat: ['Детинец 0 HP', 'все герои пали'],
    legacyReward: 'Подземный Светоч',
    minPlaytimeMin: 45,
  },
  {
    id: 14,
    act: 4,
    title: 'Костяные Штольни',
    mapSize: 140,
    startingGold: 900,
    startingTimber: 650,
    heroes: ['Svyatoslav', 'Lada', 'Vereteynik', 'Malusha'],
    waves: [
      { index: 1, spawnDelaySec: 150, composition: [{ unit: 'kostnoy_griden', count: 10 }, { unit: 'navka', count: 12 }] },
      { index: 2, spawnDelaySec: 150, composition: [{ unit: 'upyr', count: 12 }, { unit: 'chernava', count: 4 }] },
      { index: 3, spawnDelaySec: 150, composition: [{ unit: 'naviy_taran', count: 1 }, { unit: 'volkolak', count: 6 }] },
      {
        index: 4,
        spawnDelaySec: 160,
        composition: [{ unit: 'boss_kostyanoy_leshy', count: 1 }, { unit: 'kostnoy_griden', count: 8 }],
        note: 'обвалы свода и пятна скверны',
      },
    ],
    beats: [
      { id: 'b1', trigger: 'intro', text: 'Свод дрожит — выжигайте скверну и ведите обозы с рудой' },
      { id: 'b2', trigger: 'boss_death', text: 'Врата в Чертоги Марены распахнуты' },
    ],
    quests: [
      { id: 'q1', title: 'Выжечь скверну', target: 3, reward: 'Вера 50' },
      { id: 'q2', title: 'Маяки штолен', target: 3, reward: 'Золото 350' },
      { id: 'q3', title: 'Охота', target: 28, reward: 'Реликвия' },
    ],
    boss: { unit: 'boss_kostyanoy_leshy', hp: 5400, phases: ['обвал', '<50%: корни скверны'] },
    defeat: ['Детинец 0 HP', 'все герои пали'],
    legacyReward: 'Клык Полоза',
    minPlaytimeMin: 50,
  },
  {
    id: 15,
    act: 4,
    title: 'Чертоги Марены',
    mapSize: 144,
    startingGold: 950,
    startingTimber: 700,
    heroes: ['Svyatoslav', 'Lada', 'Dobrynya', 'Vereteynik'],
    waves: [
      { index: 1, spawnDelaySec: 140, composition: [{ unit: 'navka', count: 16 }, { unit: 'mavka', count: 4 }] },
      { index: 2, spawnDelaySec: 140, composition: [{ unit: 'volkolak', count: 8 }, { unit: 'chernava', count: 4 }] },
      { index: 3, spawnDelaySec: 140, composition: [{ unit: 'kostyanaya_katapulta', count: 1 }, { unit: 'kostnoy_griden', count: 10 }] },
      {
        index: 4,
        spawnDelaySec: 150,
        composition: [{ unit: 'boss_kikimora_pepelnaya', count: 1 }, { unit: 'boss_mokosh', count: 1 }],
        note: 'ледяные зеркала и хоругвь стражей',
      },
    ],
    beats: [
      { id: 'b1', trigger: 'intro', text: 'Ледяные зеркала искажают свет — зажмите хоругви' },
      { id: 'b2', trigger: 'boss_death', text: 'Путь к Истоку Нави свободен' },
    ],
    quests: [
      { id: 'q1', title: 'Заставы Чертогов', target: 2, reward: 'Вера 60' },
      { id: 'q2', title: 'Маяки', target: 3, reward: 'Золото 450' },
      { id: 'q3', title: 'Охота', target: 30, reward: 'Реликвия' },
    ],
    boss: { unit: 'boss_kikimora_pepelnaya', hp: 4600, phases: ['тень зеркал', '<50%: вьюга чертогов'] },
    defeat: ['Детинец 0 HP', 'все герои пали'],
    legacyReward: 'Осколок Чертогов',
    minPlaytimeMin: 50,
  },
  {
    id: 16,
    act: 4,
    title: 'Исток Нави и Око Полоза',
    mapSize: 144,
    startingGold: 1000,
    startingTimber: 750,
    heroes: ['Svyatoslav', 'Lada', 'Dobrynya', 'Vereteynik', 'Malusha'],
    waves: [
      { index: 1, spawnDelaySec: 130, composition: [{ unit: 'navka', count: 16 }, { unit: 'upyr', count: 10 }] },
      { index: 2, spawnDelaySec: 130, composition: [{ unit: 'kostnoy_griden', count: 10 }, { unit: 'volkolak', count: 8 }] },
      { index: 3, spawnDelaySec: 130, composition: [{ unit: 'naviy_taran', count: 1 }, { unit: 'chernava', count: 5 }, { unit: 'mavka', count: 4 }] },
      {
        index: 4,
        spawnDelaySec: 110,
        composition: [{ unit: 'boss_poloz', count: 1 }, { unit: 'boss_marena', count: 1 }],
        note: 'финал Акта IV: запечатайте 3 священных камня Истока',
      },
    ],
    beats: [
      { id: 'b1', trigger: 'intro', text: 'Око Полоза пробудилось у самого Истока Нави!' },
      { id: 'b2', trigger: 'boss_hp_65', text: 'Полоз-Великий и Мор смыкают кольцо под землёй!' },
      { id: 'b3', trigger: 'boss_death', text: 'Исток Нави запечатан навеки! Хроника Света завершена!' },
    ],
    quests: [
      { id: 'q1', title: 'Запечатать Исток (3 камня)', target: 3, reward: 'Вера 100' },
      { id: 'q2', title: 'Подземные маяки', target: 3, reward: 'Золото 500' },
      { id: 'q3', title: 'Сокрушить Око Полоза', target: 1, reward: 'Венец Истока' },
    ],
    boss: { unit: 'boss_poloz', hp: 7200, phases: ['Око Полоза', 'Тень Мора', 'Запечатывание Истока'] },
    defeat: ['Детинец 0 HP', 'все герои пали'],
    legacyReward: 'Венец Истока',
    minPlaytimeMin: 60,
  },
];

export const META = {
  supplyCap: [26, 34, 42] as const,
  gridnitsa: { supplyBonus: [0, 8, 16, 20] as const },
  kuznya: { damageBonus: [0, 0.1, 0.2, 0.3] as const },
  kapishche: { faithBonus: [1, 1.25, 1.5, 1.75] as const },
  trapeznaya: { refugeeSupply: [0, 2, 4, 6] as const },
  ambar: { timberBonus: [0, 0.15, 0.3, 0.5] as const },
  izba: { visionBonus: [0, 0.2, 0.35, 0.5] as const },
  heroesMaxLevel: 10,
  talentNodes: 12,
  bestiaryEntries: 40,
  chronicleQuests: 48,
  easterEggs: 15,
  endless: { mode: 'Порубежье', waveStep: 5, minibossEvery: 5, dailySeed: true },
  ngPlus: { enemyPower: 1.4, eliteVariants: true },
};

// Таблицы баланса из сказания-нави-таблицы-баланса-и-тюнинг-волн.md
export interface UnitBalanceRow {
  id: UnitId;
  hp: number;
  damage: number;
  armor: number;
  moveSpeed: number;
  attackInterval: number;
  special: string;
  vulnerability: string;
}

export const UNIT_BALANCE_TABLE: Record<UnitId, UnitBalanceRow> = {
  navka: { id: 'navka', hp: 90, damage: 8, armor: 0, moveSpeed: 5.0, attackInterval: 1.0, special: 'нет', vulnerability: 'всё' },
  upyr: { id: 'upyr', hp: 70, damage: 12, armor: 0, moveSpeed: 6.4, attackInterval: 0.8, special: 'прыжок на цель 4 тайла', vulnerability: 'огонь' },
  kostnoy_griden: { id: 'kostnoy_griden', hp: 260, damage: 10, armor: 5, moveSpeed: 4.2, attackInterval: 1.2, special: 'блок 50% стрел', vulnerability: 'серебро' },
  poludennitsa: { id: 'poludennitsa', hp: 80, damage: 14, armor: 0, moveSpeed: 5.0, attackInterval: 1.5, special: 'дальность 8', vulnerability: 'ближний бой' },
  zhevka: { id: 'zhevka', hp: 180, damage: 16, armor: 3, moveSpeed: 4.6, attackInterval: 1.0, special: 'контратака копьём', vulnerability: 'фланг' },
  volkolak: { id: 'volkolak', hp: 320, damage: 22, armor: 2, moveSpeed: 6.8, attackInterval: 0.9, special: 'рывок 6 тайлов, КД 12', vulnerability: 'вера-аура' },
  mavka: { id: 'mavka', hp: 140, damage: 8, armor: 1, moveSpeed: 5.2, attackInterval: 1.0, special: 'аура −15% урона врагам вокруг', vulnerability: 'огонь' },
  chernava: { id: 'chernava', hp: 120, damage: 6, armor: 1, moveSpeed: 5.0, attackInterval: 1.0, special: 'лечит Навь 12/сек', vulnerability: 'убийство первой' },
  kikimora: { id: 'kikimora', hp: 110, damage: 18, armor: 0, moveSpeed: 5.6, attackInterval: 1.2, special: 'невидимость в лесу', vulnerability: 'маяк-свет' },
  naviy_taran: { id: 'naviy_taran', hp: 900, damage: 60, armor: 6, moveSpeed: 2.4, attackInterval: 4.0, special: 'бьёт только строения', vulnerability: 'огонь, засада' },
  kostyanaya_katapulta: { id: 'kostyanaya_katapulta', hp: 500, damage: 90, armor: 3, moveSpeed: 2.0, attackInterval: 6.0, special: 'навесной залп, мин. дист. 5', vulnerability: 'конница' },
  koromyslo: { id: 'koromyslo', hp: 700, damage: 40, armor: 4, moveSpeed: 1.8, attackInterval: 5.0, special: 'перекидывает юнитов через стену', vulnerability: 'ближний бой' },
  boss_leshy: { id: 'boss_leshy', hp: 2400, damage: 30, armor: 4, moveSpeed: 5.6, attackInterval: 1.4, special: 'фазовый призыв и ускорение', vulnerability: 'фокус-огонь, вера-аура' },
  boss_baba_v_snegu: { id: 'boss_baba_v_snegu', hp: 1800, damage: 24, armor: 3, moveSpeed: 5.0, attackInterval: 1.5, special: 'заморозка героев 3 сек', vulnerability: 'рассредоточение' },
  boss_mokosh: { id: 'boss_mokosh', hp: 2600, damage: 28, armor: 4, moveSpeed: 5.2, attackInterval: 1.4, special: 'хоругвь +20% и призыв', vulnerability: 'убить хоругвь первой' },
  boss_vodyanoy: { id: 'boss_vodyanoy', hp: 3000, damage: 34, armor: 4, moveSpeed: 6.0, attackInterval: 1.2, special: 'выход из реки, волна-таран', vulnerability: 'нефть у берега' },
  boss_kikimora_pepelnaya: { id: 'boss_kikimora_pepelnaya', hp: 2200, damage: 30, armor: 2, moveSpeed: 6.2, attackInterval: 1.15, special: 'невидимость, атаки из тумана', vulnerability: 'маяки = свет' },
  boss_poloz: { id: 'boss_poloz', hp: 2600, damage: 28, armor: 5, moveSpeed: 5.8, attackInterval: 1.35, special: 'медный страж реки', vulnerability: 'голова' },
  boss_kolesnitsa: { id: 'boss_kolesnitsa', hp: 3500, damage: 50, armor: 7, moveSpeed: 3.0, attackInterval: 1.8, special: 'едет и давит отряды', vulnerability: 'ров, частокол' },
  boss_kostyanoy_leshy: { id: 'boss_kostyanoy_leshy', hp: 5000, damage: 48, armor: 7, moveSpeed: 5.4, attackInterval: 1.35, special: 'корни и призыв волколаков', vulnerability: 'ломать корни' },
  boss_marena: { id: 'boss_marena', hp: 6500, damage: 55, armor: 8, moveSpeed: 5.8, attackInterval: 1.3, special: '4 фазы + ритуал Веры 60 сек', vulnerability: 'ритуал Веры 60 сек' },
};

export interface ChapterScaleRow {
  hpMult: number;
  dmgMult: number;
  waveCorridorMin: number;
  waveCorridorMax: number;
  incomeBonus: number; // relative modifier (e.g. -0.20, +0.15)
  supplyCap: number;
  goldGoalPerMin: number;
}

export const CHAPTER_SCALING: Record<number, ChapterScaleRow> = {
  1: { hpMult: 1.0, dmgMult: 1.0, waveCorridorMin: 100, waveCorridorMax: 170, incomeBonus: 0, supplyCap: 26, goldGoalPerMin: 90 },
  2: { hpMult: 1.1, dmgMult: 1.05, waveCorridorMin: 150, waveCorridorMax: 260, incomeBonus: 0, supplyCap: 26, goldGoalPerMin: 100 },
  3: { hpMult: 1.15, dmgMult: 1.1, waveCorridorMin: 120, waveCorridorMax: 220, incomeBonus: -0.2, supplyCap: 24, goldGoalPerMin: 70 },
  4: { hpMult: 1.3, dmgMult: 1.2, waveCorridorMin: 200, waveCorridorMax: 380, incomeBonus: 0.15, supplyCap: 30, goldGoalPerMin: 110 },
  5: { hpMult: 1.45, dmgMult: 1.3, waveCorridorMin: 260, waveCorridorMax: 440, incomeBonus: 0.15, supplyCap: 30, goldGoalPerMin: 120 },
  6: { hpMult: 1.6, dmgMult: 1.4, waveCorridorMin: 320, waveCorridorMax: 520, incomeBonus: 0.2, supplyCap: 34, goldGoalPerMin: 130 },
  7: { hpMult: 1.7, dmgMult: 1.45, waveCorridorMin: 300, waveCorridorMax: 480, incomeBonus: 0.2, supplyCap: 34, goldGoalPerMin: 130 },
  8: { hpMult: 1.8, dmgMult: 1.5, waveCorridorMin: 340, waveCorridorMax: 560, incomeBonus: 0.2, supplyCap: 34, goldGoalPerMin: 140 },
  9: { hpMult: 2.0, dmgMult: 1.6, waveCorridorMin: 400, waveCorridorMax: 640, incomeBonus: 0.25, supplyCap: 38, goldGoalPerMin: 150 },
  10: { hpMult: 1.0, dmgMult: 1.0, waveCorridorMin: 0, waveCorridorMax: 0, incomeBonus: 0, supplyCap: 38, goldGoalPerMin: 0 },
  11: { hpMult: 2.2, dmgMult: 1.7, waveCorridorMin: 520, waveCorridorMax: 900, incomeBonus: 0.3, supplyCap: 42, goldGoalPerMin: 170 },
  12: { hpMult: 2.4, dmgMult: 1.8, waveCorridorMin: 600, waveCorridorMax: 1000, incomeBonus: 0.3, supplyCap: 42, goldGoalPerMin: 180 },
  13: { hpMult: 2.55, dmgMult: 1.88, waveCorridorMin: 640, waveCorridorMax: 1080, incomeBonus: 0.35, supplyCap: 44, goldGoalPerMin: 190 },
  14: { hpMult: 2.7, dmgMult: 1.96, waveCorridorMin: 700, waveCorridorMax: 1160, incomeBonus: 0.35, supplyCap: 44, goldGoalPerMin: 200 },
  15: { hpMult: 2.85, dmgMult: 2.04, waveCorridorMin: 760, waveCorridorMax: 1240, incomeBonus: 0.4, supplyCap: 46, goldGoalPerMin: 210 },
  16: { hpMult: 3.05, dmgMult: 2.15, waveCorridorMin: 840, waveCorridorMax: 1360, incomeBonus: 0.45, supplyCap: 48, goldGoalPerMin: 220 },
};

// Формула силы волны: Σ(HP×0.4 + DPS×10)
export function computeRawWavePower(composition: WaveUnit[], chapterId: number): number {
  const scale = CHAPTER_SCALING[chapterId] ?? CHAPTER_SCALING[1];
  let total = 0;
  for (const entry of composition) {
    const row = UNIT_BALANCE_TABLE[entry.unit];
    if (!row) continue;
    const hp = row.hp * scale.hpMult;
    const dps = (row.damage * scale.dmgMult) / Math.max(0.25, row.attackInterval);
    total += entry.count * (hp * 0.4 + dps * 10);
  }
  return Math.round(total);
}

// Нормированная сила волны (у.е. таблицы баланса = raw / 10)
export function computeWavePowerUnits(composition: WaveUnit[], chapterId: number): number {
  return Math.round(computeRawWavePower(composition, chapterId) / 10);
}

export interface ChapterScopeAudit {
  chapterId: number;
  ok: boolean;
  reasons: string[];
  bossDpsRequired: number;
  expectedDruzhinaDps: number;
}

export function validateChapterScope(ch: Chapter): ChapterScopeAudit {
  const reasons: string[] = [];
  if (ch.mapSize < 96) {
    reasons.push(`mapSize ${ch.mapSize} < 96`);
  }
  if (ch.id !== 10) {
    if (ch.waves.length < 4) {
      reasons.push(`waves ${ch.waves.length} < 4`);
    }
    if (ch.quests.length < 1) {
      reasons.push(`quests missing`);
    }
    if (ch.beats.length < 2) {
      reasons.push(`beats ${ch.beats.length} < 2`);
    }
    if (ch.defeat.length < 2) {
      reasons.push(`defeat conditions ${ch.defeat.length} < 2`);
    }
    if (!ch.legacyReward.trim()) {
      reasons.push('legacyReward missing');
    }
  }
  const bossHp = ch.boss?.hp ?? 0;
  const bossDpsRequired = bossHp > 0 ? Math.round((bossHp / 240) * 10) / 10 : 0;
  // Expected druzhina DPS by chapter (2 leveled heroes >=30% + trained druzhina)
  const expectedHeroLvl = Math.min(10, Math.max(1, ch.id));
  const twoHeroesDps = Math.max(1, ch.heroes.length) >= 2 ? 2 * (20 + 6 * expectedHeroLvl) : 20 + 6 * expectedHeroLvl;
  const expectedDruzhinaDps = Math.round(twoHeroesDps / 0.3);
  if (bossDpsRequired > expectedDruzhinaDps) {
    reasons.push(`DPS check failed: req ${bossDpsRequired} > expected ${expectedDruzhinaDps}`);
  }
  return {
    chapterId: ch.id,
    ok: reasons.length === 0,
    reasons,
    bossDpsRequired,
    expectedDruzhinaDps,
  };
}

// 10 именных рекрутов Дружины для Стоянки
export type DruzhinaTier = 'opolchenets' | 'vityaz' | 'boyarin';

export interface DruzhinaRecruitDef {
  id: string;
  name: string;
  archetype: 'ratnik' | 'luchnik' | 'volkhv' | 'strelomet';
  lore: string;
}

export const DRUZHINA_RECRUITS_10: DruzhinaRecruitDef[] = [
  { id: 'rec_radomir', name: 'Радомир из Любеча', archetype: 'ratnik', lore: 'Держал ворота на Волхове три зимы без смены.' },
  { id: 'rec_slava', name: 'Ярослава Стрелец', archetype: 'luchnik', lore: 'Бьёт белку в глаз сквозь сосновую метель.' },
  { id: 'rec_borya', name: 'Борислав Молот', archetype: 'ratnik', lore: 'Гнул подковы, пока кузня ещё не остыла.' },
  { id: 'rec_zhdana', name: 'Ждана Травница', archetype: 'volkhv', lore: 'Хранит живой огонь в глиняном горшке.' },
  { id: 'rec_velimir', name: 'Велимир Копьеносец', archetype: 'ratnik', lore: 'Не отступает, пока щит цел хотя бы наполовину.' },
  { id: 'rec_lubava', name: 'Любава Зоренька', archetype: 'luchnik', lore: 'Первая замечает упырей в болотной мгле.' },
  { id: 'rec_dobrogost', name: 'Доброгост Плотник', archetype: 'strelomet', lore: 'Ставит самострелы быстрее, чем горит береста.' },
  { id: 'rec_tihon', name: 'Тихон Молчун', archetype: 'volkhv', lore: 'Читает заговоры шёпотом — так слышит Велес.' },
  { id: 'rec_milan', name: 'Милан Рыжий', archetype: 'ratnik', lore: 'Пошёл за воеводой ради медовой браги и чести.' },
  { id: 'rec_vesna', name: 'Весна Ветряная', archetype: 'luchnik', lore: 'Стреляет так часто, что тетива поёт.' },
];

// 30 предметов снаряжения (4 слота на героя: weapon | armor | talisman | relic)
export type GearSlot = 'weapon' | 'armor' | 'talisman' | 'relic';
export type GearRarity = 'common' | 'rare' | 'relic';

export interface GearItemDef {
  id: string;
  name: string;
  slot: GearSlot;
  rarity: GearRarity;
  costGold: number;
  attackBonus: number;
  armorBonus: number;
  hpBonus: number;
  faithRateBonus: number;
  source: string;
}

export const GEAR_CATALOG_30: GearItemDef[] = [
  // 1-12: Боссы и курганы (реликвии и редкие)
  { id: 'gear_leshy_ward', name: 'Оберег Лешего', slot: 'armor', rarity: 'relic', costGold: 260, attackBonus: 0, armorBonus: 5, hpBonus: 80, faithRateBonus: 0, source: 'Глава 1 · Леший' },
  { id: 'gear_volkhov_hook', name: 'Крюк Волхова', slot: 'weapon', rarity: 'relic', costGold: 280, attackBonus: 10, armorBonus: 1, hpBonus: 40, faithRateBonus: 0, source: 'Глава 2 · Страж Волхова' },
  { id: 'gear_frost_shawl', name: 'Шаль Стужи', slot: 'talisman', rarity: 'rare', costGold: 220, attackBonus: 4, armorBonus: 3, hpBonus: 70, faithRateBonus: 0.1, source: 'Глава 3 · Баба в Снегу' },
  { id: 'gear_taint_ward', name: 'Порча-Контра', slot: 'relic', rarity: 'relic', costGold: 320, attackBonus: 8, armorBonus: 2, hpBonus: 60, faithRateBonus: 0.2, source: 'Глава 4 · Курган Хмельника' },
  { id: 'gear_mokosh_spindle', name: 'Веретено Мокоши', slot: 'talisman', rarity: 'relic', costGold: 340, attackBonus: 6, armorBonus: 2, hpBonus: 90, faithRateBonus: 0.25, source: 'Глава 5 · Мокошь' },
  { id: 'gear_posad_shield', name: 'Щит Посадника', slot: 'armor', rarity: 'rare', costGold: 290, attackBonus: 0, armorBonus: 6, hpBonus: 120, faithRateBonus: 0, source: 'Глава 6 · Городище' },
  { id: 'gear_ash_veil', name: 'Покров Пепельной', slot: 'talisman', rarity: 'relic', costGold: 350, attackBonus: 12, armorBonus: 1, hpBonus: 50, faithRateBonus: 0.15, source: 'Глава 7 · Кикимора' },
  { id: 'gear_vodyanoy_pearl', name: 'Жемчуг Омута', slot: 'relic', rarity: 'relic', costGold: 350, attackBonus: 7, armorBonus: 4, hpBonus: 110, faithRateBonus: 0.15, source: 'Глава 7 · Водяной' },
  { id: 'gear_mokosh_banner_shard', name: 'Лоскут Хоругви', slot: 'weapon', rarity: 'relic', costGold: 360, attackBonus: 14, armorBonus: 2, hpBonus: 60, faithRateBonus: 0.1, source: 'Глава 7 · Хоругвь' },
  { id: 'gear_poloz_eye', name: 'Око Полоза', slot: 'relic', rarity: 'relic', costGold: 420, attackBonus: 15, armorBonus: 3, hpBonus: 100, faithRateBonus: 0.2, source: 'Глава 8 · Колесница' },
  { id: 'gear_bone_heart', name: 'Сердце Костей', slot: 'relic', rarity: 'relic', costGold: 480, attackBonus: 12, armorBonus: 6, hpBonus: 180, faithRateBonus: 0.25, source: 'Глава 9 · Костяной Леший' },
  { id: 'gear_gostomysl_crown', name: 'Венец Гостомысла', slot: 'armor', rarity: 'relic', costGold: 520, attackBonus: 8, armorBonus: 8, hpBonus: 200, faithRateBonus: 0.3, source: 'Глава 11 · Погост' },
  // 13-30: Лавка Велеса и Кузня (обычные и редкие)
  { id: 'gear_iron_axe', name: 'Кованый Топор', slot: 'weapon', rarity: 'common', costGold: 110, attackBonus: 5, armorBonus: 0, hpBonus: 0, faithRateBonus: 0, source: 'Кузня / Лавка Велеса' },
  { id: 'gear_silver_spear', name: 'Серебряный Наконечник', slot: 'weapon', rarity: 'rare', costGold: 210, attackBonus: 9, armorBonus: 0, hpBonus: 20, faithRateBonus: 0, source: 'Лавка Велеса' },
  { id: 'gear_perun_hammer', name: 'Палица Перуна', slot: 'weapon', rarity: 'rare', costGold: 260, attackBonus: 12, armorBonus: 1, hpBonus: 30, faithRateBonus: 0.05, source: 'Кузня ур.2' },
  { id: 'gear_birch_bow', name: 'Тугий Лук', slot: 'weapon', rarity: 'common', costGold: 120, attackBonus: 6, armorBonus: 0, hpBonus: 0, faithRateBonus: 0, source: 'Кузня ур.1' },
  { id: 'gear_bog_staff', name: 'Посох Волхва', slot: 'weapon', rarity: 'common', costGold: 130, attackBonus: 4, armorBonus: 0, hpBonus: 25, faithRateBonus: 0.15, source: 'Капище ур.1' },
  { id: 'gear_varangian_blade', name: 'Варяжский Меч', slot: 'weapon', rarity: 'rare', costGold: 270, attackBonus: 13, armorBonus: 2, hpBonus: 40, faithRateBonus: 0, source: 'Лавка Велеса' },
  { id: 'gear_leather_hauberk', name: 'Дублёный Кожух', slot: 'armor', rarity: 'common', costGold: 100, attackBonus: 0, armorBonus: 2, hpBonus: 45, faithRateBonus: 0, source: 'Кузня ур.1' },
  { id: 'gear_chain_mail', name: 'Кольчуга Ратника', slot: 'armor', rarity: 'rare', costGold: 220, attackBonus: 0, armorBonus: 4, hpBonus: 90, faithRateBonus: 0, source: 'Кузня ур.2' },
  { id: 'gear_scale_armor', name: 'Чешуйчатый Броник', slot: 'armor', rarity: 'rare', costGold: 280, attackBonus: 2, armorBonus: 5, hpBonus: 110, faithRateBonus: 0, source: 'Кузня ур.3' },
  { id: 'gear_bear_pelt', name: 'Шкура Топтыгина', slot: 'armor', rarity: 'common', costGold: 140, attackBonus: 2, armorBonus: 2, hpBonus: 70, faithRateBonus: 0, source: 'Лавка Велеса' },
  { id: 'gear_oak_buckler', name: 'Дубовый Щит', slot: 'armor', rarity: 'common', costGold: 115, attackBonus: 0, armorBonus: 3, hpBonus: 30, faithRateBonus: 0, source: 'Кузня ур.1' },
  { id: 'gear_stribog_feather', name: 'Перо Стрибога', slot: 'talisman', rarity: 'rare', costGold: 200, attackBonus: 4, armorBonus: 1, hpBonus: 30, faithRateBonus: 0.2, source: 'Лавка Велеса' },
  { id: 'gear_yarilo_sun', name: 'Солнце Ярилы', slot: 'talisman', rarity: 'rare', costGold: 230, attackBonus: 5, armorBonus: 2, hpBonus: 50, faithRateBonus: 0.2, source: 'Капище ур.2' },
  { id: 'gear_amber_lunula', name: 'Янтарная Лунница', slot: 'talisman', rarity: 'common', costGold: 120, attackBonus: 2, armorBonus: 1, hpBonus: 35, faithRateBonus: 0.1, source: 'Лавка Велеса' },
  { id: 'gear_owl_signet', name: 'Перстень Совы', slot: 'talisman', rarity: 'common', costGold: 135, attackBonus: 3, armorBonus: 1, hpBonus: 20, faithRateBonus: 0.12, source: 'Сторожевая изба' },
  { id: 'gear_veles_coin', name: 'Гривна Велеса', slot: 'talisman', rarity: 'common', costGold: 150, attackBonus: 2, armorBonus: 0, hpBonus: 40, faithRateBonus: 0.15, source: 'Лавка Велеса' },
  { id: 'gear_living_flask', name: 'Склянка Живой Воды', slot: 'relic', rarity: 'rare', costGold: 190, attackBonus: 0, armorBonus: 2, hpBonus: 80, faithRateBonus: 0.1, source: 'Капище ур.1' },
  { id: 'gear_rod_lamp', name: 'Лампада Рода', slot: 'relic', rarity: 'relic', costGold: 300, attackBonus: 4, armorBonus: 3, hpBonus: 70, faithRateBonus: 0.3, source: 'Капище ур.3' },
  // 31-34: Реликвии Акта IV · Подземная Навь
  { id: 'gear_cavern_lantern', name: 'Подземный Светоч', slot: 'talisman', rarity: 'relic', costGold: 380, attackBonus: 8, armorBonus: 3, hpBonus: 110, faithRateBonus: 0.25, source: 'Глава 13 · Штольни' },
  { id: 'gear_poloz_fang', name: 'Клык Полоза', slot: 'weapon', rarity: 'relic', costGold: 460, attackBonus: 18, armorBonus: 2, hpBonus: 90, faithRateBonus: 0.15, source: 'Глава 14 · Костяные Штольни' },
  { id: 'gear_marena_shard', name: 'Осколок Чертогов', slot: 'armor', rarity: 'relic', costGold: 500, attackBonus: 6, armorBonus: 9, hpBonus: 220, faithRateBonus: 0.2, source: 'Глава 15 · Чертоги Марены' },
  { id: 'gear_source_crown', name: 'Венец Истока', slot: 'relic', rarity: 'relic', costGold: 620, attackBonus: 16, armorBonus: 7, hpBonus: 240, faithRateBonus: 0.45, source: 'Глава 16 · Исток Нави' },
];

// Бестиарий — ровно 40 записей из спеки + 1 финальный «Сказ о Воеводе»
export type BestiaryCategory = 'infantry' | 'elite' | 'siege' | 'miniboss' | 'boss' | 'allies';

export interface BestiaryEntry40 {
  index: number;
  id: string;
  unitKind?: string;
  category: BestiaryCategory;
  name: string;
  role: string;
  hp: number | string;
  damage: number | string;
  armor: number | string;
  vulnerability: string;
  lore: string;
  unlockHint: string;
}

export const BESTIARY_40: BestiaryEntry40[] = [
  // I. Пехота Нави (1-8)
  { index: 1, id: 'b01', unitKind: 'navka', category: 'infantry', name: 'Навка', role: 'пехота', hp: 90, damage: 8, armor: 0, vulnerability: 'всё', lore: 'Первая, кто выходит из кургана. Не потому что храбрая, а потому что её гонят.', unlockHint: 'Первое убийство' },
  { index: 2, id: 'b02', unitKind: 'upyr', category: 'infantry', name: 'Упырь', role: 'штурм', hp: 70, damage: 12, armor: 0, vulnerability: 'огонь', lore: 'Умер от голода, голод не умер. Прыгает дальше, чем кажется.', unlockHint: 'Первое убийство' },
  { index: 3, id: 'b03', unitKind: 'kostnoy_griden', category: 'infantry', name: 'Костяной Гридень', role: 'щит', hp: 260, damage: 10, armor: 5, vulnerability: 'серебро', lore: 'Щит из бедра родного брата. Не спрашивайте, чьего.', unlockHint: 'Первое убийство' },
  { index: 4, id: 'b04', unitKind: 'poludennitsa', category: 'infantry', name: 'Полуденница', role: 'стрелок', hp: 80, damage: 14, armor: 0, vulnerability: 'ближний бой', lore: 'Стреляет, пока солнце высоко. После полудня злится.', unlockHint: 'Первое убийство' },
  { index: 5, id: 'b05', unitKind: 'zhevka', category: 'infantry', name: 'Ржевка', role: 'копьё', hp: 180, damage: 16, armor: 3, vulnerability: 'фланг', lore: 'Держит строй с материнским упрямством.', unlockHint: 'Первое убийство' },
  { index: 6, id: 'b06', unitKind: 'likho', category: 'infantry', name: 'Торопыга', role: 'разведчик', hp: 60, damage: 6, armor: 0, vulnerability: 'ловушки', lore: 'Бегает между волнами, приносит весточки пастуху.', unlockHint: 'Квест разведки' },
  { index: 7, id: 'b07', unitKind: 'morovik', category: 'infantry', name: 'Морок-оборванец', role: 'дебафф', hp: 100, damage: 4, armor: 0, vulnerability: 'вера', lore: 'Глядит так, что дружина забывает, за кого стоит.', unlockHint: 'Первое убийство' },
  { index: 8, id: 'b08', unitKind: 'refugee', category: 'infantry', name: 'Заложник-молчун', role: 'пехота', hp: 130, damage: 9, armor: 1, vulnerability: 'спасение', lore: 'Крестьянин, которого взяли. Освободишь — он уходит. Или остаётся (гл. 3).', unlockHint: 'Спасение в гл. 3' },
  // II. Элита (9-16)
  { index: 9, id: 'b09', unitKind: 'volkolak', category: 'elite', name: 'Волколак', role: 'рывок', hp: 320, damage: 22, armor: 2, vulnerability: 'вера-аура', lore: 'Оборотень с волчьим терпением и волчьим же чувством юмора.', unlockHint: 'Квест / Глава 2' },
  { index: 10, id: 'b10', unitKind: 'mavka', category: 'elite', name: 'Мавка-Плакальщица', role: 'аура', hp: 140, damage: 8, armor: 1, vulnerability: 'огонь', lore: 'Её плач гасит ярость. Огонь возвращает слово в речь.', unlockHint: 'Глава 7' },
  { index: 11, id: 'b11', unitKind: 'chernava', category: 'elite', name: 'Чернава', role: 'жрица', hp: 120, damage: 6, armor: 1, vulnerability: 'убить первой', lore: 'Шьёт Навь обратно в тела. Нить видно только на рассвете.', unlockHint: 'Глава 4' },
  { index: 12, id: 'b12', unitKind: 'kikimora', category: 'elite', name: 'Кикимора', role: 'скрытность', hp: 110, damage: 18, armor: 0, vulnerability: 'маяк-свет', lore: 'Живёт в лесу, но счета выставляет детинцам.', unlockHint: 'Глава 7' },
  { index: 13, id: 'b13', unitKind: 'vodyanoy', category: 'elite', name: 'Болотник', role: 'танк', hp: 400, damage: 18, armor: 4, vulnerability: 'огонь', lore: 'Топь в человеческий рост. Ходячая, к сожалению.', unlockHint: 'Очистка топи' },
  { index: 14, id: 'b14', unitKind: 'goose_interceptor', category: 'elite', name: 'Гуси-Лебеди', role: 'летающие', hp: 70, damage: 10, armor: 0, vulnerability: 'сети', lore: 'Не певчие птицы. Курьерская служба Нави.', unlockHint: 'Глава 7' },
  { index: 15, id: 'b15', unitKind: 'striga', category: 'elite', name: 'Птица Стрих', role: 'разведка', hp: 50, damage: 4, armor: 0, vulnerability: 'ловушки', lore: 'Если Стрих сел на твою крышу — жди гостей.', unlockHint: 'Награда гл. 8' },
  { index: 16, id: 'b16', unitKind: 'boss_poloz', category: 'elite', name: 'Полоз-Великий', role: 'змей', hp: 600, damage: 30, armor: 5, vulnerability: 'голова', lore: 'Господин медных рек. Приходит, когда вода помнит обещания.', unlockHint: 'Глава 7 (альт.)' },
  // III. Осада (17-21)
  { index: 17, id: 'b17', unitKind: 'naviy_taran', category: 'siege', name: 'Навий Таран', role: 'осада', hp: 900, damage: 60, armor: 6, vulnerability: 'огонь', lore: 'Бревно из дерева повешенных. Бьёт только стены — людей бить не уважает.', unlockHint: 'Глава 4' },
  { index: 18, id: 'b18', unitKind: 'kostyanaya_katapulta', category: 'siege', name: 'Костяная Катапульта', role: 'осада', hp: 500, damage: 90, armor: 3, vulnerability: 'конница', lore: 'Кидает то, что не съели упыри. Точность — случайная удача.', unlockHint: 'Глава 6' },
  { index: 19, id: 'b19', unitKind: 'koromyslo', category: 'siege', name: 'Коромысло', role: 'осадный кран', hp: 700, damage: 40, armor: 4, vulnerability: 'ближний бой', lore: 'Перекидывает воинов через стену. Вежливо, но настойчиво.', unlockHint: 'Глава 6' },
  { index: 20, id: 'b20', unitKind: 'boss_kolesnitsa', category: 'siege', name: 'Костяная Колесница', role: 'босс-маш', hp: 3500, damage: 50, armor: 7, vulnerability: 'путь', lore: 'Едет с севера на юг со времён, когда дорога была короче.', unlockHint: 'Глава 8' },
  { index: 21, id: 'b21', category: 'siege', name: 'Навий Костёр', role: 'устройство', hp: 300, damage: 0, armor: 2, vulnerability: 'засыпать', lore: 'Горит без дров. Топливо — чужие обещания.', unlockHint: 'Глава 4 · Порча' },
  // IV. Мини-боссы (22-27)
  { index: 22, id: 'b22', unitKind: 'boss_mokosh', category: 'miniboss', name: 'Хоругвь Мокоши', role: 'мини-босс', hp: 2800, damage: 26, armor: 4, vulnerability: 'сорвать знамя', lore: 'Носит знамя, которое нельзя сжечь. Знамя можно только сорвать — руками.', unlockHint: 'Глава 7' },
  { index: 23, id: 'b23', unitKind: 'boss_kikimora_pepelnaya', category: 'miniboss', name: 'Кикимора Пепельная', role: 'мини-босс', hp: 2200, damage: 30, armor: 2, vulnerability: 'свет', lore: 'Осталась от деревни, которой больше нет. Мстит всем, у кого деревня есть.', unlockHint: 'Глава 7' },
  { index: 24, id: 'b24', unitKind: 'boss_vodyanoy', category: 'miniboss', name: 'Водяной-полуночник', role: 'мини-босс', hp: 3000, damage: 34, armor: 4, vulnerability: 'нефть', lore: 'Днём спит в омуте, ночью ведёт перепись утопленников. Должников не прощает.', unlockHint: 'Глава 6 / 7' },
  { index: 25, id: 'b25', unitKind: 'boss_baba_v_snegu', category: 'miniboss', name: 'Баба в Снегу', role: 'мини-босс', hp: 1800, damage: 24, armor: 3, vulnerability: 'рассредоточение', lore: 'Приходит за зерном и за детьми. Порядок не меняет.', unlockHint: 'Глава 3' },
  { index: 26, id: 'b26', category: 'miniboss', name: 'Гуртопан', role: 'мини-босс', hp: 2400, damage: 32, armor: 5, vulnerability: 'стадо', lore: 'Гонит Навь, как скот. Скот, который кусается.', unlockHint: 'Порубежье / Гл. 8' },
  { index: 27, id: 'b27', unitKind: 'boss_poloz', category: 'miniboss', name: 'Полоз-Великий (страж)', role: 'мини-босс', hp: 2600, damage: 28, armor: 5, vulnerability: 'голова', lore: 'Оберег медных рек и самый старый должник Велеса.', unlockHint: 'Глава 7 (если Водяной пал в гл. 6)' },
  // V. Боссы (28-31)
  { index: 28, id: 'b28', unitKind: 'boss_leshy', category: 'boss', name: 'Леший', role: 'босс акта I', hp: 2400, damage: 30, armor: 4, vulnerability: 'огонь, вера-аура', lore: 'Хозяин леса, который продался тьме за право не стареть. Тень приходила раньше него.', unlockHint: 'Глава 1 / 2 / 4' },
  { index: 29, id: 'b29', unitKind: 'boss_mokosh', category: 'boss', name: 'Мокошь-Хоругвеносица', role: 'босс акта II', hp: 2600, damage: 28, armor: 4, vulnerability: 'сорвать хоругвь', lore: 'Пряха, которая прядёт войну. Нитки видны только в пепле.', unlockHint: 'Глава 5' },
  { index: 30, id: 'b30', unitKind: 'boss_kostyanoy_leshy', category: 'boss', name: 'Костяной Леший', role: 'босс акта III', hp: 5000, damage: 48, armor: 7, vulnerability: 'ломать корни', lore: 'Осадное орудие в шкуре зверя. Мор зовёт — он идёт. Всегда шёл.', unlockHint: 'Глава 9' },
  { index: 31, id: 'b31', unitKind: 'boss_marena', category: 'boss', name: 'Мор / Марена', role: 'финальный босс', hp: 6500, damage: 55, armor: 8, vulnerability: 'ритуал Веры 60 сек', lore: 'Само Имя зимы и конца. Явь — загон, Навь — воле. Так она говорит. Так она ошибается.', unlockHint: 'Глава 12' },
  // VI. Дружина и нейтральные (32-40)
  { index: 32, id: 'b32', unitKind: 'voivode', category: 'allies', name: 'Святослав', role: 'воевода', hp: 720, damage: 36, armor: 6, vulnerability: 'аура +10% (r=6)', lore: 'Присяга один раз. Смерть дважды не пугает того, кто уже выбрал.', unlockHint: 'Со старта' },
  { index: 33, id: 'b33', unitKind: 'vedunya', category: 'allies', name: 'Лада', role: 'ведунья', hp: 540, damage: 22, armor: 3, vulnerability: 'Живая Вода 1/гл', lore: 'Вера — не золото. Её нельзя отложить на потом.', unlockHint: 'Глава 3' },
  { index: 34, id: 'b34', unitKind: 'vereteynik', category: 'allies', name: 'Веретейник', role: 'чародей счёта', hp: 480, damage: 18, armor: 2, vulnerability: 'выжигает порчу', lore: 'Считал Навь один. Считать в компании веселее.', unlockHint: 'Глава 4' },
  { index: 35, id: 'b35', unitKind: 'dobrynya', category: 'allies', name: 'Добрыня', role: 'набег', hp: 600, damage: 48, armor: 4, vulnerability: 'скрытность + добивание ×2', lore: 'У топора нет тыла. И он это доказывает.', unlockHint: 'Глава 7' },
  { index: 36, id: 'b36', unitKind: 'malusha', category: 'allies', name: 'Малуша', role: 'зодчая', hp: 440, damage: 14, armor: 2, vulnerability: 'стройка ×2 + ловушки', lore: 'Стены держат, пока их держат руки.', unlockHint: 'Крюк Волхова / Гл. 6' },
  { index: 37, id: 'b37', category: 'allies', name: 'Сова', role: 'маскот', hp: 10, damage: 0, armor: 0, vulnerability: 'нельзя убить', lore: 'Всё видела. В бестиарии расскажет — в разделе «Сказки».', unlockHint: 'Пасхалка гл. 1' },
  { index: 38, id: 'b38', category: 'allies', name: 'Медведь-Топтыгин', role: 'нейтрал', hp: 800, damage: 40, armor: 5, vulnerability: 'не трогать', lore: 'Хозяин малины. Малина в этой главе — стратегический ресурс.', unlockHint: 'Пасхалка гл. 1' },
  { index: 39, id: 'b39', category: 'allies', name: 'Рысь', role: 'нейтрал', hp: 250, damage: 26, armor: 1, vulnerability: 'не трогать', lore: 'Ходит по краю карты и по краю сюжета.', unlockHint: 'Лес Порубежья' },
  { index: 40, id: 'b40', category: 'allies', name: 'Велес', role: 'торговец', hp: '∞', damage: '—', armor: '—', vulnerability: 'должников помнит', lore: 'Золото к золоту, товар к товару. Верой только меняются. Должников помнит лучше, чем костяная колесница — дорогу.', unlockHint: 'Лавка Велеса' },
];

export const SKAZ_O_VOEVODE = {
  title: 'Сказ о Воеводе',
  speaker: 'Голос Лешего',
  text: 'Я был только тенью на краю Светлоярского бора, воевода. Ты выжег порчу, провёл стадо сквозь стужу и пепел, не оставил утопленников без памяти и устоял в круге Веры перед самой Мареной. Лес помнит тех, кто выбрал Явь — и даже камни Нави теперь знают твоё имя.',
};

// 15 пасхалок для Летописи
export interface EasterEggDef {
  index: number;
  id: string;
  chapter: number;
  title: string;
  description: string;
}

export const EASTER_EGGS_15: EasterEggDef[] = [
  { index: 1, id: 'egg_owl_scroll', chapter: 1, title: 'Сова на стартовом свитке', description: '«Слушай до конца» — за наблюдение на вступительном свитке гл. 1.' },
  { index: 2, id: 'egg_honey_barrows', chapter: 1, title: 'Курган с медовыми сотами', description: 'Топтыгин приходит помочь на 1 волну.' },
  { index: 3, id: 'egg_boat_h', chapter: 2, title: 'Подпись «H.» на бортике лодки', description: 'Загадочное клеймо мастера на волховской ладье.' },
  { index: 4, id: 'egg_snowman_helmet', chapter: 3, title: 'Снеговик в шлеме', description: 'Малуша: «Кто это ставит вместо частокола?!»' },
  { index: 5, id: 'egg_sleeping_bear', chapter: 4, title: 'Медведь, спящий на Камне Нави', description: 'Даже тёмная руна не тревожит зимний сон зверя.' },
  { index: 6, id: 'egg_ash_angel', chapter: 5, title: 'Пепельный ангел из пепла', description: 'Узор на пепелище, если смотреть 10 секунд.' },
  { index: 7, id: 'egg_self_bell', chapter: 6, title: 'Колокол, который звенит сам', description: 'Звонит сам через 5 секунд после последней волны.' },
  { index: 8, id: 'egg_frog_king', chapter: 7, title: 'Зелёная лягушка-король на кочке', description: 'Веретейник: «Считаю его своим».' },
  { index: 9, id: 'egg_hunter_lunch', chapter: 8, title: 'Забытый обед охотника', description: 'Съедобен: восстанавливает +5 HP ближайшему герою.' },
  { index: 10, id: 'egg_leshy_pinecones', chapter: 9, title: 'Двойник Лешего, продающий шишки', description: 'Невозмутимый лесной делец на краю топи.' },
  { index: 11, id: 'egg_three_signs', chapter: 11, title: 'Три вывески у погоста', description: 'Три пути у ворот: «Явь», «Навь», «Трактир».' },
  { index: 12, id: 'egg_crowned_owl', chapter: 12, title: 'Сова в короне в финале', description: 'Государева птица наблюдает за развязкой.' },
  { index: 13, id: 'egg_veles_carving', chapter: 1, title: 'Имя Велеса на Камне Нави', description: 'Вырезано на каждом проклятом обелиске.' },
  { index: 14, id: 'egg_kovsh_sky', chapter: 3, title: 'Созвездие «Ковш» в любой метели', description: 'Ориентир дружины сквозь самую густую вьюгу.' },
  { index: 15, id: 'egg_skaz_voevode', chapter: 12, title: 'Свиток «Сказ о Воеводе»', description: 'Открывается после титров и читается голосом Лешего.' },
];

// Сценарные неблокирующие диалоги в бою (из сказания-нави-сценарные-диалоги-и-концовки.md)
export interface DialogueLine {
  speaker: string;
  text: string;
}

export const SCENARIO_DIALOGUES: Record<string, DialogueLine[]> = {
  'ch1_intro': [
    { speaker: 'Сова', text: 'Воевода, слушай свиток до конца. Хоть раз в жизни.' },
    { speaker: 'Святослав', text: 'Навь встала из курганов. Детинец не падёт, пока я дышу.' },
  ],
  'ch1_stone_50': [
    { speaker: 'Лада', text: 'Камень хрустнул! Дожимай, воевода!' },
    { speaker: 'Сова', text: 'Кажется, у него внутри кто-то есть. Мне это не нравится.' },
  ],
  'ch1_boss_death': [
    { speaker: 'Леший', text: 'Хе-хе... я был только тенью, воевода. Тень приходила раньше меня...' },
    { speaker: 'Святослав', text: 'Тень придёт — встретим. Дружина, к маякам!' },
  ],
  'ch2_intro': [
    { speaker: 'Гонец', text: 'Воевода! На южном берегу костёр жгут. Не наш.' },
    { speaker: 'Святослав', text: 'Значит, река нас больше не прячет.' },
  ],
  'ch2_ice_crack': [
    { speaker: 'Малуша', text: 'Лёд под волколаками трещит! Уводи с брода!' },
    { speaker: 'Добрыня', text: 'Пусть бегут. Лёд сам сделает половину работы.' },
  ],
  'ch2_boss_death': [
    { speaker: 'Страж курганов', text: 'Волхов помнит... вернись, когда лёд встанет до дна...' },
    { speaker: 'Лада', text: 'Это не угроза. Это пророчество. Запомните слово «дно».' },
  ],
  'ch2_fisherman': [
    { speaker: 'Рыбак', text: 'Живой воды тебе, воевода! И не лезь под лёд!' },
  ],
  'ch3_intro': [
    { speaker: 'Малуша', text: 'В амбаре на три дня. Детинцу — на два.' },
    { speaker: 'Лада', text: 'Голодный воин бежит быстрее, чем раненый. Везти зерно — тоже битва.' },
  ],
  'ch3_faith': [
    { speaker: 'Лада', text: 'Вера — не золото. Её нельзя отложить на потом. Она либо горит, либо нет.' },
    { speaker: 'Святослав', text: 'Тогда будем жечь маяки, пока есть кому зажечь.' },
  ],
  'ch3_boss_death': [
    { speaker: 'Баба в Снегу', text: 'Зерно моё... вы все мои... скоро, очень скоро...' },
    { speaker: 'Веретейник', text: 'Не подходи... я с ними не был. Я считал их.' },
    { speaker: 'Лада', text: 'Считал? Пойдём считать вместе. Дружине счётчики нужны.' },
  ],
  'ch4_intro': [
    { speaker: 'Веретейник', text: 'Курган дышит. Раз в сто лет так дышит тот, кого нельзя будить. Мы уже разбудили.' },
    { speaker: 'Святослав', text: 'Раз будили — будем укладывать.' },
  ],
  'ch4_stone_50': [
    { speaker: 'Лада', text: 'Оба камня хрустнули разом. Кто-то считает наши удары.' },
  ],
  'ch4_boss_65': [{ speaker: 'Леший-Многоглавый', text: 'Головы! Ещё головы!' }],
  'ch4_boss_30': [{ speaker: 'Леший-Многоглавый', text: 'Курган, сынок мой, вставай!' }],
  'ch4_boss_death': [
    { speaker: 'Леший-Многоглавый', text: 'Пастух... придёт за стадом... а стадо — это ВЫ...' },
    { speaker: 'Веретейник', text: 'Навь ведёт не Леший. Леший — собака. Пастух — за Волховом, на погосте Гостомысл. Имя на хоругви: М...' },
    { speaker: 'Сова', text: 'Прекрасно. Мы воюем с буквой «М».' },
  ],
  'ch5_intro': [
    { speaker: 'Лада', text: 'Пепел идёт дождём. Здесь жгли не деревни. Здесь жгли святилища.' },
    { speaker: 'Святослав', text: 'Отыщем уцелевшие межевые камни — и вернём земле голос.' },
  ],
  'ch5_banner': [{ speaker: 'Добрыня', text: 'Хоругвь обожжённая, но знак читается. Волхов... тот же знак, что на письме гонца.' }],
  'ch5_boss_death': [
    { speaker: 'Мокошь', text: 'Стадо упрямо... но погост уже зовёт вас, воевода...' },
    { speaker: 'Лада', text: 'Вожак ведёт их на Гостомысл. Слышите? Это не набег. Это угон.' },
  ],
  'ch6_intro': [
    { speaker: 'Посадник', text: 'Гости дорогие! Навь под стенами! Кто с нами — к воротам, кто без нас — к лодкам!' },
    { speaker: 'Малуша', text: 'Стены держат, пока их держат руки. Не стойте, стройте.' },
    { speaker: 'Добрыня', text: 'А кто выйдет за посад к дальним камням — собьёт врагу клещи с фланга.' },
  ],
  'ch6_wall_fall': [
    { speaker: 'Лада', text: 'Стена пала! Люди бегут к нам — дорогу им, щиты им, время им!' },
    { speaker: 'Святослав', text: 'Дружина, эскорт! Каждый спасённый — это удар по Нави.' },
  ],
  'ch6_vodyanoy': [
    { speaker: 'Водяной-полуночник', text: 'Тыл? У воды нет тыла, глупые.' },
    { speaker: 'Добрыня', text: 'У топора есть. Работаем.' },
  ],
  'ch7_intro': [{ speaker: 'Веретейник', text: 'Три хоругви, три лагеря. Порядок выбираете вы. Пастух это учёл — а мы нет. И в этом сила.' }],
  'ch7_order': [{ speaker: 'Сова', text: 'Осталось двое. Кто быстрей — тот и доживёт до Гостомысла.' }],
  'ch8_intro': [
    { speaker: 'Веретейник', text: 'Письмо перехвачено: «Стадо к полнолунию привести на погост. Подпись: Мор».' },
    { speaker: 'Лада', text: 'Мор. Не Леший. Не Мокошь. Само Имя.' },
    { speaker: 'Святослав', text: 'Перехватываем стадо. Обоз не терять — там реликвии.' },
  ],
  'ch8_boss_death': [
    { speaker: 'Добрыня', text: 'Око Полоза — наше. Теперь у Нави нет глаз.' },
  ],
  'ch9_intro': [{ speaker: 'Веретейник', text: 'Твердыня. Камни. И ОН. Костяной — не зверь, это осадное орудие в шкуре зверя.' }],
  'ch9_boss_65': [{ speaker: 'Костяной Леший', text: 'МОР ЗОВЁТ!' }],
  'ch9_boss_30': [{ speaker: 'Костяной Леший', text: 'ЗЕМЛЯ, ВСТАНЬ!' }],
  'ch9_boss_death': [
    { speaker: 'Костяной Леший', text: 'Пастух один... стадо... осталось стадо...' },
    { speaker: 'Лада', text: 'Путь на Гостомысл открыт. То, что дальше, — уже не оборона. Это суд.' },
  ],
  'ch11_intro': [
    { speaker: 'Святослав', text: 'Погост. Здесь Светлоярского бора нет — здесь только имена. Наши против их.' },
    { speaker: 'Лада', text: 'Держите свет на краях погоста: дальние руны ещё помнят живую Веру.' },
  ],
  'ch11_bell': [{ speaker: 'Посадник', text: 'Звоню! Ополчение, к знамёнам!' }],
  'ch11_arena2': [{ speaker: 'Веретейник', text: 'Вторая арена открыта. Они хотели заманить нас внутрь. Мы и заходим — но по-своему.' }],
  'ch12_intro': [
    { speaker: 'Мор', text: 'Воевода. Ты вёл стадо к свободе. Стадом и останешься. Явь — загон, Навь — воле. Выбирай.' },
    { speaker: 'Святослав', text: 'Я выбираю Явь. Каждый раз. Всем стадом.' },
  ],
  'ch12_boss_65': [{ speaker: 'Мор', text: 'Явь снята, как грязная рубаха. Встречай Настоящую.' }],
  'ch12_echo_allies': [{ speaker: 'Лада', text: 'Слышишь? Это идут те, кого мы спасли. Они пришли сами.' }],
  'ch12_echo_ghosts': [{ speaker: 'Мор', text: 'Пустые деревни, пустые поля. Ты спасал стены, воевода. Теперь стенам нечем тебя защищать.' }],
  'ch12_ritual': [
    { speaker: 'Лада', text: 'Круг! Держим круг, пока я читаю! Вера — гори!' },
    { speaker: 'Сова', text: 'Если сейчас отступим — я расскажу про это в бестиарии. В разделе «Сказки».' },
  ],
  'frontier_stone_1': [
    { speaker: 'Лада', text: 'Древний межевой камень! Его ставили старые волхвы ещё до прихода Нави.' },
    { speaker: 'Святослав', text: 'Освятите рубеж. Каждая отбитая пядь земли даёт силу дружине.' },
    { speaker: 'Добрыня', text: 'Тропы вокруг него чистые — отсюда видно каждый разъезд на опушке.' },
  ],
  'frontier_stone_2': [
    { speaker: 'Сова', text: 'На камне высечено прежнее имя Волхова — и предупреждение: «Не буди дно».' },
    { speaker: 'Веретейник', text: 'Значит, за этим порубежьем уже тянется след Пастуха.' },
    { speaker: 'Лада', text: 'Оба рубежа дышат Вере. Дружина, вдохните глубже — земля снова с нами!' },
  ],
  'frontier_rim_entered': [
    { speaker: 'Святослав', text: 'Мы вышли на дальнее порубежье. Держать строй — здесь прячутся дозоры Нави.' },
    { speaker: 'Сова', text: 'И не говори потом, что я не предупреждала о засадах в глуши.' },
    { speaker: 'Добрыня', text: 'Луки на взвод, щиты вперёд — в тумане слышен шорох костей.' },
  ],
  'frontier_patrol_cleared': [
    { speaker: 'Добрыня', text: 'Теневые разъезды разбиты. Глаза Нави на тропах ослеплены.' },
    { speaker: 'Святослав', text: 'Хорошая работа. Теперь их заставам не скрыть ни одного подхода.' },
  ],
  'ch13_intro': [
    { speaker: 'Лада', text: 'Под землёй мрак гуще любого тумана. Зажигайте маяки-кристаллы — иначе дружина ослепнет.' },
    { speaker: 'Святослав', text: 'Пойдём со щитами наперевес. Подземная река шумит впереди.' },
  ],
  'ch14_intro': [
    { speaker: 'Малуша', text: 'Свод штольни трещит, а снизу ползёт скверна. Веретейник, выжигай её до корня!' },
    { speaker: 'Веретейник', text: 'Уже считаю трещины. Главное — не сбиться со счёта при обвале.' },
  ],
  'ch15_intro': [
    { speaker: 'Добрыня', text: 'Чертоги Марены. Здесь даже эхо ходит с копьём.' },
    { speaker: 'Лада', text: 'Сорвём хоругвь стражей и захватим оба межевых камня — тогда зеркала треснут.' },
  ],
  'ch16_intro': [
    { speaker: 'Святослав', text: 'Исток Нави. Впереди само Око Полоза и тень Марены. Запечатаем три камня — и вернём мир Яви!' },
    { speaker: 'Сова', text: 'Я спускаюсь в первый и последний раз. Не подведите, дружина!' },
  ],
  'mirror_intro': [
    { speaker: 'Леший', text: 'Они вошли в наш бор с железом и факелами. Покажем княжеским ратникам, кто истинный хозяин чащи!' },
    { speaker: 'Кикимора Пепельная', text: 'Тень укроет нас. Круши их заставы и обелиски!' },
  ],
  'epic_intro': [
    { speaker: 'Святослав', text: 'Впереди три рубежа Великой Твердыни: удержим броды, снесём заставы и ворвёмся в саму цитадель!' },
    { speaker: 'Лада', text: 'Погода на границе бесится — день сменяется бурей и ночью. Держите строй!' },
  ],
};

export const VELES_SHOP_LINES = [
  'Золото к золоту, товар к товару. Осмотр не обещаю.',
  'Эта безделушка с кургана. Откуда взялась? Правильно вопрос не задавай.',
  'Верой не торгую. Верой только меняются.',
  'Сова просила передать: она всё видела.',
];

// Три пути главы 10 и 3 концовки
export type Ch10PathId = 'homeland' | 'will' | 'vedunya';

export interface PathDefinition {
  id: Ch10PathId;
  title: string;
  subtitle: string;
  heroQuote: string;
  heroSpeaker: string;
  mechanicSummary: string;
  endingTitle: string;
  endingNarrative: string;
  endingEpitaph: string;
}

export const THREE_PATHS: Record<Ch10PathId, PathDefinition> = {
  homeland: {
    id: 'homeland',
    title: 'Родная Земля',
    subtitle: 'Защитный путь · Камень и частокол',
    heroSpeaker: 'Малуша',
    heroQuote: 'Наконец-то. Стены, ров, частокол — я хочу видеть, как Навь ломает зубы.',
    mechanicSummary: '+25% HP стен и строений, укреплённые башни в гл. 11–12',
    endingTitle: 'Концовка I · Каменный Детинец',
    endingNarrative: 'Детинец отстраивается в белом камне, маяки горят вечно вдоль Волхова, а Сова получает почётный титул «Государева птица».',
    endingEpitaph: 'Стадо больше не звали стадом.',
  },
  will: {
    id: 'will',
    title: 'Воля',
    subtitle: 'Набеговый путь · Удар первым',
    heroSpeaker: 'Добрыня',
    heroQuote: 'Пусть они обороняются. Мы приходить умеем.',
    mechanicSummary: 'Герои +15% урона, скрытность Добрыни дешевле по Вере и КД',
    endingTitle: 'Концовка II · Поход за Волхов',
    endingNarrative: 'Дружина уходит за Волхов и сжигает последние гнёзда Нави до самых зимних снегов.',
    endingEpitaph: 'За Волховом стало тихо. Слишком тихо.',
  },
  vedunya: {
    id: 'vedunya',
    title: 'Ведунья',
    subtitle: 'Магический путь · Сила Веры',
    heroSpeaker: 'Лада',
    heroQuote: 'Вера кап 150. Способности дешевле. Сейчас я вам покажу, что такое Живая Вода.',
    mechanicSummary: 'Лимит Веры 150, −20% перезарядки способностей, мощнее Живая Вода',
    endingTitle: 'Концовка III · Пламя Капища',
    endingNarrative: 'Лада возглавляет великое Капище на Светлояре, и Вера становится общей живой силой всех племён.',
    endingEpitaph: 'Вера горела ярче маяков — и маяки больше не нужны.',
  },
};

// 10 Летописных испытаний (постгейм)
export interface TrialDef {
  id: string;
  index: number;
  title: string;
  chapterBase: number;
  ruleTag: string;
  description: string;
  modifiers: {
    singleHero?: boolean;
    noSmithy?: boolean;
    permanentNight?: boolean;
    goldIsTime?: boolean;
    blizzardAlways?: boolean;
    doubleSiege?: boolean;
    enemyMult?: number;
  };
}

export const CHRONICLE_TRIALS: TrialDef[] = [
  { id: 'trial_solo', index: 1, title: 'Один в поле воевода', chapterBase: 1, ruleTag: 'Один герой', description: 'Только Святослав без найма дружины против 4 волн.', modifiers: { singleHero: true } },
  { id: 'trial_no_smithy', index: 2, title: 'Голые клинки', chapterBase: 2, ruleTag: 'Без Кузни', description: 'Улучшения Кузни отключены, волны быстрее на 20%.', modifiers: { noSmithy: true } },
  { id: 'trial_eternal_night', index: 3, title: 'Вечная полночь', chapterBase: 4, ruleTag: 'Ночь всегда', description: 'Порча сгущается быстрее, обзор урезан.', modifiers: { permanentNight: true } },
  { id: 'trial_gold_time', index: 4, title: 'Золото = Время', chapterBase: 5, ruleTag: 'Распад золота', description: 'Каждую секунду казна тает — бей курганы и караваны.', modifiers: { goldIsTime: true } },
  { id: 'trial_frost_storm', index: 5, title: 'Буран Марены', chapterBase: 3, ruleTag: 'Непрерывная метель', description: 'Постоянная метель режет обзор и скорость без передышки.', modifiers: { blizzardAlways: true } },
  { id: 'trial_iron_siege', index: 6, title: 'Железный таран', chapterBase: 6, ruleTag: 'Двойная осада', description: 'Тараны и катапульты приходят в каждой волне.', modifiers: { doubleSiege: true } },
  { id: 'trial_swamp_hunt', index: 7, title: 'Охота в тумане', chapterBase: 7, ruleTag: 'Невидимость', description: 'Усиленная завеса тумана и скрытые кикиморы.', modifiers: { permanentNight: true, enemyMult: 1.15 } },
  { id: 'trial_moon_race', index: 8, title: 'Гонка полнолуния', chapterBase: 8, ruleTag: 'Полнолуние 6 мин', description: 'Колесница мчится вдвое быстрее — 6 минут на перехват.', modifiers: { enemyMult: 1.2 } },
  { id: 'trial_bone_roots', index: 9, title: 'Корни Твердыни', chapterBase: 9, ruleTag: 'Враги ×1.3', description: 'Костяной Леший с усиленной охраной кургана.', modifiers: { enemyMult: 1.3 } },
  { id: 'trial_gostomysl_stand', index: 10, title: 'Последний рубеж', chapterBase: 11, ruleTag: 'Все мини-боссы', description: 'Погост Гостомысл сразу со всеми выжившими боссами.', modifiers: { enemyMult: 1.35, doubleSiege: true } },
];

// Генератор волн «Порубежья» (Endless) с жёстким коридором ±10% от 100 × 1.12^N
export const ENDLESS_MODIFIERS = [
  { id: 'ash_night', name: 'Пепельная ночь', desc: 'Враги +15% урона, пепел снижает дальность башен на 15%.' },
  { id: 'thin_ice', name: 'Тонкий лёд', desc: 'Скорость отрядов +10%, тяжёлые отряды ломают лёд.' },
  { id: 'blood_moon', name: 'Кровавая луна', desc: 'Волколаки и упыри получают ускорение ночью.' },
  { id: 'veles_blessing', name: 'Торговый путь Велеса', desc: '+25% золота с убийств, интервал между волнами на 10 сек короче.' },
] as const;

export function getDailySeed(dateStr?: string): number {
  const iso = dateStr ?? new Date().toISOString().slice(0, 10);
  let h = 2166136261;
  for (let i = 0; i < iso.length; i++) {
    h ^= iso.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function generateEndlessWave(waveNum: number, seed?: number): {
  wave: number;
  targetPower: number;
  actualPower: number;
  spawnDelaySec: number;
  composition: WaveUnit[];
  modifierId: string;
} {
  const n = Math.max(1, waveNum);
  const targetPower = Math.round(100 * Math.pow(1.12, n));
  const s = (seed ?? getDailySeed()) + n * 7919;
  const mod = ENDLESS_MODIFIERS[Math.abs(s) % ENDLESS_MODIFIERS.length];
  const spawnDelaySec = Math.max(60, 150 - 3 * n);

  // Веса состава из таблицы: навка 40%, упырь 25%, гридень 15%, стрелки 10%, элита 10%
  const pool: Array<{ unit: UnitId; power: number }> = [
    { unit: 'navka', power: Math.round((UNIT_BALANCE_TABLE.navka.hp * 0.4 + (UNIT_BALANCE_TABLE.navka.damage / UNIT_BALANCE_TABLE.navka.attackInterval) * 10) / 10) },
    { unit: 'upyr', power: Math.round((UNIT_BALANCE_TABLE.upyr.hp * 0.4 + (UNIT_BALANCE_TABLE.upyr.damage / UNIT_BALANCE_TABLE.upyr.attackInterval) * 10) / 10) },
    { unit: 'kostnoy_griden', power: Math.round((UNIT_BALANCE_TABLE.kostnoy_griden.hp * 0.4 + (UNIT_BALANCE_TABLE.kostnoy_griden.damage / UNIT_BALANCE_TABLE.kostnoy_griden.attackInterval) * 10) / 10) },
    { unit: 'poludennitsa', power: Math.round((UNIT_BALANCE_TABLE.poludennitsa.hp * 0.4 + (UNIT_BALANCE_TABLE.poludennitsa.damage / UNIT_BALANCE_TABLE.poludennitsa.attackInterval) * 10) / 10) },
    { unit: 'volkolak', power: Math.round((UNIT_BALANCE_TABLE.volkolak.hp * 0.4 + (UNIT_BALANCE_TABLE.volkolak.damage / UNIT_BALANCE_TABLE.volkolak.attackInterval) * 10) / 10) },
  ];

  const counts = new Map<UnitId, number>();
  let currentPower = 0;

  // Каждая 5-я волна — мини-босс из ротации
  const minibossRotation: UnitId[] = ['boss_baba_v_snegu', 'boss_mokosh', 'boss_kikimora_pepelnaya', 'boss_vodyanoy', 'boss_poloz'];
  if (n % 5 === 0) {
    const mb = minibossRotation[(Math.floor(n / 5) - 1) % minibossRotation.length];
    counts.set(mb, 1);
    const mbRow = UNIT_BALANCE_TABLE[mb];
    const mbHp = 1500 * Math.pow(1.15, n / 5);
    currentPower += Math.round((mbHp * 0.4 + (mbRow.damage / mbRow.attackInterval) * 10) / 10);
  }

  let cursor = Math.abs(s);
  const pickWeighted = (): { unit: UnitId; power: number } => {
    cursor = (cursor * 1664525 + 1013904223) >>> 0;
    const roll = cursor % 100;
    if (roll < 40) return pool[0];
    if (roll < 65) return pool[1];
    if (roll < 80) return pool[2];
    if (roll < 90) return pool[3];
    return pool[4];
  };

  let guard = 0;
  while (currentPower < targetPower * 0.92 && guard < 200) {
    guard++;
    const candidate = pickWeighted();
    if (currentPower + candidate.power <= targetPower * 1.09 || currentPower < targetPower * 0.9) {
      counts.set(candidate.unit, (counts.get(candidate.unit) ?? 0) + 1);
      currentPower += candidate.power;
    } else {
      // Fill gap with navka (smallest unit power ~12)
      counts.set('navka', (counts.get('navka') ?? 0) + 1);
      currentPower += pool[0].power;
    }
  }

  const composition: WaveUnit[] = [];
  for (const [unit, count] of counts.entries()) {
    composition.push({ unit, count });
  }

  return {
    wave: n,
    targetPower,
    actualPower: currentPower,
    spawnDelaySec,
    composition,
    modifierId: mod.id,
  };
}
