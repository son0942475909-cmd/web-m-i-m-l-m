import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  isAdmin: boolean;
}

export interface TokenVerifyResult {
  ok: boolean;
  status: 200 | 401 | 403;
  error?: string;
  user?: VerifiedFirebaseUser;
}

export interface CertProvider {
  getCerts: (forceRefresh?: boolean) => Promise<Record<string, string>>;
}

interface JwtHeader {
  alg?: string;
  kid?: string;
}

interface JwtPayload {
  aud?: string;
  iss?: string;
  sub?: string;
  exp?: number;
  iat?: number;
  email?: string;
  email_verified?: boolean;
}

const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

let cachedCerts: { certs: Record<string, string>; expiresAt: number } | null = null;

interface FirebaseAppletConfigFile {
  projectId?: string;
  firestoreDatabaseId?: string;
}

function readFirebaseAppletConfig(): Required<FirebaseAppletConfigFile> {
  try {
    const configPath = path.resolve(__dirname, '..', 'firebase-applet-config.json');
    const raw = fs.readFileSync(configPath, 'utf-8');
    const parsed = JSON.parse(raw) as FirebaseAppletConfigFile;
    return {
      projectId: (parsed.projectId || '').trim(),
      firestoreDatabaseId: (parsed.firestoreDatabaseId || '').trim() || '(default)',
    };
  } catch {
    return { projectId: '', firestoreDatabaseId: '(default)' };
  }
}

export function readDefaultProjectId(): string {
  return readFirebaseAppletConfig().projectId;
}

export function readDefaultFirestoreDatabaseId(): string {
  return readFirebaseAppletConfig().firestoreDatabaseId;
}

export function parseAdminEmails(raw?: string): Set<string> {
  if (!raw || raw.trim().length === 0) {
    return new Set();
  }
  return new Set(
    raw
      .split(',')
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean),
  );
}

const defaultCertProvider: CertProvider = {
  async getCerts(forceRefresh = false) {
    const now = Date.now();
    if (!forceRefresh && cachedCerts && cachedCerts.expiresAt > now) {
      return cachedCerts.certs;
    }
    const res = await fetch(GOOGLE_CERTS_URL, {
      redirect: 'error',
      signal:
        typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
          ? AbortSignal.timeout(5000)
          : undefined,
    });
    if (!res.ok) {
      throw new Error(`Unable to fetch Firebase public keys (${res.status})`);
    }
    const certs = (await res.json()) as Record<string, string>;
    const cc = res.headers.get('cache-control') || '';
    const maxAgeMatch = cc.match(/max-age=(\d+)/i);
    const maxAgeSec = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;
    cachedCerts = {
      certs,
      expiresAt: now + Math.max(300, maxAgeSec) * 1000,
    };
    return certs;
  },
};

function decodeBase64UrlJson<T>(segment: string): T | null {
  try {
    const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
    const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
    const decoded = Buffer.from(normalized + pad, 'base64').toString('utf-8');
    return JSON.parse(decoded) as T;
  } catch {
    return null;
  }
}

export function extractBearerToken(authHeader?: string | string[]): string | null {
  if (!authHeader || Array.isArray(authHeader)) return null;
  const match = authHeader.match(/^Bearer\s+([A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+)$/);
  return match ? match[1] : null;
}

export async function verifyFirebaseIdToken(
  token: string,
  options: {
    projectId?: string;
    adminEmails?: Set<string>;
    certProvider?: CertProvider;
    nowSec?: number;
    requireAdmin?: boolean;
  } = {},
): Promise<TokenVerifyResult> {
  const projectId = options.projectId || readDefaultProjectId();
  const adminEmails = options.adminEmails || parseAdminEmails(process.env.ADMIN_EMAILS);
  const certProvider = options.certProvider || defaultCertProvider;
  const nowSec = options.nowSec ?? Math.floor(Date.now() / 1000);

  if (!token || typeof token !== 'string') {
    return { ok: false, status: 401, error: 'Thiếu mã xác thực đăng nhập.' };
  }

  const parts = token.split('.');
  if (parts.length !== 3) {
    return { ok: false, status: 401, error: 'Mã xác thực không đúng định dạng.' };
  }

  const [headerSeg, payloadSeg, sigSeg] = parts;
  const header = decodeBase64UrlJson<JwtHeader>(headerSeg);
  const payload = decodeBase64UrlJson<JwtPayload>(payloadSeg);

  if (!header || !payload || header.alg !== 'RS256' || !header.kid) {
    return { ok: false, status: 401, error: 'Mã xác thực không hợp lệ.' };
  }

  if (!projectId) {
    return { ok: false, status: 401, error: 'Chưa cấu hình dự án Firebase trên máy chủ.' };
  }

  if (payload.aud !== projectId || payload.iss !== `https://securetoken.google.com/${projectId}`) {
    return { ok: false, status: 401, error: 'Mã xác thực không thuộc dự án này.' };
  }

  if (typeof payload.sub !== 'string' || payload.sub.length === 0 || payload.sub.length > 128) {
    return { ok: false, status: 401, error: 'Mã người dùng không hợp lệ.' };
  }

  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) {
    return { ok: false, status: 401, error: 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.' };
  }

  if (typeof payload.iat === 'number' && payload.iat > nowSec + 300) {
    return { ok: false, status: 401, error: 'Thời điểm phát hành mã xác thực không hợp lệ.' };
  }

  let certPem: string | undefined;
  try {
    const certs = await certProvider.getCerts(false);
    certPem = certs[header.kid];
    if (!certPem) {
      const refreshedCerts = await certProvider.getCerts(true);
      certPem = refreshedCerts[header.kid];
    }
  } catch {
    return { ok: false, status: 401, error: 'Không thể tải khóa xác thực từ Google.' };
  }

  if (!certPem) {
    return { ok: false, status: 401, error: 'Không tìm thấy khóa ký hợp lệ cho phiên đăng nhập.' };
  }

  try {
    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerSeg}.${payloadSeg}`);
    verifier.end();
    const signature = Buffer.from(sigSeg.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
    const validSig = verifier.verify(certPem, signature);
    if (!validSig) {
      return { ok: false, status: 401, error: 'Chữ ký xác thực không hợp lệ.' };
    }
  } catch {
    return { ok: false, status: 401, error: 'Lỗi kiểm tra chữ ký xác thực.' };
  }

  const email = typeof payload.email === 'string' ? payload.email.toLowerCase() : '';
  const emailVerified = payload.email_verified === true;
  if (!email || !emailVerified) {
    return { ok: false, status: 403, error: 'Tài khoản Google chưa xác minh email.' };
  }

  const isAdmin = adminEmails.has(email);
  if (options.requireAdmin && !isAdmin) {
    return {
      ok: false,
      status: 403,
      error: 'Tài khoản của bạn không có quyền Quản trị viên.',
    };
  }

  return {
    ok: true,
    status: 200,
    user: {
      uid: payload.sub,
      email,
      emailVerified,
      isAdmin,
    },
  };
}

export interface PortalAccessResult {
  ok: boolean;
  status: 200 | 401 | 403;
  role?: 'admin' | 'partner';
  error?: string;
  user?: VerifiedFirebaseUser;
}

export type PartnerRoleChecker = (
  uid: string,
  token: string,
  projectId: string,
  databaseId?: string,
) => Promise<boolean>;

export function buildFirestoreUserDocUrl(
  projectId: string,
  uid: string,
  databaseId = readDefaultFirestoreDatabaseId(),
): string {
  const cleanDb = (databaseId || '').trim() || '(default)';
  return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId,
  )}/databases/${encodeURIComponent(cleanDb)}/documents/users/${encodeURIComponent(uid)}`;
}

async function defaultFirestorePartnerChecker(
  uid: string,
  token: string,
  projectId: string,
  databaseId = readDefaultFirestoreDatabaseId(),
): Promise<boolean> {
  if (!uid || !token || !projectId) return false;
  try {
    const url = buildFirestoreUserDocUrl(projectId, uid, databaseId);
    const res = await fetch(url, {
      redirect: 'error',
      signal:
        typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
          ? AbortSignal.timeout(5000)
          : undefined,
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    if (!res.ok) return false;
    const data = (await res.json()) as {
      fields?: {
        role?: { stringValue?: string };
        status?: { stringValue?: string };
      };
    };
    const role = data.fields?.role?.stringValue;
    const status = data.fields?.status?.stringValue;
    return role === 'partner' && status === 'active';
  } catch {
    return false;
  }
}

export async function verifyInternalPortalAccess(
  token: string,
  options: {
    projectId?: string;
    databaseId?: string;
    adminEmails?: Set<string>;
    certProvider?: CertProvider;
    nowSec?: number;
    roleChecker?: PartnerRoleChecker;
  } = {},
): Promise<PortalAccessResult> {
  const projectId = options.projectId || readDefaultProjectId();
  const databaseId = options.databaseId || readDefaultFirestoreDatabaseId();
  const verified = await verifyFirebaseIdToken(token, {
    projectId,
    adminEmails: options.adminEmails,
    certProvider: options.certProvider,
    nowSec: options.nowSec,
    requireAdmin: false,
  });

  if (!verified.ok || !verified.user) {
    return {
      ok: false,
      status: verified.status === 403 ? 403 : 401,
      error: verified.error || 'Chưa xác thực tài khoản.',
    };
  }

  if (verified.user.isAdmin) {
    return {
      ok: true,
      status: 200,
      role: 'admin',
      user: verified.user,
    };
  }

  const checker = options.roleChecker ?? defaultFirestorePartnerChecker;
  const isActivePartner = await checker(verified.user.uid, token, projectId, databaseId);
  if (!isActivePartner) {
    return {
      ok: false,
      status: 403,
      error: 'Chỉ Quản trị viên hoặc Đối tác đã kích hoạt mới được xem dữ liệu dự án nội bộ.',
    };
  }

  return {
    ok: true,
    status: 200,
    role: 'partner',
    user: verified.user,
  };
}

const MAX_QUOTA_ACCOUNTS = 5_000;
const QUOTA_SWEEP_INTERVAL_MS = 5 * 60_000;

export class AiQuotaLimiter {
  private readonly perMinute: number;
  private readonly perDay: number;
  private readonly minuteHits = new Map<string, number[]>();
  private readonly dayHits = new Map<string, number[]>();
  private readonly nowFn: () => number;
  private lastSweepAt = 0;

  constructor(options: { perMinute?: number; perDay?: number; nowFn?: () => number } = {}) {
    this.perMinute = Math.max(1, options.perMinute ?? 10);
    this.perDay = Math.max(1, options.perDay ?? 200);
    this.nowFn = options.nowFn ?? (() => Date.now());
  }

  private sweepStale(now: number): void {
    const minWindow = 60_000;
    const dayWindow = 24 * 60 * 60_000;
    if (
      now - this.lastSweepAt < QUOTA_SWEEP_INTERVAL_MS &&
      this.minuteHits.size < MAX_QUOTA_ACCOUNTS &&
      this.dayHits.size < MAX_QUOTA_ACCOUNTS
    ) {
      return;
    }
    this.lastSweepAt = now;

    for (const [key, list] of this.minuteHits.entries()) {
      const active = list.filter((ts) => now - ts < minWindow);
      if (active.length === 0) this.minuteHits.delete(key);
      else this.minuteHits.set(key, active);
    }
    for (const [key, list] of this.dayHits.entries()) {
      const active = list.filter((ts) => now - ts < dayWindow);
      if (active.length === 0) this.dayHits.delete(key);
      else this.dayHits.set(key, active);
    }

    while (this.minuteHits.size > MAX_QUOTA_ACCOUNTS) {
      const oldest = this.minuteHits.keys().next().value;
      if (!oldest) break;
      this.minuteHits.delete(oldest);
    }
    while (this.dayHits.size > MAX_QUOTA_ACCOUNTS) {
      const oldest = this.dayHits.keys().next().value;
      if (!oldest) break;
      this.dayHits.delete(oldest);
    }
  }

  public checkAndConsume(accountKey: string): {
    allowed: boolean;
    remainingMinute: number;
    remainingDay: number;
    reason?: string;
  } {
    const now = this.nowFn();
    this.sweepStale(now);
    const minWindow = 60_000;
    const dayWindow = 24 * 60 * 60_000;

    const recentMin = (this.minuteHits.get(accountKey) ?? []).filter((ts) => now - ts < minWindow);
    const recentDay = (this.dayHits.get(accountKey) ?? []).filter((ts) => now - ts < dayWindow);

    if (recentMin.length >= this.perMinute) {
      this.minuteHits.set(accountKey, recentMin);
      return {
        allowed: false,
        remainingMinute: 0,
        remainingDay: Math.max(0, this.perDay - recentDay.length),
        reason: `Bạn đã vượt quá giới hạn ${this.perMinute} lượt Trợ lý AI/phút. Vui lòng thử lại sau ít giây.`,
      };
    }

    if (recentDay.length >= this.perDay) {
      this.dayHits.set(accountKey, recentDay);
      return {
        allowed: false,
        remainingMinute: Math.max(0, this.perMinute - recentMin.length),
        remainingDay: 0,
        reason: `Bạn đã dùng hết hạn mức ${this.perDay} lượt Trợ lý AI trong ngày hôm nay.`,
      };
    }

    recentMin.push(now);
    recentDay.push(now);
    this.minuteHits.set(accountKey, recentMin);
    this.dayHits.set(accountKey, recentDay);

    return {
      allowed: true,
      remainingMinute: Math.max(0, this.perMinute - recentMin.length),
      remainingDay: Math.max(0, this.perDay - recentDay.length),
    };
  }
}
