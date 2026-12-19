import React, { useEffect, useRef, useState } from 'react';
import { audioEngine } from '../game/audio';
import { getT } from '../game/i18n';
import { LanguageCode, TacticalPattern } from '../game/types';
import { computeSvgSectorPath, pickRadialSectorIndex } from '../game/uiState';

const PATTERN_ORDER: TacticalPattern[] = ['triangle', 'star', 'circle', 'decoy'];

const PatternGlyph: React.FC<{ pattern: TacticalPattern; className?: string }> = ({
  pattern,
  className = 'w-5 h-5',
}) => {
  if (pattern === 'triangle') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <polygon points="12,4 20,19 4,19" />
      </svg>
    );
  }
  if (pattern === 'star') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
        <polygon points="12,3 14.7,9.2 21,9.7 16.2,14 17.7,20.5 12,17 6.3,20.5 7.8,14 3,9.7 9.3,9.2" />
      </svg>
    );
  }
  if (pattern === 'circle') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="12" cy="12" r="7.5" />
        <circle cx="12" cy="12" r="2.5" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
      <path d="M12 3L19 12L12 21L5 12Z" />
      <circle cx="12" cy="12" r="2" fill="currentColor" />
    </svg>
  );
};

interface RadialMenuProps {
  language: LanguageCode;
  activePattern: TacticalPattern;
  enabled: boolean;
  onSelectPattern: (pattern: TacticalPattern) => void;
  onTriggerPattern: (pattern: TacticalPattern) => void;
}

/**
 * PC 4-sector SVG Radial Sigil Menu: opens on Tab keydown centered at current mouse coordinates,
 * previews the hovered sector via onSelectPattern, and triggers it on Tab keyup or sector click.
 */
export const RadialMenu: React.FC<RadialMenuProps> = ({
  language,
  activePattern,
  enabled,
  onSelectPattern,
  onTriggerPattern,
}) => {
  const t = getT(language);
  const [open, setOpen] = useState(false);
  const [center, setCenter] = useState<{ x: number; y: number }>({ x: 640, y: 360 });
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const pointerPosRef = useRef<{ x: number; y: number }>({ x: 640, y: 360 });
  const centerRef = useRef<{ x: number; y: number }>({ x: 640, y: 360 });
  const openRef = useRef(false);
  const hoveredRef = useRef<number | null>(null);
  const enabledRef = useRef(enabled);
  const activePatternRef = useRef(activePattern);
  const onSelectPatternRef = useRef(onSelectPattern);
  const onTriggerPatternRef = useRef(onTriggerPattern);

  enabledRef.current = enabled;
  activePatternRef.current = activePattern;
  onSelectPatternRef.current = onSelectPattern;
  onTriggerPatternRef.current = onTriggerPattern;

  useEffect(() => {
    const onPointerMove = (e: MouseEvent) => {
      pointerPosRef.current = { x: e.clientX, y: e.clientY };
      if (openRef.current) {
        const dx = e.clientX - centerRef.current.x;
        const dy = e.clientY - centerRef.current.y;
        const idx = pickRadialSectorIndex(dx, dy, 18);
        if (idx !== hoveredRef.current) {
          hoveredRef.current = idx;
          setHoveredIdx(idx);
          if (idx !== null) {
            onSelectPatternRef.current(PATTERN_ORDER[idx]);
          }
        }
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (!enabledRef.current) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      if (e.code === 'Tab' && !e.repeat) {
        e.preventDefault();
        const cx = Math.max(124, Math.min(window.innerWidth - 124, pointerPosRef.current.x));
        const cy = Math.max(124, Math.min(window.innerHeight - 124, pointerPosRef.current.y));
        centerRef.current = { x: cx, y: cy };
        setCenter({ x: cx, y: cy });
        hoveredRef.current = PATTERN_ORDER.indexOf(activePatternRef.current);
        setHoveredIdx(hoveredRef.current);
        openRef.current = true;
        setOpen(true);
        audioEngine.playMechClick();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Tab' && openRef.current) {
        e.preventDefault();
        openRef.current = false;
        setOpen(false);
        const chosen =
          hoveredRef.current !== null ? PATTERN_ORDER[hoveredRef.current] : activePatternRef.current;
        onTriggerPatternRef.current(chosen);
      }
    };

    window.addEventListener('mousemove', onPointerMove);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('mousemove', onPointerMove);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  if (!open || !enabled) return null;

  const size = 220;
  const half = size / 2;
  const sectors: Array<{ start: number; end: number; lx: number; ly: number }> = [
    { start: -135, end: -45, lx: half, ly: 42 },
    { start: -45, end: 45, lx: size - 42, ly: half },
    { start: 45, end: 135, lx: half, ly: size - 42 },
    { start: 135, end: 225, lx: 42, ly: half },
  ];

  const activeName =
    hoveredIdx !== null ? t.patterns[PATTERN_ORDER[hoveredIdx]].name : t.patterns[activePattern].name;

  return (
    <div
      data-testid="pc-radial-menu"
      className="fixed z-40 pointer-events-auto select-none"
      style={{
        left: center.x - half,
        top: center.y - half,
        width: size,
        height: size,
      }}
    >
      <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full drop-shadow-xl">
        {PATTERN_ORDER.map((pattern, idx) => {
          const sec = sectors[idx];
          const path = computeSvgSectorPath(half, half, 36, 98, sec.start, sec.end);
          const isHovered = hoveredIdx === idx;
          return (
            <g
              key={pattern}
              className="cursor-pointer"
              onMouseEnter={() => {
                hoveredRef.current = idx;
                setHoveredIdx(idx);
                onSelectPattern(pattern);
              }}
              onClick={() => {
                openRef.current = false;
                setOpen(false);
                onTriggerPattern(pattern);
              }}
            >
              <path
                d={path}
                fill={isHovered ? 'rgba(139, 40, 30, 0.94)' : 'rgba(22, 16, 11, 0.92)'}
                stroke={isHovered ? '#f2d085' : '#9c7840'}
                strokeWidth={isHovered ? 2.2 : 1.4}
              />
            </g>
          );
        })}
        <circle cx={half} cy={half} r="32" fill="#18110b" stroke="#c89645" strokeWidth="1.8" />
      </svg>

      {PATTERN_ORDER.map((pattern, idx) => {
        const sec = sectors[idx];
        const isHovered = hoveredIdx === idx;
        return (
          <button
            key={pattern}
            type="button"
            tabIndex={-1}
            aria-label={t.patterns[pattern].name}
            onClick={() => {
              openRef.current = false;
              setOpen(false);
              onTriggerPattern(pattern);
            }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 pointer-events-auto flex flex-col items-center justify-center cursor-pointer ${
              isHovered ? 'text-[#ffe6a6] scale-110' : 'text-[#d8c4a0]'
            } transition-transform`}
            style={{ left: sec.lx, top: sec.ly }}
          >
            <PatternGlyph pattern={pattern} className="w-5 h-5" />
            <span className="text-[9px] font-semibold leading-none mt-0.5 max-w-[54px] truncate hud-text-shadow">
              {idx + 1}
            </span>
          </button>
        );
      })}

      <div className="absolute inset-0 pointer-events-none flex items-center justify-center text-center px-4">
        <span className="font-display text-[9px] leading-tight text-[#f2d085] max-w-[56px] line-clamp-2">
          {activeName}
        </span>
      </div>
    </div>
  );
};

interface PatternAutoHideBarProps {
  language: LanguageCode;
  isVisible: boolean;
  selectedPattern: TacticalPattern;
  onSelectAndTrigger: (pattern: TacticalPattern) => void;
}

/**
 * Ephemeral horizontal tactical pattern bar shown for 1500ms on keys 1-4.
 * Fades cleanly with opacity-0 pointer-events-none transition-opacity duration-500.
 */
export const PatternAutoHideBar: React.FC<PatternAutoHideBarProps> = ({
  language,
  isVisible,
  selectedPattern,
  onSelectAndTrigger,
}) => {
  const t = getT(language);
  return (
    <div
      data-testid="pattern-autohide-bar"
      className={`fixed bottom-[168px] right-4 z-30 flex items-center gap-1.5 slavic-oak px-2 py-1.5 transition-opacity duration-500 ${
        isVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
    >
      {PATTERN_ORDER.map((pattern, idx) => {
        const active = selectedPattern === pattern;
        return (
          <button
            key={pattern}
            type="button"
            tabIndex={-1}
            title={`${t.patterns[pattern].name} — ${t.patterns[pattern].desc}`}
            onClick={(e) => {
              e.currentTarget.blur();
              audioEngine.playMechClick();
              onSelectAndTrigger(pattern);
            }}
            className={`min-h-[34px] px-2 py-1 flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer ${
              active ? 'slavic-seal-active' : 'slavic-seal'
            }`}
          >
            <PatternGlyph pattern={pattern} className="w-3.5 h-3.5 shrink-0" />
            <span className="whitespace-nowrap">
              [{idx + 1}] {t.patterns[pattern].name}
            </span>
          </button>
        );
      })}
    </div>
  );
};

interface MobilePatternSheetProps {
  language: LanguageCode;
  open: boolean;
  selectedPattern: TacticalPattern;
  onSelectPattern: (pattern: TacticalPattern) => void;
  onClose: () => void;
}

export const MobilePatternSheet: React.FC<MobilePatternSheetProps> = ({
  language,
  open,
  selectedPattern,
  onSelectPattern,
  onClose,
}) => {
  const t = getT(language);
  if (!open) return null;

  return (
    <div
      data-testid="mobile-pattern-sheet"
      className="fixed inset-x-3 bottom-[126px] z-40 slavic-leather p-2 space-y-1.5 pointer-events-auto"
    >
      <div className="flex items-center justify-between gap-2 pb-1 border-b border-[rgba(176,134,74,0.35)]">
        <span className="font-display text-xs uppercase tracking-wider text-[#f2d085]">
          {t.patternWheelLabel}
        </span>
        <button
          type="button"
          aria-label={t.close}
          onClick={onClose}
          className="slavic-seal min-w-[24px] min-h-[24px] text-[11px] cursor-pointer"
        >
          ✕
        </button>
      </div>
      <div className="grid grid-cols-2 gap-1">
        {PATTERN_ORDER.map((pattern) => {
          const active = selectedPattern === pattern;
          return (
            <button
              key={pattern}
              type="button"
              onClick={() => {
                audioEngine.playWoodLatch();
                onSelectPattern(pattern);
                onClose();
              }}
              className={`min-h-[34px] px-2 py-1 flex items-center gap-1.5 text-left cursor-pointer ${
                active ? 'slavic-seal-active' : 'slavic-seal'
              }`}
            >
              <PatternGlyph pattern={pattern} className="w-3.5 h-3.5 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block text-[11px] font-bold truncate leading-tight">{t.patterns[pattern].name}</span>
                <span className="block text-[9px] text-[#cbb898] truncate leading-tight">{t.patterns[pattern].desc}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
