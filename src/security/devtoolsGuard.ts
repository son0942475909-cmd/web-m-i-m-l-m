import {
  shouldBlockDevtools,
  type ClientSecurityEnv,
} from '../utils/clientSecurity';
import { hideShield, showShield } from './shield';

export interface DevtoolsGuardOptions {
  isInternalView: boolean;
  env?: ClientSecurityEnv;
}

function isTouchOrMobileEnvironment(): boolean {
  if (typeof window === 'undefined') return false;
  if (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0) {
    if (window.innerWidth < 1024) return true;
  }
  if (typeof window.matchMedia === 'function') {
    if (window.matchMedia('(pointer: coarse)').matches) return true;
  }
  return window.innerWidth < 768;
}

/**
 * Layer 12: DevTools shield strictly scoped to internal Admin & Partner views in production
 * (disable with VITE_BLOCK_DEVTOOLS=0). Never runs on public landing pages or customer portal,
 * and avoids false-positive lockouts from mobile virtual keyboards or Windows DPI zoom scaling.
 */
export function installDevtoolsGuard(
  options: DevtoolsGuardOptions = { isInternalView: false },
): () => void {
  if (
    typeof window === 'undefined' ||
    !shouldBlockDevtools(options.env, options.isInternalView)
  ) {
    hideShield('devtools');
    return () => {};
  }

  const onContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const key = e.key.toUpperCase();
    const isF12 = key === 'F12';
    const isInspect =
      (e.ctrlKey || e.metaKey) && e.shiftKey && (key === 'I' || key === 'J' || key === 'C');
    const isViewSource = (e.ctrlKey || e.metaKey) && key === 'U';
    if (isF12 || isInspect || isViewSource) {
      e.preventDefault();
    }
  };

  // Capture initial window chrome baseline normalized by devicePixelRatio so 125%/150% OS zoom never false-locks
  const getNormalizedDelta = () => {
    const dpr = window.devicePixelRatio || 1;
    const hasOuter = window.outerWidth > 0 && window.outerHeight > 0;
    if (!hasOuter) return { widthDelta: 0, heightDelta: 0 };
    const rawW = Math.abs(window.outerWidth - window.innerWidth);
    const scaledW = Math.abs(window.outerWidth / dpr - window.innerWidth);
    const rawH = Math.abs(window.outerHeight - window.innerHeight);
    const scaledH = Math.abs(window.outerHeight / dpr - window.innerHeight);
    return {
      widthDelta: Math.min(rawW, scaledW),
      heightDelta: Math.min(rawH, scaledH),
    };
  };

  const baseline = getNormalizedDelta();

  const checkDevtoolsOpen = () => {
    if (isTouchOrMobileEnvironment()) {
      hideShield('devtools');
      return;
    }

    const current = getNormalizedDelta();
    const dockedOpen =
      current.widthDelta - baseline.widthDelta > 240 ||
      current.heightDelta - baseline.heightDelta > 260;

    if (dockedOpen) {
      showShield('devtools', { dismissible: true });
    } else {
      hideShield('devtools');
    }
  };

  window.addEventListener('contextmenu', onContextMenu);
  window.addEventListener('keydown', onKeyDown, true);
  const timerId = window.setInterval(checkDevtoolsOpen, 2000);

  return () => {
    window.removeEventListener('contextmenu', onContextMenu);
    window.removeEventListener('keydown', onKeyDown, true);
    window.clearInterval(timerId);
    hideShield('devtools');
  };
}
