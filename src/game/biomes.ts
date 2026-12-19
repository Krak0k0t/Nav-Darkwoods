import { ChapterId, RelicId, ResourceKind, UnitKind } from './types';

export type BiomeId = 'taiga' | 'frostfen' | 'blight' | 'fen' | 'cavern';

export interface BridgeSpec {
  x: number;
  z: number;
  rotY: number;
  width: number;
  length: number;
  style: 'timber' | 'frost' | 'basalt';
}

export interface BiomePalette {
  id: BiomeId;
  fogColor: number;
  fogDensity: number;
  skyZenith: number;
  skyMid: number;
  skyHorizon: number;
  skySunGlow: number;
  auroraStrength: number;
  emberSkyStrength: number;
  keyColor: number;
  keyIntensity: number;
  rimColor: number;
  rimIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  monolithLightColor: number;
  waterColor: number;
  waterRippleTint: number;
  waterFoamTint: number;
  waterRoughness: number;
  waterMetalness: number;
  waterOpacity: number;
  terrainPrimaryTint: number;
  terrainSecondaryRgb: [number, number, number];
  terrainRoadRgb: [number, number, number];
  terrainBankRgb: [number, number, number];
  snowCapStrength: number;
  emberCreviceStrength: number;
  treeLowerRgb: [number, number, number];
  treeMidRgb: [number, number, number];
  treeUpperRgb: [number, number, number];
  fernRgb: [number, number, number];
  rockTint: number;
  mountainColor: number;
  mistColor: number;
  mistMonolithColor: number;
  sunShaftColor: number;
  weatherKind: 'fireflies' | 'snow' | 'ash';
  minimapBg: string;
  minimapRiver: string;
  minimapRoad: string;
}

export interface ChapterMapLayout {
  chapter: ChapterId;
  biome: BiomeId;
  palette: BiomePalette;
  riverMode: 0 | 1 | 2 | 3;
  waterY: number;
  waterRotationY: number;
  waterWidth: number;
  riverMinimapLine: [number, number, number, number];
  roadMinimapLine: [number, number, number, number];
  bridges: BridgeSpec[];
  detinets: { x: number; z: number };
  kazarma: { x: number; z: number };
  kapishche: { x: number; z: number };
  vezha: { x: number; z: number };
  merchant: { x: number; z: number };
  fountain: { x: number; z: number };
  monoliths: Array<{ x: number; z: number }>;
  kurgans: Array<{ x: number; z: number }>;
  mayaks: Array<{ x: number; z: number }>;
  rallyDefault: { x: number; z: number };
  cameraHome: { x: number; z: number };
  resources: {
    goldHome: { x: number; z: number; name: string; remaining: number };
    goldMid: { x: number; z: number; name: string; remaining: number };
    woodHome: { x: number; z: number; name: string; remaining: number };
  };
  extraResources: Array<{ kind: ResourceKind; name: string; x: number; z: number; remaining: number }>;
  playerUnits: {
    voivode: { x: number; z: number };
    vedunya?: { x: number; z: number };
    ratniks: Array<{ x: number; z: number }>;
    luchniks: Array<{ x: number; z: number }>;
    goldWorker: { x: number; z: number };
    woodWorker: { x: number; z: number };
  };
  navOutpost: Array<{ kind: UnitKind; x: number; z: number }>;
  initialBoss?: { x: number; z: number };
  creepCamps: Array<{ kind: UnitKind; x: number; z: number; relic?: RelicId }>;
  palisadeSpots: Array<{ x: number; z: number; ry: number }>;
  totemSpots: Array<{ x: number; z: number; ry: number }>;
  archSpot: { x: number; z: number; ry: number };
  campfireSpots: Array<{ x: number; z: number; phase: number }>;
  groveCenters: Array<{ x: number; z: number }>;
  mistLocations: Array<{ x: number; z: number; op: number; sp: number; isMonolith?: boolean }>;
  ravenCenters: Array<{ cx: number; cz: number; radius: number; baseY: number; speed: number; phase: number }>;
  specialBuildings?: Array<{ kind: 'wall' | 'gate' | 'bell_tower' | 'supply_depot' | 'sacred_stone' | 'taint_patch' | 'strelnitsa' | 'banner_mokosh'; x: number; z: number; faction?: 'player' | 'nav' | 'neutral' }>;
  refugeeSpots?: Array<{ x: number; z: number }>;
  fishermanSpots?: Array<{ x: number; z: number }>;
  hiddenFord?: { x: number; z: number };
}

const BIOME_PALETTES: Record<BiomeId, BiomePalette> = {
  taiga: {
    id: 'taiga',
    fogColor: 0x0e161f,
    fogDensity: 0.0128,
    skyZenith: 0x060b13,
    skyMid: 0x101825,
    skyHorizon: 0x18202a,
    skySunGlow: 0x733814,
    auroraStrength: 0.0,
    emberSkyStrength: 0.0,
    keyColor: 0xffc37d,
    keyIntensity: 2.85,
    rimColor: 0x618ec9,
    rimIntensity: 1.05,
    hemiSky: 0x52739c,
    hemiGround: 0x14110d,
    hemiIntensity: 0.44,
    monolithLightColor: 0x24d66c,
    waterColor: 0x06191f,
    waterRippleTint: 0x091317,
    waterFoamTint: 0x243638,
    waterRoughness: 0.16,
    waterMetalness: 0.22,
    waterOpacity: 0.94,
    terrainPrimaryTint: 0xffffff,
    terrainSecondaryRgb: [0.09, 0.14, 0.09],
    terrainRoadRgb: [0.24, 0.18, 0.12],
    terrainBankRgb: [0.05, 0.07, 0.07],
    snowCapStrength: 0.0,
    emberCreviceStrength: 0.0,
    treeLowerRgb: [0.032, 0.08, 0.052],
    treeMidRgb: [0.04, 0.095, 0.062],
    treeUpperRgb: [0.048, 0.112, 0.072],
    fernRgb: [0.045, 0.11, 0.048],
    rockTint: 0xffffff,
    mountainColor: 0x161d26,
    mistColor: 0x7d9eb2,
    mistMonolithColor: 0x3dc474,
    sunShaftColor: 0xffc67a,
    weatherKind: 'fireflies',
    minimapBg: '#0f1417',
    minimapRiver: '#1b3540',
    minimapRoad: 'rgba(130, 108, 78, 0.35)',
  },
  frostfen: {
    id: 'frostfen',
    fogColor: 0x18293b,
    fogDensity: 0.0112,
    skyZenith: 0x0a1629,
    skyMid: 0x17314d,
    skyHorizon: 0x2c4e6c,
    skySunGlow: 0x6292b8,
    auroraStrength: 0.95,
    emberSkyStrength: 0.0,
    keyColor: 0xe3f1ff,
    keyIntensity: 2.7,
    rimColor: 0x7be8dc,
    rimIntensity: 1.25,
    hemiSky: 0x86b5db,
    hemiGround: 0x1a2533,
    hemiIntensity: 0.58,
    monolithLightColor: 0x39e8c8,
    waterColor: 0x153b52,
    waterRippleTint: 0x2e6c8f,
    waterFoamTint: 0xb2dcf2,
    waterRoughness: 0.08,
    waterMetalness: 0.36,
    waterOpacity: 0.92,
    terrainPrimaryTint: 0xe4eef7,
    terrainSecondaryRgb: [0.54, 0.64, 0.74],
    terrainRoadRgb: [0.25, 0.27, 0.3],
    terrainBankRgb: [0.22, 0.35, 0.46],
    snowCapStrength: 0.85,
    emberCreviceStrength: 0.0,
    treeLowerRgb: [0.05, 0.105, 0.11],
    treeMidRgb: [0.09, 0.16, 0.175],
    treeUpperRgb: [0.28, 0.38, 0.44],
    fernRgb: [0.11, 0.19, 0.2],
    rockTint: 0xcfe0f0,
    mountainColor: 0x354d66,
    mistColor: 0xaad2eb,
    mistMonolithColor: 0x45e8c2,
    sunShaftColor: 0xa3deff,
    weatherKind: 'snow',
    minimapBg: '#121b24',
    minimapRiver: '#2e6480',
    minimapRoad: 'rgba(166, 186, 204, 0.38)',
  },
  blight: {
    id: 'blight',
    fogColor: 0x241316,
    fogDensity: 0.0124,
    skyZenith: 0x170810,
    skyMid: 0x2e121b,
    skyHorizon: 0x4d1e1d,
    skySunGlow: 0xb83b1c,
    auroraStrength: 0.0,
    emberSkyStrength: 0.95,
    keyColor: 0xff9f68,
    keyIntensity: 2.75,
    rimColor: 0x9b5de5,
    rimIntensity: 1.12,
    hemiSky: 0x7d4c5c,
    hemiGround: 0x1a0e0d,
    hemiIntensity: 0.45,
    monolithLightColor: 0x56f57e,
    waterColor: 0x132616,
    waterRippleTint: 0x2e6126,
    waterFoamTint: 0x59853b,
    waterRoughness: 0.2,
    waterMetalness: 0.18,
    waterOpacity: 0.96,
    terrainPrimaryTint: 0xc2b2aa,
    terrainSecondaryRgb: [0.11, 0.08, 0.08],
    terrainRoadRgb: [0.22, 0.14, 0.11],
    terrainBankRgb: [0.07, 0.11, 0.06],
    snowCapStrength: 0.0,
    emberCreviceStrength: 0.9,
    treeLowerRgb: [0.045, 0.038, 0.036],
    treeMidRgb: [0.058, 0.046, 0.042],
    treeUpperRgb: [0.076, 0.056, 0.048],
    fernRgb: [0.085, 0.062, 0.042],
    rockTint: 0x9c8e8a,
    mountainColor: 0x24171a,
    mistColor: 0x9c655c,
    mistMonolithColor: 0x4ee875,
    sunShaftColor: 0xff7b42,
    weatherKind: 'ash',
    minimapBg: '#171012',
    minimapRiver: '#284a28',
    minimapRoad: 'rgba(176, 98, 66, 0.38)',
  },
  fen: {
    id: 'fen',
    fogColor: 0x11241c,
    fogDensity: 0.0118,
    skyZenith: 0x05110d,
    skyMid: 0x0d261d,
    skyHorizon: 0x1c4534,
    skySunGlow: 0x62b886,
    auroraStrength: 0.42,
    emberSkyStrength: 0.0,
    keyColor: 0xd4f7d0,
    keyIntensity: 2.7,
    rimColor: 0x52f29b,
    rimIntensity: 1.25,
    hemiSky: 0x6ba88b,
    hemiGround: 0x111a14,
    hemiIntensity: 0.5,
    monolithLightColor: 0x4ef58b,
    waterColor: 0x051610,
    waterRippleTint: 0x0b261c,
    waterFoamTint: 0x163327,
    waterRoughness: 0.36,
    waterMetalness: 0.08,
    waterOpacity: 0.84,
    terrainPrimaryTint: 0xc8dbd0,
    terrainSecondaryRgb: [0.09, 0.19, 0.12],
    terrainRoadRgb: [0.22, 0.2, 0.14],
    terrainBankRgb: [0.04, 0.08, 0.06],
    snowCapStrength: 0.0,
    emberCreviceStrength: 0.0,
    treeLowerRgb: [0.028, 0.095, 0.058],
    treeMidRgb: [0.042, 0.13, 0.075],
    treeUpperRgb: [0.065, 0.17, 0.098],
    fernRgb: [0.06, 0.18, 0.075],
    rockTint: 0x9fc2ad,
    mountainColor: 0x1c3026,
    mistColor: 0x7bc29b,
    mistMonolithColor: 0x42f58d,
    sunShaftColor: 0x9af7b6,
    weatherKind: 'fireflies',
    minimapBg: '#0e1813',
    minimapRiver: '#1e543b',
    minimapRoad: 'rgba(164, 152, 98, 0.36)',
  },
  cavern: {
    id: 'cavern',
    fogColor: 0x0b0a16,
    fogDensity: 0.0155,
    skyZenith: 0x05040c,
    skyMid: 0x0d0b1e,
    skyHorizon: 0x1a1530,
    skySunGlow: 0x5d3ca6,
    auroraStrength: 0.3,
    emberSkyStrength: 0.15,
    keyColor: 0xb7a8ff,
    keyIntensity: 2.15,
    rimColor: 0x3ef0c6,
    rimIntensity: 1.35,
    hemiSky: 0x4b427a,
    hemiGround: 0x0c0b12,
    hemiIntensity: 0.38,
    monolithLightColor: 0xb55cff,
    waterColor: 0x061524,
    waterRippleTint: 0x14334f,
    waterFoamTint: 0x4ea3c7,
    waterRoughness: 0.12,
    waterMetalness: 0.3,
    waterOpacity: 0.92,
    terrainPrimaryTint: 0x9b95b5,
    terrainSecondaryRgb: [0.08, 0.07, 0.14],
    terrainRoadRgb: [0.16, 0.14, 0.22],
    terrainBankRgb: [0.04, 0.07, 0.11],
    snowCapStrength: 0.0,
    emberCreviceStrength: 0.4,
    treeLowerRgb: [0.04, 0.04, 0.08],
    treeMidRgb: [0.07, 0.06, 0.13],
    treeUpperRgb: [0.12, 0.1, 0.22],
    fernRgb: [0.06, 0.16, 0.17],
    rockTint: 0x8d84ad,
    mountainColor: 0x141122,
    mistColor: 0x5c518a,
    mistMonolithColor: 0xa14ef2,
    sunShaftColor: 0x8c7cff,
    weatherKind: 'ash',
    minimapBg: '#0c0b16',
    minimapRiver: '#1a3852',
    minimapRoad: 'rgba(136, 122, 184, 0.36)',
  },
};

const CHAPTER_LAYOUTS: Record<ChapterId, ChapterMapLayout> = {
  1: {
    chapter: 1,
    biome: 'taiga',
    palette: BIOME_PALETTES.taiga,
    riverMode: 0,
    waterY: -0.32,
    waterRotationY: -Math.PI / 4,
    waterWidth: 7.6,
    riverMinimapLine: [-56, -56, 56, 56],
    roadMinimapLine: [-18, 17, 35, -33],
    bridges: [{ x: 0, z: 0, rotY: -Math.PI / 4, width: 5.6, length: 8.6, style: 'timber' }],
    detinets: { x: -18, z: 17 },
    kazarma: { x: -11, z: 20 },
    kapishche: { x: -21, z: 9 },
    vezha: { x: -9.5, z: 11.5 },
    merchant: { x: -16.5, z: -5.5 },
    fountain: { x: 12.5, z: 1.5 },
    monoliths: [{ x: 35, z: -33 }],
    kurgans: [
      { x: -18, z: -32 },
      { x: 34, z: 12 },
    ],
    mayaks: [
      { x: -32, z: -6 },
      { x: 14, z: 29 },
    ],
    rallyDefault: { x: -12, z: 12 },
    cameraHome: { x: -12, z: 14 },
    resources: {
      goldHome: { x: -24.5, z: 18.5, name: 'Ваттоносная россыпь', remaining: 680 },
      goldMid: { x: -5.5, z: -7.5, name: 'Курганное Ватто', remaining: 750 },
      woodHome: { x: -16.5, z: 25.5, name: 'Сосна у Детинца', remaining: 95 },
    },
    extraResources: [
      { kind: 'wood', name: 'Ель на опушке', x: -19.8, z: 26.8, remaining: 90 },
      { kind: 'wood', name: 'Строевая сосна', x: -13.2, z: 26.6, remaining: 85 },
      { kind: 'fishing', name: 'Рыбное место', x: -3.2, z: 3.4, remaining: 9999 },
      { kind: 'berries', name: 'Ягодник и боровики', x: -25.2, z: 11.5, remaining: 120 },
      { kind: 'stone', name: 'Каменный карьер', x: -26.8, z: 23.2, remaining: 600 },
      { kind: 'gold', name: 'Дальний прииск Ватто', x: -36, z: -12, remaining: 620 },
      { kind: 'gold', name: 'Россыпь у Нави', x: 22, z: -14, remaining: 780 },
      { kind: 'gold', name: 'Янтарный кряж Ватто', x: 30, z: 18, remaining: 720 },
      { kind: 'wood', name: 'Глухая дубрава', x: 20, z: 33, remaining: 95 },
      { kind: 'stone', name: 'Дальний утёс', x: 39, z: 26, remaining: 520 },
    ],
    specialBuildings: [
      { kind: 'sacred_stone', x: -42, z: -36, faction: 'neutral' },
      { kind: 'sacred_stone', x: 42, z: 34, faction: 'neutral' },
    ],
    playerUnits: {
      voivode: { x: -11.5, z: 13.5 },
      ratniks: [
        { x: -9.2, z: 14.8 },
        { x: -13.2, z: 11.8 },
      ],
      luchniks: [{ x: -13.5, z: 15.6 }],
      goldWorker: { x: -21.2, z: 17.5 },
      woodWorker: { x: -17.2, z: 21.8 },
    },
    navOutpost: [
      { kind: 'upyr', x: 24, z: -22 },
      { kind: 'upyr', x: 27, z: -25 },
      { kind: 'likho', x: 29, z: -27 },
      { kind: 'striga', x: 32, z: -29 },
      { kind: 'morovik', x: 33.5, z: -35.5 },
    ],
    creepCamps: [
      { kind: 'upyr', x: 4.8, z: 3.2, relic: 'living_water' },
      { kind: 'upyr', x: -5.0, z: -9.5 },
      { kind: 'upyr', x: -7.8, z: -10.8 },
      { kind: 'likho', x: -6.4, z: -12.0, relic: 'perun_amulet' },
      { kind: 'vodyanoy', x: -15.5, z: -29.0 },
      { kind: 'striga', x: -20.5, z: -30.5, relic: 'rod_ward' },
      { kind: 'vodyanoy', x: 30.5, z: 10.5 },
      { kind: 'volkodlak', x: 32.5, z: 15.5, relic: 'svarog_ring' },
      { kind: 'striga', x: -28.5, z: -4.5 },
      { kind: 'upyr', x: 10.2, z: 13.5 },
      { kind: 'morovik', x: 11.4, z: 15.8 },
      { kind: 'likho', x: 5.6, z: -21.2, relic: 'veles_cloak' },
    ],
    palisadeSpots: [
      { x: -8.2, z: 16.8, ry: -Math.PI / 4 },
      { x: -16.8, z: 8.2, ry: -Math.PI / 4 },
      { x: -22.8, z: 19.8, ry: Math.PI / 4 },
    ],
    totemSpots: [
      { x: -13.2, z: 15.8, ry: -Math.PI * 0.22 },
      { x: -20.5, z: 13.8, ry: Math.PI * 0.35 },
      { x: -7.5, z: 8.5, ry: -Math.PI * 0.25 },
    ],
    archSpot: { x: -4.3, z: 4.3, ry: -Math.PI / 4 },
    campfireSpots: [
      { x: -15.4, z: 16.4, phase: 0.4 },
      { x: -12.6, z: 18.2, phase: 2.1 },
    ],
    groveCenters: [
      { x: -24, z: -16 },
      { x: 22, z: 20 },
      { x: -4, z: -36 },
      { x: 6, z: 36 },
      { x: -38, z: 8 },
    ],
    mistLocations: [
      { x: -18, z: -30, op: 0.24, sp: 0.35 },
      { x: 32, z: 12, op: 0.24, sp: -0.3 },
      { x: 34, z: -32, op: 0.28, sp: 0.25, isMonolith: true },
      { x: -2, z: 2, op: 0.16, sp: 0.2 },
    ],
    ravenCenters: [
      { cx: -6, cz: 4, radius: 14, baseY: 11.5, speed: 0.42, phase: 0 },
      { cx: 24, cz: -24, radius: 13, baseY: 12.8, speed: -0.48, phase: 1.7 },
      { cx: 34, cz: -32, radius: 10, baseY: 13.6, speed: 0.54, phase: 3.1 },
      { cx: -20, cz: 16, radius: 12, baseY: 12.2, speed: -0.36, phase: 4.5 },
    ],
  },
  2: {
    chapter: 2,
    biome: 'frostfen',
    palette: BIOME_PALETTES.frostfen,
    riverMode: 1,
    waterY: -0.3,
    waterRotationY: Math.atan(0.25),
    waterWidth: 7.4,
    riverMinimapLine: [-62, 15.5, 62, -15.5],
    roadMinimapLine: [-14, 19, 36, -34],
    bridges: [
      { x: -10, z: 2.5, rotY: Math.atan(0.25), width: 5.4, length: 8.4, style: 'frost' },
      { x: 10, z: -2.5, rotY: Math.atan(0.25), width: 5.4, length: 8.4, style: 'frost' },
    ],
    detinets: { x: -14, z: 19 },
    kazarma: { x: -7, z: 21 },
    kapishche: { x: -19, z: 13 },
    vezha: { x: -7.5, z: 13.5 },
    merchant: { x: 11.5, z: 14.5 },
    fountain: { x: -1.5, z: -9.5 },
    monoliths: [
      { x: -28, z: -34 },
      { x: 34, z: -30 },
    ],
    kurgans: [
      { x: -34, z: -12 },
      { x: 36, z: 6 },
    ],
    mayaks: [
      { x: -32, z: 16 },
      { x: 28, z: 26 },
      { x: -20, z: -20 },
    ],
    specialBuildings: [
      { kind: 'sacred_stone', x: -46, z: -38, faction: 'neutral' },
      { kind: 'sacred_stone', x: 46, z: 34, faction: 'neutral' },
    ],
    hiddenFord: { x: 24, z: -6 },
    fishermanSpots: [
      { x: -24, z: 6 },
      { x: -3, z: 0.7 },
      { x: 18, z: -4.5 },
      { x: 30, z: -7.5 },
    ],
    rallyDefault: { x: -10, z: 12 },
    cameraHome: { x: -11, z: 16 },
    resources: {
      goldHome: { x: -21.5, z: 20, name: 'Мерзлая жила', remaining: 3400 },
      goldMid: { x: 15.5, z: 8.5, name: 'Волховское злато', remaining: 4800 },
      woodHome: { x: -12, z: 26, name: 'Заиндевелый бор', remaining: 3800 },
    },
    extraResources: [
      { kind: 'gold', name: 'Ледяной шурф', x: -36, z: 20, remaining: 4200 },
      { kind: 'wood', name: 'Инеистая роща', x: 24, z: 32, remaining: 4400 },
      { kind: 'gold', name: 'Северная жила', x: 34, z: 14, remaining: 4000 },
      { kind: 'gold', name: 'Заволховский прииск', x: 46, z: -38, remaining: 4400 },
      { kind: 'stone', name: 'Гранитный кряж', x: -46, z: 36, remaining: 1200 },
    ],
    playerUnits: {
      voivode: { x: -11.5, z: 13.5 },
      ratniks: [
        { x: -9.0, z: 15.0 },
        { x: -13.0, z: 11.8 },
        { x: -10.4, z: 16.4 },
      ],
      luchniks: [
        { x: -14.2, z: 15.2 },
        { x: -15.4, z: 12.8 },
      ],
      goldWorker: { x: -18.0, z: 19.6 },
      woodWorker: { x: -13.2, z: 22.8 },
    },
    navOutpost: [
      { kind: 'upyr', x: -23, z: -27 },
      { kind: 'likho', x: -25, z: -29 },
      { kind: 'morovik', x: -29, z: -30 },
      { kind: 'striga', x: 27, z: -24 },
      { kind: 'likho', x: 30, z: -26 },
      { kind: 'morovik', x: 32, z: -27 },
      { kind: 'volkodlak', x: 29, z: -33 },
    ],
    creepCamps: [
      { kind: 'upyr', x: -9.5, z: -4.2, relic: 'living_water' },
      { kind: 'vodyanoy', x: 15.0, z: 11.8 },
      { kind: 'likho', x: 18.0, z: 10.2, relic: 'perun_amulet' },
      { kind: 'striga', x: -30.5, z: -10.5 },
      { kind: 'volkodlak', x: -32.0, z: -14.5, relic: 'rod_ward' },
      { kind: 'vodyanoy', x: 32.0, z: 5.5, relic: 'veles_cloak' },
      { kind: 'morovik', x: 25.0, z: 24.0, relic: 'svarog_ring' },
      { kind: 'likho', x: 42.0, z: -34.0 },
      { kind: 'likho', x: -42.0, z: -34.0 },
    ],
    palisadeSpots: [
      { x: -12.5, z: 8.5, ry: Math.atan(0.25) },
      { x: -7.2, z: 8.5, ry: Math.atan(0.25) },
      { x: -19.5, z: 22.0, ry: -Math.PI / 4 },
      { x: 41.5, z: 29.0, ry: -0.65 },
    ],
    totemSpots: [
      { x: -10.5, z: 16.2, ry: 0.15 },
      { x: -18.5, z: 17.5, ry: 0.6 },
      { x: -10.0, z: 7.4, ry: 0.1 },
      { x: -42.5, z: -34.5, ry: 0.55 },
      { x: 42.5, z: 31.0, ry: -0.45 },
    ],
    archSpot: { x: -10.0, z: 7.8, ry: Math.atan(0.25) },
    campfireSpots: [
      { x: -12.2, z: 17.8, phase: 0.2 },
      { x: -16.2, z: 15.2, phase: 1.9 },
      { x: 42.0, z: 32.0, phase: 1.1 },
    ],
    groveCenters: [
      { x: -30, z: 4 },
      { x: 30, z: 12 },
      { x: 4, z: -34 },
      { x: 6, z: 36 },
    ],
    mistLocations: [
      { x: -32, z: -12, op: 0.22, sp: 0.3 },
      { x: 34, z: 6, op: 0.22, sp: -0.25 },
      { x: -28, z: -34, op: 0.28, sp: 0.25, isMonolith: true },
      { x: 34, z: -30, op: 0.28, sp: -0.25, isMonolith: true },
      { x: -44, z: -36, op: 0.2, sp: 0.22 },
      { x: 44, z: 34, op: 0.19, sp: -0.2 },
    ],
    ravenCenters: [
      { cx: -10, cz: 2.5, radius: 12, baseY: 12.2, speed: 0.4, phase: 0.3 },
      { cx: 30, cz: -28, radius: 13, baseY: 13.0, speed: -0.45, phase: 1.8 },
      { cx: -26, cz: -32, radius: 11, baseY: 13.5, speed: 0.5, phase: 3.4 },
    ],
  },
  3: {
    chapter: 3,
    biome: 'blight',
    palette: BIOME_PALETTES.blight,
    riverMode: 2,
    waterY: -0.34,
    waterRotationY: Math.atan2(1, 0.35),
    waterWidth: 7.8,
    riverMinimapLine: [-21, 60, 21, -60],
    roadMinimapLine: [-20, 12, 38, -34],
    bridges: [{ x: 0, z: 0, rotY: Math.atan2(1, 0.35), width: 6.0, length: 9.2, style: 'basalt' }],
    detinets: { x: -20, z: 12 },
    kazarma: { x: -14, z: 17 },
    kapishche: { x: -23, z: 5 },
    vezha: { x: -12.5, z: 8.5 },
    merchant: { x: -12, z: -14.5 },
    fountain: { x: 9.5, z: 13.5 },
    monoliths: [
      { x: 36, z: -26 },
      { x: 26, z: -36 },
    ],
    kurgans: [
      { x: -26, z: -28 },
      { x: 32, z: 20 },
    ],
    mayaks: [
      { x: -34, z: -10 },
      { x: 16, z: 32 },
    ],
    specialBuildings: [
      { kind: 'supply_depot', x: -36, z: -12, faction: 'player' },
      { kind: 'supply_depot', x: 16, z: 28, faction: 'player' },
      { kind: 'supply_depot', x: 32, z: 16, faction: 'player' },
      { kind: 'sacred_stone', x: -44, z: 36, faction: 'neutral' },
      { kind: 'sacred_stone', x: 44, z: 34, faction: 'neutral' },
    ],
    refugeeSpots: [
      { x: -32, z: -8 }, { x: -35, z: -15 }, { x: -28, z: -16 },
      { x: 14, z: 24 }, { x: 18, z: 30 }, { x: 22, z: 26 },
      { x: 29, z: 15 }, { x: 34, z: 19 }, { x: 26, z: 10 },
      { x: -8, z: -22 }, { x: -14, z: -26 }, { x: 6, z: 22 },
    ],
    rallyDefault: { x: -12, z: 7 },
    cameraHome: { x: -15, z: 10 },
    resources: {
      goldHome: { x: -26, z: 14.5, name: 'Жар-жила', remaining: 3600 },
      goldMid: { x: -4.5, z: -17.5, name: 'Пепельное злато', remaining: 5000 },
      woodHome: { x: -18, z: 22.5, name: 'Обугленный лес', remaining: 3800 },
    },
    extraResources: [
      { kind: 'gold', name: 'Шлаковый рудник', x: -37, z: -15, remaining: 4400 },
      { kind: 'wood', name: 'Сумеречная гарь', x: 20, z: 36, remaining: 4400 },
      { kind: 'gold', name: 'Кузнечный кряж', x: 28, z: 25, remaining: 4200 },
      { kind: 'berries', name: 'Морошка у заимки', x: -44, z: 28, remaining: 140 },
    ],
    playerUnits: {
      voivode: { x: -15.5, z: 9.5 },
      vedunya: { x: -18.2, z: 7.0 },
      ratniks: [
        { x: -13.0, z: 10.8 },
        { x: -16.8, z: 6.4 },
        { x: -14.5, z: 12.6 },
      ],
      luchniks: [
        { x: -17.5, z: 10.6 },
        { x: -19.0, z: 9.0 },
      ],
      goldWorker: { x: -23.0, z: 13.6 },
      woodWorker: { x: -18.8, z: 18.6 },
    },
    navOutpost: [
      { kind: 'upyr', x: 22, z: -18 },
      { kind: 'striga', x: 25, z: -21 },
      { kind: 'likho', x: 28, z: -23 },
      { kind: 'morovik', x: 31, z: -25 },
      { kind: 'volkodlak', x: 34, z: -29 },
      { kind: 'likho', x: 24, z: -33 },
      { kind: 'striga', x: 29, z: -31 },
      { kind: 'morovik', x: 33, z: -31 },
    ],
    creepCamps: [
      { kind: 'upyr', x: 5.2, z: -1.8, relic: 'living_water' },
      { kind: 'vodyanoy', x: -3.2, z: -19.5 },
      { kind: 'likho', x: -6.5, z: -20.5, relic: 'perun_amulet' },
      { kind: 'striga', x: -24.0, z: -24.0 },
      { kind: 'volkodlak', x: -28.0, z: -26.0, relic: 'rod_ward' },
      { kind: 'vodyanoy', x: 28.0, z: 18.0, relic: 'veles_cloak' },
      { kind: 'morovik', x: 14.0, z: 29.0, relic: 'svarog_ring' },
    ],
    palisadeSpots: [
      { x: -10.5, z: 12.2, ry: -Math.PI / 5 },
      { x: -15.2, z: 3.5, ry: -Math.PI / 4 },
      { x: -24.5, z: 16.5, ry: Math.PI / 4 },
    ],
    totemSpots: [
      { x: -17.0, z: 11.5, ry: -0.4 },
      { x: -22.0, z: 9.2, ry: 0.7 },
      { x: -9.5, z: 5.5, ry: -0.35 },
    ],
    archSpot: { x: -5.8, z: 2.2, ry: Math.atan2(1, 0.35) },
    campfireSpots: [
      { x: -17.4, z: 12.0, phase: 0.5 },
      { x: -15.5, z: 14.5, phase: 2.4 },
    ],
    groveCenters: [
      { x: -32, z: -14 },
      { x: 28, z: 12 },
      { x: 8, z: -36 },
      { x: -4, z: 34 },
    ],
    mistLocations: [
      { x: -24, z: -26, op: 0.24, sp: 0.35 },
      { x: 30, z: 18, op: 0.24, sp: -0.3 },
      { x: 36, z: -26, op: 0.3, sp: 0.25, isMonolith: true },
      { x: 26, z: -36, op: 0.3, sp: -0.25, isMonolith: true },
    ],
    ravenCenters: [
      { cx: 0, cz: 0, radius: 13, baseY: 11.8, speed: 0.45, phase: 0.1 },
      { cx: 30, cz: -30, radius: 12, baseY: 13.6, speed: -0.52, phase: 2.0 },
      { cx: -16, cz: 10, radius: 12, baseY: 12.0, speed: 0.38, phase: 3.8 },
    ],
  },
  4: {
    chapter: 4,
    biome: 'fen',
    palette: BIOME_PALETTES.fen,
    riverMode: 3,
    waterY: -0.32,
    waterRotationY: -Math.atan2(0.55, 1),
    waterWidth: 7.4,
    riverMinimapLine: [-62, -34, 62, 34],
    roadMinimapLine: [-18, -21, 38, 38],
    bridges: [
      { x: -8, z: -4.4, rotY: -Math.atan2(0.55, 1), width: 5.2, length: 8.6, style: 'timber' },
      { x: 8, z: 4.4, rotY: -Math.atan2(0.55, 1), width: 5.2, length: 8.6, style: 'timber' },
    ],
    detinets: { x: -18, z: -21 },
    kazarma: { x: -11, z: -22 },
    kapishche: { x: -24, z: -22 },
    vezha: { x: -11.5, z: -15.0 },
    merchant: { x: -2, z: -14 },
    fountain: { x: -13, z: 14 },
    monoliths: [
      { x: 34, z: 34 },
      { x: 22, z: 37 },
    ],
    kurgans: [
      { x: 26, z: -26 },
      { x: -30, z: 24 },
    ],
    mayaks: [
      { x: 18, z: -18 },
      { x: -24, z: 14 },
    ],
    specialBuildings: [
      { kind: 'taint_patch', x: 24, z: 22, faction: 'nav' },
      { kind: 'taint_patch', x: 16, z: 15, faction: 'nav' },
      { kind: 'taint_patch', x: 10, z: 8, faction: 'nav' },
      { kind: 'taint_patch', x: 22, z: -18, faction: 'nav' },
      { kind: 'taint_patch', x: -22, z: 18, faction: 'nav' },
      { kind: 'taint_patch', x: 2, z: 4, faction: 'nav' },
      { kind: 'taint_patch', x: -6, z: -8, faction: 'nav' },
      { kind: 'taint_patch', x: 14, z: 28, faction: 'nav' },
      { kind: 'sacred_stone', x: -46, z: 38, faction: 'neutral' },
      { kind: 'sacred_stone', x: 46, z: -38, faction: 'neutral' },
    ],
    rallyDefault: { x: -12, z: -16 },
    cameraHome: { x: -13, z: -18 },
    resources: {
      goldHome: { x: -24, z: -27, name: 'Болотный самородок', remaining: 3800 },
      goldMid: { x: 2, z: 14, name: 'Корень злата', remaining: 5200 },
      woodHome: { x: -14, z: -28, name: 'Древняя роща', remaining: 4000 },
    },
    extraResources: [
      { kind: 'gold', name: 'Затонувший клад', x: 23, z: -20, remaining: 4600 },
      { kind: 'wood', name: 'Мшистый ольшаник', x: -28, z: 18, remaining: 4400 },
      { kind: 'gold', name: 'Топкая жила', x: 36, z: -6, remaining: 4400 },
      { kind: 'gold', name: 'Заброшенный рудник', x: 46, z: -32, remaining: 4600 },
    ],
    playerUnits: {
      voivode: { x: -13.5, z: -18.5 },
      vedunya: { x: -16.5, z: -16.5 },
      ratniks: [
        { x: -11.8, z: -17.5 },
        { x: -15.0, z: -15.0 },
        { x: -12.8, z: -19.8 },
      ],
      luchniks: [
        { x: -15.8, z: -18.8 },
        { x: -17.2, z: -17.5 },
      ],
      goldWorker: { x: -21.2, z: -24.5 },
      woodWorker: { x: -14.8, z: -25.0 },
    },
    initialBoss: { x: 25, z: 27 },
    navOutpost: [
      { kind: 'upyr', x: 22, z: 23 },
      { kind: 'vodyanoy', x: 26, z: 25 },
      { kind: 'likho', x: 29, z: 30 },
      { kind: 'morovik', x: 31, z: 33 },
      { kind: 'volkodlak', x: 24, z: 34 },
      { kind: 'striga', x: 20, z: 31 },
    ],
    creepCamps: [
      { kind: 'upyr', x: -2, z: -10.5, relic: 'living_water' },
      { kind: 'vodyanoy', x: 0, z: 12 },
      { kind: 'likho', x: 4, z: 13.5, relic: 'perun_amulet' },
      { kind: 'striga', x: -26, z: 21 },
      { kind: 'morovik', x: -28, z: 23, relic: 'rod_ward' },
      { kind: 'vodyanoy', x: 22, z: -23, relic: 'veles_cloak' },
      { kind: 'volkodlak', x: 25, z: -24, relic: 'svarog_ring' },
    ],
    palisadeSpots: [
      { x: -15.6, z: -14.2, ry: -Math.PI / 5 },
      { x: -9.8, z: -12.5, ry: -Math.PI / 5 },
      { x: -22.8, z: -24.5, ry: Math.PI / 4 },
    ],
    totemSpots: [
      { x: -15.0, z: -19.0, ry: -0.4 },
      { x: -21.5, z: -19.5, ry: 0.7 },
      { x: -8.5, z: -9.5, ry: -0.5 },
    ],
    archSpot: { x: -8.2, z: -7.5, ry: -Math.atan2(0.55, 1) },
    campfireSpots: [
      { x: -15.5, z: -18.5, phase: 0.4 },
      { x: -13.2, z: -20.6, phase: 2.1 },
    ],
    groveCenters: [
      { x: -32, z: 4 },
      { x: 32, z: -4 },
      { x: 4, z: -34 },
      { x: -6, z: 36 },
    ],
    mistLocations: [
      { x: 24, z: -24, op: 0.24, sp: 0.3 },
      { x: -28, z: 22, op: 0.24, sp: -0.28 },
      { x: 34, z: 34, op: 0.32, sp: 0.25, isMonolith: true },
      { x: 22, z: 37, op: 0.32, sp: -0.25, isMonolith: true },
    ],
    ravenCenters: [
      { cx: 26, cz: 29, radius: 13, baseY: 13.0, speed: 0.48, phase: 0.3 },
      { cx: -12, cz: -14, radius: 11, baseY: 11.8, speed: -0.4, phase: 2.2 },
    ],
  },
  // Глава 5 · Пепелище Нави (100x100)
  5: {
    chapter: 5,
    biome: 'blight',
    palette: BIOME_PALETTES.blight,
    riverMode: 2,
    waterY: -0.34,
    waterRotationY: Math.atan2(1, 0.35),
    waterWidth: 7.8,
    riverMinimapLine: [-22, 63, 22, -63],
    roadMinimapLine: [-20, 14, 38, -34],
    bridges: [
      { x: 0, z: 0, rotY: Math.atan2(1, 0.35), width: 6.0, length: 9.2, style: 'basalt' },
      { x: 9, z: -25, rotY: Math.atan2(1, 0.35), width: 5.2, length: 8.6, style: 'basalt' },
    ],
    detinets: { x: -21, z: 14 },
    kazarma: { x: -14, z: 19 },
    kapishche: { x: -24, z: 6 },
    vezha: { x: -12, z: 10 },
    merchant: { x: -12, z: -15 },
    fountain: { x: 10, z: 14 },
    monoliths: [{ x: 35, z: -26 }, { x: 26, z: -36 }],
    kurgans: [{ x: -26, z: -28 }, { x: 32, z: 20 }],
    mayaks: [{ x: -34, z: -10 }, { x: 16, z: 32 }],
    rallyDefault: { x: -13, z: 9 },
    cameraHome: { x: -16, z: 12 },
    resources: {
      goldHome: { x: -27, z: 16, name: 'Жар-жила', remaining: 3800 },
      goldMid: { x: -4, z: -18, name: 'Пепельное злато', remaining: 5200 },
      woodHome: { x: -19, z: 24, name: 'Обугленный лес', remaining: 4000 },
    },
    extraResources: [
      { kind: 'gold', name: 'Пепельный прииск', x: -38, z: -14, remaining: 4600 },
      { kind: 'wood', name: 'Горелый бор', x: 22, z: 35, remaining: 4600 },
      { kind: 'gold', name: 'Дальнее пепелище', x: 48, z: 28, remaining: 4800 },
    ],
    playerUnits: {
      voivode: { x: -15.5, z: 10 },
      vedunya: { x: -18.5, z: 7.5 },
      ratniks: [{ x: -13, z: 11 }, { x: -17, z: 7 }, { x: -14, z: 13 }],
      luchniks: [{ x: -17.5, z: 11 }, { x: -19, z: 9 }],
      goldWorker: { x: -23, z: 15 },
      woodWorker: { x: -19, z: 20 },
    },
    navOutpost: [
      { kind: 'navka', x: 23, z: -20 },
      { kind: 'navka', x: 26, z: -22 },
      { kind: 'kostnoy_griden', x: 29, z: -24 },
      { kind: 'chernava', x: 31, z: -27 },
      { kind: 'volkolak', x: 33, z: -30 },
    ],
    creepCamps: [
      { kind: 'upyr', x: 5, z: -2, relic: 'living_water' },
      { kind: 'kostnoy_griden', x: -24, z: -24, relic: 'perun_amulet' },
      { kind: 'volkolak', x: 28, z: 18, relic: 'veles_cloak' },
      { kind: 'chernava', x: 46, z: 24 },
      { kind: 'likho', x: -46, z: -34 },
    ],
    specialBuildings: [
      { kind: 'banner_mokosh', x: -6, z: -24, faction: 'nav' },
      { kind: 'banner_mokosh', x: 28, z: 12, faction: 'nav' },
      { kind: 'banner_mokosh', x: 30, z: -30, faction: 'nav' },
      { kind: 'sacred_stone', x: -46, z: 38, faction: 'neutral' },
      { kind: 'sacred_stone', x: 46, z: 36, faction: 'neutral' },
    ],
    palisadeSpots: [
      { x: -11, z: 13, ry: -Math.PI / 5 },
      { x: -16, z: 4, ry: -Math.PI / 4 },
      { x: -41, z: 33, ry: Math.PI / 4 },
    ],
    totemSpots: [
      { x: -17, z: 12, ry: -0.4 },
      { x: -22, z: 10, ry: 0.7 },
      { x: -42, z: 35, ry: 0.35 },
      { x: 42, z: 33, ry: -0.5 },
    ],
    archSpot: { x: -6, z: 2.2, ry: Math.atan2(1, 0.35) },
    campfireSpots: [
      { x: -17.4, z: 12, phase: 0.5 },
      { x: -42.5, z: 34.5, phase: 1.7 },
    ],
    groveCenters: [{ x: -32, z: -14 }, { x: 28, z: 12 }, { x: 8, z: -36 }],
    mistLocations: [
      { x: 35, z: -26, op: 0.3, sp: 0.25, isMonolith: true },
      { x: 44, z: 32, op: 0.24, sp: -0.22 },
      { x: -44, z: -32, op: 0.24, sp: 0.24 },
    ],
    ravenCenters: [{ cx: 0, cz: 0, radius: 13, baseY: 12, speed: 0.45, phase: 0.1 }],
  },
  // Глава 6 · Городище на Грани (110x110, осада с 3 стенами, тыл — река)
  6: {
    chapter: 6,
    biome: 'taiga',
    palette: BIOME_PALETTES.taiga,
    riverMode: 1,
    waterY: -0.32,
    waterRotationY: Math.atan(0.25),
    waterWidth: 8.2,
    riverMinimapLine: [-66, 16.5, 66, -16.5],
    roadMinimapLine: [-16, 22, 36, -36],
    bridges: [
      { x: -12, z: 3, rotY: Math.atan(0.25), width: 6.2, length: 9.2, style: 'timber' },
      { x: 14, z: -3.5, rotY: Math.atan(0.25), width: 6.2, length: 9.2, style: 'timber' },
    ],
    detinets: { x: -16, z: 24 },
    kazarma: { x: -8, z: 25 },
    kapishche: { x: -23, z: 19 },
    vezha: { x: -9, z: 18 },
    merchant: { x: 12, z: 20 },
    fountain: { x: -2, z: 18 },
    monoliths: [{ x: 34, z: -36 }],
    kurgans: [{ x: -34, z: -18 }, { x: 36, z: -12 }],
    mayaks: [{ x: -34, z: 20 }, { x: 28, z: 28 }],
    rallyDefault: { x: -12, z: 15 },
    cameraHome: { x: -14, z: 20 },
    resources: {
      goldHome: { x: -24, z: 27, name: 'Посадская жила', remaining: 4200 },
      goldMid: { x: 14, z: 14, name: 'Речной прииск', remaining: 5200 },
      woodHome: { x: -14, z: 33, name: 'Сосновая роща', remaining: 4600 },
    },
    extraResources: [
      { kind: 'gold', name: 'Заречный шурф', x: -38, z: -22, remaining: 4800 },
      { kind: 'wood', name: 'Осадный лес', x: 28, z: 34, remaining: 4800 },
      { kind: 'stone', name: 'Посадская каменоломня', x: -48, z: 36, remaining: 1400 },
    ],
    playerUnits: {
      voivode: { x: -12, z: 16 },
      vedunya: { x: -16, z: 15 },
      ratniks: [{ x: -9, z: 16 }, { x: -14, z: 13 }, { x: -11, z: 18 }],
      luchniks: [{ x: -16, z: 17 }, { x: -18, z: 15 }],
      goldWorker: { x: -21, z: 25 },
      woodWorker: { x: -15, z: 29 },
    },
    navOutpost: [
      { kind: 'navka', x: 26, z: -28 },
      { kind: 'kostnoy_griden', x: 29, z: -31 },
      { kind: 'poludennitsa', x: 31, z: -33 },
    ],
    creepCamps: [
      { kind: 'upyr', x: -28, z: -16, relic: 'living_water' },
      { kind: 'volkolak', x: 32, z: -14, relic: 'perun_amulet' },
      { kind: 'likho', x: 46, z: 28 },
    ],
    specialBuildings: [
      { kind: 'wall', x: -15, z: 10, faction: 'player' },
      { kind: 'wall', x: -5, z: 11, faction: 'player' },
      { kind: 'wall', x: 5, z: 10, faction: 'player' },
      { kind: 'strelnitsa', x: -10, z: 13, faction: 'player' },
      { kind: 'sacred_stone', x: -48, z: -42, faction: 'neutral' },
      { kind: 'sacred_stone', x: 48, z: 36, faction: 'neutral' },
    ],
    refugeeSpots: [
      { x: -28, z: 8 }, { x: -25, z: 7 }, { x: 20, z: 14 }, { x: 23, z: 12 }, { x: -2, z: 6 },
      { x: 4, z: 7 }, { x: -19, z: 6 }, { x: 16, z: 10 }, { x: 26, z: 16 }, { x: -30, z: 12 },
    ],
    palisadeSpots: [
      { x: -15, z: 10, ry: 0.1 },
      { x: 5, z: 10, ry: 0.1 },
      { x: 43, z: 32, ry: -0.45 },
    ],
    totemSpots: [
      { x: -18, z: 22, ry: 0.2 },
      { x: -44, z: -38, ry: 0.65 },
      { x: 44, z: 33, ry: -0.35 },
    ],
    archSpot: { x: -12, z: 8, ry: Math.atan(0.25) },
    campfireSpots: [
      { x: -14, z: 22, phase: 0.3 },
      { x: 43.5, z: 34.5, phase: 2.0 },
    ],
    groveCenters: [{ x: -36, z: 14 }, { x: 34, z: 24 }, { x: -10, z: -34 }],
    mistLocations: [
      { x: 34, z: -36, op: 0.28, sp: 0.25, isMonolith: true },
      { x: -46, z: -40, op: 0.21, sp: 0.22 },
      { x: 46, z: 34, op: 0.21, sp: -0.22 },
    ],
    ravenCenters: [{ cx: -10, cz: 4, radius: 13, baseY: 12, speed: 0.4, phase: 0.2 }],
  },
  // Глава 7 · Болотная Хоругвь (120x120, 3 лагеря боссов в разных углах)
  7: {
    chapter: 7,
    biome: 'fen',
    palette: BIOME_PALETTES.fen,
    riverMode: 3,
    waterY: -0.32,
    waterRotationY: -Math.atan2(0.55, 1),
    waterWidth: 7.8,
    riverMinimapLine: [-64, -35, 64, 35],
    roadMinimapLine: [-20, -22, 38, 36],
    bridges: [
      { x: -12, z: -6.6, rotY: -Math.atan2(0.55, 1), width: 5.6, length: 9.0, style: 'timber' },
      { x: 12, z: 6.6, rotY: -Math.atan2(0.55, 1), width: 5.6, length: 9.0, style: 'timber' },
    ],
    detinets: { x: -20, z: -24 },
    kazarma: { x: -13, z: -24 },
    kapishche: { x: -26, z: -24 },
    vezha: { x: -14, z: -17 },
    merchant: { x: -4, z: -16 },
    fountain: { x: -15, z: 16 },
    monoliths: [{ x: 38, z: 38 }, { x: -38, z: 36 }],
    kurgans: [{ x: 34, z: -30 }, { x: -36, z: 28 }],
    mayaks: [{ x: 18, z: -18 }, { x: -24, z: 14 }, { x: 6, z: 34 }],
    rallyDefault: { x: -14, z: -18 },
    cameraHome: { x: -16, z: -20 },
    resources: {
      goldHome: { x: -26, z: -30, name: 'Топкое злато', remaining: 4400 },
      goldMid: { x: 2, z: 14, name: 'Болотный самородок', remaining: 5400 },
      woodHome: { x: -16, z: -31, name: 'Ольшаник', remaining: 4600 },
    },
    extraResources: [
      { kind: 'gold', name: 'Трясинный клад', x: 28, z: -24, remaining: 5000 },
      { kind: 'wood', name: 'Гнилая дубрава', x: -32, z: 20, remaining: 4800 },
    ],
    playerUnits: {
      voivode: { x: -15, z: -20 },
      vedunya: { x: -18, z: -18 },
      ratniks: [{ x: -13, z: -19 }, { x: -16, z: -16 }],
      luchniks: [{ x: -17, z: -21 }, { x: -19, z: -19 }],
      goldWorker: { x: -23, z: -27 },
      woodWorker: { x: -17, z: -28 },
    },
    navOutpost: [
      { kind: 'kikimora', x: 16, z: 12 },
      { kind: 'mavka', x: -18, z: 22 },
      { kind: 'chernava', x: 24, z: -20 },
    ],
    creepCamps: [
      { kind: 'upyr', x: -2, z: -10, relic: 'living_water' },
      { kind: 'kikimora', x: -28, z: 24, relic: 'veles_cloak' },
    ],
    specialBuildings: [
      { kind: 'sacred_stone', x: -8, z: 4, faction: 'neutral' },
      { kind: 'sacred_stone', x: 14, z: -8, faction: 'neutral' },
      { kind: 'sacred_stone', x: 26, z: 24, faction: 'neutral' },
      { kind: 'sacred_stone', x: -28, z: 30, faction: 'neutral' },
    ],
    palisadeSpots: [{ x: -16, z: -15, ry: -0.6 }],
    totemSpots: [{ x: -16, z: -20, ry: -0.4 }],
    archSpot: { x: -10, z: -8, ry: -Math.atan2(0.55, 1) },
    campfireSpots: [{ x: -16, z: -20, phase: 0.4 }],
    groveCenters: [{ x: -38, z: 6 }, { x: 38, z: -6 }, { x: 4, z: -40 }],
    mistLocations: [{ x: 38, z: 38, op: 0.34, sp: 0.25, isMonolith: true }],
    ravenCenters: [{ cx: 0, cz: 0, radius: 16, baseY: 13, speed: 0.42, phase: 0.3 }],
  },
  // Глава 8 · Навий Шлях (120x120, тракт север-юг, свой обоз, таймер полнолуния)
  8: {
    chapter: 8,
    biome: 'frostfen',
    palette: BIOME_PALETTES.frostfen,
    riverMode: 0,
    waterY: -0.32,
    waterRotationY: -Math.PI / 4,
    waterWidth: 7.4,
    riverMinimapLine: [-64, -64, 64, 64],
    roadMinimapLine: [0, -54, 0, 54],
    bridges: [
      { x: 0, z: 0, rotY: -Math.PI / 4, width: 6.4, length: 9.6, style: 'frost' },
      { x: -18, z: -18, rotY: -Math.PI / 4, width: 5.4, length: 8.8, style: 'frost' },
    ],
    detinets: { x: -24, z: 24 },
    kazarma: { x: -17, z: 26 },
    kapishche: { x: -29, z: 18 },
    vezha: { x: -16, z: 18 },
    merchant: { x: -10, z: 12 },
    fountain: { x: 14, z: 16 },
    monoliths: [{ x: 6, z: -44 }],
    kurgans: [{ x: 32, z: -18 }, { x: -32, z: -14 }],
    mayaks: [{ x: -8, z: -6 }],
    rallyDefault: { x: -16, z: 16 },
    cameraHome: { x: -14, z: 16 },
    resources: {
      goldHome: { x: -30, z: 26, name: 'Шляхетный прииск', remaining: 4600 },
      goldMid: { x: 12, z: -12, name: 'Курганное злато', remaining: 5400 },
      woodHome: { x: -22, z: 32, name: 'Дорожный бор', remaining: 4600 },
    },
    extraResources: [
      { kind: 'gold', name: 'Восточный клад', x: 34, z: 12, remaining: 5000 },
      { kind: 'wood', name: 'Северная просека', x: -34, z: -24, remaining: 4800 },
    ],
    playerUnits: {
      voivode: { x: -16, z: 16 },
      ratniks: [{ x: -13, z: 17 }, { x: -18, z: 14 }],
      luchniks: [{ x: -19, z: 17 }],
      goldWorker: { x: -26, z: 24 },
      woodWorker: { x: -22, z: 29 },
    },
    navOutpost: [
      { kind: 'navka', x: 4, z: -32 },
      { kind: 'kostnoy_griden', x: 0, z: -36 },
      { kind: 'poludennitsa', x: -4, z: -34 },
    ],
    creepCamps: [
      { kind: 'volkolak', x: 28, z: -16, relic: 'perun_amulet' },
      { kind: 'upyr', x: -28, z: -12, relic: 'living_water' },
    ],
    palisadeSpots: [{ x: -12, z: 18, ry: 0.4 }],
    totemSpots: [{ x: -18, z: 22, ry: 0.2 }],
    archSpot: { x: 0, z: -8, ry: 0 },
    campfireSpots: [{ x: -18, z: 22, phase: 0.6 }],
    groveCenters: [{ x: -38, z: 8 }, { x: 38, z: -8 }],
    mistLocations: [{ x: 6, z: -44, op: 0.28, sp: 0.25, isMonolith: true }],
    ravenCenters: [{ cx: 0, cz: -10, radius: 15, baseY: 13, speed: 0.44, phase: 0.4 }],
  },
  // Глава 9 · Костяной Леший (104x104, финал тройки боссов с корнями и волколак-курганом)
  9: {
    chapter: 9,
    biome: 'fen',
    palette: BIOME_PALETTES.fen,
    riverMode: 3,
    waterY: -0.32,
    waterRotationY: -Math.atan2(0.55, 1),
    waterWidth: 7.4,
    riverMinimapLine: [-56, -30.8, 56, 30.8],
    roadMinimapLine: [-18, -21, 34, 34],
    bridges: [
      { x: -8, z: -4.4, rotY: -Math.atan2(0.55, 1), width: 5.4, length: 8.8, style: 'timber' },
      { x: 8, z: 4.4, rotY: -Math.atan2(0.55, 1), width: 5.4, length: 8.8, style: 'timber' },
    ],
    detinets: { x: -18, z: -21 },
    kazarma: { x: -11, z: -22 },
    kapishche: { x: -24, z: -22 },
    vezha: { x: -11.5, z: -15 },
    merchant: { x: -2, z: -14 },
    fountain: { x: -13, z: 14 },
    monoliths: [{ x: 34, z: 34 }, { x: 22, z: 37 }],
    kurgans: [{ x: 26, z: -26 }, { x: -30, z: 24 }],
    mayaks: [{ x: 18, z: -18 }, { x: -24, z: 14 }],
    rallyDefault: { x: -12, z: -16 },
    cameraHome: { x: -13, z: -18 },
    resources: {
      goldHome: { x: -24, z: -27, name: 'Болотный самородок', remaining: 4600 },
      goldMid: { x: 2, z: 14, name: 'Корень злата', remaining: 5800 },
      woodHome: { x: -14, z: -28, name: 'Древняя роща', remaining: 4800 },
    },
    extraResources: [
      { kind: 'gold', name: 'Затонувший клад', x: 24, z: -20, remaining: 5000 },
      { kind: 'wood', name: 'Мшистый ольшаник', x: -28, z: 18, remaining: 4800 },
    ],
    playerUnits: {
      voivode: { x: -13.5, z: -18.5 },
      vedunya: { x: -16.5, z: -16.5 },
      ratniks: [{ x: -11.8, z: -17.5 }, { x: -15, z: -15 }, { x: -12.8, z: -19.8 }],
      luchniks: [{ x: -15.8, z: -18.8 }, { x: -17.2, z: -17.5 }],
      goldWorker: { x: -21.2, z: -24.5 },
      woodWorker: { x: -14.8, z: -25 },
    },
    initialBoss: { x: 25, z: 27 },
    navOutpost: [
      { kind: 'upyr', x: 22, z: 23 },
      { kind: 'kostnoy_griden', x: 26, z: 25 },
      { kind: 'chernava', x: 29, z: 30 },
      { kind: 'volkolak', x: 24, z: 34 },
      { kind: 'corrupt_root', x: 18, z: 26 },
      { kind: 'corrupt_root', x: 22, z: 29 },
      { kind: 'corrupt_root', x: 26, z: 32 },
      { kind: 'corrupt_root', x: 30, z: 22 },
      { kind: 'corrupt_root', x: 34, z: 26 },
      { kind: 'corrupt_root', x: 20, z: 35 },
      { kind: 'corrupt_root', x: 28, z: -22 },
      { kind: 'corrupt_root', x: 24, z: -30 },
      { kind: 'corrupt_root', x: -26, z: 22 },
      { kind: 'corrupt_root', x: -32, z: 26 },
    ],
    creepCamps: [
      { kind: 'upyr', x: -2, z: -10.5, relic: 'living_water' },
      { kind: 'volkolak', x: 25, z: -24, relic: 'svarog_ring' },
    ],
    palisadeSpots: [{ x: -15.6, z: -14.2, ry: -Math.PI / 5 }],
    totemSpots: [{ x: -15, z: -19, ry: -0.4 }],
    archSpot: { x: -8.2, z: -7.5, ry: -Math.atan2(0.55, 1) },
    campfireSpots: [{ x: -15.5, z: -18.5, phase: 0.4 }],
    groveCenters: [{ x: -32, z: 4 }, { x: 32, z: -4 }],
    mistLocations: [{ x: 34, z: 34, op: 0.34, sp: 0.25, isMonolith: true }],
    ravenCenters: [{ cx: 26, cz: 29, radius: 13, baseY: 13, speed: 0.48, phase: 0.3 }],
  },
  // Глава 10 · Три Пути (интерлюдия)
  10: {
    chapter: 10,
    biome: 'taiga',
    palette: BIOME_PALETTES.taiga,
    riverMode: 0,
    waterY: -0.32,
    waterRotationY: -Math.PI / 4,
    waterWidth: 7.4,
    riverMinimapLine: [-56, -56, 56, 56],
    roadMinimapLine: [-16, 16, 16, -16],
    bridges: [{ x: 0, z: 0, rotY: -Math.PI / 4, width: 6, length: 9, style: 'timber' }],
    detinets: { x: -14, z: 14 },
    kazarma: { x: -8, z: 17 },
    kapishche: { x: -18, z: 8 },
    vezha: { x: -7, z: 10 },
    merchant: { x: -15, z: -5 },
    fountain: { x: 10, z: 4 },
    monoliths: [],
    kurgans: [],
    mayaks: [{ x: 0, z: 0 }],
    rallyDefault: { x: -8, z: 8 },
    cameraHome: { x: -10, z: 10 },
    resources: {
      goldHome: { x: -20, z: 16, name: 'Жила', remaining: 2000 },
      goldMid: { x: 6, z: -6, name: 'Светлоярский прииск', remaining: 2000 },
      woodHome: { x: -14, z: 22, name: 'Сосняк', remaining: 2000 },
    },
    extraResources: [],
    playerUnits: {
      voivode: { x: -10, z: 10 },
      vedunya: { x: -12, z: 12 },
      ratniks: [],
      luchniks: [],
      goldWorker: { x: -18, z: 15 },
      woodWorker: { x: -14, z: 18 },
    },
    navOutpost: [],
    creepCamps: [],
    palisadeSpots: [],
    totemSpots: [],
    archSpot: { x: -4, z: 4, ry: -Math.PI / 4 },
    campfireSpots: [{ x: -11, z: 11, phase: 0.4 }],
    groveCenters: [{ x: -24, z: -16 }, { x: 22, z: 20 }],
    mistLocations: [],
    ravenCenters: [{ cx: 0, cz: 0, radius: 12, baseY: 12, speed: 0.35, phase: 0 }],
  },
  // Глава 11 · Погост Гостомысл (128x128, 2 арены, 2 ворот, колокол ополчения, 7 волн)
  11: {
    chapter: 11,
    biome: 'blight',
    palette: BIOME_PALETTES.blight,
    riverMode: 2,
    waterY: -0.34,
    waterRotationY: Math.atan2(1, 0.35),
    waterWidth: 8.2,
    riverMinimapLine: [-25, 76, 25, -76],
    roadMinimapLine: [-26, 20, 48, -42],
    bridges: [
      { x: 0, z: 0, rotY: Math.atan2(1, 0.35), width: 6.4, length: 9.8, style: 'basalt' },
      { x: 10, z: -28, rotY: Math.atan2(1, 0.35), width: 6.0, length: 9.4, style: 'basalt' },
    ],
    detinets: { x: -26, z: 22 },
    kazarma: { x: -18, z: 26 },
    kapishche: { x: -32, z: 14 },
    vezha: { x: -16, z: 15 },
    merchant: { x: -12, z: -12 },
    fountain: { x: 14, z: 16 },
    monoliths: [{ x: 44, z: -36 }, { x: 34, z: -46 }],
    kurgans: [{ x: -34, z: -32 }, { x: 38, z: 24 }, { x: 12, z: -42 }],
    mayaks: [{ x: -38, z: -12 }, { x: 20, z: 36 }, { x: -6, z: -28 }, { x: 32, z: -4 }],
    rallyDefault: { x: -16, z: 14 },
    cameraHome: { x: -20, z: 18 },
    resources: {
      goldHome: { x: -34, z: 24, name: 'Погостное злато', remaining: 5200 },
      goldMid: { x: 8, z: -14, name: 'Древняя казна', remaining: 6400 },
      woodHome: { x: -24, z: 32, name: 'Чёрный бор', remaining: 5200 },
    },
    extraResources: [
      { kind: 'gold', name: 'Курганный тайник', x: -42, z: -18, remaining: 5600 },
      { kind: 'wood', name: 'Верхняя роща', x: 28, z: 38, remaining: 5600 },
      { kind: 'gold', name: 'Дальний посад', x: 54, z: 36, remaining: 5800 },
    ],
    playerUnits: {
      voivode: { x: -18, z: 15 },
      vedunya: { x: -22, z: 13 },
      ratniks: [{ x: -15, z: 16 }, { x: -19, z: 12 }, { x: -17, z: 18 }],
      luchniks: [{ x: -21, z: 16 }, { x: -23, z: 14 }],
      goldWorker: { x: -30, z: 23 },
      woodWorker: { x: -25, z: 28 },
    },
    navOutpost: [
      { kind: 'navka', x: 32, z: -26 },
      { kind: 'kostnoy_griden', x: 35, z: -30 },
      { kind: 'volkolak', x: 38, z: -33 },
      { kind: 'chernava', x: 40, z: -38 },
    ],
    creepCamps: [
      { kind: 'upyr', x: 6, z: -4, relic: 'living_water' },
      { kind: 'kostnoy_griden', x: -30, z: -28, relic: 'perun_amulet' },
      { kind: 'volkolak', x: 34, z: 20, relic: 'svarog_ring' },
      { kind: 'kikimora', x: 52, z: 30 },
      { kind: 'chernava', x: -50, z: 42 },
    ],
    specialBuildings: [
      { kind: 'bell_tower', x: -12, z: 24, faction: 'player' },
      { kind: 'gate', x: -4, z: 6, faction: 'player' },
      { kind: 'gate', x: 10, z: -20, faction: 'player' },
      { kind: 'strelnitsa', x: -10, z: 10, faction: 'player' },
      { kind: 'sacred_stone', x: -56, z: 44, faction: 'neutral' },
      { kind: 'sacred_stone', x: 56, z: 40, faction: 'neutral' },
    ],
    palisadeSpots: [
      { x: -12, z: 14, ry: -0.5 },
      { x: -50, z: 40, ry: 0.6 },
    ],
    totemSpots: [
      { x: -20, z: 18, ry: 0.4 },
      { x: -52, z: 41, ry: 0.5 },
      { x: 52, z: 37, ry: -0.6 },
    ],
    archSpot: { x: -4, z: 6, ry: Math.atan2(1, 0.35) },
    campfireSpots: [
      { x: -20, z: 18, phase: 0.5 },
      { x: -51, z: 42, phase: 1.8 },
      { x: 51, z: 38, phase: 2.7 },
    ],
    groveCenters: [{ x: -44, z: -12 }, { x: 40, z: 14 }, { x: -54, z: 34 }, { x: 54, z: -32 }],
    mistLocations: [
      { x: 44, z: -36, op: 0.34, sp: 0.25, isMonolith: true },
      { x: -52, z: 42, op: 0.24, sp: 0.22 },
      { x: 52, z: 38, op: 0.24, sp: -0.22 },
    ],
    ravenCenters: [{ cx: 0, cz: 0, radius: 18, baseY: 13.5, speed: 0.45, phase: 0.1 }],
  },
  // Глава 12 · Явь и Навь (144x144, финал против Мора/Марены с 4 фазами и ритуалом 60 сек)
  12: {
    chapter: 12,
    biome: 'frostfen',
    palette: BIOME_PALETTES.frostfen,
    riverMode: 0,
    waterY: -0.32,
    waterRotationY: -Math.PI / 4,
    waterWidth: 7.8,
    riverMinimapLine: [-76, -76, 76, 76],
    roadMinimapLine: [-24, 24, 46, -46],
    bridges: [
      { x: 0, z: 0, rotY: -Math.PI / 4, width: 7.0, length: 10.2, style: 'frost' },
      { x: -18, z: -18, rotY: -Math.PI / 4, width: 6.2, length: 9.6, style: 'frost' },
    ],
    detinets: { x: -26, z: 26 },
    kazarma: { x: -18, z: 28 },
    kapishche: { x: -32, z: 18 },
    vezha: { x: -16, z: 18 },
    merchant: { x: -18, z: -6 },
    fountain: { x: 14, z: 6 },
    monoliths: [{ x: 38, z: -38 }],
    kurgans: [{ x: -32, z: -34 }, { x: 38, z: 22 }],
    mayaks: [{ x: -36, z: -8 }, { x: 18, z: 36 }],
    rallyDefault: { x: -16, z: 16 },
    cameraHome: { x: -18, z: 20 },
    resources: {
      goldHome: { x: -34, z: 28, name: 'Светлоярское злато', remaining: 5800 },
      goldMid: { x: -6, z: -10, name: 'Кромка Яви', remaining: 6800 },
      woodHome: { x: -24, z: 36, name: 'Морозный бор', remaining: 5800 },
    },
    extraResources: [
      { kind: 'gold', name: 'Зимний прииск', x: -42, z: -12, remaining: 5600 },
      { kind: 'wood', name: 'Крайний лес', x: 28, z: 38, remaining: 5600 },
      { kind: 'gold', name: 'Дальний Светлояр', x: 56, z: 42, remaining: 6200 },
    ],
    playerUnits: {
      voivode: { x: -18, z: 18 },
      vedunya: { x: -21, z: 16 },
      ratniks: [{ x: -15, z: 19 }, { x: -19, z: 15 }, { x: -17, z: 21 }],
      luchniks: [{ x: -22, z: 19 }, { x: -24, z: 17 }],
      goldWorker: { x: -30, z: 26 },
      woodWorker: { x: -25, z: 32 },
    },
    initialBoss: { x: 30, z: -30 },
    navOutpost: [
      { kind: 'kostnoy_griden', x: 26, z: -26 },
      { kind: 'chernava', x: 30, z: -28 },
      { kind: 'volkolak', x: 34, z: -32 },
    ],
    creepCamps: [
      { kind: 'upyr', x: 6, z: 4, relic: 'living_water' },
      { kind: 'volkolak', x: 34, z: 18, relic: 'rod_ward' },
    ],
    specialBuildings: [
      { kind: 'sacred_stone', x: -4, z: 4, faction: 'player' },
      { kind: 'strelnitsa', x: -12, z: 14, faction: 'player' },
      { kind: 'sacred_stone', x: -56, z: -48, faction: 'neutral' },
      { kind: 'sacred_stone', x: 56, z: 48, faction: 'neutral' },
    ],
    palisadeSpots: [
      { x: -12, z: 16, ry: -Math.PI / 4 },
      { x: 51, z: 43, ry: 0.5 },
    ],
    totemSpots: [
      { x: -20, z: 22, ry: 0.3 },
      { x: -52, z: -44, ry: 0.45 },
      { x: 52, z: 44, ry: -0.45 },
    ],
    archSpot: { x: -6, z: 6, ry: -Math.PI / 4 },
    campfireSpots: [
      { x: -20, z: 22, phase: 0.4 },
      { x: 51, z: 45, phase: 1.5 },
    ],
    groveCenters: [{ x: -42, z: 12 }, { x: 40, z: -10 }, { x: -54, z: 40 }, { x: 54, z: -44 }],
    mistLocations: [
      { x: 38, z: -38, op: 0.36, sp: 0.25, isMonolith: true },
      { x: -53, z: -45, op: 0.26, sp: 0.24 },
      { x: 53, z: 45, op: 0.26, sp: -0.24 },
    ],
    ravenCenters: [{ cx: 28, cz: -28, radius: 16, baseY: 14, speed: 0.5, phase: 0.2 }],
  },
  // Глава 13 · Подземные Штольни (136x136, Затопленные штольни, подземная тьма и маяки-кристаллы)
  13: {
    chapter: 13,
    biome: 'cavern',
    palette: BIOME_PALETTES.cavern,
    riverMode: 1,
    waterY: -0.34,
    waterRotationY: Math.atan2(0.25, 1),
    waterWidth: 7.4,
    riverMinimapLine: [-72, 18, 72, -18],
    roadMinimapLine: [-28, 22, 42, -36],
    bridges: [
      { x: -6, z: 2, rotY: Math.atan2(0.25, 1), width: 6.2, length: 9.6, style: 'basalt' },
      { x: 24, z: -6, rotY: Math.atan2(0.25, 1), width: 6.0, length: 9.4, style: 'basalt' },
    ],
    detinets: { x: -28, z: 24 },
    kazarma: { x: -20, z: 28 },
    kapishche: { x: -34, z: 16 },
    vezha: { x: -16, z: 18 },
    merchant: { x: -14, z: -10 },
    fountain: { x: 14, z: 14 },
    monoliths: [{ x: 40, z: -32 }, { x: 28, z: -42 }],
    kurgans: [{ x: -34, z: -30 }, { x: 36, z: 22 }],
    mayaks: [{ x: -12, z: 6 }, { x: 18, z: 26 }, { x: 10, z: -24 }],
    rallyDefault: { x: -16, z: 16 },
    cameraHome: { x: -20, z: 20 },
    resources: {
      goldHome: { x: -36, z: 24, name: 'Самородная жила', remaining: 5800 },
      goldMid: { x: 4, z: -8, name: 'Подземный прииск', remaining: 6400 },
      woodHome: { x: -24, z: 34, name: 'Корни Мирового Древа', remaining: 5600 },
    },
    extraResources: [
      { kind: 'gold', name: 'Глубинный карст', x: -44, z: -14, remaining: 5400 },
      { kind: 'wood', name: 'Грибная дубрава', x: 30, z: 36, remaining: 5400 },
    ],
    playerUnits: {
      voivode: { x: -18, z: 16 },
      vedunya: { x: -22, z: 14 },
      ratniks: [{ x: -15, z: 17 }, { x: -19, z: 13 }, { x: -17, z: 19 }],
      luchniks: [{ x: -21, z: 17 }, { x: -23, z: 15 }],
      goldWorker: { x: -32, z: 23 },
      woodWorker: { x: -25, z: 30 },
    },
    navOutpost: [
      { kind: 'navka', x: 32, z: -26 },
      { kind: 'kostnoy_griden', x: 36, z: -30 },
      { kind: 'poludennitsa', x: 38, z: -34 },
    ],
    creepCamps: [
      { kind: 'upyr', x: 8, z: 4, relic: 'living_water' },
      { kind: 'vodyanoy', x: -28, z: -26, relic: 'veles_cloak' },
      { kind: 'volkolak', x: 34, z: 18, relic: 'perun_amulet' },
    ],
    specialBuildings: [
      { kind: 'sacred_stone', x: -10, z: 10, faction: 'player' },
      { kind: 'sacred_stone', x: 44, z: 34, faction: 'neutral' },
    ],
    palisadeSpots: [{ x: -12, z: 16, ry: -0.4 }],
    totemSpots: [{ x: -20, z: 20, ry: 0.4 }, { x: 42, z: 30, ry: -0.5 }],
    archSpot: { x: -6, z: 6, ry: Math.atan2(0.25, 1) },
    campfireSpots: [{ x: -20, z: 20, phase: 0.3 }, { x: 18, z: 24, phase: 1.6 }],
    groveCenters: [{ x: -42, z: -12 }, { x: 38, z: 16 }],
    mistLocations: [{ x: 40, z: -32, op: 0.34, sp: 0.24, isMonolith: true }],
    ravenCenters: [{ cx: 0, cz: 0, radius: 16, baseY: 13, speed: 0.4, phase: 0.2 }],
  },
  // Глава 14 · Костяные Штольни (140x140, Рудные вагонетки-обозы, обвалы и подземная скверна)
  14: {
    chapter: 14,
    biome: 'cavern',
    palette: BIOME_PALETTES.cavern,
    riverMode: 2,
    waterY: -0.34,
    waterRotationY: Math.atan2(1, 0.35),
    waterWidth: 7.6,
    riverMinimapLine: [-24, 72, 24, -72],
    roadMinimapLine: [-26, 20, 44, -40],
    bridges: [
      { x: 0, z: 0, rotY: Math.atan2(1, 0.35), width: 6.4, length: 9.8, style: 'basalt' },
      { x: 10, z: -26, rotY: Math.atan2(1, 0.35), width: 6.0, length: 9.4, style: 'basalt' },
    ],
    detinets: { x: -28, z: 22 },
    kazarma: { x: -20, z: 26 },
    kapishche: { x: -34, z: 14 },
    vezha: { x: -16, z: 16 },
    merchant: { x: -10, z: -14 },
    fountain: { x: 16, z: 14 },
    monoliths: [{ x: 42, z: -34 }, { x: 30, z: -44 }],
    kurgans: [{ x: -36, z: -30 }, { x: 38, z: 24 }],
    mayaks: [{ x: -14, z: 4 }, { x: 20, z: 32 }, { x: 8, z: -28 }],
    rallyDefault: { x: -16, z: 14 },
    cameraHome: { x: -20, z: 18 },
    resources: {
      goldHome: { x: -36, z: 24, name: 'Кремнёвая руда', remaining: 6000 },
      goldMid: { x: 6, z: -10, name: 'Костяной рудник', remaining: 6600 },
      woodHome: { x: -24, z: 34, name: 'Окаменелые корни', remaining: 5800 },
    },
    extraResources: [
      { kind: 'gold', name: 'Глубокий забой', x: -46, z: -16, remaining: 5800 },
      { kind: 'wood', name: 'Сумрачный подлесок', x: 32, z: 36, remaining: 5800 },
    ],
    playerUnits: {
      voivode: { x: -18, z: 15 },
      vedunya: { x: -22, z: 13 },
      ratniks: [{ x: -15, z: 16 }, { x: -19, z: 12 }, { x: -17, z: 18 }],
      luchniks: [{ x: -21, z: 16 }, { x: -23, z: 14 }],
      goldWorker: { x: -32, z: 22 },
      woodWorker: { x: -25, z: 30 },
    },
    navOutpost: [
      { kind: 'kostnoy_griden', x: 32, z: -26 },
      { kind: 'chernava', x: 36, z: -30 },
      { kind: 'volkolak', x: 38, z: -34 },
    ],
    creepCamps: [
      { kind: 'kostnoy_griden', x: 8, z: -2, relic: 'rod_ward' },
      { kind: 'volkolak', x: 34, z: 18, relic: 'svarog_ring' },
      { kind: 'chernava', x: -34, z: -26 },
    ],
    specialBuildings: [
      { kind: 'strelnitsa', x: -12, z: 12, faction: 'player' },
      { kind: 'taint_patch', x: -6, z: 6, faction: 'nav' },
      { kind: 'taint_patch', x: 18, z: -12, faction: 'nav' },
      { kind: 'taint_patch', x: 26, z: -24, faction: 'nav' },
      { kind: 'sacred_stone', x: 46, z: 36, faction: 'neutral' },
    ],
    palisadeSpots: [{ x: -12, z: 14, ry: -0.5 }],
    totemSpots: [{ x: -20, z: 18, ry: 0.4 }, { x: 44, z: 34, ry: -0.5 }],
    archSpot: { x: -4, z: 6, ry: Math.atan2(1, 0.35) },
    campfireSpots: [{ x: -20, z: 18, phase: 0.4 }],
    groveCenters: [{ x: -44, z: -12 }, { x: 40, z: 16 }],
    mistLocations: [{ x: 42, z: -34, op: 0.35, sp: 0.25, isMonolith: true }],
    ravenCenters: [{ cx: 0, cz: 0, radius: 18, baseY: 13.5, speed: 0.45, phase: 0.3 }],
  },
  // Глава 15 · Чертоги Марены (144x144, Ледяные зеркала подземелья, хранители Марены)
  15: {
    chapter: 15,
    biome: 'cavern',
    palette: BIOME_PALETTES.cavern,
    riverMode: 3,
    waterY: -0.32,
    waterRotationY: Math.atan2(-0.55, 1),
    waterWidth: 7.8,
    riverMinimapLine: [-72, -38, 72, 38],
    roadMinimapLine: [-24, 24, 44, -44],
    bridges: [
      { x: 0, z: 0, rotY: Math.atan2(-0.55, 1), width: 6.8, length: 10.0, style: 'frost' },
      { x: -22, z: -12, rotY: Math.atan2(-0.55, 1), width: 6.2, length: 9.6, style: 'frost' },
    ],
    detinets: { x: -28, z: 26 },
    kazarma: { x: -20, z: 28 },
    kapishche: { x: -34, z: 18 },
    vezha: { x: -16, z: 18 },
    merchant: { x: -16, z: -8 },
    fountain: { x: 16, z: 8 },
    monoliths: [{ x: 42, z: -36 }, { x: 32, z: -46 }],
    kurgans: [{ x: -34, z: -32 }, { x: 38, z: 22 }],
    mayaks: [{ x: -36, z: -8 }, { x: 20, z: 34 }, { x: 8, z: -26 }],
    rallyDefault: { x: -16, z: 16 },
    cameraHome: { x: -20, z: 20 },
    resources: {
      goldHome: { x: -36, z: 28, name: 'Зеркальное серебро', remaining: 6200 },
      goldMid: { x: -4, z: -12, name: 'Кристальная кладовая', remaining: 7000 },
      woodHome: { x: -24, z: 36, name: 'Стылый корень', remaining: 6000 },
    },
    extraResources: [
      { kind: 'gold', name: 'Чертожный клад', x: -48, z: -14, remaining: 6000 },
      { kind: 'wood', name: 'Подземный лес', x: 32, z: 38, remaining: 6000 },
    ],
    playerUnits: {
      voivode: { x: -18, z: 18 },
      vedunya: { x: -22, z: 16 },
      ratniks: [{ x: -15, z: 19 }, { x: -19, z: 15 }, { x: -17, z: 21 }],
      luchniks: [{ x: -22, z: 19 }, { x: -24, z: 17 }],
      goldWorker: { x: -32, z: 26 },
      woodWorker: { x: -25, z: 32 },
    },
    initialBoss: { x: 32, z: -30 },
    navOutpost: [
      { kind: 'kostnoy_griden', x: 28, z: -28 },
      { kind: 'chernava', x: 34, z: -32 },
      { kind: 'volkolak', x: 36, z: -36 },
    ],
    creepCamps: [
      { kind: 'upyr', x: 6, z: 4, relic: 'living_water' },
      { kind: 'volkolak', x: 34, z: 20, relic: 'perun_amulet' },
      { kind: 'mavka', x: -32, z: -28, relic: 'svarog_ring' },
    ],
    specialBuildings: [
      { kind: 'strelnitsa', x: -12, z: 14, faction: 'player' },
      { kind: 'sacred_stone', x: -50, z: -42, faction: 'neutral' },
      { kind: 'sacred_stone', x: 50, z: 42, faction: 'neutral' },
      { kind: 'banner_mokosh', x: 20, z: -18, faction: 'nav' },
    ],
    palisadeSpots: [{ x: -12, z: 16, ry: -Math.PI / 4 }],
    totemSpots: [{ x: -20, z: 22, ry: 0.3 }, { x: 48, z: 40, ry: -0.45 }],
    archSpot: { x: -6, z: 6, ry: -Math.PI / 4 },
    campfireSpots: [{ x: -20, z: 22, phase: 0.4 }],
    groveCenters: [{ x: -42, z: 12 }, { x: 40, z: -10 }],
    mistLocations: [{ x: 42, z: -36, op: 0.36, sp: 0.25, isMonolith: true }],
    ravenCenters: [{ cx: 24, cz: -24, radius: 16, baseY: 14, speed: 0.48, phase: 0.2 }],
  },
  // Глава 16 · Исток Нави и Око Полоза (144x144, Финал Акта IV: 3 подземные печати + Полоз-Великий + Мор)
  16: {
    chapter: 16,
    biome: 'cavern',
    palette: BIOME_PALETTES.cavern,
    riverMode: 0,
    waterY: -0.32,
    waterRotationY: -Math.PI / 4,
    waterWidth: 8.0,
    riverMinimapLine: [-76, -76, 76, 76],
    roadMinimapLine: [-26, 26, 46, -46],
    bridges: [
      { x: 0, z: 0, rotY: -Math.PI / 4, width: 7.2, length: 10.4, style: 'basalt' },
      { x: -18, z: -18, rotY: -Math.PI / 4, width: 6.4, length: 9.8, style: 'basalt' },
    ],
    detinets: { x: -28, z: 28 },
    kazarma: { x: -20, z: 30 },
    kapishche: { x: -34, z: 20 },
    vezha: { x: -16, z: 20 },
    merchant: { x: -18, z: -6 },
    fountain: { x: 16, z: 6 },
    monoliths: [{ x: 42, z: -42 }],
    kurgans: [{ x: -34, z: -34 }, { x: 40, z: 24 }],
    mayaks: [{ x: -36, z: -8 }, { x: 20, z: 36 }, { x: -6, z: 22 }],
    rallyDefault: { x: -16, z: 16 },
    cameraHome: { x: -20, z: 22 },
    resources: {
      goldHome: { x: -36, z: 30, name: 'Медный исток', remaining: 6800 },
      goldMid: { x: -4, z: -10, name: 'Сердце Ока', remaining: 7500 },
      woodHome: { x: -24, z: 38, name: 'Корни Яви', remaining: 6600 },
    },
    extraResources: [
      { kind: 'gold', name: 'Глубинный алтарь', x: -46, z: -14, remaining: 6400 },
      { kind: 'wood', name: 'Светоносный бор', x: 30, z: 40, remaining: 6400 },
    ],
    playerUnits: {
      voivode: { x: -18, z: 18 },
      vedunya: { x: -22, z: 16 },
      ratniks: [{ x: -15, z: 19 }, { x: -19, z: 15 }, { x: -17, z: 21 }],
      luchniks: [{ x: -22, z: 19 }, { x: -24, z: 17 }],
      goldWorker: { x: -32, z: 28 },
      woodWorker: { x: -25, z: 34 },
    },
    initialBoss: { x: 34, z: -34 },
    navOutpost: [
      { kind: 'kostnoy_griden', x: 30, z: -30 },
      { kind: 'chernava', x: 34, z: -32 },
      { kind: 'volkolak', x: 38, z: -36 },
      { kind: 'naviy_taran', x: 26, z: -26 },
    ],
    creepCamps: [
      { kind: 'upyr', x: 8, z: 4, relic: 'living_water' },
      { kind: 'volkolak', x: 36, z: 20, relic: 'rod_ward' },
    ],
    specialBuildings: [
      { kind: 'strelnitsa', x: -12, z: 14, faction: 'player' },
      { kind: 'sacred_stone', x: -4, z: 4, faction: 'neutral' },
      { kind: 'sacred_stone', x: -50, z: -42, faction: 'neutral' },
      { kind: 'sacred_stone', x: 50, z: 42, faction: 'neutral' },
    ],
    palisadeSpots: [{ x: -12, z: 16, ry: -Math.PI / 4 }],
    totemSpots: [{ x: -20, z: 22, ry: 0.3 }, { x: 48, z: 40, ry: -0.45 }],
    archSpot: { x: -6, z: 6, ry: -Math.PI / 4 },
    campfireSpots: [{ x: -20, z: 22, phase: 0.4 }],
    groveCenters: [{ x: -42, z: 12 }, { x: 40, z: -10 }],
    mistLocations: [{ x: 42, z: -42, op: 0.38, sp: 0.25, isMonolith: true }],
    ravenCenters: [{ cx: 30, cz: -30, radius: 18, baseY: 14, speed: 0.5, phase: 0.2 }],
  },
};

export function getMapLayout(chapter: ChapterId = 1): ChapterMapLayout {
  return CHAPTER_LAYOUTS[chapter] ?? CHAPTER_LAYOUTS[1];
}

export function getBiomeForChapter(chapter: ChapterId = 1): BiomePalette {
  return getMapLayout(chapter).palette;
}

export function getRiverDistance(chapter: ChapterId, x: number, z: number): number {
  if (chapter === 2 || chapter === 6 || chapter === 13) {
    return Math.abs(z + 0.25 * x) / 1.0307764;
  }
  if (chapter === 3 || chapter === 5 || chapter === 11 || chapter === 14) {
    return Math.abs(x + 0.35 * z) / 1.059481;
  }
  if (chapter === 4 || chapter === 7 || chapter === 9 || chapter === 15) {
    return Math.abs(z - 0.55 * x) / 1.1412712;
  }
  return Math.abs(x - z) / Math.SQRT2;
}

export function getRoadDistance(chapter: ChapterId, x: number, z: number): number {
  if (chapter === 2 || chapter === 6 || chapter === 13) {
    return Math.abs(1.375 * x + z) / 1.70018;
  }
  if (chapter === 3 || chapter === 5 || chapter === 11 || chapter === 14) {
    return Math.abs(0.75 * x + z) / 1.25;
  }
  if (chapter === 4 || chapter === 7 || chapter === 9 || chapter === 15) {
    return Math.abs(x - 0.85 * z) / 1.31244;
  }
  if (chapter === 8) {
    return Math.abs(x);
  }
  return Math.abs(x + z) / Math.SQRT2;
}

export function groundHeightAtForChapter(chapter: ChapterId, x: number, z: number): number {
  const creekDist = getRiverDistance(chapter, x, z);
  const rimStart =
    chapter >= 11 ? 70 : chapter >= 7 ? 65 : chapter === 6 ? 60 : chapter === 9 ? 59 : chapter === 1 || chapter === 10 ? 48 : 55;
  const rSq = x * x + z * z;
  let rim = 0;
  if (rSq > rimStart * rimStart) {
    const riverCarve = Math.min(1, creekDist / 5.2);
    rim = (Math.sqrt(rSq) - rimStart) * 0.24 * riverCarve;
  }
  const creekDip = creekDist < 4.4 ? (1 - creekDist / 4.4) * -0.82 : 0;

  const bridges = getMapLayout(chapter).bridges;
  let fordLift = 0;
  for (let i = 0; i < bridges.length; i++) {
    const br = bridges[i];
    const dx = x - br.x;
    const dz = z - br.z;
    const dSq = dx * dx + dz * dz;
    if (dSq < 18.49) {
      const lift = (1 - Math.sqrt(dSq) / 4.3) * 0.45;
      if (lift > fordLift) fordLift = lift;
    }
  }

  let micro = Math.sin(x * 0.14) * Math.cos(z * 0.14) * 0.14;
  if (chapter === 2 || chapter === 6 || chapter === 8 || chapter === 12 || chapter === 16) {
    micro += Math.sin(x * 0.09 + 0.7) * Math.sin(z * 0.08) * 0.18;
  } else if (chapter === 3 || chapter === 5 || chapter === 11 || chapter === 14) {
    micro += Math.cos(x * 0.11 - z * 0.08) * 0.22;
  } else if (chapter === 4 || chapter === 7 || chapter === 9 || chapter === 13 || chapter === 15) {
    micro += Math.sin(x * 0.1 + z * 0.1) * 0.18;
  }
  return Math.max(-0.85, rim + creekDip + fordLift + micro);
}

