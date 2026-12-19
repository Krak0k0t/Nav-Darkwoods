// Сказания Нави — машинная спека кампании.
// Источник правды для генератора: числа, составы волн, триггеры, награды.
// Если генерация расходится с этим файлом — правится генерация, не файл.

export type UnitId =
  | 'navka' | 'upyr' | 'kostnoy_griden' | 'poludennitsa' | 'zhevka'
  | 'volkolak' | 'mavka' | 'chernava' | 'kikimora'
  | 'naviy_taran' | 'kostyanaya_katapulta' | 'koromyslo'
  | 'boss_leshy' | 'boss_kostyanoy_leshy' | 'boss_marena' | 'boss_mokosh'
  | 'boss_kikimora_pepelnaya' | 'boss_vodyanoy' | 'boss_baba_v_snegu'
  | 'boss_kolesnitsa' | 'boss_poloz';

export interface WaveUnit { unit: UnitId; count: number }
export interface Wave {
  index: number;
  spawnDelaySec: number;
  composition: WaveUnit[];
  note?: string; // особое правило волны (лёд, порча, осада)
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
  act: 1 | 2 | 3;
  title: string;
  mapSize: number;             // тайлы, минимум 96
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
    id: 1, act: 1, title: 'Лунная Тайга', mapSize: 96,
    startingGold: 500, startingTimber: 360, heroes: ['Svyatoslav'],
    waves: [
      { index: 1, spawnDelaySec: 180, composition: [{ unit: 'navka', count: 8 }] },
      { index: 2, spawnDelaySec: 200, composition: [{ unit: 'navka', count: 8 }, { unit: 'upyr', count: 4 }] },
      { index: 3, spawnDelaySec: 220, composition: [{ unit: 'navka', count: 12 }, { unit: 'kostnoy_griden', count: 2 }] },
      { index: 4, spawnDelaySec: 240, composition: [{ unit: 'navka', count: 16 }, { unit: 'upyr', count: 4 }, { unit: 'boss_leshy', count: 1 }], note: 'босс с фазами' },
    ],
    beats: [
      { id: 'b1', trigger: 'intro', text: 'Свиток с Сової пасхалкой' },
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
    id: 2, act: 1, title: 'Студёный Волхов', mapSize: 100,
    startingGold: 500, startingTimber: 360, heroes: ['Svyatoslav'],
    waves: [
      { index: 1, spawnDelaySec: 180, composition: [{ unit: 'navka', count: 10 }], note: 'северный берег' },
      { index: 2, spawnDelaySec: 200, composition: [{ unit: 'navka', count: 10 }, { unit: 'zhevka', count: 3 }], note: 'южный берег' },
      { index: 3, spawnDelaySec: 210, composition: [{ unit: 'navka', count: 8 }, { unit: 'upyr', count: 8 }, { unit: 'poludennitsa', count: 4 }], note: 'мост' },
      { index: 4, spawnDelaySec: 230, composition: [{ unit: 'volkolak', count: 5 }], note: 'лёд трескается за 2 прохода' },
      { index: 5, spawnDelaySec: 260, composition: [{ unit: 'boss_leshy', count: 1 }], note: 'страж курганов, 3 фазы, бой уходит на мост' },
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
    id: 3, act: 1, title: 'Голодная Зима', mapSize: 96,
    startingGold: 400, startingTimber: 300, heroes: ['Svyatoslav', 'Lada'],
    waves: [
      { index: 1, spawnDelaySec: 240, composition: [{ unit: 'navka', count: 6 }], note: 'интервал = доставка обоза' },
      { index: 2, spawnDelaySec: 240, composition: [{ unit: 'upyr', count: 8 }], note: 'атака на дальний склад' },
      { index: 3, spawnDelaySec: 240, composition: [{ unit: 'volkolak', count: 6 }], note: 'засада на обратном пути' },
      { index: 4, spawnDelaySec: 240, composition: [{ unit: 'boss_baba_v_snegu', count: 1 }, { unit: 'navka', count: 8 }], note: 'метель каждые 90 сек, обзор −40%' },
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
    boss: { unit: 'boss_baba_v_snegu', hp: 1800, phases: ['заморозка героев 3 сек'] },
    defeat: ['Провиант 0 при волне', 'Детинец 0 HP'],
    legacyReward: 'Трапезная ур.1',
    minPlaytimeMin: 35,
  },
  {
    id: 4, act: 1, title: 'Курган Хмельника', mapSize: 104,
    startingGold: 550, startingTimber: 360, heroes: ['Svyatoslav', 'Lada', 'Vereteynik'],
    waves: [
      { index: 1, spawnDelaySec: 180, composition: [{ unit: 'navka', count: 10 }, { unit: 'chernava', count: 1 }] },
      { index: 2, spawnDelaySec: 200, composition: [{ unit: 'navka', count: 10 }, { unit: 'upyr', count: 6 }, { unit: 'chernava', count: 2 }] },
      { index: 3, spawnDelaySec: 220, composition: [{ unit: 'navka', count: 12 }, { unit: 'volkolak', count: 4 }], note: 'порча: враги в пятнах +30% урона' },
      { index: 4, spawnDelaySec: 240, composition: [{ unit: 'naviy_taran', count: 1 }, { unit: 'kostnoy_griden', count: 6 }] },
      { index: 5, spawnDelaySec: 260, composition: [{ unit: 'boss_leshy', count: 1 }, { unit: 'upyr', count: 8 }], note: 'Леший-Многоглавый, 3 фазы' },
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
    id: 5, act: 2, title: 'Пепелище Нави', mapSize: 100,
    startingGold: 600, startingTimber: 400, heroes: ['Svyatoslav', 'Lada'],
    waves: [
      { index: 1, spawnDelaySec: 180, composition: [{ unit: 'navka', count: 12 }] },
      { index: 2, spawnDelaySec: 200, composition: [{ unit: 'navka', count: 8 }, { unit: 'kostnoy_griden', count: 4 }, { unit: 'chernava', count: 2 }] },
      { index: 3, spawnDelaySec: 220, composition: [{ unit: 'upyr', count: 10 }, { unit: 'volkolak', count: 5 }] },
      { index: 4, spawnDelaySec: 240, composition: [{ unit: 'naviy_taran', count: 1 }, { unit: 'navka', count: 14 }, { unit: 'boss_mokosh', count: 1 }], note: 'хоругвь +20% Нави в радиусе 10' },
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
    id: 6, act: 2, title: 'Городище на Грани', mapSize: 110,
    startingGold: 600, startingTimber: 500, heroes: ['Svyatoslav', 'Lada', 'Malusha'],
    waves: [
      { index: 1, spawnDelaySec: 90, composition: [{ unit: 'navka', count: 10 }], note: '60–90 сек на отстройку между волнами' },
      { index: 2, spawnDelaySec: 90, composition: [{ unit: 'naviy_taran', count: 1 }, { unit: 'kostnoy_griden', count: 8 }] },
      { index: 3, spawnDelaySec: 90, composition: [{ unit: 'kostyanaya_katapulta', count: 1 }, { unit: 'navka', count: 10 }, { unit: 'poludennitsa', count: 6 }] },
      { index: 4, spawnDelaySec: 90, composition: [{ unit: 'koromyslo', count: 1 }, { unit: 'upyr', count: 8 }], note: 'кран лезет через стену' },
      { index: 5, spawnDelaySec: 90, composition: [{ unit: 'boss_vodyanoy', count: 1 }, { unit: 'navka', count: 12 }, { unit: 'volkolak', count: 4 }], note: 'Выход из реки: тыл НЕ безопасен' },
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
    id: 7, act: 2, title: 'Болотная Хоругвь', mapSize: 120,
    startingGold: 650, startingTimber: 450, heroes: ['Svyatoslav', 'Dobrynya', 'Lada'],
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
    boss: { unit: 'boss_mokosh', hp: 2800, phases: ['призыв навок каждые 30 сек'] },
    defeat: ['Все герои пали', 'обозы потеряны 3/3'],
    legacyReward: '3 артефакта боссов',
    minPlaytimeMin: 50,
  },
  {
    id: 8, act: 2, title: 'Навий Шлях', mapSize: 120,
    startingGold: 650, startingTimber: 450, heroes: ['Svyatoslav', 'Dobrynya', 'Malusha'],
    waves: [
      { index: 1, spawnDelaySec: 90, composition: [{ unit: 'navka', count: 8 }], note: 'поток охраны колонны каждые 90 сек' },
      { index: 2, spawnDelaySec: 90, composition: [{ unit: 'kostnoy_griden', count: 4 }, { unit: 'poludennitsa', count: 4 }] },
      { index: 3, spawnDelaySec: 90, composition: [{ unit: 'volkolak', count: 5 }, { unit: 'chernava', count: 2 }] },
      { index: 4, spawnDelaySec: 90, composition: [{ unit: 'navka', count: 12 }, { unit: 'upyr', count: 8 }] },
      { index: 5, spawnDelaySec: 120, composition: [{ unit: 'boss_kolesnitsa', count: 1 }], note: 'Таймер: полнолуние 12 мин, колонна дошла = поражение' },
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
    boss: { unit: 'boss_kolesnitsa', hp: 3500, phases: ['едет, давит дружину'] },
    defeat: ['Таймер 12 мин истёк', 'свой обоз 0 HP'],
    legacyReward: 'Сторожевая изба ур.2, разведка Стриха',
    minPlaytimeMin: 30,
  },
  {
    id: 9, act: 3, title: 'Костяной Леший', mapSize: 104,
    startingGold: 700, startingTimber: 500, heroes: ['Svyatoslav', 'Lada', 'Vereteynik'],
    waves: [
      { index: 1, spawnDelaySec: 180, composition: [{ unit: 'navka', count: 12 }, { unit: 'chernava', count: 2 }] },
      { index: 2, spawnDelaySec: 200, composition: [{ unit: 'upyr', count: 10 }, { unit: 'volkolak', count: 4 }] },
      { index: 3, spawnDelaySec: 220, composition: [{ unit: 'navka', count: 14 }, { unit: 'kostnoy_griden', count: 6 }] },
      { index: 4, spawnDelaySec: 240, composition: [{ unit: 'boss_kostyanoy_leshy', count: 1 }], note: 'курган выплёвывает волколака каждые 60 сек, пока не разрушен' },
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
    id: 10, act: 3, title: 'Три Пути', mapSize: 96,
    startingGold: 0, startingTimber: 0, heroes: [],
    waves: [],
    beats: [
      { id: 'b1', trigger: 'intro', text: 'Интерлюдия выбора: Родная Земля / Воля / Ведунья' },
    ],
    quests: [
      { id: 'q1', title: 'Выбрать путь', target: 1, reward: 'Бонус кампании' },
    ],
    defeat: [],
    legacyReward: 'Путь фиксирует строения гл. 11 и финал гл. 12',
    minPlaytimeMin: 15,
  },
  {
    id: 11, act: 3, title: 'Погост Гостомысл', mapSize: 128,
    startingGold: 800, startingTimber: 600, heroes: ['Svyatoslav', 'Lada', 'Dobrynya', 'Vereteynik'],
    waves: [
      { index: 1, spawnDelaySec: 150, composition: [{ unit: 'navka', count: 12 }] },
      { index: 2, spawnDelaySec: 150, composition: [{ unit: 'navka', count: 12 }, { unit: 'upyr', count: 8 }] },
      { index: 3, spawnDelaySec: 150, composition: [{ unit: 'kostnoy_griden', count: 8 }, { unit: 'poludennitsa', count: 6 }] },
      { index: 4, spawnDelaySec: 150, composition: [{ unit: 'volkolak', count: 6 }, { unit: 'mavka', count: 4 }] },
      { index: 5, spawnDelaySec: 150, composition: [{ unit: 'boss_mokosh', count: 1 }, { unit: 'navka', count: 16 }], note: 'выжившие мини-боссы гл. 7 приходят тут' },
      { index: 6, spawnDelaySec: 150, composition: [{ unit: 'naviy_taran', count: 1 }, { unit: 'kostyanaya_katapulta', count: 1 }, { unit: 'upyr', count: 12 }] },
      { index: 7, spawnDelaySec: 150, composition: [{ unit: 'navka', count: 20 }, { unit: 'volkolak', count: 6 }, { unit: 'chernava', count: 4 }], note: 'две арены, переходы через 2 ворот' },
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
    id: 12, act: 3, title: 'Явь и Навь', mapSize: 128,
    startingGold: 800, startingTimber: 600, heroes: ['Svyatoslav', 'Lada', 'Dobrynya', 'Vereteynik', 'Malusha'],
    waves: [
      { index: 1, spawnDelaySec: 120, composition: [{ unit: 'navka', count: 12 }, { unit: 'upyr', count: 8 }] },
      { index: 2, spawnDelaySec: 120, composition: [{ unit: 'volkolak', count: 6 }, { unit: 'kostnoy_griden', count: 8 }] },
      { index: 3, spawnDelaySec: 120, composition: [{ unit: 'navka', count: 16 }, { unit: 'chernava', count: 4 }], note: 'Фаза 3: эхо решений — спасённые как союзники или призраки-враги' },
      { index: 4, spawnDelaySec: 60, composition: [{ unit: 'navka', count: 10 }], note: 'Фаза 4: ритуал 60 сек, волны без остановки, полоска Веры у Камня' },
    ],
    beats: [
      { id: 'b1', trigger: 'boss_hp_65', text: 'Мор: Навь-личина, телепорт + призыв 10 упырей' },
      { id: 'b2', trigger: 'boss_hp_30', text: 'Эхо решений по квестам спасения гл. 3/6' },
      { id: 'b3', trigger: 'boss_death', text: 'Три концовки + запись «Сказ о Воеводе», открываются Порубежье и NG+' },
    ],
    quests: [
      { id: 'q1', title: 'Держать круг ритуала', target: 1, reward: 'Финал' },
    ],
    boss: { unit: 'boss_marena', hp: 6500, phases: ['Явь-личина', 'Навь-личина: телепорт', 'Эхо решений', 'Ритуал: 60 сек обороны'] },
    defeat: ['ритуал сорван', 'все герои пали', 'Детинец 0 HP'],
    legacyReward: 'Открыты Порубежье и NG+',
    minPlaytimeMin: 55,
  },
];

export const META = {
  supplyCap: [26, 34, 42],
  gridnitsa: { supplyBonus: [0, 8, 16] },
  kuznya: { damageBonus: [0, 0.1, 0.2, 0.3] },
  kapishche: { faithBonus: [1, 1.25, 1.5, 1.75] },
  trapeznaya: { refugeeSupply: [0, 2, 4, 6] },
  ambar: { timberBonus: [0, 0.15, 0.3, 0.5] },
  izba: { visionBonus: [0, 0.2, 0.35, 0.5] },
  heroesMaxLevel: 10,
  talentNodes: 12,
  bestiaryEntries: 40,
  chronicleQuests: 48,
  easterEggs: 15,
  endless: { mode: 'Порубежье', waveStep: 5, minibossEvery: 5, dailySeed: true },
  ngPlus: { enemyPower: 1.4, eliteVariants: true },
};