import { useEffect, useState } from 'react';
import { computeDeviceIsMobile } from '../game/uiEffects';

const MOBILE_UA_REGEX = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i;

function detectIsMobile(): boolean {
  if (typeof window === 'undefined') return false;

  const hasTouch =
    'ontouchstart' in window ||
    (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0);

  const hasCoarsePointer =
    typeof window.matchMedia === 'function' &&
    (window.matchMedia('(pointer: coarse)').matches ||
      window.matchMedia('(any-pointer: coarse)').matches);

  const hasMobileUserAgent =
    typeof navigator !== 'undefined' &&
    (MOBILE_UA_REGEX.test(navigator.userAgent || '') ||
      Boolean((navigator as Navigator & { userAgentData?: { mobile?: boolean } }).userAgentData?.mobile));

  const viewportWidth = window.visualViewport?.width
    ? Math.min(window.innerWidth, Math.round(window.visualViewport.width))
    : window.innerWidth;
  const viewportHeight = window.visualViewport?.height
    ? Math.min(window.innerHeight, Math.round(window.visualViewport.height))
    : window.innerHeight;

  return computeDeviceIsMobile(viewportWidth, hasTouch, {
    viewportHeight,
    hasCoarsePointer,
    hasMobileUserAgent,
  });
}

export function useDeviceType(): { isMobile: boolean } {
  const [isMobile, setIsMobile] = useState<boolean>(() => detectIsMobile());

  useEffect(() => {
    const handleChange = () => {
      setIsMobile(detectIsMobile());
    };
    handleChange();
    window.addEventListener('resize', handleChange);
    window.addEventListener('orientationchange', handleChange);
    window.visualViewport?.addEventListener('resize', handleChange);

    const coarseMq =
      typeof window.matchMedia === 'function' ? window.matchMedia('(pointer: coarse)') : null;
    coarseMq?.addEventListener?.('change', handleChange);

    return () => {
      window.removeEventListener('resize', handleChange);
      window.removeEventListener('orientationchange', handleChange);
      window.visualViewport?.removeEventListener('resize', handleChange);
      coarseMq?.removeEventListener?.('change', handleChange);
    };
  }, []);

  return { isMobile };
}
