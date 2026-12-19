import React, { useRef, useState } from 'react';
import { clampStickDelta } from '../game/uiState';

interface VirtualThumbStickProps {
  ariaLabel: string;
  compact?: boolean;
  onChange: (dx: number, dy: number) => void;
}

export const VirtualThumbStick: React.FC<VirtualThumbStickProps> = ({
  ariaLabel,
  compact = false,
  onChange,
}) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [engaged, setEngaged] = useState(false);

  const maxRadius = compact ? 28 : 34;

  const updateFromClient = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const res = clampStickDelta(clientX - cx, clientY - cy, maxRadius);
    setKnobOffset({ x: res.knobX, y: res.knobY });
    onChange(res.normX, res.normY);
  };

  const resetStick = () => {
    activePointerId.current = null;
    setEngaged(false);
    setKnobOffset({ x: 0, y: 0 });
    onChange(0, 0);
  };

  return (
    <div
      ref={baseRef}
      role="application"
      aria-label={ariaLabel}
      data-testid="mobile-virtual-stick"
      onPointerDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
        activePointerId.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        setEngaged(true);
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (activePointerId.current !== e.pointerId) return;
        e.preventDefault();
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (activePointerId.current !== e.pointerId) return;
        e.preventDefault();
        resetStick();
      }}
      onPointerCancel={(e) => {
        if (activePointerId.current !== e.pointerId) return;
        resetStick();
      }}
      className={`pointer-events-auto relative touch-none select-none rounded-full flex items-center justify-center transition-colors ${
        compact ? 'w-[76px] h-[76px]' : 'w-[88px] h-[88px]'
      }`}
      style={{
        background: engaged
          ? 'radial-gradient(circle, rgba(46,33,20,0.86) 0%, rgba(22,15,9,0.9) 70%, rgba(12,8,5,0.92) 100%)'
          : 'radial-gradient(circle, rgba(34,24,15,0.72) 0%, rgba(18,12,8,0.78) 76%, rgba(10,7,4,0.82) 100%)',
        border: engaged ? '1.5px solid rgba(220,170,84,0.82)' : '1.5px solid rgba(154,116,64,0.58)',
        boxShadow: 'inset 0 2px 10px rgba(0,0,0,0.85), 0 6px 18px rgba(0,0,0,0.65)',
      }}
    >
      {/* Carved compass tick marks */}
      <svg viewBox="0 0 80 80" className="absolute inset-1.5 w-[calc(100%-12px)] h-[calc(100%-12px)] pointer-events-none opacity-55" aria-hidden="true">
        <circle cx="40" cy="40" r="34" fill="none" stroke="rgba(214,168,88,0.4)" strokeWidth="1" strokeDasharray="4 6" />
        <polygon points="40,4 43,10 37,10" fill="#d8a146" />
        <polygon points="40,76 43,70 37,70" fill="#8b6b3e" />
        <polygon points="4,40 10,43 10,37" fill="#8b6b3e" />
        <polygon points="76,40 70,43 70,37" fill="#8b6b3e" />
      </svg>

      {/* Movable carved bronze & amber thumb puck */}
      <div
        className={`pointer-events-none rounded-full flex items-center justify-center transition-transform ${
          engaged ? 'duration-0' : 'duration-150 ease-out'
        } ${compact ? 'w-8 h-8' : 'w-9 h-9'}`}
        style={{
          transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
          background: 'radial-gradient(circle at 35% 30%, #e5be72 0%, #9b6b2c 55%, #4a2e14 100%)',
          border: '1.5px solid #f0d08c',
          boxShadow: '0 3px 10px rgba(0,0,0,0.75), inset 0 1px 2px rgba(255,244,210,0.55)',
        }}
      >
        <span className="w-2 h-2 rounded-full bg-[#24160a]/80" />
      </div>
    </div>
  );
};
