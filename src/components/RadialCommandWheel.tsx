import React, { useState } from 'react';
import { audioEngine } from '../game/audio';
import { getT } from '../game/i18n';
import { computeRadialWheelPositions } from '../game/uiState';
import { AbilityId, AbilityState, CommandMode, LanguageCode } from '../game/types';

interface RadialCommandWheelProps {
  language: LanguageCode;
  commandMode: CommandMode;
  abilities: AbilityState[];
  activeHeroAlive: boolean;
  heroAlive: boolean;
  heroJumpCooldown: number;
  compact?: boolean;
  onCastAbility: (id: AbilityId) => void;
  onSetCommandMode: (mode: CommandMode) => void;
}

export const RadialCommandWheel: React.FC<RadialCommandWheelProps> = ({
  language,
  commandMode,
  abilities,
  activeHeroAlive,
  heroAlive,
  heroJumpCooldown,
  compact = false,
  onCastAbility,
  onSetCommandMode,
}) => {
  const t = getT(language);
  const [open, setOpen] = useState(false);

  const items = [
    {
      id: 'jump',
      label: t.cmdJump,
      short: heroJumpCooldown > 0 ? `${heroJumpCooldown.toFixed(0)}${t.unitShort.sec}` : '⚡',
      active: commandMode === 'jump',
      disabled: !heroAlive || heroJumpCooldown > 0,
      testId: 'hud-jump-btn',
      onPress: () => {
        onSetCommandMode(commandMode === 'jump' ? 'normal' : 'jump');
        setOpen(false);
      },
    },
    {
      id: 'attack',
      label: t.cmdAttack,
      short: '⚔',
      active: commandMode === 'attack',
      disabled: false,
      testId: 'mobile-wheel-attack',
      onPress: () => {
        onSetCommandMode(commandMode === 'attack' ? 'normal' : 'attack');
        setOpen(false);
      },
    },
    {
      id: 'move',
      label: t.cmdMove,
      short: '➤',
      active: commandMode === 'move',
      disabled: false,
      testId: 'mobile-wheel-move',
      onPress: () => {
        onSetCommandMode(commandMode === 'move' ? 'normal' : 'move');
        setOpen(false);
      },
    },
    ...abilities.map((ab, idx) => {
      const ready = ab.remainingCooldown <= 0 && activeHeroAlive;
      const abLoc = t.abilities[ab.id];
      const rune =
        ab.id === 'thunder_clap'
          ? '⚡'
          : ab.id === 'war_cry'
            ? '📯'
            : ab.id === 'sunfire'
              ? '☀'
              : ab.id === 'frost_nova'
                ? '❄'
                : ab.id === 'summon_wolf'
                  ? '🐺'
                  : '✦';
      return {
        id: ab.id,
        label: abLoc?.name ?? ab.name,
        short: ab.remainingCooldown > 0 ? `${ab.remainingCooldown.toFixed(0)}${t.unitShort.sec}` : `${rune}${idx + 1}`,
        active: false,
        disabled: !ready,
        testId: `hud-ability-${ab.id}`,
        onPress: () => {
          onCastAbility(ab.id);
          setOpen(false);
        },
      };
    }),
  ];

  // Fan along an up-left arc (-184deg to -96deg) so all nodes remain strictly inside the right viewport edge
  const radiusPx = compact ? 88 : 98;
  const positions = computeRadialWheelPositions(items.length, radiusPx, -184, -96);

  return (
    <div className="relative pointer-events-auto">
      {/* Radial fanned nodes */}
      {items.map((item, idx) => {
        const pos = positions[idx] ?? { dx: 0, dy: 0 };
        return (
          <button
            key={item.id}
            type="button"
            data-testid={item.testId}
            disabled={open ? item.disabled : true}
            aria-hidden={!open}
            aria-label={item.label}
            title={item.label}
            tabIndex={-1}
            onClick={(e) => {
              e.stopPropagation();
              audioEngine.playWoodLatch();
              item.onPress();
            }}
            style={{
              transform: open
                ? `translate(${pos.dx}px, ${pos.dy}px) scale(1)`
                : 'translate(0px, 0px) scale(0.35)',
            }}
            className={`absolute top-1/2 left-1/2 -ml-6 -mt-6 w-12 h-12 rounded-full flex flex-col items-center justify-center text-[10px] font-bold transition-all duration-200 ease-out cursor-pointer shadow-lg ${
              open ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
            } ${
              item.active
                ? 'slavic-seal-active ring-1 ring-[#f2d085]'
                : item.disabled
                  ? 'slavic-seal opacity-45 cursor-not-allowed'
                  : 'slavic-organic-node text-[#f2d085]'
            }`}
          >
            <span className="leading-none text-[12px]">{item.short}</span>
            <span className="leading-none text-[8px] text-[#d6c5a7] max-w-[42px] truncate mt-0.5">
              {item.label}
            </span>
          </button>
        );
      })}

      {/* Central Carved Rune Wheel Toggle Button */}
      <button
        type="button"
        data-testid="mobile-radial-toggle"
        aria-expanded={open}
        aria-label={`${t.cmdAttack} / ${t.cmdMove}`}
        title={`${t.cmdAttack} / ${t.cmdMove}`}
        tabIndex={-1}
        onClick={(e) => {
          e.stopPropagation();
          audioEngine.playWoodLatch();
          setOpen((prev) => !prev);
        }}
        className={`relative z-10 rounded-full flex items-center justify-center transition-transform duration-150 cursor-pointer ${
          compact ? 'w-11 h-11' : 'w-12 h-12'
        } ${open ? 'slavic-seal-active rotate-45' : 'slavic-organic-node text-[#f0cf88]'}`}
      >
        <svg viewBox="0 0 28 28" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <circle cx="14" cy="14" r="9.5" />
          <circle cx="14" cy="14" r="3" fill="currentColor" />
          <line x1="14" y1="2.5" x2="14" y2="7.5" />
          <line x1="14" y1="20.5" x2="14" y2="25.5" />
          <line x1="2.5" y1="14" x2="7.5" y2="14" />
          <line x1="20.5" y1="14" x2="25.5" y2="14" />
        </svg>
      </button>
    </div>
  );
};
