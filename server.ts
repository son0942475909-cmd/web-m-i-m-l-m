import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { createAlertManagerFromEnv } from './server/alerts.ts';
import {
  AiQuotaLimiter,
  extractBearerToken,
  parseAdminEmails,
  verifyFirebaseIdToken,
  verifyInternalPortalAccess,
  type VerifiedFirebaseUser,
} from './server/auth.ts';
import {
  createSecurityControllerFromEnv,
  normalizeClientIp,
} from './server/firewall.ts';
import compression from 'compression';
import { PublicLeadVault, type LeadSubmissionInput } from './server/leadsBackup.ts';
import { isAllowedPublicPostOrigin, PublicAdvisorGuard } from './server/publicAdvisor.ts';
import { getRouteMetadata, isKnownAppPath, resolveRouteFromLocation } from './src/services/routing.ts';
import { defaultOrigin, pageDocument, siteOrigin } from './server/pageMetadata.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR =
  path.basename(__dirname) === 'dist-server' ? path.resolve(__dirname, '..') : __dirname;

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const GEMINI_MODEL = (process.env.GEMINI_MODEL || 'gemini-4-hydrogen').trim();

function createGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');

  const SITE_ORIGIN = siteOrigin(process.env.SITE_ORIGIN);
  const alertManager = createAlertManagerFromEnv(process.env);
  const security = createSecurityControllerFromEnv(process.env, alertManager);
  const adminEmails = parseAdminEmails(process.env.ADMIN_EMAILS);
  const aiQuota = new AiQuotaLimiter({
    perMinute: security.aiPerMinute,
    perDay: security.aiPerDay,
  });
  const publicAdvisorGuard = new PublicAdvisorGuard({
    globalDailyLimit: Number(process.env.PUBLIC_AI_DAILY_CAP || 300),
  });
  const leadVault = new PublicLeadVault({
    logDir: process.env.SECURITY_LOG_DIR,
  });

  if (security.trustProxyValue !== false) {
    app.set('trust proxy', security.trustProxyValue);
  }

  // Layer 5: Security headers & CSP
  app.use(security.headersMiddleware());

  // HTTP response compression (standard Express compression middleware)
  app.use(compression({ threshold: 1024 }));

  // Body parsing (accepts both JSON API payloads and browser CSP reports, capped to 64kb)
  app.use(
    express.json({
      limit: '64kb',
      type: ['application/json', 'application/csp-report', 'application/reports+json'],
    }),
  );

  // Layers 2, 3, 4: Server firewall, rate limiting & auto IP blocking
  app.use(security.firewallMiddleware());

  async function requireVerifiedAdmin(
    req: Request,
    res: Response,
  ): Promise<VerifiedFirebaseUser | null> {
    const ip = normalizeClientIp(req.ip || req.socket?.remoteAddress);
    const token = extractBearerToken(req.headers.authorization);
    if (!token) {
      security.recordAuthEvent(ip, 401, req.path, 'Thiếu mã xác thực quản trị viên');
      res.status(401).json({
        error: 'Cần đăng nhập bằng tài khoản Google Quản trị viên để thực hiện thao tác này.',
      });
      return null;
    }

    const verified = await verifyFirebaseIdToken(token, {
      adminEmails,
      requireAdmin: true,
    });

    if (!verified.ok || !verified.user) {
      const code = verified.status === 403 ? 403 : 401;
      security.recordAuthEvent(
        ip,
        code,
        req.path,
        verified.error || 'Xác thực quản trị thất bại',
      );
      res.status(code).json({
        error: verified.error || 'Không có quyền truy cập khu quản trị.',
      });
      return null;
    }

    return verified.user;
  }

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Zero-loss public lead backup & instant Telegram/Webhook alert
  app.post('/api/leads/public', async (req, res) => {
    if (
      !isAllowedPublicPostOrigin({
        origin: req.headers.origin,
        secFetchSite: req.headers['sec-fetch-site'],
        allowedOrigin: SITE_ORIGIN,
        isProduction: IS_PROD,
      })
    ) {
      return res.status(403).json({
        error: 'Yêu cầu không hợp lệ (nguồn truy cập không được phép).',
      });
    }
    const ip = normalizeClientIp(req.ip || req.socket?.remoteAddress);
    const result = leadVault.submit(ip, (req.body ?? {}) as LeadSubmissionInput);
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error });
    }
    if (result.lead && !result.silentDrop) {
      void alertManager.sendLeadNotification({
        fullName: result.lead.fullName,
        phone: result.lead.phone,
        interest: result.lead.interest,
        source: result.lead.source,
      });
    }
    return res.json({ ok: true, lead: result.lead ?? null });
  });

  // Admin-only endpoint to retrieve backed-up public leads
  app.get('/api/leads/backup', async (req, res) => {
    const adminUser = await requireVerifiedAdmin(req, res);
    if (!adminUser) return;
    res.setHeader('Cache-Control', 'private, no-store');
    return res.json({ ok: true, leads: leadVault.listRecent(100) });
  });

  // Layer 5: Browser CSP violation report collector
  app.post('/api/security/csp-report', (req, res) => {
    const ip = normalizeClientIp(req.ip || req.socket?.remoteAddress);
    const body = (req.body ?? {}) as Record<string, unknown>;
    const report = (body['csp-report'] ?? body) as Record<string, unknown>;
    const directive = String(
      report['violated-directive'] ?? report['effective-directive'] ?? 'unknown',
    );
    const blockedUri = String(report['blocked-uri'] ?? report['blockedURL'] ?? 'inline');
    security.recordCspReport(ip, directive, blockedUri);
    res.status(204).end();
  });

  // Admin Security & Alerts endpoints (always verified server-side)
  app.get('/api/security/overview', async (req, res) => {
    const adminUser = await requireVerifiedAdmin(req, res);
    if (!adminUser) return;
    res.json(security.getOverview());
  });

  app.post('/api/security/unblock', async (req, res) => {
    const adminUser = await requireVerifiedAdmin(req, res);
    if (!adminUser) return;
    const rawIp = typeof req.body?.ip === 'string' ? req.body.ip.trim() : '';
    if (!rawIp || rawIp.length > 64) {
      return res.status(400).json({ error: 'Địa chỉ IP cần bỏ chặn không hợp lệ.' });
    }
    const removed = security.unblockIp(rawIp, adminUser.email);
    return res.json({
      ok: true,
      removed,
      overview: security.getOverview(),
    });
  });

  app.post('/api/security/test-alert', async (req, res) => {
    const adminUser = await requireVerifiedAdmin(req, res);
    if (!adminUser) return;
    const result = await alertManager.sendTestAlert('Quản trị viên');
    security.appendLog({
      ip: normalizeClientIp(req.ip || req.socket?.remoteAddress),
      category: 'admin_action',
      severity: 'info',
      method: 'POST',
      path: '/api/security/test-alert',
      rule: `Quản trị viên gửi thử cảnh báo (Telegram: ${result.channels.telegram}, Webhook: ${result.channels.webhook})`,
      action: 'logged',
    });
    return res.json({ ok: true, result, overview: security.getOverview() });
  });

  // Layer 13: Server-only internal projects data (Admin & active Partner only)
  app.get('/api/internal/projects', async (req, res) => {
    const ip = normalizeClientIp(req.ip || req.socket?.remoteAddress);
    const token = extractBearerToken(req.headers.authorization);

    if (IS_PROD || token) {
      if (!token) {
        security.recordAuthEvent(ip, 401, req.path, 'Thiếu mã xác thực truy cập dữ liệu nội bộ');
        return res.status(401).json({
          error: 'Vui lòng đăng nhập bằng tài khoản Quản trị viên hoặc Đối tác để xem dữ liệu nội bộ.',
        });
      }
      const access = await verifyInternalPortalAccess(token, { adminEmails });
      if (!access.ok) {
        const code = access.status === 403 ? 403 : 401;
        security.recordAuthEvent(
          ip,
          code,
          req.path,
          access.error || 'Từ chối truy cập dữ liệu nội bộ',
        );
        return res.status(code).json({
          error: access.error || 'Bạn không có quyền xem dữ liệu dự án nội bộ.',
        });
      }
    } else {
      // Development preview only: require explicit demo role header ('admin' | 'partner')
      const demoRole = String(req.headers['x-demo-role'] ?? '').trim().toLowerCase();
      if (demoRole !== 'admin' && demoRole !== 'partner') {
        const code = demoRole === 'customer' ? 403 : 401;
        security.recordAuthEvent(
          ip,
          code,
          req.path,
          `Truy cập dữ liệu nội bộ không hợp lệ (vai trò: ${demoRole || 'chưa đăng nhập'})`,
        );
        return res.status(code).json({
          error: 'Chỉ Quản trị viên hoặc Đối tác mới được xem dữ liệu dự án nội bộ.',
        });
      }
    }

    const configuredPath = (process.env.INTERNAL_PROJECTS_PATH || '').trim();
    if (!configuredPath) {
      return res.status(503).json({
        error:
          'Chưa cấu hình biến môi trường INTERNAL_PROJECTS_PATH trỏ tới tệp dữ liệu dự án nội bộ ngoài repository.',
      });
    }

    const internalPath = path.resolve(configuredPath);
    try {
      const raw = fs.readFileSync(internalPath, 'utf-8');
      const payload = JSON.parse(raw) as Record<string, unknown>;
      res.setHeader('Cache-Control', 'private, no-store');
      return res.json(payload);
    } catch {
      return res.status(503).json({
        error: 'Không thể đọc tệp dữ liệu dự án nội bộ tại INTERNAL_PROJECTS_PATH.',
      });
    }
  });

  // Layer 6: Protected AI Sales Assistant with per-account quota
  app.post('/api/ai/sales-assistant', async (req, res) => {
    const ip = normalizeClientIp(req.ip || req.socket?.remoteAddress);
    try {
      let accountKey = `dev-preview:${ip}`;
      const token = extractBearerToken(req.headers.authorization);

      if (IS_PROD) {
        const adminUser = await requireVerifiedAdmin(req, res);
        if (!adminUser) return;
        accountKey = adminUser.uid;
      } else if (token) {
        const verified = await verifyFirebaseIdToken(token, {
          adminEmails,
          requireAdmin: true,
        });
        if (!verified.ok || !verified.user) {
          const code = verified.status === 403 ? 403 : 401;
          security.recordAuthEvent(ip, code, req.path, verified.error || 'Xác thực AI thất bại');
          return res.status(code).json({
            error: verified.error || 'Tài khoản không có quyền sử dụng Trợ lý AI.',
          });
        }
        accountKey = verified.user.uid;
      }

      const quota = aiQuota.checkAndConsume(accountKey);
      if (!quota.allowed) {
        return res.status(429).json({
          error: quota.reason || 'Bạn đã vượt hạn mức sử dụng Trợ lý AI.',
        });
      }

      const { mode, prompt, contextSummary } = req.body as {
        mode?: string;
        prompt?: string;
        contextSummary?: string;
      };

      const cleanPrompt = typeof prompt === 'string' ? prompt.trim().slice(0, 1200) : '';
      const cleanContext =
        typeof contextSummary === 'string' ? contextSummary.trim().slice(0, 4000) : '';

      if (!cleanPrompt) {
        return res.status(400).json({ error: 'Vui lòng nhập câu hỏi hoặc tình huống tư vấn.' });
      }

      const ai = createGeminiClient();
      if (!ai) {
        return res.status(503).json({
          error:
            'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Hãy kiểm tra mục Settings > Secrets để kích hoạt Trợ lý AI.',
        });
      }

      const systemInstruction =
        mode === 'roleplay'
          ? 'Bạn là chuyên gia huấn luyện bán hàng bất động sản cao cấp cho dự án Vinhomes Mỹ Lâm (đô thị nghỉ dưỡng khoáng nóng 540,25 ha tại Tuyên Quang). Hãy đưa ra kịch bản xử lý từ chối ngắn gọn, thực chiến, gồm: (1) Đồng cảm, (2) Dẫn chứng dự án cụ thể, (3) Câu hỏi chốt lịch hẹn. Trả lời bằng tiếng Việt rõ ràng, súc tích dưới 180 từ.'
          : 'Bạn là trợ lý phân tích dữ liệu kinh doanh bất động sản nội bộ của Vinhomes Mỹ Lâm. Dựa trên tóm tắt CRM được cung cấp, hãy trả lời ngắn gọn, chính xác bằng tiếng Việt, nêu rõ số liệu và gợi ý 2-3 hành động ưu tiên cho nhân viên kinh doanh. Không bịa số liệu ngoài ngữ cảnh. Giới hạn dưới 180 từ.';

      const fullContents = cleanContext
        ? `Dữ liệu CRM hiện tại:\n${cleanContext}\n\nYêu cầu của nhân viên:\n${cleanPrompt}`
        : cleanPrompt;

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: fullContents,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const answer = (response.text ?? '').trim();
      if (!answer) {
        security.recordServerError(ip, req.path);
        return res.status(502).json({
          error: 'Trợ lý AI chưa trả về nội dung. Vui lòng thử lại.',
        });
      }

      return res.json({
        answer,
        quota: {
          remainingMinute: quota.remainingMinute,
          remainingDay: quota.remainingDay,
        },
      });
    } catch (err: unknown) {
      security.recordServerError(ip, req.path);
      const message = err instanceof Error ? err.message : 'Lỗi kết nối Trợ lý AI.';
      return res.status(500).json({ error: message });
    }
  });

  // Public rate-limited AI Buyer Advisor (uses @google/genai when configured, cached + globally capped)
  const publicAdvisorQuota = new AiQuotaLimiter({ perMinute: 8, perDay: 60 });
  app.post('/api/ai/buyer-advisor', async (req, res) => {
    if (
      !isAllowedPublicPostOrigin({
        origin: req.headers.origin,
        secFetchSite: req.headers['sec-fetch-site'],
        allowedOrigin: SITE_ORIGIN,
        isProduction: IS_PROD,
      })
    ) {
      return res.status(403).json({
        error: 'Yêu cầu không hợp lệ (nguồn truy cập không được phép).',
      });
    }
    if (!req.is('application/json')) {
      return res.status(415).json({
        error: 'Yêu cầu phải sử dụng định dạng JSON (application/json).',
      });
    }
    const ip = normalizeClientIp(req.ip || req.socket?.remoteAddress);
    const quota = publicAdvisorQuota.checkAndConsume(`public-advisor:${ip}`);
    if (!quota.allowed) {
      return res.status(429).json({
        error: quota.reason || 'Bạn đã hỏi quá nhanh, vui lòng thử lại sau ít phút.',
      });
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const goalRaw = String(body.goal ?? 'nghi-duong');
    const goal =
      goalRaw === 'cho-thue' || goalRaw === 'tich-san' ? goalRaw : 'nghi-duong';
    const priceBillion = Math.min(50, Math.max(3, Number(body.propertyPriceBillion) || 8));
    const equityPercent = Math.min(90, Math.max(10, Number(body.equityPercent) || 30));
    const loanYears = Math.min(30, Math.max(5, Math.round(Number(body.loanYears) || 20)));
    const annualRate = Math.min(20, Math.max(0, Number(body.annualRatePercent) || 8.5));
    const zoneRaw = String(body.recommendedZone ?? 'B').toUpperCase();
    const zone = ['A', 'B', 'C', 'D'].includes(zoneRaw) ? zoneRaw : 'B';

    const cacheKey = publicAdvisorGuard.buildCacheKey({
      goal,
      priceBillion,
      equityPercent,
      loanYears,
      annualRate,
      zone,
    });
    const cached = publicAdvisorGuard.getCached(cacheKey);
    if (cached) {
      return res.json({ answer: cached.answer, source: cached.source, cached: true });
    }

    const goalLabel =
      goal === 'cho-thue'
        ? 'Đầu tư khai thác lưu trú'
        : goal === 'tich-san'
          ? 'Tích sản dài hạn'
          : 'Nghỉ dưỡng & Khoáng nóng';
    const equityBillion = Math.round(priceBillion * (equityPercent / 100) * 100) / 100;
    const loanBillion = Math.round((priceBillion - equityBillion) * 100) / 100;

    const fallbackAnswer = [
      `• Phân khu ưu tiên (Khu ${zone}): Phù hợp mục tiêu "${goalLabel}" với ngân sách dự kiến ~${priceBillion} tỷ (vốn tự có ${equityPercent}% ≈ ${equityBillion} tỷ).`,
      `• Quản trị dòng tiền: Phần vay dự kiến ~${loanBillion} tỷ trong ${loanYears} năm (${annualRate}%/năm); nên giữ quỹ dự phòng lãi suất 6–12 tháng khi dự án chưa công bố chính sách ưu đãi chính thức.`,
      `• Bước tiếp theo: Đăng ký nhận thông báo khi chủ đầu tư (Công ty CP ĐTXD Thái Sơn) công bố bảng hàng & tiến độ thanh toán chuẩn.`,
    ].join('\n');

    const ai = createGeminiClient();
    if (!ai || !publicAdvisorGuard.consumeGlobalBudget()) {
      return res.json({ answer: fallbackAnswer, source: 'fallback' });
    }

    try {
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: `Khách hàng quan tâm Vinhomes Mỹ Lâm (Tuyên Quang) với thông số tham khảo: mục tiêu "${goalLabel}", ngân sách ~${priceBillion} tỷ VNĐ, vốn tự có ${equityPercent}% (~${equityBillion} tỷ), vay ${loanBillion} tỷ trong ${loanYears} năm ở mức lãi suất giả định ${annualRate}%/năm. Phân khu đang đề xuất: Khu ${zone}. Hãy đưa ra 3 gạch đầu dòng ngắn gọn (dưới 110 từ, tiếng Việt) về: (1) Vì sao phân khu ${zone} phù hợp, (2) Lưu ý an toàn dòng tiền, (3) Việc cần kiểm tra trước khi xuống tiền (nhắc rõ dự án chưa mở bán chính thức).`,
        config: {
          systemInstruction:
            'Bạn là trợ lý tư vấn tài chính & quy hoạch cho website giới thiệu Vinhomes Mỹ Lâm (540,25 ha, 4 phân khu A ven hồ / B núi rừng & Onsen / C đồi & sân golf 18 hố ~109 ha / D cửa ngõ QL37). Luôn trung thực: chủ đầu tư chưa công bố bảng giá chính thức, mọi số liệu vay là ước tính tham khảo. Trả lời đúng 3 gạch đầu dòng ngắn gọn, không dùng markdown đậm thừa.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          maxOutputTokens: 220,
        },
      });
      const answer = (response.text ?? '').trim();
      if (answer) {
        publicAdvisorGuard.setCached(cacheKey, answer, 'gemini');
        return res.json({ answer, source: 'gemini' });
      }
      return res.json({ answer: fallbackAnswer, source: 'fallback' });
    } catch {
      return res.json({ answer: fallbackAnswer, source: 'fallback' });
    }
  });

  // Sitemap served from a single canonical origin (SITE_ORIGIN env var, never from untrusted Host headers)
  const robots = fs.readFileSync(path.resolve(ROOT_DIR, IS_PROD ? 'dist' : 'public', 'robots.txt'), 'utf8');
  app.get('/robots.txt', (_req, res) => {
    res.type('text/plain').send(robots.replaceAll(defaultOrigin, SITE_ORIGIN));
  });
  app.get('/sitemap.xml', (_req: Request, res: Response) => {
    const lastmod = '2026-12-23';
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${SITE_ORIGIN}/</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${SITE_ORIGIN}/du-an</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
</urlset>
`;
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(xml);
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    // Hashed Vite chunks (JS/CSS): safe to cache immutably for 1 year
    app.use(
      '/assets',
      express.static(path.join(distDir, 'assets'), {
        maxAge: '1y',
        immutable: true,
      }),
    );
    // Static project images: cache for 30 days
    app.use(
      '/src/assets',
      express.static(path.join(distDir, 'src/assets'), {
        maxAge: '30d',
      }),
    );
    // Social preview crawlers often read just the first HTML response. Cache only known
    // canonical routes, never arbitrary paths, query parameters or private user data.
    const template = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
    const pages = new Map<string, string>();
    app.get('*', (req, res, next) => {
      if (!isKnownAppPath(req.path)) return next();
      const { view, tab, partnerTab } = resolveRouteFromLocation(req.path);
      const meta = getRouteMetadata(view, tab, partnerTab);
      let html = pages.get(meta.canonicalPath);
      if (!html) {
        html = pageDocument(template, meta, SITE_ORIGIN);
        pages.set(meta.canonicalPath, html);
      }
      res.setHeader('Cache-Control', 'no-cache');
      if (meta.robots.startsWith('noindex')) res.setHeader('X-Robots-Tag', meta.robots);
      res.type('html').send(html);
    });
    app.use(
      express.static(distDir, {
        maxAge: '1d',
        setHeaders(res, filePath) {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      }),
    );
    app.get('*', (_req, res) => {
      res.status(404);
      res.setHeader('Cache-Control', 'no-store');
      res.sendFile(path.join(distDir, '404.html'), (err) => {
        if (err && !res.headersSent) {
          res.type('text/plain; charset=utf-8').send('404 - Không tìm thấy trang');
        }
      });
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Vinhomes My Lam server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
