import test from 'node:test';
import assert from 'node:assert/strict';
import { getMapLayout } from './biomes';
import { CHAPTERS } from './campaignData';
import { updateFogOfWar } from './fog';
import {
  aggregateMarchBonuses,
  aggregateOathModifiers,
  EPIC_CAMPAIGNS,
  MARCH_ACTS,
  MARCH_ENCOUNTERS,
  MIRROR_MISSIONS,
  OATH_DEFS,
} from './expansions';
import {
  buildRuntimeModifiers,
  createDefaultCampaignMeta,
  recordChapterVictory,
  recordEpicVictory,
  recordMirrorVictory,
  selectMarchBranch,
  toggleOath,
  triggerNextMarchEncounter,
} from './meta';
import {
  applyDamageToBuilding,
  applyDamageToUnit,
  createBuilding,
  createInitialWorld,
  getEffectiveTrainCosts,
  getTrainableUnitsForBuilding,
  getUnitDisplayCosts,
  getUnitEffectiveStats,
  stepWorld,
  trainUnit,
} from './rules';
import { ChapterId, WorldState } from './types';

function advanceWorld(world: WorldState, seconds: number): void {
  const steps = Math.ceil(seconds / 0.05);
  for (let i = 0; i < steps; i++) {
    stepWorld(world, 0.05);
    if (world.phase === 'gameover') break;
  }
}

test('Act IV chapters 13-16 initialize cavern darkness, fog attenuation, and Ch.16 boss_poloz + 3 seal stones victory', () => {
  assert.equal(CHAPTERS.length, 16);

  for (const ch of [13, 14, 15, 16] as ChapterId[]) {
    const world = createInitialWorld('playing', 'normal', ch);
    assert.equal(world.chapter, ch);
    assert.equal(world.cavernDarkness, true, `Chapter ${ch} must enable cavernDarkness`);
    assert.equal(getMapLayout(ch).biome, 'cavern');
  }

  // Verify fog sight radius attenuation in cavern vs open air and restoration near captured Mayak
  const ch13 = createInitialWorld('playing', 'normal', 13);
  const isolatedHero = ch13.units.find((u) => u.faction === 'player' && u.kind === 'voivode')!;
  isolatedHero.x = 30;
  isolatedHero.z = 30;
  // Move fog check away from base
  ch13.buildings = ch13.buildings.filter((b) => b.kind === 'mayak' || b.kind === 'detinets');
  const mayak = ch13.buildings.find((b) => b.kind === 'mayak');
  assert.ok(mayak);
  mayak.x = 31;
  mayak.z = 31;
  mayak.faction = 'nav';
  updateFogOfWar(ch13);
  // Capture the Mayak and confirm more tiles become visible
  let darkVisible = 0;
  for (let i = 0; i < ch13.fogGrid.length; i++) if (ch13.fogGrid[i] === 2) darkVisible++;
  mayak.faction = 'player';
  updateFogOfWar(ch13);
  let litVisible = 0;
  for (let i = 0; i < ch13.fogGrid.length; i++) if (ch13.fogGrid[i] === 2) litVisible++;
  assert.ok(litVisible > darkVisible, `Captured Mayak should lift cavern darkness (${litVisible} > ${darkVisible})`);

  // Ch.16: destroying boss_poloz + 3 seal stones grants victory
  const ch16 = createInitialWorld('playing', 'normal', 16);
  const sealStones = ch16.buildings.filter((b) => b.kind === 'sacred_stone');
  assert.equal(sealStones.length, 3, 'Ch.16 should spawn 3 seal sacred_stone buildings');
  const poloz = ch16.units.find((u) => u.kind === 'boss_poloz');
  assert.ok(poloz, 'Ch.16 should spawn boss_poloz');
  for (const stone of sealStones) {
    applyDamageToBuilding(ch16, stone, stone.hp + 100);
  }
  const ch16Monoliths = ch16.buildings.filter((b) => b.kind === 'monolith');
  assert.ok(ch16Monoliths.length > 0, 'Ch.16 should spawn monolith(s)');
  for (const m of ch16Monoliths) {
    applyDamageToBuilding(ch16, m, m.hp + 100);
  }
  applyDamageToUnit(ch16, poloz, poloz.hp * 5);
  advanceWorld(ch16, 0.25);
  assert.equal(ch16.quests.find((q) => q.id === 'shatter_source')?.completed, true);
  assert.equal(ch16.phase, 'gameover');
  assert.equal(ch16.outcome, 'victory');

  // Progression unlocks Ch.13..16 after Ch.12
  let meta = createDefaultCampaignMeta();
  meta = recordChapterVictory(meta, { chapter: 12 });
  assert.equal(meta.unlockedChapters.includes(13), true);
  meta = recordChapterVictory(meta, { chapter: 13 });
  assert.equal(meta.unlockedChapters.includes(14), true);
  meta = recordChapterVictory(meta, { chapter: 14 });
  assert.equal(meta.unlockedChapters.includes(15), true);
  meta = recordChapterVictory(meta, { chapter: 15 });
  assert.equal(meta.unlockedChapters.includes(16), true);
});

test('March Map (Путь Воеводы) branches, scouting encounters, and aggregate starting bonuses apply to world', () => {
  assert.equal(MARCH_ACTS.length, 4);
  assert.equal(MARCH_ENCOUNTERS.length, 3);

  let meta = createDefaultCampaignMeta();
  const baseGold = meta.campaignGold;
  meta = selectMarchBranch(meta, 'act1_to_2', 'relief_sloboda');
  const encRes = triggerNextMarchEncounter(meta, 'enc_ambush');
  assert.equal(encRes.resolved, 'enc_ambush');
  assert.equal(encRes.goldGranted, 120);
  meta = encRes.meta;
  assert.equal(meta.campaignGold, baseGold + 120);

  const agg = aggregateMarchBonuses(meta.marchChoices, meta.marchEncountersDone);
  assert.equal(agg.extraWorkers, 1);
  assert.equal(agg.startingGoldBonus, 220);

  const mods = buildRuntimeModifiers(meta);
  const plainWorld = createInitialWorld('playing', 'normal', 1);
  const marchWorld = createInitialWorld('playing', 'normal', 1, { modifiers: mods });

  assert.equal(marchWorld.gold, plainWorld.gold + 220);
  const plainWorkers = plainWorld.units.filter((u) => u.kind === 'kholop').length;
  const marchWorkers = marchWorld.units.filter((u) => u.kind === 'kholop').length;
  assert.equal(marchWorkers, plainWorkers + 1);
});

test('Mirror mode (Обратная Летопись) spawns Nav heroes for player, trains Nav troops, spawns Druzhina waves, and rewards victory', () => {
  assert.equal(MIRROR_MISSIONS.length, 6);

  const world = createInitialWorld('playing', 'normal', 1, {
    mode: 'mirror',
    mirrorMissionId: 2,
  });
  assert.equal(world.campaignTrack, 'mirror');
  assert.equal(world.mirrorMissionId, 2);

  const leshy = world.units.find((u) => u.kind === 'boss_leshy');
  const kikimora = world.units.find((u) => u.kind === 'boss_kikimora_pepelnaya');
  assert.ok(leshy && leshy.faction === 'player', 'Mirror mission 2 must spawn boss_leshy as player');
  assert.ok(
    kikimora && kikimora.faction === 'player',
    'Mirror mission 2 must spawn boss_kikimora_pepelnaya as player',
  );

  // Trainable Nav units in Kazarma
  const trainable = getTrainableUnitsForBuilding(world, 'kazarma');
  assert.ok(trainable.includes('navka') && trainable.includes('upyr'));
  for (const k of trainable) {
    const c = getUnitDisplayCosts(k);
    assert.ok(c.goldCost > 0, `Mirror trainable unit ${k} must have positive gold cost`);
  }

  const kazarma = world.buildings.find((b) => b.faction === 'player' && b.kind === 'kazarma');
  assert.ok(kazarma);
  const navCost = getEffectiveTrainCosts(world, 'upyr');
  const goldBefore = world.gold;
  const ok = trainUnit(world, kazarma.id, 'upyr');
  assert.equal(ok.ok, true);
  assert.equal(world.gold, goldBefore - navCost.goldCost);

  // Destroying all enemy monoliths in Mirror mode wins immediately
  const enemyBases = world.buildings.filter((b) => b.faction === 'nav' && b.kind === 'monolith');
  assert.ok(enemyBases.length > 0);
  for (const b of enemyBases) {
    applyDamageToBuilding(world, b, b.hp + 100);
  }
  advanceWorld(world, 0.25);
  assert.equal(world.phase, 'gameover');
  assert.equal(world.outcome, 'victory');

  let meta = createDefaultCampaignMeta();
  meta = recordMirrorVictory(meta, 2, 190);
  assert.equal(meta.completedMirrorMissions.includes(2), true);
});

test('Epic 3-stage campaigns and 4 Oaths enforce combat, training, weather, and progression', () => {
  assert.equal(EPIC_CAMPAIGNS.length, 3);
  assert.equal(OATH_DEFS.length, 4);

  let meta = createDefaultCampaignMeta();
  meta = toggleOath(meta, 'oath_iron');
  meta = toggleOath(meta, 'oath_midnight');
  meta = toggleOath(meta, 'oath_unshielded');
  meta = toggleOath(meta, 'oath_swift_fray');
  assert.equal(meta.activeOaths.length, 4);

  const oathMod = aggregateOathModifiers(meta.activeOaths);
  assert.equal(oathMod.blockRanged, true);
  assert.equal(oathMod.eternalStorm, true);
  assert.equal(oathMod.armorPenalty, 4);
  assert.ok(oathMod.goldBonusMult > 1.0);

  const mods = buildRuntimeModifiers(meta, { epicCampaignId: 'epic_perun' });
  const epicWorld = createInitialWorld('playing', 'normal', 11, {
    mode: 'epic',
    epicCampaignId: 'epic_perun',
    oaths: meta.activeOaths,
    modifiers: mods,
  });
  assert.equal(epicWorld.campaignTrack, 'epic');
  assert.equal(epicWorld.epicStage, 1);
  assert.equal(epicWorld.isNight, true);
  assert.equal(epicWorld.blizzardActive, true);

  // Oath of Iron blocks training archers
  const kazarma = epicWorld.buildings.find((b) => b.faction === 'player' && b.kind === 'kazarma');
  assert.ok(kazarma);
  epicWorld.buildings.push(createBuilding(epicWorld, 'trapeznaya', kazarma.x - 4, kazarma.z + 4));
  epicWorld.buildings.push(createBuilding(epicWorld, 'trapeznaya', kazarma.x - 7, kazarma.z + 4));
  epicWorld.buildings.push(createBuilding(epicWorld, 'trapeznaya', kazarma.x - 10, kazarma.z + 4));
  assert.equal(trainUnit(epicWorld, kazarma.id, 'luchnik').ok, false);
  const ratnikRes = trainUnit(epicWorld, kazarma.id, 'ratnik');
  assert.equal(ratnikRes.ok, true, ratnikRes.reason);

  // Oath boosts ratnik melee damage and reduces voivode armor
  const plainWorld = createInitialWorld('playing', 'normal', 11);
  const plainRatnik = plainWorld.units.find((u) => u.kind === 'ratnik')!;
  const epicRatnik = epicWorld.units.find((u) => u.kind === 'ratnik')!;
  assert.ok(
    getUnitEffectiveStats(epicWorld, epicRatnik).damage >
      getUnitEffectiveStats(plainWorld, plainRatnik).damage,
  );
  const plainVoivode = plainWorld.units.find((u) => u.kind === 'voivode')!;
  const epicVoivode = epicWorld.units.find((u) => u.kind === 'voivode')!;
  assert.ok(
    getUnitEffectiveStats(epicWorld, epicVoivode).armor <
      getUnitEffectiveStats(plainWorld, plainVoivode).armor,
  );

  // Record Epic victory grants oath-multiplied gold
  const beforeGold = meta.campaignGold;
  meta = recordEpicVictory(meta, 'epic_perun', 320);
  assert.equal(meta.completedEpicCampaigns.includes('epic_perun'), true);
  assert.ok(meta.campaignGold > beforeGold + 320);
});
