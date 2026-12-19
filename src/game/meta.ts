import {
  CHAPTERS,
  DRUZHINA_RECRUITS_10,
  DruzhinaTier,
  GEAR_CATALOG_30,
  GearSlot,
  META,
} from './campaignData';
import {
  Act2Bonus,
  CampaignRuntimeModifiers,
  Ch10Path,
  ChapterId,
  EpicCampaignId,
  GameMode,
  MarchActId,
  MarchBranchId,
  MarchEncounterId,
  MirrorMissionId,
  OathId,
  UnitKind,
} from './types';
import {
  aggregateMarchBonuses,
  aggregateOathModifiers,
  MARCH_ENCOUNTERS,
} from './expansions';

export type StoyankaBuildingId =
  | 'gridnitsa'
  | 'kuznya'
  | 'kapishche'
  | 'trapeznaya'
  | 'ambar'
  | 'izba';

export type HeroKey = 'Svyatoslav' | 'Lada' | 'Vereteynik' | 'Dobrynya' | 'Malusha';

export interface HeroMetaProgress {
  level: number;
  xp: number;
  talentsUnlocked: number; // 0..12
  equipped: Partial<Record<GearSlot, string>>;
}

export interface DruzhinaRecruitState {
  id: string;
  tier: DruzhinaTier;
  alive: boolean;
  chaptersSurvived: number;
}

export interface CampaignMetaState {
  version: 1;
  unlockedChapters: ChapterId[];
  completedChapters: ChapterId[];
  stoyankaLevels: Record<StoyankaBuildingId, 0 | 1 | 2 | 3>;
  campaignGold: number;
  refugeesFromCh3: number;
  refugeesFromCh6: number;
  act2Bonus: Act2Bonus | null;
  vodyanoyKilledInCh6: boolean;
  ch7BossOrder: UnitKind[];
  ch10Path: Ch10Path | null;
  endingSeen: Ch10Path | null;
  skazUnlocked: boolean;
  ngPlusUnlocked: boolean;
  ngPlusActive: boolean;
  endlessUnlocked: boolean;
  endlessBestWave: number;
  dailySeedScores: Record<string, number>;
  trialsCompleted: string[];
  heroes: Record<HeroKey, HeroMetaProgress>;
  ownedGearIds: string[];
  druzhinaRoster: DruzhinaRecruitState[];
  bestiarySeen: UnitKind[];
  bestiaryKills: Partial<Record<UnitKind, number>>;
  easterEggsFound: string[];
  velesRotationIndex: number;
  ironmanMode: boolean;
  marchChoices: Partial<Record<MarchActId, MarchBranchId>>;
  marchEncountersDone: MarchEncounterId[];
  completedMirrorMissions: MirrorMissionId[];
  completedEpicCampaigns: EpicCampaignId[];
  activeOaths: OathId[];
}

const META_STORAGE_KEY = 'nav_darkwoods_meta_v2';

export const STOYANKA_BUILDINGS: Array<{
  id: StoyankaBuildingId;
  name: string;
  effect: string;
  costs: [number, number, number];
}> = [
  { id: 'gridnitsa', name: 'Гридница', effect: 'Лимит дружины (+8/+16/+20 Supply)', costs: [120, 220, 360] },
  { id: 'kuznya', name: 'Кузня', effect: 'Урон дружины (+10%/+20%/+30%)', costs: [110, 210, 350] },
  { id: 'kapishche', name: 'Капище', effect: 'Приток Веры (×1.25/×1.5/×1.75)', costs: [100, 200, 320] },
  { id: 'trapeznaya', name: 'Трапезная', effect: 'Припасы беженцев (+2/+4/+6 Supply)', costs: [90, 180, 290] },
  { id: 'ambar', name: 'Амбар', effect: 'Добыча леса (+15%/+30%/+50%)', costs: [95, 190, 300] },
  { id: 'izba', name: 'Сторожевая изба', effect: 'Обзор дружины (+20%/+35%/+50%)', costs: [105, 200, 330] },
];

export const HERO_KEYS: HeroKey[] = ['Svyatoslav', 'Lada', 'Vereteynik', 'Dobrynya', 'Malusha'];

const STOYANKA_BY_ID = new Map(STOYANKA_BUILDINGS.map((b) => [b.id, b] as const));
const GEAR_BY_ID = new Map(GEAR_CATALOG_30.map((g) => [g.id, g] as const));
const CHAPTER_BY_ID = new Map(CHAPTERS.map((c) => [c.id, c] as const));

export function createDefaultCampaignMeta(): CampaignMetaState {
  return {
    version: 1,
    unlockedChapters: [1],
    completedChapters: [],
    stoyankaLevels: {
      gridnitsa: 0,
      kuznya: 0,
      kapishche: 0,
      trapeznaya: 0,
      ambar: 0,
      izba: 0,
    },
    campaignGold: 160,
    refugeesFromCh3: 0,
    refugeesFromCh6: 0,
    act2Bonus: null,
    vodyanoyKilledInCh6: false,
    ch7BossOrder: [],
    ch10Path: null,
    endingSeen: null,
    skazUnlocked: false,
    ngPlusUnlocked: false,
    ngPlusActive: false,
    endlessUnlocked: false,
    endlessBestWave: 0,
    dailySeedScores: {},
    trialsCompleted: [],
    heroes: {
      Svyatoslav: { level: 1, xp: 0, talentsUnlocked: 1, equipped: {} },
      Lada: { level: 1, xp: 0, talentsUnlocked: 1, equipped: {} },
      Vereteynik: { level: 1, xp: 0, talentsUnlocked: 1, equipped: {} },
      Dobrynya: { level: 1, xp: 0, talentsUnlocked: 1, equipped: {} },
      Malusha: { level: 1, xp: 0, talentsUnlocked: 1, equipped: {} },
    },
    ownedGearIds: [],
    druzhinaRoster: DRUZHINA_RECRUITS_10.map((r) => ({
      id: r.id,
      tier: 'opolchenets',
      alive: true,
      chaptersSurvived: 0,
    })),
    bestiarySeen: ['voivode', 'ratnik', 'luchnik', 'kholop', 'navka', 'upyr'],
    bestiaryKills: {},
    easterEggsFound: [],
    velesRotationIndex: 0,
    ironmanMode: false,
    marchChoices: {},
    marchEncountersDone: [],
    completedMirrorMissions: [],
    completedEpicCampaigns: [],
    activeOaths: [],
  };
}

export function recomputeUnlockedChapters(completed: ChapterId[]): ChapterId[] {
  const done = new Set<ChapterId>(completed);
  const unlocked = new Set<ChapterId>([1]);
  if (done.has(1)) unlocked.add(2);
  if (done.has(2)) unlocked.add(3);
  if (done.has(3)) unlocked.add(4);
  if (done.has(4)) unlocked.add(5);
  // Non-linear Act II: completing Ch.5 opens BOTH Ch.6 and Ch.7
  if (done.has(5)) {
    unlocked.add(6);
    unlocked.add(7);
  }
  // Completing BOTH Ch.6 and Ch.7 opens Ch.8
  if (done.has(6) && done.has(7)) {
    unlocked.add(8);
  }
  if (done.has(8)) unlocked.add(9);
  if (done.has(9)) unlocked.add(10);
  if (done.has(10)) unlocked.add(11);
  if (done.has(11)) unlocked.add(12);
  // Act IV · Подземная Навь (13-16)
  if (done.has(12)) unlocked.add(13);
  if (done.has(13)) unlocked.add(14);
  if (done.has(14)) unlocked.add(15);
  if (done.has(15)) unlocked.add(16);
  return Array.from(unlocked).sort((a, b) => a - b) as ChapterId[];
}

export function loadCampaignMeta(): CampaignMetaState {
  const base = createDefaultCampaignMeta();
  if (typeof window === 'undefined') return base;
  try {
    const raw = window.localStorage.getItem(META_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<CampaignMetaState>;
    const completed = Array.isArray(parsed.completedChapters) ? parsed.completedChapters : [];
    return {
      ...base,
      ...parsed,
      stoyankaLevels: { ...base.stoyankaLevels, ...(parsed.stoyankaLevels ?? {}) },
      heroes: { ...base.heroes, ...(parsed.heroes ?? {}) },
      completedChapters: completed,
      unlockedChapters: recomputeUnlockedChapters(completed),
      druzhinaRoster:
        Array.isArray(parsed.druzhinaRoster) && parsed.druzhinaRoster.length === 10
          ? parsed.druzhinaRoster
          : base.druzhinaRoster,
      ownedGearIds: Array.isArray(parsed.ownedGearIds) ? parsed.ownedGearIds : [],
      bestiarySeen: Array.isArray(parsed.bestiarySeen) ? parsed.bestiarySeen : base.bestiarySeen,
      bestiaryKills: parsed.bestiaryKills ?? {},
      easterEggsFound: Array.isArray(parsed.easterEggsFound) ? parsed.easterEggsFound : [],
      trialsCompleted: Array.isArray(parsed.trialsCompleted) ? parsed.trialsCompleted : [],
      ch7BossOrder: Array.isArray(parsed.ch7BossOrder) ? parsed.ch7BossOrder : [],
      marchChoices: parsed.marchChoices && typeof parsed.marchChoices === 'object' ? parsed.marchChoices : {},
      marchEncountersDone: Array.isArray(parsed.marchEncountersDone) ? parsed.marchEncountersDone : [],
      completedMirrorMissions: Array.isArray(parsed.completedMirrorMissions) ? parsed.completedMirrorMissions : [],
      completedEpicCampaigns: Array.isArray(parsed.completedEpicCampaigns) ? parsed.completedEpicCampaigns : [],
      activeOaths: Array.isArray(parsed.activeOaths) ? parsed.activeOaths : [],
    };
  } catch {
    return base;
  }
}

export function saveCampaignMeta(meta: CampaignMetaState): CampaignMetaState {
  const next: CampaignMetaState = {
    ...meta,
    unlockedChapters: recomputeUnlockedChapters(meta.completedChapters),
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(META_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

export function upgradeStoyankaBuilding(
  meta: CampaignMetaState,
  buildingId: StoyankaBuildingId,
): { ok: boolean; meta: CampaignMetaState; reason?: string } {
  const currentLvl = meta.stoyankaLevels[buildingId] ?? 0;
  if (currentLvl >= 3) return { ok: false, meta, reason: 'Максимальный уровень (3)' };
  const def = STOYANKA_BY_ID.get(buildingId);
  if (!def) return { ok: false, meta, reason: 'Неизвестная постройка' };
  const cost = def.costs[currentLvl as 0 | 1 | 2] ?? 0;
  if (meta.campaignGold < cost) return { ok: false, meta, reason: 'Недостаточно золота кампании' };

  const updated: CampaignMetaState = {
    ...meta,
    campaignGold: meta.campaignGold - cost,
    stoyankaLevels: {
      ...meta.stoyankaLevels,
      [buildingId]: (currentLvl + 1) as 0 | 1 | 2 | 3,
    },
  };
  return { ok: true, meta: saveCampaignMeta(updated) };
}

export function buyVelesGear(
  meta: CampaignMetaState,
  gearId: string,
): { ok: boolean; meta: CampaignMetaState; reason?: string } {
  if (meta.ownedGearIds.includes(gearId)) {
    return { ok: false, meta, reason: 'Уже в сундуке дружины' };
  }
  const item = GEAR_BY_ID.get(gearId);
  if (!item) return { ok: false, meta, reason: 'Предмет не найден' };
  if (meta.campaignGold < item.costGold) {
    return { ok: false, meta, reason: 'Недостаточно золота' };
  }
  const updated: CampaignMetaState = {
    ...meta,
    campaignGold: meta.campaignGold - item.costGold,
    ownedGearIds: [...meta.ownedGearIds, gearId],
    velesRotationIndex: meta.velesRotationIndex + 1,
  };
  return { ok: true, meta: saveCampaignMeta(updated) };
}

export function equipHeroGear(
  meta: CampaignMetaState,
  heroKey: HeroKey,
  gearId: string,
): { ok: boolean; meta: CampaignMetaState; reason?: string } {
  if (!meta.ownedGearIds.includes(gearId)) {
    return { ok: false, meta, reason: 'Сначала получите предмет' };
  }
  const item = GEAR_BY_ID.get(gearId);
  if (!item) return { ok: false, meta, reason: 'Неизвестный предмет' };
  const hero = meta.heroes[heroKey];
  const updated: CampaignMetaState = {
    ...meta,
    heroes: {
      ...meta.heroes,
      [heroKey]: {
        ...hero,
        equipped: {
          ...hero.equipped,
          [item.slot]: gearId,
        },
      },
    },
  };
  return { ok: true, meta: saveCampaignMeta(updated) };
}

export function unlockHeroTalent(
  meta: CampaignMetaState,
  heroKey: HeroKey,
): { ok: boolean; meta: CampaignMetaState; reason?: string } {
  const hero = meta.heroes[heroKey];
  if (hero.talentsUnlocked >= META.talentNodes) {
    return { ok: false, meta, reason: 'Все 12 узлов открыты' };
  }
  const cost = 45 + hero.talentsUnlocked * 15;
  if (meta.campaignGold < cost) {
    return { ok: false, meta, reason: 'Недостаточно золота кампании' };
  }
  const nextTalents = hero.talentsUnlocked + 1;
  const nextLvl = Math.min(META.heroesMaxLevel, Math.max(hero.level, Math.ceil((nextTalents / 12) * META.heroesMaxLevel)));
  const updated: CampaignMetaState = {
    ...meta,
    campaignGold: meta.campaignGold - cost,
    heroes: {
      ...meta.heroes,
      [heroKey]: {
        ...hero,
        level: nextLvl,
        talentsUnlocked: nextTalents,
      },
    },
  };
  return { ok: true, meta: saveCampaignMeta(updated) };
}

export function promoteDruzhinaRecruit(
  meta: CampaignMetaState,
  recruitId: string,
): { ok: boolean; meta: CampaignMetaState; reason?: string } {
  const idx = meta.druzhinaRoster.findIndex((r) => r.id === recruitId);
  if (idx < 0) return { ok: false, meta, reason: 'Рекрут не найден' };
  const rec = meta.druzhinaRoster[idx];
  if (!rec.alive) return { ok: false, meta, reason: 'Пал в Железной Воле' };
  if (rec.tier === 'boyarin') return { ok: false, meta, reason: 'Боярский чин уже достигнут' };

  const cost = rec.tier === 'opolchenets' ? 90 : 180;
  if (meta.campaignGold < cost) return { ok: false, meta, reason: 'Недостаточно золота' };

  const nextTier: DruzhinaTier = rec.tier === 'opolchenets' ? 'vityaz' : 'boyarin';
  const nextRoster = [...meta.druzhinaRoster];
  nextRoster[idx] = { ...rec, tier: nextTier };
  const updated: CampaignMetaState = {
    ...meta,
    campaignGold: meta.campaignGold - cost,
    druzhinaRoster: nextRoster,
  };
  return { ok: true, meta: saveCampaignMeta(updated) };
}

export interface ChapterVictoryPayload {
  chapter: ChapterId;
  mode?: GameMode;
  trialId?: string | null;
  refugeesSaved?: number;
  vodyanoyKilled?: boolean;
  ch7KilledBosses?: UnitKind[];
  ch10Path?: Ch10Path | null;
  act2Bonus?: Act2Bonus | null;
  goldEarned?: number;
  seenUnitKinds?: UnitKind[];
  slainByKind?: Partial<Record<UnitKind, number>>;
  discoveredEggs?: string[];
  waveReached?: number;
  dailySeedKey?: string;
}

const CHAPTER_LEGACY_GEAR: Partial<Record<ChapterId, string>> = {
  1: 'gear_leshy_ward',
  2: 'gear_volkhov_hook',
  3: 'gear_frost_shawl',
  4: 'gear_taint_ward',
  5: 'gear_mokosh_spindle',
  6: 'gear_posad_shield',
  7: 'gear_mokosh_banner_shard',
  8: 'gear_poloz_eye',
  9: 'gear_bone_heart',
  11: 'gear_gostomysl_crown',
  13: 'gear_cavern_lantern',
  14: 'gear_poloz_fang',
  15: 'gear_marena_shard',
  16: 'gear_source_crown',
};

export function recordChapterVictory(
  meta: CampaignMetaState,
  payload: ChapterVictoryPayload,
): CampaignMetaState {
  const next: CampaignMetaState = {
    ...meta,
    completedChapters: [...meta.completedChapters],
    stoyankaLevels: { ...meta.stoyankaLevels },
    ownedGearIds: [...meta.ownedGearIds],
    bestiarySeen: [...meta.bestiarySeen],
    bestiaryKills: { ...meta.bestiaryKills },
    easterEggsFound: [...meta.easterEggsFound],
    trialsCompleted: [...meta.trialsCompleted],
    heroes: { ...meta.heroes },
    druzhinaRoster: meta.druzhinaRoster.map((r) => ({ ...r })),
    dailySeedScores: { ...meta.dailySeedScores },
  };

  const oathMult = 1 + aggregateOathModifiers(next.activeOaths).goldBonusMult;

  if (payload.mode === 'trial' && payload.trialId) {
    if (!next.trialsCompleted.includes(payload.trialId)) {
      next.trialsCompleted.push(payload.trialId);
    }
    next.campaignGold += Math.round(220 * oathMult);
  } else if (payload.mode === 'endless') {
    const wave = payload.waveReached ?? 0;
    next.endlessBestWave = Math.max(next.endlessBestWave, wave);
    if (payload.dailySeedKey) {
      next.dailySeedScores[payload.dailySeedKey] = Math.max(
        next.dailySeedScores[payload.dailySeedKey] ?? 0,
        wave,
      );
    }
    next.campaignGold += Math.round((60 + wave * 25) * oathMult);
  } else if (payload.mode === 'mirror' || payload.mode === 'epic') {
    next.campaignGold += Math.round((payload.goldEarned ?? 220) * oathMult);
  } else {
    if (!next.completedChapters.includes(payload.chapter)) {
      next.completedChapters.push(payload.chapter);
    }
    next.campaignGold += Math.round((payload.goldEarned ?? (140 + payload.chapter * 35)) * oathMult);

    // Chapter Legacy unlocks on Stoyanka
    if (payload.chapter === 1 && next.stoyankaLevels.kuznya < 1) next.stoyankaLevels.kuznya = 1;
    if (payload.chapter === 2 && next.stoyankaLevels.ambar < 1) next.stoyankaLevels.ambar = 1;
    if (payload.chapter === 3 && next.stoyankaLevels.trapeznaya < 1) next.stoyankaLevels.trapeznaya = 1;
    if (payload.chapter === 4 && next.stoyankaLevels.kapishche < 1) next.stoyankaLevels.kapishche = 1;
    if (payload.chapter === 6 && next.stoyankaLevels.gridnitsa < 2) next.stoyankaLevels.gridnitsa = 2;
    if (payload.chapter === 8 && next.stoyankaLevels.izba < 2) next.stoyankaLevels.izba = 2;

    const legacyGear = CHAPTER_LEGACY_GEAR[payload.chapter];
    if (legacyGear && !next.ownedGearIds.includes(legacyGear)) {
      next.ownedGearIds.push(legacyGear);
    }
    if (payload.chapter === 7) {
      for (const extra of ['gear_ash_veil', 'gear_vodyanoy_pearl']) {
        if (!next.ownedGearIds.includes(extra)) next.ownedGearIds.push(extra);
      }
    }

    if (payload.chapter === 3) {
      next.refugeesFromCh3 = Math.max(next.refugeesFromCh3, payload.refugeesSaved ?? 0);
    }
    if (payload.chapter === 6) {
      next.refugeesFromCh6 = Math.max(next.refugeesFromCh6, payload.refugeesSaved ?? 0);
      if (payload.vodyanoyKilled) next.vodyanoyKilledInCh6 = true;
    }
    if (payload.chapter === 7 && payload.ch7KilledBosses && payload.ch7KilledBosses.length > 0) {
      next.ch7BossOrder = [...payload.ch7KilledBosses];
    }
    if (payload.act2Bonus) next.act2Bonus = payload.act2Bonus;
    if (payload.ch10Path) next.ch10Path = payload.ch10Path;

    if (payload.chapter === 12) {
      next.endingSeen = payload.ch10Path ?? next.ch10Path ?? 'homeland';
      next.skazUnlocked = true;
      next.endlessUnlocked = true;
      next.ngPlusUnlocked = true;
      if (!next.easterEggsFound.includes('egg_skaz_voevode')) {
        next.easterEggsFound.push('egg_skaz_voevode');
      }
    }

    // Advance active chapter heroes XP & Druzhina survival count
    const chSpec = CHAPTER_BY_ID.get(payload.chapter);
    if (chSpec) {
      for (const hName of chSpec.heroes) {
        const hk = hName as HeroKey;
        const hero = next.heroes[hk];
        if (hero && hero.level < META.heroesMaxLevel) {
          hero.level = Math.min(META.heroesMaxLevel, hero.level + 1);
          hero.talentsUnlocked = Math.min(META.talentNodes, hero.talentsUnlocked + 1);
        }
      }
    }
    for (const r of next.druzhinaRoster) {
      if (r.alive) r.chaptersSurvived += 1;
    }
  }

  for (const kind of payload.seenUnitKinds ?? []) {
    if (!next.bestiarySeen.includes(kind)) next.bestiarySeen.push(kind);
  }
  const slain = payload.slainByKind;
  if (slain) {
    for (const k in slain) {
      const uk = k as UnitKind;
      next.bestiaryKills[uk] = (next.bestiaryKills[uk] ?? 0) + (slain[uk] ?? 0);
    }
  }
  for (const egg of payload.discoveredEggs ?? []) {
    if (!next.easterEggsFound.includes(egg)) next.easterEggsFound.push(egg);
  }

  next.velesRotationIndex += 1;
  return saveCampaignMeta(next);
}

export function getCh7SurvivingBosses(meta: CampaignMetaState): UnitKind[] {
  const allThree: UnitKind[] = [
    'boss_mokosh',
    'boss_kikimora_pepelnaya',
    meta.vodyanoyKilledInCh6 ? 'boss_poloz' : 'boss_vodyanoy',
  ];
  const killed = new Set(meta.ch7BossOrder ?? []);
  const surviving = allThree.filter((k) => !killed.has(k));
  // If player killed all 3 in Ch.7, Ch.11 wave 5 spawns boss_mokosh by spec; if some skipped, survivors arrive!
  return surviving;
}

export function buildRuntimeModifiers(
  meta: CampaignMetaState,
  opts?: {
    trialId?: string | null;
    endlessSeed?: number;
    ngPlusActive?: boolean;
    mirrorMissionId?: MirrorMissionId | null;
    epicCampaignId?: EpicCampaignId | null;
    oaths?: OathId[];
  },
): CampaignRuntimeModifiers {
  const gridLvl = meta.stoyankaLevels.gridnitsa ?? 0;
  const kuzLvl = meta.stoyankaLevels.kuznya ?? 0;
  const kapLvl = meta.stoyankaLevels.kapishche ?? 0;
  const trapLvl = meta.stoyankaLevels.trapeznaya ?? 0;
  const ambLvl = meta.stoyankaLevels.ambar ?? 0;
  const izbaLvl = meta.stoyankaLevels.izba ?? 0;

  return {
    stoyankaDamageMult: 1 + (META.kuznya.damageBonus[kuzLvl] ?? 0),
    stoyankaFaithRateMult: META.kapishche.faithBonus[kapLvl] ?? 1,
    stoyankaTimberMult: 1 + (META.ambar.timberBonus[ambLvl] ?? 0),
    stoyankaVisionMult: META.izba.visionBonus[izbaLvl] ?? 0,
    stoyankaSupplyBonus:
      (META.gridnitsa.supplyBonus[gridLvl] ?? 0) +
      (META.trapeznaya.refugeeSupply[trapLvl] ?? 0) +
      (meta.refugeesFromCh3 >= 12 ? 2 : 0),
    act2Bonus: meta.act2Bonus,
    vodyanoyKilledInCh6: meta.vodyanoyKilledInCh6,
    ch7SurvivingBosses: getCh7SurvivingBosses(meta),
    ch10Path: meta.ch10Path,
    savedRefugeesTotal: (meta.refugeesFromCh3 ?? 0) + (meta.refugeesFromCh6 ?? 0),
    ngPlusActive: opts?.ngPlusActive ?? meta.ngPlusActive,
    trialId: opts?.trialId ?? null,
    endlessSeed: opts?.endlessSeed,
    marchBonuses: aggregateMarchBonuses(meta.marchChoices, meta.marchEncountersDone),
    activeOaths: opts?.oaths ?? meta.activeOaths ?? [],
    mirrorMissionId: opts?.mirrorMissionId ?? undefined,
    epicCampaignId: opts?.epicCampaignId ?? undefined,
  };
}

export function selectMarchBranch(
  meta: CampaignMetaState,
  actId: MarchActId,
  branchId: MarchBranchId,
): CampaignMetaState {
  const next: CampaignMetaState = {
    ...meta,
    marchChoices: {
      ...meta.marchChoices,
      [actId]: branchId,
    },
  };
  return saveCampaignMeta(next);
}

export function triggerNextMarchEncounter(
  meta: CampaignMetaState,
  encounterId?: MarchEncounterId,
): { meta: CampaignMetaState; resolved: MarchEncounterId | null; goldGranted: number } {
  const nextEnc =
    encounterId ??
    MARCH_ENCOUNTERS.find((e) => !meta.marchEncountersDone.includes(e.id))?.id ??
    null;
  if (!nextEnc || meta.marchEncountersDone.includes(nextEnc)) {
    return { meta, resolved: null, goldGranted: 0 };
  }
  const encDef = MARCH_ENCOUNTERS.find((e) => e.id === nextEnc);
  const goldGranted = encDef ? 120 : 80;
  const next: CampaignMetaState = {
    ...meta,
    campaignGold: meta.campaignGold + goldGranted,
    marchEncountersDone: [...meta.marchEncountersDone, nextEnc],
  };
  return { meta: saveCampaignMeta(next), resolved: nextEnc, goldGranted };
}

export function toggleOath(meta: CampaignMetaState, oathId: OathId): CampaignMetaState {
  const current = meta.activeOaths ?? [];
  const nextOaths = current.includes(oathId)
    ? current.filter((o) => o !== oathId)
    : [...current, oathId];
  return saveCampaignMeta({ ...meta, activeOaths: nextOaths });
}

export function recordMirrorVictory(
  meta: CampaignMetaState,
  missionId: MirrorMissionId,
  rewardGold: number,
): CampaignMetaState {
  const oathMult = 1 + aggregateOathModifiers(meta.activeOaths ?? []).goldBonusMult;
  const done = meta.completedMirrorMissions ?? [];
  const next: CampaignMetaState = {
    ...meta,
    campaignGold: meta.campaignGold + Math.round(rewardGold * oathMult),
    completedMirrorMissions: done.includes(missionId) ? done : [...done, missionId],
  };
  return saveCampaignMeta(next);
}

export function recordEpicVictory(
  meta: CampaignMetaState,
  epicId: EpicCampaignId,
  rewardGold: number,
): CampaignMetaState {
  const oathMult = 1 + aggregateOathModifiers(meta.activeOaths ?? []).goldBonusMult;
  const done = meta.completedEpicCampaigns ?? [];
  const next: CampaignMetaState = {
    ...meta,
    campaignGold: meta.campaignGold + Math.round(rewardGold * oathMult),
    completedEpicCampaigns: done.includes(epicId) ? done : [...done, epicId],
  };
  return saveCampaignMeta(next);
}
