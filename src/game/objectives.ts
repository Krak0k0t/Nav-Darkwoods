import { getMapLayout } from './biomes';
import { UNIT_STATS } from './constants';
import { BuildingKind, CurrentObjective, WorldState } from './types';

export function getPlannedWorkerCount(world: WorldState): number {
  const waveNum = world.wave + 1;
  if (waveNum >= 4) return 12;
  if (waveNum >= 3) return 8;
  return 6;
}

export function getAliveWorkerCount(world: WorldState): number {
  let count = 0;
  for (let i = 0; i < world.units.length; i++) {
    const u = world.units[i];
    if (!u.dead && u.faction === 'player' && u.kind === 'kholop') count++;
  }
  return count;
}

export function getCombatSupplyUsed(world: WorldState): number {
  let used = 0;
  for (let i = 0; i < world.units.length; i++) {
    const u = world.units[i];
    if (u.dead || u.faction !== 'player') continue;
    if (u.kind === 'kholop' || u.kind === 'refugee' || u.kind === 'caravan_cart') continue;
    used += UNIT_STATS[u.kind].supplyCost;
  }
  return used;
}

export function getCombatUnitCount(world: WorldState): number {
  let count = 0;
  for (let i = 0; i < world.units.length; i++) {
    const u = world.units[i];
    if (u.dead || u.faction !== 'player') continue;
    const st = UNIT_STATS[u.kind];
    if (st.isHero || u.kind === 'kholop' || u.kind === 'refugee' || u.kind === 'caravan_cart') continue;
    count += 1;
  }
  return count;
}

export function advanceTutorialProgress(world: WorldState): void {
  if (world.chapter !== 1 || world.skipTutorial || world.tutorialDone) {
    return;
  }
  const step = world.tutorialStep ?? 1;
  if (step === 1) {
    // Step 1: Send worker to chop trees -> +30 wood gained (or deposited wood)
    const gained = world.tutorialWoodDelta ?? 0;
    if (gained >= 30) {
      world.tutorialStep = 2;
    }
  } else if (step === 2) {
    // Step 2: Place/build Trapeznaya
    let hasCompletedTrapeznaya = false;
    for (let i = 0; i < world.buildings.length; i++) {
      const b = world.buildings[i];
      if (!b.dead && b.kind === 'trapeznaya' && !b.underConstruction) {
        hasCompletedTrapeznaya = true;
        break;
      }
    }
    if (hasCompletedTrapeznaya) {
      world.tutorialStep = 3;
    }
  } else if (step === 3) {
    // Step 3: Assign a Vatto worker (gold role) to a gold deposit
    let hasGoldWorker = false;
    if (!world.tutorialGoldAssigned && world.elapsed > 1) {
      outer: for (let i = 0; i < world.units.length; i++) {
        const u = world.units[i];
        if (u.dead || u.kind !== 'kholop') continue;
        const ord = u.order;
        if (ord.type !== 'gather') continue;
        for (let r = 0; r < world.resources.length; r++) {
          const res = world.resources[r];
          if (res.id === ord.nodeId) {
            if (res.kind === 'gold') {
              hasGoldWorker = true;
              break outer;
            }
            break;
          }
        }
      }
    }
    if (world.tutorialGoldAssigned || hasGoldWorker) {
      world.tutorialStep = 4;
    }
  } else if (step === 4) {
    // Step 4: Recruit a worker at Trapeznaya (or Detinets)
    if (world.tutorialWorkerTrained) {
      world.tutorialStep = 5;
    }
  } else if (step === 5) {
    // Step 5: Gather/train 4 combat units
    if (getCombatUnitCount(world) >= 4) {
      world.tutorialStep = 6;
    }
  } else if (step === 6) {
    // Step 6: Light the first Mayak
    for (let i = 0; i < world.buildings.length; i++) {
      const b = world.buildings[i];
      if (!b.dead && b.kind === 'mayak' && b.captured) {
        world.tutorialDone = true;
        world.tutorialStep = 7;
        break;
      }
    }
  }
}

export function computeCurrentObjective(world: WorldState): CurrentObjective | null {
  if (world.phase === 'gameover') return null;

  let keep: WorldState['buildings'][number] | undefined;
  let kazarma: WorldState['buildings'][number] | undefined;
  let trapeznayaDone: WorldState['buildings'][number] | undefined;
  let trapeznayaWip: WorldState['buildings'][number] | undefined;
  let monolith: WorldState['buildings'][number] | undefined;
  let unlitMayak: WorldState['buildings'][number] | undefined;
  let kurgan: WorldState['buildings'][number] | undefined;
  let taintPatch: WorldState['buildings'][number] | undefined;
  let bannerMokosh: WorldState['buildings'][number] | undefined;
  let brokenWall: WorldState['buildings'][number] | undefined;
  let uncapturedSacredStone: WorldState['buildings'][number] | undefined;

  for (let i = 0; i < world.buildings.length; i++) {
    const b = world.buildings[i];
    if (b.kind === 'wall' && !brokenWall && (b.dead || b.hp < b.maxHp * 0.5)) {
      brokenWall = b;
    }
    if (b.dead) continue;
    switch (b.kind) {
      case 'detinets':
        if (!keep) keep = b;
        break;
      case 'kazarma':
        if (!kazarma && !b.underConstruction) kazarma = b;
        break;
      case 'trapeznaya':
        if (b.underConstruction) {
          if (!trapeznayaWip) trapeznayaWip = b;
        } else if (!trapeznayaDone) {
          trapeznayaDone = b;
        }
        break;
      case 'monolith':
        if (!monolith) monolith = b;
        break;
      case 'mayak':
        if (!unlitMayak && !b.captured) unlitMayak = b;
        break;
      case 'kurgan':
        if (!kurgan) kurgan = b;
        break;
      case 'taint_patch':
        if (!taintPatch) taintPatch = b;
        break;
      case 'banner_mokosh':
        if (!bannerMokosh) bannerMokosh = b;
        break;
      case 'sacred_stone':
        if (!uncapturedSacredStone && !b.captured) uncapturedSacredStone = b;
        break;
    }
  }

  let heroCount = 0;
  let firstHero: WorldState['units'][number] | undefined;
  let firstWorker: WorldState['units'][number] | undefined;
  let aliveWorkers = 0;
  let combatSupply = 0;
  let combatCount = 0;
  let fisherman: WorldState['units'][number] | undefined;
  let aliveBoss: WorldState['units'][number] | undefined;
  let frontierPatrol: WorldState['units'][number] | undefined;

  for (let i = 0; i < world.units.length; i++) {
    const u = world.units[i];
    if (u.dead) continue;
    if (u.aiRole === 'fisherman' && !fisherman) fisherman = u;
    const st = UNIT_STATS[u.kind];
    if (u.faction === 'player') {
      if (u.kind === 'kholop') {
        if (!firstWorker) firstWorker = u;
        aliveWorkers++;
      } else if (u.kind !== 'refugee' && u.kind !== 'caravan_cart') {
        combatSupply += st.supplyCost;
        const isHero =
          st.isHero ||
          (world.campaignTrack === 'mirror' && (u.kind === 'boss_leshy' || u.kind === 'boss_kikimora_pepelnaya'));
        if (isHero) {
          if (heroCount === 0) firstHero = u;
          heroCount++;
        } else {
          combatCount++;
        }
      }
    } else if (u.faction === 'nav') {
      if (!aliveBoss && st.isBoss) aliveBoss = u;
      if (
        !frontierPatrol &&
        (u.kind === 'likho' ||
          u.kind === 'kikimora' ||
          u.kind === 'chernava' ||
          u.kind === 'morovik' ||
          u.kind === 'poludennitsa')
      ) {
        frontierPatrol = u;
      }
    }
  }

  // Priority 1: Critical / catastrophic situations (red bar)
  if (keep && keep.hp < keep.maxHp * 0.3) {
    return {
      id: 'crit_detinets_hp',
      title: `Спаси Детинец! Прочность ${Math.round((keep.hp / keep.maxHp) * 100)}%`,
      priority: 1,
      critical: true,
      targetX: keep.x,
      targetZ: keep.z,
      focusEntityId: keep.id,
    };
  }
  if (world.provisions <= 0) {
    let foodNode = world.resources[0];
    for (let i = 0; i < world.resources.length; i++) {
      const r = world.resources[i];
      if (r.remaining > 0 && (r.kind === 'fishing' || r.kind === 'berries')) {
        foodNode = r;
        break;
      }
    }
    return {
      id: 'crit_starvation',
      title: 'Провизия на нуле! Отправь обозников на добычу еды',
      priority: 1,
      critical: true,
      targetX: foodNode?.x ?? keep?.x ?? 0,
      targetZ: foodNode?.z ?? keep?.z ?? 0,
      focusEntityId: firstWorker?.id,
    };
  }
  if (heroCount === 0) {
    return {
      id: 'crit_heroes_dead',
      title: 'Все герои пали! Обороняй Детинец дружиной',
      priority: 1,
      critical: true,
      targetX: keep?.x ?? 0,
      targetZ: keep?.z ?? 0,
      focusEntityId: keep?.id,
    };
  }

  // Priority 2: Imminent wave & small army OR low provisions warning OR Ch.1 Tutorial active step
  const monolithAlive = world.mode === 'endless' || Boolean(monolith);
  if (monolithAlive && world.wave < world.maxWaves && world.waveTimer > 0 && world.waveTimer < 60 && combatSupply < 10) {
    const needed = Math.max(1, Math.ceil((10 - combatSupply) / 2));
    return {
      id: `prep_wave_${world.wave + 1}`,
      title: `Собери дружину: +${needed} воинов (волна через ${Math.ceil(world.waveTimer)}с)`,
      progress: `${combatSupply}/10`,
      priority: 2,
      targetX: kazarma?.x ?? keep?.x ?? 0,
      targetZ: kazarma?.z ?? keep?.z ?? 0,
      focusEntityId: kazarma?.id,
      focusBuildingKind: 'kazarma',
    };
  }

  // Ch.1 6-step Tutorial Chain
  if (world.chapter === 1 && !world.skipTutorial && !world.tutorialDone) {
    const step = world.tutorialStep ?? 1;
    if (step === 1) {
      let tree: WorldState['resources'][number] | undefined;
      for (let i = 0; i < world.resources.length; i++) {
        const r = world.resources[i];
        if (r.kind === 'wood' && r.remaining > 0) {
          tree = r;
          break;
        }
      }
      const gained = Math.min(30, Math.round(world.tutorialWoodDelta ?? 0));
      return {
        id: 'tut_1_chop_wood',
        title: `Выдели работника и отправь к дереву (${gained}/30)`,
        progress: `${gained}/30`,
        priority: 2,
        targetX: tree?.x ?? keep?.x ?? 0,
        targetZ: tree?.z ?? keep?.z ?? 0,
        focusEntityId: firstWorker?.id,
      };
    }
    if (step === 2) {
      const buildSpotX = trapeznayaWip?.x ?? (keep ? keep.x + 5.5 : -12);
      const buildSpotZ = trapeznayaWip?.z ?? (keep ? keep.z - 5.5 : 12);
      return {
        id: 'tut_2_build_trapeznaya',
        title: trapeznayaWip
          ? 'Дострой Трапезную работниками-строителями'
          : 'Поставь Трапезную (120 Ватто / 80 Леса)',
        priority: 2,
        targetX: buildSpotX,
        targetZ: buildSpotZ,
        focusEntityId: trapeznayaWip?.id ?? firstWorker?.id,
        highlightBuildKind: trapeznayaWip ? undefined : 'trapeznaya',
      };
    }
    if (step === 3) {
      let goldNode: WorldState['resources'][number] | undefined;
      let fallbackGold: WorldState['resources'][number] | undefined;
      for (let i = 0; i < world.resources.length; i++) {
        const r = world.resources[i];
        if (r.kind === 'gold' && r.remaining > 0) {
          if (!fallbackGold) fallbackGold = r;
          if (r.id !== 'res_gold_home') {
            goldNode = r;
            break;
          }
        }
      }
      goldNode = goldNode ?? fallbackGold;
      return {
        id: 'tut_3_assign_gold',
        title: 'Назначь ваттоносца к россыпи Ватто (ПКМ по жиле)',
        priority: 2,
        targetX: goldNode?.x ?? keep?.x ?? 0,
        targetZ: goldNode?.z ?? keep?.z ?? 0,
        focusEntityId: firstWorker?.id,
      };
    }
    if (step === 4) {
      return {
        id: 'tut_4_recruit_worker',
        title: 'Найми работника в Трапезной',
        priority: 2,
        targetX: trapeznayaDone?.x ?? keep?.x ?? 0,
        targetZ: trapeznayaDone?.z ?? keep?.z ?? 0,
        focusEntityId: trapeznayaDone?.id ?? keep?.id,
        focusBuildingKind: trapeznayaDone ? 'trapeznaya' : 'detinets',
      };
    }
    if (step === 5) {
      return {
        id: 'tut_5_train_army',
        title: `Собери 4 воинов в Гриднице (${combatCount}/4)`,
        progress: `${combatCount}/4`,
        priority: 2,
        targetX: kazarma?.x ?? keep?.x ?? 0,
        targetZ: kazarma?.z ?? keep?.z ?? 0,
        focusEntityId: kazarma?.id,
        focusBuildingKind: 'kazarma',
      };
    }
    if (step === 6 && unlitMayak) {
      return {
        id: 'tut_6_light_mayak',
        title: 'Зажги первый Сторожевой Маяк',
        priority: 2,
        targetX: unlitMayak.x,
        targetZ: unlitMayak.z,
        focusEntityId: firstHero?.id,
      };
    }
  }

  if (world.provisions < 50) {
    let foodNode: WorldState['resources'][number] | undefined;
    for (let i = 0; i < world.resources.length; i++) {
      const r = world.resources[i];
      if (r.remaining > 0 && (r.kind === 'fishing' || r.kind === 'berries')) {
        foodNode = r;
        break;
      }
    }
    return {
      id: 'low_provisions',
      title: `Пополни провизию (${Math.round(world.provisions)}): отправь 2 обозников на рыбу/ягоды`,
      priority: 2,
      targetX: foodNode?.x ?? keep?.x ?? 0,
      targetZ: foodNode?.z ?? keep?.z ?? 0,
      focusEntityId: firstWorker?.id,
    };
  }

  // Single linear pass over active quests
  let fishermenQ: WorldState['quests'][number] | undefined;
  let burnTaintQ: WorldState['quests'][number] | undefined;
  let rebuildWallsQ: WorldState['quests'][number] | undefined;
  let beaconsQ: WorldState['quests'][number] | undefined;
  let kurganQ: WorldState['quests'][number] | undefined;
  let frontierStonesQ: WorldState['quests'][number] | undefined;
  let shadowPatrolQ: WorldState['quests'][number] | undefined;
  for (let i = 0; i < world.quests.length; i++) {
    const q = world.quests[i];
    switch (q.id) {
      case 'fishermen':
        fishermenQ = q;
        break;
      case 'burn_taint':
        burnTaintQ = q;
        break;
      case 'rebuild_walls':
        rebuildWallsQ = q;
        break;
      case 'beacons':
        if (!q.completed) beaconsQ = q;
        break;
      case 'kurgan_purge':
        if (!q.completed) kurganQ = q;
        break;
      case 'frontier_stones':
        if (!q.completed) frontierStonesQ = q;
        break;
      case 'shadow_patrol':
        if (!q.completed) shadowPatrolQ = q;
        break;
    }
  }

  // Priority 3: Chapter scenario micro-goals & Chronicle quests
  if (world.chapter === 2) {
    if (fisherman) {
      return {
        id: 'micro_ch2_fishermen',
        title: `Спаси рыбака на реке (${fishermenQ?.progress ?? 0}/${fishermenQ?.target ?? 4})`,
        priority: 3,
        targetX: fisherman.x,
        targetZ: fisherman.z,
        focusEntityId: firstHero?.id,
      };
    }
    if (!world.hiddenFordRevealed && world.faith >= 20) {
      const layout = getMapLayout(2);
      return {
        id: 'micro_ch2_ford',
        title: 'Открой скрытый брод (20 Веры)',
        priority: 3,
        targetX: layout.hiddenFord?.x ?? 24,
        targetZ: layout.hiddenFord?.z ?? -6,
        focusEntityId: firstHero?.id,
      };
    }
  }

  if (world.chapter === 4 && taintPatch) {
    return {
      id: 'micro_ch4_taint',
      title: `Выжги пятно порчи (${burnTaintQ?.progress ?? 0}/${burnTaintQ?.target ?? 8})`,
      priority: 3,
      targetX: taintPatch.x,
      targetZ: taintPatch.z,
      focusEntityId: firstHero?.id,
    };
  }

  if (world.chapter === 5 && bannerMokosh) {
    return {
      id: 'micro_ch5_banner',
      title: 'Сорви вражью хоругвь Мокоши',
      priority: 3,
      targetX: bannerMokosh.x,
      targetZ: bannerMokosh.z,
      focusEntityId: firstHero?.id,
    };
  }

  if (world.chapter === 6 && rebuildWallsQ && !rebuildWallsQ.completed) {
    return {
      id: 'micro_ch6_walls',
      title: `Укрепи посадские стены (${rebuildWallsQ.progress}/${rebuildWallsQ.target})`,
      priority: 3,
      targetX: brokenWall?.x ?? -5,
      targetZ: brokenWall?.z ?? 10,
      highlightBuildKind: 'wall' as BuildingKind,
    };
  }

  if (beaconsQ && unlitMayak) {
    return {
      id: `quest_beacons_${beaconsQ.progress}`,
      title: `Зажги Сторожевой Маяк (${beaconsQ.progress}/${beaconsQ.target})`,
      progress: `${beaconsQ.progress}/${beaconsQ.target}`,
      priority: 3,
      targetX: unlitMayak.x,
      targetZ: unlitMayak.z,
      focusEntityId: firstHero?.id,
    };
  }

  if (kurganQ && kurgan) {
    return {
      id: `quest_kurgans_${kurganQ.progress}`,
      title: `Очисти проклятый Курган (${kurganQ.progress}/${kurganQ.target})`,
      progress: `${kurganQ.progress}/${kurganQ.target}`,
      priority: 3,
      targetX: kurgan.x,
      targetZ: kurgan.z,
      focusEntityId: firstHero?.id,
    };
  }

  if (frontierStonesQ && uncapturedSacredStone) {
    return {
      id: `quest_frontier_stones_${frontierStonesQ.progress}`,
      title: `Освяти межевой камень (${frontierStonesQ.progress}/${frontierStonesQ.target})`,
      progress: `${frontierStonesQ.progress}/${frontierStonesQ.target}`,
      priority: 3,
      targetX: uncapturedSacredStone.x,
      targetZ: uncapturedSacredStone.z,
      focusEntityId: firstHero?.id,
    };
  }

  if (shadowPatrolQ && frontierPatrol) {
    return {
      id: `quest_shadow_patrol_${shadowPatrolQ.progress}`,
      title: `Разбей дозор Нави (${shadowPatrolQ.progress}/${shadowPatrolQ.target})`,
      progress: `${shadowPatrolQ.progress}/${shadowPatrolQ.target}`,
      priority: 3,
      targetX: frontierPatrol.x,
      targetZ: frontierPatrol.z,
      focusEntityId: firstHero?.id,
    };
  }

  // Priority 4: Economy below chapter plan (workers < planned count for upcoming wave)
  const plannedWorkers = getPlannedWorkerCount(world);
  if (aliveWorkers < plannedWorkers) {
    const trap = trapeznayaDone ?? keep;
    if (trap) {
      return {
        id: `econ_workers_${plannedWorkers}`,
        title: `Укрепи хозяйство: найми работников (${aliveWorkers}/${plannedWorkers})`,
        progress: `${aliveWorkers}/${plannedWorkers}`,
        priority: 4,
        targetX: trap.x,
        targetZ: trap.z,
        focusEntityId: trap.id,
        focusBuildingKind: trap.kind,
      };
    }
  }

  // Priority 5: Boss / Cursed Nav Stone / Final Ritual / Mirror & Epic Fortress
  if (world.campaignTrack === 'mirror' && monolith) {
    const pct = Math.max(1, Math.round((monolith.hp / Math.max(1, monolith.maxHp)) * 100));
    return {
      id: `mirror_monolith_${monolith.id}`,
      title: `Обратная Летопись · Сокруши заставу Дружины (${pct}%)`,
      progress: `${pct}%`,
      priority: 5,
      targetX: monolith.x,
      targetZ: monolith.z,
      focusEntityId: firstHero?.id,
    };
  }

  if (world.campaignTrack === 'epic') {
    const stg = world.epicStage ?? 1;
    if (stg === 1) {
      return {
        id: 'epic_stage_1',
        title: 'Этап I/3 · Удержи речной брод и отбей авангард',
        priority: 5,
        targetX: 0,
        targetZ: 0,
        focusEntityId: firstHero?.id,
      };
    }
    if (stg === 2 && kurgan) {
      return {
        id: 'epic_stage_2',
        title: 'Этап II/3 · Прорви заставы и курганы сквозь бурю',
        priority: 5,
        targetX: kurgan.x,
        targetZ: kurgan.z,
        focusEntityId: firstHero?.id,
      };
    }
  }

  if (world.chapter === 12 && world.ritualActive) {
    return {
      id: 'boss_ch12_ritual',
      title: `Держи круг ритуала у Камня Нави (${Math.ceil(world.ritualTimer ?? 0)}с)`,
      priority: 5,
      targetX: 32,
      targetZ: -32,
      focusEntityId: firstHero?.id,
    };
  }

  if (world.chapter >= 13 && unlitMayak) {
    return {
      id: `cavern_beacon_${unlitMayak.id}`,
      title: 'Подземная Навь · Зажги кристальный маяк во тьме',
      priority: 4,
      targetX: unlitMayak.x,
      targetZ: unlitMayak.z,
      focusEntityId: firstHero?.id,
    };
  }

  if (aliveBoss) {
    const pct = Math.max(1, Math.round((aliveBoss.hp / Math.max(1, aliveBoss.maxHp)) * 100));
    return {
      id: `boss_${aliveBoss.kind}`,
      title: `Одолей владыку Нави (${pct}% HP)`,
      progress: `${pct}%`,
      priority: 5,
      targetX: aliveBoss.x,
      targetZ: aliveBoss.z,
      focusEntityId: firstHero?.id,
    };
  }

  if (monolith) {
    const pct = Math.max(1, Math.round((monolith.hp / Math.max(1, monolith.maxHp)) * 100));
    return {
      id: `monolith_${monolith.id}`,
      title: `Сокруши Камень Нави (${pct}% прочности)`,
      progress: `${pct}%`,
      priority: 5,
      targetX: monolith.x,
      targetZ: monolith.z,
      focusEntityId: firstHero?.id,
    };
  }

  return null;
}
