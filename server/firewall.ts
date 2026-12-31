import fs from 'node:fs';
import path from 'node:path';
import featuredVideos from '../src/data/video-du-an.json' with { type: 'json' };
import type { NextFunction, Request, Response } from 'express';
import { AlertManager, type AlertSeverity } from './alerts.ts';

export type SecurityEventCategory =
  | 'firewall'
  | 'scanner'
  | 'rate_limit'
  | 'ip_ban'
  | 'auth'
  | 'csp'
  | 'server_error'
  | 'admin_action';

export interface SecurityLogEntry {
  id: string;
  timestamp: string;
  ip: string;
  category: SecurityEventCategory;
  severity: AlertSeverity;
  method: string;
  path: string;
  rule: string;
  action: 'blocked' | 'banned' | 'rate_limited' | 'logged' | 'unblocked';
}

export interface BlockedIpRecord {
  ip: string;
  reason: string;
  violations: number;
  blockedAt: string;
  expiresAt: string;
  expiresAtMs: number;
}

export interface SecurityLayerStatus {
  id: number;
  name: string;
  summary: string;
  status: 'active' | 'prod_only' | 'external_required' | 'paused';
  statusLabel: string;
}

export interface SecurityOverviewPayload {
  mode: 'live' | 'sample';
  isProduction: boolean;
  trustProxyConfigured: boolean;
  trustProxyValue: number | false;
  ipBlockingActive: boolean;
  stats24h: {
    totalBlocked: number;
    firewallBlocked: number;
    rateLimited: number;
    authDenied: number;
    activeBans: number;
    cspReports: number;
  };
  limits: {
    rateLimitPerMinute: number;
    apiRateLimitPerMinute: number;
    aiPerMinute: number;
    aiPerDay: number;
    cspReportOnly: boolean;
  };
  alertChannels: {
    telegramConfigured: boolean;
    webhookConfigured: boolean;
    webhookFormat: string;
    cooldownMinutes: number;
  };
  layers: SecurityLayerStatus[];
  blockedIps: BlockedIpRecord[];
  recentLogs: SecurityLogEntry[];
}

export interface FirewallOptions {
  isProduction?: boolean;
  trustProxyRaw?: string;
  isCloudRun?: boolean;
  allowIpsRaw?: string;
  rateLimitPerMinute?: number;
  apiRateLimitPerMinute?: number;
  aiPerMinute?: number;
  aiPerDay?: number;
  cspReportOnly?: boolean;
  securityLogDir?: string;
  alertManager?: AlertManager;
  nowFn?: () => number;
}

const ALLOWED_METHODS = new Set(['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']);
const MAX_URL_LENGTH = 2048;
const VIOLATION_WINDOW_MS = 10 * 60_000;
const VIOLATIONS_FOR_BAN = 5;
const BAN_DURATION_MS = 30 * 60_000;
const DAY_MS = 24 * 60 * 60_000;

const SCANNER_UA_REGEX =
  /(sqlmap|nikto|nuclei|nmap|masscan|wpscan|gobuster|dirbuster|ffuf|acunetix|nessus|hydra|zgrab|burpsuite|havij|netsparker|wfuzz)/i;

const SECRET_OR_PROBE_PATH_REGEX =
  /(^|\/)(\.env(\.[a-z0-9._-]+)?|\.git(\/|$)|\.svn(\/|$)|\.hg(\/|$)|\.htaccess|\.htpasswd|\.aws(\/|$)|\.ssh(\/|$)|\.ds_store|wp-admin|wp-login\.php|xmlrpc\.php|phpmyadmin|pma|adminer(\.php)?|composer\.json|server-status|cgi-bin|etc\/passwd|win\.ini)(\b|\/|$|\?)/i;

const PATH_TRAVERSAL_REGEX = /(\.\.[/\\]|%2e%2e(%2f|%5c|\/|\\))/i;

const SQLI_REGEX =
  /(\bunion\s+(all\s+)?select\b|\bor\s+1\s*=\s*1\b|\band\s+1\s*=\s*1\b|\bwaitfor\s+delay\b|\bbenchmark\s*\(|\bsleep\s*\(\s*\d+\s*\)|\binformation_schema\b|;\s*(drop|truncate|delete|alter)\s+table\b)/i;

const XSS_REGEX =
  /(<\s*script\b|javascript\s*:|on(error|load|click|mouseover|focus)\s*=|<\s*iframe\b|<\s*svg\b[^>]*onload)/i;

const LOG4J_REGEX = /\$\{\s*(jndi|lower|upper|env|sys)\s*:/i;

const CMD_INJECTION_REGEX =
  /(;\s*(cat|ls|id|whoami|uname|wget|curl|nc|bash|sh)\b|\|\s*(cat|id|whoami|bash|sh)\b|`[^`]*(cat|id|whoami|uname)[^`]*`|\$\(\s*(cat|id|whoami|curl|wget)\b)/i;

export function parseTrustProxyConfig(
  trustProxyRaw?: string,
  isCloudRun = false,
): { configured: boolean; value: number | false } {
  const trimmed = (trustProxyRaw ?? '').trim();
  if (trimmed !== '') {
    const parsed = Number(trimmed);
    if (Number.isInteger(parsed) && parsed >= 0 && parsed <= 10) {
      return { configured: true, value: parsed };
    }
  }
  if (isCloudRun) {
    return { configured: true, value: 1 };
  }
  return { configured: false, value: false };
}

export function normalizeClientIp(rawIp?: string): string {
  if (!rawIp) return 'unknown';
  const cleaned = rawIp.trim().replace(/^::ffff:/, '');
  return cleaned || 'unknown';
}

export function inspectPayloadForAttack(input: string): string | null {
  if (!input) return null;
  let decoded = input;
  try {
    decoded = decodeURIComponent(input);
  } catch {
    // keep raw string if malformed URI sequence
  }
  if (PATH_TRAVERSAL_REGEX.test(input) || PATH_TRAVERSAL_REGEX.test(decoded)) {
    return 'Dò đường dẫn thư mục (Path Traversal)';
  }
  if (LOG4J_REGEX.test(decoded)) {
    return 'Tấn công lỗ hổng Log4j (JNDI)';
  }
  if (SQLI_REGEX.test(decoded)) {
    return 'Chèn lệnh cơ sở dữ liệu (SQL Injection)';
  }
  if (XSS_REGEX.test(decoded)) {
    return 'Chèn mã độc trình duyệt (XSS)';
  }
  if (CMD_INJECTION_REGEX.test(decoded)) {
    return 'Chạy lệnh hệ thống trên máy chủ (Command Injection)';
  }
  return null;
}

export function inspectRequestThreat(req: {
  method: string;
  originalUrl: string;
  userAgent?: string;
  bodyText?: string;
}): { blocked: boolean; immediateBan: boolean; rule: string; category: SecurityEventCategory } | null {
  const method = (req.method || 'GET').toUpperCase();
  if (!ALLOWED_METHODS.has(method)) {
    return {
      blocked: true,
      immediateBan: false,
      rule: `Phương thức HTTP không hỗ trợ (${method})`,
      category: 'firewall',
    };
  }

  const url = req.originalUrl || '/';
  if (url.length > MAX_URL_LENGTH) {
    return {
      blocked: true,
      immediateBan: false,
      rule: `Đường dẫn quá dài (${url.length} ký tự)`,
      category: 'firewall',
    };
  }

  const ua = req.userAgent || '';
  if (ua && SCANNER_UA_REGEX.test(ua)) {
    return {
      blocked: true,
      immediateBan: true,
      rule: 'Công cụ quét/tấn công tự động bị nhận diện',
      category: 'scanner',
    };
  }

  if (SECRET_OR_PROBE_PATH_REGEX.test(url)) {
    return {
      blocked: true,
      immediateBan: false,
      rule: 'Dò tệp bí mật hoặc trang quản trị nhạy cảm',
      category: 'firewall',
    };
  }

  const urlThreat = inspectPayloadForAttack(url);
  if (urlThreat) {
    return {
      blocked: true,
      immediateBan: false,
      rule: urlThreat,
      category: 'firewall',
    };
  }

  if (req.bodyText) {
    const bodyThreat = inspectPayloadForAttack(req.bodyText);
    if (bodyThreat) {
      return {
        blocked: true,
        immediateBan: false,
        rule: bodyThreat,
        category: 'firewall',
      };
    }
  }

  return null;
}

export function buildSecurityHeaders(options: {
  isProduction: boolean;
  cspReportOnly: boolean;
}): Record<string, string> {
  const configuredMediaOrigin = (() => {
    const fallback = 'https://pub-3c1239e561c44b9d85d1d4ce62d02be7.r2.dev';
    const raw = process.env.VITE_MEDIA_BASE_URL?.trim();
    if (!raw) return fallback;
    try {
      const parsed = new URL(raw);
      return parsed.protocol === 'https:' ? parsed.origin : fallback;
    } catch {
      return fallback;
    }
  })();

  const cspDirectives = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "img-src 'self' data: blob: https:",
    `media-src 'self' ${configuredMediaOrigin}`,
    "font-src 'self' data: https://fonts.gstatic.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "script-src 'self' https://apis.google.com https://www.gstatic.com",
    "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com https://securetoken.googleapis.com https://identitytoolkit.googleapis.com wss://*.firebaseio.com",
    "frame-src 'self' https://*.firebaseapp.com https://accounts.google.com https://kuula.co https://drive.google.com https://www.youtube-nocookie.com",
    'report-uri /api/security/csp-report',
  ].join('; ');

  const headers: Record<string, string> = {
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  };

  if (options.isProduction) {
    headers['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains';
    headers[
      options.cspReportOnly ? 'Content-Security-Policy-Report-Only' : 'Content-Security-Policy'
    ] = cspDirectives;
  }

  return headers;
}

const MAX_TRACKED_IPS = 10_000;
const FIREWALL_SWEEP_INTERVAL_MS = 60_000;

// Seeking within a video generates several separate byte-range requests.
const videoAssets = new Set(featuredVideos.flatMap(({ url, poster }) => [url, poster])
  .filter(item => /^\/(videos|bia-video)\/[\w-]+\.(mp4|webp)$/.test(item)));

export function isStaticAssetRequest(
  method: string,
  reqPath: string,
  isProduction = true,
): boolean {
  const upper = (method || 'GET').toUpperCase();
  if (upper !== 'GET' && upper !== 'HEAD') return false;
  const cleanPath = (reqPath || '').split('?')[0] || '/';
  if (cleanPath.startsWith('/api/')) return false;
  if (
    videoAssets.has(cleanPath) ||
    cleanPath.startsWith('/assets/') ||
    cleanPath.startsWith('/src/assets/') ||
    cleanPath.startsWith('/favicon.') ||
    cleanPath === '/robots.txt' ||
    cleanPath === '/sitemap.xml'
  ) {
    return true;
  }
  if (
    !isProduction &&
    (cleanPath.startsWith('/@vite/') ||
      cleanPath.startsWith('/@fs/') ||
      cleanPath.startsWith('/@id/') ||
      cleanPath.startsWith('/node_modules/'))
  ) {
    return true;
  }
  return false;
}

export class SecurityController {
  public readonly isProduction: boolean;
  public readonly trustProxyConfigured: boolean;
  public readonly trustProxyValue: number | false;
  public readonly ipBlockingActive: boolean;
  public readonly rateLimitPerMinute: number;
  public readonly apiRateLimitPerMinute: number;
  public readonly aiPerMinute: number;
  public readonly aiPerDay: number;
  public readonly cspReportOnly: boolean;
  public readonly alertManager: AlertManager;

  private readonly allowIps: Set<string>;
  private readonly securityLogDir: string | null;
  private readonly nowFn: () => number;
  private readonly generalHits = new Map<string, number[]>();
  private readonly apiHits = new Map<string, number[]>();
  private readonly violations = new Map<string, number[]>();
  private readonly blockedIps = new Map<string, BlockedIpRecord>();
  private readonly logs: SecurityLogEntry[] = [];
  private seq = 0;
  private lastSweepAt = 0;

  constructor(options: FirewallOptions = {}) {
    this.isProduction = Boolean(options.isProduction);
    const trust = parseTrustProxyConfig(options.trustProxyRaw, Boolean(options.isCloudRun));
    this.trustProxyConfigured = trust.configured;
    this.trustProxyValue = trust.value;
    // In production, if TRUST_PROXY is missing on non-CloudRun, pause IP blocking to prevent mass lockouts
    this.ipBlockingActive = !this.isProduction || this.trustProxyConfigured;

    this.rateLimitPerMinute = Math.max(10, Number(options.rateLimitPerMinute ?? 300) || 300);
    this.apiRateLimitPerMinute = Math.max(5, Number(options.apiRateLimitPerMinute ?? 30) || 30);
    this.aiPerMinute = Math.max(1, Number(options.aiPerMinute ?? 10) || 10);
    this.aiPerDay = Math.max(10, Number(options.aiPerDay ?? 200) || 200);
    this.cspReportOnly = Boolean(options.cspReportOnly);
    this.alertManager = options.alertManager ?? new AlertManager();
    this.nowFn = options.nowFn ?? (() => Date.now());

    this.allowIps = new Set(
      (options.allowIpsRaw ?? '')
        .split(',')
        .map((ip) => normalizeClientIp(ip))
        .filter((ip) => ip !== 'unknown'),
    );

    const rawDir = (options.securityLogDir ?? '').trim();
    this.securityLogDir = rawDir ? path.resolve(rawDir) : null;
  }

  private now(): number {
    return this.nowFn();
  }

  private sweepStaleState(now: number): void {
    const needsForceSweep =
      this.generalHits.size > MAX_TRACKED_IPS ||
      this.apiHits.size > MAX_TRACKED_IPS ||
      this.violations.size > MAX_TRACKED_IPS ||
      this.blockedIps.size > MAX_TRACKED_IPS;

    if (!needsForceSweep && now - this.lastSweepAt < FIREWALL_SWEEP_INTERVAL_MS) {
      return;
    }
    this.lastSweepAt = now;

    const pruneTimestampMap = (map: Map<string, number[]>, windowMs: number) => {
      for (const [key, list] of map.entries()) {
        const active = list.filter((ts) => now - ts < windowMs);
        if (active.length === 0) map.delete(key);
        else map.set(key, active);
      }
      while (map.size > MAX_TRACKED_IPS) {
        const oldest = map.keys().next().value;
        if (!oldest) break;
        map.delete(oldest);
      }
    };

    pruneTimestampMap(this.generalHits, 60_000);
    pruneTimestampMap(this.apiHits, 60_000);
    pruneTimestampMap(this.violations, VIOLATION_WINDOW_MS);

    for (const [ip, rec] of this.blockedIps.entries()) {
      if (rec.expiresAtMs <= now) {
        this.blockedIps.delete(ip);
      }
    }
    while (this.blockedIps.size > MAX_TRACKED_IPS) {
      const oldest = this.blockedIps.keys().next().value;
      if (!oldest) break;
      this.blockedIps.delete(oldest);
    }
  }

  public isAllowlisted(ip: string): boolean {
    const clean = normalizeClientIp(ip);
    return this.allowIps.has(clean);
  }

  public isIpBlocked(ip: string): BlockedIpRecord | null {
    if (!this.ipBlockingActive) return null;
    const clean = normalizeClientIp(ip);
    if (this.allowIps.has(clean)) return null;
    const record = this.blockedIps.get(clean);
    if (!record) return null;
    if (record.expiresAtMs <= this.now()) {
      this.blockedIps.delete(clean);
      return null;
    }
    return record;
  }

  public unblockIp(ip: string, actor = 'Quản trị viên'): boolean {
    const clean = normalizeClientIp(ip);
    const existed = this.blockedIps.delete(clean);
    this.violations.delete(clean);
    if (existed) {
      this.appendLog({
        ip: clean,
        category: 'admin_action',
        severity: 'info',
        method: 'POST',
        path: '/api/security/unblock',
        rule: `Quản trị viên (${actor}) đã bỏ chặn IP`,
        action: 'unblocked',
      });
    }
    return existed;
  }

  public banIp(ip: string, reason: string, violationCount: number): BlockedIpRecord | null {
    if (!this.ipBlockingActive) return null;
    const clean = normalizeClientIp(ip);
    if (this.allowIps.has(clean)) return null;

    const now = this.now();
    this.sweepStaleState(now);
    const record: BlockedIpRecord = {
      ip: clean,
      reason,
      violations: violationCount,
      blockedAt: new Date(now).toISOString(),
      expiresAt: new Date(now + BAN_DURATION_MS).toISOString(),
      expiresAtMs: now + BAN_DURATION_MS,
    };
    this.blockedIps.set(clean, record);
    this.appendLog({
      ip: clean,
      category: 'ip_ban',
      severity: 'urgent',
      method: 'SYSTEM',
      path: '*',
      rule: `Tự động chặn 30 phút: ${reason}`,
      action: 'banned',
    });
    void this.alertManager.recordSignal('ip_banned', `IP ${clean} bị chặn 30 phút (${reason})`);
    return record;
  }

  public recordViolation(ip: string, reason: string, immediateBan = false): boolean {
    if (!this.ipBlockingActive) return false;
    const clean = normalizeClientIp(ip);
    if (this.allowIps.has(clean)) return false;

    const now = this.now();
    this.sweepStaleState(now);
    const list = (this.violations.get(clean) ?? []).filter((ts) => now - ts <= VIOLATION_WINDOW_MS);
    list.push(now);
    this.violations.set(clean, list);

    if (immediateBan || list.length >= VIOLATIONS_FOR_BAN) {
      this.banIp(clean, reason, list.length);
      this.violations.delete(clean);
      return true;
    }
    return false;
  }

  public checkRateLimit(ip: string, isApi: boolean): { allowed: boolean; limit: number } {
    const clean = normalizeClientIp(ip);
    if (this.allowIps.has(clean)) {
      return { allowed: true, limit: isApi ? this.apiRateLimitPerMinute : this.rateLimitPerMinute };
    }

    const now = this.now();
    this.sweepStaleState(now);
    const windowMs = 60_000;
    const map = isApi ? this.apiHits : this.generalHits;
    const limit = isApi ? this.apiRateLimitPerMinute : this.rateLimitPerMinute;

    const recent = (map.get(clean) ?? []).filter((ts) => now - ts < windowMs);
    if (recent.length >= limit) {
      map.set(clean, recent);
      return { allowed: false, limit };
    }
    recent.push(now);
    map.set(clean, recent);
    return { allowed: true, limit };
  }

  public recordAuthEvent(ip: string, status: 401 | 403, reqPath: string, reason: string) {
    const clean = normalizeClientIp(ip);
    this.appendLog({
      ip: clean,
      category: 'auth',
      severity: 'warning',
      method: 'API',
      path: reqPath.slice(0, 120),
      rule: reason,
      action: 'blocked',
    });
    void this.alertManager.recordSignal(
      status === 401 ? 'auth_unauthenticated' : 'auth_forbidden',
      `IP ${clean} -> ${reqPath.slice(0, 80)} (${status})`,
    );
  }

  public recordServerError(ip: string, reqPath: string) {
    const clean = normalizeClientIp(ip);
    this.appendLog({
      ip: clean,
      category: 'server_error',
      severity: 'urgent',
      method: 'API',
      path: reqPath.slice(0, 120),
      rule: 'Lỗi hệ thống máy chủ (HTTP 5xx)',
      action: 'logged',
    });
    void this.alertManager.recordSignal('server_error_spike', `Đường dẫn ${reqPath.slice(0, 80)}`);
  }

  public recordCspReport(ip: string, violatedDirective: string, blockedUri: string) {
    const clean = normalizeClientIp(ip);
    const safeDirective = violatedDirective.slice(0, 60) || 'unknown';
    const safeUri = blockedUri.slice(0, 100) || 'inline';
    this.appendLog({
      ip: clean,
      category: 'csp',
      severity: 'warning',
      method: 'POST',
      path: '/api/security/csp-report',
      rule: `Vi phạm CSP (${safeDirective}): ${safeUri}`,
      action: 'logged',
    });
    void this.alertManager.recordSignal(
      'csp_violation_spike',
      `CSP ${safeDirective} chặn ${safeUri}`,
    );
  }

  public appendLog(entry: Omit<SecurityLogEntry, 'id' | 'timestamp'>): SecurityLogEntry {
    const now = this.now();
    this.seq += 1;
    const record: SecurityLogEntry = {
      id: `sec-${now}-${this.seq}`,
      timestamp: new Date(now).toISOString(),
      ...entry,
    };

    this.logs.unshift(record);
    if (this.logs.length > 300) {
      this.logs.length = 300;
    }

    if (this.securityLogDir) {
      try {
        fs.mkdirSync(this.securityLogDir, { recursive: true });
        const dayKey = new Date(now).toISOString().slice(0, 10);
        const targetFile = path.resolve(this.securityLogDir, `security-${dayKey}.jsonl`);
        if (targetFile.startsWith(this.securityLogDir + path.sep)) {
          fs.appendFileSync(targetFile, `${JSON.stringify(record)}\n`, 'utf-8');
        }
      } catch {
        // never crash request path on optional file logging
      }
    }

    return record;
  }

  public headersMiddleware() {
    return (_req: Request, res: Response, next: NextFunction) => {
      const headers = buildSecurityHeaders({
        isProduction: this.isProduction,
        cspReportOnly: this.cspReportOnly,
      });
      for (const [key, val] of Object.entries(headers)) {
        res.setHeader(key, val);
      }
      next();
    };
  }

  public firewallMiddleware() {
    return (req: Request, res: Response, next: NextFunction) => {
      const ip = normalizeClientIp(req.ip || req.socket?.remoteAddress);
      const isApi = req.path.startsWith('/api/');

      // Allow health check cleanly
      if (req.path === '/api/health') {
        return next();
      }

      // 1. Check active IP ban
      const existingBan = this.isIpBlocked(ip);
      if (existingBan) {
        return res.status(403).json({
          error: 'Địa chỉ IP tạm thời bị chặn do nhiều yêu cầu bất thường.',
          retryAfter: existingBan.expiresAt,
        });
      }

      // 2. Inspect URL, method, User-Agent, and JSON body for known attacks
      let bodyText = '';
      if (req.body && typeof req.body === 'object' && Object.keys(req.body).length > 0) {
        try {
          bodyText = JSON.stringify(req.body).slice(0, 8000);
        } catch {
          bodyText = '';
        }
      }

      const threat = inspectRequestThreat({
        method: req.method,
        originalUrl: req.originalUrl || req.url,
        userAgent: typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : '',
        bodyText,
      });

      if (threat) {
        const bannedNow = this.recordViolation(ip, threat.rule, threat.immediateBan);
        this.appendLog({
          ip,
          category: threat.category,
          severity: threat.immediateBan || bannedNow ? 'urgent' : 'warning',
          method: req.method,
          path: (req.originalUrl || req.url).slice(0, 140),
          rule: threat.rule,
          action: bannedNow ? 'banned' : 'blocked',
        });
        void this.alertManager.recordSignal(
          'firewall_spike',
          `IP ${ip} kích hoạt luật: ${threat.rule}`,
        );
        return res.status(403).json({
          error: 'Yêu cầu bị tường lửa máy chủ từ chối.',
        });
      }

      // 3. Enforce general and API rate limits (exempting safe GET/HEAD static asset chunks so shared office Wi-Fi never auto-bans)
      if (!isStaticAssetRequest(req.method, req.path, this.isProduction)) {
        const generalCheck = this.checkRateLimit(ip, false);
        if (!generalCheck.allowed) {
          this.recordViolation(ip, `Vượt giới hạn ${generalCheck.limit} lượt/phút`, false);
          this.appendLog({
            ip,
            category: 'rate_limit',
            severity: 'warning',
            method: req.method,
            path: req.path.slice(0, 140),
            rule: `Vượt giới hạn truy cập (${generalCheck.limit} lượt/phút)`,
            action: 'rate_limited',
          });
          void this.alertManager.recordSignal(
            'rate_limit_spike',
            `IP ${ip} vượt ${generalCheck.limit} lượt/phút`,
          );
          return res.status(429).json({
            error: 'Quá nhiều yêu cầu trong thời gian ngắn. Vui lòng thử lại sau 1 phút.',
          });
        }
      }

      if (isApi) {
        const apiCheck = this.checkRateLimit(ip, true);
        if (!apiCheck.allowed) {
          this.recordViolation(ip, `Vượt giới hạn API ${apiCheck.limit} lượt/phút`, false);
          this.appendLog({
            ip,
            category: 'rate_limit',
            severity: 'warning',
            method: req.method,
            path: req.path.slice(0, 140),
            rule: `Vượt giới hạn gọi API (${apiCheck.limit} lượt/phút)`,
            action: 'rate_limited',
          });
          void this.alertManager.recordSignal(
            'rate_limit_spike',
            `IP ${ip} vượt giới hạn API ${apiCheck.limit} lượt/phút`,
          );
          return res.status(429).json({
            error: 'Quá nhiều yêu cầu API. Vui lòng chờ 1 phút rồi thử lại.',
          });
        }
      }

      return next();
    };
  }

  public getOverview(): SecurityOverviewPayload {
    const now = this.now();
    // Clean expired bans
    for (const [ip, rec] of this.blockedIps.entries()) {
      if (rec.expiresAtMs <= now) {
        this.blockedIps.delete(ip);
      }
    }

    const recent24h = this.logs.filter((entry) => now - Date.parse(entry.timestamp) <= DAY_MS);
    const firewallBlocked = recent24h.filter(
      (e) => e.category === 'firewall' || e.category === 'scanner',
    ).length;
    const rateLimited = recent24h.filter((e) => e.category === 'rate_limit').length;
    const authDenied = recent24h.filter((e) => e.category === 'auth').length;
    const cspReports = recent24h.filter((e) => e.category === 'csp').length;

    const layers: SecurityLayerStatus[] = [
      {
        id: 1,
        name: 'Tường lửa mạng bên ngoài (Cloudflare)',
        summary: 'Chặn tấn công DDoS lưu lượng lớn trước khi tới máy chủ ứng dụng.',
        status: 'external_required',
        statusLabel: 'Cấu hình bên ngoài',
      },
      {
        id: 2,
        name: 'Tường lửa trên máy chủ (server/firewall.ts)',
        summary: 'Chặn dò .env/.git, WordPress/phpMyAdmin, SQLi, XSS, Log4j, Command Injection và công cụ quét.',
        status: 'active',
        statusLabel: 'Đang bật',
      },
      {
        id: 3,
        name: 'Giới hạn lượt truy cập theo IP',
        summary: `Tối đa ${this.rateLimitPerMinute} lượt/phút toàn trang · ${this.apiRateLimitPerMinute} lượt/phút API.`,
        status: 'active',
        statusLabel: 'Đang bật',
      },
      {
        id: 4,
        name: 'Tự động chặn IP vi phạm',
        summary: '5 lần vi phạm trong 10 phút → chặn 30 phút. Công cụ tấn công bị chặn ngay.',
        status: this.ipBlockingActive ? 'active' : 'paused',
        statusLabel: this.ipBlockingActive ? 'Đang bật' : 'Tạm tắt (thiếu TRUST_PROXY)',
      },
      {
        id: 5,
        name: 'Tiêu đề bảo mật trình duyệt & CSP',
        summary: this.cspReportOnly
          ? 'Đang chạy chế độ chỉ báo cáo (CSP_REPORT_ONLY=1) kèm HSTS và chống nhúng iframe.'
          : 'Chỉ cho phép nguồn tin cậy (trang mình, Google, Firebase), chống nhúng iframe và bắt buộc HTTPS.',
        status: this.isProduction ? 'active' : 'prod_only',
        statusLabel: this.isProduction ? 'Đang bật' : 'Bật ở bản chạy thật',
      },
      {
        id: 6,
        name: 'Xác thực Quản trị & hạn mức Trợ lý AI',
        summary: `Máy chủ tự kiểm tra chữ ký đăng nhập Google & quyền admin. AI tối đa ${this.aiPerMinute}/phút và ${this.aiPerDay}/ngày.`,
        status: 'active',
        statusLabel: 'Đang bật',
      },
      {
        id: 7,
        name: 'Tự động đăng xuất khi không thao tác',
        summary: 'Tự đăng xuất phiên quản trị/đối tác sau 30 phút nhàn rỗi (cấu hình VITE_IDLE_LOGOUT_MINUTES).',
        status: 'active',
        statusLabel: 'Đang bật',
      },
      {
        id: 8,
        name: 'Tắt chế độ xem thử ở bản chạy thật',
        summary: 'Bản chạy thật ẩn nút trải nghiệm nhanh và chặn truy cập trực tiếp #quan-tri nếu chưa đăng nhập.',
        status: this.isProduction ? 'active' : 'prod_only',
        statusLabel: this.isProduction ? 'Đang bật' : 'Bật ở bản chạy thật',
      },
      {
        id: 9,
        name: 'Chống spam form đăng ký tư vấn',
        summary: 'Ô bẫy bot ẩn (honeypot), tối thiểu 3 giây điền form và tối đa 3 lần gửi / 10 phút mỗi máy.',
        status: 'active',
        statusLabel: 'Đang bật',
      },
      {
        id: 10,
        name: 'Quy tắc bảo mật cơ sở dữ liệu (firestore.rules)',
        summary: 'Mặc định chặn hết; tách biệt quyền đọc/ghi cho Quản trị viên, Khách hàng và Đối tác.',
        status: 'active',
        statusLabel: 'Đang bật',
      },
      {
        id: 11,
        name: 'Chống chụp màn hình & Watermark nội bộ',
        summary: 'Chặn in/lưu/kéo ảnh, che màn hình khi chụp hoặc chuyển tab; gắn watermark chéo email người xem tại cổng Quản trị & Đối tác (tắt bằng VITE_BLOCK_SCREENSHOT=0).',
        status: this.isProduction ? 'active' : 'prod_only',
        statusLabel: this.isProduction ? 'Đang bật' : 'Bật ở bản chạy thật',
      },
      {
        id: 12,
        name: 'Chống mở F12 / DevTools',
        summary: 'Chặn chuột phải, F12, Ctrl+Shift+I/J/C, Ctrl+U và phát hiện mở DevTools bằng độ lệch cửa sổ + debugger (tắt bằng VITE_BLOCK_DEVTOOLS=0).',
        status: this.isProduction ? 'active' : 'prod_only',
        statusLabel: this.isProduction ? 'Đang bật' : 'Bật ở bản chạy thật',
      },
      {
        id: 13,
        name: 'Dữ liệu dự án nội bộ tách riêng máy chủ',
        summary: '15 dự án chỉ thành viên, quỹ căn nổi bật & tin dự án chỉ cấp qua /api/internal/projects sau khi xác thực Quản trị viên hoặc Đối tác kích hoạt.',
        status: 'active',
        statusLabel: 'Đang bật',
      },
    ];

    return {
      mode: 'live',
      isProduction: this.isProduction,
      trustProxyConfigured: this.trustProxyConfigured,
      trustProxyValue: this.trustProxyValue,
      ipBlockingActive: this.ipBlockingActive,
      stats24h: {
        totalBlocked: firewallBlocked + rateLimited + authDenied,
        firewallBlocked,
        rateLimited,
        authDenied,
        activeBans: this.blockedIps.size,
        cspReports,
      },
      limits: {
        rateLimitPerMinute: this.rateLimitPerMinute,
        apiRateLimitPerMinute: this.apiRateLimitPerMinute,
        aiPerMinute: this.aiPerMinute,
        aiPerDay: this.aiPerDay,
        cspReportOnly: this.cspReportOnly,
      },
      alertChannels: this.alertManager.getChannelStatus(),
      layers,
      blockedIps: Array.from(this.blockedIps.values()).sort(
        (a, b) => b.expiresAtMs - a.expiresAtMs,
      ),
      recentLogs: this.logs.slice(0, 60),
    };
  }
}

export function createSecurityControllerFromEnv(
  env: NodeJS.ProcessEnv = process.env,
  alertManager?: AlertManager,
): SecurityController {
  return new SecurityController({
    isProduction: env.NODE_ENV === 'production',
    trustProxyRaw: env.TRUST_PROXY,
    isCloudRun: Boolean(env.K_SERVICE),
    allowIpsRaw: env.ALLOW_IPS,
    rateLimitPerMinute: Number(env.RATE_LIMIT_PER_MINUTE || 300),
    apiRateLimitPerMinute: Number(env.API_RATE_LIMIT_PER_MINUTE || 30),
    aiPerMinute: Number(env.AI_PER_MINUTE || 10),
    aiPerDay: Number(env.AI_PER_DAY || 200),
    cspReportOnly: env.CSP_REPORT_ONLY === '1',
    securityLogDir: env.SECURITY_LOG_DIR,
    alertManager,
  });
}
