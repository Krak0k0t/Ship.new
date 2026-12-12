import { enforceCrazyGamesSitelock } from './game/sitelock';

declare const __CRAZYGAMES_SITELOCK__: boolean;

if (typeof __CRAZYGAMES_SITELOCK__ !== 'undefined' && __CRAZYGAMES_SITELOCK__) {
  enforceCrazyGamesSitelock(window.location.hostname, document);
}

type ScreenOrientationWithLock = ScreenOrientation & {
  lock?: (orientation: string) => Promise<void>;
};

function installOrientationLockGuard(): void {
  if (typeof window === 'undefined') return;
  try {
    const orientationObj =
      typeof screen !== 'undefined'
        ? (screen.orientation as ScreenOrientationWithLock | undefined)
        : undefined;
    if (orientationObj && typeof orientationObj.lock === 'function') {
      const originalLock = orientationObj.lock.bind(orientationObj);
      const safeLock = (orientation: string): Promise<void> => {
        try {
          const current =
            typeof screen !== 'undefined'
              ? (screen.orientation as ScreenOrientationWithLock | undefined)
              : undefined;
          if (!current || !current.lock) {
            return Promise.resolve();
          }
          return Promise.resolve(originalLock(orientation)).catch((err: unknown) => {
            console.warn('[Orientation] screen.orientation.lock() unavailable:', err);
          });
        } catch (err) {
          console.warn('[Orientation] screen.orientation.lock() failed:', err);
          return Promise.resolve();
        }
      };

      const proto = Object.getPrototypeOf(orientationObj) as { lock?: unknown } | null;
      const ownDesc = Object.getOwnPropertyDescriptor(orientationObj, 'lock');
      const protoDesc = proto ? Object.getOwnPropertyDescriptor(proto, 'lock') : undefined;
      if (ownDesc?.configurable || ownDesc?.writable) {
        Object.defineProperty(orientationObj, 'lock', {
          configurable: true,
          writable: true,
          value: safeLock,
        });
      } else if (proto && (protoDesc?.configurable || protoDesc?.writable)) {
        Object.defineProperty(proto, 'lock', {
          configurable: true,
          writable: true,
          value: safeLock,
        });
      }
    }
  } catch (err) {
    console.warn('[Orientation] Could not wrap screen.orientation.lock():', err);
  }

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason as { name?: string; message?: string } | undefined;
    const msg = String(reason?.message ?? reason ?? '');
    if (reason?.name === 'NotSupportedError' && /orientation\.lock/i.test(msg)) {
      event.preventDefault();
      console.warn('[Orientation] Ignored unsupported screen.orientation.lock():', msg);
    }
  });
}

installOrientationLockGuard();

void import('./bootstrap').then(({ mountApp }) => {
  mountApp();
});
