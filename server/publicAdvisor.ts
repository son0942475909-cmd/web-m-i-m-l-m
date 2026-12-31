export interface AdvisorCacheEntry {
  answer: string;
  source: 'gemini' | 'fallback';
  expiresAtMs: number;
}

export interface AdvisorCacheKeyParams {
  goal: string;
  priceBillion: number;
  equityPercent: number;
  loanYears: number;
  annualRate: number;
  zone: string;
}

const DEFAULT_CACHE_TTL_MS = 24 * 60 * 60_000;
const DEFAULT_MAX_CACHE_ENTRIES = 300;
const DEFAULT_GLOBAL_DAILY_LIMIT = 300;
const DAY_MS = 24 * 60 * 60_000;

export function isAllowedPublicPostOrigin(req: {
  origin?: string | string[];
  secFetchSite?: string | string[];
  allowedOrigin: string;
  isProduction: boolean;
}): boolean {
  const secFetchSite = Array.isArray(req.secFetchSite) ? req.secFetchSite[0] : req.secFetchSite;
  if (typeof secFetchSite === 'string' && secFetchSite.trim().toLowerCase() === 'cross-site') {
    return false;
  }

  const rawOrigin = Array.isArray(req.origin) ? req.origin[0] : req.origin;
  if (!rawOrigin || !rawOrigin.trim()) {
    return true;
  }

  try {
    const parsed = new URL(rawOrigin.trim());
    if (parsed.origin === req.allowedOrigin) {
      return true;
    }
    if (
      !req.isProduction &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export class PublicAdvisorGuard {
  private readonly ttlMs: number;
  private readonly maxEntries: number;
  private readonly globalDailyLimit: number;
  private readonly nowFn: () => number;
  private readonly cache = new Map<string, AdvisorCacheEntry>();
  private readonly globalHits: number[] = [];

  constructor(
    options: {
      ttlMs?: number;
      maxEntries?: number;
      globalDailyLimit?: number;
      nowFn?: () => number;
    } = {},
  ) {
    this.ttlMs =
      typeof options.ttlMs === 'number' && options.ttlMs > 0
        ? options.ttlMs
        : DEFAULT_CACHE_TTL_MS;
    this.maxEntries =
      typeof options.maxEntries === 'number' && options.maxEntries >= 1
        ? Math.floor(options.maxEntries)
        : DEFAULT_MAX_CACHE_ENTRIES;
    this.globalDailyLimit =
      typeof options.globalDailyLimit === 'number' && options.globalDailyLimit >= 0
        ? Math.floor(options.globalDailyLimit)
        : DEFAULT_GLOBAL_DAILY_LIMIT;
    this.nowFn = options.nowFn ?? (() => Date.now());
  }

  public buildCacheKey(params: AdvisorCacheKeyParams): string {
    return [
      params.goal,
      params.priceBillion,
      params.equityPercent,
      params.loanYears,
      params.annualRate,
      params.zone,
    ].join('|');
  }

  public getCached(key: string): AdvisorCacheEntry | null {
    const entry = this.cache.get(key);
    if (!entry) return null;
    if (entry.expiresAtMs <= this.nowFn()) {
      this.cache.delete(key);
      return null;
    }
    // Refresh LRU order
    this.cache.delete(key);
    this.cache.set(key, entry);
    return entry;
  }

  public setCached(key: string, answer: string, source: 'gemini' | 'fallback'): void {
    const now = this.nowFn();
    for (const [k, v] of this.cache.entries()) {
      if (v.expiresAtMs <= now) {
        this.cache.delete(k);
      }
    }
    if (this.cache.has(key)) {
      this.cache.delete(key);
    }
    while (this.cache.size >= this.maxEntries) {
      const oldest = this.cache.keys().next().value;
      if (!oldest) break;
      this.cache.delete(oldest);
    }
    this.cache.set(key, {
      answer,
      source,
      expiresAtMs: now + this.ttlMs,
    });
  }

  public consumeGlobalBudget(): boolean {
    const now = this.nowFn();
    while (this.globalHits.length > 0 && now - this.globalHits[0] >= DAY_MS) {
      this.globalHits.shift();
    }
    if (this.globalHits.length >= this.globalDailyLimit) {
      return false;
    }
    this.globalHits.push(now);
    return true;
  }

  public getGlobalUsedToday(): number {
    const now = this.nowFn();
    while (this.globalHits.length > 0 && now - this.globalHits[0] >= DAY_MS) {
      this.globalHits.shift();
    }
    return this.globalHits.length;
  }
}
