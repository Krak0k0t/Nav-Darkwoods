import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CloakVerletState, createCloakVerletGeo, createCloakVerletState } from './cloakCloth';
import { RELIC_DEFS, UNIT_STATS } from './constants';
import { GameTextureSet } from './textures';
import { BuildingKind, Faction, RelicId, ResourceKind, UnitKind } from './types';

export interface MaterialPalette {
  iron: THREE.MeshPhysicalMaterial;
  darkIron: THREE.MeshPhysicalMaterial;
  gold: THREE.MeshPhysicalMaterial;
  crimson: THREE.MeshPhysicalMaterial;
  oak: THREE.MeshStandardMaterial;
  fur: THREE.MeshPhysicalMaterial;
  leather: THREE.MeshStandardMaterial;
  skin: THREE.MeshStandardMaterial;
  linen: THREE.MeshPhysicalMaterial;
  cloakGreen: THREE.MeshPhysicalMaterial;
  shieldFace: THREE.MeshStandardMaterial;
  runeCyan: THREE.MeshPhysicalMaterial;
  emberCore: THREE.MeshStandardMaterial;
  emberOuter: THREE.MeshBasicMaterial;
  coalBed: THREE.MeshStandardMaterial;
  hearthWindow: THREE.MeshStandardMaterial;
  bone: THREE.MeshStandardMaterial;
  navFlesh: THREE.MeshStandardMaterial;
  navCloth: THREE.MeshPhysicalMaterial;
  navGlow: THREE.MeshPhysicalMaterial;
  bark: THREE.MeshStandardMaterial;
  timber: THREE.MeshStandardMaterial;
  stone: THREE.MeshStandardMaterial;
  obsidian: THREE.MeshStandardMaterial;
  roofSlate: THREE.MeshStandardMaterial;
  spiritBlue: THREE.MeshPhysicalMaterial;
  heroChainmail: THREE.MeshPhysicalMaterial;
  heroLamellar: THREE.MeshPhysicalMaterial;
  heroGoldTrim: THREE.MeshPhysicalMaterial;
  heroVelvetCloak: THREE.MeshPhysicalMaterial;
  heroWolfFur: THREE.MeshPhysicalMaterial;
  heroFaceSkin: THREE.MeshPhysicalMaterial;
  heroShieldFace: THREE.MeshPhysicalMaterial;
  heroBladeEdge: THREE.MeshPhysicalMaterial;
  brigandine: THREE.MeshPhysicalMaterial;
  chitin: THREE.MeshPhysicalMaterial;
  vedunyaRobe: THREE.MeshPhysicalMaterial;
  vedunyaFace: THREE.MeshPhysicalMaterial;
  volkhvRobe: THREE.MeshPhysicalMaterial;
  navArmor: THREE.MeshPhysicalMaterial;
  moonSilver: THREE.MeshPhysicalMaterial;
  amberGem: THREE.MeshPhysicalMaterial;
  crimsonClaw: THREE.MeshPhysicalMaterial;
  pineFoliage: THREE.MeshStandardMaterial;
  courtyardDecalMat: THREE.MeshStandardMaterial;
  cursedDecalMat: THREE.MeshStandardMaterial;
  shadowDiscMat: THREE.MeshBasicMaterial;
  selPlayerMat: THREE.MeshBasicMaterial;
  selEnemyMat: THREE.MeshBasicMaterial;
  buffMat: THREE.MeshBasicMaterial;
  hpBgMat: THREE.MeshBasicMaterial;
  hpPlayerFillMat: THREE.MeshBasicMaterial;
  hpEnemyFillMat: THREE.MeshBasicMaterial;
  scleraWhite: THREE.MeshPhysicalMaterial;
  pupilIris: THREE.MeshPhysicalMaterial;
  lipShade: THREE.MeshStandardMaterial;
  allMaterials: readonly THREE.Material[];
  getRelicMats: (relicId: RelicId) => {
    haloMat: THREE.MeshBasicMaterial;
    gemMat: THREE.MeshStandardMaterial;
  };
  dispose: () => void;
}

export function createMaterialPalette(textures: GameTextureSet): MaterialPalette {
  const mats: THREE.Material[] = [];
  const relicMatsCache = new Map<
    RelicId,
    { haloMat: THREE.MeshBasicMaterial; gemMat: THREE.MeshStandardMaterial }
  >();
  const reg = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const palette: MaterialPalette = {
    iron: reg(
      new THREE.MeshPhysicalMaterial({
        color: 0x8e98a4,
        metalness: 0.9,
        roughness: 0.36,
        roughnessMap: textures.metalRoughness,
        normalMap: textures.metalNormal,
        normalScale: new THREE.Vector2(0.8, 0.8),
        envMapIntensity: 0.95,
      }),
    ),
    darkIron: reg(
      new THREE.MeshPhysicalMaterial({
        color: 0x2c3138,
        metalness: 0.86,
        roughness: 0.5,
        roughnessMap: textures.metalRoughness,
        normalMap: textures.metalNormal,
        normalScale: new THREE.Vector2(1.0, 1.0),
        envMapIntensity: 0.78,
      }),
    ),
    gold: reg(
      new THREE.MeshPhysicalMaterial({
        color: 0xc99338,
        metalness: 0.92,
        roughness: 0.28,
        roughnessMap: textures.metalRoughness,
        normalMap: textures.metalNormal,
        normalScale: new THREE.Vector2(0.65, 0.65),
        envMapIntensity: 0.95,
      }),
    ),
    crimson: reg(
      new THREE.MeshPhysicalMaterial({
        color: 0x5c1512,
        metalness: 0.0,
        roughness: 0.94,
        roughnessMap: textures.clothRoughness,
        normalMap: textures.clothNormal,
        normalScale: new THREE.Vector2(0.9, 0.9),
        sheen: 0.65,
        sheenRoughness: 0.75,
        sheenColor: new THREE.Color(0x8c2a24),
        envMapIntensity: 0.3,
      }),
    ),
    oak: reg(
      new THREE.MeshStandardMaterial({
        color: 0x52341f,
        roughness: 0.86,
        roughnessMap: textures.timberRoughness,
        normalMap: textures.timberNormal,
        normalScale: new THREE.Vector2(0.85, 0.85),
        metalness: 0.03,
        envMapIntensity: 0.28,
      }),
    ),
    fur: reg(
      new THREE.MeshPhysicalMaterial({
        color: 0x32251c,
        metalness: 0.0,
        roughness: 0.97,
        roughnessMap: textures.barkRoughness,
        normalMap: textures.barkNormal,
        normalScale: new THREE.Vector2(1.15, 1.15),
        sheen: 0.45,
        sheenRoughness: 0.9,
        sheenColor: new THREE.Color(0x5b483a),
        envMapIntensity: 0.24,
      }),
    ),
    leather: reg(
      new THREE.MeshStandardMaterial({
        color: 0x3e2719,
        metalness: 0.04,
        roughness: 0.68,
        roughnessMap: textures.clothRoughness,
        normalMap: textures.clothNormal,
        normalScale: new THREE.Vector2(0.75, 0.75),
        envMapIntensity: 0.32,
      }),
    ),
    skin: reg(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: textures.skinAlbedoMap,
        metalness: 0.02,
        roughness: 0.72,
        roughnessMap: textures.clothRoughness,
        normalMap: textures.earthNormal,
        normalScale: new THREE.Vector2(0.25, 0.25),
        envMapIntensity: 0.28,
      }),
    ),
    linen: reg(
      new THREE.MeshPhysicalMaterial({
        color: 0x8f836e,
        metalness: 0.0,
        roughness: 0.94,
        roughnessMap: textures.clothRoughness,
        normalMap: textures.clothNormal,
        normalScale: new THREE.Vector2(0.85, 0.85),
        sheen: 0.3,
        sheenColor: new THREE.Color(0xb2a692),
        envMapIntensity: 0.26,
      }),
    ),
    cloakGreen: reg(
      new THREE.MeshPhysicalMaterial({
        color: 0x1c3021,
        metalness: 0.0,
        roughness: 0.92,
        roughnessMap: textures.clothRoughness,
        normalMap: textures.clothNormal,
        normalScale: new THREE.Vector2(0.85, 0.85),
        sheen: 0.5,
        sheenColor: new THREE.Color(0x36543a),
        envMapIntensity: 0.26,
      }),
    ),
    shieldFace: reg(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: textures.shieldMap,
        normalMap: textures.timberNormal,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughnessMap: textures.timberRoughness,
        roughness: 0.78,
        metalness: 0.12,
        envMapIntensity: 0.4,
      }),
    ),
    runeCyan: reg(
      new THREE.MeshPhysicalMaterial({
        color: 0x6fd0eb,
        emissive: 0x2692c4,
        emissiveIntensity: 1.15,
        metalness: 0.28,
        roughness: 0.25,
        clearcoat: 0.6,
      }),
    ),
    emberCore: reg(
      new THREE.MeshStandardMaterial({
        color: 0xf29330,
        emissive: 0xd9480b,
        emissiveIntensity: 1.05,
        roughness: 0.38,
      }),
    ),
    emberOuter: reg(
      new THREE.MeshBasicMaterial({
        color: 0xe8621a,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    ),
    coalBed: reg(
      new THREE.MeshStandardMaterial({
        color: 0x24120c,
        emissive: 0xb83408,
        emissiveIntensity: 1.0,
        roughness: 0.9,
      }),
    ),
    hearthWindow: reg(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: textures.windowMap,
        emissiveMap: textures.windowMap,
        emissive: 0xe67222,
        emissiveIntensity: 1.25,
        roughness: 0.45,
        metalness: 0.15,
      }),
    ),
    bone: reg(
      new THREE.MeshStandardMaterial({
        color: 0xa89d88,
        metalness: 0.04,
        roughness: 0.78,
        roughnessMap: textures.stoneRoughness,
        normalMap: textures.stoneNormal,
        normalScale: new THREE.Vector2(0.55, 0.55),
        envMapIntensity: 0.3,
      }),
    ),
    navFlesh: reg(
      new THREE.MeshStandardMaterial({
        color: 0x2c3631,
        metalness: 0.04,
        roughness: 0.86,
        roughnessMap: textures.barkRoughness,
        normalMap: textures.barkNormal,
        normalScale: new THREE.Vector2(0.7, 0.7),
        envMapIntensity: 0.28,
      }),
    ),
    navCloth: reg(
      new THREE.MeshPhysicalMaterial({
        color: 0x121815,
        metalness: 0.0,
        roughness: 0.96,
        roughnessMap: textures.clothRoughness,
        normalMap: textures.clothNormal,
        sheen: 0.35,
        sheenColor: new THREE.Color(0x284d3a),
        side: THREE.DoubleSide,
        envMapIntensity: 0.24,
      }),
    ),
    navGlow: reg(
      new THREE.MeshPhysicalMaterial({
        color: 0x0b4a24,
        emissive: 0x16a852,
        emissiveIntensity: 0.88,
        roughness: 0.32,
        metalness: 0.22,
        envMapIntensity: 0.28,
      }),
    ),
    bark: reg(
      new THREE.MeshStandardMaterial({
        color: 0x241d17,
        metalness: 0.02,
        roughness: 0.95,
        roughnessMap: textures.barkRoughness,
        normalMap: textures.barkNormal,
        normalScale: new THREE.Vector2(1.2, 1.2),
        envMapIntensity: 0.2,
      }),
    ),
    timber: reg(
      new THREE.MeshStandardMaterial({
        color: 0xd6cab9,
        map: textures.timberMap,
        normalMap: textures.timberNormal,
        normalScale: new THREE.Vector2(1.05, 1.05),
        roughnessMap: textures.timberRoughness,
        roughness: 0.88,
        metalness: 0.03,
        envMapIntensity: 0.28,
      }),
    ),
    stone: reg(
      new THREE.MeshStandardMaterial({
        color: 0xdad7cf,
        map: textures.stoneMap,
        normalMap: textures.stoneNormal,
        normalScale: new THREE.Vector2(1.15, 1.15),
        roughnessMap: textures.stoneRoughness,
        roughness: 0.88,
        metalness: 0.04,
        envMapIntensity: 0.28,
      }),
    ),
    obsidian: reg(
      new THREE.MeshStandardMaterial({
        color: 0x1a2220,
        normalMap: textures.stoneNormal,
        normalScale: new THREE.Vector2(1.2, 1.2),
        roughnessMap: textures.stoneRoughness,
        roughness: 0.72,
        metalness: 0.14,
        envMapIntensity: 0.32,
      }),
    ),
    roofSlate: reg(
      new THREE.MeshStandardMaterial({
        color: 0x563f31,
        map: textures.timberMap,
        normalMap: textures.timberNormal,
        normalScale: new THREE.Vector2(1.15, 1.15),
        roughnessMap: textures.timberRoughness,
        roughness: 0.9,
        metalness: 0.04,
        envMapIntensity: 0.24,
      }),
    ),
    spiritBlue: reg(
      new THREE.MeshPhysicalMaterial({
        color: 0x5bc4db,
        emissive: 0x1a8bad,
        emissiveIntensity: 0.92,
        roughness: 0.3,
        metalness: 0.15,
        transparent: true,
        opacity: 0.88,
      }),
    ),
    heroChainmail: reg(
      new THREE.MeshPhysicalMaterial({
        color: 0x707b88,
        metalness: 0.9,
        roughness: 0.44,
        normalMap: textures.mailNormal,
        normalScale: new THREE.Vector2(1.2, 1.2),
        roughnessMap: textures.mailRoughness,
        envMapIntensity: 0.78,
      }),
    ),
    heroLamellar: reg(
      new THREE.MeshPhysicalMaterial({
        color: 0x343f4d,
        metalness: 0.88,
        roughness: 0.29,
        normalMap: textures.lamellarNormal,
        normalScale: new THREE.Vector2(1.35, 1.35),
        roughnessMap: textures.lamellarRoughness,
        clearcoat: 0.42,
        clearcoatRoughness: 0.28,
        envMapIntensity: 0.9,
      }),
    ),
    heroGoldTrim: reg(
      new THREE.MeshPhysicalMaterial({
        color: 0xc28f36,
        metalness: 0.9,
        roughness: 0.24,
        normalMap: textures.metalNormal,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughnessMap: textures.metalRoughness,
        clearcoat: 0.34,
        clearcoatRoughness: 0.28,
        envMapIntensity: 0.92,
      }),
    ),
    heroVelvetCloak: reg(
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        map: textures.cloakEmbroideredMap,
        normalMap: textures.clothNormal,
        normalScale: new THREE.Vector2(0.95, 0.95),
        roughnessMap: textures.clothRoughness,
        roughness: 0.92,
        metalness: 0.0,
        sheen: 0.88,
        sheenRoughness: 0.6,
        sheenColor: new THREE.Color(0xb83428),
        side: THREE.DoubleSide,
        envMapIntensity: 0.36,
      }),
    ),
    heroWolfFur: reg(
      new THREE.MeshPhysicalMaterial({
        color: 0x2c231c,
        normalMap: textures.wolfFurNormal,
        normalScale: new THREE.Vector2(1.35, 1.35),
        roughnessMap: textures.wolfFurRoughness,
        roughness: 0.96,
        metalness: 0.0,
        sheen: 0.86,
        sheenRoughness: 0.72,
        sheenColor: new THREE.Color(0x88786a),
        envMapIntensity: 0.26,
      }),
    ),
    heroFaceSkin: reg(
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        map: textures.heroFaceMap,
        normalMap: textures.earthNormal,
        normalScale: new THREE.Vector2(0.18, 0.18),
        roughness: 0.58,
        metalness: 0.01,
        sheen: 0.36,
        sheenRoughness: 0.66,
        sheenColor: new THREE.Color(0xe09679),
        clearcoat: 0.08,
        clearcoatRoughness: 0.65,
        envMapIntensity: 0.34,
      }),
    ),
    heroShieldFace: reg(
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        map: textures.heroShieldMap,
        normalMap: textures.timberNormal,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughnessMap: textures.timberRoughness,
        roughness: 0.7,
        metalness: 0.14,
        clearcoat: 0.14,
        clearcoatRoughness: 0.55,
        envMapIntensity: 0.42,
      }),
    ),
    heroBladeEdge: reg(
      new THREE.MeshPhysicalMaterial({
        color: 0x7b8996,
        metalness: 0.92,
        roughness: 0.25,
        normalMap: textures.damascusNormal,
        normalScale: new THREE.Vector2(1.15, 1.15),
        roughnessMap: textures.damascusRoughness,
        clearcoat: 0.28,
        clearcoatRoughness: 0.26,
        envMapIntensity: 0.82,
      }),
    ),
    brigandine: reg(
      new THREE.MeshPhysicalMaterial({
        color: 0x4b3629,
        metalness: 0.42,
        roughness: 0.52,
        normalMap: textures.brigandineNormal,
        normalScale: new THREE.Vector2(1.15, 1.15),
        roughnessMap: textures.brigandineRoughness,
        clearcoat: 0.16,
        clearcoatRoughness: 0.48,
        envMapIntensity: 0.52,
      }),
    ),
    chitin: reg(
      new THREE.MeshPhysicalMaterial({
        color: 0x2c3228,
        metalness: 0.14,
        roughness: 0.58,
        normalMap: textures.chitinNormal,
        normalScale: new THREE.Vector2(1.25, 1.25),
        roughnessMap: textures.chitinRoughness,
        clearcoat: 0.22,
        clearcoatRoughness: 0.42,
        envMapIntensity: 0.36,
      }),
    ),
    vedunyaRobe: reg(
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        map: textures.vedunyaRobeMap,
        normalMap: textures.clothNormal,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughnessMap: textures.clothRoughness,
        roughness: 0.86,
        metalness: 0.0,
        sheen: 0.72,
        sheenRoughness: 0.62,
        sheenColor: new THREE.Color(0x4a9b6c),
        side: THREE.DoubleSide,
        envMapIntensity: 0.34,
      }),
    ),
    vedunyaFace: reg(
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        map: textures.vedunyaFaceMap,
        normalMap: textures.earthNormal,
        normalScale: new THREE.Vector2(0.14, 0.14),
        roughness: 0.62,
        metalness: 0.01,
        sheen: 0.25,
        sheenRoughness: 0.7,
        sheenColor: new THREE.Color(0xd99b84),
        envMapIntensity: 0.3,
      }),
    ),
    volkhvRobe: reg(
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        map: textures.volkhvRobeMap,
        normalMap: textures.clothNormal,
        normalScale: new THREE.Vector2(0.95, 0.95),
        roughnessMap: textures.clothRoughness,
        roughness: 0.88,
        metalness: 0.02,
        sheen: 0.45,
        sheenRoughness: 0.78,
        sheenColor: new THREE.Color(0xc29254),
        side: THREE.DoubleSide,
        envMapIntensity: 0.3,
      }),
    ),
    navArmor: reg(
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        map: textures.navArmorMap,
        normalMap: textures.lamellarNormal,
        normalScale: new THREE.Vector2(1.2, 1.2),
        roughnessMap: textures.metalRoughness,
        metalness: 0.84,
        roughness: 0.42,
        envMapIntensity: 0.62,
      }),
    ),
    moonSilver: reg(
      new THREE.MeshPhysicalMaterial({
        color: 0xc8d4df,
        metalness: 0.94,
        roughness: 0.26,
        normalMap: textures.metalNormal,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughnessMap: textures.metalRoughness,
        envMapIntensity: 0.95,
      }),
    ),
    amberGem: reg(
      new THREE.MeshPhysicalMaterial({
        color: 0xe68b24,
        emissive: 0xc2540a,
        emissiveIntensity: 0.95,
        roughness: 0.25,
        metalness: 0.12,
        clearcoat: 0.85,
        clearcoatRoughness: 0.25,
      }),
    ),
    crimsonClaw: reg(
      new THREE.MeshPhysicalMaterial({
        color: 0x4d1818,
        metalness: 0.42,
        roughness: 0.26,
        normalMap: textures.chitinNormal,
        normalScale: new THREE.Vector2(0.75, 0.75),
        clearcoat: 0.72,
        clearcoatRoughness: 0.25,
        envMapIntensity: 0.55,
      }),
    ),
    pineFoliage: reg(
      new THREE.MeshStandardMaterial({
        color: 0x16291c,
        roughness: 0.94,
        roughnessMap: textures.barkRoughness,
        normalMap: textures.barkNormal,
        metalness: 0.02,
        envMapIntensity: 0.22,
      }),
    ),
    courtyardDecalMat: reg(
      new THREE.MeshStandardMaterial({
        map: textures.courtyardDecalTex,
        transparent: true,
        roughness: 0.94,
        metalness: 0.02,
        envMapIntensity: 0.2,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    ),
    cursedDecalMat: reg(
      new THREE.MeshStandardMaterial({
        map: textures.cursedDecalTex,
        transparent: true,
        roughness: 0.94,
        metalness: 0.02,
        envMapIntensity: 0.2,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    ),
    shadowDiscMat: reg(
      new THREE.MeshBasicMaterial({
        map: textures.contactShadowTex,
        transparent: true,
        opacity: 0.74,
        depthWrite: false,
      }),
    ),
    selPlayerMat: reg(
      new THREE.MeshBasicMaterial({
        map: textures.selectionRingTex,
        color: 0xe8b954,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      }),
    ),
    selEnemyMat: reg(
      new THREE.MeshBasicMaterial({
        map: textures.selectionRingTex,
        color: 0xe04f4f,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      }),
    ),
    buffMat: reg(
      new THREE.MeshBasicMaterial({
        color: 0xffb347,
        transparent: true,
        opacity: 0.7,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    ),
    hpBgMat: reg(new THREE.MeshBasicMaterial({ color: 0x0d0d0e, side: THREE.DoubleSide })),
    hpPlayerFillMat: reg(new THREE.MeshBasicMaterial({ color: 0x56b858, side: THREE.DoubleSide })),
    hpEnemyFillMat: reg(new THREE.MeshBasicMaterial({ color: 0xc93b3b, side: THREE.DoubleSide })),
    scleraWhite: reg(
      new THREE.MeshPhysicalMaterial({
        color: 0xeae4d8,
        roughness: 0.24,
        metalness: 0.0,
        clearcoat: 0.72,
        clearcoatRoughness: 0.16,
      }),
    ),
    pupilIris: reg(
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        map: textures.eyeIrisMap,
        roughness: 0.12,
        metalness: 0.08,
        clearcoat: 0.9,
        clearcoatRoughness: 0.08,
      }),
    ),
    lipShade: reg(
      new THREE.MeshPhysicalMaterial({
        color: 0x8d4c45,
        roughness: 0.46,
        metalness: 0.02,
        clearcoat: 0.26,
        clearcoatRoughness: 0.38,
        envMapIntensity: 0.3,
      }),
    ),
    allMaterials: mats,
    getRelicMats: (relicId: RelicId) => {
      let entry = relicMatsCache.get(relicId);
      if (!entry) {
        const def = RELIC_DEFS[relicId];
        const haloMat = new THREE.MeshBasicMaterial({
          color: def.color,
          transparent: true,
          opacity: 0.55,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const gemMat = new THREE.MeshStandardMaterial({
          color: def.color,
          emissive: def.color,
          emissiveIntensity: 1.85,
          roughness: 0.2,
          metalness: 0.25,
        });
        mats.push(haloMat, gemMat);
        entry = { haloMat, gemMat };
        relicMatsCache.set(relicId, entry);
      }
      return entry;
    },
    dispose: () => {
      for (let i = 0; i < mats.length; i++) mats[i].dispose();
      relicMatsCache.clear();
    },
  };

  textures.bindKtx2Slot('timberMap', palette.timber, { srgb: true, repeatX: 2, repeatY: 2 });
  textures.bindKtx2Slot('stoneMap', palette.stone, { srgb: true, repeatX: 2, repeatY: 2 });
  textures.bindKtx2Slot('cloakEmbroideredMap', palette.heroVelvetCloak, { srgb: true });
  textures.bindKtx2Slot('vedunyaRobeMap', palette.vedunyaRobe, { srgb: true });
  textures.bindKtx2Slot('volkhvRobeMap', palette.volkhvRobe, { srgb: true });
  textures.bindKtx2Slot('navArmorMap', palette.navArmor, { srgb: true });
  textures.bindKtx2Slot('heroShieldMap', palette.heroShieldFace, { srgb: true });
  textures.bindKtx2Slot('shieldMap', palette.shieldFace, { srgb: true });
  return palette;
}

export interface UnitAnimVisualState {
  facing: number;
  turnVel: number;
  blinkTimer: number;
  nextBlinkAt: number;
  jawOpen: number;
  attackPulse: number;
  gazeX: number;
  gazeY: number;
  swimRippleTimer?: number;
  meleeCombo?: number;
  prevWindup?: number;
  hitFlashTimer?: number;
  hitLeanX?: number;
  hitLeanZ?: number;
}

export interface UnitVisualRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  torsoGroup?: THREE.Group;
  leftLeg?: THREE.Group;
  rightLeg?: THREE.Group;
  leftShin?: THREE.Group;
  rightShin?: THREE.Group;
  leftFoot?: THREE.Group;
  rightFoot?: THREE.Group;
  rightArm: THREE.Group;
  leftArm: THREE.Group;
  rightForearm?: THREE.Group;
  leftForearm?: THREE.Group;
  rightFingers?: THREE.Group;
  leftFingers?: THREE.Group;
  rightWeaponPivot?: THREE.Group;
  leftShieldPivot?: THREE.Group;
  leftWing?: THREE.Group;
  rightWing?: THREE.Group;
  drawnArrowMesh?: THREE.Object3D;
  tailGroup?: THREE.Group;
  headGroup?: THREE.Group;
  jawGroup?: THREE.Group;
  eyePupilLeft?: THREE.Mesh;
  eyePupilRight?: THREE.Mesh;
  eyelidLeft?: THREE.Mesh;
  eyelidRight?: THREE.Mesh;
  browLeft?: THREE.Mesh;
  browRight?: THREE.Mesh;
  upperLip?: THREE.Mesh;
  bowStringMesh?: THREE.Mesh;
  cloakMesh?: THREE.Mesh;
  cloakCloth?: CloakVerletState;
  weaponGlowMesh?: THREE.Mesh;
  shadowDisc?: THREE.Mesh;
  carryMesh?: THREE.Mesh;
  veteranMesh?: THREE.Mesh;
  detailMeshes?: THREE.Object3D[];
  shadowCasters?: THREE.Mesh[];
  isQuadruped?: boolean;
  animState?: UnitAnimVisualState;
  selectionRing: THREE.Mesh;
  buffRing: THREE.Mesh;
  hpBg: THREE.Mesh;
  hpFill: THREE.Mesh;
}

const _sharedGeoCache = new Map<string, THREE.BufferGeometry>();
const _sharedGeoSet = new Set<THREE.BufferGeometry>();

function regSharedGeo<T extends THREE.BufferGeometry>(key: string, factory: () => T): T {
  const existing = _sharedGeoCache.get(key);
  if (existing) return existing as T;
  const g = factory();
  _sharedGeoCache.set(key, g);
  _sharedGeoSet.add(g);
  return g;
}

export function isSharedUnitGeo(g: THREE.BufferGeometry): boolean {
  return (
    _sharedGeoSet.has(g) ||
    g === _sharedEyeGeo ||
    g === _sharedAxeBladeGeo ||
    g === _sharedHeroCloakGeo ||
    g === _sharedRangerCloakGeo ||
    g === _sharedBarracksRoofGeo ||
    g === _sharedHeroLamellarGeo ||
    g === _sharedHeroHelmDomeGeo ||
    g === _sharedHeroCloakDrapedGeo ||
    g === _sharedHeroAxeBladeGeo ||
    g === _sharedHeroShieldDiscGeo ||
    g === _sharedVedunyaSkirtGeo ||
    g === _sharedVedunyaStaffGeo ||
    g === _sharedVolkhvStaffGeo ||
    g === _sharedRecurveBowGeo ||
    g === _sharedLikhoShroudGeo ||
    g === _sharedLeshyTrunkGeo ||
    g === _sharedVodyanoyTorsoGeo ||
    g === _sharedStrigaWingGeo
  );
}

export function disposeSharedUnitGeometries(): void {
  for (const geo of _sharedGeoCache.values()) {
    _sharedGeoSet.delete(geo);
    geo.dispose();
  }
  _sharedGeoCache.clear();
}

function mergeSculptedPartsTextured(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const normalized: THREE.BufferGeometry[] = [];
  for (let i = 0; i < parts.length; i++) {
    const src = parts[i];
    const g = src.index ? src.toNonIndexed() : src;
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
    if (src.index) src.dispose();
  }
  const merged = mergeGeometries(normalized, false);
  for (let i = 0; i < normalized.length; i++) {
    normalized[i].dispose();
  }
  return merged ?? new THREE.BoxGeometry(0.2, 0.2, 0.2);
}

const getSphereGeo = (r: number, ws = 10, hs = 8) =>
  regSharedGeo(`sph:${r}:${ws}:${hs}`, () => new THREE.SphereGeometry(r, ws, hs));
export const getCylGeo = (rt: number, rb: number, h: number, seg = 10, open = false) =>
  regSharedGeo(`cyl:${rt}:${rb}:${h}:${seg}:${open ? 1 : 0}`, () => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open));
export const getBoxGeo = (w: number, h: number, d: number) =>
  regSharedGeo(`box:${w}:${h}:${d}`, () => new THREE.BoxGeometry(w, h, d));
export const getConeGeo = (r: number, h: number, seg = 8) =>
  regSharedGeo(`cone:${r}:${h}:${seg}`, () => new THREE.ConeGeometry(r, h, seg));
const getTorusGeo = (r: number, tube: number, rs = 8, ts = 16, arc = Math.PI * 2) => {
  const arcKey = arc === Math.PI * 2 ? 'tau' : arc.toFixed(3);
  return regSharedGeo(`tor:${r}:${tube}:${rs}:${ts}:${arcKey}`, () => new THREE.TorusGeometry(r, tube, rs, ts, arc));
};
const getDodecaGeo = (r: number, detail = 0) =>
  regSharedGeo(`dod:${r}:${detail}`, () => new THREE.DodecahedronGeometry(r, detail));
const getOctaGeo = (r: number, detail = 0) =>
  regSharedGeo(`oct:${r}:${detail}`, () => new THREE.OctahedronGeometry(r, detail));
const getPlaneGeo = (w: number, h: number) =>
  regSharedGeo(`pln:${w}:${h}`, () => new THREE.PlaneGeometry(w, h));
const getRingGeo = (inner: number, outer: number, seg = 24) =>
  regSharedGeo(`rng:${inner}:${outer}:${seg}`, () => new THREE.RingGeometry(inner, outer, seg));
const getCircleGeo = (r: number, seg = 18) =>
  regSharedGeo(`cir:${r}:${seg}`, () => new THREE.CircleGeometry(r, seg));

function addShadowDisc(root: THREE.Group, mats: MaterialPalette, radius: number): THREE.Mesh {
  const disc = new THREE.Mesh(getCircleGeo(radius * 1.42, 18), mats.shadowDiscMat);
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.016;
  root.add(disc);
  return disc;
}

function addCourtyardDecal(root: THREE.Group, mat: THREE.Material, radius: number): void {
  const pad = new THREE.Mesh(getCircleGeo(radius, 24), mat);
  pad.rotation.x = -Math.PI / 2;
  pad.position.y = 0.024;
  pad.receiveShadow = true;
  root.add(pad);
}

function setSolidSelectionUv(geo: THREE.BufferGeometry): void {
  const count = geo.attributes.position.count;
  const uvs = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    uvs[i * 2] = 0.90625;
    uvs[i * 2 + 1] = 0.5;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
}

function buildSelectionRingGeo(radius: number): THREE.BufferGeometry {
  return regSharedGeo(`sel_ring:${radius.toFixed(2)}`, () => {
    const parts: THREE.BufferGeometry[] = [
      new THREE.PlaneGeometry(radius * 2.55, radius * 2.55),
    ];

    const rInner = radius * 1.12;
    const rTip = radius * 1.38;
    const chevronW = radius * 0.14;
    const chevronShape = new THREE.Shape();
    chevronShape.moveTo(-chevronW, rInner);
    chevronShape.lineTo(0, rTip);
    chevronShape.lineTo(chevronW, rInner);
    chevronShape.lineTo(0, rInner + radius * 0.08);
    chevronShape.closePath();

    for (let i = 0; i < 4; i++) {
      const chev = new THREE.ShapeGeometry(chevronShape);
      chev.rotateZ((i * Math.PI) / 2);
      chev.translate(0, 0, 0.004);
      setSolidSelectionUv(chev);
      parts.push(chev);
    }

    const dR0 = radius * 1.11;
    const dR1 = radius * 1.24;
    const dW = radius * 0.065;
    const diamondShape = new THREE.Shape();
    diamondShape.moveTo(0, dR0);
    diamondShape.lineTo(-dW, (dR0 + dR1) * 0.5);
    diamondShape.lineTo(0, dR1);
    diamondShape.lineTo(dW, (dR0 + dR1) * 0.5);
    diamondShape.closePath();

    for (let i = 0; i < 4; i++) {
      const diam = new THREE.ShapeGeometry(diamondShape);
      diam.rotateZ((i * Math.PI) / 2 + Math.PI / 4);
      diam.translate(0, 0, 0.004);
      setSolidSelectionUv(diam);
      parts.push(diam);
    }

    return mergeSculptedPartsTextured(parts);
  });
}

function buildBuffSunWheelGeo(radius: number): THREE.BufferGeometry {
  return regSharedGeo(`buff_sun:${radius.toFixed(2)}`, () => {
    const parts: THREE.BufferGeometry[] = [
      new THREE.RingGeometry(radius * 1.07, radius * 1.15, 32),
      new THREE.RingGeometry(radius * 1.24, radius * 1.30, 32),
    ];

    const rBase = radius * 1.13;
    const rMid = radius * 1.27;
    const rTip = radius * 1.42;
    const rayShape = new THREE.Shape();
    rayShape.moveTo(-radius * 0.055, rBase);
    rayShape.lineTo(radius * 0.035, rBase);
    rayShape.lineTo(radius * 0.11, rMid);
    rayShape.lineTo(radius * 0.02, rTip);
    rayShape.lineTo(-radius * 0.03, rMid);
    rayShape.closePath();

    for (let i = 0; i < 8; i++) {
      const ray = new THREE.ShapeGeometry(rayShape);
      ray.rotateZ((i * Math.PI) / 4);
      parts.push(ray);
    }

    return mergeSculptedPartsTextured(parts);
  });
}

function addSelectionAndHp(
  root: THREE.Group,
  mats: MaterialPalette,
  radius: number,
  barY: number,
  isEnemy: boolean,
): { selectionRing: THREE.Mesh; buffRing: THREE.Mesh; hpBg: THREE.Mesh; hpFill: THREE.Mesh } {
  const selectionRing = new THREE.Mesh(
    buildSelectionRingGeo(radius),
    isEnemy ? mats.selEnemyMat : mats.selPlayerMat,
  );
  selectionRing.rotation.x = -Math.PI / 2;
  selectionRing.position.y = 0.03;
  selectionRing.visible = false;
  root.add(selectionRing);

  const buffRing = new THREE.Mesh(buildBuffSunWheelGeo(radius), mats.buffMat);
  buffRing.rotation.x = -Math.PI / 2;
  buffRing.position.y = 0.035;
  buffRing.visible = false;
  root.add(buffRing);

  const barWidth = radius * 1.85;
  const hpBg = new THREE.Mesh(getPlaneGeo(barWidth, 0.14), mats.hpBgMat);
  hpBg.position.set(0, barY, 0);
  root.add(hpBg);

  const hpFill = new THREE.Mesh(
    getPlaneGeo(barWidth - 0.04, 0.09),
    isEnemy ? mats.hpEnemyFillMat : mats.hpPlayerFillMat,
  );
  hpFill.position.set(0, barY, 0.01);
  root.add(hpFill);

  return { selectionRing, buffRing, hpBg, hpFill };
}

const _sharedEyeGeo = new THREE.SphereGeometry(0.036, 6, 6);

function buildFireEmberCradleGeo(): THREE.BufferGeometry {
  return regSharedGeo('vfx:fire_ember_cradle', () => {
    const parts: THREE.BufferGeometry[] = [];

    // 1. Charred octagonal grate/hearth collar
    const rimPts = [
      new THREE.Vector2(0.16, 0.0),
      new THREE.Vector2(0.28, 0.03),
      new THREE.Vector2(0.30, 0.09),
      new THREE.Vector2(0.25, 0.11),
      new THREE.Vector2(0.18, 0.06),
    ];
    parts.push(new THREE.LatheGeometry(rimPts, 8));

    // 2. Four crossed charred split logs angled inward into a pyre cradle
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.35;
      const log = new THREE.CylinderGeometry(0.032, 0.048, 0.44, 6);
      log.rotateZ(1.06);
      log.rotateY(a);
      log.translate(Math.cos(a) * 0.11, 0.085, Math.sin(a) * 0.11);
      parts.push(log);
    }

    // 3. Clustered glowing coal clinkers nestled in the center
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const r = i === 0 ? 0.0 : 0.11;
      const coal = new THREE.DodecahedronGeometry(i === 0 ? 0.12 : 0.082, 0);
      coal.scale(1.15, 0.52, 0.95);
      coal.rotateY(a * 1.7);
      coal.translate(Math.cos(a) * r, i === 0 ? 0.075 : 0.06, Math.sin(a) * r);
      parts.push(coal);
    }

    return mergeSculptedPartsTextured(parts);
  });
}

function buildFireFlameTonguesGeo(): THREE.BufferGeometry {
  return regSharedGeo('vfx:fire_flame_tongues', () => {
    const parts: THREE.BufferGeometry[] = [];

    // Central sculpted S-curved flame spire
    const corePts = [
      new THREE.Vector2(0.02, 0.04),
      new THREE.Vector2(0.145, 0.14),
      new THREE.Vector2(0.12, 0.29),
      new THREE.Vector2(0.068, 0.47),
      new THREE.Vector2(0.028, 0.63),
      new THREE.Vector2(0.005, 0.72),
    ];
    parts.push(new THREE.LatheGeometry(corePts, 10));

    // Five spiraling twisted flame ribbons + tapered tips rising helically
    for (let i = 0; i < 5; i++) {
      const baseA = (i / 5) * Math.PI * 2;
      const h = 0.52 + (i % 2) * 0.15;
      const twist = baseA + 0.95;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(baseA) * 0.14, 0.06, Math.sin(baseA) * 0.14),
        new THREE.Vector3(Math.cos(baseA + 0.32) * 0.17, h * 0.34, Math.sin(baseA + 0.32) * 0.17),
        new THREE.Vector3(Math.cos(baseA + 0.68) * 0.11, h * 0.72, Math.sin(baseA + 0.68) * 0.11),
        new THREE.Vector3(Math.cos(twist) * 0.035, h, Math.sin(twist) * 0.035),
      ]);
      const ribbon = new THREE.TubeGeometry(curve, 10, 0.046, 6, false);
      parts.push(ribbon);

      const tip = new THREE.ConeGeometry(0.052, 0.22, 6);
      tip.rotateZ(-Math.cos(twist) * 0.22);
      tip.rotateX(Math.sin(twist) * 0.22);
      tip.translate(Math.cos(twist) * 0.035, h + 0.07, Math.sin(twist) * 0.035);
      parts.push(tip);
    }

    return mergeSculptedPartsTextured(parts);
  });
}

function buildFireHeatCrownGeo(): THREE.BufferGeometry {
  return regSharedGeo('vfx:fire_heat_crown', () => {
    const parts: THREE.BufferGeometry[] = [];

    // Undulating tulip-shaped outer heat-haze shroud
    const shroudPts = [
      new THREE.Vector2(0.18, 0.08),
      new THREE.Vector2(0.27, 0.22),
      new THREE.Vector2(0.22, 0.42),
      new THREE.Vector2(0.14, 0.61),
      new THREE.Vector2(0.05, 0.78),
      new THREE.Vector2(0.008, 0.88),
    ];
    parts.push(new THREE.LatheGeometry(shroudPts, 10));

    // Three outer licking ember plumes wrapping the heat halo
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.42;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * 0.21, 0.12, Math.sin(a) * 0.21),
        new THREE.Vector3(Math.cos(a + 0.45) * 0.24, 0.36, Math.sin(a + 0.45) * 0.24),
        new THREE.Vector3(Math.cos(a + 0.9) * 0.14, 0.62, Math.sin(a + 0.9) * 0.14),
        new THREE.Vector3(Math.cos(a + 1.25) * 0.04, 0.84, Math.sin(a + 1.25) * 0.04),
      ]);
      parts.push(new THREE.TubeGeometry(curve, 9, 0.034, 5, false));
    }

    return mergeSculptedPartsTextured(parts);
  });
}

function makeVolumetricFire(mats: MaterialPalette, scale = 1): THREE.Group {
  const g = new THREE.Group();

  const coals = new THREE.Mesh(buildFireEmberCradleGeo(), mats.coalBed);
  coals.scale.setScalar(scale);
  g.add(coals);

  const tongues = new THREE.Mesh(buildFireFlameTonguesGeo(), mats.emberCore);
  tongues.scale.setScalar(scale);
  g.add(tongues);

  const crown = new THREE.Mesh(buildFireHeatCrownGeo(), mats.emberOuter);
  crown.scale.setScalar(scale);
  g.add(crown);

  return g;
}

function makeSlavicHelm(mat: THREE.Material, trimMat: THREE.Material, scale = 1, ornate = false): THREE.Group {
  const g = new THREE.Group();
  const scaleKey = scale === 1 ? '1.00' : scale.toFixed(2);
  const domeGeo = regSharedGeo(`slavic_helm_dome:${scaleKey}`, () => {
    const pts = [
      new THREE.Vector2(0.21 * scale, 0),
      new THREE.Vector2(0.2 * scale, 0.12 * scale),
      new THREE.Vector2(0.11 * scale, 0.26 * scale),
      new THREE.Vector2(0.015 * scale, 0.38 * scale),
    ];
    return new THREE.LatheGeometry(pts, 14);
  });
  const dome = new THREE.Mesh(domeGeo, mat);
  dome.castShadow = true;
  g.add(dome);

  const rim = new THREE.Mesh(getCylGeo(0.215 * scale, 0.22 * scale, 0.06 * scale, 14), trimMat);
  rim.position.y = 0.025 * scale;
  g.add(rim);

  const aventailGeo = regSharedGeo(`slavic_helm_aventail:${scaleKey}`, () => {
    return new THREE.CylinderGeometry(0.21 * scale, 0.245 * scale, 0.16 * scale, 12, 1, true, Math.PI * 0.24, Math.PI * 1.52);
  });
  const aventail = new THREE.Mesh(aventailGeo, trimMat);
  aventail.position.y = -0.065 * scale;
  aventail.rotation.y = Math.PI;
  g.add(aventail);

  const nasal = new THREE.Mesh(getBoxGeo(0.036 * scale, 0.16 * scale, 0.05 * scale), trimMat);
  nasal.position.set(0, -0.02 * scale, 0.2 * scale);
  g.add(nasal);

  if (ornate) {
    const finial = new THREE.Mesh(getConeGeo(0.035 * scale, 0.14 * scale, 6), trimMat);
    finial.position.y = 0.42 * scale;
    g.add(finial);
  }
  return g;
}

function createAxeBladeGeo(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.08);
  shape.lineTo(0.28, -0.22);
  shape.quadraticCurveTo(0.42, 0, 0.28, 0.24);
  shape.lineTo(0, 0.1);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function createCloakGeo(width: number, height: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-width * 0.34, height * 0.5);
  shape.lineTo(width * 0.34, height * 0.5);
  shape.lineTo(width * 0.5, -height * 0.5);
  shape.lineTo(0, -height * 0.44);
  shape.lineTo(-width * 0.5, -height * 0.5);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.05,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function createGableRoofGeo(width: number, height: number, length: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(0, height);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: length,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.08,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function createHeroLamellarCuirassGeo(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.245, 0.0),
    new THREE.Vector2(0.27, 0.14),
    new THREE.Vector2(0.325, 0.36),
    new THREE.Vector2(0.365, 0.54),
    new THREE.Vector2(0.345, 0.68),
    new THREE.Vector2(0.21, 0.74),
  ];
  const geo = new THREE.LatheGeometry(pts, 20);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    pos.setZ(i, pos.getZ(i) * 0.78);
  }
  geo.computeVertexNormals();
  geo.computeTangents();
  return geo;
}

function createHeroHelmDomeGeo(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.23, 0.0),
    new THREE.Vector2(0.228, 0.09),
    new THREE.Vector2(0.19, 0.21),
    new THREE.Vector2(0.105, 0.33),
    new THREE.Vector2(0.024, 0.44),
  ];
  const geo = new THREE.LatheGeometry(pts, 20);
  geo.computeVertexNormals();
  geo.computeTangents();
  return geo;
}

function createSculptedHeroCloakGeo(): THREE.BufferGeometry {
  const cols = 14;
  const rows = 14;
  const topW = 0.66;
  const botW = 1.04;
  const height = 1.42;
  const geo = new THREE.PlaneGeometry(1, 1, cols, rows);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;

  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i);
    const v = uv.getY(i);
    const tDown = 1 - v;
    const w = topW + (botW - topW) * Math.pow(tDown, 0.85);
    const x = (u - 0.5) * w;
    const y = -tDown * height;
    const pleatAmp = 0.015 + tDown * 0.055;
    const pleats = Math.sin((u - 0.5) * Math.PI * 5.0) * pleatAmp;
    const curveBack = -Math.pow(tDown, 1.35) * 0.26 - Math.pow(Math.abs(u - 0.5) * 2, 2) * 0.08 * (1 - tDown * 0.5);
    pos.setXYZ(i, x, y, pleats + curveBack);
  }
  geo.computeVertexNormals();
  geo.computeTangents();
  return geo;
}

function createHeroAxeBladeGeo(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.04, -0.09);
  shape.lineTo(0.18, -0.14);
  shape.quadraticCurveTo(0.32, -0.26, 0.42, -0.34);
  shape.quadraticCurveTo(0.56, 0.0, 0.44, 0.34);
  shape.quadraticCurveTo(0.28, 0.22, 0.14, 0.11);
  shape.lineTo(-0.04, 0.09);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.046,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.014,
    bevelSegments: 3,
    curveSegments: 16,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function createHeroShieldDiscGeo(): THREE.CylinderGeometry {
  const geo = new THREE.CylinderGeometry(0.46, 0.45, 0.065, 24);
  geo.computeVertexNormals();
  if (geo.index && geo.attributes.uv && geo.attributes.normal) {
    geo.computeTangents();
  }
  return geo;
}

function createVedunyaSkirtGeo(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.4, 0.0),
    new THREE.Vector2(0.32, 0.35),
    new THREE.Vector2(0.23, 0.68),
    new THREE.Vector2(0.2, 0.8),
  ];
  const geo = new THREE.LatheGeometry(pts, 18, 0.22, Math.PI * 1.88);
  geo.rotateY(-Math.PI * 0.44);
  geo.computeVertexNormals();
  return geo;
}

function createLikhoShroudGeo(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.42, 0.0),
    new THREE.Vector2(0.34, 0.42),
    new THREE.Vector2(0.25, 0.96),
    new THREE.Vector2(0.18, 1.38),
  ];
  const geo = new THREE.LatheGeometry(pts, 14);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const a = Math.atan2(z, x);
    const ripple = 1 + Math.sin(a * 6) * 0.09 * Math.max(0, 1 - y / 1.38);
    pos.setXYZ(i, x * ripple, y + (y < 0.1 ? Math.sin(a * 5) * 0.07 : 0), z * ripple);
  }
  geo.computeVertexNormals();
  return geo;
}

function createLeshyTrunkGeo(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.48, 0.0),
    new THREE.Vector2(0.62, 0.55),
    new THREE.Vector2(0.72, 1.15),
    new THREE.Vector2(0.46, 1.58),
  ];
  const geo = new THREE.LatheGeometry(pts, 14);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const a = Math.atan2(z, x);
    const gnarl = 1 + Math.sin(a * 5 + y * 2.2) * 0.08;
    pos.setXYZ(i, x * gnarl, y, z * gnarl * 0.88);
  }
  geo.computeVertexNormals();
  return geo;
}

function createVodyanoyTorsoGeo(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.42, 0.22),
    new THREE.Vector2(0.44, 0.46),
    new THREE.Vector2(0.32, 0.72),
    new THREE.Vector2(0.2, 0.84),
  ];
  const geo = new THREE.LatheGeometry(pts, 14);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    pos.setZ(i, pos.getZ(i) * 1.12);
  }
  geo.computeVertexNormals();
  return geo;
}

function createStrigaWingGeo(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(0.28, 0.34);
  shape.quadraticCurveTo(0.46, 0.16, 0.38, -0.22);
  shape.quadraticCurveTo(0.24, -0.1, 0.18, -0.32);
  shape.quadraticCurveTo(0.08, -0.14, 0, -0.26);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.024, bevelEnabled: false });
  geo.computeVertexNormals();
  return geo;
}

function getSaberBladeGeo(): THREE.BufferGeometry {
  return regSharedGeo('p1_saber_blade', () => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(0.05, 0.28, 0.12, 0.62);
    s.quadraticCurveTo(0.15, 0.78, 0.04, 0.9);
    s.quadraticCurveTo(0.03, 0.66, -0.02, 0.34);
    s.lineTo(-0.04, 0);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.006,
      bevelSegments: 2,
      curveSegments: 12,
    });
    g.center();
    g.computeVertexNormals();
    return g;
  });
}

function getWarhammerHeadGeo(): THREE.BufferGeometry {
  return regSharedGeo('p1_warhammer_head', () => {
    const s = new THREE.Shape();
    s.moveTo(-0.19, -0.085);
    s.lineTo(0.16, -0.085);
    s.lineTo(0.24, -0.035);
    s.lineTo(0.24, 0.035);
    s.lineTo(0.16, 0.085);
    s.lineTo(-0.19, 0.085);
    s.lineTo(-0.22, 0.055);
    s.lineTo(-0.22, -0.055);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.016,
      bevelSegments: 2,
    });
    g.center();
    g.computeVertexNormals();
    return g;
  });
}

function getGnarledStaffGeo(): THREE.BufferGeometry {
  return regSharedGeo('p1_gnarled_staff', () => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.82, 0.02),
      new THREE.Vector3(0.045, -0.28, 0.05),
      new THREE.Vector3(-0.035, 0.25, 0.08),
      new THREE.Vector3(0.03, 0.66, 0.04),
      new THREE.Vector3(-0.02, 0.94, 0.09),
    ]);
    const g = new THREE.TubeGeometry(curve, 16, 0.034, 7, false);
    g.computeVertexNormals();
    return g;
  });
}

function getBossFrostGlaiveGeo(): THREE.BufferGeometry {
  return regSharedGeo('p1_frost_glaive', () => {
    const s = new THREE.Shape();
    s.moveTo(-0.04, -0.18);
    s.lineTo(0.16, -0.26);
    s.quadraticCurveTo(0.42, -0.44, 0.52, -0.68);
    s.quadraticCurveTo(0.68, -0.06, 0.48, 0.56);
    s.quadraticCurveTo(0.28, 0.28, 0.12, 0.14);
    s.lineTo(-0.04, 0.12);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.04,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.014,
      bevelSegments: 2,
      curveSegments: 14,
    });
    g.center();
    g.computeVertexNormals();
    return g;
  });
}

function getBossMarenaShroudGeo(): THREE.BufferGeometry {
  return regSharedGeo('p1_marena_shroud', () => {
    const pts = [
      new THREE.Vector2(0.56, 0.0),
      new THREE.Vector2(0.48, 0.42),
      new THREE.Vector2(0.32, 0.94),
      new THREE.Vector2(0.24, 1.38),
      new THREE.Vector2(0.34, 1.66),
    ];
    const g = new THREE.LatheGeometry(pts, 16);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const a = Math.atan2(z, x);
      const flute = 1 + Math.sin(a * 8) * 0.085 * Math.max(0, 1 - y / 1.66);
      pos.setXYZ(i, x * flute, y + (y < 0.12 ? Math.sin(a * 8) * 0.08 : 0), z * flute * 0.88);
    }
    g.computeVertexNormals();
    return g;
  });
}

function getBossAntlerBranchGeo(): THREE.BufferGeometry {
  return regSharedGeo('p1_leshy_antler', () => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.2, 0.24, -0.06),
      new THREE.Vector3(0.46, 0.48, 0.02),
      new THREE.Vector3(0.58, 0.82, 0.1),
      new THREE.Vector3(0.44, 1.08, 0.14),
    ]);
    const g = new THREE.TubeGeometry(curve, 14, 0.044, 7, false);
    g.computeVertexNormals();
    return g;
  });
}

function getBossTridentGeo(): THREE.BufferGeometry {
  return regSharedGeo('p1_vodyanoy_trident', () => {
    const s = new THREE.Shape();
    s.moveTo(-0.04, 0);
    s.lineTo(-0.26, 0.14);
    s.lineTo(-0.28, 0.56);
    s.lineTo(-0.18, 0.44);
    s.lineTo(-0.16, 0.22);
    s.lineTo(-0.04, 0.22);
    s.lineTo(-0.04, 0.72);
    s.lineTo(0, 0.88);
    s.lineTo(0.04, 0.72);
    s.lineTo(0.04, 0.22);
    s.lineTo(0.16, 0.22);
    s.lineTo(0.18, 0.44);
    s.lineTo(0.28, 0.56);
    s.lineTo(0.26, 0.14);
    s.lineTo(0.04, 0);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.042,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    g.center();
    g.computeVertexNormals();
    return g;
  });
}

function getChariotProwGeo(): THREE.BufferGeometry {
  return regSharedGeo('p1_chariot_prow', () => {
    const s = new THREE.Shape();
    s.moveTo(-1.05, -0.35);
    s.lineTo(0.62, -0.35);
    s.quadraticCurveTo(1.22, -0.2, 1.38, 0.48);
    s.lineTo(0.95, 0.56);
    s.quadraticCurveTo(0.68, 0.2, 0.35, 0.28);
    s.lineTo(-0.98, 0.42);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 1.24,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.04,
      bevelSegments: 2,
      curveSegments: 12,
    });
    g.center();
    g.rotateY(-Math.PI / 2);
    g.computeVertexNormals();
    return g;
  });
}

function getMokoshSpindleGeo(): THREE.BufferGeometry {
  return regSharedGeo('p2_mokosh_spindle', () => {
    const pts = [
      new THREE.Vector2(0.015, -0.45),
      new THREE.Vector2(0.055, -0.24),
      new THREE.Vector2(0.18, -0.04),
      new THREE.Vector2(0.21, 0.06),
      new THREE.Vector2(0.09, 0.28),
      new THREE.Vector2(0.018, 0.56),
    ];
    const g = new THREE.LatheGeometry(pts, 12);
    g.computeVertexNormals();
    return g;
  });
}

function getPolozSerpentTailGeo(): THREE.BufferGeometry {
  return regSharedGeo('p2_poloz_tail_coil', () => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.96, 0.06),
      new THREE.Vector3(0.42, 0.56, -0.18),
      new THREE.Vector3(0.76, 0.24, 0.16),
      new THREE.Vector3(0.18, 0.16, 0.72),
      new THREE.Vector3(-0.74, 0.16, 0.34),
      new THREE.Vector3(-0.72, 0.14, -0.58),
      new THREE.Vector3(0.22, 0.12, -0.88),
      new THREE.Vector3(0.86, 0.18, -0.78),
    ]);
    const g = new THREE.TubeGeometry(curve, 32, 0.19, 10, false);
    g.computeVertexNormals();
    return g;
  });
}

function getPolozHoodGeo(): THREE.BufferGeometry {
  return regSharedGeo('p2_poloz_hood', () => {
    const s = new THREE.Shape();
    s.moveTo(0, -0.34);
    s.quadraticCurveTo(0.48, -0.16, 0.56, 0.22);
    s.quadraticCurveTo(0.42, 0.54, 0.08, 0.64);
    s.lineTo(0, 0.42);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.065,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.016,
      bevelSegments: 2,
      curveSegments: 10,
    });
    g.center();
    g.computeVertexNormals();
    return g;
  });
}

function getKikimoraAshPotGeo(): THREE.BufferGeometry {
  return regSharedGeo('p2_kikimora_ash_pot', () => {
    const pts = [
      new THREE.Vector2(0.08, 0.0),
      new THREE.Vector2(0.2, 0.08),
      new THREE.Vector2(0.24, 0.22),
      new THREE.Vector2(0.16, 0.34),
      new THREE.Vector2(0.22, 0.4),
      new THREE.Vector2(0.18, 0.41),
    ];
    const g = new THREE.LatheGeometry(pts, 12);
    g.computeVertexNormals();
    return g;
  });
}

function getDruzhinaHalberdBladeGeo(): THREE.BufferGeometry {
  return regSharedGeo('p2_halberd_blade', () => {
    const s = new THREE.Shape();
    s.moveTo(-0.02, -0.18);
    s.lineTo(0.14, -0.16);
    s.quadraticCurveTo(0.32, -0.26, 0.34, -0.34);
    s.quadraticCurveTo(0.44, -0.02, 0.36, 0.3);
    s.quadraticCurveTo(0.2, 0.16, 0.1, 0.1);
    s.lineTo(-0.02, 0.14);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 2,
      curveSegments: 10,
    });
    g.center();
    g.computeVertexNormals();
    return g;
  });
}

function getStrelometArmGeo(): THREE.BufferGeometry {
  return regSharedGeo('p2_strelomet_arm', () => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.24, 0.03, -0.04),
      new THREE.Vector3(0.54, 0.02, -0.16),
      new THREE.Vector3(0.8, 0.0, -0.32),
    ]);
    const g = new THREE.TubeGeometry(curve, 12, 0.048, 7, false);
    g.computeVertexNormals();
    return g;
  });
}

function getP3PickaxeBladeGeo(): THREE.BufferGeometry {
  return regSharedGeo('p3_pickaxe_blade', () => {
    const s = new THREE.Shape();
    s.moveTo(-0.22, -0.06);
    s.quadraticCurveTo(0, 0.08, 0.22, -0.06);
    s.lineTo(0.16, 0.01);
    s.quadraticCurveTo(0, 0.13, -0.16, 0.01);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.04,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 1,
      curveSegments: 8,
    });
    g.center();
    g.computeVertexNormals();
    return g;
  });
}

function getP3CleaverBladeGeo(): THREE.BufferGeometry {
  return regSharedGeo('p3_cleaver_blade', () => {
    const s = new THREE.Shape();
    s.moveTo(0, -0.22);
    s.lineTo(0.18, -0.26);
    s.quadraticCurveTo(0.26, -0.04, 0.22, 0.22);
    s.lineTo(0.08, 0.28);
    s.lineTo(0, 0.18);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 1,
      curveSegments: 8,
    });
    g.center();
    g.computeVertexNormals();
    return g;
  });
}

function getP3SickleBladeGeo(): THREE.BufferGeometry {
  return regSharedGeo('p3_sickle_blade', () => {
    const s = new THREE.Shape();
    s.moveTo(0, -0.04);
    s.quadraticCurveTo(0.24, 0.08, 0.28, 0.34);
    s.quadraticCurveTo(0.12, 0.44, -0.08, 0.42);
    s.quadraticCurveTo(0.12, 0.34, 0.18, 0.22);
    s.quadraticCurveTo(0.14, 0.08, 0, 0.02);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 1,
      curveSegments: 10,
    });
    g.center();
    g.computeVertexNormals();
    return g;
  });
}

function getP3BirdWingFeatherGeo(): THREE.BufferGeometry {
  return regSharedGeo('p3_wing_feather', () => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(0.36, 0.12, 0.78, 0.04);
    s.lineTo(0.66, -0.14);
    s.lineTo(0.48, -0.1);
    s.lineTo(0.38, -0.2);
    s.lineTo(0.18, -0.14);
    s.lineTo(0, -0.18);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.024,
      bevelEnabled: false,
      curveSegments: 8,
    });
    g.rotateX(Math.PI / 2);
    g.computeVertexNormals();
    return g;
  });
}

function getP3RamProwGeo(): THREE.BufferGeometry {
  return regSharedGeo('p3_ram_prow', () => {
    const s = new THREE.Shape();
    s.moveTo(-0.28, -0.22);
    s.lineTo(0.18, -0.26);
    s.quadraticCurveTo(0.56, -0.12, 0.64, 0.08);
    s.quadraticCurveTo(0.38, 0.24, 0.08, 0.22);
    s.lineTo(-0.28, 0.18);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.34,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.02,
      bevelSegments: 2,
      curveSegments: 8,
    });
    g.center();
    g.rotateY(-Math.PI / 2);
    g.computeVertexNormals();
    return g;
  });
}

function getP3KokoshnikGableGeo(): THREE.BufferGeometry {
  return regSharedGeo('p3_kokoshnik_gable', () => {
    const s = new THREE.Shape();
    s.moveTo(-0.62, 0);
    s.quadraticCurveTo(-0.56, 0.42, 0, 0.74);
    s.quadraticCurveTo(0.56, 0.42, 0.62, 0);
    s.lineTo(0.42, 0);
    s.quadraticCurveTo(0.38, 0.28, 0, 0.5);
    s.quadraticCurveTo(-0.38, 0.28, -0.42, 0);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.015,
      bevelSegments: 2,
      curveSegments: 10,
    });
    g.center();
    g.computeVertexNormals();
    return g;
  });
}

function getP3QuartzCrystalGeo(): THREE.BufferGeometry {
  return regSharedGeo('p3_quartz_crystal', () => {
    const pts = [
      new THREE.Vector2(0.01, -0.42),
      new THREE.Vector2(0.24, -0.28),
      new THREE.Vector2(0.2, 0.22),
      new THREE.Vector2(0.01, 0.54),
    ];
    const g = new THREE.LatheGeometry(pts, 6);
    g.computeVertexNormals();
    return g;
  });
}

function getP3FishTrapGeo(): THREE.BufferGeometry {
  return regSharedGeo('p3_fish_trap', () => {
    const pts = [
      new THREE.Vector2(0.06, -0.34),
      new THREE.Vector2(0.24, -0.14),
      new THREE.Vector2(0.28, 0.08),
      new THREE.Vector2(0.18, 0.34),
      new THREE.Vector2(0.12, 0.36),
    ];
    const g = new THREE.LatheGeometry(pts, 10);
    g.computeVertexNormals();
    return g;
  });
}

const _sharedAxeBladeGeo = createAxeBladeGeo();
const _sharedHeroCloakGeo = createCloakGeo(0.76, 1.24);
const _sharedRangerCloakGeo = createCloakGeo(0.56, 0.88);
const _sharedBarracksRoofGeo = createGableRoofGeo(4.85, 1.75, 4.1);
const _sharedHeroLamellarGeo = createHeroLamellarCuirassGeo();
const _sharedHeroHelmDomeGeo = createHeroHelmDomeGeo();
const _sharedHeroCloakDrapedGeo = createSculptedHeroCloakGeo();
const _sharedHeroAxeBladeGeo = createHeroAxeBladeGeo();
const _sharedHeroShieldDiscGeo = createHeroShieldDiscGeo();
const _sharedVedunyaSkirtGeo = createVedunyaSkirtGeo();
const _sharedVedunyaStaffGeo = new THREE.TubeGeometry(
  new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.02, -0.96, 0.12),
    new THREE.Vector3(0.05, 0.0, 0.16),
    new THREE.Vector3(-0.01, 0.56, 0.2),
    new THREE.Vector3(0.04, 0.94, 0.16),
  ]),
  14,
  0.032,
  7,
  false,
);
const _sharedVolkhvStaffGeo = new THREE.TubeGeometry(
  new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.03, -0.92, 0.14),
    new THREE.Vector3(0.06, -0.1, 0.16),
    new THREE.Vector3(0.01, 0.46, 0.2),
    new THREE.Vector3(0.04, 0.82, 0.16),
  ]),
  14,
  0.036,
  7,
  false,
);
const _sharedRecurveBowGeo = new THREE.TubeGeometry(
  new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.16, -0.46, 0.14),
    new THREE.Vector3(0.22, -0.24, 0.36),
    new THREE.Vector3(0.22, 0.24, 0.36),
    new THREE.Vector3(0.16, 0.46, 0.14),
  ]),
  14,
  0.024,
  6,
  false,
);
const _sharedLikhoShroudGeo = createLikhoShroudGeo();
const _sharedLeshyTrunkGeo = createLeshyTrunkGeo();
const _sharedVodyanoyTorsoGeo = createVodyanoyTorsoGeo();
const _sharedStrigaWingGeo = createStrigaWingGeo();

interface ArticulatedFaceOpts {
  skinMat: THREE.Material;
  hairMat: THREE.Material;
  irisMat?: THREE.Material;
  eyelidMat?: THREE.Material;
  scale?: number;
  zOffset?: number;
  withUpperLip?: boolean;
}

interface ArticulatedFaceRefs {
  jawGroup: THREE.Group;
  eyePupilLeft: THREE.Mesh;
  eyePupilRight: THREE.Mesh;
  eyelidLeft: THREE.Mesh;
  eyelidRight: THREE.Mesh;
  browLeft: THREE.Mesh;
  browRight: THREE.Mesh;
  upperLip?: THREE.Mesh;
}

function attachArticulatedFace(
  headGroup: THREE.Group,
  mats: MaterialPalette,
  addDetail: <T extends THREE.Object3D>(o: T) => T,
  opts: ArticulatedFaceOpts,
): ArticulatedFaceRefs {
  const s = opts.scale ?? 1;
  const zOff = opts.zOffset ?? 0;
  const irisMat = opts.irisMat ?? mats.pupilIris;
  const lidMat = opts.eyelidMat ?? opts.skinMat;

  // Sculpted cheekbones, brow ridge & temple planes
  const browRidge = new THREE.Mesh(getBoxGeo(0.21 * s, 0.038 * s, 0.075 * s), opts.skinMat);
  browRidge.position.set(0, 0.052 * s, 0.132 * s + zOff);
  headGroup.add(browRidge);

  for (const sx of [-1, 1]) {
    const cheek = addDetail(new THREE.Mesh(getSphereGeo(0.044 * s, 8, 6), opts.skinMat));
    cheek.scale.set(1.05, 0.78, 0.85);
    cheek.position.set(sx * 0.078 * s, -0.025 * s, 0.125 * s + zOff);
    headGroup.add(cheek);

    const ear = addDetail(new THREE.Mesh(getBoxGeo(0.024 * s, 0.064 * s, 0.036 * s), opts.skinMat));
    ear.position.set(sx * 0.162 * s, 0.005 * s, 0.0 + zOff * 0.4);
    ear.rotation.z = sx * -0.14;
    headGroup.add(ear);

    const nostril = addDetail(new THREE.Mesh(getSphereGeo(0.015 * s, 6, 5), opts.skinMat));
    nostril.scale.set(0.9, 0.7, 1.0);
    nostril.position.set(sx * 0.018 * s, -0.024 * s, 0.164 * s + zOff);
    headGroup.add(nostril);
  }

  // Nose bridge & tip
  const nose = new THREE.Mesh(getBoxGeo(0.034 * s, 0.082 * s, 0.068 * s), opts.skinMat);
  nose.position.set(0, 0.004 * s, 0.158 * s + zOff);
  nose.rotation.x = -0.16;
  headGroup.add(nose);

  // Articulated Eyes (Sclera, Movable Iris/Pupil, Blinking Eyelid, Expressive Brow)
  const makeEyeSide = (sx: number) => {
    const eyeSocket = addDetail(new THREE.Mesh(getSphereGeo(0.024 * s, 8, 6), opts.skinMat));
    eyeSocket.scale.set(1.2, 0.8, 0.5);
    eyeSocket.position.set(sx * 0.058 * s, 0.024 * s, 0.138 * s + zOff);
    headGroup.add(eyeSocket);

    const sclera = addDetail(new THREE.Mesh(getSphereGeo(0.017 * s, 8, 8), mats.scleraWhite));
    sclera.scale.set(1.18, 0.8, 0.78);
    sclera.position.set(sx * 0.058 * s, 0.024 * s, 0.151 * s + zOff);
    headGroup.add(sclera);

    const pupil = addDetail(new THREE.Mesh(getSphereGeo(0.0095 * s, 6, 6), irisMat));
    pupil.position.set(sx * 0.058 * s, 0.024 * s, 0.163 * s + zOff);
    pupil.userData.baseX = pupil.position.x;
    pupil.userData.baseY = pupil.position.y;
    pupil.userData.baseZ = pupil.position.z;
    headGroup.add(pupil);

    const eyelid = addDetail(new THREE.Mesh(getSphereGeo(0.0205 * s, 8, 6), lidMat));
    eyelid.scale.set(1.22, 0.22, 0.88);
    eyelid.position.set(sx * 0.058 * s, 0.036 * s, 0.153 * s + zOff);
    eyelid.userData.baseY = eyelid.position.y;
    eyelid.userData.openY = 0.036 * s;
    eyelid.userData.closedY = 0.024 * s;
    headGroup.add(eyelid);

    const lowerLid = addDetail(new THREE.Mesh(getBoxGeo(0.036 * s, 0.008 * s, 0.018 * s), opts.skinMat));
    lowerLid.position.set(sx * 0.058 * s, 0.012 * s, 0.154 * s + zOff);
    headGroup.add(lowerLid);

    const brow = addDetail(new THREE.Mesh(getBoxGeo(0.058 * s, 0.016 * s, 0.026 * s), opts.hairMat));
    brow.position.set(sx * 0.058 * s, 0.054 * s, 0.162 * s + zOff);
    brow.rotation.z = sx > 0 ? 0.14 : -0.14;
    brow.userData.baseY = brow.position.y;
    brow.userData.baseRotZ = brow.rotation.z;
    headGroup.add(brow);

    return { pupil, eyelid, brow };
  };

  const leftEye = makeEyeSide(-1);
  const rightEye = makeEyeSide(1);

  let upperLip: THREE.Mesh | undefined;
  if (opts.withUpperLip !== false) {
    upperLip = addDetail(new THREE.Mesh(getBoxGeo(0.058 * s, 0.014 * s, 0.024 * s), mats.lipShade));
    upperLip.position.set(0, -0.05 * s, 0.148 * s + zOff);
    upperLip.userData.baseY = upperLip.position.y;
    headGroup.add(upperLip);
  }

  // Hinged Lower Jaw (pivoted under cheekbones so mouth opens naturally during roars/chants)
  const jawGroup = new THREE.Group();
  jawGroup.position.set(0, -0.058 * s, 0.06 * s + zOff);
  headGroup.add(jawGroup);

  const chin = new THREE.Mesh(getBoxGeo(0.115 * s, 0.068 * s, 0.105 * s), opts.skinMat);
  chin.position.set(0, -0.032 * s, 0.048 * s);
  jawGroup.add(chin);

  const lowerLip = addDetail(new THREE.Mesh(getBoxGeo(0.052 * s, 0.014 * s, 0.024 * s), mats.lipShade));
  lowerLip.position.set(0, -0.008 * s, 0.092 * s);
  jawGroup.add(lowerLip);

  const teeth = addDetail(new THREE.Mesh(getBoxGeo(0.044 * s, 0.011 * s, 0.016 * s), mats.bone));
  teeth.position.set(0, 0.001 * s, 0.088 * s);
  jawGroup.add(teeth);

  return {
    jawGroup,
    eyePupilLeft: leftEye.pupil,
    eyePupilRight: rightEye.pupil,
    eyelidLeft: leftEye.eyelid,
    eyelidRight: rightEye.eyelid,
    browLeft: leftEye.brow,
    browRight: rightEye.brow,
    upperLip,
  };
}

function attachArticulatedHand(
  parent: THREE.Group,
  mats: MaterialPalette,
  addDetail: <T extends THREE.Object3D>(o: T) => T,
  palmMat: THREE.Material,
  fingerMat: THREE.Material,
  pos: [number, number, number],
  sideSign: number,
  scale = 1,
): THREE.Group {
  const handGroup = new THREE.Group();
  handGroup.position.set(pos[0], pos[1], pos[2]);
  parent.add(handGroup);

  const palm = new THREE.Mesh(getBoxGeo(0.072 * scale, 0.052 * scale, 0.082 * scale), palmMat);
  palm.castShadow = true;
  handGroup.add(palm);

  const wristCuff = addDetail(new THREE.Mesh(getCylGeo(0.044 * scale, 0.048 * scale, 0.032 * scale, 8), fingerMat));
  wristCuff.rotation.x = Math.PI / 2;
  wristCuff.position.set(0, 0.004 * scale, -0.046 * scale);
  handGroup.add(wristCuff);

  const knuckleBar = addDetail(new THREE.Mesh(getBoxGeo(0.076 * scale, 0.022 * scale, 0.024 * scale), palmMat));
  knuckleBar.position.set(0, 0.016 * scale, 0.036 * scale);
  handGroup.add(knuckleBar);

  const thumb = addDetail(new THREE.Mesh(getBoxGeo(0.022 * scale, 0.022 * scale, 0.054 * scale), fingerMat));
  thumb.position.set(-sideSign * 0.042 * scale, 0.006 * scale, 0.03 * scale);
  thumb.rotation.y = sideSign * 0.45;
  thumb.rotation.x = 0.24;
  thumb.userData.baseRotX = thumb.rotation.x;
  thumb.userData.baseRotY = thumb.rotation.y;
  handGroup.add(thumb);

  const fingersGroup = new THREE.Group();
  fingersGroup.position.set(0, 0.006 * scale, 0.04 * scale);
  fingersGroup.userData.thumb = thumb;
  fingersGroup.userData.sideSign = sideSign;
  handGroup.add(fingersGroup);

  for (let f = 0; f < 4; f++) {
    const fx = (f - 1.5) * 0.018 * scale;
    const fingerLen = (f === 1 || f === 2 ? 0.058 : 0.048) * scale;
    const knuckleRivet = addDetail(new THREE.Mesh(getSphereGeo(0.008 * scale, 5, 5), fingerMat));
    knuckleRivet.position.set(fx, 0.012 * scale, 0);
    fingersGroup.add(knuckleRivet);

    const digit = addDetail(new THREE.Mesh(getBoxGeo(0.014 * scale, 0.015 * scale, fingerLen * 0.62), fingerMat));
    digit.position.set(fx, -0.006 * scale, fingerLen * 0.3);
    digit.rotation.x = 0.26;
    fingersGroup.add(digit);

    const tip = addDetail(new THREE.Mesh(getBoxGeo(0.012 * scale, 0.013 * scale, fingerLen * 0.44), fingerMat));
    tip.position.set(fx, -0.018 * scale, fingerLen * 0.72);
    tip.rotation.x = 0.62;
    fingersGroup.add(tip);
  }

  return fingersGroup;
}

export function buildUnitRig(
  kind: UnitKind,
  mats: MaterialPalette,
  textures: GameTextureSet,
  factionOverride?: Faction,
): UnitVisualRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  const rightArm = new THREE.Group();
  const leftArm = new THREE.Group();
  root.add(bodyGroup);

  const isEnemy = (factionOverride ?? UNIT_STATS[kind].faction) === 'nav';
  let radius = 0.55;
  let barY = 2.25;
  let carryMesh: THREE.Mesh | undefined;
  let headGroup: THREE.Group | undefined;
  let jawGroup: THREE.Group | undefined;
  let eyePupilLeft: THREE.Mesh | undefined;
  let eyePupilRight: THREE.Mesh | undefined;
  let eyelidLeft: THREE.Mesh | undefined;
  let eyelidRight: THREE.Mesh | undefined;
  let browLeft: THREE.Mesh | undefined;
  let browRight: THREE.Mesh | undefined;
  let upperLip: THREE.Mesh | undefined;
  let bowStringMesh: THREE.Mesh | undefined;
  let cloakMesh: THREE.Mesh | undefined;
  let cloakCloth: CloakVerletState | undefined;
  let torsoGroup: THREE.Group | undefined;
  let leftLeg: THREE.Group | undefined;
  let rightLeg: THREE.Group | undefined;
  let leftShin: THREE.Group | undefined;
  let rightShin: THREE.Group | undefined;
  let leftFoot: THREE.Group | undefined;
  let rightFoot: THREE.Group | undefined;
  let rightForearm: THREE.Group | undefined;
  let leftForearm: THREE.Group | undefined;
  let rightFingers: THREE.Group | undefined;
  let leftFingers: THREE.Group | undefined;
  let rightWeaponPivot: THREE.Group | undefined;
  let leftShieldPivot: THREE.Group | undefined;
  let leftWing: THREE.Group | undefined;
  let rightWing: THREE.Group | undefined;
  let drawnArrowMesh: THREE.Object3D | undefined;
  let tailGroup: THREE.Group | undefined;
  let weaponGlowMesh: THREE.Mesh | undefined;
  let veteranMesh: THREE.Mesh | undefined;
  let isQuadruped = false;
  const detailMeshes: THREE.Object3D[] = [];
  const addDetail = <T extends THREE.Object3D>(o: T): T => {
    detailMeshes.push(o);
    return o;
  };

  if (kind === 'voivode') {
    radius = 0.8;
    barY = 3.05;

    // 1. Articulated Left & Right Armored Legs (pivoted at hip y = 0.78, resting flush at y = 0)
    leftLeg = new THREE.Group();
    leftLeg.position.set(-0.18, 0.78, 0);
    rightLeg = new THREE.Group();
    rightLeg.position.set(0.18, 0.78, 0);

    for (const [legGroup, sideSign] of [
      [leftLeg, -1],
      [rightLeg, 1],
    ] as const) {
      // Padded thigh + curved 2-tier lamellar tasset plates
      const thigh = new THREE.Mesh(getCylGeo(0.12, 0.098, 0.36, 12), mats.heroChainmail);
      thigh.position.set(0, -0.16, 0);
      thigh.castShadow = true;
      legGroup.add(thigh);

      const tasset = new THREE.Mesh(getBoxGeo(0.22, 0.25, 0.05), mats.heroLamellar);
      tasset.position.set(sideSign * 0.04, -0.12, 0.11);
      tasset.rotation.x = -0.12;
      tasset.rotation.y = sideSign * 0.22;
      tasset.castShadow = true;
      legGroup.add(tasset);

      const tassetTrim = new THREE.Mesh(getBoxGeo(0.23, 0.025, 0.058), mats.heroGoldTrim);
      tassetTrim.position.set(sideSign * 0.04, -0.235, 0.125);
      tassetTrim.rotation.x = -0.12;
      tassetTrim.rotation.y = sideSign * 0.22;
      legGroup.add(tassetTrim);

      // Articulated Knee & Shin Pivot (at y = -0.35 relative to hip -> world y = 0.43)
      const shinPivot = new THREE.Group();
      shinPivot.position.set(0, -0.35, 0);
      legGroup.add(shinPivot);
      if (sideSign < 0) leftShin = shinPivot;
      else rightShin = shinPivot;

      // Fluted Gilded Knee Poleyn + Wing Guard
      const kneeCop = new THREE.Mesh(getSphereGeo(0.115, 12, 10), mats.heroGoldTrim);
      kneeCop.scale.set(1.05, 0.95, 1.0);
      kneeCop.position.set(0, 0, 0.055);
      kneeCop.castShadow = true;
      shinPivot.add(kneeCop);

      const kneeWing = new THREE.Mesh(getBoxGeo(0.04, 0.12, 0.11), mats.heroGoldTrim);
      kneeWing.position.set(sideSign * 0.1, 0, 0.01);
      kneeWing.rotation.z = sideSign * -0.25;
      kneeWing.castShadow = true;
      shinPivot.add(kneeWing);

      // Leather calf under-boot + blued steel shin greave + buckled leather straps
      const calf = new THREE.Mesh(getCylGeo(0.092, 0.078, 0.34, 12), mats.leather);
      calf.position.set(0, -0.21, 0);
      calf.castShadow = true;
      shinPivot.add(calf);

      const greave = new THREE.Mesh(
        getCylGeo(0.098, 0.082, 0.33, 12, false),
        mats.heroLamellar,
      );
      greave.position.set(0, -0.19, 0.025);
      greave.scale.set(0.94, 1, 1.04);
      greave.castShadow = true;
      shinPivot.add(greave);

      for (const sy of [-0.12, -0.25]) {
        const legStrap = new THREE.Mesh(getTorusGeo(0.094, 0.013, 5, 14), mats.leather);
        legStrap.rotation.x = Math.PI / 2;
        legStrap.position.set(0, sy, 0.01);
        shinPivot.add(legStrap);
      }

      const ankleRing = new THREE.Mesh(getTorusGeo(0.088, 0.014, 6, 14), mats.heroGoldTrim);
      ankleRing.rotation.x = Math.PI / 2;
      ankleRing.position.set(0, -0.31, 0.01);
      shinPivot.add(ankleRing);

      // Articulated Ankle / Sabaton Pivot (y = -0.34 relative to shin -> world y = 0.09)
      const footPivot = new THREE.Group();
      footPivot.position.set(0, -0.34, 0.01);
      shinPivot.add(footPivot);
      if (sideSign < 0) leftFoot = footPivot;
      else rightFoot = footPivot;

      // Armored boot sole & heel grounded cleanly at y = -0.43 (world y = 0)
      const sole = new THREE.Mesh(getBoxGeo(0.16, 0.06, 0.3), mats.leather);
      sole.position.set(0, -0.06, 0.04);
      sole.castShadow = true;
      footPivot.add(sole);

      const sabatonToe = new THREE.Mesh(getSphereGeo(0.085, 10, 8), mats.darkIron);
      sabatonToe.scale.set(0.92, 0.65, 1.35);
      sabatonToe.position.set(0, -0.02, 0.13);
      sabatonToe.castShadow = true;
      footPivot.add(sabatonToe);

      const heelSpur = new THREE.Mesh(getConeGeo(0.018, 0.09, 6), mats.heroGoldTrim);
      heelSpur.rotation.x = -Math.PI / 2;
      heelSpur.position.set(0, -0.02, -0.15);
      footPivot.add(heelSpur);

      bodyGroup.add(legGroup);
    }

    // 2. Articulated Torso Group (pivoted at waist y = 0.78)
    torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.78, 0);
    bodyGroup.add(torsoGroup);

    // Chainmail hauberk skirt & embroidered crimson kaftan coat
    const mailSkirt = new THREE.Mesh(getCylGeo(0.27, 0.36, 0.48, 16), mats.heroChainmail);
    mailSkirt.position.y = 0.02;
    mailSkirt.castShadow = true;
    torsoGroup.add(mailSkirt);

    const kaftanSkirt = new THREE.Mesh(getCylGeo(0.285, 0.42, 0.46, 16, true), mats.heroVelvetCloak);
    kaftanSkirt.position.y = 0.07;
    kaftanSkirt.castShadow = true;
    torsoGroup.add(kaftanSkirt);

    const kaftanHemGold = new THREE.Mesh(getTorusGeo(0.415, 0.022, 6, 20), mats.heroGoldTrim);
    kaftanHemGold.rotation.x = Math.PI / 2;
    kaftanHemGold.position.y = -0.15;
    torsoGroup.add(kaftanHemGold);

    // Wide Studded Leather War-Belt (Poyas) + Central Sun Buckle
    const belt = new THREE.Mesh(getCylGeo(0.295, 0.305, 0.13, 16), mats.leather);
    belt.position.y = 0.24;
    belt.castShadow = true;
    torsoGroup.add(belt);

    const beltBuckle = new THREE.Mesh(getCylGeo(0.088, 0.088, 0.04, 12), mats.heroGoldTrim);
    beltBuckle.rotation.x = Math.PI / 2;
    beltBuckle.position.set(0, 0.24, 0.295);
    torsoGroup.add(beltBuckle);

    const buckleGem = new THREE.Mesh(
      regSharedGeo('hero_gem', () => new THREE.OctahedronGeometry(0.024, 0)),
      mats.runeCyan,
    );
    buckleGem.position.set(0, 0.24, 0.314);
    torsoGroup.add(buckleGem);

    for (let i = -3; i <= 3; i++) {
      if (i === 0) continue;
      const a = i * 0.42;
      const stud = addDetail(new THREE.Mesh(getSphereGeo(0.022, 6, 6), mats.heroGoldTrim));
      stud.position.set(Math.sin(a) * 0.305, 0.24, Math.cos(a) * 0.305);
      torsoGroup.add(stud);
    }

    // Layered leather-and-brass pteruges armor straps hanging below waist faulds
    for (let p = -3; p <= 3; p++) {
      const ang = p * 0.42;
      const strap = addDetail(new THREE.Mesh(getBoxGeo(0.068, 0.24, 0.025), mats.leather));
      strap.position.set(Math.sin(ang) * 0.32, 0.04, Math.cos(ang) * 0.26);
      strap.rotation.y = ang;
      strap.rotation.x = -0.14;
      torsoGroup.add(strap);
      const tip = addDetail(new THREE.Mesh(getBoxGeo(0.056, 0.032, 0.028), mats.heroGoldTrim));
      tip.position.set(Math.sin(ang) * 0.33, -0.075, Math.cos(ang) * 0.27);
      tip.rotation.y = ang;
      torsoGroup.add(tip);
    }

    // Left-Hip Ornate Scabbard + Kinzhal Dagger Hilt
    const scabbardGroup = new THREE.Group();
    scabbardGroup.position.set(-0.32, 0.12, -0.02);
    scabbardGroup.rotation.set(0.42, 0.12, 0.22);
    const scabbardBody = new THREE.Mesh(getBoxGeo(0.06, 0.72, 0.035), mats.leather);
    scabbardBody.castShadow = true;
    scabbardGroup.add(scabbardBody);
    const scabbardChape = new THREE.Mesh(getConeGeo(0.036, 0.14, 6), mats.heroGoldTrim);
    scabbardChape.rotation.x = Math.PI;
    scabbardChape.position.y = -0.39;
    scabbardGroup.add(scabbardChape);
    const scabbardGuard = new THREE.Mesh(getBoxGeo(0.14, 0.032, 0.048), mats.heroGoldTrim);
    scabbardGuard.position.y = 0.36;
    scabbardGroup.add(scabbardGuard);
    const swordHilt = new THREE.Mesh(getCylGeo(0.02, 0.024, 0.16, 8), mats.leather);
    swordHilt.position.y = 0.45;
    scabbardGroup.add(swordHilt);
    const swordPommel = new THREE.Mesh(getSphereGeo(0.036, 8, 8), mats.heroGoldTrim);
    swordPommel.position.y = 0.54;
    scabbardGroup.add(swordPommel);
    torsoGroup.add(scabbardGroup);

    // Right-Hip Curved Brass-Ringed War Horn, Relic Vial & Pouch
    const pouch = new THREE.Mesh(getBoxGeo(0.13, 0.15, 0.08), mats.leather);
    pouch.position.set(0.31, 0.14, 0.08);
    pouch.rotation.y = -0.4;
    pouch.castShadow = true;
    torsoGroup.add(pouch);

    const relicPhial = new THREE.Mesh(getCylGeo(0.026, 0.028, 0.1, 8), mats.runeCyan);
    relicPhial.position.set(0.27, 0.14, 0.18);
    torsoGroup.add(relicPhial);

    const warHorn = new THREE.Mesh(getConeGeo(0.055, 0.34, 10), mats.bone);
    warHorn.position.set(0.32, 0.1, -0.14);
    warHorn.rotation.set(0.85, 0.1, -0.45);
    warHorn.castShadow = true;
    torsoGroup.add(warHorn);

    const hornBand = new THREE.Mesh(getTorusGeo(0.044, 0.011, 6, 12), mats.heroGoldTrim);
    hornBand.position.set(0.34, 0.15, -0.09);
    hornBand.rotation.set(0.85, 0.1, -0.45);
    torsoGroup.add(hornBand);

    // Sculpted Anatomical Lamellar Cuirass (LatheGeometry) + Articulated Waist Faulds + Gilded Collar Trim
    const cuirass = new THREE.Mesh(_sharedHeroLamellarGeo, mats.heroLamellar);
    cuirass.position.y = 0.22;
    cuirass.castShadow = true;
    torsoGroup.add(cuirass);

    for (let fl = 0; fl < 2; fl++) {
      const fauldRing = new THREE.Mesh(
        getCylGeo(0.285 + fl * 0.02, 0.305 + fl * 0.025, 0.075, 16, true),
        mats.heroLamellar,
      );
      fauldRing.scale.set(1.02, 1, 0.8);
      fauldRing.position.y = 0.16 - fl * 0.075;
      fauldRing.castShadow = true;
      torsoGroup.add(fauldRing);
    }

    const chestTrimRing = new THREE.Mesh(getTorusGeo(0.3, 0.022, 8, 18), mats.heroGoldTrim);
    chestTrimRing.rotation.x = Math.PI / 2;
    chestTrimRing.scale.set(1.06, 0.82, 1);
    chestTrimRing.position.y = 0.85;
    torsoGroup.add(chestTrimRing);

    // Cross-Chest Leather Baldric Strap + Glowing Perun Sun Medallion
    const baldric = new THREE.Mesh(getTorusGeo(0.34, 0.032, 6, 18), mats.leather);
    baldric.rotation.set(Math.PI / 2 - 0.58, 0.45, 0.15);
    baldric.position.set(0, 0.58, 0.02);
    baldric.scale.set(1.04, 0.78, 1);
    torsoGroup.add(baldric);

    const chestMedallion = new THREE.Mesh(getCylGeo(0.088, 0.088, 0.03, 14), mats.heroGoldTrim);
    chestMedallion.rotation.x = Math.PI / 2 - 0.15;
    chestMedallion.position.set(0, 0.63, 0.275);
    torsoGroup.add(chestMedallion);

    const chestMedallionInner = new THREE.Mesh(getCylGeo(0.056, 0.056, 0.034, 12), mats.darkIron);
    chestMedallionInner.rotation.x = Math.PI / 2 - 0.15;
    chestMedallionInner.position.set(0, 0.63, 0.279);
    torsoGroup.add(chestMedallionInner);

    const chestRuneCore = new THREE.Mesh(
      regSharedGeo('hero_gem', () => new THREE.OctahedronGeometry(0.024, 0)),
      mats.runeCyan,
    );
    chestRuneCore.position.set(0, 0.635, 0.296);
    torsoGroup.add(chestRuneCore);

    // Open V-Neck Wolf-Pelt Shoulder Mantle + Twin Gold Fibulae Brooches + Fangs
    const wolfBackCollar = new THREE.Mesh(getTorusGeo(0.33, 0.092, 10, 18, Math.PI * 1.32), mats.heroWolfFur);
    wolfBackCollar.rotation.order = 'XZY';
    wolfBackCollar.rotation.set(Math.PI / 2 + 0.14, 0, Math.PI * 1.5 - Math.PI * 0.66);
    wolfBackCollar.scale.set(1.16, 0.92, 0.88);
    wolfBackCollar.position.set(0, 0.85, -0.05);
    wolfBackCollar.castShadow = true;
    torsoGroup.add(wolfBackCollar);

    for (const sx of [-1, 1]) {
      const shoulderFur = new THREE.Mesh(getSphereGeo(0.145, 10, 8), mats.heroWolfFur);
      shoulderFur.scale.set(1.15, 0.72, 1.35);
      shoulderFur.position.set(sx * 0.3, 0.85, 0.02);
      shoulderFur.rotation.y = sx * 0.28;
      shoulderFur.castShadow = true;
      torsoGroup.add(shoulderFur);
    }

    const backPelt = new THREE.Mesh(getBoxGeo(0.58, 0.34, 0.12), mats.heroWolfFur);
    backPelt.position.set(0, 0.74, -0.26);
    backPelt.rotation.x = 0.22;
    backPelt.castShadow = true;
    torsoGroup.add(backPelt);

    for (const sx of [-1, 1]) {
      const fibula = new THREE.Mesh(getCylGeo(0.062, 0.062, 0.03, 12), mats.heroGoldTrim);
      fibula.rotation.x = Math.PI / 2;
      fibula.rotation.z = sx * -0.25;
      fibula.position.set(sx * 0.23, 0.83, 0.225);
      torsoGroup.add(fibula);

      const fang = new THREE.Mesh(getConeGeo(0.017, 0.082, 6), mats.bone);
      fang.position.set(sx * 0.28, 0.76, 0.25);
      fang.rotation.x = Math.PI * 0.9;
      torsoGroup.add(fang);
    }

    // Forged Bronze Cloak Clasp Chain linking fibulae across chest
    for (let c = -2; c <= 2; c++) {
      const link = addDetail(new THREE.Mesh(getTorusGeo(0.022, 0.007, 5, 8), mats.heroGoldTrim));
      link.position.set(c * 0.068, 0.79 - (4 - c * c) * 0.012, 0.245 + (4 - c * c) * 0.004);
      link.rotation.y = (c % 2) * 0.6;
      torsoGroup.add(link);
    }

    // 3-Tier Fluted & Gilded Shoulder Pauldrons
    for (const sx of [-1, 1]) {
      const pauldronGroup = new THREE.Group();
      pauldronGroup.position.set(sx * 0.44, 0.84, 0);
      pauldronGroup.rotation.z = sx * -0.22;

      const mainDome = new THREE.Mesh(
        regSharedGeo('paul_main', () => new THREE.SphereGeometry(0.195, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62)),
        mats.heroLamellar,
      );
      mainDome.castShadow = true;
      pauldronGroup.add(mainDome);

      const goldCrest = new THREE.Mesh(getTorusGeo(0.19, 0.02, 6, 14, Math.PI), mats.heroGoldTrim);
      goldCrest.rotation.y = Math.PI / 2;
      goldCrest.position.y = 0.01;
      pauldronGroup.add(goldCrest);

      const lowerLame = new THREE.Mesh(
        regSharedGeo('paul_lame', () => new THREE.CylinderGeometry(0.175, 0.2, 0.085, 12, 1, false, -0.8, Math.PI * 1.15)),
        mats.heroGoldTrim,
      );
      lowerLame.position.set(sx * 0.03, -0.09, 0);
      lowerLame.rotation.y = sx > 0 ? Math.PI * 0.9 : -Math.PI * 0.1;
      lowerLame.castShadow = true;
      pauldronGroup.add(lowerLame);

      // Left shoulder bears a sculpted bronze-eyed wolf emblem crest
      if (sx < 0) {
        const wolfCrest = new THREE.Mesh(getConeGeo(0.065, 0.14, 7), mats.heroGoldTrim);
        wolfCrest.rotation.set(0.35, 0, 0.28);
        wolfCrest.position.set(-0.04, 0.11, 0.06);
        wolfCrest.castShadow = true;
        pauldronGroup.add(wolfCrest);
      }

      torsoGroup.add(pauldronGroup);
    }

    // Draped Sculpted Embroidered Cloak с физикой ткани (Verlet integration) на плечах Воеводы
    const heroCloakGeo = createCloakVerletGeo(10, 10);
    cloakCloth = createCloakVerletState(heroCloakGeo, 10, 10);
    cloakMesh = new THREE.Mesh(heroCloakGeo, mats.heroVelvetCloak);
    cloakMesh.position.set(0, 0.9, -0.25);
    cloakMesh.rotation.x = 0.14;
    cloakMesh.castShadow = true;
    torsoGroup.add(cloakMesh);

    // 3. Sculpted Warrior Head + Spangenhelm (attached to torsoGroup at y = 1.11 -> world y = 1.89)
    headGroup = new THREE.Group();
    headGroup.position.set(0, 1.11, 0.02);
    torsoGroup.add(headGroup);

    // Gorget / neck mail collar
    const gorget = new THREE.Mesh(getCylGeo(0.135, 0.17, 0.16, 12), mats.heroChainmail);
    gorget.position.y = -0.1;
    headGroup.add(gorget);

    // Sculpted face, blinking eyes, gaze pupils, brows & hinged jaw
    const skull = new THREE.Mesh(getSphereGeo(0.175, 16, 14), mats.heroFaceSkin);
    skull.scale.set(0.95, 1.08, 1.0);
    headGroup.add(skull);

    const faceRefs = attachArticulatedFace(headGroup, mats, addDetail, {
      skinMat: mats.heroFaceSkin,
      hairMat: mats.heroWolfFur,
      scale: 1.06,
      zOffset: 0.014,
      withUpperLip: false,
    });
    jawGroup = faceRefs.jawGroup;
    eyePupilLeft = faceRefs.eyePupilLeft;
    eyePupilRight = faceRefs.eyePupilRight;
    eyelidLeft = faceRefs.eyelidLeft;
    eyelidRight = faceRefs.eyelidRight;
    browLeft = faceRefs.browLeft;
    browRight = faceRefs.browRight;
    upperLip = faceRefs.upperLip;

    // Sculpted armor shoulder strap clasps & lamellar chest rivets
    for (const sx of [-1, 1]) {
      const breastRivet = addDetail(new THREE.Mesh(getSphereGeo(0.016, 6, 6), mats.heroGoldTrim));
      breastRivet.position.set(sx * 0.145, 0.69, 0.235);
      torsoGroup.add(breastRivet);
      const collarClasp = addDetail(new THREE.Mesh(getTorusGeo(0.036, 0.009, 5, 10), mats.heroGoldTrim));
      collarClasp.position.set(sx * 0.24, 0.78, 0.21);
      torsoGroup.add(collarClasp);
    }

    // Cheekbone battle scar across right cheek
    const scar = addDetail(new THREE.Mesh(getBoxGeo(0.012, 0.078, 0.014), mats.crimson));
    scar.position.set(0.078, -0.01, 0.16);
    scar.rotation.z = -0.34;
    headGroup.add(scar);

    // Sweeping braided mustache (on upper lip) + 3-part forked Slavic beard anchored on hinged jaw
    for (const sx of [-1, 1]) {
      const stache = new THREE.Mesh(getConeGeo(0.034, 0.13, 7), mats.heroWolfFur);
      stache.position.set(sx * 0.055, -0.056, 0.16);
      stache.rotation.z = sx * -1.15;
      stache.rotation.x = 0.25;
      headGroup.add(stache);

      const sideBeard = new THREE.Mesh(getConeGeo(0.055, 0.24, 8), mats.heroWolfFur);
      sideBeard.rotation.x = Math.PI - 0.12;
      sideBeard.rotation.z = sx * 0.18;
      sideBeard.position.set(sx * 0.058, -0.118, 0.038);
      jawGroup.add(sideBeard);

      const beardRing = addDetail(new THREE.Mesh(getTorusGeo(0.028, 0.008, 5, 10), mats.heroGoldTrim));
      beardRing.rotation.x = Math.PI / 2;
      beardRing.position.set(sx * 0.075, -0.168, 0.038);
      jawGroup.add(beardRing);
    }
    const centerBeard = new THREE.Mesh(getConeGeo(0.088, 0.26, 9), mats.heroWolfFur);
    centerBeard.rotation.x = Math.PI - 0.1;
    centerBeard.position.set(0, -0.118, 0.048);
    jawGroup.add(centerBeard);

    // Ornate Slavic Spangenhelm with ribs, brow band, T-nasal, chainmail aventail, spire & crimson plume
    const helmGroup = new THREE.Group();
    helmGroup.position.set(0, 0.035, -0.01);
    headGroup.add(helmGroup);

    const helmDome = new THREE.Mesh(_sharedHeroHelmDomeGeo, mats.heroLamellar);
    helmDome.castShadow = true;
    helmGroup.add(helmDome);

    const browBand = new THREE.Mesh(getCylGeo(0.232, 0.236, 0.068, 20), mats.heroGoldTrim);
    browBand.position.y = 0.028;
    helmGroup.add(browBand);

    for (let r = 0; r < 4; r++) {
      const rib = new THREE.Mesh(getTorusGeo(0.228, 0.016, 6, 16, Math.PI), mats.heroGoldTrim);
      rib.rotation.y = (r / 4) * Math.PI;
      rib.position.y = 0.04;
      helmGroup.add(rib);
    }

    const nasal = new THREE.Mesh(getBoxGeo(0.038, 0.175, 0.042), mats.heroGoldTrim);
    nasal.position.set(0, -0.035, 0.225);
    helmGroup.add(nasal);

    const nasalCross = new THREE.Mesh(getBoxGeo(0.115, 0.032, 0.038), mats.heroGoldTrim);
    nasalCross.position.set(0, 0.015, 0.225);
    helmGroup.add(nasalCross);

    const nasalGem = addDetail(new THREE.Mesh(getOctaGeo(0.022, 0), mats.amberGem));
    nasalGem.position.set(0, 0.016, 0.246);
    helmGroup.add(nasalGem);

    // Hinged Steel Cheekguards (Naschechniki) with Bronze Trim & Rivets
    for (const sx of [-1, 1]) {
      const cheekGuard = new THREE.Mesh(getBoxGeo(0.032, 0.155, 0.125), mats.heroLamellar);
      cheekGuard.position.set(sx * 0.195, -0.065, 0.065);
      cheekGuard.rotation.z = sx * -0.16;
      cheekGuard.rotation.y = sx * 0.24;
      cheekGuard.castShadow = true;
      helmGroup.add(cheekGuard);

      const rivet = addDetail(new THREE.Mesh(getSphereGeo(0.012, 6, 6), mats.heroGoldTrim));
      rivet.position.set(sx * 0.208, -0.04, 0.085);
      helmGroup.add(rivet);
    }

    const aventail = new THREE.Mesh(
      regSharedGeo(
        'hero_barmitsa',
        () => new THREE.CylinderGeometry(0.222, 0.27, 0.22, 16, 1, true, Math.PI * 0.24, Math.PI * 1.52),
      ),
      mats.heroChainmail,
    );
    aventail.position.y = -0.09;
    aventail.castShadow = true;
    helmGroup.add(aventail);

    const finialBase = new THREE.Mesh(getCylGeo(0.042, 0.055, 0.06, 10), mats.heroGoldTrim);
    finialBase.position.y = 0.44;
    finialBase.castShadow = true;
    helmGroup.add(finialBase);

    const finialSpike = new THREE.Mesh(getConeGeo(0.034, 0.16, 8), mats.heroGoldTrim);
    finialSpike.position.y = 0.54;
    finialSpike.castShadow = true;
    helmGroup.add(finialSpike);

    // Flowing crimson horsehair crest plume
    const plume = new THREE.Mesh(getTorusGeo(0.16, 0.038, 8, 16, Math.PI * 1.08), mats.crimson);
    plume.rotation.y = Math.PI / 2;
    plume.rotation.z = 0.35;
    plume.position.set(0, 0.34, -0.08);
    plume.castShadow = true;
    helmGroup.add(plume);

    // 4. Right Arm (articulated elbow & gauntleted hand) + Masterwork Sekyra Broadaxe
    rightArm.position.set(0.42, 0.72, 0);
    torsoGroup.add(rightArm);

    const upperArmR = new THREE.Mesh(getCylGeo(0.09, 0.08, 0.28, 10), mats.heroChainmail);
    upperArmR.position.set(0.02, -0.13, 0.02);
    upperArmR.castShadow = true;
    rightArm.add(upperArmR);

    rightForearm = new THREE.Group();
    rightForearm.position.set(0.02, -0.27, 0.03);
    rightArm.add(rightForearm);

    const elbowR = new THREE.Mesh(getSphereGeo(0.088, 10, 8), mats.heroGoldTrim);
    elbowR.castShadow = true;
    rightForearm.add(elbowR);

    const vambraceR = new THREE.Mesh(getCylGeo(0.082, 0.072, 0.28, 10), mats.heroLamellar);
    vambraceR.position.set(0, -0.1, 0.11);
    vambraceR.rotation.x = -0.78;
    vambraceR.castShadow = true;
    rightForearm.add(vambraceR);

    rightFingers = attachArticulatedHand(
      rightForearm,
      mats,
      addDetail,
      mats.heroGoldTrim,
      mats.heroLamellar,
      [0, -0.18, 0.22],
      1,
      1.05,
    );

    // Sekyra Broadaxe mounted securely inside articulated wrist/weapon pivot
    rightWeaponPivot = new THREE.Group();
    rightWeaponPivot.position.set(0, -0.14, 0.24);
    rightForearm.add(rightWeaponPivot);

    const axeGroup = new THREE.Group();
    axeGroup.position.set(0, 0.03, 0.09);
    axeGroup.rotation.x = Math.PI * 0.35;
    rightWeaponPivot.add(axeGroup);

    const haft = new THREE.Mesh(getCylGeo(0.034, 0.04, 1.56, 10), mats.oak);
    haft.castShadow = true;
    axeGroup.add(haft);

    const gripWrap = new THREE.Mesh(getCylGeo(0.042, 0.042, 0.44, 10), mats.leather);
    gripWrap.position.y = -0.14;
    axeGroup.add(gripWrap);

    const gripRing = addDetail(new THREE.Mesh(getTorusGeo(0.044, 0.008, 6, 12), mats.heroGoldTrim));
    gripRing.rotation.x = Math.PI / 2;
    gripRing.position.y = 0.08;
    axeGroup.add(gripRing);

    const pommelCap = new THREE.Mesh(getConeGeo(0.048, 0.12, 8), mats.heroGoldTrim);
    pommelCap.rotation.x = Math.PI;
    pommelCap.position.y = -0.82;
    axeGroup.add(pommelCap);

    const socketCollar = new THREE.Mesh(getCylGeo(0.056, 0.052, 0.22, 10), mats.heroGoldTrim);
    socketCollar.position.y = 0.56;
    socketCollar.castShadow = true;
    axeGroup.add(socketCollar);

    const axeCheek = new THREE.Mesh(getBoxGeo(0.068, 0.2, 0.18), mats.darkIron);
    axeCheek.position.set(0, 0.57, 0.09);
    axeCheek.castShadow = true;
    axeGroup.add(axeCheek);

    const axeBlade = new THREE.Mesh(_sharedHeroAxeBladeGeo, mats.heroBladeEdge);
    axeBlade.position.set(0, 0.57, 0.24);
    axeBlade.rotation.y = Math.PI / 2;
    axeBlade.scale.setScalar(1.08);
    axeBlade.castShadow = true;
    axeGroup.add(axeBlade);

    // Sculpted bronze cheek rivets & etched Damascus fuller rib
    for (const sx of [-1, 1]) {
      const cheekStud = addDetail(new THREE.Mesh(getSphereGeo(0.016, 6, 6), mats.heroGoldTrim));
      cheekStud.position.set(sx * 0.036, 0.57, 0.09);
      axeGroup.add(cheekStud);
    }

    const axeBackSpike = new THREE.Mesh(getConeGeo(0.045, 0.18, 6), mats.heroGoldTrim);
    axeBackSpike.rotation.x = -Math.PI / 2;
    axeBackSpike.position.set(0, 0.57, -0.13);
    axeBackSpike.castShadow = true;
    axeGroup.add(axeBackSpike);

    weaponGlowMesh = new THREE.Mesh(getBoxGeo(0.062, 0.22, 0.032), mats.runeCyan);
    weaponGlowMesh.position.set(0, 0.57, 0.18);
    axeGroup.add(weaponGlowMesh);

    const pommelRune = addDetail(new THREE.Mesh(getOctaGeo(0.03, 0), mats.runeCyan));
    pommelRune.position.y = -0.89;
    axeGroup.add(pommelRune);

    // 5. Left Arm (articulated elbow & hand) + Convex Studded Oak Slavic War Shield
    leftArm.position.set(-0.43, 0.7, 0);
    torsoGroup.add(leftArm);

    const upperArmL = new THREE.Mesh(getCylGeo(0.088, 0.078, 0.28, 10), mats.heroChainmail);
    upperArmL.position.set(-0.02, -0.13, 0.02);
    upperArmL.castShadow = true;
    leftArm.add(upperArmL);

    leftForearm = new THREE.Group();
    leftForearm.position.set(-0.02, -0.26, 0.03);
    leftArm.add(leftForearm);

    const elbowL = new THREE.Mesh(getSphereGeo(0.084, 10, 8), mats.heroGoldTrim);
    elbowL.castShadow = true;
    leftForearm.add(elbowL);

    const vambraceL = new THREE.Mesh(getCylGeo(0.08, 0.07, 0.26, 10), mats.heroLamellar);
    vambraceL.position.set(-0.01, -0.08, 0.09);
    vambraceL.rotation.x = -0.68;
    vambraceL.castShadow = true;
    leftForearm.add(vambraceL);

    leftFingers = attachArticulatedHand(
      leftForearm,
      mats,
      addDetail,
      mats.heroGoldTrim,
      mats.heroLamellar,
      [-0.03, -0.11, 0.18],
      -1,
      0.96,
    );

    leftShieldPivot = new THREE.Group();
    leftShieldPivot.position.set(-0.08, 0.02, 0.23);
    leftShieldPivot.rotation.y = 0.34;
    leftForearm.add(leftShieldPivot);

    const shieldGroup = new THREE.Group();
    leftShieldPivot.add(shieldGroup);

    const shieldDisc = new THREE.Mesh(_sharedHeroShieldDiscGeo, mats.heroShieldFace);
    shieldDisc.rotation.x = Math.PI / 2;
    shieldDisc.castShadow = true;
    shieldGroup.add(shieldDisc);

    const shieldArmStrap = new THREE.Mesh(getBoxGeo(0.06, 0.26, 0.035), mats.leather);
    shieldArmStrap.position.set(0, 0, -0.04);
    shieldGroup.add(shieldArmStrap);

    for (let s = 0; s < 4; s++) {
      const bar = addDetail(new THREE.Mesh(getBoxGeo(0.84, 0.026, 0.018), mats.darkIron));
      bar.rotation.z = (s * Math.PI) / 4;
      bar.position.z = 0.032;
      shieldGroup.add(bar);
    }
    for (let r = 0; r < 8; r++) {
      const a = (r / 8) * Math.PI * 2;
      const rivet = addDetail(new THREE.Mesh(getSphereGeo(0.016, 6, 6), mats.heroGoldTrim));
      rivet.position.set(Math.cos(a) * 0.41, Math.sin(a) * 0.41, 0.036);
      shieldGroup.add(rivet);
    }

    const shieldRim = new THREE.Mesh(getTorusGeo(0.455, 0.036, 8, 24), mats.heroGoldTrim);
    shieldRim.position.z = 0.015;
    shieldRim.castShadow = true;
    shieldGroup.add(shieldRim);

    const shieldUmboBase = new THREE.Mesh(getCylGeo(0.12, 0.145, 0.055, 14), mats.heroGoldTrim);
    shieldUmboBase.rotation.x = Math.PI / 2;
    shieldUmboBase.position.z = 0.045;
    shieldGroup.add(shieldUmboBase);

    const shieldUmboDome = new THREE.Mesh(getSphereGeo(0.11, 12, 10), mats.heroGoldTrim);
    shieldUmboDome.scale.set(1, 1, 0.72);
    shieldUmboDome.position.z = 0.068;
    shieldGroup.add(shieldUmboDome);

    // Slavic Solar Crescent Filigree & Central Sun Gem on Shield Umbo
    for (let sp = 0; sp < 4; sp++) {
      const crescent = addDetail(new THREE.Mesh(getTorusGeo(0.24, 0.014, 5, 10, Math.PI * 0.42), mats.heroGoldTrim));
      crescent.position.z = 0.042;
      crescent.rotation.z = (sp * Math.PI) / 2 + 0.3;
      shieldGroup.add(crescent);
    }
    const umboGem = addDetail(new THREE.Mesh(getOctaGeo(0.032, 0), mats.amberGem));
    umboGem.position.z = 0.135;
    shieldGroup.add(umboGem);
  } else if (kind === 'vedunya') {
    radius = 0.62;
    barY = 2.75;

    // 1. Articulated Slender Boots & Legs (visible beneath slit ceremonial robe)
    leftLeg = new THREE.Group();
    leftLeg.position.set(-0.12, 0.72, 0);
    rightLeg = new THREE.Group();
    rightLeg.position.set(0.12, 0.72, 0);
    for (const [leg, sideSign] of [
      [leftLeg, -1],
      [rightLeg, 1],
    ] as const) {
      const thigh = new THREE.Mesh(getCylGeo(0.082, 0.068, 0.36, 10), mats.vedunyaRobe);
      thigh.position.set(0, -0.18, 0);
      leg.add(thigh);

      const shinPivot = new THREE.Group();
      shinPivot.position.set(0, -0.34, 0);
      leg.add(shinPivot);
      if (sideSign < 0) leftShin = shinPivot;
      else rightShin = shinPivot;

      const trim = addDetail(new THREE.Mesh(getTorusGeo(0.068, 0.01, 5, 12), mats.heroGoldTrim));
      trim.rotation.x = Math.PI / 2;
      trim.position.set(0, -0.02, 0);
      shinPivot.add(trim);
      const boot = new THREE.Mesh(getCylGeo(0.068, 0.056, 0.34, 10), mats.leather);
      boot.position.set(0, -0.18, 0);
      boot.castShadow = true;
      shinPivot.add(boot);

      const footPivot = new THREE.Group();
      footPivot.position.set(0, -0.31, 0);
      shinPivot.add(footPivot);
      if (sideSign < 0) leftFoot = footPivot;
      else rightFoot = footPivot;

      const sole = new THREE.Mesh(getBoxGeo(0.11, 0.045, 0.22), mats.leather);
      sole.position.set(0, -0.045, 0.04);
      sole.castShadow = true;
      footPivot.add(sole);

      bodyGroup.add(leg);
    }

    // 2. Articulated Torso Group (pivoted at waist y = 0.72)
    torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.72, 0);
    bodyGroup.add(torsoGroup);

    const skirt = new THREE.Mesh(_sharedVedunyaSkirtGeo, mats.vedunyaRobe);
    skirt.position.y = -0.64;
    skirt.castShadow = true;
    torsoGroup.add(skirt);

    const goldHem = new THREE.Mesh(getTorusGeo(0.39, 0.024, 6, 20, Math.PI * 1.85), mats.heroGoldTrim);
    goldHem.rotation.set(Math.PI / 2, 0, -Math.PI * 0.42);
    goldHem.position.y = -0.62;
    torsoGroup.add(goldHem);

    const bodice = new THREE.Mesh(getCylGeo(0.24, 0.19, 0.62, 14), mats.vedunyaRobe);
    bodice.scale.set(1.06, 1, 0.82);
    bodice.position.y = 0.36;
    bodice.castShadow = true;
    torsoGroup.add(bodice);

    const belt = new THREE.Mesh(getCylGeo(0.205, 0.215, 0.11, 14), mats.heroGoldTrim);
    belt.scale.set(1.06, 1, 0.84);
    belt.position.y = 0.11;
    torsoGroup.add(belt);

    const talisman = addDetail(new THREE.Mesh(getOctaGeo(0.048, 0), mats.amberGem));
    talisman.position.set(0.14, 0.02, 0.16);
    torsoGroup.add(talisman);

    const chestStole = new THREE.Mesh(getBoxGeo(0.14, 0.46, 0.04), mats.crimson);
    chestStole.position.set(0, 0.38, 0.175);
    torsoGroup.add(chestStole);

    const furMantle = new THREE.Mesh(getTorusGeo(0.25, 0.08, 8, 16), mats.heroWolfFur);
    furMantle.rotation.x = Math.PI / 2;
    furMantle.scale.set(1.12, 0.9, 0.85);
    furMantle.position.y = 0.68;
    furMantle.castShadow = true;
    torsoGroup.add(furMantle);

    for (const sx of [-1, 1]) {
      const brooch = addDetail(new THREE.Mesh(getCylGeo(0.048, 0.048, 0.024, 10), mats.moonSilver));
      brooch.rotation.x = Math.PI / 2;
      brooch.position.set(sx * 0.17, 0.65, 0.19);
      torsoGroup.add(brooch);
    }

    const vedunyaCloakGeo = createCloakVerletGeo(5, 6);
    cloakMesh = new THREE.Mesh(vedunyaCloakGeo, mats.vedunyaRobe);
    cloakMesh.scale.set(0.76, 0.66, 0.76);
    cloakMesh.position.set(0, 0.68, -0.2);
    cloakMesh.castShadow = true;
    torsoGroup.add(cloakMesh);
    cloakCloth = createCloakVerletState(vedunyaCloakGeo, 5, 6);

    // 3. Sculpted Slavic Face + Braids + Ornate Lunar Kokoshnik Crown
    headGroup = new THREE.Group();
    headGroup.position.set(0, 0.9, 0.02);
    torsoGroup.add(headGroup);

    const neck = new THREE.Mesh(getCylGeo(0.075, 0.095, 0.14, 10), mats.vedunyaFace);
    neck.position.y = -0.1;
    headGroup.add(neck);

    const skull = new THREE.Mesh(getSphereGeo(0.15, 14, 12), mats.vedunyaFace);
    skull.scale.set(0.94, 1.06, 0.98);
    headGroup.add(skull);

    const faceRefs = attachArticulatedFace(headGroup, mats, addDetail, {
      skinMat: mats.vedunyaFace,
      hairMat: mats.oak,
      irisMat: mats.runeCyan,
      scale: 0.9,
      zOffset: 0.006,
      withUpperLip: true,
    });
    jawGroup = faceRefs.jawGroup;
    eyePupilLeft = faceRefs.eyePupilLeft;
    eyePupilRight = faceRefs.eyePupilRight;
    eyelidLeft = faceRefs.eyelidLeft;
    eyelidRight = faceRefs.eyelidRight;
    browLeft = faceRefs.browLeft;
    browRight = faceRefs.browRight;
    upperLip = faceRefs.upperLip;

    // Beaded amber Slavic necklace on Vedunya collar
    for (let b = -2; b <= 2; b++) {
      const bead = addDetail(new THREE.Mesh(getSphereGeo(b === 0 ? 0.022 : 0.016, 6, 6), mats.amberGem));
      bead.position.set(b * 0.036, 0.72 - Math.abs(b) * 0.01, 0.165 - Math.abs(b) * 0.012);
      torsoGroup.add(bead);
    }

    const hairBack = new THREE.Mesh(getCylGeo(0.065, 0.036, 0.44, 8), mats.oak);
    hairBack.position.set(0, -0.16, -0.14);
    hairBack.rotation.x = 0.2;
    headGroup.add(hairBack);

    for (const sx of [-1, 1]) {
      const sideLock = new THREE.Mesh(getCylGeo(0.038, 0.028, 0.28, 7), mats.oak);
      sideLock.position.set(sx * 0.13, -0.08, 0.04);
      headGroup.add(sideLock);

      const kolty = addDetail(new THREE.Mesh(getTorusGeo(0.034, 0.009, 5, 10), mats.moonSilver));
      kolty.position.set(sx * 0.16, -0.06, 0.04);
      headGroup.add(kolty);
    }

    const crownArch = new THREE.Mesh(getTorusGeo(0.19, 0.032, 8, 18, Math.PI), mats.moonSilver);
    crownArch.position.set(0, 0.07, -0.01);
    crownArch.castShadow = true;
    headGroup.add(crownArch);

    const crownHalo = new THREE.Mesh(getTorusGeo(0.245, 0.018, 6, 18, Math.PI), mats.heroGoldTrim);
    crownHalo.position.set(0, 0.08, -0.02);
    headGroup.add(crownHalo);

    const browGem = addDetail(new THREE.Mesh(getOctaGeo(0.035, 0), mats.amberGem));
    browGem.position.set(0, 0.25, 0.02);
    headGroup.add(browGem);

    for (const sx of [-1, 1]) {
      const horn = new THREE.Mesh(getConeGeo(0.026, 0.34, 8), mats.moonSilver);
      horn.position.set(sx * 0.22, 0.25, -0.01);
      horn.rotation.z = -sx * 0.44;
      horn.castShadow = true;
      headGroup.add(horn);

      // Dangling kolty pearl charms & moon veil ribbons
      const dropChain = addDetail(new THREE.Mesh(getCylGeo(0.008, 0.012, 0.12, 6), mats.heroGoldTrim));
      dropChain.position.set(sx * 0.165, -0.14, 0.04);
      headGroup.add(dropChain);
      const dropGem = addDetail(new THREE.Mesh(getOctaGeo(0.02, 0), mats.runeCyan));
      dropGem.position.set(sx * 0.165, -0.21, 0.04);
      headGroup.add(dropGem);
    }

    // 4. Right Arm (articulated elbow & hand) + Birch World-Tree Spirit Staff
    rightArm.position.set(0.32, 0.6, 0);
    torsoGroup.add(rightArm);

    const sleeveR = new THREE.Mesh(getCylGeo(0.068, 0.056, 0.3, 9), mats.vedunyaRobe);
    sleeveR.position.set(0, -0.14, 0.03);
    sleeveR.castShadow = true;
    rightArm.add(sleeveR);

    rightForearm = new THREE.Group();
    rightForearm.position.set(0, -0.26, 0.04);
    rightArm.add(rightForearm);

    const bracerR = new THREE.Mesh(getCylGeo(0.056, 0.048, 0.22, 8), mats.moonSilver);
    bracerR.position.set(0.01, -0.02, 0.08);
    bracerR.rotation.x = -0.65;
    rightForearm.add(bracerR);

    rightFingers = attachArticulatedHand(
      rightForearm,
      mats,
      addDetail,
      mats.vedunyaFace,
      mats.vedunyaFace,
      [0.02, -0.05, 0.16],
      1,
      0.86,
    );

    rightWeaponPivot = new THREE.Group();
    rightWeaponPivot.position.set(0, -0.04, 0.14);
    rightForearm.add(rightWeaponPivot);

    const staff = new THREE.Mesh(_sharedVedunyaStaffGeo, mats.oak);
    staff.position.set(0, 0.3, -0.18);
    staff.castShadow = true;
    rightWeaponPivot.add(staff);

    const staffCrescent = new THREE.Mesh(getTorusGeo(0.16, 0.024, 7, 16, Math.PI * 1.45), mats.moonSilver);
    staffCrescent.position.set(0.04, 1.38, -0.02);
    staffCrescent.rotation.z = -Math.PI * 0.22;
    rightWeaponPivot.add(staffCrescent);

    const staffInnerRing = addDetail(new THREE.Mesh(getTorusGeo(0.095, 0.012, 6, 14), mats.heroGoldTrim));
    staffInnerRing.position.set(0.04, 1.38, -0.02);
    staffInnerRing.rotation.x = Math.PI * 0.18;
    rightWeaponPivot.add(staffInnerRing);

    const staffCharm = addDetail(new THREE.Mesh(getOctaGeo(0.036, 0), mats.amberGem));
    staffCharm.position.set(-0.08, 1.18, -0.02);
    rightWeaponPivot.add(staffCharm);

    weaponGlowMesh = new THREE.Mesh(getOctaGeo(0.125, 0), mats.runeCyan);
    weaponGlowMesh.position.set(0.04, 1.38, -0.02);
    rightWeaponPivot.add(weaponGlowMesh);

    // 5. Left Arm (articulated elbow & hand) + Ancestral Spirit Wisp
    leftArm.position.set(-0.31, 0.58, 0);
    torsoGroup.add(leftArm);

    const sleeveL = new THREE.Mesh(getCylGeo(0.068, 0.056, 0.28, 9), mats.vedunyaRobe);
    sleeveL.position.set(-0.01, -0.13, 0.04);
    sleeveL.castShadow = true;
    leftArm.add(sleeveL);

    leftForearm = new THREE.Group();
    leftForearm.position.set(-0.01, -0.24, 0.04);
    leftArm.add(leftForearm);

    const bracerL = new THREE.Mesh(getCylGeo(0.054, 0.048, 0.2, 8), mats.moonSilver);
    bracerL.position.set(-0.01, 0, 0.09);
    bracerL.rotation.x = -0.75;
    leftForearm.add(bracerL);

    leftFingers = attachArticulatedHand(
      leftForearm,
      mats,
      addDetail,
      mats.vedunyaFace,
      mats.vedunyaFace,
      [-0.02, -0.03, 0.19],
      -1,
      0.84,
    );

    const spiritWisp = new THREE.Mesh(getOctaGeo(0.095, 0), mats.spiritBlue);
    spiritWisp.position.set(-0.02, 0.02, 0.25);
    leftForearm.add(spiritWisp);
  } else if (kind === 'spirit_wolf') {
    radius = 0.52;
    barY = 1.72;
    isQuadruped = true;

    // Muscular spirit wolf ribcage & tapered loin
    const chest = new THREE.Mesh(getCylGeo(0.22, 0.26, 0.56, 10), mats.spiritBlue);
    chest.rotation.x = Math.PI / 2;
    chest.position.set(0, 0.58, 0.16);
    chest.castShadow = true;
    bodyGroup.add(chest);

    const loin = new THREE.Mesh(getCylGeo(0.17, 0.21, 0.44, 9), mats.spiritBlue);
    loin.rotation.x = Math.PI / 2;
    loin.position.set(0, 0.54, -0.26);
    loin.castShadow = true;
    bodyGroup.add(loin);

    const mane = new THREE.Mesh(getSphereGeo(0.28, 10, 8), mats.spiritBlue);
    mane.scale.set(0.95, 1.05, 1.12);
    mane.position.set(0, 0.64, 0.34);
    bodyGroup.add(mane);

    for (let s = 0; s < 3; s++) {
      const crystal = addDetail(new THREE.Mesh(getConeGeo(0.048, 0.18 - s * 0.03, 5), mats.runeCyan));
      crystal.position.set(0, 0.84 - s * 0.05, 0.22 - s * 0.22);
      crystal.rotation.x = -0.5;
      bodyGroup.add(crystal);
    }
    for (const sx of [-1, 1]) {
      const ruff = addDetail(new THREE.Mesh(getConeGeo(0.075, 0.24, 5), mats.runeCyan));
      ruff.position.set(sx * 0.22, 0.66, 0.34);
      ruff.rotation.z = -sx * 0.85;
      ruff.rotation.x = -0.4;
      bodyGroup.add(ruff);
    }

    tailGroup = new THREE.Group();
    tailGroup.position.set(0, 0.56, -0.44);
    bodyGroup.add(tailGroup);
    const tail = new THREE.Mesh(getConeGeo(0.11, 0.58, 7), mats.spiritBlue);
    tail.position.set(0, 0.1, -0.2);
    tail.rotation.x = -Math.PI * 0.68;
    tailGroup.add(tail);
    const tailTip = addDetail(new THREE.Mesh(getOctaGeo(0.075, 0), mats.runeCyan));
    tailTip.position.set(0, 0.18, -0.46);
    tailGroup.add(tailTip);

    headGroup = new THREE.Group();
    headGroup.position.set(0, 0.78, 0.54);
    const skull = new THREE.Mesh(getDodecaGeo(0.18, 0), mats.spiritBlue);
    skull.scale.set(0.92, 0.92, 1.15);
    headGroup.add(skull);

    const upperSnout = new THREE.Mesh(getConeGeo(0.095, 0.28, 6), mats.spiritBlue);
    upperSnout.rotation.x = Math.PI / 2;
    upperSnout.position.set(0, 0.0, 0.22);
    headGroup.add(upperSnout);
    const noseTip = addDetail(new THREE.Mesh(getSphereGeo(0.032, 6, 6), mats.runeCyan));
    noseTip.position.set(0, 0.015, 0.35);
    headGroup.add(noseTip);

    jawGroup = new THREE.Group();
    jawGroup.position.set(0, -0.052, 0.1);
    headGroup.add(jawGroup);
    const jaw = new THREE.Mesh(getBoxGeo(0.11, 0.05, 0.22), mats.spiritBlue);
    jaw.position.set(0, -0.01, 0.08);
    jawGroup.add(jaw);

    for (const sx of [-0.095, 0.095]) {
      const ear = new THREE.Mesh(getConeGeo(0.052, 0.18, 5), mats.spiritBlue);
      ear.position.set(sx, 0.19, -0.02);
      ear.rotation.z = sx * -0.18;
      headGroup.add(ear);
      const eye = new THREE.Mesh(getSphereGeo(0.03, 6, 6), mats.runeCyan);
      eye.position.set(sx * 0.72, 0.05, 0.15);
      eye.userData.baseX = eye.position.x;
      eye.userData.baseY = eye.position.y;
      headGroup.add(eye);
      if (sx < 0) eyePupilLeft = eye;
      else eyePupilRight = eye;

      const brow = addDetail(new THREE.Mesh(getBoxGeo(0.05, 0.016, 0.026), mats.runeCyan));
      brow.position.set(sx * 0.72, 0.082, 0.152);
      brow.rotation.z = sx > 0 ? 0.24 : -0.24;
      brow.userData.baseY = brow.position.y;
      brow.userData.baseRotZ = brow.rotation.z;
      headGroup.add(brow);
      if (sx < 0) browLeft = brow;
      else browRight = brow;
    }
    bodyGroup.add(headGroup);

    // Articulated Front Legs (rightArm / leftArm) & Hind Legs (leftLeg / rightLeg) flush at y = 0
    rightArm.position.set(0.16, 0.45, 0.3);
    leftArm.position.set(-0.16, 0.45, 0.3);
    for (const legPivot of [rightArm, leftArm]) {
      const upper = new THREE.Mesh(getCylGeo(0.065, 0.052, 0.26, 7), mats.spiritBlue);
      upper.position.set(0, -0.12, 0);
      legPivot.add(upper);
      const lower = new THREE.Mesh(getCylGeo(0.048, 0.036, 0.24, 7), mats.spiritBlue);
      lower.position.set(0, -0.32, 0.02);
      legPivot.add(lower);
      const paw = new THREE.Mesh(getSphereGeo(0.055, 6, 6), mats.runeCyan);
      paw.scale.set(0.9, 0.55, 1.35);
      paw.position.set(0, -0.43, 0.04);
      legPivot.add(paw);
      bodyGroup.add(legPivot);
    }

    leftLeg = new THREE.Group();
    leftLeg.position.set(-0.16, 0.45, -0.34);
    rightLeg = new THREE.Group();
    rightLeg.position.set(0.16, 0.45, -0.34);
    for (const [hindPivot, sideSign] of [
      [leftLeg, -1],
      [rightLeg, 1],
    ] as const) {
      const haunch = new THREE.Mesh(getCylGeo(0.082, 0.056, 0.28, 7), mats.spiritBlue);
      haunch.position.set(0, -0.12, -0.02);
      haunch.rotation.x = 0.22;
      hindPivot.add(haunch);
      const shinPivot = new THREE.Group();
      shinPivot.position.set(0, -0.22, 0);
      hindPivot.add(shinPivot);
      if (sideSign < 0) leftShin = shinPivot;
      else rightShin = shinPivot;
      const hock = new THREE.Mesh(getCylGeo(0.048, 0.038, 0.24, 7), mats.spiritBlue);
      hock.position.set(0, -0.1, -0.02);
      shinPivot.add(hock);
      const paw = new THREE.Mesh(getSphereGeo(0.055, 6, 6), mats.runeCyan);
      paw.scale.set(0.9, 0.55, 1.35);
      paw.position.set(0, -0.21, 0.02);
      shinPivot.add(paw);
      bodyGroup.add(hindPivot);
    }

    veteranMesh = new THREE.Mesh(getTorusGeo(0.24, 0.032, 6, 16), mats.heroGoldTrim);
    veteranMesh.position.set(0, 0.68, 0.36);
    veteranMesh.rotation.x = Math.PI * 0.42;
    veteranMesh.visible = false;
    bodyGroup.add(veteranMesh);
  } else if (kind === 'ratnik') {
    radius = 0.56;
    barY = 2.3;

    leftLeg = new THREE.Group();
    leftLeg.position.set(-0.14, 0.7, 0);
    rightLeg = new THREE.Group();
    rightLeg.position.set(0.14, 0.7, 0);
    for (const [leg, side] of [
      [leftLeg, -1],
      [rightLeg, 1],
    ] as const) {
      const thigh = new THREE.Mesh(getCylGeo(0.1, 0.084, 0.32, 10), mats.heroChainmail);
      thigh.position.set(0, -0.15, 0);
      leg.add(thigh);
      const tasset = addDetail(new THREE.Mesh(getBoxGeo(0.16, 0.18, 0.04), mats.brigandine));
      tasset.position.set(side * 0.03, -0.1, 0.09);
      tasset.rotation.y = side * 0.2;
      leg.add(tasset);

      const shinPivot = new THREE.Group();
      shinPivot.position.set(0, -0.32, 0);
      leg.add(shinPivot);
      if (side < 0) leftShin = shinPivot;
      else rightShin = shinPivot;

      const knee = addDetail(new THREE.Mesh(getSphereGeo(0.09, 8, 8), mats.darkIron));
      knee.position.set(0, 0, 0.03);
      shinPivot.add(knee);
      const shin = new THREE.Mesh(getCylGeo(0.082, 0.068, 0.34, 10), mats.leather);
      shin.position.set(0, -0.18, 0);
      shin.castShadow = true;
      shinPivot.add(shin);
      const greave = new THREE.Mesh(getCylGeo(0.086, 0.072, 0.28, 10), mats.iron);
      greave.position.set(0, -0.17, 0.02);
      greave.scale.set(0.92, 1, 1.04);
      shinPivot.add(greave);

      const footPivot = new THREE.Group();
      footPivot.position.set(0, -0.31, 0);
      shinPivot.add(footPivot);
      if (side < 0) leftFoot = footPivot;
      else rightFoot = footPivot;

      const sole = new THREE.Mesh(getBoxGeo(0.13, 0.05, 0.24), mats.leather);
      sole.position.set(0, -0.045, 0.04);
      sole.castShadow = true;
      footPivot.add(sole);
      const toeCap = addDetail(new THREE.Mesh(getSphereGeo(0.065, 8, 6), mats.darkIron));
      toeCap.scale.set(0.95, 0.62, 1.35);
      toeCap.position.set(0, -0.025, 0.11);
      footPivot.add(toeCap);

      bodyGroup.add(leg);
    }

    torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.7, 0);
    bodyGroup.add(torsoGroup);

    const surcoat = new THREE.Mesh(getCylGeo(0.24, 0.32, 0.42, 12), mats.crimson);
    surcoat.position.y = -0.02;
    surcoat.castShadow = true;
    torsoGroup.add(surcoat);

    const cuirass = new THREE.Mesh(getCylGeo(0.27, 0.23, 0.62, 12), mats.brigandine);
    cuirass.scale.set(1.06, 1, 0.84);
    cuirass.position.y = 0.35;
    cuirass.castShadow = true;
    torsoGroup.add(cuirass);

    const belt = new THREE.Mesh(getCylGeo(0.245, 0.255, 0.1, 12), mats.leather);
    belt.scale.set(1.06, 1, 0.86);
    belt.position.y = 0.14;
    torsoGroup.add(belt);

    const buckle = addDetail(new THREE.Mesh(getBoxGeo(0.09, 0.09, 0.04), mats.iron));
    buckle.position.set(0, 0.14, 0.22);
    torsoGroup.add(buckle);

    const beltPouch = addDetail(new THREE.Mesh(getBoxGeo(0.09, 0.11, 0.06), mats.leather));
    beltPouch.position.set(-0.24, 0.09, 0.08);
    torsoGroup.add(beltPouch);

    for (const sx of [-1, 1]) {
      const pauldron = new THREE.Mesh(getSphereGeo(0.145, 10, 8), mats.iron);
      pauldron.scale.set(1.05, 0.75, 1.05);
      pauldron.position.set(sx * 0.31, 0.63, 0);
      pauldron.castShadow = true;
      torsoGroup.add(pauldron);
      const pauldronTrim = addDetail(new THREE.Mesh(getTorusGeo(0.135, 0.015, 5, 12), mats.heroGoldTrim));
      pauldronTrim.rotation.x = Math.PI / 2;
      pauldronTrim.rotation.y = sx * -0.25;
      pauldronTrim.position.set(sx * 0.31, 0.59, 0);
      torsoGroup.add(pauldronTrim);
    }

    veteranMesh = new THREE.Mesh(getConeGeo(0.065, 0.16, 6), mats.heroGoldTrim);
    veteranMesh.position.set(-0.34, 0.75, 0);
    veteranMesh.rotation.z = 0.35;
    veteranMesh.visible = false;
    torsoGroup.add(veteranMesh);

    headGroup = new THREE.Group();
    headGroup.position.set(0, 0.78, 0.01);
    torsoGroup.add(headGroup);

    const gorget = new THREE.Mesh(getCylGeo(0.11, 0.14, 0.14, 10), mats.heroChainmail);
    gorget.position.y = -0.06;
    headGroup.add(gorget);

    const face = new THREE.Mesh(getSphereGeo(0.145, 10, 10), mats.skin);
    headGroup.add(face);

    const faceRefs = attachArticulatedFace(headGroup, mats, addDetail, {
      skinMat: mats.skin,
      hairMat: mats.fur,
      scale: 0.9,
      zOffset: 0.004,
      withUpperLip: true,
    });
    jawGroup = faceRefs.jawGroup;
    eyePupilLeft = faceRefs.eyePupilLeft;
    eyePupilRight = faceRefs.eyePupilRight;
    eyelidLeft = faceRefs.eyelidLeft;
    eyelidRight = faceRefs.eyelidRight;
    browLeft = faceRefs.browLeft;
    browRight = faceRefs.browRight;
    upperLip = faceRefs.upperLip;

    const beard = new THREE.Mesh(getConeGeo(0.08, 0.18, 7), mats.fur);
    beard.rotation.x = Math.PI - 0.12;
    beard.position.set(0, -0.085, 0.034);
    jawGroup.add(beard);

    const helm = makeSlavicHelm(mats.iron, mats.darkIron, 0.94, false);
    helm.position.y = 0.05;
    headGroup.add(helm);

    rightArm.position.set(0.32, 0.54, 0);
    torsoGroup.add(rightArm);
    const armUpperR = new THREE.Mesh(getCylGeo(0.072, 0.062, 0.2, 8), mats.heroChainmail);
    armUpperR.position.set(0.01, -0.09, 0.02);
    armUpperR.castShadow = true;
    rightArm.add(armUpperR);

    rightForearm = new THREE.Group();
    rightForearm.position.set(0.01, -0.18, 0.03);
    rightArm.add(rightForearm);
    const vambraceR = new THREE.Mesh(getCylGeo(0.06, 0.052, 0.2, 8), mats.iron);
    vambraceR.position.set(0, -0.07, 0.08);
    vambraceR.rotation.x = -0.65;
    rightForearm.add(vambraceR);
    rightFingers = attachArticulatedHand(
      rightForearm,
      mats,
      addDetail,
      mats.leather,
      mats.skin,
      [0, -0.12, 0.16],
      1,
      0.86,
    );

    rightWeaponPivot = new THREE.Group();
    rightWeaponPivot.position.set(0, -0.1, 0.16);
    rightForearm.add(rightWeaponPivot);

    const axeHaft = new THREE.Mesh(getCylGeo(0.028, 0.034, 1.24, 8), mats.oak);
    axeHaft.position.set(0, 0.14, 0.06);
    axeHaft.rotation.x = Math.PI * 0.35;
    axeHaft.castShadow = true;
    rightWeaponPivot.add(axeHaft);
    const axeCollar = addDetail(new THREE.Mesh(getCylGeo(0.042, 0.042, 0.11, 8), mats.heroGoldTrim));
    axeCollar.position.set(0, 0.44, 0.25);
    axeCollar.rotation.x = Math.PI * 0.35;
    rightWeaponPivot.add(axeCollar);
    const buttCap = addDetail(new THREE.Mesh(getConeGeo(0.034, 0.12, 6), mats.darkIron));
    buttCap.position.set(0, -0.25, -0.21);
    buttCap.rotation.x = Math.PI * 1.35;
    rightWeaponPivot.add(buttCap);
    const spearTip = addDetail(new THREE.Mesh(getConeGeo(0.044, 0.24, 6), mats.iron));
    spearTip.position.set(0, 0.71, 0.42);
    spearTip.rotation.x = Math.PI * 0.35;
    rightWeaponPivot.add(spearTip);
    const blade = new THREE.Mesh(getDruzhinaHalberdBladeGeo(), mats.heroBladeEdge);
    blade.position.set(0, 0.54, 0.3);
    blade.rotation.set(Math.PI * 0.35, Math.PI / 2, 0);
    blade.scale.setScalar(0.95);
    blade.castShadow = true;
    rightWeaponPivot.add(blade);

    leftArm.position.set(-0.33, 0.52, 0);
    torsoGroup.add(leftArm);
    const armUpperL = new THREE.Mesh(getCylGeo(0.072, 0.062, 0.2, 8), mats.heroChainmail);
    armUpperL.position.set(-0.02, -0.09, 0.02);
    leftArm.add(armUpperL);

    leftForearm = new THREE.Group();
    leftForearm.position.set(-0.02, -0.18, 0.03);
    leftArm.add(leftForearm);
    const armL = new THREE.Mesh(getCylGeo(0.06, 0.052, 0.2, 8), mats.iron);
    armL.position.set(0, -0.06, 0.08);
    armL.rotation.x = -0.62;
    leftForearm.add(armL);
    const cuffL = addDetail(new THREE.Mesh(getTorusGeo(0.056, 0.012, 5, 10), mats.heroGoldTrim));
    cuffL.position.set(0, -0.08, 0.12);
    cuffL.rotation.x = Math.PI / 2 - 0.62;
    leftForearm.add(cuffL);
    leftFingers = attachArticulatedHand(
      leftForearm,
      mats,
      addDetail,
      mats.leather,
      mats.skin,
      [-0.02, -0.08, 0.14],
      -1,
      0.84,
    );

    leftShieldPivot = new THREE.Group();
    leftShieldPivot.position.set(-0.04, -0.02, 0.19);
    leftForearm.add(leftShieldPivot);

    const shield = new THREE.Mesh(getCylGeo(0.36, 0.36, 0.055, 18), mats.shieldFace);
    shield.rotation.x = Math.PI / 2;
    shield.castShadow = true;
    leftShieldPivot.add(shield);
    const rim = new THREE.Mesh(getTorusGeo(0.355, 0.03, 6, 18), mats.iron);
    rim.position.set(0, 0, 0.01);
    leftShieldPivot.add(rim);
    for (let st = 0; st < 8; st++) {
      const a = (st / 8) * Math.PI * 2;
      const stud = addDetail(new THREE.Mesh(getSphereGeo(0.018, 5, 5), mats.heroGoldTrim));
      stud.position.set(Math.cos(a) * 0.355, Math.sin(a) * 0.355, 0.035);
      leftShieldPivot.add(stud);
    }
    const boss = new THREE.Mesh(getSphereGeo(0.092, 8, 6), mats.iron);
    boss.position.set(0, 0, 0.04);
    leftShieldPivot.add(boss);
    const bossRing = addDetail(new THREE.Mesh(getTorusGeo(0.095, 0.014, 5, 12), mats.heroGoldTrim));
    bossRing.position.set(0, 0, 0.04);
    leftShieldPivot.add(bossRing);
  } else if (kind === 'luchnik') {
    radius = 0.5;
    barY = 2.2;

    leftLeg = new THREE.Group();
    leftLeg.position.set(-0.12, 0.68, 0);
    rightLeg = new THREE.Group();
    rightLeg.position.set(0.12, 0.68, 0);
    for (const [leg, sideSign] of [
      [leftLeg, -1],
      [rightLeg, 1],
    ] as const) {
      const thigh = new THREE.Mesh(getCylGeo(0.086, 0.072, 0.32, 9), mats.cloakGreen);
      thigh.position.set(0, -0.16, 0);
      leg.add(thigh);

      const shinPivot = new THREE.Group();
      shinPivot.position.set(0, -0.32, 0);
      leg.add(shinPivot);
      if (sideSign < 0) leftShin = shinPivot;
      else rightShin = shinPivot;

      const wrap = new THREE.Mesh(getCylGeo(0.072, 0.058, 0.34, 9), mats.leather);
      wrap.position.set(0, -0.17, 0);
      wrap.castShadow = true;
      shinPivot.add(wrap);

      const footPivot = new THREE.Group();
      footPivot.position.set(0, -0.3, 0);
      shinPivot.add(footPivot);
      if (sideSign < 0) leftFoot = footPivot;
      else rightFoot = footPivot;

      const sole = new THREE.Mesh(getBoxGeo(0.11, 0.045, 0.22), mats.leather);
      sole.position.set(0, -0.035, 0.04);
      sole.castShadow = true;
      footPivot.add(sole);
      bodyGroup.add(leg);
    }

    torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.68, 0);
    bodyGroup.add(torsoGroup);

    const tunic = new THREE.Mesh(getCylGeo(0.22, 0.26, 0.66, 10), mats.cloakGreen);
    tunic.scale.set(1.04, 1, 0.84);
    tunic.position.y = 0.26;
    tunic.castShadow = true;
    torsoGroup.add(tunic);

    const jerkin = new THREE.Mesh(getCylGeo(0.235, 0.22, 0.44, 10), mats.brigandine);
    jerkin.scale.set(1.05, 1, 0.85);
    jerkin.position.y = 0.36;
    jerkin.castShadow = true;
    torsoGroup.add(jerkin);

    const belt = new THREE.Mesh(getCylGeo(0.23, 0.24, 0.09, 10), mats.leather);
    belt.scale.set(1.05, 1, 0.86);
    belt.position.y = 0.14;
    torsoGroup.add(belt);

    const quiverBaldric = addDetail(new THREE.Mesh(getTorusGeo(0.255, 0.022, 5, 14), mats.leather));
    quiverBaldric.rotation.set(Math.PI / 2 - 0.52, -0.42, 0.12);
    quiverBaldric.position.set(0, 0.38, 0.01);
    quiverBaldric.scale.set(1.06, 0.84, 1);
    torsoGroup.add(quiverBaldric);

    const collar = new THREE.Mesh(getTorusGeo(0.23, 0.065, 7, 14), mats.heroWolfFur);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.61;
    torsoGroup.add(collar);

    cloakMesh = new THREE.Mesh(_sharedRangerCloakGeo, mats.cloakGreen);
    cloakMesh.position.set(0, 0.26, -0.22);
    cloakMesh.rotation.x = 0.16;
    cloakMesh.castShadow = true;
    torsoGroup.add(cloakMesh);

    const quiver = new THREE.Mesh(getCylGeo(0.072, 0.058, 0.54, 8), mats.leather);
    quiver.position.set(-0.16, 0.42, -0.24);
    quiver.rotation.z = -0.32;
    quiver.castShadow = true;
    torsoGroup.add(quiver);

    for (let f = -1; f <= 1; f++) {
      const fletch = addDetail(new THREE.Mesh(getConeGeo(0.022, 0.11, 4), mats.crimson));
      fletch.position.set(-0.24 + f * 0.028, 0.69, -0.24);
      fletch.rotation.z = -0.32;
      torsoGroup.add(fletch);
    }

    headGroup = new THREE.Group();
    headGroup.position.set(0, 0.76, 0.02);
    torsoGroup.add(headGroup);

    const face = new THREE.Mesh(getSphereGeo(0.135, 10, 10), mats.skin);
    face.position.set(0, 0, 0.02);
    headGroup.add(face);

    const faceRefs = attachArticulatedFace(headGroup, mats, addDetail, {
      skinMat: mats.skin,
      hairMat: mats.fur,
      scale: 0.85,
      zOffset: 0.02,
      withUpperLip: true,
    });
    jawGroup = faceRefs.jawGroup;
    eyePupilLeft = faceRefs.eyePupilLeft;
    eyePupilRight = faceRefs.eyePupilRight;
    eyelidLeft = faceRefs.eyelidLeft;
    eyelidRight = faceRefs.eyelidRight;
    browLeft = faceRefs.browLeft;
    browRight = faceRefs.browRight;
    upperLip = faceRefs.upperLip;

    const goatee = addDetail(new THREE.Mesh(getConeGeo(0.042, 0.11, 6), mats.fur));
    goatee.rotation.x = Math.PI;
    goatee.position.set(0, -0.072, 0.036);
    jawGroup.add(goatee);

    const hood = new THREE.Mesh(getConeGeo(0.22, 0.38, 10), mats.cloakGreen);
    hood.position.set(0, 0.11, -0.02);
    hood.rotation.x = -0.14;
    hood.castShadow = true;
    headGroup.add(hood);
    const hoodTrim = addDetail(new THREE.Mesh(getTorusGeo(0.165, 0.02, 5, 12), mats.leather));
    hoodTrim.rotation.x = Math.PI / 2 - 0.14;
    hoodTrim.position.set(0, 0.02, 0.01);
    headGroup.add(hoodTrim);

    veteranMesh = new THREE.Mesh(getConeGeo(0.045, 0.22, 5), mats.heroGoldTrim);
    veteranMesh.position.set(0.16, 0.22, 0);
    veteranMesh.rotation.z = -0.38;
    veteranMesh.visible = false;
    headGroup.add(veteranMesh);

    leftArm.position.set(-0.25, 0.52, 0.08);
    torsoGroup.add(leftArm);
    const armL = new THREE.Mesh(getCylGeo(0.06, 0.052, 0.34, 8), mats.cloakGreen);
    armL.position.set(0, -0.14, 0.08);
    armL.rotation.x = -0.6;
    leftArm.add(armL);
    leftFingers = attachArticulatedHand(
      leftArm,
      mats,
      addDetail,
      mats.leather,
      mats.skin,
      [0.14, -0.04, 0.22],
      -1,
      0.8,
    );
    const bow = new THREE.Mesh(_sharedRecurveBowGeo, mats.oak);
    bow.castShadow = true;
    leftArm.add(bow);
    const bowGrip = addDetail(new THREE.Mesh(getCylGeo(0.032, 0.032, 0.14, 8), mats.leather));
    bowGrip.position.set(0.16, 0, 0.29);
    leftArm.add(bowGrip);
    for (const sy of [-1, 1]) {
      const hornTip = addDetail(new THREE.Mesh(getConeGeo(0.022, 0.11, 5), mats.bone));
      hornTip.position.set(0.16, sy * 0.48, 0.12);
      hornTip.rotation.x = sy * -0.5;
      leftArm.add(hornTip);
    }
    bowStringMesh = new THREE.Mesh(getCylGeo(0.008, 0.008, 0.9, 4), mats.linen);
    bowStringMesh.position.set(0.16, 0, 0.14);
    leftArm.add(bowStringMesh);

    const arrowGrp = new THREE.Group();
    arrowGrp.position.set(0.16, 0, 0.26);
    const arrowShaft = new THREE.Mesh(getCylGeo(0.012, 0.012, 0.62, 5), mats.oak);
    arrowShaft.rotation.x = Math.PI / 2;
    arrowGrp.add(arrowShaft);
    const arrowTip = addDetail(new THREE.Mesh(getConeGeo(0.024, 0.09, 4), mats.iron));
    arrowTip.rotation.x = Math.PI / 2;
    arrowTip.position.z = 0.34;
    arrowGrp.add(arrowTip);
    const fletching = addDetail(new THREE.Mesh(getBoxGeo(0.042, 0.042, 0.09), mats.crimson));
    fletching.position.z = -0.26;
    arrowGrp.add(fletching);
    leftArm.add(arrowGrp);
    drawnArrowMesh = arrowGrp;

    rightArm.position.set(0.25, 0.52, 0);
    torsoGroup.add(rightArm);
    const armUpperR = new THREE.Mesh(getCylGeo(0.06, 0.052, 0.2, 8), mats.cloakGreen);
    armUpperR.position.set(0, -0.08, 0.03);
    rightArm.add(armUpperR);
    rightForearm = new THREE.Group();
    rightForearm.position.set(0, -0.16, 0.04);
    rightArm.add(rightForearm);
    const bracerR = addDetail(new THREE.Mesh(getCylGeo(0.055, 0.048, 0.18, 8), mats.leather));
    bracerR.position.set(0, -0.08, 0.09);
    bracerR.rotation.x = -0.65;
    rightForearm.add(bracerR);
    rightFingers = attachArticulatedHand(
      rightForearm,
      mats,
      addDetail,
      mats.leather,
      mats.skin,
      [0, -0.13, 0.17],
      1,
      0.82,
    );
  } else if (kind === 'volkhv') {
    radius = 0.58;
    barY = 2.55;

    leftLeg = new THREE.Group();
    leftLeg.position.set(-0.13, 0.7, 0);
    rightLeg = new THREE.Group();
    rightLeg.position.set(0.13, 0.7, 0);
    for (const [leg, sideSign] of [
      [leftLeg, -1],
      [rightLeg, 1],
    ] as const) {
      const underRobe = new THREE.Mesh(getCylGeo(0.09, 0.08, 0.32, 9), mats.linen);
      underRobe.position.set(0, -0.16, 0);
      leg.add(underRobe);

      const shinPivot = new THREE.Group();
      shinPivot.position.set(0, -0.32, 0);
      leg.add(shinPivot);
      if (sideSign < 0) leftShin = shinPivot;
      else rightShin = shinPivot;

      const boot = new THREE.Mesh(getCylGeo(0.075, 0.062, 0.38, 9), mats.leather);
      boot.position.set(0, -0.19, 0);
      boot.castShadow = true;
      shinPivot.add(boot);

      const footPivot = new THREE.Group();
      footPivot.position.set(0, -0.32, 0);
      shinPivot.add(footPivot);
      if (sideSign < 0) leftFoot = footPivot;
      else rightFoot = footPivot;

      const sole = new THREE.Mesh(getBoxGeo(0.12, 0.05, 0.23), mats.leather);
      sole.position.set(0, -0.035, 0.04);
      footPivot.add(sole);
      bodyGroup.add(leg);
    }

    torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.7, 0);
    bodyGroup.add(torsoGroup);

    const robe = new THREE.Mesh(getCylGeo(0.24, 0.41, 1.12, 14), mats.volkhvRobe);
    robe.position.y = 0.04;
    robe.castShadow = true;
    torsoGroup.add(robe);

    const sash = new THREE.Mesh(getCylGeo(0.255, 0.275, 0.22, 12), mats.crimson);
    sash.position.y = 0.22;
    torsoGroup.add(sash);

    const sunMedallion = new THREE.Mesh(getCylGeo(0.08, 0.08, 0.028, 12), mats.heroGoldTrim);
    sunMedallion.rotation.x = Math.PI / 2;
    sunMedallion.position.set(0, 0.44, 0.24);
    torsoGroup.add(sunMedallion);

    const bearMantle = new THREE.Mesh(getTorusGeo(0.27, 0.095, 8, 14), mats.fur);
    bearMantle.rotation.x = Math.PI / 2;
    bearMantle.position.y = 0.62;
    bearMantle.castShadow = true;
    torsoGroup.add(bearMantle);

    const talismanCharm = addDetail(new THREE.Mesh(getConeGeo(0.03, 0.14, 5), mats.bone));
    talismanCharm.position.set(-0.14, 0.08, 0.24);
    talismanCharm.rotation.x = Math.PI;
    torsoGroup.add(talismanCharm);

    veteranMesh = new THREE.Mesh(getTorusGeo(0.29, 0.024, 6, 16), mats.heroGoldTrim);
    veteranMesh.rotation.x = Math.PI / 2;
    veteranMesh.position.y = 0.69;
    veteranMesh.visible = false;
    torsoGroup.add(veteranMesh);

    const volkhvCloakGeo = createCloakVerletGeo(5, 6);
    cloakMesh = new THREE.Mesh(volkhvCloakGeo, mats.volkhvRobe);
    cloakMesh.scale.set(0.72, 0.62, 0.72);
    cloakMesh.position.set(0, 0.64, -0.22);
    cloakMesh.castShadow = true;
    torsoGroup.add(cloakMesh);
    cloakCloth = createCloakVerletState(volkhvCloakGeo, 5, 6);

    headGroup = new THREE.Group();
    headGroup.position.set(0, 0.82, 0.02);
    torsoGroup.add(headGroup);

    const skull = new THREE.Mesh(getSphereGeo(0.155, 10, 10), mats.skin);
    headGroup.add(skull);

    const faceRefs = attachArticulatedFace(headGroup, mats, addDetail, {
      skinMat: mats.skin,
      hairMat: mats.linen,
      irisMat: mats.amberGem,
      scale: 0.92,
      zOffset: 0.008,
      withUpperLip: true,
    });
    jawGroup = faceRefs.jawGroup;
    eyePupilLeft = faceRefs.eyePupilLeft;
    eyePupilRight = faceRefs.eyePupilRight;
    eyelidLeft = faceRefs.eyelidLeft;
    eyelidRight = faceRefs.eyelidRight;
    browLeft = faceRefs.browLeft;
    browRight = faceRefs.browRight;
    upperLip = faceRefs.upperLip;

    const beard = new THREE.Mesh(getConeGeo(0.1, 0.34, 8), mats.linen);
    beard.rotation.x = Math.PI - 0.1;
    beard.position.set(0, -0.14, 0.045);
    jawGroup.add(beard);

    const mask = new THREE.Mesh(getBoxGeo(0.22, 0.11, 0.1), mats.bone);
    mask.position.set(0, 0.1, 0.11);
    mask.castShadow = true;
    headGroup.add(mask);

    for (const sx of [-1, 1]) {
      const antlerMain = new THREE.Mesh(getCylGeo(0.024, 0.042, 0.52, 7), mats.bone);
      antlerMain.position.set(sx * 0.2, 0.28, 0);
      antlerMain.rotation.z = -sx * 0.48;
      antlerMain.castShadow = true;
      headGroup.add(antlerMain);

      const antlerTine = addDetail(new THREE.Mesh(getCylGeo(0.014, 0.024, 0.26, 5), mats.bone));
      antlerTine.position.set(sx * 0.3, 0.42, 0.08);
      antlerTine.rotation.z = -sx * 0.9;
      headGroup.add(antlerTine);
    }

    rightArm.position.set(0.32, 0.54, 0);
    torsoGroup.add(rightArm);
    const sleeveR = new THREE.Mesh(getCylGeo(0.075, 0.065, 0.22, 8), mats.volkhvRobe);
    sleeveR.position.set(0.02, -0.1, 0.02);
    rightArm.add(sleeveR);
    rightForearm = new THREE.Group();
    rightForearm.position.set(0.02, -0.2, 0.04);
    rightArm.add(rightForearm);
    rightFingers = attachArticulatedHand(
      rightForearm,
      mats,
      addDetail,
      mats.skin,
      mats.skin,
      [0.01, -0.04, 0.12],
      1,
      0.86,
    );
    rightWeaponPivot = new THREE.Group();
    rightWeaponPivot.position.set(0, -0.02, 0.12);
    rightForearm.add(rightWeaponPivot);
    const staff = new THREE.Mesh(_sharedVolkhvStaffGeo, mats.bark);
    staff.position.set(-0.02, 0.22, -0.16);
    staff.castShadow = true;
    rightWeaponPivot.add(staff);
    const haloRing = new THREE.Mesh(getTorusGeo(0.19, 0.028, 6, 16), mats.gold);
    haloRing.position.set(0.02, 1.16, 0);
    rightWeaponPivot.add(haloRing);
    for (let sp = 0; sp < 4; sp++) {
      const spoke = addDetail(new THREE.Mesh(getBoxGeo(0.018, 0.35, 0.018), mats.oak));
      spoke.position.set(0.02, 1.16, 0);
      spoke.rotation.z = (sp * Math.PI) / 4;
      rightWeaponPivot.add(spoke);
    }
    weaponGlowMesh = new THREE.Mesh(getOctaGeo(0.125, 0), mats.emberCore);
    weaponGlowMesh.position.set(0.02, 1.16, 0);
    rightWeaponPivot.add(weaponGlowMesh);

    leftArm.position.set(-0.32, 0.52, 0);
    torsoGroup.add(leftArm);
    const sleeveL = new THREE.Mesh(getCylGeo(0.075, 0.065, 0.22, 8), mats.volkhvRobe);
    sleeveL.position.set(-0.02, -0.1, 0.02);
    leftArm.add(sleeveL);
    leftForearm = new THREE.Group();
    leftForearm.position.set(-0.02, -0.2, 0.04);
    leftArm.add(leftForearm);
    leftFingers = attachArticulatedHand(
      leftForearm,
      mats,
      addDetail,
      mats.skin,
      mats.skin,
      [-0.01, -0.06, 0.1],
      -1,
      0.84,
    );
    const censer = new THREE.Mesh(getOctaGeo(0.075, 0), mats.amberGem);
    censer.position.set(-0.01, -0.14, 0.12);
    leftForearm.add(censer);
  } else if (kind === 'strelomet') {
    radius = 0.78;
    barY = 2.25;

    for (const wx of [-0.48, 0.48]) {
      for (const wz of [-0.42, 0.42]) {
        const wheel = new THREE.Mesh(getCylGeo(0.28, 0.28, 0.09, 12), mats.oak);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(wx, 0.28, wz);
        wheel.castShadow = true;
        bodyGroup.add(wheel);

        const rim = new THREE.Mesh(getTorusGeo(0.28, 0.034, 6, 16), mats.darkIron);
        rim.rotation.y = Math.PI / 2;
        rim.position.set(wx, 0.28, wz);
        bodyGroup.add(rim);

        for (let sp = 0; sp < 3; sp++) {
          const spoke = addDetail(new THREE.Mesh(getBoxGeo(0.04, 0.5, 0.04), mats.timber));
          spoke.rotation.x = (sp * Math.PI) / 3;
          spoke.position.set(wx, 0.28, wz);
          bodyGroup.add(spoke);
        }

        const hub = new THREE.Mesh(getSphereGeo(0.07, 8, 6), mats.iron);
        hub.position.set(wx > 0 ? wx + 0.05 : wx - 0.05, 0.28, wz);
        bodyGroup.add(hub);
      }
    }

    for (const wz of [-0.42, 0.42]) {
      const axle = new THREE.Mesh(getCylGeo(0.06, 0.06, 1.04, 8), mats.darkIron);
      axle.rotation.z = Math.PI / 2;
      axle.position.set(0, 0.28, wz);
      bodyGroup.add(axle);
    }

    const bed = new THREE.Mesh(getBoxGeo(0.7, 0.18, 1.18), mats.timber);
    bed.position.set(0, 0.46, 0);
    bed.castShadow = true;
    bodyGroup.add(bed);

    const frontMantlet = new THREE.Mesh(getBoxGeo(0.84, 0.54, 0.08), mats.heroShieldFace);
    frontMantlet.position.set(0, 0.72, 0.56);
    frontMantlet.rotation.x = -0.18;
    frontMantlet.castShadow = true;
    bodyGroup.add(frontMantlet);
    for (const rx of [-0.36, 0, 0.36]) {
      const mRivet = addDetail(new THREE.Mesh(getSphereGeo(0.032, 6, 6), mats.iron));
      mRivet.position.set(rx, 0.9, 0.58);
      bodyGroup.add(mRivet);
    }

    const mountPost = new THREE.Mesh(getCylGeo(0.14, 0.21, 0.42, 8), mats.darkIron);
    mountPost.position.set(0, 0.68, 0.06);
    bodyGroup.add(mountPost);

    const stock = new THREE.Mesh(getBoxGeo(0.24, 0.18, 1.48), mats.oak);
    stock.position.set(0, 0.94, 0.18);
    stock.rotation.x = -0.08;
    stock.castShadow = true;
    bodyGroup.add(stock);

    const ironRail = new THREE.Mesh(getBoxGeo(0.1, 0.06, 1.44), mats.iron);
    ironRail.position.set(0, 1.04, 0.18);
    ironRail.rotation.x = -0.08;
    bodyGroup.add(ironRail);

    for (const sx of [-1, 1]) {
      const capstan = new THREE.Mesh(getCylGeo(0.14, 0.14, 0.44, 10), mats.heroGoldTrim);
      capstan.position.set(sx * 0.26, 0.99, 0.56);
      bodyGroup.add(capstan);

      const ropeSkein = addDetail(new THREE.Mesh(getCylGeo(0.11, 0.11, 0.34, 8), mats.linen));
      ropeSkein.position.set(sx * 0.26, 0.99, 0.56);
      bodyGroup.add(ropeSkein);

      const bowArm = new THREE.Mesh(getStrelometArmGeo(), mats.oak);
      bowArm.scale.set(sx, 1, 1);
      bowArm.position.set(sx * 0.24, 1.0, 0.56);
      bowArm.castShadow = true;
      bodyGroup.add(bowArm);

      const armTipBand = addDetail(new THREE.Mesh(getCylGeo(0.056, 0.056, 0.08, 7), mats.iron));
      armTipBand.rotation.z = Math.PI / 2;
      armTipBand.position.set(sx * 1.02, 1.0, 0.24);
      bodyGroup.add(armTipBand);

      const bowCord = addDetail(new THREE.Mesh(getCylGeo(0.012, 0.012, 0.96, 5), mats.linen));
      bowCord.rotation.set(0, sx * 0.24, Math.PI / 2);
      bowCord.position.set(sx * 0.52, 1.03, 0.14);
      bodyGroup.add(bowCord);
    }

    const readyBolt = new THREE.Mesh(getCylGeo(0.032, 0.032, 1.08, 6), mats.oak);
    readyBolt.rotation.x = Math.PI / 2 - 0.08;
    readyBolt.position.set(0, 1.09, 0.45);
    bodyGroup.add(readyBolt);

    const boltTip = new THREE.Mesh(getConeGeo(0.08, 0.26, 6), mats.heroBladeEdge);
    boltTip.rotation.x = Math.PI / 2 - 0.08;
    boltTip.position.set(0, 1.13, 1.03);
    bodyGroup.add(boltTip);

    veteranMesh = new THREE.Mesh(getBoxGeo(0.32, 0.28, 0.05), mats.heroGoldTrim);
    veteranMesh.position.set(0, 0.8, 0.62);
    veteranMesh.visible = false;
    bodyGroup.add(veteranMesh);

    rightArm.position.set(0.24, 0.94, -0.45);
    const winchWheel = addDetail(new THREE.Mesh(getTorusGeo(0.14, 0.025, 6, 12), mats.darkIron));
    winchWheel.rotation.y = Math.PI / 2;
    rightArm.add(winchWheel);
    const crank = new THREE.Mesh(getBoxGeo(0.06, 0.36, 0.06), mats.heroGoldTrim);
    crank.position.set(0, 0.08, -0.05);
    rightArm.add(crank);
    bodyGroup.add(rightArm);
    bodyGroup.add(leftArm);
  } else if (kind === 'kholop') {
    radius = 0.46;
    barY = 2.02;

    leftLeg = new THREE.Group();
    leftLeg.position.set(-0.11, 0.62, 0);
    rightLeg = new THREE.Group();
    rightLeg.position.set(0.11, 0.62, 0);
    for (const [leg, sideSign] of [
      [leftLeg, -1],
      [rightLeg, 1],
    ] as const) {
      const trouser = new THREE.Mesh(getCylGeo(0.082, 0.072, 0.3, 8), mats.linen);
      trouser.position.set(0, -0.15, 0);
      leg.add(trouser);

      const shinPivot = new THREE.Group();
      shinPivot.position.set(0, -0.3, 0);
      leg.add(shinPivot);
      if (sideSign < 0) leftShin = shinPivot;
      else rightShin = shinPivot;

      const boot = new THREE.Mesh(getCylGeo(0.072, 0.06, 0.32, 8), mats.leather);
      boot.position.set(0, -0.15, 0);
      boot.castShadow = true;
      shinPivot.add(boot);

      const footPivot = new THREE.Group();
      footPivot.position.set(0, -0.27, 0);
      shinPivot.add(footPivot);
      if (sideSign < 0) leftFoot = footPivot;
      else rightFoot = footPivot;

      const sole = new THREE.Mesh(getBoxGeo(0.11, 0.045, 0.21), mats.leather);
      sole.position.set(0, -0.025, 0.03);
      footPivot.add(sole);
      bodyGroup.add(leg);
    }

    torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.62, 0);
    bodyGroup.add(torsoGroup);

    const tunic = new THREE.Mesh(getCylGeo(0.22, 0.26, 0.62, 10), mats.linen);
    tunic.scale.set(1.04, 1, 0.86);
    tunic.position.y = 0.22;
    tunic.castShadow = true;
    torsoGroup.add(tunic);

    const apron = new THREE.Mesh(getBoxGeo(0.28, 0.46, 0.06), mats.leather);
    apron.position.set(0, 0.14, 0.2);
    torsoGroup.add(apron);

    const belt = new THREE.Mesh(getCylGeo(0.23, 0.24, 0.08, 10), mats.leather);
    belt.position.y = 0.12;
    torsoGroup.add(belt);
    const buckle = addDetail(new THREE.Mesh(getBoxGeo(0.085, 0.075, 0.04), mats.gold));
    buckle.position.set(0, 0.12, 0.24);
    torsoGroup.add(buckle);

    const shoulderStrap = addDetail(new THREE.Mesh(getTorusGeo(0.25, 0.02, 5, 12), mats.leather));
    shoulderStrap.rotation.set(Math.PI / 2 - 0.5, 0.45, 0.1);
    shoulderStrap.position.set(0, 0.34, 0.02);
    shoulderStrap.scale.set(1.04, 0.84, 1);
    torsoGroup.add(shoulderStrap);

    const pouch = addDetail(new THREE.Mesh(getBoxGeo(0.1, 0.12, 0.06), mats.leather));
    pouch.position.set(-0.22, 0.08, 0.06);
    torsoGroup.add(pouch);
    const bedroll = addDetail(new THREE.Mesh(getCylGeo(0.075, 0.075, 0.34, 8), mats.cloakGreen));
    bedroll.rotation.z = Math.PI / 2;
    bedroll.position.set(0, 0.44, -0.21);
    torsoGroup.add(bedroll);

    headGroup = new THREE.Group();
    headGroup.position.set(0, 0.68, 0.01);
    torsoGroup.add(headGroup);

    const head = new THREE.Mesh(getSphereGeo(0.14, 10, 10), mats.skin);
    headGroup.add(head);

    const faceRefs = attachArticulatedFace(headGroup, mats, addDetail, {
      skinMat: mats.skin,
      hairMat: mats.fur,
      scale: 0.86,
      zOffset: 0.004,
      withUpperLip: true,
    });
    jawGroup = faceRefs.jawGroup;
    eyePupilLeft = faceRefs.eyePupilLeft;
    eyePupilRight = faceRefs.eyePupilRight;
    eyelidLeft = faceRefs.eyelidLeft;
    eyelidRight = faceRefs.eyelidRight;
    browLeft = faceRefs.browLeft;
    browRight = faceRefs.browRight;
    upperLip = faceRefs.upperLip;

    const beard = new THREE.Mesh(getConeGeo(0.07, 0.15, 6), mats.fur);
    beard.rotation.x = Math.PI - 0.1;
    beard.position.set(0, -0.072, 0.034);
    jawGroup.add(beard);

    const capBrim = new THREE.Mesh(getCylGeo(0.158, 0.175, 0.14, 10), mats.fur);
    capBrim.position.y = 0.1;
    headGroup.add(capBrim);
    const capCrown = new THREE.Mesh(getSphereGeo(0.145, 8, 6), mats.cloakGreen);
    capCrown.scale.set(1, 0.7, 1);
    capCrown.position.y = 0.16;
    headGroup.add(capCrown);

    veteranMesh = new THREE.Mesh(getCylGeo(0.045, 0.045, 0.025, 8), mats.heroGoldTrim);
    veteranMesh.rotation.x = Math.PI / 2;
    veteranMesh.position.set(0.12, 0.34, 0.22);
    veteranMesh.visible = false;
    torsoGroup.add(veteranMesh);

    rightArm.position.set(0.26, 0.44, 0);
    torsoGroup.add(rightArm);
    const armUpperR = new THREE.Mesh(getCylGeo(0.056, 0.048, 0.18, 8), mats.linen);
    armUpperR.position.set(0, -0.08, 0.02);
    rightArm.add(armUpperR);
    rightForearm = new THREE.Group();
    rightForearm.position.set(0, -0.15, 0.03);
    rightArm.add(rightForearm);
    rightFingers = attachArticulatedHand(
      rightForearm,
      mats,
      addDetail,
      mats.skin,
      mats.skin,
      [0, -0.06, 0.1],
      1,
      0.8,
    );
    const pick = new THREE.Mesh(getCylGeo(0.024, 0.028, 0.76, 7), mats.oak);
    pick.position.set(0, 0.03, 0.13);
    pick.rotation.x = Math.PI * 0.35;
    pick.castShadow = true;
    rightForearm.add(pick);
    const pickSocket = addDetail(new THREE.Mesh(getCylGeo(0.042, 0.042, 0.09, 7), mats.darkIron));
    pickSocket.position.set(0, 0.28, 0.3);
    pickSocket.rotation.x = Math.PI * 0.35;
    rightForearm.add(pickSocket);
    const pickHead = new THREE.Mesh(getP3PickaxeBladeGeo(), mats.iron);
    pickHead.position.set(0, 0.31, 0.32);
    pickHead.rotation.y = Math.PI / 2;
    pickHead.rotation.z = -Math.PI * 0.35;
    pickHead.castShadow = true;
    rightForearm.add(pickHead);

    leftArm.position.set(-0.26, 0.44, 0);
    torsoGroup.add(leftArm);
    const armUpperL = new THREE.Mesh(getCylGeo(0.056, 0.048, 0.18, 8), mats.linen);
    armUpperL.position.set(0, -0.08, 0.02);
    leftArm.add(armUpperL);
    leftForearm = new THREE.Group();
    leftForearm.position.set(0, -0.15, 0.03);
    leftArm.add(leftForearm);
    leftFingers = attachArticulatedHand(
      leftForearm,
      mats,
      addDetail,
      mats.skin,
      mats.skin,
      [0, -0.06, 0.1],
      -1,
      0.8,
    );

    carryMesh = new THREE.Mesh(getDodecaGeo(0.22, 0), mats.gold);
    carryMesh.position.set(0, 0.42, -0.26);
    carryMesh.visible = false;
    torsoGroup.add(carryMesh);
  } else if (kind === 'upyr') {
    radius = 0.52;
    barY = 2.02;

    leftLeg = new THREE.Group();
    leftLeg.position.set(-0.14, 0.64, -0.02);
    rightLeg = new THREE.Group();
    rightLeg.position.set(0.14, 0.64, -0.02);
    for (const [leg, sideSign] of [
      [leftLeg, -1],
      [rightLeg, 1],
    ] as const) {
      const thigh = new THREE.Mesh(getCylGeo(0.082, 0.062, 0.3, 8), mats.navFlesh);
      thigh.position.set(0, -0.14, 0.04);
      thigh.rotation.x = -0.3;
      leg.add(thigh);
      const shinPivot = new THREE.Group();
      shinPivot.position.set(0, -0.28, 0.02);
      leg.add(shinPivot);
      if (sideSign < 0) leftShin = shinPivot;
      else rightShin = shinPivot;
      const shin = new THREE.Mesh(getCylGeo(0.058, 0.042, 0.34, 8), mats.navFlesh);
      shin.position.set(0, -0.16, -0.04);
      shin.rotation.x = 0.18;
      shinPivot.add(shin);

      const footPivot = new THREE.Group();
      footPivot.position.set(0, -0.31, -0.02);
      shinPivot.add(footPivot);
      if (sideSign < 0) leftFoot = footPivot;
      else rightFoot = footPivot;

      const clawFoot = new THREE.Mesh(getBoxGeo(0.11, 0.05, 0.22), mats.crimsonClaw);
      clawFoot.position.set(0, -0.025, 0.06);
      footPivot.add(clawFoot);
      for (const tx of [-0.036, 0, 0.036]) {
        const toeClaw = addDetail(new THREE.Mesh(getConeGeo(0.015, 0.075, 4), mats.bone));
        toeClaw.rotation.x = Math.PI * 0.45;
        toeClaw.position.set(tx, -0.035, 0.18);
        footPivot.add(toeClaw);
      }
      bodyGroup.add(leg);
    }

    torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.64, 0);
    bodyGroup.add(torsoGroup);

    const loincloth = new THREE.Mesh(getCylGeo(0.19, 0.27, 0.34, 8), mats.navCloth);
    loincloth.position.set(0, -0.04, 0.02);
    torsoGroup.add(loincloth);

    const torso = new THREE.Mesh(getCylGeo(0.26, 0.16, 0.64, 10), mats.navFlesh);
    torso.position.set(0, 0.24, 0.08);
    torso.rotation.x = 0.45;
    torso.castShadow = true;
    torsoGroup.add(torso);

    for (const sx of [-1, 1]) {
      const shoulderSpur = addDetail(new THREE.Mesh(getConeGeo(0.042, 0.18, 5), mats.bone));
      shoulderSpur.position.set(sx * 0.24, 0.48, 0.1);
      shoulderSpur.rotation.z = sx * -0.58;
      shoulderSpur.rotation.x = -0.3;
      torsoGroup.add(shoulderSpur);
    }

    for (let r = 0; r < 3; r++) {
      const rib = addDetail(new THREE.Mesh(getTorusGeo(0.18 + r * 0.02, 0.018, 5, 10, Math.PI * 1.1), mats.bone));
      rib.rotation.set(Math.PI / 2 + 0.45, 0, Math.PI * 0.95);
      rib.position.set(0, 0.18 + r * 0.1, 0.14 + r * 0.04);
      torsoGroup.add(rib);
    }

    for (let i = 0; i < 3; i++) {
      const spine = new THREE.Mesh(getConeGeo(0.048, 0.24, 5), mats.bone);
      spine.position.set(0, 0.16 + i * 0.16, -0.08 + i * 0.05);
      spine.rotation.x = -0.7;
      torsoGroup.add(spine);
    }

    headGroup = new THREE.Group();
    headGroup.position.set(0, 0.54, 0.28);
    torsoGroup.add(headGroup);

    const cowl = new THREE.Mesh(getConeGeo(0.2, 0.38, 8), mats.navCloth);
    cowl.position.set(0, 0.1, -0.06);
    cowl.rotation.x = 0.35;
    headGroup.add(cowl);

    const skull = new THREE.Mesh(getDodecaGeo(0.15, 0), mats.bone);
    skull.scale.set(0.92, 1.05, 1.1);
    headGroup.add(skull);

    jawGroup = new THREE.Group();
    jawGroup.position.set(0, -0.075, 0.02);
    headGroup.add(jawGroup);
    const jaw = new THREE.Mesh(getBoxGeo(0.12, 0.06, 0.14), mats.bone);
    jaw.position.set(0, -0.025, 0.04);
    jaw.rotation.x = 0.24;
    jawGroup.add(jaw);

    for (const sx of [-0.055, 0.055]) {
      const eye = new THREE.Mesh(_sharedEyeGeo, mats.navGlow);
      eye.position.set(sx, 0.02, 0.14);
      eye.userData.baseX = eye.position.x;
      eye.userData.baseY = eye.position.y;
      eye.userData.baseZ = eye.position.z;
      headGroup.add(eye);
      if (sx < 0) eyePupilLeft = eye;
      else eyePupilRight = eye;

      const fang = addDetail(new THREE.Mesh(getConeGeo(0.014, 0.055, 4), mats.bone));
      fang.rotation.x = Math.PI;
      fang.position.set(sx * 0.7, -0.06, 0.12);
      headGroup.add(fang);

      const lid = addDetail(new THREE.Mesh(getBoxGeo(0.036, 0.014, 0.03), mats.navFlesh));
      lid.position.set(sx, 0.036, 0.146);
      lid.userData.openY = 0.036;
      lid.userData.closedY = 0.018;
      headGroup.add(lid);
      if (sx < 0) eyelidLeft = lid;
      else eyelidRight = lid;

      const brow = addDetail(new THREE.Mesh(getBoxGeo(0.05, 0.016, 0.028), mats.navFlesh));
      brow.position.set(sx, 0.05, 0.15);
      brow.rotation.z = sx > 0 ? 0.26 : -0.26;
      brow.userData.baseY = brow.position.y;
      brow.userData.baseRotZ = brow.rotation.z;
      headGroup.add(brow);
      if (sx < 0) browLeft = brow;
      else browRight = brow;
    }

    upperLip = addDetail(new THREE.Mesh(getBoxGeo(0.095, 0.016, 0.028), mats.navFlesh));
    upperLip.position.set(0, -0.056, 0.132);
    upperLip.userData.baseY = upperLip.position.y;
    headGroup.add(upperLip);

    rightArm.position.set(0.26, 0.38, 0.16);
    leftArm.position.set(-0.26, 0.38, 0.16);
    for (const [arm, sideSign] of [
      [rightArm, 1],
      [leftArm, -1],
    ] as const) {
      torsoGroup.add(arm);
      const upperArm = new THREE.Mesh(getCylGeo(0.06, 0.046, 0.32, 8), mats.navFlesh);
      upperArm.position.set(0, -0.11, 0.08);
      upperArm.rotation.x = -0.45;
      upperArm.castShadow = true;
      arm.add(upperArm);

      const forePivot = new THREE.Group();
      forePivot.position.set(0, -0.22, 0.14);
      arm.add(forePivot);
      if (sideSign > 0) rightForearm = forePivot;
      else leftForearm = forePivot;

      const clawArm = new THREE.Mesh(getCylGeo(0.048, 0.038, 0.36, 8), mats.navFlesh);
      clawArm.position.set(0, -0.1, 0.12);
      clawArm.rotation.x = -0.82;
      clawArm.castShadow = true;
      forePivot.add(clawArm);
      const handFingers = attachArticulatedHand(
        forePivot,
        mats,
        addDetail,
        mats.navFlesh,
        mats.crimsonClaw,
        [0, -0.17, 0.22],
        sideSign,
        0.92,
      );
      if (sideSign > 0) rightFingers = handFingers;
      else leftFingers = handFingers;
      for (let c = -1; c <= 1; c++) {
        const talon = new THREE.Mesh(getConeGeo(0.028, 0.26, 5), mats.crimsonClaw);
        talon.position.set(c * 0.038, -0.23, 0.3);
        talon.rotation.x = Math.PI * 0.68;
        forePivot.add(talon);
      }
    }
  } else if (kind === 'likho') {
    radius = 0.54;
    barY = 2.45;

    torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.18, 0);
    bodyGroup.add(torsoGroup);

    const shroud = new THREE.Mesh(_sharedLikhoShroudGeo, mats.navCloth);
    shroud.castShadow = true;
    torsoGroup.add(shroud);

    const ironChain = addDetail(new THREE.Mesh(getTorusGeo(0.28, 0.024, 6, 14), mats.darkIron));
    ironChain.rotation.set(Math.PI / 2 + 0.18, 0, 0);
    ironChain.position.y = 0.85;
    torsoGroup.add(ironChain);

    const boneMantle = new THREE.Mesh(getTorusGeo(0.25, 0.06, 7, 12), mats.bone);
    boneMantle.rotation.x = Math.PI / 2;
    boneMantle.position.y = 1.32;
    torsoGroup.add(boneMantle);

    // Tattered spectral mantle-wings for eerie hovering & flight banking
    for (const sx of [-1, 1]) {
      const wingGrp = new THREE.Group();
      wingGrp.position.set(sx * 0.24, 1.24, -0.08);
      const wingMembrane = new THREE.Mesh(_sharedStrigaWingGeo, mats.navCloth);
      wingMembrane.scale.set(sx * 0.85, 0.9, 0.9);
      wingMembrane.rotation.y = sx * -0.9;
      wingMembrane.castShadow = true;
      wingGrp.add(wingMembrane);
      torsoGroup.add(wingGrp);
      if (sx < 0) leftWing = wingGrp;
      else rightWing = wingGrp;
    }

    headGroup = new THREE.Group();
    headGroup.position.set(0, 1.54, 0.06);
    torsoGroup.add(headGroup);

    const hood = new THREE.Mesh(getConeGeo(0.22, 0.42, 9), mats.navCloth);
    hood.position.set(0, 0.08, -0.04);
    hood.rotation.x = -0.2;
    headGroup.add(hood);

    const skull = new THREE.Mesh(getDodecaGeo(0.16, 0), mats.bone);
    skull.scale.set(0.88, 1.12, 1.05);
    headGroup.add(skull);

    const eyeRing = addDetail(new THREE.Mesh(getTorusGeo(0.062, 0.014, 5, 12), mats.moonSilver));
    eyeRing.position.set(0, 0.01, 0.15);
    headGroup.add(eyeRing);

    const eye = new THREE.Mesh(getSphereGeo(0.056, 8, 8), mats.navGlow);
    eye.position.set(0, 0.01, 0.145);
    eye.userData.baseX = eye.position.x;
    eye.userData.baseY = eye.position.y;
    eye.userData.baseZ = eye.position.z;
    headGroup.add(eye);
    eyePupilLeft = eye;

    const cyclopsLid = addDetail(new THREE.Mesh(getBoxGeo(0.11, 0.026, 0.05), mats.navCloth));
    cyclopsLid.position.set(0, 0.058, 0.175);
    cyclopsLid.userData.openY = 0.058;
    cyclopsLid.userData.closedY = 0.012;
    headGroup.add(cyclopsLid);
    eyelidLeft = cyclopsLid;

    const cyclopsBrow = addDetail(new THREE.Mesh(getBoxGeo(0.13, 0.022, 0.04), mats.bone));
    cyclopsBrow.position.set(0, 0.08, 0.168);
    cyclopsBrow.userData.baseY = cyclopsBrow.position.y;
    cyclopsBrow.userData.baseRotZ = 0;
    headGroup.add(cyclopsBrow);
    browLeft = cyclopsBrow;

    jawGroup = new THREE.Group();
    jawGroup.position.set(0, -0.09, 0.04);
    headGroup.add(jawGroup);
    const likhoJaw = new THREE.Mesh(getBoxGeo(0.12, 0.05, 0.12), mats.bone);
    likhoJaw.position.set(0, -0.02, 0.05);
    jawGroup.add(likhoJaw);

    rightArm.position.set(0.3, 1.18, 0);
    torsoGroup.add(rightArm);
    const sleeveR = new THREE.Mesh(getCylGeo(0.06, 0.08, 0.24, 8), mats.navCloth);
    sleeveR.position.set(0, -0.1, 0.05);
    rightArm.add(sleeveR);
    rightForearm = new THREE.Group();
    rightForearm.position.set(0, -0.2, 0.08);
    rightArm.add(rightForearm);
    rightFingers = attachArticulatedHand(
      rightForearm,
      mats,
      addDetail,
      mats.bone,
      mats.bone,
      [0, 0.04, 0.1],
      1,
      0.86,
    );
    rightWeaponPivot = new THREE.Group();
    rightWeaponPivot.position.set(0, 0.04, 0.12);
    rightForearm.add(rightWeaponPivot);
    const staff = new THREE.Mesh(getCylGeo(0.026, 0.036, 1.42, 8), mats.bark);
    staff.position.set(0, 0.08, 0.02);
    staff.castShadow = true;
    rightWeaponPivot.add(staff);
    const cage = new THREE.Mesh(getTorusGeo(0.16, 0.022, 5, 10), mats.darkIron);
    cage.position.set(0, 0.78, 0.06);
    rightWeaponPivot.add(cage);
    const cageCross = addDetail(new THREE.Mesh(getTorusGeo(0.16, 0.018, 5, 10), mats.darkIron));
    cageCross.rotation.y = Math.PI / 2;
    cageCross.position.set(0, 0.78, 0.06);
    rightWeaponPivot.add(cageCross);
    weaponGlowMesh = new THREE.Mesh(getOctaGeo(0.135, 0), mats.navGlow);
    weaponGlowMesh.position.set(0, 0.78, 0.06);
    rightWeaponPivot.add(weaponGlowMesh);

    leftArm.position.set(-0.28, 1.16, 0);
    torsoGroup.add(leftArm);
    const armUpperL = new THREE.Mesh(getCylGeo(0.05, 0.04, 0.22, 6), mats.navCloth);
    armUpperL.position.set(0, -0.09, 0.05);
    leftArm.add(armUpperL);
    leftForearm = new THREE.Group();
    leftForearm.position.set(0, -0.18, 0.08);
    leftArm.add(leftForearm);
    leftFingers = attachArticulatedHand(
      leftForearm,
      mats,
      addDetail,
      mats.bone,
      mats.bone,
      [0, -0.06, 0.1],
      -1,
      0.86,
    );
  } else if (kind === 'morovik') {
    radius = 0.72;
    barY = 2.68;

    leftLeg = new THREE.Group();
    leftLeg.position.set(-0.2, 0.78, 0);
    rightLeg = new THREE.Group();
    rightLeg.position.set(0.2, 0.78, 0);
    for (const [leg, sideSign] of [
      [leftLeg, -1],
      [rightLeg, 1],
    ] as const) {
      const cuisse = new THREE.Mesh(getCylGeo(0.145, 0.125, 0.34, 9), mats.navArmor);
      cuisse.position.set(0, -0.16, 0);
      leg.add(cuisse);
      const shinPivot = new THREE.Group();
      shinPivot.position.set(0, -0.32, 0);
      leg.add(shinPivot);
      if (sideSign < 0) leftShin = shinPivot;
      else rightShin = shinPivot;
      const kneeSpike = addDetail(new THREE.Mesh(getConeGeo(0.055, 0.14, 5), mats.darkIron));
      kneeSpike.rotation.x = Math.PI / 2;
      kneeSpike.position.set(0, 0, 0.12);
      shinPivot.add(kneeSpike);
      const greave = new THREE.Mesh(getCylGeo(0.125, 0.1, 0.42, 9), mats.navArmor);
      greave.position.set(0, -0.2, 0);
      greave.castShadow = true;
      shinPivot.add(greave);
      const sabaton = new THREE.Mesh(getBoxGeo(0.17, 0.08, 0.28), mats.darkIron);
      sabaton.position.set(0, -0.42, 0.04);
      sabaton.castShadow = true;
      shinPivot.add(sabaton);
      bodyGroup.add(leg);
    }

    torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.78, 0);
    bodyGroup.add(torsoGroup);

    const tassetSkirt = new THREE.Mesh(getCylGeo(0.3, 0.38, 0.36, 10), mats.navCloth);
    tassetSkirt.position.y = -0.02;
    torsoGroup.add(tassetSkirt);

    const chest = new THREE.Mesh(getCylGeo(0.38, 0.29, 0.78, 12), mats.navArmor);
    chest.scale.set(1.08, 1, 0.86);
    chest.position.y = 0.42;
    chest.castShadow = true;
    torsoGroup.add(chest);

    const core = new THREE.Mesh(getOctaGeo(0.16, 0), mats.navGlow);
    core.position.set(0, 0.46, 0.31);
    torsoGroup.add(core);
    const gorget = addDetail(new THREE.Mesh(getTorusGeo(0.28, 0.042, 6, 12), mats.darkIron));
    gorget.rotation.x = Math.PI / 2;
    gorget.position.y = 0.78;
    torsoGroup.add(gorget);
    const beltChain = addDetail(new THREE.Mesh(getTorusGeo(0.31, 0.03, 5, 12), mats.darkIron));
    beltChain.rotation.x = Math.PI / 2;
    beltChain.position.y = 0.14;
    torsoGroup.add(beltChain);

    for (const sx of [-1, 1]) {
      const pauldron = new THREE.Mesh(getConeGeo(0.24, 0.36, 7), mats.navArmor);
      pauldron.position.set(sx * 0.44, 0.78, 0);
      pauldron.rotation.z = -sx * 0.68;
      pauldron.castShadow = true;
      torsoGroup.add(pauldron);
      const spike = addDetail(new THREE.Mesh(getConeGeo(0.04, 0.22, 5), mats.darkIron));
      spike.position.set(sx * 0.54, 0.94, 0);
      spike.rotation.z = -sx * 0.5;
      torsoGroup.add(spike);
    }

    cloakMesh = new THREE.Mesh(_sharedHeroCloakGeo, mats.navCloth);
    cloakMesh.position.set(0, 0.68, -0.28);
    cloakMesh.rotation.x = 0.14;
    cloakMesh.castShadow = true;
    torsoGroup.add(cloakMesh);

    headGroup = new THREE.Group();
    headGroup.position.set(0, 0.9, 0.02);
    torsoGroup.add(headGroup);

    const helm = makeSlavicHelm(mats.darkIron, mats.navGlow, 1.12, true);
    headGroup.add(helm);

    for (const sx of [-1, 1]) {
      const horn = new THREE.Mesh(getConeGeo(0.045, 0.28, 6), mats.bone);
      horn.position.set(sx * 0.22, 0.22, 0.02);
      horn.rotation.z = -sx * 0.72;
      headGroup.add(horn);
      const visorEye = addDetail(new THREE.Mesh(_sharedEyeGeo, mats.navGlow));
      visorEye.position.set(sx * 0.075, -0.02, 0.21);
      headGroup.add(visorEye);
      const visorBrow = addDetail(new THREE.Mesh(getBoxGeo(0.068, 0.018, 0.032), mats.darkIron));
      visorBrow.position.set(sx * 0.075, 0.012, 0.22);
      visorBrow.rotation.z = sx > 0 ? 0.22 : -0.22;
      visorBrow.userData.baseY = visorBrow.position.y;
      visorBrow.userData.baseRotZ = visorBrow.rotation.z;
      headGroup.add(visorBrow);
      if (sx < 0) browLeft = visorBrow;
      else browRight = visorBrow;
    }

    rightArm.position.set(0.45, 0.68, 0);
    torsoGroup.add(rightArm);
    const armUpperR = new THREE.Mesh(getCylGeo(0.095, 0.084, 0.24, 8), mats.navArmor);
    armUpperR.position.set(0, -0.11, 0.02);
    rightArm.add(armUpperR);
    rightForearm = new THREE.Group();
    rightForearm.position.set(0, -0.24, 0.04);
    rightArm.add(rightForearm);
    const armLowerR = new THREE.Mesh(getCylGeo(0.084, 0.072, 0.24, 8), mats.navArmor);
    armLowerR.position.set(0, -0.06, 0.08);
    armLowerR.rotation.x = -0.6;
    rightForearm.add(armLowerR);
    rightFingers = attachArticulatedHand(
      rightForearm,
      mats,
      addDetail,
      mats.darkIron,
      mats.navArmor,
      [0, -0.08, 0.18],
      1,
      1.05,
    );
    rightWeaponPivot = new THREE.Group();
    rightWeaponPivot.position.set(0, -0.08, 0.18);
    rightForearm.add(rightWeaponPivot);
    const maulHaft = new THREE.Mesh(getCylGeo(0.042, 0.045, 1.36, 8), mats.darkIron);
    maulHaft.position.set(0, 0.14, 0.08);
    maulHaft.rotation.x = Math.PI * 0.36;
    maulHaft.castShadow = true;
    rightWeaponPivot.add(maulHaft);
    const maulHead = new THREE.Mesh(getCylGeo(0.21, 0.21, 0.46, 8), mats.navArmor);
    maulHead.position.set(0, 0.58, 0.44);
    maulHead.rotation.x = Math.PI * 0.86;
    maulHead.castShadow = true;
    rightWeaponPivot.add(maulHead);
    weaponGlowMesh = new THREE.Mesh(getOctaGeo(0.11, 0), mats.navGlow);
    weaponGlowMesh.position.set(0, 0.7, 0.56);
    rightWeaponPivot.add(weaponGlowMesh);

    leftArm.position.set(-0.46, 0.64, 0);
    torsoGroup.add(leftArm);
    const armUpperL = new THREE.Mesh(getCylGeo(0.095, 0.084, 0.24, 8), mats.navArmor);
    armUpperL.position.set(-0.02, -0.11, 0.02);
    leftArm.add(armUpperL);
    leftForearm = new THREE.Group();
    leftForearm.position.set(-0.02, -0.22, 0.04);
    leftArm.add(leftForearm);
    leftFingers = attachArticulatedHand(
      leftForearm,
      mats,
      addDetail,
      mats.darkIron,
      mats.navArmor,
      [-0.03, -0.04, 0.14],
      -1,
      1.0,
    );
    leftShieldPivot = new THREE.Group();
    leftShieldPivot.position.set(-0.06, 0, 0.2);
    leftShieldPivot.rotation.y = 0.24;
    leftForearm.add(leftShieldPivot);
    const shield = new THREE.Mesh(getBoxGeo(0.12, 0.98, 0.62), mats.navArmor);
    shield.castShadow = true;
    leftShieldPivot.add(shield);
    const shieldSkull = addDetail(new THREE.Mesh(getDodecaGeo(0.12, 0), mats.bone));
    shieldSkull.position.set(-0.06, 0.04, 0.02);
    leftShieldPivot.add(shieldSkull);
  } else if (kind === 'leshy') {
    radius = 1.18;
    barY = 4.05;

    leftLeg = new THREE.Group();
    leftLeg.position.set(-0.38, 1.15, 0);
    rightLeg = new THREE.Group();
    rightLeg.position.set(0.38, 1.15, 0);
    for (const [leg, sideSign] of [
      [leftLeg, -1],
      [rightLeg, 1],
    ] as const) {
      const thighTrunk = new THREE.Mesh(getCylGeo(0.24, 0.26, 0.48, 8), mats.bark);
      thighTrunk.position.set(0, -0.24, 0);
      thighTrunk.castShadow = true;
      leg.add(thighTrunk);

      const shinPivot = new THREE.Group();
      shinPivot.position.set(0, -0.45, 0);
      leg.add(shinPivot);
      if (sideSign < 0) leftShin = shinPivot;
      else rightShin = shinPivot;

      const shinTrunk = new THREE.Mesh(getCylGeo(0.22, 0.26, 0.44, 8), mats.bark);
      shinTrunk.position.set(0, -0.22, 0);
      shinTrunk.castShadow = true;
      shinPivot.add(shinTrunk);
      const rootFoot = new THREE.Mesh(getCylGeo(0.24, 0.42, 0.42, 8), mats.bark);
      rootFoot.position.set(0, -0.49, 0.04);
      rootFoot.castShadow = true;
      shinPivot.add(rootFoot);
      bodyGroup.add(leg);
    }

    torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 1.15, 0);
    bodyGroup.add(torsoGroup);

    const trunk = new THREE.Mesh(_sharedLeshyTrunkGeo, mats.bark);
    trunk.position.y = -0.18;
    trunk.castShadow = true;
    torsoGroup.add(trunk);

    for (const sx of [-1, 1]) {
      const mossCap = new THREE.Mesh(getSphereGeo(0.34, 9, 8), mats.chitin);
      mossCap.scale.set(1.15, 0.68, 0.95);
      mossCap.position.set(sx * 0.56, 1.24, 0);
      mossCap.castShadow = true;
      torsoGroup.add(mossCap);
    }

    const heartRune = new THREE.Mesh(getOctaGeo(0.34, 0), mats.navGlow);
    heartRune.position.set(0, 0.72, 0.54);
    torsoGroup.add(heartRune);

    for (let r = -1; r <= 1; r++) {
      const ribBranch = addDetail(new THREE.Mesh(getBoxGeo(0.11, 0.56, 0.09), mats.bark));
      ribBranch.position.set(r * 0.19, 0.72, 0.58);
      ribBranch.rotation.z = r * -0.18;
      torsoGroup.add(ribBranch);
    }
    for (const [fx, fy, fz] of [
      [-0.58, 0.42, 0.36],
      [0.62, 0.86, 0.24],
      [-0.45, 0.98, -0.34],
    ] as const) {
      const shelf = addDetail(new THREE.Mesh(getCylGeo(0.22, 0.14, 0.07, 7), mats.bone));
      shelf.position.set(fx, fy, fz);
      torsoGroup.add(shelf);
    }

    headGroup = new THREE.Group();
    headGroup.position.set(0, 1.56, 0.18);
    torsoGroup.add(headGroup);

    const skullHead = new THREE.Mesh(getDodecaGeo(0.38, 0), mats.bone);
    skullHead.scale.set(0.95, 1.05, 1.18);
    skullHead.castShadow = true;
    headGroup.add(skullHead);

    jawGroup = new THREE.Group();
    jawGroup.position.set(0, -0.2, 0.1);
    headGroup.add(jawGroup);
    const skullJaw = new THREE.Mesh(getBoxGeo(0.3, 0.12, 0.28), mats.bone);
    skullJaw.position.set(0, -0.05, 0.12);
    jawGroup.add(skullJaw);

    for (const sx of [-0.14, 0.14]) {
      const eye = new THREE.Mesh(getSphereGeo(0.06, 8, 8), mats.navGlow);
      eye.position.set(sx, 0.06, 0.34);
      eye.userData.baseX = eye.position.x;
      eye.userData.baseY = eye.position.y;
      eye.userData.baseZ = eye.position.z;
      headGroup.add(eye);
      if (sx < 0) eyePupilLeft = eye;
      else eyePupilRight = eye;

      const brow = addDetail(new THREE.Mesh(getBoxGeo(0.14, 0.036, 0.05), mats.bark));
      brow.position.set(sx, 0.135, 0.345);
      brow.rotation.z = sx > 0 ? 0.22 : -0.22;
      brow.userData.baseY = brow.position.y;
      brow.userData.baseRotZ = brow.rotation.z;
      headGroup.add(brow);
      if (sx < 0) browLeft = brow;
      else browRight = brow;

      const lid = addDetail(new THREE.Mesh(getBoxGeo(0.11, 0.022, 0.045), mats.bone));
      lid.position.set(sx, 0.105, 0.348);
      lid.userData.openY = 0.105;
      lid.userData.closedY = 0.058;
      headGroup.add(lid);
      if (sx < 0) eyelidLeft = lid;
      else eyelidRight = lid;
    }

    for (const sx of [-1, 1]) {
      const mainAntler = new THREE.Mesh(getCylGeo(0.055, 0.098, 1.22, 8), mats.bone);
      mainAntler.position.set(sx * 0.42, 0.52, -0.08);
      mainAntler.rotation.z = -sx * 0.44;
      mainAntler.castShadow = true;
      headGroup.add(mainAntler);

      const tine = new THREE.Mesh(getCylGeo(0.032, 0.056, 0.6, 6), mats.bone);
      tine.position.set(sx * 0.68, 0.72, 0.08);
      tine.rotation.z = -sx * 0.85;
      headGroup.add(tine);

      const vine = addDetail(new THREE.Mesh(getTorusGeo(0.11, 0.025, 5, 10), mats.navGlow));
      vine.position.set(sx * 0.44, 0.56, -0.04);
      headGroup.add(vine);
    }

    rightArm.position.set(0.8, 1.08, 0);
    torsoGroup.add(rightArm);
    const armRootR = new THREE.Mesh(getCylGeo(0.19, 0.14, 0.62, 8), mats.bark);
    armRootR.position.set(0.04, -0.26, 0.06);
    armRootR.castShadow = true;
    rightArm.add(armRootR);
    rightForearm = new THREE.Group();
    rightForearm.position.set(0.04, -0.52, 0.08);
    rightArm.add(rightForearm);
    rightFingers = attachArticulatedHand(
      rightForearm,
      mats,
      addDetail,
      mats.bark,
      mats.bark,
      [0.04, -0.02, 0.2],
      1,
      1.6,
    );
    rightWeaponPivot = new THREE.Group();
    rightWeaponPivot.position.set(0.04, -0.02, 0.2);
    rightForearm.add(rightWeaponPivot);
    const club = new THREE.Mesh(getCylGeo(0.29, 0.12, 2.25, 9), mats.bark);
    club.position.set(0.02, 0.12, 0.2);
    club.rotation.x = Math.PI * 0.35;
    club.castShadow = true;
    rightWeaponPivot.add(club);
    weaponGlowMesh = new THREE.Mesh(getTorusGeo(0.23, 0.048, 6, 12), mats.navGlow);
    weaponGlowMesh.position.set(0.04, 0.74, 0.68);
    weaponGlowMesh.rotation.x = Math.PI * 0.35;
    rightWeaponPivot.add(weaponGlowMesh);

    leftArm.position.set(-0.8, 1.02, 0);
    torsoGroup.add(leftArm);
    const upperClawL = new THREE.Mesh(getCylGeo(0.18, 0.14, 0.68, 8), mats.bark);
    upperClawL.position.set(-0.04, -0.28, 0.12);
    upperClawL.rotation.x = -0.35;
    upperClawL.castShadow = true;
    leftArm.add(upperClawL);
    leftForearm = new THREE.Group();
    leftForearm.position.set(-0.08, -0.54, 0.22);
    leftArm.add(leftForearm);
    const lowerClawL = new THREE.Mesh(getCylGeo(0.14, 0.11, 0.68, 8), mats.bark);
    lowerClawL.position.set(0, -0.22, 0.12);
    lowerClawL.rotation.x = -0.55;
    lowerClawL.castShadow = true;
    leftForearm.add(lowerClawL);
    leftFingers = attachArticulatedHand(
      leftForearm,
      mats,
      addDetail,
      mats.bark,
      mats.crimsonClaw,
      [0, -0.38, 0.24],
      -1,
      1.75,
    );
  } else if (kind === 'vodyanoy') {
    radius = 0.64;
    barY = 2.42;

    leftLeg = new THREE.Group();
    leftLeg.position.set(-0.2, 0.64, 0);
    rightLeg = new THREE.Group();
    rightLeg.position.set(0.2, 0.64, 0);
    for (const [leg, sideSign] of [
      [leftLeg, -1],
      [rightLeg, 1],
    ] as const) {
      const thigh = new THREE.Mesh(getCylGeo(0.13, 0.11, 0.34, 8), mats.navFlesh);
      thigh.position.set(0, -0.18, 0);
      leg.add(thigh);
      const shinPivot = new THREE.Group();
      shinPivot.position.set(0, -0.32, 0);
      leg.add(shinPivot);
      if (sideSign < 0) leftShin = shinPivot;
      else rightShin = shinPivot;
      const shin = new THREE.Mesh(getCylGeo(0.1, 0.13, 0.3, 8), mats.chitin);
      shin.position.set(0, -0.14, 0);
      shinPivot.add(shin);

      const footPivot = new THREE.Group();
      footPivot.position.set(0, -0.27, 0);
      shinPivot.add(footPivot);
      if (sideSign < 0) leftFoot = footPivot;
      else rightFoot = footPivot;

      const webFoot = new THREE.Mesh(getBoxGeo(0.22, 0.05, 0.28), mats.cloakGreen);
      webFoot.position.set(0, -0.025, 0.06);
      footPivot.add(webFoot);
      bodyGroup.add(leg);
    }

    torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.64, 0);
    bodyGroup.add(torsoGroup);

    const belly = new THREE.Mesh(_sharedVodyanoyTorsoGeo, mats.chitin);
    belly.position.y = -0.06;
    belly.castShadow = true;
    torsoGroup.add(belly);

    const kelpMantle = new THREE.Mesh(getTorusGeo(0.32, 0.095, 7, 14), mats.cloakGreen);
    kelpMantle.rotation.x = Math.PI / 2;
    kelpMantle.position.y = 0.62;
    torsoGroup.add(kelpMantle);

    for (let f = 0; f < 3; f++) {
      const dorsal = addDetail(new THREE.Mesh(getConeGeo(0.055, 0.24, 4), mats.cloakGreen));
      dorsal.position.set(0, 0.2 + f * 0.18, -0.34);
      dorsal.rotation.x = -0.7;
      torsoGroup.add(dorsal);
    }

    headGroup = new THREE.Group();
    headGroup.position.set(0, 0.82, 0.12);
    torsoGroup.add(headGroup);

    const head = new THREE.Mesh(getDodecaGeo(0.25, 0), mats.navFlesh);
    head.scale.set(1.18, 0.88, 1.2);
    headGroup.add(head);

    jawGroup = new THREE.Group();
    jawGroup.position.set(0, -0.1, 0.08);
    headGroup.add(jawGroup);
    const frogJaw = new THREE.Mesh(getBoxGeo(0.28, 0.08, 0.22), mats.navFlesh);
    frogJaw.position.set(0, -0.02, 0.08);
    jawGroup.add(frogJaw);

    const upperLipMesh = addDetail(new THREE.Mesh(getBoxGeo(0.24, 0.026, 0.05), mats.cloakGreen));
    upperLipMesh.position.set(0, -0.075, 0.24);
    upperLipMesh.userData.baseY = upperLipMesh.position.y;
    headGroup.add(upperLipMesh);
    upperLip = upperLipMesh;

    for (const sx of [-0.1, 0.1]) {
      const barbel = addDetail(new THREE.Mesh(getConeGeo(0.018, 0.18, 4), mats.cloakGreen));
      barbel.position.set(sx * 1.1, -0.14, 0.22);
      barbel.rotation.x = Math.PI - 0.22;
      barbel.rotation.z = sx * 1.4;
      headGroup.add(barbel);
    }

    for (const sx of [-0.1, 0.1]) {
      const eye = new THREE.Mesh(_sharedEyeGeo, mats.runeCyan);
      eye.position.set(sx, 0.06, 0.24);
      eye.userData.baseX = eye.position.x;
      eye.userData.baseY = eye.position.y;
      eye.userData.baseZ = eye.position.z;
      headGroup.add(eye);
      if (sx < 0) eyePupilLeft = eye;
      else eyePupilRight = eye;

      const lid = addDetail(new THREE.Mesh(getBoxGeo(0.044, 0.016, 0.032), mats.navFlesh));
      lid.position.set(sx, 0.078, 0.246);
      lid.userData.openY = 0.078;
      lid.userData.closedY = 0.058;
      headGroup.add(lid);
      if (sx < 0) eyelidLeft = lid;
      else eyelidRight = lid;

      const brow = addDetail(new THREE.Mesh(getBoxGeo(0.065, 0.018, 0.032), mats.cloakGreen));
      brow.position.set(sx, 0.095, 0.24);
      brow.rotation.z = sx > 0 ? 0.18 : -0.18;
      brow.userData.baseY = brow.position.y;
      brow.userData.baseRotZ = brow.rotation.z;
      headGroup.add(brow);
      if (sx < 0) browLeft = brow;
      else browRight = brow;

      const gillFin = new THREE.Mesh(getConeGeo(0.065, 0.3, 4), mats.cloakGreen);
      gillFin.position.set(sx * 2.1, 0.12, -0.04);
      gillFin.rotation.z = -sx * 4.5;
      headGroup.add(gillFin);
    }

    rightArm.position.set(0.42, 0.56, 0);
    torsoGroup.add(rightArm);
    const armUpperR = new THREE.Mesh(getCylGeo(0.085, 0.072, 0.24, 8), mats.navFlesh);
    armUpperR.position.set(0, -0.11, 0.03);
    rightArm.add(armUpperR);
    rightForearm = new THREE.Group();
    rightForearm.position.set(0, -0.22, 0.06);
    rightArm.add(rightForearm);
    const armLowerR = new THREE.Mesh(getCylGeo(0.072, 0.058, 0.22, 8), mats.navFlesh);
    armLowerR.position.set(0, -0.06, 0.08);
    armLowerR.rotation.x = -0.65;
    rightForearm.add(armLowerR);
    rightFingers = attachArticulatedHand(
      rightForearm,
      mats,
      addDetail,
      mats.navFlesh,
      mats.cloakGreen,
      [0, -0.06, 0.15],
      1,
      1.05,
    );
    rightWeaponPivot = new THREE.Group();
    rightWeaponPivot.position.set(0, -0.06, 0.15);
    rightForearm.add(rightWeaponPivot);
    const harpoon = new THREE.Mesh(getCylGeo(0.032, 0.04, 1.46, 8), mats.oak);
    harpoon.position.set(0, 0.3, 0.01);
    harpoon.rotation.x = Math.PI * 0.28;
    harpoon.castShadow = true;
    rightWeaponPivot.add(harpoon);
    weaponGlowMesh = new THREE.Mesh(getConeGeo(0.09, 0.3, 5), mats.runeCyan);
    weaponGlowMesh.position.set(0, 0.92, 0.35);
    weaponGlowMesh.rotation.x = Math.PI * 0.28;
    rightWeaponPivot.add(weaponGlowMesh);
    for (const px of [-0.12, 0.12]) {
      const sideProng = addDetail(new THREE.Mesh(getConeGeo(0.036, 0.22, 4), mats.runeCyan));
      sideProng.position.set(px, 0.86, 0.32);
      sideProng.rotation.x = Math.PI * 0.28;
      sideProng.rotation.z = -px * 1.2;
      rightWeaponPivot.add(sideProng);
    }

    leftArm.position.set(-0.42, 0.52, 0);
    torsoGroup.add(leftArm);
    const armUpperL = new THREE.Mesh(getCylGeo(0.085, 0.072, 0.22, 8), mats.navFlesh);
    armUpperL.position.set(-0.02, -0.1, 0.03);
    leftArm.add(armUpperL);
    leftForearm = new THREE.Group();
    leftForearm.position.set(-0.02, -0.2, 0.05);
    leftArm.add(leftForearm);
    leftFingers = attachArticulatedHand(
      leftForearm,
      mats,
      addDetail,
      mats.navFlesh,
      mats.cloakGreen,
      [-0.02, -0.03, 0.1],
      -1,
      1.0,
    );
    leftShieldPivot = new THREE.Group();
    leftShieldPivot.position.set(-0.06, 0.04, 0.12);
    leftForearm.add(leftShieldPivot);
    const shell = new THREE.Mesh(getCylGeo(0.32, 0.3, 0.1, 12), mats.stone);
    shell.rotation.x = Math.PI / 2;
    shell.castShadow = true;
    leftShieldPivot.add(shell);
    const shellRim = addDetail(new THREE.Mesh(getTorusGeo(0.32, 0.035, 6, 12), mats.cloakGreen));
    shellRim.position.z = 0.02;
    leftShieldPivot.add(shellRim);
  } else if (kind === 'striga') {
    radius = 0.52;
    barY = 2.12;

    leftLeg = new THREE.Group();
    leftLeg.position.set(-0.14, 0.66, -0.02);
    rightLeg = new THREE.Group();
    rightLeg.position.set(0.14, 0.66, -0.02);
    for (const [leg, sideSign] of [
      [leftLeg, -1],
      [rightLeg, 1],
    ] as const) {
      const thigh = new THREE.Mesh(getCylGeo(0.075, 0.052, 0.32, 8), mats.crimson);
      thigh.position.set(0, -0.15, 0.04);
      thigh.rotation.x = -0.28;
      leg.add(thigh);
      const shinPivot = new THREE.Group();
      shinPivot.position.set(0, -0.3, 0.02);
      leg.add(shinPivot);
      if (sideSign < 0) leftShin = shinPivot;
      else rightShin = shinPivot;
      const shin = new THREE.Mesh(getCylGeo(0.05, 0.038, 0.34, 8), mats.crimson);
      shin.position.set(0, -0.16, -0.04);
      shin.rotation.x = 0.18;
      shinPivot.add(shin);

      const footPivot = new THREE.Group();
      footPivot.position.set(0, -0.32, -0.02);
      shinPivot.add(footPivot);
      if (sideSign < 0) leftFoot = footPivot;
      else rightFoot = footPivot;

      const foot = new THREE.Mesh(getBoxGeo(0.1, 0.04, 0.22), mats.crimsonClaw);
      foot.position.set(0, -0.02, 0.06);
      footPivot.add(foot);
      bodyGroup.add(leg);
    }

    torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.66, 0);
    bodyGroup.add(torsoGroup);

    const torso = new THREE.Mesh(getCylGeo(0.22, 0.14, 0.68, 9), mats.crimson);
    torso.position.set(0, 0.24, 0.1);
    torso.rotation.x = 0.52;
    torso.castShadow = true;
    torsoGroup.add(torso);

    for (let i = 0; i < 4; i++) {
      const spine = new THREE.Mesh(getConeGeo(0.045, 0.26, 4), mats.bone);
      spine.position.set(0, 0.06 + i * 0.14, -0.08 + i * 0.06);
      spine.rotation.x = -0.8;
      torsoGroup.add(spine);
    }

    for (const sx of [-1, 1]) {
      const wingPivot = new THREE.Group();
      wingPivot.position.set(sx * 0.14, 0.46, -0.04);
      const wing = new THREE.Mesh(_sharedStrigaWingGeo, mats.navCloth);
      wing.rotation.y = sx * -0.85;
      wing.scale.x = sx;
      wing.castShadow = true;
      wingPivot.add(wing);
      const primaryFeathers = addDetail(new THREE.Mesh(getP3BirdWingFeatherGeo(), mats.crimson));
      primaryFeathers.scale.set(sx * 0.92, 0.9, 0.9);
      primaryFeathers.position.set(sx * 0.14, 0.02, -0.04);
      primaryFeathers.rotation.y = sx * -0.45;
      wingPivot.add(primaryFeathers);
      torsoGroup.add(wingPivot);
      if (sx < 0) leftWing = wingPivot;
      else rightWing = wingPivot;
    }

    headGroup = new THREE.Group();
    headGroup.position.set(0, 0.58, 0.34);
    torsoGroup.add(headGroup);

    const skull = new THREE.Mesh(getDodecaGeo(0.155, 0), mats.skin);
    skull.scale.set(0.92, 1.05, 1.15);
    headGroup.add(skull);

    jawGroup = new THREE.Group();
    jawGroup.position.set(0, -0.07, 0.04);
    headGroup.add(jawGroup);
    const strigaJaw = new THREE.Mesh(getBoxGeo(0.11, 0.045, 0.14), mats.skin);
    strigaJaw.position.set(0, -0.02, 0.06);
    jawGroup.add(strigaJaw);

    for (const sx of [-1, 1]) {
      const batEar = new THREE.Mesh(getConeGeo(0.048, 0.2, 4), mats.crimson);
      batEar.position.set(sx * 0.12, 0.14, -0.04);
      batEar.rotation.z = -sx * 0.45;
      headGroup.add(batEar);
      const eye = new THREE.Mesh(_sharedEyeGeo, mats.emberCore);
      eye.position.set(sx * 0.055, 0.03, 0.14);
      eye.userData.baseX = eye.position.x;
      eye.userData.baseY = eye.position.y;
      eye.userData.baseZ = eye.position.z;
      headGroup.add(eye);
      if (sx < 0) eyePupilLeft = eye;
      else eyePupilRight = eye;

      const lid = addDetail(new THREE.Mesh(getBoxGeo(0.036, 0.014, 0.03), mats.crimson));
      lid.position.set(sx * 0.055, 0.046, 0.148);
      lid.userData.openY = 0.046;
      lid.userData.closedY = 0.028;
      headGroup.add(lid);
      if (sx < 0) eyelidLeft = lid;
      else eyelidRight = lid;

      const brow = addDetail(new THREE.Mesh(getBoxGeo(0.052, 0.014, 0.024), mats.crimson));
      brow.position.set(sx * 0.055, 0.06, 0.148);
      brow.rotation.z = sx > 0 ? 0.25 : -0.25;
      brow.userData.baseY = brow.position.y;
      brow.userData.baseRotZ = brow.rotation.z;
      headGroup.add(brow);
      if (sx < 0) browLeft = brow;
      else browRight = brow;

      const fang = addDetail(new THREE.Mesh(getConeGeo(0.014, 0.058, 4), mats.bone));
      fang.rotation.x = Math.PI;
      fang.position.set(sx * 0.04, -0.07, 0.14);
      headGroup.add(fang);
    }

    rightArm.position.set(0.25, 0.38, 0.18);
    leftArm.position.set(-0.25, 0.38, 0.18);
    for (const [arm, sideSign] of [
      [rightArm, 1],
      [leftArm, -1],
    ] as const) {
      torsoGroup.add(arm);
      const upperArm = new THREE.Mesh(getCylGeo(0.052, 0.042, 0.3, 7), mats.crimson);
      upperArm.position.set(0, -0.1, 0.08);
      upperArm.rotation.x = -0.45;
      upperArm.castShadow = true;
      arm.add(upperArm);

      const forePivot = new THREE.Group();
      forePivot.position.set(0, -0.2, 0.14);
      arm.add(forePivot);
      if (sideSign > 0) rightForearm = forePivot;
      else leftForearm = forePivot;

      const fore = new THREE.Mesh(getCylGeo(0.044, 0.034, 0.36, 7), mats.crimson);
      fore.position.set(0, -0.11, 0.12);
      fore.rotation.x = -0.82;
      fore.castShadow = true;
      forePivot.add(fore);
      const handFingers = attachArticulatedHand(
        forePivot,
        mats,
        addDetail,
        mats.crimson,
        mats.crimsonClaw,
        [0, -0.18, 0.23],
        sideSign,
        0.92,
      );
      if (sideSign > 0) rightFingers = handFingers;
      else leftFingers = handFingers;
      const talon = new THREE.Mesh(getConeGeo(0.068, 0.36, 5), mats.crimsonClaw);
      talon.position.set(0, -0.25, 0.34);
      talon.rotation.x = Math.PI * 0.68;
      forePivot.add(talon);
    }
  } else if (kind === 'volkodlak') {
    radius = 0.74;
    barY = 2.82;

    leftLeg = new THREE.Group();
    leftLeg.position.set(-0.22, 0.78, 0);
    rightLeg = new THREE.Group();
    rightLeg.position.set(0.22, 0.78, 0);
    for (const [leg, sideSign] of [
      [leftLeg, -1],
      [rightLeg, 1],
    ] as const) {
      const thigh = new THREE.Mesh(getCylGeo(0.145, 0.11, 0.4, 9), mats.heroWolfFur);
      thigh.position.set(0, -0.18, 0.04);
      thigh.rotation.x = -0.24;
      thigh.castShadow = true;
      leg.add(thigh);
      const shinPivot = new THREE.Group();
      shinPivot.position.set(0, -0.34, 0.02);
      leg.add(shinPivot);
      if (sideSign < 0) leftShin = shinPivot;
      else rightShin = shinPivot;
      const shin = new THREE.Mesh(getCylGeo(0.1, 0.078, 0.38, 9), mats.heroWolfFur);
      shin.position.set(0, -0.18, -0.04);
      shin.rotation.x = 0.14;
      shinPivot.add(shin);
      const paw = new THREE.Mesh(getBoxGeo(0.16, 0.07, 0.26), mats.crimsonClaw);
      paw.position.set(0, -0.405, 0.06);
      shinPivot.add(paw);
      bodyGroup.add(leg);
    }

    torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.78, 0);
    bodyGroup.add(torsoGroup);

    const chest = new THREE.Mesh(getCylGeo(0.43, 0.27, 0.94, 10), mats.heroWolfFur);
    chest.position.set(0, 0.32, 0.08);
    chest.rotation.x = 0.24;
    chest.castShadow = true;
    torsoGroup.add(chest);

    const mane = new THREE.Mesh(getTorusGeo(0.35, 0.125, 8, 14), mats.bark);
    mane.rotation.x = Math.PI / 2;
    mane.position.set(0, 0.76, 0.14);
    torsoGroup.add(mane);
    for (let i = 0; i < 3; i++) {
      const hackle = addDetail(new THREE.Mesh(getConeGeo(0.055, 0.24, 4), mats.bone));
      hackle.position.set(0, 0.65 - i * 0.2, -0.22 - i * 0.04);
      hackle.rotation.x = -0.75;
      torsoGroup.add(hackle);
    }

    tailGroup = new THREE.Group();
    tailGroup.position.set(0, -0.02, -0.26);
    torsoGroup.add(tailGroup);
    const tail = new THREE.Mesh(getConeGeo(0.11, 0.72, 7), mats.heroWolfFur);
    tail.position.set(0, 0, -0.2);
    tail.rotation.x = -Math.PI * 0.65;
    tailGroup.add(tail);

    headGroup = new THREE.Group();
    headGroup.position.set(0, 0.92, 0.24);
    torsoGroup.add(headGroup);

    const skull = new THREE.Mesh(getDodecaGeo(0.22, 0), mats.heroWolfFur);
    headGroup.add(skull);
    const muzzle = new THREE.Mesh(getConeGeo(0.13, 0.36, 7), mats.heroWolfFur);
    muzzle.rotation.x = Math.PI / 2;
    muzzle.position.set(0, -0.02, 0.26);
    headGroup.add(muzzle);

    jawGroup = new THREE.Group();
    jawGroup.position.set(0, -0.08, 0.08);
    headGroup.add(jawGroup);
    const jaw = new THREE.Mesh(getBoxGeo(0.14, 0.06, 0.26), mats.heroWolfFur);
    jaw.position.set(0, -0.02, 0.11);
    jawGroup.add(jaw);

    for (const sx of [-0.11, 0.11]) {
      const ear = new THREE.Mesh(getConeGeo(0.06, 0.24, 5), mats.heroWolfFur);
      ear.position.set(sx, 0.24, -0.02);
      headGroup.add(ear);
      const eye = new THREE.Mesh(_sharedEyeGeo, mats.emberCore);
      eye.position.set(sx * 0.72, 0.06, 0.19);
      eye.userData.baseX = eye.position.x;
      eye.userData.baseY = eye.position.y;
      eye.userData.baseZ = eye.position.z;
      headGroup.add(eye);
      if (sx < 0) eyePupilLeft = eye;
      else eyePupilRight = eye;

      const lid = addDetail(new THREE.Mesh(getBoxGeo(0.044, 0.016, 0.032), mats.heroWolfFur));
      lid.position.set(sx * 0.72, 0.078, 0.198);
      lid.userData.openY = 0.078;
      lid.userData.closedY = 0.056;
      headGroup.add(lid);
      if (sx < 0) eyelidLeft = lid;
      else eyelidRight = lid;

      const brow = addDetail(new THREE.Mesh(getBoxGeo(0.06, 0.018, 0.03), mats.bark));
      brow.position.set(sx * 0.72, 0.095, 0.195);
      brow.rotation.z = sx > 0 ? 0.24 : -0.24;
      brow.userData.baseY = brow.position.y;
      brow.userData.baseRotZ = brow.rotation.z;
      headGroup.add(brow);
      if (sx < 0) browLeft = brow;
      else browRight = brow;

      const fang = addDetail(new THREE.Mesh(getConeGeo(0.02, 0.08, 4), mats.bone));
      fang.rotation.x = Math.PI;
      fang.position.set(sx * 0.45, -0.06, 0.3);
      headGroup.add(fang);
    }

    rightArm.position.set(0.46, 0.58, 0.12);
    leftArm.position.set(-0.46, 0.58, 0.12);
    for (const [arm, sideSign] of [
      [rightArm, 1],
      [leftArm, -1],
    ] as const) {
      torsoGroup.add(arm);
      const upperLimb = new THREE.Mesh(getCylGeo(0.115, 0.092, 0.42, 8), mats.heroWolfFur);
      upperLimb.position.set(0, -0.17, 0.08);
      upperLimb.rotation.x = -0.35;
      upperLimb.castShadow = true;
      arm.add(upperLimb);

      const forePivot = new THREE.Group();
      forePivot.position.set(0, -0.34, 0.14);
      arm.add(forePivot);
      if (sideSign > 0) rightForearm = forePivot;
      else leftForearm = forePivot;

      const lowerLimb = new THREE.Mesh(getCylGeo(0.09, 0.075, 0.46, 8), mats.heroWolfFur);
      lowerLimb.position.set(0, -0.18, 0.1);
      lowerLimb.rotation.x = -0.58;
      lowerLimb.castShadow = true;
      forePivot.add(lowerLimb);
      const pawFingers = attachArticulatedHand(
        forePivot,
        mats,
        addDetail,
        mats.heroWolfFur,
        mats.crimsonClaw,
        [0, -0.34, 0.19],
        sideSign,
        1.18,
      );
      if (sideSign > 0) rightFingers = pawFingers;
      else leftFingers = pawFingers;
      for (let c = -1; c <= 1; c++) {
        const claw = new THREE.Mesh(getConeGeo(0.036, 0.3, 5), mats.crimsonClaw);
        claw.position.set(c * 0.045, -0.42, 0.22);
        claw.rotation.x = Math.PI * 0.75;
        forePivot.add(claw);
      }
    }
  } else if (kind === 'dobrynya') {
    radius = UNIT_STATS[kind].radius;
    barY = 2.55;

    leftLeg = new THREE.Group();
    leftLeg.position.set(-0.15, 0.68, 0);
    rightLeg = new THREE.Group();
    rightLeg.position.set(0.15, 0.68, 0);
    for (const [leg, sideSign] of [[leftLeg, -1], [rightLeg, 1]] as const) {
      const thigh = new THREE.Mesh(getCylGeo(0.105, 0.085, 0.33, 10), mats.brigandine);
      thigh.position.set(0, -0.15, 0);
      thigh.castShadow = true;
      leg.add(thigh);

      const tasset = new THREE.Mesh(getBoxGeo(0.18, 0.2, 0.045), mats.heroLamellar);
      tasset.position.set(sideSign * 0.03, -0.11, 0.095);
      tasset.rotation.x = -0.12;
      leg.add(tasset);

      const shinPivot = new THREE.Group();
      shinPivot.position.set(0, -0.32, 0);
      leg.add(shinPivot);
      if (sideSign < 0) leftShin = shinPivot;
      else rightShin = shinPivot;

      const kneeCop = new THREE.Mesh(getSphereGeo(0.095, 10, 8), mats.heroGoldTrim);
      kneeCop.position.set(0, 0, 0.045);
      shinPivot.add(kneeCop);

      const boot = new THREE.Mesh(getCylGeo(0.085, 0.068, 0.34, 10), mats.leather);
      boot.position.set(0, -0.17, 0);
      boot.castShadow = true;
      shinPivot.add(boot);

      const greave = new THREE.Mesh(getCylGeo(0.088, 0.072, 0.3, 10, false), mats.heroLamellar);
      greave.position.set(0, -0.16, 0.02);
      shinPivot.add(greave);

      const footPivot = new THREE.Group();
      footPivot.position.set(0, -0.32, 0.01);
      shinPivot.add(footPivot);
      if (sideSign < 0) leftFoot = footPivot;
      else rightFoot = footPivot;

      const sole = new THREE.Mesh(getBoxGeo(0.14, 0.055, 0.26), mats.leather);
      sole.position.set(0, -0.045, 0.035);
      sole.castShadow = true;
      footPivot.add(sole);

      const sabatonToe = new THREE.Mesh(getSphereGeo(0.072, 8, 6), mats.darkIron);
      sabatonToe.scale.set(0.92, 0.65, 1.3);
      sabatonToe.position.set(0, -0.015, 0.11);
      footPivot.add(sabatonToe);

      bodyGroup.add(leg);
    }

    torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.68, 0);
    bodyGroup.add(torsoGroup);

    const mailSkirt = new THREE.Mesh(getCylGeo(0.24, 0.32, 0.38, 14), mats.heroChainmail);
    mailSkirt.position.y = 0.02;
    mailSkirt.castShadow = true;
    torsoGroup.add(mailSkirt);

    const cuirass = new THREE.Mesh(_sharedHeroLamellarGeo, mats.brigandine);
    cuirass.scale.set(0.86, 0.86, 0.86);
    cuirass.position.y = 0.18;
    cuirass.castShadow = true;
    torsoGroup.add(cuirass);

    const belt = new THREE.Mesh(getCylGeo(0.255, 0.265, 0.11, 14), mats.leather);
    belt.position.y = 0.19;
    torsoGroup.add(belt);

    const beltBuckle = new THREE.Mesh(getCylGeo(0.072, 0.072, 0.035, 10), mats.heroGoldTrim);
    beltBuckle.rotation.x = Math.PI / 2;
    beltBuckle.position.set(0, 0.19, 0.25);
    torsoGroup.add(beltBuckle);

    // Twin hip scabbards for Dobrynya's dual sabers
    for (const sx of [-1, 1]) {
      const scabbard = addDetail(new THREE.Mesh(getBoxGeo(0.046, 0.56, 0.032), mats.leather));
      scabbard.position.set(sx * 0.26, 0.06, -0.04);
      scabbard.rotation.set(0.38, 0, sx * -0.18);
      torsoGroup.add(scabbard);

      const pauldron = new THREE.Mesh(getSphereGeo(0.165, 10, 8), mats.heroLamellar);
      pauldron.scale.set(1.05, 0.68, 1.18);
      pauldron.position.set(sx * 0.34, 0.66, 0);
      pauldron.rotation.z = sx * -0.22;
      pauldron.castShadow = true;
      torsoGroup.add(pauldron);

      const rim = addDetail(new THREE.Mesh(getTorusGeo(0.155, 0.016, 6, 12, Math.PI), mats.heroGoldTrim));
      rim.rotation.y = Math.PI / 2;
      rim.position.set(sx * 0.34, 0.64, 0);
      torsoGroup.add(rim);
    }

    const furCollar = new THREE.Mesh(getTorusGeo(0.26, 0.078, 8, 14), mats.heroWolfFur);
    furCollar.rotation.x = Math.PI / 2;
    furCollar.scale.set(1.12, 0.88, 0.9);
    furCollar.position.y = 0.68;
    furCollar.castShadow = true;
    torsoGroup.add(furCollar);

    const cloakGeo = createCloakVerletGeo(6, 7);
    cloakMesh = new THREE.Mesh(cloakGeo, mats.heroVelvetCloak);
    cloakMesh.scale.set(0.74, 0.62, 0.74);
    cloakMesh.position.set(0, 0.68, -0.21);
    cloakMesh.castShadow = true;
    torsoGroup.add(cloakMesh);
    cloakCloth = createCloakVerletState(cloakGeo, 6, 7);

    headGroup = new THREE.Group();
    headGroup.position.set(0, 0.88, 0.01);
    torsoGroup.add(headGroup);

    const head = new THREE.Mesh(getSphereGeo(0.15, 12, 10), mats.skin);
    headGroup.add(head);
    const faceRefs = attachArticulatedFace(headGroup, mats, addDetail, {
      skinMat: mats.skin,
      hairMat: mats.heroWolfFur,
      irisMat: mats.runeCyan,
      scale: 0.92,
      zOffset: 0.008,
      withUpperLip: false,
    });
    jawGroup = faceRefs.jawGroup;
    eyePupilLeft = faceRefs.eyePupilLeft;
    eyePupilRight = faceRefs.eyePupilRight;
    eyelidLeft = faceRefs.eyelidLeft;
    eyelidRight = faceRefs.eyelidRight;
    browLeft = faceRefs.browLeft;
    browRight = faceRefs.browRight;
    upperLip = faceRefs.upperLip;

    const beard = new THREE.Mesh(getConeGeo(0.088, 0.24, 8), mats.heroWolfFur);
    beard.rotation.x = Math.PI - 0.1;
    beard.position.set(0, -0.1, 0.045);
    jawGroup.add(beard);

    const helm = makeSlavicHelm(mats.heroLamellar, mats.heroGoldTrim, 0.82, true);
    helm.position.set(0, 0.03, -0.01);
    headGroup.add(helm);

    rightArm.position.set(0.35, 0.58, 0);
    leftArm.position.set(-0.35, 0.58, 0);
    torsoGroup.add(rightArm);
    torsoGroup.add(leftArm);
    rightForearm = new THREE.Group();
    rightForearm.position.set(0, -0.22, 0.03);
    rightArm.add(rightForearm);
    leftForearm = new THREE.Group();
    leftForearm.position.set(0, -0.22, 0.03);
    leftArm.add(leftForearm);

    const upperR = new THREE.Mesh(getCylGeo(0.075, 0.065, 0.24, 9), mats.heroChainmail);
    upperR.position.y = -0.11;
    rightArm.add(upperR);
    const upperL = new THREE.Mesh(getCylGeo(0.075, 0.065, 0.24, 9), mats.heroChainmail);
    upperL.position.y = -0.11;
    leftArm.add(upperL);

    const vambraceR = new THREE.Mesh(getCylGeo(0.068, 0.058, 0.22, 9), mats.heroLamellar);
    vambraceR.position.set(0, -0.04, 0.08);
    vambraceR.rotation.x = -0.68;
    rightForearm.add(vambraceR);
    const vambraceL = new THREE.Mesh(getCylGeo(0.068, 0.058, 0.22, 9), mats.heroLamellar);
    vambraceL.position.set(0, -0.04, 0.08);
    vambraceL.rotation.x = -0.68;
    leftForearm.add(vambraceL);

    rightFingers = attachArticulatedHand(rightForearm, mats, addDetail, mats.heroGoldTrim, mats.heroLamellar, [0, -0.06, 0.16], 1, 0.92);
    leftFingers = attachArticulatedHand(leftForearm, mats, addDetail, mats.heroGoldTrim, mats.heroLamellar, [0, -0.06, 0.16], -1, 0.92);

    rightWeaponPivot = new THREE.Group();
    rightWeaponPivot.position.set(0, -0.05, 0.16);
    rightForearm.add(rightWeaponPivot);

    const saberBladeGeo = getSaberBladeGeo();
    for (const [parentPivot, scaleLen, isPrimary] of [
      [rightWeaponPivot, 1.0, true],
      [leftForearm, 0.92, false],
    ] as const) {
      const saberGrp = new THREE.Group();
      saberGrp.position.set(0, isPrimary ? 0.04 : -0.03, isPrimary ? 0.06 : 0.18);
      saberGrp.rotation.x = Math.PI * 0.34;
      saberGrp.scale.setScalar(scaleLen);
      const hilt = new THREE.Mesh(getCylGeo(0.022, 0.024, 0.2, 8), mats.leather);
      saberGrp.add(hilt);
      const pommel = new THREE.Mesh(getSphereGeo(0.032, 7, 7), mats.heroGoldTrim);
      pommel.position.y = -0.11;
      saberGrp.add(pommel);
      const guard = new THREE.Mesh(getBoxGeo(0.04, 0.028, 0.17), mats.heroGoldTrim);
      guard.position.y = 0.1;
      saberGrp.add(guard);
      const blade = new THREE.Mesh(saberBladeGeo, mats.heroBladeEdge);
      blade.rotation.y = Math.PI / 2;
      blade.position.set(0, 0.54, 0.04);
      blade.castShadow = true;
      saberGrp.add(blade);
      if (isPrimary) {
        weaponGlowMesh = new THREE.Mesh(getBoxGeo(0.026, 0.32, 0.022), mats.runeCyan);
        weaponGlowMesh.position.set(0, 0.36, 0.01);
        saberGrp.add(weaponGlowMesh);
      }
      parentPivot.add(saberGrp);
    }
  } else if (kind === 'vereteynik') {
    radius = UNIT_STATS[kind].radius;
    barY = 2.38;

    leftLeg = new THREE.Group();
    leftLeg.position.set(-0.12, 0.66, 0);
    rightLeg = new THREE.Group();
    rightLeg.position.set(0.12, 0.66, 0);
    for (const [leg, sideSign] of [[leftLeg, -1], [rightLeg, 1]] as const) {
      const thigh = new THREE.Mesh(getCylGeo(0.085, 0.072, 0.32, 8), mats.cloakGreen);
      thigh.position.set(0, -0.15, 0);
      leg.add(thigh);
      const shinPivot = new THREE.Group();
      shinPivot.position.set(0, -0.31, 0);
      leg.add(shinPivot);
      if (sideSign < 0) leftShin = shinPivot;
      else rightShin = shinPivot;
      const boot = new THREE.Mesh(getCylGeo(0.074, 0.06, 0.34, 8), mats.leather);
      boot.position.set(0, -0.16, 0);
      boot.castShadow = true;
      shinPivot.add(boot);
      const footPivot = new THREE.Group();
      footPivot.position.set(0, -0.32, 0.01);
      shinPivot.add(footPivot);
      if (sideSign < 0) leftFoot = footPivot;
      else rightFoot = footPivot;
      const sole = new THREE.Mesh(getBoxGeo(0.115, 0.048, 0.22), mats.leather);
      sole.position.set(0, -0.02, 0.03);
      footPivot.add(sole);
      bodyGroup.add(leg);
    }

    torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.66, 0);
    bodyGroup.add(torsoGroup);

    const robeLower = new THREE.Mesh(getCylGeo(0.24, 0.35, 0.48, 12), mats.cloakGreen);
    robeLower.position.y = -0.08;
    robeLower.castShadow = true;
    torsoGroup.add(robeLower);

    const coat = new THREE.Mesh(getCylGeo(0.23, 0.26, 0.56, 12), mats.vedunyaRobe);
    coat.position.y = 0.36;
    coat.castShadow = true;
    torsoGroup.add(coat);

    const belt = new THREE.Mesh(getCylGeo(0.245, 0.255, 0.09, 12), mats.leather);
    belt.position.y = 0.16;
    torsoGroup.add(belt);

    const bandolier = new THREE.Mesh(getTorusGeo(0.27, 0.024, 6, 14), mats.leather);
    bandolier.rotation.set(Math.PI / 2 - 0.55, 0.42, 0.1);
    bandolier.position.set(0, 0.4, 0.02);
    torsoGroup.add(bandolier);

    const herbSatchel = new THREE.Mesh(getBoxGeo(0.14, 0.16, 0.09), mats.leather);
    herbSatchel.position.set(-0.24, 0.1, 0.08);
    herbSatchel.rotation.y = 0.35;
    torsoGroup.add(herbSatchel);

    const scrollPack = new THREE.Mesh(getCylGeo(0.065, 0.065, 0.42, 8), mats.oak);
    scrollPack.rotation.z = 0.45;
    scrollPack.position.set(0.04, 0.42, -0.24);
    torsoGroup.add(scrollPack);

    for (const vx of [-0.13, 0, 0.13]) {
      const vial = addDetail(new THREE.Mesh(getOctaGeo(0.045, 0), vx === 0 ? mats.runeCyan : mats.amberGem));
      vial.position.set(vx, 0.15, 0.255 - Math.abs(vx) * 0.18);
      torsoGroup.add(vial);
    }

    const mossCollar = new THREE.Mesh(getTorusGeo(0.24, 0.068, 7, 14), mats.heroWolfFur);
    mossCollar.rotation.x = Math.PI / 2;
    mossCollar.position.y = 0.62;
    torsoGroup.add(mossCollar);

    const cloakGeo = createCloakVerletGeo(5, 6);
    cloakMesh = new THREE.Mesh(cloakGeo, mats.cloakGreen);
    cloakMesh.scale.set(0.7, 0.58, 0.7);
    cloakMesh.position.set(0, 0.6, -0.2);
    cloakMesh.castShadow = true;
    torsoGroup.add(cloakMesh);
    cloakCloth = createCloakVerletState(cloakGeo, 5, 6);

    headGroup = new THREE.Group();
    headGroup.position.set(0, 0.78, 0.01);
    torsoGroup.add(headGroup);
    const head = new THREE.Mesh(getSphereGeo(0.145, 10, 10), mats.skin);
    headGroup.add(head);
    const faceRefs = attachArticulatedFace(headGroup, mats, addDetail, {
      skinMat: mats.skin,
      hairMat: mats.linen,
      irisMat: mats.amberGem,
      scale: 0.88,
      zOffset: 0.006,
      withUpperLip: true,
    });
    jawGroup = faceRefs.jawGroup;
    eyePupilLeft = faceRefs.eyePupilLeft;
    eyePupilRight = faceRefs.eyePupilRight;
    eyelidLeft = faceRefs.eyelidLeft;
    eyelidRight = faceRefs.eyelidRight;
    browLeft = faceRefs.browLeft;
    browRight = faceRefs.browRight;
    upperLip = faceRefs.upperLip;

    const beard = new THREE.Mesh(getConeGeo(0.095, 0.3, 8), mats.linen);
    beard.rotation.x = Math.PI - 0.1;
    beard.position.set(0, -0.12, 0.045);
    jawGroup.add(beard);

    const hoodCap = new THREE.Mesh(getSphereGeo(0.165, 10, 8), mats.cloakGreen);
    hoodCap.scale.set(1.06, 0.85, 1.15);
    hoodCap.position.set(0, 0.04, -0.03);
    headGroup.add(hoodCap);

    const hoodTip = new THREE.Mesh(getConeGeo(0.19, 0.28, 9), mats.cloakGreen);
    hoodTip.position.set(0, 0.18, -0.05);
    hoodTip.rotation.x = -0.28;
    headGroup.add(hoodTip);

    const browBand = addDetail(new THREE.Mesh(getTorusGeo(0.155, 0.015, 5, 14), mats.heroGoldTrim));
    browBand.rotation.x = Math.PI / 2 - 0.18;
    browBand.position.set(0, 0.08, 0.01);
    headGroup.add(browBand);

    rightArm.position.set(0.29, 0.52, 0);
    leftArm.position.set(-0.29, 0.52, 0);
    torsoGroup.add(rightArm);
    torsoGroup.add(leftArm);
    rightForearm = new THREE.Group();
    rightForearm.position.set(0, -0.2, 0.04);
    rightArm.add(rightForearm);
    leftForearm = new THREE.Group();
    leftForearm.position.set(0, -0.2, 0.04);
    leftArm.add(leftForearm);

    const sR = new THREE.Mesh(getCylGeo(0.068, 0.056, 0.22, 8), mats.vedunyaRobe);
    sR.position.y = -0.1;
    rightArm.add(sR);
    const sL = new THREE.Mesh(getCylGeo(0.068, 0.056, 0.22, 8), mats.vedunyaRobe);
    sL.position.y = -0.1;
    leftArm.add(sL);

    rightFingers = attachArticulatedHand(rightForearm, mats, addDetail, mats.skin, mats.leather, [0, -0.05, 0.13], 1, 0.86);
    leftFingers = attachArticulatedHand(leftForearm, mats, addDetail, mats.skin, mats.leather, [0, -0.05, 0.13], -1, 0.86);

    rightWeaponPivot = new THREE.Group();
    rightWeaponPivot.position.set(0, -0.04, 0.12);
    rightForearm.add(rightWeaponPivot);

    const staff = new THREE.Mesh(getGnarledStaffGeo(), mats.bark);
    staff.position.set(0, 0.26, 0.06);
    staff.rotation.x = 0.22;
    staff.castShadow = true;
    rightWeaponPivot.add(staff);

    for (const bx of [-0.08, 0.08]) {
      const fork = new THREE.Mesh(getConeGeo(0.025, 0.24, 6), mats.oak);
      fork.position.set(bx, 1.16, 0.29);
      fork.rotation.z = -bx * 4.5;
      rightWeaponPivot.add(fork);
    }
    const staffRing = addDetail(new THREE.Mesh(getTorusGeo(0.11, 0.014, 6, 12), mats.heroGoldTrim));
    staffRing.position.set(0, 1.24, 0.3);
    rightWeaponPivot.add(staffRing);

    weaponGlowMesh = new THREE.Mesh(getOctaGeo(0.115, 0), mats.amberGem);
    weaponGlowMesh.position.set(0, 1.24, 0.3);
    rightWeaponPivot.add(weaponGlowMesh);

    // Off-hand wooden herbalist censer bowl
    const bowl = new THREE.Mesh(getCylGeo(0.085, 0.05, 0.07, 9), mats.oak);
    bowl.position.set(-0.02, -0.02, 0.18);
    leftForearm.add(bowl);
    const herbGlow = addDetail(new THREE.Mesh(getSphereGeo(0.042, 6, 6), mats.runeCyan));
    herbGlow.position.set(-0.02, 0.02, 0.18);
    leftForearm.add(herbGlow);
  } else if (kind === 'malusha') {
    radius = UNIT_STATS[kind].radius;
    barY = 2.38;

    leftLeg = new THREE.Group();
    leftLeg.position.set(-0.14, 0.66, 0);
    rightLeg = new THREE.Group();
    rightLeg.position.set(0.14, 0.66, 0);
    for (const [leg, sideSign] of [[leftLeg, -1], [rightLeg, 1]] as const) {
      const thigh = new THREE.Mesh(getCylGeo(0.095, 0.078, 0.32, 9), mats.brigandine);
      thigh.position.set(0, -0.15, 0);
      leg.add(thigh);
      const shinPivot = new THREE.Group();
      shinPivot.position.set(0, -0.31, 0);
      leg.add(shinPivot);
      if (sideSign < 0) leftShin = shinPivot;
      else rightShin = shinPivot;
      const knee = new THREE.Mesh(getSphereGeo(0.082, 8, 8), mats.iron);
      knee.position.set(0, 0, 0.04);
      shinPivot.add(knee);
      const boot = new THREE.Mesh(getCylGeo(0.08, 0.066, 0.34, 9), mats.leather);
      boot.position.set(0, -0.16, 0);
      boot.castShadow = true;
      shinPivot.add(boot);
      const footPivot = new THREE.Group();
      footPivot.position.set(0, -0.32, 0.01);
      shinPivot.add(footPivot);
      if (sideSign < 0) leftFoot = footPivot;
      else rightFoot = footPivot;
      const sole = new THREE.Mesh(getBoxGeo(0.13, 0.05, 0.24), mats.darkIron);
      sole.position.set(0, -0.02, 0.03);
      footPivot.add(sole);
      bodyGroup.add(leg);
    }

    torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.66, 0);
    bodyGroup.add(torsoGroup);

    const tunic = new THREE.Mesh(getCylGeo(0.245, 0.31, 0.66, 12), mats.crimson);
    tunic.position.y = 0.24;
    tunic.castShadow = true;
    torsoGroup.add(tunic);

    const chestPlate = new THREE.Mesh(getCylGeo(0.25, 0.23, 0.34, 12), mats.heroLamellar);
    chestPlate.scale.set(1.04, 1, 0.84);
    chestPlate.position.y = 0.42;
    chestPlate.castShadow = true;
    torsoGroup.add(chestPlate);

    const apron = new THREE.Mesh(getBoxGeo(0.32, 0.56, 0.055), mats.leather);
    apron.position.set(0, 0.14, 0.24);
    apron.castShadow = true;
    torsoGroup.add(apron);

    const belt = new THREE.Mesh(getCylGeo(0.265, 0.275, 0.1, 12), mats.leather);
    belt.position.y = 0.2;
    torsoGroup.add(belt);

    const beltBuckle = addDetail(new THREE.Mesh(getBoxGeo(0.09, 0.08, 0.03), mats.heroGoldTrim));
    beltBuckle.position.set(0, 0.2, 0.275);
    torsoGroup.add(beltBuckle);

    // Blacksmith forging tongs & whetstone on hip belt
    const tongs = addDetail(new THREE.Mesh(getBoxGeo(0.055, 0.34, 0.03), mats.iron));
    tongs.position.set(0.27, 0.1, 0.04);
    tongs.rotation.z = -0.15;
    torsoGroup.add(tongs);

    for (const sx of [-1, 1]) {
      const pauldron = new THREE.Mesh(getSphereGeo(0.14, 10, 8), mats.iron);
      pauldron.scale.set(1.08, 0.72, 1.12);
      pauldron.position.set(sx * 0.31, 0.58, 0);
      pauldron.rotation.z = sx * -0.22;
      pauldron.castShadow = true;
      torsoGroup.add(pauldron);
    }

    headGroup = new THREE.Group();
    headGroup.position.set(0, 0.76, 0.01);
    torsoGroup.add(headGroup);
    const head = new THREE.Mesh(getSphereGeo(0.145, 11, 10), mats.skin);
    headGroup.add(head);
    const faceRefs = attachArticulatedFace(headGroup, mats, addDetail, {
      skinMat: mats.skin,
      hairMat: mats.oak,
      irisMat: mats.amberGem,
      scale: 0.88,
      zOffset: 0.006,
      withUpperLip: true,
    });
    jawGroup = faceRefs.jawGroup;
    eyePupilLeft = faceRefs.eyePupilLeft;
    eyePupilRight = faceRefs.eyePupilRight;
    eyelidLeft = faceRefs.eyelidLeft;
    eyelidRight = faceRefs.eyelidRight;
    browLeft = faceRefs.browLeft;
    browRight = faceRefs.browRight;
    upperLip = faceRefs.upperLip;

    for (const sx of [-1, 1]) {
      const braid = new THREE.Mesh(getCylGeo(0.032, 0.022, 0.32, 7), mats.oak);
      braid.position.set(sx * 0.13, -0.06, -0.05);
      braid.rotation.z = sx * 0.12;
      headGroup.add(braid);
    }

    const crownBand = new THREE.Mesh(getTorusGeo(0.145, 0.028, 6, 16), mats.heroGoldTrim);
    crownBand.rotation.x = Math.PI / 2 - 0.22;
    crownBand.position.set(0, 0.095, 0);
    headGroup.add(crownBand);

    const browGem = addDetail(new THREE.Mesh(getOctaGeo(0.026, 0), mats.emberCore));
    browGem.position.set(0, 0.12, 0.14);
    headGroup.add(browGem);

    rightArm.position.set(0.3, 0.52, 0);
    leftArm.position.set(-0.3, 0.52, 0);
    torsoGroup.add(rightArm);
    torsoGroup.add(leftArm);
    rightForearm = new THREE.Group();
    rightForearm.position.set(0, -0.2, 0.04);
    rightArm.add(rightForearm);
    leftForearm = new THREE.Group();
    leftForearm.position.set(0, -0.2, 0.04);
    leftArm.add(leftForearm);

    const sR = new THREE.Mesh(getCylGeo(0.07, 0.058, 0.22, 8), mats.crimson);
    sR.position.y = -0.1;
    rightArm.add(sR);
    const sL = new THREE.Mesh(getCylGeo(0.07, 0.058, 0.22, 8), mats.crimson);
    sL.position.y = -0.1;
    leftArm.add(sL);

    const vambraceR = new THREE.Mesh(getCylGeo(0.058, 0.05, 0.2, 8), mats.leather);
    vambraceR.position.set(0, -0.03, 0.07);
    vambraceR.rotation.x = -0.6;
    rightForearm.add(vambraceR);

    rightFingers = attachArticulatedHand(rightForearm, mats, addDetail, mats.skin, mats.leather, [0, -0.05, 0.14], 1, 0.9);
    leftFingers = attachArticulatedHand(leftForearm, mats, addDetail, mats.skin, mats.leather, [0, -0.05, 0.14], -1, 0.9);

    rightWeaponPivot = new THREE.Group();
    rightWeaponPivot.position.set(0, -0.04, 0.14);
    rightForearm.add(rightWeaponPivot);

    const handle = new THREE.Mesh(getCylGeo(0.026, 0.032, 0.96, 8), mats.oak);
    handle.position.set(0, 0.22, 0.12);
    handle.rotation.x = Math.PI * 0.36;
    handle.castShadow = true;
    rightWeaponPivot.add(handle);

    const collar = new THREE.Mesh(getCylGeo(0.044, 0.044, 0.12, 8), mats.heroGoldTrim);
    collar.position.set(0, 0.49, 0.38);
    collar.rotation.x = Math.PI * 0.36;
    rightWeaponPivot.add(collar);

    const hammerHead = new THREE.Mesh(getWarhammerHeadGeo(), mats.iron);
    hammerHead.position.set(0, 0.56, 0.45);
    hammerHead.rotation.x = Math.PI * 0.36;
    hammerHead.castShadow = true;
    rightWeaponPivot.add(hammerHead);

    weaponGlowMesh = new THREE.Mesh(getOctaGeo(0.055, 0), mats.emberCore);
    weaponGlowMesh.position.set(0, 0.56, 0.54);
    rightWeaponPivot.add(weaponGlowMesh);

    leftShieldPivot = new THREE.Group();
    leftShieldPivot.position.set(-0.07, 0.02, 0.18);
    leftShieldPivot.rotation.y = 0.32;
    leftForearm.add(leftShieldPivot);

    const shieldDisc = new THREE.Mesh(getCylGeo(0.32, 0.32, 0.045, 16), mats.shieldFace);
    shieldDisc.rotation.x = Math.PI / 2;
    shieldDisc.castShadow = true;
    leftShieldPivot.add(shieldDisc);

    const shieldRim = new THREE.Mesh(getTorusGeo(0.32, 0.026, 6, 18), mats.iron);
    shieldRim.position.z = 0.01;
    leftShieldPivot.add(shieldRim);

    const shieldUmbo = new THREE.Mesh(getSphereGeo(0.082, 10, 8), mats.heroGoldTrim);
    shieldUmbo.scale.set(1, 1, 0.68);
    shieldUmbo.position.z = 0.036;
    leftShieldPivot.add(shieldUmbo);
  } else if (kind === 'refugee') {
    radius = UNIT_STATS[kind].radius;
    barY = 1.98;

    leftLeg = new THREE.Group();
    leftLeg.position.set(-0.13, 0.66, 0);
    rightLeg = new THREE.Group();
    rightLeg.position.set(0.13, 0.66, 0);
    for (const [leg, sideSign] of [[leftLeg, -1], [rightLeg, 1]] as const) {
      const thigh = new THREE.Mesh(getCylGeo(0.088, 0.072, 0.32, 8), mats.linen);
      thigh.position.set(0, -0.15, 0);
      leg.add(thigh);
      const shinPivot = new THREE.Group();
      shinPivot.position.set(0, -0.31, 0);
      leg.add(shinPivot);
      if (sideSign < 0) leftShin = shinPivot;
      else rightShin = shinPivot;
      const boot = new THREE.Mesh(getCylGeo(0.076, 0.062, 0.34, 8), mats.leather);
      boot.position.set(0, -0.16, 0);
      boot.castShadow = true;
      shinPivot.add(boot);
      const sole = new THREE.Mesh(getBoxGeo(0.12, 0.05, 0.22), mats.leather);
      sole.position.set(0, -0.32, 0.03);
      shinPivot.add(sole);
      bodyGroup.add(leg);
    }

    torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.66, 0);
    bodyGroup.add(torsoGroup);

    const torso = new THREE.Mesh(getCylGeo(0.24, 0.29, 0.66, 10), mats.linen);
    torso.position.y = 0.26;
    torso.castShadow = true;
    torsoGroup.add(torso);

    const belt = new THREE.Mesh(getCylGeo(0.26, 0.27, 0.09, 10), mats.leather);
    belt.position.y = 0.14;
    torsoGroup.add(belt);

    const pack = new THREE.Mesh(getBoxGeo(0.3, 0.34, 0.18), mats.oak);
    pack.position.set(0, 0.3, -0.24);
    pack.castShadow = true;
    torsoGroup.add(pack);
    const bedroll = addDetail(new THREE.Mesh(getCylGeo(0.075, 0.075, 0.32, 8), mats.linen));
    bedroll.rotation.z = Math.PI / 2;
    bedroll.position.set(0, 0.5, -0.24);
    torsoGroup.add(bedroll);

    headGroup = new THREE.Group();
    headGroup.position.set(0, 0.72, 0.01);
    torsoGroup.add(headGroup);
    const head = new THREE.Mesh(getSphereGeo(0.145, 10, 10), mats.skin);
    headGroup.add(head);
    const faceRefs = attachArticulatedFace(headGroup, mats, addDetail, {
      skinMat: mats.skin,
      hairMat: mats.fur,
      irisMat: mats.amberGem,
      scale: 0.88,
      zOffset: 0.006,
      withUpperLip: true,
    });
    jawGroup = faceRefs.jawGroup;
    eyePupilLeft = faceRefs.eyePupilLeft;
    eyePupilRight = faceRefs.eyePupilRight;
    eyelidLeft = faceRefs.eyelidLeft;
    eyelidRight = faceRefs.eyelidRight;
    browLeft = faceRefs.browLeft;
    browRight = faceRefs.browRight;
    upperLip = faceRefs.upperLip;

    const hood = new THREE.Mesh(getSphereGeo(0.155, 8, 6), mats.linen);
    hood.scale.set(1, 0.72, 1);
    hood.position.set(0, 0.11, -0.01);
    headGroup.add(hood);

    rightArm.position.set(0.28, 0.5, 0);
    leftArm.position.set(-0.28, 0.5, 0);
    torsoGroup.add(rightArm);
    torsoGroup.add(leftArm);
    rightForearm = new THREE.Group();
    rightForearm.position.set(0, -0.18, 0.04);
    rightArm.add(rightForearm);
    leftForearm = new THREE.Group();
    leftForearm.position.set(0, -0.18, 0.04);
    leftArm.add(leftForearm);

    const sR = new THREE.Mesh(getCylGeo(0.065, 0.055, 0.2, 8), mats.linen);
    sR.position.y = -0.09;
    rightArm.add(sR);
    const sL = new THREE.Mesh(getCylGeo(0.065, 0.055, 0.2, 8), mats.linen);
    sL.position.y = -0.09;
    leftArm.add(sL);

    rightWeaponPivot = new THREE.Group();
    rightWeaponPivot.position.set(0, -0.04, 0.12);
    rightForearm.add(rightWeaponPivot);
    const stick = new THREE.Mesh(getCylGeo(0.025, 0.03, 1.1, 6), mats.oak);
    stick.position.set(0, 0.1, 0.12);
    stick.rotation.x = 0.18;
    rightWeaponPivot.add(stick);
    const lanternCap = addDetail(new THREE.Mesh(getConeGeo(0.065, 0.08, 6), mats.darkIron));
    lanternCap.position.set(0, 0.62, 0.22);
    rightWeaponPivot.add(lanternCap);
    const lanternCore = addDetail(new THREE.Mesh(getOctaGeo(0.055, 0), mats.emberCore));
    lanternCore.position.set(0, 0.54, 0.22);
    rightWeaponPivot.add(lanternCore);
  } else if (kind === 'caravan_cart') {
    radius = 0.85;
    barY = 2.45;
    for (const wx of [-0.62, 0.62]) {
      for (const wz of [-0.55, 0.55]) {
        const wheelHub = new THREE.Mesh(getCylGeo(0.09, 0.09, 0.14, 8), mats.oak);
        wheelHub.rotation.z = Math.PI / 2;
        wheelHub.position.set(wx, 0.32, wz);
        wheelHub.castShadow = true;
        bodyGroup.add(wheelHub);
        for (let sp = 0; sp < 3; sp++) {
          const spoke = new THREE.Mesh(getBoxGeo(0.05, 0.6, 0.05), mats.oak);
          spoke.position.set(wx, 0.32, wz);
          spoke.rotation.x = (sp / 3) * Math.PI;
          bodyGroup.add(spoke);
        }
        const rim = new THREE.Mesh(getTorusGeo(0.32, 0.038, 6, 14), mats.darkIron);
        rim.rotation.y = Math.PI / 2;
        rim.position.set(wx, 0.32, wz);
        rim.castShadow = true;
        bodyGroup.add(rim);
      }
    }
    const bed = new THREE.Mesh(getBoxGeo(1.05, 0.32, 1.55), mats.timber);
    bed.position.set(0, 0.56, 0);
    bed.castShadow = true;
    bodyGroup.add(bed);
    const canopy = new THREE.Mesh(getCylGeo(0.56, 0.56, 1.45, 10, false), mats.linen);
    canopy.rotation.x = Math.PI / 2;
    canopy.scale.set(1.0, 1.0, 0.88);
    canopy.position.set(0, 1.14, -0.04);
    canopy.castShadow = true;
    bodyGroup.add(canopy);
    for (const hz of [-0.65, 0, 0.62]) {
      const hoop = new THREE.Mesh(getTorusGeo(0.57, 0.028, 5, 12, Math.PI), mats.oak);
      hoop.position.set(0, 1.08, hz);
      bodyGroup.add(hoop);
    }
    const crate = new THREE.Mesh(getBoxGeo(0.45, 0.35, 0.45), mats.gold);
    crate.position.set(0, 0.84, 0.58);
    bodyGroup.add(crate);
    const rearLantern = new THREE.Mesh(getOctaGeo(0.09, 0), mats.emberCore);
    rearLantern.position.set(0.42, 0.95, -0.82);
    bodyGroup.add(rearLantern);
    bodyGroup.add(rightArm);
    bodyGroup.add(leftArm);
  } else if (kind === 'bear_ally' || kind === 'volkolak') {
    isQuadruped = true;
    const isBear = kind === 'bear_ally';
    radius = isBear ? 0.85 : 0.58;
    barY = isBear ? 2.45 : 1.78;
    const furMat = isBear ? mats.fur : mats.obsidian;
    const accentMat = isBear ? mats.heroGoldTrim : mats.navGlow;

    const torso = new THREE.Mesh(getDodecaGeo(isBear ? 0.54 : 0.34, 1), furMat);
    torso.scale.set(isBear ? 1.08 : 0.92, isBear ? 0.95 : 0.85, isBear ? 1.58 : 1.55);
    torso.position.set(0, isBear ? 0.86 : 0.62, 0);
    torso.castShadow = true;
    bodyGroup.add(torso);

    if (isBear) {
      const collar = new THREE.Mesh(getTorusGeo(0.46, 0.07, 6, 14), mats.leather);
      collar.position.set(0, 0.98, 0.48);
      collar.rotation.x = 0.25;
      bodyGroup.add(collar);
      const collarSeal = addDetail(new THREE.Mesh(getCylGeo(0.08, 0.08, 0.04, 8), mats.heroGoldTrim));
      collarSeal.rotation.x = Math.PI / 2;
      collarSeal.position.set(0, 0.72, 0.88);
      bodyGroup.add(collarSeal);
    } else {
      for (let i = 0; i < 3; i++) {
        const ridge = new THREE.Mesh(getConeGeo(0.06, 0.26, 4), mats.bone);
        ridge.position.set(0, 0.92 - i * 0.05, 0.22 - i * 0.24);
        ridge.rotation.x = -0.35;
        bodyGroup.add(ridge);
      }
    }

    headGroup = new THREE.Group();
    headGroup.position.set(0, isBear ? 1.04 : 0.78, isBear ? 0.82 : 0.56);
    bodyGroup.add(headGroup);
    const skull = new THREE.Mesh(getDodecaGeo(isBear ? 0.3 : 0.19, 0), furMat);
    headGroup.add(skull);
    const snout = new THREE.Mesh(getBoxGeo(isBear ? 0.22 : 0.13, isBear ? 0.13 : 0.08, isBear ? 0.28 : 0.22), furMat);
    snout.position.set(0, -0.02, isBear ? 0.24 : 0.18);
    headGroup.add(snout);
    const noseTip = addDetail(new THREE.Mesh(getSphereGeo(isBear ? 0.055 : 0.036, 7, 6), mats.obsidian));
    noseTip.position.set(0, 0.02, isBear ? 0.38 : 0.29);
    headGroup.add(noseTip);

    jawGroup = new THREE.Group();
    jawGroup.position.set(0, -0.08, isBear ? 0.14 : 0.1);
    headGroup.add(jawGroup);
    const lowerJaw = new THREE.Mesh(getBoxGeo(isBear ? 0.18 : 0.11, isBear ? 0.065 : 0.045, isBear ? 0.24 : 0.19), furMat);
    lowerJaw.position.set(0, -0.025, isBear ? 0.11 : 0.09);
    jawGroup.add(lowerJaw);

    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(getConeGeo(isBear ? 0.08 : 0.06, isBear ? 0.14 : 0.2, 5), furMat);
      ear.position.set(sx * (isBear ? 0.2 : 0.12), isBear ? 0.22 : 0.18, -0.02);
      headGroup.add(ear);
      const eye = new THREE.Mesh(_sharedEyeGeo, accentMat);
      eye.position.set(sx * (isBear ? 0.11 : 0.075), 0.05, isBear ? 0.24 : 0.16);
      eye.userData.baseX = eye.position.x;
      eye.userData.baseY = eye.position.y;
      eye.userData.baseZ = eye.position.z;
      headGroup.add(eye);
      if (sx < 0) eyePupilLeft = eye;
      else eyePupilRight = eye;

      const lid = addDetail(new THREE.Mesh(getBoxGeo(isBear ? 0.048 : 0.036, 0.016, 0.032), furMat));
      lid.position.set(sx * (isBear ? 0.11 : 0.075), 0.07, (isBear ? 0.24 : 0.16) + 0.01);
      lid.userData.openY = 0.07;
      lid.userData.closedY = 0.046;
      headGroup.add(lid);
      if (sx < 0) eyelidLeft = lid;
      else eyelidRight = lid;

      const brow = addDetail(new THREE.Mesh(getBoxGeo(isBear ? 0.064 : 0.048, 0.018, 0.026), mats.bark));
      brow.position.set(sx * (isBear ? 0.11 : 0.075), 0.09, (isBear ? 0.24 : 0.16) + 0.008);
      brow.rotation.z = sx > 0 ? 0.22 : -0.22;
      brow.userData.baseY = brow.position.y;
      brow.userData.baseRotZ = brow.rotation.z;
      headGroup.add(brow);
      if (sx < 0) browLeft = brow;
      else browRight = brow;

      const fang = addDetail(new THREE.Mesh(getConeGeo(isBear ? 0.02 : 0.015, isBear ? 0.07 : 0.055, 4), mats.bone));
      fang.rotation.x = Math.PI;
      fang.position.set(sx * (isBear ? 0.065 : 0.04), -0.06, isBear ? 0.34 : 0.26);
      headGroup.add(fang);

      if (!isBear) {
        const horn = new THREE.Mesh(getConeGeo(0.04, 0.28, 5), mats.bone);
        horn.position.set(sx * 0.12, 0.22, -0.08);
        horn.rotation.x = -0.45;
        headGroup.add(horn);
      }
    }

    const legSpreadX = isBear ? 0.34 : 0.2;
    const legSpreadZ = isBear ? 0.52 : 0.36;
    const legY = isBear ? 0.68 : 0.48;
    rightArm.position.set(legSpreadX, legY, legSpreadZ);
    leftArm.position.set(-legSpreadX, legY, legSpreadZ);
    rightLeg = new THREE.Group();
    rightLeg.position.set(legSpreadX, legY, -legSpreadZ);
    leftLeg = new THREE.Group();
    leftLeg.position.set(-legSpreadX, legY, -legSpreadZ);
    const shinHalf = isBear ? 0.34 : 0.24;
    for (const [idx, limb] of ([rightArm, leftArm, rightLeg, leftLeg] as const).entries()) {
      const upper = new THREE.Mesh(getCylGeo(isBear ? 0.14 : 0.08, isBear ? 0.115 : 0.065, shinHalf, 8), furMat);
      upper.position.y = -shinHalf * 0.5;
      upper.castShadow = true;
      limb.add(upper);

      const hockPivot = new THREE.Group();
      hockPivot.position.y = -shinHalf;
      limb.add(hockPivot);
      const lower = new THREE.Mesh(getCylGeo(isBear ? 0.11 : 0.06, isBear ? 0.088 : 0.048, shinHalf, 8), furMat);
      lower.position.y = -shinHalf * 0.5;
      lower.castShadow = true;
      hockPivot.add(lower);
      const paw = new THREE.Mesh(getBoxGeo(isBear ? 0.18 : 0.11, 0.055, isBear ? 0.22 : 0.15), mats.crimsonClaw);
      paw.position.set(0, -shinHalf + 0.02, 0.04);
      hockPivot.add(paw);
      if (idx === 2) rightShin = hockPivot;
      if (idx === 3) leftShin = hockPivot;

      bodyGroup.add(limb);
    }
    tailGroup = new THREE.Group();
    tailGroup.position.set(0, isBear ? 0.85 : 0.64, isBear ? -0.78 : -0.52);
    const tailMesh = new THREE.Mesh(getConeGeo(isBear ? 0.09 : 0.07, isBear ? 0.22 : 0.48, 6), furMat);
    tailMesh.rotation.x = -Math.PI * 0.68;
    tailGroup.add(tailMesh);
    bodyGroup.add(tailGroup);
  } else if (kind === 'goose_interceptor') {
    radius = 0.62;
    barY = 2.15;
    const body = new THREE.Mesh(getDodecaGeo(0.28, 0), mats.obsidian);
    body.scale.set(0.95, 0.85, 1.55);
    body.position.y = 1.1;
    body.castShadow = true;
    bodyGroup.add(body);
    const neck = new THREE.Mesh(getCylGeo(0.06, 0.09, 0.55, 7), mats.obsidian);
    neck.position.set(0, 1.38, 0.34);
    neck.rotation.x = 0.48;
    bodyGroup.add(neck);
    headGroup = new THREE.Group();
    headGroup.position.set(0, 1.62, 0.52);
    bodyGroup.add(headGroup);
    const skull = new THREE.Mesh(getSphereGeo(0.11, 8, 8), mats.obsidian);
    headGroup.add(skull);
    const upperBeak = new THREE.Mesh(getConeGeo(0.05, 0.24, 5), mats.bone);
    upperBeak.rotation.x = Math.PI / 2;
    upperBeak.position.set(0, 0.004, 0.18);
    headGroup.add(upperBeak);
    jawGroup = new THREE.Group();
    jawGroup.position.set(0, -0.02, 0.09);
    headGroup.add(jawGroup);
    const lowerBeak = new THREE.Mesh(getBoxGeo(0.056, 0.022, 0.16), mats.bone);
    lowerBeak.position.set(0, -0.008, 0.075);
    jawGroup.add(lowerBeak);
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(_sharedEyeGeo, mats.emberCore);
      eye.position.set(sx * 0.06, 0.035, 0.085);
      eye.userData.baseX = eye.position.x;
      eye.userData.baseY = eye.position.y;
      eye.userData.baseZ = eye.position.z;
      headGroup.add(eye);
      if (sx < 0) eyePupilLeft = eye;
      else eyePupilRight = eye;

      const lid = addDetail(new THREE.Mesh(getBoxGeo(0.032, 0.012, 0.024), mats.obsidian));
      lid.position.set(sx * 0.06, 0.052, 0.092);
      lid.userData.openY = 0.052;
      lid.userData.closedY = 0.032;
      headGroup.add(lid);
      if (sx < 0) eyelidLeft = lid;
      else eyelidRight = lid;

      const brow = addDetail(new THREE.Mesh(getBoxGeo(0.044, 0.012, 0.02), mats.bone));
      brow.position.set(sx * 0.06, 0.064, 0.09);
      brow.rotation.z = sx > 0 ? 0.28 : -0.28;
      brow.userData.baseY = brow.position.y;
      brow.userData.baseRotZ = brow.rotation.z;
      headGroup.add(brow);
      if (sx < 0) browLeft = brow;
      else browRight = brow;

      const wingPivot = new THREE.Group();
      wingPivot.position.set(sx * 0.18, 1.22, 0.05);
      const wingInner = new THREE.Mesh(getBoxGeo(0.56, 0.045, 0.34), mats.navCloth);
      wingInner.position.set(sx * 0.28, 0, -0.02);
      wingInner.castShadow = true;
      wingPivot.add(wingInner);
      const wingFan = new THREE.Mesh(getP3BirdWingFeatherGeo(), mats.obsidian);
      wingFan.scale.set(sx * 1.15, 1.0, 1.15);
      wingFan.position.set(sx * 0.22, 0.01, 0.08);
      wingFan.castShadow = true;
      wingPivot.add(wingFan);
      bodyGroup.add(wingPivot);
      if (sx < 0) leftWing = wingPivot;
      else rightWing = wingPivot;
    }
    const neckCollar = addDetail(new THREE.Mesh(getTorusGeo(0.082, 0.022, 5, 10), mats.heroGoldTrim));
    neckCollar.rotation.x = Math.PI / 2;
    neckCollar.position.set(0, 1.32, 0.32);
    bodyGroup.add(neckCollar);
    tailGroup = new THREE.Group();
    tailGroup.position.set(0, 1.12, -0.44);
    const tailFan = new THREE.Mesh(getConeGeo(0.22, 0.38, 5), mats.obsidian);
    tailFan.rotation.x = -Math.PI * 0.56;
    tailFan.scale.set(1.2, 1, 0.35);
    tailGroup.add(tailFan);
    bodyGroup.add(tailGroup);
    bodyGroup.add(rightArm);
    bodyGroup.add(leftArm);
  } else if (kind === 'naviy_taran' || kind === 'kostyanaya_katapulta') {
    const isRam = kind === 'naviy_taran';
    radius = UNIT_STATS[kind].radius;
    barY = 2.65;
    for (const wx of [-0.56, 0.56]) {
      for (const wz of [-0.5, 0.5]) {
        const wheel = new THREE.Mesh(getCylGeo(0.32, 0.32, 0.11, 10), mats.obsidian);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(wx, 0.32, wz);
        wheel.castShadow = true;
        bodyGroup.add(wheel);
        const wheelRim = new THREE.Mesh(getTorusGeo(0.32, 0.036, 5, 12), mats.darkIron);
        wheelRim.rotation.y = Math.PI / 2;
        wheelRim.position.set(wx, 0.32, wz);
        bodyGroup.add(wheelRim);
        const spike = new THREE.Mesh(getConeGeo(0.06, 0.22, 5), mats.bone);
        spike.rotation.z = wx > 0 ? -Math.PI / 2 : Math.PI / 2;
        spike.position.set(wx + (wx > 0 ? 0.12 : -0.12), 0.32, wz);
        bodyGroup.add(spike);
      }
    }
    const frame = new THREE.Mesh(getBoxGeo(0.92, 0.26, 1.5), mats.bark);
    frame.position.set(0, 0.56, 0);
    frame.castShadow = true;
    bodyGroup.add(frame);
    if (isRam) {
      const roof = new THREE.Mesh(getConeGeo(0.86, 0.92, 4), mats.obsidian);
      roof.position.set(0, 1.28, 0);
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = true;
      bodyGroup.add(roof);
      const log = new THREE.Mesh(getCylGeo(0.16, 0.18, 1.85, 8), mats.oak);
      log.rotation.x = Math.PI / 2;
      log.position.set(0, 0.78, 0.22);
      bodyGroup.add(log);
      const prow = new THREE.Mesh(getP3RamProwGeo(), mats.darkIron);
      prow.position.set(0, 0.78, 1.18);
      prow.castShadow = true;
      bodyGroup.add(prow);
      weaponGlowMesh = new THREE.Mesh(getConeGeo(0.24, 0.52, 6), mats.navGlow);
      weaponGlowMesh.rotation.x = Math.PI / 2;
      weaponGlowMesh.position.set(0, 0.78, 1.45);
      bodyGroup.add(weaponGlowMesh);
    } else {
      for (const sx of [-0.36, 0.36]) {
        const upright = new THREE.Mesh(getBoxGeo(0.12, 0.96, 0.16), mats.bone);
        upright.position.set(sx, 1.02, 0.22);
        upright.castShadow = true;
        bodyGroup.add(upright);
      }
      const torsionDrum = new THREE.Mesh(getCylGeo(0.12, 0.12, 0.86, 10), mats.darkIron);
      torsionDrum.rotation.z = Math.PI / 2;
      torsionDrum.position.set(0, 0.74, 0.22);
      bodyGroup.add(torsionDrum);
      const arm = new THREE.Mesh(getCylGeo(0.06, 0.08, 1.35, 7), mats.bone);
      arm.position.set(0, 1.1, -0.15);
      arm.rotation.x = -0.65;
      bodyGroup.add(arm);
      const spoon = new THREE.Mesh(getCylGeo(0.24, 0.16, 0.14, 10), mats.darkIron);
      spoon.position.set(0, 1.44, -0.56);
      spoon.rotation.x = -0.65;
      bodyGroup.add(spoon);
      weaponGlowMesh = new THREE.Mesh(getOctaGeo(0.22, 0), mats.navGlow);
      weaponGlowMesh.position.set(0, 1.56, -0.58);
      bodyGroup.add(weaponGlowMesh);
    }
    bodyGroup.add(rightArm);
    bodyGroup.add(leftArm);
  } else if (kind === 'corrupt_root') {
    radius = 0.85;
    barY = 2.35;
    const mound = new THREE.Mesh(getConeGeo(0.9, 0.6, 8), mats.obsidian);
    mound.position.y = 0.3;
    bodyGroup.add(mound);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const rootTentacle = new THREE.Mesh(getConeGeo(0.16, 1.55, 6), mats.bark);
      rootTentacle.position.set(Math.cos(a) * 0.42, 0.76, Math.sin(a) * 0.42);
      rootTentacle.rotation.z = -Math.cos(a) * 0.36;
      rootTentacle.rotation.x = Math.sin(a) * 0.36;
      rootTentacle.castShadow = true;
      bodyGroup.add(rootTentacle);
      const spore = addDetail(new THREE.Mesh(getSphereGeo(0.085, 6, 6), mats.navGlow));
      spore.position.set(Math.cos(a) * 0.62, 1.12 + (i % 2) * 0.18, Math.sin(a) * 0.62);
      bodyGroup.add(spore);
    }
    weaponGlowMesh = new THREE.Mesh(getOctaGeo(0.28, 0), mats.navGlow);
    weaponGlowMesh.position.y = 0.95;
    bodyGroup.add(weaponGlowMesh);
    bodyGroup.add(rightArm);
    bodyGroup.add(leftArm);
  } else if (kind === 'boss_marena') {
    const scale = 1.58;
    radius = UNIT_STATS[kind].radius;
    barY = 4.15;

    torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.72 * scale, 0);
    bodyGroup.add(torsoGroup);

    // Fluted Cryo-Sovereign Shroud + Dark Nav Inner Corset + Frost Armor Waist Belt
    const shroud = new THREE.Mesh(getBossMarenaShroudGeo(), mats.moonSilver);
    shroud.scale.set(1.22, 1.38, 1.22);
    shroud.position.y = -0.78;
    shroud.castShadow = true;
    torsoGroup.add(shroud);

    const innerCorset = new THREE.Mesh(getCylGeo(0.28, 0.22, 0.78, 12), mats.navCloth);
    innerCorset.scale.set(1.06, 1, 0.84);
    innerCorset.position.y = 0.42;
    innerCorset.castShadow = true;
    torsoGroup.add(innerCorset);

    const frostBelt = new THREE.Mesh(getCylGeo(0.26, 0.28, 0.14, 12), mats.runeCyan);
    frostBelt.scale.set(1.08, 1, 0.86);
    frostBelt.position.y = 0.08;
    torsoGroup.add(frostBelt);

    for (let ic = 0; ic < 8; ic++) {
      const a = (ic / 8) * Math.PI * 2;
      const icicle = new THREE.Mesh(getConeGeo(0.055, 0.36, 5), mats.runeCyan);
      icicle.rotation.x = Math.PI;
      icicle.position.set(Math.cos(a) * 0.3, -0.14, Math.sin(a) * 0.26);
      torsoGroup.add(icicle);
    }

    // Layered Obsidian & Ice Shoulder Pauldrons
    for (const sx of [-1, 1]) {
      const pauldron = new THREE.Mesh(getSphereGeo(0.22, 10, 8), mats.moonSilver);
      pauldron.scale.set(1.12, 0.65, 1.18);
      pauldron.position.set(sx * 0.42, 0.78, 0);
      pauldron.rotation.z = sx * -0.28;
      pauldron.castShadow = true;
      torsoGroup.add(pauldron);

      const iceSpike = new THREE.Mesh(getConeGeo(0.06, 0.42, 5), mats.runeCyan);
      iceSpike.position.set(sx * 0.5, 0.94, 0);
      iceSpike.rotation.z = sx * -0.58;
      torsoGroup.add(iceSpike);

      // Fanned Floating Cryo-Wing Ribbons (hooked into leftWing/rightWing for flap kinematics)
      const wingPivot = new THREE.Group();
      wingPivot.position.set(sx * 0.26, 0.64, -0.18);
      for (let b = 0; b < 3; b++) {
        const feather = new THREE.Mesh(getBoxGeo((0.68 - b * 0.14) * 1.1, 0.045, 0.24), b === 1 ? mats.runeCyan : mats.spiritBlue);
        feather.position.set(sx * (0.36 - b * 0.06), 0.14 - b * 0.2, -b * 0.04);
        feather.rotation.z = sx * (0.28 - b * 0.24);
        feather.castShadow = true;
        wingPivot.add(feather);
      }
      torsoGroup.add(wingPivot);
      if (sx < 0) leftWing = wingPivot;
      else rightWing = wingPivot;
    }

    const cloakGeo = createCloakVerletGeo(6, 7);
    cloakMesh = new THREE.Mesh(cloakGeo, mats.navCloth);
    cloakMesh.scale.set(1.05, 0.98, 1.05);
    cloakMesh.position.set(0, 0.78, -0.24);
    cloakMesh.castShadow = true;
    torsoGroup.add(cloakMesh);
    cloakCloth = createCloakVerletState(cloakGeo, 6, 7);

    headGroup = new THREE.Group();
    headGroup.position.set(0, 1.18, 0.04);
    torsoGroup.add(headGroup);

    const skull = new THREE.Mesh(getSphereGeo(0.21, 12, 10), mats.moonSilver);
    skull.scale.set(0.92, 1.08, 0.96);
    headGroup.add(skull);

    const faceRefs = attachArticulatedFace(headGroup, mats, addDetail, {
      skinMat: mats.moonSilver,
      hairMat: mats.obsidian,
      irisMat: mats.runeCyan,
      scale: 1.24,
      zOffset: 0.014,
      withUpperLip: true,
    });
    jawGroup = faceRefs.jawGroup;
    eyePupilLeft = faceRefs.eyePupilLeft;
    eyePupilRight = faceRefs.eyePupilRight;
    eyelidLeft = faceRefs.eyelidLeft;
    eyelidRight = faceRefs.eyelidRight;
    browLeft = faceRefs.browLeft;
    browRight = faceRefs.browRight;
    upperLip = faceRefs.upperLip;

    // Towering Horned Glacial Ice-Crown Diadem
    const crownBand = new THREE.Mesh(getTorusGeo(0.22, 0.028, 6, 16), mats.moonSilver);
    crownBand.rotation.x = Math.PI / 2 - 0.14;
    crownBand.position.set(0, 0.14, 0);
    headGroup.add(crownBand);
    for (let c = -3; c <= 3; c++) {
      const hLen = 0.36 + (3 - Math.abs(c)) * 0.12;
      const horn = new THREE.Mesh(getConeGeo(0.048, hLen, 5), c % 2 === 0 ? mats.runeCyan : mats.moonSilver);
      horn.position.set(c * 0.085, 0.34, -0.02);
      horn.rotation.z = -c * 0.18;
      horn.castShadow = true;
      headGroup.add(horn);
    }

    rightArm.position.set(0.46, 0.72, 0);
    leftArm.position.set(-0.46, 0.72, 0);
    torsoGroup.add(rightArm);
    torsoGroup.add(leftArm);
    rightForearm = new THREE.Group();
    rightForearm.position.set(0, -0.28, 0.05);
    rightArm.add(rightForearm);
    leftForearm = new THREE.Group();
    leftForearm.position.set(0, -0.28, 0.05);
    leftArm.add(leftForearm);

    const sleeveR = new THREE.Mesh(getCylGeo(0.09, 0.075, 0.3, 9), mats.moonSilver);
    sleeveR.position.y = -0.14;
    rightArm.add(sleeveR);
    const sleeveL = new THREE.Mesh(getCylGeo(0.09, 0.075, 0.3, 9), mats.moonSilver);
    sleeveL.position.y = -0.14;
    leftArm.add(sleeveL);

    rightFingers = attachArticulatedHand(rightForearm, mats, addDetail, mats.moonSilver, mats.runeCyan, [0, -0.06, 0.18], 1, 1.25);
    leftFingers = attachArticulatedHand(leftForearm, mats, addDetail, mats.moonSilver, mats.runeCyan, [0, -0.06, 0.18], -1, 1.25);

    rightWeaponPivot = new THREE.Group();
    rightWeaponPivot.position.set(0, -0.06, 0.18);
    rightForearm.add(rightWeaponPivot);

    const halberdShaft = new THREE.Mesh(getCylGeo(0.042, 0.052, 2.55, 8), mats.obsidian);
    halberdShaft.position.set(0, 0.42, 0.14);
    halberdShaft.rotation.x = 0.28;
    halberdShaft.castShadow = true;
    rightWeaponPivot.add(halberdShaft);

    const glaiveBlade = new THREE.Mesh(getBossFrostGlaiveGeo(), mats.moonSilver);
    glaiveBlade.position.set(0, 1.48, 0.46);
    glaiveBlade.rotation.y = Math.PI / 2;
    glaiveBlade.rotation.z = -0.28;
    glaiveBlade.castShadow = true;
    rightWeaponPivot.add(glaiveBlade);

    weaponGlowMesh = new THREE.Mesh(getOctaGeo(0.2, 0), mats.runeCyan);
    weaponGlowMesh.position.set(0, 1.56, 0.48);
    rightWeaponPivot.add(weaponGlowMesh);
  } else if (kind === 'boss_leshy') {
    radius = UNIT_STATS[kind].radius;
    barY = 4.15;

    leftLeg = new THREE.Group();
    leftLeg.position.set(-0.26, 1.05, 0);
    rightLeg = new THREE.Group();
    rightLeg.position.set(0.26, 1.05, 0);
    for (const [leg, sideSign] of [[leftLeg, -1], [rightLeg, 1]] as const) {
      const thigh = new THREE.Mesh(getCylGeo(0.16, 0.13, 0.54, 9), mats.bark);
      thigh.position.y = -0.26;
      thigh.castShadow = true;
      leg.add(thigh);
      const shinPivot = new THREE.Group();
      shinPivot.position.y = -0.52;
      leg.add(shinPivot);
      if (sideSign < 0) leftShin = shinPivot;
      else rightShin = shinPivot;
      const shin = new THREE.Mesh(getCylGeo(0.13, 0.11, 0.52, 9), mats.oak);
      shin.position.y = -0.26;
      shin.castShadow = true;
      shinPivot.add(shin);
      const footPivot = new THREE.Group();
      footPivot.position.set(0, -0.52, 0);
      shinPivot.add(footPivot);
      if (sideSign < 0) leftFoot = footPivot;
      else rightFoot = footPivot;
      const rootFoot = new THREE.Mesh(getDodecaGeo(0.18, 0), mats.bark);
      rootFoot.scale.set(1.15, 0.52, 1.55);
      rootFoot.position.set(0, 0.02, 0.08);
      footPivot.add(rootFoot);
      bodyGroup.add(leg);
    }

    torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 1.05, 0);
    bodyGroup.add(torsoGroup);

    const trunk = new THREE.Mesh(_sharedLeshyTrunkGeo, mats.bark);
    trunk.scale.set(0.76, 0.84, 0.76);
    trunk.position.y = -0.1;
    trunk.castShadow = true;
    torsoGroup.add(trunk);

    // Glowing Carved Forest-Heart Rune inside Trunk
    const heartRune = new THREE.Mesh(getOctaGeo(0.18, 0), mats.navGlow);
    heartRune.position.set(0, 0.56, 0.42);
    torsoGroup.add(heartRune);

    const mossMantle = new THREE.Mesh(getTorusGeo(0.48, 0.14, 8, 14), mats.cloakGreen);
    mossMantle.rotation.x = Math.PI / 2;
    mossMantle.position.y = 0.92;
    torsoGroup.add(mossMantle);

    for (const sx of [-1, 1]) {
      const bough = new THREE.Mesh(getDodecaGeo(0.28, 0), mats.bark);
      bough.scale.set(1.2, 0.85, 1.05);
      bough.position.set(sx * 0.58, 0.88, 0);
      bough.castShadow = true;
      torsoGroup.add(bough);

      const mossCap = new THREE.Mesh(getSphereGeo(0.24, 8, 6), mats.cloakGreen);
      mossCap.scale.set(1.2, 0.55, 1.05);
      mossCap.position.set(sx * 0.58, 1.04, 0);
      torsoGroup.add(mossCap);

      // Living Vine Tendrils swinging on leftWing/rightWing
      const vinePivot = new THREE.Group();
      vinePivot.position.set(sx * 0.52, 0.76, -0.2);
      const vine = new THREE.Mesh(getConeGeo(0.08, 0.95, 6), mats.cloakGreen);
      vine.rotation.x = Math.PI;
      vine.position.set(sx * 0.1, -0.45, 0);
      vinePivot.add(vine);
      torsoGroup.add(vinePivot);
      if (sx < 0) leftWing = vinePivot;
      else rightWing = vinePivot;
    }

    headGroup = new THREE.Group();
    headGroup.position.set(0, 1.24, 0.08);
    torsoGroup.add(headGroup);
    const skull = new THREE.Mesh(getDodecaGeo(0.26, 0), mats.bark);
    headGroup.add(skull);

    const faceRefs = attachArticulatedFace(headGroup, mats, addDetail, {
      skinMat: mats.bark,
      hairMat: mats.cloakGreen,
      irisMat: mats.navGlow,
      scale: 1.32,
      zOffset: 0.02,
      withUpperLip: true,
    });
    jawGroup = faceRefs.jawGroup;
    eyePupilLeft = faceRefs.eyePupilLeft;
    eyePupilRight = faceRefs.eyePupilRight;
    eyelidLeft = faceRefs.eyelidLeft;
    eyelidRight = faceRefs.eyelidRight;
    browLeft = faceRefs.browLeft;
    browRight = faceRefs.browRight;
    upperLip = faceRefs.upperLip;

    const barkBeard = new THREE.Mesh(getConeGeo(0.16, 0.48, 7), mats.cloakGreen);
    barkBeard.rotation.x = Math.PI - 0.1;
    barkBeard.position.set(0, -0.22, 0.08);
    jawGroup.add(barkBeard);

    // Sculpted Towering Stag Antler Crown
    const antlerGeo = getBossAntlerBranchGeo();
    for (const sx of [-1, 1]) {
      const antler = new THREE.Mesh(antlerGeo, mats.bone);
      antler.scale.set(sx, 1, 1);
      antler.position.set(sx * 0.1, 0.18, -0.02);
      antler.castShadow = true;
      headGroup.add(antler);

      const tine = new THREE.Mesh(getConeGeo(0.036, 0.34, 6), mats.bone);
      tine.position.set(sx * 0.42, 0.68, 0.06);
      tine.rotation.z = sx * 0.35;
      headGroup.add(tine);
    }

    rightArm.position.set(0.56, 0.84, 0);
    leftArm.position.set(-0.56, 0.84, 0);
    torsoGroup.add(rightArm);
    torsoGroup.add(leftArm);
    rightForearm = new THREE.Group();
    rightForearm.position.set(0, -0.34, 0.06);
    rightArm.add(rightForearm);
    leftForearm = new THREE.Group();
    leftForearm.position.set(0, -0.34, 0.06);
    leftArm.add(leftForearm);

    const boughArmR = new THREE.Mesh(getCylGeo(0.11, 0.09, 0.36, 8), mats.bark);
    boughArmR.position.y = -0.17;
    rightArm.add(boughArmR);
    const boughArmL = new THREE.Mesh(getCylGeo(0.11, 0.09, 0.36, 8), mats.bark);
    boughArmL.position.y = -0.17;
    leftArm.add(boughArmL);

    rightFingers = attachArticulatedHand(rightForearm, mats, addDetail, mats.bark, mats.oak, [0, -0.08, 0.2], 1, 1.32);
    leftFingers = attachArticulatedHand(leftForearm, mats, addDetail, mats.bark, mats.oak, [0, -0.08, 0.2], -1, 1.32);

    rightWeaponPivot = new THREE.Group();
    rightWeaponPivot.position.set(0, -0.06, 0.2);
    rightForearm.add(rightWeaponPivot);

    const greatStaff = new THREE.Mesh(getGnarledStaffGeo(), mats.bark);
    greatStaff.scale.setScalar(1.42);
    greatStaff.position.set(0, 0.48, 0.14);
    greatStaff.rotation.x = 0.24;
    greatStaff.castShadow = true;
    rightWeaponPivot.add(greatStaff);

    for (let t = 0; t < 3; t++) {
      const a = (t / 3) * Math.PI * 2;
      const rootFork = new THREE.Mesh(getConeGeo(0.045, 0.38, 6), mats.oak);
      rootFork.position.set(Math.cos(a) * 0.14, 1.72, 0.38 + Math.sin(a) * 0.14);
      rootFork.rotation.z = -Math.cos(a) * 0.45;
      rightWeaponPivot.add(rootFork);
    }

    weaponGlowMesh = new THREE.Mesh(getOctaGeo(0.22, 0), mats.navGlow);
    weaponGlowMesh.position.set(0, 1.82, 0.38);
    rightWeaponPivot.add(weaponGlowMesh);
  } else if (kind === 'boss_vodyanoy') {
    radius = UNIT_STATS[kind].radius;
    barY = 4.15;

    leftLeg = new THREE.Group();
    leftLeg.position.set(-0.24, 0.94, 0);
    rightLeg = new THREE.Group();
    rightLeg.position.set(0.24, 0.94, 0);
    for (const [leg, sideSign] of [[leftLeg, -1], [rightLeg, 1]] as const) {
      const thigh = new THREE.Mesh(getCylGeo(0.14, 0.11, 0.48, 9), mats.chitin);
      thigh.position.y = -0.24;
      thigh.castShadow = true;
      leg.add(thigh);
      const shinPivot = new THREE.Group();
      shinPivot.position.y = -0.46;
      leg.add(shinPivot);
      if (sideSign < 0) leftShin = shinPivot;
      else rightShin = shinPivot;
      const shin = new THREE.Mesh(getCylGeo(0.11, 0.085, 0.46, 9), mats.navFlesh);
      shin.position.y = -0.23;
      shinPivot.add(shin);
      const footPivot = new THREE.Group();
      footPivot.position.set(0, -0.46, 0);
      shinPivot.add(footPivot);
      if (sideSign < 0) leftFoot = footPivot;
      else rightFoot = footPivot;
      const webbedFoot = new THREE.Mesh(getBoxGeo(0.24, 0.07, 0.36), mats.chitin);
      webbedFoot.position.set(0, -0.02, 0.08);
      footPivot.add(webbedFoot);
      bodyGroup.add(leg);
    }

    torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.94, 0);
    bodyGroup.add(torsoGroup);

    const bulbousBody = new THREE.Mesh(_sharedVodyanoyTorsoGeo, mats.chitin);
    bulbousBody.scale.set(1.25, 1.34, 1.25);
    bulbousBody.position.y = -0.04;
    bulbousBody.castShadow = true;
    torsoGroup.add(bulbousBody);

    // Glowing Abyssal Gill Ribs & Dorsal Fin Ridge
    for (let g = 0; g < 3; g++) {
      const gill = addDetail(new THREE.Mesh(getTorusGeo(0.46 - g * 0.04, 0.02, 5, 14, Math.PI * 0.7), mats.runeCyan));
      gill.rotation.x = Math.PI / 2;
      gill.rotation.z = Math.PI * 0.15;
      gill.position.set(0, 0.32 + g * 0.16, 0.14);
      torsoGroup.add(gill);
    }
    for (let sp = 0; sp < 4; sp++) {
      const dorsalSpike = new THREE.Mesh(getConeGeo(0.08, 0.34, 5), mats.spiritBlue);
      dorsalSpike.position.set(0, 0.25 + sp * 0.22, -0.48);
      dorsalSpike.rotation.x = -0.75;
      torsoGroup.add(dorsalSpike);
    }

    for (const sx of [-1, 1]) {
      const carapace = new THREE.Mesh(getDodecaGeo(0.24, 0), mats.navArmor);
      carapace.scale.set(1.15, 0.72, 1.15);
      carapace.position.set(sx * 0.48, 0.78, 0);
      carapace.castShadow = true;
      torsoGroup.add(carapace);

      const finPivot = new THREE.Group();
      finPivot.position.set(sx * 0.34, 0.68, -0.22);
      const finMembrane = new THREE.Mesh(getBoxGeo(0.58, 0.04, 0.42), mats.spiritBlue);
      finMembrane.position.set(sx * 0.3, 0, -0.04);
      finMembrane.rotation.z = sx * 0.28;
      finPivot.add(finMembrane);
      torsoGroup.add(finPivot);
      if (sx < 0) leftWing = finPivot;
      else rightWing = finPivot;
    }

    headGroup = new THREE.Group();
    headGroup.position.set(0, 1.12, 0.08);
    torsoGroup.add(headGroup);
    const skull = new THREE.Mesh(getDodecaGeo(0.24, 0), mats.navFlesh);
    skull.scale.set(1.12, 0.95, 1.08);
    headGroup.add(skull);

    const faceRefs = attachArticulatedFace(headGroup, mats, addDetail, {
      skinMat: mats.navFlesh,
      hairMat: mats.chitin,
      irisMat: mats.runeCyan,
      scale: 1.24,
      zOffset: 0.018,
      withUpperLip: true,
    });
    jawGroup = faceRefs.jawGroup;
    eyePupilLeft = faceRefs.eyePupilLeft;
    eyePupilRight = faceRefs.eyePupilRight;
    eyelidLeft = faceRefs.eyelidLeft;
    eyelidRight = faceRefs.eyelidRight;
    browLeft = faceRefs.browLeft;
    browRight = faceRefs.browRight;
    upperLip = faceRefs.upperLip;

    // Catfish Whisker Barbels on Jaw + Coral Sunken-Gold Crown
    for (const sx of [-1, 1]) {
      const barbel = new THREE.Mesh(getConeGeo(0.025, 0.34, 6), mats.chitin);
      barbel.position.set(sx * 0.14, -0.08, 0.14);
      barbel.rotation.z = sx * -0.55;
      barbel.rotation.x = Math.PI * 0.85;
      jawGroup.add(barbel);

      const coralHorn = new THREE.Mesh(getConeGeo(0.052, 0.42, 6), mats.gold);
      coralHorn.position.set(sx * 0.18, 0.26, 0);
      coralHorn.rotation.z = sx * -0.32;
      headGroup.add(coralHorn);
    }
    const crownRim = new THREE.Mesh(getTorusGeo(0.23, 0.032, 6, 14), mats.gold);
    crownRim.rotation.x = Math.PI / 2 - 0.15;
    crownRim.position.y = 0.14;
    headGroup.add(crownRim);

    rightArm.position.set(0.46, 0.74, 0);
    leftArm.position.set(-0.46, 0.74, 0);
    torsoGroup.add(rightArm);
    torsoGroup.add(leftArm);
    rightForearm = new THREE.Group();
    rightForearm.position.set(0, -0.28, 0.05);
    rightArm.add(rightForearm);
    leftForearm = new THREE.Group();
    leftForearm.position.set(0, -0.28, 0.05);
    leftArm.add(leftForearm);

    rightFingers = attachArticulatedHand(rightForearm, mats, addDetail, mats.navFlesh, mats.chitin, [0, -0.06, 0.16], 1, 1.18);
    leftFingers = attachArticulatedHand(leftForearm, mats, addDetail, mats.navFlesh, mats.chitin, [0, -0.06, 0.16], -1, 1.18);

    rightWeaponPivot = new THREE.Group();
    rightWeaponPivot.position.set(0, -0.06, 0.16);
    rightForearm.add(rightWeaponPivot);

    const tridentHaft = new THREE.Mesh(getCylGeo(0.04, 0.048, 2.25, 8), mats.darkIron);
    tridentHaft.position.set(0, 0.36, 0.12);
    tridentHaft.rotation.x = 0.28;
    tridentHaft.castShadow = true;
    rightWeaponPivot.add(tridentHaft);

    const tridentHead = new THREE.Mesh(getBossTridentGeo(), mats.gold);
    tridentHead.position.set(0, 1.48, 0.44);
    tridentHead.rotation.x = 0.28;
    tridentHead.castShadow = true;
    rightWeaponPivot.add(tridentHead);

    weaponGlowMesh = new THREE.Mesh(getOctaGeo(0.16, 0), mats.runeCyan);
    weaponGlowMesh.position.set(0, 1.24, 0.37);
    rightWeaponPivot.add(weaponGlowMesh);
  } else if (kind === 'boss_kolesnitsa') {
    radius = UNIT_STATS[kind].radius;
    barY = 4.15;

    // Sculpted Curved Obsidian & Iron War-Chariot Prow
    const prowHull = new THREE.Mesh(getChariotProwGeo(), mats.obsidian);
    prowHull.position.set(0, 0.74, 0.1);
    prowHull.castShadow = true;
    bodyGroup.add(prowHull);

    // Monumental Horned Bone Ram-Skull Prow Figurehead + Glowing Nav Lanterns
    const ramSkull = new THREE.Mesh(getDodecaGeo(0.32, 0), mats.bone);
    ramSkull.scale.set(0.95, 0.9, 1.35);
    ramSkull.position.set(0, 1.06, 1.18);
    ramSkull.castShadow = true;
    bodyGroup.add(ramSkull);

    for (const sx of [-1, 1]) {
      const horn = new THREE.Mesh(getTorusGeo(0.28, 0.055, 6, 12, Math.PI * 1.25), mats.bone);
      horn.position.set(sx * 0.28, 1.16, 1.12);
      horn.rotation.y = sx * 0.55;
      bodyGroup.add(horn);

      const lantern = new THREE.Mesh(getOctaGeo(0.13, 0), mats.navGlow);
      lantern.position.set(sx * 0.58, 0.95, 0.96);
      bodyGroup.add(lantern);

      // Ribcage Side Bulwark Spines
      for (let rb = 0; rb < 4; rb++) {
        const rib = new THREE.Mesh(getConeGeo(0.052, 0.44, 5), mats.bone);
        rib.position.set(sx * 0.64, 1.16, 0.45 - rb * 0.36);
        rib.rotation.z = sx * -0.42;
        bodyGroup.add(rib);
      }

      // 8-Spoked Bone & Iron Chariot Wheels + Axle Scythe Blades
      const wheelGroup = new THREE.Group();
      wheelGroup.position.set(sx * 0.88, 0.58, -0.05);
      const rim = new THREE.Mesh(getTorusGeo(0.56, 0.068, 8, 18), mats.darkIron);
      rim.rotation.y = Math.PI / 2;
      rim.castShadow = true;
      wheelGroup.add(rim);
      const hub = new THREE.Mesh(getCylGeo(0.14, 0.14, 0.18, 10), mats.bone);
      hub.rotation.z = Math.PI / 2;
      wheelGroup.add(hub);
      for (let sp = 0; sp < 8; sp++) {
        const spoke = new THREE.Mesh(getCylGeo(0.028, 0.032, 1.08, 6), mats.bone);
        spoke.rotation.x = (sp / 8) * Math.PI;
        wheelGroup.add(spoke);
      }
      const axleScythe = new THREE.Mesh(getConeGeo(0.15, 0.62, 4), mats.heroBladeEdge);
      axleScythe.rotation.z = sx > 0 ? -Math.PI / 2 : Math.PI / 2;
      axleScythe.position.x = sx * 0.32;
      wheelGroup.add(axleScythe);
      bodyGroup.add(wheelGroup);
    }

    // Crowned Nav Charioteer Commander standing atop Chariot Deck
    torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 1.18, -0.18);
    bodyGroup.add(torsoGroup);

    const chest = new THREE.Mesh(_sharedHeroLamellarGeo, mats.navArmor);
    chest.scale.set(1.18, 1.18, 1.18);
    chest.position.y = 0.08;
    chest.castShadow = true;
    torsoGroup.add(chest);

    const cloakGeo = createCloakVerletGeo(6, 7);
    cloakMesh = new THREE.Mesh(cloakGeo, mats.navCloth);
    cloakMesh.scale.set(0.95, 0.88, 0.95);
    cloakMesh.position.set(0, 0.96, -0.26);
    cloakMesh.castShadow = true;
    torsoGroup.add(cloakMesh);
    cloakCloth = createCloakVerletState(cloakGeo, 6, 7);

    headGroup = new THREE.Group();
    headGroup.position.set(0, 1.08, 0.04);
    torsoGroup.add(headGroup);
    const skull = new THREE.Mesh(getDodecaGeo(0.2, 0), mats.bone);
    headGroup.add(skull);

    const faceRefs = attachArticulatedFace(headGroup, mats, addDetail, {
      skinMat: mats.bone,
      hairMat: mats.darkIron,
      irisMat: mats.navGlow,
      scale: 1.12,
      zOffset: 0.012,
      withUpperLip: true,
    });
    jawGroup = faceRefs.jawGroup;
    eyePupilLeft = faceRefs.eyePupilLeft;
    eyePupilRight = faceRefs.eyePupilRight;
    eyelidLeft = faceRefs.eyelidLeft;
    eyelidRight = faceRefs.eyelidRight;
    browLeft = faceRefs.browLeft;
    browRight = faceRefs.browRight;
    upperLip = faceRefs.upperLip;

    const helm = makeSlavicHelm(mats.obsidian, mats.bone, 1.08, true);
    helm.position.set(0, 0.05, 0);
    headGroup.add(helm);

    rightArm.position.set(0.44, 0.72, 0);
    leftArm.position.set(-0.44, 0.72, 0);
    torsoGroup.add(rightArm);
    torsoGroup.add(leftArm);
    rightForearm = new THREE.Group();
    rightForearm.position.set(0, -0.24, 0.04);
    rightArm.add(rightForearm);
    leftForearm = new THREE.Group();
    leftForearm.position.set(0, -0.24, 0.04);
    leftArm.add(leftForearm);

    rightFingers = attachArticulatedHand(rightForearm, mats, addDetail, mats.bone, mats.darkIron, [0, -0.05, 0.14], 1, 1.1);
    leftFingers = attachArticulatedHand(leftForearm, mats, addDetail, mats.bone, mats.darkIron, [0, -0.05, 0.14], -1, 1.1);

    rightWeaponPivot = new THREE.Group();
    rightWeaponPivot.position.set(0, -0.05, 0.14);
    rightForearm.add(rightWeaponPivot);

    const lance = new THREE.Mesh(getCylGeo(0.038, 0.05, 2.35, 8), mats.obsidian);
    lance.position.set(0, 0.36, 0.12);
    lance.rotation.x = 0.28;
    lance.castShadow = true;
    rightWeaponPivot.add(lance);

    weaponGlowMesh = new THREE.Mesh(getConeGeo(0.14, 0.56, 5), mats.navGlow);
    weaponGlowMesh.position.set(0, 1.56, 0.44);
    weaponGlowMesh.rotation.x = 0.28;
    rightWeaponPivot.add(weaponGlowMesh);
  } else if (kind === 'boss_mokosh') {
    radius = UNIT_STATS[kind].radius;
    barY = 4.15;

    torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 1.15, 0);
    bodyGroup.add(torsoGroup);

    const shroud = new THREE.Mesh(getBossMarenaShroudGeo(), mats.navCloth);
    shroud.scale.set(1.38, 1.48, 1.38);
    shroud.position.y = -0.95;
    shroud.castShadow = true;
    torsoGroup.add(shroud);

    const innerVeil = new THREE.Mesh(getConeGeo(0.42, 1.95, 10), mats.crimson);
    innerVeil.position.y = -0.1;
    torsoGroup.add(innerVeil);

    const cuirass = new THREE.Mesh(getCylGeo(0.36, 0.28, 0.72, 12), mats.navArmor);
    cuirass.position.y = 0.62;
    cuirass.castShadow = true;
    torsoGroup.add(cuirass);

    const girdle = new THREE.Mesh(getTorusGeo(0.36, 0.05, 6, 16), mats.gold);
    girdle.rotation.x = Math.PI / 2;
    girdle.position.y = 0.25;
    torsoGroup.add(girdle);

    for (const sx of [-1, 1]) {
      const loomWing = new THREE.Group();
      loomWing.position.set(sx * 0.34, 0.88, -0.18);
      for (let legIdx = 0; legIdx < 2; legIdx++) {
        const yOff = legIdx * -0.22;
        const limb1 = new THREE.Mesh(getCylGeo(0.036, 0.026, 0.85, 7), mats.obsidian);
        limb1.rotation.z = sx * (-0.95 - legIdx * 0.28);
        limb1.position.set(sx * 0.36, yOff + 0.22, -0.06 * legIdx);
        limb1.castShadow = true;
        loomWing.add(limb1);
        const limb2 = addDetail(new THREE.Mesh(getConeGeo(0.028, 0.78, 6), mats.gold));
        limb2.rotation.z = sx * (-2.35 - legIdx * 0.15);
        limb2.position.set(sx * 0.84, yOff + 0.12, -0.08 * legIdx);
        loomWing.add(limb2);
      }
      torsoGroup.add(loomWing);
      if (sx < 0) leftWing = loomWing;
      else rightWing = loomWing;
    }

    const loomHalo = new THREE.Mesh(getTorusGeo(0.62, 0.035, 6, 18), mats.gold);
    loomHalo.position.set(0, 1.25, -0.22);
    torsoGroup.add(loomHalo);
    for (let s = 0; s < 6; s++) {
      const thread = addDetail(new THREE.Mesh(getBoxGeo(0.015, 1.2, 0.015), mats.navGlow));
      thread.position.set(0, 1.25, -0.22);
      thread.rotation.z = (s * Math.PI) / 6;
      torsoGroup.add(thread);
    }

    headGroup = new THREE.Group();
    headGroup.position.set(0, 1.24, 0.06);
    torsoGroup.add(headGroup);
    const skull = new THREE.Mesh(getDodecaGeo(0.24, 0), mats.obsidian);
    headGroup.add(skull);

    const veilMask = new THREE.Mesh(getBoxGeo(0.32, 0.34, 0.16), mats.crimson);
    veilMask.position.set(0, -0.04, 0.12);
    headGroup.add(veilMask);

    jawGroup = new THREE.Group();
    jawGroup.position.set(0, -0.11, 0.09);
    headGroup.add(jawGroup);
    const chin = new THREE.Mesh(getConeGeo(0.09, 0.16, 6), mats.gold);
    chin.rotation.x = Math.PI;
    jawGroup.add(chin);

    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(_sharedEyeGeo, mats.navGlow);
      eye.scale.setScalar(1.35);
      eye.position.set(sx * 0.09, 0.05, 0.21);
      headGroup.add(eye);
      if (sx < 0) eyePupilLeft = eye;
      else eyePupilRight = eye;

      const crownSpire = new THREE.Mesh(getConeGeo(0.055, 0.36, 5), mats.gold);
      crownSpire.position.set(sx * 0.12, 0.3, 0.02);
      crownSpire.rotation.z = -sx * 0.26;
      headGroup.add(crownSpire);
    }
    const centerSpire = new THREE.Mesh(getConeGeo(0.07, 0.48, 6), mats.gold);
    centerSpire.position.set(0, 0.36, 0.04);
    headGroup.add(centerSpire);

    rightArm.position.set(0.46, 0.82, 0);
    leftArm.position.set(-0.46, 0.82, 0);
    torsoGroup.add(rightArm);
    torsoGroup.add(leftArm);
    rightForearm = new THREE.Group();
    rightForearm.position.set(0, -0.32, 0.06);
    rightArm.add(rightForearm);
    leftForearm = new THREE.Group();
    leftForearm.position.set(0, -0.32, 0.06);
    leftArm.add(leftForearm);

    rightFingers = attachArticulatedHand(rightForearm, mats, addDetail, mats.obsidian, mats.gold, [0, -0.06, 0.18], 1, 1.15);
    leftFingers = attachArticulatedHand(leftForearm, mats, addDetail, mats.obsidian, mats.gold, [0, -0.06, 0.18], -1, 1.15);

    rightWeaponPivot = new THREE.Group();
    rightWeaponPivot.position.set(0, -0.06, 0.18);
    rightForearm.add(rightWeaponPivot);
    const staffShaft = new THREE.Mesh(getCylGeo(0.038, 0.046, 2.35, 8), mats.obsidian);
    staffShaft.position.set(0, 0.44, 0.12);
    staffShaft.rotation.x = 0.24;
    staffShaft.castShadow = true;
    rightWeaponPivot.add(staffShaft);
    const spindleHead = new THREE.Mesh(getMokoshSpindleGeo(), mats.gold);
    spindleHead.position.set(0, 1.62, 0.4);
    spindleHead.rotation.x = 0.24;
    rightWeaponPivot.add(spindleHead);
    weaponGlowMesh = new THREE.Mesh(getOctaGeo(0.22, 0), mats.navGlow);
    weaponGlowMesh.position.set(0, 1.62, 0.4);
    rightWeaponPivot.add(weaponGlowMesh);

    const fateOrb = new THREE.Mesh(getOctaGeo(0.16, 0), mats.navGlow);
    fateOrb.position.set(0, -0.04, 0.24);
    leftForearm.add(fateOrb);
  } else if (kind === 'boss_kostyanoy_leshy') {
    radius = UNIT_STATS[kind].radius;
    barY = 4.15;

    leftLeg = new THREE.Group();
    leftLeg.position.set(-0.26, 1.08, 0);
    rightLeg = new THREE.Group();
    rightLeg.position.set(0.26, 1.08, 0);
    for (const [leg, sideSign] of [[leftLeg, -1], [rightLeg, 1]] as const) {
      const thigh = new THREE.Mesh(getCylGeo(0.14, 0.1, 0.56, 8), mats.bone);
      thigh.position.y = -0.26;
      thigh.castShadow = true;
      leg.add(thigh);
      const shinPivot = new THREE.Group();
      shinPivot.position.y = -0.52;
      leg.add(shinPivot);
      if (sideSign < 0) leftShin = shinPivot;
      else rightShin = shinPivot;
      const kneeSkull = addDetail(new THREE.Mesh(getDodecaGeo(0.13, 0), mats.bone));
      kneeSkull.position.set(0, 0, 0.08);
      shinPivot.add(kneeSkull);
      const shin = new THREE.Mesh(getCylGeo(0.1, 0.075, 0.54, 8), mats.bark);
      shin.position.y = -0.27;
      shinPivot.add(shin);
      const footPivot = new THREE.Group();
      footPivot.position.set(0, -0.54, 0);
      shinPivot.add(footPivot);
      if (sideSign < 0) leftFoot = footPivot;
      else rightFoot = footPivot;
      const hoofClaw = new THREE.Mesh(getBoxGeo(0.22, 0.09, 0.38), mats.bone);
      hoofClaw.position.set(0, -0.04, 0.08);
      footPivot.add(hoofClaw);
      bodyGroup.add(leg);
    }

    torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 1.08, 0);
    bodyGroup.add(torsoGroup);

    const pelvis = new THREE.Mesh(getDodecaGeo(0.38, 0), mats.bone);
    pelvis.scale.set(1.25, 0.7, 0.9);
    pelvis.position.y = 0.08;
    torsoGroup.add(pelvis);

    const coreGlow = new THREE.Mesh(getOctaGeo(0.28, 0), mats.navGlow);
    coreGlow.position.set(0, 0.64, 0.06);
    torsoGroup.add(coreGlow);

    const spine = new THREE.Mesh(getCylGeo(0.16, 0.2, 1.05, 8), mats.bark);
    spine.position.set(0, 0.58, -0.14);
    spine.castShadow = true;
    torsoGroup.add(spine);

    for (let rib = 0; rib < 4; rib++) {
      const ribRing = new THREE.Mesh(getTorusGeo(0.38 - rib * 0.03, 0.042, 6, 12, Math.PI * 1.35), mats.bone);
      ribRing.rotation.set(Math.PI / 2, 0, -Math.PI * 0.18);
      ribRing.position.set(0, 0.36 + rib * 0.16, 0.04);
      ribRing.castShadow = true;
      torsoGroup.add(ribRing);
    }

    for (const sx of [-1, 1]) {
      const shoulder = new THREE.Mesh(getDodecaGeo(0.28, 0), mats.bark);
      shoulder.position.set(sx * 0.48, 0.98, 0);
      shoulder.castShadow = true;
      torsoGroup.add(shoulder);
      const wingVine = new THREE.Group();
      wingVine.position.set(sx * 0.44, 0.94, -0.2);
      const boneSpur = new THREE.Mesh(getConeGeo(0.075, 0.9, 6), mats.bone);
      boneSpur.rotation.z = sx * -0.95;
      boneSpur.position.set(sx * 0.35, 0.18, 0);
      wingVine.add(boneSpur);
      torsoGroup.add(wingVine);
      if (sx < 0) leftWing = wingVine;
      else rightWing = wingVine;
    }

    headGroup = new THREE.Group();
    headGroup.position.set(0, 1.24, 0.12);
    torsoGroup.add(headGroup);
    const stagSkull = new THREE.Mesh(getDodecaGeo(0.26, 0), mats.bone);
    stagSkull.scale.set(0.95, 1.15, 1.3);
    stagSkull.castShadow = true;
    headGroup.add(stagSkull);

    jawGroup = new THREE.Group();
    jawGroup.position.set(0, -0.14, 0.08);
    headGroup.add(jawGroup);
    const stagJaw = new THREE.Mesh(getBoxGeo(0.18, 0.09, 0.28), mats.bone);
    stagJaw.position.set(0, -0.04, 0.1);
    jawGroup.add(stagJaw);

    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(_sharedEyeGeo, mats.navGlow);
      eye.scale.setScalar(1.45);
      eye.position.set(sx * 0.1, 0.04, 0.28);
      headGroup.add(eye);
      if (sx < 0) eyePupilLeft = eye;
      else eyePupilRight = eye;

      const antler = new THREE.Mesh(getBossAntlerBranchGeo(), mats.bone);
      antler.scale.set(sx * 1.15, 1.15, 1.15);
      antler.position.set(sx * 0.12, 0.18, -0.04);
      antler.castShadow = true;
      headGroup.add(antler);
    }

    rightArm.position.set(0.52, 0.88, 0);
    leftArm.position.set(-0.52, 0.88, 0);
    torsoGroup.add(rightArm);
    torsoGroup.add(leftArm);
    rightForearm = new THREE.Group();
    rightForearm.position.set(0, -0.34, 0.08);
    rightArm.add(rightForearm);
    leftForearm = new THREE.Group();
    leftForearm.position.set(0, -0.34, 0.08);
    leftArm.add(leftForearm);

    rightFingers = attachArticulatedHand(rightForearm, mats, addDetail, mats.bone, mats.obsidian, [0, -0.06, 0.18], 1, 1.2);
    leftFingers = attachArticulatedHand(leftForearm, mats, addDetail, mats.bone, mats.obsidian, [0, -0.06, 0.18], -1, 1.2);

    rightWeaponPivot = new THREE.Group();
    rightWeaponPivot.position.set(0, -0.06, 0.18);
    rightForearm.add(rightWeaponPivot);
    const greatClub = new THREE.Mesh(getGnarledStaffGeo(), mats.bark);
    greatClub.scale.setScalar(1.42);
    greatClub.position.set(0, 0.45, 0.14);
    greatClub.rotation.x = 0.26;
    greatClub.castShadow = true;
    rightWeaponPivot.add(greatClub);
    weaponGlowMesh = new THREE.Mesh(getDodecaGeo(0.24, 0), mats.navGlow);
    weaponGlowMesh.position.set(0, 1.65, 0.42);
    rightWeaponPivot.add(weaponGlowMesh);
  } else if (kind === 'boss_baba_v_snegu') {
    radius = UNIT_STATS[kind].radius;
    barY = 4.15;

    torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.98, 0);
    bodyGroup.add(torsoGroup);

    const frostShroud = new THREE.Mesh(getBossMarenaShroudGeo(), mats.moonSilver);
    frostShroud.scale.set(1.26, 1.38, 1.26);
    frostShroud.position.y = -0.88;
    frostShroud.castShadow = true;
    torsoGroup.add(frostShroud);

    const shawl = new THREE.Mesh(getTorusGeo(0.38, 0.14, 7, 14), mats.heroWolfFur);
    shawl.rotation.x = Math.PI / 2;
    shawl.position.y = 0.85;
    torsoGroup.add(shawl);

    for (const sx of [-1, 1]) {
      const rimeWing = new THREE.Group();
      rimeWing.position.set(sx * 0.34, 0.78, -0.14);
      const ribbon = new THREE.Mesh(getBoxGeo(0.75, 0.08, 0.42), mats.spiritBlue);
      ribbon.position.set(sx * 0.38, 0.06, -0.04);
      ribbon.rotation.z = sx * -0.18;
      rimeWing.add(ribbon);
      const icicle = addDetail(new THREE.Mesh(getConeGeo(0.06, 0.56, 5), mats.runeCyan));
      icicle.position.set(sx * 0.62, -0.18, -0.06);
      icicle.rotation.z = sx * 0.25;
      rimeWing.add(icicle);
      torsoGroup.add(rimeWing);
      if (sx < 0) leftWing = rimeWing;
      else rightWing = rimeWing;
    }

    headGroup = new THREE.Group();
    headGroup.position.set(0, 1.12, 0.08);
    torsoGroup.add(headGroup);
    const frostHood = new THREE.Mesh(getConeGeo(0.3, 0.52, 10), mats.moonSilver);
    frostHood.position.set(0, 0.14, -0.06);
    frostHood.rotation.x = -0.22;
    headGroup.add(frostHood);

    const skull = new THREE.Mesh(getDodecaGeo(0.22, 0), mats.bone);
    headGroup.add(skull);
    jawGroup = new THREE.Group();
    jawGroup.position.set(0, -0.09, 0.08);
    headGroup.add(jawGroup);
    const sharpChin = new THREE.Mesh(getConeGeo(0.075, 0.18, 5), mats.bone);
    sharpChin.rotation.x = Math.PI;
    jawGroup.add(sharpChin);

    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(_sharedEyeGeo, mats.runeCyan);
      eye.scale.setScalar(1.3);
      eye.position.set(sx * 0.085, 0.04, 0.19);
      headGroup.add(eye);
      if (sx < 0) eyePupilLeft = eye;
      else eyePupilRight = eye;
    }
    for (let c = -2; c <= 2; c++) {
      const shard = new THREE.Mesh(getConeGeo(0.055, 0.36 + (2 - Math.abs(c)) * 0.09, 5), mats.runeCyan);
      shard.position.set(c * 0.1, 0.32, 0.02);
      shard.rotation.z = -c * 0.24;
      headGroup.add(shard);
    }

    rightArm.position.set(0.42, 0.72, 0);
    leftArm.position.set(-0.42, 0.72, 0);
    torsoGroup.add(rightArm);
    torsoGroup.add(leftArm);
    rightForearm = new THREE.Group();
    rightForearm.position.set(0, -0.28, 0.06);
    rightArm.add(rightForearm);
    leftForearm = new THREE.Group();
    leftForearm.position.set(0, -0.28, 0.06);
    leftArm.add(leftForearm);

    rightFingers = attachArticulatedHand(rightForearm, mats, addDetail, mats.bone, mats.runeCyan, [0, -0.05, 0.15], 1, 1.05);
    leftFingers = attachArticulatedHand(leftForearm, mats, addDetail, mats.bone, mats.runeCyan, [0, -0.05, 0.15], -1, 1.05);

    rightWeaponPivot = new THREE.Group();
    rightWeaponPivot.position.set(0, -0.05, 0.15);
    rightForearm.add(rightWeaponPivot);
    const crookStaff = new THREE.Mesh(getGnarledStaffGeo(), mats.oak);
    crookStaff.scale.setScalar(1.25);
    crookStaff.position.set(0, 0.36, 0.12);
    crookStaff.rotation.x = 0.26;
    rightWeaponPivot.add(crookStaff);
    weaponGlowMesh = new THREE.Mesh(getOctaGeo(0.22, 0), mats.runeCyan);
    weaponGlowMesh.position.set(0, 1.48, 0.38);
    rightWeaponPivot.add(weaponGlowMesh);

    const rimeCenser = new THREE.Mesh(getKikimoraAshPotGeo(), mats.darkIron);
    rimeCenser.scale.setScalar(0.75);
    rimeCenser.position.set(0, -0.28, 0.2);
    leftForearm.add(rimeCenser);
  } else if (kind === 'boss_kikimora_pepelnaya') {
    radius = UNIT_STATS[kind].radius;
    barY = 4.15;

    leftLeg = new THREE.Group();
    leftLeg.position.set(-0.22, 0.92, 0);
    rightLeg = new THREE.Group();
    rightLeg.position.set(0.22, 0.92, 0);
    for (const [leg, sideSign] of [[leftLeg, -1], [rightLeg, 1]] as const) {
      const thigh = new THREE.Mesh(getCylGeo(0.13, 0.095, 0.48, 8), mats.coalBed);
      thigh.position.y = -0.22;
      leg.add(thigh);
      const shinPivot = new THREE.Group();
      shinPivot.position.y = -0.44;
      leg.add(shinPivot);
      if (sideSign < 0) leftShin = shinPivot;
      else rightShin = shinPivot;
      const shin = new THREE.Mesh(getCylGeo(0.09, 0.065, 0.48, 8), mats.bone);
      shin.position.y = -0.24;
      shinPivot.add(shin);
      const footPivot = new THREE.Group();
      footPivot.position.set(0, -0.48, 0);
      shinPivot.add(footPivot);
      if (sideSign < 0) leftFoot = footPivot;
      else rightFoot = footPivot;
      const talon = new THREE.Mesh(getBoxGeo(0.18, 0.08, 0.34), mats.darkIron);
      talon.position.set(0, -0.04, 0.07);
      footPivot.add(talon);
      bodyGroup.add(leg);
    }

    torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.92, 0);
    bodyGroup.add(torsoGroup);

    const emberRibs = new THREE.Mesh(getCylGeo(0.36, 0.28, 0.92, 10), mats.coalBed);
    emberRibs.position.y = 0.42;
    emberRibs.castShadow = true;
    torsoGroup.add(emberRibs);
    const furnaceHeart = new THREE.Mesh(getOctaGeo(0.24, 0), mats.emberCore);
    furnaceHeart.position.set(0, 0.54, 0.26);
    torsoGroup.add(furnaceHeart);

    for (const sx of [-1, 1]) {
      const ashShawl = new THREE.Group();
      ashShawl.position.set(sx * 0.34, 0.78, -0.14);
      const tatter = new THREE.Mesh(getConeGeo(0.18, 0.85, 6), mats.coalBed);
      tatter.position.set(sx * 0.22, -0.18, -0.06);
      tatter.rotation.z = sx * -0.55;
      ashShawl.add(tatter);
      torsoGroup.add(ashShawl);
      if (sx < 0) leftWing = ashShawl;
      else rightWing = ashShawl;
    }

    headGroup = new THREE.Group();
    headGroup.position.set(0, 1.06, 0.08);
    torsoGroup.add(headGroup);
    const skull = new THREE.Mesh(getDodecaGeo(0.23, 0), mats.coalBed);
    headGroup.add(skull);
    jawGroup = new THREE.Group();
    jawGroup.position.set(0, -0.09, 0.08);
    headGroup.add(jawGroup);
    const beak = new THREE.Mesh(getConeGeo(0.08, 0.2, 5), mats.bone);
    beak.rotation.x = Math.PI / 2;
    jawGroup.add(beak);
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(_sharedEyeGeo, mats.emberCore);
      eye.scale.setScalar(1.35);
      eye.position.set(sx * 0.085, 0.04, 0.19);
      headGroup.add(eye);
      if (sx < 0) eyePupilLeft = eye;
      else eyePupilRight = eye;
      const twigHorn = new THREE.Mesh(getConeGeo(0.045, 0.44, 5), mats.bark);
      twigHorn.position.set(sx * 0.16, 0.26, -0.02);
      twigHorn.rotation.z = -sx * 0.45;
      headGroup.add(twigHorn);
    }

    rightArm.position.set(0.42, 0.74, 0);
    leftArm.position.set(-0.42, 0.74, 0);
    torsoGroup.add(rightArm);
    torsoGroup.add(leftArm);
    rightForearm = new THREE.Group();
    rightForearm.position.set(0, -0.28, 0.06);
    rightArm.add(rightForearm);
    leftForearm = new THREE.Group();
    leftForearm.position.set(0, -0.28, 0.06);
    leftArm.add(leftForearm);

    rightFingers = attachArticulatedHand(rightForearm, mats, addDetail, mats.coalBed, mats.emberCore, [0, -0.05, 0.16], 1, 1.05);
    leftFingers = attachArticulatedHand(leftForearm, mats, addDetail, mats.coalBed, mats.emberCore, [0, -0.05, 0.16], -1, 1.05);

    rightWeaponPivot = new THREE.Group();
    rightWeaponPivot.position.set(0, -0.05, 0.16);
    rightForearm.add(rightWeaponPivot);
    const ashStaff = new THREE.Mesh(getCylGeo(0.036, 0.045, 2.0, 8), mats.darkIron);
    ashStaff.position.set(0, 0.36, 0.12);
    ashStaff.rotation.x = 0.26;
    rightWeaponPivot.add(ashStaff);
    const ashPot = new THREE.Mesh(getKikimoraAshPotGeo(), mats.darkIron);
    ashPot.position.set(0, 1.24, 0.36);
    rightWeaponPivot.add(ashPot);
    weaponGlowMesh = new THREE.Mesh(getOctaGeo(0.2, 0), mats.emberCore);
    weaponGlowMesh.position.set(0, 1.46, 0.36);
    rightWeaponPivot.add(weaponGlowMesh);
  } else if (kind === 'boss_poloz') {
    radius = UNIT_STATS[kind].radius;
    barY = 4.15;

    const serpentCoils = new THREE.Mesh(getPolozSerpentTailGeo(), mats.obsidian);
    serpentCoils.castShadow = true;
    bodyGroup.add(serpentCoils);
    for (let plate = 0; plate < 6; plate++) {
      const a = (plate / 6) * Math.PI * 1.8;
      const dorsalSpire = addDetail(new THREE.Mesh(getConeGeo(0.075, 0.34, 5), mats.gold));
      dorsalSpire.position.set(Math.cos(a) * 0.74, 0.34, Math.sin(a) * 0.74);
      bodyGroup.add(dorsalSpire);
    }

    tailGroup = new THREE.Group();
    tailGroup.position.set(0.86, 0.24, -0.78);
    const rattle = new THREE.Mesh(getConeGeo(0.14, 0.52, 6), mats.gold);
    rattle.rotation.x = -Math.PI * 0.32;
    tailGroup.add(rattle);
    bodyGroup.add(tailGroup);

    torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.96, 0.06);
    bodyGroup.add(torsoGroup);

    const chestCollar = new THREE.Mesh(getCylGeo(0.36, 0.3, 0.94, 12), mats.amberGem);
    chestCollar.position.y = 0.44;
    chestCollar.castShadow = true;
    torsoGroup.add(chestCollar);

    for (const sx of [-1, 1]) {
      const hoodWing = new THREE.Group();
      hoodWing.position.set(sx * 0.22, 0.78, -0.08);
      const hoodPlate = new THREE.Mesh(getPolozHoodGeo(), mats.obsidian);
      hoodPlate.scale.set(sx, 1, 1);
      hoodPlate.position.set(sx * 0.26, 0.08, -0.02);
      hoodPlate.castShadow = true;
      hoodWing.add(hoodPlate);
      const hoodTrim = addDetail(new THREE.Mesh(getConeGeo(0.05, 0.46, 5), mats.gold));
      hoodTrim.position.set(sx * 0.44, 0.34, 0);
      hoodTrim.rotation.z = -sx * 0.35;
      hoodWing.add(hoodTrim);
      torsoGroup.add(hoodWing);
      if (sx < 0) leftWing = hoodWing;
      else rightWing = hoodWing;
    }

    headGroup = new THREE.Group();
    headGroup.position.set(0, 1.08, 0.14);
    torsoGroup.add(headGroup);
    const drakeHead = new THREE.Mesh(getDodecaGeo(0.26, 0), mats.obsidian);
    drakeHead.scale.set(1.02, 0.88, 1.38);
    drakeHead.castShadow = true;
    headGroup.add(drakeHead);
    jawGroup = new THREE.Group();
    jawGroup.position.set(0, -0.1, 0.1);
    headGroup.add(jawGroup);
    const drakeJaw = new THREE.Mesh(getBoxGeo(0.2, 0.09, 0.32), mats.obsidian);
    drakeJaw.position.set(0, -0.04, 0.12);
    jawGroup.add(drakeJaw);
    for (const fx of [-0.07, 0.07]) {
      const fang = addDetail(new THREE.Mesh(getConeGeo(0.022, 0.12, 4), mats.bone));
      fang.position.set(fx, -0.04, 0.26);
      fang.rotation.x = Math.PI;
      headGroup.add(fang);
    }

    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(_sharedEyeGeo, mats.emberCore);
      eye.scale.setScalar(1.4);
      eye.position.set(sx * 0.11, 0.05, 0.28);
      headGroup.add(eye);
      if (sx < 0) eyePupilLeft = eye;
      else eyePupilRight = eye;
    }
    for (let c = -2; c <= 2; c++) {
      const spire = new THREE.Mesh(getConeGeo(0.06, 0.38 + (2 - Math.abs(c)) * 0.1, 5), mats.gold);
      spire.position.set(c * 0.1, 0.28, -0.02);
      spire.rotation.z = -c * 0.24;
      headGroup.add(spire);
    }

    rightArm.position.set(0.44, 0.72, 0);
    leftArm.position.set(-0.44, 0.72, 0);
    torsoGroup.add(rightArm);
    torsoGroup.add(leftArm);
    rightForearm = new THREE.Group();
    rightForearm.position.set(0, -0.28, 0.06);
    rightArm.add(rightForearm);
    leftForearm = new THREE.Group();
    leftForearm.position.set(0, -0.28, 0.06);
    leftArm.add(leftForearm);

    rightFingers = attachArticulatedHand(rightForearm, mats, addDetail, mats.obsidian, mats.gold, [0, -0.05, 0.16], 1, 1.1);
    leftFingers = attachArticulatedHand(leftForearm, mats, addDetail, mats.obsidian, mats.gold, [0, -0.05, 0.16], -1, 1.1);

    rightWeaponPivot = new THREE.Group();
    rightWeaponPivot.position.set(0, -0.05, 0.16);
    rightForearm.add(rightWeaponPivot);
    const scepter = new THREE.Mesh(getCylGeo(0.04, 0.05, 2.1, 8), mats.obsidian);
    scepter.position.set(0, 0.4, 0.12);
    scepter.rotation.x = 0.26;
    rightWeaponPivot.add(scepter);
    weaponGlowMesh = new THREE.Mesh(getOctaGeo(0.24, 0), mats.emberCore);
    weaponGlowMesh.position.set(0, 1.48, 0.4);
    rightWeaponPivot.add(weaponGlowMesh);
  } else if (
    kind === 'navka' ||
    kind === 'kostnoy_griden' ||
    kind === 'poludennitsa' ||
    kind === 'zhevka' ||
    kind === 'mavka' ||
    kind === 'chernava' ||
    kind === 'kikimora' ||
    kind === 'koromyslo'
  ) {
    const scale =
      kind === 'koromyslo'
        ? 1.38
        : kind === 'kostnoy_griden'
          ? 1.08
          : 0.94;
    radius = UNIT_STATS[kind].radius;
    barY = kind === 'koromyslo' ? 3.2 : 2.18;

    const isFloating = kind === 'poludennitsa' || kind === 'mavka';

    if (!isFloating) {
      leftLeg = new THREE.Group();
      leftLeg.position.set(-0.16 * scale, 0.68 * scale, 0);
      rightLeg = new THREE.Group();
      rightLeg.position.set(0.16 * scale, 0.68 * scale, 0);
      const lMat = kind === 'kostnoy_griden' ? mats.bone : mats.navFlesh;
      for (const [leg, sideSign] of [[leftLeg, -1], [rightLeg, 1]] as const) {
        const thigh = new THREE.Mesh(getCylGeo(0.1 * scale, 0.08 * scale, 0.34 * scale, 8), lMat);
        thigh.position.y = -0.16 * scale;
        leg.add(thigh);
        const shinPivot = new THREE.Group();
        shinPivot.position.y = -0.32 * scale;
        leg.add(shinPivot);
        if (sideSign < 0) leftShin = shinPivot;
        else rightShin = shinPivot;
        const shin = new THREE.Mesh(getCylGeo(0.075 * scale, 0.055 * scale, 0.34 * scale, 8), mats.darkIron);
        shin.position.y = -0.17 * scale;
        shinPivot.add(shin);

        const footPivot = new THREE.Group();
        footPivot.position.set(0, -0.34 * scale, 0);
        shinPivot.add(footPivot);
        if (sideSign < 0) leftFoot = footPivot;
        else rightFoot = footPivot;
        const sole = new THREE.Mesh(getBoxGeo(0.13 * scale, 0.05 * scale, 0.24 * scale), mats.darkIron);
        sole.position.set(0, -0.025 * scale, 0.04 * scale);
        footPivot.add(sole);

        bodyGroup.add(leg);
      }
    }

    torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.68 * scale, 0);
    bodyGroup.add(torsoGroup);

    const robeOrArmorMat =
      kind === 'poludennitsa'
        ? mats.moonSilver
        : kind === 'mavka'
          ? mats.cloakGreen
          : kind === 'kostnoy_griden'
            ? mats.navArmor
            : mats.navCloth;

    if (isFloating) {
      const shroud = new THREE.Mesh(getConeGeo(0.38 * scale, 1.35 * scale, 10), robeOrArmorMat);
      shroud.position.y = 0.06 * scale;
      shroud.castShadow = true;
      torsoGroup.add(shroud);
      for (const sx of [-1, 1]) {
        const wispPivot = new THREE.Group();
        wispPivot.position.set(sx * 0.24 * scale, 0.45 * scale, -0.06);
        const wisp = new THREE.Mesh(getBoxGeo(0.45 * scale, 0.04, 0.26 * scale), mats.spiritBlue);
        wisp.position.x = sx * 0.22 * scale;
        wispPivot.add(wisp);
        torsoGroup.add(wispPivot);
        if (sx < 0) leftWing = wispPivot;
        else rightWing = wispPivot;
      }
    } else {
      const chest = new THREE.Mesh(getCylGeo(0.28 * scale, 0.22 * scale, 0.68 * scale, 9), robeOrArmorMat);
      chest.position.y = 0.28 * scale;
      chest.castShadow = true;
      torsoGroup.add(chest);
    }

    if (kind === 'koromyslo') {
      const yoke = new THREE.Mesh(getBoxGeo(2.2, 0.14, 0.18), mats.oak);
      yoke.position.set(0, 0.72 * scale, 0);
      yoke.castShadow = true;
      torsoGroup.add(yoke);
      for (const sx of [-1.02, 1.02]) {
        const chain = addDetail(new THREE.Mesh(getCylGeo(0.025, 0.025, 0.38, 6), mats.darkIron));
        chain.position.set(sx, 0.54 * scale, 0);
        torsoGroup.add(chain);
        const pot = new THREE.Mesh(getDodecaGeo(0.26, 0), mats.darkIron);
        pot.position.set(sx, 0.35 * scale, 0);
        torsoGroup.add(pot);
        const potGlow = addDetail(new THREE.Mesh(getTorusGeo(0.19, 0.03, 5, 10), mats.navGlow));
        potGlow.rotation.x = Math.PI / 2;
        potGlow.position.set(sx, 0.42 * scale, 0);
        torsoGroup.add(potGlow);
      }
    } else if (kind === 'kostnoy_griden') {
      for (const sx of [-1, 1]) {
        const bonePauldron = addDetail(new THREE.Mesh(getConeGeo(0.16, 0.28, 6), mats.bone));
        bonePauldron.position.set(sx * 0.34, 0.56 * scale, 0);
        bonePauldron.rotation.z = -sx * 0.6;
        torsoGroup.add(bonePauldron);
      }
    } else if (kind === 'kikimora') {
      const shawl = addDetail(new THREE.Mesh(getTorusGeo(0.26, 0.065, 6, 12), mats.cloakGreen));
      shawl.rotation.x = Math.PI / 2;
      shawl.position.set(0, 0.54 * scale, 0);
      torsoGroup.add(shawl);
    }

    headGroup = new THREE.Group();
    headGroup.position.set(0, 0.78 * scale, 0.04 * scale);
    torsoGroup.add(headGroup);
    const skullMat = kind === 'kostnoy_griden' ? mats.bone : mats.navFlesh;
    const skull = new THREE.Mesh(getDodecaGeo(0.165 * scale, 0), skullMat);
    headGroup.add(skull);
    const eyeMat = mats.navGlow;

    jawGroup = new THREE.Group();
    jawGroup.position.set(0, -0.065 * scale, 0.05 * scale);
    headGroup.add(jawGroup);
    const lowerJaw = new THREE.Mesh(getBoxGeo(0.11 * scale, 0.055 * scale, 0.12 * scale), skullMat);
    lowerJaw.position.set(0, -0.025 * scale, 0.05 * scale);
    jawGroup.add(lowerJaw);

    upperLip = addDetail(new THREE.Mesh(getBoxGeo(0.085 * scale, 0.016 * scale, 0.026 * scale), mats.darkIron));
    upperLip.position.set(0, -0.05 * scale, 0.142 * scale);
    upperLip.userData.baseY = upperLip.position.y;
    headGroup.add(upperLip);

    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(_sharedEyeGeo, eyeMat);
      eye.scale.setScalar(scale * 0.9);
      eye.position.set(sx * 0.06 * scale, 0.03 * scale, 0.14 * scale);
      eye.userData.baseX = eye.position.x;
      eye.userData.baseY = eye.position.y;
      eye.userData.baseZ = eye.position.z;
      headGroup.add(eye);
      if (sx < 0) eyePupilLeft = eye;
      else eyePupilRight = eye;

      const lid = addDetail(new THREE.Mesh(getBoxGeo(0.036 * scale, 0.014 * scale, 0.03 * scale), skullMat));
      lid.position.set(sx * 0.06 * scale, 0.048 * scale, 0.146 * scale);
      lid.userData.openY = 0.048 * scale;
      lid.userData.closedY = 0.026 * scale;
      headGroup.add(lid);
      if (sx < 0) eyelidLeft = lid;
      else eyelidRight = lid;

      const brow = addDetail(new THREE.Mesh(getBoxGeo(0.052 * scale, 0.015 * scale, 0.024 * scale), robeOrArmorMat));
      brow.position.set(sx * 0.06 * scale, 0.064 * scale, 0.146 * scale);
      brow.rotation.z = sx > 0 ? 0.24 : -0.24;
      brow.userData.baseY = brow.position.y;
      brow.userData.baseRotZ = brow.rotation.z;
      headGroup.add(brow);
      if (sx < 0) browLeft = brow;
      else browRight = brow;
    }

    if (kind === 'poludennitsa') {
      const halo = new THREE.Mesh(getTorusGeo(0.26, 0.03, 6, 14), mats.gold);
      halo.position.set(0, 0.14, -0.06);
      headGroup.add(halo);
      for (let sp = 0; sp < 5; sp++) {
        const a = -0.9 + (sp / 4) * 1.8;
        const ray = addDetail(new THREE.Mesh(getConeGeo(0.025, 0.18, 4), mats.gold));
        ray.position.set(Math.sin(a) * 0.32, 0.14 + Math.cos(a) * 0.32, -0.06);
        ray.rotation.z = -a;
        headGroup.add(ray);
      }
    } else if (kind === 'mavka') {
      const wreath = addDetail(new THREE.Mesh(getTorusGeo(0.18, 0.028, 5, 12), mats.cloakGreen));
      wreath.rotation.x = Math.PI / 2 - 0.15;
      wreath.position.set(0, 0.12, 0);
      headGroup.add(wreath);
    }

    rightArm.position.set(0.32 * scale, 0.52 * scale, 0);
    leftArm.position.set(-0.32 * scale, 0.52 * scale, 0);
    torsoGroup.add(rightArm);
    torsoGroup.add(leftArm);
    rightForearm = new THREE.Group();
    rightForearm.position.set(0, -0.2 * scale, 0.04);
    rightArm.add(rightForearm);
    leftForearm = new THREE.Group();
    leftForearm.position.set(0, -0.2 * scale, 0.04);
    leftArm.add(leftForearm);

    rightFingers = attachArticulatedHand(
      rightForearm,
      mats,
      addDetail,
      skullMat,
      mats.darkIron,
      [0, -0.04 * scale, 0.12 * scale],
      1,
      0.86 * scale,
    );
    leftFingers = attachArticulatedHand(
      leftForearm,
      mats,
      addDetail,
      skullMat,
      mats.darkIron,
      [0, -0.04 * scale, 0.12 * scale],
      -1,
      0.84 * scale,
    );

    rightWeaponPivot = new THREE.Group();
    rightWeaponPivot.position.set(0, -0.04 * scale, 0.12 * scale);
    rightForearm.add(rightWeaponPivot);
    if (kind === 'kostnoy_griden') {
      leftShieldPivot = new THREE.Group();
      leftShieldPivot.position.set(-0.08, 0.02, 0.18);
      leftForearm.add(leftShieldPivot);
      const towerShield = new THREE.Mesh(getBoxGeo(0.42, 0.92, 0.08), mats.bone);
      towerShield.castShadow = true;
      leftShieldPivot.add(towerShield);
      const shieldBoss = addDetail(new THREE.Mesh(getSphereGeo(0.09, 8, 6), mats.darkIron));
      shieldBoss.scale.set(1, 1, 0.55);
      shieldBoss.position.set(0, 0.06, 0.05);
      leftShieldPivot.add(shieldBoss);
      const axeHaft = new THREE.Mesh(getCylGeo(0.024, 0.028, 0.85, 7), mats.darkIron);
      axeHaft.position.set(0, 0.2, 0.14);
      axeHaft.rotation.x = 0.7;
      rightWeaponPivot.add(axeHaft);
      const cleaver = new THREE.Mesh(getP3CleaverBladeGeo(), mats.darkIron);
      cleaver.position.set(0, 0.44, 0.34);
      cleaver.rotation.y = Math.PI / 2;
      cleaver.rotation.z = -0.7;
      rightWeaponPivot.add(cleaver);
    } else if (kind === 'zhevka') {
      const pike = new THREE.Mesh(getCylGeo(0.025, 0.035, 1.85, 7), mats.bone);
      pike.position.set(0, 0.3, 0.16);
      pike.rotation.x = Math.PI * 0.36;
      rightWeaponPivot.add(pike);
      const spearTip = addDetail(new THREE.Mesh(getConeGeo(0.075, 0.3, 4), mats.darkIron));
      spearTip.position.set(0, 0.72, 1.02);
      spearTip.rotation.x = Math.PI * 0.36;
      rightWeaponPivot.add(spearTip);
    } else if (kind === 'chernava') {
      const staff = new THREE.Mesh(getCylGeo(0.038 * scale, 0.048 * scale, 1.5 * scale, 8), mats.obsidian);
      staff.position.set(0, 0.3 * scale, 0.1);
      staff.rotation.x = 0.28;
      rightWeaponPivot.add(staff);
      const hornFork = addDetail(new THREE.Mesh(getTorusGeo(0.16 * scale, 0.022, 5, 10, Math.PI * 1.15), mats.bone));
      hornFork.position.set(0, 1.05 * scale, 0.32 * scale);
      hornFork.rotation.z = -Math.PI * 0.08;
      rightWeaponPivot.add(hornFork);
      weaponGlowMesh = new THREE.Mesh(getOctaGeo(0.14 * scale, 0), eyeMat);
      weaponGlowMesh.position.set(0, 1.05 * scale, 0.32 * scale);
      rightWeaponPivot.add(weaponGlowMesh);
    } else {
      const haft = new THREE.Mesh(getCylGeo(0.022, 0.026, 0.72 * scale, 7), mats.oak);
      haft.position.set(0, 0.16 * scale, 0.14 * scale);
      haft.rotation.x = 0.72;
      rightWeaponPivot.add(haft);
      const sickle = new THREE.Mesh(getP3SickleBladeGeo(), kind === 'poludennitsa' ? mats.gold : mats.darkIron);
      sickle.position.set(0, 0.44 * scale, 0.36 * scale);
      sickle.rotation.y = Math.PI / 2;
      rightWeaponPivot.add(sickle);
    }
  }

  const shadowCasters: THREE.Mesh[] = [];
  bodyGroup.traverse((o) => {
    if (o instanceof THREE.Mesh && o.castShadow) shadowCasters.push(o);
  });

  const shadowDisc = addShadowDisc(root, mats, radius);
  const hud = addSelectionAndHp(root, mats, radius, barY, isEnemy);
  return {
    root,
    bodyGroup,
    torsoGroup,
    leftLeg,
    rightLeg,
    leftShin,
    rightShin,
    leftFoot,
    rightFoot,
    rightArm,
    leftArm,
    rightForearm,
    leftForearm,
    rightFingers,
    leftFingers,
    rightWeaponPivot,
    leftShieldPivot,
    leftWing,
    rightWing,
    drawnArrowMesh,
    tailGroup,
    headGroup,
    jawGroup,
    eyePupilLeft,
    eyePupilRight,
    eyelidLeft,
    eyelidRight,
    browLeft,
    browRight,
    upperLip,
    bowStringMesh,
    cloakMesh,
    cloakCloth,
    weaponGlowMesh,
    shadowDisc,
    carryMesh,
    veteranMesh,
    detailMeshes: detailMeshes.length > 0 ? detailMeshes : undefined,
    shadowCasters,
    isQuadruped,
    animState: {
      facing: 0,
      turnVel: 0,
      blinkTimer: Math.random() * 2.5,
      nextBlinkAt: 2.2 + Math.random() * 3.2,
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
    },
    ...hud,
  };
}

function buildScaffoldOakGeo(scafR: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const corners: Array<{ x: number; z: number; a: number }> = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    corners.push({ x: Math.cos(a) * scafR, z: Math.sin(a) * scafR, a });
  }

  // Sculpted corner posts (footed shoe + notched collar + tapered sharpened stake top)
  const postProfile = [
    new THREE.Vector2(0.145, 0.0),
    new THREE.Vector2(0.135, 0.14),
    new THREE.Vector2(0.102, 0.26),
    new THREE.Vector2(0.092, 1.85),
    new THREE.Vector2(0.108, 1.96),
    new THREE.Vector2(0.088, 2.08),
    new THREE.Vector2(0.084, 3.05),
    new THREE.Vector2(0.052, 3.24),
    new THREE.Vector2(0.008, 3.42),
  ];
  for (let i = 0; i < 4; i++) {
    const c = corners[i];
    const post = new THREE.LatheGeometry(postProfile, 9);
    post.translate(c.x, 0, c.z);
    parts.push(post);

    // Angled outrigger base foot brace outward from each corner
    const nx = Math.cos(c.a);
    const nz = Math.sin(c.a);
    const strutCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(c.x + nx * 0.42, 0.04, c.z + nz * 0.42),
      new THREE.Vector3(c.x + nx * 0.24, 0.42, c.z + nz * 0.24),
      new THREE.Vector3(c.x, 0.88, c.z),
    ]);
    parts.push(new THREE.TubeGeometry(strutCurve, 8, 0.048, 6, false));

    // Bowed diagonal X-braces between adjacent corners
    const next = corners[(i + 1) % 4];
    const mx = (c.x + next.x) * 0.5;
    const mz = (c.z + next.z) * 0.5;
    const outX = mx * 0.06;
    const outZ = mz * 0.06;
    const braceA = new THREE.CatmullRomCurve3([
      new THREE.Vector3(c.x, 0.34, c.z),
      new THREE.Vector3(mx + outX, 1.24, mz + outZ),
      new THREE.Vector3(next.x, 2.06, next.z),
    ]);
    parts.push(new THREE.TubeGeometry(braceA, 10, 0.042, 6, false));

    const braceB = new THREE.CatmullRomCurve3([
      new THREE.Vector3(next.x, 0.34, next.z),
      new THREE.Vector3(mx - outX * 0.4, 1.22, mz - outZ * 0.4),
      new THREE.Vector3(c.x, 2.06, c.z),
    ]);
    parts.push(new THREE.TubeGeometry(braceB, 10, 0.042, 6, false));
  }

  // Leaning carpenter ladder along bay 0 (facing camera front-right)
  const c0 = corners[0];
  const c1 = corners[1];
  const bx = (c0.x + c1.x) * 0.5;
  const bz = (c0.z + c1.z) * 0.5;
  const tx = c1.x - c0.x;
  const tz = c1.z - c0.z;
  const bayLen = Math.hypot(tx, tz) || 1;
  const ux = tx / bayLen;
  const uz = tz / bayLen;
  const outNormLen = Math.hypot(bx, bz) || 1;
  const ox = bx / outNormLen;
  const oz = bz / outNormLen;

  for (const side of [-0.24, 0.24]) {
    const stileCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(bx + ux * side + ox * 0.88, 0.02, bz + uz * side + oz * 0.88),
      new THREE.Vector3(bx + ux * side + ox * 0.54, 1.22, bz + uz * side + oz * 0.54),
      new THREE.Vector3(bx + ux * side + ox * 0.16, 2.55, bz + uz * side + oz * 0.16),
    ]);
    parts.push(new THREE.TubeGeometry(stileCurve, 10, 0.036, 6, false));
  }
  for (let r = 0; r < 6; r++) {
    const t = 0.14 + (r / 5) * 0.78;
    const ry = 0.02 + t * 2.48;
    const ro = 0.88 - t * 0.7;
    const rungCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(bx - ux * 0.25 + ox * ro, ry, bz - uz * 0.25 + oz * ro),
      new THREE.Vector3(bx + ox * ro, ry + 0.012, bz + oz * ro),
      new THREE.Vector3(bx + ux * 0.25 + ox * ro, ry, bz + uz * 0.25 + oz * ro),
    ]);
    parts.push(new THREE.TubeGeometry(rungCurve, 6, 0.026, 5, false));
  }

  return mergeSculptedPartsTextured(parts);
}

function buildScaffoldTimberGeo(scafR: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const corners: Array<{ x: number; z: number }> = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    corners.push({ x: Math.cos(a) * scafR, z: Math.sin(a) * scafR });
  }

  for (let i = 0; i < 4; i++) {
    const c = corners[i];
    const next = corners[(i + 1) % 4];
    const dx = next.x - c.x;
    const dz = next.z - c.z;
    const bayLen = Math.hypot(dx, dz) + 0.28;
    const yaw = -Math.atan2(dz, dx);
    const mx = (c.x + next.x) * 0.5;
    const mz = (c.z + next.z) * 0.5;

    // Upper ledger beam and top safety guardrail (beveled extruded timber)
    for (const [yPos, hHalf] of [
      [2.04, 0.068],
      [2.82, 0.044],
      [0.44, 0.05],
    ] as const) {
      const beamShape = new THREE.Shape();
      beamShape.moveTo(-bayLen * 0.5, -hHalf);
      beamShape.lineTo(bayLen * 0.5, -hHalf);
      beamShape.lineTo(bayLen * 0.5, hHalf);
      beamShape.lineTo(-bayLen * 0.5, hHalf);
      beamShape.closePath();
      const beam = new THREE.ExtrudeGeometry(beamShape, {
        depth: 0.11,
        bevelEnabled: true,
        bevelThickness: 0.018,
        bevelSize: 0.016,
        bevelSegments: 2,
      });
      beam.translate(0, 0, -0.055);
      beam.rotateY(yaw);
      beam.translate(mx, yPos, mz);
      parts.push(beam);
    }

    // Catwalk 3-plank carpenter deck on bays 0 and 1
    if (i < 2) {
      const normLen = Math.hypot(mx, mz) || 1;
      const nx = mx / normLen;
      const nz = mz / normLen;
      const plankLen = Math.hypot(dx, dz) + 0.36;
      for (let p = 0; p < 3; p++) {
        const offsetOut = -0.14 + p * 0.15;
        const pShape = new THREE.Shape();
        pShape.moveTo(-plankLen * 0.5, -0.022);
        pShape.lineTo(plankLen * 0.5, -0.022);
        pShape.lineTo(plankLen * 0.5, 0.022);
        pShape.lineTo(-plankLen * 0.5, 0.022);
        pShape.closePath();
        const plank = new THREE.ExtrudeGeometry(pShape, {
          depth: 0.125,
          bevelEnabled: true,
          bevelThickness: 0.01,
          bevelSize: 0.01,
          bevelSegments: 1,
        });
        plank.translate(0, 0, -0.0625);
        plank.rotateY(yaw);
        plank.translate(mx + nx * offsetOut, 2.135 + (p % 2) * 0.008, mz + nz * offsetOut);
        parts.push(plank);
      }
    }
  }

  return mergeSculptedPartsTextured(parts);
}

function buildScaffoldLashingsGeo(scafR: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const corners: Array<{ x: number; z: number }> = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    corners.push({ x: Math.cos(a) * scafR, z: Math.sin(a) * scafR });
  }

  for (let i = 0; i < 4; i++) {
    const c = corners[i];
    // Double-wrap rope bindings at ledger joints & upper rail
    for (const yPos of [0.44, 2.04, 2.82]) {
      const collarA = new THREE.TorusGeometry(0.122, 0.024, 6, 12);
      collarA.rotateX(Math.PI / 2 + 0.26);
      collarA.rotateZ(0.22);
      collarA.translate(c.x, yPos, c.z);
      parts.push(collarA);

      const collarB = new THREE.TorusGeometry(0.122, 0.022, 6, 12);
      collarB.rotateX(Math.PI / 2 - 0.26);
      collarB.rotateZ(-0.22);
      collarB.translate(c.x, yPos + 0.03, c.z);
      parts.push(collarB);
    }

    // Center X-brace lashing knot
    const next = corners[(i + 1) % 4];
    const mx = (c.x + next.x) * 0.5;
    const mz = (c.z + next.z) * 0.5;
    const yaw = -Math.atan2(next.z - c.z, next.x - c.x);
    const knot = new THREE.TorusGeometry(0.068, 0.022, 6, 10);
    knot.rotateY(yaw);
    knot.translate(mx * 1.02, 1.22, mz * 1.02);
    parts.push(knot);
  }

  return mergeSculptedPartsTextured(parts);
}

export function buildBuildingMesh(
  kind: BuildingKind,
  mats: MaterialPalette,
  textures: GameTextureSet,
  factionOverride?: Faction,
): {
  root: THREE.Group;
  structureGroup: THREE.Group;
  scaffoldGroup: THREE.Group;
  selectionRing: THREE.Mesh;
  hpBg: THREE.Mesh;
  hpFill: THREE.Mesh;
  flameMesh?: THREE.Group | THREE.Mesh;
  orbitShards?: THREE.Group;
} {
  const root = new THREE.Group();
  const structureGroup = new THREE.Group();
  root.add(structureGroup);
  const scaffoldGroup = new THREE.Group();
  scaffoldGroup.visible = false;
  root.add(scaffoldGroup);

  const isEnemy = factionOverride
    ? factionOverride === 'nav'
    : kind === 'monolith' ||
      kind === 'kurgan' ||
      kind === 'taint_patch' ||
      kind === 'banner_mokosh';
  let radius = 2.6;
  let barY = 5.4;
  let flameMesh: THREE.Group | THREE.Mesh | undefined;
  let orbitShards: THREE.Group | undefined;

  if (kind === 'detinets') {
    radius = 3.2;
    barY = 6.4;
    addCourtyardDecal(root, mats.courtyardDecalMat, 5.2);

    const stoneBase = new THREE.Mesh(getCylGeo(3.15, 3.55, 0.85, 8), mats.stone);
    stoneBase.position.y = 0.42;
    stoneBase.castShadow = true;
    stoneBase.receiveShadow = true;
    structureGroup.add(stoneBase);
    const baseCornice = new THREE.Mesh(getTorusGeo(3.22, 0.14, 6, 8), mats.stone);
    baseCornice.rotation.x = Math.PI / 2;
    baseCornice.rotation.z = Math.PI / 8;
    baseCornice.position.y = 0.82;
    structureGroup.add(baseCornice);

    const logKeep = new THREE.Mesh(getCylGeo(2.35, 2.55, 2.45, 8), mats.timber);
    logKeep.position.y = 1.95;
    logKeep.castShadow = true;
    logKeep.receiveShadow = true;
    structureGroup.add(logKeep);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const beam = new THREE.Mesh(getCylGeo(0.13, 0.13, 2.4, 6), mats.oak);
      beam.position.set(Math.cos(a) * 2.42, 1.95, Math.sin(a) * 2.42);
      beam.castShadow = true;
      structureGroup.add(beam);
    }

    const lowerRoof = new THREE.Mesh(getConeGeo(3.1, 1.38, 8), mats.roofSlate);
    lowerRoof.position.y = 3.72;
    lowerRoof.castShadow = true;
    structureGroup.add(lowerRoof);

    const upperRoof = new THREE.Mesh(getConeGeo(1.75, 1.48, 8), mats.roofSlate);
    upperRoof.position.y = 4.68;
    upperRoof.castShadow = true;
    structureGroup.add(upperRoof);

    const spire = new THREE.Mesh(getConeGeo(0.22, 0.95, 8), mats.gold);
    spire.position.y = 5.78;
    structureGroup.add(spire);
    const spireOrb = new THREE.Mesh(getSphereGeo(0.2, 8, 8), mats.gold);
    spireOrb.position.y = 5.36;
    structureGroup.add(spireOrb);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.35;
      const win = new THREE.Mesh(getBoxGeo(0.42, 0.52, 0.14), mats.hearthWindow);
      win.position.set(Math.cos(a) * 2.4, 2.15, Math.sin(a) * 2.4);
      win.rotation.y = -a + Math.PI / 2;
      structureGroup.add(win);
    }

    const chimney = new THREE.Mesh(getBoxGeo(0.68, 2.2, 0.68), mats.stone);
    chimney.position.set(-1.3, 3.9, -1.1);
    chimney.castShadow = true;
    structureGroup.add(chimney);

    const turret = new THREE.Mesh(getCylGeo(0.76, 0.88, 3.5, 8), mats.timber);
    turret.position.set(1.9, 2.15, -1.4);
    turret.castShadow = true;
    structureGroup.add(turret);

    const turretRoof = new THREE.Mesh(getConeGeo(1.08, 1.35, 8), mats.roofSlate);
    turretRoof.position.set(1.9, 4.5, -1.4);
    turretRoof.castShadow = true;
    structureGroup.add(turretRoof);
    const turretFinial = new THREE.Mesh(getConeGeo(0.14, 0.48, 6), mats.gold);
    turretFinial.position.set(1.9, 5.36, -1.4);
    structureGroup.add(turretFinial);

    const porch = new THREE.Mesh(getBoxGeo(1.6, 1.9, 1.3), mats.timber);
    porch.position.set(0, 1.35, 2.35);
    porch.castShadow = true;
    structureGroup.add(porch);
    const porchArch = new THREE.Mesh(getP3KokoshnikGableGeo(), mats.gold);
    porchArch.position.set(0, 2.26, 2.98);
    porchArch.scale.set(1.2, 1.1, 1);
    structureGroup.add(porchArch);

    const porchRoof = new THREE.Mesh(getConeGeo(1.3, 0.85, 4), mats.roofSlate);
    porchRoof.position.set(0, 2.7, 2.35);
    porchRoof.rotation.y = Math.PI / 4;
    structureGroup.add(porchRoof);

    const banner = new THREE.Mesh(getBoxGeo(0.75, 1.5, 0.06), mats.crimson);
    banner.position.set(-1.35, 2.55, 2.15);
    structureGroup.add(banner);

    const brazierBowl = new THREE.Mesh(getCylGeo(0.36, 0.22, 0.55, 8), mats.darkIron);
    brazierBowl.position.set(1.45, 1.05, 2.25);
    structureGroup.add(brazierBowl);

    flameMesh = makeVolumetricFire(mats, 1.0);
    flameMesh.position.set(1.45, 1.32, 2.25);
    structureGroup.add(flameMesh);
  } else if (kind === 'kazarma') {
    radius = 2.6;
    barY = 4.6;
    addCourtyardDecal(root, mats.courtyardDecalMat, 4.4);

    const base = new THREE.Mesh(getBoxGeo(4.5, 0.58, 3.7), mats.stone);
    base.position.y = 0.29;
    base.receiveShadow = true;
    structureGroup.add(base);

    const hall = new THREE.Mesh(getBoxGeo(3.95, 1.95, 3.15), mats.timber);
    hall.position.y = 1.48;
    hall.castShadow = true;
    hall.receiveShadow = true;
    structureGroup.add(hall);

    const roof = new THREE.Mesh(_sharedBarracksRoofGeo, mats.roofSlate);
    roof.position.y = 3.22;
    roof.castShadow = true;
    structureGroup.add(roof);

    const ridge = new THREE.Mesh(getCylGeo(0.14, 0.14, 4.4, 8), mats.oak);
    ridge.rotation.x = Math.PI / 2;
    ridge.position.y = 4.15;
    structureGroup.add(ridge);

    const konyokFinial = new THREE.Mesh(getConeGeo(0.16, 0.52, 6), mats.gold);
    konyokFinial.position.set(0, 4.42, 2.05);
    structureGroup.add(konyokFinial);

    for (const sx of [-1.1, 1.1]) {
      const sh = new THREE.Mesh(getCylGeo(0.36, 0.36, 0.06, 12), mats.shieldFace);
      sh.rotation.x = Math.PI / 2;
      sh.position.set(sx, 1.58, 1.62);
      structureGroup.add(sh);
    }

    const win = new THREE.Mesh(getBoxGeo(0.55, 0.55, 0.14), mats.hearthWindow);
    win.position.set(0, 1.65, 1.62);
    structureGroup.add(win);
    const frontGable = new THREE.Mesh(getP3KokoshnikGableGeo(), mats.oak);
    frontGable.position.set(0, 2.32, 1.64);
    frontGable.scale.set(1.3, 1.15, 1);
    structureGroup.add(frontGable);
    const weaponRack = new THREE.Mesh(getBoxGeo(0.95, 0.1, 0.22), mats.oak);
    weaponRack.position.set(-1.35, 1.02, 1.72);
    structureGroup.add(weaponRack);
    for (const spx of [-1.6, -1.35, -1.1]) {
      const spear = new THREE.Mesh(getCylGeo(0.025, 0.03, 1.35, 6), mats.iron);
      spear.position.set(spx, 1.12, 1.78);
      spear.rotation.x = -0.14;
      structureGroup.add(spear);
    }

    const anvil = new THREE.Mesh(getBoxGeo(0.68, 0.58, 0.45), mats.darkIron);
    anvil.position.set(2.25, 0.82, 1.1);
    anvil.castShadow = true;
    structureGroup.add(anvil);

    const forgePit = new THREE.Mesh(getCylGeo(0.48, 0.55, 0.45, 8), mats.stone);
    forgePit.position.set(2.15, 0.45, 0.2);
    structureGroup.add(forgePit);

    flameMesh = makeVolumetricFire(mats, 0.9);
    flameMesh.position.set(2.15, 0.68, 0.2);
    structureGroup.add(flameMesh);
  } else if (kind === 'kapishche') {
    radius = 2.2;
    barY = 4.7;
    addCourtyardDecal(root, mats.courtyardDecalMat, 3.8);

    const dais = new THREE.Mesh(getCylGeo(2.15, 2.45, 0.5, 12), mats.stone);
    dais.position.y = 0.25;
    dais.receiveShadow = true;
    structureGroup.add(dais);

    const idol = new THREE.Mesh(getBoxGeo(0.78, 3.2, 0.78), mats.timber);
    idol.position.y = 1.95;
    idol.castShadow = true;
    structureGroup.add(idol);

    const idolSunWheel = new THREE.Mesh(getTorusGeo(0.48, 0.055, 6, 12), mats.gold);
    idolSunWheel.position.set(0, 2.72, 0.42);
    structureGroup.add(idolSunWheel);
    const idolRune = new THREE.Mesh(getOctaGeo(0.16, 0), mats.runeCyan);
    idolRune.position.set(0, 2.72, 0.42);
    structureGroup.add(idolRune);

    const cap = new THREE.Mesh(getConeGeo(0.75, 0.68, 4), mats.gold);
    cap.position.y = 3.82;
    cap.rotation.y = Math.PI / 4;
    structureGroup.add(cap);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const menhir = new THREE.Mesh(getBoxGeo(0.46, 1.5, 0.36), mats.stone);
      menhir.position.set(Math.cos(a) * 1.58, 0.92, Math.sin(a) * 1.58);
      menhir.rotation.y = -a;
      menhir.castShadow = true;
      structureGroup.add(menhir);
    }

    const altarBowl = new THREE.Mesh(getCylGeo(0.42, 0.28, 0.55, 8), mats.darkIron);
    altarBowl.position.set(0, 0.72, 1.18);
    structureGroup.add(altarBowl);
    const altarRim = new THREE.Mesh(getTorusGeo(0.42, 0.045, 6, 10), mats.gold);
    altarRim.rotation.x = Math.PI / 2;
    altarRim.position.set(0, 0.98, 1.18);
    structureGroup.add(altarRim);

    flameMesh = makeVolumetricFire(mats, 0.85);
    flameMesh.position.set(0, 0.98, 1.18);
    structureGroup.add(flameMesh);
  } else if (kind === 'trapeznaya') {
    radius = 2.2;
    barY = 4.3;
    addCourtyardDecal(root, mats.courtyardDecalMat, 4.0);

    const base = new THREE.Mesh(getBoxGeo(4.1, 0.48, 3.3), mats.stone);
    base.position.y = 0.24;
    base.receiveShadow = true;
    structureGroup.add(base);

    const hall = new THREE.Mesh(getBoxGeo(3.65, 1.75, 2.85), mats.timber);
    hall.position.y = 1.32;
    hall.castShadow = true;
    hall.receiveShadow = true;
    structureGroup.add(hall);

    const roof = new THREE.Mesh(getConeGeo(2.85, 1.4, 4), mats.roofSlate);
    roof.position.y = 2.88;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    structureGroup.add(roof);

    const chimney = new THREE.Mesh(getBoxGeo(0.54, 1.4, 0.54), mats.stone);
    chimney.position.set(-0.95, 2.9, -0.75);
    chimney.castShadow = true;
    structureGroup.add(chimney);

    const winL = new THREE.Mesh(getBoxGeo(0.55, 0.48, 0.14), mats.hearthWindow);
    winL.position.set(-0.85, 1.42, 1.46);
    structureGroup.add(winL);

    const winR = new THREE.Mesh(getBoxGeo(0.55, 0.48, 0.14), mats.hearthWindow);
    winR.position.set(0.85, 1.42, 1.46);
    structureGroup.add(winR);
    const doorArch = new THREE.Mesh(getP3KokoshnikGableGeo(), mats.oak);
    doorArch.position.set(0, 1.82, 1.48);
    structureGroup.add(doorArch);
    const feastTable = new THREE.Mesh(getBoxGeo(1.35, 0.14, 0.62), mats.timber);
    feastTable.position.set(-0.85, 0.68, 1.95);
    structureGroup.add(feastTable);

    const cauldron = new THREE.Mesh(getCylGeo(0.38, 0.26, 0.42, 8), mats.darkIron);
    cauldron.position.set(1.65, 0.65, 1.05);
    structureGroup.add(cauldron);

    flameMesh = makeVolumetricFire(mats, 0.72);
    flameMesh.position.set(1.65, 0.45, 1.05);
    structureGroup.add(flameMesh);
  } else if (kind === 'ambar') {
    radius = 2.0;
    barY = 4.0;
    addCourtyardDecal(root, mats.courtyardDecalMat, 3.6);

    for (const px of [-1.25, 1.25]) {
      for (const pz of [-0.95, 0.95]) {
        const pier = new THREE.Mesh(getCylGeo(0.24, 0.28, 0.52, 7), mats.stone);
        pier.position.set(px, 0.26, pz);
        pier.castShadow = true;
        structureGroup.add(pier);
      }
    }

    const deck = new THREE.Mesh(getBoxGeo(3.45, 0.18, 2.75), mats.oak);
    deck.position.y = 0.58;
    deck.castShadow = true;
    structureGroup.add(deck);
    const ramp = new THREE.Mesh(getBoxGeo(1.15, 0.14, 0.95), mats.oak);
    ramp.position.set(0, 0.34, 1.72);
    ramp.rotation.x = 0.42;
    structureGroup.add(ramp);

    const storehouse = new THREE.Mesh(getBoxGeo(3.15, 1.65, 2.45), mats.timber);
    storehouse.position.y = 1.48;
    storehouse.castShadow = true;
    storehouse.receiveShadow = true;
    structureGroup.add(storehouse);

    const roof = new THREE.Mesh(getConeGeo(2.65, 1.32, 4), mats.roofSlate);
    roof.position.y = 2.94;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    structureGroup.add(roof);
    const roofFinial = new THREE.Mesh(getConeGeo(0.16, 0.46, 6), mats.gold);
    roofFinial.position.y = 3.75;
    structureGroup.add(roofFinial);

    const grainEmblem = new THREE.Mesh(getTorusGeo(0.28, 0.055, 6, 12), mats.gold);
    grainEmblem.position.set(0, 1.75, 1.26);
    structureGroup.add(grainEmblem);

    for (const bx of [-0.95, 0.95]) {
      const sack = new THREE.Mesh(getCylGeo(0.26, 0.3, 0.54, 8), mats.oak);
      sack.position.set(bx, 0.88, 1.38);
      structureGroup.add(sack);
    }
  } else if (kind === 'vezha') {
    radius = 1.75;
    barY = 5.65;
    addCourtyardDecal(root, mats.courtyardDecalMat, 3.2);

    const base = new THREE.Mesh(getCylGeo(1.48, 1.75, 1.15, 8), mats.stone);
    base.position.y = 0.57;
    base.castShadow = true;
    structureGroup.add(base);

    const shaft = new THREE.Mesh(getBoxGeo(1.65, 2.75, 1.65), mats.timber);
    shaft.position.y = 2.42;
    shaft.castShadow = true;
    structureGroup.add(shaft);
    for (const cx of [-0.84, 0.84]) {
      const brace = new THREE.Mesh(getBoxGeo(0.12, 2.6, 0.14), mats.oak);
      brace.position.set(cx, 2.42, 0);
      brace.rotation.x = 0.38;
      structureGroup.add(brace);
    }

    const parapet = new THREE.Mesh(getBoxGeo(2.2, 0.72, 2.2), mats.timber);
    parapet.position.y = 3.9;
    parapet.castShadow = true;
    structureGroup.add(parapet);

    const roof = new THREE.Mesh(getConeGeo(1.82, 1.4, 4), mats.roofSlate);
    roof.position.y = 4.92;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    structureGroup.add(roof);
    const pinnacle = new THREE.Mesh(getConeGeo(0.16, 0.52, 6), mats.gold);
    pinnacle.position.y = 5.76;
    structureGroup.add(pinnacle);

    flameMesh = makeVolumetricFire(mats, 0.7);
    flameMesh.position.set(0, 4.05, 1.18);
    structureGroup.add(flameMesh);
  } else if (kind === 'monolith') {
    radius = 2.9;
    barY = 7.2;
    addCourtyardDecal(root, mats.cursedDecalMat, 5.8);

    const mound = new THREE.Mesh(getCylGeo(2.6, 3.3, 0.75, 10), mats.obsidian);
    mound.position.y = 0.37;
    mound.receiveShadow = true;
    structureGroup.add(mound);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const menhir = new THREE.Mesh(getConeGeo(0.55, 2.6, 5), mats.obsidian);
      menhir.position.set(Math.cos(a) * 1.95, 1.35, Math.sin(a) * 1.95);
      menhir.rotation.z = Math.cos(a) * 0.22;
      menhir.rotation.x = -Math.sin(a) * 0.22;
      menhir.castShadow = true;
      structureGroup.add(menhir);
    }

    const spire = new THREE.Mesh(getConeGeo(1.22, 5.8, 6), mats.obsidian);
    spire.position.y = 3.35;
    spire.castShadow = true;
    structureGroup.add(spire);
    for (const ry of [1.8, 3.3]) {
      const runeRing = new THREE.Mesh(getTorusGeo(ry === 1.8 ? 0.94 : 0.64, 0.06, 6, 12), mats.navGlow);
      runeRing.rotation.x = Math.PI / 2;
      runeRing.position.y = ry;
      structureGroup.add(runeRing);
    }

    const core = new THREE.Mesh(getOctaGeo(0.68, 0), mats.navGlow);
    core.position.set(0, 2.65, 0.78);
    structureGroup.add(core);
    flameMesh = core;

    orbitShards = new THREE.Group();
    orbitShards.position.y = 4.55;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const shard = new THREE.Mesh(getConeGeo(0.22, 0.92, 4), mats.navGlow);
      shard.position.set(Math.cos(a) * 1.65, (i % 2) * 0.35, Math.sin(a) * 1.65);
      orbitShards.add(shard);
    }
    structureGroup.add(orbitShards);
  } else if (kind === 'merchant') {
    radius = 2.2;
    barY = 4.65;
    addCourtyardDecal(root, mats.courtyardDecalMat, 4.2);

    const platform = new THREE.Mesh(getCylGeo(2.15, 2.35, 0.34, 8), mats.stone);
    platform.position.y = 0.17;
    platform.receiveShadow = true;
    structureGroup.add(platform);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const px = Math.cos(a) * 1.65;
      const pz = Math.sin(a) * 1.65;
      const post = new THREE.Mesh(getCylGeo(0.11, 0.13, 2.55, 7), mats.oak);
      post.position.set(px, 1.45, pz);
      post.castShadow = true;
      structureGroup.add(post);

      const brace = new THREE.Mesh(getBoxGeo(0.08, 0.56, 0.08), mats.oak);
      brace.position.set(px * 0.86, 2.38, pz * 0.86);
      brace.rotation.z = Math.cos(a) * 0.72;
      brace.rotation.x = -Math.sin(a) * 0.72;
      structureGroup.add(brace);
    }

    const canopy = new THREE.Mesh(getConeGeo(2.55, 1.45, 4), mats.crimson);
    canopy.position.y = 3.22;
    canopy.rotation.y = Math.PI / 4;
    canopy.castShadow = true;
    structureGroup.add(canopy);

    const canopyTrim = new THREE.Mesh(getCylGeo(1.9, 2.02, 0.22, 4), mats.gold);
    canopyTrim.position.y = 2.52;
    canopyTrim.rotation.y = Math.PI / 4;
    structureGroup.add(canopyTrim);

    const finial = new THREE.Mesh(getConeGeo(0.22, 0.65, 6), mats.gold);
    finial.position.y = 4.18;
    structureGroup.add(finial);

    const lanternHook = new THREE.Mesh(getCylGeo(0.025, 0.025, 0.42, 6), mats.darkIron);
    lanternHook.position.set(-1.18, 2.32, 1.18);
    structureGroup.add(lanternHook);
    const lanternCap = new THREE.Mesh(getConeGeo(0.16, 0.14, 6), mats.darkIron);
    lanternCap.position.set(-1.18, 2.1, 1.18);
    structureGroup.add(lanternCap);
    const lanternCore = new THREE.Mesh(getSphereGeo(0.11, 8, 6), mats.emberCore);
    lanternCore.position.set(-1.18, 1.98, 1.18);
    structureGroup.add(lanternCore);

    const counter = new THREE.Mesh(getBoxGeo(2.05, 0.78, 0.68), mats.timber);
    counter.position.set(0, 0.72, 1.05);
    counter.castShadow = true;
    structureGroup.add(counter);

    const chest = new THREE.Mesh(getBoxGeo(0.65, 0.44, 0.46), mats.oak);
    chest.position.set(-0.55, 1.32, 1.05);
    structureGroup.add(chest);
    const chestTrim = new THREE.Mesh(getBoxGeo(0.69, 0.1, 0.5), mats.gold);
    chestTrim.position.set(-0.55, 1.5, 1.05);
    structureGroup.add(chestTrim);

    const scalePillar = new THREE.Mesh(getCylGeo(0.03, 0.045, 0.42, 6), mats.gold);
    scalePillar.position.set(0.08, 1.32, 1.08);
    structureGroup.add(scalePillar);
    const scaleBeam = new THREE.Mesh(getBoxGeo(0.36, 0.03, 0.03), mats.gold);
    scaleBeam.position.set(0.08, 1.5, 1.08);
    scaleBeam.rotation.z = 0.08;
    structureGroup.add(scaleBeam);
    for (const sx of [-0.16, 0.16]) {
      const pan = new THREE.Mesh(getCylGeo(0.09, 0.04, 0.05, 8), mats.gold);
      pan.position.set(0.08 + sx, 1.36 + (sx > 0 ? 0.015 : -0.015), 1.08);
      structureGroup.add(pan);
    }

    const crate = new THREE.Mesh(getBoxGeo(0.55, 0.52, 0.55), mats.timber);
    crate.position.set(1.25, 0.58, 0.75);
    crate.castShadow = true;
    structureGroup.add(crate);

    const boltOffsets: Array<[number, number, THREE.Material]> = [
      [1.14, 0.96, mats.crimson],
      [1.34, 0.96, mats.cloakGreen],
      [1.24, 1.12, mats.linen],
    ];
    for (const [bx, by, bMat] of boltOffsets) {
      const fabricBolt = new THREE.Mesh(getCylGeo(0.11, 0.11, 0.48, 8), bMat);
      fabricBolt.rotation.x = Math.PI / 2;
      fabricBolt.position.set(bx, by, 0.75);
      fabricBolt.castShadow = true;
      structureGroup.add(fabricBolt);
    }

    flameMesh = makeVolumetricFire(mats, 0.78);
    flameMesh.position.set(0.62, 1.32, 1.05);
    structureGroup.add(flameMesh);
  } else if (kind === 'fountain') {
    radius = 2.0;
    barY = 4.5;
    addCourtyardDecal(root, mats.courtyardDecalMat, 4.1);

    const outerBasin = new THREE.Mesh(getCylGeo(1.95, 2.25, 0.56, 12), mats.stone);
    outerBasin.position.y = 0.28;
    outerBasin.receiveShadow = true;
    outerBasin.castShadow = true;
    structureGroup.add(outerBasin);

    const basinRim = new THREE.Mesh(getTorusGeo(1.75, 0.2, 8, 18), mats.stone);
    basinRim.rotation.x = Math.PI / 2;
    basinRim.position.y = 0.62;
    basinRim.castShadow = true;
    structureGroup.add(basinRim);

    const waterPool = new THREE.Mesh(getCylGeo(1.62, 1.62, 0.12, 16), mats.runeCyan);
    waterPool.position.y = 0.56;
    structureGroup.add(waterPool);

    const centerSpire = new THREE.Mesh(getCylGeo(0.32, 0.54, 1.75, 8), mats.stone);
    centerSpire.position.y = 1.15;
    centerSpire.castShadow = true;
    structureGroup.add(centerSpire);
    const upperBowl = new THREE.Mesh(getCylGeo(0.88, 0.38, 0.26, 12), mats.stone);
    upperBowl.position.y = 1.65;
    upperBowl.castShadow = true;
    structureGroup.add(upperBowl);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const pillar = new THREE.Mesh(getBoxGeo(0.34, 1.65, 0.34), mats.stone);
      pillar.position.set(Math.cos(a) * 1.78, 1.15, Math.sin(a) * 1.78);
      pillar.castShadow = true;
      structureGroup.add(pillar);

      const runeGem = new THREE.Mesh(getOctaGeo(0.14, 0), mats.runeCyan);
      runeGem.position.set(Math.cos(a) * 1.78, 2.15, Math.sin(a) * 1.78);
      structureGroup.add(runeGem);
    }

    const coreCrystal = new THREE.Mesh(getOctaGeo(0.38, 0), mats.runeCyan);
    coreCrystal.position.y = 2.45;
    flameMesh = coreCrystal;
    structureGroup.add(coreCrystal);

    orbitShards = new THREE.Group();
    orbitShards.position.y = 2.5;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const mote = new THREE.Mesh(getOctaGeo(0.16, 0), mats.runeCyan);
      mote.position.set(Math.cos(a) * 1.05, (i % 2) * 0.2, Math.sin(a) * 1.05);
      orbitShards.add(mote);
    }
    structureGroup.add(orbitShards);
  } else if (kind === 'kurgan') {
    radius = 2.6;
    barY = 5.2;
    addCourtyardDecal(root, mats.cursedDecalMat, 4.9);

    const mound = new THREE.Mesh(getConeGeo(3.0, 2.1, 10), mats.obsidian);
    mound.position.y = 1.05;
    mound.receiveShadow = true;
    mound.castShadow = true;
    structureGroup.add(mound);

    const capStone = new THREE.Mesh(getBoxGeo(1.15, 2.35, 0.72), mats.stone);
    capStone.position.set(0, 2.05, 0);
    capStone.rotation.z = 0.08;
    capStone.castShadow = true;
    structureGroup.add(capStone);
    const burialLintel = new THREE.Mesh(getBoxGeo(1.58, 0.36, 0.96), mats.obsidian);
    burialLintel.position.set(0, 3.16, 0);
    burialLintel.rotation.z = 0.08;
    structureGroup.add(burialLintel);

    const runeBand = new THREE.Mesh(getBoxGeo(1.2, 0.45, 0.78), mats.navGlow);
    runeBand.position.set(0, 2.35, 0);
    structureGroup.add(runeBand);

    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const tusk = new THREE.Mesh(getConeGeo(0.2, 1.45, 5), mats.bone);
      tusk.position.set(Math.cos(a) * 2.15, 0.72, Math.sin(a) * 2.15);
      tusk.rotation.z = Math.cos(a) * 0.26;
      tusk.rotation.x = -Math.sin(a) * 0.26;
      tusk.castShadow = true;
      structureGroup.add(tusk);
    }

    const altarOrb = new THREE.Mesh(getOctaGeo(0.42, 0), mats.navGlow);
    altarOrb.position.set(0, 3.65, 0);
    flameMesh = altarOrb;
    structureGroup.add(altarOrb);
  } else if (kind === 'mayak') {
    radius = 1.8;
    barY = 6.2;
    addCourtyardDecal(root, mats.courtyardDecalMat, 3.5);

    const plinth = new THREE.Mesh(getCylGeo(1.55, 1.85, 0.75, 8), mats.stone);
    plinth.position.y = 0.37;
    plinth.receiveShadow = true;
    plinth.castShadow = true;
    structureGroup.add(plinth);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const leg = new THREE.Mesh(getCylGeo(0.16, 0.22, 3.85, 7), mats.oak);
      leg.position.set(Math.cos(a) * 0.85, 2.45, Math.sin(a) * 0.85);
      leg.rotation.z = Math.cos(a) * 0.14;
      leg.rotation.x = -Math.sin(a) * 0.14;
      leg.castShadow = true;
      structureGroup.add(leg);
    }
    const midCollar = new THREE.Mesh(getTorusGeo(0.95, 0.08, 6, 8), mats.oak);
    midCollar.rotation.x = Math.PI / 2;
    midCollar.position.y = 2.45;
    structureGroup.add(midCollar);

    const platform = new THREE.Mesh(getBoxGeo(1.75, 0.24, 1.75), mats.timber);
    platform.position.y = 4.15;
    platform.castShadow = true;
    structureGroup.add(platform);

    const ironBowl = new THREE.Mesh(getCylGeo(0.72, 0.45, 0.65, 8), mats.darkIron);
    ironBowl.position.y = 4.6;
    ironBowl.castShadow = true;
    structureGroup.add(ironBowl);

    const sunEmblem = new THREE.Mesh(getTorusGeo(0.42, 0.055, 6, 12), mats.gold);
    sunEmblem.position.set(0, 2.45, 0.88);
    structureGroup.add(sunEmblem);

    flameMesh = makeVolumetricFire(mats, 1.55);
    flameMesh.position.y = 4.95;
    flameMesh.visible = false;
    structureGroup.add(flameMesh);
  } else if (kind === 'strelnitsa') {
    radius = 2.1;
    barY = 5.4;
    addCourtyardDecal(root, mats.courtyardDecalMat, 3.8);
    const base = new THREE.Mesh(getBoxGeo(3.3, 0.9, 3.3), mats.stone);
    base.position.y = 0.45;
    base.castShadow = true;
    structureGroup.add(base);
    const keep = new THREE.Mesh(getBoxGeo(2.6, 2.5, 2.6), mats.timber);
    keep.position.y = 2.15;
    keep.castShadow = true;
    structureGroup.add(keep);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const slit = new THREE.Mesh(getBoxGeo(0.14, 0.72, 0.12), mats.darkIron);
      slit.position.set(Math.cos(a) * 1.32, 2.25, Math.sin(a) * 1.32);
      slit.rotation.y = -a + Math.PI / 2;
      structureGroup.add(slit);
    }
    const gallery = new THREE.Mesh(getBoxGeo(3.2, 0.65, 3.2), mats.oak);
    gallery.position.y = 3.55;
    gallery.castShadow = true;
    structureGroup.add(gallery);
    const roof = new THREE.Mesh(getConeGeo(2.5, 1.5, 4), mats.roofSlate);
    roof.position.y = 4.6;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    structureGroup.add(roof);
    const spire = new THREE.Mesh(getConeGeo(0.16, 0.5, 6), mats.gold);
    spire.position.y = 5.5;
    structureGroup.add(spire);
    flameMesh = makeVolumetricFire(mats, 0.85);
    flameMesh.position.set(0, 3.9, 1.45);
    structureGroup.add(flameMesh);
  } else if (kind === 'wall') {
    radius = 1.9;
    barY = 3.4;
    const footing = new THREE.Mesh(getBoxGeo(4.2, 0.65, 1.25), mats.stone);
    footing.position.y = 0.32;
    footing.castShadow = true;
    structureGroup.add(footing);
    const timberWall = new THREE.Mesh(getBoxGeo(4.0, 1.75, 0.95), mats.timber);
    timberWall.position.y = 1.5;
    timberWall.castShadow = true;
    structureGroup.add(timberWall);
    const parapetBeam = new THREE.Mesh(getBoxGeo(4.15, 0.22, 1.08), mats.oak);
    parapetBeam.position.y = 2.38;
    structureGroup.add(parapetBeam);
    for (let i = -3; i <= 3; i++) {
      const stake = new THREE.Mesh(getConeGeo(0.18, 0.72, 6), mats.oak);
      stake.position.set(i * 0.56, 2.68, 0);
      stake.castShadow = true;
      structureGroup.add(stake);
    }
  } else if (kind === 'gate') {
    radius = 2.4;
    barY = 5.0;
    for (const sx of [-1.45, 1.45]) {
      const tower = new THREE.Mesh(getCylGeo(0.75, 0.9, 3.4, 8), mats.stone);
      tower.position.set(sx, 1.7, 0);
      tower.castShadow = true;
      structureGroup.add(tower);
      const cap = new THREE.Mesh(getConeGeo(1.05, 1.1, 8), mats.roofSlate);
      cap.position.set(sx, 3.9, 0);
      cap.castShadow = true;
      structureGroup.add(cap);
      const finial = new THREE.Mesh(getConeGeo(0.12, 0.36, 6), mats.gold);
      finial.position.set(sx, 4.55, 0);
      structureGroup.add(finial);
    }
    const lintel = new THREE.Mesh(getBoxGeo(3.8, 0.85, 1.15), mats.timber);
    lintel.position.set(0, 3.05, 0);
    lintel.castShadow = true;
    structureGroup.add(lintel);
    const gateArch = new THREE.Mesh(getP3KokoshnikGableGeo(), mats.gold);
    gateArch.position.set(0, 3.48, 0.58);
    gateArch.scale.set(1.4, 1.0, 1);
    structureGroup.add(gateArch);
    const portcullis = new THREE.Mesh(getBoxGeo(1.65, 1.9, 0.2), mats.darkIron);
    portcullis.position.set(0, 1.25, 0);
    structureGroup.add(portcullis);
    for (const barYOffset of [0.85, 1.45]) {
      const strap = new THREE.Mesh(getBoxGeo(1.72, 0.1, 0.25), mats.iron);
      strap.position.set(0, barYOffset, 0);
      structureGroup.add(strap);
    }
  } else if (kind === 'bell_tower') {
    radius = 2.0;
    barY = 6.5;
    addCourtyardDecal(root, mats.courtyardDecalMat, 3.8);
    const plinth = new THREE.Mesh(getCylGeo(1.75, 2.05, 1.1, 8), mats.stone);
    plinth.position.y = 0.55;
    plinth.castShadow = true;
    structureGroup.add(plinth);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const post = new THREE.Mesh(getCylGeo(0.18, 0.22, 3.4, 8), mats.timber);
      post.position.set(Math.cos(a) * 1.1, 2.65, Math.sin(a) * 1.1);
      post.castShadow = true;
      structureGroup.add(post);
    }
    const bellBeam = new THREE.Mesh(getBoxGeo(1.9, 0.18, 0.22), mats.oak);
    bellBeam.position.y = 4.02;
    structureGroup.add(bellBeam);
    const bell = new THREE.Mesh(getCylGeo(0.32, 0.56, 0.85, 12), mats.gold);
    bell.position.y = 3.55;
    bell.castShadow = true;
    structureGroup.add(bell);
    const clapper = new THREE.Mesh(getSphereGeo(0.11, 6, 6), mats.darkIron);
    clapper.position.y = 3.08;
    structureGroup.add(clapper);
    const belfryRoof = new THREE.Mesh(getConeGeo(1.85, 1.7, 8), mats.roofSlate);
    belfryRoof.position.y = 5.15;
    belfryRoof.castShadow = true;
    structureGroup.add(belfryRoof);
    const cupola = new THREE.Mesh(getSphereGeo(0.38, 10, 8), mats.gold);
    cupola.position.y = 6.1;
    structureGroup.add(cupola);
  } else if (kind === 'supply_depot') {
    radius = 2.1;
    barY = 3.9;
    addCourtyardDecal(root, mats.courtyardDecalMat, 3.7);
    const hall = new THREE.Mesh(getBoxGeo(3.4, 1.75, 2.6), mats.timber);
    hall.position.y = 0.88;
    hall.castShadow = true;
    structureGroup.add(hall);
    const roof = new THREE.Mesh(getConeGeo(2.75, 1.35, 4), mats.roofSlate);
    roof.position.y = 2.4;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    structureGroup.add(roof);
    const depotGable = new THREE.Mesh(getP3KokoshnikGableGeo(), mats.oak);
    depotGable.position.set(0, 1.78, 1.32);
    structureGroup.add(depotGable);
    for (const bx of [-1.25, 1.25]) {
      const barrel = new THREE.Mesh(getCylGeo(0.32, 0.34, 0.72, 10), mats.oak);
      barrel.position.set(bx, 0.36, 1.48);
      structureGroup.add(barrel);
      const hoop = new THREE.Mesh(getTorusGeo(0.34, 0.025, 5, 10), mats.darkIron);
      hoop.rotation.x = Math.PI / 2;
      hoop.position.set(bx, 0.48, 1.48);
      structureGroup.add(hoop);
    }
  } else if (kind === 'sacred_stone') {
    radius = 1.65;
    barY = 4.1;
    addCourtyardDecal(root, mats.courtyardDecalMat, 3.2);
    const slab = new THREE.Mesh(getCylGeo(1.4, 1.65, 0.45, 10), mats.stone);
    slab.position.y = 0.22;
    structureGroup.add(slab);
    const menhir = new THREE.Mesh(getBoxGeo(1.05, 2.45, 0.65), mats.stone);
    menhir.position.y = 1.45;
    menhir.castShadow = true;
    structureGroup.add(menhir);
    const runeCollar = new THREE.Mesh(getTorusGeo(0.68, 0.045, 5, 12), mats.gold);
    runeCollar.rotation.x = Math.PI / 2;
    runeCollar.position.y = 2.35;
    structureGroup.add(runeCollar);
    const sigil = new THREE.Mesh(getOctaGeo(0.36, 0), mats.runeCyan);
    sigil.position.set(0, 1.85, 0.35);
    flameMesh = sigil;
    structureGroup.add(sigil);
  } else if (kind === 'taint_patch') {
    radius = 1.85;
    barY = 3.2;
    addCourtyardDecal(root, mats.cursedDecalMat, 3.8);
    const crust = new THREE.Mesh(getCylGeo(1.65, 2.1, 0.38, 10), mats.obsidian);
    crust.position.y = 0.19;
    structureGroup.add(crust);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.3;
      const thorn = new THREE.Mesh(getConeGeo(0.24, 1.55, 5), mats.bark);
      thorn.position.set(Math.cos(a) * 0.95, 0.75, Math.sin(a) * 0.95);
      thorn.rotation.z = Math.cos(a) * 0.3;
      structureGroup.add(thorn);
      const cyst = new THREE.Mesh(getSphereGeo(0.14, 6, 6), mats.navGlow);
      cyst.position.set(Math.cos(a) * 1.15, 0.34, Math.sin(a) * 1.15);
      structureGroup.add(cyst);
    }
    const core = new THREE.Mesh(getOctaGeo(0.42, 0), mats.navGlow);
    core.position.y = 1.05;
    flameMesh = core;
    structureGroup.add(core);
  } else if (kind === 'banner_mokosh') {
    radius = 1.55;
    barY = 5.1;
    addCourtyardDecal(root, mats.cursedDecalMat, 3.0);
    const cairn = new THREE.Mesh(getConeGeo(1.25, 0.8, 7), mats.obsidian);
    cairn.position.y = 0.4;
    structureGroup.add(cairn);
    const pole = new THREE.Mesh(getCylGeo(0.11, 0.14, 4.1, 8), mats.bone);
    pole.position.y = 2.35;
    pole.castShadow = true;
    structureGroup.add(pole);
    const crossbar = new THREE.Mesh(getBoxGeo(1.5, 0.12, 0.12), mats.bone);
    crossbar.position.y = 3.95;
    structureGroup.add(crossbar);
    for (const sx of [-0.68, 0.68]) {
      const tusk = new THREE.Mesh(getConeGeo(0.07, 0.36, 5), mats.bone);
      tusk.rotation.x = Math.PI;
      tusk.position.set(sx, 3.74, 0);
      structureGroup.add(tusk);
    }
    const cloth = new THREE.Mesh(getBoxGeo(1.25, 2.1, 0.06), mats.crimson);
    cloth.position.set(0, 2.85, 0.08);
    cloth.castShadow = true;
    structureGroup.add(cloth);
    const emblem = new THREE.Mesh(getOctaGeo(0.32, 0), mats.navGlow);
    emblem.position.set(0, 4.4, 0);
    flameMesh = emblem;
    structureGroup.add(emblem);
  }

  // Sculpted medieval timber construction scaffolding around site perimeter
  const scafR = radius * 0.92;
  const scafKey = Math.round(scafR * 100);
  const scafOakMesh = new THREE.Mesh(
    regSharedGeo(`scaf_oak:${scafKey}`, () => buildScaffoldOakGeo(scafR)),
    mats.oak,
  );
  scafOakMesh.castShadow = true;
  scafOakMesh.receiveShadow = true;
  scaffoldGroup.add(scafOakMesh);

  const scafTimberMesh = new THREE.Mesh(
    regSharedGeo(`scaf_timber:${scafKey}`, () => buildScaffoldTimberGeo(scafR)),
    mats.timber,
  );
  scafTimberMesh.castShadow = true;
  scafTimberMesh.receiveShadow = true;
  scaffoldGroup.add(scafTimberMesh);

  const scafLashMesh = new THREE.Mesh(
    regSharedGeo(`scaf_lash:${scafKey}`, () => buildScaffoldLashingsGeo(scafR)),
    mats.linen,
  );
  scaffoldGroup.add(scafLashMesh);

  addShadowDisc(root, mats, radius * 1.12);
  const hud = addSelectionAndHp(root, mats, radius, barY, isEnemy);
  return {
    root,
    structureGroup,
    scaffoldGroup,
    selectionRing: hud.selectionRing,
    hpBg: hud.hpBg,
    hpFill: hud.hpFill,
    flameMesh,
    orbitShards,
  };
}

export function buildResourceMesh(
  kind: ResourceKind,
  mats: MaterialPalette,
  _textures: GameTextureSet,
): THREE.Group {
  const root = new THREE.Group();
  if (kind === 'gold') {
    addCourtyardDecal(root, mats.courtyardDecalMat, 2.8);
    const baseRock = new THREE.Mesh(getDodecaGeo(1.4, 0), mats.stone);
    baseRock.position.y = 0.8;
    baseRock.scale.set(1.25, 0.85, 1.05);
    baseRock.castShadow = true;
    root.add(baseRock);

    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const seam = new THREE.Mesh(getP3QuartzCrystalGeo(), mats.gold);
      seam.scale.set(0.9, 0.8 + (i % 2) * 0.35, 0.9);
      seam.position.set(Math.cos(a) * 0.78, 0.58 + (i % 2) * 0.25, Math.sin(a) * 0.78);
      seam.rotation.z = -Math.cos(a) * 0.32;
      seam.rotation.x = Math.sin(a) * 0.32;
      seam.castShadow = true;
      root.add(seam);
    }
    addShadowDisc(root, mats, 1.75);
  } else if (kind === 'stone') {
    addCourtyardDecal(root, mats.courtyardDecalMat, 2.7);
    const mainBoulder = new THREE.Mesh(getDodecaGeo(1.35, 0), mats.stone);
    mainBoulder.position.set(-0.15, 0.78, 0);
    mainBoulder.scale.set(1.3, 0.9, 1.1);
    mainBoulder.castShadow = true;
    mainBoulder.receiveShadow = true;
    root.add(mainBoulder);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const slab = new THREE.Mesh(getDodecaGeo(0.62, 0), mats.stone);
      slab.position.set(Math.cos(a) * 0.92, 0.38 + (i % 2) * 0.18, Math.sin(a) * 0.92);
      slab.scale.set(1.1, 0.72, 0.95);
      slab.castShadow = true;
      root.add(slab);
    }
    const post = new THREE.Mesh(getCylGeo(0.08, 0.1, 1.4, 6), mats.oak);
    post.position.set(0.95, 0.7, 0.55);
    post.rotation.z = 0.18;
    root.add(post);
    const wedge = new THREE.Mesh(getConeGeo(0.11, 0.36, 4), mats.darkIron);
    wedge.rotation.x = Math.PI;
    wedge.position.set(0.15, 1.45, 0.2);
    root.add(wedge);
    addShadowDisc(root, mats, 1.85);
  } else if (kind === 'fishing') {
    const deck = new THREE.Mesh(getBoxGeo(2.4, 0.14, 1.05), mats.oak);
    deck.position.set(0, 0.22, 0);
    deck.castShadow = true;
    root.add(deck);
    for (const sx of [-0.95, 0.95]) {
      for (const sz of [-0.38, 0.38]) {
        const pile = new THREE.Mesh(getCylGeo(0.08, 0.09, 0.65, 6), mats.timber);
        pile.position.set(sx, 0.15, sz);
        root.add(pile);
      }
    }
    const ripple = new THREE.Mesh(getRingGeo(0.65, 1.18, 16), mats.runeCyan);
    ripple.rotation.x = -Math.PI / 2;
    ripple.position.set(0.4, 0.05, 0.25);
    root.add(ripple);
    const trap = new THREE.Mesh(getP3FishTrapGeo(), mats.timber);
    trap.rotation.z = Math.PI / 2;
    trap.position.set(0.45, 0.18, 0.28);
    root.add(trap);
    const basket = new THREE.Mesh(getCylGeo(0.24, 0.2, 0.36, 8), mats.timber);
    basket.position.set(-0.65, 0.45, 0.1);
    root.add(basket);
    addShadowDisc(root, mats, 1.7);
  } else if (kind === 'berries') {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.25;
      const bush = new THREE.Mesh(getDodecaGeo(0.62, 0), mats.pineFoliage);
      bush.position.set(Math.cos(a) * 0.68, 0.42, Math.sin(a) * 0.68);
      bush.scale.set(1.15, 0.82, 1.15);
      bush.castShadow = true;
      root.add(bush);
      const berry = new THREE.Mesh(getOctaGeo(0.14, 0), mats.crimson);
      berry.position.set(Math.cos(a) * 0.84, 0.66, Math.sin(a) * 0.84);
      root.add(berry);
      const berrySide = new THREE.Mesh(getSphereGeo(0.1, 6, 6), mats.crimson);
      berrySide.position.set(Math.cos(a + 0.35) * 0.65, 0.56, Math.sin(a + 0.35) * 0.65);
      root.add(berrySide);
    }
    const centerShrub = new THREE.Mesh(getDodecaGeo(0.75, 0), mats.pineFoliage);
    centerShrub.position.y = 0.55;
    centerShrub.castShadow = true;
    root.add(centerShrub);
    addShadowDisc(root, mats, 1.65);
  } else {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.3;
      const dist = 0.98;
      const tx = Math.cos(a) * dist;
      const tz = Math.sin(a) * dist;
      const trunk = new THREE.Mesh(getCylGeo(0.14, 0.22, 2.25, 7), mats.bark);
      trunk.position.set(tx, 1.12, tz);
      trunk.castShadow = true;
      root.add(trunk);

      for (let tier = 0; tier < 3; tier++) {
        const cone = new THREE.Mesh(getConeGeo(1.0 - tier * 0.22, 1.35, 8), mats.pineFoliage);
        cone.position.set(tx, 2.0 + tier * 0.76, tz);
        cone.castShadow = true;
        root.add(cone);
      }
    }
    const stump = new THREE.Mesh(getCylGeo(0.32, 0.4, 0.34, 8), mats.bark);
    stump.position.set(-0.65, 0.17, 0.42);
    root.add(stump);
    const stumpCore = new THREE.Mesh(getCylGeo(0.28, 0.28, 0.04, 8), mats.timber);
    stumpCore.position.set(-0.65, 0.34, 0.42);
    root.add(stumpCore);
    for (let i = 0; i < 3; i++) {
      const log = new THREE.Mesh(getCylGeo(0.16, 0.16, 1.35, 8), mats.timber);
      log.rotation.z = Math.PI / 2;
      log.position.set(0, 0.18 + (i === 2 ? 0.24 : 0), i === 2 ? 0 : i * 0.32 - 0.16);
      log.castShadow = true;
      root.add(log);
    }
    addShadowDisc(root, mats, 2.15);
  }
  return root;
}

export function buildSlavicTotemProp(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(getCylGeo(0.75, 0.95, 0.45, 7), mats.stone);
  base.position.y = 0.22;
  base.receiveShadow = true;
  g.add(base);

  const post = new THREE.Mesh(getBoxGeo(0.55, 2.9, 0.55), mats.timber);
  post.position.y = 1.75;
  post.castShadow = true;
  g.add(post);

  const collarBand = new THREE.Mesh(getBoxGeo(0.64, 0.18, 0.64), mats.gold);
  collarBand.position.y = 2.98;
  g.add(collarBand);

  const hat = new THREE.Mesh(getConeGeo(0.55, 0.5, 4), mats.oak);
  hat.position.y = 3.45;
  hat.rotation.y = Math.PI / 4;
  g.add(hat);

  const sunRing = new THREE.Mesh(getTorusGeo(0.42, 0.055, 6, 12), mats.gold);
  sunRing.position.set(0, 2.55, 0.3);
  sunRing.name = 'totem_sun_ring';
  g.add(sunRing);

  const brazier = new THREE.Mesh(getCylGeo(0.22, 0.14, 0.28, 6), mats.darkIron);
  brazier.position.set(0.45, 2.15, 0);
  g.add(brazier);

  const flame = makeVolumetricFire(mats, 0.55);
  flame.position.set(0.45, 2.3, 0);
  flame.name = 'totem_flame';
  g.add(flame);
  return g;
}

export function buildRunicArchProp(mats: MaterialPalette): THREE.Group {
  const g = new THREE.Group();
  for (const sx of [-1.45, 1.45]) {
    const pillar = new THREE.Mesh(getBoxGeo(0.75, 3.2, 0.72), mats.stone);
    pillar.position.set(sx, 1.55, 0);
    pillar.rotation.z = sx > 0 ? 0.08 : -0.08;
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    g.add(pillar);

    const rune = new THREE.Mesh(getBoxGeo(0.14, 0.75, 0.76), mats.runeCyan);
    rune.position.set(sx, 1.75, 0);
    rune.name = 'arch_rune';
    g.add(rune);
  }
  const lintel = new THREE.Mesh(getBoxGeo(4.1, 0.65, 0.92), mats.stone);
  lintel.position.set(0, 3.25, 0);
  lintel.castShadow = true;
  g.add(lintel);
  const keystone = new THREE.Mesh(getConeGeo(0.42, 0.78, 4), mats.stone);
  keystone.rotation.y = Math.PI / 4;
  keystone.position.set(0, 3.68, 0);
  g.add(keystone);
  const keystoneGem = new THREE.Mesh(getOctaGeo(0.2, 0), mats.runeCyan);
  keystoneGem.position.set(0, 3.35, 0.48);
  g.add(keystoneGem);
  return g;
}

export function buildCampfireProp(mats: MaterialPalette): { group: THREE.Group; flame: THREE.Group } {
  const group = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const rock = new THREE.Mesh(getDodecaGeo(0.22, 0), mats.stone);
    rock.position.set(Math.cos(a) * 0.46, 0.1, Math.sin(a) * 0.46);
    group.add(rock);
  }
  for (let i = 0; i < 3; i++) {
    const log = new THREE.Mesh(getCylGeo(0.07, 0.08, 0.75, 6), mats.oak);
    log.position.set(0, 0.12, 0);
    log.rotation.z = Math.PI / 2;
    log.rotation.y = (i / 3) * Math.PI;
    group.add(log);
  }
  for (let i = 0; i < 2; i++) {
    const spitPost = new THREE.Mesh(getCylGeo(0.035, 0.045, 0.92, 5), mats.oak);
    spitPost.position.set(i === 0 ? -0.58 : 0.58, 0.42, 0);
    group.add(spitPost);
  }
  const crossbar = new THREE.Mesh(getCylGeo(0.025, 0.025, 1.24, 5), mats.darkIron);
  crossbar.rotation.z = Math.PI / 2;
  crossbar.position.set(0, 0.82, 0);
  group.add(crossbar);
  const flame = makeVolumetricFire(mats, 0.95);
  flame.position.y = 0.16;
  group.add(flame);
  return { group, flame };
}

export function buildRelicMesh(relicId: RelicId, mats: MaterialPalette): THREE.Group {
  const root = new THREE.Group();
  const relicMats = mats.getRelicMats(relicId);

  // Ground glow halo
  const halo = new THREE.Mesh(getRingGeo(0.42, 0.68, 24), relicMats.haloMat);
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.04;
  root.add(halo);

  // Carved oak & iron reliquary chest
  const chest = new THREE.Mesh(getBoxGeo(0.68, 0.42, 0.48), mats.oak);
  chest.position.y = 0.22;
  chest.castShadow = true;
  root.add(chest);
  for (const sx of [-0.22, 0.22]) {
    const strap = new THREE.Mesh(getBoxGeo(0.08, 0.44, 0.51), mats.darkIron);
    strap.position.set(sx, 0.22, 0);
    root.add(strap);
  }

  const trim = new THREE.Mesh(getBoxGeo(0.72, 0.09, 0.52), mats.gold);
  trim.position.y = 0.42;
  root.add(trim);

  // Floating rotating rune gem / vial above chest
  const gem = new THREE.Mesh(getOctaGeo(0.24, 0), relicMats.gemMat);
  gem.position.y = 0.92;
  gem.name = 'relic_gem';
  root.add(gem);
  const gemRing = new THREE.Mesh(getTorusGeo(0.32, 0.025, 5, 14), mats.gold);
  gemRing.rotation.x = Math.PI / 3;
  gemRing.position.y = 0.92;
  root.add(gemRing);

  return root;
}
