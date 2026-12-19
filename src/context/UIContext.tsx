import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { TacticalPattern } from '../game/types';
import { clampUiScale } from '../game/uiState';

export interface UIContextValue {
  uiScale: number;
  isHighContrast: boolean;
  selectedPattern: TacticalPattern;
  setUiScale: (scale: number) => void;
  setIsHighContrast: (enabled: boolean) => void;
  setSelectedPattern: (pattern: TacticalPattern) => void;
}

const UIContext = createContext<UIContextValue | null>(null);

interface UIProviderProps {
  initialScale?: number;
  initialHighContrast?: boolean;
  children: React.ReactNode;
}

export const UIProvider: React.FC<UIProviderProps> = ({
  initialScale = 1,
  initialHighContrast = false,
  children,
}) => {
  const [uiScale, setUiScaleState] = useState<number>(() => clampUiScale(initialScale));
  const [isHighContrast, setIsHighContrast] = useState<boolean>(initialHighContrast);
  const [selectedPattern, setSelectedPattern] = useState<TacticalPattern>('triangle');

  // Sync High Contrast Mode class directly to document.body
  useEffect(() => {
    document.body.classList.toggle('high-contrast', isHighContrast);
    return () => {
      document.body.classList.remove('high-contrast');
    };
  }, [isHighContrast]);

  const value = useMemo<UIContextValue>(
    () => ({
      uiScale,
      isHighContrast,
      selectedPattern,
      setUiScale: (scale: number) => setUiScaleState(clampUiScale(scale)),
      setIsHighContrast,
      setSelectedPattern,
    }),
    [uiScale, isHighContrast, selectedPattern],
  );

  return <UIContext.Provider value={value}>{children}</UIContext.Provider>;
};

export function useUIContext(): UIContextValue {
  const ctx = useContext(UIContext);
  if (!ctx) {
    throw new Error('useUIContext must be used inside UIProvider');
  }
  return ctx;
}
