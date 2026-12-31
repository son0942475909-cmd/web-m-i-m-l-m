export const DEFAULT_MEDIA_BASE_URL = 'https://pub-3c1239e561c44b9d85d1d4ce62d02be7.r2.dev';

function readConfiguredMediaBase(): string {
  try {
    const envValue = (import.meta as { env?: Record<string, unknown> }).env?.VITE_MEDIA_BASE_URL;
    if (typeof envValue === 'string' && envValue.trim()) {
      return envValue.trim();
    }
  } catch {
    // Non-Vite Node runtime falls back to process.env or default.
  }
  if (typeof process !== 'undefined' && process.env?.VITE_MEDIA_BASE_URL?.trim()) {
    return process.env.VITE_MEDIA_BASE_URL.trim();
  }
  return DEFAULT_MEDIA_BASE_URL;
}

export const MEDIA_BASE_URL = readConfiguredMediaBase().replace(/\/+$/, '');

export const MEDIA_ORIGIN = (() => {
  try {
    const parsed = new URL(MEDIA_BASE_URL);
    return parsed.protocol === 'https:' ? parsed.origin : new URL(DEFAULT_MEDIA_BASE_URL).origin;
  } catch {
    return new URL(DEFAULT_MEDIA_BASE_URL).origin;
  }
})();

export function resolveMediaUrl(pathOrUrl: string): string {
  const trimmed = pathOrUrl.trim();
  if (!trimmed || /^https?:\/\//i.test(trimmed) || trimmed.startsWith('/')) {
    return trimmed;
  }
  return `${MEDIA_BASE_URL}/${trimmed.replace(/^\/+/, '')}`;
}
