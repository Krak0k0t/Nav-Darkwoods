import React, { useEffect, useRef, useState } from 'react';
import { audioEngine } from '../game/audio';
import { BUILDING_STATS, RELIC_DEFS, UNIT_STATS, UPGRADE_DEFS } from '../game/constants';
import { TouchMode } from '../game/engine';
import { getT } from '../game/i18n';
import { getBuildingUpgrades, getUnitDisplayCosts, getUpgradeCost } from '../game/rules';
import { formatKeyCode } from '../game/settings';
import {
  AbilityId,
  BuildingKind,
  CommandMode,
  FormationKind,
  GameSettings,
  HudSnapshot,
  RelicId,
  UnitKind,
  UpgradeId,
  WorkerRole,
} from '../game/types';
import { AbilityGlyph, MinimapCanvas, PortraitGlyph, RelicGlyph } from './SlavicGlyphs';

export interface TacticalControlsProps {
  hud: HudSnapshot;
  settings: GameSettings;
  touchMode: TouchMode;
  isShortLandscape?: boolean;
  onSetTouchMode: (mode: TouchMode) => void;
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
  onSelectArmy: () => void;
  onSelectBarracks: () => void;
  onSelectStronghold: () => void;
  onSelectWorker: () => void;
  onCycleRallyRole?: (role?: WorkerRole) => void;
  onSetWorkerRole?: (role: WorkerRole) => void;
  onToggleAutoBuild?: () => void;
  onAutoDistributeWorkers?: () => void;
  onMinimapClick: (x: number, z: number) => void;
  onVirtualStick?: (dx: number, dy: number) => void;
  onOpenPatternSheet?: () => void;
}

const BASE_BUILD_OPTIONS: BuildingKind[] = ['trapeznaya', 'ambar', 'vezha', 'kapishche', 'kazarma'];
const FORTIFIED_BUILD_OPTIONS: BuildingKind[] = [
  'trapeznaya',
  'ambar',
  'vezha',
  'kapishche',
  'kazarma',
  'wall',
  'strelnitsa',
];
const EMPTY_UPGRADES: UpgradeId[] = [];

export const DesktopControls: React.FC<TacticalControlsProps> = React.memo(({
  hud,
  settings,
  onCastAbility,
  onToggleAutocast,
  onSetFormation,
  onTrainUnit,
  onResearchUpgrade,
  onBuyRelic,
  onUseRelicSlot,
  onSetCommandMode,
  onStartBuildMode,
  onStopSelected,
  onCycleRallyRole,
  onSetWorkerRole,
  onToggleAutoBuild,
  onAutoDistributeWorkers,
  onMinimapClick,
}) => {
  const t = getT(settings.language);
  const kb = settings.keyBindings;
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

  const abilityHotkeys = [
    formatKeyCode(kb.abilityQ),
    formatKeyCode(kb.abilityW),
    formatKeyCode(kb.abilityE),
  ];

  // Damage-shake microanimation tracker on selected primary entity HP drops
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

  const primaryHpPct = primaryUnit
    ? Math.max(0, (primaryUnit.hp / Math.max(1, primaryUnit.maxHp)) * 100)
    : 0;

  return (
    <footer className="px-4 pb-3 flex items-end justify-between gap-3">
      {/* Bottom-Left: Carved Bog-Oak Circular Interactive Minimap with Parchment Tooltip */}
      <div className="pointer-events-auto relative group slavic-frame rounded-full p-1.5 lg:p-2 shrink-0 hud-scale-bottom-left">
        <div
          role="tooltip"
          className="slavic-tooltip pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute left-0 bottom-full mb-2 w-48 px-2.5 py-1.5 z-40"
        >
          <div className="font-display text-[11px] font-bold text-[#3b1c12]">{t.minimapAria}</div>
          <div className="text-[10px] leading-snug text-[#3a2414] mt-0.5">{t.mapTooltip}</div>
        </div>
        <MinimapCanvas
          hud={hud}
          ariaLabel={t.minimapAria}
          sizeClass="w-[118px] h-[118px] lg:w-[132px] lg:h-[132px]"
          circular
          onMinimapClick={onMinimapClick}
        />
      </div>

      {/* Bottom-Center: Selected Unit / Building Portrait & Carved Vital Channels */}
      <div className="pointer-events-auto slavic-leather px-4 py-3 flex-1 max-w-xl min-h-[144px] flex items-center gap-3.5 min-w-0 hud-scale-bottom-center">
        {primaryUnit ? (
          <>
            <div className="slavic-portrait-frame p-1.5 shrink-0">
              <PortraitGlyph kind={primaryUnit.kind} />
            </div>

            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex items-baseline justify-between gap-2">
                <h2
                  className={`font-display text-[#f0cf88] slavic-embossed leading-tight whitespace-nowrap ${
                    (t.units[primaryUnit.kind]?.name ?? primaryUnit.name).length > 14
                      ? 'text-[12px] lg:text-[13.5px] tracking-[0.01em]'
                      : 'text-[14px] lg:text-[15px]'
                  }`}
                >
                  {t.units[primaryUnit.kind]?.name ?? primaryUnit.name}
                  {hud.selectedUnits.length > 1 ? ` (+${hud.selectedUnits.length - 1})` : ''}
                </h2>
                {(primaryUnit.kind === 'voivode' ||
                  primaryUnit.kind === 'vedunya' ||
                  primaryUnit.kind === 'vereteynik' ||
                  primaryUnit.kind === 'dobrynya' ||
                  primaryUnit.kind === 'malusha' ||
                  primaryUnit.kind === 'boss_leshy' ||
                  primaryUnit.kind === 'boss_kikimora_pepelnaya') ? (
                  <span className="font-mono-num text-xs text-[#cbb58a] shrink-0">
                    {t.lvlShort} {primaryUnit.level}
                  </span>
                ) : primaryUnit.isVeteran ? (
                  <span
                    data-testid="hud-veteran-badge"
                    className="font-mono-num text-[11px] font-bold text-[#ffdf6b] shrink-0"
                  >
                    ★ {t.veteranBadge}
                  </span>
                ) : null}
              </div>

              <p className="text-xs italic text-[#b5a387] truncate">
                {t.units[primaryUnit.kind]?.role ?? primaryUnit.role}
              </p>

              <div className={`space-y-1.5 ${hpShaking ? 'slavic-damage-shake' : ''}`}>
                <div className="h-4 slavic-blood-groove relative overflow-hidden">
                  <div
                    className={`h-full slavic-blood-fill transition-all duration-150 ${primaryHpPct > 0 && primaryHpPct < 35 ? 'slavic-breathe' : ''}`}
                    style={{ width: `${primaryHpPct}%` }}
                  />
                  <span className="absolute inset-0 flex items-center justify-center font-mono-num text-[10px] leading-none text-[#f2e4cc] hud-text-shadow">
                    {primaryUnit.hp} / {primaryUnit.maxHp}
                  </span>
                </div>

                {primaryUnit.maxMp > 0 && (
                  <div className="h-3.5 slavic-icy-vessel relative overflow-hidden">
                    <div
                      className="h-full slavic-icy-fill transition-all duration-150 slavic-breathe"
                      style={{
                        width: `${Math.max(0, (primaryUnit.mp / Math.max(1, primaryUnit.maxMp)) * 100)}%`,
                      }}
                    />
                    <span className="absolute inset-0 flex items-center justify-center font-mono-num text-[9px] leading-none text-[#dfeff6] hud-text-shadow">
                      {primaryUnit.mp} / {primaryUnit.maxMp}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-3 text-xs text-[#cfc6b4] font-mono-num">
                  <span>{t.dmgLabel}: {primaryUnit.damage}</span>
                  <span>{t.armorLabel}: {primaryUnit.armor}</span>
                  {primaryUnit.buffed && <span className="text-[#ffbe42]">{t.buffLabel}</span>}
                </div>

                {primaryUnit.inventory !== undefined && (
                  <div className="flex items-center gap-1" aria-label={t.relicsLabel}>
                    {[0, 1, 2, 3].map((slotIdx) => {
                      const rId = primaryUnit.inventory?.[slotIdx];
                      const rLoc = rId ? t.relics[rId] : null;
                      const isConsumable = Boolean(rId && RELIC_DEFS[rId].consumable);
                      return (
                        <div key={slotIdx} className="relative group/relic">
                          <button
                            type="button"
                            data-testid={`hud-relic-slot-${slotIdx}`}
                            tabIndex={-1}
                            disabled={!isConsumable}
                            aria-label={rLoc ? `${rLoc.name}: ${rLoc.desc}` : `${t.relicsLabel} ${slotIdx + 1}`}
                            onClick={(e) => {
                              e.currentTarget.blur();
                              if (isConsumable) {
                                audioEngine.playWoodLatch();
                                onUseRelicSlot(slotIdx);
                              }
                            }}
                            className={`slavic-inset w-9 h-9 flex items-center justify-center relative ${
                              isConsumable
                                ? 'border-[#4a5c42] bg-[#101611] hover:border-[#789268] cursor-pointer'
                                : rId
                                  ? 'border-[#8f7245] cursor-default'
                                  : 'opacity-45 cursor-default'
                            }`}
                          >
                            {rId ? (
                              <RelicGlyph id={rId} />
                            ) : (
                              <span className="w-1.5 h-1.5 rounded-full bg-[#4a3e2e]" />
                            )}
                          </button>
                          {rLoc && (
                            <div
                              role="tooltip"
                              className="slavic-tooltip pointer-events-none opacity-0 group-hover/relic:opacity-100 transition-opacity duration-150 absolute bottom-full right-0 mb-2 w-44 px-2 py-1.5 z-40"
                            >
                              <div className="font-display text-[11px] font-bold text-[#3b1c12]">{rLoc.name}</div>
                              <div className="text-[10px] leading-snug text-[#3a2414] mt-0.5">{rLoc.desc}</div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </>
        ) : hud.selectedBuilding ? (
          <>
            <div className="slavic-portrait-frame p-1.5 shrink-0">
              <PortraitGlyph kind={hud.selectedBuilding.kind} />
            </div>
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-display text-base font-bold text-[#f2d085] truncate">
                  {t.buildings[hud.selectedBuilding.kind]?.name ?? hud.selectedBuilding.name}
                </h2>
                {hud.selectedBuilding.kind !== 'merchant' && hud.selectedBuilding.kind !== 'fountain' && (
                  <span className="font-mono-num text-xs text-[#9c9487] shrink-0">
                    {hud.selectedBuilding.hp} / {hud.selectedBuilding.maxHp}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#9c9487] truncate">
                {t.buildings[hud.selectedBuilding.kind]?.role ?? hud.selectedBuilding.role}
              </p>
              {hud.selectedBuilding.kind !== 'merchant' && hud.selectedBuilding.kind !== 'fountain' && (
                <div className={`h-3 slavic-vital-track relative overflow-hidden ${hpShaking ? 'slavic-damage-shake' : ''}`}>
                  <div
                    className="h-full bg-[#c98b32] transition-all duration-150"
                    style={{
                      width: `${Math.max(
                        0,
                        (hud.selectedBuilding.hp / Math.max(1, hud.selectedBuilding.maxHp)) * 100,
                      )}%`,
                    }}
                  />
                </div>
              )}
              {hud.selectedBuilding.underConstruction ? (
                <div className="flex items-center justify-between gap-2 text-xs text-[#7be8a2]">
                  <span>{t.underConstruction}</span>
                  <span className="font-mono-num font-semibold">
                    {Math.round((hud.selectedBuilding.buildProgress ?? 0) * 100)}%
                  </span>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2 text-xs text-[#e8dfd1] flex-wrap">
                  {hud.selectedBuilding.queue.length > 0 && (
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="truncate">
                        {t.trainingLabel}: {t.units[hud.selectedBuilding.queue[0].kind]?.name ?? ''}
                      </span>
                      <span className="font-mono-num text-[#f2c94c]">
                        {hud.selectedBuilding.queue[0].remaining.toFixed(1)}{t.unitShort.sec}
                      </span>
                    </div>
                  )}
                  {hud.selectedBuilding.researchQueue && (
                    <div className="flex items-center gap-1.5 min-w-0 text-[#9fe4ff]">
                      <span className="truncate">
                        {t.researchingLabel}:{' '}
                        {t.upgrades[hud.selectedBuilding.researchQueue.id]?.name ??
                          hud.selectedBuilding.researchQueue.id}
                      </span>
                      <span className="font-mono-num font-semibold">
                        {hud.selectedBuilding.researchQueue.remaining.toFixed(1)}{t.unitShort.sec}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="text-xs text-[#8f877b]">{t.emptySelectHint}</div>
        )}
      </div>

      {/* Bottom-Right: Warcraft-3 Command Card */}
      <div className="pointer-events-auto slavic-frame p-2.5 w-[356px] lg:w-[404px] shrink-0 hud-scale-bottom-right">
        {hud.commandMode === 'build' && hud.pendingBuildKind ? (
          <div className="flex items-center justify-between gap-3 py-1">
            <div className="min-w-0">
              <div className="text-xs font-display font-bold text-[#7be8a2] truncate">
                {t.buildMenuLabel}: {t.buildings[hud.pendingBuildKind]?.name ?? BUILDING_STATS[hud.pendingBuildKind].name}
              </div>
              <div className="text-[11px] text-[#cfc6b4] mt-0.5 leading-snug">{t.placeBuildingHint}</div>
            </div>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                audioEngine.playMechClick();
                onSetCommandMode('normal');
              }}
              className="slavic-inset min-h-[44px] px-3 text-xs font-semibold text-[#f0938c] hover:border-[#e04f4f] cursor-pointer shrink-0"
            >
              {t.cancelBuild}
            </button>
          </div>
        ) : hud.commandMode === 'rally' && hud.selectedBuilding ? (
          <div className="flex items-center justify-between gap-3 py-1">
            <div className="min-w-0">
              <div className="text-xs font-display font-bold text-[#f2d085] truncate">
                {t.rallyBtn}: {t.buildings[hud.selectedBuilding.kind]?.name ?? hud.selectedBuilding.name}
              </div>
              <div className="text-[11px] text-[#cfc6b4] mt-0.5 leading-snug">{t.placeRallyHint}</div>
            </div>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                audioEngine.playMechClick();
                onSetCommandMode('normal');
              }}
              className="slavic-inset min-h-[44px] px-3 text-xs font-semibold text-[#f0938c] hover:border-[#e04f4f] cursor-pointer shrink-0"
            >
              {t.cancelBuild}
            </button>
          </div>
        ) : hud.selectedBuilding?.kind === 'merchant' ? (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-wider text-[#f2d085]">
              <span className="truncate">{t.shopLabel}</span>
              {!(hud.availableHeroes?.some((h) => h.hp > 0) ?? (hud.heroHp > 0 || hud.hero2Hp > 0)) && (
                <span className="text-[#f0938c] normal-case truncate">{t.shopNeedHeroHint}</span>
              )}
            </div>
            <div className="grid grid-cols-3 gap-1">
              {(Object.keys(RELIC_DEFS) as RelicId[]).map((rId) => {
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
                    tabIndex={-1}
                    disabled={!canBuy}
                    title={`${rLoc?.name ?? rId} — ${rLoc?.desc ?? ''}`}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      audioEngine.playWoodLatch();
                      onBuyRelic(rId);
                    }}
                    className={`slavic-inset min-h-[42px] px-1.5 py-1 text-left flex items-center gap-1.5 transition-colors cursor-pointer ${
                      canBuy ? 'hover:border-[#d8a146]' : 'opacity-45 cursor-not-allowed'
                    }`}
                  >
                    <span className="shrink-0">
                      <RelicGlyph id={rId} />
                    </span>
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
        ) : hud.selectedBuilding?.kind === 'fountain' ? (
          <div className="py-2 px-1 text-xs text-[#9fe4ff] leading-relaxed">{t.springAuraHint}</div>
        ) : hud.selectedBuilding && (hud.selectedBuilding.trainableUnits.length > 0 || buildingUpgrades.length > 0) ? (
          <div className="space-y-1.5">
            {hud.selectedBuilding.trainableUnits.length > 0 && (
              <div
                className={`grid gap-1.5 ${
                  hud.selectedBuilding.trainableUnits.length === 1
                    ? 'grid-cols-1'
                    : hud.selectedBuilding.trainableUnits.length === 3
                      ? 'grid-cols-3'
                      : 'grid-cols-2'
                }`}
              >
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
                      tabIndex={-1}
                      disabled={!canAfford}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        audioEngine.playWoodLatch();
                        onTrainUnit(uKind);
                      }}
                      className={`slavic-inset min-h-[42px] px-2.5 py-1.5 text-left transition-colors cursor-pointer ${
                        canAfford ? 'hover:border-[#d8a146]' : 'opacity-45 cursor-not-allowed'
                      }`}
                    >
                      <div className="text-[11px] leading-tight font-semibold text-[#f2d085] truncate">
                        {unitLoc?.name ?? s.name}
                      </div>
                      <div className="font-mono-num text-[10px] text-[#b7aea0] mt-0.5">
                        {cost.goldCost}{t.unitShort.gold}{' '}
                        {cost.woodCost > 0 ? `· ${cost.woodCost}${t.unitShort.wood} ` : ''}
                        · {cost.supplyCost}{t.unitShort.supply}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {hud.selectedBuilding.trainableUnits.length > 0 && hud.supplyUsed >= hud.supplyCap && (
              <div className="text-[10px] text-[#f0938c] truncate">{t.supplyFullHint}</div>
            )}

            {buildingUpgrades.length > 0 && (
              <div className={`grid gap-1.5 ${buildingUpgrades.length === 2 ? 'grid-cols-2' : 'grid-cols-1'}`}>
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
                      tabIndex={-1}
                      disabled={!canResearch}
                      title={upLoc?.desc}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        audioEngine.playWoodLatch();
                        onResearchUpgrade(upId);
                      }}
                      className={`slavic-inset min-h-[42px] px-2.5 py-1.5 text-left transition-colors cursor-pointer ${
                        canResearch ? 'hover:border-[#7de2f4]' : 'opacity-50 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 text-[11px] leading-tight font-semibold text-[#9fe4ff]">
                        <span className="truncate">{upLoc?.name ?? upId}</span>
                        <span className="font-mono-num text-[10px] text-[#f2d085] shrink-0">
                          {maxed ? t.maxedLabel : `${t.lvlShort} ${curLvl}/${def.maxLevel}`}
                        </span>
                      </div>
                      <div className="font-mono-num text-[10px] text-[#b7aea0] mt-0.5 truncate">
                        {maxed
                          ? upLoc?.desc
                          : `${cost.gold}${t.unitShort.gold} · ${cost.wood}${t.unitShort.wood}`}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {hud.selectedBuilding.kind === 'detinets' && (
              <div className="space-y-1 pt-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] uppercase tracking-wider text-[#7be8a2]">{t.buildMenuLabel}</span>
                  {!hud.selectedBuilding.underConstruction && (
                    <button
                      type="button"
                      data-testid="hud-rally-btn"
                      tabIndex={-1}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        audioEngine.playMechClick();
                        onSetCommandMode('rally');
                      }}
                      className="px-2 py-0.5 text-[10px] font-semibold text-[#f2d085] border border-[rgba(216,161,70,0.45)] hover:bg-[#2a231c] cursor-pointer"
                    >
                      {t.rallyBtn}
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {BUILD_OPTIONS.map((bKind) => {
                    const bs = BUILDING_STATS[bKind];
                    const stoneCost = bs.stoneCost ?? 0;
                    const canAfford =
                      hud.gold >= bs.goldCost && hud.wood >= bs.woodCost && hud.stone >= stoneCost;
                    const bLoc = t.buildings[bKind];
                    return (
                      <button
                        key={`keep-build-${bKind}`}
                        type="button"
                        data-testid={`hud-keep-build-${bKind}`}
                        tabIndex={-1}
                        disabled={!canAfford}
                        onClick={(e) => {
                          e.currentTarget.blur();
                          audioEngine.playWoodLatch();
                          onStartBuildMode(bKind);
                        }}
                        className={`slavic-inset min-h-[40px] px-2 py-1 text-left cursor-pointer ${
                          canAfford ? 'hover:border-[#56b858]' : 'opacity-45 cursor-not-allowed'
                        }`}
                      >
                        <div className="text-[10px] font-semibold text-[#7be8a2] truncate">
                          {bLoc?.name ?? bs.name}
                        </div>
                        <div className="font-mono-num text-[9px] text-[#b7aea0] mt-0.5">
                          {bs.goldCost}{t.unitShort.gold} · {bs.woodCost}{t.unitShort.wood}
                          {stoneCost > 0 ? ` · ${stoneCost}К` : ''}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {(hud.selectedBuilding.kind === 'kazarma' ||
              hud.selectedBuilding.kind === 'kapishche' ||
              hud.selectedBuilding.kind === 'trapeznaya') &&
              !hud.selectedBuilding.underConstruction && (
                <div className="flex items-center justify-between gap-1.5 pt-0.5 flex-wrap">
                  {hud.selectedBuilding.kind === 'trapeznaya' && (
                    <div className="flex items-center gap-1">
                      {(['gold', 'wood', 'provisions', 'build'] as WorkerRole[]).map((role) => {
                        const active = (hud.selectedBuilding?.rallyRole ?? 'gold') === role;
                        const label = role === 'gold' ? 'Злато' : role === 'wood' ? 'Лес' : role === 'provisions' ? 'Еда' : 'Строй';
                        return (
                          <button
                            key={role}
                            type="button"
                            tabIndex={-1}
                            onClick={(e) => {
                              e.currentTarget.blur();
                              audioEngine.playMechClick();
                              onCycleRallyRole?.(role);
                            }}
                            className={`px-1.5 py-0.5 text-[9.5px] font-semibold cursor-pointer ${
                              active ? 'slavic-metal-plate-active' : 'slavic-metal-plate'
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  <button
                    type="button"
                    data-testid="hud-rally-btn"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      audioEngine.playMechClick();
                      onSetCommandMode('rally');
                    }}
                    className="slavic-inset min-h-[30px] px-2.5 py-1 text-[10px] font-semibold text-[#f2d085] hover:border-[#d8a146] cursor-pointer ml-auto"
                  >
                    {t.rallyBtn}
                  </button>
                </div>
              )}
          </div>
        ) : (
          <div className="space-y-2">
            {/* Squad Formations: 5 Compact Beveled Metallic Plates Above Abilities */}
            <div className="grid grid-cols-5 gap-1" role="group" aria-label={t.formationLabel}>
              {(['line', 'wedge', 'box', 'schiltrom', 'schip'] as FormationKind[]).map((f) => {
                const active = hud.formation === f;
                return (
                  <button
                    key={f}
                    type="button"
                    data-testid={`hud-formation-${f}`}
                    aria-pressed={active}
                    tabIndex={-1}
                    title={t.formations[f]}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      audioEngine.playMechClick();
                      onSetFormation(f);
                    }}
                    className={`min-h-[26px] px-1 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.06em] truncate cursor-pointer ${
                      active ? 'slavic-metal-plate-active' : 'slavic-metal-plate'
                    }`}
                  >
                    {t.formations[f]}
                  </button>
                );
              })}
            </div>

            {hasWorkerSelected ? (
              <div className="space-y-1.5">
                <div className="flex items-center gap-1">
                  {(['gold', 'wood', 'provisions', 'build'] as WorkerRole[]).map((role) => {
                    const active = primaryUnit?.workerRole === role;
                    const label = role === 'gold' ? 'Ватто' : role === 'wood' ? 'Лес' : role === 'provisions' ? 'Еда' : 'Строй';
                    return (
                      <button
                        key={role}
                        type="button"
                        tabIndex={-1}
                        onClick={(e) => {
                          e.currentTarget.blur();
                          audioEngine.playMechClick();
                          onSetWorkerRole?.(role);
                        }}
                        className={`flex-1 min-h-[24px] px-1 text-[9.5px] font-semibold cursor-pointer truncate ${
                          active ? 'slavic-metal-plate-active' : 'slavic-metal-plate'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      audioEngine.playMechClick();
                      onToggleAutoBuild?.();
                    }}
                    className={`min-h-[24px] px-1.5 text-[9.5px] font-semibold cursor-pointer shrink-0 ${
                      hud.autoBuild ? 'slavic-seal-active' : 'slavic-seal'
                    }`}
                  >
                    Авто
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      audioEngine.playMechClick();
                      onAutoDistributeWorkers?.();
                    }}
                    className="slavic-seal min-h-[24px] px-1.5 text-[9.5px] font-semibold text-[#e8d5b3] cursor-pointer shrink-0"
                  >
                    Баланс
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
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
                        tabIndex={-1}
                        disabled={!canAfford}
                        onClick={(e) => {
                          e.currentTarget.blur();
                          audioEngine.playWoodLatch();
                          onStartBuildMode(bKind);
                        }}
                        className={`slavic-stone-tile min-h-[42px] px-2 py-1 text-left cursor-pointer ${
                          canAfford ? '' : 'opacity-45 cursor-not-allowed'
                        }`}
                      >
                        <div className="text-[10px] font-semibold text-[#96d19a] truncate">
                          {bLoc?.name ?? bs.name}
                        </div>
                        <div className="font-mono-num text-[9px] text-[#baa684] mt-0.5">
                          {bs.goldCost}{t.unitShort.gold} · {bs.woodCost}{t.unitShort.wood}
                          {stoneCost > 0 ? ` · ${stoneCost}К` : ''}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* 3 Circular Wood/Bronze Ability Medallions ([Q][F][E]) + Molten-Metal Perun's Wrath */
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <div className="flex items-center gap-2.5">
                  {activeAbilities.map((ab, idx) => {
                    const ready = ab.remainingCooldown <= 0 && activeHeroAlive;
                    const abLoc = t.abilities[ab.id];
                    const isAuto = Boolean(ab.autocast);
                    const keyLabel = abilityHotkeys[idx];
                    return (
                      <div key={ab.id} className="relative group/ab flex items-center justify-center">
                        <button
                          type="button"
                          data-testid={`hud-ability-${ab.id}`}
                          tabIndex={-1}
                          disabled={!ready}
                          aria-label={`${abLoc?.name ?? ab.name} [${keyLabel}]`}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            audioEngine.playMechClick();
                            onToggleAutocast(ab.id);
                          }}
                          onClick={(e) => {
                            e.currentTarget.blur();
                            audioEngine.playWoodLatch();
                            onCastAbility(ab.id);
                          }}
                          className={`slavic-wood-medallion relative w-14 h-14 flex flex-col items-center justify-center cursor-pointer ${
                            isAuto ? 'slavic-wood-medallion-auto' : ''
                          } ${ready ? '' : 'opacity-65 cursor-not-allowed'}`}
                        >
                          <AbilityGlyph id={ab.id} className="w-6 h-6 -mt-1" />
                          <span className="font-mono-num text-[9px] font-bold text-[#83b7d1] leading-none mt-0.5">
                            {ab.manaCost}
                          </span>
                          {ab.remainingCooldown > 0 && (
                            <span className="absolute inset-0 rounded-full bg-black/70 flex items-center justify-center font-mono-num text-[11px] font-bold text-[#f2be5c]">
                              {ab.remainingCooldown.toFixed(1)}{t.unitShort.sec}
                            </span>
                          )}
                        </button>

                        {/* Metallic Corner Keybind Badge [Q], [F], [E] */}
                        <span className="slavic-keybind-chip pointer-events-none absolute -top-1 -left-1 px-1 py-[2px] text-[9px]">
                          [{keyLabel}]
                        </span>

                        {/* Compact Autocast Stud (Bottom-Right Corner) */}
                        <button
                          type="button"
                          data-testid={`hud-ability-auto-${ab.id}`}
                          aria-pressed={isAuto}
                          aria-label={`${t.autocastLabel}: ${abLoc?.name ?? ab.name}`}
                          tabIndex={-1}
                          onClick={(e) => {
                            e.stopPropagation();
                            e.currentTarget.blur();
                            audioEngine.playMechClick();
                            onToggleAutocast(ab.id);
                          }}
                          className={`absolute -bottom-0.5 -right-0.5 px-1 py-[1px] text-[8px] font-bold uppercase tracking-tight rounded-sm cursor-pointer border ${
                            isAuto
                              ? 'bg-[#6b481b] text-[#fae09e] border-[#d4a250]'
                              : 'bg-[#1c1611] text-[#a7987c] border-[#5b472d] hover:border-[#b58946]'
                          }`}
                        >
                          {t.autocastLabel}
                        </button>

                        {/* Parchment/Leather Hover Tooltip with Full Name, Mana, Cooldown & Description */}
                        <div
                          role="tooltip"
                          data-testid={`hud-ability-tooltip-${ab.id}`}
                          className="slavic-tooltip pointer-events-none opacity-0 group-hover/ab:opacity-100 group-focus-within/ab:opacity-100 transition-opacity duration-150 absolute bottom-full left-1/2 -translate-x-1/2 mb-2.5 w-52 px-2.5 py-2 z-40"
                        >
                          <div className="flex items-center justify-between gap-2 border-b border-[#6b4822]/40 pb-1">
                            <span className="font-display text-[11px] font-bold text-[#3b1c12] leading-tight">
                              {abLoc?.name ?? ab.name}
                            </span>
                            <span className="font-mono-num text-[9px] font-bold text-[#5a3b1a] shrink-0">
                              [{keyLabel}]
                            </span>
                          </div>
                          <p className="text-[10.5px] leading-snug text-[#2f1c0e] mt-1">
                            {abLoc?.desc ?? ab.description}
                          </p>
                          <div className="flex items-center justify-between gap-2 mt-1.5 font-mono-num text-[9.5px] font-bold text-[#593518]">
                            <span>MP: {ab.manaCost}</span>
                            <span>
                              CD: {ab.cooldown}{t.unitShort.sec}
                              {ab.remainingCooldown > 0
                                ? ` (${ab.remainingCooldown.toFixed(1)}${t.unitShort.sec})`
                                : ''}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Molten-Metal Crimson Ultimate: PERUN'S WRATH [Space] */}
                <div className="relative group/wrath shrink-0">
                  <button
                    type="button"
                    data-testid="hud-jump-btn"
                    tabIndex={-1}
                    disabled={hud.heroHp <= 0 || hud.heroJumpCooldown > 0}
                    aria-label={`${t.ultimateWrath} [${formatKeyCode(kb.heroJump)}]`}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      audioEngine.playMechClick();
                      onSetCommandMode(hud.commandMode === 'jump' ? 'normal' : 'jump');
                    }}
                    className={`slavic-molten-metal relative w-[108px] min-h-[56px] px-2 py-1.5 flex flex-col items-center justify-center cursor-pointer ${
                      hud.commandMode === 'jump' ? 'ring-1 ring-[#e89f54] border-[#e29f54]' : ''
                    } ${hud.heroHp <= 0 || hud.heroJumpCooldown > 0 ? 'opacity-60 cursor-not-allowed' : ''}`}
                  >
                    {hud.heroJumpCooldown > 0 ? (
                      <span className="font-mono-num text-xs font-bold text-[#fae0b4]">
                        {hud.heroJumpCooldown.toFixed(1)}{t.unitShort.sec}
                      </span>
                    ) : (
                      <span className="font-display text-[10px] leading-[1.08] font-bold uppercase tracking-[0.04em] text-[#fae7c4] text-center">
                        {t.ultimateWrath}
                      </span>
                    )}
                  </button>
                  <span className="slavic-keybind-chip pointer-events-none absolute -top-1 -right-1 px-1 py-[2px] text-[8.5px]">
                    [{formatKeyCode(kb.heroJump)}]
                  </span>
                  <div
                    role="tooltip"
                    className="slavic-tooltip pointer-events-none opacity-0 group-hover/wrath:opacity-100 transition-opacity duration-150 absolute bottom-full right-0 mb-2.5 w-48 px-2.5 py-2 z-40"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-[#6b4822]/40 pb-1">
                      <span className="font-display text-[11px] font-bold text-[#4a180e]">
                        {t.ultimateWrath}
                      </span>
                      <span className="font-mono-num text-[9px] font-bold text-[#5a3b1a]">
                        [{formatKeyCode(kb.heroJump)}]
                      </span>
                    </div>
                    <p className="text-[10.5px] leading-snug text-[#2f1c0e] mt-1">{t.wrathDesc}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Slim Metallic Tactical Order Plates: Move [N], Attack [X], Stop [V] */}
            <div className="grid grid-cols-3 gap-1.5 pt-0.5">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  audioEngine.playMechClick();
                  onSetCommandMode('move');
                }}
                className={`min-h-[28px] px-2 py-0.5 text-[10px] font-semibold cursor-pointer flex items-center justify-center gap-1.5 ${
                  hud.commandMode === 'move' ? 'slavic-metal-plate-active' : 'slavic-metal-plate'
                }`}
              >
                <span>{t.cmdMove}</span>
                <span className="font-mono-num text-[9px] text-[#baa684]">[{formatKeyCode(kb.cmdMove)}]</span>
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  audioEngine.playMechClick();
                  onSetCommandMode('attack');
                }}
                className={`min-h-[28px] px-2 py-0.5 text-[10px] font-semibold cursor-pointer flex items-center justify-center gap-1.5 ${
                  hud.commandMode === 'attack'
                    ? 'slavic-metal-plate-active text-[#f4b0a5] border-[#b44b3c]'
                    : 'slavic-metal-plate text-[#df9e95]'
                }`}
              >
                <span>{t.cmdAttack}</span>
                <span className="font-mono-num text-[9px] text-[#c78a82]">[{formatKeyCode(kb.cmdAttack)}]</span>
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  audioEngine.playMechClick();
                  onStopSelected();
                }}
                className="slavic-metal-plate min-h-[28px] px-2 py-0.5 text-[10px] font-semibold cursor-pointer flex items-center justify-center gap-1.5"
              >
                <span>{t.cmdStop}</span>
                <span className="font-mono-num text-[9px] text-[#baa684]">[{formatKeyCode(kb.cmdStop)}]</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </footer>
  );
});
