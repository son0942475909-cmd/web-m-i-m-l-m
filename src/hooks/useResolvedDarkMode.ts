import { useEffect, useState } from 'react';
import type { WorkspaceThemeMode } from '../types/realEstate';

/** Night window used by the 'auto' workspace theme: 18:00 → 05:59 local time. */
export const AUTO_DARK_START_HOUR = 18;
export const AUTO_DARK_END_HOUR = 6;

/**
 * Pure resolver for the staff workspace theme preference.
 * - 'light' / 'dark': explicit
 * - 'auto': dark between 18:00 and 06:00 local time
 * - 'system': follows OS `prefers-color-scheme`
 */
export function resolveWorkspaceDarkMode(
  mode: WorkspaceThemeMode,
  hour: number,
  systemPrefersDark: boolean,
): boolean {
  if (mode === 'dark') return true;
  if (mode === 'light') return false;
  if (mode === 'system') return systemPrefersDark;
  return hour >= AUTO_DARK_START_HOUR || hour < AUTO_DARK_END_HOUR;
}

function readSystemPrefersDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

/** Reactive hook: re-evaluates on OS theme changes and every minute for 'auto'. */
export function useResolvedDarkMode(mode: WorkspaceThemeMode): boolean {
  const [systemDark, setSystemDark] = useState(readSystemPrefersDark);
  const [hour, setHour] = useState(() => new Date().getHours());

  useEffect(() => {
    if (mode !== 'system' || typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    setSystemDark(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, [mode]);

  useEffect(() => {
    if (mode !== 'auto') return;
    setHour(new Date().getHours());
    const id = window.setInterval(() => setHour(new Date().getHours()), 60_000);
    return () => window.clearInterval(id);
  }, [mode]);

  return resolveWorkspaceDarkMode(mode, hour, systemDark);
}
