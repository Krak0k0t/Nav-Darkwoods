import { loadCampaignMeta, recordChapterVictory } from './meta';
import { ChapterId, SaveSlotSummary, WorldState } from './types';

const SAVE_STORAGE_KEY = 'nav_darkwoods_save_v1';

export interface SerializedSavePayload {
  version: 1;
  summary: SaveSlotSummary;
  world: WorldState;
}

function buildSavePayload(world: WorldState): SerializedSavePayload {
  const cleanWorld: WorldState = {
    ...world,
    phase: 'playing',
    outcome: null,
    commandMode: 'normal',
    pendingBuildKind: null,
    events: [],
  };
  const summary: SaveSlotSummary = {
    chapter: cleanWorld.chapter,
    difficulty: cleanWorld.difficulty,
    elapsed: Math.round(cleanWorld.elapsed),
    wave: cleanWorld.wave,
    gold: Math.round(cleanWorld.gold),
    wood: Math.round(cleanWorld.wood),
    savedAt: Date.now(),
  };
  return {
    version: 1,
    summary,
    world: cleanWorld,
  };
}

export function serializeWorld(world: WorldState): string {
  return JSON.stringify(buildSavePayload(world));
}

export function deserializeWorld(raw: string): SerializedSavePayload | null {
  try {
    const parsed = JSON.parse(raw) as Partial<SerializedSavePayload>;
    if (
      !parsed ||
      parsed.version !== 1 ||
      !parsed.world ||
      !parsed.summary ||
      !Array.isArray(parsed.world.units) ||
      !Array.isArray(parsed.world.buildings) ||
      !Array.isArray(parsed.world.fogGrid)
    ) {
      return null;
    }
    const w = parsed.world;
    const rawChapter = typeof w.chapter === 'number' && Number.isFinite(w.chapter) ? Math.round(w.chapter) : 1;
    const clampedChapter = Math.min(16, Math.max(1, rawChapter)) as ChapterId;
    const controlGroups = w.controlGroups ?? { 1: [], 2: [], 3: [] };
    return {
      version: 1,
      summary: parsed.summary,
      world: {
        ...w,
        phase: 'playing',
        outcome: null,
        chapter: clampedChapter,
        formation: w.formation ?? 'line',
        mapHalfSize: w.mapHalfSize ?? 56,
        playableHalfSize: w.playableHalfSize ?? 51,
        faith: w.faith ?? 40,
        maxFaith: w.maxFaith ?? 100,
        stone: w.stone ?? 120,
        provisions: w.provisions ?? 120,
        maxProvisions: w.maxProvisions ?? 140,
        autoBuild: w.autoBuild ?? false,
        workerPriorities: w.workerPriorities ?? { wood: 30, gold: 40, food: 20, build: 10 },
        controlGroups: {
          1: Array.isArray(controlGroups[1]) ? controlGroups[1] : [],
          2: Array.isArray(controlGroups[2]) ? controlGroups[2] : [],
          3: Array.isArray(controlGroups[3]) ? controlGroups[3] : [],
        },
        upgrades: w.upgrades ?? {
          forged_blades: 0,
          oak_shields: 0,
          bodkin_arrows: 0,
          rod_blessing: 0,
        },
        relicDrops: Array.isArray(w.relicDrops) ? w.relicDrops : [],
        quests: Array.isArray(w.quests) ? w.quests : [],
        seenUnitKinds: Array.isArray(w.seenUnitKinds) ? w.seenUnitKinds : [],
        slainByKind: w.slainByKind ?? {},
        activeDialogues: Array.isArray(w.activeDialogues) ? w.activeDialogues : [],
        discoveredEggs: Array.isArray(w.discoveredEggs) ? w.discoveredEggs : [],
        commandMode: 'normal',
        pendingBuildKind: null,
        events: [],
      },
    };
  } catch {
    return null;
  }
}

export function saveWorldToStorage(world: WorldState): SaveSlotSummary | null {
  if (typeof window === 'undefined') return null;
  try {
    const payload = buildSavePayload(world);
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
    return payload.summary;
  } catch {
    return null;
  }
}

export function loadWorldFromStorage(): SerializedSavePayload | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    return deserializeWorld(raw);
  } catch {
    return null;
  }
}

export function getSavedWorldSummary(): SaveSlotSummary | null {
  return loadWorldFromStorage()?.summary ?? null;
}

function getMaxUnlockedChapter(unlockedChapters: number[]): ChapterId {
  let maxUnlocked = 1;
  for (let i = 0; i < unlockedChapters.length; i++) {
    const ch = unlockedChapters[i];
    if (ch > maxUnlocked) maxUnlocked = ch;
  }
  return Math.min(16, Math.max(1, maxUnlocked)) as ChapterId;
}

export function loadHighestChapter(): ChapterId {
  const meta = loadCampaignMeta();
  return getMaxUnlockedChapter(meta.unlockedChapters);
}

export function unlockNextChapter(completed: ChapterId): ChapterId {
  const meta = loadCampaignMeta();
  const updated = recordChapterVictory(meta, { chapter: completed });
  return getMaxUnlockedChapter(updated.unlockedChapters);
}
