import React from 'react';
import { DesktopControls, TacticalControlsProps } from './DesktopControls';
import { MobileControls } from './MobileControls';

export type { TacticalControlsProps };

interface HUDProps extends TacticalControlsProps {
  isMobile: boolean;
}

export const HUD: React.FC<HUDProps> = React.memo(({ isMobile, ...props }) => {
  return isMobile ? <MobileControls {...props} /> : <DesktopControls {...props} />;
});
