import net from 'node:net';

export type AlertSeverity = 'info' | 'warning' | 'urgent';

export type AlertEventType =
  | 'ip_banned'
  | 'firewall_spike'
  | 'rate_limit_spike'
  | 'auth_unauthenticated'
  | 'auth_forbidden'
  | 'server_error_spike'
  | 'csp_violation_spike'
  | 'lead_notification'
  | 'test_alert';

export interface AlertConfig {
  telegramBotToken?: string;
  telegramChatId?: string;
  webhookUrl?: string;
  webhookFormat?: 'text' | 'discord' | 'json';
  cooldownMinutes?: number;
  fetchImpl?: typeof fetch;
  nowFn?: () => number;
}

export interface AlertDispatchResult {
  triggered: boolean;
  throttled?: boolean;
  severity: AlertSeverity;
  type: AlertEventType;
  message: string;
  channels: {
    telegram: 'sent' | 'unconfigured' | 'failed';
    webhook: 'sent' | 'unconfigured' | 'blocked' | 'failed';
  };
  timestamp: string;
}

interface ThresholdRule {
  count: number;
  windowMs: number;
  severity: AlertSeverity;
  label: string;
}

const THRESHOLD_RULES: Record<Exclude<AlertEventType, 'test_alert' | 'lead_notification'>, ThresholdRule> = {
  ip_banned: {
    count: 1,
    windowMs: 60_000,
    severity: 'urgent',
    label: 'Tự động chặn IP vi phạm',
  },
  firewall_spike: {
    count: 20,
    windowMs: 5 * 60_000,
    severity: 'warning',
    label: 'Tường lửa chặn nhiều yêu cầu đáng ngờ',
  },
  rate_limit_spike: {
    count: 30,
    windowMs: 5 * 60_000,
    severity: 'warning',
    label: 'Lượng truy cập tăng bất thường (vượt giới hạn)',
  },
  auth_unauthenticated: {
    count: 10,
    windowMs: 5 * 60_000,
    severity: 'warning',
    label: 'Gọi khu quản trị không có đăng nhập hợp lệ',
  },
  auth_forbidden: {
    count: 5,
    windowMs: 5 * 60_000,
    severity: 'warning',
    label: 'Tài khoản không đủ quyền cố truy cập khu quản trị',
  },
  server_error_spike: {
    count: 5,
    windowMs: 5 * 60_000,
    severity: 'urgent',
    label: 'Máy chủ gặp lỗi liên tục (5xx)',
  },
  csp_violation_spike: {
    count: 10,
    windowMs: 10 * 60_000,
    severity: 'warning',
    label: 'Trình duyệt báo cáo nội dung lạ (CSP)',
  },
};

const SENSITIVE_PATTERNS = [
  /bearer\s+[a-z0-9._\-+/=]+/gi,
  /(password|passwd|secret|token|apikey|api_key|authorization)\s*[:=]\s*[^\s,;]+/gi,
  /\b0[35789]\d{8}\b/g,
  /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi,
];

export function sanitizeAlertText(input: string): string {
  let clean = input.replace(/[\r\n]+/g, ' ').trim().slice(0, 480);
  for (const pattern of SENSITIVE_PATTERNS) {
    clean = clean.replace(pattern, '[REDACTED]');
  }
  return clean;
}

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split('.').map((n) => Number(n));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 10 || a === 127 || a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 192 && b === 168) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  return false;
}

export function isSafeWebhookUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      !host ||
      host === 'localhost' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host === '::1' ||
      host === '[::1]'
    ) {
      return false;
    }
    const bareHost = host.replace(/^\[|\]$/g, '');
    const ipVersion = net.isIP(bareHost);
    if (ipVersion === 4) {
      return !isPrivateIpv4(bareHost);
    }
    if (ipVersion === 6) {
      const lower = bareHost.toLowerCase();
      if (
        lower === '::1' ||
        lower.startsWith('fc') ||
        lower.startsWith('fd') ||
        lower.startsWith('fe80') ||
        lower.startsWith('::ffff:')
      ) {
        return false;
      }
    }
    return true;
  } catch {
    return false;
  }
}

export class AlertManager {
  private readonly config: AlertConfig;
  private readonly eventTimestamps = new Map<AlertEventType, number[]>();
  private readonly lastSentAt = new Map<AlertEventType, number>();
  private readonly history: AlertDispatchResult[] = [];

  constructor(config: AlertConfig = {}) {
    this.config = config;
  }

  private now(): number {
    return this.config.nowFn ? this.config.nowFn() : Date.now();
  }

  private getCooldownMs(): number {
    const mins = Number(this.config.cooldownMinutes ?? 10);
    return Math.max(1, Number.isFinite(mins) ? mins : 10) * 60_000;
  }

  public getChannelStatus() {
    const telegramConfigured = Boolean(
      this.config.telegramBotToken?.trim() && this.config.telegramChatId?.trim(),
    );
    const webhookRaw = this.config.webhookUrl?.trim() || '';
    const webhookConfigured = Boolean(webhookRaw && isSafeWebhookUrl(webhookRaw));
    return {
      telegramConfigured,
      webhookConfigured,
      webhookFormat: this.config.webhookFormat ?? 'text',
      cooldownMinutes: Math.round(this.getCooldownMs() / 60_000),
    };
  }

  public getRecentDispatches(): AlertDispatchResult[] {
    return this.history.slice(0, 20);
  }

  public async recordSignal(
    type: Exclude<AlertEventType, 'test_alert' | 'lead_notification'>,
    detail: string,
  ): Promise<AlertDispatchResult | null> {
    const rule = THRESHOLD_RULES[type];
    const now = this.now();

    const arr = (this.eventTimestamps.get(type) ?? []).filter((ts) => now - ts <= rule.windowMs);
    arr.push(now);
    this.eventTimestamps.set(type, arr);

    if (arr.length < rule.count) {
      return null;
    }

    // Reset counter once threshold hit so next cycle counts fresh
    this.eventTimestamps.set(type, []);

    const lastSent = this.lastSentAt.get(type);
    const safeDetail = sanitizeAlertText(detail);
    const prefix = rule.severity === 'urgent' ? '[KHẨN]' : '[CẢNH BÁO]';
    const message = `${prefix} Vinhomes Mỹ Lâm · ${rule.label} (${arr.length} sự kiện) — ${safeDetail}`;

    if (lastSent !== undefined && now - lastSent < this.getCooldownMs()) {
      return {
        triggered: false,
        throttled: true,
        severity: rule.severity,
        type,
        message,
        channels: { telegram: 'unconfigured', webhook: 'unconfigured' },
        timestamp: new Date(now).toISOString(),
      };
    }

    this.lastSentAt.set(type, now);
    return this.dispatch(type, rule.severity, message, now);
  }

  public async sendTestAlert(actorLabel = 'Quản trị viên'): Promise<AlertDispatchResult> {
    const now = this.now();
    const safeActor = sanitizeAlertText(actorLabel);
    const message = `[KIỂM TRA] Vinhomes Mỹ Lâm — Kênh cảnh báo bảo mật đang hoạt động bình thường (gửi thử bởi ${safeActor}).`;
    return this.dispatch('test_alert', 'info', message, now);
  }

  public async sendLeadNotification(lead: {
    fullName: string;
    phone: string;
    interest: string;
    source: string;
  }): Promise<void> {
    const status = this.getChannelStatus();
    if (!status.telegramConfigured && !status.webhookConfigured) {
      return;
    }
    const clean = (val: string, max: number) => val.replace(/[\r\n]+/g, ' ').trim().slice(0, max);
    const message = [
      '🔔 [KHÁCH MỚI ĐĂNG KÝ] Vinhomes Mỹ Lâm',
      `• Khách hàng: ${clean(lead.fullName, 100)}`,
      `• Điện thoại: ${clean(lead.phone, 20)}`,
      `• Quan tâm: ${clean(lead.interest, 160)}`,
      `• Nguồn: ${clean(lead.source || 'Web dự án', 60)}`,
    ].join('\n');
    await this.dispatch('lead_notification', 'info', message, this.now(), {
      suppressConsoleLog: true,
      redactHistory: true,
    });
  }

  private async dispatch(
    type: AlertEventType,
    severity: AlertSeverity,
    message: string,
    now: number,
    options: { suppressConsoleLog?: boolean; redactHistory?: boolean } = {},
  ): Promise<AlertDispatchResult> {
    const fetcher = this.config.fetchImpl ?? globalThis.fetch;
    const channels: AlertDispatchResult['channels'] = {
      telegram: 'unconfigured',
      webhook: 'unconfigured',
    };
    const safeTimeoutSignal = () =>
      typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
        ? AbortSignal.timeout(5000)
        : undefined;

    const botToken = this.config.telegramBotToken?.trim();
    const chatId = this.config.telegramChatId?.trim();
    if (botToken && chatId && typeof fetcher === 'function') {
      try {
        const tgUrl = `https://api.telegram.org/bot${encodeURIComponent(botToken)}/sendMessage`;
        const res = await fetcher(tgUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          redirect: 'error',
          signal: safeTimeoutSignal(),
          body: JSON.stringify({
            chat_id: chatId,
            text: message,
            disable_web_page_preview: true,
          }),
        });
        channels.telegram = res.ok ? 'sent' : 'failed';
      } catch {
        channels.telegram = 'failed';
      }
    }

    const webhookUrl = this.config.webhookUrl?.trim();
    if (webhookUrl) {
      if (!isSafeWebhookUrl(webhookUrl)) {
        channels.webhook = 'blocked';
      } else if (typeof fetcher === 'function') {
        try {
          const fmt = this.config.webhookFormat ?? 'text';
          const payload =
            fmt === 'discord'
              ? { content: message }
              : fmt === 'json'
                ? {
                    app: 'vinhomes-my-lam',
                    type,
                    severity,
                    message,
                    timestamp: new Date(now).toISOString(),
                  }
                : { text: message };

          const res = await fetcher(webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            redirect: 'error',
            signal: safeTimeoutSignal(),
            body: JSON.stringify(payload),
          });
          channels.webhook = res.ok ? 'sent' : 'failed';
        } catch {
          channels.webhook = 'failed';
        }
      }
    }

    const storedMessage = options.redactHistory ? sanitizeAlertText(message) : message;
    const result: AlertDispatchResult = {
      triggered: true,
      severity,
      type,
      message: storedMessage,
      channels,
      timestamp: new Date(now).toISOString(),
    };

    this.history.unshift(result);
    if (this.history.length > 50) {
      this.history.length = 50;
    }

    if (
      !options.suppressConsoleLog &&
      type !== 'lead_notification' &&
      channels.telegram === 'unconfigured' &&
      channels.webhook === 'unconfigured'
    ) {
      console.warn(`[SECURITY_ALERT] ${storedMessage}`);
    }

    return result;
  }
}

export function createAlertManagerFromEnv(
  env: NodeJS.ProcessEnv = process.env,
  overrides: Partial<AlertConfig> = {},
): AlertManager {
  const fmtRaw = (env.ALERT_WEBHOOK_FORMAT || 'text').toLowerCase();
  const webhookFormat: AlertConfig['webhookFormat'] =
    fmtRaw === 'discord' || fmtRaw === 'json' ? fmtRaw : 'text';
  const cooldownMinutes = Number(env.ALERT_COOLDOWN_MINUTES || 10);

  return new AlertManager({
    telegramBotToken: env.ALERT_TELEGRAM_BOT_TOKEN,
    telegramChatId: env.ALERT_TELEGRAM_CHAT_ID,
    webhookUrl: env.ALERT_WEBHOOK_URL,
    webhookFormat,
    cooldownMinutes: Number.isFinite(cooldownMinutes) && cooldownMinutes > 0 ? cooldownMinutes : 10,
    ...overrides,
  });
}
