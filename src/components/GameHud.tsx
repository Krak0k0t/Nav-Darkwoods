import React, { useCallback, useEffect, useState } from 'react';
import { useUIContext } from '../context/UIContext';
import { audioEngine } from '../game/audio';
import { EASTER_EGGS_15 } from '../game/campaignData';
import { TouchMode } from '../game/engine';
import { getT } from '../game/i18n';
import { CampaignMetaState } from '../game/meta';
import { formatKeyCode } from '../game/settings';
import {
  AbilityId,
  BuildingKind,
  CommandMode,
  FormationKind,
  GameSettings,
  HudSnapshot,
  RelicId,
  SaveSlotSummary,
  TacticalPattern,
  UnitKind,
  UpgradeId,
  WorkerRole,
  WorldPromptData,
} from '../game/types';
import { useAutoHide } from '../hooks/useAutoHide';
import { BestiaryModal } from './BestiaryModal';
import { HUD } from './HUD';
import { MusicCarousel } from './MusicCarousel';
import { MobilePatternSheet, PatternAutoHideBar, RadialMenu } from './RadialMenu';
import { QuestTracker, SilkBar } from './SilkBar';
import { WorldPrompt } from './WorldPrompt';

interface GameHudProps {
  hud: HudSnapshot;
  meta?: CampaignMetaState;
  settings: GameSettings;
  isFullscreen: boolean;
  isMobile: boolean;
  isLandscape: boolean;
  isShortLandscape: boolean;
  touchMode: TouchMode;
  savedSummary: SaveSlotSummary | null;
  saveFeedback: boolean;
  onSetTouchMode: (mode: TouchMode) => void;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  onOpenSettings: () => void;
  onPause: () => void;
  onResume: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
  onSaveBattle: () => void;
  onLoadBattle: () => void;
  onNextChapter: () => void;
  onCastAbility: (id: AbilityId) => void;
  onToggleAutocast: (id: AbilityId) => void;
  onSetFormation: (formation: FormationKind) => void;
  onSelectGroup: (slot: 1 | 2 | 3) => void;
  onTrainUnit: (kind: UnitKind) => void;
  onResearchUpgrade: (id: UpgradeId) => void;
  onBuyRelic: (id: RelicId) => void;
  onUseRelicSlot: (slotIndex: number) => void;
  onSetCommandMode: (mode: CommandMode) => void;
  onStartBuildMode: (kind: BuildingKind) => void;
  onStopSelected: () => void;
  onSelectHero: () => void;
  onSelectHero2: () => void;
  onSelectHeroKind: (kind: UnitKind) => void;
  onRevealHiddenFord: () => void;
  onRingVecheBell: () => void;
  onOpenCh10Choice?: () => void;
  onSelectArmy: () => void;
  onSelectBarracks: () => void;
  onSelectStronghold: () => void;
  onSelectWorker: () => void;
  onCycleRallyRole?: (role?: WorkerRole) => void;
  onSetWorkerRole?: (role: WorkerRole) => void;
  onToggleAutoBuild?: () => void;
  onAutoDistributeWorkers?: () => void;
  onFocusObjective?: () => void;
  onMinimapClick: (x: number, z: number) => void;
  onVirtualStick: (dx: number, dy: number) => void;
  worldPrompt?: WorldPromptData | null;
  onSelectPattern?: (pattern: TacticalPattern) => void;
  onTriggerPattern?: (pattern: TacticalPattern) => void;
  onWorldInteract?: (targetId: string) => void;
}

const PATTERN_KEYS: Record<string, TacticalPattern> = {
  Digit1: 'triangle',
  Digit2: 'star',
  Digit3: 'circle',
  Digit4: 'decoy',
};
const CONTROL_SLOTS = [1, 2, 3] as const;
const EASTER_EGG_BY_ID = new Map(EASTER_EGGS_15.map((e) => [e.id, e]));

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const GameHud: React.FC<GameHudProps> = React.memo(({
  hud,
  meta,
  settings,
  isFullscreen,
  isMobile,
  isShortLandscape,
  touchMode,
  savedSummary,
  saveFeedback,
  onSetTouchMode,
  onToggleMute,
  onToggleFullscreen,
  onOpenSettings,
  onPause,
  onResume,
  onRestart,
  onReturnTitle,
  onSaveBattle,
  onLoadBattle,
  onNextChapter,
  onCastAbility,
  onToggleAutocast,
  onSetFormation,
  onSelectGroup,
  onTrainUnit,
  onResearchUpgrade,
  onBuyRelic,
  onUseRelicSlot,
  onSetCommandMode,
  onStartBuildMode,
  onStopSelected,
  onSelectHero,
  onSelectHero2,
  onSelectHeroKind,
  onRevealHiddenFord,
  onRingVecheBell,
  onOpenCh10Choice,
  onSelectArmy,
  onSelectBarracks,
  onSelectStronghold,
  onSelectWorker,
  onCycleRallyRole,
  onSetWorkerRole,
  onToggleAutoBuild,
  onAutoDistributeWorkers,
  onFocusObjective,
  onMinimapClick,
  onVirtualStick,
  worldPrompt = null,
  onSelectPattern,
  onTriggerPattern,
  onWorldInteract,
}) => {
  const t = getT(settings.language);
  const kb = settings.keyBindings;
  const { uiScale, selectedPattern, setSelectedPattern } = useUIContext();
  const { isVisible: patternBarVisible, trigger: triggerPatternBar } = useAutoHide(1500);
  const [questsOpen, setQuestsOpen] = useState(true);
  const [mobileQuestsOpen, setMobileQuestsOpen] = useState(false);
  const [mobilePatternOpen, setMobilePatternOpen] = useState(false);
  const [bestiaryOpen, setBestiaryOpen] = useState(false);

  const handleOpenPatternSheet = useCallback(() => {
    setMobilePatternOpen((prev) => !prev);
  }, []);
  const handleCloseBestiary = useCallback(() => {
    setBestiaryOpen(false);
  }, []);

  // Keys 1-4 show auto-hiding tactical sigil strip for 1500ms & trigger pattern
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (hud.phase !== 'playing' || isMobile) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      const p = PATTERN_KEYS[e.code];
      if (!p) return;
      setSelectedPattern(p);
      onTriggerPattern?.(p);
      triggerPatternBar();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hud.phase, isMobile, onTriggerPattern, setSelectedPattern, triggerPatternBar]);

  const activeHero = hud.availableHeroes?.find((h) => h.kind === hud.activeHeroKind) ?? hud.availableHeroes?.[0];
  const activeHeroHp = activeHero ? activeHero.hp : (hud.activeHeroKind === 'vedunya' ? hud.hero2Hp : hud.heroHp);
  const activeHeroMaxHp = activeHero ? activeHero.maxHp : (hud.activeHeroKind === 'vedunya' ? hud.hero2MaxHp : hud.heroMaxHp);
  const activeHeroLabel = t.units[hud.activeHeroKind]?.name ?? t.heroBtn;
  const activeHeroAbilities = hud.activeHeroAbilities?.length
    ? hud.activeHeroAbilities
    : (hud.activeHeroKind === 'vedunya' ? hud.hero2Abilities : hud.abilities);
  let readyAbilitiesCount = 0;
  for (let i = 0; i < activeHeroAbilities.length; i++) {
    if (activeHeroAbilities[i].remainingCooldown <= 0) readyAbilitiesCount++;
  }
  let activeQuest = hud.quests?.[0] ?? null;
  let completedQuestsCount = 0;
  if (hud.quests) {
    let foundIncomplete = false;
    for (let i = 0; i < hud.quests.length; i++) {
      const q = hud.quests[i];
      if (q.completed) {
        completedQuestsCount++;
      } else if (!foundIncomplete) {
        activeQuest = q;
        foundIncomplete = true;
      }
    }
  }
  const activeQuestTitle = activeQuest ? (t.quests[activeQuest.id]?.title ?? activeQuest.id) : '';

  useEffect(() => {
    if (hud.announcementWave !== null && hud.phase === 'playing') {
      const msg = t.waves[hud.announcementWave];
      if (msg) {
        audioEngine.playEventVoice(`wave_${hud.announcementWave}`, msg, settings.language);
      }
    }
  }, [hud.announcementWave, hud.phase, settings.language, t.waves]);

  useEffect(() => {
    if (hud.bossPhaseBanner && hud.phase === 'playing') {
      const msg = (t.bossPhaseAlerts as Record<number, string>)[hud.bossPhaseBanner];
      if (msg) {
        audioEngine.playEventVoice(`boss_phase_${hud.bossPhaseBanner}`, msg, settings.language);
      }
    }
  }, [hud.bossPhaseBanner, hud.phase, settings.language, t.bossPhaseAlerts]);

  return (
    <div
      className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between"
      style={{ '--ui-scale': uiScale } as React.CSSProperties}
    >
      {/* Top Perimeter Carved Bog-Oak Resource & Utility Beam */}
      <header className="flex items-start sm:items-center justify-between px-1 sm:px-3 py-1 sm:py-1.5 gap-1 sm:gap-1.5">
        <div className="pointer-events-auto slavic-oak px-1.5 sm:px-2.5 py-0.5 sm:py-1 flex flex-wrap sm:flex-nowrap items-center gap-x-1.5 gap-y-0.5 sm:gap-1.5 xl:gap-2 text-[9.5px] sm:text-[13px] min-w-0 hud-scale-top-left">
          {/* Minted Hammered Gold Coin */}
          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0" title={t.gold}>
            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 sm:w-5 sm:h-5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="9.2" fill="#9a6b24" stroke="#472c0a" strokeWidth="1.4" />
              <circle cx="12" cy="12" r="7.2" fill="#cfa046" stroke="#f0d182" strokeWidth="0.9" />
              <circle cx="12" cy="12" r="3.4" fill="none" stroke="#5b3a0e" strokeWidth="1.2" />
              <path d="M12 6.8V17.2M6.8 12H17.2" stroke="#5b3a0e" strokeWidth="1.15" strokeLinecap="round" />
            </svg>
            <span className="hidden 2xl:inline text-[10px] uppercase tracking-wider text-[#b6a281]">{t.gold}</span>
            <span className="font-mono-num font-semibold text-[#f1cc79]" data-testid="hud-gold">
              {hud.gold}
            </span>
          </div>

          <span className="text-[#695238] hidden sm:inline" aria-hidden="true">·</span>

          {/* Carved Timber Logs */}
          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0" title={t.wood}>
            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 sm:w-5 sm:h-5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]" fill="none" aria-hidden="true">
              <path d="M4 15.5h12.5v3.5H4z" fill="#6b4523" stroke="#2f1c0b" strokeWidth="1.2" />
              <circle cx="8" cy="16.2" r="3.6" fill="#b4834e" stroke="#3c230f" strokeWidth="1.3" />
              <circle cx="8" cy="16.2" r="1.4" fill="none" stroke="#5e3a1a" strokeWidth="0.9" />
              <circle cx="15.2" cy="16.2" r="3.6" fill="#9d6d3c" stroke="#3c230f" strokeWidth="1.3" />
              <circle cx="15.2" cy="16.2" r="1.4" fill="none" stroke="#5e3a1a" strokeWidth="0.9" />
              <circle cx="11.6" cy="9.8" r="3.6" fill="#c7955d" stroke="#3c230f" strokeWidth="1.3" />
              <circle cx="11.6" cy="9.8" r="1.4" fill="none" stroke="#66401d" strokeWidth="0.9" />
            </svg>
            <span className="hidden 2xl:inline text-[10px] uppercase tracking-wider text-[#b6a281]">{t.wood}</span>
            <span className="font-mono-num font-semibold text-[#b4cfa1]" data-testid="hud-wood">
              {hud.wood}
            </span>
          </div>

          <span className="text-[#695238] hidden sm:inline" aria-hidden="true">·</span>

          {/* Quarried Stone */}
          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0" title="Камень">
            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 sm:w-4 sm:h-4 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]" fill="none" aria-hidden="true">
              <polygon points="5,18 9,7 16,6 20,14 17,19" fill="#8b949e" stroke="#2c333b" strokeWidth="1.4" />
              <path d="M9 7l4 5 7 2" stroke="#b6c0ca" strokeWidth="1" />
            </svg>
            <span className="font-mono-num font-semibold text-[#cbd5e1]" data-testid="hud-stone">
              {hud.stone}
            </span>
          </div>

          <span className="text-[#695238] hidden sm:inline" aria-hidden="true">·</span>

          {/* Tied Leather & Burlap Supply Sack */}
          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0" title={t.supply}>
            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 sm:w-5 sm:h-5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]" fill="none" aria-hidden="true">
              <path d="M8.5 4.5h7l-1.5 3.3h3.2c1.8 3 2.3 7.5 1.6 11.7H5.2c-.7-4.2-.2-8.7 1.6-11.7H10L8.5 4.5z" fill="#9e7f54" stroke="#3b2613" strokeWidth="1.3" />
              <path d="M8.3 8.2h7.4" stroke="#472d16" strokeWidth="1.7" strokeLinecap="round" />
              <path d="M12 10.5v6.5" stroke="#5c4226" strokeWidth="1.1" strokeDasharray="1.8 1.8" />
            </svg>
            <span className="hidden 2xl:inline text-[10px] uppercase tracking-wider text-[#b6a281]">{t.supply}</span>
            <span className="font-mono-num font-semibold text-[#ebd9bb]" data-testid="hud-supply">
              {hud.supplyUsed}/{hud.supplyCap}
            </span>
          </div>

          <span className="text-[#695238] hidden sm:inline" aria-hidden="true">·</span>

          {/* Provisions Reserve */}
          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0" title={t.provisions}>
            <span className="text-[11px] text-[#e0b872] leading-none" aria-hidden="true">❖</span>
            <span className="hidden 2xl:inline text-[10px] uppercase tracking-wider text-[#d1b480]">{t.provisions}</span>
            <span
              className={`font-mono-num font-semibold ${hud.provisions <= 30 ? 'text-[#f0938c]' : 'text-[#f3d18d]'}`}
              data-testid="hud-provisions"
            >
              {Math.round(hud.provisions)}<span className="hidden lg:inline text-[10px] text-[#baa272]">/{hud.maxProvisions}</span>
            </span>
          </div>

          <span className="text-[#695238] hidden sm:inline" aria-hidden="true">·</span>

          {/* Sacred Faith Counter */}
          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0" title={t.faith}>
            <span className="text-[10px] sm:text-[11px] text-[#7cc9f2] leading-none" aria-hidden="true">✦</span>
            <span className="hidden 2xl:inline text-[10px] uppercase tracking-wider text-[#92c6df]">{t.faith}</span>
            <span className="font-mono-num font-semibold text-[#97dbf2]" data-testid="hud-faith">
              {Math.floor(hud.faith)}<span className="hidden sm:inline">/{hud.maxFaith}</span>
            </span>
          </div>

          <span className="text-[#695238] hidden sm:inline" aria-hidden="true">·</span>

          <div className="hidden sm:flex items-center gap-1 shrink-0" data-testid="hud-chapter-badge">
            <span className="text-[11px] font-semibold text-[#dfab4f]">
              {hud.campaignTrack === 'mirror'
                ? `Навь · М${hud.mirrorMissionId ?? 1}`
                : hud.campaignTrack === 'epic'
                  ? `Эпос · Эт.${hud.epicStage ?? 1}/3`
                  : (t.chapters[hud.chapter]?.short ?? hud.chapter)}
            </span>
          </div>

          <span className="text-[#695238] hidden sm:inline" aria-hidden="true">·</span>

          {/* Carved War Horn Wave Indicator */}
          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0" title={t.wave}>
            <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#c7954a] hidden sm:block drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]" fill="none" aria-hidden="true">
              <path d="M4.5 17.5c5.2-1 9.5-4.2 14.5-11.5l2.2 2.2c-5 7.2-10 11.2-16.5 12.2l-.2-2.9z" fill="#a87939" stroke="#382410" strokeWidth="1.3" />
              <path d="M14.5 10.5l2 2" stroke="#543616" strokeWidth="1.2" />
            </svg>
            <span className="hidden 2xl:inline text-[11px] uppercase tracking-wider text-[#b6a281]">
              {t.wave}
            </span>
            <span className="font-mono-num font-semibold text-[#ebbf67]">
              {hud.wave}/{hud.maxWaves}
            </span>
            {hud.wave < hud.maxWaves && (
              <span className="font-mono-num text-[11px] text-[#b6a281] hidden sm:inline">
                ({hud.waveTimer}{t.unitShort.sec})
              </span>
            )}
          </div>

          <span className="text-[#695238] hidden md:inline" aria-hidden="true">·</span>

          {/* Carved Nav Rune Pillar Integrity */}
          <div className="hidden md:flex items-center gap-1 shrink-0" title={t.monolithLabel}>
            <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#5eb579] drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]" fill="none" aria-hidden="true">
              <polygon points="12,2.5 17.5,12 12,21.5 6.5,12" fill="currentColor" fillOpacity="0.48" stroke="#7fd49a" strokeWidth="1.4" />
              <line x1="12" y1="7" x2="12" y2="17" stroke="#b9f0ca" strokeWidth="1.1" />
            </svg>
            <span className="hidden 2xl:inline text-[10px] uppercase tracking-wider text-[#84c798]">{t.monolithLabel}</span>
            <span className="font-mono-num font-semibold text-[#8cd4a1]">
              {Math.round((hud.monolithHp / Math.max(1, hud.monolithMaxHp)) * 100)}%
            </span>
          </div>

          <span className="text-[#695238] hidden 2xl:inline" aria-hidden="true">·</span>

          <div className="hidden 2xl:flex items-center gap-1.5 shrink-0 text-[11px] text-[#c7b89c]" data-testid="hud-music-zone">
            <span aria-hidden="true">♪</span>
            <span>{t.musicZones[hud.musicZone]}</span>
          </div>
        </div>

        {/* Right Quick-Select (Desktop only), In-Game Music Mini-Player & Utility Buttons */}
        <div className="pointer-events-auto flex items-center gap-1 shrink-0 hud-scale-top-right">
          {!isMobile && (
            <div className="flex items-center gap-1">
              {CONTROL_SLOTS.map((slot) =>
                hud.controlGroups[slot] > 0 ? (
                  <button
                    key={`grp-${slot}`}
                    type="button"
                    data-testid={`hud-group-${slot}`}
                    tabIndex={-1}
                    title={`${t.groupLabel} ${slot} (Ctrl+${slot})`}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      audioEngine.playMechClick();
                      onSelectGroup(slot);
                    }}
                    className="slavic-seal px-2 py-1 text-[11px] font-mono-num font-semibold text-[#87cbd9] cursor-pointer whitespace-nowrap"
                  >
                    [{slot}] {hud.controlGroups[slot]}
                  </button>
                ) : null,
              )}
              {(hud.availableHeroes && hud.availableHeroes.length > 0
                ? hud.availableHeroes
                : [
                    { kind: 'voivode' as UnitKind, hp: hud.heroHp, maxHp: hud.heroMaxHp, level: hud.heroLevel },
                    { kind: 'vedunya' as UnitKind, hp: hud.hero2Hp, maxHp: hud.hero2MaxHp, level: hud.hero2Level },
                  ]
              ).map((h, idx) => {
                const isSelectedHero = hud.activeHeroKind === h.kind;
                const alive = h.hp > 0;
                const label = t.units[h.kind]?.name ?? h.kind;
                return (
                  <button
                    key={h.kind}
                    type="button"
                    data-testid={idx === 1 ? 'hud-hero2-btn' : `hud-hero-${h.kind}-btn`}
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      audioEngine.playMechClick();
                      onSelectHeroKind(h.kind);
                    }}
                    className={`slavic-seal px-2 py-1 text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                      isSelectedHero
                        ? 'slavic-seal-active text-[#f7dfb1]'
                        : alive
                          ? 'text-[#efc97b]'
                          : 'text-[#8e816b] opacity-65'
                    }`}
                  >
                    {label}
                    {idx === 0 && <span className="hidden 2xl:inline"> [{formatKeyCode(kb.selectHero)}]</span>}
                    {idx === 1 && <span className="hidden 2xl:inline"> [{formatKeyCode(kb.selectHero2)}]</span>}
                  </button>
                );
              })}
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  audioEngine.playMechClick();
                  onSelectArmy();
                }}
                className="slavic-seal px-2 py-1 text-[11px] font-semibold text-[#e6d7bd] cursor-pointer whitespace-nowrap"
              >
                {t.armyBtn} <span className="hidden 2xl:inline">[{formatKeyCode(kb.selectArmy)}]</span>
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  audioEngine.playMechClick();
                  onSelectBarracks();
                }}
                className="slavic-seal px-2 py-1 text-[11px] font-semibold text-[#e6d7bd] cursor-pointer whitespace-nowrap"
              >
                {t.barracksBtn} <span className="hidden 2xl:inline">[{formatKeyCode(kb.selectBarracks)}]</span>
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  audioEngine.playMechClick();
                  onSelectStronghold();
                }}
                className="slavic-seal px-2 py-1 text-[11px] font-semibold text-[#e6d7bd] cursor-pointer whitespace-nowrap"
              >
                {t.keepBtn} <span className="hidden 2xl:inline">[{formatKeyCode(kb.selectStronghold)}]</span>
              </button>
              <button
                type="button"
                data-testid="hud-builder-btn"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  audioEngine.playMechClick();
                  onSelectWorker();
                }}
                className="slavic-seal px-2 py-1 text-[11px] font-semibold text-[#96d19a] cursor-pointer whitespace-nowrap inline-flex items-center gap-1"
              >
                <span>{t.builderBtn}</span>
                {hud.idleWorkers > 0 && (
                  <span
                    data-testid="hud-idle-workers"
                    className="px-1 py-0.5 text-[10px] font-mono-num font-bold bg-[#b57e32] text-[#140d07] leading-none"
                    title={`${t.idleWorkersLabel}: ${hud.idleWorkers}`}
                  >
                    {hud.idleWorkers}
                  </span>
                )}
              </button>
            </div>
          )}

          {/* In-Game Music Mini-Player (Compact strip on Desktop, single brass ♪ popover on Mobile) */}
          <MusicCarousel
            language={settings.language}
            variant="hud"
            isMobile={isMobile}
            isShortLandscape={isShortLandscape}
          />

          {/* Bestiary / Chronicles of Nav Codex Button */}
          <div className="relative group/codex">
            <button
              type="button"
              data-testid="hud-bestiary-btn"
              aria-label={t.bestiaryTitle}
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                audioEngine.playParchmentRustle();
                setBestiaryOpen(true);
              }}
              className={`${
                isMobile ? 'slavic-seal min-w-[30px] min-h-[30px]' : 'slavic-oak min-w-[40px] min-h-[40px] px-2'
              } flex items-center justify-center gap-1 text-[#e8cf9e] hover:text-[#f5d57a] hover:scale-105 active:scale-95 transition-transform cursor-pointer`}
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                <path d="M4 5.5A2.5 2.5 0 016.5 3H20v16H6.5A2.5 2.5 0 004 21.5v-16z" />
                <path d="M8 7h8M8 11h6" strokeLinecap="round" />
              </svg>
              {!isMobile && <span className="text-[11px] font-semibold hidden lg:inline">{t.bestiaryBtn}</span>}
            </button>
            <div
              role="tooltip"
              className="slavic-tooltip pointer-events-none opacity-0 group-hover/codex:opacity-100 transition-opacity duration-150 absolute right-0 top-full mt-1.5 whitespace-nowrap px-2 py-1 text-[10px] font-bold z-40"
            >
              {t.bestiaryTitle}
            </div>
          </div>

          {/* Mobile (Portrait & Landscape): Compact Quests Scroll Toggle with Tooltip */}
          {hud.phase === 'playing' && hud.quests && hud.quests.length > 0 && isMobile && (
            <div className="relative group/quest">
              <button
                type="button"
                data-testid="hud-quests-mobile-toggle"
                aria-expanded={mobileQuestsOpen}
                aria-label={t.questsLabel}
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  audioEngine.playParchmentRustle();
                  setMobileQuestsOpen((prev) => !prev);
                }}
                className={`slavic-seal min-w-[30px] min-h-[30px] px-1 flex items-center justify-center gap-0.5 text-[9.5px] font-mono-num font-semibold cursor-pointer hover:scale-110 active:scale-95 transition-transform ${
                  mobileQuestsOpen ? 'slavic-seal-active' : 'text-[#dcc69c]'
                }`}
              >
                <svg viewBox="0 0 20 20" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                  <rect x="4" y="3" width="12" height="14" rx="1.5" />
                  <line x1="7" y1="7" x2="13" y2="7" />
                  <line x1="7" y1="10.5" x2="13" y2="10.5" />
                </svg>
                <span>
                  {completedQuestsCount}/{hud.quests.length}
                </span>
              </button>
              <div
                role="tooltip"
                className="slavic-tooltip pointer-events-none opacity-0 group-hover/quest:opacity-100 transition-opacity duration-150 absolute right-0 top-full mt-1.5 w-48 px-2 py-1.5 z-40"
              >
                <div className="font-display text-[10px] font-bold text-[#3b1c12]">{t.questsLabel}</div>
                <div className="text-[9.5px] leading-snug text-[#3a2414] mt-0.5">{t.questTooltip}</div>
              </div>
            </div>
          )}

          {!isMobile && (
            <div className="relative group/fs">
              <button
                type="button"
                data-testid="hud-fullscreen-btn"
                aria-label={isFullscreen ? t.fullscreenExit : t.fullscreenEnter}
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  audioEngine.playMechClick();
                  onToggleFullscreen();
                }}
                className="flex slavic-oak min-w-[40px] min-h-[40px] px-2 items-center justify-center text-[#d6c5a7] hover:text-[#f2d085] hover:scale-110 active:scale-95 transition-transform cursor-pointer"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2">
                  {isFullscreen ? (
                    <path d="M9 3v4a2 2 0 01-2 2H3m18 0h-4a2 2 0 01-2-2V3m0 18v-4a2 2 0 012-2h4M3 15h4a2 2 0 012 2v4" />
                  ) : (
                    <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
                  )}
                </svg>
              </button>
              <div
                role="tooltip"
                className="slavic-tooltip pointer-events-none opacity-0 group-hover/fs:opacity-100 transition-opacity duration-150 absolute right-0 top-full mt-1.5 whitespace-nowrap px-2 py-1 text-[10px] font-bold z-40"
              >
                {isFullscreen ? t.fullscreenExit : t.fullscreenEnter}
              </div>
            </div>
          )}

          {/* Sound Toggle + [M] Hint */}
          <div className="relative group/mute">
            <button
              type="button"
              data-testid="hud-mute-btn"
              aria-label={`${t.muteToggle} ${t.muteKeyHint}`}
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className={`${
                isMobile ? 'slavic-seal min-w-[30px] min-h-[30px]' : 'slavic-oak min-w-[40px] min-h-[40px] px-1.5 py-0.5'
              } flex flex-col items-center justify-center text-[#d6c5a7] hover:text-[#f2d085] hover:scale-110 active:scale-95 transition-transform cursor-pointer`}
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                {settings.muted ? (
                  <path d="M22 9l-6 6M16 9l6 6" />
                ) : (
                  <path d="M15.5 8.5a5 5 0 010 7M19 5a9 9 0 010 14" />
                )}
              </svg>
              {!isMobile && (
                <span className="font-mono-num text-[8.5px] leading-none text-[#bba888] mt-0.5">
                  {t.muteKeyHint}
                </span>
              )}
            </button>
            <div
              role="tooltip"
              className="slavic-tooltip pointer-events-none opacity-0 group-hover/mute:opacity-100 transition-opacity duration-150 absolute right-0 top-full mt-1.5 whitespace-nowrap px-2 py-1 text-[10px] font-bold z-40"
            >
              {t.muteToggle} {t.muteKeyHint}
            </div>
          </div>

          {/* Menu / Pause Toggle + [Esc] Hint */}
          <div className="relative group/menu">
            <button
              type="button"
              data-testid="hud-menu-btn"
              aria-label={`${t.menu} ${t.escKeyHint}`}
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                audioEngine.playMechClick();
                onPause();
              }}
              className={`${
                isMobile ? 'slavic-seal min-w-[30px] min-h-[30px] px-1' : 'slavic-oak min-w-[44px] min-h-[40px] px-2 py-0.5'
              } flex flex-col items-center justify-center text-xs font-semibold text-[#f0cf88] hover:border-[#cfa050] hover:scale-110 active:scale-95 transition-transform cursor-pointer`}
            >
              <span className="flex items-center gap-1 leading-none">
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="currentColor">
                  <rect x="6" y="5" width="4" height="14" />
                  <rect x="14" y="5" width="4" height="14" />
                </svg>
                {!isMobile && <span className="text-[11px]">{t.menu}</span>}
              </span>
              {!isMobile && (
                <span className="font-mono-num text-[8.5px] leading-none text-[#bba888] mt-0.5">
                  {t.escKeyHint}
                </span>
              )}
            </button>
            <div
              role="tooltip"
              className="slavic-tooltip pointer-events-none opacity-0 group-hover/menu:opacity-100 transition-opacity duration-150 absolute right-0 top-full mt-1.5 whitespace-nowrap px-2 py-1 text-[10px] font-bold z-40"
            >
              {t.pause} / {t.menu} {t.escKeyHint}
            </div>
          </div>
        </div>
      </header>

      {/* Compact Chapter Mechanics & Special Actions Bar */}
      {hud.phase === 'playing' &&
        (hud.isNight ||
          hud.blizzardActive ||
          hud.cavernDarkness ||
          hud.campaignTrack === 'mirror' ||
          Boolean(hud.epicStage) ||
          (hud.oaths?.length ?? 0) > 0 ||
          hud.ch8MoonTimer !== undefined ||
          hud.ritualActive ||
          hud.stoneUncrackedTimer !== undefined ||
          hud.bridgesLostTimer !== undefined ||
          hud.bothStonesTimer !== undefined ||
          Boolean(hud.endlessModifierId) ||
          (hud.chapter === 2 && !hud.hiddenFordRevealed) ||
          hud.chapter === 10 ||
          hud.chapter === 11) && (
          <div
            data-testid="hud-mechanics-bar"
            className="mx-auto mt-0.5 flex flex-wrap items-center justify-center gap-1.5 px-2 pointer-events-none max-w-[95vw]"
          >
            {hud.cavernDarkness && (
              <span className="slavic-oak px-2 py-0.5 text-[10.5px] font-semibold text-[#b9a8f5]">
                ◈ Подземный мрак
              </span>
            )}
            {hud.campaignTrack === 'mirror' && (
              <span className="slavic-oak px-2 py-0.5 text-[10.5px] font-semibold text-[#7df2a4]">
                Обратная Летопись
              </span>
            )}
            {hud.epicStage && (
              <span className="slavic-oak px-2 py-0.5 text-[10.5px] font-semibold text-[#f5d07a]">
                Эпос · Этап {hud.epicStage}/3
              </span>
            )}
            {(hud.oaths?.length ?? 0) > 0 && (
              <span className="slavic-oak px-2 py-0.5 text-[10.5px] font-semibold text-[#f3a688]">
                Клятв: {hud.oaths?.length}
              </span>
            )}
            {hud.isNight && (
              <span className="slavic-oak px-2 py-0.5 text-[10.5px] font-semibold text-[#9fc7f5]">
                ☽ {t.nightLabel}
              </span>
            )}
            {hud.blizzardActive && (
              <span className="slavic-oak px-2 py-0.5 text-[10.5px] font-semibold text-[#bce6ff]">
                ❄ {t.blizzardLabel}
              </span>
            )}
            {hud.ch8MoonTimer !== undefined && (
              <span className="slavic-oak px-2 py-0.5 text-[10.5px] font-mono-num font-semibold text-[#f3cc7a]">
                Полнолуние: {Math.max(0, Math.ceil(hud.ch8MoonTimer))}с
              </span>
            )}
            {hud.ritualActive && (
              <span className="slavic-oak px-2 py-0.5 text-[10.5px] font-mono-num font-semibold text-[#90f0b4]">
                Ритуал Веры: {Math.max(0, Math.ceil(hud.ritualTimer ?? 0))}с
              </span>
            )}
            {hud.stoneUncrackedTimer !== undefined && hud.stoneUncrackedTimer > 0 && (
              <span className="slavic-oak border-[#d44a38] px-2 py-0.5 text-[10.5px] font-mono-num font-semibold text-[#ff9a8a]">
                Камень Нави: {Math.ceil(hud.stoneUncrackedTimer)}с
              </span>
            )}
            {hud.bridgesLostTimer !== undefined && hud.bridgesLostTimer > 0 && (
              <span className="slavic-oak border-[#d44a38] px-2 py-0.5 text-[10.5px] font-mono-num font-semibold text-[#ff9a8a]">
                Мосты потеряны: {Math.ceil(hud.bridgesLostTimer)}с
              </span>
            )}
            {hud.bothStonesTimer !== undefined && hud.bothStonesTimer > 0 && (
              <span className="slavic-oak border-[#d44a38] px-2 py-0.5 text-[10.5px] font-mono-num font-semibold text-[#ff9a8a]">
                Разбив камней: {Math.ceil(hud.bothStonesTimer)}с
              </span>
            )}
            {hud.endlessModifierId && (
              <span className="slavic-oak px-2 py-0.5 text-[10.5px] font-semibold text-[#e6c47e]">
                Порубежье: {hud.endlessModifierId}
              </span>
            )}
            {hud.chapter === 2 && !hud.hiddenFordRevealed && (
              <button
                type="button"
                data-testid="hud-reveal-ford-btn"
                disabled={hud.faith < 20}
                onClick={() => {
                  audioEngine.playMechClick();
                  onRevealHiddenFord();
                }}
                className={`pointer-events-auto slavic-seal px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap ${
                  hud.faith >= 20
                    ? 'text-[#9ee0f7] hover:border-[#7acaf0] cursor-pointer'
                    : 'text-[#847763] opacity-55 cursor-not-allowed'
                }`}
              >
                {t.fordBtn}
              </button>
            )}
            {hud.chapter === 11 && (
              <button
                type="button"
                data-testid="hud-ring-bell-btn"
                onClick={() => {
                  audioEngine.playWarHorn();
                  onRingVecheBell();
                }}
                className="pointer-events-auto slavic-seal px-2.5 py-0.5 text-[11px] font-bold text-[#f3cc7a] hover:border-[#f2c86b] cursor-pointer whitespace-nowrap"
              >
                {t.bellBtn}
              </button>
            )}
            {hud.chapter === 10 && onOpenCh10Choice && (
              <button
                type="button"
                data-testid="hud-ch10-choice-btn"
                onClick={() => {
                  audioEngine.playWoodLatch();
                  onOpenCh10Choice();
                }}
                className="pointer-events-auto slavic-seal px-2.5 py-0.5 text-[11px] font-bold text-[#f5d57a] hover:border-[#f2c86b] cursor-pointer whitespace-nowrap"
              >
                Выбрать Три Пути
              </button>
            )}
          </div>
        )}

      {/* Center Top Boss Health & Phase Bar */}
      {hud.bossInfo && hud.phase === 'playing' && (
        <div
          data-testid="hud-boss-bar"
          className="mx-auto mt-1 slavic-frame px-3.5 py-2 pointer-events-none w-[min(420px,90vw)] space-y-1"
        >
          <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs">
            <span className="font-display font-bold text-[#f2d085] truncate">{hud.bossInfo.name ?? t.bossTitle}</span>
            <span
              className={`font-semibold shrink-0 px-1.5 py-0.5 text-[10px] border ${
                hud.bossInfo.phase >= 3
                  ? 'bg-[#3b1212] text-[#ff8b80] border-[#ef4444]'
                  : hud.bossInfo.phase === 2
                    ? 'bg-[#362210] text-[#ffd075] border-[#f59e0b]'
                    : 'bg-[#10291c] text-[#7be8a2] border-[#45e68b]'
              }`}
            >
              {t.bossPhaseLabels[hud.bossInfo.phase as 1 | 2 | 3] ?? 'Фаза IV'}
            </span>
          </div>
          <div className="h-2.5 sm:h-3 slavic-inset relative overflow-hidden">
            <div
              className={`h-full transition-all duration-150 ${
                hud.bossInfo.phase >= 3
                  ? 'bg-[#d94436]'
                  : hud.bossInfo.phase === 2
                    ? 'bg-[#d98826]'
                    : 'bg-[#3cc474]'
              }`}
              style={{
                width: `${Math.max(0, (hud.bossInfo.hp / Math.max(1, hud.bossInfo.maxHp)) * 100)}%`,
              }}
            />
            <span className="absolute inset-0 flex items-center justify-center font-mono-num text-[9px] sm:text-[10px] text-white hud-text-shadow">
              {hud.bossInfo.hp} / {hud.bossInfo.maxHp}
            </span>
          </div>
        </div>
      )}

      {/* Center Top Wave or Boss Phase Alert Banner */}
      {hud.bossPhaseBanner ? (
        <div
          data-testid="hud-boss-phase-banner"
          className="mx-auto mt-1 slavic-frame border-[#ef4444] px-5 py-2 text-center pointer-events-none max-w-[92vw]"
        >
          <p className="font-display text-xs sm:text-base tracking-wider text-[#ff9385] hud-text-shadow">
            {t.bossPhaseAlerts[hud.bossPhaseBanner as 2 | 3] ?? 'ФИНАЛЬНАЯ ФАЗА БОССА!'}
          </p>
        </div>
      ) : (
        hud.announcementWave !== null && (
          <div className="mx-auto mt-1 slavic-frame px-5 py-2 text-center pointer-events-none max-w-[92vw]">
            <p className="font-display text-xs sm:text-base tracking-wider text-[#f2d085] hud-text-shadow">
              {t.waves[hud.announcementWave] ?? ''}
            </p>
          </div>
        )
      )}

      {/* Responsive Chronicle / Dialogue Toast Banner */}
      {hud.phase === 'playing' && hud.chronicleToast && (
        <div
          key={hud.chronicleToast.id}
          data-testid="hud-chronicle-toast"
          className={
            isMobile
              ? 'mx-auto mt-1 slavic-frame border-[#d8a146] px-3 py-1 pointer-events-none max-w-[90vw] text-center'
              : 'fixed z-20 slavic-frame border-[#d8a146] px-3.5 py-1.5 pointer-events-none bottom-48 left-4 max-w-[min(280px,24vw)] text-left'
          }
        >
          <p className="font-display text-xs sm:text-sm tracking-wide text-[#f5d57a] drop-shadow-md hud-text-shadow">
            {hud.chronicleToast.type === 'scenario'
              ? (() => {
                  const sKey = hud.chronicleToast.scenarioKey;
                  if (!sKey) return '';
                  if (t.chronicleToasts.scenarioBeats[sKey]) {
                    return t.chronicleToasts.scenarioBeats[sKey];
                  }
                  const egg = EASTER_EGG_BY_ID.get(sKey);
                  if (egg) {
                    return `${settings.language === 'en' ? 'Secret' : 'Тайна'}: ${egg.title}`;
                  }
                  return sKey;
                })()
              : hud.chronicleToast.type === 'beacon'
                ? t.chronicleToasts.beacon
                : hud.chronicleToast.type === 'egg'
                  ? `Пасхалка: ${hud.chronicleToast.label ?? ''}`
                  : hud.chronicleToast.type === 'quest'
                    ? `${t.chronicleToasts.quest}: ${
                        hud.chronicleToast.questId
                          ? (t.quests[hud.chronicleToast.questId]?.title ?? hud.chronicleToast.questId)
                          : ''
                      }`
                    : hud.chronicleToast.type === 'veteran'
                      ? `${t.chronicleToasts.veteran}${
                          hud.chronicleToast.unitKind && t.units[hud.chronicleToast.unitKind]
                            ? ` (${t.units[hud.chronicleToast.unitKind].name})`
                            : ''
                        }`
                      : `${t.chronicleToasts.level}${hud.chronicleToast.level ? ` (${t.lvlShort} ${hud.chronicleToast.level})` : ''}`}
          </p>
        </div>
      )}

      {/* Non-Blocking Scenario Dialogue Subtitle Strip */}
      {hud.phase === 'playing' &&
        settings.subtitles !== false &&
        hud.activeDialogues &&
        hud.activeDialogues.length > 0 && (
          <div
            data-testid="hud-dialogue-subtitles"
            aria-live="polite"
            className={`fixed left-1/2 -translate-x-1/2 z-20 pointer-events-none w-[min(560px,92vw)] flex flex-col gap-1.5 ${
              isMobile ? 'bottom-28' : 'bottom-40'
            }`}
          >
            {hud.activeDialogues.slice(-2).map((line) => (
              <div
                key={line.id}
                className="slavic-oak border-[#9e743c] bg-[#120d09]/92 px-3.5 py-1.5 text-center shadow-[0_6px_18px_rgba(0,0,0,0.88)]"
              >
                <span className="font-display text-xs font-bold text-[#f4cc6c] mr-1.5">
                  <span className="text-[#c99642] mr-1" aria-hidden="true">✦</span>
                  {line.speaker}:
                </span>
                <span className="font-body text-xs leading-relaxed text-[#f3ead6] hud-text-shadow">{line.text}</span>
              </div>
            ))}
          </div>
        )}

      {/* World-Space 3D-to-2D Interactive Landmark Prompt */}
      {hud.phase === 'playing' && (
        <WorldPrompt
          prompt={worldPrompt}
          language={settings.language}
          onInteract={(targetId) => onWorldInteract?.(targetId)}
        />
      )}

      {/* Ephemeral Tactical Pattern Strip (auto-hides after 1500ms) & PC Radial Menu (Tab) */}
      {!isMobile && hud.phase === 'playing' && (
        <>
          <PatternAutoHideBar
            language={settings.language}
            isVisible={patternBarVisible}
            selectedPattern={selectedPattern}
            onSelectAndTrigger={(pattern) => {
              setSelectedPattern(pattern);
              onTriggerPattern?.(pattern);
              triggerPatternBar();
            }}
          />
          <RadialMenu
            language={settings.language}
            activePattern={selectedPattern}
            enabled={hud.phase === 'playing'}
            onSelectPattern={(pattern) => {
              setSelectedPattern(pattern);
              onSelectPattern?.(pattern);
            }}
            onTriggerPattern={(pattern) => {
              setSelectedPattern(pattern);
              onTriggerPattern?.(pattern);
            }}
          />
        </>
      )}

      {isMobile && hud.phase === 'playing' && (
        <MobilePatternSheet
          language={settings.language}
          open={mobilePatternOpen}
          selectedPattern={selectedPattern}
          onSelectPattern={(pattern) => {
            setSelectedPattern(pattern);
            onTriggerPattern?.(pattern);
          }}
          onClose={() => setMobilePatternOpen(false)}
        />
      )}

      <div className="flex-1 relative min-h-0">
        {/* Top-Left Hero Silk/Vitality Bar + Typewriter Quest Tracker & Aged Parchment Scroll */}
        {hud.phase === 'playing' && hud.quests && hud.quests.length > 0 && (
          <aside
            data-testid="hud-quests"
            className={`${
              isMobile ? (mobileQuestsOpen ? 'block' : 'hidden') : 'block'
            } absolute top-2 left-2 sm:left-3 pointer-events-auto w-[min(264px,84vw)] slavic-parchment overflow-hidden z-20 hud-scale-top-left`}
          >
            {/* Top carved wooden scroll dowel */}
            <div className="h-1.5 bg-gradient-to-b from-[#6e4a27] to-[#3a2310] border-b border-[#251609]" />

            {/* Hero SilkBar & Active Quest Typewriter Strip in Dark Bog-Oak Header */}
            <div className="bg-[#1b130d] px-2.5 py-2 border-b border-[#7d5d36] space-y-1.5">
              <SilkBar
                silk={activeHeroHp}
                maxSilk={activeHeroMaxHp}
                composure={readyAbilitiesCount}
                label={activeHeroLabel}
                composureLabel={t.composureLabel}
              />
              {hud.currentObjective ? (
                <button
                  type="button"
                  data-testid="hud-current-objective"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    audioEngine.playMechClick();
                    onFocusObjective?.();
                  }}
                  className={`w-full text-left px-2 py-1 rounded border text-[11px] leading-snug cursor-pointer transition-colors ${
                    hud.currentObjective.critical
                      ? 'bg-[#3c1411] border-[#b44b3c] text-[#f9c7be]'
                      : hud.playerIdlePulse
                        ? 'bg-[#2b2010] border-[#d8a146] text-[#fae09e]'
                        : 'bg-[#140e09] border-[#5f4727] text-[#e8d5b3] hover:border-[#b58946]'
                  }`}
                >
                  <span className="font-semibold">{hud.currentObjective.title}</span>
                </button>
              ) : activeQuest ? (
                <QuestTracker
                  text={activeQuestTitle}
                  progressText={`${activeQuest.progress}/${activeQuest.target}`}
                />
              ) : null}
            </div>

            <div className="relative group/qhead">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  audioEngine.playParchmentRustle();
                  if (isMobile) {
                    setMobileQuestsOpen(false);
                  } else {
                    setQuestsOpen((prev) => !prev);
                  }
                }}
                className="w-full px-3 py-1.5 flex items-center justify-between gap-2 text-left border-b border-[#8e6d40]/45 cursor-pointer hover:bg-[rgba(92,62,28,0.1)]"
              >
                <span className="font-display text-xs uppercase tracking-wider text-[#3b1c12] slavic-ink-shadow">
                  {t.questsLabel}
                </span>
                <span className="font-mono-num text-[11px] font-bold text-[#5a3b1e]">
                  {completedQuestsCount}/{hud.quests.length} {questsOpen ? '▾' : '▸'}
                </span>
              </button>
              <div
                role="tooltip"
                className="slavic-tooltip pointer-events-none opacity-0 group-hover/qhead:opacity-100 transition-opacity duration-150 absolute left-2 top-full mt-1 w-56 px-2.5 py-1.5 z-40"
              >
                <div className="text-[10px] leading-snug font-semibold text-[#2f1c0e]">{t.questTooltip}</div>
              </div>
            </div>

            {questsOpen && (
              <div className="p-2.5 space-y-2">
                {hud.quests.map((q) => {
                  const qLoc = t.quests[q.id];
                  const pct = Math.min(100, Math.round((q.progress / Math.max(1, q.target)) * 100));
                  const isActiveTop = activeQuest?.id === q.id && !q.completed;
                  return (
                    <div key={q.id} className="space-y-0.5">
                      <div className="flex items-center justify-between gap-1.5 text-xs">
                        <span
                          className={`font-bold truncate flex items-center gap-1 ${
                            q.completed
                              ? 'text-[#28542a]'
                              : isActiveTop
                                ? 'text-[#3b1c0c]'
                                : 'text-[#28160c]'
                          }`}
                        >
                          {q.completed ? (
                            <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 shrink-0 text-[#28542a]" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                              <path d="M2.5 8.5L6.2 12L13.5 4" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          ) : isActiveTop ? (
                            <span className="text-[10px] leading-none text-[#8c4316] shrink-0" aria-hidden="true">▸</span>
                          ) : null}
                          <span className="truncate">{qLoc?.title ?? q.id}</span>
                        </span>
                        <span className="font-mono-num text-[10px] font-bold text-[#563317] shrink-0">
                          {q.progress}/{q.target}
                        </span>
                      </div>
                      <div
                        role="progressbar"
                        aria-label={qLoc?.title ?? q.id}
                        aria-valuenow={pct}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        className="h-1.5 bg-[#b89d6f] border border-[#73532d] overflow-hidden rounded-[1px]"
                      >
                        <div
                          className={`h-full transition-all duration-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] ${
                            q.completed ? 'bg-[#2f6333]' : isActiveTop ? 'bg-[#864419]' : 'bg-[#6e3a1c]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            {/* Bottom carved wooden scroll dowel */}
            <div className="h-1.5 bg-gradient-to-b from-[#6e4a27] to-[#3a2310] border-t border-[#251609]" />
          </aside>
        )}
      </div>

      {/* Adaptive Tactical Console: Mobile thumb cluster vs Desktop Warcraft-3 bar */}
      <HUD
        isMobile={isMobile}
        hud={hud}
        settings={settings}
        touchMode={touchMode}
        isShortLandscape={isShortLandscape}
        onSetTouchMode={onSetTouchMode}
        onCastAbility={onCastAbility}
        onToggleAutocast={onToggleAutocast}
        onSetFormation={onSetFormation}
        onSelectGroup={onSelectGroup}
        onTrainUnit={onTrainUnit}
        onResearchUpgrade={onResearchUpgrade}
        onBuyRelic={onBuyRelic}
        onUseRelicSlot={onUseRelicSlot}
        onSetCommandMode={onSetCommandMode}
        onStartBuildMode={onStartBuildMode}
        onStopSelected={onStopSelected}
        onSelectHero={onSelectHero}
        onSelectHero2={onSelectHero2}
        onSelectArmy={onSelectArmy}
        onSelectBarracks={onSelectBarracks}
        onSelectStronghold={onSelectStronghold}
        onSelectWorker={onSelectWorker}
        onCycleRallyRole={onCycleRallyRole}
        onSetWorkerRole={onSetWorkerRole}
        onToggleAutoBuild={onToggleAutoBuild}
        onAutoDistributeWorkers={onAutoDistributeWorkers}
        onMinimapClick={onMinimapClick}
        onVirtualStick={onVirtualStick}
        onOpenPatternSheet={handleOpenPatternSheet}
      />

      {/* Pause / Field Command Board Modal */}
      {hud.phase === 'paused' && (
        <div
          className="fixed inset-0 bg-black/55 z-50 flex items-center justify-center p-2.5 pointer-events-none"
          role="dialog"
          aria-modal="true"
          aria-label={t.pausedTitle}
        >
          <div
            data-testid="pause-command-board"
            className="pointer-events-auto slavic-wooden-board relative w-full max-w-[320px] max-h-[92vh] rounded border border-[#5c3d22] shadow-[0_14px_36px_rgba(0,0,0,0.92)] px-4 py-2.5 text-center flex flex-col gap-2 overflow-hidden"
          >
            {/* Header Row: Title + Compact Utility Icons */}
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[rgba(148,112,62,0.3)] shrink-0">
              <h2 className="font-body font-bold text-base sm:text-lg text-[#efe3c8] tracking-[0.14em] uppercase slavic-embossed truncate">
                {t.pausedTitle}
              </h2>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  data-testid="pause-settings-btn"
                  aria-label={t.settings}
                  title={t.settings}
                  onClick={() => {
                    audioEngine.playMechClick();
                    onOpenSettings();
                  }}
                  className="slavic-iron-rivet w-7 h-7 rounded-full flex items-center justify-center text-[#d6be92] hover:text-[#f2d085] cursor-pointer"
                >
                  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                    <circle cx="12" cy="12" r="3.2" />
                    <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09a1.65 1.65 0 00-1-1.51 1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09a1.65 1.65 0 001.51-1 1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33h.08a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82v.08a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z" />
                  </svg>
                </button>
                <button
                  type="button"
                  data-testid="pause-fullscreen-btn"
                  aria-label={isFullscreen ? t.fullscreenExit : t.fullscreenEnter}
                  title={isFullscreen ? t.fullscreenExit : t.fullscreenEnter}
                  onClick={() => {
                    audioEngine.playMechClick();
                    onToggleFullscreen();
                  }}
                  className="slavic-iron-rivet w-7 h-7 rounded-full flex items-center justify-center text-[#d6be92] hover:text-[#f2d085] cursor-pointer"
                >
                  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                    {isFullscreen ? (
                      <path d="M9 3v4a2 2 0 01-2 2H3m18 0h-4a2 2 0 01-2-2V3m0 18v-4a2 2 0 012-2h4M3 15h4a2 2 0 012 2v4" />
                    ) : (
                      <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
                    )}
                  </svg>
                </button>
              </div>
            </div>

            {/* Primary Metallic / Leather Oxblood-Bronze Action: RESUME */}
            <button
              type="button"
              onClick={() => {
                audioEngine.playWoodLatch();
                onResume();
              }}
              className="w-full h-9 px-4 rounded border border-[#8b5a2b] bg-gradient-to-b from-[#6b2a20] via-[#4a1c15] to-[#2c100c] shadow-inner text-[#f4e5c7] font-body font-bold text-sm tracking-[0.18em] uppercase hover:brightness-110 hover:border-[#b88644] cursor-pointer"
            >
              {t.resume}
            </button>

            {/* Dense Action Rows */}
            <div className="flex flex-col divide-y divide-[#5e4424]/40">
              <button
                type="button"
                data-testid="pause-save-btn"
                onClick={() => {
                  audioEngine.playWoodLatch();
                  onSaveBattle();
                }}
                className={`w-full py-1.5 font-body font-semibold text-xs sm:text-sm tracking-wider cursor-pointer ${
                  saveFeedback ? 'text-[#a8bc8e]' : 'text-[#dfd0b2] hover:text-[#f2d085]'
                }`}
              >
                {saveFeedback ? t.savedLabel : t.saveBattle}
              </button>

              <button
                type="button"
                data-testid="pause-load-btn"
                disabled={!savedSummary}
                onClick={() => {
                  audioEngine.playWoodLatch();
                  onLoadBattle();
                }}
                className={`w-full py-1.5 font-body font-semibold text-xs sm:text-sm tracking-wider ${
                  savedSummary
                    ? 'text-[#dfd0b2] hover:text-[#f2d085] cursor-pointer'
                    : 'text-[#736755] opacity-55 cursor-not-allowed'
                }`}
              >
                {savedSummary ? t.loadBattle : t.noSaveLabel}
              </button>

              <button
                type="button"
                data-testid="pause-bestiary-btn"
                onClick={() => {
                  audioEngine.playParchmentRustle();
                  setBestiaryOpen(true);
                }}
                className="w-full py-1.5 font-body font-semibold text-xs sm:text-sm tracking-wider text-[#e8cf9e] hover:text-[#f2d085] cursor-pointer"
              >
                {t.bestiaryTitle}
              </button>

              <button
                type="button"
                onClick={() => {
                  audioEngine.playMechClick();
                  onRestart();
                }}
                className="w-full py-1.5 font-body font-semibold text-xs sm:text-sm tracking-wider text-[#cbb694] hover:text-[#f2d085] cursor-pointer"
              >
                {t.restart}
              </button>

              <button
                type="button"
                data-testid="pause-exit-menu-btn"
                onClick={() => {
                  audioEngine.playMechClick();
                  onReturnTitle();
                }}
                className="w-full py-1.5 font-body text-xs sm:text-sm tracking-wider text-[#a59279] hover:text-[#e6d5b8] cursor-pointer"
              >
                {t.exitToMenu}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Victory / Defeat Modal */}
      {hud.phase === 'gameover' && (
        <div
          className="fixed inset-0 bg-black/55 z-50 flex items-center justify-center p-2.5 pointer-events-none"
          role="dialog"
          aria-modal="true"
          aria-label={hud.outcome === 'victory' ? t.victoryTitle : t.defeatTitle}
        >
          <div className="pointer-events-auto slavic-wooden-board w-full max-w-[356px] max-h-[92vh] rounded border border-[#5c3d22] shadow-[0_14px_36px_rgba(0,0,0,0.92)] p-3.5 text-center flex flex-col gap-2.5 overflow-hidden">
            <div className="space-y-0.5">
              <h2
                className={`font-body font-bold text-xl sm:text-2xl tracking-[0.12em] uppercase slavic-embossed ${
                  hud.outcome === 'victory' ? 'text-[#efe3c8]' : 'text-[#c97262]'
                }`}
              >
                {hud.outcome === 'victory' ? t.victoryTitle : t.defeatTitle}
              </h2>
              <p className="font-body text-xs sm:text-sm text-[#c7b79c] leading-snug">
                {hud.outcome === 'victory' ? t.victoryDesc : (hud.defeatReason || t.defeatDesc)}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <div className="slavic-inset p-2">
                <div className="font-body text-[10px] uppercase tracking-wider text-[#9c8c75]">{t.killsLabel}</div>
                <div className="font-mono-num text-base font-semibold text-[#e6c47e] mt-0.5">{hud.kills}</div>
              </div>
              <div className="slavic-inset p-2">
                <div className="font-body text-[10px] uppercase tracking-wider text-[#9c8c75]">{t.wavesLabel}</div>
                <div className="font-mono-num text-base font-semibold text-[#e2d2b5] mt-0.5">
                  {hud.wave}/{hud.maxWaves}
                </div>
              </div>
              <div className="slavic-inset p-2">
                <div className="font-body text-[10px] uppercase tracking-wider text-[#9c8c75]">{t.timeLabel}</div>
                <div className="font-mono-num text-base font-semibold text-[#e2d2b5] mt-0.5">
                  {formatTime(hud.elapsed)}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              {hud.outcome === 'victory' &&
                hud.chapter < 16 &&
                (hud.mode === undefined || hud.mode === 'campaign') &&
                hud.campaignTrack !== 'mirror' &&
                hud.campaignTrack !== 'epic' && (
                <button
                  type="button"
                  data-testid="victory-next-chapter-btn"
                  onClick={onNextChapter}
                  className="h-9 w-full rounded border border-[#8b5a2b] bg-gradient-to-b from-[#5d421e] via-[#412d13] to-[#291b0b] shadow-inner text-[#f3e1bc] font-body font-bold text-xs sm:text-sm uppercase tracking-[0.14em] hover:brightness-110 cursor-pointer"
                >
                  {t.nextChapter}
                </button>
              )}
              <button
                type="button"
                data-start="true"
                onClick={onRestart}
                className="h-9 w-full rounded border border-[#8b5a2b] bg-gradient-to-b from-[#6b2a20] via-[#4a1c15] to-[#2c100c] shadow-inner text-[#f3e1bc] font-body font-bold text-xs sm:text-sm uppercase tracking-[0.14em] hover:brightness-110 cursor-pointer"
              >
                {t.playAgain}
              </button>
              <button
                type="button"
                onClick={onReturnTitle}
                className="w-full py-1 font-body text-xs tracking-wider text-[#a59279] hover:text-[#e6d5b8] cursor-pointer"
              >
                {t.mainMenu}
              </button>
            </div>
          </div>
        </div>
      )}
      {bestiaryOpen && (
        <BestiaryModal
          hud={hud}
          meta={meta}
          language={settings.language}
          onClose={handleCloseBestiary}
        />
      )}
    </div>
  );
});
