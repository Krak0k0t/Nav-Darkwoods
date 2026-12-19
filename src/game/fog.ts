import { MAP_HALF_SIZE, UNIT_STATS } from './constants';
import { BuildingEntity, UnitEntity, WorldState } from './types';

export const FOG_GRID_SIZE = 64;
export const MINIMAP_FOG_SIZE = 32;

export function createFogGrid(): number[] {
  return new Array<number>(FOG_GRID_SIZE * FOG_GRID_SIZE).fill(0);
}

export function worldToFogCell(
  x: number,
  z: number,
  mapHalfSize: number = MAP_HALF_SIZE,
): { gx: number; gz: number } {
  const span = mapHalfSize * 2;
  const nx = Math.max(0, Math.min(0.9999, (x + mapHalfSize) / span));
  const nz = Math.max(0, Math.min(0.9999, (z + mapHalfSize) / span));
  return {
    gx: Math.floor(nx * FOG_GRID_SIZE),
    gz: Math.floor(nz * FOG_GRID_SIZE),
  };
}

function hasVelesCloak(u: UnitEntity): boolean {
  const inv = u.inventory;
  if (!inv || inv.length === 0) return false;
  for (let i = 0; i < inv.length; i++) {
    if (inv[i] === 'veles_cloak') return true;
  }
  return false;
}

function isHeroUnit(u: UnitEntity): boolean {
  return Boolean(
    UNIT_STATS[u.kind].isHero ||
      (u.faction === 'player' && (u.kind === 'boss_leshy' || u.kind === 'boss_kikimora_pepelnaya')),
  );
}

export function getUnitSightRadius(u: UnitEntity, world?: WorldState): number {
  const cloakBonus = hasVelesCloak(u) ? 4.0 : 0;
  const isHero = isHeroUnit(u);
  let base = 11.0;
  if (isHero) base = 12.5;
  else if (u.kind === 'kholop') base = 8.5;
  else if (u.kind === 'spirit_wolf') base = 11.5;

  const visionMult = 1 + (world?.campaignModifiers?.stoyankaVisionMult ?? 0);
  const blizzardMult = world?.blizzardActive ? 0.6 : 1;
  const nightMult = world?.isNight && !isHero ? 0.88 : 1;
  const inCavern = Boolean(world?.cavernDarkness || (world?.chapter ?? 1) >= 13);
  let cavernMult = 1;
  if (inCavern) {
    let nearLight = false;
    const blds = world?.buildings ?? [];
    for (let i = 0; i < blds.length; i++) {
      const b = blds[i];
      if (b.dead) continue;
      if (
        ((b.kind === 'mayak' || b.kind === 'sacred_stone') && b.captured) ||
        b.kind === 'fountain' ||
        (b.kind === 'detinets' && b.faction === 'player')
      ) {
        const dx = u.x - b.x;
        const dz = u.z - b.z;
        if (dx * dx + dz * dz <= 169) {
          nearLight = true;
          break;
        }
      }
    }
    cavernMult = nearLight ? 1 : isHero ? 0.78 : 0.72;
  }
  const raw = (base + cloakBonus) * visionMult * blizzardMult * nightMult * cavernMult;
  return Math.max(inCavern ? (isHero ? 8.5 : 5.5) : 4.8, raw);
}

export function getBuildingSightRadius(b: BuildingEntity, world?: WorldState): number {
  if (b.underConstruction) return 7.0;
  let base = 11.0;
  if (b.kind === 'mayak') base = 18.5;
  else if (b.kind === 'vezha' || b.kind === 'strelnitsa') base = 15.5;
  else if (b.kind === 'detinets') base = 14.5;
  else if (b.kind === 'sacred_stone') base = 12.5;
  else if (b.kind === 'kurgan') base = 11.0;

  const visionMult = 1 + (world?.campaignModifiers?.stoyankaVisionMult ?? 0);
  const blizzardMult =
    world?.blizzardActive && b.kind !== 'mayak' && b.kind !== 'sacred_stone' ? 0.72 : 1;
  return base * visionMult * blizzardMult;
}

function paintFogDisc(
  grid: number[],
  wx: number,
  wz: number,
  radius: number,
  mapHalfSize: number,
  onlyUnexplored: boolean,
): void {
  const span = mapHalfSize * 2;
  const invSpan = 1 / span;
  const cellSize = span / FOG_GRID_SIZE;
  const invCellSize = FOG_GRID_SIZE * invSpan;
  const halfCell = cellSize * 0.5;
  const r2 = radius * radius;
  const xGridOrigin = (wx + mapHalfSize) * invCellSize - 0.5;

  const cz = Math.floor(Math.max(0, Math.min(0.9999, (wz + mapHalfSize) * invSpan)) * FOG_GRID_SIZE);
  const cellRad = Math.ceil(radius * invCellSize) + 1;
  const minZ = Math.max(0, cz - cellRad);
  const maxZ = Math.min(FOG_GRID_SIZE - 1, cz + cellRad);

  for (let gz = minZ; gz <= maxZ; gz++) {
    const cellWz = gz * cellSize + halfCell - mapHalfSize;
    const dz = cellWz - wz;
    const rem = r2 - dz * dz;
    if (rem < 0) continue;
    const halfSpanXCells = Math.sqrt(rem) * invCellSize;
    const gxMin = Math.max(0, Math.ceil(xGridOrigin - halfSpanXCells));
    const gxMax = Math.min(FOG_GRID_SIZE - 1, Math.floor(xGridOrigin + halfSpanXCells));
    const rowOffset = gz * FOG_GRID_SIZE;
    if (onlyUnexplored) {
      for (let gx = gxMin; gx <= gxMax; gx++) {
        const idx = rowOffset + gx;
        if (grid[idx] === 0) grid[idx] = 1;
      }
    } else {
      for (let gx = gxMin; gx <= gxMax; gx++) {
        grid[rowOffset + gx] = 2;
      }
    }
  }
}

function revealDisc(
  grid: number[],
  wx: number,
  wz: number,
  radius: number,
  mapHalfSize: number = MAP_HALF_SIZE,
): void {
  paintFogDisc(grid, wx, wz, radius, mapHalfSize, false);
}

function revealShroudDisc(
  grid: number[],
  wx: number,
  wz: number,
  radius: number,
  mapHalfSize: number = MAP_HALF_SIZE,
): void {
  paintFogDisc(grid, wx, wz, radius, mapHalfSize, true);
}

interface StealthDetector {
  x: number;
  z: number;
  rSq: number;
}
const _stealthDetectors: StealthDetector[] = [];
const _stealthDetectorPool: StealthDetector[] = [];
let _stealthCacheWorld: WorldState | null = null;

function doesBuildingRevealStealth(b: BuildingEntity): boolean {
  if (b.dead) return false;
  if ((b.kind === 'mayak' || b.kind === 'sacred_stone') && b.captured) return true;
  return (
    b.faction === 'player' &&
    !b.underConstruction &&
    (b.kind === 'detinets' || b.kind === 'vezha' || b.kind === 'strelnitsa' || b.kind === 'kapishche')
  );
}

export function rebuildStealthDetectors(world: WorldState): void {
  _stealthDetectors.length = 0;
  let poolIdx = 0;
  const buildings = world.buildings;
  for (let i = 0, len = buildings.length; i < len; i++) {
    const b = buildings[i];
    if (!doesBuildingRevealStealth(b)) continue;
    let d = _stealthDetectorPool[poolIdx];
    if (!d) {
      d = { x: b.x, z: b.z, rSq: 110.25 };
      _stealthDetectorPool.push(d);
    } else {
      d.x = b.x;
      d.z = b.z;
      d.rSq = 110.25;
    }
    poolIdx++;
    _stealthDetectors.push(d);
  }
  const units = world.units;
  for (let i = 0, len = units.length; i < len; i++) {
    const pu = units[i];
    if (pu.dead || pu.faction !== 'player' || !isHeroUnit(pu)) continue;
    let d = _stealthDetectorPool[poolIdx];
    if (!d) {
      d = { x: pu.x, z: pu.z, rSq: 100.0 };
      _stealthDetectorPool.push(d);
    } else {
      d.x = pu.x;
      d.z = pu.z;
      d.rSq = 100.0;
    }
    poolIdx++;
    _stealthDetectors.push(d);
  }
  _stealthCacheWorld = world;
}

export function clearStealthDetectorCache(): void {
  _stealthCacheWorld = null;
}

export function isUnitStealthed(world: WorldState, u: UnitEntity): boolean {
  if (u.dead) return false;
  if (u.faction === 'player') {
    return (u.stealthTimer ?? 0) > 0;
  }
  const inherentlyStealthed =
    (u.stealthTimer ?? 0) > 0 ||
    u.kind === 'kikimora' ||
    u.kind === 'boss_kikimora_pepelnaya';
  if (!inherentlyStealthed) return false;

  if (_stealthCacheWorld === world) {
    for (let i = 0; i < _stealthDetectors.length; i++) {
      const det = _stealthDetectors[i];
      const dx = u.x - det.x;
      const dz = u.z - det.z;
      if (dx * dx + dz * dz <= det.rSq) {
        return false;
      }
    }
    return true;
  }

  // Fallback direct scan (for standalone tests outside stepWorld/engine cache)
  for (let i = 0; i < world.buildings.length; i++) {
    const b = world.buildings[i];
    if (doesBuildingRevealStealth(b)) {
      const dx = u.x - b.x;
      const dz = u.z - b.z;
      if (dx * dx + dz * dz <= 110.25) {
        return false;
      }
    }
  }
  for (let i = 0; i < world.units.length; i++) {
    const pu = world.units[i];
    if (!pu.dead && pu.faction === 'player' && isHeroUnit(pu)) {
      const dx = u.x - pu.x;
      const dz = u.z - pu.z;
      if (dx * dx + dz * dz <= 100.0) {
        return false;
      }
    }
  }
  return true;
}

export function updateFogOfWar(world: WorldState): void {
  const half = world.mapHalfSize || MAP_HALF_SIZE;
  if (world.fogGrid.length !== FOG_GRID_SIZE * FOG_GRID_SIZE) {
    world.fogGrid = createFogGrid();
  }
  const grid = world.fogGrid;

  for (let i = 0; i < grid.length; i++) {
    if (grid[i] === 2) {
      grid[i] = 1;
    }
  }

  const visionMult = 1 + (world.campaignModifiers?.stoyankaVisionMult ?? 0);
  const blizzardActive = Boolean(world.blizzardActive);
  const isNight = Boolean(world.isNight);
  const inCavern = Boolean(world.cavernDarkness || (world.chapter ?? 1) >= 13);
  const unitWorldMult = visionMult * (blizzardActive ? 0.6 : 1);

  const units = world.units;
  for (let i = 0, len = units.length; i < len; i++) {
    const u = units[i];
    if (u.dead || u.faction !== 'player') continue;
    const isHero = isHeroUnit(u);
    const cloakBonus = hasVelesCloak(u) ? 4.0 : 0;
    let base = 11.0;
    if (isHero) base = 12.5;
    else if (u.kind === 'kholop') base = 8.5;
    else if (u.kind === 'spirit_wolf') base = 11.5;
    const nightMult = isNight && !isHero ? 0.88 : 1;
    let cavernMult = 1;
    if (inCavern) {
      let nearLight = false;
      for (let j = 0; j < world.buildings.length; j++) {
        const b = world.buildings[j];
        if (b.dead) continue;
        if (
          ((b.kind === 'mayak' || b.kind === 'sacred_stone') && b.captured) ||
          b.kind === 'fountain' ||
          (b.kind === 'detinets' && b.faction === 'player')
        ) {
          const dx = u.x - b.x;
          const dz = u.z - b.z;
          if (dx * dx + dz * dz <= 169) {
            nearLight = true;
            break;
          }
        }
      }
      cavernMult = nearLight ? 1 : isHero ? 0.78 : 0.72;
    }
    const radius = Math.max(
      inCavern ? (isHero ? 8.5 : 5.5) : 4.8,
      (base + cloakBonus) * unitWorldMult * nightMult * cavernMult,
    );
    revealDisc(grid, u.x, u.z, radius, half);
  }

  const buildings = world.buildings;
  for (let i = 0, len = buildings.length; i < len; i++) {
    const b = buildings[i];
    if (b.dead) continue;
    if (b.faction === 'player' || b.captured) {
      let radius = 7.0;
      if (!b.underConstruction) {
        let base = 11.0;
        if (b.kind === 'mayak') base = 18.5;
        else if (b.kind === 'vezha' || b.kind === 'strelnitsa') base = 15.5;
        else if (b.kind === 'detinets') base = 14.5;
        else if (b.kind === 'sacred_stone') base = 12.5;
        else if (b.kind === 'kurgan') base = 11.0;
        const blizzardMult = blizzardActive && b.kind !== 'mayak' && b.kind !== 'sacred_stone' ? 0.72 : 1;
        radius = base * visionMult * blizzardMult;
      }
      revealDisc(grid, b.x, b.z, radius, half);
    } else if (b.faction === 'neutral') {
      const shroudRad = b.kind === 'sacred_stone' ? 6.0 : 4.4;
      revealShroudDisc(grid, b.x, b.z, shroudRad, half);
    }
  }
}

export function getFogStateAt(world: WorldState, x: number, z: number): 0 | 1 | 2 {
  const half = world.mapHalfSize || MAP_HALF_SIZE;
  const span = half * 2;
  const nx = Math.max(0, Math.min(0.9999, (x + half) / span));
  const nz = Math.max(0, Math.min(0.9999, (z + half) / span));
  const gx = Math.floor(nx * FOG_GRID_SIZE);
  const gz = Math.floor(nz * FOG_GRID_SIZE);
  const val = world.fogGrid[gz * FOG_GRID_SIZE + gx] ?? 0;
  return val === 2 ? 2 : val === 1 ? 1 : 0;
}

export function downsampleFogForMinimap(fogGrid: number[], out?: number[]): number[] {
  const len = MINIMAP_FOG_SIZE * MINIMAP_FOG_SIZE;
  const target = out && out.length === len ? out : new Array<number>(len);
  const step = FOG_GRID_SIZE / MINIMAP_FOG_SIZE;
  if (step === 2) {
    for (let mz = 0; mz < MINIMAP_FOG_SIZE; mz++) {
      const row0 = (mz * 2) * FOG_GRID_SIZE;
      const row1 = row0 + FOG_GRID_SIZE;
      const outRow = mz * MINIMAP_FOG_SIZE;
      for (let mx = 0; mx < MINIMAP_FOG_SIZE; mx++) {
        const mx2 = mx * 2;
        const a = fogGrid[row0 + mx2] ?? 0;
        const b = fogGrid[row0 + mx2 + 1] ?? 0;
        const c = fogGrid[row1 + mx2] ?? 0;
        const d = fogGrid[row1 + mx2 + 1] ?? 0;
        let best = a > b ? a : b;
        if (c > best) best = c;
        if (d > best) best = d;
        target[outRow + mx] = best;
      }
    }
    return target;
  }
  for (let mz = 0; mz < MINIMAP_FOG_SIZE; mz++) {
    for (let mx = 0; mx < MINIMAP_FOG_SIZE; mx++) {
      let best = 0;
      for (let dz = 0; dz < step; dz++) {
        for (let dx = 0; dx < step; dx++) {
          const val = fogGrid[(mz * step + dz) * FOG_GRID_SIZE + (mx * step + dx)] ?? 0;
          if (val > best) best = val;
        }
      }
      target[mz * MINIMAP_FOG_SIZE + mx] = best;
    }
  }
  return target;
}
