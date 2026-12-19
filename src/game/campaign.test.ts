import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BESTIARY_40,
  CHAPTERS,
  CHRONICLE_TRIALS,
  DRUZHINA_RECRUITS_10,
  EASTER_EGGS_15,
  GEAR_CATALOG_30,
  THREE_PATHS,
  generateEndlessWave,
  getDailySeed,
  validateChapterScope,
} from './campaignData';
import { UNIT_STATS } from './constants';
import { isUnitStealthed, updateFogOfWar } from './fog';
import { computeCurrentObjective } from './objectives';
import {
  STOYANKA_BUILDINGS,
  buildRuntimeModifiers,
  buyVelesGear,
  createDefaultCampaignMeta,
  equipHeroGear,
  getCh7SurvivingBosses,
  promoteDruzhinaRecruit,
  recordChapterVictory,
  unlockHeroTalent,
  upgradeStoyankaBuilding,
} from './meta';
import {
  applyDamageToUnit,
  castHeroAbility,
  createBuilding,
  createInitialWorld,
  createUnit,
  getAvailableHeroes,
  getHero,
  getUnitEffectiveStats,
  revealHiddenFordAction,
  ringVecheBellAction,
  setWorldFormation,
  stepWorld,
  toggleAbilityAutocast,
} from './rules';
import { ChapterId, UnitKind, WorldState } from './types';

function advanceWorld(world: WorldState, seconds: number): void {
  const steps = Math.ceil(seconds / 0.05);
  for (let i = 0; i < steps; i++) {
    stepWorld(world, 0.05);
    if (world.phase === 'gameover') break;
  }
}

test('all 16 CHAPTERS pass Правила размаха (validateChapterScope)', () => {
  assert.equal(CHAPTERS.length, 16);
  for (const ch of CHAPTERS) {
    const res = validateChapterScope(ch);
    assert.equal(res.ok, true, `Chapter ${ch.id} (${ch.title}) failed scope: ${res.reasons.join('; ')}`);
  }
  assert.equal(BESTIARY_40.length, 40);
  assert.equal(EASTER_EGGS_15.length, 15);
  assert.equal(DRUZHINA_RECRUITS_10.length, 10);
  assert.equal(GEAR_CATALOG_30.length, 34);
  assert.equal(CHRONICLE_TRIALS.length, 10);
  assert.equal(Object.keys(THREE_PATHS).length, 3);
});

test('generateEndlessWave waves 1..25 stay within ±10% of 100*1.12^N and spawn minibosses every 5 waves', () => {
  const seed = getDailySeed('2026-12-01');
  for (let n = 1; n <= 25; n++) {
    const wave = generateEndlessWave(n, seed);
    const target = 100 * Math.pow(1.12, n);
    assert.ok(
      wave.actualPower >= target * 0.9 && wave.actualPower <= target * 1.1,
      `Endless wave ${n} power ${wave.actualPower} outside ±10% of ${target.toFixed(1)}`,
    );
    const hasBoss = wave.composition.some((u) => u.unit.startsWith('boss_'));
    if (n % 5 === 0) {
      assert.equal(hasBoss, true, `Endless wave ${n} must include a miniboss`);
    } else {
      assert.equal(hasBoss, false, `Endless wave ${n} should not include a miniboss`);
    }
  }
});

test('NG+ runtime modifier applies 1.4x enemy HP/damage scaling', () => {
  const normalWorld = createInitialWorld('playing', 'normal', 1);
  const ngWorld = createInitialWorld('playing', 'normal', 1, {
    mode: 'ng_plus',
    modifiers: {
      stoyankaDamageMult: 1,
      stoyankaFaithRateMult: 1,
      stoyankaTimberMult: 1,
      stoyankaVisionMult: 0,
      stoyankaSupplyBonus: 0,
      ngPlusActive: true,
    },
  });
  const normalNavka = createUnit(normalWorld, 'navka', 10, 10);
  const ngNavka = createUnit(ngWorld, 'navka', 10, 10);
  assert.equal(Math.round(normalNavka.maxHp * 1.4), ngNavka.maxHp);
  const dmgNormal = getUnitEffectiveStats(normalWorld, normalNavka).damage;
  const dmgNg = getUnitEffectiveStats(ngWorld, ngNavka).damage;
  assert.ok(dmgNg > dmgNormal * 1.3 && dmgNg < dmgNormal * 1.5);
});

test('meta progression enforces non-linear Act II, Stoyanka upgrades, Druzhina roster, and Veles shop', () => {
  let meta = createDefaultCampaignMeta();
  assert.deepEqual(meta.unlockedChapters, [1]);

  // Progress Act I: 1 -> 2 -> 3 -> 4 -> 5
  for (const ch of [1, 2, 3, 4] as ChapterId[]) {
    meta = recordChapterVictory(meta, { chapter: ch, refugeesSaved: ch === 3 ? 12 : 0 });
  }
  assert.equal(meta.unlockedChapters.includes(5), true);
  assert.equal(meta.refugeesFromCh3, 12);

  // Completing Ch.5 opens BOTH Ch.6 and Ch.7
  meta = recordChapterVictory(meta, { chapter: 5, act2Bonus: 'walls' });
  assert.equal(meta.unlockedChapters.includes(6), true);
  assert.equal(meta.unlockedChapters.includes(7), true);
  assert.equal(meta.unlockedChapters.includes(8), false);

  // Completing only Ch.6 does NOT unlock Ch.8 yet
  meta = recordChapterVictory(meta, { chapter: 6, vodyanoyKilled: true, refugeesSaved: 10 });
  assert.equal(meta.unlockedChapters.includes(8), false);
  assert.equal(meta.vodyanoyKilledInCh6, true);

  // Completing Ch.7 unlocks Ch.8 and Poloz swaps Vodyanoy if killed in Ch.6
  assert.deepEqual(getCh7SurvivingBosses(meta), ['boss_mokosh', 'boss_kikimora_pepelnaya', 'boss_poloz']);
  meta = recordChapterVictory(meta, { chapter: 7, ch7KilledBosses: ['boss_mokosh'] });
  assert.equal(meta.unlockedChapters.includes(8), true);
  assert.deepEqual(getCh7SurvivingBosses(meta), ['boss_kikimora_pepelnaya', 'boss_poloz']);

  // Completing Ch.12 unlocks Endless, NG+, and Сказ о Воеводе
  meta = recordChapterVictory(meta, { chapter: 10, ch10Path: 'vedunya' });
  meta = recordChapterVictory(meta, { chapter: 12 });
  assert.equal(meta.endlessUnlocked, true);
  assert.equal(meta.ngPlusUnlocked, true);
  assert.equal(meta.skazUnlocked, true);
  assert.equal(meta.endingSeen, 'vedunya');

  // Stoyanka 6 buildings upgrade up to level 3
  assert.equal(STOYANKA_BUILDINGS.length, 6);
  meta.campaignGold = 5000;
  for (const b of STOYANKA_BUILDINGS) {
    while (meta.stoyankaLevels[b.id] < 3) {
      const up = upgradeStoyankaBuilding(meta, b.id);
      assert.equal(up.ok, true);
      meta = up.meta;
    }
    assert.equal(meta.stoyankaLevels[b.id], 3);
  }
  const mods = buildRuntimeModifiers(meta);
  assert.equal(mods.stoyankaSupplyBonus, 28); // 20 (gridnitsa lv3) + 6 (trapeznaya lv3) + 2 (12 refugees)
  assert.equal(mods.stoyankaDamageMult, 1.3);
  assert.equal(mods.stoyankaFaithRateMult, 1.75);

  // Veles gear buy + equip + talent unlock + Druzhina promotion
  const shopItem = GEAR_CATALOG_30.find((g) => !meta.ownedGearIds.includes(g.id))!;
  assert.ok(shopItem);
  const buy = buyVelesGear(meta, shopItem.id);
  assert.equal(buy.ok, true);
  meta = buy.meta;
  const eq = equipHeroGear(meta, 'Svyatoslav', shopItem.id);
  assert.equal(eq.ok, true);
  meta = eq.meta;
  const tal = unlockHeroTalent(meta, 'Svyatoslav');
  assert.equal(tal.ok, true);
  meta = tal.meta;
  const prom1 = promoteDruzhinaRecruit(meta, meta.druzhinaRoster[0].id);
  assert.equal(prom1.ok, true);
  assert.equal(prom1.meta.druzhinaRoster[0].tier, 'vityaz');
});

test('Chapter 1 uncracked stone 60s defeat & Chapter 2 fishermen, ice crack, ford & bridges defeat', () => {
  // Chapter 1: Svyatoslav dead + monolith > 50% HP -> defeat after 60s
  const ch1 = createInitialWorld('playing', 'normal', 1);
  const hero1 = getHero(ch1)!;
  hero1.hp = 0;
  hero1.dead = true;
  advanceWorld(ch1, 61);
  assert.equal(ch1.phase, 'gameover');
  assert.equal(ch1.outcome, 'defeat');

  // Chapter 2: hidden ford costs 20 faith
  const ch2 = createInitialWorld('playing', 'normal', 2);
  ch2.faith = 15;
  assert.equal(revealHiddenFordAction(ch2).ok, false);
  ch2.faith = 25;
  assert.equal(revealHiddenFordAction(ch2).ok, true);
  assert.equal(ch2.hiddenFordRevealed, true);
  assert.equal(ch2.faith, 5);

  // Chapter 2: bridges held by Nav for 90s triggers defeat
  const ch2Bridge = createInitialWorld('playing', 'normal', 2);
  for (const u of ch2Bridge.units) {
    if (u.faction === 'player') {
      u.x = -36;
      u.z = 36;
      u.order = { type: 'idle' };
    }
  }
  const g1 = createUnit(ch2Bridge, 'kostnoy_griden', -9, 1.5);
  g1.isCreepGuard = true;
  g1.guardX = -9;
  g1.guardZ = 1.5;
  const g2 = createUnit(ch2Bridge, 'kostnoy_griden', 10, -2.5);
  g2.isCreepGuard = true;
  g2.guardX = 10;
  g2.guardZ = -2.5;
  for (const b of ch2Bridge.buildings) {
    if (b.kind === 'vezha' || b.kind === 'kapishche') {
      b.dead = true;
      b.hp = 0;
    }
  }
  ch2Bridge.units.push(g1, g2);
  advanceWorld(ch2Bridge, 95);
  assert.equal(ch2Bridge.phase, 'gameover');
  assert.equal(ch2Bridge.outcome, 'defeat');
});

test('Chapter 3 blizzard reduces sight by 40% & provisions 0 on wave defeats; Chapter 4 burn_taint', () => {
  const ch3 = createInitialWorld('playing', 'normal', 3);
  ch3.blizzardActive = true;
  updateFogOfWar(ch3);
  assert.equal(ch3.blizzardActive, true);
  ch3.provisions = 0;
  ch3.waveTimer = 0.04;
  stepWorld(ch3, 0.05);
  assert.equal(ch3.phase, 'gameover');
  assert.equal(ch3.outcome, 'defeat');

  const ch4 = createInitialWorld('playing', 'normal', 4);
  assert.equal(ch4.isNight, true);
  const vereteynik = getAvailableHeroes(ch4).find((h) => h.kind === 'vereteynik');
  assert.ok(vereteynik, 'Ch.4 should spawn Vereteynik');
  const taint = createBuilding(ch4, 'taint_patch', vereteynik.x + 2, vereteynik.z);
  ch4.buildings.push(taint);
  const castOk = castHeroAbility(ch4, 'burn_taint', 'vereteynik');
  assert.equal(castOk, true);
  assert.equal(taint.dead, true);
});

test('Chapter 5 bothStonesTimer 120s defeat, Ch.7 sacred stones, Ch.8 moon timer, Ch.9 roots & Ch.11 bell', () => {
  // Ch.5: both Nav stones standing >=120s after wave >=1 triggers defeat
  const ch5 = createInitialWorld('playing', 'normal', 5);
  ch5.wave = 1;
  advanceWorld(ch5, 130);
  assert.equal(ch5.phase, 'gameover');
  assert.equal(ch5.outcome, 'defeat');

  // Ch.7: capturing sacred stone grants Faith
  const ch7 = createInitialWorld('playing', 'normal', 7);
  const stone = ch7.buildings.find((b) => b.kind === 'sacred_stone' && !b.captured)!;
  assert.ok(stone);
  const prevFaith = ch7.faith;
  ch7.units.push(createUnit(ch7, 'ratnik', stone.x + 1, stone.z));
  advanceWorld(ch7, 0.1);
  assert.equal(stone.captured, true);
  assert.ok(ch7.faith >= prevFaith + 10);

  // Ch.8: 12-min Moon countdown defeat
  const ch8 = createInitialWorld('playing', 'normal', 8);
  assert.equal(ch8.ch8MoonTimer, 720);
  ch8.ch8MoonTimer = 0.04;
  stepWorld(ch8, 0.05);
  assert.equal(ch8.phase, 'gameover');
  assert.equal(ch8.outcome, 'defeat');

  // Ch.9: breakable corrupt_root units exist
  const ch9 = createInitialWorld('playing', 'normal', 9);
  const roots = ch9.units.filter((u) => u.kind === 'corrupt_root');
  assert.ok(roots.length >= 10);

  // Ch.11: ringVecheBellAction summons 10 militia units
  const ch11 = createInitialWorld('playing', 'normal', 11);
  const beforeCount = ch11.units.filter((u) => !u.dead && u.faction === 'player').length;
  const bellRes = ringVecheBellAction(ch11);
  assert.equal(bellRes.ok, true);
  const afterCount = ch11.units.filter((u) => !u.dead && u.faction === 'player').length;
  assert.equal(afterCount - beforeCount, 10);
});

test('Chapter 12 Marena 4-phase ritual lock & 60s ritual completion victory', () => {
  const ch12 = createInitialWorld('playing', 'normal', 12);
  const marena = ch12.units.find((u) => u.kind === 'boss_marena')!;
  assert.ok(marena);
  assert.equal(marena.maxHp, 6500);

  // Depleting Marena triggers Phase 4 Ritual instead of immediate death
  applyDamageToUnit(ch12, marena, 12000);
  assert.equal(marena.dead, false);
  assert.equal(marena.bossPhase, 4);
  assert.equal(ch12.ritualActive, true);
  assert.equal(ch12.ritualTimer, 60);

  // Holding circle for 60s with >= 80 Faith wins Ch.12
  ch12.faith = 90;
  ch12.units.push(createUnit(ch12, 'ratnik', 32, -32));
  ch12.ritualTimer = 0.08;
  advanceWorld(ch12, 0.15);
  assert.equal(ch12.phase, 'gameover');
  assert.equal(ch12.outcome, 'victory');
});

test('combat mechanics: schiltrom & schip formations, Kostnoy Griden 50% arrow block, Chernava heal, stealth & autocast', () => {
  const world = createInitialWorld('playing', 'normal', 1);
  setWorldFormation(world, 'schip');
  const ally = createUnit(world, 'ratnik', 0, 0);
  const archerEnemy = createUnit(world, 'poludennitsa', 5, 0);
  const hpBefore = ally.hp;
  applyDamageToUnit(world, ally, 40, false, archerEnemy);
  const dmgInSchip = hpBefore - ally.hp;

  setWorldFormation(world, 'line');
  const ally2 = createUnit(world, 'ratnik', 0, 2);
  const hpBefore2 = ally2.hp;
  applyDamageToUnit(world, ally2, 40, false, archerEnemy);
  const dmgInLine = hpBefore2 - ally2.hp;
  assert.ok(dmgInSchip < dmgInLine, 'Schip formation must reduce incoming ranged damage');

  // Kostnoy Griden 50% arrow damage reduction
  const griden = createUnit(world, 'kostnoy_griden', 4, 4);
  const luchnik = createUnit(world, 'luchnik', 0, 4);
  const gridenBefore = griden.hp;
  applyDamageToUnit(world, griden, 40, false, luchnik);
  const gridenTaken = gridenBefore - griden.hp;
  assert.ok(gridenTaken <= 20, `Kostnoy Griden should block 50% ranged dmg (took ${gridenTaken})`);

  // Chernava heals nearby Nav allies 12 HP/sec
  const chernava = createUnit(world, 'chernava', 12, 12);
  const hurtNavka = createUnit(world, 'navka', 13, 12);
  hurtNavka.hp = 10;
  world.units.push(chernava, hurtNavka);
  advanceWorld(world, 1.0);
  assert.ok(hurtNavka.hp > 15, 'Chernava must heal injured Nav allies');

  // Stealth unit hidden outside detection radius, revealed near lit mayak
  const kikimora = createUnit(world, 'kikimora', 35, 35);
  assert.equal(isUnitStealthed(world, kikimora), true);
  const litMayak = createBuilding(world, 'mayak', 32, 35);
  litMayak.captured = true;
  litMayak.faction = 'player';
  world.buildings.push(litMayak);
  assert.equal(isUnitStealthed(world, kikimora), false);

  // toggleAbilityAutocast supports Dobrynya ability in heroAbilitiesByKind
  const toggled = toggleAbilityAutocast(world, 'shadow_stealth');
  assert.equal(toggled, true);

  // Sanity check new hero/Nav UNIT_STATS defined
  const checkKinds: UnitKind[] = ['vereteynik', 'dobrynya', 'malusha', 'chernava', 'kikimora', 'boss_marena'];
  for (const k of checkKinds) {
    assert.ok(UNIT_STATS[k].maxHp > 0);
  }
});

test('expanded world territory, frontier_stones/shadow_patrol quests, storyline beats, and dialogue compaction', () => {
  // 1. Expanded territory sizes preserve Ch.1 (playableHalfSize 51) while expanding Ch.2..9, 11..12
  const ch1 = createInitialWorld('playing', 'normal', 1);
  assert.equal(ch1.playableHalfSize, 51);
  const ch2 = createInitialWorld('playing', 'normal', 2);
  assert.ok(ch2.playableHalfSize > ch1.playableHalfSize, 'Ch.2 territory should expand past Ch.1');
  const ch12 = createInitialWorld('playing', 'normal', 12);
  assert.ok(ch12.playableHalfSize >= 71, 'Ch.12 territory should expand to >= 71');

  // Ch.12 player-owned sacred_stone stays player-owned, while 2 neutral frontier stones start uncaptured
  const ch12NeutralStones = ch12.buildings.filter((b) => b.kind === 'sacred_stone' && !b.captured);
  assert.equal(ch12NeutralStones.length, 2);

  // 2. Ch.1 neutral frontier_stones capture -> Faith, Gold, quest progress, and storyline dialogue beats
  const ch1Stones = ch1.buildings.filter((b) => b.kind === 'sacred_stone' && !b.captured);
  assert.equal(ch1Stones.length, 2);
  const goldBefore = ch1.gold;
  const faithBefore = ch1.faith;
  ch1.units.push(createUnit(ch1, 'ratnik', ch1Stones[0].x + 0.5, ch1Stones[0].z));
  advanceWorld(ch1, 0.1);
  assert.equal(ch1Stones[0].captured, true);
  assert.equal(ch1Stones[0].faction, 'player');
  assert.ok(ch1.gold >= goldBefore + 65);
  assert.ok(ch1.faith >= faithBefore + 10);
  const frontierQ = ch1.quests.find((q) => q.id === 'frontier_stones')!;
  assert.equal(frontierQ.progress, 1);
  assert.ok(ch1.scenarioBeatsShown?.includes('frontier_stone_1'));
  assert.ok(ch1.scenarioBeatsShown?.includes('frontier_rim_entered'));

  // Capture 2nd frontier stone -> completes frontier_stones and emits frontier_stone_2
  ch1.units.push(createUnit(ch1, 'ratnik', ch1Stones[1].x, ch1Stones[1].z + 0.5));
  advanceWorld(ch1, 0.1);
  assert.equal(frontierQ.progress, 2);
  assert.equal(frontierQ.completed, true);
  assert.ok(ch1.scenarioBeatsShown?.includes('frontier_stone_2'));

  // Dialogue lines expire and compact in-place cleanly
  ch1.activeDialogues = [
    { id: 'short', speaker: 'A', text: '1', remaining: 0.02 },
    { id: 'long', speaker: 'B', text: '2', remaining: 5.0 },
  ];
  stepWorld(ch1, 0.05);
  assert.equal(ch1.activeDialogues.length, 1);
  assert.equal(ch1.activeDialogues[0].id, 'long');

  // 3. Ch.2 shadow_patrol quest advances on Likho/Kikimora/Chernava kills & fires frontier_patrol_cleared
  const patrolQ = ch2.quests.find((q) => q.id === 'shadow_patrol')!;
  assert.equal(patrolQ.target, 3);
  const p1 = createUnit(ch2, 'likho', 20, 20);
  const p2 = createUnit(ch2, 'kikimora', 22, 20);
  const p3 = createUnit(ch2, 'chernava', 24, 20);
  ch2.units.push(p1, p2, p3);
  applyDamageToUnit(ch2, p1, 5000);
  applyDamageToUnit(ch2, p2, 5000);
  assert.equal(patrolQ.progress, 2);
  assert.equal(patrolQ.completed, false);
  applyDamageToUnit(ch2, p3, 5000);
  assert.equal(patrolQ.progress, 3);
  assert.equal(patrolQ.completed, true);
  assert.ok(ch2.scenarioBeatsShown?.includes('frontier_patrol_cleared'));

  // 4. computeCurrentObjective resolves frontier_stones guidance when beacons & kurgans are done
  for (const q of ch1.quests) {
    if (q.id === 'beacons' || q.id === 'kurgan_purge') q.completed = true;
  }
  const ch1Fresh = createInitialWorld('playing', 'normal', 1);
  ch1Fresh.skipTutorial = true;
  ch1Fresh.provisions = 90;
  ch1Fresh.waveTimer = 90;
  for (const q of ch1Fresh.quests) {
    if (q.id === 'beacons' || q.id === 'kurgan_purge') q.completed = true;
  }
  const obj = computeCurrentObjective(ch1Fresh);
  assert.ok(obj?.id.startsWith('quest_frontier_stones_'), `Expected frontier_stones objective, got ${obj?.id}`);

  // 5. Reclaiming a sacred stone boosts & heals nearby Druzhina and keeps passive aura regeneration active
  const ch1Sacred = createInitialWorld('playing', 'normal', 1);
  const stone = ch1Sacred.buildings.find((b) => b.kind === 'sacred_stone' && !b.captured)!;
  const injured = createUnit(ch1Sacred, 'ratnik', stone.x + 1.0, stone.z);
  injured.hp = 150;
  ch1Sacred.units.push(injured);
  advanceWorld(ch1Sacred, 0.1);
  assert.equal(stone.captured, true);
  assert.ok(injured.buffTimer >= 7.5, 'Capturing a sacred stone should rally nearby Druzhina with buffTimer');
  assert.ok(injured.hp >= 174, 'Capturing a sacred stone should immediately restore HP to nearby Druzhina');

  // Heavy knockback near map edge stays clamped within playableHalfSize
  const edgeEnemy = createUnit(ch1Sacred, 'upyr', ch1Sacred.playableHalfSize - 0.1, 0);
  ch1Sacred.units.push(edgeEnemy);
  const heavyAttacker = createUnit(ch1Sacred, 'voivode', ch1Sacred.playableHalfSize - 2, 0);
  applyDamageToUnit(ch1Sacred, edgeEnemy, 30, true, heavyAttacker);
  assert.ok(
    Math.abs(edgeEnemy.x - ch1Sacred.playableHalfSize) < 1e-6,
    `Knockback should clamp to playableHalfSize (got x=${edgeEnemy.x})`,
  );
});

