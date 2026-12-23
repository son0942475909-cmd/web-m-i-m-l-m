export interface ClientSecurityEnv {
  DEV?: boolean;
  PROD?: boolean;
  VITE_DEMO_MODE?: string;
  VITE_BLOCK_DEVTOOLS?: string;
  VITE_BLOCK_SCREENSHOT?: string;
  VITE_IDLE_LOGOUT_MINUTES?: string;
}

export const LEAD_FORM_RATE_STORAGE_KEY = 'spring_town_lead_rate_v1';
export const MIN_FORM_FILL_MS = 3000;
export const FORM_RATE_LIMIT_MAX = 3;
export const FORM_RATE_LIMIT_WINDOW_MS = 10 * 60_000;

function readViteEnv(): ClientSecurityEnv {
  try {
    const metaEnv = (import.meta as unknown as { env?: ClientSecurityEnv }).env;
    return metaEnv ?? {};
  } catch {
    return {};
  }
}

export function isDemoModeEnabled(env: ClientSecurityEnv = readViteEnv()): boolean {
  if (env.VITE_DEMO_MODE === '1') return true;
  if (env.VITE_DEMO_MODE === '0') return false;
  if (typeof env.DEV === 'boolean') return env.DEV;
  return env.PROD !== true;
}

export function getIdleLogoutMinutes(env: ClientSecurityEnv = readViteEnv()): number {
  const parsed = Number(env.VITE_IDLE_LOGOUT_MINUTES);
  if (!Number.isFinite(parsed) || parsed <= 0) return 30;
  return Math.max(5, Math.min(240, Math.round(parsed)));
}

export function getIdleLogoutMs(env: ClientSecurityEnv = readViteEnv()): number {
  return getIdleLogoutMinutes(env) * 60_000;
}

export function shouldBlockDevtools(
  env: ClientSecurityEnv = readViteEnv(),
  isInternalView = true,
): boolean {
  if (!isInternalView) return false;
  return env.PROD === true && env.VITE_BLOCK_DEVTOOLS !== '0';
}

export function shouldBlockScreenshot(
  env: ClientSecurityEnv = readViteEnv(),
  isInternalView = true,
): boolean {
  if (!isInternalView) return false;
  return env.PROD === true && env.VITE_BLOCK_SCREENSHOT !== '0';
}

export interface LeadSpamEvaluation {
  allowed: boolean;
  silentDrop: boolean;
  reason?: string;
}

export function evaluateLeadFormSpam(input: {
  honeypot: string;
  mountedAtMs: number;
  submittedAtMs: number;
  recentTimestamps: number[];
}): LeadSpamEvaluation {
  if (input.honeypot.trim().length > 0) {
    return {
      allowed: false,
      silentDrop: true,
      reason: 'Bot honeypot triggered',
    };
  }

  const elapsed = input.submittedAtMs - input.mountedAtMs;
  if (elapsed < MIN_FORM_FILL_MS) {
    return {
      allowed: false,
      silentDrop: false,
      reason: 'Vui lòng kiểm tra lại thông tin ít nhất 3 giây trước khi gửi đăng ký.',
    };
  }

  const activeWindow = input.recentTimestamps.filter(
    (ts) => input.submittedAtMs - ts <= FORM_RATE_LIMIT_WINDOW_MS,
  );
  if (activeWindow.length >= FORM_RATE_LIMIT_MAX) {
    return {
      allowed: false,
      silentDrop: false,
      reason:
        'Thiết bị này đã gửi tối đa 3 yêu cầu trong 10 phút qua. Vui lòng thử lại sau ít phút hoặc gọi trực tiếp hotline.',
    };
  }

  return { allowed: true, silentDrop: false };
}

export function readLeadSubmissionTimestamps(nowMs = Date.now()): number[] {
  try {
    const raw = window.localStorage.getItem(LEAD_FORM_RATE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => Number(item))
      .filter((ts) => Number.isFinite(ts) && nowMs - ts <= FORM_RATE_LIMIT_WINDOW_MS);
  } catch {
    return [];
  }
}

export function recordLeadSubmissionTimestamp(nowMs = Date.now()): void {
  try {
    const recent = readLeadSubmissionTimestamps(nowMs);
    recent.push(nowMs);
    window.localStorage.setItem(LEAD_FORM_RATE_STORAGE_KEY, JSON.stringify(recent));
  } catch {
    // ignore storage errors
  }
}
