export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type Faction = 'player' | 'nav' | 'neutral';

export type LanguageCode =
  | 'en'
  | 'fr'
  | 'de'
  | 'es'
  | 'pt'
  | 'zh'
  | 'ar'
  | 'uk'
  | 'ru'
  | 'ja'
  | 'pl'
  | 'it'
  | 'vi'
  | 'fa'
  | 'elv'
  | 'orc';

export type DifficultyLevel = 'story' | 'normal' | 'hard' | 'nightmare';

export type GraphicsQuality = 'low' | 'medium' | 'high' | 'cinematic';

export type MouseAction = 'hero_jump' | 'order' | 'rotate_camera' | 'thunder_clap';

export type MusicZone = 'title' | 'sanctuary' | 'river' | 'cursed_woods' | 'combat' | 'victory' | 'defeat';

export interface KeyBindings {
  panUp: string;
  panDown: string;
  panLeft: string;
  panRight: string;
  rotateLeft: string;
  rotateRight: string;
  heroJump: string;
  abilityQ: string;
  abilityW: string;
  abilityE: string;
  cmdMove: string;
  cmdAttack: string;
  cmdStop: string;
  selectHero: string;
  selectHero2: string;
  selectArmy: string;
  selectBarracks: string;
  selectStronghold: string;
  pause: string;
  mouseRight: MouseAction;
  mouseMiddle: MouseAction;
}

export type TacticalPattern = 'triangle' | 'star' | 'circle' | 'decoy';

export interface WorldPromptData {
  id: string;
  screenX: number;
  screenY: number;
  text: string;
  actionKey: string;
  visible: boolean;
}

export interface GameSettings {
  language: LanguageCode;
  difficulty: DifficultyLevel;
  graphics: GraphicsQuality;
  masterVolume?: number;
  musicVolume: number;
  sfxVolume: number;
  voiceVolume?: number;
  muted: boolean;
  subtitles?: boolean;
  uiScale?: number;
  highContrast?: boolean;
  skipTutorial?: boolean;
  keyBindings: KeyBindings;
}

export type UnitKind =
  | 'voivode'
  | 'vedunya'
  | 'vereteynik'
  | 'dobrynya'
  | 'malusha'
  | 'spirit_wolf'
  | 'ratnik'
  | 'luchnik'
  | 'volkhv'
  | 'strelomet'
  | 'kholop'
  | 'refugee'
  | 'caravan_cart'
  | 'bear_ally'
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
  | 'goose_interceptor'
  | 'corrupt_root'
  | 'likho'
  | 'morovik'
  | 'vodyanoy'
  | 'striga'
  | 'volkodlak'
  | 'leshy'
  | 'boss_leshy'
  | 'boss_baba_v_snegu'
  | 'boss_mokosh'
  | 'boss_kikimora_pepelnaya'
  | 'boss_vodyanoy'
  | 'boss_poloz'
  | 'boss_kolesnitsa'
  | 'boss_kostyanoy_leshy'
  | 'boss_marena';

export type BuildingKind =
  | 'detinets'
  | 'kazarma'
  | 'kapishche'
  | 'trapeznaya'
  | 'ambar'
  | 'vezha'
  | 'strelnitsa'
  | 'wall'
  | 'gate'
  | 'bell_tower'
  | 'supply_depot'
  | 'sacred_stone'
  | 'taint_patch'
  | 'banner_mokosh'
  | 'monolith'
  | 'kurgan'
  | 'mayak'
  | 'merchant'
  | 'fountain';

export type QuestId =
  | 'beacons'
  | 'kurgan_purge'
  | 'hunt_nav'
  | 'grove_purge'
  | 'fishermen'
  | 'caravans'
  | 'refugees'
  | 'burn_taint'
  | 'tear_banners'
  | 'rebuild_walls'
  | 'minibosses'
  | 'sacred_stones'
  | 'convoy_relics'
  | 'escort_convoy'
  | 'break_roots'
  | 'choose_path'
  | 'ring_bell'
  | 'ritual_circle'
  | 'frontier_stones'
  | 'shadow_patrol'
  | 'seal_caverns'
  | 'cave_lanterns'
  | 'shatter_source'
  | 'mirror_razed'
  | 'epic_fords'
  | 'epic_outposts'
  | 'epic_fortress';

export interface QuestState {
  id: QuestId;
  title?: string;
  progress: number;
  target: number;
  completed: boolean;
  rewardGold: number;
  rewardWood: number;
  rewardXp: number;
  rewardFaith?: number;
}

export type MusicTrackId =
  | 'huntress_witch'
  | 'white_wolf_march'
  | 'witchers_march'
  | 'blood_on_snow'
  | 'silver_and_steel';

export type ResourceKind = 'gold' | 'wood' | 'fishing' | 'berries' | 'stone';

export type WorkerRole = 'gold' | 'wood' | 'build' | 'provisions';

export interface WorkerPriorities {
  wood: number;
  gold: number;
  food: number;
  build: number;
}

export interface CurrentObjective {
  id: string;
  title: string;
  progress?: string;
  priority: 1 | 2 | 3 | 4 | 5;
  critical?: boolean;
  targetX?: number;
  targetZ?: number;
  focusEntityId?: string;
  focusBuildingKind?: BuildingKind;
  highlightBuildKind?: BuildingKind;
}

export type ChapterId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16;

export type GameMode = 'campaign' | 'endless' | 'trial' | 'ng_plus' | 'mirror' | 'epic';
export type CampaignTrack = 'druzhina' | 'mirror' | 'epic';
export type MarchActId = 'act1_to_2' | 'act2_to_3' | 'act3_to_4' | 'act4_finale';
export type MarchBranchId =
  | 'relief_sloboda'
  | 'intercept_convoy'
  | 'consecrate_shrine'
  | 'river_pilots'
  | 'forest_scouts'
  | 'smith_guild'
  | 'underground_lanterns'
  | 'bone_breakers'
  | 'ancestor_vow'
  | 'final_vanguard'
  | 'final_purification'
  | 'final_relics';
export type MarchEncounterId = 'enc_ambush' | 'enc_caravan' | 'enc_shrine';
export type MirrorMissionId = 1 | 2 | 3 | 4 | 5 | 6;
export type EpicCampaignId = 'epic_perun' | 'epic_veles' | 'epic_svarog';
export type OathId = 'oath_iron' | 'oath_midnight' | 'oath_unshielded' | 'oath_swift_fray';

export type Act2Bonus = 'walls' | 'scouting';
export type Ch10Path = 'homeland' | 'will' | 'vedunya';

export type FormationKind = 'line' | 'wedge' | 'box' | 'schiltrom' | 'schip';

export type CommandMode = 'normal' | 'attack' | 'move' | 'jump' | 'ability_q' | 'build' | 'rally';

export type AbilityId =
  | 'thunder_clap'
  | 'war_cry'
  | 'sunfire'
  | 'frost_nova'
  | 'summon_wolf'
  | 'ancestral_mend'
  | 'curse_weakness'
  | 'burn_taint'
  | 'living_water_revive'
  | 'shadow_dash'
  | 'shadow_stealth'
  | 'execute_strike'
  | 'rapid_build'
  | 'snare_trap';

export type UpgradeId = 'forged_blades' | 'oak_shields' | 'bodkin_arrows' | 'rod_blessing';

export interface UpgradeDef {
  id: UpgradeId;
  building: BuildingKind;
  maxLevel: number;
  goldBase: number;
  woodBase: number;
  goldStep: number;
  woodStep: number;
  researchTime: number;
}

export type RelicId = 'living_water' | 'perun_amulet' | 'rod_ward' | 'svarog_ring' | 'veles_cloak';

export interface RelicDef {
  id: RelicId;
  consumable: boolean;
  color: string;
  goldCost: number;
}

export interface RelicDropEntity {
  id: string;
  relicId: RelicId;
  x: number;
  z: number;
}

export interface Vec2 {
  x: number;
  z: number;
}

export interface UnitStats {
  kind: UnitKind;
  name: string;
  role: string;
  faction: Faction;
  maxHp: number;
  maxMp: number;
  damage: number;
  armor: number;
  attackRange: number;
  attackCooldown: number;
  windupDuration: number;
  moveSpeed: number;
  radius: number;
  goldCost: number;
  woodCost: number;
  supplyCost: number;
  trainTime: number;
  isRanged: boolean;
  isHero?: boolean;
  isBoss?: boolean;
  xpReward: number;
  goldReward: number;
}

export interface BuildingStats {
  kind: BuildingKind;
  name: string;
  role: string;
  faction: Faction;
  maxHp: number;
  radius: number;
  supplyProvided: number;
  goldCost: number;
  woodCost: number;
  stoneCost?: number;
  buildTime: number;
  attackRange: number;
  attackDamage: number;
  attackCooldown: number;
  trainableUnits: UnitKind[];
}

export interface AbilityState {
  id: AbilityId;
  key: 'Q' | 'W' | 'E';
  name: string;
  description: string;
  manaCost: number;
  cooldown: number;
  remainingCooldown: number;
  autocast?: boolean;
}

export interface ChapterDef {
  id: ChapterId;
  startingGoldBonus: number;
  startingWoodBonus: number;
  startWithVedunya?: boolean;
  startWithVereteynik?: boolean;
  startWithDobrynya?: boolean;
  startWithMalusha?: boolean;
  monoliths: Array<{ x: number; z: number }>;
  waves: Array<{
    delay: number;
    label: string;
    note?: string;
    squad: Array<{ kind: UnitKind; count: number }>;
  }>;
}

export interface SaveSlotSummary {
  chapter: ChapterId;
  difficulty: DifficultyLevel;
  elapsed: number;
  wave: number;
  gold: number;
  wood: number;
  savedAt: number;
}

export interface UnitEntity {
  id: string;
  kind: UnitKind;
  faction: Faction;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  facing: number;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  level: number;
  xp: number;
  xpToNext: number;
  attackTimer: number;
  windupTimer: number;
  windupTargetId: string | null;
  hitFlashTimer: number;
  buffTimer: number;
  slowTimer: number;
  koTimer: number;
  dead: boolean;
  lifeTimer?: number;
  isCreepGuard?: boolean;
  guardX?: number;
  guardZ?: number;
  dropRelicId?: RelicId;
  inventory?: RelicId[];
  jumpTime: number;
  jumpDuration: number;
  jumpStartX: number;
  jumpStartZ: number;
  jumpTargetX: number;
  jumpTargetZ: number;
  jumpCooldown: number;
  landSquashTimer: number;
  order:
    | { type: 'idle' }
    | { type: 'move'; x: number; z: number }
    | { type: 'attackMove'; x: number; z: number }
    | { type: 'attack'; targetId: string }
    | { type: 'gather'; nodeId: string; carrying: ResourceKind | null; amount: number; returning: boolean }
    | { type: 'build'; buildingId: string };
  bossPhase?: 1 | 2 | 3 | 4;
  bossSlamTimer: number;
  bossTelegraphTimer: number;
  bossTelegraphX: number;
  bossTelegraphZ: number;
  stridePhase: number;
  veteranKills?: number;
  morale?: number;
  fleeing?: boolean;
  stealthTimer?: number;
  stealthCooldown?: number;
  dashCooldown?: number;
  curseTimer?: number;
  freezeTimer?: number;
  immobilizedTimer?: number;
  aiRole?: 'escort' | 'refugee' | 'fisherman' | 'convoy' | 'patrol' | 'echo_ally' | 'echo_ghost';
  eliteModifier?: 'shield' | 'dash' | 'heal';
  workerRole?: WorkerRole;
  idleTimer?: number;
}

export interface BuildingEntity {
  id: string;
  kind: BuildingKind;
  faction: Faction;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  radius: number;
  underConstruction?: boolean;
  buildProgress?: number;
  captured?: boolean;
  attackTimer: number;
  hitFlashTimer: number;
  dead: boolean;
  rallyX: number;
  rallyZ: number;
  rallyRole?: WorkerRole;
  autoRecruitTimer?: number;
  queue: Array<{ kind: UnitKind; remaining: number; total: number }>;
  researchQueue?: { id: UpgradeId; remaining: number; total: number } | null;
}

export interface ResourceNode {
  id: string;
  kind: ResourceKind;
  name: string;
  x: number;
  z: number;
  remaining: number;
  maxRemaining: number;
  radius: number;
  regenTimer?: number;
}

export interface ProjectileEntity {
  id: string;
  faction: Faction;
  style: 'arrow' | 'spirit' | 'bogfire' | 'tower' | 'frost' | 'bolt';
  x: number;
  y: number;
  z: number;
  startX: number;
  startZ: number;
  targetId: string;
  targetX: number;
  targetZ: number;
  progress: number;
  speed: number;
  damage: number;
  buildingMult?: number;
  arcHeight: number;
  attackerId?: string;
}

export interface GameEvent {
  type:
    | 'hit'
    | 'heavy_hit'
    | 'kill'
    | 'thunder_clap'
    | 'war_cry'
    | 'sunfire'
    | 'frost_nova'
    | 'summon_wolf'
    | 'ancestral_mend'
    | 'hero_jump'
    | 'hero_land'
    | 'arrow_shot'
    | 'magic_shot'
    | 'boss_slam'
    | 'boss_telegraph'
    | 'boss_phase'
    | 'deposit'
    | 'build_start'
    | 'build_complete'
    | 'train_complete'
    | 'upgrade_complete'
    | 'relic_pickup'
    | 'relic_use'
    | 'level_up'
    | 'wave_start'
    | 'quest_complete'
    | 'beacon_lit'
    | 'veteran_rank'
    | 'scenario_beat'
    | 'order_ack'
    | 'objective_complete'
    | 'starvation';
  x: number;
  z: number;
  intensity?: number;
  faction?: Faction;
  label?: string;
  dirX?: number;
  dirZ?: number;
  parry?: boolean;
}

export interface ActiveDialogueLine {
  id: string;
  speaker: string;
  text: string;
  remaining: number;
}

export interface MarchBonusAggregate {
  extraWorkers: number;
  waveDelayMult: number;
  startingFaithBonus: number;
  faithRateBonus: number;
  startingGoldBonus: number;
  startingWoodBonus: number;
  heroArmorBonus: number;
}

export interface CampaignRuntimeModifiers {
  stoyankaDamageMult: number;
  stoyankaFaithRateMult: number;
  stoyankaTimberMult: number;
  stoyankaVisionMult: number;
  stoyankaSupplyBonus: number;
  act2Bonus?: Act2Bonus | null;
  vodyanoyKilledInCh6?: boolean;
  ch7SurvivingBosses?: UnitKind[];
  ch10Path?: Ch10Path | null;
  savedRefugeesTotal?: number;
  ngPlusActive?: boolean;
  trialId?: string | null;
  endlessSeed?: number;
  campaignTrack?: CampaignTrack;
  mirrorMissionId?: MirrorMissionId;
  epicCampaignId?: EpicCampaignId;
  activeOaths?: OathId[];
  marchBonuses?: MarchBonusAggregate;
}

export interface WorldState {
  phase: GamePhase;
  outcome: 'victory' | 'defeat' | null;
  defeatReason?: string;
  mode?: GameMode;
  campaignTrack?: CampaignTrack;
  mirrorMissionId?: MirrorMissionId;
  epicCampaignId?: EpicCampaignId;
  epicStage?: 1 | 2 | 3;
  oaths?: OathId[];
  cavernDarkness?: boolean;
  weatherCycleTimer?: number;
  difficulty: DifficultyLevel;
  chapter: ChapterId;
  formation: FormationKind;
  mapHalfSize: number;
  playableHalfSize: number;
  elapsed: number;
  hitstopTimer: number;
  trauma: number;
  gold: number;
  wood: number;
  stone: number;
  faith: number;
  maxFaith: number;
  provisions: number;
  maxProvisions: number;
  upkeepTimer?: number;
  kapishcheFaithTimer?: number;
  autoBuild: boolean;
  workerPriorities: WorkerPriorities;
  skipTutorial?: boolean;
  tutorialStep?: number;
  tutorialDone?: boolean;
  tutorialWoodBaseline?: number;
  tutorialWoodDelta?: number;
  tutorialTrapeznayaPlaced?: boolean;
  tutorialGoldAssigned?: boolean;
  tutorialWorkerTrained?: boolean;
  lastObjectiveId?: string;
  lastPlayerOrderTime?: number;
  wave: number;
  maxWaves: number;
  waveTimer: number;
  bossSpawned: boolean;
  kills: number;
  unitsLost: number;
  commandMode: CommandMode;
  pendingBuildKind: BuildingKind | null;
  selectedUnitIds: string[];
  selectedBuildingId: string | null;
  controlGroups: Record<1 | 2 | 3, string[]>;
  abilities: AbilityState[];
  hero2Abilities: AbilityState[];
  heroAbilitiesByKind?: Partial<Record<UnitKind, AbilityState[]>>;
  upgrades: Record<UpgradeId, number>;
  relicDrops: RelicDropEntity[];
  quests: QuestState[];
  fogGrid: number[];
  units: UnitEntity[];
  buildings: BuildingEntity[];
  resources: ResourceNode[];
  projectiles: ProjectileEntity[];
  events: GameEvent[];
  nextEntitySeq: number;
  announcementWave: number | null;
  announcementTimer: number;
  seenUnitKinds?: UnitKind[];
  slainByKind?: Partial<Record<UnitKind, number>>;
  scenarioBeatsShown?: string[];
  activeDialogues?: ActiveDialogueLine[];
  discoveredEggs?: string[];
  isNight?: boolean;
  blizzardActive?: boolean;
  blizzardTimer?: number;
  hiddenFordRevealed?: boolean;
  iceCrossingsLeft?: number;
  stoneUncrackedTimer?: number;
  bridgesLostTimer?: number;
  bothStonesTimer?: number;
  ch8MoonTimer?: number;
  ch8ColumnProgress?: number;
  ritualActive?: boolean;
  ritualTimer?: number;
  ritualFaithPaid?: number;
  livingWaterReviveUsed?: boolean;
  ch7KilledBosses?: UnitKind[];
  vodyanoyKilledInCh6?: boolean;
  trapsRemaining?: number;
  caravansDelivered?: number;
  caravansLost?: number;
  refugeesSavedInRun?: number;
  bellRung?: boolean;
  arena2Entered?: boolean;
  endlessModifierId?: string;
  campaignModifiers?: CampaignRuntimeModifiers;
}

export interface ChronicleToastPayload {
  id: number;
  type: 'quest' | 'beacon' | 'level' | 'veteran' | 'scenario' | 'egg';
  questId?: QuestId;
  level?: number;
  unitKind?: UnitKind;
  scenarioKey?: string;
  label?: string;
}

export interface HudSnapshot {
  phase: GamePhase;
  outcome: 'victory' | 'defeat' | null;
  defeatReason?: string;
  mode?: GameMode;
  campaignTrack?: CampaignTrack;
  mirrorMissionId?: MirrorMissionId;
  epicCampaignId?: EpicCampaignId;
  epicStage?: 1 | 2 | 3;
  oaths?: OathId[];
  cavernDarkness?: boolean;
  difficulty: DifficultyLevel;
  chapter: ChapterId;
  formation: FormationKind;
  mapHalfSize: number;
  playableHalfSize: number;
  musicZone: MusicZone;
  gold: number;
  wood: number;
  stone: number;
  faith: number;
  maxFaith: number;
  provisions: number;
  maxProvisions: number;
  supplyUsed: number;
  supplyCap: number;
  wave: number;
  maxWaves: number;
  waveTimer: number;
  elapsed: number;
  kills: number;
  unitsLost: number;
  monolithHp: number;
  monolithMaxHp: number;
  strongholdHp: number;
  strongholdMaxHp: number;
  heroHp: number;
  heroMaxHp: number;
  heroLevel: number;
  heroJumpCooldown: number;
  hero2Hp: number;
  hero2MaxHp: number;
  hero2Level: number;
  activeHeroKind: UnitKind;
  availableHeroes: Array<{ kind: UnitKind; hp: number; maxHp: number; level: number }>;
  commandMode: CommandMode;
  pendingBuildKind: BuildingKind | null;
  announcementWave: number | null;
  bossInfo?: { hp: number; maxHp: number; phase: 1 | 2 | 3 | 4; name?: string } | null;
  bossPhaseBanner?: 2 | 3 | 4 | null;
  chronicleToast?: ChronicleToastPayload | null;
  activeDialogues?: ActiveDialogueLine[];
  isNight?: boolean;
  blizzardActive?: boolean;
  ch8MoonTimer?: number;
  ritualActive?: boolean;
  ritualTimer?: number;
  stoneUncrackedTimer?: number;
  bridgesLostTimer?: number;
  bothStonesTimer?: number;
  hiddenFordRevealed?: boolean;
  endlessModifierId?: string;
  camX?: number;
  camZ?: number;
  camDist?: number;
  selectedUnits: Array<{
    id: string;
    kind: UnitKind;
    name: string;
    role: string;
    hp: number;
    maxHp: number;
    mp: number;
    maxMp: number;
    level: number;
    xp: number;
    xpToNext: number;
    damage: number;
    armor: number;
    buffed: boolean;
    veteranKills?: number;
    isVeteran?: boolean;
    fleeing?: boolean;
    workerRole?: WorkerRole;
    inventory?: RelicId[];
  }>;
  selectedBuilding: {
    id: string;
    kind: BuildingKind;
    name: string;
    role: string;
    hp: number;
    maxHp: number;
    underConstruction?: boolean;
    buildProgress?: number;
    rallyRole?: WorkerRole;
    autoRecruitTimer?: number;
    trainableUnits: UnitKind[];
    queue: Array<{ kind: UnitKind; remaining: number; total: number }>;
    researchQueue?: { id: UpgradeId; remaining: number; total: number } | null;
  } | null;
  controlGroups: Record<1 | 2 | 3, number>;
  upgrades: Record<UpgradeId, number>;
  abilities: AbilityState[];
  hero2Abilities: AbilityState[];
  activeHeroAbilities: AbilityState[];
  quests: QuestState[];
  idleWorkers: number;
  idleWorkerIds: string[];
  autoBuild: boolean;
  workerPriorities: WorkerPriorities;
  currentObjective: CurrentObjective | null;
  playerIdlePulse: boolean;
  minimapFog: number[];
  minimapUnits: Array<{ x: number; z: number; faction: Faction; isHero?: boolean; isBoss?: boolean }>;
  minimapBuildings: Array<{ x: number; z: number; faction: Faction; kind: BuildingKind; underConstruction?: boolean; captured?: boolean }>;
  minimapResources: Array<{ x: number; z: number; kind: ResourceKind }>;
  seenUnitKinds: UnitKind[];
  slainByKind: Partial<Record<UnitKind, number>>;
  discoveredEggs: string[];
}
