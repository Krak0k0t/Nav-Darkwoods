import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChoiceInterludeModal, InterludeModalMode } from './components/ChoiceInterludeModal';
import { GameHud } from './components/GameHud';
import { MarchMapModal } from './components/MarchMapModal';
import { SettingsModal } from './components/SettingsModal';
import { StoyankaModal } from './components/StoyankaModal';
import { TitleOverlay } from './components/TitleOverlay';
import { UIProvider } from './context/UIContext';
import { audioEngine } from './game/audio';
import { getDailySeed } from './game/campaignData';
import { INITIAL_HERO2_ABILITIES, INITIAL_HERO_ABILITIES } from './game/constants';
import { SlavicRtsEngine, BoxSelectRect, TouchMode } from './game/engine';
import { getEpicCampaign, getMirrorMission } from './game/expansions';
import { getT, isRtlLanguage } from './game/i18n';
import {
  buildRuntimeModifiers,
  CampaignMetaState,
  loadCampaignMeta,
  recordChapterVictory,
  recordEpicVictory,
  recordMirrorVictory,
  saveCampaignMeta,
  toggleOath,
} from './game/meta';
import { useDeviceType } from './hooks/useDeviceType';
import {
  getSavedWorldSummary,
  loadHighestChapter,
  loadWorldFromStorage,
  saveWorldToStorage,
} from './game/persistence';
import { loadSettings, saveSettings } from './game/settings';
import {
  AbilityId,
  Act2Bonus,
  BuildingKind,
  Ch10Path,
  ChapterId,
  EpicCampaignId,
  FormationKind,
  GameMode,
  GameSettings,
  HudSnapshot,
  MirrorMissionId,
  OathId,
  RelicId,
  SaveSlotSummary,
  TacticalPattern,
  UnitKind,
  UpgradeId,
  WorkerRole,
  WorldPromptData,
} from './game/types';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  outcome: null,
  difficulty: 'normal',
  chapter: 1,
  formation: 'line',
  mapHalfSize: 48,
  playableHalfSize: 46,
  musicZone: 'title',
  gold: 340,
  wood: 180,
  stone: 120,
  faith: 30,
  maxFaith: 100,
  provisions: 120,
  maxProvisions: 140,
  supplyUsed: 8,
  supplyCap: 26,
  wave: 0,
  maxWaves: 4,
  waveTimer: 75,
  elapsed: 0,
  kills: 0,
  unitsLost: 0,
  monolithHp: 1900,
  monolithMaxHp: 1900,
  strongholdHp: 1750,
  strongholdMaxHp: 1750,
  heroHp: 720,
  heroMaxHp: 720,
  heroLevel: 1,
  heroJumpCooldown: 0,
  hero2Hp: 0,
  hero2MaxHp: 540,
  hero2Level: 1,
  activeHeroKind: 'voivode',
  availableHeroes: [{ kind: 'voivode', hp: 720, maxHp: 720, level: 1 }],
  commandMode: 'normal',
  pendingBuildKind: null,
  announcementWave: null,
  bossInfo: null,
  bossPhaseBanner: null,
  chronicleToast: null,
  camX: -12,
  camZ: 14,
  camDist: 23.5,
  selectedUnits: [],
  selectedBuilding: null,
  controlGroups: { 1: 0, 2: 0, 3: 0 },
  upgrades: {
    forged_blades: 0,
    oak_shields: 0,
    bodkin_arrows: 0,
    rod_blessing: 0,
  },
  abilities: INITIAL_HERO_ABILITIES,
  hero2Abilities: INITIAL_HERO2_ABILITIES,
  activeHeroAbilities: INITIAL_HERO_ABILITIES,
  quests: [],
  seenUnitKinds: [],
  slainByKind: {},
  discoveredEggs: [],
  idleWorkers: 0,
  idleWorkerIds: [],
  autoBuild: false,
  workerPriorities: { wood: 30, gold: 40, food: 20, build: 10 },
  currentObjective: null,
  playerIdlePulse: false,
  minimapFog: [],
  minimapUnits: [],
  minimapBuildings: [],
  minimapResources: [],
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const rootRef = useRef<HTMLElement | null>(null);
  const engineRef = useRef<SlavicRtsEngine | null>(null);
  const victoryRecordedRef = useRef(false);

  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [meta, setMeta] = useState<CampaignMetaState>(() => loadCampaignMeta());
  const { isMobile, isLandscape, isShortLandscape } = useDeviceType();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [stoyankaOpen, setStoyankaOpen] = useState(false);
  const [marchMapOpen, setMarchMapOpen] = useState(false);
  const [interludeMode, setInterludeMode] = useState<InterludeModalMode | null>(null);
  const [pseudoFullscreen, setPseudoFullscreen] = useState(false);
  const [nativeFullscreen, setNativeFullscreen] = useState(false);
  const [touchMode, setTouchMode] = useState<TouchMode>('pc');
  const [selectedChapter, setSelectedChapter] = useState<ChapterId>(1);
  const [highestUnlockedChapter, setHighestUnlockedChapter] = useState<ChapterId>(() => loadHighestChapter());
  const [gameMode, setGameMode] = useState<GameMode>('campaign');
  const [selectedTrialId, setSelectedTrialId] = useState<string | null>(null);
  const [selectedMirrorId, setSelectedMirrorId] = useState<MirrorMissionId>(1);
  const [selectedEpicId, setSelectedEpicId] = useState<EpicCampaignId>('epic_perun');
  const [dailySeedActive, setDailySeedActive] = useState(false);
  const [savedSummary, setSavedSummary] = useState<SaveSlotSummary | null>(() => getSavedWorldSummary());
  const [saveFeedback, setSaveFeedback] = useState(false);
  const [isStartingTransition, setIsStartingTransition] = useState(false);
  const [worldPrompt, setWorldPrompt] = useState<WorldPromptData | null>(null);
  const [loadProgress, setLoadProgress] = useState<{ percent: number; stageKey: string }>({
    percent: 0,
    stageKey: 'init',
  });
  const [loadBarDismissed, setLoadBarDismissed] = useState(false);

  const [hud, setHud] = useState<HudSnapshot>(() => ({
    ...INITIAL_HUD,
    phase: autostart ? 'playing' : 'title',
  }));
  const [boxRect, setBoxRect] = useState<BoxSelectRect>({
    active: false,
    x1: 0,
    y1: 0,
    x2: 0,
    y2: 0,
  });

  const saveFeedbackTimerRef = useRef<number | null>(null);
  const isFullscreen = nativeFullscreen || pseudoFullscreen;
  const ngPlusActive = meta.ngPlusUnlocked && meta.ngPlusActive;

  const getRuntimeModifiers = useCallback(
    (
      metaState: CampaignMetaState = meta,
      modeOverride: GameMode = gameMode,
      trialOverride: string | null = selectedTrialId,
      mirrorOverride: MirrorMissionId = selectedMirrorId,
      epicOverride: EpicCampaignId = selectedEpicId,
    ) =>
      buildRuntimeModifiers(metaState, {
        trialId: modeOverride === 'trial' ? trialOverride : null,
        endlessSeed: modeOverride === 'endless' ? (dailySeedActive ? getDailySeed() : undefined) : undefined,
        ngPlusActive: metaState.ngPlusUnlocked && metaState.ngPlusActive,
        mirrorMissionId: modeOverride === 'mirror' ? mirrorOverride : undefined,
        epicCampaignId: modeOverride === 'epic' ? epicOverride : undefined,
        oaths: metaState.activeOaths,
      }),
    [meta, gameMode, selectedTrialId, selectedMirrorId, selectedEpicId, dailySeedActive],
  );

  // Sync game state to document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = hud.phase;
    if (hud.phase === 'playing' || hud.phase === 'title') {
      victoryRecordedRef.current = false;
    }
  }, [hud.phase]);

  // Record campaign/mode victory & unlock progression + interludes
  useEffect(() => {
    if (hud.phase === 'gameover' && hud.outcome === 'victory' && !victoryRecordedRef.current) {
      victoryRecordedRef.current = true;
      const world = engineRef.current?.getWorldState();
      const vodyanoyKilled = Boolean(
        world?.vodyanoyKilledInCh6 ||
          world?.units.some((u) => u.kind === 'boss_vodyanoy' && u.dead) ||
          (world?.slainByKind?.boss_vodyanoy ?? 0) > 0,
      );
      const runMode = hud.mode ?? gameMode;
      if (runMode === 'mirror') {
        const mission = getMirrorMission(hud.mirrorMissionId ?? selectedMirrorId);
        const nextMeta = recordMirrorVictory(meta, mission.id, mission.rewardGold);
        setMeta(nextMeta);
      } else if (runMode === 'epic') {
        const epic = getEpicCampaign(hud.epicCampaignId ?? selectedEpicId);
        const nextMeta = recordEpicVictory(meta, epic.id, epic.rewardGold);
        setMeta(nextMeta);
      } else {
        const nextMeta = recordChapterVictory(meta, {
          chapter: hud.chapter,
          mode: runMode,
          trialId: selectedTrialId,
          refugeesSaved: world?.refugeesSavedInRun,
          vodyanoyKilled,
          ch7KilledBosses: world?.ch7KilledBosses,
          ch10Path: meta.ch10Path,
          seenUnitKinds: world?.seenUnitKinds,
          slainByKind: world?.slainByKind,
          discoveredEggs: world?.discoveredEggs,
          waveReached: hud.wave,
          dailySeedKey: dailySeedActive ? new Date().toISOString().slice(0, 10) : undefined,
        });
        setMeta(nextMeta);
        const maxUnlocked = Math.min(16, Math.max(1, ...nextMeta.unlockedChapters)) as ChapterId;
        setHighestUnlockedChapter(maxUnlocked);

        if (runMode === 'campaign') {
          if (hud.chapter === 5 && !nextMeta.act2Bonus) {
            setInterludeMode('act2_bonus');
          } else if (hud.chapter === 12) {
            setInterludeMode('ch12_ending');
          }
        }
      }
    }
  }, [
    hud.phase,
    hud.outcome,
    hud.chapter,
    hud.mode,
    hud.wave,
    hud.mirrorMissionId,
    hud.epicCampaignId,
    gameMode,
    selectedTrialId,
    selectedMirrorId,
    selectedEpicId,
    dailySeedActive,
    meta,
  ]);

  // Sync document language, RTL direction & HTML title
  useEffect(() => {
    const t = getT(settings.language);
    document.documentElement.lang = settings.language;
    document.documentElement.dir = isRtlLanguage(settings.language) ? 'rtl' : 'ltr';
    document.title = t.htmlTitle;
  }, [settings.language]);

  // Listen to browser fullscreenchange
  useEffect(() => {
    const onFsChange = () => {
      const active = Boolean(document.fullscreenElement);
      setNativeFullscreen(active);
      if (!active) setPseudoFullscreen(false);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Mount Three.js WebGL scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const initialSettings = loadSettings();
    const engine = new SlavicRtsEngine(
      container,
      autostart ? 'playing' : 'title',
      initialSettings,
      (snap) => setHud(snap),
      (rect) => setBoxRect(rect),
      (prompt) => setWorldPrompt(prompt),
      undefined,
      (percent, stageKey) => setLoadProgress({ percent, stageKey }),
    );
    engineRef.current = engine;
    engine.syncExternalState({
      isMobile,
      inputMode: isMobile ? 'touch' : 'keyboard',
    });

    return () => {
      if (saveFeedbackTimerRef.current !== null) {
        window.clearTimeout(saveFeedbackTimerRef.current);
        saveFeedbackTimerRef.current = null;
      }
      engine.dispose();
      engineRef.current = null;
    };
  }, [autostart]);

  useEffect(() => {
    if (loadProgress.percent >= 100 && !loadBarDismissed) {
      const t = window.setTimeout(() => setLoadBarDismissed(true), 240);
      return () => window.clearTimeout(t);
    }
  }, [loadProgress.percent, loadBarDismissed]);

  // Keep engine synced with live viewport / device changes
  useEffect(() => {
    engineRef.current?.syncExternalState({
      isMobile,
      inputMode: isMobile ? 'touch' : 'keyboard',
    });
  }, [isMobile]);

  const handleUpdateSettings = useCallback((next: GameSettings) => {
    setSettings(next);
    saveSettings(next);
    engineRef.current?.updateSettings(next);
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        // Ignore if disallowed
      }
      setNativeFullscreen(false);
      setPseudoFullscreen(false);
      return;
    }

    if (pseudoFullscreen) {
      setPseudoFullscreen(false);
      return;
    }

    const target = rootRef.current ?? document.documentElement;
    if (target.requestFullscreen) {
      try {
        await target.requestFullscreen();
        setNativeFullscreen(true);
        return;
      } catch {
        // Fallback inside sandboxed iframes or headless Chromium
      }
    }
    setPseudoFullscreen(true);
  }, [pseudoFullscreen]);

  const handleSelectChapter = (chapter: ChapterId) => {
    setSelectedChapter(chapter);
    engineRef.current?.setChapter(chapter, {
      mode: gameMode,
      mirrorMissionId: gameMode === 'mirror' ? selectedMirrorId : undefined,
      epicCampaignId: gameMode === 'epic' ? selectedEpicId : undefined,
      oaths: meta.activeOaths,
      modifiers: getRuntimeModifiers(meta, gameMode, selectedTrialId, selectedMirrorId, selectedEpicId),
    });
  };

  const handleSelectMode = (mode: GameMode, trialId: string | null = null) => {
    setGameMode(mode);
    setSelectedTrialId(trialId);
    const targetChapter: ChapterId =
      mode === 'endless'
        ? 1
        : mode === 'mirror'
          ? getMirrorMission(selectedMirrorId).chapterMap
          : mode === 'epic'
            ? getEpicCampaign(selectedEpicId).chapterMap
            : selectedChapter;
    engineRef.current?.setChapter(targetChapter, {
      mode,
      mirrorMissionId: mode === 'mirror' ? selectedMirrorId : undefined,
      epicCampaignId: mode === 'epic' ? selectedEpicId : undefined,
      oaths: meta.activeOaths,
      modifiers: getRuntimeModifiers(meta, mode, trialId, selectedMirrorId, selectedEpicId),
    });
  };

  const handleSelectMirrorMission = (id: MirrorMissionId) => {
    setGameMode('mirror');
    setSelectedTrialId(null);
    setSelectedMirrorId(id);
    const mission = getMirrorMission(id);
    setSelectedChapter(mission.chapterMap);
    engineRef.current?.setChapter(mission.chapterMap, {
      mode: 'mirror',
      mirrorMissionId: id,
      oaths: meta.activeOaths,
      modifiers: getRuntimeModifiers(meta, 'mirror', null, id, selectedEpicId),
    });
  };

  const handleSelectEpicCampaign = (id: EpicCampaignId) => {
    setGameMode('epic');
    setSelectedTrialId(null);
    setSelectedEpicId(id);
    const epic = getEpicCampaign(id);
    setSelectedChapter(epic.chapterMap);
    engineRef.current?.setChapter(epic.chapterMap, {
      mode: 'epic',
      epicCampaignId: id,
      oaths: meta.activeOaths,
      modifiers: getRuntimeModifiers(meta, 'epic', null, selectedMirrorId, id),
    });
  };

  const handleToggleOath = (oathId: OathId) => {
    const nextMeta = toggleOath(meta, oathId);
    setMeta(nextMeta);
  };

  const handleToggleNgPlus = () => {
    if (!meta.ngPlusUnlocked) return;
    const nextMeta = saveCampaignMeta({ ...meta, ngPlusActive: !meta.ngPlusActive });
    setMeta(nextMeta);
  };

  const handleTriggerOwlEgg = () => {
    if (!meta.easterEggsFound.includes('egg_owl_scroll')) {
      const nextMeta = saveCampaignMeta({
        ...meta,
        easterEggsFound: [...meta.easterEggsFound, 'egg_owl_scroll'],
      });
      setMeta(nextMeta);
    }
    engineRef.current?.triggerEasterEgg('egg_owl_scroll');
  };

  const handleStart = useCallback(() => {
    if (isStartingTransition) return;
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    const startChapter: ChapterId =
      gameMode === 'mirror'
        ? getMirrorMission(selectedMirrorId).chapterMap
        : gameMode === 'epic'
          ? getEpicCampaign(selectedEpicId).chapterMap
          : selectedChapter;
    const opts = {
      mode: gameMode,
      mirrorMissionId: gameMode === 'mirror' ? selectedMirrorId : undefined,
      epicCampaignId: gameMode === 'epic' ? selectedEpicId : undefined,
      oaths: meta.activeOaths,
      modifiers: getRuntimeModifiers(meta, gameMode, selectedTrialId, selectedMirrorId, selectedEpicId),
    };
    setIsStartingTransition(true);
    engineRef.current?.startGameTransition(
      settings.difficulty,
      startChapter,
      () => {
        setIsStartingTransition(false);
        document.body.dataset.state = 'playing';
        if (gameMode === 'campaign' && startChapter === 10) {
          setInterludeMode('ch10_path');
        }
      },
      opts,
    );
  }, [
    isStartingTransition,
    gameMode,
    meta,
    selectedTrialId,
    selectedMirrorId,
    selectedEpicId,
    settings.difficulty,
    selectedChapter,
    getRuntimeModifiers,
  ]);

  const handleSaveBattle = useCallback(() => {
    const world = engineRef.current?.getWorldState();
    if (!world) return;
    const summary = saveWorldToStorage(world);
    if (summary) {
      setSavedSummary(summary);
      setSaveFeedback(true);
      if (saveFeedbackTimerRef.current !== null) {
        window.clearTimeout(saveFeedbackTimerRef.current);
      }
      saveFeedbackTimerRef.current = window.setTimeout(() => {
        saveFeedbackTimerRef.current = null;
        setSaveFeedback(false);
      }, 1800);
    }
  }, []);

  const handleLoadBattle = useCallback(() => {
    const payload = loadWorldFromStorage();
    if (!payload) return;
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setIsStartingTransition(false);
    setSelectedChapter(payload.world.chapter);
    document.body.dataset.state = 'playing';
    engineRef.current?.loadWorldState(payload.world);
  }, []);

  const handleNextChapter = useCallback(() => {
    const nextCh = Math.min(16, hud.chapter + 1) as ChapterId;
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setSelectedChapter(nextCh);
    engineRef.current?.startGame(settings.difficulty, nextCh, {
      mode: 'campaign',
      oaths: meta.activeOaths,
      modifiers: getRuntimeModifiers(meta, 'campaign', null, selectedMirrorId, selectedEpicId),
    });
    if (nextCh === 10) {
      setInterludeMode('ch10_path');
    }
  }, [hud.chapter, settings.difficulty, meta, selectedMirrorId, selectedEpicId, getRuntimeModifiers]);

  const handleChooseAct2Bonus = (bonus: Act2Bonus) => {
    const nextMeta = saveCampaignMeta({ ...meta, act2Bonus: bonus });
    setMeta(nextMeta);
    setInterludeMode(null);
  };

  const handleChooseCh10Path = (path: Ch10Path) => {
    const nextMeta = recordChapterVictory(meta, { chapter: 10, ch10Path: path });
    setMeta(nextMeta);
    const maxUnlocked = Math.min(16, Math.max(1, ...nextMeta.unlockedChapters)) as ChapterId;
    setHighestUnlockedChapter(maxUnlocked);
    setInterludeMode(null);
    if (hud.phase === 'playing' && hud.chapter === 10) {
      setSelectedChapter(11);
      engineRef.current?.startGame(settings.difficulty, 11, {
        mode: 'campaign',
        oaths: nextMeta.activeOaths,
        modifiers: buildRuntimeModifiers(nextMeta, {
          ngPlusActive: nextMeta.ngPlusUnlocked && nextMeta.ngPlusActive,
        }),
      });
    }
  };

  const handlePause = useCallback(() => {
    engineRef.current?.setPhase('paused');
  }, []);

  const handleResume = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    engineRef.current?.setPhase('playing');
  }, []);

  const handleRestart = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    const startChapter: ChapterId =
      gameMode === 'mirror'
        ? getMirrorMission(selectedMirrorId).chapterMap
        : gameMode === 'epic'
          ? getEpicCampaign(selectedEpicId).chapterMap
          : selectedChapter;
    engineRef.current?.restartGame(settings.difficulty, startChapter, {
      mode: gameMode,
      mirrorMissionId: gameMode === 'mirror' ? selectedMirrorId : undefined,
      epicCampaignId: gameMode === 'epic' ? selectedEpicId : undefined,
      oaths: meta.activeOaths,
      modifiers: getRuntimeModifiers(meta, gameMode, selectedTrialId, selectedMirrorId, selectedEpicId),
    });
  }, [
    settings.difficulty,
    selectedChapter,
    gameMode,
    meta,
    selectedTrialId,
    selectedMirrorId,
    selectedEpicId,
    getRuntimeModifiers,
  ]);

  const handleReturnTitle = useCallback(() => {
    setSettingsOpen(false);
    setInterludeMode(null);
    engineRef.current?.setPhase('title');
  }, []);

  const handleToggleMute = useCallback(() => {
    const nextMuted = !settings.muted;
    const next = { ...settings, muted: nextMuted };
    audioEngine.setMuted(nextMuted);
    handleUpdateSettings(next);
  }, [settings, handleUpdateSettings]);

  const handleSetTouchMode = useCallback((mode: TouchMode) => {
    setTouchMode(mode);
    engineRef.current?.setTouchMode(mode);
  }, []);

  const handleSelectPattern = useCallback((pattern: TacticalPattern) => {
    engineRef.current?.setPattern(pattern);
  }, []);

  const handleTriggerPattern = useCallback((pattern: TacticalPattern) => {
    engineRef.current?.triggerPattern(pattern);
  }, []);

  const handleWorldInteract = useCallback((targetId: string) => {
    engineRef.current?.triggerWorldInteract(targetId);
  }, []);

  const handleOpenSettings = useCallback(() => setSettingsOpen(true), []);
  const handleOpenCh10Choice = useCallback(() => setInterludeMode('ch10_path'), []);

  const engineHudHandlers = useMemo(
    () => ({
      onCastAbility: (id: AbilityId) => engineRef.current?.triggerAbility(id),
      onToggleAutocast: (id: AbilityId) => engineRef.current?.toggleAutocast(id),
      onSetFormation: (formation: FormationKind) => engineRef.current?.setFormation(formation),
      onSelectGroup: (slot: 1 | 2 | 3) => engineRef.current?.handleGroupSlot(slot, false),
      onTrainUnit: (kind: UnitKind) => engineRef.current?.trainFromSelected(kind),
      onResearchUpgrade: (id: UpgradeId) => engineRef.current?.researchFromSelected(id),
      onBuyRelic: (id: RelicId) => engineRef.current?.buyRelicFromMerchant(id),
      onUseRelicSlot: (slot: number) => engineRef.current?.useRelicSlot(slot),
      onSetCommandMode: (mode: HudSnapshot['commandMode']) => engineRef.current?.setCommandMode(mode),
      onStopSelected: () => engineRef.current?.stopSelected(),
      onSelectHero: () => engineRef.current?.selectHero(),
      onSelectHero2: () => engineRef.current?.selectHero2(),
      onSelectHeroKind: (kind: UnitKind) => engineRef.current?.selectHeroByKind(kind),
      onRevealHiddenFord: () => engineRef.current?.revealHiddenFord(),
      onRingVecheBell: () => engineRef.current?.ringVecheBell(),
      onStartBuildMode: (kind: BuildingKind) => engineRef.current?.startBuildMode(kind),
      onSelectArmy: () => engineRef.current?.selectAllCombatUnits(),
      onSelectBarracks: () => engineRef.current?.selectBuildingByKind('kazarma'),
      onSelectStronghold: () => engineRef.current?.selectBuildingByKind('detinets'),
      onSelectWorker: () => engineRef.current?.selectWorker(),
      onCycleRallyRole: (role?: WorkerRole) => engineRef.current?.cycleSelectedRallyRole(role),
      onSetWorkerRole: (role: WorkerRole) => engineRef.current?.setSelectedWorkerRole(role),
      onToggleAutoBuild: () => engineRef.current?.toggleAutoBuild(),
      onAutoDistributeWorkers: () => engineRef.current?.autoDistributeWorkers(),
      onFocusObjective: () => engineRef.current?.focusCurrentObjective(),
      onMinimapClick: (x: number, z: number) => engineRef.current?.panToWorld(x, z),
      onVirtualStick: (dx: number, dy: number) => engineRef.current?.setVirtualStick(dx, dy),
    }),
    [],
  );

  // Global keyboard shortcuts (Title Enter, Pause keybinding, Mute)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        settingsOpen ||
        stoyankaOpen ||
        marchMapOpen ||
        interludeMode !== null ||
        document.querySelector('[data-testid="bestiary-modal"]')
      ) {
        return;
      }
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }

      const pauseCode = settings.keyBindings.pause;
      const isPauseKey = e.code === pauseCode || e.code === 'KeyP';

      if (hud.phase === 'playing' && isPauseKey && !(e.code === 'Escape' && hud.commandMode !== 'normal')) {
        e.preventDefault();
        handlePause();
        return;
      }
      if (hud.phase === 'paused' && isPauseKey) {
        e.preventDefault();
        handleResume();
        return;
      }
      if (e.code === 'Escape' && pseudoFullscreen && hud.phase !== 'playing') {
        setPseudoFullscreen(false);
        return;
      }
      if (e.code === 'KeyG' && hud.phase === 'playing' && worldPrompt) {
        e.preventDefault();
        engineRef.current?.triggerWorldInteract(worldPrompt.id);
        return;
      }
      if (e.code === 'KeyM' && hud.phase === 'playing' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        handleToggleMute();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    settingsOpen,
    stoyankaOpen,
    marchMapOpen,
    interludeMode,
    hud.phase,
    hud.commandMode,
    settings.keyBindings.pause,
    pseudoFullscreen,
    worldPrompt,
    handlePause,
    handleResume,
    handleToggleMute,
  ]);

  return (
    <UIProvider
      initialScale={settings.uiScale ?? 1}
      initialHighContrast={Boolean(settings.highContrast)}
    >
      <main
        ref={rootRef}
        data-fullscreen={isFullscreen ? 'true' : 'false'}
        className={`overflow-hidden bg-[#0b0e12] ${
          pseudoFullscreen ? 'fixed inset-0 z-50 w-screen h-screen' : 'relative w-full h-full'
        }`}
      >
        {/* Isolated WebGL mount container */}
        <div ref={mountRef} data-testid="rts-canvas-mount" className="absolute inset-0 w-full h-full" />

        {/* RTS Drag Box Selection Rect */}
        {boxRect.active && hud.phase === 'playing' && (
          <div
            className="fixed z-20 pointer-events-none border border-[#e8b954] bg-[rgba(232,185,84,0.14)]"
            style={{
              left: boxRect.x1,
              top: boxRect.y1,
              width: boxRect.x2 - boxRect.x1,
              height: boxRect.y2 - boxRect.y1,
            }}
          />
        )}

        {hud.phase === 'title' ? (
          <TitleOverlay
            settings={settings}
            meta={meta}
            selectedChapter={selectedChapter}
            highestUnlockedChapter={highestUnlockedChapter}
            savedSummary={savedSummary}
            gameMode={gameMode}
            selectedTrialId={selectedTrialId}
            selectedMirrorId={selectedMirrorId}
            selectedEpicId={selectedEpicId}
            ngPlusActive={ngPlusActive}
            dailySeedActive={dailySeedActive}
            isFullscreen={isFullscreen}
            isMobile={isMobile}
            isLandscape={isLandscape}
            isShortLandscape={isShortLandscape}
            transitioning={isStartingTransition}
            onSelectChapter={handleSelectChapter}
            onStart={handleStart}
            onContinueSaved={handleLoadBattle}
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenStoyanka={() => setStoyankaOpen(true)}
            onOpenMarchMap={() => setMarchMapOpen(true)}
            onSelectMode={handleSelectMode}
            onSelectMirrorMission={handleSelectMirrorMission}
            onSelectEpicCampaign={handleSelectEpicCampaign}
            onToggleOath={handleToggleOath}
            onToggleNgPlus={handleToggleNgPlus}
            onToggleDailySeed={() => setDailySeedActive((prev) => !prev)}
            onTriggerOwlEgg={handleTriggerOwlEgg}
            onToggleMute={handleToggleMute}
            onToggleFullscreen={handleToggleFullscreen}
            onUpdateSettings={handleUpdateSettings}
          />
        ) : (
          <GameHud
            hud={hud}
            meta={meta}
            settings={settings}
            isFullscreen={isFullscreen}
            isMobile={isMobile}
            isLandscape={isLandscape}
            isShortLandscape={isShortLandscape}
            touchMode={touchMode}
            savedSummary={savedSummary}
            saveFeedback={saveFeedback}
            onSetTouchMode={handleSetTouchMode}
            onToggleMute={handleToggleMute}
            onToggleFullscreen={handleToggleFullscreen}
            onOpenSettings={handleOpenSettings}
            onPause={handlePause}
            onResume={handleResume}
            onRestart={handleRestart}
            onReturnTitle={handleReturnTitle}
            onSaveBattle={handleSaveBattle}
            onLoadBattle={handleLoadBattle}
            onNextChapter={handleNextChapter}
            onOpenCh10Choice={handleOpenCh10Choice}
            worldPrompt={worldPrompt}
            onSelectPattern={handleSelectPattern}
            onTriggerPattern={handleTriggerPattern}
            onWorldInteract={handleWorldInteract}
            {...engineHudHandlers}
          />
        )}

        {!loadBarDismissed && (() => {
          const stages = getT(settings.language).loadingStages;
          const stageText =
            loadProgress.stageKey === 'textures_pbr' ||
            loadProgress.stageKey === 'biome_world' ||
            loadProgress.stageKey === 'shader_compile' ||
            loadProgress.stageKey === 'ready'
              ? stages[loadProgress.stageKey]
              : stages.init;
          const clampedPercent = Math.max(0, Math.min(100, Math.round(loadProgress.percent)));
          return (
            <div
              role="progressbar"
              aria-label={stageText}
              aria-valuenow={clampedPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              data-testid="loading-progress-bar"
              className={`fixed top-3 left-1/2 -translate-x-1/2 z-40 pointer-events-none w-[min(90vw,360px)] rounded-md border border-[#c99e4c]/55 bg-[#0c1118]/92 px-3.5 py-2 shadow-[0_10px_28px_rgba(0,0,0,0.82)] transition-opacity duration-200 ${
                clampedPercent >= 100 ? 'opacity-0' : 'opacity-100'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-medium tracking-wide text-[#ead8b1] mb-1.5">
                <span className="truncate">{stageText}</span>
                <span className="tabular-nums text-[#e8b954] shrink-0">{clampedPercent}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1a222d] border border-[#3a2d1b]/70">
                <div
                  className="relative h-full bg-gradient-to-r from-[#b58132] via-[#e8b954] to-[#ffe69a] transition-[width] duration-150 ease-out"
                  style={{ width: `${Math.max(4, clampedPercent)}%` }}
                >
                  <span className="absolute right-0 top-0 bottom-0 w-2 bg-white/55 blur-[1px]" aria-hidden="true" />
                </div>
              </div>
            </div>
          );
        })()}

        {settingsOpen && (
          <SettingsModal
            settings={settings}
            isFullscreen={isFullscreen}
            onUpdateSettings={handleUpdateSettings}
            onToggleFullscreen={handleToggleFullscreen}
            onClose={() => setSettingsOpen(false)}
          />
        )}

        {stoyankaOpen && (
          <StoyankaModal
            meta={meta}
            onUpdateMeta={setMeta}
            onClose={() => setStoyankaOpen(false)}
          />
        )}

        {marchMapOpen && (
          <MarchMapModal
            meta={meta}
            onUpdateMeta={setMeta}
            onClose={() => setMarchMapOpen(false)}
          />
        )}

        {interludeMode !== null && (
          <ChoiceInterludeModal
            mode={interludeMode}
            meta={meta}
            onChooseAct2Bonus={handleChooseAct2Bonus}
            onChooseCh10Path={handleChooseCh10Path}
            onClose={() => setInterludeMode(null)}
          />
        )}
      </main>
    </UIProvider>
  );
}
