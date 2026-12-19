import { useCallback, useEffect, useRef, useState } from 'react';

export interface AutoHideControls {
  isVisible: boolean;
  trigger: () => void;
  hide: () => void;
}

/**
 * Shows an ephemeral HUD panel (e.g., tactical sigil strip) and fades it out
 * after `delayMs` (default 1500ms) of inactivity.
 */
export function useAutoHide(delayMs = 1500): AutoHideControls {
  const [isVisible, setIsVisible] = useState(false);
  const timerRef = useRef<number | null>(null);

  const clearExistingTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const hide = useCallback(() => {
    clearExistingTimer();
    setIsVisible(false);
  }, [clearExistingTimer]);

  const trigger = useCallback(() => {
    clearExistingTimer();
    setIsVisible(true);
    timerRef.current = window.setTimeout(() => {
      setIsVisible(false);
      timerRef.current = null;
    }, delayMs);
  }, [clearExistingTimer, delayMs]);

  useEffect(() => clearExistingTimer, [clearExistingTimer]);

  return { isVisible, trigger, hide };
}
