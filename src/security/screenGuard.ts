import {
  shouldBlockScreenshot,
  type ClientSecurityEnv,
} from '../utils/clientSecurity';
import {
  hideShield,
  mountInternalWatermark,
  showBriefNotice,
  showShield,
  unmountInternalWatermark,
} from './shield';

export interface ScreenGuardOptions {
  isInternalView: boolean;
  viewerEmail?: string;
  env?: ClientSecurityEnv;
}

/**
 * Layer 11: Anti-screenshot, print/save blocking, image drag protection,
 * and subtle diagonal watermark strictly for Admin & Partner internal views.
 */
export function installScreenGuard(options: ScreenGuardOptions): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  const watermarkAllowed = options.env?.VITE_BLOCK_SCREENSHOT !== '0' &&
    (import.meta.env.VITE_BLOCK_SCREENSHOT !== '0');

  // Subtle internal watermark ONLY in Admin & Partner views (never on public/customer pages)
  if (options.isInternalView && watermarkAllowed) {
    mountInternalWatermark(options.viewerEmail || '');
  } else {
    unmountInternalWatermark();
  }

  // Active screenshot / print / blur blocking runs ONLY in internal views in production (unless VITE_BLOCK_SCREENSHOT=0)
  if (!shouldBlockScreenshot(options.env, options.isInternalView)) {
    document.documentElement.classList.remove('screen-guard-active');
    return () => {
      document.documentElement.classList.remove('screen-guard-active');
      unmountInternalWatermark();
    };
  }

  document.documentElement.classList.add('screen-guard-active');

  const triggerScreenshotShield = () => {
    showShield('screenshot', { durationMs: 1600 });
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        void navigator.clipboard.writeText(
          'Nội dung được bảo vệ — Vinhomes Mỹ Lâm (không sao chép nội bộ).',
        );
      }
    } catch {
      // Clipboard write may be denied by browser policy; ignore silently
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const key = e.key.toLowerCase();
    const isPrintScreen = e.key === 'PrintScreen';
    const isMacScreenshot = e.metaKey && e.shiftKey && (key === '3' || key === '4' || key === '5');
    const isWinSnipping = e.metaKey && e.shiftKey && key === 's';
    const isPrint = (e.ctrlKey || e.metaKey) && key === 'p';
    const isSave = (e.ctrlKey || e.metaKey) && key === 's';

    if (isPrintScreen || isMacScreenshot || isWinSnipping) {
      e.preventDefault();
      triggerScreenshotShield();
      return;
    }

    if (isPrint) {
      e.preventDefault();
      showBriefNotice('Chức năng in trang đang được hạn chế để bảo vệ dữ liệu.');
      return;
    }

    if (isSave) {
      e.preventDefault();
      showBriefNotice('Chức năng lưu tệp trang web đang được hạn chế.');
    }
  };

  const onKeyUp = (e: KeyboardEvent) => {
    if (e.key === 'PrintScreen') {
      triggerScreenshotShield();
    }
  };

  const onDragStart = (e: DragEvent) => {
    const target = e.target as HTMLElement | null;
    if (target && target.tagName === 'IMG') {
      e.preventDefault();
    }
  };

  const onWindowBlur = () => {
    if (options.isInternalView) {
      showShield('blur', { dismissible: true });
    }
  };

  const onVisibilityChange = () => {
    if (options.isInternalView && document.hidden) {
      showShield('blur', { dismissible: true });
    }
  };

  window.addEventListener('keydown', onKeyDown, true);
  window.addEventListener('keyup', onKeyUp, true);
  window.addEventListener('dragstart', onDragStart, true);
  window.addEventListener('blur', onWindowBlur);
  document.addEventListener('visibilitychange', onVisibilityChange);

  return () => {
    document.documentElement.classList.remove('screen-guard-active');
    window.removeEventListener('keydown', onKeyDown, true);
    window.removeEventListener('keyup', onKeyUp, true);
    window.removeEventListener('dragstart', onDragStart, true);
    window.removeEventListener('blur', onWindowBlur);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    hideShield('blur');
    hideShield('screenshot');
    unmountInternalWatermark();
  };
}
