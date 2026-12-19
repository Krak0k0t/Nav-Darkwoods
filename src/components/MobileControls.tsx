import React, { useEffect, useRef, useState } from 'react';
import { audioEngine } from '../game/audio';
import { BUILDING_STATS, RELIC_DEFS, UNIT_STATS, UPGRADE_DEFS } from '../game/constants';
import { TouchMode } from '../game/engine';
import { getT } from '../game/i18n';
import { getBuildingUpgrades, getUnitDisplayCosts, getUpgradeCost } from '../game/rules';
import { BuildingKind, FormationKind, RelicId, WorkerRole } from '../game/types';
import { TacticalControlsProps } from './DesktopControls';
import { RadialCommandWheel } from './RadialCommandWheel';
import { MinimapCanvas, PortraitGlyph, RelicGlyph } from './SlavicGlyphs';
import { VirtualThumbStick } from './VirtualThumbStick';

const BASE_BUILD_OPTIONS: BuildingKind[] = ['trapeznaya', 'ambar', 'vezha', 'kapishche', 'kazarma'];
const FORTIFIED_BUILD_OPTIONS: BuildingKind[] = ['trapeznaya', 'ambar', 'vezha', 'kapishche', 'kazarma', 'wall', 'strelnitsa'];
const TOUCH_MODES: readonly TouchMode[] = ['pc', 'select', 'order', 'jump'];
const CONTROL_SLOTS = [1, 2, 3] as const;
const RELIC_IDS = Object.keys(RELIC_DEFS) as RelicId[];
const WORKER_ROLES: readonly WorkerRole[] = ['gold', 'wood', 'provisions', 'build'];
const FORMATIONS: readonly FormationKind[] = ['line', 'wedge', 'box', 'schiltrom', 'schip'];
const EMPTY_UPGRADES: ReturnType<typeof getBuildingUpgrades> = [];

export const MobileControls: React.FC<TacticalControlsProps> = React.memo(({
  hud,
  settings,
  touchMode,
  isShortLandscape = false,
  onSetTouchMode,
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
  onSelectArmy,
  onSelectBarracks,
  onSelectStronghold,
  onSelectWorker,
  onCycleRallyRole,
  onSetWorkerRole,
  onToggleAutoBuild,
  onAutoDistributeWorkers,
  onMinimapClick,
  onVirtualStick,
  onOpenPatternSheet,
}) => {
  const t = getT(settings.language);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerPage, setDrawerPage] = useState<0 | 1>(0);
  const [mapOpen, setMapOpen] = useState(false);
  const [mobileMoveMode, setMobileMoveMode] = useState<'stick' | 'wasd'>('stick');
  const [activeWasdDir, setActiveWasdDir] = useState<'W' | 'A' | 'S' | 'D' | null>(null);

  const primaryUnit = hud.selectedUnits[0] ?? null;
  const hasWorkerSelected = hud.selectedUnits.some((u) => u.kind === 'kholop');
  const showingVedunya = hud.activeHeroKind === 'vedunya' || primaryUnit?.kind === 'vedunya';
  const activeAbilities =
    hud.activeHeroAbilities && hud.activeHeroAbilities.length > 0
      ? hud.activeHeroAbilities
      : showingVedunya
        ? hud.hero2Abilities
        : hud.abilities;
  const activeHeroAlive =
    (hud.availableHeroes?.some((h) => h.kind === hud.activeHeroKind && h.hp > 0)) ??
    (showingVedunya ? hud.hero2Hp > 0 : hud.heroHp > 0);
  const BUILD_OPTIONS = hud.chapter >= 6 ? FORTIFIED_BUILD_OPTIONS : BASE_BUILD_OPTIONS;
  const buildingUpgrades =
    hud.selectedBuilding && !hud.selectedBuilding.underConstruction
      ? getBuildingUpgrades(hud.selectedBuilding.kind)
      : EMPTY_UPGRADES;

  // Auto-close map when drawer opens and vice versa so screen remains >=80% open
  const toggleDrawer = () => {
    audioEngine.playParchmentRustle();
    setDrawerPage(0);
    setDrawerOpen((prev) => {
      const next = !prev;
      if (next) setMapOpen(false);
      return next;
    });
  };

  const toggleMap = () => {
    audioEngine.playParchmentRustle();
    setMapOpen((prev) => {
      const next = !prev;
      if (next) setDrawerOpen(false);
      return next;
    });
  };

  // Damage shake tracker
  const prevHpRef = useRef<{ id: string | number; hp: number } | null>(null);
  const [hpShaking, setHpShaking] = useState(false);

  useEffect(() => {
    const curId: string | number | null = primaryUnit?.id ?? hud.selectedBuilding?.id ?? null;
    const curHp = primaryUnit?.hp ?? hud.selectedBuilding?.hp ?? null;
    if (curId === null || curHp === null) {
      prevHpRef.current = null;
      return;
    }
    const prev = prevHpRef.current;
    if (prev && prev.id === curId && curHp < prev.hp) {
      setHpShaking(true);
      const timer = window.setTimeout(() => setHpShaking(false), 280);
      prevHpRef.current = { id: curId, hp: curHp };
      return () => window.clearTimeout(timer);
    }
    prevHpRef.current = { id: curId, hp: curHp };
  }, [primaryUnit?.id, primaryUnit?.hp, hud.selectedBuilding?.id, hud.selectedBuilding?.hp]);

  // Consumable quick-use slot if hero carries living water or similar consumable
  const consumableSlotIdx =
    primaryUnit?.inventory?.findIndex((rId) => Boolean(rId && RELIC_DEFS[rId].consumable)) ?? -1;
  const consumableRelicId =
    consumableSlotIdx >= 0 && primaryUnit?.inventory ? primaryUnit.inventory[consumableSlotIdx] : null;

  // Determine contextual primary action for bottom-right large thumb button
  const primaryAbility = activeAbilities[0];
  const primaryAbilityReady = Boolean(primaryAbility && primaryAbility.remainingCooldown <= 0 && activeHeroAlive);
  const isPlacingBuildOrRally = hud.commandMode === 'build' || hud.commandMode === 'rally';
  const isBuildingSelectedOnly = !primaryUnit && Boolean(hud.selectedBuilding);

  const handlePrimaryAction = () => {
    audioEngine.playWoodLatch();
    if (isPlacingBuildOrRally) {
      onSetCommandMode('normal');
      return;
    }
    if (isBuildingSelectedOnly) {
      setDrawerOpen(true);
      setMapOpen(false);
      return;
    }
    if (hasWorkerSelected) {
      setDrawerOpen(true);
      setMapOpen(false);
      return;
    }
    if (primaryAbility && primaryAbilityReady) {
      onCastAbility(primaryAbility.id);
      return;
    }
    // Fallback: toggle tactical touch mode between Order and Leap (or Select)
    onSetTouchMode(touchMode === 'order' ? 'jump' : 'order');
  };

  const primaryActionSymbol = isPlacingBuildOrRally
    ? '✕'
    : isBuildingSelectedOnly || hasWorkerSelected
      ? '⚒'
      : primaryAbility && primaryAbilityReady
        ? '⚡'
        : touchMode === 'jump'
          ? '⚡'
          : '⚔';

  const primaryActionLabel = isPlacingBuildOrRally
    ? t.cancelBuild
    : isBuildingSelectedOnly
      ? t.trainingLabel
      : hasWorkerSelected
        ? t.buildMenuLabel
        : primaryAbility && primaryAbilityReady
          ? t.abilities[primaryAbility.id]?.name ?? primaryAbility.name
          : touchMode === 'jump'
            ? t.touchModeJump
            : t.touchModeOrder;

  const hasContextBuildingActions = Boolean(
    hud.selectedBuilding &&
      (hud.selectedBuilding.kind === 'merchant' ||
        hud.selectedBuilding.trainableUnits.length > 0 ||
        buildingUpgrades.length > 0),
  );

  const unitHpPct = primaryUnit
    ? Math.max(0, (primaryUnit.hp / Math.max(1, primaryUnit.maxHp)) * 100)
    : hud.selectedBuilding
      ? Math.max(0, (hud.selectedBuilding.hp / Math.max(1, hud.selectedBuilding.maxHp)) * 100)
      : 0;

  return (
    <footer
      data-testid="mobile-controls"
      className="pointer-events-none px-2 sm:px-3 pb-2 flex items-end justify-between gap-2 relative"
    >
      {/* Floating Minimap Popover above Left Stick */}
      {mapOpen && (
        <div
          data-testid="mobile-minimap-popover"
          className="pointer-events-auto absolute bottom-[134px] left-2 slavic-frame p-1.5 z-30"
        >
          <div className="flex items-center justify-between gap-2 pb-1 px-0.5">
            <span className="font-display text-[10px] uppercase tracking-wider text-[#e8c682] truncate">
              {t.minimapAria}
            </span>
            <button
              type="button"
              aria-label={t.close}
              onClick={() => {
                audioEngine.playMechClick();
                setMapOpen(false);
              }}
              className="slavic-seal min-w-[22px] min-h-[22px] text-[10px] leading-none cursor-pointer"
            >
              ✕
            </button>
          </div>
          <MinimapCanvas
            hud={hud}
            ariaLabel={t.minimapAria}
            sizeClass={isShortLandscape ? 'w-[128px] h-[128px]' : 'w-[152px] h-[152px]'}
            circular
            onMinimapClick={(x, z) => {
              onMinimapClick(x, z);
            }}
          />
        </div>
      )}

      {/* Bottom-Left: Compact Map + Pattern Seals + Stick/WASD Switch stacked above Movement Control */}
      <div className="flex flex-col items-start gap-1 shrink-0 hud-scale-bottom-left">
        <div className="flex items-center gap-1">
          <div className="relative group/mmap">
            <button
              type="button"
              data-testid="mobile-map-toggle"
              aria-expanded={mapOpen}
              aria-label={t.minimapAria}
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                toggleMap();
              }}
              className={`pointer-events-auto w-8 h-8 rounded-full flex items-center justify-center cursor-pointer ${
                mapOpen ? 'slavic-seal-active' : 'slavic-organic-node text-[#dfd0b2]'
              }`}
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <polygon points="3,6 9,3 15,6 21,3 21,18 15,21 9,18 3,21" />
                <line x1="9" y1="3" x2="9" y2="18" />
                <line x1="15" y1="6" x2="15" y2="21" />
              </svg>
            </button>
            <div
              role="tooltip"
              className="slavic-tooltip pointer-events-none opacity-0 group-hover/mmap:opacity-100 transition-opacity duration-150 absolute left-0 bottom-full mb-1.5 w-40 px-2 py-1 z-40"
            >
              <div className="font-display text-[10px] font-bold text-[#3b1c12]">{t.minimapAria}</div>
              <div className="text-[9px] leading-snug text-[#3a2414]">{t.mapTooltip}</div>
            </div>
          </div>

          {onOpenPatternSheet && (
            <div className="relative group/mpat">
              <button
                type="button"
                data-testid="mobile-pattern-toggle"
                aria-label={t.patternWheelLabel}
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  audioEngine.playParchmentRustle();
                  setMapOpen(false);
                  setDrawerOpen(false);
                  onOpenPatternSheet();
                }}
                className="pointer-events-auto w-8 h-8 rounded-full flex items-center justify-center cursor-pointer slavic-organic-node text-[#f2d085]"
              >
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                  <polygon points="12,3.5 20,18.5 4,18.5" />
                  <circle cx="12" cy="13.5" r="2" fill="currentColor" />
                </svg>
              </button>
              <div
                role="tooltip"
                className="slavic-tooltip pointer-events-none opacity-0 group-hover/mpat:opacity-100 transition-opacity duration-150 absolute left-0 bottom-full mb-1.5 w-40 px-2 py-1 z-40"
              >
                <div className="font-display text-[10px] font-bold text-[#3b1c12]">{t.patternWheelLabel}</div>
                <div className="text-[9px] leading-snug text-[#3a2414]">{t.patternTooltip}</div>
              </div>
            </div>
          )}

          {/* Switch between Virtual Thumbstick & Mandatory On-Screen WASD Pad */}
          <button
            type="button"
            data-testid="mobile-input-toggle"
            aria-pressed={mobileMoveMode === 'wasd'}
            aria-label={t.wasdPadHint}
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              audioEngine.playMechClick();
              setActiveWasdDir(null);
              onVirtualStick?.(0, 0);
              setMobileMoveMode((prev) => (prev === 'stick' ? 'wasd' : 'stick'));
            }}
            className={`pointer-events-auto h-8 px-1.5 rounded-full font-mono-num text-[9px] font-bold uppercase tracking-wider cursor-pointer ${
              mobileMoveMode === 'wasd' ? 'slavic-seal-active' : 'slavic-organic-node text-[#d8c4a0]'
            }`}
          >
            {mobileMoveMode === 'wasd' ? t.stickSwitchLabel : t.wasdSwitchLabel}
          </button>

          {/* PC-Style Mouse Alternative Toggle (Group Box-Select + Smart Battle/Work Orders) */}
          <button
            type="button"
            data-testid="mobile-pc-toggle"
            aria-pressed={touchMode === 'pc'}
            aria-label={t.touchModePc}
            title={t.touchModePc}
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              audioEngine.playMechClick();
              onSetTouchMode(touchMode === 'pc' ? 'select' : 'pc');
            }}
            className={`pointer-events-auto h-8 px-1.5 rounded-full font-mono-num text-[9px] font-bold uppercase tracking-wider cursor-pointer ${
              touchMode === 'pc' ? 'slavic-seal-active' : 'slavic-organic-node text-[#d8c4a0]'
            }`}
          >
            PC
          </button>
        </div>

        {mobileMoveMode === 'stick' ? (
          <VirtualThumbStick
            ariaLabel={t.mobilePanHint}
            compact={isShortLandscape}
            onChange={(dx, dy) => onVirtualStick?.(dx, dy)}
          />
        ) : (
          <div
            data-testid="mobile-wasd-pad"
            aria-label={t.wasdPadHint}
            className={`pointer-events-auto grid grid-cols-3 gap-0.5 touch-none select-none ${
              isShortLandscape ? 'w-[82px]' : 'w-[90px]'
            }`}
          >
            <span />
            <button
              type="button"
              data-testid="mobile-wasd-w"
              aria-label="Move W"
              onPointerDown={(e) => {
                e.preventDefault();
                setActiveWasdDir('W');
                onVirtualStick?.(0, -1);
              }}
              onPointerUp={() => {
                setActiveWasdDir(null);
                onVirtualStick?.(0, 0);
              }}
              onPointerLeave={() => {
                if (activeWasdDir === 'W') {
                  setActiveWasdDir(null);
                  onVirtualStick?.(0, 0);
                }
              }}
              onPointerCancel={() => {
                setActiveWasdDir(null);
                onVirtualStick?.(0, 0);
              }}
              className={`min-h-[30px] rounded font-mono-num text-xs font-bold cursor-pointer ${
                activeWasdDir === 'W' ? 'slavic-metal-plate-active' : 'slavic-metal-plate'
              }`}
            >
              W
            </button>
            <span />

            <button
              type="button"
              data-testid="mobile-wasd-a"
              aria-label="Move A"
              onPointerDown={(e) => {
                e.preventDefault();
                setActiveWasdDir('A');
                onVirtualStick?.(-1, 0);
              }}
              onPointerUp={() => {
                setActiveWasdDir(null);
                onVirtualStick?.(0, 0);
              }}
              onPointerLeave={() => {
                if (activeWasdDir === 'A') {
                  setActiveWasdDir(null);
                  onVirtualStick?.(0, 0);
                }
              }}
              onPointerCancel={() => {
                setActiveWasdDir(null);
                onVirtualStick?.(0, 0);
              }}
              className={`min-h-[30px] rounded font-mono-num text-xs font-bold cursor-pointer ${
                activeWasdDir === 'A' ? 'slavic-metal-plate-active' : 'slavic-metal-plate'
              }`}
            >
              A
            </button>
            <button
              type="button"
              data-testid="mobile-wasd-s"
              aria-label="Move S"
              onPointerDown={(e) => {
                e.preventDefault();
                setActiveWasdDir('S');
                onVirtualStick?.(0, 1);
              }}
              onPointerUp={() => {
                setActiveWasdDir(null);
                onVirtualStick?.(0, 0);
              }}
              onPointerLeave={() => {
                if (activeWasdDir === 'S') {
                  setActiveWasdDir(null);
                  onVirtualStick?.(0, 0);
                }
              }}
              onPointerCancel={() => {
                setActiveWasdDir(null);
                onVirtualStick?.(0, 0);
              }}
              className={`min-h-[30px] rounded font-mono-num text-xs font-bold cursor-pointer ${
                activeWasdDir === 'S' ? 'slavic-metal-plate-active' : 'slavic-metal-plate'
              }`}
            >
              S
            </button>
            <button
              type="button"
              data-testid="mobile-wasd-d"
              aria-label="Move D"
              onPointerDown={(e) => {
                e.preventDefault();
                setActiveWasdDir('D');
                onVirtualStick?.(1, 0);
              }}
              onPointerUp={() => {
                setActiveWasdDir(null);
                onVirtualStick?.(0, 0);
              }}
              onPointerLeave={() => {
                if (activeWasdDir === 'D') {
                  setActiveWasdDir(null);
                  onVirtualStick?.(0, 0);
                }
              }}
              onPointerCancel={() => {
                setActiveWasdDir(null);
                onVirtualStick?.(0, 0);
              }}
              className={`min-h-[30px] rounded font-mono-num text-xs font-bold cursor-pointer ${
                activeWasdDir === 'D' ? 'slavic-metal-plate-active' : 'slavic-metal-plate'
              }`}
            >
              D
            </button>
          </div>
        )}
      </div>

      {/* Bottom-Center: Ultra-Slim Organic Vital Strip (No tall portrait card!) */}
      <div className="flex items-end justify-center min-w-0 flex-1 hud-scale-bottom-center">
        {hud.commandMode === 'build' && hud.pendingBuildKind ? (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => {
              audioEngine.playMechClick();
              onSetCommandMode('normal');
            }}
            className="pointer-events-auto slavic-organic-node px-3 py-1.5 flex items-center gap-2 max-w-[230px] cursor-pointer"
          >
            <span className="text-[11px] font-semibold text-[#7be8a2] truncate">
              {t.buildMenuLabel}: {t.buildings[hud.pendingBuildKind]?.name ?? BUILDING_STATS[hud.pendingBuildKind].name}
            </span>
            <span className="text-[10px] font-bold text-[#f0938c] shrink-0">✕</span>
          </button>
        ) : primaryUnit ? (
          <div className="pointer-events-auto flex items-center gap-1 max-w-[230px] w-full min-w-0">
            <button
              type="button"
              tabIndex={-1}
              onClick={toggleDrawer}
              className={`slavic-organic-node px-2 py-1.5 flex items-center gap-1.5 flex-1 min-w-0 text-left cursor-pointer ${
                hpShaking ? 'slavic-damage-shake' : ''
              }`}
            >
              <div className="slavic-portrait-frame p-0.5 shrink-0 overflow-hidden hidden sm:block">
                <PortraitGlyph kind={primaryUnit.kind} compact />
              </div>
              <div className="flex-1 min-w-[60px] space-y-1">
                <div className="flex items-baseline justify-between gap-1">
                  <div className="flex items-baseline gap-0.5 min-w-0">
                    <span className="font-display text-[9.5px] text-[#f0cf88] truncate">
                      {primaryUnit.isVeteran ? '★ ' : ''}{t.units[primaryUnit.kind]?.name ?? primaryUnit.name}
                    </span>
                    {hud.selectedUnits.length > 1 && (
                      <span className="font-mono-num text-[9px] font-bold text-[#f5d57a] shrink-0">
                        +{hud.selectedUnits.length - 1}
                      </span>
                    )}
                  </div>
                  <span className="font-mono-num text-[9px] text-[#d6c5a7] shrink-0">
                    {primaryUnit.hp}
                  </span>
                </div>
                <div className="h-2 slavic-blood-groove relative overflow-hidden">
                  <div
                    className={`h-full slavic-blood-fill transition-all duration-150 ${unitHpPct > 0 && unitHpPct < 35 ? 'slavic-breathe' : ''}`}
                    style={{ width: `${unitHpPct}%` }}
                  />
                </div>
                {primaryUnit.maxMp > 0 && (
                  <div className="h-2 slavic-icy-vessel relative overflow-hidden">
                    <div
                      className="h-full slavic-icy-fill transition-all duration-150 slavic-breathe"
                      style={{
                        width: `${Math.max(0, (primaryUnit.mp / Math.max(1, primaryUnit.maxMp)) * 100)}%`,
                      }}
                    />
                  </div>
                )}
              </div>
            </button>

            {consumableRelicId && (
              <button
                type="button"
                data-testid={`hud-relic-slot-${consumableSlotIdx}`}
                tabIndex={-1}
                aria-label={t.relics[consumableRelicId]?.name ?? consumableRelicId}
                title={t.relics[consumableRelicId]?.name ?? consumableRelicId}
                onClick={(e) => {
                  e.stopPropagation();
                  audioEngine.playWoodLatch();
                  onUseRelicSlot(consumableSlotIdx);
                }}
                className="slavic-organic-node w-8 h-8 flex items-center justify-center border-[#4a5c42] bg-[#101611] shrink-0 cursor-pointer"
              >
                <RelicGlyph id={consumableRelicId} />
              </button>
            )}
          </div>
        ) : hud.selectedBuilding ? (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => {
              audioEngine.playParchmentRustle();
              setDrawerOpen(true);
              setMapOpen(false);
            }}
            className={`pointer-events-auto slavic-organic-node px-2.5 py-1.5 flex items-center gap-2 max-w-[228px] w-full text-left cursor-pointer ${
              hpShaking ? 'slavic-damage-shake' : ''
            }`}
          >
            <div className="slavic-portrait-frame p-0.5 shrink-0 overflow-hidden">
              <PortraitGlyph kind={hud.selectedBuilding.kind} compact />
            </div>
            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex items-baseline justify-between gap-1">
                <span className="font-display text-[11px] text-[#f2d085] truncate">
                  {t.buildings[hud.selectedBuilding.kind]?.name ?? hud.selectedBuilding.name}
                </span>
                {hud.selectedBuilding.underConstruction && (
                  <span className="font-mono-num text-[9px] text-[#7be8a2] shrink-0">
                    {Math.round((hud.selectedBuilding.buildProgress ?? 0) * 100)}%
                  </span>
                )}
              </div>
              {hud.selectedBuilding.kind !== 'merchant' && hud.selectedBuilding.kind !== 'fountain' && (
                <div className="h-2 slavic-vital-track relative overflow-hidden">
                  <div
                    className="h-full bg-[#c98b32] transition-all duration-150"
                    style={{ width: `${unitHpPct}%` }}
                  />
                </div>
              )}
              {hud.selectedBuilding.queue.length > 0 && (
                <div className="text-[9px] font-mono-num text-[#f2c94c] truncate">
                  {t.units[hud.selectedBuilding.queue[0].kind]?.name ?? ''} ·{' '}
                  {hud.selectedBuilding.queue[0].remaining.toFixed(0)}{t.unitShort.sec}
                </div>
              )}
            </div>
          </button>
        ) : (
          <button
            type="button"
            tabIndex={-1}
            onClick={toggleDrawer}
            className="pointer-events-auto slavic-organic-node px-3 py-1.5 text-[11px] text-[#cbb898] truncate max-w-[210px] cursor-pointer"
          >
            {t.touchModeSelect}: {touchMode === 'select' ? t.touchModeSelect : touchMode === 'order' ? t.touchModeOrder : t.touchModeJump}
          </button>
        )}
      </div>

      {/* Collapsible Context & Orders Drawer (Single-Window Fit with Next/Back Pagination, Zero Scroll) */}
      {drawerOpen && (() => {
        const hasContextView = Boolean(
          hud.selectedBuilding?.kind === 'merchant' ||
            (hud.selectedBuilding &&
              (hud.selectedBuilding.trainableUnits.length > 0 || buildingUpgrades.length > 0)) ||
            hasWorkerSelected,
        );
        const showControlsPage = !hasContextView || drawerPage === 1;
        const showContextPage = !hasContextView || drawerPage === 0;
        return (
          <div
            data-testid="mobile-orders-drawer"
            className="pointer-events-auto fixed right-2 bottom-[126px] w-[min(312px,92vw)] slavic-leather p-2 z-40 space-y-1.5 overflow-hidden"
          >
            <div className="flex items-center justify-between gap-2 pb-1 border-b border-[rgba(176,134,74,0.35)]">
              <span className="font-display text-xs uppercase tracking-wider text-[#f0cf88] truncate">
                {hud.selectedBuilding
                  ? t.buildings[hud.selectedBuilding.kind]?.name ?? hud.selectedBuilding.name
                  : t.formationLabel}
              </span>
              <button
                type="button"
                aria-label={t.close}
                onClick={() => {
                  audioEngine.playMechClick();
                  setDrawerOpen(false);
                }}
                className="slavic-seal min-w-[24px] min-h-[24px] text-[11px] cursor-pointer"
              >
                ✕
              </button>
            </div>

            {showControlsPage && (
              <div className="space-y-1.5">
                {/* Touch Mode Toggle */}
                <div className="grid grid-cols-4 gap-1">
                  {TOUCH_MODES.map((mode) => {
                    const active = touchMode === mode;
                    const label =
                      mode === 'pc'
                        ? t.touchModePc
                        : mode === 'select'
                          ? t.touchModeSelect
                          : mode === 'order'
                            ? t.touchModeOrder
                            : t.touchModeJump;
                    return (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => {
                          audioEngine.playMechClick();
                          onSetTouchMode(mode);
                        }}
                        className={`min-h-[28px] px-1 text-[10px] font-semibold cursor-pointer truncate ${
                          active ? 'slavic-seal-active' : 'slavic-seal'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>

                {/* Quick-Select Troops & Buildings */}
                <div className="grid grid-cols-3 gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playMechClick();
                      onSelectHero();
                    }}
                    className="slavic-seal min-h-[28px] px-1.5 text-[10px] font-semibold text-[#efc97b] cursor-pointer truncate"
                  >
                    {t.heroBtn}
                  </button>
                  <button
                    type="button"
                    data-testid="hud-hero2-btn"
                    onClick={() => {
                      audioEngine.playMechClick();
                      onSelectHero2();
                    }}
                    className={`slavic-seal min-h-[28px] px-1.5 text-[10px] font-semibold cursor-pointer truncate ${
                      hud.hero2Hp > 0 ? 'text-[#89cddb]' : 'text-[#9d907a]'
                    }`}
                  >
                    {t.hero2Btn}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playMechClick();
                      onSelectArmy();
                    }}
                    className="slavic-seal min-h-[28px] px-1.5 text-[10px] font-semibold text-[#e6d7bd] cursor-pointer truncate"
                  >
                    {t.armyBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playMechClick();
                      onSelectBarracks();
                    }}
                    className="slavic-seal min-h-[28px] px-1.5 text-[10px] font-semibold text-[#e6d7bd] cursor-pointer truncate"
                  >
                    {t.barracksBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playMechClick();
                      onSelectStronghold();
                    }}
                    className="slavic-seal min-h-[28px] px-1.5 text-[10px] font-semibold text-[#e6d7bd] cursor-pointer truncate"
                  >
                    {t.keepBtn}
                  </button>
                  <button
                    type="button"
                    data-testid="hud-builder-btn"
                    onClick={() => {
                      audioEngine.playMechClick();
                      onSelectWorker();
                    }}
                    className="slavic-seal min-h-[28px] px-1.5 text-[10px] font-semibold text-[#96d19a] cursor-pointer inline-flex items-center justify-center gap-1 truncate"
                  >
                    <span className="truncate">{t.builderBtn}</span>
                    {hud.idleWorkers > 0 && (
                      <span
                        data-testid="hud-idle-workers"
                        className="px-1 text-[9px] font-mono-num font-bold bg-[#b57e32] text-[#140d07] leading-tight"
                      >
                        {hud.idleWorkers}
                      </span>
                    )}
                  </button>
                </div>

                {/* Control groups if assigned */}
                {(hud.controlGroups[1] > 0 || hud.controlGroups[2] > 0 || hud.controlGroups[3] > 0) && (
                  <div className="flex items-center gap-1">
                    {CONTROL_SLOTS.map((slot) =>
                      hud.controlGroups[slot] > 0 ? (
                        <button
                          key={`mgrp-${slot}`}
                          type="button"
                          data-testid={`hud-group-${slot}`}
                          onClick={() => {
                            audioEngine.playMechClick();
                            onSelectGroup(slot);
                          }}
                          className="slavic-seal flex-1 min-h-[24px] text-[10px] font-mono-num font-semibold text-[#87cbd9] cursor-pointer"
                        >
                          [{slot}] {hud.controlGroups[slot]}
                        </button>
                      ) : null,
                    )}
                  </div>
                )}
              </div>
            )}

            {showContextPage && (
              hud.selectedBuilding?.kind === 'merchant' ? (
                <div className="space-y-1">
                  <div className="text-[10px] uppercase tracking-wider text-[#f2d085]">{t.shopLabel}</div>
                  <div className="grid grid-cols-2 gap-1">
                    {RELIC_IDS.map((rId) => {
                      const def = RELIC_DEFS[rId];
                      const rLoc = t.relics[rId];
                      const hasAliveHero =
                        hud.availableHeroes?.some((h) => h.hp > 0) ?? (hud.heroHp > 0 || hud.hero2Hp > 0);
                      const canBuy = hasAliveHero && hud.gold >= def.goldCost;
                      return (
                        <button
                          key={rId}
                          type="button"
                          data-testid={`hud-shop-${rId}`}
                          disabled={!canBuy}
                          onClick={() => {
                            audioEngine.playWoodLatch();
                            onBuyRelic(rId);
                          }}
                          className={`slavic-inset min-h-[34px] px-1.5 py-0.5 text-left flex items-center gap-1 cursor-pointer ${
                            canBuy ? 'hover:border-[#d8a146]' : 'opacity-45 cursor-not-allowed'
                          }`}
                        >
                          <RelicGlyph id={rId} />
                          <span className="min-w-0 flex-1">
                            <span className="block text-[10px] font-semibold text-[#f2d085] truncate">
                              {rLoc?.name ?? rId}
                            </span>
                            <span className="block font-mono-num text-[9px] text-[#f5d57a]">
                              {def.goldCost}{t.unitShort.gold}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : hud.selectedBuilding && (hud.selectedBuilding.trainableUnits.length > 0 || buildingUpgrades.length > 0) ? (
                <div className="space-y-1">
                  {hud.selectedBuilding.trainableUnits.length > 0 && (
                    <div className="grid grid-cols-2 gap-1">
                      {hud.selectedBuilding.trainableUnits.map((uKind) => {
                        const s = UNIT_STATS[uKind];
                        const cost = getUnitDisplayCosts(uKind);
                        const vedunyaLocked =
                          uKind === 'vedunya' &&
                          (hud.hero2Hp > 0 || hud.selectedBuilding?.queue.some((q) => q.kind === 'vedunya'));
                        const oathBlocked =
                          Boolean(hud.oaths?.includes('oath_iron')) &&
                          (uKind === 'luchnik' || uKind === 'strelomet');
                        const supplyBlocked = hud.supplyUsed + cost.supplyCost > hud.supplyCap;
                        const canAfford =
                          hud.gold >= cost.goldCost &&
                          hud.wood >= cost.woodCost &&
                          !vedunyaLocked &&
                          !oathBlocked &&
                          !supplyBlocked;
                        const unitLoc = t.units[uKind];
                        return (
                          <button
                            key={uKind}
                            type="button"
                            data-testid={`hud-train-${uKind}`}
                            disabled={!canAfford}
                            onClick={() => {
                              audioEngine.playWoodLatch();
                              onTrainUnit(uKind);
                            }}
                            className={`slavic-inset min-h-[34px] px-1.5 py-0.5 text-left cursor-pointer ${
                              canAfford ? 'hover:border-[#d8a146]' : 'opacity-45 cursor-not-allowed'
                            }`}
                          >
                            <div className="text-[10px] font-semibold text-[#f2d085] truncate">
                              {unitLoc?.name ?? s.name}
                            </div>
                            <div className="font-mono-num text-[9px] text-[#b7aea0]">
                              {cost.goldCost}{t.unitShort.gold}
                              {cost.woodCost > 0 ? ` · ${cost.woodCost}${t.unitShort.wood}` : ''} · {cost.supplyCost}{t.unitShort.supply}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {buildingUpgrades.length > 0 && (
                    <div className="grid grid-cols-2 gap-1">
                      {buildingUpgrades.map((upId) => {
                        const def = UPGRADE_DEFS[upId];
                        const curLvl = hud.upgrades[upId] ?? 0;
                        const maxed = curLvl >= def.maxLevel;
                        const cost = getUpgradeCost(upId, curLvl);
                        const busy = Boolean(hud.selectedBuilding?.researchQueue);
                        const canResearch = !maxed && !busy && hud.gold >= cost.gold && hud.wood >= cost.wood;
                        const upLoc = t.upgrades[upId];
                        return (
                          <button
                            key={upId}
                            type="button"
                            data-testid={`hud-upgrade-${upId}`}
                            disabled={!canResearch}
                            onClick={() => {
                              audioEngine.playWoodLatch();
                              onResearchUpgrade(upId);
                            }}
                            className={`slavic-inset min-h-[34px] px-1.5 py-0.5 text-left cursor-pointer ${
                              canResearch ? 'hover:border-[#7de2f4]' : 'opacity-50 cursor-not-allowed'
                            }`}
                          >
                            <div className="text-[10px] font-semibold text-[#9fe4ff] truncate">
                              {upLoc?.name ?? upId} ({curLvl}/{def.maxLevel})
                            </div>
                            <div className="font-mono-num text-[9px] text-[#b7aea0]">
                              {maxed ? t.maxedLabel : `${cost.gold}${t.unitShort.gold} · ${cost.wood}${t.unitShort.wood}`}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {hud.selectedBuilding.kind === 'detinets' && (
                    <div className="grid grid-cols-3 gap-1">
                      {BUILD_OPTIONS.map((bKind) => {
                        const bs = BUILDING_STATS[bKind];
                        const stoneCost = bs.stoneCost ?? 0;
                        const canAfford =
                          hud.gold >= bs.goldCost && hud.wood >= bs.woodCost && hud.stone >= stoneCost;
                        const bLoc = t.buildings[bKind];
                        return (
                          <button
                            key={`mkeep-${bKind}`}
                            type="button"
                            data-testid={`hud-keep-build-${bKind}`}
                            disabled={!canAfford}
                            onClick={() => {
                              audioEngine.playWoodLatch();
                              onStartBuildMode(bKind);
                              setDrawerOpen(false);
                            }}
                            className={`slavic-inset min-h-[32px] px-1.5 py-0.5 text-left cursor-pointer ${
                              canAfford ? 'hover:border-[#56b858]' : 'opacity-45 cursor-not-allowed'
                            }`}
                          >
                            <div className="text-[10px] font-semibold text-[#7be8a2] truncate">
                              {bLoc?.name ?? bs.name}
                            </div>
                            <div className="font-mono-num text-[9px] text-[#b7aea0]">
                              {bs.goldCost}{t.unitShort.gold} · {bs.woodCost}{t.unitShort.wood}
                              {stoneCost > 0 ? ` · ${stoneCost}К` : ''}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {hud.selectedBuilding.kind === 'trapeznaya' && !hud.selectedBuilding.underConstruction && (
                    <div className="grid grid-cols-4 gap-1">
                      {WORKER_ROLES.map((role) => {
                        const active = (hud.selectedBuilding?.rallyRole ?? 'gold') === role;
                        const label = role === 'gold' ? 'Ватто' : role === 'wood' ? 'Лес' : role === 'provisions' ? 'Еда' : 'Строй';
                        return (
                          <button
                            key={role}
                            type="button"
                            onClick={() => {
                              audioEngine.playMechClick();
                              onCycleRallyRole?.(role);
                            }}
                            className={`min-h-[24px] px-1 text-[9.5px] font-semibold cursor-pointer ${
                              active ? 'slavic-seal-active' : 'slavic-seal'
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {!hud.selectedBuilding.underConstruction && (
                    <button
                      type="button"
                      data-testid="hud-rally-btn"
                      onClick={() => {
                        audioEngine.playMechClick();
                        onSetCommandMode('rally');
                        setDrawerOpen(false);
                      }}
                      className="slavic-inset w-full min-h-[26px] text-[10px] font-semibold text-[#f2d085] cursor-pointer"
                    >
                      {t.rallyBtn}
                    </button>
                  )}
                </div>
              ) : hasWorkerSelected ? (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1">
                    {WORKER_ROLES.map((role) => {
                      const active = primaryUnit?.workerRole === role;
                      const label = role === 'gold' ? 'Ватто' : role === 'wood' ? 'Лес' : role === 'provisions' ? 'Еда' : 'Строй';
                      return (
                        <button
                          key={role}
                          type="button"
                          onClick={() => {
                            audioEngine.playMechClick();
                            onSetWorkerRole?.(role);
                          }}
                          className={`flex-1 min-h-[24px] px-1 text-[9px] font-semibold cursor-pointer ${
                            active ? 'slavic-seal-active' : 'slavic-seal'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playMechClick();
                        onToggleAutoBuild?.();
                      }}
                      className={`min-h-[24px] px-1.5 text-[9px] font-semibold cursor-pointer ${
                        hud.autoBuild ? 'slavic-seal-active' : 'slavic-seal'
                      }`}
                    >
                      Авто
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playMechClick();
                        onAutoDistributeWorkers?.();
                      }}
                      className="slavic-seal min-h-[24px] px-1.5 text-[9px] font-semibold cursor-pointer"
                    >
                      Баланс
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {BUILD_OPTIONS.map((bKind) => {
                      const bs = BUILDING_STATS[bKind];
                      const stoneCost = bs.stoneCost ?? 0;
                      const canAfford =
                        hud.gold >= bs.goldCost && hud.wood >= bs.woodCost && hud.stone >= stoneCost;
                      const bLoc = t.buildings[bKind];
                      return (
                        <button
                          key={bKind}
                          type="button"
                          data-testid={`hud-build-${bKind}`}
                          disabled={!canAfford}
                          onClick={() => {
                            audioEngine.playWoodLatch();
                            onStartBuildMode(bKind);
                            setDrawerOpen(false);
                          }}
                          className={`slavic-stone-tile min-h-[36px] px-1.5 py-0.5 text-left cursor-pointer ${
                            canAfford ? '' : 'opacity-45 cursor-not-allowed'
                          }`}
                        >
                          <div className="text-[10px] font-semibold text-[#96d19a] truncate">
                            {bLoc?.name ?? bs.name}
                          </div>
                          <div className="font-mono-num text-[9px] text-[#baa684]">
                            {bs.goldCost}{t.unitShort.gold} · {bs.woodCost}{t.unitShort.wood}
                            {stoneCost > 0 ? ` · ${stoneCost}К` : ''}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="space-y-1 pt-1 border-t border-[rgba(176,134,74,0.28)]">
                  {/* Stop + Autocast toggles */}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playMechClick();
                        onStopSelected();
                        setDrawerOpen(false);
                      }}
                      className="slavic-seal min-h-[26px] px-2 text-[10px] font-semibold text-[#e6d7bd] cursor-pointer shrink-0"
                    >
                      {t.cmdStop}
                    </button>
                    {activeAbilities.map((ab) => {
                      const isAuto = Boolean(ab.autocast);
                      const abLoc = t.abilities[ab.id];
                      return (
                        <button
                          key={`mauto-${ab.id}`}
                          type="button"
                          data-testid={`hud-ability-auto-${ab.id}`}
                          aria-pressed={isAuto}
                          onClick={() => {
                            audioEngine.playMechClick();
                            onToggleAutocast(ab.id);
                          }}
                          className={`min-h-[26px] px-1.5 text-[9px] font-semibold cursor-pointer flex-1 truncate ${
                            isAuto ? 'slavic-seal-active' : 'slavic-seal'
                          }`}
                        >
                          {t.autocastLabel}: {abLoc?.name ?? ab.name}
                        </button>
                      );
                    })}
                  </div>

                  {/* Squad Formations */}
                  <div className="grid grid-cols-3 gap-1" role="group" aria-label={t.formationLabel}>
                    {FORMATIONS.map((f) => {
                      const active = hud.formation === f;
                      return (
                        <button
                          key={f}
                          type="button"
                          data-testid={`hud-formation-${f}`}
                          aria-pressed={active}
                          onClick={() => {
                            audioEngine.playMechClick();
                            onSetFormation(f);
                          }}
                          className={`min-h-[26px] px-1.5 text-[10px] font-semibold uppercase cursor-pointer truncate ${
                            active ? 'slavic-seal-active' : 'slavic-seal'
                          }`}
                        >
                          {t.formations[f]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )
            )}

            {/* Next/Back Switcher when contextual building/worker orders are present */}
            {hasContextView && (
              <div className="pt-1 border-t border-[rgba(176,134,74,0.28)] flex items-center justify-between gap-2">
                <button
                  type="button"
                  data-testid="mobile-drawer-prev"
                  disabled={drawerPage === 0}
                  onClick={() => {
                    audioEngine.playMechClick();
                    setDrawerPage(0);
                  }}
                  className={`h-6 px-2.5 text-[10px] font-bold uppercase ${
                    drawerPage === 0 ? 'slavic-seal opacity-40 cursor-not-allowed' : 'slavic-seal cursor-pointer'
                  }`}
                >
                  ‹ {t.prevPage}
                </button>
                <span className="font-mono-num text-[10px] text-[#cbb898]">{drawerPage + 1} / 2</span>
                <button
                  type="button"
                  data-testid="mobile-drawer-next"
                  disabled={drawerPage === 1}
                  onClick={() => {
                    audioEngine.playMechClick();
                    setDrawerPage(1);
                  }}
                  className={`h-6 px-2.5 text-[10px] font-bold uppercase ${
                    drawerPage === 1 ? 'slavic-seal opacity-40 cursor-not-allowed' : 'slavic-bronze-seal cursor-pointer'
                  }`}
                >
                  {t.nextPage} ›
                </button>
              </div>
            )}
          </div>
        );
      })()}

      {/* Bottom-Right: Thumb Cluster (Drawer Toggle + Radial Wheel + Primary Action) */}
      <div className="flex flex-col items-end gap-1.5 shrink-0 hud-scale-bottom-right">
        {/* Top/Inner Thumb Row: Orders/Troops Drawer Seal + Radial Command Wheel */}
        <div className="flex items-center gap-2">
          <div className="relative group/mdrawer">
            <button
              type="button"
              data-testid="mobile-drawer-toggle"
              aria-expanded={drawerOpen}
              aria-label={t.formationLabel}
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                toggleDrawer();
              }}
              className={`pointer-events-auto relative rounded-full flex items-center justify-center cursor-pointer ${
                isShortLandscape ? 'w-10 h-10' : 'w-11 h-11'
              } ${drawerOpen ? 'slavic-seal-active' : 'slavic-organic-node text-[#f0cf88]'}`}
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                <rect x="4" y="5" width="16" height="3" rx="1" />
                <rect x="4" y="10.5" width="16" height="3" rx="1" />
                <rect x="4" y="16" width="10" height="3" rx="1" />
              </svg>
              {(hud.idleWorkers > 0 || hasContextBuildingActions) && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#c88d32] text-[#140d07] font-mono-num text-[9px] font-bold flex items-center justify-center leading-none">
                  {hud.idleWorkers > 0 ? hud.idleWorkers : '+'}
                </span>
              )}
            </button>
            <div
              role="tooltip"
              className="slavic-tooltip pointer-events-none opacity-0 group-hover/mdrawer:opacity-100 transition-opacity duration-150 absolute right-0 bottom-full mb-1.5 w-40 px-2 py-1 z-40"
            >
              <div className="font-display text-[10px] font-bold text-[#3b1c12]">{t.formationLabel}</div>
              <div className="text-[9px] leading-snug text-[#3a2414]">{t.ordersTooltip}</div>
            </div>
          </div>

          <RadialCommandWheel
            language={settings.language}
            commandMode={hud.commandMode}
            abilities={activeAbilities}
            activeHeroAlive={activeHeroAlive}
            heroAlive={hud.heroHp > 0}
            heroJumpCooldown={hud.heroJumpCooldown}
            compact={isShortLandscape}
            onCastAbility={onCastAbility}
            onSetCommandMode={onSetCommandMode}
          />
        </div>

        {/* Large Primary Right-Thumb Action Seal */}
        <button
          type="button"
          data-testid="mobile-primary-action"
          aria-label={primaryActionLabel}
          title={primaryActionLabel}
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            handlePrimaryAction();
          }}
          className={`pointer-events-auto slavic-banner-cta rounded-full flex flex-col items-center justify-center px-1 cursor-pointer ${
            isShortLandscape ? 'w-14 h-14' : 'w-[66px] h-[66px]'
          }`}
        >
          <span className="text-sm leading-none">{primaryActionSymbol}</span>
          <span className="text-[7.5px] font-display leading-[1.05] text-center max-w-[54px] line-clamp-2 break-words mt-0.5">
            {primaryActionLabel}
          </span>
        </button>
      </div>
    </footer>
  );
});
