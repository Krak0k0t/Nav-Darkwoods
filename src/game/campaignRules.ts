import { ChapterMapLayout } from './biomes';
import { CHAPTERS, SCENARIO_DIALOGUES } from './campaignData';
import { aggregateOathModifiers, getEpicCampaign, getMirrorMission } from './expansions';
import { updateFogOfWar } from './fog';
import {
  BuildingEntity,
  BuildingKind,
  ChapterId,
  Faction,
  QuestId,
  QuestState,
  UnitEntity,
  UnitKind,
  WorldState,
} from './types';

export interface CampaignStepHelpers {
  createUnit: (
    world: WorldState,
    kind: UnitKind,
    x: number,
    z: number,
    order?: UnitEntity['order'],
    factionOverride?: Faction,
  ) => UnitEntity;
  createBuilding: (
    world: WorldState,
    kind: BuildingKind,
    x: number,
    z: number,
    factionOverride?: Faction,
  ) => BuildingEntity;
  applyDamageToUnit: (
    world: WorldState,
    target: UnitEntity,
    rawDamage: number,
    heavy?: boolean,
    attacker?: UnitEntity,
  ) => void;
  applyDamageToBuilding: (world: WorldState, b: BuildingEntity, rawDamage: number) => void;
  advanceQuest: (world: WorldState, questId: QuestId, delta: number, x: number, z: number) => void;
}

export function grantFaith(world: WorldState, amount: number): void {
  if (amount <= 0) return;
  const stoyankaMult = world.campaignModifiers?.stoyankaFaithRateMult ?? 1;
  const marchFaith = world.campaignModifiers?.marchBonuses?.faithRateBonus ?? 0;
  const oathFaith = aggregateOathModifiers(world.oaths ?? world.campaignModifiers?.activeOaths).faithRateBonus;
  const mult = Math.max(0.5, stoyankaMult + marchFaith + oathFaith);
  world.faith = Math.min(world.maxFaith, world.faith + Math.round(amount * mult));
}

export function pushDialogueBeat(world: WorldState, beatKey: string): void {
  if (!world.scenarioBeatsShown) world.scenarioBeatsShown = [];
  if (world.scenarioBeatsShown.includes(beatKey)) return;
  world.scenarioBeatsShown.push(beatKey);

  const lines = SCENARIO_DIALOGUES[beatKey];
  if (lines && lines.length > 0) {
    if (!world.activeDialogues) world.activeDialogues = [];
    for (let i = 0; i < lines.length; i++) {
      world.activeDialogues.push({
        id: `${beatKey}_${i}_${Math.round(world.elapsed * 10)}`,
        speaker: lines[i].speaker,
        text: lines[i].text,
        remaining: 4.8 + i * 2.2,
      });
    }
    if (world.activeDialogues.length > 4) {
      world.activeDialogues = world.activeDialogues.slice(-4);
    }
  }

  world.events.push({
    type: 'scenario_beat',
    x: 0,
    z: 0,
    faction: 'player',
    label: beatKey,
  });
}

export function discoverEasterEgg(world: WorldState, eggId: string, x = 0, z = 0): boolean {
  if (!world.discoveredEggs) world.discoveredEggs = [];
  if (world.discoveredEggs.includes(eggId)) return false;
  world.discoveredEggs.push(eggId);
  world.events.push({
    type: 'scenario_beat',
    x,
    z,
    faction: 'player',
    label: eggId,
  });
  return true;
}

function countNeutralSacredStones(layout: ChapterMapLayout): number {
  let count = 0;
  for (const sb of layout.specialBuildings ?? []) {
    if (sb.kind === 'sacred_stone' && sb.faction !== 'player') count += 1;
  }
  return count > 0 ? count : 2;
}

const CH2_BRIDGES = [
  { x: -10, z: 2.5 },
  { x: 10, z: -2.5 },
] as const;

const _sacredStonesScratch: BuildingEntity[] = [];
const _rescuableScratch: UnitEntity[] = [];

export function buildChapterQuests(
  chapter: ChapterId,
  layout: ChapterMapLayout,
  track: WorldState['campaignTrack'] = 'druzhina',
): QuestState[] {
  if (track === 'mirror') {
    return [
      { id: 'mirror_razed', title: 'Сокрушить заставы Дружины', progress: 0, target: Math.max(1, layout.monoliths.length), completed: false, rewardGold: 260, rewardWood: 140, rewardXp: 160 },
      { id: 'beacons', title: 'Осквернить маяки', progress: 0, target: layout.mayaks.length, completed: false, rewardGold: 180, rewardWood: 100, rewardXp: 110, rewardFaith: 30 },
      { id: 'hunt_nav', title: 'Истребить дозорных Яви', progress: 0, target: 16, completed: false, rewardGold: 220, rewardWood: 100, rewardXp: 120 },
    ];
  }
  if (track === 'epic') {
    return [
      { id: 'epic_fords', title: 'Этап I · Удержать броды', progress: 0, target: 1, completed: false, rewardGold: 200, rewardWood: 120, rewardXp: 120, rewardFaith: 25 },
      { id: 'epic_outposts', title: 'Этап II · Прорвать заставы', progress: 0, target: Math.max(1, layout.kurgans.length), completed: false, rewardGold: 260, rewardWood: 150, rewardXp: 160, rewardFaith: 35 },
      { id: 'epic_fortress', title: 'Этап III · Осада Великой Твердыни', progress: 0, target: 1, completed: false, rewardGold: 420, rewardWood: 220, rewardXp: 240, rewardFaith: 50 },
    ];
  }
  if (chapter === 2) {
    return [
      { id: 'beacons', title: 'Маяки Дозора', progress: 0, target: layout.mayaks.length, completed: false, rewardGold: 160, rewardWood: 100, rewardXp: 90, rewardFaith: 30 },
      { id: 'kurgan_purge', title: 'Очистить курганы', progress: 0, target: layout.kurgans.length, completed: false, rewardGold: 220, rewardWood: 120, rewardXp: 130 },
      { id: 'hunt_nav', title: 'Охота', progress: 0, target: 20, completed: false, rewardGold: 300, rewardWood: 90, rewardXp: 110 },
      { id: 'fishermen', title: 'Спасти рыбаков', progress: 0, target: 4, completed: false, rewardGold: 150, rewardWood: 80, rewardXp: 100, rewardFaith: 15 },
      { id: 'frontier_stones', title: 'Заставы Порубежья', progress: 0, target: countNeutralSacredStones(layout), completed: false, rewardGold: 180, rewardWood: 95, rewardXp: 110, rewardFaith: 25 },
      { id: 'shadow_patrol', title: 'Теневые дозоры Нави', progress: 0, target: 3, completed: false, rewardGold: 170, rewardWood: 90, rewardXp: 115, rewardFaith: 15 },
    ];
  }
  if (chapter === 3) {
    return [
      { id: 'caravans', title: 'Доставить обозы', progress: 0, target: 3, completed: false, rewardGold: 180, rewardWood: 120, rewardXp: 120 },
      { id: 'refugees', title: 'Спасти беженцев', progress: 0, target: 12, completed: false, rewardGold: 160, rewardWood: 80, rewardXp: 140 },
      { id: 'beacons', title: 'Маяк', progress: 0, target: layout.mayaks.length, completed: false, rewardGold: 120, rewardWood: 70, rewardXp: 80, rewardFaith: 20 },
      { id: 'hunt_nav', title: 'Охота', progress: 0, target: 10, completed: false, rewardGold: 200, rewardWood: 70, rewardXp: 100 },
      { id: 'shadow_patrol', title: 'Теневые дозоры Нави', progress: 0, target: 3, completed: false, rewardGold: 175, rewardWood: 90, rewardXp: 115, rewardFaith: 15 },
    ];
  }
  if (chapter === 4) {
    return [
      { id: 'beacons', title: 'Маяки', progress: 0, target: layout.mayaks.length, completed: false, rewardGold: 180, rewardWood: 100, rewardXp: 100, rewardFaith: 30 },
      { id: 'kurgan_purge', title: 'Курганы', progress: 0, target: layout.kurgans.length, completed: false, rewardGold: 240, rewardWood: 130, rewardXp: 140 },
      { id: 'burn_taint', title: 'Выжечь порчу', progress: 0, target: 8, completed: false, rewardGold: 210, rewardWood: 100, rewardXp: 140, rewardFaith: 25 },
      { id: 'hunt_nav', title: 'Охота', progress: 0, target: 25, completed: false, rewardGold: 220, rewardWood: 90, rewardXp: 120 },
    ];
  }
  if (chapter === 5) {
    return [
      { id: 'beacons', title: 'Маяки', progress: 0, target: layout.mayaks.length, completed: false, rewardGold: 180, rewardWood: 100, rewardXp: 100, rewardFaith: 30 },
      { id: 'kurgan_purge', title: 'Курганы', progress: 0, target: layout.kurgans.length, completed: false, rewardGold: 240, rewardWood: 120, rewardXp: 130 },
      { id: 'hunt_nav', title: 'Охота', progress: 0, target: 20, completed: false, rewardGold: 300, rewardWood: 100, rewardXp: 120 },
      { id: 'tear_banners', title: 'Сорвать хоругви', progress: 0, target: 3, completed: false, rewardGold: 220, rewardWood: 110, rewardXp: 140, rewardFaith: 20 },
      { id: 'frontier_stones', title: 'Заставы Порубежья', progress: 0, target: countNeutralSacredStones(layout), completed: false, rewardGold: 190, rewardWood: 100, rewardXp: 120, rewardFaith: 25 },
      { id: 'shadow_patrol', title: 'Теневые дозоры Нави', progress: 0, target: 4, completed: false, rewardGold: 195, rewardWood: 100, rewardXp: 125, rewardFaith: 20 },
    ];
  }
  if (chapter === 6) {
    return [
      { id: 'rebuild_walls', title: 'Отстроить стены', progress: 0, target: 3, completed: false, rewardGold: 220, rewardWood: 150, rewardXp: 130 },
      { id: 'beacons', title: 'Маяки', progress: 0, target: layout.mayaks.length, completed: false, rewardGold: 180, rewardWood: 100, rewardXp: 110, rewardFaith: 30 },
      { id: 'hunt_nav', title: 'Охота', progress: 0, target: 20, completed: false, rewardGold: 300, rewardWood: 100, rewardXp: 120 },
      { id: 'refugees', title: 'Спасённые жители', progress: 0, target: 10, completed: false, rewardGold: 200, rewardWood: 100, rewardXp: 150 },
      { id: 'frontier_stones', title: 'Заставы Порубежья', progress: 0, target: countNeutralSacredStones(layout), completed: false, rewardGold: 200, rewardWood: 110, rewardXp: 125, rewardFaith: 25 },
    ];
  }
  if (chapter === 7) {
    return [
      { id: 'minibosses', title: 'Мини-боссы', progress: 0, target: 3, completed: false, rewardGold: 300, rewardWood: 150, rewardXp: 180 },
      { id: 'beacons', title: 'Маяки', progress: 0, target: layout.mayaks.length, completed: false, rewardGold: 200, rewardWood: 120, rewardXp: 120, rewardFaith: 45 },
      { id: 'hunt_nav', title: 'Охота', progress: 0, target: 25, completed: false, rewardGold: 350, rewardWood: 120, rewardXp: 130 },
      { id: 'sacred_stones', title: 'Священные камни', progress: 0, target: 4, completed: false, rewardGold: 200, rewardWood: 100, rewardXp: 120, rewardFaith: 40 },
    ];
  }
  if (chapter === 8) {
    return [
      { id: 'convoy_relics', title: 'Реликвии из обоза', progress: 0, target: 6, completed: false, rewardGold: 240, rewardWood: 120, rewardXp: 150 },
      { id: 'escort_convoy', title: 'Свой обоз цел', progress: 0, target: 1, completed: false, rewardGold: 260, rewardWood: 140, rewardXp: 160 },
      { id: 'hunt_nav', title: 'Охота', progress: 0, target: 20, completed: false, rewardGold: 300, rewardWood: 100, rewardXp: 120 },
      { id: 'beacons', title: 'Маяк', progress: 0, target: layout.mayaks.length, completed: false, rewardGold: 160, rewardWood: 80, rewardXp: 90, rewardFaith: 20 },
      { id: 'shadow_patrol', title: 'Теневые дозоры Нави', progress: 0, target: 5, completed: false, rewardGold: 230, rewardWood: 110, rewardXp: 135, rewardFaith: 20 },
    ];
  }
  if (chapter === 9) {
    return [
      { id: 'beacons', title: 'Маяки', progress: 0, target: layout.mayaks.length, completed: false, rewardGold: 200, rewardWood: 100, rewardXp: 120, rewardFaith: 30 },
      { id: 'kurgan_purge', title: 'Курганы', progress: 0, target: layout.kurgans.length, completed: false, rewardGold: 280, rewardWood: 140, rewardXp: 150 },
      { id: 'hunt_nav', title: 'Охота', progress: 0, target: 25, completed: false, rewardGold: 400, rewardWood: 120, rewardXp: 140 },
      { id: 'break_roots', title: 'Сломать корни', progress: 0, target: 10, completed: false, rewardGold: 250, rewardWood: 120, rewardXp: 150 },
    ];
  }
  if (chapter === 10) {
    return [{ id: 'choose_path', title: 'Выбрать путь', progress: 0, target: 1, completed: false, rewardGold: 0, rewardWood: 0, rewardXp: 0 }];
  }
  if (chapter === 11) {
    return [
      { id: 'ring_bell', title: 'Колокол ополчения', progress: 0, target: 1, completed: false, rewardGold: 250, rewardWood: 150, rewardXp: 140 },
      { id: 'beacons', title: 'Маяки', progress: 0, target: layout.mayaks.length, completed: false, rewardGold: 240, rewardWood: 120, rewardXp: 140, rewardFaith: 60 },
      { id: 'kurgan_purge', title: 'Курганы', progress: 0, target: layout.kurgans.length, completed: false, rewardGold: 300, rewardWood: 160, rewardXp: 160 },
      { id: 'hunt_nav', title: 'Охота', progress: 0, target: 30, completed: false, rewardGold: 350, rewardWood: 150, rewardXp: 160 },
      { id: 'frontier_stones', title: 'Заставы Порубежья', progress: 0, target: countNeutralSacredStones(layout), completed: false, rewardGold: 240, rewardWood: 120, rewardXp: 140, rewardFaith: 35 },
      { id: 'shadow_patrol', title: 'Теневые дозоры Нави', progress: 0, target: 6, completed: false, rewardGold: 250, rewardWood: 130, rewardXp: 150, rewardFaith: 25 },
    ];
  }
  if (chapter === 12) {
    return [
      { id: 'ritual_circle', title: 'Держать круг ритуала', progress: 0, target: 1, completed: false, rewardGold: 500, rewardWood: 300, rewardXp: 300, rewardFaith: 80 },
      { id: 'beacons', title: 'Маяки', progress: 0, target: layout.mayaks.length, completed: false, rewardGold: 220, rewardWood: 120, rewardXp: 120, rewardFaith: 40 },
      { id: 'kurgan_purge', title: 'Курганы', progress: 0, target: layout.kurgans.length, completed: false, rewardGold: 260, rewardWood: 140, rewardXp: 140 },
      { id: 'hunt_nav', title: 'Охота', progress: 0, target: 25, completed: false, rewardGold: 300, rewardWood: 120, rewardXp: 140 },
      { id: 'frontier_stones', title: 'Заставы Порубежья', progress: 0, target: countNeutralSacredStones(layout), completed: false, rewardGold: 260, rewardWood: 140, rewardXp: 150, rewardFaith: 40 },
    ];
  }
  if (chapter === 13) {
    return [
      { id: 'cave_lanterns', title: 'Светочи подземелья', progress: 0, target: layout.mayaks.length, completed: false, rewardGold: 220, rewardWood: 120, rewardXp: 140, rewardFaith: 45 },
      { id: 'kurgan_purge', title: 'Очистить курганы', progress: 0, target: layout.kurgans.length, completed: false, rewardGold: 280, rewardWood: 140, rewardXp: 160 },
      { id: 'hunt_nav', title: 'Охота во мраке', progress: 0, target: 25, completed: false, rewardGold: 400, rewardWood: 140, rewardXp: 150 },
    ];
  }
  if (chapter === 14) {
    return [
      { id: 'burn_taint', title: 'Выжечь скверну', progress: 0, target: 3, completed: false, rewardGold: 280, rewardWood: 140, rewardXp: 160, rewardFaith: 50 },
      { id: 'cave_lanterns', title: 'Светочи штолен', progress: 0, target: layout.mayaks.length, completed: false, rewardGold: 240, rewardWood: 120, rewardXp: 140, rewardFaith: 35 },
      { id: 'hunt_nav', title: 'Охота', progress: 0, target: 28, completed: false, rewardGold: 360, rewardWood: 140, rewardXp: 160 },
    ];
  }
  if (chapter === 15) {
    return [
      { id: 'sacred_stones', title: 'Заставы Чертогов', progress: 0, target: countNeutralSacredStones(layout), completed: false, rewardGold: 320, rewardWood: 160, rewardXp: 180, rewardFaith: 60 },
      { id: 'tear_banners', title: 'Сорвать хоругвь стражей', progress: 0, target: 1, completed: false, rewardGold: 260, rewardWood: 130, rewardXp: 150, rewardFaith: 30 },
      { id: 'cave_lanterns', title: 'Маяки Чертогов', progress: 0, target: layout.mayaks.length, completed: false, rewardGold: 260, rewardWood: 140, rewardXp: 150, rewardFaith: 40 },
      { id: 'hunt_nav', title: 'Охота', progress: 0, target: 30, completed: false, rewardGold: 400, rewardWood: 150, rewardXp: 170 },
    ];
  }
  if (chapter === 16) {
    return [
      { id: 'seal_caverns', title: 'Запечатать Исток (3 камня)', progress: 0, target: 3, completed: false, rewardGold: 500, rewardWood: 260, rewardXp: 260, rewardFaith: 80 },
      { id: 'cave_lanterns', title: 'Подземные светочи', progress: 0, target: layout.mayaks.length, completed: false, rewardGold: 300, rewardWood: 150, rewardXp: 160, rewardFaith: 45 },
      { id: 'shatter_source', title: 'Сокрушить Око Полоза', progress: 0, target: 1, completed: false, rewardGold: 600, rewardWood: 300, rewardXp: 300, rewardFaith: 80 },
    ];
  }

  // Chapter 1 default quests (compatible with existing Ch.1 tests!)
  return [
    { id: 'beacons', title: 'Маяки Дозора', progress: 0, target: layout.mayaks.length, completed: false, rewardGold: 160, rewardWood: 100, rewardXp: 90, rewardFaith: 20 },
    { id: 'kurgan_purge', title: 'Очистить курганы', progress: 0, target: layout.kurgans.length, completed: false, rewardGold: 220, rewardWood: 120, rewardXp: 130 },
    { id: 'hunt_nav', title: 'Охота в темнолесье', progress: 0, target: 12, completed: false, rewardGold: 200, rewardWood: 80, rewardXp: 100 },
    { id: 'grove_purge', title: 'Элитные витязи Нави', progress: 0, target: Math.max(2, layout.creepCamps.length), completed: false, rewardGold: 185, rewardWood: 95, rewardXp: 120 },
    { id: 'frontier_stones', title: 'Заставы Порубежья', progress: 0, target: countNeutralSacredStones(layout), completed: false, rewardGold: 170, rewardWood: 90, rewardXp: 105, rewardFaith: 20 },
  ];
}

export function initChapterSpecials(
  world: WorldState,
  chapter: ChapterId,
  layout: ChapterMapLayout,
  helpers: Pick<CampaignStepHelpers, 'createUnit' | 'createBuilding'>,
): void {
  // Spawn special map buildings (walls, gates, bell_tower, supply_depot, sacred_stone, taint_patch, banner_mokosh, strelnitsa)
  for (const sb of layout.specialBuildings ?? []) {
    const bld = helpers.createBuilding(world, sb.kind, sb.x, sb.z);
    if (sb.faction) bld.faction = sb.faction;
    if (sb.kind === 'sacred_stone') {
      bld.captured = sb.faction === 'player';
      bld.faction = sb.faction ?? 'neutral';
    }
    world.buildings.push(bld);
  }

  // Act II стены / разведка choice bonus + Ch.10 Homeland path fortifications
  const path = world.campaignModifiers?.ch10Path;
  if (world.campaignModifiers?.act2Bonus === 'walls' && chapter >= 6) {
    for (const b of world.buildings) {
      if (b.faction === 'player' && (b.kind === 'wall' || b.kind === 'detinets' || b.kind === 'vezha' || b.kind === 'strelnitsa')) {
        b.maxHp = Math.round(b.maxHp * 1.25);
        b.hp = b.maxHp;
      }
    }
  }
  if (path === 'homeland' && chapter >= 11) {
    const extraStrel = helpers.createBuilding(world, 'strelnitsa', layout.detinets.x + 8, layout.detinets.z - 8);
    extraStrel.maxHp = Math.round(extraStrel.maxHp * 1.25);
    extraStrel.hp = extraStrel.maxHp;
    world.buildings.push(extraStrel);
    for (const b of world.buildings) {
      if (b.faction === 'player') {
        b.maxHp = Math.round(b.maxHp * 1.25);
        b.hp = b.maxHp;
      }
    }
  }

  // Chapter 2 fishermen & ice counter
  if (chapter === 2) {
    world.iceCrossingsLeft = 2;
    for (const fs of layout.fishermanSpots ?? []) {
      const f = helpers.createUnit(world, 'refugee', fs.x, fs.z, { type: 'idle' });
      f.aiRole = 'fisherman';
      world.units.push(f);
    }
  }

  // Chapter 3 provisions & refugees
  if (chapter === 3) {
    world.provisions = 65;
    world.maxProvisions = 120;
    world.blizzardTimer = 90;
    for (const rs of layout.refugeeSpots ?? []) {
      const r = helpers.createUnit(world, 'refugee', rs.x, rs.z, { type: 'idle' });
      r.aiRole = 'refugee';
      world.units.push(r);
    }
  }

  // Chapter 4 Night mode
  if (chapter === 4 || world.campaignModifiers?.trialId === 'trial_eternal_night' || world.campaignModifiers?.trialId === 'trial_swamp_hunt') {
    world.isNight = true;
  }
  if (world.campaignModifiers?.trialId === 'trial_frost_storm') {
    world.blizzardActive = true;
  }

  // Chapter 6 posad refugees
  if (chapter === 6) {
    for (const rs of layout.refugeeSpots ?? []) {
      const r = helpers.createUnit(world, 'refugee', rs.x, rs.z, { type: 'idle' });
      r.aiRole = 'refugee';
      world.units.push(r);
    }
  }

  // Chapter 7 free-order 3 mini-bosses (Vodyanoy swapped for Poloz if slain in Ch.6!)
  if (chapter === 7) {
    world.ch7KilledBosses = [];
    const camps: Array<{ kind: UnitKind; x: number; z: number }> = [
      { kind: 'boss_mokosh', x: 34, z: -28 },
      { kind: 'boss_kikimora_pepelnaya', x: 26, z: 28 },
      {
        kind: world.campaignModifiers?.vodyanoyKilledInCh6 ? 'boss_poloz' : 'boss_vodyanoy',
        x: -24,
        z: -32,
      },
    ];
    for (const c of camps) {
      const boss = helpers.createUnit(world, c.kind, c.x, c.z, { type: 'idle' });
      boss.isCreepGuard = true;
      boss.guardX = c.x;
      boss.guardZ = c.z;
      boss.bossPhase = 1;
      world.units.push(boss);
    }
    world.bossSpawned = true;
  }

  // Chapter 8 Moon Timer + Own Escort Convoy + Bone Chariot Boss
  if (chapter === 8) {
    world.ch8MoonTimer = world.campaignModifiers?.trialId === 'trial_moon_race' ? 360 : 720;
    const cart = helpers.createUnit(world, 'caravan_cart', layout.detinets.x + 6, layout.detinets.z - 6, {
      type: 'move',
      x: 34,
      z: -34,
    });
    cart.aiRole = 'convoy';
    world.units.push(cart);
    const chariot = helpers.createUnit(world, 'boss_kolesnitsa', 36, 36, {
      type: 'attackMove',
      x: layout.detinets.x,
      z: layout.detinets.z,
    });
    chariot.bossPhase = 1;
    world.units.push(chariot);
    world.bossSpawned = true;
  }

  // Chapter 9 Bone Leshy Siege-Lord guards fortress from start
  if (chapter === 9) {
    const boss = helpers.createUnit(world, 'boss_kostyanoy_leshy', 30, -30, { type: 'idle' });
    boss.isCreepGuard = true;
    boss.guardX = 30;
    boss.guardZ = -30;
    boss.bossPhase = 1;
    world.units.push(boss);
    world.bossSpawned = true;
  }

  // Chapter 12 Final Marena Boss
  if (chapter === 12) {
    const marena = helpers.createUnit(world, 'boss_marena', 38, -38, { type: 'idle' });
    marena.bossPhase = 1;
    marena.isCreepGuard = true;
    marena.guardX = 38;
    marena.guardZ = -38;
    world.units.push(marena);
    world.bossSpawned = true;
    world.ritualActive = false;
    world.ritualTimer = 60;
  }

  // Act IV (Chapters 13-16): Cavern Darkness + underground bosses
  if (chapter >= 13) {
    world.cavernDarkness = true;
    world.isNight = true;
  }
  if (chapter === 13) {
    const voda = helpers.createUnit(world, 'boss_vodyanoy', 34, -28, { type: 'idle' });
    voda.isCreepGuard = true;
    voda.guardX = 34;
    voda.guardZ = -28;
    voda.bossPhase = 1;
    world.units.push(voda);
    world.bossSpawned = true;
    pushDialogueBeat(world, 'ch13_intro');
  }
  if (chapter === 14) {
    const leshy = helpers.createUnit(world, 'boss_kostyanoy_leshy', 36, -30, { type: 'idle' });
    leshy.isCreepGuard = true;
    leshy.guardX = 36;
    leshy.guardZ = -30;
    leshy.bossPhase = 1;
    world.units.push(leshy);
    world.bossSpawned = true;
    pushDialogueBeat(world, 'ch14_intro');
  }
  if (chapter === 15) {
    const kiki = helpers.createUnit(world, 'boss_kikimora_pepelnaya', 32, -30, { type: 'idle' });
    kiki.isCreepGuard = true;
    kiki.guardX = 32;
    kiki.guardZ = -30;
    kiki.bossPhase = 1;
    world.units.push(kiki);
    world.bossSpawned = true;
    pushDialogueBeat(world, 'ch15_intro');
  }
  if (chapter === 16) {
    const poloz = helpers.createUnit(world, 'boss_poloz', 34, -34, { type: 'idle' });
    poloz.isCreepGuard = true;
    poloz.guardX = 34;
    poloz.guardZ = -34;
    poloz.bossPhase = 1;
    poloz.maxHp = Math.max(poloz.maxHp, 6200);
    poloz.hp = poloz.maxHp;
    world.units.push(poloz);
    world.bossSpawned = true;
    pushDialogueBeat(world, 'ch16_intro');
  }

  // Mirror campaign intro + Druzhina boss guard
  if (world.campaignTrack === 'mirror') {
    const mission = getMirrorMission(world.mirrorMissionId);
    const guard = helpers.createUnit(world, 'voivode', 34, -34, { type: 'idle' }, 'nav');
    guard.isCreepGuard = true;
    guard.guardX = 34;
    guard.guardZ = -34;
    guard.maxHp = Math.round(guard.maxHp * (1.25 + mission.id * 0.25));
    guard.hp = guard.maxHp;
    world.units.push(guard);
    world.bossSpawned = true;
    pushDialogueBeat(world, 'mirror_intro');
  }

  // Epic 3-stage fortress siege + dynamic Day/Night/Storm weather cycle
  if (world.campaignTrack === 'epic') {
    const epic = getEpicCampaign(world.epicCampaignId);
    world.epicStage = 1;
    world.weatherCycleTimer = 45;
    const relicGuard = helpers.createUnit(world, epic.bossKind, 36, -36, { type: 'idle' }, 'nav');
    relicGuard.isCreepGuard = true;
    relicGuard.guardX = 36;
    relicGuard.guardZ = -36;
    relicGuard.bossPhase = 1;
    relicGuard.maxHp = Math.max(relicGuard.maxHp, 5200);
    relicGuard.hp = relicGuard.maxHp;
    world.units.push(relicGuard);
    world.bossSpawned = true;
    pushDialogueBeat(world, 'epic_intro');
  }
}

export function revealHiddenFord(world: WorldState): { ok: boolean; reason?: string } {
  if (world.phase !== 'playing' || world.chapter !== 2) {
    return { ok: false, reason: 'Только в главе 2' };
  }
  if (world.hiddenFordRevealed) {
    return { ok: false, reason: 'Брод уже открыт' };
  }
  if (world.faith < 20) {
    return { ok: false, reason: 'Нужно 20 Веры' };
  }
  world.faith -= 20;
  world.hiddenFordRevealed = true;
  pushDialogueBeat(world, 'ch2_boss_death');
  updateFogOfWar(world);
  return { ok: true };
}

export function ringVecheBell(
  world: WorldState,
  helpers: Pick<CampaignStepHelpers, 'createUnit' | 'advanceQuest'>,
): { ok: boolean; reason?: string } {
  if (world.phase !== 'playing' || world.chapter !== 11) {
    return { ok: false, reason: 'Только на Погосте (гл. 11)' };
  }
  if (world.bellRung) {
    return { ok: false, reason: 'Колокол уже звонил' };
  }
  let bell: BuildingEntity | undefined;
  for (let i = 0, len = world.buildings.length; i < len; i++) {
    const b = world.buildings[i];
    if (b.kind === 'bell_tower' && !b.dead) {
      bell = b;
      break;
    }
  }
  if (!bell) {
    return { ok: false, reason: 'Колокольня разрушена' };
  }
  world.bellRung = true;
  pushDialogueBeat(world, 'ch11_bell');
  for (let i = 0; i < 6; i++) {
    world.units.push(helpers.createUnit(world, 'ratnik', bell.x + (i % 3) * 1.8 - 1.8, bell.z + 2.5));
  }
  for (let i = 0; i < 4; i++) {
    world.units.push(helpers.createUnit(world, 'luchnik', bell.x + (i % 2) * 2 - 1, bell.z - 2.5));
  }
  helpers.advanceQuest(world, 'ring_bell', 1, bell.x, bell.z);
  return { ok: true };
}

export function burnTaintAroundUnit(
  world: WorldState,
  x: number,
  z: number,
  radius: number,
  advanceQuest: CampaignStepHelpers['advanceQuest'],
): number {
  let burned = 0;
  const rSq = radius * radius;
  for (let i = 0; i < world.buildings.length; i++) {
    const b = world.buildings[i];
    if (b.dead || b.kind !== 'taint_patch') continue;
    const dx = b.x - x;
    const dz = b.z - z;
    if (dx * dx + dz * dz <= rSq) {
      b.hp = 0;
      b.dead = true;
      burned += 1;
      advanceQuest(world, 'burn_taint', 1, b.x, b.z);
      grantFaith(world, 6);
    }
  }
  return burned;
}

export function tearBannerAroundUnit(
  world: WorldState,
  x: number,
  z: number,
  radius: number,
  advanceQuest: CampaignStepHelpers['advanceQuest'],
): number {
  let torn = 0;
  const rSq = radius * radius;
  for (let i = 0; i < world.buildings.length; i++) {
    const b = world.buildings[i];
    if (b.dead || b.kind !== 'banner_mokosh') continue;
    const dx = b.x - x;
    const dz = b.z - z;
    if (dx * dx + dz * dz <= rSq) {
      b.hp = 0;
      b.dead = true;
      torn += 1;
      advanceQuest(world, 'tear_banners', 1, b.x, b.z);
      grantFaith(world, 8);
      pushDialogueBeat(world, 'ch5_banner');
    }
  }
  return torn;
}

export function stepChapterMechanics(
  world: WorldState,
  dt: number,
  helpers: CampaignStepHelpers,
): void {
  // Decay non-blocking dialogue lines in-place without allocating a filtered copy each tick
  if (world.activeDialogues && world.activeDialogues.length > 0) {
    let writeIdx = 0;
    for (let i = 0; i < world.activeDialogues.length; i++) {
      const line = world.activeDialogues[i];
      line.remaining -= dt;
      if (line.remaining > 0) {
        world.activeDialogues[writeIdx++] = line;
      }
    }
    world.activeDialogues.length = writeIdx;
  }

  // Trial 4: Gold = Time
  if (world.campaignModifiers?.trialId === 'trial_gold_time') {
    world.gold = Math.max(0, world.gold - 4 * dt);
  }

  const ch = world.chapter;
  const spec = CHAPTERS.find((c) => c.id === ch);
  if (!spec) return;

  // Capture neutral sacred stones across all chapters (Ch.7 sacred_stones, other chapters frontier_stones)
  // Also grant gentle sanctum vitality regen to friendly Druzhina standing near already-captured stones.
  _sacredStonesScratch.length = 0;
  for (let i = 0; i < world.buildings.length; i++) {
    const b = world.buildings[i];
    if (!b.dead && b.kind === 'sacred_stone') {
      _sacredStonesScratch.push(b);
    }
  }
  if (_sacredStonesScratch.length > 0) {
    const stoneCount = _sacredStonesScratch.length;
    let anyCapturedNow = false;
    for (let j = 0; j < world.units.length; j++) {
      const u = world.units[j];
      if (u.dead || u.faction !== 'player') continue;
      for (let s = 0; s < stoneCount; s++) {
        const b = _sacredStonesScratch[s];
        const dx = u.x - b.x;
        const dz = u.z - b.z;
        const distSq = dx * dx + dz * dz;
        if (b.captured) {
          if (u.hp < u.maxHp && distSq <= 49.0) {
            u.hp = Math.min(u.maxHp, u.hp + 1.5 * dt);
          }
        } else if (distSq <= 20.25) {
          b.captured = true;
          b.faction = 'player';
          b.hp = b.maxHp;
          grantFaith(world, 10);
          // Living-world morale surge & blessing on Druzhina within sanctum sight
          for (let k = 0; k < world.units.length; k++) {
            const ally = world.units[k];
            if (ally.dead || ally.faction !== 'player') continue;
            const adx = ally.x - b.x;
            const adz = ally.z - b.z;
            if (adx * adx + adz * adz <= 196.0) {
              ally.buffTimer = Math.max(ally.buffTimer ?? 0, 8.0);
              ally.hp = Math.min(ally.maxHp, ally.hp + 25);
            }
          }
          if (ch === 7 || ch === 15) {
            helpers.advanceQuest(world, 'sacred_stones', 1, b.x, b.z);
          } else if (ch === 16) {
            grantFaith(world, 12);
            helpers.advanceQuest(world, 'seal_caverns', 1, b.x, b.z);
          } else {
            world.gold += 65;
            helpers.advanceQuest(world, 'frontier_stones', 1, b.x, b.z);
            if (!world.scenarioBeatsShown?.includes('frontier_stone_1')) {
              pushDialogueBeat(world, 'frontier_stone_1');
            } else {
              pushDialogueBeat(world, 'frontier_stone_2');
            }
          }
          anyCapturedNow = true;
        }
      }
    }
    if (anyCapturedNow) {
      updateFogOfWar(world);
    }
    _sacredStonesScratch.length = 0;
  }

  // Trigger outer-frontier storyline beat once when Druzhina scouts step near the expanded borders
  if (ch !== 10 && (!world.scenarioBeatsShown || !world.scenarioBeatsShown.includes('frontier_rim_entered'))) {
    const rimDist = (world.playableHalfSize ?? 51) * 0.72;
    const rimDistSq = rimDist * rimDist;
    for (let i = 0; i < world.units.length; i++) {
      const u = world.units[i];
      if (u.dead || u.faction !== 'player') continue;
      if (u.x * u.x + u.z * u.z >= rimDistSq) {
        pushDialogueBeat(world, 'frontier_rim_entered');
        break;
      }
    }
  }

  // Chapter 1: Svyatoslav dead + monolith uncracked for 60s -> defeat
  if (ch === 1) {
    let svyatoslavAlive = false;
    for (let i = 0; i < world.units.length; i++) {
      const u = world.units[i];
      if (!u.dead && u.kind === 'voivode') {
        svyatoslavAlive = true;
        break;
      }
    }
    let monoUncracked = false;
    for (let i = 0; i < world.buildings.length; i++) {
      const b = world.buildings[i];
      if (!b.dead && b.kind === 'monolith' && b.hp > b.maxHp * 0.5) {
        monoUncracked = true;
        break;
      }
    }
    if (!svyatoslavAlive && monoUncracked) {
      world.stoneUncrackedTimer = (world.stoneUncrackedTimer ?? 0) + dt;
      if (world.stoneUncrackedTimer >= 60) {
        world.phase = 'gameover';
        world.outcome = 'defeat';
        world.defeatReason = 'Святослав пал, а Камень Нави не расколот';
        return;
      }
    } else {
      world.stoneUncrackedTimer = 0;
    }
  }

  // Chapter 2: Fishermen rescue, heavy crossing ice crack, bridges held timer
  if (ch === 2) {
    let keep: BuildingEntity | undefined;
    for (let i = 0; i < world.buildings.length; i++) {
      const b = world.buildings[i];
      if (!b.dead && b.kind === 'detinets') {
        keep = b;
        break;
      }
    }
    _rescuableScratch.length = 0;
    for (let i = 0; i < world.units.length; i++) {
      const u = world.units[i];
      if (!u.dead && u.aiRole === 'fisherman') _rescuableScratch.push(u);
    }
    if (_rescuableScratch.length > 0) {
      for (let j = 0; j < world.units.length; j++) {
        const p = world.units[j];
        if (p.dead || p.faction !== 'player' || p.aiRole === 'fisherman') continue;
        for (let k = _rescuableScratch.length - 1; k >= 0; k--) {
          const u = _rescuableScratch[k];
          const dx = p.x - u.x;
          const dz = p.z - u.z;
          if (dx * dx + dz * dz <= 16.0) {
            u.aiRole = 'escort';
            world.provisions = Math.min(world.maxProvisions, world.provisions + 15);
            helpers.advanceQuest(world, 'fishermen', 1, u.x, u.z);
            pushDialogueBeat(world, 'ch2_fisherman');
            if (keep) u.order = { type: 'move', x: keep.x, z: keep.z };
            _rescuableScratch.splice(k, 1);
          }
        }
        if (_rescuableScratch.length === 0) break;
      }
      _rescuableScratch.length = 0;
    }
    // Ice crack on heavy units (volkolak) crossing center z ~ 0
    if ((world.iceCrossingsLeft ?? 0) > 0) {
      let heavyOnIce = false;
      for (let i = 0; i < world.units.length; i++) {
        const u = world.units[i];
        if (!u.dead && u.kind === 'volkolak' && !u.slowTimer && Math.abs(u.z + 0.25 * u.x) < 2.2) {
          heavyOnIce = true;
          break;
        }
      }
      if (heavyOnIce) {
        world.iceCrossingsLeft = Math.max(0, (world.iceCrossingsLeft ?? 2) - 1);
        if (world.iceCrossingsLeft === 0) {
          pushDialogueBeat(world, 'ch2_ice_crack');
        }
      }
    }
    // Check if Nav units hold both bridge crossings while no player nearby for 90s
    let bothHeldByNav = true;
    for (let bIdx = 0; bIdx < CH2_BRIDGES.length; bIdx++) {
      const br = CH2_BRIDGES[bIdx];
      let hasNav = false;
      let hasPlayer = false;
      for (let i = 0; i < world.units.length; i++) {
        const u = world.units[i];
        if (u.dead) continue;
        const dx = u.x - br.x;
        const dz = u.z - br.z;
        if (dx * dx + dz * dz <= 42.25) {
          if (u.faction === 'nav') hasNav = true;
          else if (u.faction === 'player') {
            hasPlayer = true;
            break;
          }
        }
      }
      if (!hasNav || hasPlayer) {
        bothHeldByNav = false;
        break;
      }
    }
    if (bothHeldByNav) {
      world.bridgesLostTimer = (world.bridgesLostTimer ?? 0) + dt;
      if (world.bridgesLostTimer >= 90) {
        world.phase = 'gameover';
        world.outcome = 'defeat';
        world.defeatReason = 'Оба моста удержаны Навью 90 сек';
        return;
      }
    } else {
      world.bridgesLostTimer = Math.max(0, (world.bridgesLostTimer ?? 0) - dt * 0.5);
    }
  }

  // Chapter 3: Periodic Blizzard (-40% sight), Caravan escort, Refugee rescue, Provisions drain
  if (ch === 3) {
    if (world.campaignModifiers?.trialId !== 'trial_frost_storm') {
      world.blizzardTimer = (world.blizzardTimer ?? 90) - dt;
      if (world.blizzardTimer <= 0) {
        world.blizzardActive = !world.blizzardActive;
        world.blizzardTimer = world.blizzardActive ? 28 : 90;
      }
    }
    world.provisions = Math.max(0, world.provisions - 0.14 * dt);

    let keep: BuildingEntity | undefined;
    let depot: BuildingEntity | undefined;
    for (let i = 0; i < world.buildings.length; i++) {
      const b = world.buildings[i];
      if (b.dead) continue;
      if (!keep && b.kind === 'detinets') keep = b;
      else if (!depot && b.kind === 'supply_depot') depot = b;
    }

    let activeCart = false;
    _rescuableScratch.length = 0;
    for (let i = 0; i < world.units.length; i++) {
      const u = world.units[i];
      if (u.dead) continue;
      if (u.kind === 'caravan_cart') activeCart = true;
      if (u.aiRole === 'refugee') {
        _rescuableScratch.push(u);
      } else if (u.kind === 'caravan_cart' && u.aiRole === 'convoy' && keep) {
        const dx = u.x - keep.x;
        const dz = u.z - keep.z;
        if (dx * dx + dz * dz <= 42.25) {
          u.dead = true;
          u.koTimer = 0;
          world.caravansDelivered = (world.caravansDelivered ?? 0) + 1;
          world.provisions = Math.min(world.maxProvisions, world.provisions + 35);
          helpers.advanceQuest(world, 'caravans', 1, keep.x, keep.z);
        }
      }
    }
    if (_rescuableScratch.length > 0) {
      for (let j = 0; j < world.units.length; j++) {
        const p = world.units[j];
        if (p.dead || p.faction !== 'player' || p.kind === 'refugee' || p.aiRole === 'convoy') continue;
        for (let k = _rescuableScratch.length - 1; k >= 0; k--) {
          const u = _rescuableScratch[k];
          const dx = p.x - u.x;
          const dz = p.z - u.z;
          if (dx * dx + dz * dz <= 17.64) {
            u.aiRole = 'escort';
            if (keep) u.order = { type: 'move', x: keep.x, z: keep.z };
            world.refugeesSavedInRun = (world.refugeesSavedInRun ?? 0) + 1;
            grantFaith(world, 2);
            helpers.advanceQuest(world, 'refugees', 1, u.x, u.z);
            if (world.refugeesSavedInRun >= 4) {
              pushDialogueBeat(world, 'ch3_faith');
            }
            _rescuableScratch.splice(k, 1);
          }
        }
        if (_rescuableScratch.length === 0) break;
      }
      _rescuableScratch.length = 0;
    }
    if (!activeCart && (world.caravansDelivered ?? 0) < 3 && depot && keep && Math.floor(world.elapsed) % 25 === 0) {
      const cart = helpers.createUnit(world, 'caravan_cart', depot.x, depot.z, {
        type: 'move',
        x: keep.x,
        z: keep.z,
      });
      cart.aiRole = 'convoy';
      world.units.push(cart);
    }
  }

  // Chapter 4: Taint patches creep / pressure Detinets if left unburned
  if (ch === 4) {
    let keep: BuildingEntity | undefined;
    for (let i = 0; i < world.buildings.length; i++) {
      const b = world.buildings[i];
      if (!b.dead && b.kind === 'detinets') {
        keep = b;
        break;
      }
    }
    if (keep) {
      let nearBaseTaint = 0;
      for (let i = 0; i < world.buildings.length; i++) {
        const b = world.buildings[i];
        if (b.dead || b.kind !== 'taint_patch') continue;
        const dx = b.x - keep.x;
        const dz = b.z - keep.z;
        if (dx * dx + dz * dz <= 484) nearBaseTaint += 1;
      }
      if (nearBaseTaint >= 8) {
        world.phase = 'gameover';
        world.outcome = 'defeat';
        world.defeatReason = 'Порча накрыла Детинец (8/8 пятен у базы)';
        return;
      }
    }
  }

  // Chapter 5: Both Nav stones standing > 120s after first wave assault
  if (ch === 5 && world.wave >= 1) {
    let aliveMonos = 0;
    for (let i = 0; i < world.buildings.length; i++) {
      const b = world.buildings[i];
      if (!b.dead && b.kind === 'monolith') {
        aliveMonos += 1;
        if (aliveMonos >= 2) break;
      }
    }
    if (aliveMonos >= 2) {
      world.bothStonesTimer = (world.bothStonesTimer ?? 0) + dt;
      if (world.bothStonesTimer >= 120) {
        world.phase = 'gameover';
        world.outcome = 'defeat';
        world.defeatReason = 'Оба Камня Нави простояли 120 сек';
        return;
      }
    }
  }

  // Chapter 6: Wall repair tracking + Refugee escort + Posad Keep check
  if (ch === 6) {
    _rescuableScratch.length = 0;
    const units = world.units;
    for (let i = 0, len = units.length; i < len; i++) {
      const u = units[i];
      if (!u.dead && u.aiRole === 'refugee') _rescuableScratch.push(u);
    }
    if (_rescuableScratch.length > 0) {
      let keep: BuildingEntity | undefined;
      for (let i = 0, len = world.buildings.length; i < len; i++) {
        const b = world.buildings[i];
        if (!b.dead && b.kind === 'detinets') {
          keep = b;
          break;
        }
      }
      for (let j = 0, len = units.length; j < len; j++) {
        const p = units[j];
        if (p.dead || p.faction !== 'player' || p.kind === 'refugee') continue;
        for (let k = _rescuableScratch.length - 1; k >= 0; k--) {
          const u = _rescuableScratch[k];
          const dx = p.x - u.x;
          const dz = p.z - u.z;
          if (dx * dx + dz * dz <= 20.25) {
            u.aiRole = 'escort';
            world.refugeesSavedInRun = (world.refugeesSavedInRun ?? 0) + 1;
            grantFaith(world, 2);
            helpers.advanceQuest(world, 'refugees', 1, u.x, u.z);
            if (keep) u.order = { type: 'move', x: keep.x, z: keep.z };
            _rescuableScratch.splice(k, 1);
          }
        }
        if (_rescuableScratch.length === 0) break;
      }
      _rescuableScratch.length = 0;
    }
  }

  // Chapter 7: Caravans intercepted by Swan-Geese & all-heroes defeat check
  if (ch === 7) {
    if ((world.caravansLost ?? 0) >= 3) {
      world.phase = 'gameover';
      world.outcome = 'defeat';
      world.defeatReason = 'Все обозы перехвачены (3/3)';
      return;
    }
    let heroAlive = false;
    for (let i = 0; i < world.units.length; i++) {
      const u = world.units[i];
      if (!u.dead && u.faction === 'player' && (u.kind === 'voivode' || u.kind === 'dobrynya' || u.kind === 'vedunya')) {
        heroAlive = true;
        break;
      }
    }
    if (!heroAlive) {
      world.phase = 'gameover';
      world.outcome = 'defeat';
      world.defeatReason = 'Все герои пали в болотах';
      return;
    }
  }

  // Chapter 8: 12-min Moon Timer & Bone Chariot crush
  if (ch === 8) {
    if (world.ch8MoonTimer !== undefined) {
      world.ch8MoonTimer = Math.max(0, world.ch8MoonTimer - dt);
      if (world.ch8MoonTimer <= 0) {
        world.phase = 'gameover';
        world.outcome = 'defeat';
        world.defeatReason = 'Полнолуние настало — Шлях замкнулся';
        return;
      }
    }
    let chariot: UnitEntity | undefined;
    let convoy: UnitEntity | undefined;
    for (let i = 0; i < world.units.length; i++) {
      const u = world.units[i];
      if (!chariot && !u.dead && u.kind === 'boss_kolesnitsa') chariot = u;
      if (!convoy && u.kind === 'caravan_cart' && u.aiRole === 'convoy') convoy = u;
    }
    if (chariot) {
      for (let i = 0; i < world.units.length; i++) {
        const ally = world.units[i];
        if (ally.dead || ally.faction !== 'player') continue;
        const dx = ally.x - chariot.x;
        const dz = ally.z - chariot.z;
        if (dx * dx + dz * dz <= 3.24) {
          helpers.applyDamageToUnit(world, ally, 18 * dt, false, chariot);
        }
      }
    }
    if (convoy && convoy.dead) {
      world.phase = 'gameover';
      world.outcome = 'defeat';
      world.defeatReason = 'Свой обоз уничтожен';
      return;
    }
  }

  // Chapter 9: Kurgan spawns Volkolak every 60s
  if (ch === 9 && world.elapsed > 5 && Math.floor(world.elapsed * 10) % 600 === 0) {
    let firstKurgan: BuildingEntity | undefined;
    let keep: BuildingEntity | undefined;
    for (let i = 0; i < world.buildings.length; i++) {
      const b = world.buildings[i];
      if (b.dead) continue;
      if (!firstKurgan && b.kind === 'kurgan') firstKurgan = b;
      else if (!keep && b.kind === 'detinets') keep = b;
    }
    if (firstKurgan) {
      world.units.push(
        helpers.createUnit(world, 'volkolak', firstKurgan.x - 2, firstKurgan.z + 2, {
          type: 'attackMove',
          x: keep?.x ?? 0,
          z: keep?.z ?? 0,
        }),
      );
    }
  }

  // Chapter 11: Arena 2 transition detection + Twin Arena defeat check
  if (ch === 11) {
    let heroesAlive = false;
    for (let i = 0; i < world.units.length; i++) {
      const u = world.units[i];
      if (u.dead || u.faction !== 'player') continue;
      if (!world.arena2Entered && u.x > 16 && u.z < -8) {
        world.arena2Entered = true;
        pushDialogueBeat(world, 'ch11_arena2');
      }
      if (u.kind === 'voivode' || u.kind === 'vedunya' || u.kind === 'dobrynya' || u.kind === 'vereteynik') {
        heroesAlive = true;
      }
    }
    let keepOrGateAlive = false;
    for (let i = 0; i < world.buildings.length; i++) {
      const b = world.buildings[i];
      if (!b.dead && (b.kind === 'detinets' || b.kind === 'gate')) {
        keepOrGateAlive = true;
        break;
      }
    }
    if (!keepOrGateAlive || !heroesAlive) {
      world.phase = 'gameover';
      world.outcome = 'defeat';
      world.defeatReason = 'Все герои пали на Погосте Гостомысл';
      return;
    }
  }

  // Chapter 12: Phase 4 60s Faith Ritual Circle around Nav Stone
  if (ch === 12 && world.ritualActive) {
    world.ritualTimer = Math.max(0, (world.ritualTimer ?? 60) - dt);
    const circleX = 32;
    const circleZ = -32;
    let hasDefender = false;
    for (let i = 0; i < world.units.length; i++) {
      const u = world.units[i];
      if (u.dead || u.faction !== 'player') continue;
      const dx = u.x - circleX;
      const dz = u.z - circleZ;
      if (dx * dx + dz * dz <= 156.25) {
        hasDefender = true;
        break;
      }
    }
    if (hasDefender) {
      grantFaith(world, 2.2 * dt);
    }
    if (Math.floor(world.ritualTimer * 10) % 180 === 0 && world.ritualTimer > 2) {
      for (let i = 0; i < 6; i++) {
        world.units.push(
          helpers.createUnit(world, i % 2 === 0 ? 'navka' : 'upyr', 44 - i * 1.5, -44 + i * 1.5, {
            type: 'attackMove',
            x: circleX,
            z: circleZ,
          }),
        );
      }
    }
    if (world.ritualTimer <= 0 && world.faith >= 80) {
      helpers.advanceQuest(world, 'ritual_circle', 1, circleX, circleZ);
      world.phase = 'gameover';
      world.outcome = 'victory';
      return;
    }
  }

  // Chapter 14: Periodic cavern tremor spawns taint or upyrs near ruins
  if (ch === 14 && world.elapsed > 15 && Math.floor(world.elapsed * 10) % 550 === 0) {
    let anyMonoAlive = false;
    for (let i = 0; i < world.buildings.length; i++) {
      const b = world.buildings[i];
      if (!b.dead && b.kind === 'monolith') {
        anyMonoAlive = true;
        break;
      }
    }
    if (anyMonoAlive) {
      for (let i = 0; i < 3; i++) {
        world.units.push(
          helpers.createUnit(world, 'upyr', 24 - i * 2, -20 + i * 2, {
            type: 'attackMove',
            x: -20,
            z: 20,
          }),
        );
      }
    }
  }

  // Epic Campaign: Dynamic Day/Night & Storm Weather Cycle + 3-Stage Progression
  if (world.campaignTrack === 'epic') {
    const oathMod = aggregateOathModifiers(world.oaths ?? world.campaignModifiers?.activeOaths);
    if (!oathMod.eternalStorm) {
      world.weatherCycleTimer = (world.weatherCycleTimer ?? 45) - dt;
      if (world.weatherCycleTimer <= 0) {
        if (!world.isNight && !world.blizzardActive) {
          world.isNight = true;
          world.blizzardActive = false;
        } else if (world.isNight && !world.blizzardActive) {
          world.isNight = true;
          world.blizzardActive = true;
        } else {
          world.isNight = false;
          world.blizzardActive = false;
        }
        world.weatherCycleTimer = 45;
        updateFogOfWar(world);
      }
    }
    const stage = world.epicStage ?? 1;
    if (stage === 1 && (world.wave >= 1 || world.elapsed >= 45)) {
      world.epicStage = 2;
      helpers.advanceQuest(world, 'epic_fords', 1, 0, 0);
    } else if (stage === 2) {
      let aliveKurgans = 0;
      for (let i = 0; i < world.buildings.length; i++) {
        const b = world.buildings[i];
        if (!b.dead && b.kind === 'kurgan') aliveKurgans += 1;
      }
      if (aliveKurgans === 0 || world.wave >= 3) {
        world.epicStage = 3;
        helpers.advanceQuest(world, 'epic_outposts', 2, 0, 0);
      }
    }
  }
}
