import React, { useEffect, useRef, useState } from 'react';

export interface SilkBarProps {
  /** Current Hero vitality or spirit value */
  silk: number;
  /** Maximum Hero vitality or spirit scale (defaults to 720 for Voivode HP, supports any max) */
  maxSilk?: number;
  /** Remaining ready ward/ability charges (0..3) rendered as 3 sacred composure drops */
  composure: number;
  label?: string;
  composureLabel?: string;
}

const COMPOSURE_INDICES = [0, 1, 2] as const;

export const SilkBar: React.FC<SilkBarProps> = React.memo(({
  silk,
  maxSilk = 720,
  composure,
  label,
  composureLabel = 'Ward',
}) => {
  const prevSilkRef = useRef<number>(silk);
  const [shaking, setShaking] = useState(false);

  useEffect(() => {
    if (silk < prevSilkRef.current) {
      setShaking(true);
      const t = window.setTimeout(() => setShaking(false), 280);
      prevSilkRef.current = silk;
      return () => window.clearTimeout(t);
    }
    prevSilkRef.current = silk;
  }, [silk]);

  const pct = Math.max(0, Math.min(100, (silk / Math.max(1, maxSilk)) * 100));
  const clampedComposure = Math.max(0, Math.min(3, Math.round(composure)));

  return (
    <div
      data-testid="hud-silk-bar"
      className={`space-y-1.5 ${shaking ? 'slavic-damage-shake' : ''}`}
    >
      <div className="flex items-center justify-between gap-2 text-[11px]">
        {label && (
          <span className="font-display text-[#f2d085] tracking-wide drop-shadow-md hud-text-shadow truncate">
            {label}
          </span>
        )}
        {/* 3 Sacred Ward / Composure Drops */}
        <div
          className="flex items-center gap-1 shrink-0"
          aria-label={`${composureLabel}: ${clampedComposure}/3`}
          title={`${composureLabel}: ${clampedComposure}/3`}
        >
          {COMPOSURE_INDICES.map((idx) => {
            const active = idx < clampedComposure;
            return (
              <svg
                key={idx}
                viewBox="0 0 20 20"
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  active ? 'text-[#67adc4] scale-100' : 'text-[#5b4d38] opacity-45 scale-90'
                }`}
                aria-hidden="true"
              >
                <path
                  d="M10 2.5C10 2.5 4.5 9 4.5 13a5.5 5.5 0 0 0 11 0C15.5 9 10 2.5 10 2.5z"
                  fill={active ? 'currentColor' : 'none'}
                  fillOpacity={active ? 0.78 : 0}
                  stroke="currentColor"
                  strokeWidth="1.6"
                />
              </svg>
            );
          })}
        </div>
      </div>

      {/* Deep carved blood groove */}
      <div className="h-3 slavic-blood-groove relative overflow-hidden">
        <div
          className="h-full slavic-blood-fill transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
        <span className="absolute inset-0 flex items-center justify-center font-mono-num text-[9px] leading-none text-[#e9d7bb] drop-shadow-md hud-text-shadow">
          {Math.round(silk)} / {Math.round(maxSilk)}
        </span>
      </div>
    </div>
  );
});

interface QuestTrackerProps {
  text: string;
  progressText?: string;
}

export const QuestTracker: React.FC<QuestTrackerProps> = React.memo(({ text, progressText }) => {
  const [displayed, setDisplayed] = useState(text);

  useEffect(() => {
    if (!text) {
      setDisplayed('');
      return;
    }
    let idx = 0;
    setDisplayed('');
    const interval = window.setInterval(() => {
      idx += 1;
      setDisplayed(text.slice(0, idx));
      if (idx >= text.length) {
        window.clearInterval(interval);
      }
    }, 22);
    return () => window.clearInterval(interval);
  }, [text]);

  return (
    <div className="flex items-baseline justify-between gap-2 text-xs tracking-wide drop-shadow-md hud-text-shadow">
      <span className="font-body font-semibold text-[#ecdcc0] truncate">{displayed}</span>
      {progressText && (
        <span className="font-mono-num text-[10px] font-bold text-[#f2d085] shrink-0">
          {progressText}
        </span>
      )}
    </div>
  );
});
