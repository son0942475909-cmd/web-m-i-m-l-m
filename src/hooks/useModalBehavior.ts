import { useEffect, useRef } from 'react';

/**
 * Shared accessible modal/drawer hook:
 * - Closes on Escape key press
 * - Locks background page scrolling while open
 *
 * `onClose` is kept in a ref so callers may pass inline arrow functions
 * without re-registering listeners (and re-toggling scroll lock) every render.
 */
export function useModalBehavior(
  isOpen: boolean,
  onClose: () => void,
  options: { lockScroll?: boolean } = {},
): void {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const lockScroll = options.lockScroll ?? true;

  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    if (lockScroll) document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      if (lockScroll) document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, lockScroll]);
}
