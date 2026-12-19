import { getMapLayout, getRiverDistance, getRoadDistance } from './biomes';
import { CHRONICLE_TRIALS, generateEndlessWave } from './campaignData';
import {
  buildChapterQuests,
  burnTaintAroundUnit,
  discoverEasterEgg,
  grantFaith,
  initChapterSpecials,
  pushDialogueBeat,
  revealHiddenFord,
  ringVecheBell,
  stepChapterMechanics,
  tearBannerAroundUnit,
} from './campaignRules';
import {
  BUILDING_STATS,
  CHAPTER_DEFS,
  getChapterBounds,
  INITIAL_DOBRYNYA_ABILITIES,
  INITIAL_HERO2_ABILITIES,
  INITIAL_HERO_ABILITIES,
  INITIAL_MALUSHA_ABILITIES,
  INITIAL_VERETEYNIK_ABILITIES,
  PLAYABLE_HALF_SIZE,
  RELIC_DEFS,
  UNIT_STATS,
  UPGRADE_DEFS,
} from './constants';
import {
  aggregateOathModifiers,
  getEpicCampaign,
  getMirrorMission,
  MIRROR_KIKIMORA_ABILITIES,
  MIRROR_LESHY_ABILITIES,
} from './expansions';
import {
  clearStealthDetectorCache,
  createFogGrid,
  getFogStateAt,
  isUnitStealthed,
  rebuildStealthDetectors,
  updateFogOfWar,
} from './fog';
import { advanceTutorialProgress, computeCurrentObjective } from './objectives';
import { DIFFICULTY_MODIFIERS } from './settings';
import {
  AbilityId,
  AbilityState,
  BuildingEntity,
  BuildingKind,
  CampaignRuntimeModifiers,
  CampaignTrack,
  ChapterId,
  DifficultyLevel,
  EpicCampaignId,
  Faction,
  FormationKind,
  GameMode,
  MirrorMissionId,
  OathId,
  QuestId,
  RelicId,
  ResourceKind,
  ResourceNode,
  UnitEntity,
  UnitKind,
  UpgradeId,
  WorkerPriorities,
  WorkerRole,
  WorldState,
} from './types';

function playableLimit(world: WorldState): number {
  return world.playableHalfSize || PLAYABLE_HALF_SIZE;
}

function isPlayerHeroUnit(u: UnitEntity): boolean {
  return (
    u.faction === 'player' &&
    (Boolean(UNIT_STATS[u.kind].isHero) ||
      u.kind === 'boss_leshy' ||
      u.kind === 'boss_kikimora_pepelnaya')
  );
}

export function getUnitDisplayCosts(
  unitKind: UnitKind,
): { goldCost: number; woodCost: number; supplyCost: number; trainTime: number } {
  const s = UNIT_STATS[unitKind];
  if (s.goldCost > 0 || s.woodCost > 0 || unitKind === 'kholop') {
    return {
      goldCost: s.goldCost,
      woodCost: s.woodCost,
      supplyCost: s.supplyCost,
      trainTime: s.trainTime,
    };
  }
  return {
    goldCost: Math.max(80, Math.round(s.maxHp * 0.45)),
    woodCost: Math.max(15, Math.round(s.goldReward * 0.6)),
    supplyCost: Math.max(1, Math.min(4, Math.ceil(s.maxHp / 150))),
    trainTime: s.isRanged || s.damage >= 40 ? 6.5 : 5.0,
  };
}

export function getEffectiveTrainCosts(
  _world: WorldState,
  unitKind: UnitKind,
): { goldCost: number; woodCost: number; supplyCost: number; trainTime: number } {
  return getUnitDisplayCosts(unitKind);
}

export function getTrainableUnitsForBuilding(world: WorldState, kind: BuildingKind): UnitKind[] {
  if (world.campaignTrack === 'mirror' && kind === 'kazarma') {
    return getMirrorMission(world.mirrorMissionId).recruitableNav;
  }
  return BUILDING_STATS[kind].trainableUnits;
}

function getActiveWavesForWorld(world: WorldState) {
  if (world.campaignTrack === 'mirror') {
    return getMirrorMission(world.mirrorMissionId).waves;
  }
  return (CHAPTER_DEFS[world.chapter ?? 1] ?? CHAPTER_DEFS[1]).waves;
}

// Reusable Spatial Hash Grid for O(N) unit separation & target queries
const SPATIAL_CELL_SIZE = 4.0;
const _spatialBuckets = new Map<number, UnitEntity[]>();
const _spatialPool: UnitEntity[][] = [];
let _spatialPoolUsed = 0;

function spatialKey(cx: number, cz: number): number {
  return ((cx + 512) << 10) ^ (cz + 512);
}

function rebuildSpatialGrid(units: UnitEntity[]): void {
  _spatialBuckets.clear();
  _spatialPoolUsed = 0;
  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    if (u.dead) continue;
    const cx = Math.floor(u.x / SPATIAL_CELL_SIZE);
    const cz = Math.floor(u.z / SPATIAL_CELL_SIZE);
    const key = spatialKey(cx, cz);
    let bucket = _spatialBuckets.get(key);
    if (!bucket) {
      if (_spatialPoolUsed < _spatialPool.length) {
        bucket = _spatialPool[_spatialPoolUsed++];
        bucket.length = 0;
      } else {
        bucket = [];
        _spatialPool.push(bucket);
        _spatialPoolUsed++;
      }
      _spatialBuckets.set(key, bucket);
    }
    bucket.push(u);
  }
}

// Per-step reusable entity index & aura caches (scoped strictly to stepWorld)
let _stepCacheWorld: WorldState | null = null;
const _unitById = new Map<string, UnitEntity>();
const _buildingById = new Map<string, BuildingEntity>();
const _resourceById = new Map<string, ResourceNode>();
const _buildersOnSiteByBldId = new Map<string, number>();
const _taints: BuildingEntity[] = [];
const _banners: BuildingEntity[] = [];
const _kurgans: BuildingEntity[] = [];
const _capturedMayaks: BuildingEntity[] = [];
const _ambars: BuildingEntity[] = [];
const _fountains: BuildingEntity[] = [];
const _wipBuildings: BuildingEntity[] = [];
const _mavkas: UnitEntity[] = [];
const _playerHeroes: UnitEntity[] = [];
let _kapishche: BuildingEntity | null = null;
let _detinets: BuildingEntity | null = null;
let _aliveMonolithCount = 0;
let _voivode: UnitEntity | null = null;
let _cachedTrialId: string | null | undefined;
let _cachedTrialEnemyMult = 1;

function resolveTrialEnemyMult(trialId: string | null | undefined): number {
  if (!trialId) return 1;
  if (_cachedTrialId === trialId) return _cachedTrialEnemyMult;
  _cachedTrialId = trialId;
  _cachedTrialEnemyMult = CHRONICLE_TRIALS.find((t) => t.id === trialId)?.modifiers.enemyMult ?? 1;
  return _cachedTrialEnemyMult;
}

function countRelic(inv: RelicId[] | undefined, target: RelicId): number {
  if (!inv || inv.length === 0) return 0;
  let c = 0;
  for (let i = 0; i < inv.length; i++) {
    if (inv[i] === target) c++;
  }
  return c;
}

function rebuildBuildingCache(world: WorldState): void {
  _buildingById.clear();
  _taints.length = 0;
  _banners.length = 0;
  _kurgans.length = 0;
  _capturedMayaks.length = 0;
  _ambars.length = 0;
  _fountains.length = 0;
  _wipBuildings.length = 0;
  _kapishche = null;
  _detinets = null;
  _aliveMonolithCount = 0;

  for (let i = 0; i < world.buildings.length; i++) {
    const b = world.buildings[i];
    if (b.dead) continue;
    _buildingById.set(b.id, b);
    if (b.kind === 'detinets') _detinets = b;
    else if (b.kind === 'monolith') _aliveMonolithCount++;
    else if (b.kind === 'taint_patch') _taints.push(b);
    else if (b.kind === 'banner_mokosh') _banners.push(b);
    else if (b.kind === 'kurgan') _kurgans.push(b);
    else if (b.kind === 'fountain') _fountains.push(b);
    else if (b.kind === 'mayak' && b.captured) _capturedMayaks.push(b);
    if (b.faction === 'player') {
      if (b.underConstruction) {
        _wipBuildings.push(b);
      } else if (b.kind === 'kapishche' && !_kapishche) {
        _kapishche = b;
      } else if (b.kind === 'ambar') {
        _ambars.push(b);
      }
    }
  }
}

function rebuildStepFrameCache(world: WorldState): void {
  _stepCacheWorld = world;
  resolveTrialEnemyMult(world.campaignModifiers?.trialId);
  rebuildBuildingCache(world);

  _resourceById.clear();
  for (let i = 0; i < world.resources.length; i++) {
    const r = world.resources[i];
    _resourceById.set(r.id, r);
  }

  _unitById.clear();
  _seenUnitKindsSet.clear();
  if (world.seenUnitKinds) {
    for (let i = 0; i < world.seenUnitKinds.length; i++) {
      _seenUnitKindsSet.add(world.seenUnitKinds[i]);
    }
  }
  _buildersOnSiteByBldId.clear();
  _mavkas.length = 0;
  _playerHeroes.length = 0;
  _voivode = null;

  for (let i = 0; i < world.units.length; i++) {
    const u = world.units[i];
    if (u.dead) continue;
    _unitById.set(u.id, u);
    if (u.kind === 'mavka') _mavkas.push(u);
    if (u.faction === 'player' && (u.kind === 'voivode' || u.kind === 'boss_leshy') && !_voivode) {
      _voivode = u;
    }
    if (isPlayerHeroUnit(u)) {
      _playerHeroes.push(u);
    }
    if (u.kind === 'kholop' && u.order.type === 'build') {
      const bld = _buildingById.get(u.order.buildingId);
      if (bld && !bld.dead) {
        const dx = bld.x - u.x;
        const dz = bld.z - u.z;
        const maxR = bld.radius + 1.35;
        if (dx * dx + dz * dz <= maxR * maxR) {
          _buildersOnSiteByBldId.set(bld.id, (_buildersOnSiteByBldId.get(bld.id) ?? 0) + 1);
        }
      }
    }
  }
}

function registerUnitInStepCache(world: WorldState, u: UnitEntity): void {
  if (_stepCacheWorld !== world || u.dead) return;
  _unitById.set(u.id, u);
  if (u.kind === 'mavka') _mavkas.push(u);
  if (u.faction === 'player' && (u.kind === 'voivode' || u.kind === 'boss_leshy') && !_voivode) {
    _voivode = u;
  }
  if (isPlayerHeroUnit(u)) _playerHeroes.push(u);
}

export function getUpgradeCost(upgradeId: UpgradeId, currentLevel: number): { gold: number; wood: number } {
  const def = UPGRADE_DEFS[upgradeId];
  return {
    gold: def.goldBase + currentLevel * def.goldStep,
    wood: def.woodBase + currentLevel * def.woodStep,
  };
}

export function getBuildingUpgrades(kind: BuildingKind): UpgradeId[] {
  if (kind === 'detinets') return ['oak_shields'];
  if (kind === 'kazarma') return ['forged_blades', 'bodkin_arrows'];
  if (kind === 'kapishche') return ['rod_blessing'];
  return [];
}

export function getUnitEffectiveStats(
  world: WorldState,
  u: UnitEntity,
): {
  damage: number;
  armor: number;
  maxHp: number;
  maxMp: number;
  moveSpeed: number;
  attackCooldown: number;
} {
  const s = UNIT_STATS[u.kind];
  const diff = DIFFICULTY_MODIFIERS[world.difficulty];
  const inv = u.inventory ?? [];
  let perunCount = 0;
  let rodCount = 0;
  let svarogCount = 0;
  let velesCount = 0;
  for (const r of inv) {
    if (r === 'perun_amulet') perunCount += 1;
    else if (r === 'rod_ward') rodCount += 1;
    else if (r === 'svarog_ring') svarogCount += 1;
    else if (r === 'veles_cloak') velesCount += 1;
  }

  let upgradeDmg = 0;
  let upgradeArmor = 0;
  if (u.faction === 'player') {
    const forgedLvl = world.upgrades?.forged_blades ?? 0;
    const bodkinLvl = world.upgrades?.bodkin_arrows ?? 0;
    const oakLvl = world.upgrades?.oak_shields ?? 0;
    if (
      u.kind === 'voivode' ||
      u.kind === 'ratnik' ||
      u.kind === 'kholop' ||
      u.kind === 'spirit_wolf' ||
      u.kind === 'upyr' ||
      u.kind === 'kostnoy_griden' ||
      u.kind === 'volkolak' ||
      u.kind === 'naviy_taran' ||
      u.kind === 'boss_leshy'
    ) {
      upgradeDmg += forgedLvl * 4;
    } else if (
      u.kind === 'luchnik' ||
      u.kind === 'volkhv' ||
      u.kind === 'vedunya' ||
      u.kind === 'strelomet' ||
      u.kind === 'navka' ||
      u.kind === 'chernava' ||
      u.kind === 'poludennitsa' ||
      u.kind === 'likho' ||
      u.kind === 'boss_kikimora_pepelnaya'
    ) {
      upgradeDmg += bodkinLvl * 4;
    }
    upgradeArmor += oakLvl * 2;
  }

  const isHeroEffective = isPlayerHeroUnit(u);
  const isVeteran = !isHeroEffective && !s.isBoss && u.faction === 'player' && (u.veteranKills ?? 0) >= 3;
  const trialMult = resolveTrialEnemyMult(world.campaignModifiers?.trialId);
  const ngMult = world.campaignModifiers?.ngPlusActive ? 1.4 : 1;
  const enemyScale =
    u.faction === 'nav'
      ? diff.enemyDmgMult * ngMult * trialMult * (world.endlessModifierId === 'ash_night' ? 1.15 : 1)
      : 1;
  const stoyankaDmg = u.faction === 'player' ? (world.campaignModifiers?.stoyankaDamageMult ?? 1) : 1;
  const willPathBonus = isHeroEffective && world.campaignModifiers?.ch10Path === 'will' ? 1.15 : 1;
  const oathMod = aggregateOathModifiers(world.oaths ?? world.campaignModifiers?.activeOaths);
  const oathMeleeBonus = u.faction === 'player' && !s.isRanged ? 1 + oathMod.meleeDamageBonus : 1;

  // Aura checks: Ch.4 Taint Patch (+30% Nav dmg), Ch.5 Mokosh Banner (+20% Nav dmg), Mavka (-15% Player dmg), Svyatoslav (+10% Player dmg r=6)
  let auraDmgMult = 1;
  const useCache = _stepCacheWorld === world;
  if (u.faction === 'nav') {
    const taints = useCache ? _taints : world.buildings;
    for (let i = 0; i < taints.length; i++) {
      const b = taints[i];
      if (!b.dead && b.kind === 'taint_patch') {
        const dx = u.x - b.x;
        const dz = u.z - b.z;
        if (dx * dx + dz * dz <= 20.25) { // 4.5^2
          auraDmgMult *= 1.3;
          break;
        }
      }
    }
    const banners = useCache ? _banners : world.buildings;
    for (let i = 0; i < banners.length; i++) {
      const b = banners[i];
      if (!b.dead && b.kind === 'banner_mokosh') {
        const dx = u.x - b.x;
        const dz = u.z - b.z;
        if (dx * dx + dz * dz <= 100.0) { // 10.0^2
          auraDmgMult *= 1.2;
          break;
        }
      }
    }
    if ((u.curseTimer ?? 0) > 0) {
      auraDmgMult *= 0.7;
    }
  } else if (u.faction === 'player') {
    const mavkas = useCache ? _mavkas : world.units;
    for (let i = 0; i < mavkas.length; i++) {
      const m = mavkas[i];
      if (!m.dead && m.kind === 'mavka') {
        const dx = u.x - m.x;
        const dz = u.z - m.z;
        if (dx * dx + dz * dz <= 42.25) { // 6.5^2
          auraDmgMult *= 0.85;
          break;
        }
      }
    }
    let svyatoslav = useCache ? _voivode : null;
    if (!useCache) {
      for (let i = 0; i < world.units.length; i++) {
        const h = world.units[i];
        if (!h.dead && h.faction === 'player' && (h.kind === 'voivode' || h.kind === 'boss_leshy')) {
          svyatoslav = h;
          break;
        }
      }
    }
    if (svyatoslav && !svyatoslav.dead) {
      const dx = u.x - svyatoslav.x;
      const dz = u.z - svyatoslav.z;
      if (dx * dx + dz * dz <= 36.0) { // 6.0^2
        auraDmgMult *= 1.1;
      }
    }
  }

  const dmgMult =
    (u.buffTimer > 0 ? 1.35 : 1) *
    (isHeroEffective ? 1 + (u.level - 1) * 0.16 : 1) *
    (isVeteran ? 1.15 : 1) *
    enemyScale *
    stoyankaDmg *
    willPathBonus *
    oathMeleeBonus *
    auraDmgMult;
  const damage = Math.round((s.damage + upgradeDmg + perunCount * 12) * dmgMult);
  let nearCapturedBeacon = false;
  if (u.faction === 'player') {
    const mayaks = useCache ? _capturedMayaks : world.buildings;
    for (let i = 0; i < mayaks.length; i++) {
      const b = mayaks[i];
      if (b.kind === 'mayak' && !b.dead && b.captured) {
        const dx = u.x - b.x;
        const dz = u.z - b.z;
        if (dx * dx + dz * dz <= 90.25) { // 9.5^2
          nearCapturedBeacon = true;
          break;
        }
      }
    }
  }
  let nearKurganWard = false;
  if (u.faction === 'nav') {
    const kurgans = useCache ? _kurgans : world.buildings;
    for (let i = 0; i < kurgans.length; i++) {
      const b = kurgans[i];
      if (b.kind === 'kurgan' && !b.dead) {
        const dx = u.x - b.x;
        const dz = u.z - b.z;
        if (dx * dx + dz * dz <= 324.0) { // 18.0^2
          nearKurganWard = true;
          break;
        }
      }
    }
  }
  const heroArmorDelta = isHeroEffective
    ? (world.campaignModifiers?.marchBonuses?.heroArmorBonus ?? 0) - oathMod.armorPenalty
    : 0;
  const armor = Math.max(
    0,
    s.armor +
      upgradeArmor +
      rodCount * 3 +
      (isVeteran ? 1 : 0) +
      (nearCapturedBeacon ? 1 : 0) +
      (nearKurganWard ? 2 : 0) +
      heroArmorDelta,
  );
  const blizzardSlow = world.blizzardActive ? 0.88 : 1;
  const oathSpeed = u.faction === 'player' ? 1 + oathMod.speedBonus : 1;
  const speedMult =
    (u.buffTimer > 0 ? 1.25 : 1) *
    (u.slowTimer > 0 ? 0.45 : 1) *
    ((u.freezeTimer ?? 0) > 0 || (u.immobilizedTimer ?? 0) > 0 ? 0 : 1) *
    (u.fleeing ? 1.15 : 1) *
    blizzardSlow *
    oathSpeed;
  const moveSpeed =
    (s.moveSpeed + velesCount * 1.1 + (isVeteran ? 0.35 : 0) + (nearCapturedBeacon ? 0.45 : 0)) * speedMult;
  const attackCooldown =
    s.attackCooldown * Math.pow(0.82, svarogCount) * (isVeteran ? 0.92 : 1) * (nearKurganWard ? 0.86 : 1);

  return {
    damage,
    armor,
    maxHp: u.maxHp,
    maxMp: u.maxMp,
    moveSpeed,
    attackCooldown,
  };
}

export function getTerrainSpeedMult(world: WorldState, u: UnitEntity): number {
  const ch = world.chapter ?? 1;
  const roadDist = getRoadDistance(ch, u.x, u.z);
  if (roadDist <= 2.4) {
    return 1.12;
  }
  const riverDist = getRiverDistance(ch, u.x, u.z);
  if (riverDist < 2.15) {
    const bridges = getMapLayout(ch).bridges;
    let onBridge = false;
    for (let i = 0; i < bridges.length; i++) {
      const br = bridges[i];
      const dx = u.x - br.x;
      const dz = u.z - br.z;
      if (dx * dx + dz * dz <= 12.96) { // 3.6^2
        onBridge = true;
        break;
      }
    }
    if (!onBridge) {
      if (u.kind === 'vodyanoy') return 1.15;
      if (u.kind === 'likho' || u.kind === 'striga' || u.kind === 'spirit_wolf') return 1.0;
      return 0.78;
    }
  }
  return 1.0;
}

function nextId(world: WorldState, prefix: string): string {
  world.nextEntitySeq += 1;
  return `${prefix}_${world.nextEntitySeq}`;
}

export function createUnit(
  world: WorldState,
  kind: UnitKind,
  x: number,
  z: number,
  order: UnitEntity['order'] = { type: 'idle' },
  factionOverride?: Faction,
): UnitEntity {
  const s = UNIT_STATS[kind];
  const faction: Faction = factionOverride ?? s.faction;
  const diff = DIFFICULTY_MODIFIERS[world.difficulty];
  const trialDef = world.campaignModifiers?.trialId
    ? CHRONICLE_TRIALS.find((t) => t.id === world.campaignModifiers?.trialId)
    : undefined;
  const ngMult = world.campaignModifiers?.ngPlusActive ? 1.4 : 1;
  const hpMult = faction === 'nav' ? diff.enemyHpMult * ngMult * (trialDef?.modifiers.enemyMult ?? 1) : 1;
  const oakHpBonus = faction === 'player' ? (world.upgrades?.oak_shields ?? 0) * 30 : 0;
  const isMirrorHero = faction === 'player' && (kind === 'boss_leshy' || kind === 'boss_kikimora_pepelnaya');
  const baseHp = isMirrorHero ? Math.round(s.maxHp * 0.65) : s.maxHp;
  const maxHp = Math.round(baseHp * hpMult) + oakHpBonus;
  const maxMp = isMirrorHero ? Math.max(s.maxMp, 220) : s.maxMp;
  return {
    id: nextId(world, kind),
    kind,
    faction,
    x,
    y: 0,
    z,
    vx: 0,
    vz: 0,
    facing: faction === 'player' ? -Math.PI * 0.25 : Math.PI * 0.75,
    hp: maxHp,
    maxHp,
    mp: maxMp,
    maxMp,
    level: 1,
    xp: 0,
    xpToNext: 120,
    attackTimer: 0,
    windupTimer: 0,
    windupTargetId: null,
    hitFlashTimer: 0,
    buffTimer: 0,
    slowTimer: 0,
    koTimer: 0,
    dead: false,
    inventory: s.isHero || isMirrorHero ? [] : undefined,
    jumpTime: 0,
    jumpDuration: 0.58,
    jumpStartX: x,
    jumpStartZ: z,
    jumpTargetX: x,
    jumpTargetZ: z,
    jumpCooldown: 0,
    landSquashTimer: 0,
    order,
    bossPhase: s.isBoss && faction === 'nav' ? 1 : undefined,
    bossSlamTimer: world.difficulty === 'nightmare' ? 5.8 : 7.5,
    bossTelegraphTimer: 0,
    bossTelegraphX: x,
    bossTelegraphZ: z,
    stridePhase: Math.random() * Math.PI * 2,
    morale: 100,
    workerRole: kind === 'kholop' ? 'gold' : undefined,
    idleTimer: kind === 'kholop' ? 0 : undefined,
    eliteModifier:
      world.campaignModifiers?.ngPlusActive && faction === 'nav' && !s.isBoss && world.nextEntitySeq % 5 === 0
        ? (['shield', 'dash', 'heal'] as const)[world.nextEntitySeq % 3]
        : undefined,
  };
}

export function createBuilding(
  world: WorldState,
  kind: BuildingKind,
  x: number,
  z: number,
  factionOverride?: Faction,
): BuildingEntity {
  const s = BUILDING_STATS[kind];
  const faction: Faction = factionOverride ?? s.faction;
  const diff = DIFFICULTY_MODIFIERS[world.difficulty];
  const ngMult = world.campaignModifiers?.ngPlusActive ? 1.4 : 1;
  const maxHp = faction === 'nav' ? Math.round(s.maxHp * diff.enemyHpMult * ngMult) : s.maxHp;
  return {
    id: nextId(world, kind),
    kind,
    faction,
    x,
    z,
    hp: maxHp,
    maxHp,
    radius: s.radius,
    attackTimer: 0,
    hitFlashTimer: 0,
    dead: false,
    rallyX: x + 4.5,
    rallyZ: z - 4.5,
    queue: [],
  };
}

function buildHeroAbilitiesForPath(list: AbilityState[], vedunyaPath: boolean): AbilityState[] {
  return list.map((a) => ({
    ...a,
    cooldown: vedunyaPath ? Math.round(a.cooldown * 0.8 * 10) / 10 : a.cooldown,
    autocast: false,
  }));
}

export function createInitialWorld(
  phase: WorldState['phase'] = 'title',
  difficulty: DifficultyLevel = 'normal',
  chapter: ChapterId = 1,
  options?: {
    mode?: GameMode;
    modifiers?: CampaignRuntimeModifiers;
    skipTutorial?: boolean;
    mirrorMissionId?: MirrorMissionId;
    epicCampaignId?: EpicCampaignId;
    oaths?: OathId[];
  },
): WorldState {
  const diff = DIFFICULTY_MODIFIERS[difficulty];
  const modifiers = options?.modifiers;
  const mode: GameMode = options?.mode ?? (modifiers?.ngPlusActive ? 'ng_plus' : 'campaign');
  const campaignTrack: CampaignTrack =
    mode === 'mirror' ? 'mirror' : mode === 'epic' ? 'epic' : 'druzhina';
  const mirrorMissionId = options?.mirrorMissionId ?? modifiers?.mirrorMissionId ?? 1;
  const epicCampaignId = options?.epicCampaignId ?? modifiers?.epicCampaignId ?? 'epic_perun';
  const oaths = options?.oaths ?? modifiers?.activeOaths ?? [];
  const mirrorMission = campaignTrack === 'mirror' ? getMirrorMission(mirrorMissionId) : null;
  const epicCampaign = campaignTrack === 'epic' ? getEpicCampaign(epicCampaignId) : null;
  const effectiveChapter: ChapterId =
    mirrorMission?.chapterMap ?? epicCampaign?.chapterMap ?? chapter;

  const chDef = CHAPTER_DEFS[effectiveChapter] ?? CHAPTER_DEFS[1];
  const bounds = getChapterBounds(effectiveChapter);
  const vedunyaPath = modifiers?.ch10Path === 'vedunya';
  const march = modifiers?.marchBonuses;
  const oathMod = aggregateOathModifiers(oaths);
  const endlessFirst = mode === 'endless' ? generateEndlessWave(1, modifiers?.endlessSeed) : null;
  const wavesList = mirrorMission ? mirrorMission.waves : chDef.waves;
  const baseFirstDelay = endlessFirst ? endlessFirst.spawnDelaySec : (wavesList[0]?.delay ?? 90);
  const initialDelay = endlessFirst
    ? endlessFirst.spawnDelaySec
    : Math.max(
        20,
        Math.round(
          baseFirstDelay *
            diff.waveDelayMult *
            (modifiers?.trialId === 'trial_no_smithy' ? 0.8 : 1) *
            (march?.waveDelayMult ?? 1) *
            oathMod.waveDelayMult,
        ),
      );
  const skipTut = options?.skipTutorial ?? false;

  const baseGold = mirrorMission
    ? mirrorMission.startingGold
    : epicCampaign
      ? epicCampaign.startingGold
      : Math.max(250, diff.startingGold + chDef.startingGoldBonus);
  const baseWood = mirrorMission
    ? mirrorMission.startingWood
    : epicCampaign
      ? epicCampaign.startingWood
      : Math.max(180, diff.startingWood + chDef.startingWoodBonus);

  const hero1Abilities =
    campaignTrack === 'mirror'
      ? buildHeroAbilitiesForPath(MIRROR_LESHY_ABILITIES, false)
      : buildHeroAbilitiesForPath(INITIAL_HERO_ABILITIES, vedunyaPath);
  const hero2Abilities =
    campaignTrack === 'mirror'
      ? buildHeroAbilitiesForPath(MIRROR_KIKIMORA_ABILITIES, false)
      : buildHeroAbilitiesForPath(INITIAL_HERO2_ABILITIES, vedunyaPath);

  const world: WorldState = {
    phase,
    outcome: null,
    mode,
    campaignTrack,
    mirrorMissionId: campaignTrack === 'mirror' ? mirrorMissionId : undefined,
    epicCampaignId: campaignTrack === 'epic' ? epicCampaignId : undefined,
    oaths,
    cavernDarkness: effectiveChapter >= 13,
    isNight: oathMod.eternalStorm ? true : undefined,
    blizzardActive: oathMod.eternalStorm ? true : undefined,
    difficulty,
    chapter: effectiveChapter,
    formation: 'line',
    mapHalfSize: bounds.mapHalfSize,
    playableHalfSize: bounds.playableHalfSize,
    elapsed: 0,
    hitstopTimer: 0,
    trauma: 0,
    gold: baseGold + (march?.startingGoldBonus ?? 0),
    wood: baseWood + (march?.startingWoodBonus ?? 0),
    stone: 120,
    faith: Math.min(vedunyaPath ? 150 : 100, 40 + (march?.startingFaithBonus ?? 0)),
    maxFaith: vedunyaPath ? 150 : 100,
    provisions: 120,
    maxProvisions: 140,
    upkeepTimer: 0,
    kapishcheFaithTimer: 0,
    autoBuild: false,
    workerPriorities: { wood: 30, gold: 40, food: 20, build: 10 },
    skipTutorial: skipTut,
    tutorialStep: 1,
    tutorialDone: effectiveChapter !== 1 || campaignTrack !== 'druzhina' || skipTut,
    tutorialWoodDelta: 0,
    lastPlayerOrderTime: 0,
    wave: 0,
    maxWaves: mode === 'endless' ? 999 : wavesList.length,
    waveTimer: initialDelay,
    bossSpawned: false,
    kills: 0,
    unitsLost: 0,
    commandMode: 'normal',
    pendingBuildKind: null,
    selectedUnitIds: [],
    selectedBuildingId: null,
    controlGroups: { 1: [], 2: [], 3: [] },
    abilities: hero1Abilities,
    hero2Abilities,
    heroAbilitiesByKind: {
      voivode: buildHeroAbilitiesForPath(INITIAL_HERO_ABILITIES, vedunyaPath),
      vedunya: buildHeroAbilitiesForPath(INITIAL_HERO2_ABILITIES, vedunyaPath),
      vereteynik: buildHeroAbilitiesForPath(INITIAL_VERETEYNIK_ABILITIES, vedunyaPath),
      dobrynya: buildHeroAbilitiesForPath(INITIAL_DOBRYNYA_ABILITIES, vedunyaPath),
      malusha: buildHeroAbilitiesForPath(INITIAL_MALUSHA_ABILITIES, vedunyaPath),
      boss_leshy: buildHeroAbilitiesForPath(MIRROR_LESHY_ABILITIES, false),
      boss_kikimora_pepelnaya: buildHeroAbilitiesForPath(MIRROR_KIKIMORA_ABILITIES, false),
    },
    upgrades: {
      forged_blades: 0,
      oak_shields: 0,
      bodkin_arrows: 0,
      rod_blessing: 0,
    },
    relicDrops: [],
    quests: [],
    fogGrid: createFogGrid(),
    units: [],
    buildings: [],
    resources: [],
    projectiles: [],
    events: [],
    nextEntitySeq: 0,
    announcementWave: null,
    announcementTimer: 0,
    seenUnitKinds:
      campaignTrack === 'mirror'
        ? ['boss_leshy', 'navka', 'upyr', 'kostnoy_griden', 'kholop']
        : ['voivode', 'ratnik', 'luchnik', 'kholop'],
    slainByKind: {},
    activeDialogues: [],
    discoveredEggs: [],
    endlessModifierId: endlessFirst?.modifierId,
    campaignModifiers: modifiers,
  };

  const layout = getMapLayout(effectiveChapter);
  world.quests.push(...buildChapterQuests(effectiveChapter, layout, campaignTrack));

  // Player Stronghold Complex (chapter-specific clearing)
  const detinets = createBuilding(world, 'detinets', layout.detinets.x, layout.detinets.z);
  detinets.rallyX = layout.resources.goldHome.x + 2.5;
  detinets.rallyZ = layout.resources.goldHome.z;
  const kazarma = createBuilding(world, 'kazarma', layout.kazarma.x, layout.kazarma.z);
  kazarma.rallyX = layout.rallyDefault.x;
  kazarma.rallyZ = layout.rallyDefault.z;
  const kapishche = createBuilding(world, 'kapishche', layout.kapishche.x, layout.kapishche.z);
  kapishche.rallyX = layout.rallyDefault.x;
  kapishche.rallyZ = layout.rallyDefault.z;
  const vezha = createBuilding(world, 'vezha', layout.vezha.x, layout.vezha.z);
  world.buildings.push(detinets, kazarma, kapishche, vezha);

  // Enemy Cursed Monoliths & Kurgan Barrows
  for (const mPos of layout.monoliths) {
    world.buildings.push(createBuilding(world, 'monolith', mPos.x, mPos.z));
  }
  for (const kPos of layout.kurgans) {
    world.buildings.push(createBuilding(world, 'kurgan', kPos.x, kPos.z));
  }

  // Neutral Map Landmarks (Veles Trading Tent, Ancestral Spring & Watch-Beacons)
  world.buildings.push(
    createBuilding(world, 'merchant', layout.merchant.x, layout.merchant.z),
    createBuilding(world, 'fountain', layout.fountain.x, layout.fountain.z),
  );
  for (const bPos of layout.mayaks) {
    const mayak = createBuilding(world, 'mayak', bPos.x, bPos.z);
    mayak.captured = false;
    world.buildings.push(mayak);
  }

  // Resource nodes
  const goldHome: ResourceNode = {
    id: 'res_gold_home',
    kind: 'gold',
    name: layout.resources.goldHome.name,
    x: layout.resources.goldHome.x,
    z: layout.resources.goldHome.z,
    remaining: layout.resources.goldHome.remaining,
    maxRemaining: layout.resources.goldHome.remaining,
    radius: 1.7,
  };
  const goldContest: ResourceNode = {
    id: 'res_gold_mid',
    kind: 'gold',
    name: layout.resources.goldMid.name,
    x: layout.resources.goldMid.x,
    z: layout.resources.goldMid.z,
    remaining: layout.resources.goldMid.remaining,
    maxRemaining: layout.resources.goldMid.remaining,
    radius: 1.7,
  };
  const woodHome: ResourceNode = {
    id: 'res_wood_home',
    kind: 'wood',
    name: layout.resources.woodHome.name,
    x: layout.resources.woodHome.x,
    z: layout.resources.woodHome.z,
    remaining: layout.resources.woodHome.remaining,
    maxRemaining: layout.resources.woodHome.remaining,
    radius: 2.0,
  };
  world.resources.push(goldHome, goldContest, woodHome);
  for (let i = 0; i < layout.extraResources.length; i++) {
    const er = layout.extraResources[i];
    world.resources.push({
      id: `res_extra_${i + 1}`,
      kind: er.kind,
      name: er.name,
      x: er.x,
      z: er.z,
      remaining: er.remaining,
      maxRemaining: er.remaining,
      radius: er.kind === 'wood' ? 2.0 : er.kind === 'fishing' ? 2.1 : 1.7,
    });
  }

  // Ensure every chapter has fishing, berries, stone, and >=4 gold (Vatto) deposits
  const limit = playableLimit(world);
  const clampCoord = (v: number) => Math.max(-limit + 4, Math.min(limit - 4, v));
  if (!world.resources.some((r) => r.kind === 'fishing')) {
    const br = layout.bridges[0] ?? { x: 0, z: 0 };
    world.resources.push({
      id: 'res_fishing_auto',
      kind: 'fishing',
      name: 'Рыбное место',
      x: clampCoord(br.x - 4.5),
      z: clampCoord(br.z + 4.5),
      remaining: 9999,
      maxRemaining: 9999,
      radius: 2.1,
    });
  }
  if (!world.resources.some((r) => r.kind === 'berries')) {
    world.resources.push({
      id: 'res_berries_auto',
      kind: 'berries',
      name: 'Ягодник и боровики',
      x: clampCoord(layout.detinets.x - 6.5),
      z: clampCoord(layout.detinets.z - 5.5),
      remaining: 120,
      maxRemaining: 120,
      radius: 1.7,
    });
  }
  if (!world.resources.some((r) => r.kind === 'stone')) {
    world.resources.push({
      id: 'res_stone_auto',
      kind: 'stone',
      name: 'Каменный карьер',
      x: clampCoord(layout.detinets.x - 7.5),
      z: clampCoord(layout.detinets.z + 6.5),
      remaining: 600,
      maxRemaining: 600,
      radius: 1.8,
    });
  }
  const goldCount = world.resources.filter((r) => r.kind === 'gold').length;
  if (goldCount < 4) {
    const mono = layout.monoliths[0] ?? { x: 26, z: -26 };
    world.resources.push({
      id: 'res_gold_nav_flank',
      kind: 'gold',
      name: 'Россыпь у Нави',
      x: clampCoord(mono.x * 0.65),
      z: clampCoord(mono.z * 0.45),
      remaining: 700,
      maxRemaining: 700,
      radius: 1.7,
    });
  }

  // Starting player force
  const heroKind: UnitKind = campaignTrack === 'mirror' ? 'boss_leshy' : 'voivode';
  const hero = createUnit(world, heroKind, layout.playerUnits.voivode.x, layout.playerUnits.voivode.z, { type: 'idle' }, 'player');
  hero.inventory = ['living_water'];
  world.units.push(hero);

  if (campaignTrack === 'mirror') {
    for (let i = 0; i < 2; i++) {
      world.units.push(createUnit(world, 'kostnoy_griden', layout.playerUnits.voivode.x + 2 + i * 1.6, layout.playerUnits.voivode.z - 2, { type: 'idle' }, 'player'));
      world.units.push(createUnit(world, 'navka', layout.playerUnits.voivode.x - 1.5 + i * 1.5, layout.playerUnits.voivode.z - 3, { type: 'idle' }, 'player'));
      world.units.push(createUnit(world, 'upyr', layout.playerUnits.voivode.x + 3.2, layout.playerUnits.voivode.z + i * 1.5, { type: 'idle' }, 'player'));
    }
    if (mirrorMission?.heroes.includes('boss_kikimora_pepelnaya')) {
      const kikiHero = createUnit(world, 'boss_kikimora_pepelnaya', hero.x + 2.4, hero.z + 1.8, { type: 'idle' }, 'player');
      kikiHero.inventory = ['living_water'];
      world.units.push(kikiHero);
    }
  } else {
    for (const rp of layout.playerUnits.ratniks) {
      world.units.push(createUnit(world, 'ratnik', rp.x, rp.z));
    }
    if (!oathMod.blockRanged) {
      for (const lp of layout.playerUnits.luchniks) {
        world.units.push(createUnit(world, 'luchnik', lp.x, lp.z));
      }
    } else {
      for (const lp of layout.playerUnits.luchniks) {
        world.units.push(createUnit(world, 'ratnik', lp.x, lp.z));
      }
    }
  }

  // 4 starting workers (gold, wood, provisions, gold) + extra from March bonuses
  const foodNode = world.resources.find((r) => r.kind === 'berries') ?? world.resources.find((r) => r.kind === 'fishing');
  const k1 = createUnit(world, 'kholop', layout.playerUnits.goldWorker.x, layout.playerUnits.goldWorker.z, {
    type: 'gather',
    nodeId: goldHome.id,
    carrying: null,
    amount: 0,
    returning: false,
  });
  k1.workerRole = 'gold';
  const k2 = createUnit(world, 'kholop', layout.playerUnits.woodWorker.x, layout.playerUnits.woodWorker.z, {
    type: 'gather',
    nodeId: woodHome.id,
    carrying: null,
    amount: 0,
    returning: false,
  });
  k2.workerRole = 'wood';
  const k3 = createUnit(
    world,
    'kholop',
    foodNode ? foodNode.x + 2.2 : layout.detinets.x - 4.0,
    foodNode ? foodNode.z + 1.5 : layout.detinets.z - 4.0,
    foodNode
      ? {
          type: 'gather',
          nodeId: foodNode.id,
          carrying: null,
          amount: 0,
          returning: false,
        }
      : { type: 'idle' },
  );
  k3.workerRole = 'provisions';
  const k4 = createUnit(
    world,
    'kholop',
    clampCoord(layout.playerUnits.goldWorker.x + 1.6),
    clampCoord(layout.playerUnits.goldWorker.z - 2.0),
    {
      type: 'gather',
      nodeId: goldHome.id,
      carrying: null,
      amount: 0,
      returning: false,
    },
  );
  k4.workerRole = 'gold';
  world.units.push(k1, k2, k3, k4);
  for (let ew = 0; ew < (march?.extraWorkers ?? 0); ew++) {
    const extraW = createUnit(
      world,
      'kholop',
      clampCoord(layout.playerUnits.woodWorker.x + 1.4 + ew * 1.2),
      clampCoord(layout.playerUnits.woodWorker.z + 1.4),
      {
        type: 'gather',
        nodeId: woodHome.id,
        carrying: null,
        amount: 0,
        returning: false,
      },
    );
    extraW.workerRole = 'wood';
    world.units.push(extraW);
  }

  if (campaignTrack !== 'mirror') {
    if (chDef.startWithVedunya) {
      const pos = layout.playerUnits.vedunya ?? { x: hero.x + 2.2, z: hero.z + 1.8 };
      const hero2 = createUnit(world, 'vedunya', pos.x, pos.z);
      hero2.inventory = ['living_water'];
      world.units.push(hero2);
    }
    if (chDef.startWithVereteynik) {
      const vHero = createUnit(world, 'vereteynik', hero.x - 2.2, hero.z + 1.8);
      vHero.inventory = [];
      world.units.push(vHero);
    }
    if (chDef.startWithDobrynya) {
      const dHero = createUnit(world, 'dobrynya', hero.x + 2.5, hero.z - 1.5);
      dHero.inventory = [];
      world.units.push(dHero);
    }
    if (chDef.startWithMalusha) {
      const mHero = createUnit(world, 'malusha', hero.x - 2.5, hero.z - 1.5);
      mHero.inventory = [];
      world.units.push(mHero);
    }
  }
  if (modifiers?.trialId === 'trial_solo') {
    world.units = world.units.filter((u) => isPlayerHeroUnit(u) || u.kind === 'kholop');
  }
  world.selectedUnitIds = [hero.id];

  // Forward outpost defenders
  for (let oi = 0; oi < layout.navOutpost.length; oi++) {
    const nav = layout.navOutpost[oi];
    if (campaignTrack === 'mirror') {
      const druzhKind: UnitKind = oi % 3 === 0 ? 'ratnik' : oi % 3 === 1 ? 'luchnik' : 'volkhv';
      world.units.push(createUnit(world, druzhKind, nav.x, nav.z, { type: 'idle' }, 'nav'));
    } else {
      world.units.push(createUnit(world, nav.kind, nav.x, nav.z));
    }
  }

  // Guarded Creep Camps holding Slavic Relics
  const spawnCreep = (kind: UnitKind, x: number, z: number, dropRelicId?: RelicId, fOverride?: Faction) => {
    const u = createUnit(world, kind, x, z, { type: 'idle' }, fOverride);
    u.isCreepGuard = true;
    u.guardX = x;
    u.guardZ = z;
    if (dropRelicId) u.dropRelicId = dropRelicId;
    world.units.push(u);
  };

  for (let ci = 0; ci < layout.creepCamps.length; ci++) {
    const cc = layout.creepCamps[ci];
    if (campaignTrack === 'mirror') {
      spawnCreep(ci % 2 === 0 ? 'ratnik' : 'volkhv', cc.x, cc.z, cc.relic, 'nav');
    } else {
      spawnCreep(cc.kind, cc.x, cc.z, cc.relic);
    }
  }

  if (layout.initialBoss && campaignTrack !== 'mirror') {
    const boss = createUnit(world, 'leshy', layout.initialBoss.x, layout.initialBoss.z);
    boss.isCreepGuard = true;
    boss.guardX = layout.initialBoss.x;
    boss.guardZ = layout.initialBoss.z;
    world.units.push(boss);
    world.bossSpawned = true;
  }

  initChapterSpecials(world, effectiveChapter, layout, { createUnit, createBuilding });

  updateFogOfWar(world);
  world.lastObjectiveId = computeCurrentObjective(world)?.id;
  return world;
}

export function getSupplyCounts(world: WorldState): { used: number; cap: number } {
  let used = 0;
  for (const u of world.units) {
    if (!u.dead && u.faction === 'player') {
      used += getEffectiveTrainCosts(world, u.kind).supplyCost;
    }
  }
  let cap = world.campaignModifiers?.stoyankaSupplyBonus ?? 0;
  for (const b of world.buildings) {
    if (!b.dead && b.faction === 'player' && !b.underConstruction) {
      cap += BUILDING_STATS[b.kind].supplyProvided;
    }
  }
  return { used, cap };
}

export function getMaxProvisions(world: WorldState): number {
  const base = world.chapter === 3 ? 120 : 140;
  if (_stepCacheWorld === world) {
    return base + _ambars.length * 100;
  }
  let completedAmbars = 0;
  for (let i = 0; i < world.buildings.length; i++) {
    const b = world.buildings[i];
    if (!b.dead && b.faction === 'player' && b.kind === 'ambar' && !b.underConstruction) {
      completedAmbars++;
    }
  }
  return base + completedAmbars * 100;
}

export function canPlaceBuilding(
  world: WorldState,
  kind: BuildingKind,
  x: number,
  z: number,
): { ok: boolean; reason?: string } {
  if (
    kind !== 'vezha' &&
    kind !== 'kapishche' &&
    kind !== 'kazarma' &&
    kind !== 'trapeznaya' &&
    kind !== 'ambar' &&
    kind !== 'strelnitsa' &&
    kind !== 'wall'
  ) {
    return { ok: false, reason: 'Invalid building type' };
  }
  const bStats = BUILDING_STATS[kind];
  if (
    world.gold < bStats.goldCost ||
    world.wood < bStats.woodCost ||
    world.stone < (bStats.stoneCost ?? 0)
  ) {
    return { ok: false, reason: 'Insufficient Gold, Timber, or Stone' };
  }
  const margin = bStats.radius + 0.6;
  const limit = playableLimit(world);
  if (Math.abs(x) > limit - margin || Math.abs(z) > limit - margin) {
    return { ok: false, reason: 'Out of playable bounds' };
  }
  // Keep river channel clear for the current chapter's river curve
  const riverDist = getRiverDistance(world.chapter ?? 1, x, z);
  if (riverDist < 3.6 + bStats.radius * 0.45) {
    return { ok: false, reason: 'Cannot build in the river' };
  }
  for (let i = 0; i < world.buildings.length; i++) {
    const b = world.buildings[i];
    if (b.dead) continue;
    const dx = b.x - x;
    const dz = b.z - z;
    const minDist = b.radius + bStats.radius + 1.1;
    if (dx * dx + dz * dz < minDist * minDist) {
      return { ok: false, reason: 'Too close to another building' };
    }
  }
  for (let i = 0; i < world.resources.length; i++) {
    const r = world.resources[i];
    if (r.remaining <= 0) continue;
    const dx = r.x - x;
    const dz = r.z - z;
    const minDist = r.radius + bStats.radius + 0.9;
    if (dx * dx + dz * dz < minDist * minDist) {
      return { ok: false, reason: 'Too close to resource node' };
    }
  }
  return { ok: true };
}

export function startBuildingConstruction(
  world: WorldState,
  workerIds: string[],
  kind: BuildingKind,
  x: number,
  z: number,
): { ok: boolean; buildingId?: string; reason?: string } {
  const check = canPlaceBuilding(world, kind, x, z);
  if (!check.ok) return { ok: false, reason: check.reason };

  const workers = world.units.filter(
    (u) => !u.dead && u.faction === 'player' && u.kind === 'kholop' && workerIds.includes(u.id),
  );
  if (workers.length === 0) {
    return { ok: false, reason: 'Select a worker to build' };
  }

  const bStats = BUILDING_STATS[kind];
  world.gold -= bStats.goldCost;
  world.wood -= bStats.woodCost;
  world.stone -= bStats.stoneCost ?? 0;
  world.lastPlayerOrderTime = world.elapsed;
  if (kind === 'trapeznaya') {
    world.tutorialTrapeznayaPlaced = true;
  }

  const bld = createBuilding(world, kind, x, z);
  bld.underConstruction = true;
  bld.buildProgress = 0.08;
  bld.hp = Math.max(45, Math.round(bStats.maxHp * 0.1));
  if (kind === 'trapeznaya') {
    bld.rallyRole = 'gold';
    bld.autoRecruitTimer = 0;
  }
  world.buildings.push(bld);

  for (const w of workers) {
    w.workerRole = 'build';
    w.idleTimer = 0;
    w.order = { type: 'build', buildingId: bld.id };
  }

  world.events.push({ type: 'build_start', x, z, faction: 'player' });
  updateFogOfWar(world);
  return { ok: true, buildingId: bld.id };
}

export function setBuildingRallyPoint(world: WorldState, buildingId: string, x: number, z: number): boolean {
  const b = world.buildings.find((item) => item.id === buildingId && !item.dead && item.faction === 'player');
  if (!b) return false;
  const limit = playableLimit(world);
  b.rallyX = Math.max(-limit, Math.min(limit, x));
  b.rallyZ = Math.max(-limit, Math.min(limit, z));
  world.lastPlayerOrderTime = world.elapsed;
  world.events.push({ type: 'order_ack', x: b.rallyX, z: b.rallyZ, faction: 'player' });
  return true;
}

export function cycleBuildingRallyRole(world: WorldState, buildingId: string, explicitRole?: WorkerRole): WorkerRole | null {
  const b = world.buildings.find((item) => item.id === buildingId && !item.dead && item.faction === 'player');
  if (!b || b.kind !== 'trapeznaya') return null;
  const order: WorkerRole[] = ['gold', 'wood', 'provisions', 'build'];
  const current = b.rallyRole ?? 'gold';
  const next = explicitRole ?? order[(order.indexOf(current) + 1) % order.length];
  b.rallyRole = next;
  world.lastPlayerOrderTime = world.elapsed;
  return next;
}

export function issueBuildOrder(world: WorldState, workerIds: string[], buildingId: string): void {
  const b = world.buildings.find((item) => item.id === buildingId && !item.dead && item.underConstruction);
  if (!b) return;
  world.lastPlayerOrderTime = world.elapsed;
  for (const u of world.units) {
    if (!u.dead && u.faction === 'player' && u.kind === 'kholop' && workerIds.includes(u.id)) {
      u.workerRole = 'build';
      u.idleTimer = 0;
      u.order = { type: 'build', buildingId };
    }
  }
  world.events.push({ type: 'order_ack', x: b.x, z: b.z, faction: 'player' });
}

export function trainUnit(
  world: WorldState,
  buildingId: string,
  unitKind: UnitKind,
): { ok: boolean; reason?: string } {
  if (world.campaignModifiers?.trialId === 'trial_solo' && unitKind !== 'kholop') {
    return { ok: false, reason: 'В испытании «Один в поле воевода» найм бойцов запрещён' };
  }
  const oathMod = aggregateOathModifiers(world.oaths ?? world.campaignModifiers?.activeOaths);
  if (oathMod.blockRanged && (unitKind === 'luchnik' || unitKind === 'strelomet')) {
    return { ok: false, reason: 'Клятва Железа запрещает стрелков и стреломёты' };
  }
  const b = world.buildings.find((item) => item.id === buildingId && !item.dead);
  if (!b || b.faction !== 'player' || b.underConstruction) {
    return { ok: false, reason: 'Здание недоступно' };
  }
  const trainable = getTrainableUnitsForBuilding(world, b.kind);
  if (!trainable.includes(unitKind)) {
    return { ok: false, reason: 'Нельзя обучить здесь' };
  }
  if (b.queue.length >= 5) {
    return { ok: false, reason: 'Очередь заполнена' };
  }

  if (unitKind === 'vedunya') {
    const existsOrQueued =
      world.units.some((u) => !u.dead && u.kind === 'vedunya') ||
      world.buildings.some((bld) => !bld.dead && bld.queue.some((q) => q.kind === 'vedunya'));
    if (existsOrQueued) {
      return { ok: false, reason: 'Ведунья уже призвана' };
    }
  }

  const costs = getEffectiveTrainCosts(world, unitKind);
  const supply = getSupplyCounts(world);
  const queuedSupply = world.buildings
    .filter((bld) => !bld.dead && bld.faction === 'player')
    .reduce(
      (sum, bld) => sum + bld.queue.reduce((qSum, item) => qSum + getEffectiveTrainCosts(world, item.kind).supplyCost, 0),
      0,
    );
  if (supply.used + queuedSupply + costs.supplyCost > supply.cap) {
    return { ok: false, reason: 'Недостаточно припасов дружины' };
  }
  if (world.gold < costs.goldCost || world.wood < costs.woodCost) {
    return { ok: false, reason: 'Недостаточно злата или леса' };
  }

  world.gold -= costs.goldCost;
  world.wood -= costs.woodCost;
  b.queue.push({ kind: unitKind, remaining: costs.trainTime, total: costs.trainTime });
  return { ok: true };
}

export function researchUpgrade(
  world: WorldState,
  buildingId: string,
  upgradeId: UpgradeId,
): { ok: boolean; reason?: string } {
  if (world.campaignModifiers?.trialId === 'trial_no_smithy' && (upgradeId === 'forged_blades' || upgradeId === 'bodkin_arrows' || upgradeId === 'oak_shields')) {
    return { ok: false, reason: 'В испытании «Голые клинки» кузня отключена' };
  }
  const b = world.buildings.find((item) => item.id === buildingId && !item.dead);
  if (!b || b.faction !== 'player' || b.underConstruction) {
    return { ok: false, reason: 'Building unavailable' };
  }
  const def = UPGRADE_DEFS[upgradeId];
  if (def.building !== b.kind) {
    return { ok: false, reason: 'Wrong building' };
  }
  if (b.researchQueue) {
    return { ok: false, reason: 'Already researching' };
  }
  const alreadyResearching = world.buildings.some(
    (bld) => !bld.dead && bld.researchQueue?.id === upgradeId,
  );
  if (alreadyResearching) {
    return { ok: false, reason: 'Research already active' };
  }
  const curLvl = world.upgrades[upgradeId] ?? 0;
  if (curLvl >= def.maxLevel) {
    return { ok: false, reason: 'Max level reached' };
  }
  const cost = getUpgradeCost(upgradeId, curLvl);
  if (world.gold < cost.gold || world.wood < cost.wood) {
    return { ok: false, reason: 'Insufficient resources' };
  }

  world.gold -= cost.gold;
  world.wood -= cost.wood;
  b.researchQueue = { id: upgradeId, remaining: def.researchTime, total: def.researchTime };
  return { ok: true };
}

function equipRelicOnHero(hero: UnitEntity, relicId: RelicId): void {
  if (!hero.inventory) hero.inventory = [];
  hero.inventory.push(relicId);
  if (relicId === 'rod_ward') {
    hero.maxHp += 120;
    hero.hp = Math.min(hero.maxHp, hero.hp + 120);
  } else if (relicId === 'perun_amulet') {
    hero.maxMp += 50;
    hero.mp = Math.min(hero.maxMp, hero.mp + 50);
  }
}

export function pickupRelicForHero(world: WorldState, hero: UnitEntity, dropIndex: number): boolean {
  if (hero.dead || !isPlayerHeroUnit(hero)) return false;
  const drop = world.relicDrops[dropIndex];
  if (!drop) return false;
  if (!hero.inventory) hero.inventory = [];
  if (hero.inventory.length >= 4) return false;

  equipRelicOnHero(hero, drop.relicId);
  world.relicDrops.splice(dropIndex, 1);
  if (world.chapter === 8) {
    advanceQuest(world, 'convoy_relics', 1, drop.x, drop.z);
  }
  world.events.push({ type: 'relic_pickup', x: drop.x, z: drop.z, label: drop.relicId });
  updateFogOfWar(world);
  return true;
}

export function buyRelicFromMerchant(
  world: WorldState,
  buildingId: string,
  relicId: RelicId,
): { ok: boolean; reason?: string } {
  if (world.phase !== 'playing') return { ok: false, reason: 'Not playing' };
  const merchant = world.buildings.find((b) => b.id === buildingId && !b.dead && b.kind === 'merchant');
  if (!merchant) return { ok: false, reason: 'Merchant not found' };

  const def = RELIC_DEFS[relicId];
  if (!def) return { ok: false, reason: 'Unknown relic' };
  if (world.gold < def.goldCost) {
    return { ok: false, reason: 'Insufficient Gold' };
  }

  let hero: UnitEntity | null = null;
  let bestDistSq = Infinity;
  for (let i = 0; i < world.units.length; i++) {
    const u = world.units[i];
    if (u.dead || !isPlayerHeroUnit(u) || (u.inventory?.length ?? 0) >= 4) continue;
    const dx = u.x - merchant.x;
    const dz = u.z - merchant.z;
    const dSq = dx * dx + dz * dz;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      hero = u;
    }
  }
  if (!hero) {
    return { ok: false, reason: 'No Hero with open relic slot' };
  }

  world.gold -= def.goldCost;
  equipRelicOnHero(hero, relicId);
  world.events.push({ type: 'relic_pickup', x: hero.x, z: hero.z, label: relicId });
  updateFogOfWar(world);
  return { ok: true };
}

export function useHeroRelic(world: WorldState, unitId: string, slotIndex: number): boolean {
  if (world.phase !== 'playing') return false;
  const hero = world.units.find((u) => u.id === unitId && !u.dead && isPlayerHeroUnit(u));
  if (!hero || !hero.inventory) return false;
  const relicId = hero.inventory[slotIndex];
  if (!relicId || !RELIC_DEFS[relicId].consumable) return false;

  if (relicId === 'living_water') {
    hero.hp = Math.min(hero.maxHp, hero.hp + 260);
    hero.mp = Math.min(hero.maxMp, hero.mp + 90);
  }
  hero.inventory.splice(slotIndex, 1);
  world.events.push({ type: 'relic_use', x: hero.x, z: hero.z, label: relicId });
  return true;
}

export function getHero(world: WorldState): UnitEntity | undefined {
  const list = _stepCacheWorld === world ? _playerHeroes : world.units;
  const targetKind: UnitKind = world.campaignTrack === 'mirror' ? 'boss_leshy' : 'voivode';
  for (let i = 0, len = list.length; i < len; i++) {
    const u = list[i];
    if (u.kind === targetKind && u.faction === 'player' && !u.dead) return u;
  }
  return undefined;
}

export function getHero2(world: WorldState): UnitEntity | undefined {
  const list = _stepCacheWorld === world ? _playerHeroes : world.units;
  const targetKind: UnitKind = world.campaignTrack === 'mirror' ? 'boss_kikimora_pepelnaya' : 'vedunya';
  for (let i = 0, len = list.length; i < len; i++) {
    const u = list[i];
    if (u.kind === targetKind && u.faction === 'player' && !u.dead) return u;
  }
  return undefined;
}

export function getHeroByKind(world: WorldState, kind: UnitKind): UnitEntity | undefined {
  const isHeroKind = UNIT_STATS[kind].isHero || (world.campaignTrack === 'mirror' && (kind === 'boss_leshy' || kind === 'boss_kikimora_pepelnaya'));
  const list = _stepCacheWorld === world && isHeroKind ? _playerHeroes : world.units;
  for (let i = 0, len = list.length; i < len; i++) {
    const u = list[i];
    if (u.kind === kind && u.faction === 'player' && !u.dead) return u;
  }
  return undefined;
}

export function getAvailableHeroes(world: WorldState): UnitEntity[] {
  const out: UnitEntity[] = [];
  const list = world.units;
  for (let i = 0, len = list.length; i < len; i++) {
    const u = list[i];
    if (!u.dead && isPlayerHeroUnit(u)) {
      out.push(u);
    }
  }
  return out;
}

export function revealHiddenFordAction(world: WorldState): { ok: boolean; reason?: string } {
  return revealHiddenFord(world);
}

export function ringVecheBellAction(world: WorldState): { ok: boolean; reason?: string } {
  return ringVecheBell(world, { createUnit, advanceQuest });
}

export function triggerEasterEggAction(world: WorldState, eggId: string, x = 0, z = 0): boolean {
  const discovered = discoverEasterEgg(world, eggId, x, z);
  if (!discovered) return false;
  if (eggId === 'egg_honey_barrows') {
    const keep = world.buildings.find((b) => !b.dead && b.kind === 'detinets');
    const bear = createUnit(world, 'bear_ally', (keep?.x ?? 0) + 4, (keep?.z ?? 0) - 4, { type: 'idle' });
    bear.lifeTimer = 45;
    world.units.push(bear);
  } else if (eggId === 'egg_hunter_lunch') {
    const hero = getHero(world) ?? getAvailableHeroes(world)[0];
    if (hero) hero.hp = Math.min(hero.maxHp, hero.hp + 5);
  }
  return true;
}

export function castHeroAbility(world: WorldState, abilityId: AbilityId, casterKind?: UnitKind): boolean {
  if (world.phase !== 'playing') return false;
  const limit = playableLimit(world);

  // Determine hero & ability pool
  if (abilityId === 'frost_nova' || abilityId === 'summon_wolf' || abilityId === 'ancestral_mend') {
    const hero2 = getHero2(world);
    if (!hero2) return false;
    const ability = world.hero2Abilities.find((a) => a.id === abilityId);
    if (!ability || ability.remainingCooldown > 0 || hero2.mp < ability.manaCost) {
      return false;
    }

    hero2.mp -= ability.manaCost;
    ability.remainingCooldown = ability.cooldown;

    if (abilityId === 'frost_nova') {
      const radius = 7.4;
      const radiusSq = radius * radius;
      const baseDmg = 65 + (hero2.level - 1) * 16;
      for (let i = 0; i < world.units.length; i++) {
        const enemy = world.units[i];
        if (enemy.dead || enemy.faction === 'player') continue;
        const dx = enemy.x - hero2.x;
        const dz = enemy.z - hero2.z;
        if (dx * dx + dz * dz <= radiusSq) {
          applyDamageToUnit(world, enemy, baseDmg, true, hero2);
          enemy.slowTimer = Math.max(enemy.slowTimer, 4.5);
        }
      }
      for (let i = 0; i < world.buildings.length; i++) {
        const b = world.buildings[i];
        if (b.dead || b.faction === 'player') continue;
        const dx = b.x - hero2.x;
        const dz = b.z - hero2.z;
        const r = radius + b.radius;
        if (dx * dx + dz * dz <= r * r) {
          applyDamageToBuilding(world, b, baseDmg * 0.5);
        }
      }
      world.trauma = Math.min(1, world.trauma + 0.3);
      world.events.push({ type: 'frost_nova', x: hero2.x, z: hero2.z, intensity: 1 });
    } else if (abilityId === 'summon_wolf') {
      for (const offsetAngle of [-0.7, 0.7]) {
        const a = hero2.facing + offsetAngle;
        const sx = Math.max(-limit, Math.min(limit, hero2.x + Math.sin(a) * 2.2));
        const sz = Math.max(-limit, Math.min(limit, hero2.z + Math.cos(a) * 2.2));
        const wolf = createUnit(world, 'spirit_wolf', sx, sz, { type: 'idle' });
        wolf.lifeTimer = 22;
        wolf.facing = hero2.facing;
        world.units.push(wolf);
      }
      world.events.push({ type: 'summon_wolf', x: hero2.x, z: hero2.z, intensity: 1 });
      updateFogOfWar(world);
    } else if (abilityId === 'ancestral_mend') {
      const pathBonus = world.campaignModifiers?.ch10Path === 'vedunya' ? 1.35 : 1;
      const healAmount = Math.round((135 + (hero2.level - 1) * 22) * pathBonus);
      for (let i = 0; i < world.units.length; i++) {
        const ally = world.units[i];
        if (ally.dead || ally.faction !== 'player') continue;
        const dx = ally.x - hero2.x;
        const dz = ally.z - hero2.z;
        if (dx * dx + dz * dz <= 56.25) {
          ally.hp = Math.min(ally.maxHp, ally.hp + healAmount);
          if (ally.maxMp > 0) {
            ally.mp = Math.min(ally.maxMp, ally.mp + 25);
          }
        }
      }
      world.events.push({ type: 'ancestral_mend', x: hero2.x, z: hero2.z, intensity: 1 });
    }
    return true;
  }

  // Vereteynik, Dobrynya, Malusha hero abilities
  if (
    abilityId === 'curse_weakness' ||
    abilityId === 'burn_taint' ||
    abilityId === 'shadow_dash' ||
    abilityId === 'shadow_stealth' ||
    abilityId === 'execute_strike' ||
    abilityId === 'rapid_build' ||
    abilityId === 'snare_trap'
  ) {
    const fallbackKind: UnitKind =
      abilityId === 'curse_weakness' || abilityId === 'burn_taint'
        ? 'vereteynik'
        : abilityId === 'shadow_dash' || abilityId === 'shadow_stealth' || abilityId === 'execute_strike'
          ? 'dobrynya'
          : 'malusha';
    const targetHeroKind = casterKind ?? fallbackKind;
    const h = getHeroByKind(world, targetHeroKind);
    if (!h) return false;
    const pool = world.heroAbilitiesByKind?.[targetHeroKind] ?? [];
    const ab = pool.find((a) => a.id === abilityId);
    if (!ab || ab.remainingCooldown > 0 || h.mp < ab.manaCost) return false;

    h.mp -= ab.manaCost;
    ab.remainingCooldown = ab.cooldown;

    if (abilityId === 'curse_weakness') {
      for (let i = 0; i < world.units.length; i++) {
        const enemy = world.units[i];
        if (enemy.dead || enemy.faction !== 'nav') continue;
        const dx = enemy.x - h.x;
        const dz = enemy.z - h.z;
        if (dx * dx + dz * dz <= 72.25) {
          enemy.curseTimer = 8.0;
          enemy.slowTimer = Math.max(enemy.slowTimer, 2.5);
        }
      }
      world.events.push({ type: 'frost_nova', x: h.x, z: h.z, intensity: 0.8 });
    } else if (abilityId === 'burn_taint') {
      burnTaintAroundUnit(world, h.x, h.z, 9.5, advanceQuest);
      const burnDmg = 70 + h.level * 12;
      for (let i = 0; i < world.units.length; i++) {
        const enemy = world.units[i];
        if (enemy.dead || enemy.faction !== 'nav') continue;
        const dx = enemy.x - h.x;
        const dz = enemy.z - h.z;
        if (dx * dx + dz * dz <= 42.25) {
          applyDamageToUnit(world, enemy, burnDmg, true, h);
        }
      }
      world.events.push({ type: 'sunfire', x: h.x, z: h.z, intensity: 1 });
    } else if (abilityId === 'shadow_dash') {
      const tx = Math.max(-limit, Math.min(limit, h.x + Math.sin(h.facing) * 6.0));
      const tz = Math.max(-limit, Math.min(limit, h.z + Math.cos(h.facing) * 6.0));
      h.x = tx;
      h.z = tz;
      const dashDmg = 95 + h.level * 15;
      for (let i = 0; i < world.units.length; i++) {
        const enemy = world.units[i];
        if (enemy.dead || enemy.faction !== 'nav') continue;
        const dx = enemy.x - tx;
        const dz = enemy.z - tz;
        if (dx * dx + dz * dz <= 17.64) {
          applyDamageToUnit(world, enemy, dashDmg, true, h);
        }
      }
      world.events.push({ type: 'thunder_clap', x: tx, z: tz, intensity: 0.7 });
      updateFogOfWar(world);
    } else if (abilityId === 'shadow_stealth') {
      h.stealthTimer = 6.0;
      if (world.campaignModifiers?.ch10Path === 'will') {
        ab.remainingCooldown = Math.round(ab.cooldown * 0.7);
      }
      world.events.push({ type: 'war_cry', x: h.x, z: h.z, intensity: 0.5 });
    } else if (abilityId === 'execute_strike') {
      let target: UnitEntity | null = null;
      let lowestRatio = Infinity;
      for (let i = 0; i < world.units.length; i++) {
        const e = world.units[i];
        if (e.dead || e.faction !== 'nav') continue;
        const dx = e.x - h.x;
        const dz = e.z - h.z;
        if (dx * dx + dz * dz > 25.0) continue;
        const ratio = e.hp / e.maxHp;
        if (ratio < lowestRatio) {
          lowestRatio = ratio;
          target = e;
        }
      }
      if (target) {
        const mult = target.hp <= target.maxHp * 0.15 ? 2.0 : 1.3;
        applyDamageToUnit(world, target, Math.round((110 + h.level * 16) * mult), true, h);
        world.events.push({ type: 'heavy_hit', x: target.x, z: target.z, intensity: 1 });
      }
    } else if (abilityId === 'rapid_build') {
      for (let i = 0; i < world.buildings.length; i++) {
        const b = world.buildings[i];
        if (b.dead || b.faction !== 'player') continue;
        const dx = b.x - h.x;
        const dz = b.z - h.z;
        if (dx * dx + dz * dz > 100.0) continue;
        if (b.underConstruction) {
          b.buildProgress = Math.min(1, (b.buildProgress ?? 0) + 0.5);
          if (b.buildProgress >= 1) {
            b.underConstruction = false;
            b.hp = b.maxHp;
            if (b.kind === 'wall') advanceQuest(world, 'rebuild_walls', 1, b.x, b.z);
          }
        } else {
          b.hp = Math.min(b.maxHp, b.hp + 260);
        }
      }
      world.events.push({ type: 'build_complete', x: h.x, z: h.z, faction: 'player' });
    } else if (abilityId === 'snare_trap') {
      for (let i = 0; i < world.units.length; i++) {
        const enemy = world.units[i];
        if (enemy.dead || enemy.faction !== 'nav') continue;
        const dx = enemy.x - h.x;
        const dz = enemy.z - h.z;
        if (dx * dx + dz * dz <= 56.25) {
          enemy.slowTimer = Math.max(enemy.slowTimer, 5.5);
          const isSiege =
            enemy.kind === 'naviy_taran' ||
            enemy.kind === 'kostyanaya_katapulta' ||
            enemy.kind === 'koromyslo';
          applyDamageToUnit(world, enemy, isSiege ? 160 : 50, true, h);
        }
      }
      world.events.push({ type: 'thunder_clap', x: h.x, z: h.z, intensity: 0.75 });
    }
    return true;
  }

  const hero = casterKind ? getHeroByKind(world, casterKind) : getHero(world);
  if (!hero) return false;
  const ability = world.abilities.find((a) => a.id === abilityId);
  if (!ability || ability.remainingCooldown > 0 || hero.mp < ability.manaCost) {
    return false;
  }

  hero.mp -= ability.manaCost;
  ability.remainingCooldown = ability.cooldown;

  if (abilityId === 'thunder_clap') {
    const radius = 6.8;
    const radiusSq = radius * radius;
    const baseDmg = 95 + (hero.level - 1) * 20;
    for (let i = 0; i < world.units.length; i++) {
      const enemy = world.units[i];
      if (enemy.dead || enemy.faction === 'player') continue;
      const dx = enemy.x - hero.x;
      const dz = enemy.z - hero.z;
      if (dx * dx + dz * dz <= radiusSq) {
        applyDamageToUnit(world, enemy, baseDmg, true, hero);
        enemy.slowTimer = Math.max(enemy.slowTimer, 3.5);
      }
    }
    for (let i = 0; i < world.buildings.length; i++) {
      const b = world.buildings[i];
      if (b.dead || b.faction === 'player') continue;
      const dx = b.x - hero.x;
      const dz = b.z - hero.z;
      const r = radius + b.radius;
      if (dx * dx + dz * dz <= r * r) {
        applyDamageToBuilding(world, b, baseDmg * 0.65);
      }
    }
    world.hitstopTimer = Math.max(world.hitstopTimer, 0.055);
    world.trauma = Math.min(1, world.trauma + 0.55);
    world.events.push({ type: 'thunder_clap', x: hero.x, z: hero.z, intensity: 1 });
  } else if (abilityId === 'war_cry') {
    const radiusSq = 10.5 * 10.5;
    for (let i = 0; i < world.units.length; i++) {
      const ally = world.units[i];
      if (ally.dead || ally.faction !== 'player') continue;
      const dx = ally.x - hero.x;
      const dz = ally.z - hero.z;
      if (dx * dx + dz * dz <= radiusSq) {
        ally.buffTimer = Math.max(ally.buffTimer, 8.5);
        ally.morale = 100;
        ally.fleeing = false;
      }
    }
    world.trauma = Math.min(1, world.trauma + 0.22);
    world.events.push({ type: 'war_cry', x: hero.x, z: hero.z, intensity: 1 });
  } else if (abilityId === 'sunfire') {
    const healAmount = 165 + (hero.level - 1) * 25;
    const burnAmount = 55 + (hero.level - 1) * 12;
    burnTaintAroundUnit(world, hero.x, hero.z, 7.5, advanceQuest);
    const radiusSq = 5.5 * 5.5;
    for (let i = 0; i < world.units.length; i++) {
      const u = world.units[i];
      if (u.dead) continue;
      const dx = u.x - hero.x;
      const dz = u.z - hero.z;
      if (dx * dx + dz * dz > radiusSq) continue;
      if (u.faction === 'player') {
        u.hp = Math.min(u.maxHp, u.hp + healAmount);
      } else if (u.faction === 'nav') {
        applyDamageToUnit(world, u, burnAmount, true, hero);
      }
    }
    world.events.push({ type: 'sunfire', x: hero.x, z: hero.z, intensity: 1 });
  }

  return true;
}

export function triggerHeroJump(world: WorldState, targetX?: number, targetZ?: number): boolean {
  const hero = getHero(world);
  if (!hero || world.phase !== 'playing') return false;
  if (hero.jumpCooldown > 0 || hero.jumpTime > 0) return false;

  const limit = playableLimit(world);
  const maxRange = 11.5;
  let tx = targetX ?? hero.x + Math.sin(hero.facing) * 6.5;
  let tz = targetZ ?? hero.z + Math.cos(hero.facing) * 6.5;

  const dx = tx - hero.x;
  const dz = tz - hero.z;
  const distSq = dx * dx + dz * dz;
  if (distSq < 0.64) {
    tx = hero.x + Math.sin(hero.facing) * 5.0;
    tz = hero.z + Math.cos(hero.facing) * 5.0;
  } else if (distSq > maxRange * maxRange) {
    const invDist = maxRange / Math.sqrt(distSq);
    tx = hero.x + dx * invDist;
    tz = hero.z + dz * invDist;
  }

  tx = Math.max(-limit, Math.min(limit, tx));
  tz = Math.max(-limit, Math.min(limit, tz));

  hero.jumpStartX = hero.x;
  hero.jumpStartZ = hero.z;
  hero.jumpTargetX = tx;
  hero.jumpTargetZ = tz;
  hero.jumpDuration = 0.56;
  hero.jumpTime = 0.001;
  hero.windupTimer = 0;
  hero.windupTargetId = null;
  hero.order = { type: 'idle' };
  hero.facing = Math.atan2(tx - hero.x, tz - hero.z);

  // Banner tear check on landing/leap around Ch.5 Mokosh banners
  tearBannerAroundUnit(world, tx, tz, 6.0, advanceQuest);

  world.trauma = Math.min(1, world.trauma + 0.14);
  world.events.push({ type: 'hero_jump', x: hero.x, z: hero.z, faction: 'player' });
  return true;
}

export function setWorldFormation(world: WorldState, formation: FormationKind): void {
  world.formation = formation;
}

function collectAlivePlayerIds(world: WorldState): Set<string> {
  const aliveSet = new Set<string>();
  for (let i = 0; i < world.units.length; i++) {
    const u = world.units[i];
    if (!u.dead && u.faction === 'player') aliveSet.add(u.id);
  }
  return aliveSet;
}

export function assignControlGroup(world: WorldState, slot: 1 | 2 | 3, unitIds: string[]): void {
  const aliveSet = collectAlivePlayerIds(world);
  world.controlGroups[slot] = unitIds.filter((id) => aliveSet.has(id));
}

export function recallControlGroup(world: WorldState, slot: 1 | 2 | 3): string[] {
  const aliveSet = collectAlivePlayerIds(world);
  const cleaned = (world.controlGroups[slot] ?? []).filter((id) => aliveSet.has(id));
  world.controlGroups[slot] = cleaned;
  return cleaned;
}

export function toggleAbilityAutocast(world: WorldState, abilityId: AbilityId): boolean {
  let target =
    world.abilities.find((a) => a.id === abilityId) ??
    world.hero2Abilities.find((a) => a.id === abilityId);
  if (!target && world.heroAbilitiesByKind) {
    for (const list of Object.values(world.heroAbilitiesByKind)) {
      const found = list?.find((a) => a.id === abilityId);
      if (found) {
        target = found;
        break;
      }
    }
  }
  if (!target) return false;
  target.autocast = !target.autocast;
  return target.autocast;
}

function evaluateAbilityAutocast(world: WorldState): void {
  const units = world.units;
  const nUnits = units.length;

  const hero1 = getHero(world);
  if (hero1) {
    for (let ai = 0; ai < world.abilities.length; ai++) {
      const ab = world.abilities[ai];
      if (!ab.autocast || ab.remainingCooldown > 0 || hero1.mp < ab.manaCost) continue;
      if (ab.id === 'thunder_clap') {
        const rSq = 38.44; // 6.2^2
        let nearbyCount = 0;
        let hasBoss = false;
        for (let i = 0; i < nUnits; i++) {
          const e = units[i];
          if (e.dead || e.faction !== 'nav') continue;
          const dx = e.x - hero1.x;
          const dz = e.z - hero1.z;
          if (dx * dx + dz * dz <= rSq) {
            nearbyCount++;
            if (UNIT_STATS[e.kind].isBoss) {
              hasBoss = true;
              break;
            }
            if (nearbyCount >= 2) break;
          }
        }
        if (nearbyCount >= 2 || hasBoss) {
          castHeroAbility(world, 'thunder_clap');
        }
      } else if (ab.id === 'war_cry') {
        let enemyClose = false;
        let unbuffedCount = 0;
        for (let i = 0; i < nUnits; i++) {
          const u = units[i];
          if (u.dead) continue;
          const dx = u.x - hero1.x;
          const dz = u.z - hero1.z;
          const dSq = dx * dx + dz * dz;
          if (!enemyClose && u.faction === 'nav' && dSq <= 81.0) { // 9.0^2
            enemyClose = true;
            if (unbuffedCount >= 2) break;
          } else if (u.faction === 'player' && u.buffTimer <= 0.5 && dSq <= 90.25) { // 9.5^2
            unbuffedCount++;
            if (enemyClose && unbuffedCount >= 2) break;
          }
        }
        if (enemyClose && unbuffedCount >= 2) {
          castHeroAbility(world, 'war_cry');
        }
      } else if (ab.id === 'sunfire') {
        const rSq = 30.25; // 5.5^2
        let injuredAlly = false;
        for (let i = 0; i < nUnits; i++) {
          const a = units[i];
          if (!a.dead && a.faction === 'player' && a.hp <= a.maxHp * 0.72) {
            const dx = a.x - hero1.x;
            const dz = a.z - hero1.z;
            if (dx * dx + dz * dz <= rSq) {
              injuredAlly = true;
              break;
            }
          }
        }
        if (injuredAlly) {
          castHeroAbility(world, 'sunfire');
        }
      }
    }
  }

  const hero2 = getHero2(world);
  if (hero2) {
    for (let ai = 0; ai < world.hero2Abilities.length; ai++) {
      const ab = world.hero2Abilities[ai];
      if (!ab.autocast || ab.remainingCooldown > 0 || hero2.mp < ab.manaCost) continue;
      if (ab.id === 'frost_nova') {
        const rSq = 46.24; // 6.8^2
        let nearbyCount = 0;
        let hasBoss = false;
        for (let i = 0; i < nUnits; i++) {
          const e = units[i];
          if (e.dead || e.faction !== 'nav') continue;
          const dx = e.x - hero2.x;
          const dz = e.z - hero2.z;
          if (dx * dx + dz * dz <= rSq) {
            nearbyCount++;
            if (UNIT_STATS[e.kind].isBoss) {
              hasBoss = true;
              break;
            }
            if (nearbyCount >= 2) break;
          }
        }
        if (nearbyCount >= 2 || hasBoss) {
          castHeroAbility(world, 'frost_nova');
        }
      } else if (ab.id === 'summon_wolf') {
        let enemyClose = false;
        let hasActiveWolf = false;
        for (let i = 0; i < nUnits; i++) {
          const u = units[i];
          if (u.dead) continue;
          if (u.kind === 'spirit_wolf') {
            hasActiveWolf = true;
            break;
          }
          if (!enemyClose && u.faction === 'nav') {
            const dx = u.x - hero2.x;
            const dz = u.z - hero2.z;
            if (dx * dx + dz * dz <= 110.25) enemyClose = true; // 10.5^2
          }
        }
        if (enemyClose && !hasActiveWolf) {
          castHeroAbility(world, 'summon_wolf');
        }
      } else if (ab.id === 'ancestral_mend') {
        const rSq = 49.0; // 7.0^2
        let injuredAlly = false;
        for (let i = 0; i < nUnits; i++) {
          const a = units[i];
          if (!a.dead && a.faction === 'player' && a.hp <= a.maxHp * 0.72) {
            const dx = a.x - hero2.x;
            const dz = a.z - hero2.z;
            if (dx * dx + dz * dz <= rSq) {
              injuredAlly = true;
              break;
            }
          }
        }
        if (injuredAlly) {
          castHeroAbility(world, 'ancestral_mend');
        }
      }
    }
  }
}

export function issueMoveOrder(world: WorldState, unitIds: string[], targetX: number, targetZ: number, attackMove = false): void {
  const limit = playableLimit(world);
  const clampedX = Math.max(-limit, Math.min(limit, targetX));
  const clampedZ = Math.max(-limit, Math.min(limit, targetZ));
  if (unitIds.length === 0) return;

  const units: UnitEntity[] = [];
  let sumX = 0;
  let sumZ = 0;
  let frontCount = 0;
  for (let i = 0; i < world.units.length; i++) {
    const u = world.units[i];
    if (!u.dead && u.faction === 'player' && unitIds.includes(u.id)) {
      units.push(u);
      sumX += u.x;
      sumZ += u.z;
      if (!UNIT_STATS[u.kind].isRanged && u.kind !== 'kholop') {
        frontCount++;
      }
    }
  }
  if (units.length === 0) return;
  world.lastPlayerOrderTime = world.elapsed;

  const avgX = sumX / units.length;
  const avgZ = sumZ / units.length;
  const dxVec = clampedX - avgX;
  const dzVec = clampedZ - avgZ;
  const moveLen = Math.sqrt(dxVec * dxVec + dzVec * dzVec);
  const fx = moveLen > 0.2 ? dxVec / moveLen : Math.sin(units[0].facing);
  const fz = moveLen > 0.2 ? dzVec / moveLen : Math.cos(units[0].facing);
  // Right-hand lateral vector perpendicular to movement heading
  const rx = fz;
  const rz = -fx;

  // Sort melee/heroes ahead of ranged/support for cohesive line & wedge formations
  const ordered = units.sort((a, b) => {
    const ar = UNIT_STATS[a.kind].isRanged || a.kind === 'kholop' ? 1 : 0;
    const br = UNIT_STATS[b.kind].isRanged || b.kind === 'kholop' ? 1 : 0;
    return ar - br;
  });

  const formation = world.formation ?? 'line';
  const spacing = 1.65;
  const len = ordered.length;

  for (let idx = 0; idx < len; idx++) {
    const u = ordered[idx];
    let localForward = 0;
    let localRight = 0;

    if (formation === 'line') {
      const isBackRow = (UNIT_STATS[u.kind].isRanged || u.kind === 'kholop') && frontCount > 0 && frontCount < len;
      const rowUnits = isBackRow ? len - frontCount : frontCount > 0 && frontCount < len ? frontCount : len;
      const rowIdx = isBackRow ? idx - frontCount : idx;
      localRight = (rowIdx - (rowUnits - 1) / 2) * spacing;
      localForward = frontCount > 0 && frontCount < len ? (isBackRow ? -1.05 : 0.95) : 0;
    } else if (formation === 'wedge' || formation === 'schip') {
      const tightness = formation === 'schip' ? 1.1 : 1.45;
      if (idx === 0) {
        localForward = 1.25;
        localRight = 0;
      } else {
        const tier = Math.ceil(idx / 2);
        const side = idx % 2 === 1 ? -1 : 1;
        localForward = 1.25 - tier * tightness;
        localRight = side * tier * tightness;
      }
    } else if (formation === 'schiltrom') {
      // Circular defensive ring anti-dash
      if (idx === 0 && len > 4) {
        localForward = 0;
        localRight = 0;
      } else {
        const ringCount = Math.max(1, len - (len > 4 ? 1 : 0));
        const angle = ((idx - (len > 4 ? 1 : 0)) / ringCount) * Math.PI * 2;
        const rad = Math.max(1.8, Math.sqrt(ringCount) * 1.15);
        localForward = Math.cos(angle) * rad;
        localRight = Math.sin(angle) * rad;
      }
    } else {
      // 'box' defensive square formation
      const cols = Math.ceil(Math.sqrt(len));
      const rows = Math.ceil(len / cols);
      const row = Math.floor(idx / cols);
      const col = idx % cols;
      localRight = (col - (cols - 1) / 2) * spacing;
      localForward = ((rows - 1) / 2 - row) * spacing;
    }

    const dx = Math.max(-limit, Math.min(limit, clampedX + rx * localRight + fx * localForward));
    const dz = Math.max(-limit, Math.min(limit, clampedZ + rz * localRight + fz * localForward));
    u.idleTimer = 0;
    u.order = attackMove ? { type: 'attackMove', x: dx, z: dz } : { type: 'move', x: dx, z: dz };
  }

  world.events.push({ type: 'order_ack', x: clampedX, z: clampedZ, faction: 'player' });
}

export function issueAttackOrder(world: WorldState, unitIds: string[], targetId: string): void {
  const units = world.units.filter((u) => !u.dead && u.faction === 'player' && unitIds.includes(u.id));
  if (units.length === 0) return;
  world.lastPlayerOrderTime = world.elapsed;
  for (const u of units) {
    u.idleTimer = 0;
    u.order = { type: 'attack', targetId };
  }
  const tUnit = world.units.find((u) => u.id === targetId);
  const tBld = world.buildings.find((b) => b.id === targetId);
  const tx = tUnit?.x ?? tBld?.x ?? 0;
  const tz = tUnit?.z ?? tBld?.z ?? 0;
  world.events.push({ type: 'order_ack', x: tx, z: tz, faction: 'nav' });
}

function roleForResourceKind(kind: ResourceKind): WorkerRole {
  if (kind === 'wood') return 'wood';
  if (kind === 'fishing' || kind === 'berries') return 'provisions';
  if (kind === 'stone') return 'build';
  return 'gold';
}

function assignWorkerToNode(world: WorldState, w: UnitEntity, node: ResourceNode): void {
  w.workerRole = roleForResourceKind(node.kind);
  w.idleTimer = 0;
  w.order = { type: 'gather', nodeId: node.id, carrying: null, amount: 0, returning: false };
  if (node.kind === 'gold') {
    world.tutorialGoldAssigned = true;
  }
}

function findNearestNodeForRole(
  world: WorldState,
  role: WorkerRole,
  fromX: number,
  fromZ: number,
  assignedCounts?: Map<string, number>,
): ResourceNode | null {
  let best: ResourceNode | null = null;
  let bestScore = Infinity;
  const resources = world.resources;
  for (let i = 0; i < resources.length; i++) {
    const r = resources[i];
    if (r.remaining <= 0) continue;
    const match =
      role === 'gold'
        ? r.kind === 'gold'
        : role === 'wood'
          ? r.kind === 'wood'
          : role === 'provisions'
            ? r.kind === 'fishing' || r.kind === 'berries'
            : r.kind === 'stone';
    if (!match) continue;
    const dx = r.x - fromX;
    const dz = r.z - fromZ;
    const score = Math.sqrt(dx * dx + dz * dz) + (assignedCounts?.get(r.id) ?? 0) * 6.0;
    if (score < bestScore) {
      bestScore = score;
      best = r;
    }
  }
  return best;
}

export function issueGatherOrder(world: WorldState, unitIds: string[], nodeId: string): void {
  const node = world.resources.find((r) => r.id === nodeId && r.remaining > 0);
  if (!node) return;
  const workers: UnitEntity[] = [];
  for (let i = 0; i < world.units.length; i++) {
    const u = world.units[i];
    if (!u.dead && u.faction === 'player' && u.kind === 'kholop' && unitIds.includes(u.id)) {
      workers.push(u);
    }
  }
  if (workers.length === 0) return;

  world.lastPlayerOrderTime = world.elapsed;
  const siblingNodes: ResourceNode[] = [];
  for (let i = 0; i < world.resources.length; i++) {
    const r = world.resources[i];
    if (r.kind !== node.kind || r.remaining <= 0) continue;
    const dx = r.x - node.x;
    const dz = r.z - node.z;
    if (dx * dx + dz * dz <= 676) { // 26^2
      siblingNodes.push(r);
    }
  }
  if (siblingNodes.length > 1) {
    siblingNodes.sort((a, b) => {
      const daSq = (a.x - node.x) * (a.x - node.x) + (a.z - node.z) * (a.z - node.z);
      const dbSq = (b.x - node.x) * (b.x - node.x) + (b.z - node.z) * (b.z - node.z);
      return daSq - dbSq;
    });
  }
  const pool = siblingNodes.length > 0 ? siblingNodes : [node];

  for (let idx = 0; idx < workers.length; idx++) {
    const targetNode = workers.length > 1 && pool.length > 1 ? pool[idx % pool.length] : node;
    assignWorkerToNode(world, workers[idx], targetNode);
  }
  world.events.push({ type: 'order_ack', x: node.x, z: node.z, faction: 'player' });
}

export function setWorkerRole(world: WorldState, workerIds: string[], role: WorkerRole): void {
  const workers: UnitEntity[] = [];
  for (let i = 0; i < world.units.length; i++) {
    const u = world.units[i];
    if (!u.dead && u.faction === 'player' && u.kind === 'kholop' && workerIds.includes(u.id)) {
      workers.push(u);
    }
  }
  if (workers.length === 0) return;
  world.lastPlayerOrderTime = world.elapsed;

  const assignedCounts = new Map<string, number>();
  for (let i = 0; i < world.units.length; i++) {
    const u = world.units[i];
    if (!u.dead && u.kind === 'kholop' && u.order.type === 'gather') {
      assignedCounts.set(u.order.nodeId, (assignedCounts.get(u.order.nodeId) ?? 0) + 1);
    }
  }

  for (let wi = 0; wi < workers.length; wi++) {
    const w = workers[wi];
    w.workerRole = role;
    w.idleTimer = 0;
    if (role === 'build') {
      let wip: BuildingEntity | null = null;
      let bestWipDistSq = Infinity;
      for (let bi = 0; bi < world.buildings.length; bi++) {
        const b = world.buildings[bi];
        if (b.dead || b.faction !== 'player' || !b.underConstruction) continue;
        const dx = b.x - w.x;
        const dz = b.z - w.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < bestWipDistSq) {
          bestWipDistSq = dSq;
          wip = b;
        }
      }
      if (wip) {
        w.order = { type: 'build', buildingId: wip.id };
      } else {
        const stoneNode = findNearestNodeForRole(world, 'build', w.x, w.z, assignedCounts);
        if (stoneNode) {
          assignedCounts.set(stoneNode.id, (assignedCounts.get(stoneNode.id) ?? 0) + 1);
          w.order = { type: 'gather', nodeId: stoneNode.id, carrying: null, amount: 0, returning: false };
        } else {
          w.order = { type: 'idle' };
        }
      }
      continue;
    }

    const best = findNearestNodeForRole(world, role, w.x, w.z, assignedCounts);
    if (best) {
      assignedCounts.set(best.id, (assignedCounts.get(best.id) ?? 0) + 1);
      w.order = { type: 'gather', nodeId: best.id, carrying: null, amount: 0, returning: false };
      if (best.kind === 'gold') world.tutorialGoldAssigned = true;
    } else {
      w.order = { type: 'idle' };
    }
  }
}

export function setWorkerPriorities(world: WorldState, priorities: Partial<WorkerPriorities>): void {
  world.workerPriorities = {
    wood: Math.max(0, Math.min(100, Math.round(priorities.wood ?? world.workerPriorities.wood))),
    gold: Math.max(0, Math.min(100, Math.round(priorities.gold ?? world.workerPriorities.gold))),
    food: Math.max(0, Math.min(100, Math.round(priorities.food ?? world.workerPriorities.food))),
    build: Math.max(0, Math.min(100, Math.round(priorities.build ?? world.workerPriorities.build))),
  };
}

export function toggleAutoBuild(world: WorldState): boolean {
  world.autoBuild = !world.autoBuild;
  return world.autoBuild;
}

export function autoDistributeWorkers(world: WorldState): void {
  const workers: UnitEntity[] = [];
  for (let i = 0; i < world.units.length; i++) {
    const u = world.units[i];
    if (!u.dead && u.faction === 'player' && u.kind === 'kholop') {
      workers.push(u);
    }
  }
  if (workers.length === 0) return;
  world.lastPlayerOrderTime = world.elapsed;

  let firstWip: BuildingEntity | null = null;
  for (let i = 0; i < world.buildings.length; i++) {
    const b = world.buildings[i];
    if (!b.dead && b.faction === 'player' && b.underConstruction) {
      firstWip = b;
      break;
    }
  }
  let firstStoneOrAnyNode: ResourceNode | null = null;
  let hasStoneNode = false;
  for (let i = 0; i < world.resources.length; i++) {
    const r = world.resources[i];
    if (r.remaining > 0) {
      if (!firstStoneOrAnyNode) firstStoneOrAnyNode = r;
      if (r.kind === 'stone') {
        hasStoneNode = true;
        break;
      }
    }
  }

  const p = world.workerPriorities ?? { wood: 30, gold: 40, food: 20, build: 10 };
  const weights: Array<{ role: WorkerRole; weight: number }> = [
    { role: 'wood', weight: Math.max(0, p.wood) },
    { role: 'gold', weight: Math.max(0, p.gold) },
    { role: 'provisions', weight: Math.max(0, p.food) },
    { role: 'build', weight: firstWip !== null || hasStoneNode ? Math.max(0, p.build) : 0 },
  ];
  let totalWeight = weights[0].weight + weights[1].weight + weights[2].weight + weights[3].weight;
  if (totalWeight <= 0) {
    weights[1].weight = 1;
    totalWeight = 1;
  }

  // Largest-remainder allocation across workers
  let assigned = 0;
  const rawShares = weights.map((item) => {
    const exact = (item.weight / totalWeight) * workers.length;
    const cnt = Math.floor(exact);
    assigned += cnt;
    return { role: item.role, count: cnt, frac: exact - cnt };
  });
  if (assigned < workers.length) {
    const byFrac = [...rawShares].sort((a, b) => b.frac - a.frac);
    let fi = 0;
    while (assigned < workers.length) {
      byFrac[fi % byFrac.length].count += 1;
      assigned += 1;
      fi += 1;
    }
  }

  const roleQueue: WorkerRole[] = [];
  for (let s = 0; s < rawShares.length; s++) {
    const share = rawShares[s];
    for (let i = 0; i < share.count; i++) {
      roleQueue.push(share.role);
    }
  }

  const assignedCounts = new Map<string, number>();
  for (let idx = 0; idx < workers.length; idx++) {
    const w = workers[idx];
    const targetRole = roleQueue[idx] ?? 'gold';
    w.workerRole = targetRole;
    w.idleTimer = 0;
    if (targetRole === 'build') {
      if (firstWip) {
        w.order = { type: 'build', buildingId: firstWip.id };
        continue;
      }
      const stoneNode = findNearestNodeForRole(world, 'build', w.x, w.z, assignedCounts);
      if (stoneNode) {
        assignedCounts.set(stoneNode.id, (assignedCounts.get(stoneNode.id) ?? 0) + 1);
        w.order = { type: 'gather', nodeId: stoneNode.id, carrying: null, amount: 0, returning: false };
        continue;
      }
    }
    const node =
      findNearestNodeForRole(world, targetRole === 'build' ? 'gold' : targetRole, w.x, w.z, assignedCounts) ??
      firstStoneOrAnyNode;
    if (node) {
      assignedCounts.set(node.id, (assignedCounts.get(node.id) ?? 0) + 1);
      assignWorkerToNode(world, w, node);
    } else {
      w.order = { type: 'idle' };
    }
  }
}

export function stopSelectedUnits(world: WorldState): void {
  if (world.selectedUnitIds.length === 0) return;
  const selSet = world.selectedUnitIds.length > 3 ? new Set(world.selectedUnitIds) : null;
  for (let i = 0; i < world.units.length; i++) {
    const u = world.units[i];
    if (!u.dead && u.faction === 'player' && (selSet ? selSet.has(u.id) : world.selectedUnitIds.includes(u.id))) {
      u.order = { type: 'idle' };
      u.windupTimer = 0;
      u.windupTargetId = null;
    }
  }
}

function grantHeroXp(world: WorldState, amount: number): void {
  if (amount <= 0) return;
  const oathMod = aggregateOathModifiers(world.oaths ?? world.campaignModifiers?.activeOaths);
  const scaledAmount = Math.round(amount * (1 + oathMod.xpBonusMult));
  const list = _stepCacheWorld === world ? _playerHeroes : world.units;
  for (let i = 0; i < list.length; i++) {
    const hero = list[i];
    if (hero.dead || !isPlayerHeroUnit(hero)) continue;
    hero.xp += scaledAmount;
    while (hero.xp >= hero.xpToNext && hero.level < 5) {
      hero.xp -= hero.xpToNext;
      hero.level += 1;
      hero.xpToNext = Math.round(hero.xpToNext * 1.45);
      hero.maxHp += 95;
      hero.hp = Math.min(hero.maxHp, hero.hp + 130);
      hero.maxMp += 35;
      hero.mp = Math.min(hero.maxMp, hero.mp + 60);
      world.events.push({
        type: 'level_up',
        x: hero.x,
        z: hero.z,
        label: `Lv. ${hero.level}!`,
      });
    }
  }
}

function advanceQuest(world: WorldState, questId: QuestId, delta: number, x: number, z: number): void {
  if (!world.quests) return;
  const q = world.quests.find((item) => item.id === questId);
  if (!q || q.completed) return;
  q.progress = Math.min(q.target, q.progress + delta);
  if (q.progress >= q.target) {
    q.completed = true;
    world.gold += q.rewardGold;
    world.wood += q.rewardWood;
    if ((q.rewardFaith ?? 0) > 0) {
      grantFaith(world, q.rewardFaith!);
    }
    grantHeroXp(world, q.rewardXp);
    if (questId === 'grove_purge') {
      for (const pu of world.units) {
        if (!pu.dead && pu.faction === 'player') {
          pu.buffTimer = Math.max(pu.buffTimer, 6.0);
        }
      }
    }
    world.events.push({ type: 'quest_complete', x, z, faction: 'player', label: questId });
  }
}

const _seenUnitKindsSet = new Set<UnitKind>();

function compactAliveUnitIds(ids: string[]): void {
  let w = 0;
  for (let i = 0; i < ids.length; i++) {
    const u = _unitById.get(ids[i]);
    if (u !== undefined && !u.dead) {
      ids[w++] = ids[i];
    }
  }
  ids.length = w;
}

function recordSeenUnitKind(world: WorldState, kind: UnitKind): void {
  const cacheValid = _stepCacheWorld === world && (world.seenUnitKinds?.length ?? 0) === _seenUnitKindsSet.size;
  if (cacheValid && _seenUnitKindsSet.has(kind)) return;
  if (!world.seenUnitKinds) {
    world.seenUnitKinds = [kind];
    if (_stepCacheWorld === world) {
      _seenUnitKindsSet.clear();
      _seenUnitKindsSet.add(kind);
    }
    return;
  }
  if (world.seenUnitKinds.indexOf(kind) === -1) {
    world.seenUnitKinds.push(kind);
  }
  if (_stepCacheWorld === world) _seenUnitKindsSet.add(kind);
}

export function applyDamageToUnit(
  world: WorldState,
  target: UnitEntity,
  rawDamage: number,
  heavy = false,
  attacker?: UnitEntity,
): void {
  if (target.dead) return;
  const stats = UNIT_STATS[target.kind];
  const eff = getUnitEffectiveStats(world, target);
  const mitigation = 100 / (100 + eff.armor * 7);
  let dmgMult = 1;
  // Kostnoy Griden blocks 50% of ranged arrow damage
  if (target.kind === 'kostnoy_griden' && attacker && UNIT_STATS[attacker.kind].isRanged) {
    dmgMult *= 0.5;
  }
  // Schip formation shields reduce incoming ranged damage by 25%
  if (target.faction === 'player' && world.formation === 'schip' && attacker && UNIT_STATS[attacker.kind].isRanged) {
    dmgMult *= 0.75;
  }
  // Breaking Dobrynya stealth on attack gives +60% ambush bonus handled on attacker, incoming NG+ shield modifier halves first blow
  const dmg = Math.max(2, Math.round(rawDamage * mitigation * dmgMult));
  target.hp -= dmg;
  target.hitFlashTimer = 0.08;

  // Living Water passive auto-revive (Lada / Kikimora once per chapter when hero drops below 1 HP!)
  if (
    target.hp <= 0 &&
    target.faction === 'player' &&
    isPlayerHeroUnit(target) &&
    !world.livingWaterReviveUsed &&
    getHero2(world) &&
    target.kind !== 'vedunya' &&
    target.kind !== 'boss_kikimora_pepelnaya'
  ) {
    world.livingWaterReviveUsed = true;
    target.hp = Math.round(target.maxHp * 0.45);
    world.events.push({ type: 'ancestral_mend', x: target.x, z: target.z, intensity: 1 });
    return;
  }

  // Zhevka spear counterstrike on melee hits
  if (target.hp > 0 && target.kind === 'zhevka' && attacker && !attacker.dead && !UNIT_STATS[attacker.kind].isRanged) {
    attacker.hp = Math.max(1, attacker.hp - 6);
  }

  const isBlockedOrParried =
    (target.kind === 'kostnoy_griden' && Boolean(attacker && UNIT_STATS[attacker.kind].isRanged)) ||
    (target.faction === 'player' && world.formation === 'schip' && Boolean(attacker && UNIT_STATS[attacker.kind].isRanged)) ||
    (target.faction === 'player' && world.formation === 'schiltrom' && target.kind === 'ratnik' && Boolean(attacker));
  let impactDirX = 0;
  let impactDirZ = 1;
  if (attacker) {
    const adx = target.x - attacker.x;
    const adz = target.z - attacker.z;
    const adSq = adx * adx + adz * adz;
    if (adSq > 0.000001) {
      const adist = Math.sqrt(adSq);
      impactDirX = adx / adist;
      impactDirZ = adz / adist;
    }
  }

  // Tactile melee knockback on surviving heavy strikes, strictly clamped inside playableLimit
  if (
    target.hp > 0 &&
    heavy &&
    attacker &&
    !UNIT_STATS[attacker.kind].isRanged &&
    !stats.isBoss &&
    target.kind !== 'corrupt_root'
  ) {
    const kbLimit = playableLimit(world);
    const kbForce = UNIT_STATS[attacker.kind].isHero ? 0.52 : 0.28;
    target.x = Math.max(-kbLimit, Math.min(kbLimit, target.x + impactDirX * kbForce));
    target.z = Math.max(-kbLimit, Math.min(kbLimit, target.z + impactDirZ * kbForce));
  }

  if (target.hp <= 0) {
    // Marena Phase 4 Ritual: if Marena drops to 0 before Phase 4 ritual completed, lock her at 1 HP in Phase 4 until 60s ritual completes!
    if (target.kind === 'boss_marena' && world.chapter === 12 && !world.ritualActive) {
      target.hp = Math.max(250, Math.round(target.maxHp * 0.1));
      target.bossPhase = 4;
      world.ritualActive = true;
      world.ritualTimer = 60;
      pushDialogueBeat(world, 'ch12_ritual');
      world.events.push({ type: 'boss_phase', x: target.x, z: target.z, intensity: 4, label: 'PHASE_4' });
      return;
    }

    target.hp = 0;
    target.dead = true;
    target.koTimer = 0.42;
    target.windupTimer = 0;
    target.bossTelegraphTimer = 0;
    if (target.faction === 'nav') {
      world.kills += 1;
      const endlessGoldBonus = world.endlessModifierId === 'veles_blessing' ? 1.25 : 1;
      world.gold += Math.round(stats.goldReward * endlessGoldBonus);
      grantHeroXp(world, stats.xpReward);
      if (!world.slainByKind) world.slainByKind = {};
      world.slainByKind[target.kind] = (world.slainByKind[target.kind] ?? 0) + 1;
      recordSeenUnitKind(world, target.kind);
      advanceQuest(world, 'hunt_nav', 1, target.x, target.z);
      if (
        target.isCreepGuard ||
        target.kind === 'morovik' ||
        target.kind === 'vodyanoy' ||
        target.kind === 'striga' ||
        target.kind === 'volkodlak' ||
        target.kind === 'volkolak' ||
        target.kind === 'leshy'
      ) {
        advanceQuest(world, 'grove_purge', 1, target.x, target.z);
      }
      if (
        target.kind === 'likho' ||
        target.kind === 'kikimora' ||
        target.kind === 'chernava' ||
        target.kind === 'morovik' ||
        target.kind === 'poludennitsa'
      ) {
        let patrolQ: WorldState['quests'][number] | undefined;
        for (let qi = 0; qi < world.quests.length; qi++) {
          if (world.quests[qi].id === 'shadow_patrol') {
            patrolQ = world.quests[qi];
            break;
          }
        }
        const wasDone = patrolQ?.completed ?? false;
        advanceQuest(world, 'shadow_patrol', 1, target.x, target.z);
        if (!wasDone && patrolQ?.completed) {
          pushDialogueBeat(world, 'frontier_patrol_cleared');
        }
      }
      if (target.kind === 'corrupt_root') {
        advanceQuest(world, 'break_roots', 1, target.x, target.z);
      }
      if (stats.isBoss) {
        grantFaith(world, 25);
        if (world.chapter === 1) pushDialogueBeat(world, 'ch1_boss_death');
        if (world.chapter === 2) {
          world.hiddenFordRevealed = true;
          pushDialogueBeat(world, 'ch2_boss_death');
        }
        if (world.chapter === 3 && target.kind === 'boss_baba_v_snegu') {
          pushDialogueBeat(world, 'ch3_boss_death');
        }
        if (world.chapter === 4) pushDialogueBeat(world, 'ch4_boss_death');
        if (world.chapter === 5 && target.kind === 'boss_mokosh') pushDialogueBeat(world, 'ch5_boss_death');
        if (world.chapter === 6 && target.kind === 'boss_vodyanoy') world.vodyanoyKilledInCh6 = true;
        if (world.chapter === 7) {
          if (!world.ch7KilledBosses) world.ch7KilledBosses = [];
          if (!world.ch7KilledBosses.includes(target.kind)) world.ch7KilledBosses.push(target.kind);
          advanceQuest(world, 'minibosses', 1, target.x, target.z);
          if (world.ch7KilledBosses.length === 1) pushDialogueBeat(world, 'ch7_order');
        }
        if (world.chapter === 8 && target.kind === 'boss_kolesnitsa') {
          pushDialogueBeat(world, 'ch8_boss_death');
          advanceQuest(world, 'escort_convoy', 1, target.x, target.z);
        }
        if (world.chapter === 9 && target.kind === 'boss_kostyanoy_leshy') {
          pushDialogueBeat(world, 'ch9_boss_death');
        }
        if (world.chapter === 16 && target.kind === 'boss_poloz') {
          advanceQuest(world, 'shatter_source', 1, target.x, target.z);
        }
      }
      if (attacker && !attacker.dead && attacker.faction === 'player' && !isPlayerHeroUnit(attacker)) {
        attacker.veteranKills = (attacker.veteranKills ?? 0) + 1;
        if (attacker.veteranKills === 3) {
          attacker.maxHp += 35;
          attacker.hp = Math.min(attacker.maxHp, attacker.hp + 45);
          world.events.push({
            type: 'veteran_rank',
            x: attacker.x,
            z: attacker.z,
            faction: 'player',
            label: attacker.kind,
          });
        }
      }
      if (target.dropRelicId) {
        world.relicDrops.push({
          id: nextId(world, 'relic'),
          relicId: target.dropRelicId,
          x: target.x,
          z: target.z,
        });
      }
    } else {
      world.unitsLost += 1;
      if (target.kind === 'caravan_cart' && world.chapter === 7) {
        world.caravansLost = (world.caravansLost ?? 0) + 1;
      }
    }
    const killStop = stats.isBoss ? 0.095 : heavy ? 0.068 : 0.036;
    world.hitstopTimer = Math.min(0.095, Math.max(world.hitstopTimer, killStop));
    world.trauma = Math.min(1, world.trauma + (stats.isBoss ? 0.55 : heavy ? 0.22 : 0.16));
    world.events.push({
      type: 'kill',
      x: target.x,
      z: target.z,
      faction: target.faction,
      dirX: impactDirX,
      dirZ: impactDirZ,
    });
  } else {
    if (heavy || isBlockedOrParried) {
      const hitStop = heavy ? 0.052 : 0.042;
      world.hitstopTimer = Math.min(0.095, Math.max(world.hitstopTimer, hitStop));
      world.trauma = Math.min(1, world.trauma + (heavy ? 0.14 : 0.08));
    }
    world.events.push({
      type: heavy ? 'heavy_hit' : 'hit',
      x: target.x,
      z: target.z,
      faction: target.faction,
      dirX: impactDirX,
      dirZ: impactDirZ,
      parry: isBlockedOrParried,
    });

    // Volkodlak enters blood frenzy below 50% HP
    if (target.kind === 'volkodlak' && target.hp <= target.maxHp * 0.5 && target.buffTimer <= 0) {
      target.buffTimer = 6.0;
    }

    if (stats.isBoss) {
      const limit = playableLimit(world);
      const hpRatio = target.hp / Math.max(1, target.maxHp);
      if (hpRatio <= 0.65 && (target.bossPhase ?? 1) < 2) {
        target.bossPhase = 2;
        target.buffTimer = Math.max(target.buffTimer, 9);
        const summonCount = target.kind === 'boss_marena' ? 10 : target.kind === 'boss_leshy' && world.chapter === 4 ? 8 : 2;
        for (let i = 0; i < summonCount; i++) {
          const offsetAng = (i / summonCount) * Math.PI * 2;
          const sx = Math.max(-limit, Math.min(limit, target.x + Math.cos(offsetAng) * 2.6));
          const sz = Math.max(-limit, Math.min(limit, target.z + Math.sin(offsetAng) * 2.6));
          const summoned = createUnit(world, 'upyr', sx, sz, { type: 'attackMove', x: target.x, z: target.z });
          world.units.push(summoned);
          registerUnitInStepCache(world, summoned);
        }
        if (world.chapter === 4) pushDialogueBeat(world, 'ch4_boss_65');
        if (world.chapter === 9) pushDialogueBeat(world, 'ch9_boss_65');
        if (world.chapter === 12 && target.kind === 'boss_marena') {
          target.x = Math.max(-limit, Math.min(limit, -target.x * 0.5));
          target.z = Math.max(-limit, Math.min(limit, -target.z * 0.5));
          pushDialogueBeat(world, 'ch12_boss_65');
        }
        world.trauma = Math.min(1, world.trauma + 0.45);
        world.events.push({ type: 'boss_phase', x: target.x, z: target.z, intensity: 2, label: 'PHASE_2' });
      }
      if (hpRatio <= 0.3 && (target.bossPhase ?? 1) < 3) {
        target.bossPhase = 3;
        target.buffTimer = Math.max(target.buffTimer, 14);
        target.hp = Math.min(target.maxHp, target.hp + 120);
        if (target.kind === 'boss_kostyanoy_leshy') {
          // Ch.9 Phase 3: Mire Roots immobilize heroes for 2s & spawn breakable roots
          pushDialogueBeat(world, 'ch9_boss_30');
          for (const h of getAvailableHeroes(world)) {
            h.immobilizedTimer = 2.0;
            const root = createUnit(world, 'corrupt_root', Math.max(-limit, Math.min(limit, h.x + 1.4)), h.z);
            world.units.push(root);
            registerUnitInStepCache(world, root);
          }
        } else if (target.kind === 'boss_marena') {
          // Ch.12 Phase 3: Decision Echo based on Ch.3/Ch.6 saved refugees >= 18
          const saved = world.campaignModifiers?.savedRefugeesTotal ?? 0;
          if (saved >= 18) {
            pushDialogueBeat(world, 'ch12_echo_allies');
            for (let i = 0; i < 6; i++) {
              const ally = createUnit(world, i % 2 === 0 ? 'ratnik' : 'luchnik', target.x - 6 + i * 2, target.z + 5, { type: 'attackMove', x: target.x, z: target.z });
              ally.aiRole = 'echo_ally';
              world.units.push(ally);
              registerUnitInStepCache(world, ally);
            }
          } else {
            pushDialogueBeat(world, 'ch12_echo_ghosts');
            for (let i = 0; i < 6; i++) {
              const ghost = createUnit(world, 'navka', target.x + (i % 3) * 2 - 2, target.z - 4, { type: 'attackMove', x: 0, z: 0 });
              ghost.aiRole = 'echo_ghost';
              world.units.push(ghost);
              registerUnitInStepCache(world, ghost);
            }
          }
        } else {
          for (const [idx, kind] of (['morovik', 'likho'] as const).entries()) {
            const ang = target.facing + (idx === 0 ? 1.45 : -1.45);
            const sx = Math.max(-limit, Math.min(limit, target.x + Math.cos(ang) * 2.7));
            const sz = Math.max(-limit, Math.min(limit, target.z + Math.sin(ang) * 2.7));
            const minion = createUnit(world, kind, sx, sz, { type: 'attackMove', x: target.x, z: target.z });
            world.units.push(minion);
            registerUnitInStepCache(world, minion);
          }
          if (world.chapter === 4) pushDialogueBeat(world, 'ch4_boss_30');
        }
        world.trauma = Math.min(1, world.trauma + 0.65);
        world.events.push({ type: 'boss_phase', x: target.x, z: target.z, intensity: 3, label: 'PHASE_3' });
      }
      if (target.kind === 'boss_marena' && hpRatio <= 0.15 && (target.bossPhase ?? 1) < 4) {
        target.bossPhase = 4;
        world.ritualActive = true;
        world.ritualTimer = 60;
        pushDialogueBeat(world, 'ch12_ritual');
        world.events.push({ type: 'boss_phase', x: target.x, z: target.z, intensity: 4, label: 'PHASE_4' });
      }
    }
  }
}

export function applyDamageToBuilding(world: WorldState, b: BuildingEntity, rawDamage: number): void {
  if (b.dead || b.faction === 'neutral') return;
  b.hp -= Math.max(2, Math.round(rawDamage));
  b.hitFlashTimer = 0.07;
  if (b.kind === 'monolith' && b.hp > 0 && b.hp <= b.maxHp * 0.5) {
    if (!world.scenarioBeatsShown) world.scenarioBeatsShown = [];
    if (!world.scenarioBeatsShown.includes('mono_cracked')) {
      world.scenarioBeatsShown.push('mono_cracked');
      for (const pu of world.units) {
        if (!pu.dead && pu.faction === 'player') {
          pu.buffTimer = Math.max(pu.buffTimer, 4.0);
        }
      }
      if (world.chapter === 1) pushDialogueBeat(world, 'ch1_stone_50');
      if (world.chapter === 4) pushDialogueBeat(world, 'ch4_stone_50');
      world.events.push({
        type: 'scenario_beat',
        x: b.x,
        z: b.z,
        faction: 'player',
        label: 'mono_cracked',
      });
    }
  }
  if (b.hp <= 0) {
    b.hp = 0;
    b.dead = true;
    world.trauma = Math.min(1, world.trauma + 0.65);
    world.hitstopTimer = Math.max(world.hitstopTimer, 0.07);
    world.events.push({ type: 'kill', x: b.x, z: b.z, faction: b.faction, intensity: 1.5 });
    if (b.kind === 'monolith') {
      grantFaith(world, 10);
      if (world.campaignTrack === 'mirror') {
        advanceQuest(world, 'mirror_razed', 1, b.x, b.z);
      }
    } else if (b.kind === 'banner_mokosh') {
      advanceQuest(world, 'tear_banners', 1, b.x, b.z);
      grantFaith(world, 8);
      pushDialogueBeat(world, 'ch5_banner');
    } else if (b.kind === 'taint_patch') {
      advanceQuest(world, 'burn_taint', 1, b.x, b.z);
      grantFaith(world, 6);
    } else if (b.kind === 'wall' && world.chapter === 6) {
      pushDialogueBeat(world, 'ch6_wall_fall');
    } else if (b.kind === 'kurgan') {
      world.gold += 160;
      world.wood += 90;
      grantFaith(world, 15);
      const kurganRelics: RelicId[] = ['rod_ward', 'svarog_ring', 'perun_amulet'];
      world.relicDrops.push({
        id: nextId(world, 'relic'),
        relicId: kurganRelics[world.nextEntitySeq % kurganRelics.length],
        x: b.x,
        z: b.z,
      });
      for (let i = 0; i < world.units.length; i++) {
        const navUnit = world.units[i];
        if (navUnit.dead || navUnit.faction !== 'nav') continue;
        const dx = navUnit.x - b.x;
        const dz = navUnit.z - b.z;
        if (dx * dx + dz * dz <= 400) {
          navUnit.slowTimer = Math.max(navUnit.slowTimer, 2.2);
          applyDamageToUnit(world, navUnit, 25, true);
        }
      }
      if (!world.scenarioBeatsShown) world.scenarioBeatsShown = [];
      if (!world.scenarioBeatsShown.includes('kurgan_shattered')) {
        world.scenarioBeatsShown.push('kurgan_shattered');
        world.events.push({
          type: 'scenario_beat',
          x: b.x,
          z: b.z,
          faction: 'player',
          label: 'kurgan_shattered',
        });
      }
      advanceQuest(world, 'kurgan_purge', 1, b.x, b.z);
    }
  }
}

function findTargetForUnit(
  world: WorldState,
  u: UnitEntity,
  sightRadius: number,
): { kind: 'unit'; entity: UnitEntity } | { kind: 'building'; entity: BuildingEntity } | null {
  const enemyFaction: Faction = u.faction === 'player' ? 'nav' : 'player';
  let bestUnit: UnitEntity | null = null;
  const sightSq = sightRadius * sightRadius;
  const isGoose = u.kind === 'goose_interceptor';
  const isBacklineHunter = u.kind === 'upyr' || u.kind === 'striga';
  const needsPriorityScore = isGoose || isBacklineHunter;
  let bestScore = needsPriorityScore ? Infinity : sightSq + 1;

  if (u.kind !== 'naviy_taran') {
    if (_spatialBuckets.size > 0) {
      const cx = Math.floor(u.x / SPATIAL_CELL_SIZE);
      const cz = Math.floor(u.z / SPATIAL_CELL_SIZE);
      const cellSpan = Math.ceil(sightRadius / SPATIAL_CELL_SIZE);
      for (let gx = cx - cellSpan; gx <= cx + cellSpan; gx++) {
        for (let gz = cz - cellSpan; gz <= cz + cellSpan; gz++) {
          const bucket = _spatialBuckets.get(spatialKey(gx, gz));
          if (!bucket) continue;
          for (let bi = 0; bi < bucket.length; bi++) {
            const other = bucket[bi];
            if (other.dead || other.faction !== enemyFaction || isUnitStealthed(world, other)) continue;
            const dx = other.x - u.x;
            if (dx > sightRadius || dx < -sightRadius) continue;
            const dz = other.z - u.z;
            if (dz > sightRadius || dz < -sightRadius) continue;
            const dSq = dx * dx + dz * dz;
            if (dSq > sightSq) continue;
            let score = dSq;
            if (needsPriorityScore) {
              score = Math.sqrt(dSq);
              if (isGoose && other.kind === 'caravan_cart') {
                score -= 20;
              }
              if (
                isBacklineHunter &&
                (other.kind === 'luchnik' || other.kind === 'volkhv' || other.kind === 'kholop')
              ) {
                score -= 3.2;
              }
            }
            if (score < bestScore) {
              bestScore = score;
              bestUnit = other;
            }
          }
        }
      }
    } else {
      const allUnits = world.units;
      for (let i = 0; i < allUnits.length; i++) {
        const other = allUnits[i];
        if (other.dead || other.faction !== enemyFaction || isUnitStealthed(world, other)) continue;
        const dx = other.x - u.x;
        if (dx > sightRadius || dx < -sightRadius) continue;
        const dz = other.z - u.z;
        if (dz > sightRadius || dz < -sightRadius) continue;
        const dSq = dx * dx + dz * dz;
        if (dSq > sightSq) continue;
        let score = dSq;
        if (needsPriorityScore) {
          score = Math.sqrt(dSq);
          if (isGoose && other.kind === 'caravan_cart') {
            score -= 20;
          }
          if (
            isBacklineHunter &&
            (other.kind === 'luchnik' || other.kind === 'volkhv' || other.kind === 'kholop')
          ) {
            score -= 3.2;
          }
        }
        if (score < bestScore) {
          bestScore = score;
          bestUnit = other;
        }
      }
    }
    if (bestUnit) return { kind: 'unit', entity: bestUnit };
  }

  let bestBld: BuildingEntity | null = null;
  let bestBldDist = u.kind === 'naviy_taran' ? sightRadius + 24 : sightRadius + 4;
  const buildings = world.buildings;
  for (let i = 0; i < buildings.length; i++) {
    const b = buildings[i];
    if (b.dead || b.faction !== enemyFaction) continue;
    const maxCenterDist = bestBldDist + b.radius;
    const dx = b.x - u.x;
    if (dx >= maxCenterDist || dx <= -maxCenterDist) continue;
    const dz = b.z - u.z;
    if (dz >= maxCenterDist || dz <= -maxCenterDist) continue;
    const dSq = dx * dx + dz * dz;
    if (dSq >= maxCenterDist * maxCenterDist) continue;
    const d = Math.sqrt(dSq) - b.radius;
    if (d < bestBldDist) {
      bestBldDist = d;
      bestBld = b;
    }
  }
  if (bestBld) return { kind: 'building', entity: bestBld };
  return null;
}

function moveTowards(u: UnitEntity, tx: number, tz: number, speed: number, dt: number): boolean {
  const dx = tx - u.x;
  const dz = tz - u.z;
  const distSq = dx * dx + dz * dz;
  if (distSq < 0.0324) {
    u.vx = 0;
    u.vz = 0;
    return true;
  }
  const dist = Math.sqrt(distSq);
  const nx = dx / dist;
  const nz = dz / dist;
  const step = Math.min(dist, speed * dt);
  u.x += nx * step;
  u.z += nz * step;
  u.vx = nx * speed;
  u.vz = nz * speed;
  u.facing = Math.atan2(nx, nz);
  u.stridePhase += step * 2.4;
  return dist <= speed * dt + 0.18;
}

function spawnWave(world: WorldState, waveIndex: number): void {
  const isEndless = world.mode === 'endless';
  const endlessWave = isEndless ? generateEndlessWave(waveIndex + 1, world.campaignModifiers?.endlessSeed) : null;
  const chWaves = getActiveWavesForWorld(world);
  const def = endlessWave
    ? {
        delay: endlessWave.spawnDelaySec,
        label: `Порубежье · Волна ${endlessWave.wave}`,
        squad: endlessWave.composition.map((c) => ({ kind: c.unit as UnitKind, count: c.count })),
      }
    : chWaves[waveIndex];
  if (!def) return;
  if (endlessWave) world.endlessModifierId = endlessWave.modifierId;

  // Ch.3 hunger defeat if wave arrives while provisions === 0
  if (world.chapter === 3 && world.campaignTrack !== 'mirror' && world.provisions <= 0) {
    world.phase = 'gameover';
    world.outcome = 'defeat';
    world.defeatReason = 'Провиант иссяк при подходе волны Нави';
    return;
  }

  const limit = playableLimit(world);
  const layout = getMapLayout(world.chapter ?? 1);
  const diff = DIFFICULTY_MODIFIERS[world.difficulty];
  const monoliths: BuildingEntity[] = [];
  let keep: BuildingEntity | undefined;
  for (let i = 0, len = world.buildings.length; i < len; i++) {
    const b = world.buildings[i];
    if (b.dead) continue;
    if (b.kind === 'monolith') monoliths.push(b);
    else if (!keep && b.kind === 'detinets') keep = b;
  }
  const monolith = monoliths[waveIndex % Math.max(1, monoliths.length)];
  const originX = monolith ? monolith.x - 3.5 : layout.monoliths[0].x - 3.5;
  const originZ = monolith ? monolith.z + 3.5 : layout.monoliths[0].z + 3.5;
  const targetX = keep ? keep.x : layout.detinets.x;
  const targetZ = keep ? keep.z : layout.detinets.z;

  const dirX = targetX - originX;
  const dirZ = targetZ - originZ;
  const dirLen = Math.max(1, Math.sqrt(dirX * dirX + dirZ * dirZ));
  const perpX = -dirZ / dirLen;
  const perpZ = dirX / dirLen;

  const squadList = [...def.squad];
  // Ch.11 wave 5 spawns surviving mini-bosses from Ch.7!
  if (world.chapter === 11 && world.campaignTrack === 'druzhina' && waveIndex === 4 && world.campaignModifiers?.ch7SurvivingBosses?.length) {
    for (const sb of world.campaignModifiers.ch7SurvivingBosses) {
      if (!squadList.some((s) => s.kind === sb)) {
        squadList.push({ kind: sb, count: 1 });
      }
    }
  }
  // Trial 6 / 10 double siege
  if (world.campaignModifiers?.trialId === 'trial_iron_siege' || world.campaignModifiers?.trialId === 'trial_gostomysl_stand') {
    squadList.push({ kind: 'naviy_taran', count: 1 });
  }
  if (world.campaignTrack === 'epic' && waveIndex >= 1) {
    squadList.push({ kind: 'volkolak', count: 2 });
  }

  let offset = 0;
  for (const entry of squadList) {
    const extra = entry.kind === 'upyr' || entry.kind === 'morovik' || entry.kind === 'ratnik' ? diff.extraWaveEnemies : 0;
    const totalCount = entry.count + extra;
    for (let i = 0; i < totalCount; i++) {
      const angle = (offset * 0.72) % (Math.PI * 2);
      const r = 1.6 + Math.floor(offset / 5) * 1.6;
      const isFlanker =
        waveIndex >= 1 && (entry.kind === 'upyr' || entry.kind === 'striga' || entry.kind === 'volkodlak' || entry.kind === 'volkolak');
      const flankSide = i % 2 === 0 ? 1 : -1;
      const flankBiasX = isFlanker ? perpX * flankSide * 10.5 : 0;
      const flankBiasZ = isFlanker ? perpZ * flankSide * 10.5 : 0;
      // Ch.6 Wave 5 Vodyanoy emerges from river behind base!
      const isCh6RiverBoss = world.chapter === 6 && world.campaignTrack !== 'mirror' && entry.kind === 'boss_vodyanoy';
      const sx = isCh6RiverBoss
        ? 0
        : Math.max(-limit, Math.min(limit, originX + Math.cos(angle) * r + flankBiasX * 0.35));
      const sz = isCh6RiverBoss
        ? -8
        : Math.max(-limit, Math.min(limit, originZ + Math.sin(angle) * r + flankBiasZ * 0.35));
      const wpX = Math.max(-limit, Math.min(limit, targetX + flankBiasX * 0.55));
      const wpZ = Math.max(-limit, Math.min(limit, targetZ + flankBiasZ * 0.55));
      const factionOverride: Faction | undefined = world.campaignTrack === 'mirror' ? 'nav' : undefined;
      const unit = createUnit(world, entry.kind, sx, sz, {
        type: 'attackMove',
        x: wpX,
        z: wpZ,
      }, factionOverride);
      if (world.chapter === 3 && entry.kind === 'leshy') {
        unit.maxHp = Math.round(unit.maxHp * 1.3);
        unit.hp = unit.maxHp;
      }
      world.units.push(unit);
      if (UNIT_STATS[entry.kind].isBoss && world.campaignTrack !== 'mirror') {
        world.bossSpawned = true;
      }
      if (isCh6RiverBoss) {
        pushDialogueBeat(world, 'ch6_vodyanoy');
      }
      offset += 1;
    }
  }

  // Ch.7 Wave 4 spawns Goose Interceptors against supply convoys
  if (world.chapter === 7 && world.campaignTrack !== 'mirror' && waveIndex >= 1) {
    world.units.push(createUnit(world, 'goose_interceptor', originX, originZ, { type: 'attackMove', x: targetX, z: targetZ }));
  }

  world.announcementWave = waveIndex;
  world.announcementTimer = 5.5;
  world.events.push({ type: 'wave_start', x: originX, z: originZ, label: def.label });
}

function normalizeObjectiveKey(id?: string): string {
  if (!id) return '';
  if (id.startsWith('tut_') || id.startsWith('quest_') || id.startsWith('prep_wave_')) return id;
  return id.replace(/_\d+$/, '');
}

export function stepWorld(world: WorldState, rawDt: number): void {
  world.events.length = 0;
  if (world.phase !== 'playing') return;

  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  world.trauma = Math.max(0, world.trauma - dt * 1.6);

  if (world.announcementTimer > 0) {
    world.announcementTimer = Math.max(0, world.announcementTimer - dt);
    if (world.announcementTimer === 0) world.announcementWave = null;
  }

  // Hit-flash and KO timers continue ticking even during hitstop
  for (let i = 0; i < world.units.length; i++) {
    const u = world.units[i];
    if (u.hitFlashTimer > 0) u.hitFlashTimer = Math.max(0, u.hitFlashTimer - dt);
    if (u.dead && u.koTimer > 0) u.koTimer = Math.max(0, u.koTimer - dt);
  }
  for (let i = 0; i < world.buildings.length; i++) {
    const b = world.buildings[i];
    if (b.hitFlashTimer > 0) b.hitFlashTimer = Math.max(0, b.hitFlashTimer - dt);
  }

  // Evaluate Victory & Defeat conditions immediately on lethal blows
  let checkStronghold: BuildingEntity | undefined;
  let checkMonolithCount = 0;
  let allMonolithsDead = true;
  for (let i = 0; i < world.buildings.length; i++) {
    const b = world.buildings[i];
    if (b.kind === 'detinets') checkStronghold = b;
    else if (b.kind === 'monolith') {
      checkMonolithCount++;
      if (!b.dead) allMonolithsDead = false;
    }
  }
  const ch16BossAlive =
    world.chapter === 16 &&
    world.campaignTrack !== 'mirror' &&
    world.units.some((u) => !u.dead && u.faction === 'nav' && u.kind === 'boss_poloz');
  const epicBossAlive =
    world.campaignTrack === 'epic' &&
    world.units.some((u) => !u.dead && u.faction === 'nav' && u.kind === getEpicCampaign(world.epicCampaignId).bossKind);
  if (
    world.chapter !== 12 &&
    world.mode !== 'endless' &&
    checkMonolithCount > 0 &&
    allMonolithsDead &&
    !ch16BossAlive &&
    !epicBossAlive
  ) {
    if (world.campaignTrack === 'mirror') advanceQuest(world, 'mirror_razed', 10, 0, 0);
    if (world.campaignTrack === 'epic') advanceQuest(world, 'epic_fortress', 1, 0, 0);
    world.phase = 'gameover';
    world.outcome = 'victory';
    return;
  }
  if (checkStronghold && checkStronghold.dead) {
    let checkHeroAlive = false;
    for (let i = 0; i < world.units.length; i++) {
      const u = world.units[i];
      if (!u.dead && isPlayerHeroUnit(u)) {
        checkHeroAlive = true;
        break;
      }
    }
    if (!checkHeroAlive) {
      world.phase = 'gameover';
      world.outcome = 'defeat';
      world.defeatReason = 'Детинец пал и все герои погибли';
      return;
    }
  }

  if (world.hitstopTimer > 0) {
    world.hitstopTimer = Math.max(0, world.hitstopTimer - dt);
    return;
  }

  world.elapsed += dt;

  try {
    if (!world.scenarioBeatsShown) world.scenarioBeatsShown = [];
    const introKey =
      world.campaignTrack === 'mirror'
        ? 'mirror_intro'
        : world.campaignTrack === 'epic'
          ? 'epic_intro'
          : `ch${world.chapter ?? 1}_intro`;
    if (world.elapsed >= 0.35 && !world.scenarioBeatsShown.includes(introKey)) {
      pushDialogueBeat(world, introKey);
    }
    if (
      world.bossSpawned &&
      world.campaignTrack !== 'mirror' &&
      (world.chapter ?? 1) <= 4 &&
      !world.scenarioBeatsShown.includes('leshy_awakens')
    ) {
      world.scenarioBeatsShown.push('leshy_awakens');
      let boss: UnitEntity | undefined;
      for (let i = 0; i < world.units.length; i++) {
        const u = world.units[i];
        if (!u.dead && UNIT_STATS[u.kind].isBoss) {
          boss = u;
          break;
        }
      }
      world.events.push({
        type: 'scenario_beat',
        x: boss?.x ?? 0,
        z: boss?.z ?? 0,
        faction: 'nav',
        label: 'leshy_awakens',
      });
    }

    // Cooldowns & Hero Mana Regen
    for (let i = 0; i < world.abilities.length; i++) {
      const ab = world.abilities[i];
      if (ab.remainingCooldown > 0) {
        ab.remainingCooldown = Math.max(0, ab.remainingCooldown - dt);
      }
    }
    for (let i = 0; i < world.hero2Abilities.length; i++) {
      const ab = world.hero2Abilities[i];
      if (ab.remainingCooldown > 0) {
        ab.remainingCooldown = Math.max(0, ab.remainingCooldown - dt);
      }
    }
    if (world.heroAbilitiesByKind) {
      for (const heroKind in world.heroAbilitiesByKind) {
        const list = world.heroAbilitiesByKind[heroKind as UnitKind];
        if (!list) continue;
        for (let i = 0; i < list.length; i++) {
          const ab = list[i];
          if (ab.remainingCooldown > 0) ab.remainingCooldown = Math.max(0, ab.remainingCooldown - dt);
        }
      }
    }

    const diff = DIFFICULTY_MODIFIERS[world.difficulty];
    rebuildBuildingCache(world);
    const shrine = _kapishche;
    const kapishcheAlive = shrine !== null;
    const rodLvl = world.upgrades?.rod_blessing ?? 0;
    const auraRadiusSq = (12.5 + rodLvl * 1.5) * (12.5 + rodLvl * 1.5);
    const healRate = (3.2 + rodLvl * 1.5) * diff.shrineHealMult * dt;

    let hasChernava = false;
    let aliveWorkersCount = 0;
    for (let i = 0; i < world.units.length; i++) {
      const u = world.units[i];
      if (u.dead) continue;
      if (u.kind === 'chernava') hasChernava = true;
      else if (u.faction === 'player' && u.kind === 'kholop') aliveWorkersCount++;
    }
    if (hasChernava) {
      rebuildSpatialGrid(world.units);
    }

    for (let i = 0; i < world.units.length; i++) {
      const u = world.units[i];
      if (u.dead) continue;
      if (u.lifeTimer !== undefined) {
        u.lifeTimer -= dt;
        if (u.lifeTimer <= 0) {
          u.dead = true;
          u.koTimer = 0.28;
          u.hp = 0;
          continue;
        }
      }
      if (u.maxMp > 0) {
        const bonusRegen = kapishcheAlive && u.faction === 'player' ? 1.4 + rodLvl * 0.8 : 0;
        const svarogRegen = countRelic(u.inventory, 'svarog_ring') * 1.5;
        u.mp = Math.min(u.maxMp, u.mp + (2.6 + bonusRegen + svarogRegen) * dt);
      }
      if (u.buffTimer > 0) u.buffTimer = Math.max(0, u.buffTimer - dt);
      if (u.slowTimer > 0) u.slowTimer = Math.max(0, u.slowTimer - dt);
      if ((u.stealthTimer ?? 0) > 0) u.stealthTimer = Math.max(0, (u.stealthTimer ?? 0) - dt);
      if ((u.dashCooldown ?? 0) > 0) u.dashCooldown = Math.max(0, (u.dashCooldown ?? 0) - dt);
      if ((u.curseTimer ?? 0) > 0) u.curseTimer = Math.max(0, (u.curseTimer ?? 0) - dt);
      if ((u.freezeTimer ?? 0) > 0) u.freezeTimer = Math.max(0, (u.freezeTimer ?? 0) - dt);
      if ((u.immobilizedTimer ?? 0) > 0) u.immobilizedTimer = Math.max(0, (u.immobilizedTimer ?? 0) - dt);
      if (u.attackTimer > 0) u.attackTimer = Math.max(0, u.attackTimer - dt);
      if (u.jumpCooldown > 0) u.jumpCooldown = Math.max(0, u.jumpCooldown - dt);
      if (u.landSquashTimer > 0) u.landSquashTimer = Math.max(0, u.landSquashTimer - dt);

      // Chernava Nav priestess heals nearby Nav 12 HP/s
      if (u.kind === 'chernava') {
        const cx = Math.floor(u.x / SPATIAL_CELL_SIZE);
        const cz = Math.floor(u.z / SPATIAL_CELL_SIZE);
        for (let gx = cx - 2; gx <= cx + 2; gx++) {
          for (let gz = cz - 2; gz <= cz + 2; gz++) {
            const bucket = _spatialBuckets.get(spatialKey(gx, gz));
            if (!bucket) continue;
            for (let bi = 0; bi < bucket.length; bi++) {
              const allyNav = bucket[bi];
              if (!allyNav.dead && allyNav.faction === 'nav') {
                const dx = allyNav.x - u.x;
                const dz = allyNav.z - u.z;
                if (dx * dx + dz * dz <= 56.25) { // 7.5^2
                  allyNav.hp = Math.min(allyNav.maxHp, allyNav.hp + 12 * dt);
                }
              }
            }
          }
        }
      }

      if (u.faction === 'player') {
        // Pagan Shrine healing aura
        if (shrine) {
          const dx = u.x - shrine.x;
          const dz = u.z - shrine.z;
          if (dx * dx + dz * dz <= auraRadiusSq) {
            u.hp = Math.min(u.maxHp, u.hp + healRate);
          }
        }

        // Neutral Ancestral Spring healing & mana aura
        for (let fi = 0; fi < _fountains.length; fi++) {
          const spring = _fountains[fi];
          const dx = u.x - spring.x;
          const dz = u.z - spring.z;
          if (dx * dx + dz * dz <= 46.24) { // 6.8^2
            u.hp = Math.min(u.maxHp, u.hp + 14 * dt);
            if (u.maxMp > 0) {
              u.mp = Math.min(u.maxMp, u.mp + 6 * dt);
            }
            break;
          }
        }

        // Captured Signal Beacon (Mayak) Watchfire Warmth aura
        for (let mi = 0; mi < _capturedMayaks.length; mi++) {
          const beacon = _capturedMayaks[mi];
          const dx = u.x - beacon.x;
          const dz = u.z - beacon.z;
          if (dx * dx + dz * dz <= 90.25) { // 9.5^2
            u.hp = Math.min(u.maxHp, u.hp + 2.5 * dt);
            break;
          }
        }
      }
    }

    evaluateAbilityAutocast(world);

    // Wave spawner (if any Monolith is still standing, or Endless mode!)
    const chWaves = getActiveWavesForWorld(world);
    const monolithAlive = world.mode === 'endless' || _aliveMonolithCount > 0;
    if (monolithAlive && (world.mode === 'endless' || world.wave < world.maxWaves)) {
      world.waveTimer -= dt;
      if (world.waveTimer <= 0) {
        spawnWave(world, world.wave);
        world.wave += 1;
        if (world.mode === 'endless') {
          const nextEndless = generateEndlessWave(world.wave + 1, world.campaignModifiers?.endlessSeed);
          const modDelay = world.endlessModifierId === 'veles_blessing' ? -10 : 0;
          world.waveTimer = Math.max(45, nextEndless.spawnDelaySec + modDelay);
        } else if (world.wave < world.maxWaves && chWaves[world.wave]) {
          const trialFast = world.campaignModifiers?.trialId === 'trial_no_smithy' ? 0.8 : 1;
          const marchDelay = world.campaignModifiers?.marchBonuses?.waveDelayMult ?? 1;
          const oathDelay = aggregateOathModifiers(world.oaths ?? world.campaignModifiers?.activeOaths).waveDelayMult;
          world.waveTimer = Math.max(
            20,
            Math.round(chWaves[world.wave].delay * diff.waveDelayMult * trialFast * marchDelay * oathDelay),
          );
        } else {
          world.waveTimer = 0;
        }
      }
    }

    // Chapter-specific 1-12 triggers, timers, blizzards, rituals & defeat checks
    stepChapterMechanics(world, dt, {
      createUnit,
      createBuilding,
      applyDamageToUnit,
      applyDamageToBuilding,
      advanceQuest,
    });
    if ((world.phase as string) === 'gameover') return;

    // Dynamic Provisions cap (140 base + 100 per completed Ambar), upkeep & starvation
    world.maxProvisions = getMaxProvisions(world);
    world.provisions = Math.max(0, Math.min(world.maxProvisions, world.provisions));
    world.upkeepTimer = (world.upkeepTimer ?? 0) + dt;
    if (world.upkeepTimer >= 60) {
      world.upkeepTimer -= 60;
      world.provisions = Math.max(0, world.provisions - aliveWorkersCount);
    }

    if (world.provisions <= 0) {
      let anyStarved = false;
      for (let i = 0; i < world.units.length; i++) {
        const pu = world.units[i];
        if (
          pu.dead ||
          pu.faction !== 'player' ||
          pu.kind === 'kholop' ||
          pu.kind === 'refugee' ||
          pu.kind === 'caravan_cart'
        ) {
          continue;
        }
        pu.hp -= pu.maxHp * 0.05 * dt;
        anyStarved = true;
        if (pu.hp <= 0) {
          pu.hp = 0;
          pu.dead = true;
          pu.koTimer = 0.42;
          world.unitsLost += 1;
          world.events.push({ type: 'kill', x: pu.x, z: pu.z, faction: 'player' });
        }
      }
      if (anyStarved && Math.floor((world.elapsed - dt) / 5) < Math.floor(world.elapsed / 5)) {
        world.events.push({ type: 'starvation', x: 0, z: 0, faction: 'player' });
      }
    }

    // Completed Shrine of Rod (Kapishche) grants +1 Faith every 10s
    if (kapishcheAlive) {
      world.kapishcheFaithTimer = (world.kapishcheFaithTimer ?? 0) + dt;
      if (world.kapishcheFaithTimer >= 10) {
        world.kapishcheFaithTimer -= 10;
        grantFaith(world, 1);
      }
    }

    // Resource regrowth: cleared/partial trees (+1 tree / 60s), berry bushes (+40 / 90s)
    for (let i = 0; i < world.resources.length; i++) {
      const r = world.resources[i];
      if (r.kind === 'wood' && r.remaining < r.maxRemaining) {
        r.regenTimer = (r.regenTimer ?? 0) + dt;
        if (r.regenTimer >= 60) {
          r.regenTimer -= 60;
          r.remaining = Math.min(r.maxRemaining, r.remaining + Math.max(80, r.maxRemaining));
        }
      } else if (r.kind === 'berries' && r.remaining < r.maxRemaining) {
        r.regenTimer = (r.regenTimer ?? 0) + dt;
        if (r.regenTimer >= 90) {
          r.regenTimer -= 90;
          r.remaining = Math.min(r.maxRemaining, r.remaining + 40);
        }
      }
    }

    // Building production queues, Trapeznaya auto-recruit & research queues
    for (let i = 0; i < world.buildings.length; i++) {
      const b = world.buildings[i];
      if (b.dead || b.underConstruction) continue;

      if (b.kind === 'trapeznaya' && b.queue.length === 0) {
        b.autoRecruitTimer = (b.autoRecruitTimer ?? 0) + dt;
        if (b.autoRecruitTimer >= 45) {
          b.autoRecruitTimer = 0;
          trainUnit(world, b.id, 'kholop');
        }
      }

      if (b.queue.length > 0) {
        b.queue[0].remaining -= dt;
        if (b.queue[0].remaining <= 0) {
          const finished = b.queue.shift()!;
          let initialOrder: UnitEntity['order'] = {
            type: 'attackMove',
            x: b.rallyX,
            z: b.rallyZ,
          };
          if (finished.kind === 'kholop') {
            world.tutorialWorkerTrained = true;
            let nearNode: ResourceNode | undefined;
            let nearDistSq = Infinity;
            for (let ri = 0; ri < world.resources.length; ri++) {
              const r = world.resources[ri];
              if (r.remaining <= 0) continue;
              const dx = r.x - b.rallyX;
              const dz = r.z - b.rallyZ;
              const dSq = dx * dx + dz * dz;
              if (dSq < nearDistSq) {
                nearDistSq = dSq;
                nearNode = r;
              }
            }
            const rdx = b.rallyX - b.x;
            const rdz = b.rallyZ - b.z;
            const rallyDistSq = rdx * rdx + rdz * rdz;
            if (
              b.kind === 'detinets' &&
              nearNode &&
              (nearDistSq <= 56.25 || rallyDistSq <= 72.25)
            ) {
              initialOrder = {
                type: 'gather',
                nodeId: nearNode.id,
                carrying: null,
                amount: 0,
                returning: false,
              };
            } else if (nearNode && nearDistSq <= 56.25) {
              initialOrder = {
                type: 'gather',
                nodeId: nearNode.id,
                carrying: null,
                amount: 0,
                returning: false,
              };
            } else {
              initialOrder = { type: 'move', x: b.rallyX, z: b.rallyZ };
            }
          }
          const spawned = createUnit(world, finished.kind, b.x + 2.6, b.z - 2.6, initialOrder, b.faction);
          world.units.push(spawned);
          if (finished.kind === 'kholop' && b.kind === 'trapeznaya') {
            setWorkerRole(world, [spawned.id], b.rallyRole ?? 'gold');
          }
          world.events.push({
            type: 'train_complete',
            x: spawned.x,
            z: spawned.z,
            label: UNIT_STATS[finished.kind].name,
          });
        }
      }

      if (b.researchQueue) {
        b.researchQueue.remaining -= dt;
        if (b.researchQueue.remaining <= 0) {
          const finishedId = b.researchQueue.id;
          b.researchQueue = null;
          world.upgrades[finishedId] = Math.min(
            UPGRADE_DEFS[finishedId].maxLevel,
            (world.upgrades[finishedId] ?? 0) + 1,
          );
          if (finishedId === 'oak_shields') {
            for (let ui = 0; ui < world.units.length; ui++) {
              const pu = world.units[ui];
              if (!pu.dead && pu.faction === 'player') {
                pu.maxHp += 30;
                pu.hp = Math.min(pu.maxHp, pu.hp + 30);
              }
            }
          }
          world.events.push({
            type: 'upgrade_complete',
            x: b.x,
            z: b.z,
            faction: 'player',
            label: finishedId,
          });
        }
      }
    }

    // Build all per-step caches, spatial buckets, and stealth detectors once for towers + unit simulation + projectiles
    rebuildStepFrameCache(world);
    rebuildSpatialGrid(world.units);
    rebuildStealthDetectors(world);

    // Defensive tower fire (uses spatial buckets)
    for (let i = 0; i < world.buildings.length; i++) {
      const b = world.buildings[i];
      if (b.dead || b.underConstruction) continue;
      const bStats = BUILDING_STATS[b.kind];
      if (bStats.attackDamage <= 0) continue;

      if (b.attackTimer > 0) {
        b.attackTimer = Math.max(0, b.attackTimer - dt);
      } else {
        const targetFaction: Faction = b.faction === 'player' ? 'nav' : 'player';
        const range = bStats.attackRange;
        const rangeSq = range * range;
        const cx = Math.floor(b.x / SPATIAL_CELL_SIZE);
        const cz = Math.floor(b.z / SPATIAL_CELL_SIZE);
        const span = Math.ceil(range / SPATIAL_CELL_SIZE);
        let target: UnitEntity | null = null;
        for (let gx = cx - span; gx <= cx + span && !target; gx++) {
          for (let gz = cz - span; gz <= cz + span && !target; gz++) {
            const bucket = _spatialBuckets.get(spatialKey(gx, gz));
            if (!bucket) continue;
            for (let bi = 0; bi < bucket.length; bi++) {
              const u = bucket[bi];
              if (!u.dead && u.faction === targetFaction) {
                const dx = u.x - b.x;
                const dz = u.z - b.z;
                if (dx * dx + dz * dz <= rangeSq) {
                  target = u;
                  break;
                }
              }
            }
          }
        }
        if (target) {
          b.attackTimer = bStats.attackCooldown;
          const towerDmg =
            bStats.attackDamage + (b.faction === 'player' ? (world.upgrades?.bodkin_arrows ?? 0) * 4 : 0);
          world.projectiles.push({
            id: nextId(world, 'proj'),
            faction: b.faction,
            style: b.faction === 'player' ? 'tower' : 'bogfire',
            x: b.x,
            y: 4.1,
            z: b.z,
            startX: b.x,
            startZ: b.z,
            targetId: target.id,
            targetX: target.x,
            targetZ: target.z,
            progress: 0,
            speed: 22,
            damage: towerDmg,
            arcHeight: 1.4,
          });
          world.events.push({
            type: b.faction === 'player' ? 'arrow_shot' : 'magic_shot',
            x: b.x,
            z: b.z,
          });
        }
      }
    }

    const cachedDropoff = _detinets;
    const limit = playableLimit(world);

    // Unit simulation: jump arc, gathering, movement, 3+ distinct enemy behaviors, combat windup
    for (let ui = 0; ui < world.units.length; ui++) {
      const u = world.units[ui];
      if (u.dead) continue;
      if (
        !(
          _stepCacheWorld === world &&
          (world.seenUnitKinds?.length ?? 0) === _seenUnitKindsSet.size &&
          _seenUnitKindsSet.has(u.kind)
        ) &&
        (u.faction === 'player' || getFogStateAt(world, u.x, u.z) === 2)
      ) {
        recordSeenUnitKind(world, u.kind);
      }
      const stats = UNIT_STATS[u.kind];
      const effStats = getUnitEffectiveStats(world, u);
      const moveSpeed = effStats.moveSpeed * getTerrainSpeedMult(world, u);
      const dmg = effStats.damage;

      // Active 3D Hero Leap arc
      if (u.jumpTime > 0) {
        u.jumpTime += dt;
        const t = Math.min(1, u.jumpTime / u.jumpDuration);
        u.x = u.jumpStartX + (u.jumpTargetX - u.jumpStartX) * t;
        u.z = u.jumpStartZ + (u.jumpTargetZ - u.jumpStartZ) * t;
        u.y = 4 * 3.1 * t * (1 - t);
        u.vx = (u.jumpTargetX - u.jumpStartX) / u.jumpDuration;
        u.vz = (u.jumpTargetZ - u.jumpStartZ) / u.jumpDuration;
        if (t >= 1) {
          u.jumpTime = 0;
          u.y = 0;
          u.vx = 0;
          u.vz = 0;
          u.jumpCooldown = 2.6;
          u.landSquashTimer = 0.24;
          const slamDmg = 38 + (u.level - 1) * 10;
          const cx = Math.floor(u.x / SPATIAL_CELL_SIZE);
          const cz = Math.floor(u.z / SPATIAL_CELL_SIZE);
          for (let gx = cx - 1; gx <= cx + 1; gx++) {
            for (let gz = cz - 1; gz <= cz + 1; gz++) {
              const bucket = _spatialBuckets.get(spatialKey(gx, gz));
              if (!bucket) continue;
              for (let bi = 0; bi < bucket.length; bi++) {
                const enemy = bucket[bi];
                if (enemy.dead || enemy.faction !== 'nav') continue;
                const dx = enemy.x - u.x;
                const dz = enemy.z - u.z;
                if (dx * dx + dz * dz <= 12.96) { // 3.6^2
                  applyDamageToUnit(world, enemy, slamDmg, false);
                  enemy.slowTimer = Math.max(enemy.slowTimer, 1.5);
                }
              }
            }
          }
          world.trauma = Math.min(1, world.trauma + 0.32);
          world.events.push({ type: 'hero_land', x: u.x, z: u.z, faction: 'player' });
        }
        continue;
      }

      // Boss Leshy periodic AoE telegraph & phase-scaled slam
      if (stats.isBoss) {
        const bPhase = u.bossPhase ?? 1;
        if (u.bossTelegraphTimer > 0) {
          u.bossTelegraphTimer -= dt;
          u.vx = 0;
          u.vz = 0;
          if (u.bossTelegraphTimer <= 0) {
            u.bossTelegraphTimer = 0;
            const slamRadius = bPhase === 3 ? 7.0 : 6.2;
            const slamRadiusSq = slamRadius * slamRadius;
            const slamDmg = bPhase === 3 ? 86 : bPhase === 2 ? 72 : 58;
            const cx = Math.floor(u.bossTelegraphX / SPATIAL_CELL_SIZE);
            const cz = Math.floor(u.bossTelegraphZ / SPATIAL_CELL_SIZE);
            for (let gx = cx - 2; gx <= cx + 2; gx++) {
              for (let gz = cz - 2; gz <= cz + 2; gz++) {
                const bucket = _spatialBuckets.get(spatialKey(gx, gz));
                if (!bucket) continue;
                for (let bi = 0; bi < bucket.length; bi++) {
                  const ally = bucket[bi];
                  if (ally.dead || ally.faction !== 'player') continue;
                  const dx = ally.x - u.bossTelegraphX;
                  const dz = ally.z - u.bossTelegraphZ;
                  if (dx * dx + dz * dz <= slamRadiusSq) {
                    applyDamageToUnit(world, ally, slamDmg, true);
                  }
                }
              }
            }
            world.trauma = Math.min(1, world.trauma + (bPhase === 3 ? 0.65 : 0.5));
            world.events.push({
              type: 'boss_slam',
              x: u.bossTelegraphX,
              z: u.bossTelegraphZ,
              intensity: bPhase,
            });
          }
          continue;
        }
        u.bossSlamTimer -= dt;
        if (u.bossSlamTimer <= 0) {
          const cx = Math.floor(u.x / SPATIAL_CELL_SIZE);
          const cz = Math.floor(u.z / SPATIAL_CELL_SIZE);
          let hasNearbyPlayer = false;
          for (let gx = cx - 2; gx <= cx + 2 && !hasNearbyPlayer; gx++) {
            for (let gz = cz - 2; gz <= cz + 2 && !hasNearbyPlayer; gz++) {
              const bucket = _spatialBuckets.get(spatialKey(gx, gz));
              if (!bucket) continue;
              for (let bi = 0; bi < bucket.length; bi++) {
                const p = bucket[bi];
                if (!p.dead && p.faction === 'player') {
                  const dx = p.x - u.x;
                  const dz = p.z - u.z;
                  if (dx * dx + dz * dz <= 33.64) { // 5.8^2
                    hasNearbyPlayer = true;
                    break;
                  }
                }
              }
            }
          }
          if (hasNearbyPlayer) {
            u.bossSlamTimer = bPhase === 3 ? 5.2 : bPhase === 2 ? 6.4 : 8.5;
            u.bossTelegraphTimer = bPhase === 3 ? 0.58 : 0.72;
            u.bossTelegraphX = u.x;
            u.bossTelegraphZ = u.z;
            world.events.push({ type: 'boss_telegraph', x: u.x, z: u.z, intensity: bPhase });
            continue;
          }
        }
      }

      // Active attack windup completion
      if (u.windupTimer > 0) {
        u.windupTimer -= dt;
        u.vx = 0;
        u.vz = 0;
        if (u.windupTimer <= 0 && u.windupTargetId) {
          const candUnit = _unitById.get(u.windupTargetId);
          const targetUnit = candUnit && !candUnit.dead ? candUnit : undefined;
          const candBld = _buildingById.get(u.windupTargetId);
          const targetBld = candBld && !candBld.dead ? candBld : undefined;
          if (targetUnit || targetBld) {
            if (stats.isRanged) {
              const tx = targetUnit?.x ?? targetBld!.x;
              const tz = targetUnit?.z ?? targetBld!.z;
              const style =
                u.kind === 'strelomet'
                  ? 'bolt'
                  : u.kind === 'luchnik'
                    ? 'arrow'
                    : u.kind === 'volkhv'
                      ? 'spirit'
                      : u.kind === 'vedunya'
                        ? 'frost'
                        : 'bogfire';
              world.projectiles.push({
                id: nextId(world, 'proj'),
                faction: u.faction,
                style,
                x: u.x,
                y: u.kind === 'strelomet' ? 1.1 : 1.35,
                z: u.z,
                startX: u.x,
                startZ: u.z,
                targetId: u.windupTargetId,
                targetX: tx,
                targetZ: tz,
                progress: 0,
                speed: u.kind === 'strelomet' ? 28 : u.kind === 'luchnik' ? 24 : 19,
                damage: dmg,
                arcHeight: u.kind === 'strelomet' ? 0.85 : u.kind === 'luchnik' ? 1.5 : 0.65,
                buildingMult: u.kind === 'strelomet' ? 2.2 : 1,
                attackerId: u.id,
              });
              world.events.push({
                type: style === 'arrow' || style === 'bolt' ? 'arrow_shot' : 'magic_shot',
                x: u.x,
                z: u.z,
              });
            } else if (targetUnit) {
              applyDamageToUnit(world, targetUnit, dmg, Boolean(stats.isHero || stats.isBoss), u);
              if (u.kind === 'vodyanoy') {
                targetUnit.slowTimer = Math.max(targetUnit.slowTimer, 2.5);
              } else if (u.kind === 'striga') {
                u.hp = Math.min(u.maxHp, u.hp + Math.round(dmg * 0.35));
              }
            } else if (targetBld) {
              applyDamageToBuilding(world, targetBld, dmg);
            }
          }
          u.windupTargetId = null;
        }
        continue;
      }

      // Worker idle tracker & autoBuild dispatch
      if (u.kind === 'kholop' && u.faction === 'player') {
        if (u.order.type === 'idle') {
          u.idleTimer = (u.idleTimer ?? 0) + dt;
          if (world.autoBuild && (u.workerRole === 'build' || u.idleTimer >= 1.0) && _wipBuildings.length > 0) {
            let pendingBld: BuildingEntity | undefined;
            let bestDistSq = Infinity;
            for (let wi = 0; wi < _wipBuildings.length; wi++) {
              const wb = _wipBuildings[wi];
              if (wb.dead || !wb.underConstruction) continue;
              const dx = wb.x - u.x;
              const dz = wb.z - u.z;
              const dSq = dx * dx + dz * dz;
              if (dSq < bestDistSq) {
                bestDistSq = dSq;
                pendingBld = wb;
              }
            }
            if (pendingBld) {
              u.workerRole = 'build';
              u.idleTimer = 0;
              u.order = { type: 'build', buildingId: pendingBld.id };
            }
          }
        } else {
          u.idleTimer = 0;
        }
      }

      // Worker building construction state machine (2x speed when >=2 builders on site)
      if (u.order.type === 'build') {
        const targetBldId = u.order.buildingId;
        const bld = _buildingById.get(targetBldId);
        if (!bld || bld.dead || !bld.underConstruction) {
          u.order = { type: 'idle' };
          continue;
        }
        const dx = bld.x - u.x;
        const dz = bld.z - u.z;
        const buildDist = bld.radius + 1.1;
        if (dx * dx + dz * dz <= buildDist * buildDist) {
          u.vx = 0;
          u.vz = 0;
          u.facing = Math.atan2(dx, dz);
          const buildersOnSite = _buildersOnSiteByBldId.get(bld.id) ?? 1;
          const speedMult = buildersOnSite >= 2 ? 2.0 : 1.0;
          const bStats = BUILDING_STATS[bld.kind];
          const buildDuration = Math.max(1, bStats.buildTime);
          const prevProg = bld.buildProgress ?? 0.08;
          const deltaProg = (dt * speedMult) / buildDuration;
          const nextProg = Math.min(1, prevProg + deltaProg);
          bld.buildProgress = nextProg;
          bld.hp = Math.min(bld.maxHp, bld.hp + bld.maxHp * 0.9 * deltaProg);
          if (u.attackTimer <= 0) {
            u.attackTimer = 0.72;
            u.windupTimer = 0.14;
            u.windupTargetId = null;
          }
          if (nextProg >= 1) {
            bld.underConstruction = false;
            bld.buildProgress = 1;
            bld.hp = Math.min(bld.maxHp, Math.max(bld.hp, bld.maxHp));
            if (bld.kind === 'ambar') _ambars.push(bld);
            else if (bld.kind === 'kapishche' && !_kapishche) _kapishche = bld;
            if (bld.kind === 'detinets' || bld.kind === 'vezha' || bld.kind === 'strelnitsa' || bld.kind === 'kapishche') {
              rebuildStealthDetectors(world);
            }
            let otherWip: BuildingEntity | undefined;
            if (world.autoBuild) {
              for (let wi = 0; wi < _wipBuildings.length; wi++) {
                const wb = _wipBuildings[wi];
                if (!wb.dead && wb.underConstruction) {
                  otherWip = wb;
                  break;
                }
              }
            }
            if (otherWip) {
              u.order = { type: 'build', buildingId: otherWip.id };
            } else {
              let nearestRes: ResourceNode | null = null;
              let nearestDistSq = 24 * 24;
              for (let ri = 0; ri < world.resources.length; ri++) {
                const r = world.resources[ri];
                if (r.remaining <= 0) continue;
                const rdx = r.x - bld.x;
                const rdz = r.z - bld.z;
                const dSq = rdx * rdx + rdz * rdz;
                if (dSq < nearestDistSq) {
                  nearestDistSq = dSq;
                  nearestRes = r;
                }
              }
              u.order = nearestRes
                ? { type: 'gather', nodeId: nearestRes.id, carrying: null, amount: 0, returning: false }
                : { type: 'idle' };
            }
            world.events.push({ type: 'build_complete', x: bld.x, z: bld.z, faction: 'player' });
            if (bld.kind === 'wall' && world.chapter === 6) {
              advanceQuest(world, 'rebuild_walls', 1, bld.x, bld.z);
            }
          }
        } else {
          moveTowards(u, bld.x, bld.z, moveSpeed, dt);
        }
        continue;
      }

      // Worker gathering state machine (10 carry cap, role-specific cycles & Ambar/Detinets drop-off)
      if (u.order.type === 'gather') {
        const targetNodeId = u.order.nodeId;
        const candNode = _resourceById.get(targetNodeId);
        const activeNode = candNode && candNode.remaining > 0 ? candNode : undefined;
        const isFoodCarry =
          u.order.carrying === 'fishing' ||
          u.order.carrying === 'berries' ||
          activeNode?.kind === 'fishing' ||
          activeNode?.kind === 'berries';
        let nearestAmbar: BuildingEntity | undefined;
        if (isFoodCarry && _ambars.length > 0) {
          let bestDistSq = Infinity;
          for (let ai = 0; ai < _ambars.length; ai++) {
            const am = _ambars[ai];
            if (am.dead || am.underConstruction) continue;
            const dx = am.x - u.x;
            const dz = am.z - u.z;
            const dSq = dx * dx + dz * dz;
            if (dSq < bestDistSq) {
              bestDistSq = dSq;
              nearestAmbar = am;
            }
          }
        }
        const dropoff = nearestAmbar ?? cachedDropoff;
        if (!dropoff) {
          u.order = { type: 'idle' };
          continue;
        }

        if (u.order.returning) {
          const dx = dropoff.x - u.x;
          const dz = dropoff.z - u.z;
          const dropDist = dropoff.radius + 1.1;
          if (dx * dx + dz * dz <= dropDist * dropDist) {
            if (u.order.carrying === 'gold') world.gold += u.order.amount;
            else if (u.order.carrying === 'wood') {
              world.wood += u.order.amount;
              if (world.chapter === 1) {
                world.tutorialWoodDelta = (world.tutorialWoodDelta ?? 0) + u.order.amount;
              }
            } else if (u.order.carrying === 'fishing' || u.order.carrying === 'berries') {
              world.provisions = Math.min(world.maxProvisions, world.provisions + u.order.amount);
            } else if (u.order.carrying === 'stone') {
              world.stone += u.order.amount;
            }
            world.events.push({
              type: 'deposit',
              x: dropoff.x,
              z: dropoff.z,
              label: `+${u.order.amount}`,
            });
            u.order.carrying = null;
            u.order.amount = 0;
            u.order.returning = false;
          } else {
            moveTowards(u, dropoff.x, dropoff.z, moveSpeed, dt);
          }
        } else {
          if (!activeNode) {
            // If node depleted mid-work and carrying any amount, return it; else switch to nearby sibling node of same kind
            if (u.order.amount > 0 && u.order.carrying) {
              u.order.returning = true;
              continue;
            }
            const origNode = candNode;
            let nextSibling: ResourceNode | undefined;
            if (origNode) {
              let bestDistSq = Infinity;
              for (let ri = 0; ri < world.resources.length; ri++) {
                const r = world.resources[ri];
                if (r.kind !== origNode.kind || r.remaining <= 0) continue;
                const sdx = r.x - origNode.x;
                const sdz = r.z - origNode.z;
                if (sdx * sdx + sdz * sdz > 484) continue; // 22^2
                const udx = r.x - u.x;
                const udz = r.z - u.z;
                const uDistSq = udx * udx + udz * udz;
                if (uDistSq < bestDistSq) {
                  bestDistSq = uDistSq;
                  nextSibling = r;
                }
              }
            }
            if (nextSibling) {
              u.order.nodeId = nextSibling.id;
            } else {
              u.order = { type: 'idle' };
            }
            continue;
          }

          const dx = activeNode.x - u.x;
          const dz = activeNode.z - u.z;
          const gatherDist = activeNode.radius + 0.9;
          if (dx * dx + dz * dz <= gatherDist * gatherDist) {
            u.vx = 0;
            u.vz = 0;
            u.facing = Math.atan2(dx, dz);
            if (u.attackTimer <= 0) {
              const carryCap = 10;
              const swingCooldown =
                activeNode.kind === 'wood'
                  ? 4.0
                  : activeNode.kind === 'gold'
                    ? 1.5
                    : activeNode.kind === 'stone'
                      ? 2.0
                      : 2.2;
              const perSwing =
                activeNode.kind === 'wood' || activeNode.kind === 'fishing' || activeNode.kind === 'berries'
                  ? 6
                  : 5;
              u.attackTimer = swingCooldown;
              const spaceLeft = Math.max(1, carryCap - u.order.amount);
              const rawTake = activeNode.kind === 'fishing' ? Math.min(perSwing, spaceLeft) : Math.min(activeNode.remaining, perSwing, spaceLeft);
              if (activeNode.kind !== 'fishing') {
                activeNode.remaining -= rawTake;
              }
              const gained =
                activeNode.kind === 'wood'
                  ? Math.round(rawTake * (world.campaignModifiers?.stoyankaTimberMult ?? 1))
                  : rawTake;
              u.order.carrying = activeNode.kind;
              u.order.amount = Math.min(carryCap, u.order.amount + gained);
              if (u.order.amount >= carryCap || (activeNode.kind !== 'fishing' && activeNode.remaining <= 0)) {
                u.order.returning = true;
              }
            }
          } else {
            moveTowards(u, activeNode.x, activeNode.z, moveSpeed, dt);
          }
        }
        continue;
      }

      // Explicit move order ignores enemies until arrival
      if (u.order.type === 'move') {
        const arrived = moveTowards(u, u.order.x, u.order.z, moveSpeed, dt);
        if (arrived) u.order = { type: 'idle' };
        continue;
      }

      // Creep Guard leash back to post if pulled too far
      if (u.isCreepGuard && u.guardX !== undefined && u.guardZ !== undefined) {
        const hdx = u.x - u.guardX;
        const hdz = u.z - u.guardZ;
        if (hdx * hdx + hdz * hdz > 182.25) { // 13.5^2
          moveTowards(u, u.guardX, u.guardZ, moveSpeed, dt);
          continue;
        }
      }

      // Resolve target (explicit attack target or nearby threat)
      let target:
        | { kind: 'unit'; entity: UnitEntity }
        | { kind: 'building'; entity: BuildingEntity }
        | null = null;

      if (u.order.type === 'attack') {
        const attackTargetId = u.order.targetId;
        const tu = _unitById.get(attackTargetId);
        const tb = _buildingById.get(attackTargetId);
        if (tu && !tu.dead) target = { kind: 'unit', entity: tu };
        else if (tb && !tb.dead) target = { kind: 'building', entity: tb };
        else u.order = { type: 'idle' };
      }

      // Forest Volkhv passive auto-mend for nearby injured allies
      if (
        u.kind === 'volkhv' &&
        u.attackTimer <= 0 &&
        u.mp >= 18 &&
        u.order.type !== 'attack'
      ) {
        let injured: UnitEntity | null = null;
        let lowestRatio = 0.72;
        const cx = Math.floor(u.x / SPATIAL_CELL_SIZE);
        const cz = Math.floor(u.z / SPATIAL_CELL_SIZE);
        for (let gx = cx - 3; gx <= cx + 3; gx++) {
          for (let gz = cz - 3; gz <= cz + 3; gz++) {
            const bucket = _spatialBuckets.get(spatialKey(gx, gz));
            if (!bucket) continue;
            for (let bi = 0; bi < bucket.length; bi++) {
              const ally = bucket[bi];
              if (ally.dead || ally.faction !== 'player' || ally.id === u.id) continue;
              const ratio = ally.hp / ally.maxHp;
              if (ratio >= lowestRatio) continue;
              const dx = ally.x - u.x;
              const dz = ally.z - u.z;
              if (dx * dx + dz * dz <= 72.25) { // 8.5^2
                lowestRatio = ratio;
                injured = ally;
              }
            }
          }
        }
        if (injured) {
          u.mp -= 18;
          u.attackTimer = 1.85;
          u.facing = Math.atan2(injured.x - u.x, injured.z - u.z);
          injured.hp = Math.min(injured.maxHp, injured.hp + 26 + (world.upgrades?.rod_blessing ?? 0) * 6);
          world.events.push({ type: 'ancestral_mend', x: injured.x, z: injured.z, intensity: 0.45 });
          continue;
        }
      }

      if (!target) {
        const sight = u.isCreepGuard ? 9.5 : u.faction === 'nav' ? 14.5 : u.kind === 'kholop' ? 0 : 12.5;
        if (sight > 0) target = findTargetForUnit(world, u, sight);
      }

      if (target) {
        const tx = target.entity.x;
        const tz = target.entity.z;
        const targetRad = target.kind === 'building' ? target.entity.radius : UNIT_STATS[target.entity.kind].radius;
        const dx = tx - u.x;
        const dz = tz - u.z;
        const dist = Math.sqrt(dx * dx + dz * dz);
        const effectiveRange = stats.attackRange + targetRad;

        // Enemy Archetype #2: Likho (Kiter) retreats away from close melee threats
        if (
          u.kind === 'likho' &&
          target.kind === 'unit' &&
          dist < 4.5 &&
          u.attackTimer > 0.2
        ) {
          const awayX = u.x + ((u.x - tx) / Math.max(0.1, dist)) * 4;
          const awayZ = u.z + ((u.z - tz) / Math.max(0.1, dist)) * 4;
          moveTowards(
            u,
            Math.max(-limit, Math.min(limit, awayX)),
            Math.max(-limit, Math.min(limit, awayZ)),
            moveSpeed,
            dt,
          );
          continue;
        }

        // Volkolak / Upyr dash & Koromyslo siege throw + Stealth invisibility check
        if ((u.kind === 'volkolak' || u.kind === 'upyr') && (u.dashCooldown ?? 0) <= 0 && dist > 2.6 && dist <= 6.2) {
          const blockedBySchiltrom = world.formation === 'schiltrom' && target.kind === 'unit' && target.entity.faction === 'player';
          if (!blockedBySchiltrom) {
            u.dashCooldown = u.kind === 'volkolak' ? 12.0 : 8.0;
            u.x += ((tx - u.x) / Math.max(0.1, dist)) * Math.min(dist - 1.5, 4.0);
            u.z += ((tz - u.z) / Math.max(0.1, dist)) * Math.min(dist - 1.5, 4.0);
          }
        }

        if (u.kind === 'koromyslo' && u.attackTimer <= 0 && dist <= 12.0) {
          u.attackTimer = 5.0;
          const flingX = Math.max(-limit, Math.min(limit, tx - 1.5));
          const flingZ = Math.max(-limit, Math.min(limit, tz + 1.5));
          const flung = createUnit(world, 'navka', flingX, flingZ, { type: 'attackMove', x: flingX, z: flingZ });
          world.units.push(flung);
          registerUnitInStepCache(world, flung);
        }

        if (dist <= effectiveRange && (!target || target.kind === 'building' || !isUnitStealthed(world, target.entity))) {
          u.vx = 0;
          u.vz = 0;
          u.facing = Math.atan2(dx, dz);
          if (u.attackTimer <= 0) {
            u.attackTimer = effStats.attackCooldown;
            u.windupTimer = stats.windupDuration;
            u.windupTargetId = target.entity.id;
            // Attacking reveals Dobrynya from stealth
            if ((u.stealthTimer ?? 0) > 0 && u.faction === 'player') {
              u.stealthTimer = 0;
            }
          }
        } else {
          moveTowards(u, tx, tz, moveSpeed, dt);
        }
      } else if (u.order.type === 'attackMove') {
        const arrived = moveTowards(u, u.order.x, u.order.z, moveSpeed, dt);
        if (arrived) u.order = { type: 'idle' };
      } else if (u.isCreepGuard && u.guardX !== undefined && u.guardZ !== undefined) {
        const hdx = u.x - u.guardX;
        const hdz = u.z - u.guardZ;
        if (hdx * hdx + hdz * hdz > 1.44) { // 1.2^2
          moveTowards(u, u.guardX, u.guardZ, moveSpeed * 0.85, dt);
        } else {
          u.vx = 0;
          u.vz = 0;
        }
      } else {
        u.vx = 0;
        u.vz = 0;
      }
    }

    // Ancestral Watch-Beacon (Mayak) capture check by nearby player units (via spatial buckets)
    for (let i = 0; i < world.buildings.length; i++) {
      const b = world.buildings[i];
      if (b.dead || b.kind !== 'mayak' || b.captured) continue;
      const cx = Math.floor(b.x / SPATIAL_CELL_SIZE);
      const cz = Math.floor(b.z / SPATIAL_CELL_SIZE);
      let capturerFound = false;
      for (let gx = cx - 2; gx <= cx + 2 && !capturerFound; gx++) {
        for (let gz = cz - 2; gz <= cz + 2 && !capturerFound; gz++) {
          const bucket = _spatialBuckets.get(spatialKey(gx, gz));
          if (!bucket) continue;
          for (let bi = 0; bi < bucket.length; bi++) {
            const pu = bucket[bi];
            if (!pu.dead && pu.faction === 'player') {
              const dx = pu.x - b.x;
              const dz = pu.z - b.z;
              if (dx * dx + dz * dz <= 30.25) { // 5.5^2
                capturerFound = true;
                break;
              }
            }
          }
        }
      }
      if (capturerFound) {
        b.captured = true;
        b.faction = 'player';
        _capturedMayaks.push(b);
        rebuildStealthDetectors(world);
        world.gold += 90;
        world.wood += 45;
        grantFaith(world, 20);
        world.events.push({ type: 'beacon_lit', x: b.x, z: b.z, faction: 'player' });
        advanceQuest(world, 'beacons', 1, b.x, b.z);
        advanceQuest(world, 'cave_lanterns', 1, b.x, b.z);
      }
    }

    // Hero auto-pickup for nearby Relic drops (scans only cached player heroes)
    for (let i = world.relicDrops.length - 1; i >= 0; i--) {
      const drop = world.relicDrops[i];
      let pickupHero: UnitEntity | undefined;
      for (let hi = 0; hi < _playerHeroes.length; hi++) {
        const h = _playerHeroes[hi];
        if (!h.dead && (h.inventory?.length ?? 0) < 4) {
          const dx = h.x - drop.x;
          const dz = h.z - drop.z;
          if (dx * dx + dz * dz <= 5.29) { // 2.3^2
            pickupHero = h;
            break;
          }
        }
      }
      if (pickupHero) {
        pickupRelicForHero(world, pickupHero, i);
      }
    }

    // O(N) Soft unit separation using Spatial Hash Grid
    rebuildSpatialGrid(world.units);
    for (let i = 0; i < world.units.length; i++) {
      const a = world.units[i];
      if (a.dead) continue;
      const ra = UNIT_STATS[a.kind].radius;
      const cx = Math.floor(a.x / SPATIAL_CELL_SIZE);
      const cz = Math.floor(a.z / SPATIAL_CELL_SIZE);
      for (let gx = cx - 1; gx <= cx + 1; gx++) {
        for (let gz = cz - 1; gz <= cz + 1; gz++) {
          const bucket = _spatialBuckets.get(spatialKey(gx, gz));
          if (!bucket) continue;
          for (let bi = 0; bi < bucket.length; bi++) {
            const b = bucket[bi];
            if (b.id <= a.id || b.dead) continue;
            const rb = UNIT_STATS[b.kind].radius;
            const minDist = ra + rb + 0.12;
            const dx = b.x - a.x;
            if (Math.abs(dx) >= minDist) continue;
            const dz = b.z - a.z;
            if (Math.abs(dz) >= minDist) continue;
            const dSq = dx * dx + dz * dz;
            if (dSq > 0.000001 && dSq < minDist * minDist) {
              const d = Math.sqrt(dSq);
              const push = (minDist - d) * 0.45;
              const nx = dx / d;
              const nz = dz / d;
              a.x -= nx * push;
              a.z -= nz * push;
              b.x += nx * push;
              b.z += nz * push;
            }
          }
        }
      }
      a.x = Math.max(-limit, Math.min(limit, a.x));
      a.z = Math.max(-limit, Math.min(limit, a.z));
    }

    // Advance projectiles (O(1) target & attacker lookup via maps)
    for (let i = world.projectiles.length - 1; i >= 0; i--) {
      const p = world.projectiles[i];
      const candU = _unitById.get(p.targetId);
      const targetUnit = candU && !candU.dead ? candU : undefined;
      const candB = _buildingById.get(p.targetId);
      const targetBld = candB && !candB.dead ? candB : undefined;
      if (targetUnit) {
        p.targetX = targetUnit.x;
        p.targetZ = targetUnit.z;
      } else if (targetBld) {
        p.targetX = targetBld.x;
        p.targetZ = targetBld.z;
      }

      const pdx = p.targetX - p.startX;
      const pdz = p.targetZ - p.startZ;
      const totalDist = Math.max(0.5, Math.sqrt(pdx * pdx + pdz * pdz));
      p.progress += (p.speed * dt) / totalDist;
      const t = Math.min(1, p.progress);
      p.x = p.startX + (p.targetX - p.startX) * t;
      p.z = p.startZ + (p.targetZ - p.startZ) * t;
      p.y = 1.35 * (1 - t) + 1.0 * t + Math.sin(t * Math.PI) * p.arcHeight;

      if (p.progress >= 1) {
        if (targetUnit) {
          const candAtt = p.attackerId ? _unitById.get(p.attackerId) : undefined;
          const attacker = candAtt && !candAtt.dead ? candAtt : undefined;
          applyDamageToUnit(world, targetUnit, p.damage, false, attacker);
        } else if (targetBld) {
          applyDamageToBuilding(world, targetBld, p.damage * (p.buildingMult ?? 1));
        }
        const lastIdx = world.projectiles.length - 1;
        if (i !== lastIdx) world.projectiles[i] = world.projectiles[lastIdx];
        world.projectiles.pop();
      }
    }

    // Clean up finished KO units, dead selections, and dead control group members only when needed
    let anyDead = false;
    let anyPurged = false;
    for (let i = 0; i < world.units.length; i++) {
      const u = world.units[i];
      if (u.dead) {
        anyDead = true;
        if (u.koTimer <= 0) {
          anyPurged = true;
          break;
        }
      }
    }
    if (anyPurged) {
      let write = 0;
      const units = world.units;
      for (let i = 0; i < units.length; i++) {
        const u = units[i];
        if (!u.dead || u.koTimer > 0) {
          units[write++] = u;
        }
      }
      units.length = write;
    }
    if (anyDead) {
      compactAliveUnitIds(world.selectedUnitIds);
      if (world.controlGroups) {
        compactAliveUnitIds(world.controlGroups[1]);
        compactAliveUnitIds(world.controlGroups[2]);
        compactAliveUnitIds(world.controlGroups[3]);
      }
    }

    updateFogOfWar(world);

    // Advance Ch.1 tutorial & evaluate What To Do Now objective completion fanfare
    advanceTutorialProgress(world);
    const currentObj = computeCurrentObjective(world);
    if (world.lastObjectiveId && currentObj) {
      const prevKey = normalizeObjectiveKey(world.lastObjectiveId);
      const nextKey = normalizeObjectiveKey(currentObj.id);
      if (prevKey !== nextKey && (prevKey.startsWith('tut_') || prevKey.startsWith('quest_') || prevKey.startsWith('econ_') || prevKey.startsWith('micro_') || prevKey === 'low_provisions')) {
        world.events.push({
          type: 'objective_complete',
          x: currentObj.targetX ?? 0,
          z: currentObj.targetZ ?? 0,
          faction: 'player',
          label: currentObj.id,
        });
      }
    }
    world.lastObjectiveId = currentObj?.id;

    // Evaluate Victory & Defeat conditions (zero-allocation scan)
    let stronghold: BuildingEntity | undefined;
    let monolithCount = 0;
    let endMonolithsDead = true;
    for (let i = 0; i < world.buildings.length; i++) {
      const b = world.buildings[i];
      if (b.kind === 'detinets') stronghold = b;
      else if (b.kind === 'monolith') {
        monolithCount++;
        if (!b.dead) endMonolithsDead = false;
      }
    }
    const endCh16BossAlive =
      world.chapter === 16 &&
      world.campaignTrack !== 'mirror' &&
      world.units.some((u) => !u.dead && u.faction === 'nav' && u.kind === 'boss_poloz');
    const endEpicBossAlive =
      world.campaignTrack === 'epic' &&
      world.units.some((u) => !u.dead && u.faction === 'nav' && u.kind === getEpicCampaign(world.epicCampaignId).bossKind);
    if (
      world.chapter !== 12 &&
      world.mode !== 'endless' &&
      monolithCount > 0 &&
      endMonolithsDead &&
      !endCh16BossAlive &&
      !endEpicBossAlive
    ) {
      if (world.campaignTrack === 'mirror') advanceQuest(world, 'mirror_razed', 10, 0, 0);
      if (world.campaignTrack === 'epic') advanceQuest(world, 'epic_fortress', 1, 0, 0);
      world.phase = 'gameover';
      world.outcome = 'victory';
      return;
    }
    if (stronghold && stronghold.dead) {
      let heroAlive = false;
      for (let i = 0; i < world.units.length; i++) {
        const u = world.units[i];
        if (!u.dead && isPlayerHeroUnit(u)) {
          heroAlive = true;
          break;
        }
      }
      if (!heroAlive) {
        world.phase = 'gameover';
        world.outcome = 'defeat';
        world.defeatReason = 'Детинец пал и все герои погибли';
      }
    }
  } finally {
    _stepCacheWorld = null;
    clearStealthDetectorCache();
  }
}
