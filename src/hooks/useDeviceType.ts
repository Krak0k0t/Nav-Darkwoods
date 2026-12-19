import { useEffect, useState } from 'react';
import { classifyDeviceViewport } from '../game/uiState';

export interface DeviceTypeState {
  deviceType: 'mobile' | 'desktop';
  isMobile: boolean;
  isLandscape: boolean;
  isShortLandscape: boolean;
  width: number;
  height: number;
}

function readDeviceState(): DeviceTypeState {
  if (typeof window === 'undefined') {
    return {
      deviceType: 'desktop',
      isMobile: false,
      isLandscape: true,
      isShortLandscape: false,
      width: 1280,
      height: 720,
    };
  }
  const width = window.innerWidth;
  const height = window.innerHeight;
  const hasTouch = 'ontouchstart' in window || (navigator.maxTouchPoints ?? 0) > 0;
  const isCoarsePointer =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;
  const classified = classifyDeviceViewport(width, height, hasTouch, isCoarsePointer);
  return {
    ...classified,
    width,
    height,
  };
}

export function useDeviceType(): DeviceTypeState {
  const [device, setDevice] = useState<DeviceTypeState>(() => readDeviceState());

  useEffect(() => {
    const onResize = () => {
      setDevice((prev) => {
        const next = readDeviceState();
        if (
          prev.deviceType === next.deviceType &&
          prev.isMobile === next.isMobile &&
          prev.isLandscape === next.isLandscape &&
          prev.isShortLandscape === next.isShortLandscape &&
          prev.width === next.width &&
          prev.height === next.height
        ) {
          return prev;
        }
        return next;
      });
    };

    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, []);

  return device;
}
