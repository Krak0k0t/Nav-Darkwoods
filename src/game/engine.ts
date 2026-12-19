import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  getBiomeForChapter,
  getMapLayout,
  getRiverDistance,
  getRoadDistance,
} from './biomes';
import {
  BUILDING_STATS,
  MAP_HALF_SIZE,
  PLAYABLE_HALF_SIZE,
  UNIT_STATS,
  getChapterBounds,
  groundHeightAt,
} from './constants';
import { audioEngine } from './audio';
import {
  FOG_GRID_SIZE,
  MINIMAP_FOG_SIZE,
  clearStealthDetectorCache,
  downsampleFogForMinimap,
  getFogStateAt,
  isUnitStealthed,
  rebuildStealthDetectors,
} from './fog';
import { stepCloakVerlet } from './cloakCloth';
import {
  type AnklePitchInput,
  type AnklePitchOutput,
  type ArcheryKinematics,
  type BreathingOffset,
  type FacialExpressionPose,
  type FencingKinematics,
  type HandFingerPose,
  type QuadrupedGaitPose,
  type RecoilDampingState,
  type SprintBalancePose,
  type WingFlapPose,
  computeArcheryKinematics,
  computeBipedAnklePitch,
  computeBiomeWingFlap,
  computeBreathingOffset,
  computeCameraRecoilImpulse,
  computeFacialExpressionPose,
  computeFencingKinematics,
  computeHandFingerPose,
  computeQuadrupedGait,
  computeSprintLeanAndCounterRoll,
  dampAlpha,
  dampWithAlpha,
  stepRecoilDamping,
} from './kinematics';
import {
  MaterialPalette,
  UnitVisualRig,
  buildBuildingMesh,
  buildCampfireProp,
  buildRelicMesh,
  buildResourceMesh,
  buildRunicArchProp,
  buildSlavicTotemProp,
  buildUnitRig,
  createMaterialPalette,
  disposeSharedUnitGeometries,
  isSharedUnitGeo,
} from './models';
import { PooledParticleSystem } from './particles';
import {
  assignControlGroup,
  autoDistributeWorkers,
  buyRelicFromMerchant,
  canPlaceBuilding,
  castHeroAbility,
  createInitialWorld,
  cycleBuildingRallyRole,
  getAvailableHeroes,
  getHero,
  getHero2,
  getHeroByKind,
  getMaxProvisions,
  getSupplyCounts,
  getTrainableUnitsForBuilding,
  getUnitEffectiveStats,
  issueAttackOrder,
  issueBuildOrder,
  issueGatherOrder,
  issueMoveOrder,
  recallControlGroup,
  researchUpgrade,
  revealHiddenFordAction,
  ringVecheBellAction,
  setBuildingRallyPoint,
  setWorkerPriorities,
  setWorkerRole,
  setWorldFormation,
  startBuildingConstruction,
  stepWorld,
  stopSelectedUnits,
  toggleAbilityAutocast,
  toggleAutoBuild,
  trainUnit,
  triggerEasterEggAction,
  triggerHeroJump,
  useHeroRelic,
} from './rules';
import { computeCurrentObjective } from './objectives';
import { DEFAULT_SETTINGS } from './settings';
import { GameTextureSet, loadGameTextures } from './textures';
import {
  AbilityId,
  AbilityState,
  ActiveDialogueLine,
  BuildingKind,
  CampaignRuntimeModifiers,
  ChapterId,
  ChronicleToastPayload,
  DifficultyLevel,
  EpicCampaignId,
  FormationKind,
  GameMode,
  GameSettings,
  HudSnapshot,
  MirrorMissionId,
  MouseAction,
  MusicZone,
  OathId,
  QuestId,
  QuestState,
  RelicId,
  TacticalPattern,
  UnitKind,
  UpgradeId,
  WorkerPriorities,
  WorkerRole,
  WorldPromptData,
  WorldState,
} from './types';

const EMPTY_STRING_ARRAY: string[] = [];
const EMPTY_UNIT_KIND_ARRAY: UnitKind[] = [];
const EMPTY_QUEST_ARRAY: NonNullable<HudSnapshot['quests']> = [];
const EMPTY_DIALOGUE_ARRAY: NonNullable<HudSnapshot['activeDialogues']> = [];
const FOG_IS_LITTLE_ENDIAN = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;
const FOG_PX_VISIBLE = 0x00000000;
const FOG_PX_SHROUD = FOG_IS_LITTLE_ENDIAN ? 0x84120c08 : 0x080c1284;
const FOG_PX_HIDDEN = FOG_IS_LITTLE_ENDIAN ? 0xe80d0906 : 0x06090de8;

export type TouchMode = 'pc' | 'select' | 'order' | 'jump';

// Scratch objects outside render loop for zero GC
const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _projVec = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
const _flashColor = new THREE.Color();

function applyRigEyelidBlink(
  lid: THREE.Mesh | undefined,
  blink: number,
  defaultOpenY: number,
  defaultClosedY: number,
): void {
  if (!lid) return;
  const openY = (lid.userData.openY as number | undefined) ?? defaultOpenY;
  const closedY = (lid.userData.closedY as number | undefined) ?? defaultClosedY;
  lid.position.y = THREE.MathUtils.lerp(openY, closedY, blink);
  lid.scale.y = THREE.MathUtils.lerp(0.22, 1.15, blink);
}

function applyRigPupilGaze(pupil: THREE.Mesh | undefined, gazeX: number, gazeY: number): void {
  if (!pupil) return;
  pupil.position.x = ((pupil.userData.baseX as number | undefined) ?? pupil.position.x) + gazeX;
  pupil.position.y = ((pupil.userData.baseY as number | undefined) ?? pupil.position.y) + gazeY;
}

function mergeSculptedParts(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const normalized: THREE.BufferGeometry[] = [];
  for (let i = 0; i < parts.length; i++) {
    const src = parts[i];
    const g = src.index ? src.toNonIndexed() : src.clone();
    if (!g.attributes.normal) g.computeVertexNormals();
    if (g.attributes.uv) g.deleteAttribute('uv');
    normalized.push(g);
    src.dispose();
  }
  const merged = mergeGeometries(normalized, false);
  for (let i = 0; i < normalized.length; i++) {
    normalized[i].dispose();
  }
  return merged ?? new THREE.BoxGeometry(0.2, 0.2, 0.2);
}

function mergeSculptedPartsTextured(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const normalized: THREE.BufferGeometry[] = [];
  for (let i = 0; i < parts.length; i++) {
    const src = parts[i];
    const g = src.index ? src.toNonIndexed() : src.clone();
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) {
      const pos = g.attributes.position;
      const uvs = new Float32Array(pos.count * 2);
      for (let v = 0; v < pos.count; v++) {
        uvs[v * 2] = pos.getX(v) * 0.45 + pos.getZ(v) * 0.45;
        uvs[v * 2 + 1] = pos.getY(v) * 0.45 + pos.getZ(v) * 0.25;
      }
      g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    }
    normalized.push(g);
    src.dispose();
  }
  const merged = mergeGeometries(normalized, false);
  for (let i = 0; i < normalized.length; i++) {
    normalized[i].dispose();
  }
  return merged ?? new THREE.BoxGeometry(0.2, 0.2, 0.2);
}

function buildArrowProjectileGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const shaftProfile = [
    new THREE.Vector2(0.018, -0.38),
    new THREE.Vector2(0.026, -0.26),
    new THREE.Vector2(0.028, 0.04),
    new THREE.Vector2(0.022, 0.26),
    new THREE.Vector2(0.014, 0.30),
  ];
  parts.push(new THREE.LatheGeometry(shaftProfile, 7));

  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, 0.24);
  bladeShape.lineTo(0.072, 0.33);
  bladeShape.lineTo(0, 0.52);
  bladeShape.lineTo(-0.072, 0.33);
  bladeShape.closePath();
  const blade = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 1,
  });
  blade.translate(0, 0, -0.008);
  const bladeCross = blade.clone();
  bladeCross.rotateY(Math.PI / 2);
  parts.push(blade, bladeCross);

  const vaneShape = new THREE.Shape();
  vaneShape.moveTo(0.018, -0.35);
  vaneShape.lineTo(0.075, -0.32);
  vaneShape.lineTo(0.062, -0.20);
  vaneShape.lineTo(0.018, -0.17);
  vaneShape.closePath();
  for (let i = 0; i < 3; i++) {
    const vane = new THREE.ExtrudeGeometry(vaneShape, {
      depth: 0.008,
      bevelEnabled: false,
    });
    vane.translate(0, 0, -0.004);
    vane.rotateY((i * Math.PI * 2) / 3);
    parts.push(vane);
  }
  return mergeSculptedParts(parts);
}

function buildBoltProjectileGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const shaftProfile = [
    new THREE.Vector2(0.036, -0.58),
    new THREE.Vector2(0.052, -0.44),
    new THREE.Vector2(0.058, 0.05),
    new THREE.Vector2(0.048, 0.34),
    new THREE.Vector2(0.076, 0.36),
    new THREE.Vector2(0.076, 0.41),
    new THREE.Vector2(0.032, 0.42),
  ];
  parts.push(new THREE.LatheGeometry(shaftProfile, 8));

  const warhead = new THREE.ConeGeometry(0.115, 0.44, 4);
  warhead.translate(0, 0.62, 0);
  parts.push(warhead);

  const finShape = new THREE.Shape();
  finShape.moveTo(0.04, -0.56);
  finShape.lineTo(0.135, -0.51);
  finShape.lineTo(0.115, -0.33);
  finShape.lineTo(0.04, -0.29);
  finShape.closePath();
  for (let i = 0; i < 4; i++) {
    const fin = new THREE.ExtrudeGeometry(finShape, {
      depth: 0.014,
      bevelEnabled: false,
    });
    fin.translate(0, 0, -0.007);
    fin.rotateY((i * Math.PI) / 2);
    parts.push(fin);
  }
  return mergeSculptedParts(parts);
}

function buildMagicOrbGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const topSpire = new THREE.ConeGeometry(0.13, 0.32, 6);
  topSpire.translate(0, 0.16, 0);
  const botSpire = new THREE.ConeGeometry(0.13, 0.32, 6);
  botSpire.rotateX(Math.PI);
  botSpire.translate(0, -0.16, 0);
  const shardA = new THREE.OctahedronGeometry(0.18, 0);
  shardA.rotateZ(0.58);
  shardA.rotateY(0.4);
  const shardB = new THREE.OctahedronGeometry(0.16, 0);
  shardB.rotateZ(-0.58);
  shardB.rotateY(-0.5);
  const halo = new THREE.TorusGeometry(0.24, 0.022, 6, 16);
  halo.rotateX(Math.PI / 2);
  parts.push(topSpire, botSpire, shardA, shardB, halo);
  return mergeSculptedParts(parts);
}

function buildBossTelegraphSigilGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const outer = new THREE.RingGeometry(5.55, 6.2, 48);
  const inner = new THREE.RingGeometry(2.65, 2.9, 36);
  parts.push(outer, inner);

  const fangShape = new THREE.Shape();
  fangShape.moveTo(-0.34, 5.58);
  fangShape.lineTo(0, 4.65);
  fangShape.lineTo(0.34, 5.58);
  fangShape.closePath();
  for (let i = 0; i < 8; i++) {
    const fang = new THREE.ShapeGeometry(fangShape);
    fang.rotateZ((i * Math.PI * 2) / 8);
    parts.push(fang);
  }
  return mergeSculptedParts(parts);
}

function buildRallyCompassRingGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [new THREE.RingGeometry(0.68, 0.92, 32)];
  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(-0.14, 0.90);
  arrowShape.lineTo(0, 1.18);
  arrowShape.lineTo(0.14, 0.90);
  arrowShape.closePath();
  for (let i = 0; i < 4; i++) {
    const tick = new THREE.ShapeGeometry(arrowShape);
    tick.rotateZ((i * Math.PI) / 2);
    parts.push(tick);
  }
  return mergeSculptedParts(parts);
}

function buildRallyBannerFlagGeo(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.28);
  shape.lineTo(0.48, 0.24);
  shape.lineTo(1.02, 0.31);
  shape.lineTo(0.76, 0.02);
  shape.lineTo(1.04, -0.26);
  shape.lineTo(0.46, -0.20);
  shape.lineTo(0, -0.24);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.026,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -0.013);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const wave = Math.sin(x * 4.4) * 0.08 * Math.min(1, x);
    pos.setZ(i, pos.getZ(i) + wave);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildPlacementRingGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [new THREE.RingGeometry(0.84, 1.0, 36)];
  const tickShape = new THREE.Shape();
  tickShape.moveTo(-0.11, 0.96);
  tickShape.lineTo(0, 1.16);
  tickShape.lineTo(0.11, 0.96);
  tickShape.closePath();
  for (let i = 0; i < 4; i++) {
    const tick = new THREE.ShapeGeometry(tickShape);
    tick.rotateZ((i * Math.PI) / 2);
    parts.push(tick);
  }
  return mergeSculptedParts(parts);
}

function buildGroundShockRingGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [
    new THREE.RingGeometry(0.75, 0.96, 36),
    new THREE.RingGeometry(0.56, 0.62, 32),
  ];

  const fangShape = new THREE.Shape();
  fangShape.moveTo(-0.09, 0.94);
  fangShape.lineTo(0, 1.11);
  fangShape.lineTo(0.09, 0.94);
  fangShape.closePath();
  for (let i = 0; i < 8; i++) {
    const fang = new THREE.ShapeGeometry(fangShape);
    fang.rotateZ((i * Math.PI) / 4);
    parts.push(fang);
  }

  const glyphShape = new THREE.Shape();
  glyphShape.moveTo(0, 0.63);
  glyphShape.lineTo(-0.055, 0.69);
  glyphShape.lineTo(0, 0.75);
  glyphShape.lineTo(0.055, 0.69);
  glyphShape.closePath();
  for (let i = 0; i < 4; i++) {
    const glyph = new THREE.ShapeGeometry(glyphShape);
    glyph.rotateZ((i * Math.PI) / 2);
    parts.push(glyph);
  }

  return mergeSculptedParts(parts);
}

function buildImpactCraterSigilGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [
    new THREE.CircleGeometry(0.45, 16),
    new THREE.RingGeometry(0.55, 0.69, 24),
  ];

  // 8 primary radiating fracture rays (CCW winding facing +Z)
  const rayShape = new THREE.Shape();
  rayShape.moveTo(-0.10, 0.42);
  rayShape.lineTo(0.10, 0.42);
  rayShape.lineTo(0.025, 1.03);
  rayShape.lineTo(-0.025, 1.03);
  rayShape.closePath();
  for (let i = 0; i < 8; i++) {
    const ray = new THREE.ShapeGeometry(rayShape);
    ray.rotateZ((i * Math.PI) / 4);
    parts.push(ray);
  }

  // 8 secondary outer scorched crater splinters
  const shardShape = new THREE.Shape();
  shardShape.moveTo(-0.065, 0.70);
  shardShape.lineTo(0.065, 0.70);
  shardShape.lineTo(0, 0.92);
  shardShape.closePath();
  for (let i = 0; i < 8; i++) {
    const shard = new THREE.ShapeGeometry(shardShape);
    shard.rotateZ((i * Math.PI) / 4 + Math.PI / 8);
    parts.push(shard);
  }

  return mergeSculptedParts(parts);
}

function buildPlacementSilhouetteGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const plinth = new THREE.CylinderGeometry(0.92, 1.0, 0.26, 8);
  plinth.translate(0, 0.13, 0);
  parts.push(plinth);

  const walls = new THREE.CylinderGeometry(0.76, 0.82, 1.24, 8);
  walls.translate(0, 0.88, 0);
  parts.push(walls);

  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const post = new THREE.CylinderGeometry(0.11, 0.13, 1.62, 6);
    post.translate(Math.cos(a) * 0.72, 0.81, Math.sin(a) * 0.72);
    parts.push(post);
  }

  const gable = new THREE.Shape();
  gable.moveTo(-0.88, 0);
  gable.lineTo(0, 0.92);
  gable.lineTo(0.88, 0);
  gable.closePath();
  const roof = new THREE.ExtrudeGeometry(gable, {
    depth: 1.56,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 1,
  });
  roof.translate(0, 1.48, -0.78);
  parts.push(roof);

  const ridge = new THREE.CylinderGeometry(0.08, 0.08, 1.72, 6);
  ridge.rotateX(Math.PI / 2);
  ridge.translate(0, 2.42, 0);
  parts.push(ridge);

  return mergeSculptedParts(parts);
}

function bridgeCamberY(z: number, halfLen: number, archRise: number): number {
  const u = Math.max(-1, Math.min(1, z / Math.max(0.01, halfLen)));
  return (1 - u * u) * archRise;
}

function buildBridgeDeckGeo(width: number, length: number, archRise: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const halfLen = length * 0.5;
  const plankCount = Math.max(10, Math.round(length * 1.45));
  const stepZ = length / plankCount;
  const plankDepth = stepZ * 0.84;

  // Cambered cross-planks / stone slabs following parabolic arch
  for (let i = 0; i < plankCount; i++) {
    const z = -halfLen + (i + 0.5) * stepZ;
    const cy = bridgeCamberY(z, halfLen, archRise);
    const pitch = Math.atan((2 * z * archRise) / Math.max(0.01, halfLen * halfLen));
    const plankW = width * (0.985 + (i % 2 === 0 ? 0.025 : -0.01));
    const plank = new THREE.BoxGeometry(plankW, 0.16, plankDepth);
    plank.rotateX(pitch);
    plank.translate(0, 0.26 + cy, z);
    parts.push(plank);
  }

  // Twin arched side stringer beams beneath deck
  const archShape = new THREE.Shape();
  const segs = 12;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const x = -halfLen + t * length;
    const y = 0.24 + bridgeCamberY(x, halfLen, archRise);
    if (i === 0) archShape.moveTo(x, y);
    else archShape.lineTo(x, y);
  }
  for (let i = segs; i >= 0; i--) {
    const t = i / segs;
    const x = -halfLen + t * length;
    const y = -0.14 + bridgeCamberY(x, halfLen, archRise) * 1.18;
    archShape.lineTo(x, y);
  }
  archShape.closePath();

  for (const sx of [-width * 0.43, width * 0.43]) {
    const beam = new THREE.ExtrudeGeometry(archShape, {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.035,
      bevelSegments: 1,
    });
    beam.translate(0, 0, -0.12);
    beam.rotateY(Math.PI / 2);
    beam.translate(sx, 0, 0);
    parts.push(beam);
  }

  // Under-deck cross-ties
  for (const u of [-0.55, 0, 0.55]) {
    const z = u * halfLen;
    const cy = bridgeCamberY(z, halfLen, archRise);
    const tie = new THREE.BoxGeometry(width * 0.96, 0.14, 0.22);
    tie.translate(0, 0.05 + cy, z);
    parts.push(tie);
  }

  return mergeSculptedPartsTextured(parts);
}

function buildBridgeAbutmentGeo(width: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const halfW = width * 0.5;

  const pierShape = new THREE.Shape();
  pierShape.moveTo(-(halfW + 0.52), -0.46);
  pierShape.lineTo(halfW + 0.52, -0.46);
  pierShape.lineTo(halfW + 0.26, 0.38);
  pierShape.lineTo(-(halfW + 0.26), 0.38);
  pierShape.closePath();

  const pier = new THREE.ExtrudeGeometry(pierShape, {
    depth: 1.24,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.07,
    bevelSegments: 1,
  });
  pier.translate(0, 0, -0.62);
  parts.push(pier);

  // Crown coping cap stone
  const coping = new THREE.BoxGeometry(width + 0.72, 0.16, 1.48);
  coping.translate(0, 0.42, 0);
  parts.push(coping);

  // Flanking wing buttresses
  for (const sx of [-1, 1]) {
    const wing = new THREE.CylinderGeometry(0.18, 0.34, 0.92, 6);
    wing.translate(sx * (halfW + 0.36), -0.02, 0);
    parts.push(wing);
  }

  return mergeSculptedPartsTextured(parts);
}

function buildBridgeRailGeo(length: number, archRise: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const halfLen = length * 0.45;
  const segs = 10;

  for (const hOff of [1.08, 0.62]) {
    const railShape = new THREE.Shape();
    const thick = hOff > 0.9 ? 0.13 : 0.09;
    for (let i = 0; i <= segs; i++) {
      const x = -halfLen + (i / segs) * (halfLen * 2);
      const y = hOff + bridgeCamberY(x, length * 0.5, archRise);
      if (i === 0) railShape.moveTo(x, y);
      else railShape.lineTo(x, y);
    }
    for (let i = segs; i >= 0; i--) {
      const x = -halfLen + (i / segs) * (halfLen * 2);
      const y = hOff - thick + bridgeCamberY(x, length * 0.5, archRise);
      railShape.lineTo(x, y);
    }
    railShape.closePath();

    const rail = new THREE.ExtrudeGeometry(railShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 1,
    });
    rail.translate(0, 0, -0.07);
    rail.rotateY(Math.PI / 2);
    parts.push(rail);
  }

  return mergeSculptedPartsTextured(parts);
}

function buildBridgePostGeo(withScrollCrane: boolean): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const profile = [
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.22, 0.16),
    new THREE.Vector2(0.16, 0.22),
    new THREE.Vector2(0.145, 0.58),
    new THREE.Vector2(0.18, 0.64),
    new THREE.Vector2(0.14, 0.72),
    new THREE.Vector2(0.135, 1.12),
    new THREE.Vector2(0.19, 1.2),
    new THREE.Vector2(0.15, 1.3),
    new THREE.Vector2(0.03, 1.44),
  ];
  parts.push(new THREE.LatheGeometry(profile, 8));

  if (withScrollCrane) {
    // Carved Slavic dragon/horse-head crane arm extending along +X (scaled ±1 per bridge side)
    const armShape = new THREE.Shape();
    armShape.moveTo(0.06, 1.18);
    armShape.quadraticCurveTo(0.32, 1.44, 0.44, 1.32);
    armShape.lineTo(0.46, 1.18);
    armShape.quadraticCurveTo(0.28, 1.28, 0.06, 1.06);
    armShape.closePath();
    const arm = new THREE.ExtrudeGeometry(armShape, {
      depth: 0.09,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 1,
    });
    arm.translate(0, 0, -0.045);
    parts.push(arm);
  }

  return mergeSculptedPartsTextured(parts);
}

function buildBridgeLanternCageGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const cap = new THREE.ConeGeometry(0.17, 0.14, 6);
  cap.translate(0, 0.16, 0);
  const base = new THREE.CylinderGeometry(0.11, 0.07, 0.07, 6);
  base.translate(0, -0.13, 0);
  const hook = new THREE.TorusGeometry(0.045, 0.014, 5, 10);
  hook.translate(0, 0.25, 0);
  parts.push(cap, base, hook);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const bar = new THREE.BoxGeometry(0.024, 0.24, 0.024);
    bar.translate(Math.cos(a) * 0.11, 0.01, Math.sin(a) * 0.11);
    parts.push(bar);
  }
  return mergeSculptedParts(parts);
}

function buildPalisadeStakeGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const logProfile = [
    new THREE.Vector2(0.165, -0.86),
    new THREE.Vector2(0.145, -0.68),
    new THREE.Vector2(0.138, 0.0),
    new THREE.Vector2(0.125, 0.42),
    new THREE.Vector2(0.112, 0.58),
  ];
  parts.push(new THREE.LatheGeometry(logProfile, 8));

  const tip = new THREE.ConeGeometry(0.116, 0.42, 4);
  tip.translate(0, 0.78, 0);
  parts.push(tip);

  const lashing = new THREE.TorusGeometry(0.132, 0.024, 5, 10);
  lashing.rotateX(Math.PI / 2);
  lashing.translate(0, 0.24, 0);
  parts.push(lashing);

  return mergeSculptedPartsTextured(parts);
}

function buildDolmenMenhirPillarsGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // Stepped mossy cairn plinth
  const plinth = new THREE.CylinderGeometry(1.45, 1.82, 0.44, 7);
  plinth.translate(0, 0.22, 0);
  parts.push(plinth);

  const altarSlab = new THREE.BoxGeometry(1.55, 0.28, 0.88);
  altarSlab.translate(0, 0.48, 0);
  parts.push(altarSlab);

  // Twin tapered battered menhir jambs leaning slightly inward toward the keystone lintel
  const menhirProfile = [
    new THREE.Vector2(0.58, 0.0),
    new THREE.Vector2(0.52, 0.7),
    new THREE.Vector2(0.46, 2.2),
    new THREE.Vector2(0.41, 3.45),
    new THREE.Vector2(0.32, 3.95),
    new THREE.Vector2(0.24, 4.18),
  ];
  for (const sx of [-1, 1]) {
    const pillar = new THREE.LatheGeometry(menhirProfile, 6);
    pillar.rotateY(sx * 0.35);
    pillar.rotateZ(sx * 0.11);
    pillar.translate(sx * 0.94, 0.3, 0);
    parts.push(pillar);

    // Anchor cairn boulder beside each pillar foot
    const anchor = new THREE.DodecahedronGeometry(0.44, 0);
    anchor.scale(1.15, 0.72, 1.0);
    anchor.translate(sx * 1.38, 0.36, sx * 0.26);
    parts.push(anchor);
  }

  return mergeSculptedPartsTextured(parts);
}

function buildDolmenKeystoneLintelGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // Arched capstone lintel spanning the twin menhirs
  const arch = new THREE.Shape();
  arch.moveTo(-1.68, -0.2);
  arch.quadraticCurveTo(0, 0.14, 1.68, -0.2);
  arch.lineTo(1.52, 0.36);
  arch.quadraticCurveTo(0, 0.62, -1.52, 0.36);
  arch.closePath();

  const lintel = new THREE.ExtrudeGeometry(arch, {
    depth: 1.04,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.07,
    bevelSegments: 1,
  });
  lintel.translate(0, 0, -0.52);
  parts.push(lintel);

  // Central tapered keystone wedge rising from the arch crown
  const keyShape = new THREE.Shape();
  keyShape.moveTo(-0.34, 0.28);
  keyShape.lineTo(0.34, 0.28);
  keyShape.lineTo(0.46, 0.86);
  keyShape.lineTo(0.0, 1.02);
  keyShape.lineTo(-0.46, 0.86);
  keyShape.closePath();
  const keystone = new THREE.ExtrudeGeometry(keyShape, {
    depth: 1.18,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 1,
  });
  keystone.translate(0, 0, -0.59);
  parts.push(keystone);

  // Flanking weathered horn finials
  for (const sx of [-1, 1]) {
    const horn = new THREE.ConeGeometry(0.18, 0.54, 5);
    horn.rotateZ(-sx * 0.22);
    horn.translate(sx * 1.24, 0.56, 0);
    parts.push(horn);
  }

  return mergeSculptedPartsTextured(parts);
}

function buildDolmenSealCrystalGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  const upper = new THREE.ConeGeometry(0.28, 0.68, 6);
  upper.translate(0, 0.34, 0);
  const lower = new THREE.ConeGeometry(0.28, 0.54, 6);
  lower.rotateX(Math.PI);
  lower.translate(0, -0.27, 0);
  parts.push(upper, lower);

  const halo = new THREE.TorusGeometry(0.48, 0.036, 5, 16);
  halo.rotateX(Math.PI * 0.36);
  halo.rotateY(0.45);
  parts.push(halo);

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const shard = new THREE.OctahedronGeometry(0.11, 0);
    shard.scale(0.7, 1.6, 0.7);
    shard.rotateZ(0.25);
    shard.translate(Math.cos(a) * 0.62, 0.06 + (i % 2) * 0.14, Math.sin(a) * 0.62);
    parts.push(shard);
  }

  return mergeSculptedParts(parts);
}

function buildDolmenProxyGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (const sx of [-1, 1]) {
    const p = new THREE.CylinderGeometry(0.32, 0.54, 4.3, 5);
    p.rotateZ(sx * 0.1);
    p.translate(sx * 0.92, 2.15, 0);
    parts.push(p);
  }
  const cap = new THREE.BoxGeometry(3.1, 0.58, 1.05);
  cap.translate(0, 4.48, 0);
  parts.push(cap);
  return mergeSculptedParts(parts);
}

const FLYING_UNIT_KINDS = new Set<string>([
  'striga',
  'likho',
  'goose_interceptor',
  'mavka',
  'poludennitsa',
  'boss_marena',
  'boss_mokosh',
]);

const NO_SWIM_UNIT_KINDS = new Set<string>([
  'strelomet',
  'caravan_cart',
  'naviy_taran',
  'kostyanaya_katapulta',
  'corrupt_root',
  'boss_kolesnitsa',
]);

const CASTER_UNIT_KINDS = new Set<string>([
  'vedunya',
  'volkhv',
  'chernava',
  'boss_marena',
  'boss_mokosh',
]);

function applyRigBrowOffset(
  brow: THREE.Mesh | undefined,
  sideSign: number,
  furrow: number,
  yScale: number,
  rotScale: number,
  alpha18: number,
): void {
  if (!brow) return;
  const baseY = (brow.userData.baseY as number | undefined) ?? brow.position.y;
  const baseRotZ = (brow.userData.baseRotZ as number | undefined) ?? brow.rotation.z;
  brow.position.y = dampWithAlpha(brow.position.y, baseY - furrow * yScale, alpha18);
  brow.rotation.z = dampWithAlpha(brow.rotation.z, baseRotZ + sideSign * furrow * rotScale, alpha18);
}

function applyRigHandCurl(
  fg: THREE.Group | undefined,
  curl: number,
  thumbOpp: number,
  alpha20: number,
): void {
  if (!fg) return;
  fg.rotation.x = dampWithAlpha(fg.rotation.x, curl, alpha20);
  const thumb = fg.userData.thumb as THREE.Mesh | undefined;
  const sideSign = (fg.userData.sideSign as number | undefined) ?? 1;
  if (thumb) {
    const baseX = (thumb.userData.baseRotX as number | undefined) ?? 0.24;
    const baseY = (thumb.userData.baseRotY as number | undefined) ?? sideSign * 0.45;
    thumb.rotation.x = dampWithAlpha(thumb.rotation.x, baseX + thumbOpp * 0.45, alpha20);
    thumb.rotation.y = dampWithAlpha(thumb.rotation.y, baseY - sideSign * thumbOpp * 0.35, alpha20);
  }
}

interface GroundRingFx {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  startScale: number;
  endScale: number;
}

interface ImpactDecalFx {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  baseOpacity: number;
}

export interface BoxSelectRect {
  active: boolean;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

const CinematicGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    vignetteDarkness: { value: 0.44 },
    vignetteOffset: { value: 0.92 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float vignetteDarkness;
    uniform float vignetteOffset;
    varying vec2 vUv;

    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec3 col = vec3(
        tex.r >= 0.0 && tex.r < 65000.0 ? tex.r : 0.0,
        tex.g >= 0.0 && tex.g < 65000.0 ? tex.g : 0.0,
        tex.b >= 0.0 && tex.b < 65000.0 ? tex.b : 0.0
      );

      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      vec3 shadowTint = vec3(0.88, 0.94, 1.08);
      vec3 highlightTint = vec3(1.08, 1.01, 0.92);
      col *= mix(shadowTint, highlightTint, smoothstep(0.10, 0.72, luma));

      col = clamp((col - 0.5) * 1.12 + 0.5, 0.0, 1.0);

      vec2 uv = (vUv - 0.5) * 2.0;
      float vig = smoothstep(vignetteOffset, vignetteOffset - 0.85, length(uv) * 0.78);
      col *= mix(1.0 - vignetteDarkness, 1.0, vig);

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

function createDeformedConiferBoughGeo(baseRadius: number, height: number, radialSegs = 9, seed = 17): THREE.BufferGeometry {
  const geo = new THREE.ConeGeometry(baseRadius, height, radialSegs, 3);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.05) {
      const a = Math.atan2(z, x);
      // Organic jagged spruce branch silhouette + subtle droop on outer tips
      const jitter = 1 + Math.sin(a * 5 + seed) * 0.18 + Math.cos(a * 3 - seed * 0.7) * 0.12;
      const droop = (r / baseRadius) * 0.22;
      pos.setXYZ(i, x * jitter, y - droop, z * jitter);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

function createFernClumpGeo(): THREE.BufferGeometry {
  const fronds = 7;
  const positions: number[] = [];
  for (let f = 0; f < fronds; f++) {
    const a = (f / fronds) * Math.PI * 2 + (f % 2) * 0.22;
    const len = 0.44 + (f % 3) * 0.08;
    const h = 0.2 + (f % 2) * 0.06;
    const w = 0.24;

    const bx = 0;
    const by = 0.02;
    const bz = 0;
    const mx1 = Math.cos(a - w) * (len * 0.52);
    const mz1 = Math.sin(a - w) * (len * 0.52);
    const mx2 = Math.cos(a + w) * (len * 0.52);
    const mz2 = Math.sin(a + w) * (len * 0.52);
    const tx = Math.cos(a) * len;
    const ty = h * 0.55;
    const tz = Math.sin(a) * len;

    positions.push(bx, by, bz, mx1, h, mz1, mx2, h, mz2);
    positions.push(mx1, h, mz1, tx, ty, tz, mx2, h, mz2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

export class SlavicRtsEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private textures: GameTextureSet;
  private palette: MaterialPalette;
  private protectedPaletteMats: Set<THREE.Material>;
  private particles: PooledParticleSystem;

  private world: WorldState;
  private unitRigs = new Map<string, UnitVisualRig>();
  private buildingRigs = new Map<
    string,
    {
      root: THREE.Group;
      structureGroup: THREE.Group;
      scaffoldGroup: THREE.Group;
      selectionRing: THREE.Mesh;
      hpBg: THREE.Mesh;
      hpFill: THREE.Mesh;
      flameMesh?: THREE.Group | THREE.Mesh;
      orbitShards?: THREE.Group;
    }
  >();
  private resourceMeshes = new Map<string, THREE.Group>();
  private relicMeshes = new Map<string, THREE.Group>();
  private projectileMeshes = new Map<string, THREE.Mesh>();
  private projectilePool: THREE.Mesh[] = [];
  private ringFxList: GroundRingFx[] = [];
  private bossTelegraphMesh: THREE.Group;
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;
  private renderFrameCounter = 0;
  private fogOverlayMesh!: THREE.Mesh;
  private fogTexData = new Uint8Array(FOG_GRID_SIZE * FOG_GRID_SIZE * 4);
  private fogTexData32 = new Uint32Array(this.fogTexData.buffer);
  private _lastUploadedFogGrid = new Uint8Array(FOG_GRID_SIZE * FOG_GRID_SIZE).fill(255);
  private _lastFogGridRef: number[] | null = null;
  private fogTexture!: THREE.DataTexture;
  private fogUpdateAccum = 0;
  private fogDirty = true;
  private buildPreviewGroup!: THREE.Group;
  private buildPreviewRing!: THREE.Mesh;
  private buildPreviewBody!: THREE.Mesh;
  private rallyMarkerGroup!: THREE.Group;
  private rallyRingMesh!: THREE.Mesh;
  private rallyFlagMesh!: THREE.Mesh;
  private hoverWorldX = -12;
  private hoverWorldZ = 14;
  private lastLaunchOpts?: {
    mode?: GameMode;
    modifiers?: CampaignRuntimeModifiers;
    skipTutorial?: boolean;
    mirrorMissionId?: MirrorMissionId;
    epicCampaignId?: EpicCampaignId;
    oaths?: OathId[];
  };
  private lastMoodNight = false;
  private lastMoodBlizzard = false;
  private environmentGroup = new THREE.Group();
  private fxPoolGroup = new THREE.Group();
  private builtBiomeChapter: ChapterId | null = null;
  private terrainMesh!: THREE.Mesh;
  private waterMesh!: THREE.Mesh;
  private skyMesh!: THREE.Mesh;
  private foliageMaterials: THREE.MeshStandardMaterial[] = [];
  private mistMeshes: Array<{ mesh: THREE.Mesh; baseX: number; baseZ: number; speed: number; phase: number }> = [];
  private fireLights: Array<{ light: THREE.PointLight; baseIntensity: number; phase: number }> = [];
  private campfireFlames: Array<{ flame: THREE.Group; phase: number; x: number; z: number }> = [];
  private sunShafts: THREE.Mesh[] = [];
  private totemSunRings: THREE.Mesh[] = [];
  private totemFlames: THREE.Object3D[] = [];
  private archRunes: THREE.Mesh[] = [];
  private ravens: Array<{
    group: THREE.Group;
    leftWing: THREE.Mesh;
    rightWing: THREE.Mesh;
    cx: number;
    cz: number;
    homeCx: number;
    homeCz: number;
    radius: number;
    baseY: number;
    speed: number;
    phase: number;
    scatterTimer: number;
  }> = [];
  private heroLight!: THREE.PointLight;
  private keyLight!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private emberSpawnAccum = 0;
  private weatherSpawnAccum = 0;
  private wispSpawnAccum = 0;
  private buildSparkAccum = 0;
  private lastLeftClickMs = 0;
  private lastLeftClickKind: UnitKind | null = null;
  private titleHeroActionTimer = 0;
  private titleTransitionTimer = 0;
  private pendingTransitionCb: (() => void) | null = null;
  private bossPhaseBannerTimer = 0;
  private activeBossPhaseBanner: 2 | 3 | null = null;
  private chronicleToastTimer = 0;
  private activeChronicleToast: ChronicleToastPayload | null = null;
  private chronicleToastSeq = 0;
  private combatFlashIntensity = 0;
  private combatFlashColor = 0xffa44c;
  private thunderTimer = 11.5;
  private thunderFlash = 0;
  private cachedTitleAngleCh: ChapterId | null = null;
  private cachedTitleAngleHx = NaN;
  private cachedTitleAngleHz = NaN;
  private cachedTitleAngle = 0;
  private _activeUnitIds = new Set<string>();
  private _activeRelicIds = new Set<string>();
  private _activeProjIds = new Set<string>();
  private _aliveUnitIds = new Set<string>();
  private _selectedUnitIdSet = new Set<string>();
  private _minimapFogScratch = new Array<number>(MINIMAP_FOG_SIZE * MINIMAP_FOG_SIZE).fill(0);
  private _minimapFogBuffers: [number[], number[], number[]] = [
    new Array<number>(MINIMAP_FOG_SIZE * MINIMAP_FOG_SIZE).fill(0),
    new Array<number>(MINIMAP_FOG_SIZE * MINIMAP_FOG_SIZE).fill(0),
    new Array<number>(MINIMAP_FOG_SIZE * MINIMAP_FOG_SIZE).fill(0),
  ];
  private _minimapFogBufIdx = 0;
  private _minimapFogSnapshot = this._minimapFogBuffers[0];
  private _musicPlayerUnits: WorldState['units'] = [];
  private _musicNavUnits: WorldState['units'] = [];
  private _cloakParams = {
    forwardSpeed: 0,
    turnVel: 0,
    verticalVel: 0,
    windX: 0,
    windZ: 0,
    elapsed: 0,
    torsoPitch: 0,
  };
  private _ankleInput: AnklePitchInput = {
    stridePhase: 0,
    speedNorm: 0,
    isSwimming: false,
    isFlying: false,
    jumpProgress: 0,
    landSquash: 0,
    moving: false,
    swimCycle: 0,
  };
  private _ankleOut: AnklePitchOutput = { leftFootPitch: 0, rightFootPitch: 0 };
  private _breathOut: BreathingOffset = { chestScaleXZ: 1, chestScaleY: 1, shoulderLiftY: 0 };
  private _wingOut: WingFlapPose = { leftZ: 0, rightZ: 0, leftSweepY: 0, rightSweepY: 0 };
  private _recoilOut: RecoilDampingState = { x: 0, z: 0, vx: 0, vz: 0 };
  private _fenceOut: FencingKinematics = {
    rShoulderX: 0,
    rShoulderZ: 0,
    lShoulderX: 0,
    lShoulderZ: 0,
    rElbowX: -0.2,
    lElbowX: -0.2,
    weaponRotX: 0,
    weaponRotY: 0,
    weaponRotZ: 0,
    shieldRotX: 0,
    shieldRotY: 0,
    torsoPitch: 0,
    torsoYaw: 0,
    torsoRoll: 0,
    lungeHipX: 0,
    lungeAnkleX: 0,
  };
  private _archeryOut: ArcheryKinematics = {
    torsoYaw: 0,
    headYaw: 0,
    lShoulderX: 0,
    lShoulderZ: 0,
    lElbowX: 0,
    rShoulderX: 0,
    rElbowX: 0,
    stringZ: 0.16,
    arrowZ: 0.26,
    arrowVisible: false,
  };
  private _fingerOut: HandFingerPose = { rightCurl: 0, leftCurl: 0, rightThumbOppose: 0, leftThumbOppose: 0 };
  private _quadOut: QuadrupedGaitPose = {
    frontRightX: 0,
    frontLeftX: 0,
    hindLeftX: 0,
    hindRightX: 0,
    hindLeftKneeX: 0,
    hindRightKneeX: 0,
    spinePitch: 0,
    headPitch: 0,
  };
  private _faceOut: FacialExpressionPose = {
    blinkAmount: 0,
    browFurrow: 0,
    jawOpen: 0,
    lipTension: 0,
    gazeOffsetX: 0,
  };
  private _sprintOut: SprintBalancePose = { forwardPitch: 0, turnRoll: 0, pelvisCounterRoll: 0 };
  private envGeoCache = new Map<string, THREE.BufferGeometry>();
  private canvasRect = { left: 0, top: 0, width: 0, height: 0 };
  private _cachedMinimapResources: HudSnapshot['minimapResources'] = [];
  private _cachedMinimapResChapter: ChapterId | null = null;
  private _cachedMinimapResActiveCount = -1;
  private _cachedSnapshotWorld: WorldState | null = null;
  private _cachedSeenKindsLen = -1;
  private _cachedSeenUnitKinds: UnitKind[] = [];
  private _cachedEggsLen = -1;
  private _cachedDiscoveredEggs: string[] = [];
  private _cachedUpgradesMask = -1;
  private _cachedUpgradesSnapshot: HudSnapshot['upgrades'] = {
    forged_blades: 0,
    oak_shields: 0,
    bodkin_arrows: 0,
    rod_blessing: 0,
  };
  private _cachedSlainKills = -1;
  private _cachedSlainSnapshot: Partial<Record<UnitKind, number>> = {};
  private _cachedAbilities: AbilityState[] = [];
  private _cachedHero2Abilities: AbilityState[] = [];
  private _cachedActiveHeroAbilities: AbilityState[] = [];
  private _cachedQuests: QuestState[] = EMPTY_QUEST_ARRAY;
  private _cachedDialogues: ActiveDialogueLine[] = EMPTY_DIALOGUE_ARRAY;
  private _cachedAvailableHeroes: HudSnapshot['availableHeroes'] = [];
  private _cachedControlGroups: Record<1 | 2 | 3, number> = { 1: 0, 2: 0, 3: 0 };
  private _cachedWorkerPriorities: WorkerPriorities = { wood: 30, gold: 40, food: 20, build: 10 };
  private _cachedMinimapBuildings: HudSnapshot['minimapBuildings'] = [];
  private _cachedIdleWorkerIds: string[] = EMPTY_STRING_ARRAY;

  private settings: GameSettings;
  private isMobileDevice = false;
  private inputMode: 'touch' | 'keyboard' = 'keyboard';
  private virtualStickX = 0;
  private virtualStickY = 0;
  private touchMode: TouchMode = 'pc';
  private activeTouches = new Map<number, { x: number; y: number }>();
  private touchGestureStart = { x: 0, y: 0, moved: false, pinchDist: 0, wasPinch: false };
  private groundRingPool: THREE.Mesh[] = [];
  private impactDecalPool: THREE.Mesh[] = [];
  private impactDecalFxList: ImpactDecalFx[] = [];
  private activePattern: TacticalPattern = 'triangle';
  private lastWorldPrompt: WorldPromptData | null = null;
  private onWorldPromptUpdate?: (prompt: WorldPromptData | null) => void;
  private onInteract?: (targetId: string) => void;

  private camTargetX = -12;
  private camTargetZ = 14;
  private camGoalX = -12;
  private camGoalZ = 14;
  private camDist = 23.5;
  private camDistGoal = 23.5;
  private camYaw = 0.72;
  private camYawGoal = 0.72;

  private keysHeld = new Set<string>();
  private draggingBox = false;
  private boxStartX = 0;
  private boxStartY = 0;
  private rightDraggingRotate = false;
  private middleDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  private frameId = 0;
  private disposed = false;
  private lastFrameMs = 0;
  private hudAccum = 0;
  private hitStopTimer = 0;
  private hitStopCooldown = 0;
  private shakeRollAngle = 0;
  private camRecoilX = 0;
  private camRecoilZ = 0;
  private camRecoilVx = 0;
  private camRecoilVz = 0;
  private onHudUpdate: (snap: HudSnapshot) => void;
  private onBoxSelectUpdate: (rect: BoxSelectRect) => void;
  private onLoadProgress?: (percent: number, stageKey: string) => void;

  private sharedRingGeom = buildGroundShockRingGeo();
  private sharedImpactDecalGeom = buildImpactCraterSigilGeo();
  private arrowGeom = buildArrowProjectileGeo();
  private boltGeom = buildBoltProjectileGeo();
  private orbGeom = buildMagicOrbGeo();
  private arrowMat = new THREE.MeshStandardMaterial({
    color: 0xf4d58d,
    emissive: 0x8a5b1e,
    emissiveIntensity: 0.7,
    roughness: 0.4,
  });
  private boltMat = new THREE.MeshStandardMaterial({
    color: 0xd0d6de,
    emissive: 0x6b4b22,
    emissiveIntensity: 0.45,
    roughness: 0.32,
    metalness: 0.8,
  });
  private spiritMat = new THREE.MeshStandardMaterial({
    color: 0xffb347,
    emissive: 0xff6a1a,
    emissiveIntensity: 2.2,
    roughness: 0.25,
  });
  private bogMat = new THREE.MeshStandardMaterial({
    color: 0x7effaa,
    emissive: 0x29e378,
    emissiveIntensity: 2.2,
    roughness: 0.25,
  });
  private frostMat = new THREE.MeshStandardMaterial({
    color: 0x9ef0ff,
    emissive: 0x38bdf8,
    emissiveIntensity: 2.2,
    roughness: 0.2,
  });

  constructor(
    container: HTMLElement,
    initialPhase: WorldState['phase'],
    initialSettings: GameSettings,
    onHudUpdate: (snap: HudSnapshot) => void,
    onBoxSelectUpdate: (rect: BoxSelectRect) => void,
    onWorldPromptUpdate?: (prompt: WorldPromptData | null) => void,
    onInteract?: (targetId: string) => void,
    onLoadProgress?: (percent: number, stageKey: string) => void,
  ) {
    this.container = container;
    this.settings = {
      ...DEFAULT_SETTINGS,
      ...initialSettings,
      keyBindings: { ...DEFAULT_SETTINGS.keyBindings, ...initialSettings.keyBindings },
    };
    this.onHudUpdate = onHudUpdate;
    this.onBoxSelectUpdate = onBoxSelectUpdate;
    this.onWorldPromptUpdate = onWorldPromptUpdate;
    this.onInteract = onInteract;
    this.onLoadProgress = onLoadProgress;
    this.onLoadProgress?.(8, 'init');

    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.92;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.setSize(
      Math.max(1, container.clientWidth || window.innerWidth),
      Math.max(1, container.clientHeight || window.innerHeight),
      false,
    );
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const fogColor = 0x0e161f;
    this.scene.background = new THREE.Color(fogColor);
    this.scene.fog = new THREE.FogExp2(fogColor, 0.0128);

    const aspect = (container.clientWidth || 1280) / Math.max(1, container.clientHeight || 720);
    this.camera = new THREE.PerspectiveCamera(42, aspect, 0.5, 340);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envScene = new RoomEnvironment();
    this.envRenderTarget = pmrem.fromScene(envScene, 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    envScene.dispose();
    pmrem.dispose();

    this.textures = loadGameTextures(this.renderer, (percent, stageKey) => {
      this.onLoadProgress?.(percent, stageKey);
    });
    this.palette = createMaterialPalette(this.textures);
    this.protectedPaletteMats = new Set<THREE.Material>(this.palette.allMaterials);
    this.particles = new PooledParticleSystem();
    this.scene.add(this.particles.mesh);

    this.bossTelegraphMesh = new THREE.Group();
    const teleSigil = new THREE.Mesh(
      buildBossTelegraphSigilGeo(),
      new THREE.MeshBasicMaterial({
        color: 0xff492e,
        transparent: true,
        opacity: 0.62,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    teleSigil.rotation.x = -Math.PI / 2;
    const teleFill = new THREE.Mesh(
      new THREE.CircleGeometry(5.55, 36),
      new THREE.MeshBasicMaterial({
        color: 0xff3b1f,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    teleFill.rotation.x = -Math.PI / 2;
    this.bossTelegraphMesh.add(teleSigil, teleFill);
    this.bossTelegraphMesh.visible = false;
    this.scene.add(this.bossTelegraphMesh);

    this.onLoadProgress?.(68, 'biome_world');
    this.scene.add(this.environmentGroup);
    this.scene.add(this.fxPoolGroup);
    this.buildSkyDome();
    this.setupLighting();
    this.buildFogOverlay();
    this.buildPlacementGhost();
    this.buildRallyMarker();

    this.world = createInitialWorld(initialPhase, this.settings.difficulty);
    this.rebuildBiomeEnvironment(this.world.chapter);
    this.onLoadProgress?.(78, 'biome_world');

    if (!this.isSoftwareGl) {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.22, 0.34, 0.78);
      // Guard bloom high-pass against any stray NaN/Inf from GPU drivers so separable mip blurs never poison the screen
      const hpMat = this.bloomPass.materialHighPassFilter;
      hpMat.fragmentShader = hpMat.fragmentShader.replace(
        'vec4 texel = texture2D( tDiffuse, vUv );',
        `vec4 texel = texture2D( tDiffuse, vUv );
        texel.rgb = vec3(
          texel.r >= 0.0 && texel.r < 65000.0 ? min( texel.r, 12.0 ) : 0.0,
          texel.g >= 0.0 && texel.g < 65000.0 ? min( texel.g, 12.0 ) : 0.0,
          texel.b >= 0.0 && texel.b < 65000.0 ? min( texel.b, 12.0 ) : 0.0
        );`,
      );
      hpMat.needsUpdate = true;
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(new ShaderPass(CinematicGradeShader));
      this.composer.addPass(new OutputPass());
    }

    this.syncMeshesToWorld();
    this.applyGraphicsSettings();
    this.applyAudioSettings();
    audioEngine.startMusicLoop();

    this.onLoadProgress?.(88, 'shader_compile');
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
    this.onLoadProgress?.(95, 'shader_compile');

    this.bindEvents();
    this.emitHudSnapshot();
    this.startLoop();
    this.onLoadProgress?.(100, 'ready');
  }

  private buildSkyDome(): void {
    const skyGeo = new THREE.SphereGeometry(245, 32, 20);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uTime: { value: 0 },
        uSunDir: { value: new THREE.Vector3(0.55, 0.25, 0.48).normalize() },
        uZenith: { value: new THREE.Color(0x060b13) },
        uMidSky: { value: new THREE.Color(0x101825) },
        uHorizon: { value: new THREE.Color(0x18202a) },
        uSunGlow: { value: new THREE.Color(0x733814) },
        uAuroraStrength: { value: 0.0 },
        uEmberSkyStrength: { value: 0.0 },
      },
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        varying vec3 vWorldDir;
        uniform float uTime;
        uniform vec3 uSunDir;
        uniform vec3 uZenith;
        uniform vec3 uMidSky;
        uniform vec3 uHorizon;
        uniform vec3 uSunGlow;
        uniform float uAuroraStrength;
        uniform float uEmberSkyStrength;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }

        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = clamp(dir.y, -0.1, 1.0);

          vec3 col = mix(uHorizon, uMidSky, smoothstep(0.0, 0.25, h));
          col = mix(col, uZenith, smoothstep(0.22, 0.75, h));

          float sunDot = max(0.0, dot(dir, uSunDir));
          col += uSunGlow * pow(sunDot, 5.0) * smoothstep(0.45, 0.0, h);
          col += (uSunGlow * 1.65) * pow(sunDot, 56.0);
          float moonDisc = smoothstep(0.994, 0.9985, sunDot);
          col += (uSunGlow * 1.15 + vec3(0.32, 0.34, 0.38)) * moonDisc * 0.7;

          if (h > -0.02) {
            vec2 cloudUv = dir.xz / (max(0.05, dir.y) + 0.18) * 1.4 + vec2(uTime * 0.008, uTime * 0.004);
            float c = noise(cloudUv) * 0.65 + noise(cloudUv * 2.3) * 0.35;
            float band = smoothstep(0.46, 0.85, c) * smoothstep(-0.02, 0.2, h) * smoothstep(0.8, 0.22, h);
            vec3 cloudCol = mix(uMidSky * 1.45, uSunGlow * 0.85, pow(sunDot, 2.0));
            col = mix(col, cloudCol, band * 0.58);
          }

          if (uAuroraStrength > 0.01 && h > -0.04) {
            float wave = sin(dir.x * 8.5 + uTime * 0.42 + dir.z * 3.0) * cos(dir.z * 6.5 - uTime * 0.28);
            float ribbon = smoothstep(0.18, 0.82, wave * 0.5 + 0.5) * smoothstep(-0.04, 0.24, h) * smoothstep(0.85, 0.32, h);
            vec3 aurCol = mix(vec3(0.16, 0.88, 0.68), vec3(0.32, 0.64, 0.98), dir.x * 0.5 + 0.5);
            col += aurCol * ribbon * uAuroraStrength * 0.58;
          }

          if (uEmberSkyStrength > 0.01) {
            float emberGlow = smoothstep(0.48, -0.08, h) * (0.68 + 0.32 * sin(dir.x * 9.0 + uTime * 0.6));
            col += vec3(0.66, 0.17, 0.06) * emberGlow * uEmberSkyStrength * 0.62;
          }

          float starCell = hash(floor(dir.xz * 155.0 + dir.y * 92.0));
          float stars = smoothstep(0.992, 0.999, starCell) * smoothstep(0.14, 0.58, h) * (0.55 + 0.45 * sin(uTime * 1.4 + starCell * 60.0));
          col += vec3(0.76, 0.84, 0.96) * stars * 0.52;

          col = mix(uHorizon * 0.94, col, smoothstep(-0.08, 0.12, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.skyMesh = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.skyMesh);
  }

  private setupLighting(): void {
    // Lower Hemisphere fill so chiaroscuro shadows and warm firelight read dramatically
    this.hemiLight = new THREE.HemisphereLight(0x52739c, 0x14110d, 0.38);
    this.scene.add(this.hemiLight);

    // Warm golden low-angle dusk sun key light (calibrated to avoid blown-out highlights)
    this.keyLight = new THREE.DirectionalLight(0xffc37d, 2.05);
    this.keyLight.position.set(24, 28, 22);
    this.keyLight.castShadow = !this.isSoftwareGl;
    const initialShadowSize = !this.isSoftwareGl && this.settings.graphics === 'cinematic' ? 2048 : 1024;
    this.keyLight.shadow.mapSize.set(initialShadowSize, initialShadowSize);
    this.keyLight.shadow.camera.near = 4;
    this.keyLight.shadow.camera.far = 85;
    const d = 28;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0004;
    this.keyLight.shadow.normalBias = 0.025;
    this.keyLight.shadow.radius = 2.5;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    // Cool moonlight rim backlight for dramatic silhouette edges
    this.rimLight = new THREE.DirectionalLight(0x618ec9, 0.85);
    this.rimLight.position.set(-28, 15, -24);
    this.scene.add(this.rimLight);

    // 4 atmospheric flickering PointLights casting rich local warm/emerald light pools without blinding bloom
    const addFireLight = (x: number, y: number, z: number, color: number, intensity: number, dist: number, phase: number) => {
      const l = new THREE.PointLight(color, intensity, dist, 1.8);
      l.position.set(x, y, z);
      this.scene.add(l);
      this.fireLights.push({ light: l, baseIntensity: intensity, phase });
    };

    addFireLight(-16.5, 2.7, 19.2, 0xff7b24, 11, 18, 0.0); // Stronghold hearth & gate brazier
    addFireLight(-21.0, 2.4, 10.2, 0xff9f34, 8, 15, 1.7); // Pagan Shrine altar fire
    addFireLight(-13.8, 2.1, 21.8, 0xff7020, 7, 14, 3.1); // Barracks smithy forge
    addFireLight(23.0, 3.8, -21.0, 0x24d66c, 7, 18, 4.4); // Cursed Nav Monolith aura

    // Subtle warm dynamic torchlight carried by Voivode Svyatoslav
    this.heroLight = new THREE.PointLight(0xffa44c, 4.8, 11, 1.75);
    this.heroLight.position.set(-11.5, 2.2, 13.5);
    this.scene.add(this.heroLight);
  }

  private getEnvGeo(key: string, factory: () => THREE.BufferGeometry): THREE.BufferGeometry {
    let geo = this.envGeoCache.get(key);
    if (!geo) {
      geo = factory();
      geo.userData.isEnvShared = true;
      this.envGeoCache.set(key, geo);
    }
    return geo;
  }

  private clearBiomeEnvironment(): void {
    const disposedGeos = new Set<THREE.BufferGeometry>();
    const disposedMats = new Set<THREE.Material>();
    const protectedMats = this.protectedPaletteMats;

    this.environmentGroup.traverse((obj) => {
      if (obj instanceof THREE.InstancedMesh) {
        obj.dispose();
      }
      if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
        if (
          obj.geometry &&
          !disposedGeos.has(obj.geometry) &&
          !isSharedUnitGeo(obj.geometry) &&
          !obj.geometry.userData.isEnvShared
        ) {
          obj.geometry.dispose();
          disposedGeos.add(obj.geometry);
        }
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m && !protectedMats.has(m) && !disposedMats.has(m)) {
            m.userData.disposed = true;
            m.dispose();
            disposedMats.add(m);
          }
        }
      }
    });
    this.environmentGroup.clear();
    this.foliageMaterials = [];
    this.mistMeshes = [];
    this.campfireFlames = [];
    this.sunShafts = [];
    this.totemSunRings = [];
    this.totemFlames = [];
    this.archRunes = [];
    this.ravens = [];
  }

  private syncAtmosphereMood(chapter: ChapterId): void {
    const pal = getMapLayout(chapter).palette;
    const isTitle = this.world.phase === 'title';
    const isNight = Boolean(this.world.isNight);
    const isBlizzard = Boolean(this.world.blizzardActive);
    this.lastMoodNight = isNight;
    this.lastMoodBlizzard = isBlizzard;

    const fogMult = isBlizzard ? 1.38 : isNight ? 1.18 : 1.0;
    const keyMult = isBlizzard ? 0.55 : isNight ? 0.62 : 1.0;
    const hemiMult = isBlizzard ? 0.78 : isNight ? 0.72 : 1.0;

    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.setHex(pal.fogColor);
    } else {
      this.scene.background = new THREE.Color(pal.fogColor);
    }
    const targetFogDensity = pal.fogDensity * (isTitle ? 1.48 : 1.0) * fogMult;
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setHex(pal.fogColor);
      this.scene.fog.density = targetFogDensity;
    } else {
      this.scene.fog = new THREE.FogExp2(pal.fogColor, targetFogDensity);
    }
    this.hemiLight.color.setHex(pal.hemiSky);
    this.hemiLight.groundColor.setHex(pal.hemiGround);
    this.hemiLight.intensity = pal.hemiIntensity * (isTitle ? 0.68 : 0.88) * hemiMult;
    this.keyLight.color.setHex(pal.keyColor);
    this.keyLight.intensity = pal.keyIntensity * (isTitle ? 0.74 : 0.72) * keyMult;
    this.rimLight.color.setHex(pal.rimColor);
    this.rimLight.intensity = pal.rimIntensity * (isTitle ? 0.92 : 0.84) * (isNight ? 1.1 : 1.0);
  }

  private rebuildBiomeEnvironment(chapter: ChapterId): void {
    this.syncAtmosphereMood(chapter);
    if (this.builtBiomeChapter === chapter) return;
    this.builtBiomeChapter = chapter;
    this.clearBiomeEnvironment();

    const layout = getMapLayout(chapter);
    const pal = layout.palette;

    const skyMat = this.skyMesh.material as THREE.ShaderMaterial;
    skyMat.uniforms.uZenith.value.setHex(pal.skyZenith);
    skyMat.uniforms.uMidSky.value.setHex(pal.skyMid);
    skyMat.uniforms.uHorizon.value.setHex(pal.skyHorizon);
    skyMat.uniforms.uSunGlow.value.setHex(pal.skySunGlow);
    skyMat.uniforms.uAuroraStrength.value = pal.auroraStrength;
    skyMat.uniforms.uEmberSkyStrength.value = pal.emberSkyStrength;

    // Reposition atmospheric hearth & monolith lights to match this chapter's buildings
    const primaryNavLandmark =
      layout.monoliths[0] ??
      layout.kurgans[0] ?? {
        x: layout.detinets.x + 22,
        z: layout.detinets.z - 22,
      };
    const lightAnchors = [
      { x: layout.detinets.x + 1.5, y: 2.7, z: layout.detinets.z + 2.2, col: 0xff7b24 },
      { x: layout.kapishche.x, y: 2.4, z: layout.kapishche.z + 1.2, col: 0xff9f34 },
      { x: layout.kazarma.x - 2.4, y: 2.1, z: layout.kazarma.z + 1.8, col: 0xff7020 },
      { x: primaryNavLandmark.x, y: 3.8, z: primaryNavLandmark.z, col: pal.monolithLightColor },
    ];
    this.fireLights.forEach((fl, i) => {
      const a = lightAnchors[i];
      if (a) {
        fl.light.position.set(a.x, a.y, a.z);
        fl.light.color.setHex(a.col);
      }
    });

    const bounds = getChapterBounds(chapter);
    // Re-seat Fog of War plane size & heights for this chapter's terrain
    if (this.fogOverlayMesh) {
      const span = bounds.mapHalfSize * 2;
      const oldGeo = this.fogOverlayMesh.geometry;
      const nextFogGeo = new THREE.PlaneGeometry(span, span, 64, 64);
      nextFogGeo.rotateX(-Math.PI / 2);
      const fPos = nextFogGeo.attributes.position;
      for (let i = 0; i < fPos.count; i++) {
        const vx = fPos.getX(i);
        const vz = fPos.getZ(i);
        const gy = groundHeightAt(vx, vz, chapter);
        fPos.setY(i, Math.max(-0.18, gy) + 0.35);
      }
      fPos.needsUpdate = true;
      this.fogOverlayMesh.geometry = nextFogGeo;
      oldGeo.dispose();
    }

    // 1. Biome Earth Terrain with calibrated low envMapIntensity + dynamic FBM shader
    const size = Math.max(300, bounds.mapHalfSize * 4.4);
    const segs = this.settings.graphics === 'high' || this.settings.graphics === 'cinematic' ? 112 : 76;
    const geo = new THREE.PlaneGeometry(size, size, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const vy = groundHeightAt(vx, vz, chapter);
      pos.setY(i, vy);

      const pathDist = getRoadDistance(chapter, vx, vz);
      const onPath = Math.max(0, 1 - pathDist / 5.8);
      const creekDist = getRiverDistance(chapter, vx, vz);
      const nearCreek = Math.max(0, 1 - creekDist / 4.8);
      const mossPatch = Math.sin(vx * 0.28) * Math.cos(vz * 0.28) * 0.5 + 0.5;

      let r = 0.64 + mossPatch * 0.04;
      let g = 0.7 + mossPatch * 0.08;
      let b = 0.6 + mossPatch * 0.02;

      if (chapter === 2) {
        r = 0.68 + mossPatch * 0.1;
        g = 0.78 + mossPatch * 0.1;
        b = 0.88 + mossPatch * 0.08;
      } else if (chapter === 3) {
        r = 0.58 + mossPatch * 0.06;
        g = 0.45 + mossPatch * 0.04;
        b = 0.44 + mossPatch * 0.04;
      } else if (chapter === 4) {
        r = 0.54 + mossPatch * 0.07;
        g = 0.76 + mossPatch * 0.1;
        b = 0.52 + mossPatch * 0.04;
      }

      if (onPath > 0.15) {
        r += onPath * (chapter === 3 ? 0.18 : 0.2);
        g += onPath * (chapter === 3 ? 0.07 : 0.12);
      }
      if (nearCreek > 0.15) {
        r -= nearCreek * 0.24;
        g -= nearCreek * 0.16;
        b -= nearCreek * 0.12;
      }
      if (vy > 1.15) {
        r *= chapter === 2 ? 1.05 : 0.82;
        g *= chapter === 2 ? 1.08 : 0.85;
        b *= chapter === 2 ? 1.14 : 0.92;
      }
      colors[i * 3] = r;
      colors[i * 3 + 1] = g;
      colors[i * 3 + 2] = b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      color: pal.terrainPrimaryTint,
      map: this.textures.earthMap,
      normalMap: this.textures.earthNormal,
      normalScale: new THREE.Vector2(1.25, 1.25),
      roughnessMap: this.textures.earthRoughness,
      vertexColors: true,
      roughness: chapter === 2 ? 0.84 : 0.94,
      metalness: 0.02,
      envMapIntensity: chapter === 2 ? 0.34 : 0.24,
    });
    this.textures.bindKtx2Slot('earthMap', terrainMat, { srgb: true, repeatX: 18, repeatY: 18 });
    terrainMat.customProgramCacheKey = () => 'nav-terrain-v1';

    terrainMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = { value: 0 };
      shader.uniforms.uRiverMode = { value: layout.riverMode };
      shader.uniforms.uSecondaryCol = { value: new THREE.Color(...pal.terrainSecondaryRgb) };
      shader.uniforms.uRoadCol = { value: new THREE.Color(...pal.terrainRoadRgb) };
      shader.uniforms.uBankCol = { value: new THREE.Color(...pal.terrainBankRgb) };
      shader.uniforms.uSnowCap = { value: pal.snowCapStrength };
      shader.uniforms.uEmberGlow = { value: pal.emberCreviceStrength };
      terrainMat.userData.shader = shader;

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
           varying vec3 vTerrainWorldPos;`,
        )
        .replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>
           vTerrainWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
           varying vec3 vTerrainWorldPos;
           uniform float uTime;
           uniform float uRiverMode;
           uniform vec3 uSecondaryCol;
           uniform vec3 uRoadCol;
           uniform vec3 uBankCol;
           uniform float uSnowCap;
           uniform float uEmberGlow;
           float tHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
           float tNoise(vec2 p) {
             vec2 i = floor(p);
             vec2 f = fract(p);
             f = f * f * (3.0 - 2.0 * f);
             return mix(
               mix(tHash(i), tHash(i + vec2(1.0, 0.0)), f.x),
               mix(tHash(i + vec2(0.0, 1.0)), tHash(i + vec2(1.0, 1.0)), f.x),
               f.y
             );
           }
           float getRiverD(vec2 wp) {
             if (uRiverMode > 2.5) return abs(wp.y - 0.55 * wp.x) / 1.14127;
             if (uRiverMode > 1.5) return abs(wp.x + 0.35 * wp.y) / 1.05948;
             if (uRiverMode > 0.5) return abs(wp.y + 0.25 * wp.x) / 1.03078;
             return abs(wp.x - wp.y) * 0.7071;
           }
           float getRoadD(vec2 wp) {
             if (uRiverMode > 2.5) return abs(wp.x - 0.85 * wp.y) / 1.31244;
             if (uRiverMode > 1.5) return abs(0.75 * wp.x + wp.y) / 1.25;
             if (uRiverMode > 0.5) return abs(1.375 * wp.x + wp.y) / 1.70018;
             return abs(wp.x + wp.y) * 0.7071;
           }`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
           vec2 wp = vTerrainWorldPos.xz;
           float fbm = tNoise(wp * 0.35) * 0.6 + tNoise(wp * 0.95) * 0.4;
           float creekD = getRiverD(wp);
           float bankWet = 1.0 - smoothstep(1.6, 5.4, creekD);
           float pathD = getRoadD(wp);
           float roadMix = 1.0 - smoothstep(1.5, 4.6, pathD);

           diffuseColor.rgb = mix(diffuseColor.rgb, uSecondaryCol, smoothstep(0.42, 0.78, fbm) * 0.52);
           diffuseColor.rgb = mix(diffuseColor.rgb, uRoadCol, roadMix * 0.44);
           diffuseColor.rgb = mix(diffuseColor.rgb, uBankCol, bankWet * 0.68);
           if (uSnowCap > 0.01) {
             float snowDrift = smoothstep(0.32, 0.68, fbm) * (1.0 - bankWet * 0.62) * (1.0 - roadMix * 0.5);
             diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.76, 0.85, 0.94), snowDrift * uSnowCap);
           }
           if (uEmberGlow > 0.01) {
             float crack = smoothstep(0.78, 0.93, tNoise(wp * 0.55 + vec2(3.1, 1.7))) * smoothstep(8.0, 22.0, length(wp - vec2(-20.0, 12.0)));
             float pulse = 0.72 + 0.28 * sin(uTime * 2.4 + wp.x * 0.3);
             diffuseColor.rgb += vec3(0.72, 0.20, 0.04) * crack * pulse * uEmberGlow;
           }`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
           float creekRw = getRiverD(vTerrainWorldPos.xz);
           float wetGloss = 1.0 - smoothstep(1.4, 4.5, creekRw);
           roughnessFactor = mix(roughnessFactor, 0.22, wetGloss * 0.85);`,
        );
    };

    this.terrainMesh = new THREE.Mesh(geo, terrainMat);
    this.terrainMesh.receiveShadow = true;
    this.environmentGroup.add(this.terrainMesh);

    // 2. Animated Shimmering River / Glacial Stream / Sulfurous Moat
    const waterGeo = new THREE.PlaneGeometry(Math.max(300, bounds.mapHalfSize * 4.4), layout.waterWidth, 72, 10);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: pal.waterColor,
      roughness: pal.waterRoughness,
      metalness: pal.waterMetalness,
      clearcoat: 0.08,
      clearcoatRoughness: chapter === 2 ? 0.25 : 0.45,
      envMapIntensity: 0.14,
      transparent: true,
      opacity: pal.waterOpacity,
    });
    waterMat.customProgramCacheKey = () => 'nav-water-v2';
    waterMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = { value: 0 };
      shader.uniforms.uRippleTint = { value: new THREE.Color(pal.waterRippleTint) };
      shader.uniforms.uFoamTint = { value: new THREE.Color(pal.waterFoamTint) };
      waterMat.userData.shader = shader;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
           uniform float uTime;
           varying vec2 vWaterUv;
           varying vec3 vWaterWorld;`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           vWaterUv = uv;
           vWaterWorld = (modelMatrix * vec4(position, 1.0)).xyz;
           transformed.y += sin(position.x * 0.9 + uTime * 2.0) * 0.028 + cos(position.z * 1.4 - uTime * 1.5) * 0.022;`,
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
           uniform float uTime;
           uniform vec3 uRippleTint;
           uniform vec3 uFoamTint;
           varying vec2 vWaterUv;
           varying vec3 vWaterWorld;`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
           vec2 wp = vWaterWorld.xz;
           float w1 = sin(dot(wp, vec2(1.4, 0.9)) + uTime * 2.2);
           float w2 = cos(dot(wp, vec2(-1.1, 1.6)) - uTime * 1.7);
           float w3 = sin(dot(wp, vec2(0.5, -2.1)) + uTime * 1.3);
           float ripple = (w1 * w2 + w3 * 0.5) * 0.5;
           float glint = pow(max(0.0, ripple), 2.4) * 0.24;
           float bankFoam = smoothstep(0.36, 0.49, abs(vWaterUv.y - 0.5));
           diffuseColor.rgb += uRippleTint * (max(0.0, ripple) + glint);
           diffuseColor.rgb = mix(diffuseColor.rgb, uFoamTint, bankFoam * 0.42);`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
           vec2 nwp = vWaterWorld.xz;
           float nx = (cos(dot(nwp, vec2(1.7, 1.1)) + uTime * 2.1) + sin(dot(nwp, vec2(-0.8, 1.9)) - uTime * 1.6)) * 0.035;
           float nz = (sin(dot(nwp, vec2(1.2, -1.5)) + uTime * 1.8) + cos(dot(nwp, vec2(2.1, 0.7)) - uTime * 2.3)) * 0.035;
           normal = normalize(normal + vec3(nx, 0.0, nz));`,
        );
    };
    this.waterMesh = new THREE.Mesh(waterGeo, waterMat);
    this.waterMesh.position.set(0, layout.waterY, 0);
    this.waterMesh.rotation.y = layout.waterRotationY;
    this.environmentGroup.add(this.waterMesh);

    // 3. Chapter Bridges (Sculpted Cambered Arch Deck, Battered Masonry Piers, Finial Posts & Hanging Lanterns)
    const lanternCageGeo = this.getEnvGeo('env:bridgeLanternCage', buildBridgeLanternCageGeo);
    const lanternCoreGeo = this.getEnvGeo('env:bridgeLanternCore', () => new THREE.OctahedronGeometry(0.075, 0));
    const lanternPostGeo = this.getEnvGeo('env:bridgePostCrane', () => buildBridgePostGeo(true));
    const midPostGeo = this.getEnvGeo('env:bridgePostMid', () => buildBridgePostGeo(false));
    for (const br of layout.bridges) {
      const bridge = new THREE.Group();
      const by = groundHeightAt(br.x, br.z, chapter);
      bridge.position.set(br.x, by, br.z);
      bridge.rotation.y = br.rotY;

      const archRise = Math.min(0.46, br.length * 0.042);
      const halfLen = br.length * 0.5;
      const deckMat = br.style === 'basalt' ? this.palette.stone : this.palette.timber;
      const abutmentMat = br.style === 'basalt' ? this.palette.darkIron : this.palette.stone;
      const postMat = br.style === 'basalt' ? this.palette.darkIron : this.palette.timber;
      const deckKey = `env:bridgeDeck:${br.width.toFixed(2)}:${br.length.toFixed(2)}`;
      const deck = new THREE.Mesh(
        this.getEnvGeo(deckKey, () => buildBridgeDeckGeo(br.width, br.length, archRise)),
        deckMat,
      );
      deck.receiveShadow = true;
      deck.castShadow = true;
      bridge.add(deck);

      const abKey = `env:bridgeAbut:${br.width.toFixed(2)}`;
      const abGeo = this.getEnvGeo(abKey, () => buildBridgeAbutmentGeo(br.width));
      const abOffset = br.length * 0.48;
      for (const sz of [-abOffset, abOffset]) {
        const abutment = new THREE.Mesh(abGeo, abutmentMat);
        abutment.position.set(0, 0.02, sz);
        abutment.receiveShadow = true;
        abutment.castShadow = true;
        bridge.add(abutment);
      }

      const railKey = `env:bridgeRail:${br.length.toFixed(2)}`;
      const railGeo = this.getEnvGeo(railKey, () => buildBridgeRailGeo(br.length, archRise));
      const postX = br.width * 0.46;
      const spanZ = br.length * 0.42;
      for (const sx of [-postX, postX]) {
        const sideSign = sx < 0 ? 1 : -1;
        for (const sz of [-spanZ, 0, spanZ]) {
          const isEndPost = Math.abs(sz) > 2;
          const postY = 0.14 + bridgeCamberY(sz, halfLen, archRise);
          const post = new THREE.Mesh(isEndPost ? lanternPostGeo : midPostGeo, postMat);
          post.position.set(sx, postY, sz);
          if (isEndPost && sideSign < 0) {
            post.rotation.y = Math.PI;
          }
          post.castShadow = true;
          bridge.add(post);
          if (isEndPost) {
            const lanternX = sx + sideSign * 0.41;
            const lanternY = postY + 0.96;
            const cage = new THREE.Mesh(lanternCageGeo, this.palette.darkIron);
            cage.position.set(lanternX, lanternY, sz);
            bridge.add(cage);
            const flame = new THREE.Mesh(
              lanternCoreGeo,
              br.style === 'frost' ? this.palette.spiritBlue : this.palette.emberCore,
            );
            flame.position.set(lanternX, lanternY + 0.01, sz);
            bridge.add(flame);
          }
        }
        const rail = new THREE.Mesh(railGeo, this.palette.oak);
        rail.position.set(sx, 0.14, 0);
        rail.castShadow = true;
        bridge.add(rail);
      }
      this.environmentGroup.add(bridge);
    }

    // 4. Instanced Palisade Gate Stakes flanking player approach (sculpted sharpened timber + lashing ring)
    if (layout.palisadeSpots.length > 0) {
      const stakeGeo = this.getEnvGeo('env:palisadeStake', buildPalisadeStakeGeo);
      const palisadeInst = new THREE.InstancedMesh(stakeGeo, this.palette.timber, layout.palisadeSpots.length * 5);
      palisadeInst.castShadow = true;
      palisadeInst.receiveShadow = true;
      let pIdx = 0;
      for (const ps of layout.palisadeSpots) {
        const gy = groundHeightAt(ps.x, ps.z, chapter);
        const cosR = Math.cos(ps.ry);
        const sinR = Math.sin(ps.ry);
        for (let k = -2; k <= 2; k++) {
          const localX = k * 0.38;
          const hScale = 0.94 + (Math.abs(k) % 2) * 0.14;
          _dummy.position.set(ps.x + localX * cosR, gy + 0.7 * hScale, ps.z - localX * sinR);
          _dummy.rotation.set(0.22 + (k % 2) * 0.03, ps.ry + k * 0.08, (k % 2 === 0 ? 1 : -1) * 0.035);
          _dummy.scale.set(1, hScale, 1);
          _dummy.updateMatrix();
          palisadeInst.setMatrixAt(pIdx, _dummy.matrix);
          _color.setHex(k % 2 === 0 ? 0xffffff : 0xdccbb6);
          palisadeInst.setColorAt(pIdx, _color);
          pIdx++;
        }
      }
      palisadeInst.instanceMatrix.needsUpdate = true;
      if (palisadeInst.instanceColor) palisadeInst.instanceColor.needsUpdate = true;
      palisadeInst.computeBoundingSphere();
      this.environmentGroup.add(palisadeInst);
    }

    // 5. Instanced 3-Tier Organic Gnarled Conifer Forest with Biome Foliage Palettes
    const isClearZone = (px: number, pz: number): boolean => {
      let dx = px - layout.detinets.x;
      let dz = pz - layout.detinets.z;
      if (dx * dx + dz * dz < 210.25) return true;
      for (let i = 0; i < layout.monoliths.length; i++) {
        dx = px - layout.monoliths[i].x;
        dz = pz - layout.monoliths[i].z;
        if (dx * dx + dz * dz < 144) return true;
      }
      for (let i = 0; i < layout.kurgans.length; i++) {
        dx = px - layout.kurgans[i].x;
        dz = pz - layout.kurgans[i].z;
        if (dx * dx + dz * dz < 49) return true;
      }
      for (let i = 0; i < layout.mayaks.length; i++) {
        dx = px - layout.mayaks[i].x;
        dz = pz - layout.mayaks[i].z;
        if (dx * dx + dz * dz < 36) return true;
      }
      for (let i = 0; i < layout.extraResources.length; i++) {
        dx = px - layout.extraResources[i].x;
        dz = pz - layout.extraResources[i].z;
        if (dx * dx + dz * dz < 27.04) return true;
      }
      dx = px - layout.merchant.x;
      dz = pz - layout.merchant.z;
      if (dx * dx + dz * dz < 33.64) return true;
      dx = px - layout.fountain.x;
      dz = pz - layout.fountain.z;
      if (dx * dx + dz * dz < 31.36) return true;
      dx = px - layout.resources.goldMid.x;
      dz = pz - layout.resources.goldMid.z;
      if (dx * dx + dz * dz < 27.04) return true;
      dx = px - layout.resources.goldHome.x;
      dz = pz - layout.resources.goldHome.z;
      if (dx * dx + dz * dz < 27.04) return true;
      dx = px - layout.resources.woodHome.x;
      dz = pz - layout.resources.woodHome.z;
      if (dx * dx + dz * dz < 27.04) return true;
      for (let i = 0; i < layout.bridges.length; i++) {
        dx = px - layout.bridges[i].x;
        dz = pz - layout.bridges[i].z;
        if (dx * dx + dz * dz < 51.84) return true;
      }
      if (getRiverDistance(chapter, px, pz) < 6.4) return true;
      if (getRoadDistance(chapter, px, pz) < 6.2) return true;
      return false;
    };

    const treePositions: Array<{ x: number; z: number; scale: number }> = [];
    let seed = 4242 + chapter * 917;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const frontierMaxDist = bounds.playableHalfSize + 5;
    const frontierTreeCount = Math.round(360 + Math.max(0, bounds.playableHalfSize - 51) * 6);
    for (let i = 0; i < frontierTreeCount; i++) {
      const angle = rand() * Math.PI * 2;
      const dist = 24 + rand() * (frontierMaxDist - 20);
      const tx = Math.cos(angle) * dist;
      const tz = Math.sin(angle) * dist;
      if (isClearZone(tx, tz)) continue;
      treePositions.push({ x: tx, z: tz, scale: 0.9 + rand() * 0.65 });
    }
    for (const c of layout.groveCenters) {
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + rand() * 0.4;
        const r = 1.6 + rand() * 2.8;
        const tx = c.x + Math.cos(a) * r;
        const tz = c.z + Math.sin(a) * r;
        if (!isClearZone(tx, tz)) {
          treePositions.push({ x: tx, z: tz, scale: 0.85 + rand() * 0.5 });
        }
      }
    }

    const trunkMesh = new THREE.InstancedMesh(
      this.getEnvGeo('env:trunk', () => new THREE.CylinderGeometry(0.18, 0.34, 2.9, 7)),
      this.palette.bark,
      treePositions.length,
    );

    const makeFoliageMat = () => {
      const mat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        normalMap: this.textures.barkNormal,
        normalScale: new THREE.Vector2(1.0, 1.0),
        roughnessMap: this.textures.barkRoughness,
        roughness: chapter === 2 ? 0.88 : 0.95,
        metalness: 0.01,
        envMapIntensity: chapter === 2 ? 0.25 : 0.18,
      });
      mat.customProgramCacheKey = () => 'nav-foliage-sway-v1';
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = { value: 0 };
        mat.userData.shader = shader;
        shader.vertexShader = shader.vertexShader
          .replace(
            '#include <common>',
            `#include <common>
             uniform float uTime;`,
          )
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
             float sway = sin(uTime * 1.35 + position.y * 0.8) * max(0.0, position.y) * 0.04;
             transformed.x += sway;`,
          );
      };
      this.foliageMaterials.push(mat);
      return mat;
    };

    const sharedFoliageMat = makeFoliageMat();
    const foliageLower = new THREE.InstancedMesh(
      this.getEnvGeo(`env:boughL:${chapter}`, () => createDeformedConiferBoughGeo(1.65, 2.55, 9, 11 + chapter * 3)),
      sharedFoliageMat,
      treePositions.length,
    );
    const foliageMid = new THREE.InstancedMesh(
      this.getEnvGeo(`env:boughM:${chapter}`, () => createDeformedConiferBoughGeo(1.28, 2.2, 9, 23 + chapter * 5)),
      sharedFoliageMat,
      treePositions.length,
    );
    const foliageUpper = new THREE.InstancedMesh(
      this.getEnvGeo(`env:boughU:${chapter}`, () => createDeformedConiferBoughGeo(0.88, 1.9, 8, 37 + chapter * 7)),
      sharedFoliageMat,
      treePositions.length,
    );
    trunkMesh.castShadow = this.settings.graphics === 'cinematic';
    foliageLower.castShadow = true;
    foliageMid.castShadow = false;
    foliageUpper.castShadow = true;

    for (let idx = 0; idx < treePositions.length; idx++) {
      const tp = treePositions[idx];
      const gy = groundHeightAt(tp.x, tp.z, chapter);
      const rotY = rand() * Math.PI * 2;
      _dummy.position.set(tp.x, gy + 1.35 * tp.scale, tp.z);
      _dummy.rotation.set(0, rotY, 0);
      _dummy.scale.setScalar(tp.scale);
      _dummy.updateMatrix();
      trunkMesh.setMatrixAt(idx, _dummy.matrix);

      _dummy.position.set(tp.x, gy + 2.85 * tp.scale, tp.z);
      _dummy.updateMatrix();
      foliageLower.setMatrixAt(idx, _dummy.matrix);

      _dummy.position.set(tp.x, gy + 4.1 * tp.scale, tp.z);
      _dummy.rotation.set(0, rotY + 0.7, 0);
      _dummy.updateMatrix();
      foliageMid.setMatrixAt(idx, _dummy.matrix);

      _dummy.position.set(tp.x, gy + 5.2 * tp.scale, tp.z);
      _dummy.rotation.set(0, rotY + 1.4, 0);
      _dummy.updateMatrix();
      foliageUpper.setMatrixAt(idx, _dummy.matrix);

      const tint = 0.72 + rand() * 0.35;
      _color.setRGB(pal.treeLowerRgb[0] * tint, pal.treeLowerRgb[1] * tint, pal.treeLowerRgb[2] * tint);
      foliageLower.setColorAt(idx, _color);
      _color.setRGB(pal.treeMidRgb[0] * tint, pal.treeMidRgb[1] * tint, pal.treeMidRgb[2] * tint);
      foliageMid.setColorAt(idx, _color);
      _color.setRGB(pal.treeUpperRgb[0] * tint, pal.treeUpperRgb[1] * tint, pal.treeUpperRgb[2] * tint);
      foliageUpper.setColorAt(idx, _color);
    }
    trunkMesh.computeBoundingSphere();
    foliageLower.computeBoundingSphere();
    foliageMid.computeBoundingSphere();
    foliageUpper.computeBoundingSphere();
    this.environmentGroup.add(trunkMesh, foliageLower, foliageMid, foliageUpper);

    // 6. Instanced Boulders outside clearings & warpath
    const boulderCoords: Array<{ x: number; z: number; sc: number }> = [];
    const boulderSpan = bounds.playableHalfSize + 4;
    for (let i = 0; i < 185 && boulderCoords.length < 96; i++) {
      const a = (i / 185) * Math.PI * 2 + rand() * 0.3;
      const dist = 16 + rand() * (boulderSpan - 12);
      const rx = Math.cos(a) * dist;
      const rz = Math.sin(a) * dist;
      if (isClearZone(rx, rz)) continue;
      boulderCoords.push({ x: rx, z: rz, sc: 0.68 + rand() * 1.05 });
    }
    const rockMat = new THREE.MeshStandardMaterial({
      color: pal.rockTint,
      map: this.textures.stoneMap,
      normalMap: this.textures.stoneNormal,
      roughness: chapter === 2 ? 0.78 : 0.9,
      metalness: 0.05,
      envMapIntensity: 0.25,
    });
    this.textures.bindKtx2Slot('stoneMap', rockMat, { srgb: true, repeatX: 2, repeatY: 2 });
    const rockMesh = new THREE.InstancedMesh(
      this.getEnvGeo('env:boulder', () => new THREE.DodecahedronGeometry(0.88, 0)),
      rockMat,
      boulderCoords.length,
    );
    rockMesh.castShadow = true;
    rockMesh.receiveShadow = true;
    for (let i = 0; i < boulderCoords.length; i++) {
      const b = boulderCoords[i];
      const ry = groundHeightAt(b.x, b.z, chapter);
      _dummy.position.set(b.x, ry + 0.34 * b.sc, b.z);
      _dummy.rotation.set(rand(), rand(), rand());
      _dummy.scale.set(b.sc * 1.25, b.sc * 0.78, b.sc);
      _dummy.updateMatrix();
      rockMesh.setMatrixAt(i, _dummy.matrix);
    }
    rockMesh.computeBoundingSphere();
    this.environmentGroup.add(rockMesh);

    // 7. Instanced 3D Multi-Frond Forest Undergrowth Ferns / Ice Shrubs / Scorched Bushes
    const fernSpots: Array<{ x: number; z: number; sc: number }> = [];
    const foliageSpan = bounds.playableHalfSize * 1.96;
    for (let i = 0; i < 180; i++) {
      const fx = (rand() - 0.5) * foliageSpan;
      const fz = (rand() - 0.5) * foliageSpan;
      const dxD = fx - layout.detinets.x;
      const dzD = fz - layout.detinets.z;
      if (dxD * dxD + dzD * dzD < 90.25) continue;
      let nearMono = false;
      for (let mi = 0; mi < layout.monoliths.length; mi++) {
        const dxM = fx - layout.monoliths[mi].x;
        const dzM = fz - layout.monoliths[mi].z;
        if (dxM * dxM + dzM * dzM < 42.25) {
          nearMono = true;
          break;
        }
      }
      if (nearMono) continue;
      if (getRiverDistance(chapter, fx, fz) < 4.0) continue;
      fernSpots.push({ x: fx, z: fz, sc: 0.65 + rand() * 0.65 });
    }
    const fernMesh = new THREE.InstancedMesh(
      this.getEnvGeo('env:fern', () => createFernClumpGeo()),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.92,
        metalness: 0.01,
        envMapIntensity: 0.18,
        side: THREE.DoubleSide,
      }),
      fernSpots.length,
    );
    for (let idx = 0; idx < fernSpots.length; idx++) {
      const fs = fernSpots[idx];
      const gy = groundHeightAt(fs.x, fs.z, chapter);
      _dummy.position.set(fs.x, gy, fs.z);
      _dummy.rotation.set(0, rand() * Math.PI * 2, 0);
      _dummy.scale.set(fs.sc, fs.sc * 1.15, fs.sc);
      _dummy.updateMatrix();
      fernMesh.setMatrixAt(idx, _dummy.matrix);
      const t = 0.6 + rand() * 0.4;
      _color.setRGB(pal.fernRgb[0] * t, pal.fernRgb[1] * t, pal.fernRgb[2] * t);
      fernMesh.setColorAt(idx, _color);
    }
    fernMesh.instanceMatrix.needsUpdate = true;
    if (fernMesh.instanceColor) fernMesh.instanceColor.needsUpdate = true;
    fernMesh.computeBoundingSphere();
    this.environmentGroup.add(fernMesh);

    // 7b. Instanced Multi-Blade Wind-Swaying Riverbank Sedge & Reed Tufts along banks
    const reedSpots: Array<{ x: number; z: number; sc: number; tilt: number }> = [];
    const reedSpan = bounds.mapHalfSize * 1.95;
    for (let i = 0; i < 300 && reedSpots.length < 135; i++) {
      const rx = (rand() - 0.5) * reedSpan;
      const rz = (rand() - 0.5) * reedSpan;
      const rDist = getRiverDistance(chapter, rx, rz);
      if (rDist < 2.7 || rDist > 5.2) continue;
      let nearBridge = false;
      for (let bi = 0; bi < layout.bridges.length; bi++) {
        const dxB = rx - layout.bridges[bi].x;
        const dzB = rz - layout.bridges[bi].z;
        if (dxB * dxB + dzB * dzB < 29.16) {
          nearBridge = true;
          break;
        }
      }
      if (nearBridge) continue;
      const dxD = rx - layout.detinets.x;
      const dzD = rz - layout.detinets.z;
      if (dxD * dxD + dzD * dzD < 90.25) continue;
      const gy = groundHeightAt(rx, rz, chapter);
      if (gy < -0.04) continue;
      reedSpots.push({ x: rx, z: rz, sc: 0.7 + rand() * 0.5, tilt: (rand() - 0.5) * 0.14 });
    }
    if (reedSpots.length > 0) {
      const reedGeo = this.getEnvGeo('env:reedBlades', () => {
        const bladePositions: number[] = [];
        for (let b = 0; b < 7; b++) {
          const a = (b / 7) * Math.PI * 2 + (b % 2) * 0.25;
          const ox = Math.cos(a) * 0.14;
          const oz = Math.sin(a) * 0.14;
          const leanX = Math.cos(a) * (0.22 + (b % 3) * 0.06);
          const leanZ = Math.sin(a) * (0.22 + (b % 3) * 0.06);
          const h = 0.62 + (b % 3) * 0.14;
          const w = 0.042;
          const px = -Math.sin(a) * w;
          const pz = Math.cos(a) * w;
          bladePositions.push(
            ox - px, 0, oz - pz,
            ox + px, 0, oz + pz,
            ox + leanX, h, oz + leanZ,
          );
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(bladePositions, 3));
        g.computeVertexNormals();
        return g;
      });
      const reedMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.92,
        metalness: 0.01,
        envMapIntensity: 0.14,
        side: THREE.DoubleSide,
      });
      reedMat.customProgramCacheKey = () => 'nav-reed-sway-v1';
      reedMat.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = { value: 0 };
        reedMat.userData.shader = shader;
        shader.vertexShader = shader.vertexShader
          .replace(
            '#include <common>',
            `#include <common>
             uniform float uTime;`,
          )
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
             float rSway = sin(uTime * 1.9 + position.y * 1.4) * max(0.0, position.y) * 0.075;
             transformed.x += rSway;`,
          );
      };
      this.foliageMaterials.push(reedMat);
      const reedMesh = new THREE.InstancedMesh(reedGeo, reedMat, reedSpots.length);
      const baseReedRgb: [number, number, number] =
        chapter === 2 ? [0.28, 0.38, 0.42] : chapter === 3 ? [0.34, 0.25, 0.19] : [0.18, 0.34, 0.18];
      for (let idx = 0; idx < reedSpots.length; idx++) {
        const rs = reedSpots[idx];
        const gy = groundHeightAt(rs.x, rs.z, chapter);
        _dummy.position.set(rs.x, gy - 0.03, rs.z);
        _dummy.rotation.set(rs.tilt, rand() * Math.PI * 2, -rs.tilt);
        _dummy.scale.setScalar(rs.sc);
        _dummy.updateMatrix();
        reedMesh.setMatrixAt(idx, _dummy.matrix);
        const shade = 0.72 + rand() * 0.36;
        _color.setRGB(baseReedRgb[0] * shade, baseReedRgb[1] * shade, baseReedRgb[2] * shade);
        reedMesh.setColorAt(idx, _color);
      }
      reedMesh.instanceMatrix.needsUpdate = true;
      if (reedMesh.instanceColor) reedMesh.instanceColor.needsUpdate = true;
      reedMesh.computeBoundingSphere();
      this.environmentGroup.add(reedMesh);
    }

    // 7c. Instanced Single-Draw-Call Biome Ground Scatter (Wildflowers / Ice Shards / Ember Spikes / Swamp Spores)
    const scatterSpots: Array<{ x: number; z: number; sc: number; ry: number; rx: number; rz: number }> = [];
    const scatterSpan = bounds.playableHalfSize * 2;
    for (let i = 0; i < 360 && scatterSpots.length < 200; i++) {
      const sx = (rand() - 0.5) * scatterSpan;
      const sz = (rand() - 0.5) * scatterSpan;
      const dxD = sx - layout.detinets.x;
      const dzD = sz - layout.detinets.z;
      if (dxD * dxD + dzD * dzD < 81) continue;
      let nearMono = false;
      for (let mi = 0; mi < layout.monoliths.length; mi++) {
        const dxM = sx - layout.monoliths[mi].x;
        const dzM = sz - layout.monoliths[mi].z;
        if (dxM * dxM + dzM * dzM < 36) {
          nearMono = true;
          break;
        }
      }
      if (nearMono) continue;
      if (getRiverDistance(chapter, sx, sz) < 3.4) continue;
      if (getRoadDistance(chapter, sx, sz) < 2.2) continue;
      scatterSpots.push({
        x: sx,
        z: sz,
        sc: 0.72 + rand() * 0.78,
        ry: rand() * Math.PI * 2,
        rx: (rand() - 0.5) * 0.24,
        rz: (rand() - 0.5) * 0.24,
      });
    }
    if (scatterSpots.length > 0) {
      const isCavern = chapter >= 13;
      const scatterGeo = this.getEnvGeo(`env:scatter:${chapter}`, () =>
        chapter === 2 || isCavern
          ? new THREE.OctahedronGeometry(0.14, 0)
          : chapter === 3
            ? new THREE.DodecahedronGeometry(0.13, 0)
            : chapter === 4
              ? new THREE.OctahedronGeometry(0.13, 0)
              : new THREE.DodecahedronGeometry(0.11, 0),
      );
      const scatterMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: chapter === 2 || isCavern ? 0.26 : chapter === 3 ? 0.58 : 0.88,
        metalness: chapter === 2 || isCavern ? 0.18 : 0.04,
        emissive:
          isCavern
            ? new THREE.Color(0x165e64)
            : chapter === 2
              ? new THREE.Color(0x1b4f6e)
              : chapter === 3
                ? new THREE.Color(0x521608)
                : chapter === 4
                  ? new THREE.Color(0x164a32)
                  : new THREE.Color(0x111a0b),
        emissiveIntensity: chapter === 1 ? 0.08 : isCavern ? 0.45 : 0.4,
        envMapIntensity: 0.25,
      });
      const scatterInst = new THREE.InstancedMesh(scatterGeo, scatterMat, scatterSpots.length);
      for (let idx = 0; idx < scatterSpots.length; idx++) {
        const sp = scatterSpots[idx];
        const gy = groundHeightAt(sp.x, sp.z, chapter);
        const yStretch = chapter === 2 || chapter === 3 || isCavern ? sp.sc * 2.1 : sp.sc * 0.62;
        _dummy.position.set(sp.x, gy + 0.04 * sp.sc, sp.z);
        _dummy.rotation.set(sp.rx, sp.ry, sp.rz);
        _dummy.scale.set(sp.sc, yStretch, sp.sc);
        _dummy.updateMatrix();
        scatterInst.setMatrixAt(idx, _dummy.matrix);
        const t = 0.72 + rand() * 0.34;
        if (isCavern) {
          _color.setRGB(0.28 * t, 0.78 * t, 0.85 * t);
        } else if (chapter === 2) {
          _color.setRGB(0.55 * t, 0.82 * t, 0.98 * t);
        } else if (chapter === 3) {
          _color.setRGB(0.68 * t, 0.26 * t, 0.14 * t);
        } else if (chapter === 4) {
          _color.setRGB(0.32 * t, 0.78 * t, 0.56 * t);
        } else {
          const isWildflower = idx % 4 === 0;
          if (isWildflower) {
            _color.setRGB(0.64 * t, 0.52 * t, 0.24 * t);
          } else {
            _color.setRGB(0.24 * t, 0.42 * t, 0.2 * t);
          }
        }
        scatterInst.setColorAt(idx, _color);
      }
      scatterInst.instanceMatrix.needsUpdate = true;
      if (scatterInst.instanceColor) scatterInst.instanceColor.needsUpdate = true;
      scatterInst.computeBoundingSphere();
      this.environmentGroup.add(scatterInst);
    }

    // 8. Atmospheric Drifting Mist & Subtle Volumetric Sun-Shafts
    const mistGeo = this.getEnvGeo('env:mist', () => {
      const mg = new THREE.PlaneGeometry(14, 14);
      mg.rotateX(-Math.PI / 2);
      return mg;
    });
    for (let idx = 0; idx < layout.mistLocations.length; idx++) {
      const m = layout.mistLocations[idx];
      const mat = new THREE.MeshBasicMaterial({
        map: this.textures.mistTex,
        color: m.isMonolith ? pal.mistMonolithColor : pal.mistColor,
        transparent: true,
        opacity: m.op,
        depthWrite: false,
      });
      const plane = new THREE.Mesh(mistGeo, mat);
      plane.position.set(m.x, 0.28 + idx * 0.05, m.z);
      plane.renderOrder = 2;
      this.environmentGroup.add(plane);
      this.mistMeshes.push({ mesh: plane, baseX: m.x, baseZ: m.z, speed: m.sp, phase: idx * 1.4 });
    }

    const shaftGeo = this.getEnvGeo('env:shaft', () => new THREE.ConeGeometry(5.5, 22, 16, 1, true));
    const shaftMat = new THREE.MeshBasicMaterial({
      color: pal.sunShaftColor,
      transparent: true,
      opacity: 0.028,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    for (const pt of [
      { x: layout.detinets.x + 2, z: layout.detinets.z - 1 },
      { x: layout.kapishche.x, z: layout.kapishche.z + 1 },
    ]) {
      const shaft = new THREE.Mesh(shaftGeo, shaftMat);
      shaft.position.set(pt.x + 4, 8.5, pt.z + 3);
      shaft.rotation.set(0.32, 0, 0.38);
      shaft.renderOrder = 3;
      this.environmentGroup.add(shaft);
      this.sunShafts.push(shaft);
    }

    // 9. Distant Craggy Mountain Ridge framing horizon with snow/ember altitude gradient
    const mountainGeo = this.getEnvGeo(`env:mountain:${chapter}`, () => {
      const mg = new THREE.ConeGeometry(8.5, 19, 6);
      const mPos = mg.attributes.position;
      const mCols = new Float32Array(mPos.count * 3);
      for (let i = 0; i < mPos.count; i++) {
        const hNorm = Math.max(0, (mPos.getY(i) + 9.5) / 19);
        if (chapter === 2) {
          const cap = Math.max(0, (hNorm - 0.42) / 0.58);
          mCols[i * 3] = 0.55 + cap * 0.45;
          mCols[i * 3 + 1] = 0.62 + cap * 0.38;
          mCols[i * 3 + 2] = 0.72 + cap * 0.28;
        } else if (chapter === 3) {
          const emberBase = Math.max(0, 1 - hNorm * 1.9);
          mCols[i * 3] = 0.72 + emberBase * 0.5;
          mCols[i * 3 + 1] = 0.55 + emberBase * 0.14;
          mCols[i * 3 + 2] = 0.55;
        } else {
          const frost = Math.max(0, (hNorm - 0.62) / 0.38);
          mCols[i * 3] = 0.58 + frost * 0.34;
          mCols[i * 3 + 1] = 0.62 + frost * 0.32;
          mCols[i * 3 + 2] = 0.68 + frost * 0.3;
        }
      }
      mg.setAttribute('color', new THREE.BufferAttribute(mCols, 3));
      return mg;
    });
    const mountainMat = new THREE.MeshStandardMaterial({
      color: pal.mountainColor,
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.04,
      envMapIntensity: 0.22,
    });
    const peakCount = 42;
    const mountainInst = new THREE.InstancedMesh(mountainGeo, mountainMat, peakCount);
    const mountainBaseDist = Math.max(112, bounds.mapHalfSize * 1.82);
    for (let i = 0; i < peakCount; i++) {
      const a = (i / peakCount) * Math.PI * 2 + 0.12 + chapter * 0.2;
      const dist = mountainBaseDist + (i % 4) * 8.5;
      const sc = 0.95 + ((i * 7) % 5) * 0.26;
      _dummy.position.set(Math.cos(a) * dist, 6.2 * sc, Math.sin(a) * dist);
      _dummy.rotation.set(0, a * 1.7, 0);
      _dummy.scale.set(sc * 1.55, sc * 1.15, sc * 1.3);
      _dummy.updateMatrix();
      mountainInst.setMatrixAt(i, _dummy.matrix);
    }
    mountainInst.instanceMatrix.needsUpdate = true;
    mountainInst.computeBoundingSphere();
    this.environmentGroup.add(mountainInst);

    // 9b. Expanded Outer Horizon Pine Belt (InstancedMesh, zero shadow cost) & THREE.LOD Frontier Megaliths
    const outerPineCount = 136;
    const outerPineGeo = this.getEnvGeo('env:outerPine', () => new THREE.ConeGeometry(1.55, 5.4, 6));
    const outerPineInst = new THREE.InstancedMesh(outerPineGeo, sharedFoliageMat, outerPineCount);
    const outerPineStart = bounds.mapHalfSize + 18;
    for (let i = 0; i < outerPineCount; i++) {
      const a = (i / outerPineCount) * Math.PI * 2 + rand() * 0.14;
      const dist = outerPineStart + rand() * 36;
      const px = Math.cos(a) * dist;
      const pz = Math.sin(a) * dist;
      const gy = groundHeightAt(px, pz, chapter);
      const sc = 1.05 + rand() * 0.7;
      _dummy.position.set(px, gy + 2.5 * sc, pz);
      _dummy.rotation.set(0, rand() * Math.PI * 2, 0);
      _dummy.scale.setScalar(sc);
      _dummy.updateMatrix();
      outerPineInst.setMatrixAt(i, _dummy.matrix);
      const tint = 0.65 + rand() * 0.35;
      _color.setRGB(pal.treeMidRgb[0] * tint, pal.treeMidRgb[1] * tint, pal.treeMidRgb[2] * tint);
      outerPineInst.setColorAt(i, _color);
    }
    outerPineInst.instanceMatrix.needsUpdate = true;
    if (outerPineInst.instanceColor) outerPineInst.instanceColor.needsUpdate = true;
    outerPineInst.computeBoundingSphere();
    this.environmentGroup.add(outerPineInst);

    const dolmenBaseGeo = this.getEnvGeo('env:dolmenBaseV2', buildDolmenMenhirPillarsGeo);
    const dolmenCapGeo = this.getEnvGeo('env:dolmenCapV2', buildDolmenKeystoneLintelGeo);
    const dolmenCrystalGeo = this.getEnvGeo('env:dolmenCrystalV2', buildDolmenSealCrystalGeo);
    const dolmenProxyGeo = this.getEnvGeo('env:dolmenProxyV2', buildDolmenProxyGeo);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.42;
      const dDist = Math.max(bounds.mapHalfSize + 12, 68);
      const dx = Math.cos(a) * dDist;
      const dz = Math.sin(a) * dDist;
      if (getRiverDistance(chapter, dx, dz) < 6) continue;
      const gy = groundHeightAt(dx, dz, chapter);
      const lod = new THREE.LOD();
      lod.position.set(dx, gy, dz);
      lod.rotation.y = Math.atan2(-dx, -dz);

      const hi = new THREE.Group();
      const pillar = new THREE.Mesh(dolmenBaseGeo, rockMat);
      const cap = new THREE.Mesh(dolmenCapGeo, this.palette.stone);
      cap.position.y = 4.35;
      const runeGem = new THREE.Mesh(
        dolmenCrystalGeo,
        chapter === 3 ? this.palette.emberCore : this.palette.runeCyan,
      );
      runeGem.position.y = 2.55;
      hi.add(pillar, cap, runeGem);
      this.archRunes.push(runeGem);

      const lo = new THREE.Mesh(dolmenProxyGeo, rockMat);

      lod.addLevel(hi, 0);
      lod.addLevel(lo, 68);
      this.environmentGroup.add(lod);
    }

    // 10. Sacred Slavic Zbruch Totems, Runic Stone Arch & Campfires
    for (const ts of layout.totemSpots) {
      const totem = buildSlavicTotemProp(this.palette);
      totem.position.set(ts.x, groundHeightAt(ts.x, ts.z, chapter), ts.z);
      totem.rotation.y = ts.ry;
      const sunRing = totem.getObjectByName('totem_sun_ring');
      if (sunRing instanceof THREE.Mesh) this.totemSunRings.push(sunRing);
      const tFlame = totem.getObjectByName('totem_flame');
      if (tFlame) this.totemFlames.push(tFlame);
      this.environmentGroup.add(totem);
    }

    const arch = buildRunicArchProp(this.palette);
    arch.position.set(layout.archSpot.x, groundHeightAt(layout.archSpot.x, layout.archSpot.z, chapter), layout.archSpot.z);
    arch.rotation.y = layout.archSpot.ry;
    arch.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.name === 'arch_rune') {
        this.archRunes.push(obj);
      }
    });
    this.environmentGroup.add(arch);

    for (const cs of layout.campfireSpots) {
      const cf = buildCampfireProp(this.palette);
      cf.group.position.set(cs.x, groundHeightAt(cs.x, cs.z, chapter), cs.z);
      this.environmentGroup.add(cf.group);
      this.campfireFlames.push({ flame: cf.flame, phase: cs.phase, x: cs.x, z: cs.z });
    }

    // 11. Circling Dark Forest Ravens over the Wilds
    const ravenBodyGeo = this.getEnvGeo('env:ravenBody', () => {
      const rg = new THREE.ConeGeometry(0.11, 0.48, 5);
      rg.rotateX(Math.PI / 2);
      return rg;
    });
    const wingGeo = this.getEnvGeo('env:ravenWing', () => {
      const ws = new THREE.Shape();
      ws.moveTo(-0.22, -0.07);
      ws.quadraticCurveTo(0.0, 0.1, 0.24, 0.04);
      ws.lineTo(0.2, -0.09);
      ws.lineTo(0.06, -0.05);
      ws.lineTo(-0.04, -0.1);
      ws.lineTo(-0.22, -0.07);
      const wg = new THREE.ExtrudeGeometry(ws, { depth: 0.016, bevelEnabled: false, curveSegments: 6 });
      wg.rotateX(Math.PI / 2);
      wg.computeVertexNormals();
      return wg;
    });
    for (const rc of layout.ravenCenters) {
      const group = new THREE.Group();
      const body = new THREE.Mesh(ravenBodyGeo, this.palette.obsidian);
      group.add(body);
      const leftWing = new THREE.Mesh(wingGeo, this.palette.obsidian);
      leftWing.scale.x = -1;
      leftWing.position.set(-0.21, 0.02, 0);
      group.add(leftWing);
      const rightWing = new THREE.Mesh(wingGeo, this.palette.obsidian);
      rightWing.position.set(0.21, 0.02, 0);
      group.add(rightWing);
      this.environmentGroup.add(group);
      this.ravens.push({
        group,
        leftWing,
        rightWing,
        ...rc,
        homeCx: rc.cx,
        homeCz: rc.cz,
        scatterTimer: 0,
      });
    }

    const showDetails = this.settings.graphics !== 'low';
    for (const s of this.sunShafts) s.visible = showDetails;
    for (const m of this.mistMeshes) m.mesh.visible = showDetails;
    for (const rv of this.ravens) rv.group.visible = showDetails;
  }

  private buildFogOverlay(): void {
    const span = MAP_HALF_SIZE * 2;
    const fogGeo = new THREE.PlaneGeometry(span, span, 64, 64);
    fogGeo.rotateX(-Math.PI / 2);
    const pos = fogGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const gy = groundHeightAt(vx, vz, 1);
      pos.setY(i, Math.max(-0.18, gy) + 0.35);
    }

    this.fogTexture = new THREE.DataTexture(
      this.fogTexData,
      FOG_GRID_SIZE,
      FOG_GRID_SIZE,
      THREE.RGBAFormat,
    );
    this.fogTexture.magFilter = THREE.LinearFilter;
    this.fogTexture.minFilter = THREE.LinearFilter;
    this.fogTexture.wrapS = THREE.ClampToEdgeWrapping;
    this.fogTexture.wrapT = THREE.ClampToEdgeWrapping;
    this.fogTexture.needsUpdate = true;

    const fogMat = new THREE.MeshBasicMaterial({
      map: this.fogTexture,
      transparent: true,
      depthWrite: false,
    });
    this.fogOverlayMesh = new THREE.Mesh(fogGeo, fogMat);
    this.fogOverlayMesh.renderOrder = 4;
    this.scene.add(this.fogOverlayMesh);
  }

  private buildPlacementGhost(): void {
    this.buildPreviewGroup = new THREE.Group();
    this.buildPreviewGroup.visible = false;

    this.buildPreviewRing = new THREE.Mesh(
      buildPlacementRingGeo(),
      new THREE.MeshBasicMaterial({
        color: 0x52f28e,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.buildPreviewRing.rotation.x = -Math.PI / 2;
    this.buildPreviewRing.position.y = 0.08;
    this.buildPreviewGroup.add(this.buildPreviewRing);

    this.buildPreviewBody = new THREE.Mesh(
      buildPlacementSilhouetteGeo(),
      new THREE.MeshBasicMaterial({
        color: 0x52f28e,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      }),
    );
    this.buildPreviewBody.position.y = 0;
    this.buildPreviewGroup.add(this.buildPreviewBody);
    this.scene.add(this.buildPreviewGroup);
  }

  private buildRallyMarker(): void {
    this.rallyMarkerGroup = new THREE.Group();
    this.rallyMarkerGroup.visible = false;

    this.rallyRingMesh = new THREE.Mesh(
      buildRallyCompassRingGeo(),
      new THREE.MeshBasicMaterial({
        color: 0xf2d085,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.rallyRingMesh.rotation.x = -Math.PI / 2;
    this.rallyRingMesh.position.y = 0.07;
    this.rallyMarkerGroup.add(this.rallyRingMesh);

    const poleProfile = [
      new THREE.Vector2(0.11, 0.0),
      new THREE.Vector2(0.085, 0.14),
      new THREE.Vector2(0.055, 0.28),
      new THREE.Vector2(0.052, 1.52),
      new THREE.Vector2(0.072, 1.58),
      new THREE.Vector2(0.05, 1.65),
      new THREE.Vector2(0.048, 2.28),
      new THREE.Vector2(0.075, 2.34),
      new THREE.Vector2(0.025, 2.40),
    ];
    const pole = new THREE.Mesh(new THREE.LatheGeometry(poleProfile, 10), this.palette.timber);
    this.rallyMarkerGroup.add(pole);

    const crescentShape = new THREE.Shape();
    crescentShape.absarc(0, 0.1, 0.16, Math.PI * 0.18, Math.PI * 0.82, false);
    crescentShape.absarc(0, 0.15, 0.11, Math.PI * 0.82, Math.PI * 0.18, true);
    const finialParts: THREE.BufferGeometry[] = [
      new THREE.ExtrudeGeometry(crescentShape, { depth: 0.024, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 1 }),
      new THREE.ConeGeometry(0.045, 0.24, 4),
    ];
    finialParts[0].translate(0, 2.36, -0.012);
    finialParts[1].translate(0, 2.52, 0);
    const finial = new THREE.Mesh(mergeSculptedParts(finialParts), this.palette.gold);
    this.rallyMarkerGroup.add(finial);

    this.rallyFlagMesh = new THREE.Mesh(
      buildRallyBannerFlagGeo(),
      new THREE.MeshStandardMaterial({
        color: 0xf4cc6c,
        emissive: 0xb8681c,
        emissiveIntensity: 0.9,
        roughness: 0.34,
        metalness: 0.22,
        side: THREE.DoubleSide,
      }),
    );
    this.rallyFlagMesh.position.set(0.04, 1.98, 0);
    this.rallyMarkerGroup.add(this.rallyFlagMesh);
    this.scene.add(this.rallyMarkerGroup);
  }

  private updateFogTexture(force = false): void {
    if (this.world.phase === 'title') {
      this.fogOverlayMesh.visible = false;
      return;
    }
    this.fogOverlayMesh.visible = true;
    if (!force && !this.fogDirty && this.fogUpdateAccum < 0.14) {
      return;
    }
    this.fogUpdateAccum = 0;
    this.fogDirty = false;
    const grid = this.world.fogGrid;
    const prev = this._lastUploadedFogGrid;
    if (force || this._lastFogGridRef !== grid) {
      this._lastFogGridRef = grid;
      prev.fill(255);
    }
    const tex32 = this.fogTexData32;
    const gridOk = grid.length === FOG_GRID_SIZE * FOG_GRID_SIZE;
    let anyChanged = false;
    for (let gz = 0; gz < FOG_GRID_SIZE; gz++) {
      const texRow = FOG_GRID_SIZE - 1 - gz;
      const srcRow = gz * FOG_GRID_SIZE;
      const dstRow = texRow * FOG_GRID_SIZE;
      for (let gx = 0; gx < FOG_GRID_SIZE; gx++) {
        const srcIdx = srcRow + gx;
        const val = gridOk ? grid[srcIdx] : (grid[srcIdx] ?? 0);
        if (prev[srcIdx] === val) continue;
        prev[srcIdx] = val;
        anyChanged = true;
        tex32[dstRow + gx] = val === 2 ? FOG_PX_VISIBLE : val === 1 ? FOG_PX_SHROUD : FOG_PX_HIDDEN;
      }
    }
    if (anyChanged) {
      this.fogTexture.needsUpdate = true;
    }
  }

  private getMapHalfSize(): number {
    return this.world?.mapHalfSize ?? getChapterBounds(this.world?.chapter ?? 1).mapHalfSize;
  }

  private getActiveHeroKind(): UnitKind {
    const units = this.world.units;
    const sel = this.world.selectedUnitIds;
    const isMirror = this.world.campaignTrack === 'mirror';
    if (sel.length > 0) {
      const selSet = this._selectedUnitIdSet;
      selSet.clear();
      for (let i = 0; i < sel.length; i++) selSet.add(sel[i]);
      for (let i = 0, len = units.length; i < len; i++) {
        const u = units[i];
        if (!u.dead && selSet.has(u.id)) {
          if (
            u.faction === 'player' &&
            (UNIT_STATS[u.kind].isHero || (isMirror && (u.kind === 'boss_leshy' || u.kind === 'boss_kikimora_pepelnaya')))
          ) {
            return u.kind;
          }
          break;
        }
      }
    }
    for (let i = 0, len = units.length; i < len; i++) {
      const u = units[i];
      if (
        !u.dead &&
        u.faction === 'player' &&
        (UNIT_STATS[u.kind].isHero || (isMirror && (u.kind === 'boss_leshy' || u.kind === 'boss_kikimora_pepelnaya')))
      ) {
        return u.kind;
      }
    }
    return isMirror ? 'boss_leshy' : 'voivode';
  }

  private bindEvents(): void {
    const canvas = this.renderer.domElement;

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    canvas.addEventListener('webglcontextlost', onContextLost);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      audioEngine.unlockAndStartMusic();
      this.keysHeld.add(e.code);

      if (this.world.phase !== 'playing') return;

      if (e.ctrlKey || e.metaKey) {
        const slot = e.code === 'Digit1' ? 1 : e.code === 'Digit2' ? 2 : e.code === 'Digit3' ? 3 : null;
        if (slot) {
          e.preventDefault();
          this.handleGroupSlot(slot, true);
          return;
        }
      }

      const kb = this.settings.keyBindings;
      const activeHero = this.getActiveHeroKind();
      const activeHeroAbilities =
        this.world.heroAbilitiesByKind?.[activeHero] ??
        (activeHero === 'vedunya' ? this.world.hero2Abilities : this.world.abilities);
      if (e.code === kb.heroJump) {
        e.preventDefault();
        this.triggerHeroLeap();
      } else if (e.code === kb.abilityQ) {
        const abId = activeHeroAbilities?.[0]?.id ?? (activeHero === 'vedunya' ? 'frost_nova' : 'thunder_clap');
        this.triggerAbility(abId);
      } else if (e.code === kb.abilityW) {
        const abId = activeHeroAbilities?.[1]?.id ?? (activeHero === 'vedunya' ? 'summon_wolf' : 'war_cry');
        this.triggerAbility(abId);
      } else if (e.code === kb.abilityE) {
        const abId = activeHeroAbilities?.[2]?.id ?? (activeHero === 'vedunya' ? 'ancestral_mend' : 'sunfire');
        this.triggerAbility(abId);
      } else if (e.code === kb.cmdAttack) {
        this.setCommandMode('attack');
      } else if (e.code === kb.cmdMove && !e.shiftKey) {
        this.setCommandMode('move');
      } else if (e.code === kb.cmdStop) {
        this.stopSelected();
      } else if (e.code === kb.selectHero) {
        e.preventDefault();
        this.selectHero();
      } else if (e.code === kb.selectHero2) {
        e.preventDefault();
        this.selectHero2();
      } else if (e.code === kb.selectArmy) {
        if (!this.tryRecallGroup(1)) {
          this.selectAllCombatUnits();
        }
      } else if (e.code === kb.selectBarracks) {
        if (!this.tryRecallGroup(2)) {
          this.selectBuildingByKind('kazarma');
        }
      } else if (e.code === kb.selectStronghold) {
        if (!this.tryRecallGroup(3)) {
          this.selectBuildingByKind('detinets');
        }
      } else if (e.code === 'Escape') {
        if (this.world.commandMode !== 'normal') {
          this.world.commandMode = 'normal';
          this.world.pendingBuildKind = null;
          this.emitHudSnapshot();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      this.keysHeld.delete(e.code);
    };

    const onBlur = () => {
      this.keysHeld.clear();
      this.draggingBox = false;
      this.middleDragging = false;
      this.rightDraggingRotate = false;
      this.activeTouches.clear();
      this.onBoxSelectUpdate({ active: false, x1: 0, y1: 0, x2: 0, y2: 0 });
    };

    const onPointerDown = (e: PointerEvent) => {
      audioEngine.unlockAndStartMusic();
      if (this.world.phase === 'title') {
        if (e.button === 0 && this.titleTransitionTimer <= 0) {
          const hero = getHero(this.world);
          if (hero) {
            const hit = this.raycastGround(e.clientX, e.clientY);
            const rect = canvas.getBoundingClientRect();
            _projVec.set(hero.x, groundHeightAt(hero.x, hero.z, this.world.chapter) + 1.1, hero.z);
            _projVec.project(this.camera);
            const screenX = rect.left + ((_projVec.x + 1) / 2) * rect.width;
            const screenY = rect.top + ((-_projVec.y + 1) / 2) * rect.height;
            const sdx = e.clientX - screenX;
            const sdy = e.clientY - screenY;
            const nearScreen = sdx * sdx + sdy * sdy <= 78 * 78;
            let nearGround = false;
            if (hit) {
              const gdx = hit.x - hero.x;
              const gdz = hit.z - hero.z;
              nearGround = gdx * gdx + gdz * gdz <= 2.8 * 2.8;
            }
            if (nearScreen || nearGround) {
              this.titleHeroActionTimer = 1.05;
              const gy = groundHeightAt(hero.x, hero.z, this.world.chapter);
              this.particles.spawnBurst(hero.x, gy + 1.25, hero.z, 22, 0xffbe42, 5.4, 1.05, 1.0, 0.72);
              this.spawnGroundRing(hero.x, hero.z, 0xf2d085, 0.45, 3.8, 0.6);
              audioEngine.playHeroSalute();
            }
          }
        }
        return;
      }
      if (this.world.phase !== 'playing') return;

      if (e.pointerType === 'touch') {
        this.activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (this.activeTouches.size === 1) {
          this.touchGestureStart = { x: e.clientX, y: e.clientY, moved: false, pinchDist: 0, wasPinch: false };
          this.lastPointerX = e.clientX;
          this.lastPointerY = e.clientY;
          this.boxStartX = e.clientX;
          this.boxStartY = e.clientY;
        } else if (this.activeTouches.size === 2) {
          this.touchGestureStart.pinchDist = this.getTwoTouchPinchDistance();
          this.touchGestureStart.wasPinch = true;
          this.onBoxSelectUpdate({ active: false, x1: 0, y1: 0, x2: 0, y2: 0 });
        }
        return;
      }

      if (e.button === 1 || (e.button === 0 && e.altKey)) {
        if (e.button === 1 && this.settings.keyBindings.mouseMiddle !== 'rotate_camera') {
          this.executeMouseAction(this.settings.keyBindings.mouseMiddle, e.clientX, e.clientY);
          return;
        }
        this.middleDragging = true;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        return;
      }

      if (e.button === 0) {
        if (this.world.commandMode === 'build' && this.world.pendingBuildKind) {
          const hit = this.raycastGround(e.clientX, e.clientY);
          if (hit) {
            const res = startBuildingConstruction(
              this.world,
              this.world.selectedUnitIds,
              this.world.pendingBuildKind,
              hit.x,
              hit.z,
            );
            if (res.ok) {
              this.spawnGroundRing(hit.x, hit.z, 0x52f28e, 0.5, BUILDING_STATS[this.world.pendingBuildKind].radius * 1.25, 0.55);
              audioEngine.playOrderAck();
              this.world.commandMode = 'normal';
              this.world.pendingBuildKind = null;
              this.emitHudSnapshot();
            } else {
              this.spawnGroundRing(hit.x, hit.z, 0xff492e, 0.4, 2.0, 0.4);
            }
          }
          return;
        }
        if (this.world.commandMode === 'jump') {
          const hit = this.raycastGround(e.clientX, e.clientY);
          if (hit) {
            this.triggerHeroLeap(hit.x, hit.z);
          }
          this.world.commandMode = 'normal';
          this.emitHudSnapshot();
          return;
        }
        if (this.world.commandMode === 'rally' && this.world.selectedBuildingId) {
          const hit = this.raycastGround(e.clientX, e.clientY);
          if (hit && setBuildingRallyPoint(this.world, this.world.selectedBuildingId, hit.x, hit.z)) {
            this.spawnGroundRing(hit.x, hit.z, 0xf2d085, 0.25, 1.45, 0.48);
            audioEngine.playOrderAck();
          }
          this.world.commandMode = 'normal';
          this.emitHudSnapshot();
          return;
        }
        if (this.world.commandMode === 'attack' || this.world.commandMode === 'move') {
          const hit = this.raycastGround(e.clientX, e.clientY);
          if (hit) {
            issueMoveOrder(
              this.world,
              this.world.selectedUnitIds,
              hit.x,
              hit.z,
              this.world.commandMode === 'attack',
            );
            this.spawnGroundRing(
              hit.x,
              hit.z,
              this.world.commandMode === 'attack' ? 0xe05246 : 0xe8b954,
              0.25,
              1.4,
              0.42,
            );
            audioEngine.playOrderAck();
          }
          this.world.commandMode = 'normal';
          this.emitHudSnapshot();
          return;
        }
        this.draggingBox = true;
        this.boxStartX = e.clientX;
        this.boxStartY = e.clientY;
        this.onBoxSelectUpdate({ active: false, x1: e.clientX, y1: e.clientY, x2: e.clientX, y2: e.clientY });
      } else if (e.button === 2) {
        if (this.world.commandMode === 'build') {
          this.world.commandMode = 'normal';
          this.world.pendingBuildKind = null;
          this.emitHudSnapshot();
          return;
        }
        const rightAction = this.settings.keyBindings.mouseRight;
        if (rightAction === 'rotate_camera') {
          this.rightDraggingRotate = true;
          this.lastPointerX = e.clientX;
          this.lastPointerY = e.clientY;
        } else {
          this.executeMouseAction(rightAction, e.clientX, e.clientY);
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (this.world.phase === 'playing' && this.world.commandMode === 'build') {
        const hit = this.raycastGroundFast(e.clientX, e.clientY);
        if (hit) {
          this.hoverWorldX = hit.x;
          this.hoverWorldZ = hit.z;
        }
      }

      if (e.pointerType === 'touch' && this.activeTouches.has(e.pointerId)) {
        this.activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (this.activeTouches.size === 2) {
          const d = this.getTwoTouchPinchDistance();
          const delta = d - this.touchGestureStart.pinchDist;
          this.touchGestureStart.pinchDist = d;
          this.camDistGoal = THREE.MathUtils.clamp(this.camDistGoal - delta * 0.045, 8.5, 38);
          return;
        }
        if (this.activeTouches.size === 1 && !this.touchGestureStart.wasPinch) {
          const moveDx = e.clientX - this.touchGestureStart.x;
          const moveDy = e.clientY - this.touchGestureStart.y;
          if (moveDx * moveDx + moveDy * moveDy > 100) {
            this.touchGestureStart.moved = true;
            if (this.touchMode === 'pc' && this.world.commandMode === 'normal') {
              this.onBoxSelectUpdate({
                active: true,
                x1: Math.min(this.boxStartX, e.clientX),
                y1: Math.min(this.boxStartY, e.clientY),
                x2: Math.max(this.boxStartX, e.clientX),
                y2: Math.max(this.boxStartY, e.clientY),
              });
            } else {
              const dx = e.clientX - this.lastPointerX;
              const dy = e.clientY - this.lastPointerY;
              const scale = this.camDist * 0.0022;
              const forwardX = -Math.sin(this.camYaw);
              const forwardZ = -Math.cos(this.camYaw);
              const rightX = Math.cos(this.camYaw);
              const rightZ = -Math.sin(this.camYaw);
              this.camGoalX -= (rightX * dx - forwardX * dy) * scale;
              this.camGoalZ -= (rightZ * dx - forwardZ * dy) * scale;
            }
          }
          this.lastPointerX = e.clientX;
          this.lastPointerY = e.clientY;
        }
        return;
      }

      if (this.middleDragging || this.rightDraggingRotate) {
        const dx = e.clientX - this.lastPointerX;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        this.camYawGoal -= dx * 0.006;
        return;
      }
      if (this.draggingBox) {
        const bdx = e.clientX - this.boxStartX;
        const bdy = e.clientY - this.boxStartY;
        this.onBoxSelectUpdate({
          active: bdx * bdx + bdy * bdy > 64,
          x1: Math.min(this.boxStartX, e.clientX),
          y1: Math.min(this.boxStartY, e.clientY),
          x2: Math.max(this.boxStartX, e.clientX),
          y2: Math.max(this.boxStartY, e.clientY),
        });
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        this.activeTouches.delete(e.pointerId);
        if (
          this.activeTouches.size === 0 &&
          this.touchGestureStart.moved &&
          !this.touchGestureStart.wasPinch &&
          this.touchMode === 'pc' &&
          this.world.phase === 'playing' &&
          this.world.commandMode === 'normal'
        ) {
          this.onBoxSelectUpdate({ active: false, x1: 0, y1: 0, x2: 0, y2: 0 });
          this.selectUnitsInBox(
            Math.min(this.boxStartX, e.clientX),
            Math.min(this.boxStartY, e.clientY),
            Math.max(this.boxStartX, e.clientX),
            Math.max(this.boxStartY, e.clientY),
          );
          return;
        }
        if (this.activeTouches.size === 0) {
          this.onBoxSelectUpdate({ active: false, x1: 0, y1: 0, x2: 0, y2: 0 });
        }
        if (
          this.activeTouches.size === 0 &&
          !this.touchGestureStart.moved &&
          !this.touchGestureStart.wasPinch &&
          this.world.phase === 'playing'
        ) {
          if (this.world.commandMode === 'build' && this.world.pendingBuildKind) {
            const hit = this.raycastGround(e.clientX, e.clientY);
            if (hit) {
              const res = startBuildingConstruction(
                this.world,
                this.world.selectedUnitIds,
                this.world.pendingBuildKind,
                hit.x,
                hit.z,
              );
              if (res.ok) {
                this.spawnGroundRing(hit.x, hit.z, 0x52f28e, 0.5, BUILDING_STATS[this.world.pendingBuildKind].radius * 1.25, 0.55);
                audioEngine.playOrderAck();
                this.world.commandMode = 'normal';
                this.world.pendingBuildKind = null;
                this.emitHudSnapshot();
              } else {
                this.spawnGroundRing(hit.x, hit.z, 0xff492e, 0.4, 2.0, 0.4);
              }
            }
          } else if (this.world.commandMode === 'jump') {
            const hit = this.raycastGround(e.clientX, e.clientY);
            if (hit) this.triggerHeroLeap(hit.x, hit.z);
            this.world.commandMode = 'normal';
            this.emitHudSnapshot();
          } else if (this.world.commandMode === 'rally' && this.world.selectedBuildingId) {
            const hit = this.raycastGround(e.clientX, e.clientY);
            if (hit && setBuildingRallyPoint(this.world, this.world.selectedBuildingId, hit.x, hit.z)) {
              this.spawnGroundRing(hit.x, hit.z, 0xf2d085, 0.25, 1.45, 0.48);
              audioEngine.playOrderAck();
            }
            this.world.commandMode = 'normal';
            this.emitHudSnapshot();
          } else if (this.world.commandMode === 'attack' || this.world.commandMode === 'move') {
            const hit = this.raycastGround(e.clientX, e.clientY);
            if (hit) {
              issueMoveOrder(
                this.world,
                this.world.selectedUnitIds,
                hit.x,
                hit.z,
                this.world.commandMode === 'attack',
              );
              this.spawnGroundRing(hit.x, hit.z, this.world.commandMode === 'attack' ? 0xe05246 : 0xe8b954, 0.25, 1.4, 0.42);
              audioEngine.playOrderAck();
            }
            this.world.commandMode = 'normal';
            this.emitHudSnapshot();
          } else if (this.touchMode === 'pc') {
            this.handleSmartPcTouchTap(e.clientX, e.clientY);
          } else if (this.touchMode === 'jump') {
            const hit = this.raycastGround(e.clientX, e.clientY);
            if (hit) this.triggerHeroLeap(hit.x, hit.z);
          } else if (this.touchMode === 'order') {
            this.handleRightClickOrder(e.clientX, e.clientY);
          } else {
            this.handleLeftClickSelect(e.clientX, e.clientY, false);
          }
        }
        return;
      }

      if (this.middleDragging || this.rightDraggingRotate) {
        this.middleDragging = false;
        this.rightDraggingRotate = false;
        return;
      }
      if (!this.draggingBox || e.button !== 0) return;
      this.draggingBox = false;
      const dragDist = Math.hypot(e.clientX - this.boxStartX, e.clientY - this.boxStartY);
      this.onBoxSelectUpdate({ active: false, x1: 0, y1: 0, x2: 0, y2: 0 });

      if (dragDist > 8) {
        this.selectUnitsInBox(
          Math.min(this.boxStartX, e.clientX),
          Math.min(this.boxStartY, e.clientY),
          Math.max(this.boxStartX, e.clientX),
          Math.max(this.boxStartY, e.clientY),
        );
      } else {
        this.handleLeftClickSelect(e.clientX, e.clientY, e.shiftKey);
      }
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    const onWheel = (e: WheelEvent) => {
      if (this.world.phase !== 'playing') return;
      e.preventDefault();
      this.camDistGoal = THREE.MathUtils.clamp(this.camDistGoal + e.deltaY * 0.015, 8.5, 38);
    };

    const onResize = () => {
      this.syncViewportSize(true);
    };
    const onFullscreenResize = () => {
      window.requestAnimationFrame(() => this.syncViewportSize(true));
    };
    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            this.syncViewportSize(true);
          })
        : null;
    resizeObserver?.observe(this.container);
    this.updateCanvasRect();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    window.addEventListener('resize', onResize);
    document.addEventListener('fullscreenchange', onFullscreenResize);
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('contextmenu', onContextMenu);
    canvas.addEventListener('wheel', onWheel, { passive: false });

    this.cleanupListeners = () => {
      resizeObserver?.disconnect();
      canvas.removeEventListener('webglcontextlost', onContextLost);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('fullscreenchange', onFullscreenResize);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('contextmenu', onContextMenu);
      canvas.removeEventListener('wheel', onWheel);
    };
  }

  private syncViewportSize(forceRender = false): void {
    if (this.disposed) return;
    const w = Math.max(1, Math.round(this.container.clientWidth || window.innerWidth));
    const h = Math.max(1, Math.round(this.container.clientHeight || window.innerHeight));
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.composer?.setPixelRatio(this.renderer.getPixelRatio());
    this.composer?.setSize(w, h);
    this.updateCanvasRect();
    if (forceRender) {
      if (this.composer && !this.isSoftwareGl && (this.settings.graphics === 'high' || this.settings.graphics === 'cinematic')) {
        this.composer.render();
      } else {
        this.renderer.render(this.scene, this.camera);
      }
    }
  }

  private executeMouseAction(action: MouseAction, clientX: number, clientY: number): void {
    if (action === 'hero_jump') {
      const hit = this.raycastGround(clientX, clientY);
      if (hit) {
        this.triggerHeroLeap(hit.x, hit.z);
      } else {
        this.triggerHeroLeap();
      }
    } else if (action === 'order') {
      this.handleRightClickOrder(clientX, clientY);
    } else if (action === 'thunder_clap') {
      this.triggerAbility('thunder_clap');
    }
  }

  private cleanupListeners: () => void = () => {};

  private _fastGroundHit = new THREE.Vector3();

  private updateCanvasRect(): void {
    const r = this.renderer.domElement.getBoundingClientRect();
    this.canvasRect.left = r.left;
    this.canvasRect.top = r.top;
    this.canvasRect.width = r.width;
    this.canvasRect.height = r.height;
  }

  private getCanvasRect(): { left: number; top: number; width: number; height: number } {
    if (this.canvasRect.width <= 0 || this.canvasRect.height <= 0) {
      this.updateCanvasRect();
    }
    return this.canvasRect;
  }

  private raycastGroundFast(clientX: number, clientY: number): THREE.Vector3 | null {
    const rect = this.getCanvasRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    _ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    _raycaster.setFromCamera(_ndc, this.camera);
    const { origin, direction } = _raycaster.ray;
    if (direction.y >= -0.001) return null;
    const ch = this.world.chapter ?? 1;
    const invDy = 1 / direction.y;
    let t = -origin.y * invDy;
    if (t <= 0) return null;
    for (let i = 0; i < 4; i++) {
      const px = origin.x + direction.x * t;
      const pz = origin.z + direction.z * t;
      const gy = groundHeightAt(px, pz, ch);
      t = (gy - origin.y) * invDy;
      if (t <= 0) return null;
    }
    const hx = origin.x + direction.x * t;
    const hz = origin.z + direction.z * t;
    this._fastGroundHit.set(hx, groundHeightAt(hx, hz, ch), hz);
    return this._fastGroundHit;
  }

  private raycastGround(clientX: number, clientY: number): THREE.Vector3 | null {
    const fast = this.raycastGroundFast(clientX, clientY);
    if (fast) return fast;
    const rect = this.getCanvasRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    _ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    _raycaster.setFromCamera(_ndc, this.camera);
    const hits = _raycaster.intersectObject(this.terrainMesh, false);
    if (hits.length > 0) return hits[0].point;
    return null;
  }

  private handleLeftClickSelect(clientX: number, clientY: number, additive: boolean): void {
    const pt = this.raycastGround(clientX, clientY);
    if (!pt) return;

    let bestUnit: WorldState['units'][number] | null = null;
    let bestUnitDist = 1.9;
    const units = this.world.units;
    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      if (u.dead) continue;
      if (u.faction === 'nav' && isUnitStealthed(this.world, u)) continue;
      const threshold = bestUnitDist + UNIT_STATS[u.kind].radius * 0.4;
      const dx = u.x - pt.x;
      const dz = u.z - pt.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < threshold * threshold) {
        bestUnitDist = Math.sqrt(dSq);
        bestUnit = u;
      }
    }

    if (bestUnit) {
      const bestUnitId = bestUnit.id;
      if (bestUnit.faction === 'player') {
        const nowMs = performance.now();
        const isDoubleClick =
          !additive && nowMs - this.lastLeftClickMs <= 360 && this.lastLeftClickKind === bestUnit.kind;
        this.lastLeftClickMs = nowMs;
        this.lastLeftClickKind = bestUnit.kind;

        if (isDoubleClick) {
          const sameKindIds: string[] = [];
          for (let i = 0; i < units.length; i++) {
            const u = units[i];
            if (!u.dead && u.faction === 'player' && u.kind === bestUnit.kind) {
              sameKindIds.push(u.id);
            }
          }
          this.world.selectedUnitIds = sameKindIds;
        } else if (additive) {
          if (!this.world.selectedUnitIds.includes(bestUnitId)) {
            this.world.selectedUnitIds = [...this.world.selectedUnitIds, bestUnitId];
          }
        } else {
          this.world.selectedUnitIds = [bestUnitId];
        }
        this.world.selectedBuildingId = null;
      } else {
        this.lastLeftClickKind = null;
        this.world.selectedUnitIds = [bestUnitId];
        this.world.selectedBuildingId = null;
      }
      this.emitHudSnapshot();
      return;
    }

    this.lastLeftClickKind = null;

    let bestBldId: string | null = null;
    let bestBldDist = 3.6;
    const buildings = this.world.buildings;
    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      if (b.dead) continue;
      const limit = b.radius + 0.8;
      const maxR = limit < bestBldDist ? limit : bestBldDist;
      const dx = b.x - pt.x;
      const dz = b.z - pt.z;
      const dSq = dx * dx + dz * dz;
      if (dSq <= limit * limit && dSq < bestBldDist * bestBldDist && dSq <= maxR * maxR) {
        bestBldDist = Math.sqrt(dSq);
        bestBldId = b.id;
      }
    }

    if (bestBldId) {
      this.world.selectedBuildingId = bestBldId;
      this.world.selectedUnitIds = [];
      this.emitHudSnapshot();
    }
  }

  private selectUnitsInBox(x1: number, y1: number, x2: number, y2: number): void {
    const rect = this.getCanvasRect();
    const picked: string[] = [];
    const units = this.world.units;
    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      if (u.dead || u.faction !== 'player') continue;
      _projVec.set(u.x, groundHeightAt(u.x, u.z, this.world.chapter) + 0.9, u.z);
      _projVec.project(this.camera);
      if (_projVec.z < -1 || _projVec.z > 1) continue;
      const sx = rect.left + ((_projVec.x + 1) / 2) * rect.width;
      const sy = rect.top + ((-_projVec.y + 1) / 2) * rect.height;
      if (sx >= x1 && sx <= x2 && sy >= y1 && sy <= y2) {
        picked.push(u.id);
      }
    }
    if (picked.length > 0) {
      this.world.selectedUnitIds = picked;
      this.world.selectedBuildingId = null;
      this.emitHudSnapshot();
    }
  }

  private trySetSelectedBuildingRally(pt: THREE.Vector3): boolean {
    if (!this.world.selectedBuildingId) return false;
    if (!setBuildingRallyPoint(this.world, this.world.selectedBuildingId, pt.x, pt.z)) return false;
    const buildings = this.world.buildings;
    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      if (b.id === this.world.selectedBuildingId && b.rallyX !== undefined && b.rallyZ !== undefined) {
        this.spawnGroundRing(b.rallyX, b.rallyZ, 0xf2d085, 0.25, 1.35, 0.45);
        break;
      }
    }
    audioEngine.playOrderAck();
    this.emitHudSnapshot();
    return true;
  }

  private dispatchUnitContextOrder(pt: THREE.Vector3, pad: number, allowTitleRelic: boolean): boolean {
    const selIds = this.world.selectedUnitIds;
    if (selIds.length === 0) return false;

    const selSet = this._selectedUnitIdSet;
    selSet.clear();
    for (let i = 0; i < selIds.length; i++) selSet.add(selIds[i]);

    let hasWorker = false;
    let hasHero = false;
    let enemyUnit: WorldState['units'][number] | null = null;
    const units = this.world.units;
    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      if (!u.dead && selSet.has(u.id)) {
        if (u.kind === 'kholop') hasWorker = true;
        if (UNIT_STATS[u.kind].isHero) hasHero = true;
      }
      if (!enemyUnit && !u.dead && u.faction === 'nav' && !isUnitStealthed(this.world, u)) {
        const dx = u.x - pt.x;
        const dz = u.z - pt.z;
        const rad = UNIT_STATS[u.kind].radius + 1.25 + pad;
        if (dx * dx + dz * dz <= rad * rad) {
          enemyUnit = u;
        }
      }
    }

    if (enemyUnit) {
      issueAttackOrder(this.world, selIds, enemyUnit.id);
      this.spawnGroundRing(enemyUnit.x, enemyUnit.z, 0xe04f4f, 0.3, 1.5, 0.45);
      audioEngine.playOrderAck();
      return true;
    }

    const buildings = this.world.buildings;
    let unfinishedBld: WorldState['buildings'][number] | null = null;
    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      if (b.dead) continue;
      const dx = b.x - pt.x;
      const dz = b.z - pt.z;
      const distSq = dx * dx + dz * dz;
      const atkRad = b.radius + 1.2 + pad;
      if (b.faction === 'nav' && distSq <= atkRad * atkRad) {
        issueAttackOrder(this.world, selIds, b.id);
        this.spawnGroundRing(b.x, b.z, 0xe04f4f, 0.5, 2.4, 0.5);
        audioEngine.playOrderAck();
        return true;
      }
      if (!unfinishedBld && b.faction === 'player' && b.underConstruction) {
        const bldRad = b.radius + 1.1 + pad * 1.5;
        if (distSq <= bldRad * bldRad) {
          unfinishedBld = b;
        }
      }
    }

    if (hasWorker) {
      if (unfinishedBld) {
        issueBuildOrder(this.world, selIds, unfinishedBld.id);
        this.spawnGroundRing(unfinishedBld.x, unfinishedBld.z, 0x52f28e, 0.35, 1.8, 0.45);
        audioEngine.playOrderAck();
        return true;
      }
      const resources = this.world.resources;
      for (let i = 0; i < resources.length; i++) {
        const r = resources[i];
        if (r.remaining <= 0) continue;
        const dx = r.x - pt.x;
        const dz = r.z - pt.z;
        const resRad = r.radius + 1.2 + pad * 1.5;
        if (dx * dx + dz * dz <= resRad * resRad) {
          issueGatherOrder(this.world, selIds, r.id);
          this.spawnGroundRing(r.x, r.z, 0xf2c94c, 0.35, 1.8, 0.45);
          audioEngine.playOrderAck();
          return true;
        }
      }
    }

    if (hasHero) {
      const drops = this.world.relicDrops;
      const dropRadSq = 1.85 * 1.85;
      for (let i = 0; i < drops.length; i++) {
        const d = drops[i];
        const dx = d.x - pt.x;
        const dz = d.z - pt.z;
        if (
          dx * dx + dz * dz <= dropRadSq &&
          ((allowTitleRelic && this.world.phase === 'title') || getFogStateAt(this.world, d.x, d.z) >= 1)
        ) {
          issueMoveOrder(this.world, selIds, d.x, d.z, false);
          this.spawnGroundRing(d.x, d.z, 0xf2d085, 0.3, 1.5, 0.45);
          audioEngine.playOrderAck();
          return true;
        }
      }
    }

    return false;
  }

  private handleRightClickOrder(clientX: number, clientY: number): void {
    const pt = this.raycastGround(clientX, clientY);
    if (!pt) return;

    if (this.trySetSelectedBuildingRally(pt)) return;
    if (this.world.selectedUnitIds.length === 0) return;

    if (this.dispatchUnitContextOrder(pt, 0, true)) return;

    issueMoveOrder(this.world, this.world.selectedUnitIds, pt.x, pt.z, false);
    this.spawnGroundRing(pt.x, pt.z, 0x56b858, 0.2, 1.25, 0.4);
    audioEngine.playOrderAck();
  }

  private handleSmartPcTouchTap(clientX: number, clientY: number): void {
    const pt = this.raycastGround(clientX, clientY);
    if (!pt) return;

    if (this.dispatchUnitContextOrder(pt, 0.1, false)) return;

    // Check if tapping a friendly unit or completed building to select it
    const units = this.world.units;
    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      if (!u.dead && u.faction === 'player') {
        const dx = u.x - pt.x;
        const dz = u.z - pt.z;
        const rad = 1.65 + UNIT_STATS[u.kind].radius * 0.4;
        if (dx * dx + dz * dz <= rad * rad) {
          this.handleLeftClickSelect(clientX, clientY, false);
          return;
        }
      }
    }

    const buildings = this.world.buildings;
    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      if (!b.dead && b.faction === 'player') {
        const dx = b.x - pt.x;
        const dz = b.z - pt.z;
        const rad = b.radius + 0.85;
        if (dx * dx + dz * dz <= rad * rad) {
          this.handleLeftClickSelect(clientX, clientY, false);
          return;
        }
      }
    }

    if (this.world.selectedUnitIds.length > 0) {
      issueMoveOrder(this.world, this.world.selectedUnitIds, pt.x, pt.z, false);
      this.spawnGroundRing(pt.x, pt.z, 0x56b858, 0.2, 1.25, 0.4);
      audioEngine.playOrderAck();
    } else if (!this.trySetSelectedBuildingRally(pt)) {
      this.handleLeftClickSelect(clientX, clientY, false);
    }
  }

  private spawnGroundRing(
    x: number,
    z: number,
    colorHex: number,
    startScale: number,
    endScale: number,
    maxLife: number,
  ): void {
    let mesh = this.groundRingPool.pop();
    if (!mesh) {
      mesh = new THREE.Mesh(
        this.sharedRingGeom,
        new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: 0.9,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      mesh.rotation.x = -Math.PI / 2;
      this.fxPoolGroup.add(mesh);
    } else {
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.color.setHex(colorHex);
      mat.opacity = 0.9;
    }
    mesh.visible = true;
    mesh.position.set(x, groundHeightAt(x, z, this.world.chapter) + 0.04, z);
    mesh.scale.setScalar(startScale);
    this.ringFxList.push({ mesh, life: maxLife, maxLife, startScale, endScale });
  }

  private spawnImpactDecal(
    x: number,
    z: number,
    colorHex: number,
    radius: number,
    maxLife: number,
    baseOpacity = 0.42,
  ): void {
    let mesh = this.impactDecalPool.pop();
    if (!mesh) {
      mesh = new THREE.Mesh(
        this.sharedImpactDecalGeom,
        new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: baseOpacity,
          depthWrite: false,
        }),
      );
      mesh.rotation.x = -Math.PI / 2;
      this.fxPoolGroup.add(mesh);
    } else {
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.color.setHex(colorHex);
      mat.opacity = baseOpacity;
    }
    mesh.visible = true;
    mesh.position.set(x, groundHeightAt(x, z, this.world.chapter) + 0.032, z);
    mesh.scale.setScalar(radius);
    this.impactDecalFxList.push({ mesh, life: maxLife, maxLife, baseOpacity });
  }

  private syncMeshesToWorld(dt = 1 / 60): void {
    rebuildStealthDetectors(this.world);
    try {
      this.renderFrameCounter = (this.renderFrameCounter + 1) | 0;
      const ch = this.world.chapter ?? 1;
      const layout = getMapLayout(ch);
      const isTitle = this.world.phase === 'title';
      const focusHero = isTitle ? getHero(this.world) : undefined;
      const focusX = focusHero ? focusHero.x : this.camTargetX;
      const focusZ = focusHero ? focusHero.z : this.camTargetZ;
      const shadowsAllowed = !this.isSoftwareGl && this.settings.graphics !== 'low';
      const activeUnitIds = this._activeUnitIds;
      activeUnitIds.clear();
      const selectedSet = this._selectedUnitIdSet;
      selectedSet.clear();
      for (let i = 0; i < this.world.selectedUnitIds.length; i++) {
        selectedSet.add(this.world.selectedUnitIds[i]);
      }
    const safeDt = Math.max(0.004, Math.min(0.05, dt));
    const worldElapsed = this.world.elapsed;
    const isPlayingPhase = this.world.phase === 'playing';
    const turnLerp = Math.min(1, safeDt * 15);
    const velLerp = Math.min(1, safeDt * 10);
    const d14 = dampAlpha(14, safeDt);
    const d15 = dampAlpha(15, safeDt);
    const d16 = dampAlpha(16, safeDt);
    const d18 = dampAlpha(18, safeDt);
    const d20 = dampAlpha(20, safeDt);
    const d22 = dampAlpha(22, safeDt);
    const d24 = dampAlpha(24, safeDt);
    let telegraphBoss: WorldState['units'][number] | undefined;
    const units = this.world.units;
    for (let ui = 0; ui < units.length; ui++) {
      const u = units[ui];
      activeUnitIds.add(u.id);
      const targetFacing =
        isTitle && u.kind === 'voivode'
          ? this.getTitleShowcaseAngle(ch, u.x, u.z) - 0.34
          : u.facing;
      let rig = this.unitRigs.get(u.id);
      if (!rig) {
        rig = buildUnitRig(u.kind, this.palette, this.textures, u.faction);
        if (rig.animState) rig.animState.facing = targetFacing;
        this.scene.add(rig.root);
        this.unitRigs.set(u.id, rig);
      }

      const anim = rig.animState ?? (rig.animState = {
        facing: targetFacing,
        turnVel: 0,
        blinkTimer: 0,
        nextBlinkAt: 2.2 + Math.random() * 2.5,
        jawOpen: 0,
        attackPulse: 0,
        gazeX: 0,
        gazeY: 0,
        swimRippleTimer: Math.random() * 0.35,
        meleeCombo: 0,
        prevWindup: 0,
        hitFlashTimer: 0,
        hitLeanX: 0,
        hitLeanZ: 0,
      });

      if ((anim.hitFlashTimer ?? 0) > 0) {
        anim.hitFlashTimer = Math.max(0, (anim.hitFlashTimer ?? 0) - safeDt);
      }
      anim.hitLeanX = dampWithAlpha(anim.hitLeanX ?? 0, 0, d14);
      anim.hitLeanZ = dampWithAlpha(anim.hitLeanZ ?? 0, 0, d14);

      if (u.windupTimer > 0 && (anim.prevWindup ?? 0) <= 0) {
        anim.meleeCombo = ((anim.meleeCombo ?? 0) + 1) % 3;
      }
      anim.prevWindup = u.windupTimer;

      let angleDiff = targetFacing - anim.facing;
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
      while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
      anim.facing += angleDiff * turnLerp;
      const rawTurnVel = THREE.MathUtils.clamp(angleDiff / safeDt, -5, 5);
      anim.turnVel += (rawTurnVel - anim.turnVel) * velLerp;

      const gy = groundHeightAt(u.x, u.z, ch);
      rig.root.position.set(u.x, gy + u.y, u.z);
      rig.root.rotation.y = anim.facing;

      const isStealthedEnemy = u.faction === 'nav' && isUnitStealthed(this.world, u);
      const isVisibleInFog =
        (isTitle ||
          u.faction === 'player' ||
          getFogStateAt(this.world, u.x, u.z) === 2) &&
        !isStealthedEnemy;
      rig.root.visible = isVisibleInFog;
      if (!isVisibleInFog) continue;

      const uStats = UNIT_STATS[u.kind];
      if (!telegraphBoss && !u.dead && uStats.isBoss && u.bossTelegraphTimer > 0 && !isTitle && isVisibleInFog) {
        telegraphBoss = u;
      }
      const dxFocus = u.x - focusX;
      const dzFocus = u.z - focusZ;
      const distSq = dxFocus * dxFocus + dzFocus * dzFocus;
      const isFarAnimLod = distSq > 1156 && !uStats.isHero && !uStats.isBoss;
      const showDetail =
        isTitle || distSq <= 784 || Boolean(uStats.isHero) || Boolean(uStats.isBoss);
      if (rig.detailMeshes) {
        if (rig.root.userData.detailLodState !== showDetail) {
          rig.root.userData.detailLodState = showDetail;
          const dm = rig.detailMeshes;
          for (let di = 0; di < dm.length; di++) {
            dm[di].visible = showDetail;
          }
        }
      }
      if (rig.veteranMesh) {
        const isVet =
          !isTitle && !u.dead && u.faction === 'player' && !uStats.isHero && (u.veteranKills ?? 0) >= 3;
        if (rig.veteranMesh.visible !== isVet) {
          rig.veteranMesh.visible = isVet;
        }
      }

      const shouldCastShadow = shadowsAllowed && (distSq <= 1936 || Boolean(uStats.isHero) || Boolean(uStats.isBoss));
      if (rig.root.userData.castShadowState !== shouldCastShadow) {
        rig.root.userData.castShadowState = shouldCastShadow;
        if (rig.shadowCasters) {
          const sc = rig.shadowCasters;
          for (let si = 0; si < sc.length; si++) {
            sc[si].castShadow = shouldCastShadow;
          }
        } else {
          rig.root.traverse((obj) => {
            if (obj instanceof THREE.Mesh && obj !== rig.shadowDisc && obj !== rig.selectionRing && obj !== rig.buffRing && obj !== rig.hpBg && obj !== rig.hpFill) {
              obj.castShadow = shouldCastShadow;
            }
          });
        }
      }

      if (rig.shadowDisc && rig.root.userData.lastDiscAirY !== u.y) {
        rig.root.userData.lastDiscAirY = u.y;
        rig.shadowDisc.position.y = 0.03 - u.y;
        const airScale = Math.max(0.45, 1 - u.y * 0.16);
        rig.shadowDisc.scale.setScalar(airScale);
      }

      const flashScalePunch = (anim.hitFlashTimer ?? 0) > 0 ? 1.07 : 1.0;
      const targetRootScale = uStats.isBoss
        ? ((u.bossPhase ?? 1) >= 3 ? 1.18 : (u.bossPhase ?? 1) === 2 ? 1.08 : 1.0) * flashScalePunch
        : flashScalePunch;
      if (rig.root.userData.lastRootScale !== targetRootScale) {
        rig.root.userData.lastRootScale = targetRootScale;
        rig.root.scale.setScalar(targetRootScale);
      }

      if (u.dead) {
        const koRatio = 1 - u.koTimer / 0.42;
        rig.bodyGroup.rotation.x = koRatio * (Math.PI * 0.48);
        rig.bodyGroup.rotation.z = 0;
        rig.bodyGroup.position.x = 0;
        rig.bodyGroup.position.y = -koRatio * 0.35;
        if (rig.leftLeg) rig.leftLeg.rotation.x = 0;
        if (rig.rightLeg) rig.rightLeg.rotation.x = 0;
        if (rig.leftShin) rig.leftShin.rotation.x = 0;
        if (rig.rightShin) rig.rightShin.rotation.x = 0;
        if (rig.leftFoot) rig.leftFoot.rotation.x = 0;
        if (rig.rightFoot) rig.rightFoot.rotation.x = 0;
        if (rig.torsoGroup) {
          rig.torsoGroup.rotation.set(0, 0, 0);
          rig.torsoGroup.scale.set(1, 1, 1);
        }
        rig.selectionRing.visible = false;
        rig.hpBg.visible = false;
        rig.hpFill.visible = false;
      } else {
        const isTitleHeroSalute = isTitle && u.kind === 'voivode' && this.titleHeroActionTimer > 0;
        const speed = Math.sqrt(u.vx * u.vx + u.vz * u.vz);
        const moving = speed > 0.25;
        const speedNorm = THREE.MathUtils.clamp(speed / Math.max(1, uStats.moveSpeed), 0, 1.35);
        const attackCd = uStats.attackCooldown;
        const isAttackFollowThrough = u.attackTimer > attackCd * 0.72;
        const isFlyingUnit = FLYING_UNIT_KINDS.has(u.kind);

        let isSwimming = false;
        if (
          !isFlyingUnit &&
          !NO_SWIM_UNIT_KINDS.has(u.kind) &&
          u.jumpTime <= 0 &&
          getRiverDistance(ch, u.x, u.z) < 1.95
        ) {
          let onBridge = false;
          for (let bi = 0; bi < layout.bridges.length; bi++) {
            const br = layout.bridges[bi];
            const bdx = u.x - br.x;
            const bdz = u.z - br.z;
            if (bdx * bdx + bdz * bdz <= 12.96) {
              onBridge = true;
              break;
            }
          }
          if (!onBridge) {
            isSwimming = true;
            anim.swimRippleTimer = (anim.swimRippleTimer ?? 0) - safeDt;
            if (anim.swimRippleTimer <= 0 && !isFarAnimLod && (moving || u.kind === 'vodyanoy')) {
              anim.swimRippleTimer = moving ? 0.36 : 0.78;
              this.spawnGroundRing(u.x, u.z, 0x7bdff2, 0.26, 1.35, 0.52);
              if (moving) {
                this.particles.spawnBurst(u.x, gy + 0.14, u.z, 4, 0xa8ecff, 2.2, 0.5, 4.5, 0.34);
              }
            }
          }
        }

        if (rig.isQuadruped) {
          const gallopBob = isFarAnimLod
            ? 0
            : isSwimming
              ? -0.26 + Math.sin(this.world.elapsed * 4.5 + u.stridePhase) * 0.04
              : moving
                ? Math.abs(Math.sin(u.stridePhase)) * 0.13 * speedNorm
                : Math.sin(this.world.elapsed * 2.5 + u.stridePhase) * 0.025;
          rig.bodyGroup.position.y = gallopBob;
          const biting = u.attackTimer > attackCd * 0.68;
          const qGait = computeQuadrupedGait(
            u.stridePhase,
            moving ? speedNorm : 0,
            isSwimming,
            biting,
            this.world.elapsed,
            this._quadOut,
          );
          rig.bodyGroup.rotation.x = dampWithAlpha(
            rig.bodyGroup.rotation.x,
            qGait.spinePitch + (anim.hitLeanX ?? 0),
            d16,
          );
          rig.bodyGroup.rotation.z = dampWithAlpha(
            rig.bodyGroup.rotation.z,
            (moving ? THREE.MathUtils.clamp(-anim.turnVel * 0.06, -0.18, 0.18) : 0) + (anim.hitLeanZ ?? 0),
            d16,
          );
          rig.rightArm.rotation.x = dampWithAlpha(rig.rightArm.rotation.x, qGait.frontRightX, d18);
          rig.leftArm.rotation.x = dampWithAlpha(rig.leftArm.rotation.x, qGait.frontLeftX, d18);
          if (rig.leftLeg && rig.rightLeg) {
            rig.leftLeg.rotation.x = dampWithAlpha(rig.leftLeg.rotation.x, qGait.hindLeftX, d18);
            rig.rightLeg.rotation.x = dampWithAlpha(rig.rightLeg.rotation.x, qGait.hindRightX, d18);
          }
          if (rig.leftShin && rig.rightShin) {
            rig.leftShin.rotation.x = dampWithAlpha(rig.leftShin.rotation.x, qGait.hindLeftKneeX, d18);
            rig.rightShin.rotation.x = dampWithAlpha(rig.rightShin.rotation.x, qGait.hindRightKneeX, d18);
          }
          if (rig.tailGroup && !isFarAnimLod) {
            rig.tailGroup.rotation.y = Math.sin(this.world.elapsed * (moving ? 9.5 : 3.4) + u.stridePhase) * 0.34;
            rig.tailGroup.rotation.x = isSwimming ? 0.28 : 0;
          }
          if (rig.headGroup && !isFarAnimLod) {
            rig.headGroup.rotation.x = dampWithAlpha(rig.headGroup.rotation.x, qGait.headPitch, d16);
            rig.headGroup.rotation.y =
              (moving ? 0 : Math.sin(this.world.elapsed * 1.3 + u.stridePhase) * 0.16) +
              THREE.MathUtils.clamp(anim.turnVel * 0.07, -0.22, 0.22);
          }
          if (rig.jawGroup && showDetail) {
            const targetJaw = biting ? 0.36 : Math.max(0, Math.sin(this.world.elapsed * 2.2) * 0.06);
            anim.jawOpen = dampWithAlpha(anim.jawOpen, targetJaw, d18);
            rig.jawGroup.rotation.x = anim.jawOpen;
          }
          if (showDetail && !isFarAnimLod && (rig.eyelidLeft || rig.eyePupilLeft || rig.browLeft)) {
            anim.blinkTimer += safeDt;
            let blinkClosure = 0;
            if (anim.blinkTimer >= anim.nextBlinkAt) {
              const p = anim.blinkTimer - anim.nextBlinkAt;
              if (p < 0.14) blinkClosure = Math.sin((p / 0.14) * Math.PI);
              else {
                anim.blinkTimer = 0;
                anim.nextBlinkAt = 2.4 + Math.random() * 3.4;
              }
            }
            applyRigEyelidBlink(rig.eyelidLeft, blinkClosure, 0.07, 0.046);
            applyRigEyelidBlink(rig.eyelidRight, blinkClosure, 0.07, 0.046);
            const targetGazeX = THREE.MathUtils.clamp(
              anim.turnVel * 0.0025 + Math.sin(this.world.elapsed * 0.9 + u.stridePhase) * 0.003,
              -0.005,
              0.005,
            );
            const targetGazeY = biting ? 0.0022 : 0;
            anim.gazeX = dampWithAlpha(anim.gazeX, targetGazeX, d16);
            anim.gazeY = dampWithAlpha(anim.gazeY, targetGazeY, d16);
            applyRigPupilGaze(rig.eyePupilLeft, anim.gazeX, anim.gazeY);
            applyRigPupilGaze(rig.eyePupilRight, anim.gazeX, anim.gazeY);
            const snarl = biting || u.windupTimer > 0 ? 1 : 0;
            applyRigBrowOffset(rig.browLeft, -1, snarl, 0.008, 0.24, d18);
            applyRigBrowOffset(rig.browRight, 1, snarl, 0.008, 0.24, d18);
          }
        } else {
          const sq = u.landSquashTimer > 0 ? u.landSquashTimer / 0.24 : 0;
          const jumpProgress = u.jumpTime > 0 ? Math.min(1, u.jumpTime / Math.max(0.1, u.jumpDuration)) : 0;
          const swimCycle = this.world.elapsed * (moving ? 6.8 : 2.9) + u.stridePhase;
          const comboBeat = anim.meleeCombo ?? 0;
          const isArcherCombat = u.kind === 'luchnik' && (u.windupTimer > 0 || isAttackFollowThrough);
          const isCaster = CASTER_UNIT_KINDS.has(u.kind);
          const baseShieldYaw = u.kind === 'voivode' ? 0.34 : u.kind === 'morovik' ? 0.24 : 0;
          const fencing =
            !isArcherCombat && !isFlyingUnit && (u.windupTimer > 0 || isAttackFollowThrough)
              ? computeFencingKinematics(comboBeat, u.windupTimer > 0, isAttackFollowThrough, baseShieldYaw, this._fenceOut)
              : null;
          const drawAlpha =
            u.windupTimer > 0
              ? THREE.MathUtils.clamp(1 - u.windupTimer / Math.max(0.1, uStats.windupDuration), 0.25, 1)
              : 0;
          const archery = isArcherCombat
            ? computeArcheryKinematics(u.windupTimer > 0, isAttackFollowThrough, drawAlpha, this._archeryOut)
            : null;

          const bob = isFarAnimLod
            ? 0
            : isSwimming
              ? -0.34 + Math.sin(this.world.elapsed * 4.4 + u.stridePhase) * 0.045
              : u.landSquashTimer > 0
                ? -0.12 * sq
                : isFlyingUnit
                  ? (u.kind === 'striga' ? 0.44 : 0.34) + Math.sin(this.world.elapsed * (u.kind === 'striga' ? 4.8 : 3.2) + u.stridePhase) * 0.14
                  : moving
                    ? Math.abs(Math.sin(u.stridePhase)) * 0.09 * speedNorm
                    : Math.sin(this.world.elapsed * 2.2 + u.stridePhase) * 0.024;
          rig.bodyGroup.position.y = bob;
          rig.bodyGroup.position.x =
            isFarAnimLod || isSwimming || isFlyingUnit || !moving
              ? 0
              : Math.cos(u.stridePhase) * 0.032 * speedNorm;

          const sprintBal =
            moving && !isSwimming && !isFlyingUnit && u.jumpTime <= 0 && !isFarAnimLod
              ? computeSprintLeanAndCounterRoll(speedNorm, anim.turnVel, u.stridePhase, this._sprintOut)
              : null;
          const targetBodyPitch = isTitleHeroSalute
            ? -0.075
            : u.jumpTime > 0
              ? (jumpProgress < 0.42 ? -0.22 + jumpProgress * 0.62 : 0.04 + (jumpProgress - 0.42) * 0.72)
              : u.landSquashTimer > 0
                ? 0.24 * sq
                : isSwimming
                  ? (moving ? 0.56 : 0.24)
                  : isFlyingUnit
                    ? (moving ? 0.32 * speedNorm : 0.06)
                    : fencing
                      ? fencing.torsoPitch * 0.45
                      : sprintBal
                        ? sprintBal.forwardPitch * 0.62
                        : moving
                          ? 0.085 * speedNorm
                          : Math.sin(this.world.elapsed * 2.0 + u.stridePhase) * 0.015;
          const targetBodyRoll = isSwimming && moving
            ? Math.sin(swimCycle) * 0.18
            : isFlyingUnit
              ? THREE.MathUtils.clamp(-anim.turnVel * 0.14, -0.38, 0.38)
              : sprintBal
                ? sprintBal.turnRoll * 0.62 + sprintBal.pelvisCounterRoll * 0.45
                : moving
                  ? THREE.MathUtils.clamp(-anim.turnVel * 0.062, -0.18, 0.18)
                  : 0;
          rig.bodyGroup.rotation.x = dampWithAlpha(rig.bodyGroup.rotation.x, targetBodyPitch + (anim.hitLeanX ?? 0), d16);
          rig.bodyGroup.rotation.z = dampWithAlpha(rig.bodyGroup.rotation.z, targetBodyRoll + (anim.hitLeanZ ?? 0), d16);

          if ((rig.leftWing || rig.rightWing) && !isFarAnimLod) {
            const flap = computeBiomeWingFlap(
              this.world.elapsed,
              u.stridePhase,
              moving,
              u.windupTimer > 0,
              u.kind === 'striga' || u.kind === 'boss_marena' || u.kind === 'boss_mokosh',
              this._wingOut,
            );
            if (rig.leftWing) {
              rig.leftWing.rotation.z = dampWithAlpha(rig.leftWing.rotation.z, flap.leftZ, d18);
              rig.leftWing.rotation.y = dampWithAlpha(rig.leftWing.rotation.y, flap.leftSweepY, d18);
            }
            if (rig.rightWing) {
              rig.rightWing.rotation.z = dampWithAlpha(rig.rightWing.rotation.z, flap.rightZ, d18);
              rig.rightWing.rotation.y = dampWithAlpha(rig.rightWing.rotation.y, flap.rightSweepY, d18);
            }
          }

          if (rig.leftLeg && rig.rightLeg) {
            let targetLLeg = -0.04;
            let targetRLeg = 0.04;
            let targetLShin = 0.05;
            let targetRShin = 0.05;
            if (isSwimming) {
              const kick = Math.sin(this.world.elapsed * 10.2 + u.stridePhase) * 0.48;
              targetLLeg = kick;
              targetRLeg = -kick;
              targetLShin = 0.42 + Math.max(0, -kick) * 0.44;
              targetRShin = 0.42 + Math.max(0, kick) * 0.44;
            } else if (isFlyingUnit) {
              targetLLeg = 0.42;
              targetRLeg = 0.34;
              targetLShin = 0.62;
              targetRShin = 0.54;
            } else if (u.jumpTime > 0) {
              const prepReach = jumpProgress > 0.65 ? (jumpProgress - 0.65) / 0.35 : 0;
              targetLLeg = THREE.MathUtils.lerp(jumpProgress < 0.5 ? -0.52 : -0.22, -0.34, prepReach);
              targetRLeg = THREE.MathUtils.lerp(jumpProgress < 0.5 ? 0.42 : 0.14, 0.06, prepReach);
              targetLShin = THREE.MathUtils.lerp(0.76, 0.28, prepReach);
              targetRShin = THREE.MathUtils.lerp(0.58, 0.22, prepReach);
            } else if (u.landSquashTimer > 0) {
              targetLLeg = -0.5 * sq;
              targetRLeg = -0.42 * sq;
              targetLShin = 0.92 * sq;
              targetRShin = 0.84 * sq;
            } else if (fencing && !moving) {
              targetLLeg = -fencing.lungeHipX;
              targetRLeg = fencing.lungeHipX * 0.72;
              targetLShin = Math.max(0.08, fencing.lungeHipX * 0.85);
              targetRShin = 0.14;
            } else if (moving) {
              const s = Math.sin(u.stridePhase);
              const c = Math.cos(u.stridePhase);
              targetLLeg = s * 0.62;
              targetRLeg = -s * 0.62;
              targetLShin = Math.max(0.06, c * 0.74);
              targetRShin = Math.max(0.06, -c * 0.74);
            }
            rig.leftLeg.rotation.x = dampWithAlpha(rig.leftLeg.rotation.x, targetLLeg, d20);
            rig.rightLeg.rotation.x = dampWithAlpha(rig.rightLeg.rotation.x, targetRLeg, d20);
            if (rig.leftShin) rig.leftShin.rotation.x = dampWithAlpha(rig.leftShin.rotation.x, targetLShin, d20);
            if (rig.rightShin) rig.rightShin.rotation.x = dampWithAlpha(rig.rightShin.rotation.x, targetRShin, d20);

            if (rig.leftFoot || rig.rightFoot) {
              const ai = this._ankleInput;
              ai.stridePhase = u.stridePhase;
              ai.speedNorm = speedNorm;
              ai.isSwimming = isSwimming;
              ai.isFlying = isFlyingUnit;
              ai.jumpProgress = jumpProgress;
              ai.landSquash = sq;
              ai.moving = moving;
              ai.swimCycle = this.world.elapsed * 10.2 + u.stridePhase;
              const anklePose = computeBipedAnklePitch(ai, this._ankleOut);
              const lungeAnkle = fencing && !moving ? fencing.lungeAnkleX : 0;
              if (rig.leftFoot) {
                rig.leftFoot.rotation.x = dampWithAlpha(rig.leftFoot.rotation.x, anklePose.leftFootPitch + lungeAnkle, d20);
              }
              if (rig.rightFoot) {
                rig.rightFoot.rotation.x = dampWithAlpha(rig.rightFoot.rotation.x, anklePose.rightFootPitch - lungeAnkle * 0.5, d20);
              }
            }
          }

          if (rig.torsoGroup) {
            let tX = 0;
            let tY = 0;
            let tZ = 0;
            if (isTitleHeroSalute) {
              const swing = Math.sin((1.05 - this.titleHeroActionTimer) * 9.0);
              tX = -0.07;
              tY = swing * 0.28;
            } else if (archery) {
              tX = 0.04;
              tY = archery.torsoYaw;
              tZ = -0.04;
            } else if (fencing) {
              tX = fencing.torsoPitch;
              tY = fencing.torsoYaw;
              tZ = fencing.torsoRoll;
            } else if (isSwimming) {
              tX = 0.14;
              tY = moving ? Math.sin(swimCycle) * 0.28 : 0;
              tZ = moving ? Math.sin(swimCycle) * 0.22 : 0;
            } else if (isFarAnimLod) {
              tX = moving ? 0.05 : 0;
            } else if (moving) {
              tX = sprintBal ? sprintBal.forwardPitch * 0.48 : 0.055 * speedNorm;
              tY = Math.sin(u.stridePhase) * 0.12 - (sprintBal ? sprintBal.pelvisCounterRoll * 0.7 : 0);
              tZ = (sprintBal ? sprintBal.turnRoll * 0.35 - sprintBal.pelvisCounterRoll * 0.6 : Math.cos(u.stridePhase) * 0.035 * speedNorm);
            } else {
              tX = Math.sin(this.world.elapsed * 2.1 + u.stridePhase) * 0.025;
              tY = Math.sin(this.world.elapsed * 1.1 + u.stridePhase) * 0.055;
            }
            rig.torsoGroup.rotation.x = dampWithAlpha(rig.torsoGroup.rotation.x, tX, d16);
            rig.torsoGroup.rotation.y = dampWithAlpha(rig.torsoGroup.rotation.y, tY, d16);
            rig.torsoGroup.rotation.z = dampWithAlpha(rig.torsoGroup.rotation.z, tZ, d16);

            if (!isFarAnimLod) {
              const exertion = moving ? speedNorm : u.windupTimer > 0 ? 1.1 : 0.2;
              const breath = computeBreathingOffset(this.world.elapsed, u.stridePhase, exertion, this._breathOut);
              rig.torsoGroup.scale.set(breath.chestScaleXZ, breath.chestScaleY, breath.chestScaleXZ);
            } else {
              rig.torsoGroup.scale.set(1, 1, 1);
            }
          }

          if (rig.tailGroup && !isFarAnimLod) {
            rig.tailGroup.rotation.y = Math.sin(this.world.elapsed * (moving ? 8.5 : 3.0) + u.stridePhase) * 0.3;
          }

          if (rig.weaponGlowMesh && !isFarAnimLod) {
            const glowPulse =
              isTitleHeroSalute || u.buffTimer > 0 || u.windupTimer > 0
                ? 1.25 + Math.sin(this.world.elapsed * 10.0) * 0.18
                : 0.94 + Math.sin(this.world.elapsed * 3.2) * 0.08;
            rig.weaponGlowMesh.scale.set(1, glowPulse, 1);
          }

          let targetRShoulder = 0;
          let targetLShoulder = 0;
          let targetRShoulderZ = 0;
          let targetLShoulderZ = 0;
          let targetRElbow = -0.18;
          let targetLElbow = -0.18;
          let targetWeaponRotX = 0;
          let targetWeaponRotY = 0;
          let targetWeaponRotZ = 0;
          let targetShieldRotY = baseShieldYaw;
          let targetShieldRotX = 0;
          let handMode: 'idle' | 'move' | 'melee' | 'bow_draw' | 'bow_release' | 'cast' | 'swim' | 'jump' = 'idle';

          if (isTitleHeroSalute) {
            const swing = Math.sin((1.05 - this.titleHeroActionTimer) * 9.0);
            targetRShoulder = -1.72 + swing * 0.56;
            targetLShoulder = -0.92 + Math.cos(this.titleHeroActionTimer * 6) * 0.22;
            targetRElbow = -0.35 + swing * 0.24;
            targetLElbow = -0.48;
            targetWeaponRotX = swing * 0.36;
            handMode = 'melee';
          } else if (isSwimming && u.windupTimer <= 0 && !isAttackFollowThrough) {
            const strokeR = Math.sin(swimCycle);
            const strokeL = -strokeR;
            targetRShoulder = -0.98 + strokeR * 0.96;
            targetLShoulder = -0.98 + strokeL * 0.96;
            targetRShoulderZ = 0.38;
            targetLShoulderZ = -0.38;
            targetRElbow = -0.32 - Math.max(0, strokeR) * 0.68;
            targetLElbow = -0.32 - Math.max(0, strokeL) * 0.68;
            handMode = 'swim';
          } else if (u.jumpTime > 0) {
            targetRShoulder = -1.24 + jumpProgress * 0.42;
            targetLShoulder = -0.92 + jumpProgress * 0.24;
            targetRElbow = -0.54;
            targetLElbow = -0.62;
            targetWeaponRotX = -0.34;
            handMode = 'jump';
          } else if (archery) {
            targetLShoulder = archery.lShoulderX;
            targetLShoulderZ = archery.lShoulderZ;
            targetLElbow = archery.lElbowX;
            targetRShoulder = archery.rShoulderX;
            targetRElbow = archery.rElbowX;
            handMode = u.windupTimer > 0 ? 'bow_draw' : 'bow_release';
          } else if (fencing) {
            targetRShoulder = fencing.rShoulderX;
            targetRShoulderZ = fencing.rShoulderZ;
            targetLShoulder = fencing.lShoulderX;
            targetLShoulderZ = fencing.lShoulderZ;
            targetRElbow = fencing.rElbowX;
            targetLElbow = fencing.lElbowX;
            targetWeaponRotX = fencing.weaponRotX;
            targetWeaponRotY = fencing.weaponRotY;
            targetWeaponRotZ = fencing.weaponRotZ;
            targetShieldRotX = fencing.shieldRotX;
            targetShieldRotY = fencing.shieldRotY;
            handMode = isCaster ? 'cast' : 'melee';
          } else if (moving) {
            const s = Math.sin(u.stridePhase);
            targetRShoulder = s * 0.5 * speedNorm;
            targetLShoulder = -s * 0.42 * speedNorm;
            targetRElbow = -0.28 - Math.max(0, -s) * 0.42;
            targetLElbow = -0.28 - Math.max(0, s) * 0.38;
            handMode = 'move';
          } else if (!isFarAnimLod) {
            const sway = Math.sin(this.world.elapsed * 1.4 + u.stridePhase);
            targetRShoulder = sway * 0.05;
            targetLShoulder = -sway * 0.05;
            targetRElbow = -0.22 + sway * 0.055;
            targetLElbow = -0.22 - sway * 0.055;
            handMode = isCaster && u.buffTimer > 0 ? 'cast' : 'idle';
          }

          const armAlpha = u.windupTimer > 0 || isAttackFollowThrough ? d24 : d15;
          rig.rightArm.rotation.x = dampWithAlpha(rig.rightArm.rotation.x, targetRShoulder, armAlpha);
          rig.rightArm.rotation.z = dampWithAlpha(rig.rightArm.rotation.z, targetRShoulderZ, armAlpha);
          rig.leftArm.rotation.x = dampWithAlpha(rig.leftArm.rotation.x, targetLShoulder, armAlpha);
          rig.leftArm.rotation.z = dampWithAlpha(rig.leftArm.rotation.z, targetLShoulderZ, armAlpha);
          if (rig.rightForearm) {
            rig.rightForearm.rotation.x = dampWithAlpha(rig.rightForearm.rotation.x, targetRElbow, armAlpha);
          }
          if (rig.leftForearm) {
            rig.leftForearm.rotation.x = dampWithAlpha(rig.leftForearm.rotation.x, targetLElbow, armAlpha);
          }
          if (rig.rightWeaponPivot && !isFarAnimLod) {
            rig.rightWeaponPivot.rotation.x = dampWithAlpha(rig.rightWeaponPivot.rotation.x, targetWeaponRotX, d20);
            rig.rightWeaponPivot.rotation.y = dampWithAlpha(rig.rightWeaponPivot.rotation.y, targetWeaponRotY, d20);
            rig.rightWeaponPivot.rotation.z = dampWithAlpha(rig.rightWeaponPivot.rotation.z, targetWeaponRotZ, d20);
          }
          if (rig.leftShieldPivot && !isFarAnimLod) {
            rig.leftShieldPivot.rotation.x = dampWithAlpha(rig.leftShieldPivot.rotation.x, targetShieldRotX, d20);
            rig.leftShieldPivot.rotation.y = dampWithAlpha(rig.leftShieldPivot.rotation.y, targetShieldRotY, d20);
          }
          if ((rig.rightFingers || rig.leftFingers) && showDetail) {
            const fingerPose = computeHandFingerPose(handMode, this.world.elapsed, drawAlpha, this._fingerOut);
            applyRigHandCurl(rig.rightFingers, fingerPose.rightCurl, fingerPose.rightThumbOppose, d20);
            applyRigHandCurl(rig.leftFingers, fingerPose.leftCurl, fingerPose.leftThumbOppose, d20);
          }
          if (rig.bowStringMesh || rig.drawnArrowMesh) {
            const targetStringZ = archery ? archery.stringZ : 0.14;
            const targetArrowZ = archery ? archery.arrowZ : 0.26;
            if (rig.bowStringMesh) {
              rig.bowStringMesh.position.z = dampWithAlpha(rig.bowStringMesh.position.z, targetStringZ, d22);
            }
            if (rig.drawnArrowMesh) {
              rig.drawnArrowMesh.visible = archery ? archery.arrowVisible : true;
              rig.drawnArrowMesh.position.z = dampWithAlpha(rig.drawnArrowMesh.position.z, targetArrowZ, d22);
            }
          }

          if (rig.headGroup) {
            const turnLook = THREE.MathUtils.clamp(anim.turnVel * 0.085, -0.28, 0.28);
            let hYaw = turnLook;
            let hPitch = isTitleHeroSalute ? -0.1 : moving ? -0.045 : 0;
            if (isSwimming) {
              const breathTurn = moving ? Math.sin(swimCycle) * 0.34 : 0;
              hYaw = turnLook + breathTurn;
              hPitch = -0.24 + Math.max(0, Math.sin(swimCycle)) * 0.1;
            } else if (archery) {
              hYaw = archery.headYaw + turnLook * 0.35;
              hPitch = -0.05;
            } else if (!moving && u.windupTimer <= 0 && !isFarAnimLod) {
              hYaw = Math.sin(this.world.elapsed * 0.9 + u.stridePhase) * 0.19 + turnLook;
              hPitch = Math.sin(this.world.elapsed * 1.6 + u.stridePhase) * 0.045;
            }
            rig.headGroup.rotation.y = dampWithAlpha(rig.headGroup.rotation.y, hYaw, d16);
            rig.headGroup.rotation.x = dampWithAlpha(rig.headGroup.rotation.x, hPitch, d16);
          }

          if (showDetail && !isFarAnimLod) {
            // Expressive close-up facial animation: physiological blink, gaze saccades, furrowed brows & jaw/lip sync
            const faceMode =
              u.hitFlashTimer > 0
                ? 'hit_flash'
                : isTitleHeroSalute || (isCaster && (u.windupTimer > 0 || u.buffTimer > 0))
                  ? 'cast'
                  : u.windupTimer > 0 || isAttackFollowThrough
                    ? 'windup'
                    : speedNorm > 0.65
                      ? 'sprint'
                      : 'idle';
            const facePose = computeFacialExpressionPose(faceMode, this.world.elapsed, u.stridePhase, this._faceOut);

            applyRigEyelidBlink(rig.eyelidLeft, facePose.blinkAmount, 0.036, 0.024);
            applyRigEyelidBlink(rig.eyelidRight, facePose.blinkAmount, 0.036, 0.024);

            const targetGazeX = THREE.MathUtils.clamp(
              anim.turnVel * 0.0022 + facePose.gazeOffsetX * 0.035,
              -0.0048,
              0.0048,
            );
            const targetGazeY = u.windupTimer > 0 || isTitleHeroSalute ? 0.0018 : -0.0006;
            anim.gazeX = dampWithAlpha(anim.gazeX, targetGazeX, d16);
            anim.gazeY = dampWithAlpha(anim.gazeY, targetGazeY, d16);
            applyRigPupilGaze(rig.eyePupilLeft, anim.gazeX, anim.gazeY);
            applyRigPupilGaze(rig.eyePupilRight, anim.gazeX, anim.gazeY);

            applyRigBrowOffset(rig.browLeft, -1, facePose.browFurrow, 0.016, 0.55, d18);
            applyRigBrowOffset(rig.browRight, 1, facePose.browFurrow, 0.016, 0.55, d18);

            if (rig.jawGroup || rig.upperLip) {
              anim.jawOpen = dampWithAlpha(anim.jawOpen, facePose.jawOpen, d18);
              if (rig.jawGroup) rig.jawGroup.rotation.x = anim.jawOpen;
              if (rig.upperLip) {
                const baseLipY = (rig.upperLip.userData.baseY as number | undefined) ?? rig.upperLip.position.y;
                rig.upperLip.position.y = baseLipY + anim.jawOpen * 0.022 + facePose.lipTension * 0.006;
              }
            }
          }
        }

        const cloakLodDistSq = isTitle ? 0 : distSq;
        if (rig.cloakCloth && rig.cloakMesh && !isFarAnimLod && cloakLodDistSq <= 784) {
          rig.cloakMesh.rotation.x = 0;
          const isMidCloak = cloakLodDistSq > 256;
          if (!isMidCloak || (this.renderFrameCounter & 1) === 0) {
            const jumpVel =
              u.jumpTime > 0
                ? Math.cos((u.jumpTime / Math.max(0.1, u.jumpDuration)) * Math.PI) * 5.2
                : u.landSquashTimer > 0
                  ? -2.2 * (u.landSquashTimer / 0.24)
                  : 0;
            const cp = this._cloakParams;
            cp.forwardSpeed = speed;
            cp.turnVel = anim.turnVel;
            cp.verticalVel = jumpVel;
            cp.windX = Math.sin(this.world.elapsed * 0.7 + u.stridePhase * 0.25) * 1.15;
            cp.windZ = -0.9 + Math.cos(this.world.elapsed * 0.55 + u.stridePhase * 0.2) * 0.65;
            cp.elapsed = this.world.elapsed;
            cp.torsoPitch = rig.bodyGroup.rotation.x + (rig.torsoGroup ? rig.torsoGroup.rotation.x * 0.5 : 0);
            stepCloakVerlet(rig.cloakCloth, rig.cloakMesh.geometry, isMidCloak ? safeDt * 2 : safeDt, cp);
          }
        } else if (rig.cloakMesh) {
          const speedBillow = u.jumpTime > 0 ? 0.42 : moving ? 0.24 : 0.05;
          rig.cloakMesh.rotation.x = isFarAnimLod
            ? speedBillow
            : speedBillow + Math.sin(this.world.elapsed * 4.5 + u.stridePhase) * 0.07;
        }

        if (rig.carryMesh) {
          if (u.order.type === 'gather' && u.order.returning && u.order.carrying) {
            rig.carryMesh.visible = true;
            rig.carryMesh.material = u.order.carrying === 'gold' ? this.palette.gold : this.palette.timber;
          } else {
            rig.carryMesh.visible = false;
          }
        }

        rig.selectionRing.visible = selectedSet.has(u.id);
        rig.buffRing.visible =
          u.buffTimer > 0 ||
          (u.stealthTimer ?? 0) > 0 ||
          (Boolean(uStats.isBoss) && (u.bossPhase ?? 1) >= 2);
        if (rig.buffRing.visible) {
          rig.buffRing.rotation.z = worldElapsed * (uStats.isBoss ? 2.6 : 1.8);
        }

        const flashScale = u.hitFlashTimer > 0 ? 1.09 : isTitleHeroSalute ? 1.05 : 1;
        if (u.jumpTime > 0) {
          rig.bodyGroup.userData.unitBodyScale = false;
          rig.bodyGroup.scale.set(0.92 * flashScale, 1.12 * flashScale, 0.92 * flashScale);
        } else if (u.landSquashTimer > 0) {
          rig.bodyGroup.userData.unitBodyScale = false;
          const sqScale = u.landSquashTimer / 0.24;
          rig.bodyGroup.scale.set((1 + 0.16 * sqScale) * flashScale, (1 - 0.14 * sqScale) * flashScale, (1 + 0.16 * sqScale) * flashScale);
        } else if (flashScale !== 1) {
          rig.bodyGroup.userData.unitBodyScale = false;
          rig.bodyGroup.scale.setScalar(flashScale);
        } else if (!rig.bodyGroup.userData.unitBodyScale) {
          rig.bodyGroup.userData.unitBodyScale = true;
          rig.bodyGroup.scale.setScalar(1);
        }

        rig.hpBg.visible = isPlayingPhase;
        rig.hpFill.visible = isPlayingPhase;
        if (isPlayingPhase) {
          const hpRatio = Math.max(0.01, u.hp / u.maxHp);
          rig.hpBg.quaternion.copy(this.camera.quaternion);
          rig.hpFill.quaternion.copy(this.camera.quaternion);
          rig.hpFill.scale.x = hpRatio;
          let barW = rig.hpBg.userData.barW as number | undefined;
          if (barW === undefined) {
            barW = (rig.hpBg.geometry as THREE.PlaneGeometry).parameters.width;
            rig.hpBg.userData.barW = barW;
          }
          rig.hpFill.position.x = -(1 - hpRatio) * (barW * 0.48);
        }
      }
    }

    for (const [id, rig] of this.unitRigs.entries()) {
      if (!activeUnitIds.has(id)) {
        this.disposeDynamicObjectGeometries(rig.root);
        this.scene.remove(rig.root);
        this.unitRigs.delete(id);
      }
    }

    const buildings = this.world.buildings;
    for (let bi = 0; bi < buildings.length; bi++) {
      const b = buildings[bi];
      let rig = this.buildingRigs.get(b.id);
      if (!rig) {
        rig = buildBuildingMesh(b.kind, this.palette, this.textures, b.faction);
        rig.root.position.set(b.x, groundHeightAt(b.x, b.z, ch), b.z);
        this.scene.add(rig.root);
        this.buildingRigs.set(b.id, rig);
      }

      const bldDiscovered =
        this.world.phase === 'title' ||
        b.faction === 'player' ||
        getFogStateAt(this.world, b.x, b.z) >= 1;
      rig.root.visible = !b.dead && bldDiscovered;
      if (b.dead || !bldDiscovered) continue;

      rig.scaffoldGroup.visible = Boolean(b.underConstruction);
      if (b.underConstruction) {
        rig.root.userData.builtComplete = false;
        const buildRatio = Math.max(0.08, b.buildProgress ?? 0.1);
        rig.structureGroup.scale.set(1, 0.22 + 0.78 * buildRatio, 1);
      } else if (!rig.root.userData.builtComplete) {
        rig.root.userData.builtComplete = true;
        rig.structureGroup.scale.set(1, 1, 1);
      }

      rig.selectionRing.visible = this.world.selectedBuildingId === b.id;
      const showBldHp =
        b.faction !== 'neutral' &&
        this.world.phase === 'playing' &&
        (b.hp < b.maxHp || Boolean(b.underConstruction) || rig.selectionRing.visible);
      rig.hpBg.visible = showBldHp;
      rig.hpFill.visible = showBldHp;
      if (showBldHp) {
        const hpRatio = Math.max(0.01, b.hp / b.maxHp);
        rig.hpBg.quaternion.copy(this.camera.quaternion);
        rig.hpFill.quaternion.copy(this.camera.quaternion);
        rig.hpFill.scale.x = hpRatio;
      }

      const bdx = b.x - focusX;
      const bdz = b.z - focusZ;
      const animateBldFx = isTitle || bdx * bdx + bdz * bdz <= 2500;
      if (rig.flameMesh) {
        const showFlame =
          b.kind === 'mayak'
            ? Boolean(b.captured)
            : b.kind === 'sacred_stone'
              ? true
              : !b.underConstruction;
        rig.flameMesh.visible = showFlame;
        if (showFlame && animateBldFx) {
          const capturedStone = b.kind === 'sacred_stone' && Boolean(b.captured);
          const speedMul = capturedStone ? 3.2 : b.kind === 'sacred_stone' ? 0.9 : 1.8;
          rig.flameMesh.rotation.y = this.world.elapsed * speedMul;
          const baseScale = b.kind === 'sacred_stone' ? (capturedStone ? 1.24 : 0.72) : 1.0;
          const pulseY = baseScale * (0.92 + Math.sin(this.world.elapsed * 9.5 + b.x) * 0.18);
          const pulseXZ = baseScale * (0.94 + Math.cos(this.world.elapsed * 7.2 + b.z) * 0.08);
          rig.flameMesh.scale.set(pulseXZ, pulseY, pulseXZ);
          if (b.kind === 'sacred_stone') {
            rig.flameMesh.position.y = (capturedStone ? 2.15 : 1.82) + Math.sin(this.world.elapsed * 2.8 + b.x) * 0.1;
          }
        }
      }
      if (rig.orbitShards && animateBldFx) {
        const baseOrbitY = b.kind === 'fountain' ? 2.5 : 4.55;
        rig.orbitShards.rotation.y = this.world.elapsed * 0.9;
        rig.orbitShards.position.y = baseOrbitY + Math.sin(this.world.elapsed * 2.1) * 0.22;
      }
    }

    const resources = this.world.resources;
    for (let ri = 0; ri < resources.length; ri++) {
      const r = resources[ri];
      let mesh = this.resourceMeshes.get(r.id);
      if (!mesh) {
        mesh = buildResourceMesh(r.kind, this.palette, this.textures);
        mesh.position.set(r.x, groundHeightAt(r.x, r.z, ch), r.z);
        this.scene.add(mesh);
        this.resourceMeshes.set(r.id, mesh);
      }
      mesh.visible =
        r.remaining > 0 &&
        (this.world.phase === 'title' || getFogStateAt(this.world, r.x, r.z) >= 1);
    }

    const activeRelicIds = this._activeRelicIds;
    activeRelicIds.clear();
    const relicDrops = this.world.relicDrops;
    for (let di = 0; di < relicDrops.length; di++) {
      const d = relicDrops[di];
      activeRelicIds.add(d.id);
      let mesh = this.relicMeshes.get(d.id);
      if (!mesh) {
        mesh = buildRelicMesh(d.relicId, this.palette);
        mesh.position.set(d.x, groundHeightAt(d.x, d.z, ch), d.z);
        mesh.userData.gemObj = mesh.getObjectByName('relic_gem') ?? null;
        this.scene.add(mesh);
        this.relicMeshes.set(d.id, mesh);
      }
      mesh.visible = this.world.phase === 'title' || getFogStateAt(this.world, d.x, d.z) >= 1;
      if (mesh.visible) {
        const gem = mesh.userData.gemObj as THREE.Object3D | null | undefined;
        if (gem) {
          gem.rotation.y = this.world.elapsed * 2.1;
          gem.position.y = 0.92 + Math.sin(this.world.elapsed * 3.2 + d.x) * 0.12;
        }
      }
    }
    for (const [id, mesh] of this.relicMeshes.entries()) {
      if (!activeRelicIds.has(id)) {
        this.disposeDynamicObjectGeometries(mesh);
        this.scene.remove(mesh);
        this.relicMeshes.delete(id);
      }
    }

    const activeProjIds = this._activeProjIds;
    activeProjIds.clear();
    const projectiles = this.world.projectiles;
    for (let pi = 0; pi < projectiles.length; pi++) {
      const p = projectiles[pi];
      activeProjIds.add(p.id);
      let mesh = this.projectileMeshes.get(p.id);
      if (!mesh) {
        const isArrow = p.style === 'arrow' || p.style === 'tower';
        const isBolt = p.style === 'bolt';
        const geo = isBolt ? this.boltGeom : isArrow ? this.arrowGeom : this.orbGeom;
        const mat = isBolt
          ? this.boltMat
          : isArrow
            ? this.arrowMat
            : p.style === 'spirit'
              ? this.spiritMat
              : p.style === 'frost'
                ? this.frostMat
                : this.bogMat;
        mesh = this.projectilePool.pop();
        if (mesh) {
          mesh.geometry = geo;
          mesh.material = mat;
          mesh.rotation.set(0, 0, 0);
          mesh.visible = true;
        } else {
          mesh = new THREE.Mesh(geo, mat);
          this.fxPoolGroup.add(mesh);
        }
        this.projectileMeshes.set(p.id, mesh);
      }
      const py = groundHeightAt(p.x, p.z, ch) + p.y;
      mesh.position.set(p.x, py, p.z);
      if (p.style === 'arrow' || p.style === 'tower' || p.style === 'bolt') {
        mesh.lookAt(p.targetX, groundHeightAt(p.targetX, p.targetZ, ch) + 0.8, p.targetZ);
        mesh.rotateX(Math.PI / 2);
      } else {
        mesh.rotation.y += 0.2;
      }
    }
    for (const [id, mesh] of this.projectileMeshes) {
      if (!activeProjIds.has(id)) {
        mesh.visible = false;
        if (this.projectilePool.length < 64) {
          this.projectilePool.push(mesh);
        } else {
          this.fxPoolGroup.remove(mesh);
        }
        this.projectileMeshes.delete(id);
      }
    }

    if (telegraphBoss) {
      this.bossTelegraphMesh.visible = true;
      this.bossTelegraphMesh.position.set(
        telegraphBoss.bossTelegraphX,
        groundHeightAt(telegraphBoss.bossTelegraphX, telegraphBoss.bossTelegraphZ, ch) + 0.06,
        telegraphBoss.bossTelegraphZ,
      );
      const t = 1 - telegraphBoss.bossTelegraphTimer / 0.72;
      this.bossTelegraphMesh.scale.setScalar(0.35 + t * 0.65);
    } else {
      this.bossTelegraphMesh.visible = false;
    }

    if (this.world.phase === 'playing' && this.world.commandMode === 'build' && this.world.pendingBuildKind) {
      const kind = this.world.pendingBuildKind;
      const rad = BUILDING_STATS[kind].radius;
      const canPlace = canPlaceBuilding(this.world, kind, this.hoverWorldX, this.hoverWorldZ).ok;
      const colHex = canPlace ? 0x52f28e : 0xff492e;
      this.buildPreviewGroup.visible = true;
      this.buildPreviewGroup.position.set(
        this.hoverWorldX,
        groundHeightAt(this.hoverWorldX, this.hoverWorldZ, ch),
        this.hoverWorldZ,
      );
      this.buildPreviewRing.scale.setScalar(rad);
      this.buildPreviewBody.scale.set(rad, 1, rad);
      (this.buildPreviewRing.material as THREE.MeshBasicMaterial).color.setHex(colHex);
      (this.buildPreviewBody.material as THREE.MeshBasicMaterial).color.setHex(colHex);
    } else {
      this.buildPreviewGroup.visible = false;
    }

    let rallyBld: WorldState['buildings'][number] | undefined;
    if (this.world.phase === 'playing' && this.world.selectedBuildingId) {
      for (let i = 0; i < this.world.buildings.length; i++) {
        const b = this.world.buildings[i];
        if (
          b.id === this.world.selectedBuildingId &&
          !b.dead &&
          b.faction === 'player' &&
          !b.underConstruction &&
          (b.kind === 'detinets' || b.kind === 'kazarma' || b.kind === 'kapishche')
        ) {
          rallyBld = b;
          break;
        }
      }
    }
    if (rallyBld && rallyBld.rallyX !== undefined && rallyBld.rallyZ !== undefined) {
      this.rallyMarkerGroup.visible = true;
      this.rallyMarkerGroup.position.set(
        rallyBld.rallyX,
        groundHeightAt(rallyBld.rallyX, rallyBld.rallyZ, ch),
        rallyBld.rallyZ,
      );
    } else {
      this.rallyMarkerGroup.visible = false;
    }

    this.updateFogTexture();
    } finally {
      clearStealthDetectorCache();
    }
  }

  private triggerHitStop(
    duration: number,
    traumaImpulse: number,
    sourceX?: number,
    sourceZ?: number,
  ): void {
    this.world.trauma = Math.min(1, this.world.trauma + traumaImpulse);
    if (sourceX !== undefined && sourceZ !== undefined) {
      const imp = computeCameraRecoilImpulse(
        sourceX - this.camTargetX,
        sourceZ - this.camTargetZ,
        traumaImpulse * 9.5,
      );
      this.camRecoilVx += imp.vx;
      this.camRecoilVz += imp.vz;
    }
    if (this.hitStopCooldown <= 0) {
      this.hitStopTimer = Math.max(this.hitStopTimer, duration);
      this.hitStopCooldown = 0.28;
    }
  }

  private trySpawnShieldParrySparks(x: number, y: number, z: number): boolean {
    for (const u of this.world.units) {
      if (u.dead) continue;
      if (u.kind !== 'voivode' && u.kind !== 'ratnik' && u.kind !== 'morovik' && u.kind !== 'kostnoy_griden') {
        continue;
      }
      const dx = u.x - x;
      const dz = u.z - z;
      if (dx * dx + dz * dz <= 3.6) {
        this.particles.spawnBurst(x, y + 1.05, z, 11, 0xffe484, 5.4, 0.9, 5.0, 0.34);
        this.spawnGroundRing(x, z, 0xffe484, 0.18, 1.15, 0.26);
        const rig = this.unitRigs.get(u.id);
        if (rig?.leftShieldPivot) {
          rig.leftShieldPivot.rotation.y -= 0.28;
        }
        return true;
      }
    }
    return false;
  }

  private applyUnitHitRecoil(x: number, z: number, strength = 0.24): void {
    for (const u of this.world.units) {
      if (u.dead) continue;
      const dx = u.x - x;
      const dz = u.z - z;
      if (dx * dx + dz * dz <= 3.24) {
        const rig = this.unitRigs.get(u.id);
        if (rig?.animState) {
          rig.animState.hitFlashTimer = 0.06;
          rig.animState.hitLeanX = -strength;
          const sign = (u.id.charCodeAt(u.id.length - 1) & 1) === 0 ? 1 : -1;
          rig.animState.hitLeanZ = sign * strength * 0.45;
        }
      }
    }
  }

  private scatterRavensNear(x: number, z: number, radius = 32): void {
    const rSq = radius * radius;
    for (const rv of this.ravens) {
      const dx = rv.cx - x;
      const dz = rv.cz - z;
      if (dx * dx + dz * dz <= rSq) {
        rv.scatterTimer = Math.max(rv.scatterTimer, 3.4);
      }
    }
  }

  private processWorldEvents(): void {
    const ch = this.world.chapter ?? 1;
    let urgentHudFlush = false;
    for (const ev of this.world.events) {
      const gy = groundHeightAt(ev.x, ev.z, ch);
      const inShallowWater = gy < -0.25;
      const dirX = ev.dirX ?? 0;
      const dirZ = ev.dirZ ?? 1;
      if (ev.type === 'hit') {
        this.particles.spawnDirectionalSparks(
          ev.x,
          gy + 1.0,
          ev.z,
          dirX,
          dirZ,
          ev.parry ? 0xffe484 : ev.faction === 'nav' ? 0x56f092 : 0xff7b47,
          6,
          3.8,
          0.78,
        );
        if (inShallowWater) {
          this.particles.spawnDirectionalSparks(ev.x, gy + 0.35, ev.z, dirX, dirZ, 0x8be4ff, 5, 3.2, 0.72);
          audioEngine.playWaterSplash(0.75);
        }
        this.applyUnitHitRecoil(ev.x, ev.z, 0.18);
        const shieldParry = this.trySpawnShieldParrySparks(ev.x, gy, ev.z) || Boolean(ev.parry);
        if (shieldParry) {
          this.triggerHitStop(0.055, 0.16, ev.x, ev.z);
        }
        audioEngine.playHit(false, shieldParry);
      } else if (ev.type === 'heavy_hit') {
        this.particles.spawnDirectionalSparks(
          ev.x,
          gy + 1.1,
          ev.z,
          dirX,
          dirZ,
          ev.parry ? 0xffeb96 : 0xffb347,
          14,
          5.6,
          1.0,
        );
        if (inShallowWater) {
          this.particles.spawnDirectionalSparks(ev.x, gy + 0.4, ev.z, dirX, dirZ, 0x99ebff, 8, 4.4, 0.85);
          audioEngine.playWaterSplash(1.05);
        }
        this.applyUnitHitRecoil(ev.x, ev.z, 0.3);
        const parried = this.trySpawnShieldParrySparks(ev.x, gy, ev.z) || Boolean(ev.parry);
        this.triggerHitStop(parried ? 0.068 : 0.054, parried ? 0.28 : 0.22, ev.x, ev.z);
        audioEngine.playHit(true, parried);
      } else if (ev.type === 'kill') {
        this.particles.spawnDirectionalSparks(
          ev.x,
          gy + 1.0,
          ev.z,
          dirX,
          dirZ,
          ev.faction === 'nav' ? 0x45e68b : 0xd9483b,
          20,
          6.0,
          1.25,
        );
        this.triggerHitStop(ev.faction === 'nav' ? 0.055 : 0.045, 0.24, ev.x, ev.z);
        audioEngine.playHit(true, false);
      } else if (ev.type === 'thunder_clap') {
        this.particles.spawnBurst(ev.x, gy + 0.7, ev.z, 28, 0x7de2f4, 8.2, 1.35, 3.5, 0.7);
        this.spawnGroundRing(ev.x, ev.z, 0x7de2f4, 0.5, 6.8, 0.55);
        this.spawnImpactDecal(ev.x, ev.z, 0x4bc8e8, 3.4, 2.8, 0.36);
        this.scatterRavensNear(ev.x, ev.z);
        this.combatFlashIntensity = Math.max(this.combatFlashIntensity, 1.8);
        this.combatFlashColor = 0x7de2f4;
        this.triggerHitStop(0.075, 0.42, ev.x, ev.z);
        audioEngine.playThunderClap();
      } else if (ev.type === 'war_cry') {
        this.particles.spawnBurst(ev.x, gy + 1.2, ev.z, 20, 0xffbe42, 6.2, 1.15, -0.5, 0.85);
        this.spawnGroundRing(ev.x, ev.z, 0xffbe42, 0.6, 8.5, 0.65);
        this.combatFlashIntensity = Math.max(this.combatFlashIntensity, 1.4);
        this.combatFlashColor = 0xffbe42;
        audioEngine.playWarHorn();
      } else if (ev.type === 'sunfire') {
        this.particles.spawnBurst(ev.x, gy + 1.0, ev.z, 24, 0xff8533, 5.8, 1.1, 1.2, 0.75);
        this.spawnGroundRing(ev.x, ev.z, 0xff9b3d, 0.4, 5.5, 0.52);
        this.spawnImpactDecal(ev.x, ev.z, 0xd9581a, 2.8, 2.6, 0.38);
        this.combatFlashIntensity = Math.max(this.combatFlashIntensity, 1.5);
        this.combatFlashColor = 0xff8533;
        audioEngine.playChime(false);
      } else if (ev.type === 'frost_nova') {
        this.particles.spawnBurst(ev.x, gy + 0.8, ev.z, 28, 0x8ae8ff, 7.6, 1.25, 2.0, 0.72);
        this.spawnGroundRing(ev.x, ev.z, 0x8ae8ff, 0.5, 7.4, 0.55);
        this.spawnImpactDecal(ev.x, ev.z, 0x74d8ff, 3.6, 2.9, 0.36);
        this.combatFlashIntensity = Math.max(this.combatFlashIntensity, 1.8);
        this.combatFlashColor = 0x8ae8ff;
        this.triggerHitStop(0.065, 0.34, ev.x, ev.z);
        audioEngine.playFrostNova();
      } else if (ev.type === 'summon_wolf') {
        this.particles.spawnBurst(ev.x, gy + 0.9, ev.z, 22, 0x67d8ef, 5.4, 1.05, 1.0, 0.7);
        this.spawnGroundRing(ev.x, ev.z, 0x67d8ef, 0.5, 3.6, 0.55);
        audioEngine.playWolfHowl();
      } else if (ev.type === 'ancestral_mend') {
        this.particles.spawnBurst(ev.x, gy + 1.1, ev.z, 24, 0x6ce69c, 5.2, 1.05, -0.8, 0.85);
        this.spawnGroundRing(ev.x, ev.z, 0x6ce69c, 0.5, 7.5, 0.6);
        this.combatFlashIntensity = Math.max(this.combatFlashIntensity, 1.3);
        this.combatFlashColor = 0x6ce69c;
        audioEngine.playChime(true);
      } else if (ev.type === 'build_start') {
        this.particles.spawnBurst(ev.x, gy + 0.4, ev.z, 12, 0xd8a146, 4.0, 0.85, 3.0, 0.5);
        audioEngine.playOrderAck();
      } else if (ev.type === 'build_complete') {
        this.particles.spawnBurst(ev.x, gy + 1.5, ev.z, 26, 0xffdf6b, 5.5, 1.15, 2.0, 0.8);
        this.spawnGroundRing(ev.x, ev.z, 0xf2d085, 0.5, 3.5, 0.65);
        audioEngine.playBuildComplete();
      } else if (ev.type === 'upgrade_complete') {
        this.particles.spawnBurst(ev.x, gy + 1.8, ev.z, 26, 0xf2d085, 5.8, 1.1, 1.5, 0.85);
        this.spawnGroundRing(ev.x, ev.z, 0xf2d085, 0.6, 4.0, 0.7);
        audioEngine.playUpgradeComplete();
      } else if (ev.type === 'beacon_lit') {
        this.particles.spawnBurst(ev.x, gy + 2.2, ev.z, 30, 0xf2d085, 6.2, 1.35, 2.2, 0.85);
        this.spawnGroundRing(ev.x, ev.z, 0xf2d085, 0.5, 4.6, 0.72);
        this.spawnImpactDecal(ev.x, ev.z, 0xf2c864, 3.2, 3.2, 0.34);
        audioEngine.playChime(true);
        this.fogDirty = true;
        this.chronicleToastSeq += 1;
        this.activeChronicleToast = { id: this.chronicleToastSeq, type: 'beacon' };
        this.chronicleToastTimer = 4.2;
        urgentHudFlush = true;
      } else if (ev.type === 'quest_complete') {
        this.particles.spawnBurst(ev.x, gy + 1.8, ev.z, 34, 0xffdf6b, 6.5, 1.4, 2.5, 0.9);
        this.spawnGroundRing(ev.x, ev.z, 0xffdf6b, 0.6, 5.5, 0.78);
        audioEngine.playUpgradeComplete();
        this.chronicleToastSeq += 1;
        this.activeChronicleToast = {
          id: this.chronicleToastSeq,
          type: 'quest',
          questId: ev.label as QuestId | undefined,
        };
        this.chronicleToastTimer = 4.2;
        urgentHudFlush = true;
      } else if (ev.type === 'relic_pickup') {
        this.particles.spawnBurst(ev.x, gy + 1.0, ev.z, 22, 0x7de2f4, 5.2, 1.05, 1.0, 0.75);
        this.spawnGroundRing(ev.x, ev.z, 0xf2d085, 0.3, 2.4, 0.55);
        audioEngine.playRelicPickup();
      } else if (ev.type === 'relic_use') {
        this.particles.spawnBurst(ev.x, gy + 1.1, ev.z, 24, 0x45e68b, 5.0, 1.0, -0.8, 0.8);
        this.spawnGroundRing(ev.x, ev.z, 0x45e68b, 0.4, 3.2, 0.6);
        audioEngine.playChime(true);
      } else if (ev.type === 'boss_telegraph') {
        audioEngine.playBossTelegraph();
      } else if (ev.type === 'boss_phase') {
        const p: 2 | 3 = ev.intensity === 3 ? 3 : 2;
        audioEngine.playBossPhaseRoar(p);
        this.combatFlashIntensity = Math.max(this.combatFlashIntensity, 2.0);
        this.combatFlashColor = p === 3 ? 0xff492e : 0x52f28e;
        this.particles.spawnBurst(
          ev.x,
          gy + 1.5,
          ev.z,
          36,
          p === 3 ? 0xff492e : 0x52f28e,
          8.5,
          1.55,
          4.0,
          0.9,
        );
        this.spawnGroundRing(ev.x, ev.z, p === 3 ? 0xff492e : 0x52f28e, 0.7, 9.5, 0.85);
        this.scatterRavensNear(ev.x, ev.z, 45);
        this.activeBossPhaseBanner = p;
        this.bossPhaseBannerTimer = 6.0;
        urgentHudFlush = true;
      } else if (ev.type === 'boss_slam') {
        this.particles.spawnBurst(ev.x, gy + 0.6, ev.z, 30, 0x52f28e, 7.6, 1.45, 5.0, 0.75);
        this.spawnGroundRing(ev.x, ev.z, 0xff492e, 0.6, (ev.intensity ?? 1) === 3 ? 7.0 : 6.2, 0.55);
        this.spawnImpactDecal(ev.x, ev.z, 0x261a14, 3.8, 3.2, 0.48);
        this.scatterRavensNear(ev.x, ev.z);
        this.combatFlashIntensity = Math.max(this.combatFlashIntensity, 1.7);
        this.combatFlashColor = 0xff492e;
        this.triggerHitStop(0.082, 0.48, ev.x, ev.z);
        audioEngine.playThunderClap();
      } else if (ev.type === 'arrow_shot') {
        audioEngine.playArrow();
      } else if (ev.type === 'level_up') {
        this.particles.spawnBurst(ev.x, gy + 1.2, ev.z, 24, 0xffdf6b, 4.5, 1.2, -1.2, 1.0);
        this.spawnGroundRing(ev.x, ev.z, 0xffdf6b, 0.4, 3.4, 0.7);
        audioEngine.playChime(true);
        const h = getHero(this.world);
        this.chronicleToastSeq += 1;
        this.activeChronicleToast = {
          id: this.chronicleToastSeq,
          type: 'level',
          level: h?.level,
        };
        this.chronicleToastTimer = 3.8;
        urgentHudFlush = true;
      } else if (ev.type === 'hero_jump') {
        this.particles.spawnBurst(ev.x, gy + 0.5, ev.z, 16, 0x9fe4ff, 5.2, 0.9, 2.5, 0.48);
        this.spawnGroundRing(ev.x, ev.z, 0x9fe4ff, 0.35, 2.3, 0.38);
        audioEngine.playJump();
      } else if (ev.type === 'hero_land') {
        this.particles.spawnBurst(ev.x, gy + 0.4, ev.z, 24, 0xffbe55, 6.8, 1.15, 4.2, 0.55);
        this.spawnGroundRing(ev.x, ev.z, 0xffbe55, 0.4, 3.8, 0.48);
        this.spawnImpactDecal(ev.x, ev.z, 0x3b2c1a, 2.2, 2.4, 0.4);
        this.combatFlashIntensity = Math.max(this.combatFlashIntensity, 1.5);
        this.combatFlashColor = 0xffbe55;
        this.triggerHitStop(0.068, 0.36, ev.x, ev.z);
        audioEngine.playHit(true);
      } else if (ev.type === 'wave_start') {
        audioEngine.playWarHorn();
        urgentHudFlush = true;
      } else if (ev.type === 'veteran_rank') {
        this.particles.spawnBurst(ev.x, gy + 1.35, ev.z, 26, 0xffdf6b, 5.2, 1.25, -0.6, 0.9);
        this.spawnGroundRing(ev.x, ev.z, 0xf2d085, 0.35, 3.0, 0.65);
        audioEngine.playChime(true);
        this.chronicleToastSeq += 1;
        this.activeChronicleToast = {
          id: this.chronicleToastSeq,
          type: 'veteran',
          unitKind: ev.label as UnitKind | undefined,
        };
        this.chronicleToastTimer = 3.8;
        urgentHudFlush = true;
      } else if (ev.type === 'scenario_beat') {
        if (ev.label === 'kurgan_shattered') {
          this.particles.spawnBurst(ev.x, gy + 1.4, ev.z, 34, 0xb87dff, 8.0, 1.4, 3.8, 0.85);
          this.spawnGroundRing(ev.x, ev.z, 0xb87dff, 0.6, 8.2, 0.72);
          this.spawnImpactDecal(ev.x, ev.z, 0x7c4dff, 4.2, 3.4, 0.4);
          this.scatterRavensNear(ev.x, ev.z, 55);
          this.combatFlashIntensity = Math.max(this.combatFlashIntensity, 1.7);
          this.combatFlashColor = 0xb87dff;
          this.triggerHitStop(0.078, 0.42, ev.x, ev.z);
          audioEngine.playThunderClap();
        } else if (ev.label === 'frontier_stone_1' || ev.label === 'frontier_stone_2') {
          this.particles.spawnBurst(ev.x, gy + 1.8, ev.z, 26, 0x73e8ff, 5.6, 1.25, -0.4, 0.85);
          this.spawnGroundRing(ev.x, ev.z, 0x73e8ff, 0.4, 4.8, 0.68);
          audioEngine.playSanctumChord();
          this.fogDirty = true;
        }
        this.chronicleToastSeq += 1;
        this.activeChronicleToast = {
          id: this.chronicleToastSeq,
          type: 'scenario',
          scenarioKey: ev.label,
        };
        this.chronicleToastTimer = 5.2;
        urgentHudFlush = true;
      } else if (ev.type === 'deposit') {
        this.particles.spawnMote(ev.x, gy + 2.2, ev.z, 0xf2c94c, 1.05);
      }
    }
    if (urgentHudFlush) {
      this.hudAccum = 0;
      this.emitHudSnapshot();
    }
  }

  private getTitleShowcaseAngle(ch: ChapterId, hx: number, hz: number): number {
    if (
      this.cachedTitleAngleCh === ch &&
      Math.abs(this.cachedTitleAngleHx - hx) < 0.05 &&
      Math.abs(this.cachedTitleAngleHz - hz) < 0.05
    ) {
      return this.cachedTitleAngle;
    }
    const layout = getMapLayout(ch);
    const preferred = Math.atan2(hx - layout.detinets.x, hz - layout.detinets.z);
    const camDist = 5.4;
    let bestAngle = preferred;
    let bestScore = -Infinity;

    for (let i = 0; i < 24; i++) {
      const a = preferred + (i / 24) * Math.PI * 2;
      const sx = Math.sin(a);
      const cz = Math.cos(a);
      const camX = hx + sx * camDist;
      const camZ = hz + cz * camDist;

      let minClear = Infinity;
      const dx = camX - hx;
      const dz = camZ - hz;
      const lenSq = dx * dx + dz * dz;
      const invLenSq = lenSq > 1e-5 ? 1 / lenSq : 0;
      for (let bi = 0; bi < this.world.buildings.length; bi++) {
        const b = this.world.buildings[bi];
        const pad = b.radius + 1.65;
        const t = invLenSq > 0 ? Math.max(0.15, Math.min(1.15, ((b.x - hx) * dx + (b.z - hz) * dz) * invLenSq)) : 0.5;
        const px = hx + dx * t;
        const pz = hz + dz * t;
        const bdx = b.x - px;
        const bdz = b.z - pz;
        const dist = Math.sqrt(bdx * bdx + bdz * bdz) - pad;
        if (dist < minClear) minClear = dist;
      }

      for (let ri = 0; ri < this.world.resources.length; ri++) {
        const r = this.world.resources[ri];
        if (r.remaining <= 0) continue;
        const rdx = r.x - camX;
        const rdz = r.z - camZ;
        const dCam = Math.sqrt(rdx * rdx + rdz * rdz) - (r.radius + 1.1);
        if (dCam < minClear) minClear = dCam;
      }

      const align = Math.cos(a - preferred) * 0.6;
      const score = Math.min(minClear, 5.0) + align;
      if (score > bestScore) {
        bestScore = score;
        bestAngle = a;
      }
    }
    this.cachedTitleAngleCh = ch;
    this.cachedTitleAngleHx = hx;
    this.cachedTitleAngleHz = hz;
    this.cachedTitleAngle = bestAngle;
    return bestAngle;
  }

  private updateCamera(dt: number, elapsed: number): void {
    const ch = this.world.chapter ?? 1;
    if (this.world.phase === 'title') {
      const layout = getMapLayout(ch);
      const hero = getHero(this.world);
      const hx = hero ? hero.x : layout.playerUnits.voivode.x;
      const hz = hero ? hero.z : layout.playerUnits.voivode.z;
      const hy = groundHeightAt(hx, hz, ch);
      const baseAngle = this.getTitleShowcaseAngle(ch, hx, hz);
      const orbitAngle = baseAngle + Math.sin(elapsed * 0.24) * 0.1;
      const camDist = 5.0;
      const orbitCamX = hx + Math.sin(orbitAngle) * camDist;
      const orbitCamZ = hz + Math.cos(orbitAngle) * camDist;
      const orbitY = hy + 2.26 + Math.sin(elapsed * 0.32) * 0.08;

      const camRightX = Math.cos(orbitAngle);
      const camRightZ = -Math.sin(orbitAngle);
      const lookX = hx - camRightX * 1.24;
      const lookY = hy + 1.12;
      const lookZ = hz - camRightZ * 1.24;

      this.keyLight.position.set(hx + Math.sin(orbitAngle + 0.65) * 16, hy + 20, hz + Math.cos(orbitAngle + 0.65) * 16);
      this.keyLight.target.position.set(hx, hy, hz);

      if (this.titleTransitionTimer > 0) {
        const rawT = Math.min(1, Math.max(0, 1 - this.titleTransitionTimer / 0.72));
        const ease = rawT * rawT * (3 - 2 * rawT);
        const targetY = groundHeightAt(layout.cameraHome.x, layout.cameraHome.z, ch);
        const destCamX = layout.cameraHome.x + Math.sin(0.72) * (23.5 * 0.72);
        const destCamY = targetY + 23.5 * 0.78;
        const destCamZ = layout.cameraHome.z + Math.cos(0.72) * (23.5 * 0.72);
        this.camera.position.set(
          THREE.MathUtils.lerp(orbitCamX, destCamX, ease),
          THREE.MathUtils.lerp(orbitY, destCamY, ease),
          THREE.MathUtils.lerp(orbitCamZ, destCamZ, ease),
        );
        this.camera.lookAt(
          THREE.MathUtils.lerp(lookX, layout.cameraHome.x, ease),
          THREE.MathUtils.lerp(lookY, targetY + 0.8, ease),
          THREE.MathUtils.lerp(lookZ, layout.cameraHome.z, ease),
        );
        return;
      }

      this.camera.position.set(orbitCamX, orbitY, orbitCamZ);
      this.camera.lookAt(lookX, lookY, lookZ);
      return;
    }

    const kb = this.settings.keyBindings;
    const panSpeed = 22 * dt;
    const forwardX = -Math.sin(this.camYaw);
    const forwardZ = -Math.cos(this.camYaw);
    const rightX = Math.cos(this.camYaw);
    const rightZ = -Math.sin(this.camYaw);

    if (this.keysHeld.has(kb.panUp) || this.keysHeld.has('KeyW')) {
      this.camGoalX += forwardX * panSpeed;
      this.camGoalZ += forwardZ * panSpeed;
    }
    if (this.keysHeld.has(kb.panDown) || this.keysHeld.has('KeyS')) {
      this.camGoalX -= forwardX * panSpeed;
      this.camGoalZ -= forwardZ * panSpeed;
    }
    if (this.keysHeld.has(kb.panLeft) || this.keysHeld.has('KeyA')) {
      this.camGoalX -= rightX * panSpeed;
      this.camGoalZ -= rightZ * panSpeed;
    }
    if (this.keysHeld.has(kb.panRight) || this.keysHeld.has('KeyD')) {
      this.camGoalX += rightX * panSpeed;
      this.camGoalZ += rightZ * panSpeed;
    }
    if (this.keysHeld.has(kb.rotateLeft)) {
      this.camYawGoal -= 1.6 * dt;
    }
    if (this.keysHeld.has(kb.rotateRight)) {
      this.camYawGoal += 1.6 * dt;
    }

    if (Math.abs(this.virtualStickX) > 0.03 || Math.abs(this.virtualStickY) > 0.03) {
      const stickPan = 24 * dt;
      // Screen-up (-virtualStickY) moves camera forward; screen-right (+virtualStickX) moves camera right
      this.camGoalX += (rightX * this.virtualStickX - forwardX * this.virtualStickY) * stickPan;
      this.camGoalZ += (rightZ * this.virtualStickX - forwardZ * this.virtualStickY) * stickPan;
    }

    const camLimit = Math.max(20, this.getMapHalfSize() - 4);
    this.camGoalX = THREE.MathUtils.clamp(this.camGoalX, -camLimit, camLimit);
    this.camGoalZ = THREE.MathUtils.clamp(this.camGoalZ, -camLimit, camLimit);

    this.camTargetX = THREE.MathUtils.damp(this.camTargetX, this.camGoalX, 10, dt);
    this.camTargetZ = THREE.MathUtils.damp(this.camTargetZ, this.camGoalZ, 10, dt);
    this.camDist = THREE.MathUtils.damp(this.camDist, this.camDistGoal, 10, dt);
    this.camYaw = THREE.MathUtils.damp(this.camYaw, this.camYawGoal, 10, dt);

    const recoilStep = stepRecoilDamping(
      this.camRecoilX,
      this.camRecoilZ,
      this.camRecoilVx,
      this.camRecoilVz,
      dt,
      this._recoilOut,
    );
    this.camRecoilX = recoilStep.x;
    this.camRecoilZ = recoilStep.z;
    this.camRecoilVx = recoilStep.vx;
    this.camRecoilVz = recoilStep.vz;

    let shakeX = 0;
    let shakeY = 0;
    let shakeZ = 0;
    let targetRoll = 0;
    let pitchKick = 0;
    if (this.world.trauma > 1e-4) {
      const traumaSq = this.world.trauma * this.world.trauma;
      const shake = traumaSq * 0.48;
      const shakeT = this.world.elapsed * 47.0;
      shakeX = (Math.sin(shakeT * 1.13) * 0.65 + (Math.random() - 0.5) * 0.35) * shake;
      shakeY = (Math.cos(shakeT * 1.37) * 0.65 + (Math.random() - 0.5) * 0.35) * shake * 0.72;
      shakeZ = (Math.sin(shakeT * 0.89 + 1.7) * 0.65 + (Math.random() - 0.5) * 0.35) * shake;
      targetRoll = (Math.sin(shakeT * 0.79) * 0.65 + (Math.random() - 0.5) * 0.35) * traumaSq * 0.036;
      pitchKick = Math.cos(shakeT * 0.94) * traumaSq * 0.014;
    }
    this.shakeRollAngle = THREE.MathUtils.damp(this.shakeRollAngle, targetRoll, 22, dt);

    const elev = this.camDist * 0.78;
    const horiz = this.camDist * 0.72;
    const targetY = groundHeightAt(this.camTargetX, this.camTargetZ, ch);
    const camYawSin = Math.sin(this.camYaw);
    const camYawCos = Math.cos(this.camYaw);

    this.camera.position.set(
      this.camTargetX + camYawSin * horiz + shakeX + this.camRecoilX,
      targetY + elev + shakeY,
      this.camTargetZ + camYawCos * horiz + shakeZ + this.camRecoilZ,
    );
    this.camera.lookAt(
      this.camTargetX + this.camRecoilX * 0.65,
      targetY + 0.8,
      this.camTargetZ + this.camRecoilZ * 0.65,
    );
    if (Math.abs(this.shakeRollAngle) > 1e-4) {
      this.camera.rotateZ(this.shakeRollAngle);
    }
    if (Math.abs(pitchKick) > 1e-4) {
      this.camera.rotateX(pitchKick);
    }

    // Texel-snap shadow frustum target (56-unit ortho span) to prevent sub-texel shadow crawl during camera pan
    const shadowSize = this.keyLight.shadow.mapSize.x || 1024;
    const shadowTexel = 56 / shadowSize;
    const snapX = Math.round(this.camTargetX / shadowTexel) * shadowTexel;
    const snapZ = Math.round(this.camTargetZ / shadowTexel) * shadowTexel;
    this.keyLight.position.set(snapX + 22, 28, snapZ + 20);
    this.keyLight.target.position.set(snapX, 0, snapZ);
  }

  private updateEffects(dt: number, elapsed: number): void {
    const ch = this.world.chapter ?? 1;
    const layout = getMapLayout(ch);
    const biome = getBiomeForChapter(ch);

    const skyMat = this.skyMesh.material as THREE.ShaderMaterial;
    skyMat.uniforms.uTime.value = elapsed;

    const terrainMat = this.terrainMesh?.material as THREE.MeshStandardMaterial | undefined;
    if (terrainMat?.userData.shader) {
      terrainMat.userData.shader.uniforms.uTime.value = elapsed;
    }

    const waterMat = this.waterMesh.material as THREE.MeshPhysicalMaterial;
    if (waterMat.userData.shader) {
      waterMat.userData.shader.uniforms.uTime.value = elapsed;
    }
    for (let i = 0; i < this.foliageMaterials.length; i++) {
      const fm = this.foliageMaterials[i];
      if (fm.userData.shader) {
        fm.userData.shader.uniforms.uTime.value = elapsed;
      }
    }

    if (this.rallyMarkerGroup.visible) {
      this.rallyRingMesh.rotation.z = elapsed * 1.4;
      const pulse = 0.92 + Math.sin(elapsed * 4.5) * 0.1;
      this.rallyRingMesh.scale.setScalar(pulse);
      this.rallyFlagMesh.rotation.y = Math.sin(elapsed * 4.8) * 0.25;
    }
    if (this.bossTelegraphMesh.visible) {
      this.bossTelegraphMesh.rotation.y = elapsed * 1.45;
    }

    let activeBoss: WorldState['units'][number] | undefined;
    let primaryHero: WorldState['units'][number] | undefined;
    let fallbackHero: WorldState['units'][number] | undefined;
    for (let i = 0; i < this.world.units.length; i++) {
      const u = this.world.units[i];
      if (u.dead) continue;
      const uStats = UNIT_STATS[u.kind];
      if (!activeBoss && uStats.isBoss) {
        activeBoss = u;
      }
      if (u.faction === 'player' && uStats.isHero) {
        if (u.kind === 'voivode' && !primaryHero) primaryHero = u;
        else if (!fallbackHero) fallbackHero = u;
      }
    }
    let firstKurganOrMonolith: WorldState['buildings'][number] | undefined;
    let firstWispAnchor: WorldState['buildings'][number] | undefined;
    let firstAliveMonolith: WorldState['buildings'][number] | undefined;
    let capturedBeacons = 0;
    let damagedMonoliths = 0;
    for (let i = 0; i < this.world.buildings.length; i++) {
      const b = this.world.buildings[i];
      if (b.dead) continue;
      if (!firstKurganOrMonolith && (b.kind === 'kurgan' || b.kind === 'monolith')) {
        firstKurganOrMonolith = b;
      }
      if (!firstWispAnchor && (b.kind === 'mayak' || b.kind === 'fountain')) {
        firstWispAnchor = b;
      }
      if (b.kind === 'mayak' && b.captured) {
        capturedBeacons++;
      } else if (b.kind === 'monolith') {
        if (!firstAliveMonolith) firstAliveMonolith = b;
        if (b.hp < b.maxHp * 0.82) damagedMonoliths++;
      }
    }

    for (let idx = 0; idx < this.fireLights.length; idx++) {
      const fl = this.fireLights[idx];
      const isMonolithLight = idx === 3;
      const flicker = Math.sin(elapsed * 9.5 + fl.phase) * 0.1 + Math.sin(elapsed * 16.3 + fl.phase) * 0.06;
      if (isMonolithLight && activeBoss) {
        const bp = activeBoss.bossPhase ?? 1;
        fl.light.color.setHex(bp >= 3 ? 0xff3824 : layout.palette.monolithLightColor);
        const phaseScale = bp >= 3 ? 1.85 : bp === 2 ? 1.48 : 1.15;
        fl.light.intensity = fl.baseIntensity * phaseScale * (1 + flicker * 1.4);
      } else {
        if (isMonolithLight) fl.light.color.setHex(layout.palette.monolithLightColor);
        fl.light.intensity = fl.baseIntensity * (1 + flicker);
      }
    }

    const isTitlePhase = this.world.phase === 'title';
    const highPerfFx = this.settings.graphics !== 'low';
    if (highPerfFx) {
      for (let i = 0; i < this.mistMeshes.length; i++) {
        const m = this.mistMeshes[i];
        if (!m.mesh.visible) continue;
        if (!isTitlePhase) {
          const mdx = m.baseX - this.camTargetX;
          const mdz = m.baseZ - this.camTargetZ;
          if (mdx * mdx + mdz * mdz > 4900) continue;
        }
        m.mesh.position.x = m.baseX + Math.sin(elapsed * 0.25 + m.phase) * 2.2 * m.speed;
        m.mesh.position.z = m.baseZ + Math.cos(elapsed * 0.22 + m.phase) * 1.8 * m.speed;
        m.mesh.rotation.y = elapsed * 0.04 * m.speed;
      }
    }

    for (let i = 0; i < this.campfireFlames.length; i++) {
      const cf = this.campfireFlames[i];
      const dx = cf.x - this.camTargetX;
      const dz = cf.z - this.camTargetZ;
      if (!isTitlePhase && dx * dx + dz * dz > 2500) continue;
      cf.flame.rotation.y = elapsed * 2.4 + cf.phase;
      const py = 0.85 + Math.sin(elapsed * 11 + cf.phase) * 0.18;
      const px = 0.92 + Math.cos(elapsed * 8.4 + cf.phase) * 0.08;
      cf.flame.scale.set(px, py, px);
    }

    this.combatFlashIntensity = Math.max(0, this.combatFlashIntensity - dt * 3.2);
    const hero = primaryHero ?? fallbackHero;
    if (hero && highPerfFx) {
      const gy = groundHeightAt(hero.x, hero.z, ch);
      const baseHeroInt = this.settings.graphics === 'cinematic' ? 5.6 : this.settings.graphics === 'high' ? 4.6 : 3.2;
      const isSalute = isTitlePhase && this.titleHeroActionTimer > 0;
      const surge = isSalute ? 1.65 : hero.buffTimer > 0 ? 1.52 : hero.jumpTime > 0 ? 1.4 : hero.windupTimer > 0 ? 1.25 : 1.0;
      const flashRatio = THREE.MathUtils.clamp(this.combatFlashIntensity * 0.55, 0, 1);
      const heroHex = isSalute
        ? 0xffb357
        : hero.buffTimer > 0 || hero.jumpTime > 0
          ? 0xffe07d
          : hero.windupTimer > 0
            ? 0xffbe63
            : 0xffa44c;
      _color.setHex(heroHex);
      if (flashRatio > 0.01) {
        _flashColor.setHex(this.combatFlashColor);
        _color.lerp(_flashColor, flashRatio);
      }
      this.heroLight.color.copy(_color);
      this.heroLight.intensity =
        baseHeroInt * surge * (0.94 + Math.sin(elapsed * 9.5) * 0.06) + this.combatFlashIntensity * 4.2;
      this.heroLight.position.set(hero.x, gy + hero.y + 1.85, hero.z);
    } else {
      this.heroLight.intensity = 0;
    }

    if (highPerfFx) {
      const ravenGoalLerp = Math.min(1, dt * 0.45);
      const hasMonolithOrKurgan = firstKurganOrMonolith !== undefined;
      const monGoalX = firstKurganOrMonolith ? firstKurganOrMonolith.x : 0;
      const monGoalZ = firstKurganOrMonolith ? firstKurganOrMonolith.z : 0;
      for (let i = 0; i < this.ravens.length; i++) {
        const rv = this.ravens[i];
        if (rv.scatterTimer > 0) {
          rv.scatterTimer = Math.max(0, rv.scatterTimer - dt);
        }
        const goalCx = hasMonolithOrKurgan ? monGoalX : rv.homeCx;
        const goalCz = hasMonolithOrKurgan ? monGoalZ : rv.homeCz;
        rv.cx += (goalCx - rv.cx) * ravenGoalLerp;
        rv.cz += (goalCz - rv.cz) * ravenGoalLerp;

        const scatterBoost = rv.scatterTimer > 0 ? rv.scatterTimer / 3.4 : 0;
        const a = elapsed * rv.speed * (1 + scatterBoost * 0.85) + rv.phase;
        const rOrbit = rv.radius + scatterBoost * 4.5;
        const x = rv.cx + Math.cos(a) * rOrbit;
        const z = rv.cz + Math.sin(a) * rOrbit;
        const y = rv.baseY + scatterBoost * 3.8 + Math.sin(elapsed * 1.7 + rv.phase) * 0.8;
        rv.group.position.set(x, y, z);
        rv.group.rotation.y = -a + (rv.speed > 0 ? 0 : Math.PI);
        const flap = Math.sin(elapsed * (9.5 + scatterBoost * 6.5) + rv.phase) * 0.55;
        rv.leftWing.rotation.z = flap;
        rv.rightWing.rotation.z = -flap;
      }
    }

    const beaconPulseSpeed = 1.6 + capturedBeacons * 0.55;
    const beaconTime = elapsed * beaconPulseSpeed;
    const totemBaseRot = elapsed * (0.4 + capturedBeacons * 0.28);
    const totemPulseAmp = 0.04 + capturedBeacons * 0.02;
    for (let i = 0; i < this.totemSunRings.length; i++) {
      const sr = this.totemSunRings[i];
      sr.rotation.z = totemBaseRot + i;
      const sc = 1 + Math.sin(beaconTime + i) * totemPulseAmp;
      sr.scale.setScalar(sc);
    }
    const archPulseAmp = 0.05 + capturedBeacons * 0.025;
    for (let i = 0; i < this.archRunes.length; i++) {
      const ar = this.archRunes[i];
      const scY = 1 + Math.sin(beaconTime + i * 1.3) * archPulseAmp;
      ar.scale.set(1, scY, 1);
    }

    if (this.settings.graphics !== 'low') {
      this.wispSpawnAccum += dt;
      if (this.wispSpawnAccum >= 0.48) {
        this.wispSpawnAccum = 0;
        if (firstWispAnchor) {
          const wx = firstWispAnchor.x + (Math.random() - 0.5) * 6.5;
          const wz = firstWispAnchor.z + (Math.random() - 0.5) * 6.5;
          const wispColor = firstWispAnchor.kind === 'mayak' && firstWispAnchor.captured ? 0xf2d085 : 0x73e8ff;
          this.particles.spawnMote(wx, groundHeightAt(wx, wz, ch) + 0.8 + Math.random() * 0.8, wz, wispColor, 0.72);
        }
      }
    }

    for (let i = this.ringFxList.length - 1; i >= 0; i--) {
      const fx = this.ringFxList[i];
      fx.life -= dt;
      if (fx.life <= 0) {
        fx.mesh.visible = false;
        if (this.groundRingPool.length < 24) {
          this.groundRingPool.push(fx.mesh);
        } else {
          this.fxPoolGroup.remove(fx.mesh);
          (fx.mesh.material as THREE.Material).dispose();
        }
        const lastIdx = this.ringFxList.length - 1;
        if (i !== lastIdx) this.ringFxList[i] = this.ringFxList[lastIdx];
        this.ringFxList.pop();
        continue;
      }
      const p = 1 - fx.life / fx.maxLife;
      const sc = fx.startScale + (fx.endScale - fx.startScale) * p;
      fx.mesh.scale.setScalar(sc);
      (fx.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.85;
    }

    for (let i = this.impactDecalFxList.length - 1; i >= 0; i--) {
      const dfx = this.impactDecalFxList[i];
      dfx.life -= dt;
      if (dfx.life <= 0) {
        dfx.mesh.visible = false;
        if (this.impactDecalPool.length < 24) {
          this.impactDecalPool.push(dfx.mesh);
        } else {
          this.fxPoolGroup.remove(dfx.mesh);
          (dfx.mesh.material as THREE.Material).dispose();
        }
        const lastIdx = this.impactDecalFxList.length - 1;
        if (i !== lastIdx) this.impactDecalFxList[i] = this.impactDecalFxList[lastIdx];
        this.impactDecalFxList.pop();
        continue;
      }
      const alpha = Math.min(1, dfx.life / Math.max(0.25, dfx.maxLife * 0.55));
      (dfx.mesh.material as THREE.MeshBasicMaterial).opacity = dfx.baseOpacity * alpha;
    }

    this.emberSpawnAccum += dt;
    if (this.emberSpawnAccum >= 0.16) {
      this.emberSpawnAccum = 0;
      this.particles.spawnMote(
        layout.detinets.x + 1.5 + (Math.random() - 0.5) * 1.4,
        groundHeightAt(layout.detinets.x, layout.detinets.z, ch) + 1.8,
        layout.detinets.z + 2.2,
        0xff8c38,
        0.7,
      );
      this.particles.spawnMote(
        layout.kapishche.x + (Math.random() - 0.5) * 1.2,
        groundHeightAt(layout.kapishche.x, layout.kapishche.z, ch) + 1.4,
        layout.kapishche.z + 1.2,
        0xffaa44,
        0.65,
      );
      this.particles.spawnMote(
        layout.kazarma.x - 2.4 + (Math.random() - 0.5) * 0.9,
        groundHeightAt(layout.kazarma.x, layout.kazarma.z, ch) + 1.1,
        layout.kazarma.z + 1.8,
        0xff7b29,
        0.55,
      );
      if (firstAliveMonolith) {
        this.particles.spawnMote(
          firstAliveMonolith.x + (Math.random() - 0.5) * 2.6,
          groundHeightAt(firstAliveMonolith.x, firstAliveMonolith.z, ch) + 1.2,
          firstAliveMonolith.z + (Math.random() - 0.5) * 2.6,
          layout.palette.monolithLightColor,
          0.85,
        );
      }
    }

    const isPlaying = this.world.phase === 'playing';
    const battleTension = isPlaying
      ? THREE.MathUtils.clamp(
          this.world.wave * 0.24 + (activeBoss ? 0.35 : 0) + damagedMonoliths * 0.14,
          0,
          1,
        )
      : 0;

    if (this.scene.fog instanceof THREE.FogExp2) {
      const baseFogDensity = layout.palette.fogDensity * (this.world.phase === 'title' ? 1.48 : 1.0);
      this.scene.fog.density = baseFogDensity * (1 + battleTension * 0.26);
    }

    this.thunderFlash = Math.max(0, this.thunderFlash - dt * 4.5);
    if (isPlaying && battleTension > 0.22 && this.settings.graphics !== 'low') {
      this.thunderTimer -= dt * (0.85 + battleTension * 0.9);
      if (this.thunderTimer <= 0) {
        this.thunderTimer = 9.5 + Math.random() * 8.5 - battleTension * 3.5;
        this.thunderFlash = 0.85 + battleTension * 0.35;
        audioEngine.playDistantThunder();
      }
    } else {
      this.thunderFlash = 0;
    }

    const baseRim = layout.palette.rimIntensity * (this.world.phase === 'title' ? 0.92 : 0.84);
    const rimBoost =
      this.world.phase === 'title'
        ? this.titleHeroActionTimer > 0
          ? 0.45
          : 0.12
        : battleTension * 0.28 + Math.min(0.65, this.combatFlashIntensity * 0.3);
    if (this.thunderFlash > 0.02) {
      _color.setHex(layout.palette.rimColor);
      _flashColor.setHex(0xb8dcff);
      _color.lerp(_flashColor, Math.min(1, this.thunderFlash));
      this.rimLight.color.copy(_color);
      this.rimLight.intensity = baseRim + rimBoost + this.thunderFlash * 1.45;
      this.keyLight.intensity =
        layout.palette.keyIntensity * (this.world.phase === 'title' ? 0.74 : 0.72) +
        this.thunderFlash * 0.72;
    } else {
      this.rimLight.color.setHex(layout.palette.rimColor);
      this.rimLight.intensity = baseRim + rimBoost;
      this.keyLight.intensity =
        layout.palette.keyIntensity * (this.world.phase === 'title' ? 0.74 : 0.72);
    }

    if (highPerfFx) {
      this.weatherSpawnAccum += dt;
      const weatherInterval = isTitlePhase
        ? 0.075
        : Math.max(0.062, 0.11 - battleTension * 0.045);
      if (this.weatherSpawnAccum >= weatherInterval) {
        this.weatherSpawnAccum = 0;
        const heroFocus = isTitlePhase ? hero : undefined;
        const focusX = heroFocus ? heroFocus.x : this.camTargetX;
        const focusZ = heroFocus ? heroFocus.z : this.camTargetZ;
        const spread = isTitlePhase ? 18 : 28;
        const wx = focusX + (Math.random() - 0.5) * spread;
        const wz = focusZ + (Math.random() - 0.5) * spread;
        const wy = groundHeightAt(wx, wz, ch);

        if (biome.weatherKind === 'snow') {
          this.particles.spawnWeatherMote(
            wx,
            wy + 7.5 + Math.random() * 3.5,
            wz,
            0xdcf0ff,
            (Math.random() - 0.5) * 1.1 - 0.45 - battleTension * 0.9,
            -2.0 - Math.random() * 0.8 - battleTension * 0.9,
            (Math.random() - 0.5) * 1.1,
            0,
            0.5 + Math.random() * 0.3,
            3.2,
          );
        } else if (biome.weatherKind === 'ash') {
          const isEmber = Math.random() < 0.36 + battleTension * 0.16;
          this.particles.spawnWeatherMote(
            wx,
            wy + (isEmber ? 0.5 : 5.0 + Math.random() * 3.5),
            wz,
            isEmber ? 0xff7a33 : 0x9e958e,
            (Math.random() - 0.5) * (1.4 + battleTension * 1.2),
            isEmber ? 0.9 + Math.random() * 0.7 : -0.9 - Math.random() * 0.5,
            (Math.random() - 0.5) * 1.4,
            0,
            isEmber ? 0.48 : 0.42,
            2.5,
          );
        } else if (this.world.phase === 'title') {
          const isLeaf = Math.random() < 0.6;
          this.particles.spawnWeatherMote(
            wx,
            wy + (isLeaf ? 4.2 + Math.random() * 2.5 : 0.4 + Math.random() * 1.5),
            wz,
            isLeaf ? (Math.random() < 0.5 ? 0xb5652a : 0xd4963d) : 0xf2a54a,
            0.9 + (Math.random() - 0.5) * 0.7,
            isLeaf ? -0.75 - Math.random() * 0.35 : 0.45 + Math.random() * 0.35,
            (Math.random() - 0.5) * 0.8,
            0,
            isLeaf ? 0.46 : 0.38,
            2.8,
          );
        } else if (battleTension > 0.42 && Math.random() < 0.48) {
          this.particles.spawnWeatherMote(
            wx,
            wy + 7.2 + Math.random() * 3.0,
            wz,
            0x9cd2f5,
            -1.4 - battleTension * 0.9,
            -8.2 - Math.random() * 2.5,
            -0.6,
            0,
            0.34,
            0.95,
          );
        } else {
          this.particles.spawnWeatherMote(
            wx,
            wy + 0.6 + Math.random() * 2.2,
            wz,
            Math.random() < 0.5 ? 0xb4f87a : 0xf2d085,
            (Math.random() - 0.5) * 0.8,
            0.25 + Math.random() * 0.45,
            (Math.random() - 0.5) * 0.8,
            -0.08,
            0.44,
            2.1,
          );
        }
      }

      this.buildSparkAccum += dt;
      if (this.buildSparkAccum >= 0.24) {
        this.buildSparkAccum = 0;
        for (let bi = 0; bi < this.world.buildings.length; bi++) {
          const b = this.world.buildings[bi];
          if (!b.dead && b.faction === 'player' && b.underConstruction) {
            const by = groundHeightAt(b.x, b.z, ch);
            this.particles.spawnMote(
              b.x + (Math.random() - 0.5) * b.radius,
              by + 0.8 + Math.random() * 0.8,
              b.z + (Math.random() - 0.5) * b.radius,
              0xffc55c,
              0.6,
            );
          }
        }
      }
    }

    this.particles.update(dt);
  }

  private startLoop(): void {
    this.lastFrameMs = performance.now();

    const afterDraw = (cb: () => void) => {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (this.disposed) return;
      const nowMs = performance.now();
      const rawDt = Math.min(Math.max(0, (nowMs - this.lastFrameMs) / 1000), 0.05);
      this.lastFrameMs = nowMs;
      const prevPhase = this.world.phase;
      if (this.hitStopTimer > 0) this.hitStopTimer = Math.max(0, this.hitStopTimer - rawDt);
      if (this.hitStopCooldown > 0) this.hitStopCooldown = Math.max(0, this.hitStopCooldown - rawDt);
      const simDt = this.hitStopTimer > 0 ? rawDt * 0.14 : rawDt;

      if (this.world.phase === 'title') {
        this.world.elapsed += rawDt;
        if (this.titleHeroActionTimer > 0) {
          this.titleHeroActionTimer = Math.max(0, this.titleHeroActionTimer - rawDt);
        }
        if (this.titleTransitionTimer > 0) {
          this.titleTransitionTimer = Math.max(0, this.titleTransitionTimer - rawDt);
          if (this.titleTransitionTimer === 0 && this.pendingTransitionCb) {
            const cb = this.pendingTransitionCb;
            this.pendingTransitionCb = null;
            cb();
          }
        }
      } else if (this.world.phase === 'playing') {
        this.fogUpdateAccum += rawDt;
        if (this.bossPhaseBannerTimer > 0) {
          this.bossPhaseBannerTimer = Math.max(0, this.bossPhaseBannerTimer - rawDt);
          if (this.bossPhaseBannerTimer === 0) this.activeBossPhaseBanner = null;
        }
        if (this.chronicleToastTimer > 0) {
          this.chronicleToastTimer = Math.max(0, this.chronicleToastTimer - rawDt);
          if (this.chronicleToastTimer === 0) this.activeChronicleToast = null;
        }
        stepWorld(this.world, simDt);
        this.processWorldEvents();
        if (
          Boolean(this.world.isNight) !== this.lastMoodNight ||
          Boolean(this.world.blizzardActive) !== this.lastMoodBlizzard
        ) {
          this.syncAtmosphereMood(this.world.chapter ?? 1);
        }
        if ((this.world.phase as string) === 'gameover' && prevPhase === 'playing') {
          if (this.world.outcome === 'victory') audioEngine.playVictoryFanfare();
          else audioEngine.playDefeatToll();
        }
      }

      this.syncMeshesToWorld(simDt);
      this.updateCamera(rawDt, this.world.elapsed);
      this.updateEffects(simDt, this.world.elapsed);

      if (this.composer && !this.isSoftwareGl && (this.settings.graphics === 'high' || this.settings.graphics === 'cinematic')) {
        this.composer.render();
      } else {
        this.renderer.render(this.scene, this.camera);
      }

      this.updateWorldSpacePrompt();

      this.hudAccum += rawDt;
      if ((this.world.phase === 'playing' && this.hudAccum >= 0.1) || this.world.phase !== prevPhase) {
        this.hudAccum = 0;
        this.emitHudSnapshot();
      }

      if (this.isSoftwareGl) {
        afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    tick();
  }

  private computeMusicZone(): MusicZone {
    if (this.world.phase === 'title') return 'title';
    if (this.world.phase === 'gameover') {
      return this.world.outcome === 'victory' ? 'victory' : 'defeat';
    }

    // Separate alive units in one pass with early exit on active combat windup
    const units = this.world.units;
    const pUnits = this._musicPlayerUnits;
    const nUnits = this._musicNavUnits;
    pUnits.length = 0;
    nUnits.length = 0;

    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      if (u.dead) continue;
      if (u.faction === 'player') {
        if (u.windupTimer > 0) {
          pUnits.length = 0;
          nUnits.length = 0;
          return 'combat';
        }
        pUnits.push(u);
      } else if (u.faction === 'nav') {
        nUnits.push(u);
      }
    }

    if (pUnits.length > 0 && nUnits.length > 0) {
      for (let i = 0; i < nUnits.length; i++) {
        const nu = nUnits[i];
        const limit = UNIT_STATS[nu.kind].isBoss ? 14 : 7.5;
        const limitSq = limit * limit;
        for (let j = 0; j < pUnits.length; j++) {
          const pu = pUnits[j];
          const dx = nu.x - pu.x;
          if (Math.abs(dx) > limit) continue;
          const dz = nu.z - pu.z;
          if (Math.abs(dz) > limit) continue;
          if (dx * dx + dz * dz <= limitSq) {
            pUnits.length = 0;
            nUnits.length = 0;
            return 'combat';
          }
        }
      }
    }
    pUnits.length = 0;
    nUnits.length = 0;

    const hero = getHero(this.world) ?? getHero2(this.world);
    const fx = hero ? hero.x : this.camTargetX;
    const fz = hero ? hero.z : this.camTargetZ;
    const ch = this.world.chapter ?? 1;
    const layout = getMapLayout(ch);

    const creekDist = getRiverDistance(ch, fx, fz);
    if (creekDist <= 6.2) return 'river';
    for (let i = 0; i < layout.monoliths.length; i++) {
      const m = layout.monoliths[i];
      const dx = fx - m.x;
      const dz = fz - m.z;
      if (dx * dx + dz * dz <= 289) return 'cursed_woods';
    }
    if (ch === 1 && fx - fz > 8) return 'cursed_woods';
    return 'sanctuary';
  }

  private countAliveIdsInGroup(group: string[] | undefined, aliveIds: Set<string>): number {
    if (!group || group.length === 0) return 0;
    let c = 0;
    for (let i = 0; i < group.length; i++) {
      if (aliveIds.has(group[i])) c++;
    }
    return c;
  }

  private syncAbilityArrayCache(src: AbilityState[], cache: AbilityState[]): AbilityState[] {
    if (src.length === cache.length) {
      let same = true;
      for (let i = 0; i < src.length; i++) {
        const a = src[i];
        const b = cache[i];
        if (
          a.id !== b.id ||
          a.remainingCooldown !== b.remainingCooldown ||
          Boolean(a.autocast) !== Boolean(b.autocast) ||
          a.manaCost !== b.manaCost ||
          a.cooldown !== b.cooldown
        ) {
          same = false;
          break;
        }
      }
      if (same) return cache;
    }
    const next: AbilityState[] = new Array(src.length);
    for (let i = 0; i < src.length; i++) {
      next[i] = { ...src[i] };
    }
    return next;
  }

  private syncQuestArrayCache(src: QuestState[] | undefined, cache: QuestState[]): QuestState[] {
    if (!src || src.length === 0) return EMPTY_QUEST_ARRAY;
    if (src.length === cache.length) {
      let same = true;
      for (let i = 0; i < src.length; i++) {
        const a = src[i];
        const b = cache[i];
        if (
          a.id !== b.id ||
          a.progress !== b.progress ||
          a.target !== b.target ||
          a.completed !== b.completed ||
          a.title !== b.title
        ) {
          same = false;
          break;
        }
      }
      if (same) return cache;
    }
    const next: QuestState[] = new Array(src.length);
    for (let i = 0; i < src.length; i++) {
      next[i] = { ...src[i] };
    }
    return next;
  }

  private syncDialogueArrayCache(
    src: ActiveDialogueLine[] | undefined,
    cache: ActiveDialogueLine[],
  ): ActiveDialogueLine[] {
    if (!src || src.length === 0) return EMPTY_DIALOGUE_ARRAY;
    if (src.length === cache.length) {
      let same = true;
      for (let i = 0; i < src.length; i++) {
        const a = src[i];
        const b = cache[i];
        if (a.id !== b.id || a.speaker !== b.speaker || a.text !== b.text) {
          same = false;
          break;
        }
      }
      if (same) return cache;
    }
    const next: ActiveDialogueLine[] = new Array(src.length);
    for (let i = 0; i < src.length; i++) {
      next[i] = { ...src[i] };
    }
    return next;
  }

  private emitHudSnapshot(): void {
    rebuildStealthDetectors(this.world);
    try {
      const supply = getSupplyCounts(this.world);
      const hero = getHero(this.world);
      const hero2 = getHero2(this.world);
      const activeHeroKind = this.getActiveHeroKind();
      const musicZone = this.computeMusicZone();
      audioEngine.setMusicContext(musicZone, this.world.phase);

      if (this._cachedSnapshotWorld !== this.world) {
        this._cachedSnapshotWorld = this.world;
        this._cachedSeenKindsLen = -1;
        this._cachedEggsLen = -1;
        this._cachedUpgradesMask = -1;
        this._cachedSlainKills = -1;
        this._cachedMinimapResChapter = null;
        this._cachedAbilities = [];
        this._cachedHero2Abilities = [];
        this._cachedActiveHeroAbilities = [];
        this._cachedQuests = EMPTY_QUEST_ARRAY;
        this._cachedDialogues = EMPTY_DIALOGUE_ARRAY;
        this._cachedAvailableHeroes = [];
        this._cachedMinimapBuildings = [];
        this._cachedIdleWorkerIds = EMPTY_STRING_ARRAY;
      }

      // Single pass over buildings: monolith HP, stronghold, selectedBuilding, minimapBuildings (dirty-checked)
      let monolithHp = 0;
      let monolithMaxHpSum = 0;
      let monolithCount = 0;
      let stronghold: WorldState['buildings'][number] | undefined;
      let bld: WorldState['buildings'][number] | undefined;
      const selectedBldId = this.world.selectedBuildingId;
      const cachedMB = this._cachedMinimapBuildings;
      let mbIdx = 0;
      let mbDirty = false;
      let nextMinimapBuildings: HudSnapshot['minimapBuildings'] | null = null;

      for (let i = 0; i < this.world.buildings.length; i++) {
        const b = this.world.buildings[i];
        if (b.kind === 'monolith') {
          monolithCount++;
          monolithHp += Math.max(0, b.hp);
          monolithMaxHpSum += b.maxHp;
        } else if (b.kind === 'detinets') {
          stronghold = b;
        }
        if (!b.dead) {
          if (selectedBldId && b.id === selectedBldId) {
            bld = b;
          }
          if (b.faction === 'player' || b.faction === 'neutral' || getFogStateAt(this.world, b.x, b.z) >= 1) {
            if (!mbDirty) {
              const prev = mbIdx < cachedMB.length ? cachedMB[mbIdx] : null;
              if (
                prev &&
                prev.x === b.x &&
                prev.z === b.z &&
                prev.faction === b.faction &&
                prev.kind === b.kind &&
                prev.underConstruction === b.underConstruction &&
                prev.captured === b.captured
              ) {
                mbIdx++;
              } else {
                mbDirty = true;
                nextMinimapBuildings = cachedMB.slice(0, mbIdx);
              }
            }
            if (mbDirty && nextMinimapBuildings) {
              nextMinimapBuildings.push({
                x: b.x,
                z: b.z,
                faction: b.faction,
                kind: b.kind,
                underConstruction: b.underConstruction,
                captured: b.captured,
              });
            }
          }
        }
      }
      if (!mbDirty && mbIdx !== cachedMB.length) {
        mbDirty = true;
        nextMinimapBuildings = cachedMB.slice(0, mbIdx);
      }
      if (mbDirty && nextMinimapBuildings) {
        this._cachedMinimapBuildings = nextMinimapBuildings;
      }
      const minimapBuildings = this._cachedMinimapBuildings;
      const monolithMaxHp = monolithCount > 0 ? monolithMaxHpSum : 1900;

      // Single pass over units: aliveIds, selectedUnits, activeBoss, idleWorkerIds, minimapUnits
      const aliveIds = this._aliveUnitIds;
      aliveIds.clear();
      const selectedIdSet = this._selectedUnitIdSet;
      selectedIdSet.clear();
      for (let i = 0; i < this.world.selectedUnitIds.length; i++) {
        selectedIdSet.add(this.world.selectedUnitIds[i]);
      }

      const selectedUnits: HudSnapshot['selectedUnits'] = [];
      const idleWorkerIds: string[] = [];
      const minimapUnits: HudSnapshot['minimapUnits'] = [];
      let activeBoss: WorldState['units'][number] | undefined;

      for (let i = 0; i < this.world.units.length; i++) {
        const u = this.world.units[i];
        if (u.dead) continue;
        aliveIds.add(u.id);
        const s = UNIT_STATS[u.kind];
        if (!activeBoss && s.isBoss && u.faction === 'nav') {
          activeBoss = u;
        }
        if (u.faction === 'player' && u.kind === 'kholop' && u.order.type === 'idle') {
          idleWorkerIds.push(u.id);
        }
        if (selectedIdSet.has(u.id)) {
          const eff = getUnitEffectiveStats(this.world, u);
          selectedUnits.push({
            id: u.id,
            kind: u.kind,
            name: s.name,
            role: s.role,
            hp: Math.round(u.hp),
            maxHp: Math.round(u.maxHp),
            mp: Math.round(u.mp),
            maxMp: Math.round(u.maxMp),
            level: u.level,
            xp: Math.round(u.xp),
            xpToNext: Math.round(u.xpToNext),
            damage: eff.damage,
            armor: eff.armor,
            buffed: u.buffTimer > 0,
            veteranKills: u.veteranKills ?? 0,
            isVeteran: !s.isHero && u.faction === 'player' && (u.veteranKills ?? 0) >= 3,
            fleeing: Boolean(u.fleeing),
            workerRole: u.workerRole,
            inventory: u.inventory ? [...u.inventory] : undefined,
          });
        }
        if (
          u.faction === 'player' ||
          (getFogStateAt(this.world, u.x, u.z) === 2 && !isUnitStealthed(this.world, u))
        ) {
          minimapUnits.push({
            x: u.x,
            z: u.z,
            faction: u.faction,
            isHero: Boolean(
              s.isHero ||
                (u.faction === 'player' && (u.kind === 'boss_leshy' || u.kind === 'boss_kikimora_pepelnaya')),
            ),
            isBoss: Boolean(s.isBoss && u.faction === 'nav'),
          });
        }
      }

      const cg1 = this.countAliveIdsInGroup(this.world.controlGroups?.[1], aliveIds);
      const cg2 = this.countAliveIdsInGroup(this.world.controlGroups?.[2], aliveIds);
      const cg3 = this.countAliveIdsInGroup(this.world.controlGroups?.[3], aliveIds);
      if (
        this._cachedControlGroups[1] !== cg1 ||
        this._cachedControlGroups[2] !== cg2 ||
        this._cachedControlGroups[3] !== cg3
      ) {
        this._cachedControlGroups = { 1: cg1, 2: cg2, 3: cg3 };
      }
      const controlGroups = this._cachedControlGroups;

      const selectedBuilding = bld
        ? {
            id: bld.id,
            kind: bld.kind,
            name: BUILDING_STATS[bld.kind].name,
            role: BUILDING_STATS[bld.kind].role,
            hp: Math.round(bld.hp),
            maxHp: Math.round(bld.maxHp),
            underConstruction: bld.underConstruction,
            buildProgress: bld.buildProgress,
            rallyRole: bld.rallyRole,
            autoRecruitTimer: bld.autoRecruitTimer,
            trainableUnits: bld.underConstruction ? [] : getTrainableUnitsForBuilding(this.world, bld.kind),
            queue: bld.queue.map((q) => ({ ...q })),
            researchQueue: bld.researchQueue ? { ...bld.researchQueue } : null,
          }
        : null;

      const bossInfo =
        activeBoss && this.world.phase === 'playing'
          ? {
              hp: Math.round(activeBoss.hp),
              maxHp: Math.round(activeBoss.maxHp),
              phase: activeBoss.bossPhase ?? 1,
              name: UNIT_STATS[activeBoss.kind].name,
            }
          : null;

      const idleWorkers = idleWorkerIds.length;
      if (idleWorkers === 0) {
        this._cachedIdleWorkerIds = EMPTY_STRING_ARRAY;
      } else {
        let sameIdle = idleWorkers === this._cachedIdleWorkerIds.length;
        if (sameIdle) {
          for (let i = 0; i < idleWorkers; i++) {
            if (idleWorkerIds[i] !== this._cachedIdleWorkerIds[i]) {
              sameIdle = false;
              break;
            }
          }
        }
        if (!sameIdle) {
          this._cachedIdleWorkerIds = idleWorkerIds;
        }
      }

      const currentObjective = this.world.phase === 'playing' ? computeCurrentObjective(this.world) : null;
      const playerIdlePulse =
        this.world.phase === 'playing' &&
        this.world.elapsed - (this.world.lastPlayerOrderTime ?? 0) >= 8;

      const rawAvailableHeroes = getAvailableHeroes(this.world);
      let heroesMatch = rawAvailableHeroes.length === this._cachedAvailableHeroes.length;
      if (heroesMatch) {
        for (let i = 0; i < rawAvailableHeroes.length; i++) {
          const h = rawAvailableHeroes[i];
          const ch = this._cachedAvailableHeroes[i];
          if (
            h.kind !== ch.kind ||
            Math.round(h.hp) !== ch.hp ||
            Math.round(h.maxHp) !== ch.maxHp ||
            h.level !== ch.level
          ) {
            heroesMatch = false;
            break;
          }
        }
      }
      if (!heroesMatch) {
        const nextHeroes: HudSnapshot['availableHeroes'] = new Array(rawAvailableHeroes.length);
        for (let i = 0; i < rawAvailableHeroes.length; i++) {
          const h = rawAvailableHeroes[i];
          nextHeroes[i] = {
            kind: h.kind,
            hp: Math.round(h.hp),
            maxHp: Math.round(h.maxHp),
            level: h.level,
          };
        }
        this._cachedAvailableHeroes = nextHeroes;
      }
      const availableHeroes = this._cachedAvailableHeroes;

      this._cachedAbilities = this.syncAbilityArrayCache(this.world.abilities, this._cachedAbilities);
      this._cachedHero2Abilities = this.syncAbilityArrayCache(this.world.hero2Abilities, this._cachedHero2Abilities);
      const activeHeroSrc =
        this.world.heroAbilitiesByKind?.[activeHeroKind] ??
        (activeHeroKind === 'vedunya' || activeHeroKind === 'boss_kikimora_pepelnaya'
          ? this.world.hero2Abilities
          : this.world.abilities);
      this._cachedActiveHeroAbilities = this.syncAbilityArrayCache(activeHeroSrc, this._cachedActiveHeroAbilities);

      // Downsample fog into reusable scratch buffer and rotate across preallocated ring buffers when changed
      downsampleFogForMinimap(this.world.fogGrid, this._minimapFogScratch);
      let fogChanged = this._minimapFogSnapshot.length !== this._minimapFogScratch.length;
      let fogExploredExpanded = fogChanged;
      if (!fogChanged) {
        for (let i = 0; i < this._minimapFogScratch.length; i++) {
          const prevVal = this._minimapFogSnapshot[i];
          const nextVal = this._minimapFogScratch[i];
          if (prevVal !== nextVal) {
            fogChanged = true;
            if ((prevVal === 0) !== (nextVal === 0)) {
              fogExploredExpanded = true;
            }
          }
        }
      }
      if (fogChanged) {
        this._minimapFogBufIdx = (this._minimapFogBufIdx + 1) % 3;
        const nextSnap = this._minimapFogBuffers[this._minimapFogBufIdx];
        for (let i = 0; i < this._minimapFogScratch.length; i++) {
          nextSnap[i] = this._minimapFogScratch[i];
        }
        this._minimapFogSnapshot = nextSnap;
      }

      let activeResCount = 0;
      const resources = this.world.resources;
      for (let i = 0; i < resources.length; i++) {
        if (resources[i].remaining > 0) activeResCount++;
      }
      const chId = this.world.chapter ?? 1;
      if (
        fogExploredExpanded ||
        this._cachedMinimapResChapter !== chId ||
        this._cachedMinimapResActiveCount !== activeResCount
      ) {
        this._cachedMinimapResChapter = chId;
        this._cachedMinimapResActiveCount = activeResCount;
        const nextRes: HudSnapshot['minimapResources'] = [];
        for (let i = 0; i < resources.length; i++) {
          const r = resources[i];
          if (r.remaining > 0 && getFogStateAt(this.world, r.x, r.z) >= 1) {
            nextRes.push({ x: r.x, z: r.z, kind: r.kind });
          }
        }
        this._cachedMinimapResources = nextRes;
      }
      const minimapResources = this._cachedMinimapResources;

      this._cachedDialogues = this.syncDialogueArrayCache(this.world.activeDialogues, this._cachedDialogues);
      const activeDialogues = this._cachedDialogues;

      const rawSeen = this.world.seenUnitKinds;
      const seenLen = rawSeen ? rawSeen.length : 0;
      if (seenLen !== this._cachedSeenKindsLen) {
        this._cachedSeenKindsLen = seenLen;
        this._cachedSeenUnitKinds = seenLen > 0 ? [...rawSeen!] : EMPTY_UNIT_KIND_ARRAY;
      }

      const rawEggs = this.world.discoveredEggs;
      const eggsLen = rawEggs ? rawEggs.length : 0;
      if (eggsLen !== this._cachedEggsLen) {
        this._cachedEggsLen = eggsLen;
        this._cachedDiscoveredEggs = eggsLen > 0 ? [...rawEggs!] : EMPTY_STRING_ARRAY;
      }

      const up = this.world.upgrades;
      const upMask =
        (up.forged_blades & 15) |
        ((up.oak_shields & 15) << 4) |
        ((up.bodkin_arrows & 15) << 8) |
        ((up.rod_blessing & 15) << 12);
      if (upMask !== this._cachedUpgradesMask) {
        this._cachedUpgradesMask = upMask;
        this._cachedUpgradesSnapshot = { ...up };
      }

      if (this.world.kills !== this._cachedSlainKills) {
        this._cachedSlainKills = this.world.kills;
        this._cachedSlainSnapshot = { ...(this.world.slainByKind ?? {}) };
      }

      this._cachedQuests = this.syncQuestArrayCache(this.world.quests, this._cachedQuests);
      const quests = this._cachedQuests;

      const wp = this.world.workerPriorities;
      if (wp) {
        if (
          wp.wood !== this._cachedWorkerPriorities.wood ||
          wp.gold !== this._cachedWorkerPriorities.gold ||
          wp.food !== this._cachedWorkerPriorities.food ||
          wp.build !== this._cachedWorkerPriorities.build
        ) {
          this._cachedWorkerPriorities = { ...wp };
        }
      } else if (
        this._cachedWorkerPriorities.wood !== 30 ||
        this._cachedWorkerPriorities.gold !== 40 ||
        this._cachedWorkerPriorities.food !== 20 ||
        this._cachedWorkerPriorities.build !== 10
      ) {
        this._cachedWorkerPriorities = { wood: 30, gold: 40, food: 20, build: 10 };
      }

      this.onHudUpdate({
        phase: this.world.phase,
        outcome: this.world.outcome,
        defeatReason: this.world.defeatReason,
        mode: this.world.mode ?? 'campaign',
        campaignTrack: this.world.campaignTrack,
        mirrorMissionId: this.world.mirrorMissionId,
        epicCampaignId: this.world.epicCampaignId,
        epicStage: this.world.epicStage,
        oaths: this.world.oaths,
        cavernDarkness: Boolean(this.world.cavernDarkness),
        difficulty: this.world.difficulty,
        chapter: this.world.chapter ?? 1,
        formation: this.world.formation ?? 'line',
        mapHalfSize: this.world.mapHalfSize ?? MAP_HALF_SIZE,
        playableHalfSize: this.world.playableHalfSize ?? PLAYABLE_HALF_SIZE,
        musicZone,
        gold: Math.round(this.world.gold),
        wood: Math.round(this.world.wood),
        stone: Math.round(this.world.stone ?? 0),
        faith: Math.round(this.world.faith ?? 0),
        maxFaith: Math.round(this.world.maxFaith ?? 100),
        provisions: Math.round(this.world.provisions ?? 0),
        maxProvisions: Math.round(this.world.maxProvisions ?? getMaxProvisions(this.world)),
        supplyUsed: supply.used,
        supplyCap: supply.cap,
        wave: this.world.wave,
        maxWaves: this.world.maxWaves,
        waveTimer: Math.max(0, Math.round(this.world.waveTimer)),
        elapsed: Math.round(this.world.elapsed),
        kills: this.world.kills,
        unitsLost: this.world.unitsLost,
        monolithHp: Math.round(monolithHp),
        monolithMaxHp: Math.round(monolithMaxHp),
        strongholdHp: stronghold ? Math.round(stronghold.hp) : 0,
        strongholdMaxHp: stronghold ? Math.round(stronghold.maxHp) : 1750,
        heroHp: hero ? Math.round(hero.hp) : 0,
        heroMaxHp: hero ? Math.round(hero.maxHp) : 720,
        heroLevel: hero ? hero.level : 1,
        heroJumpCooldown: hero ? Math.max(0, Number(hero.jumpCooldown.toFixed(1))) : 0,
        hero2Hp: hero2 ? Math.round(hero2.hp) : 0,
        hero2MaxHp: hero2 ? Math.round(hero2.maxHp) : 540,
        hero2Level: hero2 ? hero2.level : 1,
        activeHeroKind,
        availableHeroes,
        commandMode: this.world.commandMode,
        pendingBuildKind: this.world.pendingBuildKind,
        announcementWave: this.world.announcementWave,
        bossInfo,
        bossPhaseBanner: this.bossPhaseBannerTimer > 0 ? this.activeBossPhaseBanner : null,
        chronicleToast: this.chronicleToastTimer > 0 ? this.activeChronicleToast : null,
        activeDialogues,
        isNight: Boolean(this.world.isNight),
        blizzardActive: Boolean(this.world.blizzardActive),
        ch8MoonTimer: this.world.ch8MoonTimer,
        ritualActive: Boolean(this.world.ritualActive),
        ritualTimer: this.world.ritualTimer,
        stoneUncrackedTimer: this.world.stoneUncrackedTimer,
        bridgesLostTimer: this.world.bridgesLostTimer,
        bothStonesTimer: this.world.bothStonesTimer,
        hiddenFordRevealed: Boolean(this.world.hiddenFordRevealed),
        endlessModifierId: this.world.endlessModifierId,
        camX: this.camTargetX,
        camZ: this.camTargetZ,
        camDist: this.camDist,
        selectedUnits,
        selectedBuilding,
        controlGroups,
        upgrades: this._cachedUpgradesSnapshot,
        abilities: this._cachedAbilities,
        hero2Abilities: this._cachedHero2Abilities,
        activeHeroAbilities: this._cachedActiveHeroAbilities,
        quests,
        seenUnitKinds: this._cachedSeenUnitKinds,
        slainByKind: this._cachedSlainSnapshot,
        discoveredEggs: this._cachedDiscoveredEggs,
        idleWorkers,
        idleWorkerIds: this._cachedIdleWorkerIds,
        autoBuild: Boolean(this.world.autoBuild),
        workerPriorities: this._cachedWorkerPriorities,
        currentObjective,
        playerIdlePulse,
        minimapFog: this._minimapFogSnapshot,
        minimapUnits,
        minimapBuildings,
        minimapResources,
      });
    } finally {
      clearStealthDetectorCache();
    }
  }

  private applyGraphicsSettings(): void {
    const g = this.settings.graphics;
    const dpr = window.devicePixelRatio || 1;
    const pixelRatio = this.isSoftwareGl
      ? 1
      : g === 'low'
        ? 0.85
        : g === 'medium'
          ? 1
          : g === 'high'
            ? Math.min(dpr, 1.5)
            : Math.min(dpr, 2);
    this.renderer.setPixelRatio(pixelRatio);
    this.syncViewportSize();

    const shadows = !this.isSoftwareGl && g !== 'low';
    this.renderer.shadowMap.enabled = shadows;
    this.renderer.shadowMap.autoUpdate = shadows;
    this.keyLight.castShadow = shadows;
    if (shadows) {
      const targetShadowSize = g === 'cinematic' ? 2048 : 1024;
      if (this.keyLight.shadow.mapSize.x !== targetShadowSize) {
        this.keyLight.shadow.mapSize.set(targetShadowSize, targetShadowSize);
        if (this.keyLight.shadow.map) {
          this.keyLight.shadow.map.dispose();
          this.keyLight.shadow.map = null;
        }
        this.renderer.shadowMap.needsUpdate = true;
      }
    }

    if (this.bloomPass) {
      this.bloomPass.enabled = g !== 'low';
      this.bloomPass.strength = g === 'cinematic' ? 0.11 : g === 'low' ? 0 : 0.07;
    }
    const showHighFx = g !== 'low';
    for (let i = 0; i < this.sunShafts.length; i++) this.sunShafts[i].visible = showHighFx;
    for (let i = 0; i < this.mistMeshes.length; i++) this.mistMeshes[i].mesh.visible = showHighFx;
    for (let i = 0; i < this.ravens.length; i++) this.ravens[i].group.visible = showHighFx;
  }

  private applyAudioSettings(): void {
    audioEngine.setMasterVolume(this.settings.masterVolume ?? 1);
    audioEngine.setMusicVolume(this.settings.musicVolume);
    audioEngine.setSfxVolume(this.settings.sfxVolume);
    audioEngine.setVoiceVolume(this.settings.voiceVolume ?? 0.85);
    audioEngine.setMuted(this.settings.muted);
  }

  public updateSettings(next: GameSettings): void {
    const prevDiff = this.world.difficulty;
    this.settings = {
      ...next,
      keyBindings: { ...next.keyBindings },
    };
    this.applyGraphicsSettings();
    this.applyAudioSettings();
    if (this.world.phase === 'title' && prevDiff !== next.difficulty) {
      this.resetWorld('title', next.difficulty, this.world.chapter);
    } else {
      this.emitHudSnapshot();
    }
  }

  public setTouchMode(mode: TouchMode): void {
    this.touchMode = mode;
  }

  public syncExternalState(state: { isMobile?: boolean; inputMode?: 'touch' | 'keyboard' }): void {
    if (typeof state.isMobile === 'boolean') {
      this.isMobileDevice = state.isMobile;
    }
    if (state.inputMode) {
      this.inputMode = state.inputMode;
      if (this.inputMode === 'keyboard') {
        this.virtualStickX = 0;
        this.virtualStickY = 0;
      }
    }
    if (this.isMobileDevice && this.camDistGoal < 24.5) {
      this.camDistGoal = 24.5;
    }
  }

  public setVirtualStick(dx: number, dy: number): void {
    this.virtualStickX = THREE.MathUtils.clamp(dx, -1, 1);
    this.virtualStickY = THREE.MathUtils.clamp(dy, -1, 1);
  }

  public setPattern(pattern: TacticalPattern): void {
    this.activePattern = pattern;
    if (pattern === 'triangle') {
      setWorldFormation(this.world, 'wedge');
    } else if (pattern === 'circle') {
      setWorldFormation(this.world, 'box');
    } else if (pattern === 'star') {
      setWorldFormation(this.world, 'line');
    }
    this.emitHudSnapshot();
  }

  public triggerPattern(pattern?: TacticalPattern): void {
    const p = pattern ?? this.activePattern;
    this.setPattern(p);
    const hero = getHero(this.world) ?? getHero2(this.world);
    const tx = hero ? hero.x : this.camTargetX;
    const tz = hero ? hero.z : this.camTargetZ;
    if (p === 'triangle') {
      this.spawnGroundRing(tx, tz, 0xe8b954, 0.5, 4.2, 0.55);
      audioEngine.playOrderAck();
    } else if (p === 'star') {
      this.spawnGroundRing(tx, tz, 0x7de2f4, 0.6, 5.4, 0.62);
      if (!castHeroAbility(this.world, 'war_cry')) {
        audioEngine.playOrderAck();
      } else {
        this.processWorldEvents();
      }
    } else if (p === 'circle') {
      this.spawnGroundRing(tx, tz, 0x52f28e, 0.6, 4.8, 0.58);
      audioEngine.playOrderAck();
    } else if (p === 'decoy') {
      this.spawnGroundRing(tx, tz, 0xc98bff, 0.4, 3.6, 0.65);
      const gy = groundHeightAt(tx, tz, this.world.chapter ?? 1);
      this.particles.spawnBurst(tx, gy + 1.0, tz, 16, 0xb88cff, 4.2, 1.1, -0.4, 0.72);
      audioEngine.playChime(false);
    }
    this.emitHudSnapshot();
  }

  public triggerWorldInteract(targetId?: string): void {
    if (this.world.phase !== 'playing') return;
    const target =
      (targetId ? this.world.buildings.find((b) => !b.dead && b.id === targetId) : null) ??
      this.findNearestInteractableBuilding();
    if (!target) return;

    this.onInteract?.(target.id);
    if (target.kind === 'merchant') {
      this.world.selectedBuildingId = target.id;
      this.world.selectedUnitIds = [];
      this.camGoalX = target.x;
      this.camGoalZ = target.z;
      this.spawnGroundRing(target.x, target.z, 0xf2d085, 0.5, 3.2, 0.55);
      audioEngine.playMechClick();
      this.emitHudSnapshot();
    } else if (target.kind === 'mayak' || target.kind === 'fountain') {
      const ids =
        this.world.selectedUnitIds.length > 0
          ? this.world.selectedUnitIds
          : getHero(this.world)
            ? [getHero(this.world)!.id]
            : [];
      if (ids.length > 0) {
        issueMoveOrder(this.world, ids, target.x, target.z, false);
        this.spawnGroundRing(target.x, target.z, target.kind === 'mayak' ? 0xf2d085 : 0x7de2f4, 0.4, 2.8, 0.52);
        audioEngine.playOrderAck();
      }
      this.emitHudSnapshot();
    }
  }

  private findNearestInteractableBuilding() {
    const hero = getHero(this.world) ?? getHero2(this.world);
    const fx = hero ? hero.x : this.camTargetX;
    const fz = hero ? hero.z : this.camTargetZ;
    let best = null;
    let bestD2 = 16 * 16;
    const buildings = this.world.buildings;
    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      if (b.dead) continue;
      if (b.kind === 'mayak' && b.captured) continue;
      if (b.kind !== 'mayak' && b.kind !== 'merchant' && b.kind !== 'fountain') continue;
      if (getFogStateAt(this.world, b.x, b.z) === 0) continue;
      const d2 = (b.x - fx) * (b.x - fx) + (b.z - fz) * (b.z - fz);
      if (d2 < bestD2) {
        bestD2 = d2;
        best = b;
      }
    }
    return best;
  }

  private updateWorldSpacePrompt(): void {
    if (!this.onWorldPromptUpdate) return;
    if (this.world.phase !== 'playing') {
      if (this.lastWorldPrompt !== null) {
        this.lastWorldPrompt = null;
        this.onWorldPromptUpdate(null);
      }
      return;
    }

    const b = this.findNearestInteractableBuilding();
    if (!b) {
      if (this.lastWorldPrompt !== null) {
        this.lastWorldPrompt = null;
        this.onWorldPromptUpdate(null);
      }
      return;
    }

    const ch = this.world.chapter ?? 1;
    const gy = groundHeightAt(b.x, b.z, ch);
    _projVec.set(b.x, gy + (b.kind === 'mayak' ? 3.8 : 2.9), b.z);
    _projVec.project(this.camera);

    if (_projVec.z < -1 || _projVec.z > 1) {
      if (this.lastWorldPrompt !== null) {
        this.lastWorldPrompt = null;
        this.onWorldPromptUpdate(null);
      }
      return;
    }

    const rect = this.getCanvasRect();
    const screenX = Math.round(rect.left + ((_projVec.x + 1) / 2) * rect.width);
    const screenY = Math.round(rect.top + ((-_projVec.y + 1) / 2) * rect.height);
    if (screenX < 36 || screenX > rect.width - 36 || screenY < 56 || screenY > rect.height - 96) {
      if (this.lastWorldPrompt !== null) {
        this.lastWorldPrompt = null;
        this.onWorldPromptUpdate(null);
      }
      return;
    }

    const actionKey = b.kind === 'mayak' ? 'beacon' : b.kind === 'merchant' ? 'merchant' : 'fountain';
    const prev = this.lastWorldPrompt;
    if (
      prev &&
      prev.id === b.id &&
      prev.actionKey === actionKey &&
      Math.abs(prev.screenX - screenX) < 2 &&
      Math.abs(prev.screenY - screenY) < 2
    ) {
      return;
    }

    const nextPrompt: WorldPromptData = {
      id: b.id,
      screenX,
      screenY,
      text: b.kind,
      actionKey,
      visible: true,
    };
    this.lastWorldPrompt = nextPrompt;
    this.onWorldPromptUpdate(nextPrompt);
  }

  public setChapter(
    chapter: ChapterId,
    opts?: {
      mode?: GameMode;
      modifiers?: CampaignRuntimeModifiers;
      skipTutorial?: boolean;
      mirrorMissionId?: MirrorMissionId;
      epicCampaignId?: EpicCampaignId;
      oaths?: OathId[];
    },
  ): void {
    if (opts) this.lastLaunchOpts = opts;
    if (this.world.phase === 'title') {
      this.resetWorld('title', this.settings.difficulty, chapter, opts ?? this.lastLaunchOpts);
    } else {
      this.world.chapter = chapter;
      this.emitHudSnapshot();
    }
  }

  public startGameTransition(
    difficulty: DifficultyLevel,
    chapter: ChapterId,
    onFinish: () => void,
    opts?: {
      mode?: GameMode;
      modifiers?: CampaignRuntimeModifiers;
      skipTutorial?: boolean;
      mirrorMissionId?: MirrorMissionId;
      epicCampaignId?: EpicCampaignId;
      oaths?: OathId[];
    },
  ): void {
    audioEngine.unlockAndStartMusic();
    if (opts) this.lastLaunchOpts = opts;
    if (this.isSoftwareGl) {
      this.startGame(difficulty, chapter, opts ?? this.lastLaunchOpts);
      onFinish();
      return;
    }
    this.titleTransitionTimer = 0.72;
    this.pendingTransitionCb = () => {
      this.startGame(difficulty, chapter, opts ?? this.lastLaunchOpts);
      onFinish();
    };
  }

  public startGame(
    difficulty?: DifficultyLevel,
    chapter?: ChapterId,
    opts?: {
      mode?: GameMode;
      modifiers?: CampaignRuntimeModifiers;
      skipTutorial?: boolean;
      mirrorMissionId?: MirrorMissionId;
      epicCampaignId?: EpicCampaignId;
      oaths?: OathId[];
    },
  ): void {
    audioEngine.unlockAndStartMusic();
    this.titleTransitionTimer = 0;
    this.pendingTransitionCb = null;
    if (opts) this.lastLaunchOpts = opts;
    this.resetWorld(
      'playing',
      difficulty ?? this.settings.difficulty,
      chapter ?? this.world.chapter,
      opts ?? this.lastLaunchOpts,
    );
    audioEngine.playWarHorn();
  }

  public restartGame(
    difficulty?: DifficultyLevel,
    chapter?: ChapterId,
    opts?: {
      mode?: GameMode;
      modifiers?: CampaignRuntimeModifiers;
      skipTutorial?: boolean;
      mirrorMissionId?: MirrorMissionId;
      epicCampaignId?: EpicCampaignId;
      oaths?: OathId[];
    },
  ): void {
    audioEngine.unlockAndStartMusic();
    this.titleTransitionTimer = 0;
    this.pendingTransitionCb = null;
    if (opts) this.lastLaunchOpts = opts;
    this.resetWorld(
      'playing',
      difficulty ?? this.settings.difficulty,
      chapter ?? this.world.chapter,
      opts ?? this.lastLaunchOpts,
    );
    audioEngine.playWarHorn();
  }

  public setPhase(phase: WorldState['phase']): void {
    this.world.phase = phase;
    this.keysHeld.clear();
    if (phase === 'title') {
      this.titleTransitionTimer = 0;
      this.pendingTransitionCb = null;
      this.resetWorld('title', this.settings.difficulty, this.world.chapter);
    } else {
      this.emitHudSnapshot();
    }
  }

  public getWorldState(): WorldState {
    return this.world;
  }

  public loadWorldState(saved: WorldState): void {
    this.clearDynamicMeshes();
    audioEngine.unlockAndStartMusic();
    this.world = saved;
    this.world.phase = 'playing';
    this.world.outcome = null;
    this.world.commandMode = 'normal';
    this.world.pendingBuildKind = null;
    this.keysHeld.clear();
    this.fogDirty = true;
    this.activeBossPhaseBanner = null;
    this.bossPhaseBannerTimer = 0;
    this.rebuildBiomeEnvironment(this.world.chapter ?? 1);
    this.syncMeshesToWorld();
    this.centerOnHeroOrBase();
    this.camTargetX = this.camGoalX;
    this.camTargetZ = this.camGoalZ;
    this.emitHudSnapshot();
  }

  private disposeDynamicObjectGeometries(root: THREE.Object3D): void {
    root.traverse((obj) => {
      if (obj instanceof THREE.InstancedMesh) {
        obj.dispose();
      }
      if (obj instanceof THREE.Mesh) {
        const g = obj.geometry;
        if (
          g &&
          !isSharedUnitGeo(g) &&
          !g.userData.isEnvShared &&
          g !== this.sharedRingGeom &&
          g !== this.sharedImpactDecalGeom &&
          g !== this.arrowGeom &&
          g !== this.boltGeom &&
          g !== this.orbGeom
        ) {
          g.dispose();
        }
      }
    });
  }

  private clearDynamicMeshes(): void {
    for (const rig of this.unitRigs.values()) {
      this.scene.remove(rig.root);
      this.disposeDynamicObjectGeometries(rig.root);
    }
    this.unitRigs.clear();
    for (const rig of this.buildingRigs.values()) {
      this.scene.remove(rig.root);
      this.disposeDynamicObjectGeometries(rig.root);
    }
    this.buildingRigs.clear();
    for (const m of this.resourceMeshes.values()) {
      this.scene.remove(m);
      this.disposeDynamicObjectGeometries(m);
    }
    this.resourceMeshes.clear();
    for (const rm of this.relicMeshes.values()) {
      this.scene.remove(rm);
      this.disposeDynamicObjectGeometries(rm);
    }
    this.relicMeshes.clear();
    for (const p of this.projectileMeshes.values()) {
      p.visible = false;
      if (this.projectilePool.length < 64) {
        this.projectilePool.push(p);
      } else {
        this.fxPoolGroup.remove(p);
      }
    }
    this.projectileMeshes.clear();
    for (let i = 0; i < this.ringFxList.length; i++) {
      const fx = this.ringFxList[i];
      fx.mesh.visible = false;
      if (this.groundRingPool.length < 24) {
        this.groundRingPool.push(fx.mesh);
      } else {
        this.fxPoolGroup.remove(fx.mesh);
        (fx.mesh.material as THREE.Material).dispose();
      }
    }
    this.ringFxList.length = 0;
    for (let i = 0; i < this.impactDecalFxList.length; i++) {
      const dfx = this.impactDecalFxList[i];
      dfx.mesh.visible = false;
      if (this.impactDecalPool.length < 24) {
        this.impactDecalPool.push(dfx.mesh);
      } else {
        this.fxPoolGroup.remove(dfx.mesh);
        (dfx.mesh.material as THREE.Material).dispose();
      }
    }
    this.impactDecalFxList.length = 0;
  }

  private resetWorld(
    phase: WorldState['phase'],
    difficulty: DifficultyLevel,
    chapter: ChapterId = 1,
    opts?: {
      mode?: GameMode;
      modifiers?: CampaignRuntimeModifiers;
      skipTutorial?: boolean;
      mirrorMissionId?: MirrorMissionId;
      epicCampaignId?: EpicCampaignId;
      oaths?: OathId[];
    },
  ): void {
    this.clearDynamicMeshes();

    this.world = createInitialWorld(phase, difficulty, chapter, opts);
    this.fogDirty = true;
    this.activeBossPhaseBanner = null;
    this.bossPhaseBannerTimer = 0;
    this.activeChronicleToast = null;
    this.chronicleToastTimer = 0;
    this.hitStopTimer = 0;
    this.hitStopCooldown = 0;
    this.combatFlashIntensity = 0;
    this.thunderFlash = 0;
    this.camRecoilX = 0;
    this.camRecoilZ = 0;
    this.camRecoilVx = 0;
    this.camRecoilVz = 0;
    this.shakeRollAngle = 0;
    this.cachedTitleAngleCh = null;
    this.rebuildBiomeEnvironment(this.world.chapter);
    const layout = getMapLayout(this.world.chapter);
    this.camTargetX = layout.cameraHome.x;
    this.camTargetZ = layout.cameraHome.z;
    this.camGoalX = layout.cameraHome.x;
    this.camGoalZ = layout.cameraHome.z;
    this.camDistGoal = 23.5;
    this.camYawGoal = 0.72;
    this.syncMeshesToWorld();
    this.emitHudSnapshot();
  }

  public triggerHeroLeap(targetX?: number, targetZ?: number): void {
    if (triggerHeroJump(this.world, targetX, targetZ)) {
      this.processWorldEvents();
      this.emitHudSnapshot();
    }
  }

  public triggerAbility(id: AbilityId): void {
    if (castHeroAbility(this.world, id, this.getActiveHeroKind())) {
      this.processWorldEvents();
      this.emitHudSnapshot();
    }
  }

  public revealHiddenFord(): boolean {
    const res = revealHiddenFordAction(this.world);
    if (!res.ok) return false;
    this.processWorldEvents();
    this.fogDirty = true;
    this.emitHudSnapshot();
    return true;
  }

  public ringVecheBell(): boolean {
    const res = ringVecheBellAction(this.world);
    if (!res.ok) return false;
    audioEngine.playWarHorn();
    this.processWorldEvents();
    this.emitHudSnapshot();
    return true;
  }

  public triggerEasterEgg(eggId: string): boolean {
    const hero = getHero(this.world) ?? getAvailableHeroes(this.world)[0];
    const ok = triggerEasterEggAction(this.world, eggId, hero?.x ?? 0, hero?.z ?? 0);
    if (ok) {
      audioEngine.playChime(true);
      this.processWorldEvents();
      this.emitHudSnapshot();
    }
    return ok;
  }

  public setFormation(formation: FormationKind): void {
    setWorldFormation(this.world, formation);
    this.emitHudSnapshot();
  }

  public toggleAutocast(id: AbilityId): void {
    toggleAbilityAutocast(this.world, id);
    this.emitHudSnapshot();
  }

  private tryRecallGroup(slot: 1 | 2 | 3): boolean {
    const ids = recallControlGroup(this.world, slot);
    if (ids.length === 0) return false;
    this.world.selectedUnitIds = ids;
    this.world.selectedBuildingId = null;
    const lead = this.world.units.find((u) => u.id === ids[0] && !u.dead);
    if (lead) {
      this.camGoalX = lead.x;
      this.camGoalZ = lead.z;
    }
    this.emitHudSnapshot();
    return true;
  }

  public handleGroupSlot(slot: 1 | 2 | 3, assign: boolean): void {
    if (assign) {
      let targetIds: string[];
      if (this.world.selectedUnitIds.length > 0) {
        targetIds = this.world.selectedUnitIds;
      } else {
        targetIds = [];
        const units = this.world.units;
        for (let i = 0; i < units.length; i++) {
          const u = units[i];
          if (!u.dead && u.faction === 'player' && u.kind !== 'kholop') {
            targetIds.push(u.id);
          }
        }
      }
      if (targetIds.length === 0) return;
      assignControlGroup(this.world, slot, targetIds);
      this.world.selectedUnitIds = [...targetIds];
      this.world.selectedBuildingId = null;
      this.emitHudSnapshot();
    } else {
      this.tryRecallGroup(slot);
    }
  }

  public trainFromSelected(kind: UnitKind): void {
    const bId = this.world.selectedBuildingId || this.world.buildings.find((b) => b.kind === 'kazarma' && !b.dead)?.id;
    if (!bId) return;
    if (trainUnit(this.world, bId, kind).ok) {
      audioEngine.playOrderAck();
      this.emitHudSnapshot();
    }
  }

  public researchFromSelected(upgradeId: UpgradeId): void {
    const bId = this.world.selectedBuildingId;
    if (!bId) return;
    if (researchUpgrade(this.world, bId, upgradeId).ok) {
      audioEngine.playOrderAck();
      this.emitHudSnapshot();
    }
  }

  public buyRelicFromMerchant(relicId: RelicId): void {
    const bId =
      this.world.selectedBuildingId ||
      this.world.buildings.find((b) => b.kind === 'merchant' && !b.dead)?.id;
    if (!bId) return;
    if (buyRelicFromMerchant(this.world, bId, relicId).ok) {
      this.processWorldEvents();
      this.emitHudSnapshot();
    }
  }

  public useRelicSlot(slotIndex: number): void {
    const selectedHero = this.world.units.find(
      (u) =>
        !u.dead &&
        this.world.selectedUnitIds.includes(u.id) &&
        (UNIT_STATS[u.kind].isHero ||
          (u.faction === 'player' && (u.kind === 'boss_leshy' || u.kind === 'boss_kikimora_pepelnaya'))),
    );
    const targetHero = selectedHero ?? getHero(this.world) ?? getHero2(this.world);
    if (!targetHero) return;
    if (useHeroRelic(this.world, targetHero.id, slotIndex)) {
      this.processWorldEvents();
      this.emitHudSnapshot();
    }
  }

  public setCommandMode(mode: WorldState['commandMode']): void {
    this.world.commandMode = mode;
    if (mode !== 'build') {
      this.world.pendingBuildKind = null;
    }
    this.emitHudSnapshot();
  }

  public startBuildMode(kind: BuildingKind): void {
    if (this.world.phase !== 'playing') return;
    const stats = BUILDING_STATS[kind];
    if (
      this.world.gold < stats.goldCost ||
      this.world.wood < stats.woodCost ||
      (this.world.stone ?? 0) < (stats.stoneCost ?? 0)
    ) {
      return;
    }

    const hasSelectedWorker = this.world.selectedUnitIds.some((id) => {
      const u = this.world.units.find((item) => item.id === id && !item.dead && item.faction === 'player');
      return u?.kind === 'kholop';
    });
    if (!hasSelectedWorker) {
      const worker = this.world.units.find((u) => !u.dead && u.faction === 'player' && u.kind === 'kholop');
      if (!worker) return;
      this.world.selectedUnitIds = [worker.id];
      this.world.selectedBuildingId = null;
    }

    this.world.commandMode = 'build';
    this.world.pendingBuildKind = kind;
    this.hoverWorldX = this.camTargetX;
    this.hoverWorldZ = this.camTargetZ;
    this.emitHudSnapshot();
  }

  public cycleSelectedRallyRole(explicitRole?: WorkerRole): void {
    const bId = this.world.selectedBuildingId;
    if (!bId) return;
    if (cycleBuildingRallyRole(this.world, bId, explicitRole)) {
      this.emitHudSnapshot();
    }
  }

  public setSelectedWorkerRole(role: WorkerRole): void {
    const workerIds = this.world.selectedUnitIds.slice();
    if (workerIds.length === 0) return;
    setWorkerRole(this.world, workerIds, role);
    this.emitHudSnapshot();
  }

  public toggleAutoBuild(): void {
    toggleAutoBuild(this.world);
    this.emitHudSnapshot();
  }

  public setWorkerPriorities(priorities: Partial<WorkerPriorities>): void {
    setWorkerPriorities(this.world, priorities);
    this.emitHudSnapshot();
  }

  public autoDistributeWorkers(): void {
    autoDistributeWorkers(this.world);
    this.emitHudSnapshot();
  }

  public focusCurrentObjective(): void {
    const obj = computeCurrentObjective(this.world);
    if (!obj) return;
    if (obj.highlightBuildKind) {
      this.startBuildMode(obj.highlightBuildKind);
      if (obj.targetX !== undefined && obj.targetZ !== undefined) {
        this.panToWorld(obj.targetX, obj.targetZ);
      }
      return;
    }
    if (obj.focusBuildingKind) {
      this.selectBuildingByKind(obj.focusBuildingKind);
      return;
    }
    if (obj.focusEntityId) {
      const u = this.world.units.find((item) => !item.dead && item.id === obj.focusEntityId && item.faction === 'player');
      if (u) {
        this.world.selectedUnitIds = [u.id];
        this.world.selectedBuildingId = null;
        this.panToWorld(u.x, u.z);
        this.emitHudSnapshot();
        return;
      }
      const b = this.world.buildings.find((item) => !item.dead && item.id === obj.focusEntityId && item.faction === 'player');
      if (b) {
        this.world.selectedBuildingId = b.id;
        this.world.selectedUnitIds = [];
        this.panToWorld(b.x, b.z);
        this.emitHudSnapshot();
        return;
      }
    }
    if (obj.targetX !== undefined && obj.targetZ !== undefined) {
      this.panToWorld(obj.targetX, obj.targetZ);
    }
  }

  public stopSelected(): void {
    stopSelectedUnits(this.world);
    this.world.commandMode = 'normal';
    this.world.pendingBuildKind = null;
    this.emitHudSnapshot();
  }

  public selectAllCombatUnits(): void {
    const combatIds: string[] = [];
    const units = this.world.units;
    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      if (!u.dead && u.faction === 'player' && u.kind !== 'kholop') {
        combatIds.push(u.id);
      }
    }
    if (combatIds.length > 0) {
      this.world.selectedUnitIds = combatIds;
      this.world.selectedBuildingId = null;
      this.emitHudSnapshot();
    }
  }

  public selectBuildingByKind(kind: BuildingKind): void {
    const b = this.world.buildings.find((item) => !item.dead && item.kind === kind);
    if (b) {
      this.world.selectedBuildingId = b.id;
      this.world.selectedUnitIds = [];
      this.camGoalX = b.x;
      this.camGoalZ = b.z;
      this.emitHudSnapshot();
    }
  }

  public selectWorker(): void {
    let firstWorker: WorldState['units'][number] | null = null;
    let firstIdle: WorldState['units'][number] | null = null;
    let nextWorkerAfterSel: WorldState['units'][number] | null = null;
    let nextIdleAfterSel: WorldState['units'][number] | null = null;
    let seenSelectedWorker = false;
    let seenSelectedIdle = false;
    const sel = this.world.selectedUnitIds;
    const units = this.world.units;

    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      if (u.dead || u.faction !== 'player' || u.kind !== 'kholop') continue;
      if (!firstWorker) firstWorker = u;
      const isSelected = sel.includes(u.id);
      if (seenSelectedWorker && !nextWorkerAfterSel) nextWorkerAfterSel = u;
      if (isSelected) seenSelectedWorker = true;
      if (u.order.type === 'idle') {
        if (!firstIdle) firstIdle = u;
        if (seenSelectedIdle && !nextIdleAfterSel) nextIdleAfterSel = u;
        if (isSelected) seenSelectedIdle = true;
      }
    }
    const worker = firstIdle ? (nextIdleAfterSel ?? firstIdle) : (nextWorkerAfterSel ?? firstWorker);
    if (!worker) return;
    this.world.selectedUnitIds = [worker.id];
    this.world.selectedBuildingId = null;
    this.world.commandMode = 'normal';
    this.world.pendingBuildKind = null;
    this.camGoalX = worker.x;
    this.camGoalZ = worker.z;
    this.emitHudSnapshot();
  }

  private getTwoTouchPinchDistance(): number {
    let x0 = 0;
    let y0 = 0;
    let idx = 0;
    for (const pt of this.activeTouches.values()) {
      if (idx === 0) {
        x0 = pt.x;
        y0 = pt.y;
      } else {
        const dx = pt.x - x0;
        const dy = pt.y - y0;
        return Math.sqrt(dx * dx + dy * dy);
      }
      idx++;
    }
    return 0;
  }

  public selectHeroByKind(kind: UnitKind): void {
    const hero = getHeroByKind(this.world, kind);
    if (hero) {
      this.world.selectedUnitIds = [hero.id];
      this.world.selectedBuildingId = null;
      this.camGoalX = hero.x;
      this.camGoalZ = hero.z;
      this.emitHudSnapshot();
    }
  }

  public selectHero(): void {
    const hero = getHero(this.world);
    if (hero) {
      this.world.selectedUnitIds = [hero.id];
      this.world.selectedBuildingId = null;
      this.camGoalX = hero.x;
      this.camGoalZ = hero.z;
      this.emitHudSnapshot();
    } else {
      this.centerOnHeroOrBase();
    }
  }

  public selectHero2(): void {
    const hero2 = getHero2(this.world);
    if (hero2) {
      this.world.selectedUnitIds = [hero2.id];
      this.world.selectedBuildingId = null;
      this.camGoalX = hero2.x;
      this.camGoalZ = hero2.z;
      this.emitHudSnapshot();
    } else {
      this.selectBuildingByKind('kapishche');
    }
  }

  public centerOnHeroOrBase(): void {
    const hero = getHero(this.world) ?? getAvailableHeroes(this.world)[0];
    if (hero) {
      this.camGoalX = hero.x;
      this.camGoalZ = hero.z;
    } else {
      const layout = getMapLayout(this.world.chapter ?? 1);
      this.camGoalX = layout.detinets.x;
      this.camGoalZ = layout.detinets.z;
    }
    this.camYawGoal = 0.72;
  }

  public panToWorld(x: number, z: number): void {
    const camLimit = Math.max(20, this.getMapHalfSize() - 4);
    this.camGoalX = THREE.MathUtils.clamp(x, -camLimit, camLimit);
    this.camGoalZ = THREE.MathUtils.clamp(z, -camLimit, camLimit);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.cleanupListeners();

    this.clearDynamicMeshes();
    this.clearBiomeEnvironment();
    for (const geo of this.envGeoCache.values()) {
      geo.dispose();
    }
    this.envGeoCache.clear();
    this.disposeObjectGroup(this.bossTelegraphMesh);
    this.scene.remove(this.bossTelegraphMesh);
    this.envRenderTarget?.dispose();
    this.envRenderTarget = null;
    this.scene.environment = null;
    this.skyMesh.geometry.dispose();
    (this.skyMesh.material as THREE.Material).dispose();
    this.scene.remove(this.skyMesh);
    this.disposeObjectGroup(this.rallyMarkerGroup);
    this.scene.remove(this.rallyMarkerGroup);
    this.particles.dispose();
    this.scene.remove(this.particles.mesh);
    this.palette.dispose();
    disposeSharedUnitGeometries();
    this.textures.dispose();
    this.fogTexture.dispose();
    this.fogOverlayMesh.geometry.dispose();
    (this.fogOverlayMesh.material as THREE.Material).dispose();
    this.scene.remove(this.fogOverlayMesh);
    this.disposeObjectGroup(this.buildPreviewGroup);
    this.scene.remove(this.buildPreviewGroup);
    this.scene.remove(this.environmentGroup);
    this.sharedRingGeom.dispose();
    this.sharedImpactDecalGeom.dispose();
    for (const fx of this.ringFxList) {
      (fx.mesh.material as THREE.Material).dispose();
    }
    this.ringFxList = [];
    for (const m of this.groundRingPool) {
      (m.material as THREE.Material).dispose();
    }
    this.groundRingPool = [];
    for (const dfx of this.impactDecalFxList) {
      (dfx.mesh.material as THREE.Material).dispose();
    }
    this.impactDecalFxList = [];
    for (const m of this.impactDecalPool) {
      (m.material as THREE.Material).dispose();
    }
    this.impactDecalPool = [];
    this.projectileMeshes.clear();
    this.projectilePool = [];
    this.fxPoolGroup.clear();
    this.scene.remove(this.fxPoolGroup);
    this.arrowGeom.dispose();
    this.boltGeom.dispose();
    this.orbGeom.dispose();
    this.arrowMat.dispose();
    this.boltMat.dispose();
    this.spiritMat.dispose();
    this.bogMat.dispose();
    this.frostMat.dispose();
    for (let i = 0; i < this.fireLights.length; i++) {
      const fl = this.fireLights[i];
      this.scene.remove(fl.light);
      fl.light.dispose();
    }
    this.fireLights = [];
    this.scene.remove(this.heroLight);
    this.heroLight.dispose();
    this.scene.remove(this.keyLight);
    this.scene.remove(this.keyLight.target);
    this.keyLight.shadow.map?.dispose();
    this.keyLight.dispose();
    this.scene.remove(this.rimLight);
    this.rimLight.dispose();
    this.scene.remove(this.hemiLight);
    this.hemiLight.dispose();
    if (this.composer) {
      for (const pass of this.composer.passes) {
        (pass as { dispose?: () => void }).dispose?.();
      }
      this.composer.dispose();
      this.composer = null;
    }
    this.bloomPass = null;
    this.renderer.renderLists.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }

  private disposeObjectGroup(root: THREE.Object3D): void {
    const protectedMats = this.protectedPaletteMats;
    root.traverse((obj) => {
      if (obj instanceof THREE.InstancedMesh) {
        obj.dispose();
      }
      if (obj instanceof THREE.Mesh) {
        if (obj.geometry && !isSharedUnitGeo(obj.geometry) && !obj.geometry.userData.isEnvShared) {
          obj.geometry.dispose();
        }
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (let i = 0; i < mats.length; i++) {
          const m = mats[i];
          if (m && !protectedMats.has(m)) {
            m.dispose();
          }
        }
      }
    });
  }
}
