import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { NextFunction, Request, Response } from 'express';
import { AlertManager, isSafeWebhookUrl, sanitizeAlertText } from './alerts.ts';
import {
  AiQuotaLimiter,
  buildFirestoreUserDocUrl,
  extractBearerToken,
  parseAdminEmails,
  readDefaultFirestoreDatabaseId,
  verifyFirebaseIdToken,
  verifyInternalPortalAccess,
} from './auth.ts';
import {
  buildSecurityHeaders,
  inspectRequestThreat,
  isStaticAssetRequest,
  SecurityController,
} from './firewall.ts';
import { PublicLeadVault } from './leadsBackup.ts';
import { isAllowedPublicPostOrigin, PublicAdvisorGuard } from './publicAdvisor.ts';

function createMockReqRes(overrides: {
  ip?: string;
  method?: string;
  path?: string;
  originalUrl?: string;
  userAgent?: string;
  body?: Record<string, unknown>;
}) {
  const req = {
    ip: overrides.ip ?? '203.0.113.10',
    method: overrides.method ?? 'GET',
    path: overrides.path ?? '/',
    originalUrl: overrides.originalUrl ?? overrides.path ?? '/',
    url: overrides.originalUrl ?? overrides.path ?? '/',
    headers: {
      'user-agent': overrides.userAgent ?? 'Mozilla/5.0',
    },
    body: overrides.body ?? {},
    socket: { remoteAddress: overrides.ip ?? '203.0.113.10' },
  } as unknown as Request;

  const headers: Record<string, string> = {};
  let statusCode = 200;
  let jsonBody: unknown = null;
  let nextCalled = false;

  const res = {
    setHeader(k: string, v: string) {
      headers[k] = v;
    },
    status(code: number) {
      statusCode = code;
      return this;
    },
    json(payload: unknown) {
      jsonBody = payload;
      return this;
    },
  } as unknown as Response;

  const next: NextFunction = () => {
    nextCalled = true;
  };

  return {
    req,
    res,
    next,
    getResult: () => ({ statusCode, jsonBody, nextCalled, headers }),
  };
}

function signTestJwt(
  privateKeyPem: string,
  header: Record<string, unknown>,
  payload: Record<string, unknown>,
): string {
  const encode = (obj: Record<string, unknown>) =>
    Buffer.from(JSON.stringify(obj)).toString('base64url');
  const h = encode(header);
  const p = encode(payload);
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(`${h}.${p}`);
  signer.end();
  const sig = signer.sign(privateKeyPem).toString('base64url');
  return `${h}.${p}.${sig}`;
}

// Test 1: Secret files & CMS/admin probes
test('1. Firewall blocks secret file probes (.env, .git) and WordPress/phpMyAdmin scans', () => {
  const probes = ['/.env', '/.git/config', '/wp-login.php', '/phpmyadmin/index.php', '/etc/passwd'];
  for (const url of probes) {
    const verdict = inspectRequestThreat({ method: 'GET', originalUrl: url });
    assert.ok(verdict?.blocked, `Expected ${url} to be blocked`);
  }
  const safe = inspectRequestThreat({ method: 'GET', originalUrl: '/api/health' });
  assert.equal(safe, null);
});

// Test 2: SQLi and XSS detection
test('2. Firewall blocks SQL injection and XSS payloads in URL and JSON body', () => {
  const sqli = inspectRequestThreat({
    method: 'GET',
    originalUrl: '/search?q=1%20UNION%20SELECT%20password%20FROM%20users',
  });
  assert.ok(sqli?.blocked);

  const xss = inspectRequestThreat({
    method: 'POST',
    originalUrl: '/api/ai/sales-assistant',
    bodyText: JSON.stringify({ prompt: '<script>alert(1)</script>' }),
  });
  assert.ok(xss?.blocked);
});

// Test 3: Log4j, command injection, long URLs, disallowed HTTP methods
test('3. Firewall blocks Log4j, command injection, overly long URLs, and weird HTTP methods', () => {
  const log4j = inspectRequestThreat({
    method: 'GET',
    originalUrl: '/?q=${jndi:ldap://evil.example/a}',
  });
  assert.ok(log4j?.blocked);

  const cmd = inspectRequestThreat({
    method: 'POST',
    originalUrl: '/api/test',
    bodyText: '{"name":"test; cat /etc/passwd"}',
  });
  assert.ok(cmd?.blocked);

  const longUrl = inspectRequestThreat({
    method: 'GET',
    originalUrl: '/' + 'a'.repeat(2100),
  });
  assert.ok(longUrl?.blocked);

  const weirdMethod = inspectRequestThreat({
    method: 'TRACE',
    originalUrl: '/',
  });
  assert.ok(weirdMethod?.blocked);
});

// Test 4: Scanner detection triggers immediate IP ban
test('4. Known attack tools (sqlmap, nikto) trigger immediate IP ban', () => {
  const ctrl = new SecurityController({ isProduction: false });
  const mw = ctrl.firewallMiddleware();

  const attack = createMockReqRes({
    ip: '198.51.100.22',
    path: '/',
    userAgent: 'sqlmap/1.8.2',
  });
  mw(attack.req, attack.res, attack.next);
  assert.equal(attack.getResult().statusCode, 403);
  assert.ok(ctrl.isIpBlocked('198.51.100.22'), 'Scanner IP must be banned immediately');

  // Subsequent clean request from same IP is blocked
  const followup = createMockReqRes({
    ip: '198.51.100.22',
    path: '/',
    userAgent: 'Mozilla/5.0',
  });
  mw(followup.req, followup.res, followup.next);
  assert.equal(followup.getResult().statusCode, 403);
  assert.equal(followup.getResult().nextCalled, false);
});

// Test 5: Rate limiting (general and API)
test('5. Rate limiter enforces per-minute general and API request caps with HTTP 429', () => {
  const ctrl = new SecurityController({
    rateLimitPerMinute: 12,
    apiRateLimitPerMinute: 5,
  });
  const mw = ctrl.firewallMiddleware();

  for (let i = 0; i < 5; i += 1) {
    const r = createMockReqRes({ ip: '192.0.2.40', path: '/api/ai/sales-assistant', method: 'POST' });
    mw(r.req, r.res, r.next);
    assert.equal(r.getResult().nextCalled, true);
  }

  const sixthApi = createMockReqRes({
    ip: '192.0.2.40',
    path: '/api/ai/sales-assistant',
    method: 'POST',
  });
  mw(sixthApi.req, sixthApi.res, sixthApi.next);
  assert.equal(sixthApi.getResult().statusCode, 429);
  assert.equal(sixthApi.getResult().nextCalled, false);
});

// Test 6: Auto-ban after 5 violations in 10 minutes + Admin unblock
test('6. Auto IP ban triggers after 5 violations within 10 minutes and supports admin unblock', () => {
  let now = 1_700_000_000_000;
  const ctrl = new SecurityController({ nowFn: () => now });
  const mw = ctrl.firewallMiddleware();

  for (let i = 0; i < 4; i += 1) {
    const probe = createMockReqRes({ ip: '203.0.113.55', path: '/.env' });
    mw(probe.req, probe.res, probe.next);
    assert.equal(probe.getResult().statusCode, 403);
    assert.equal(ctrl.isIpBlocked('203.0.113.55'), null);
  }

  // 5th violation triggers 30-minute ban
  const fifth = createMockReqRes({ ip: '203.0.113.55', path: '/.env' });
  mw(fifth.req, fifth.res, fifth.next);
  assert.ok(ctrl.isIpBlocked('203.0.113.55'));

  // Admin unblocks IP
  const removed = ctrl.unblockIp('203.0.113.55', 'admin@example.com');
  assert.equal(removed, true);
  assert.equal(ctrl.isIpBlocked('203.0.113.55'), null);

  // Ban auto-expires after 30 minutes
  ctrl.banIp('203.0.113.56', 'Test ban', 5);
  assert.ok(ctrl.isIpBlocked('203.0.113.56'));
  now += 31 * 60_000;
  assert.equal(ctrl.isIpBlocked('203.0.113.56'), null);
});

// Test 7: ALLOW_IPS exemption & TRUST_PROXY safety guard in production
test('7. ALLOW_IPS bypasses limits/bans and missing TRUST_PROXY pauses IP ban in production', () => {
  const allowCtrl = new SecurityController({
    allowIpsRaw: '192.0.2.100, 198.51.100.200',
    apiRateLimitPerMinute: 5,
  });
  for (let i = 0; i < 12; i += 1) {
    assert.equal(allowCtrl.checkRateLimit('192.0.2.100', true).allowed, true);
  }
  assert.equal(allowCtrl.banIp('192.0.2.100', 'ignored', 5), null);

  const unsafeProd = new SecurityController({
    isProduction: true,
    isCloudRun: false,
    trustProxyRaw: '',
  });
  assert.equal(unsafeProd.trustProxyConfigured, false);
  assert.equal(unsafeProd.ipBlockingActive, false);
  assert.equal(unsafeProd.banIp('203.0.113.99', 'should pause', 5), null);

  const cloudRunProd = new SecurityController({
    isProduction: true,
    isCloudRun: true,
  });
  assert.equal(cloudRunProd.trustProxyConfigured, true);
  assert.equal(cloudRunProd.trustProxyValue, 1);
  assert.equal(cloudRunProd.ipBlockingActive, true);
});

// Test 8: Security headers & CSP (enforcing vs report-only vs dev)
test('8. Security headers emit CSP, HSTS, anti-framing in production and support CSP_REPORT_ONLY', () => {
  const prodHeaders = buildSecurityHeaders({ isProduction: true, cspReportOnly: false });
  assert.ok(prodHeaders['Content-Security-Policy']?.includes("frame-ancestors 'none'"));
  const directives = prodHeaders['Content-Security-Policy'].split('; ');
  assert.deepEqual(directives.filter(d => d.includes('kuula.co')), [
    "frame-src 'self' https://*.firebaseapp.com https://accounts.google.com https://kuula.co https://drive.google.com https://www.youtube-nocookie.com",
  ]);
  assert.ok(prodHeaders['Strict-Transport-Security']?.includes('max-age=31536000'));
  assert.equal(prodHeaders['X-Content-Type-Options'], 'nosniff');

  const reportOnly = buildSecurityHeaders({ isProduction: true, cspReportOnly: true });
  assert.ok(reportOnly['Content-Security-Policy-Report-Only']);
  assert.equal(reportOnly['Content-Security-Policy'], undefined);

  const devHeaders = buildSecurityHeaders({ isProduction: false, cspReportOnly: false });
  assert.equal(devHeaders['Content-Security-Policy'], undefined);
  assert.equal(devHeaders['X-Content-Type-Options'], 'nosniff');
});

// Test 9: Telegram alerting mock, cooldown deduplication & PII redaction
test('9. Telegram alerts fire via mock fetch, enforce cooldown, and redact sensitive tokens/PII', async () => {
  const calls: { url: string; body: string }[] = [];
  let now = 1_700_000_000_000;

  const mockFetch = (async (url: string | URL, init?: RequestInit) => {
    calls.push({ url: String(url), body: String(init?.body ?? '') });
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  }) as typeof fetch;

  const alerts = new AlertManager({
    telegramBotToken: '123456:TEST_TOKEN_MOCK',
    telegramChatId: '-100999888',
    cooldownMinutes: 10,
    fetchImpl: mockFetch,
    nowFn: () => now,
  });

  const first = await alerts.recordSignal(
    'ip_banned',
    'IP 203.0.113.10 bearer abc123.def456 email user@example.com phone 0912345678',
  );
  assert.equal(first?.triggered, true);
  assert.equal(first?.channels.telegram, 'sent');
  assert.equal(calls.length, 1);
  assert.ok(calls[0].url.includes('https://api.telegram.org/bot'));
  assert.ok(!calls[0].body.includes('abc123.def456'));
  assert.ok(!calls[0].body.includes('user@example.com'));
  assert.ok(!calls[0].body.includes('0912345678'));

  // Within 10-minute cooldown -> throttled
  const second = await alerts.recordSignal('ip_banned', 'Another IP banned');
  assert.equal(second?.throttled, true);
  assert.equal(calls.length, 1);

  // After cooldown -> sends again
  now += 11 * 60_000;
  const third = await alerts.recordSignal('ip_banned', 'Third IP banned');
  assert.equal(third?.triggered, true);
  assert.equal(calls.length, 2);
});

// Test 10: SSRF protection on Webhook URL & alert sanitizer
test('10. Webhook alerting enforces HTTPS and blocks SSRF loopback/private/metadata addresses', () => {
  assert.equal(isSafeWebhookUrl('https://hooks.slack.com/services/T000/B000/XXX'), true);
  assert.equal(isSafeWebhookUrl('http://hooks.slack.com/services/insecure'), false);
  assert.equal(isSafeWebhookUrl('https://127.0.0.1/hook'), false);
  assert.equal(isSafeWebhookUrl('https://localhost:8080/hook'), false);
  assert.equal(isSafeWebhookUrl('https://169.254.169.254/latest/meta-data/'), false);
  assert.equal(isSafeWebhookUrl('https://10.0.0.5/internal'), false);
  assert.equal(isSafeWebhookUrl('https://192.168.1.1/admin'), false);

  const sanitized = sanitizeAlertText('secret=myTopSecret123\nnextline');
  assert.ok(!sanitized.includes('myTopSecret123'));
  assert.ok(!sanitized.includes('\n'));
});

// Test 11: Server-side Firebase RS256 token verification & AI quota limiter
test('11. Token verifier checks RS256 signature, expiry, verified admin email & AI quota limits', async () => {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });

  const projectId = 'spring-town-test';
  const adminEmails = parseAdminEmails('son0942475909@gmail.com');
  const certProvider = { getCerts: async () => ({ 'test-kid-1': publicKey }) };
  const nowSec = 1_700_000_000;

  // Valid admin token
  const adminToken = signTestJwt(
    privateKey,
    { alg: 'RS256', kid: 'test-kid-1' },
    {
      aud: projectId,
      iss: `https://securetoken.google.com/${projectId}`,
      sub: 'uid-admin-1',
      iat: nowSec - 60,
      exp: nowSec + 3600,
      email: 'son0942475909@gmail.com',
      email_verified: true,
    },
  );
  assert.equal(extractBearerToken(`Bearer ${adminToken}`), adminToken);

  const okRes = await verifyFirebaseIdToken(adminToken, {
    projectId,
    adminEmails,
    certProvider,
    nowSec,
    requireAdmin: true,
  });
  assert.equal(okRes.ok, true);
  assert.equal(okRes.user?.isAdmin, true);

  // Non-admin verified user -> 403 Forbidden
  const nonAdminToken = signTestJwt(
    privateKey,
    { alg: 'RS256', kid: 'test-kid-1' },
    {
      aud: projectId,
      iss: `https://securetoken.google.com/${projectId}`,
      sub: 'uid-customer-2',
      iat: nowSec - 60,
      exp: nowSec + 3600,
      email: 'customer@example.com',
      email_verified: true,
    },
  );
  const forbiddenRes = await verifyFirebaseIdToken(nonAdminToken, {
    projectId,
    adminEmails,
    certProvider,
    nowSec,
    requireAdmin: true,
  });
  assert.equal(forbiddenRes.ok, false);
  assert.equal(forbiddenRes.status, 403);

  // Expired token -> 401 Unauthorized
  const expiredToken = signTestJwt(
    privateKey,
    { alg: 'RS256', kid: 'test-kid-1' },
    {
      aud: projectId,
      iss: `https://securetoken.google.com/${projectId}`,
      sub: 'uid-admin-1',
      iat: nowSec - 7200,
      exp: nowSec - 10,
      email: 'son0942475909@gmail.com',
      email_verified: true,
    },
  );
  const expiredRes = await verifyFirebaseIdToken(expiredToken, {
    projectId,
    adminEmails,
    certProvider,
    nowSec,
    requireAdmin: true,
  });
  assert.equal(expiredRes.ok, false);
  assert.equal(expiredRes.status, 401);

  // AI Quota Limiter: 2/min and 3/day
  let mockNow = 1_700_000_000_000;
  const quota = new AiQuotaLimiter({ perMinute: 2, perDay: 3, nowFn: () => mockNow });
  assert.equal(quota.checkAndConsume('uid-admin-1').allowed, true);
  assert.equal(quota.checkAndConsume('uid-admin-1').allowed, true);
  assert.equal(quota.checkAndConsume('uid-admin-1').allowed, false); // exceeds per-minute
  mockNow += 65_000;
  assert.equal(quota.checkAndConsume('uid-admin-1').allowed, true); // 3rd today
  assert.equal(quota.checkAndConsume('uid-admin-1').allowed, false); // exceeds per-day
});

// Test 12: Layer 13 server-only internal portal RBAC + 13 defense layers overview
test('12. Layer 13 verifyInternalPortalAccess enforces Admin/active Partner RBAC and server-only internal data integrity', async () => {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });

  const projectId = 'vinhomes-mylam-test';
  const adminEmails = parseAdminEmails('son0942475909@gmail.com');
  const certProvider = { getCerts: async () => ({ 'kid-13': publicKey }) };
  const nowSec = 1_700_000_000;

  const makeToken = (sub: string, email: string) =>
    signTestJwt(
      privateKey,
      { alg: 'RS256', kid: 'kid-13' },
      {
        aud: projectId,
        iss: `https://securetoken.google.com/${projectId}`,
        sub,
        iat: nowSec - 60,
        exp: nowSec + 3600,
        email,
        email_verified: true,
      },
    );

  // Admin succeeds directly without Firestore partner check
  const adminRes = await verifyInternalPortalAccess(
    makeToken('uid-admin', 'son0942475909@gmail.com'),
    {
      projectId,
      adminEmails,
      certProvider,
      nowSec,
      roleChecker: async () => false,
    },
  );
  assert.equal(adminRes.ok, true);
  assert.equal(adminRes.role, 'admin');

  // Active Partner succeeds via roleChecker
  const partnerRes = await verifyInternalPortalAccess(
    makeToken('uid-partner-active', 'partner@example.com'),
    {
      projectId,
      adminEmails,
      certProvider,
      nowSec,
      roleChecker: async (uid) => uid === 'uid-partner-active',
    },
  );
  assert.equal(partnerRes.ok, true);
  assert.equal(partnerRes.role, 'partner');

  // Customer or pending partner gets 403 Forbidden
  const customerRes = await verifyInternalPortalAccess(
    makeToken('uid-customer', 'customer@example.com'),
    {
      projectId,
      adminEmails,
      certProvider,
      nowSec,
      roleChecker: async () => false,
    },
  );
  assert.equal(customerRes.ok, false);
  assert.equal(customerRes.status, 403);

  // Security overview reports all 13 layers
  const ctrl = new SecurityController({ isProduction: true, isCloudRun: true });
  const overview = ctrl.getOverview();
  assert.equal(overview.layers.length, 13);
  assert.equal(overview.layers[12].id, 13);

  // parseAdminEmails must NEVER grant fallback admin when ADMIN_EMAILS is missing or empty
  assert.equal(parseAdminEmails(undefined).size, 0);
  assert.equal(parseAdminEmails('').size, 0);
  assert.equal(parseAdminEmails('   ').size, 0);

  // Private internal-projects.json must NOT be tracked inside server/data/
  assert.equal(
    fs.existsSync(path.resolve(process.cwd(), 'server', 'data', 'internal-projects.json')),
    false,
    'server/data/internal-projects.json must not exist in repository',
  );

  // Verify public internal-projects.example.json template structure & zero phone PII
  const rawJson = fs.readFileSync(
    path.resolve(process.cwd(), 'internal-projects.example.json'),
    'utf-8',
  );
  const parsed = JSON.parse(rawJson) as {
    memberProjects: { id: string; name: string; memberOnly?: boolean }[];
    featuredUnits: { id: string; code: string; priceLabelType: string }[];
    projectNews: { id: string; title: string }[];
  };
  assert.ok(parsed.memberProjects.length >= 1);
  assert.ok(parsed.memberProjects.every((p) => p.memberOnly === true));
  assert.ok(parsed.featuredUnits.length >= 1);
  assert.ok(parsed.projectNews.length >= 1);
  // No Vietnamese mobile phone numbers leaked in example data
  assert.equal(/\b0[35789]\d{8}\b/.test(rawJson), false);
});

// Test 13: Named Firestore Database ID for Partners & zero leaked files in public/assets/aistudio
test('13. Partner Firestore verifier targets named firestoreDatabaseId and public directory leaks zero internal configs', () => {
  const dbId = readDefaultFirestoreDatabaseId();
  assert.notEqual(dbId, '(default)', 'Named Firestore databaseId must be loaded from firebase-applet-config.json');
  const docUrl = buildFirestoreUserDocUrl('zesty-mediator-25jvd', 'partner-uid-1');
  assert.ok(docUrl.includes(`/databases/${encodeURIComponent(dbId)}/documents/users/partner-uid-1`));

  const leakedDir = path.resolve(process.cwd(), 'public', 'assets', 'aistudio');
  assert.equal(fs.existsSync(leakedDir), false, 'public/assets/aistudio must not exist');
});

// Test 14: Static asset exemption prevents office NAT auto-ban & PublicLeadVault guarantees zero lead loss
test('14. Firewall exempts safe static assets from rate-limit exhaustion and PublicLeadVault validates/backs up leads', () => {
  assert.equal(isStaticAssetRequest('GET', '/assets/index-abc123.js'), true);
  assert.equal(isStaticAssetRequest('GET', '/src/assets/images/hero.jpg'), true);
  assert.equal(isStaticAssetRequest('GET', '/bia-video/ban-do.webp'), true);
  assert.equal(isStaticAssetRequest('HEAD', '/bia-video/nghi-duong.webp'), true);
  assert.equal(isStaticAssetRequest('POST', '/bia-video/ban-do.webp'), false);
  assert.equal(isStaticAssetRequest('GET', '/videos/unknown.mp4'), false);
  assert.equal(isStaticAssetRequest('GET', '/api/internal/projects'), false);
  assert.equal(isStaticAssetRequest('POST', '/assets/index-abc123.js'), false);
  const prodHeaders = buildSecurityHeaders({ isProduction: true, cspReportOnly: false });
  assert.ok(
    prodHeaders['Content-Security-Policy']?.includes("media-src 'self' https://pub-3c1239e561c44b9d85d1d4ce62d02be7.r2.dev"),
    'Production CSP must allow Cloudflare R2 video playback via media-src',
  );

  const ctrl = new SecurityController({
    isProduction: true,
    rateLimitPerMinute: 10,
    apiRateLimitPerMinute: 5,
  });
  const mw = ctrl.firewallMiddleware();
  // 25 concurrent static asset loads from shared office Wi-Fi IP must all pass without 429
  for (let i = 0; i < 25; i += 1) {
    const assetReq = createMockReqRes({
      ip: '198.51.100.77',
      method: 'GET',
      path: `/assets/chunk-${i}.js`,
    });
    mw(assetReq.req, assetReq.res, assetReq.next);
    assert.equal(assetReq.getResult().nextCalled, true);
  }

  // Arbitrary extension paths (GET /abc.png, GET /x/y.js) and dev paths in prod must NOT bypass rate limits
  assert.equal(isStaticAssetRequest('GET', '/abc.png', true), false);
  assert.equal(isStaticAssetRequest('GET', '/x/y.js', true), false);
  assert.equal(isStaticAssetRequest('GET', '/@vite/client', true), false);
  assert.equal(isStaticAssetRequest('GET', '/@vite/client', false), true);

  for (let i = 0; i < 10; i += 1) {
    const reqPath = i % 2 === 0 ? '/abc.png' : '/x/y.js';
    const r = createMockReqRes({ ip: '198.51.100.78', method: 'GET', path: reqPath });
    mw(r.req, r.res, r.next);
    assert.equal(r.getResult().nextCalled, true);
  }
  const blockedPng = createMockReqRes({ ip: '198.51.100.78', method: 'GET', path: '/abc.png' });
  mw(blockedPng.req, blockedPng.res, blockedPng.next);
  assert.equal(blockedPng.getResult().statusCode, 429);
  const blockedJs = createMockReqRes({ ip: '198.51.100.78', method: 'GET', path: '/x/y.js' });
  mw(blockedJs.req, blockedJs.res, blockedJs.next);
  assert.equal(blockedJs.getResult().statusCode, 429);

  // PublicLeadVault validation, honeypot trap, and rate limit
  let now = 1_700_000_000_000;
  const vault = new PublicLeadVault({ nowFn: () => now });

  const badLead = vault.submit('203.0.113.88', { fullName: 'A', phone: '123', interest: '' });
  assert.equal(badLead.ok, false);
  assert.equal(badLead.status, 400);

  const botLead = vault.submit('203.0.113.88', {
    fullName: 'Spam Bot',
    phone: '0912345678',
    interest: 'Phân khu A',
    honeypot: 'https://evil.bot',
  });
  assert.equal(botLead.ok, true);
  assert.equal(botLead.silentDrop, true);
  assert.equal(vault.listRecent().length, 0);

  for (let i = 0; i < 5; i += 1) {
    const okLead = vault.submit('203.0.113.89', {
      id: `lead-test-${i}`,
      fullName: `Khách hàng ${i}`,
      phone: '0912 345 678',
      interest: 'Phân khu A · Ven hồ',
    });
    assert.equal(okLead.ok, true);
  }
  assert.equal(vault.listRecent().length, 5);

  const sixthLead = vault.submit('203.0.113.89', {
    fullName: 'Khách vượt ngưỡng',
    phone: '0912 345 678',
    interest: 'Phân khu B',
  });
  assert.equal(sixthLead.ok, false);
  assert.equal(sixthLead.status, 429);
});



test('Test 15: Standard compression middleware compresses >=1KB text, respects HEAD and no-transform', async () => {
  const { default: compression } = await import('compression');
  const { default: express } = await import('express');
  const zlib = await import('node:zlib');

  const app = express();
  app.use(compression({ threshold: 1024 }));
  app.get('/big', (_req, res) => {
    res.type('text/plain').send('Vinhomes My Lam '.repeat(200));
  });
  app.get('/no-transform', (_req, res) => {
    res.setHeader('Cache-Control', 'no-transform');
    res.type('text/plain').send('Vinhomes My Lam '.repeat(200));
  });

  const srv = await new Promise<import('node:http').Server>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  try {
    const addr = srv.address();
    assert.ok(addr && typeof addr === 'object');
    const base = `http://127.0.0.1:${addr.port}`;

    // GET /big with Accept-Encoding: gzip must be gzip-compressed and decompress cleanly
    const http = await import('node:http');
    const getRaw = (pathStr: string, method = 'GET') =>
      new Promise<{ status: number; headers: import('node:http').IncomingHttpHeaders; body: Buffer }>(
        (resolve, reject) => {
          const req = http.request(
            `${base}${pathStr}`,
            { method, headers: { 'Accept-Encoding': 'gzip' } },
            (res) => {
              const chunks: Buffer[] = [];
              res.on('data', (c: Buffer) => chunks.push(c));
              res.on('end', () =>
                resolve({
                  status: res.statusCode ?? 0,
                  headers: res.headers,
                  body: Buffer.concat(chunks),
                }),
              );
            },
          );
          req.on('error', reject);
          req.end();
        },
      );

    const bigRes = await getRaw('/big', 'GET');
    assert.equal(bigRes.status, 200);
    assert.equal(bigRes.headers['content-encoding'], 'gzip');
    const decoded = zlib.gunzipSync(bigRes.body).toString('utf-8');
    assert.equal(decoded, 'Vinhomes My Lam '.repeat(200));

    // HEAD /big must return empty body
    const headRes = await getRaw('/big', 'HEAD');
    assert.equal(headRes.status, 200);
    assert.equal(headRes.body.length, 0);

    // Cache-Control: no-transform must skip compression
    const ntRes = await getRaw('/no-transform', 'GET');
    assert.equal(ntRes.status, 200);
    assert.equal(ntRes.headers['content-encoding'], undefined);
  } finally {
    await new Promise<void>((resolve) => srv.close(() => resolve()));
  }
});

test('Test 16: PublicLeadVault generates server UUIDs, never overwrites duplicate client ids, and rotates JSONL logs', () => {
  const vault = new PublicLeadVault();
  const sharedClientId = 'lead-shared-123';

  const first = vault.submit('198.51.100.11', {
    id: sharedClientId,
    fullName: 'Nguyễn Văn A',
    phone: '0912345678',
    interest: 'Phân khu A',
  });
  const second = vault.submit('198.51.100.11', {
    id: sharedClientId,
    fullName: 'Trần Thị B',
    phone: '0987654321',
    interest: 'Phân khu B',
  });

  assert.equal(first.ok, true);
  assert.equal(second.ok, true);
  assert.ok(first.lead && second.lead);
  assert.notEqual(first.lead.id, second.lead.id);
  assert.notEqual(first.lead.id, sharedClientId);
  assert.equal(first.lead.clientId, sharedClientId);
  assert.equal(second.lead.clientId, sharedClientId);

  // Re-submitting with the server-generated id of the first lead must also NOT overwrite it
  const replay = vault.submit('198.51.100.12', {
    id: first.lead.id,
    fullName: 'Ghi Đè Thử',
    phone: '0900000001',
    interest: 'Phân khu C',
  });
  assert.equal(replay.ok, true);
  assert.equal(vault.listRecent().length, 3);
  const originalStillIntact = vault.listRecent().find((l) => l.id === first.lead!.id);
  assert.equal(originalStillIntact?.fullName, 'Nguyễn Văn A');

  // Verify JSONL rotation keeps at most 3 files (leads-backup.jsonl, .1, .2)
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vml-lead-rot-'));
  try {
    const rotatingVault = new PublicLeadVault({
      logDir: tmpDir,
      maxFileBytes: 220,
      maxFiles: 3,
    });
    for (let i = 0; i < 6; i += 1) {
      const r = rotatingVault.submit(`198.51.100.${50 + i}`, {
        fullName: `Khách Rotation ${i}`,
        phone: '0912345678',
        interest: 'Phân khu A · Ven hồ nghỉ dưỡng khoáng nóng',
      });
      assert.equal(r.ok, true);
    }
    const files = fs.readdirSync(tmpDir).filter((f) => f.startsWith('leads-backup.jsonl'));
    assert.ok(files.length >= 2 && files.length <= 3, `Expected 2..3 rotated files, got ${files.join(', ')}`);
    assert.equal(fs.existsSync(path.join(tmpDir, 'leads-backup.jsonl.3')), false);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Test 17: PublicAdvisorGuard enforces 24h TTL, LRU eviction, and rolling global daily cap', () => {
  let now = 1_700_000_000_000;
  const guard = new PublicAdvisorGuard({
    ttlMs: 1_000,
    maxEntries: 2,
    globalDailyLimit: 2,
    nowFn: () => now,
  });

  const k1 = guard.buildCacheKey({
    goal: 'nghi_duong',
    priceBillion: 10,
    equityPercent: 30,
    loanYears: 20,
    annualRate: 8,
    zone: 'A',
  });
  const k2 = guard.buildCacheKey({
    goal: 'dau_tu',
    priceBillion: 12,
    equityPercent: 40,
    loanYears: 15,
    annualRate: 9,
    zone: 'B',
  });
  const k3 = guard.buildCacheKey({
    goal: 'tich_san',
    priceBillion: 15,
    equityPercent: 50,
    loanYears: 10,
    annualRate: 7.5,
    zone: 'C',
  });

  // First call consumes budget and stores cache
  assert.equal(guard.consumeGlobalBudget(), true);
  guard.setCached(k1, 'Gợi ý 1', 'gemini');
  assert.equal(guard.getGlobalUsedToday(), 1);

  // Cache hit returns cached result without consuming global budget again
  const hit1 = guard.getCached(k1);
  assert.equal(hit1?.answer, 'Gợi ý 1');
  assert.equal(hit1?.source, 'gemini');
  assert.equal(guard.getGlobalUsedToday(), 1);

  // Second budget slot consumed; third rejected until 24h window rolls over
  assert.equal(guard.consumeGlobalBudget(), true);
  assert.equal(guard.consumeGlobalBudget(), false);
  assert.equal(guard.getGlobalUsedToday(), 2);

  // LRU eviction keeps k1 (recently accessed) and k3 when inserting into size-2 cache after k2
  guard.setCached(k2, 'Gợi ý 2', 'gemini');
  assert.ok(guard.getCached(k1)); // refreshes k1 as most-recently-used
  guard.setCached(k3, 'Gợi ý 3', 'fallback');
  assert.equal(guard.getCached(k2), null);
  assert.equal(guard.getCached(k1)?.answer, 'Gợi ý 1');
  assert.equal(guard.getCached(k3)?.answer, 'Gợi ý 3');

  // TTL expires cache entries after ttlMs
  now += 1_500;
  assert.equal(guard.getCached(k1), null);
  assert.equal(guard.getCached(k3), null);

  // Rolling 24h window frees global budget
  now += 24 * 60 * 60_000;
  assert.equal(guard.getGlobalUsedToday(), 0);
  assert.equal(guard.consumeGlobalBudget(), true);
});

test('Test 18: isAllowedPublicPostOrigin blocks cross-site and untrusted origins while allowing expected origins', () => {
  const allowedOrigin = 'https://vinhomesmylam.example';

  assert.equal(
    isAllowedPublicPostOrigin({
      origin: allowedOrigin,
      secFetchSite: 'same-origin',
      allowedOrigin,
      isProduction: true,
    }),
    true,
  );
  assert.equal(
    isAllowedPublicPostOrigin({
      origin: undefined,
      secFetchSite: undefined,
      allowedOrigin,
      isProduction: true,
    }),
    true,
  );
  assert.equal(
    isAllowedPublicPostOrigin({
      origin: allowedOrigin,
      secFetchSite: 'cross-site',
      allowedOrigin,
      isProduction: true,
    }),
    false,
  );
  assert.equal(
    isAllowedPublicPostOrigin({
      origin: 'https://evil.example',
      secFetchSite: 'same-site',
      allowedOrigin,
      isProduction: true,
    }),
    false,
  );
  assert.equal(
    isAllowedPublicPostOrigin({
      origin: 'not-a-url',
      allowedOrigin,
      isProduction: true,
    }),
    false,
  );
  assert.equal(
    isAllowedPublicPostOrigin({
      origin: 'http://localhost:5173',
      allowedOrigin,
      isProduction: false,
    }),
    true,
  );
  assert.equal(
    isAllowedPublicPostOrigin({
      origin: 'http://127.0.0.1:3000',
      allowedOrigin,
      isProduction: true,
    }),
    false,
  );
});

test('Test 19: AlertManager.sendLeadNotification uses lead_notification type, redacts PII in history, and sets redirect: error', async () => {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  const manager = new AlertManager({
    telegramBotToken: '123:test-token',
    telegramChatId: '-100123456',
    fetchImpl: async (url, init) => {
      calls.push({ url: String(url), init });
      return new Response('{"ok":true}', { status: 200 });
    },
  });

  await manager.sendLeadNotification({
    fullName: 'Nguyễn Văn Bảo Mật',
    phone: '0912345678',
    interest: 'Biệt thự khoáng nóng',
    source: 'Web dự án',
  });

  assert.equal(calls.length, 1);
  assert.equal(calls[0].init?.redirect, 'error');

  const history = manager.getRecentDispatches();
  assert.equal(history.length, 1);
  assert.equal(history[0].type, 'lead_notification');
  assert.equal(history[0].message.includes('0912345678'), false);
});

test('Test 20: verifyFirebaseIdToken force-refreshes certs once when token kid is rotated', async () => {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
  const nowSec = Math.floor(Date.now() / 1000);
  const projectId = 'demo-vml-project';

  const b64u = (input: Buffer | string) =>
    Buffer.from(input)
      .toString('base64')
      .replace(/=+$/g, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_');

  const headerSeg = b64u(JSON.stringify({ alg: 'RS256', typ: 'JWT', kid: 'kid-new-2026' }));
  const payloadSeg = b64u(
    JSON.stringify({
      aud: projectId,
      iss: `https://securetoken.google.com/${projectId}`,
      sub: 'uid-rotated-1',
      exp: nowSec + 3600,
      iat: nowSec - 10,
      email: 'partner@vinhomesmylam.example',
      email_verified: true,
    }),
  );
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(`${headerSeg}.${payloadSeg}`);
  signer.end();
  const sigSeg = b64u(signer.sign(privateKey));
  const token = `${headerSeg}.${payloadSeg}.${sigSeg}`;

  const refreshFlags: Array<boolean | undefined> = [];
  const result = await verifyFirebaseIdToken(token, {
    projectId,
    adminEmails: new Set(),
    certProvider: {
      async getCerts(forceRefresh?: boolean): Promise<Record<string, string>> {
        refreshFlags.push(forceRefresh);
        if (forceRefresh) {
          return { 'kid-new-2026': publicKey };
        }
        return { 'kid-old-2025': publicKey };
      },
    },
  });

  assert.equal(result.ok, true);
  assert.equal(result.user?.uid, 'uid-rotated-1');
  assert.deepEqual(refreshFlags, [false, true]);
});

test('Test 21: firestore.rules allows empty domain, up to 16 sections, and restricts imageSrc scheme', () => {
  const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
  const rules = fs.readFileSync(rulesPath, 'utf-8');

  assert.match(rules, /data\.domain is string && data\.domain\.size\(\) <= 120/);
  assert.match(rules, /data\.sectionOrder\.size\(\) <= 16/);
  assert.match(rules, /data\.hiddenSections\.size\(\) <= 16/);
  assert.match(
    rules,
    /data\.imageSrc == '' \|\| data\.imageSrc\.matches\('\^\(\/src\/assets\/\|https:\/\/\)\.\+'\)/,
  );
});


