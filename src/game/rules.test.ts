import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearStealthDetectorCache,
  downsampleFogForMinimap,
  getFogStateAt,
  getUnitSightRadius,
  isUnitStealthed,
  MINIMAP_FOG_SIZE,
  rebuildStealthDetectors,
} from './fog';
import { computeCurrentObjective } from './objectives';
import { deserializeWorld, serializeWorld } from './persistence';
import {
  applyDamageToBuilding,
  applyDamageToUnit,
  assignControlGroup,
  buyRelicFromMerchant,
  canPlaceBuilding,
  castHeroAbility,
  createInitialWorld,
  createUnit,
  getHero,
  getHero2,
  getMaxProvisions,
  getSupplyCounts,
  getTerrainSpeedMult,
  getUnitEffectiveStats,
  issueGatherOrder,
  issueMoveOrder,
  recallControlGroup,
  researchUpgrade,
  setBuildingRallyPoint,
  setWorkerRole,
  setWorldFormation,
  startBuildingConstruction,
  stepWorld,
  toggleAbilityAutocast,
  toggleAutoBuild,
  trainUnit,
  triggerHeroJump,
  useHeroRelic,
} from './rules';

test('initial world spawns hero, stronghold, monolith, resources, and supply counts', () => {
  const world = createInitialWorld('playing');
  const hero = getHero(world);
  assert.ok(hero, 'Hero Voivode should exist');
  assert.equal(hero.level, 1);

  const supply = getSupplyCounts(world);
  assert.ok(supply.cap >= 20);
  assert.ok(supply.used > 0 && supply.used < supply.cap);
});

test('worker harvests gold and deposits it into player treasury', () => {
  const world = createInitialWorld('playing');
  const startGold = world.gold;
  // Simulate 12 seconds so the gold worker completes a trip
  for (let i = 0; i < 240; i++) {
    stepWorld(world, 0.05);
  }
  assert.ok(world.gold > startGold, `Expected gold (${world.gold}) to exceed starting gold (${startGold})`);
});

test('training unit deducts cost, queues production, and spawns finished unit', () => {
  const world = createInitialWorld('playing');
  const kazarma = world.buildings.find((b) => b.kind === 'kazarma');
  assert.ok(kazarma);
  const beforeGold = world.gold;
  const beforeCount = world.units.filter((u) => u.kind === 'ratnik').length;

  const res = trainUnit(world, kazarma.id, 'ratnik');
  assert.equal(res.ok, true);
  assert.ok(world.gold < beforeGold);
  assert.equal(kazarma.queue.length, 1);

  // Advance enough simulation time for ratnik (5s) to finish
  for (let i = 0; i < 120; i++) {
    stepWorld(world, 0.05);
  }
  const afterCount = world.units.filter((u) => u.kind === 'ratnik').length;
  assert.equal(afterCount, beforeCount + 1);
});

test('hero Thunder Clap deals AoE damage, consumes mana, and sets cooldown', () => {
  const world = createInitialWorld('playing');
  const hero = getHero(world)!;
  const enemy = createUnit(world, 'upyr', hero.x + 2, hero.z);
  world.units.push(enemy);
  const startHp = enemy.hp;
  const startMp = hero.mp;

  const castOk = castHeroAbility(world, 'thunder_clap');
  assert.equal(castOk, true);
  assert.ok(enemy.hp < startHp);
  assert.ok(enemy.slowTimer > 0);
  assert.ok(hero.mp < startMp);
  assert.ok(world.abilities[0].remainingCooldown > 0);
});

test('move order advances selected unit toward destination', () => {
  const world = createInitialWorld('playing');
  const hero = getHero(world)!;
  const startX = hero.x;
  const startZ = hero.z;

  issueMoveOrder(world, [hero.id], startX + 5, startZ - 5);
  for (let i = 0; i < 20; i++) {
    stepWorld(world, 0.05);
  }
  assert.ok(hero.x > startX + 1.5);
  assert.ok(hero.z < startZ - 1.5);
});

test('likho ranged enemy kites away when melee unit gets too close', () => {
  const world = createInitialWorld('playing');
  world.units = world.units.filter((u) => u.faction === 'player');
  const likho = createUnit(world, 'likho', 0, 0);
  likho.attackTimer = 1.0; // on cooldown so it chooses to kite
  const ratnik = createUnit(world, 'ratnik', 2.0, 0);
  world.units.push(likho, ratnik);

  const startX = likho.x;
  stepWorld(world, 0.05);
  assert.ok(likho.x < startX, 'Likho should retreat away from close melee threat');
});

test('hero leap arcs in 3D, moves hero to target, slams enemies on landing, and enforces cooldown', () => {
  const world = createInitialWorld('playing');
  const hero = getHero(world)!;
  const targetX = hero.x + 5;
  const targetZ = hero.z - 5;
  const enemy = createUnit(world, 'upyr', targetX + 1.8, targetZ);
  world.units.push(enemy);
  const enemyHpBefore = enemy.hp;

  const jumped = triggerHeroJump(world, targetX, targetZ);
  assert.equal(jumped, true);
  assert.equal(triggerHeroJump(world, targetX, targetZ), false, 'Cannot double jump mid-air');

  // Mid-air check
  for (let i = 0; i < 5; i++) {
    stepWorld(world, 0.05);
  }
  assert.ok(hero.y > 1.0, `Expected hero airborne height > 1.0, got ${hero.y}`);

  // Complete landing
  for (let i = 0; i < 12; i++) {
    stepWorld(world, 0.05);
  }
  assert.equal(hero.y, 0);
  assert.ok(Math.hypot(hero.x - targetX, hero.z - targetZ) < 1.5);
  assert.ok(enemy.hp < enemyHpBefore, 'Landing shockwave should damage nearby Nav enemies');
  assert.ok(hero.jumpCooldown > 0, 'Cooldown should activate after landing');
});

test('difficulty presets scale starting resources and enemy vitality', () => {
  const story = createInitialWorld('playing', 'story');
  const nightmare = createInitialWorld('playing', 'nightmare');

  assert.ok(story.gold > nightmare.gold);
  assert.ok(story.wood > nightmare.wood);

  const storyUpyr = story.units.find((u) => u.kind === 'upyr')!;
  const nightmareUpyr = nightmare.units.find((u) => u.kind === 'upyr')!;
  assert.ok(nightmareUpyr.maxHp > storyUpyr.maxHp);
});

test('destroying the Cursed Monolith triggers victory', () => {
  const world = createInitialWorld('playing');
  const monolith = world.buildings.find((b) => b.kind === 'monolith')!;
  applyDamageToBuilding(world, monolith, 5000);
  stepWorld(world, 0.05);
  assert.equal(world.phase, 'gameover');
  assert.equal(world.outcome, 'victory');
});

test('losing stronghold and hero triggers defeat', () => {
  const world = createInitialWorld('playing');
  const detinets = world.buildings.find((b) => b.kind === 'detinets')!;
  const hero = getHero(world)!;
  applyDamageToBuilding(world, detinets, 5000);
  applyDamageToUnit(world, hero, 5000, true);
  stepWorld(world, 0.05);
  assert.equal(world.phase, 'gameover');
  assert.equal(world.outcome, 'defeat');
});

test('fog of war hides unexplored monolith, reveals live sight, and fades explored area to shroud', () => {
  const world = createInitialWorld('playing');
  const monolith = world.buildings.find((b) => b.kind === 'monolith')!;
  assert.equal(getFogStateAt(world, monolith.x, monolith.z), 0, 'Nav Stone starts unexplored');
  assert.equal(getFogStateAt(world, -18, 17), 2, 'Detinets Keep starts in live sight');

  const scout = createUnit(world, 'ratnik', 4, -4);
  world.units.push(scout);
  stepWorld(world, 0.05);
  assert.equal(getFogStateAt(world, 4, -4), 2, 'Scout reveals current position');

  // Remove scout so (4, -4) drops out of all live sight discs
  world.units = world.units.filter((u) => u.id !== scout.id);
  stepWorld(world, 0.05);
  assert.equal(getFogStateAt(world, 4, -4), 1, 'Previously seen tile transitions to explored shroud');
});

test('worker building construction validates placement, deducts cost, and completes watchtower', () => {
  const world = createInitialWorld('playing');
  assert.equal(canPlaceBuilding(world, 'vezha', 5, 5).ok, false, 'Should reject building directly in river');
  assert.equal(canPlaceBuilding(world, 'vezha', -14, 7).ok, true, 'Clear sanctuary ground should be valid');

  const worker = world.units.find((u) => u.kind === 'kholop')!;
  const beforeGold = world.gold;
  const beforeWood = world.wood;

  const built = startBuildingConstruction(world, [worker.id], 'vezha', -14, 7);
  assert.equal(built.ok, true);
  assert.ok(built.buildingId);
  const building = world.buildings.find((b) => b.id === built.buildingId)!;
  assert.ok(building);
  assert.equal(building.underConstruction, true);
  assert.ok(world.gold < beforeGold && world.wood < beforeWood);

  // Simulate worker walking and building (6.5s build time + short walk)
  for (let i = 0; i < 240; i++) {
    stepWorld(world, 0.05);
  }
  assert.equal(building.underConstruction, false, 'Watchtower should finish constructing');
  assert.equal(building.hp, building.maxHp);
});

test('Shrine of Rod summons unique Vedunya Lada who casts Moroz Chill and Spirit Wolves', () => {
  const world = createInitialWorld('playing');
  world.gold = 900;
  world.wood = 500;
  const kapishche = world.buildings.find((b) => b.kind === 'kapishche')!;
  assert.ok(kapishche);

  const train1 = trainUnit(world, kapishche.id, 'vedunya');
  assert.equal(train1.ok, true);
  assert.equal(trainUnit(world, kapishche.id, 'vedunya').ok, false, 'Cannot queue duplicate Vedunya');

  for (let i = 0; i < 190; i++) {
    stepWorld(world, 0.05);
  }
  const hero2 = getHero2(world);
  assert.ok(hero2, 'Vedunya Lada should spawn from Shrine of Rod');
  assert.equal(trainUnit(world, kapishche.id, 'vedunya').ok, false, 'Cannot summon second Vedunya while alive');

  // Test Moroz Chill (frost_nova)
  const enemy = createUnit(world, 'upyr', hero2.x + 2, hero2.z);
  world.units.push(enemy);
  const enemyHpBefore = enemy.hp;
  assert.equal(castHeroAbility(world, 'frost_nova'), true);
  assert.ok(enemy.hp < enemyHpBefore);
  assert.ok(enemy.slowTimer > 0);

  // Test Spirit Wolves summon and clean expiration
  assert.equal(castHeroAbility(world, 'summon_wolf'), true);
  const wolves = world.units.filter((u) => u.kind === 'spirit_wolf' && !u.dead);
  assert.equal(wolves.length, 2);

  const lostBefore = world.unitsLost;
  for (let i = 0; i < 460; i++) {
    stepWorld(world, 0.05);
  }
  assert.equal(
    world.units.filter((u) => u.kind === 'spirit_wolf' && !u.dead).length,
    0,
    'Spirit wolves should expire after 22s',
  );
  assert.ok(world.unitsLost >= lostBefore);
});

test('researching Forged Blades and Oak Shields upgrades damage, armor, and maxHP for existing and new units', () => {
  const world = createInitialWorld('playing');
  world.gold = 900;
  world.wood = 500;
  const hero = getHero(world)!;
  const kazarma = world.buildings.find((b) => b.kind === 'kazarma')!;
  const detinets = world.buildings.find((b) => b.kind === 'detinets')!;

  const baseHeroDmg = getUnitEffectiveStats(world, hero).damage;
  const baseHeroArmor = getUnitEffectiveStats(world, hero).armor;
  const baseHeroMaxHp = hero.maxHp;

  const r1 = researchUpgrade(world, kazarma.id, 'forged_blades');
  const r2 = researchUpgrade(world, detinets.id, 'oak_shields');
  assert.equal(r1.ok, true);
  assert.equal(r2.ok, true);
  assert.equal(researchUpgrade(world, kazarma.id, 'bodkin_arrows').ok, false, 'Cannot research two techs simultaneously in same building');

  for (let i = 0; i < 170; i++) {
    stepWorld(world, 0.05);
  }
  assert.equal(world.upgrades.forged_blades, 1);
  assert.equal(world.upgrades.oak_shields, 1);
  assert.equal(getUnitEffectiveStats(world, hero).damage, baseHeroDmg + 4);
  assert.equal(getUnitEffectiveStats(world, hero).armor, baseHeroArmor + 2);
  assert.equal(hero.maxHp, baseHeroMaxHp + 30);

  const freshRatnik = createUnit(world, 'ratnik', -10, 12);
  assert.equal(freshRatnik.maxHp, 340, 'Newly trained Ratnik should inherit Oak Shields +30 HP');
});

test('creep guards hold camp post, drop relics on death, and hero picks up & uses relics', () => {
  const world = createInitialWorld('playing');
  const hero = getHero(world)!;
  assert.deepEqual(hero.inventory, ['living_water'], 'Voivode starts with Living Water in slot 0');

  const guard = world.units.find((u) => u.isCreepGuard && u.dropRelicId === 'perun_amulet')!;
  assert.ok(guard, 'NW Kurgan camp should have Perun Amulet guardian');
  const gx = guard.guardX!;
  const gz = guard.guardZ!;

  // Step 4s with no enemies near NW camp — creep guard must remain at camp post
  for (let i = 0; i < 80; i++) {
    stepWorld(world, 0.05);
  }
  assert.ok(Math.hypot(guard.x - gx, guard.z - gz) < 2.0, 'Creep guard should guard post rather than march');

  // Slay the guardian and verify relic drop
  applyDamageToUnit(world, guard, 5000, true);
  assert.equal(guard.dead, true);
  assert.ok(world.relicDrops.some((d) => d.relicId === 'perun_amulet'));

  // Move hero onto drop and step past the 0.055s kill hitstop for auto-pickup
  const drop = world.relicDrops.find((d) => d.relicId === 'perun_amulet')!;
  const dmgBefore = getUnitEffectiveStats(world, hero).damage;
  const mpBefore = hero.maxMp;
  hero.x = drop.x;
  hero.z = drop.z;
  for (let i = 0; i < 4; i++) {
    stepWorld(world, 0.05);
  }

  assert.ok(hero.inventory?.includes('perun_amulet'));
  assert.equal(world.relicDrops.some((d) => d.id === drop.id), false);
  assert.ok(getUnitEffectiveStats(world, hero).damage >= dmgBefore + 12);
  assert.equal(hero.maxMp, mpBefore + 50);

  // Also test Veles Cloak sight bonus and consuming Living Water
  const velesSightBefore = getUnitSightRadius(hero);
  hero.inventory!.push('veles_cloak');
  assert.equal(getUnitSightRadius(hero), velesSightBefore + 4);

  hero.hp = 200;
  hero.mp = 40;
  const used = useHeroRelic(world, hero.id, 0);
  assert.equal(used, true);
  assert.equal(hero.hp, 460);
  assert.equal(hero.mp, 130);
  assert.equal(hero.inventory!.includes('living_water'), false);
});

test('campaign chapters scale monolith objectives and starting heroes cleanly', () => {
  const ch2 = createInitialWorld('playing', 'normal', 2);
  const monoliths = ch2.buildings.filter((b) => b.kind === 'monolith');
  assert.equal(monoliths.length, 2, 'Chapter 2 should spawn 2 Nav Stones');
  assert.equal(ch2.maxWaves, 5);

  // Destroying 1 monolith must NOT trigger victory
  applyDamageToBuilding(ch2, monoliths[0], 5000);
  stepWorld(ch2, 0.05);
  assert.equal(ch2.phase, 'playing');

  // Destroying the second monolith triggers victory
  applyDamageToBuilding(ch2, monoliths[1], 5000);
  stepWorld(ch2, 0.05);
  assert.equal(ch2.phase, 'gameover');
  assert.equal(ch2.outcome, 'victory');

  const ch3 = createInitialWorld('playing', 'normal', 3);
  assert.ok(getHero(ch3) && getHero2(ch3), 'Chapter 3 starts with both Voivode and Vedunya');
});

test('squad formations produce distinct geometric target coordinates', () => {
  const world = createInitialWorld('playing');
  const combatIds = world.units
    .filter((u) => !u.dead && u.faction === 'player' && u.kind !== 'kholop')
    .map((u) => u.id);
  assert.ok(combatIds.length >= 4);

  const getTargets = (formation: 'line' | 'wedge' | 'box') => {
    setWorldFormation(world, formation);
    issueMoveOrder(world, combatIds, 4, -4);
    return combatIds
      .map((id) => {
        const ord = world.units.find((u) => u.id === id)!.order;
        return ord.type === 'move' ? `${ord.x.toFixed(2)},${ord.z.toFixed(2)}` : '';
      })
      .join('|');
  };

  const lineTargets = getTargets('line');
  const wedgeTargets = getTargets('wedge');
  const boxTargets = getTargets('box');
  assert.notEqual(lineTargets, wedgeTargets);
  assert.notEqual(wedgeTargets, boxTargets);
});

test('control groups bind, recall, and prune dead members automatically', () => {
  const world = createInitialWorld('playing');
  const hero = getHero(world)!;
  const ratnik = world.units.find((u) => u.kind === 'ratnik')!;

  assignControlGroup(world, 1, [hero.id, ratnik.id]);
  assert.deepEqual(recallControlGroup(world, 1), [hero.id, ratnik.id]);

  applyDamageToUnit(world, ratnik, 5000, true);
  stepWorld(world, 0.05);
  assert.deepEqual(recallControlGroup(world, 1), [hero.id]);
});

test('ability autocast automatically casts Thunder Clap when multiple Nav enemies close in', () => {
  const world = createInitialWorld('playing');
  const hero = getHero(world)!;
  const e1 = createUnit(world, 'upyr', hero.x + 1.8, hero.z);
  const e2 = createUnit(world, 'upyr', hero.x - 1.8, hero.z);
  world.units.push(e1, e2);

  const toggled = toggleAbilityAutocast(world, 'thunder_clap');
  assert.equal(toggled, true);
  const hpBefore = e1.hp;

  stepWorld(world, 0.05);
  assert.ok(e1.hp < hpBefore, 'Autocast should have fired Thunder Clap against nearby Nav pack');
  assert.ok(world.abilities[0].remainingCooldown > 0);
});

test('world save serialization round-trips chapter, formation, upgrades, relics, and control groups', () => {
  const world = createInitialWorld('playing', 'hard', 2);
  setWorldFormation(world, 'wedge');
  world.upgrades.forged_blades = 2;
  const hero = getHero(world)!;
  assignControlGroup(world, 2, [hero.id]);
  toggleAbilityAutocast(world, 'war_cry');

  const raw = serializeWorld(world);
  const restored = deserializeWorld(raw);
  assert.ok(restored);
  assert.equal(restored.summary.chapter, 2);
  assert.equal(restored.world.chapter, 2);
  assert.equal(restored.world.formation, 'wedge');
  assert.equal(restored.world.upgrades.forged_blades, 2);
  assert.deepEqual(restored.world.controlGroups[2], [hero.id]);
  assert.equal(restored.world.abilities.find((a) => a.id === 'war_cry')?.autocast, true);
});

test('Veles Trading Tent sells relics to alive Hero and rejects insufficient gold or full belt', () => {
  const world = createInitialWorld('playing');
  const hero = getHero(world)!;
  const merchant = world.buildings.find((b) => b.kind === 'merchant')!;
  assert.ok(merchant, 'Neutral merchant should spawn on map');

  // Indestructible check
  const mHpBefore = merchant.hp;
  applyDamageToBuilding(world, merchant, 9999);
  assert.equal(merchant.hp, mHpBefore);
  assert.equal(merchant.dead, false);

  world.gold = 400;
  const mpBefore = hero.maxMp;
  const dmgBefore = getUnitEffectiveStats(world, hero).damage;
  const bought = buyRelicFromMerchant(world, merchant.id, 'perun_amulet');
  assert.equal(bought.ok, true);
  assert.equal(world.gold, 210);
  assert.ok(hero.inventory?.includes('perun_amulet'));
  assert.equal(hero.maxMp, mpBefore + 50);
  assert.ok(getUnitEffectiveStats(world, hero).damage >= dmgBefore + 12);

  // Reject when gold insufficient
  world.gold = 50;
  assert.equal(buyRelicFromMerchant(world, merchant.id, 'svarog_ring').ok, false);

  // Fill remaining belt slots and verify 5th item is rejected
  world.gold = 999;
  assert.equal(buyRelicFromMerchant(world, merchant.id, 'svarog_ring').ok, true);
  assert.equal(buyRelicFromMerchant(world, merchant.id, 'veles_cloak').ok, true);
  assert.equal(hero.inventory!.length, 4);
  assert.equal(buyRelicFromMerchant(world, merchant.id, 'living_water').ok, false);
});

test('Ancestral Spring restores HP and MP to nearby allied units within aura radius', () => {
  const world = createInitialWorld('playing');
  world.units = world.units.filter((u) => u.faction === 'player');
  const spring = world.buildings.find((b) => b.kind === 'fountain')!;
  assert.ok(spring, 'Neutral Ancestral Spring should spawn on map');

  const hero = getHero(world)!;
  hero.x = spring.x + 2.0;
  hero.z = spring.z;
  hero.hp = 300;
  hero.mp = 40;

  // Step 2 seconds
  for (let i = 0; i < 40; i++) {
    stepWorld(world, 0.05);
  }
  assert.ok(hero.hp >= 325, `Expected hero HP >= 325 near spring, got ${hero.hp}`);
  assert.ok(hero.mp >= 55, `Expected hero MP >= 55 near spring, got ${hero.mp}`);
});

test('Strelomet Ballista trains from Barracks and deals 2.2x siege bolt damage to Nav Stone', () => {
  const world = createInitialWorld('playing');
  world.gold = 600;
  world.wood = 400;
  const kazarma = world.buildings.find((b) => b.kind === 'kazarma')!;
  const beforeBallista = world.units.filter((u) => u.kind === 'strelomet').length;
  assert.equal(trainUnit(world, kazarma.id, 'strelomet').ok, true);

  for (let i = 0; i < 180; i++) {
    stepWorld(world, 0.05);
  }
  const ballista = world.units.find((u) => u.kind === 'strelomet' && !u.dead);
  assert.ok(ballista, 'Strelomet should finish training from Gridnitsa Barracks');
  assert.equal(world.units.filter((u) => u.kind === 'strelomet').length, beforeBallista + 1);

  const monolith = world.buildings.find((b) => b.kind === 'monolith')!;
  const monoHpBefore = monolith.hp;
  ballista.x = monolith.x - 10;
  ballista.z = monolith.z;
  ballista.attackTimer = 0;
  ballista.order = { type: 'attack', targetId: monolith.id };

  // Step enough time for windup + bolt flight (10u at 28u/s ~ 0.36s + 0.38s windup)
  for (let i = 0; i < 25; i++) {
    stepWorld(world, 0.05);
  }
  const dmgDealt = monoHpBefore - monolith.hp;
  assert.ok(dmgDealt >= 100, `Expected 2.2x siege bolt damage (>= 100), got ${dmgDealt}`);
});

test('all campaign chapters grant at least 65s preparation time before Wave 1 on Normal', () => {
  for (const ch of [1, 2, 3, 4] as const) {
    const world = createInitialWorld('playing', 'normal', ch);
    assert.ok(world.waveTimer >= 65, `Chapter ${ch} waveTimer (${world.waveTimer}s) should be >= 65s`);
  }
});

test('Chapter 2 (Frostfen) and Chapter 3 (Blight) enforce biome river geometry and placements', () => {
  const ch2 = createInitialWorld('playing', 'normal', 2);
  // Ch.2 river lies along z + 0.25*x = 0 -> (8, -2) is dead center in the frozen river
  assert.equal(canPlaceBuilding(ch2, 'vezha', 8, -2).ok, false, 'Ch.2 frozen river should block placement');
  assert.equal(canPlaceBuilding(ch2, 'vezha', -2, 16).ok, true, 'Ch.2 clear Frostfen ground should allow placement');

  const ch3 = createInitialWorld('playing', 'normal', 3);
  // Ch.3 moat lies along x + 0.35*z = 0 -> (-3.5, 10) is dead center in the moat
  assert.equal(canPlaceBuilding(ch3, 'vezha', -3.5, 10).ok, false, 'Ch.3 ashen moat should block placement');
  assert.equal(canPlaceBuilding(ch3, 'vezha', -24, 28).ok, true, 'Ch.3 clear stronghold terrace should allow placement');
});

test('setBuildingRallyPoint updates rally coordinates, trained kholop auto-gathers, and Volkhv auto-mends injured allies', () => {
  const world = createInitialWorld('playing');
  world.units = world.units.filter((u) => u.faction === 'player');
  world.gold = 600;
  world.wood = 400;

  const detinets = world.buildings.find((b) => b.kind === 'detinets')!;
  assert.equal(setBuildingRallyPoint(world, detinets.id, -19, 19), true);
  assert.equal(detinets.rallyX, -19);
  assert.equal(detinets.rallyZ, 19);

  // Train a worker from Detinets and verify auto-gather order upon completion
  assert.equal(trainUnit(world, detinets.id, 'kholop').ok, true);
  for (let i = 0; i < 120; i++) {
    stepWorld(world, 0.05);
  }
  const spawnedWorker = world.units[world.units.length - 1];
  assert.equal(spawnedWorker.kind, 'kholop');
  assert.equal(spawnedWorker.order.type, 'gather', 'Newly trained Kholop should auto-gather nearby resource');

  // Verify Volkhv passive heal when nearby ally drops below 72% HP
  const volkhv = createUnit(world, 'volkhv', -10, 14);
  const injured = createUnit(world, 'ratnik', -8, 14);
  injured.hp = 120;
  world.units.push(volkhv, injured);

  for (let i = 0; i < 12; i++) {
    stepWorld(world, 0.05);
  }
  assert.ok(injured.hp > 120, `Volkhv should auto-mend injured Ratnik (got HP ${injured.hp})`);
});

test('Chapter 4 (Heart of Likholesye) spawns fen river rules, twin monoliths, Vedunya, and Guardian Boss Leshy', () => {
  const ch4 = createInitialWorld('playing', 'normal', 4);
  const monoliths = ch4.buildings.filter((b) => b.kind === 'monolith');
  assert.equal(monoliths.length, 2, 'Chapter 4 should spawn twin Nav Stones');
  assert.ok(getHero(ch4) && getHero2(ch4), 'Chapter 4 should start with both Voivode and Vedunya');

  // Ch.4 fen river lies along z - 0.55*x = 0 -> (10, 5.5) is dead center in the river
  assert.equal(canPlaceBuilding(ch4, 'vezha', 10, 5.5).ok, false, 'Ch.4 fen river should block building placement');
  assert.equal(canPlaceBuilding(ch4, 'vezha', -5, -20).ok, true, 'Ch.4 clear sanctuary ground should allow building placement');

  const boss = ch4.units.find((u) => u.kind === 'leshy' && !u.dead);
  assert.ok(boss, 'Chapter 4 should spawn Guardian Boss Leshy');
  assert.equal(boss.bossPhase, 1);
  assert.equal(ch4.bossSpawned, true);
});

test('Boss Leshy transitions through Phase 2 (<=65% HP) and Phase 3 (<=30% HP) with spawns and events', () => {
  const world = createInitialWorld('playing', 'normal', 4);
  const boss = world.units.find((u) => u.kind === 'leshy' && !u.dead)!;
  assert.ok(boss);
  world.events = [];
  const upyrBefore = world.units.filter((u) => u.kind === 'upyr' && !u.dead).length;

  // Leshy maxHp=1550, armor=6 (mitigation 100/142 ~ 0.7042). Raw 900 -> ~634 dmg => ~59.1% HP (<= 65%)
  applyDamageToUnit(world, boss, 900, true);
  assert.equal(boss.bossPhase, 2, 'Boss Leshy should enter Phase 2 at <= 65% HP');
  assert.ok(boss.buffTimer >= 9, 'Phase 2 should buff Boss Leshy');
  assert.equal(
    world.units.filter((u) => u.kind === 'upyr' && !u.dead).length,
    upyrBefore + 2,
    'Phase 2 should summon 2 flanking Upyrs',
  );
  const p2Event = world.events.find((e) => e.type === 'boss_phase' && e.intensity === 2);
  assert.ok(p2Event, 'Phase 2 should emit boss_phase intensity 2 event');

  // Drop HP further below 30% (<= 465): raw 750 -> ~528 dmg => ~388 HP <= 465, then +120 heal -> ~508 HP
  world.events = [];
  const morovikBefore = world.units.filter((u) => u.kind === 'morovik' && !u.dead).length;
  const likhoBefore = world.units.filter((u) => u.kind === 'likho' && !u.dead).length;
  applyDamageToUnit(world, boss, 750, true);
  assert.equal(boss.bossPhase, 3, 'Boss Leshy should enter Phase 3 at <= 30% HP');
  assert.ok(boss.buffTimer >= 14, 'Phase 3 should enrage Boss Leshy');
  assert.equal(
    world.units.filter((u) => u.kind === 'morovik' && !u.dead).length,
    morovikBefore + 1,
    'Phase 3 should summon a Morovik guard',
  );
  assert.equal(
    world.units.filter((u) => u.kind === 'likho' && !u.dead).length,
    likhoBefore + 1,
    'Phase 3 should summon a Likho ranged shade',
  );
  const p3Event = world.events.find((e) => e.type === 'boss_phase' && e.intensity === 3);
  assert.ok(p3Event, 'Phase 3 should emit boss_phase intensity 3 event');
});

test('expanded world accepts building at (-45, 45) and rejects beyond playable bounds (-52, 0)', () => {
  const world = createInitialWorld('playing');
  assert.equal(canPlaceBuilding(world, 'vezha', -45, 45).ok, true, 'Expanded corner (-45, 45) should be buildable');
  assert.equal(canPlaceBuilding(world, 'vezha', -52, 0).ok, false, 'Outside PLAYABLE_HALF_SIZE (-52, 0) should be rejected');
});

test('Vodyanoy chills targets, Striga lifesteals 35%, and Volkodlak triggers blood frenzy <=50% HP', () => {
  const world = createInitialWorld('playing');
  world.units = world.units.filter((u) => u.faction === 'player');

  const ratnik = createUnit(world, 'ratnik', 0, 0);
  const vodyanoy = createUnit(world, 'vodyanoy', 1.5, 0);
  vodyanoy.attackTimer = 0;
  vodyanoy.order = { type: 'attack', targetId: ratnik.id };
  world.units.push(ratnik, vodyanoy);

  for (let i = 0; i < 15; i++) {
    stepWorld(world, 0.05);
  }
  assert.ok(ratnik.slowTimer > 0, 'Vodyanoy melee hit should apply slowTimer > 0');

  // Striga lifesteal (prevent target counter-attack during measurement)
  world.units = [ratnik];
  ratnik.hp = ratnik.maxHp;
  ratnik.attackTimer = 5;
  const striga = createUnit(world, 'striga', -1.5, 0);
  striga.hp = 120;
  striga.attackTimer = 0;
  striga.order = { type: 'attack', targetId: ratnik.id };
  world.units.push(striga);

  for (let i = 0; i < 14; i++) {
    stepWorld(world, 0.05);
  }
  assert.ok(striga.hp > 120, `Striga should heal via 35% lifesteal (got HP ${striga.hp})`);

  // Volkodlak blood frenzy
  const volkodlak = createUnit(world, 'volkodlak', 8, 8);
  world.units.push(volkodlak);
  assert.equal(volkodlak.buffTimer, 0);
  applyDamageToUnit(world, volkodlak, Math.round(volkodlak.maxHp * 0.65), true);
  assert.ok(!volkodlak.dead && volkodlak.buffTimer >= 5.5, 'Volkodlak should enter blood frenzy <= 50% HP');
});

test('Mayak beacon capture lights beacon, grants resources & fog sight, and advances quest', () => {
  const world = createInitialWorld('playing');
  const mayak = world.buildings.find((b) => b.kind === 'mayak' && !b.captured)!;
  assert.ok(mayak, 'Chapter 1 should spawn Signal Beacons (mayak)');
  assert.equal(getFogStateAt(world, mayak.x, mayak.z), 1, 'Uncaptured Mayak landmark starts in explored shroud');

  const goldBefore = world.gold;
  const woodBefore = world.wood;
  const scout = createUnit(world, 'ratnik', mayak.x + 2, mayak.z);
  world.units.push(scout);
  stepWorld(world, 0.05);

  assert.equal(mayak.captured, true);
  assert.equal(mayak.faction, 'player');
  assert.ok(world.gold >= goldBefore + 90);
  assert.ok(world.wood >= woodBefore + 45);
  assert.ok(world.events.some((e) => e.type === 'beacon_lit'));
  assert.equal(getFogStateAt(world, mayak.x, mayak.z), 2, 'Captured Mayak should provide live vision');
  const beaconsQuest = world.quests.find((q) => q.id === 'beacons')!;
  assert.equal(beaconsQuest.progress, 1);
});

test('Purging Kurgans and hunting Nav creatures completes Chronicle Quests and grants rewards', () => {
  const world = createInitialWorld('playing');
  const kurgans = world.buildings.filter((b) => b.kind === 'kurgan');
  assert.ok(kurgans.length >= 2, 'Chapter 1 should spawn Nav Kurgans');

  const dropsBefore = world.relicDrops.length;
  const goldBefore = world.gold;
  for (const k of kurgans) {
    applyDamageToBuilding(world, k, 5000);
  }
  const kurganQuest = world.quests.find((q) => q.id === 'kurgan_purge')!;
  assert.equal(kurganQuest.completed, true);
  assert.ok(world.relicDrops.length >= dropsBefore + kurgans.length, 'Each purged Kurgan drops a relic');
  assert.ok(world.gold > goldBefore + kurgans.length * 160, 'Completing kurgan_purge grants bonus gold');
  assert.ok(world.events.some((e) => e.type === 'quest_complete' && e.label === 'kurgan_purge'));

  const huntQuest = world.quests.find((q) => q.id === 'hunt_nav')!;
  for (let i = 0; i < huntQuest.target; i++) {
    const enemy = createUnit(world, 'upyr', 20 + i, 20);
    world.units.push(enemy);
    applyDamageToUnit(world, enemy, 5000, true);
  }
  assert.equal(huntQuest.completed, true);
  assert.ok(world.events.some((e) => e.type === 'quest_complete' && e.label === 'hunt_nav'));
});

test('worker automatically resumes gathering nearest resource after completing construction', () => {
  const world = createInitialWorld('playing');
  const worker = world.units.find((u) => u.kind === 'kholop')!;
  const built = startBuildingConstruction(world, [worker.id], 'vezha', -14, 7);
  assert.equal(built.ok, true);
  const bld = world.buildings.find((b) => b.id === built.buildingId)!;

  for (let i = 0; i < 240; i++) {
    stepWorld(world, 0.05);
  }
  assert.equal(bld.underConstruction, false);
  assert.equal(worker.order.type, 'gather', 'Builder Kholop should automatically gather nearest resource <= 24u');
});

test('non-hero Druzhina unit promotes to Veteran at 3 kills and gains bonus HP, damage, armor, and event', () => {
  const world = createInitialWorld('playing');
  const ratnik = world.units.find((u) => u.kind === 'ratnik')!;
  const maxHpBefore = ratnik.maxHp;
  const statsBefore = getUnitEffectiveStats(world, ratnik);

  for (let i = 0; i < 3; i++) {
    const enemy = createUnit(world, 'upyr', ratnik.x + 1, ratnik.z);
    world.units.push(enemy);
    applyDamageToUnit(world, enemy, 5000, true, ratnik);
  }

  assert.equal(ratnik.veteranKills, 3);
  assert.equal(ratnik.maxHp, maxHpBefore + 35);
  assert.ok(world.events.some((e) => e.type === 'veteran_rank' && e.label === 'ratnik'));
  const statsAfter = getUnitEffectiveStats(world, ratnik);
  assert.ok(statsAfter.damage > statsBefore.damage, 'Veteran should deal +15% bonus damage');
  assert.equal(statsAfter.armor, statsBefore.armor + 1, 'Veteran should gain +1 armor');
});

test('captured Watch-Beacon emits Watchfire Aura granting armor, speed, and gradual healing nearby', () => {
  const world = createInitialWorld('playing');
  world.units = world.units.filter((u) => u.faction === 'player');
  const mayak = world.buildings.find((b) => b.kind === 'mayak')!;
  const ratnik = world.units.find((u) => u.kind === 'ratnik')!;
  assert.ok(mayak);

  // Far from beacon first: baseline stats
  ratnik.x = mayak.x + 30;
  ratnik.z = mayak.z;
  const baseStats = getUnitEffectiveStats(world, ratnik);

  // Move beside beacon so Watchfire ignites
  ratnik.x = mayak.x + 2.0;
  ratnik.z = mayak.z;
  ratnik.hp = 120;
  stepWorld(world, 0.05);
  assert.equal(mayak.captured, true);

  const auraStats = getUnitEffectiveStats(world, ratnik);
  assert.equal(auraStats.armor, baseStats.armor + 1);
  assert.ok(auraStats.moveSpeed > baseStats.moveSpeed);

  const hpAfterCapture = ratnik.hp;
  for (let i = 0; i < 20; i++) {
    stepWorld(world, 0.05);
  }
  assert.ok(ratnik.hp > hpAfterCapture + 1.5, 'Watchfire Warmth should gently heal nearby Druzhina');
});

test('getTerrainSpeedMult speeds up road march, slows infantry in water, and favors Vodyanoy', () => {
  const world = createInitialWorld('playing');
  // Chapter 1 road runs along z = -x -> (0, 0) is road; bridge is also at (0, 0). Wait: (10, -10) is pure road!
  const roadRatnik = createUnit(world, 'ratnik', 10, -10);
  assert.equal(getTerrainSpeedMult(world, roadRatnik), 1.12, 'Should accelerate along carved road');

  // Chapter 1 river runs along z = x; off-bridge at (8, 8) is river
  const riverRatnik = createUnit(world, 'ratnik', 8, 8);
  assert.equal(getTerrainSpeedMult(world, riverRatnik), 0.78, 'Infantry should wade slower in river');

  const riverVodyanoy = createUnit(world, 'vodyanoy', 8, 8);
  assert.equal(getTerrainSpeedMult(world, riverVodyanoy), 1.15, 'Vodyanoy should surge in river water');
});

test('grove_purge quest completes on elite Nav kills, buffs Druzhina, and logs seenUnitKinds/slainByKind', () => {
  const world = createInitialWorld('playing');
  const hero = getHero(world)!;
  const groveQuest = world.quests.find((q) => q.id === 'grove_purge');
  assert.ok(groveQuest, 'Chapter 1 should include grove_purge quest');

  const target = groveQuest!.target;
  for (let i = 0; i < target; i++) {
    const elite = createUnit(world, 'morovik', hero.x + 1.2, hero.z);
    world.units.push(elite);
    // Reveal fog around elite via stepWorld then slay
    stepWorld(world, 0.05);
    applyDamageToUnit(world, elite, 9000, true, hero);
  }

  assert.equal(groveQuest!.completed, true);
  assert.ok((world.slainByKind?.morovik ?? 0) >= target);
  assert.ok(world.seenUnitKinds?.includes('morovik'));
  assert.ok(hero.buffTimer >= 5.5, 'Completing grove_purge should rally Druzhina with buffTimer');
  assert.ok(world.events.some((e) => e.type === 'quest_complete' && e.label === 'grove_purge'));
});

test('scenario_beat events fire on chapter intro, cracked monolith morale surge, and Leshy awakening', () => {
  const world = createInitialWorld('playing', 'normal', 2);
  let introSeen = false;
  for (let i = 0; i < 10; i++) {
    stepWorld(world, 0.05);
    if (world.events.some((e) => e.type === 'scenario_beat' && e.label === 'ch2_intro')) {
      introSeen = true;
    }
  }
  assert.equal(introSeen, true, 'Chapter intro scenario beat should trigger shortly after start');

  const mono = world.buildings.find((b) => b.kind === 'monolith' && !b.dead)!;
  const hero = getHero(world)!;
  assert.ok(mono);
  applyDamageToBuilding(world, mono, Math.ceil(mono.maxHp * 0.6));
  assert.ok(world.events.some((e) => e.type === 'scenario_beat' && e.label === 'mono_cracked'));
  assert.ok(hero.buffTimer >= 3.5, 'Cracking a monolith below 50% HP should rally Druzhina');

  world.bossSpawned = true;
  stepWorld(world, 0.05);
  assert.ok(world.events.some((e) => e.type === 'scenario_beat' && e.label === 'leshy_awakens'));
});

test('kurgan ward empowers nearby Nav units and shattering kurgan shocks them with scenario_beat', () => {
  const world = createInitialWorld('playing');
  const kurgan = world.buildings.find((b) => b.kind === 'kurgan' && !b.dead)!;
  assert.ok(kurgan);

  const nearUpyr = createUnit(world, 'upyr', kurgan.x + 2, kurgan.z + 1);
  const farUpyr = createUnit(world, 'upyr', -20, 20);
  world.units.push(nearUpyr, farUpyr);

  const nearStats = getUnitEffectiveStats(world, nearUpyr);
  const farStats = getUnitEffectiveStats(world, farUpyr);
  assert.equal(nearStats.armor, farStats.armor + 2, 'Kurgan ward should grant +2 armor to nearby Nav');
  assert.ok(nearStats.attackCooldown < farStats.attackCooldown, 'Kurgan ward should hasten nearby Nav attacks');

  const hpBeforeShock = nearUpyr.hp;
  applyDamageToBuilding(world, kurgan, kurgan.maxHp + 100);
  assert.equal(kurgan.dead, true);
  assert.ok(nearUpyr.hp < hpBeforeShock, 'Shattering Kurgan should shock nearby Nav units');
  assert.ok(nearUpyr.slowTimer >= 1.5, 'Shattering Kurgan should slow nearby Nav units');
  assert.ok(world.events.some((e) => e.type === 'scenario_beat' && e.label === 'kurgan_shattered'));
});

test('second wave spreads nimble raiders onto flanking attack trajectories', () => {
  const world = createInitialWorld('playing');
  world.wave = 1;
  world.waveTimer = 0.01;
  const beforeIds = new Set(world.units.map((u) => u.id));
  stepWorld(world, 0.02);
  const spawned = world.units.filter((u) => !beforeIds.has(u.id));
  const upyrOrders = spawned
    .filter((u) => u.kind === 'upyr' && u.order.type === 'attackMove')
    .map((u) => (u.order as { type: 'attackMove'; x: number; z: number }).x);
  assert.ok(upyrOrders.length >= 2, 'Wave 2 should spawn multiple agile flanking raiders');
  const distinctTargets = new Set(upyrOrders.map((v) => v.toFixed(1)));
  assert.ok(distinctTargets.size >= 2, 'Agile wave raiders should fan out onto distinct flanking trajectories');
});

test('economic layer: trapeznaya auto-recruits, ambar raises maxProvisions and accepts food, stone & worker roles work', () => {
  const world = createInitialWorld('playing');
  world.gold = 900;
  world.wood = 700;
  world.stone = 200;
  world.provisions = 60;
  const baseMaxProv = getMaxProvisions(world);
  const worker = world.units.find((u) => u.kind === 'kholop' && !u.dead)!;

  // Build Trapeznaya & Ambar
  worker.x = -14;
  worker.z = 4.5;
  const trapRes = startBuildingConstruction(world, [worker.id], 'trapeznaya', -14, 7);
  assert.equal(trapRes.ok, true, `Trapeznaya placement failed: ${trapRes.reason}`);
  const trap = world.buildings.find((b) => b.id === trapRes.buildingId)!;
  for (let i = 0; i < 200; i++) stepWorld(world, 0.05);
  assert.equal(trap.underConstruction, false, 'Trapeznaya should finish construction');

  let ax = -28;
  let az = 24;
  outer: for (let tx = -36; tx <= -10; tx += 4) {
    for (let tz = 6; tz <= 34; tz += 4) {
      if (canPlaceBuilding(world, 'ambar', tx, tz).ok) {
        ax = tx;
        az = tz;
        break outer;
      }
    }
  }
  worker.x = ax;
  worker.z = az - 2.2;
  const ambarRes = startBuildingConstruction(world, [worker.id], 'ambar', ax, az);
  assert.equal(ambarRes.ok, true, `Ambar placement failed: ${ambarRes.reason}`);
  const ambar = world.buildings.find((b) => b.id === ambarRes.buildingId)!;
  for (let i = 0; i < 200; i++) stepWorld(world, 0.05);
  assert.equal(ambar.underConstruction, false, 'Ambar should finish construction');
  assert.equal(getMaxProvisions(world), baseMaxProv + 100, 'Completed Ambar should increase maxProvisions by +100');

  // Trapeznaya auto-recruits workers every 45s
  const workersBefore = world.units.filter((u) => u.kind === 'kholop' && !u.dead).length;
  trap.autoRecruitTimer = 44.5;
  for (let i = 0; i < 20; i++) stepWorld(world, 0.05);
  const workersAfter = world.units.filter((u) => u.kind === 'kholop' && !u.dead).length;
  assert.ok(workersAfter > workersBefore || trap.queue.length > 0, 'Trapeznaya should auto-recruit kholop when timer reaches 45s');

  // Stone gathering & worker role
  const stoneNode = world.resources.find((r) => r.kind === 'stone' && r.remaining > 0);
  if (stoneNode) {
    const stoneBefore = world.stone;
    worker.x = stoneNode.x + 1.4;
    worker.z = stoneNode.z;
    issueGatherOrder(world, [worker.id], stoneNode.id);
    for (let i = 0; i < 200; i++) stepWorld(world, 0.05);
    assert.ok(world.stone > stoneBefore, `Stone worker should deposit stone (${world.stone} > ${stoneBefore})`);
  }

  setWorkerRole(world, [worker.id], 'provisions');
  assert.equal(worker.workerRole, 'provisions');
  assert.equal(toggleAutoBuild(world), true);
  assert.equal(toggleAutoBuild(world), false);
});

test('computeCurrentObjective prioritizes critical keep HP and starvation before tutorial/boss', () => {
  const world = createInitialWorld('playing');
  const keep = world.buildings.find((b) => b.kind === 'detinets')!;
  world.provisions = 0;
  const starvObj = computeCurrentObjective(world);
  assert.equal(starvObj?.id, 'crit_starvation');
  assert.equal(starvObj?.critical, true);

  keep.hp = Math.floor(keep.maxHp * 0.2);
  const keepObj = computeCurrentObjective(world);
  assert.equal(keepObj?.id, 'crit_detinets_hp');
  assert.equal(keepObj?.critical, true);
});

test('Stage 4 optimizations: downsampleFogForMinimap reused buffer and stealth detector cache match uncached behavior', () => {
  const world = createInitialWorld('playing');
  const fresh = downsampleFogForMinimap(world.fogGrid);
  const reusable = new Array<number>(MINIMAP_FOG_SIZE * MINIMAP_FOG_SIZE).fill(-1);
  const reusedRet = downsampleFogForMinimap(world.fogGrid, reusable);
  assert.equal(reusedRet, reusable, 'downsampleFogForMinimap should return reused output array when size matches');
  assert.deepEqual(reusedRet, fresh, 'Reused minimap fog buffer should match fresh allocation');

  // Stealth detector cache parity
  const hero = getHero(world)!;
  const nearKikimora = createUnit(world, 'kikimora', hero.x + 4, hero.z);
  const farKikimora = createUnit(world, 'kikimora', 35, 35);
  world.units.push(nearKikimora, farKikimora);

  clearStealthDetectorCache();
  const uncachedNear = isUnitStealthed(world, nearKikimora);
  const uncachedFar = isUnitStealthed(world, farKikimora);

  rebuildStealthDetectors(world);
  try {
    assert.equal(isUnitStealthed(world, nearKikimora), uncachedNear, 'Cached stealth detection should reveal kikimora near hero');
    assert.equal(isUnitStealthed(world, farKikimora), uncachedFar, 'Cached stealth detection should keep distant kikimora stealthed');
  } finally {
    clearStealthDetectorCache();
  }
});
