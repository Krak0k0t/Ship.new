import React from 'react';
import { DesktopControls, type AdaptiveHudControlsProps } from './DesktopControls';
import { MobileControls } from './MobileControls';

export interface AdaptiveHudProps extends AdaptiveHudControlsProps {
  isMobile: boolean;
}

export const HUD: React.FC<AdaptiveHudProps> = React.memo(({ isMobile, ...props }) => {
  if (isMobile) {
    return (
      <div className="flex w-full justify-center">
        <MobileControls {...props} />
      </div>
    );
  }

  return (
    <>
      <div className="hidden w-full justify-center md:flex">
        <DesktopControls {...props} />
      </div>
      <div className="flex w-full justify-center md:hidden">
        <MobileControls {...props} />
      </div>
    </>
  );
});
