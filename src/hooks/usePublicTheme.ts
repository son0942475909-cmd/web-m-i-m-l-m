import { useCallback, useEffect, useState } from 'react';
import { useResolvedDarkMode } from './useResolvedDarkMode';

export type PublicThemeMode = 'auto' | 'light' | 'dark';

const STORAGE_KEY = 'vml_public_theme_v1';
const THEME_EVENT = 'vml-public-theme-change';

function readStoredMode(): PublicThemeMode {
  if (typeof window === 'undefined') return 'auto';
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'auto') return raw;
  } catch {
    // Storage may be blocked in private contexts.
  }
  return 'auto';
}

function writeStoredMode(mode: PublicThemeMode) {
  try {
    window.localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // Ignore storage quota / privacy errors.
  }
  window.dispatchEvent(new Event(THEME_EVENT));
}

/**
 * Shared public Day/Night/Auto theme hook.
 * Reuses useResolvedDarkMode ('auto' = dark between 18:00 and 05:59 local time).
 */
export function usePublicTheme() {
  const [mode, setModeState] = useState<PublicThemeMode>(readStoredMode);
  const isNight = useResolvedDarkMode(mode);

  useEffect(() => {
    const sync = () => setModeState(readStoredMode());
    window.addEventListener(THEME_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(THEME_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const setMode = useCallback((next: PublicThemeMode) => {
    setModeState(next);
    writeStoredMode(next);
  }, []);

  const toggleDayNight = useCallback(() => {
    const next: PublicThemeMode = isNight ? 'light' : 'dark';
    setMode(next);
  }, [isNight, setMode]);

  const enableAuto = useCallback(() => {
    setMode('auto');
  }, [setMode]);

  return {
    mode,
    isNight,
    setMode,
    toggleDayNight,
    enableAuto,
  };
}
