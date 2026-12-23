import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Clock,
  Lock,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Unlock,
} from 'lucide-react';
import { auth } from '../../firebase';
import { useSpringTown } from '../../services/store';

type SecuritySeverity = 'info' | 'warning' | 'urgent';

interface SecurityLayerStatus {
  id: number;
  name: string;
  summary: string;
  status: 'active' | 'prod_only' | 'external_required' | 'paused';
  statusLabel: string;
}

interface BlockedIpRecord {
  ip: string;
  reason: string;
  violations: number;
  blockedAt: string;
  expiresAt: string;
  expiresAtMs: number;
}

interface SecurityLogEntry {
  id: string;
  timestamp: string;
  ip: string;
  category: string;
  severity: SecuritySeverity;
  method: string;
  path: string;
  rule: string;
  action: string;
}

interface SecurityOverviewData {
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

function buildSampleSecurityOverview(): SecurityOverviewData {
  const now = Date.now();
  return {
    mode: 'sample',
    isProduction: false,
    trustProxyConfigured: true,
    trustProxyValue: 1,
    ipBlockingActive: true,
    stats24h: {
      totalBlocked: 34,
      firewallBlocked: 21,
      rateLimited: 9,
      authDenied: 4,
      activeBans: 2,
      cspReports: 1,
    },
    limits: {
      rateLimitPerMinute: 300,
      apiRateLimitPerMinute: 30,
      aiPerMinute: 10,
      aiPerDay: 200,
      cspReportOnly: false,
    },
    alertChannels: {
      telegramConfigured: false,
      webhookConfigured: false,
      webhookFormat: 'text',
      cooldownMinutes: 10,
    },
    layers: [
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
        summary:
          'Chặn dò .env/.git, WordPress/phpMyAdmin, SQLi, XSS, Log4j, Command Injection và công cụ quét.',
        status: 'active',
        statusLabel: 'Đang bật',
      },
      {
        id: 3,
        name: 'Giới hạn lượt truy cập theo IP',
        summary: 'Tối đa 300 lượt/phút toàn trang · 30 lượt/phút API.',
        status: 'active',
        statusLabel: 'Đang bật',
      },
      {
        id: 4,
        name: 'Tự động chặn IP vi phạm',
        summary: '5 lần vi phạm trong 10 phút → chặn 30 phút. Công cụ tấn công bị chặn ngay.',
        status: 'active',
        statusLabel: 'Đang bật',
      },
      {
        id: 5,
        name: 'Tiêu đề bảo mật trình duyệt & CSP',
        summary: 'Chỉ cho phép nguồn tin cậy (trang mình, Google, Firebase), chống nhúng iframe và bắt buộc HTTPS.',
        status: 'prod_only',
        statusLabel: 'Bật ở bản chạy thật',
      },
      {
        id: 6,
        name: 'Xác thực Quản trị & hạn mức Trợ lý AI',
        summary: 'Máy chủ tự kiểm tra chữ ký đăng nhập Google & quyền admin. AI tối đa 10/phút và 200/ngày.',
        status: 'active',
        statusLabel: 'Đang bật',
      },
      {
        id: 7,
        name: 'Tự động đăng xuất khi không thao tác',
        summary: 'Tự đăng xuất phiên quản trị/đối tác sau 30 phút nhàn rỗi.',
        status: 'active',
        statusLabel: 'Đang bật',
      },
      {
        id: 8,
        name: 'Tắt chế độ xem thử ở bản chạy thật',
        summary: 'Bản chạy thật ẩn nút trải nghiệm nhanh và chặn truy cập trực tiếp #quan-tri nếu chưa đăng nhập.',
        status: 'prod_only',
        statusLabel: 'Bật ở bản chạy thật',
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
        summary:
          'Chặn in/lưu/kéo ảnh, che màn hình khi chụp hoặc chuyển tab; gắn watermark chéo email người xem tại cổng Quản trị & Đối tác.',
        status: 'prod_only',
        statusLabel: 'Bật ở bản chạy thật',
      },
      {
        id: 12,
        name: 'Chống mở F12 / DevTools',
        summary:
          'Chặn chuột phải, F12, Ctrl+Shift+I/J/C, Ctrl+U và phát hiện mở DevTools bằng độ lệch cửa sổ + debugger (tắt bằng VITE_BLOCK_DEVTOOLS=0).',
        status: 'prod_only',
        statusLabel: 'Bật ở bản chạy thật',
      },
      {
        id: 13,
        name: 'Dữ liệu dự án nội bộ tách riêng máy chủ',
        summary:
          '15 dự án chỉ thành viên, quỹ căn nổi bật & tin dự án chỉ cấp qua /api/internal/projects sau khi xác thực Quản trị viên hoặc Đối tác kích hoạt.',
        status: 'active',
        statusLabel: 'Đang bật',
      },
    ],
    blockedIps: [
      {
        ip: '203.0.113.45',
        reason: 'Công cụ quét/tấn công tự động bị nhận diện (sqlmap)',
        violations: 1,
        blockedAt: new Date(now - 6 * 60_000).toISOString(),
        expiresAt: new Date(now + 24 * 60_000).toISOString(),
        expiresAtMs: now + 24 * 60_000,
      },
      {
        ip: '198.51.100.18',
        reason: '5 lần dò tệp bí mật (.env, wp-login.php) trong 10 phút',
        violations: 5,
        blockedAt: new Date(now - 14 * 60_000).toISOString(),
        expiresAt: new Date(now + 16 * 60_000).toISOString(),
        expiresAtMs: now + 16 * 60_000,
      },
    ],
    recentLogs: [
      {
        id: 'sample-1',
        timestamp: new Date(now - 6 * 60_000).toISOString(),
        ip: '203.0.113.45',
        category: 'scanner',
        severity: 'urgent',
        method: 'GET',
        path: '/api/ai/sales-assistant',
        rule: 'Công cụ quét/tấn công tự động bị nhận diện → chặn ngay 30 phút',
        action: 'banned',
      },
      {
        id: 'sample-2',
        timestamp: new Date(now - 14 * 60_000).toISOString(),
        ip: '198.51.100.18',
        category: 'firewall',
        severity: 'warning',
        method: 'GET',
        path: '/.env',
        rule: 'Dò tệp bí mật hoặc trang quản trị nhạy cảm',
        action: 'blocked',
      },
      {
        id: 'sample-3',
        timestamp: new Date(now - 28 * 60_000).toISOString(),
        ip: '192.0.2.77',
        category: 'rate_limit',
        severity: 'warning',
        method: 'POST',
        path: '/api/ai/sales-assistant',
        rule: 'Vượt giới hạn gọi API (30 lượt/phút)',
        action: 'rate_limited',
      },
      {
        id: 'sample-4',
        timestamp: new Date(now - 52 * 60_000).toISOString(),
        ip: '192.0.2.91',
        category: 'auth',
        severity: 'warning',
        method: 'GET',
        path: '/api/security/overview',
        rule: 'Thiếu mã xác thực quản trị viên (HTTP 401)',
        action: 'blocked',
      },
      {
        id: 'sample-5',
        timestamp: new Date(now - 95 * 60_000).toISOString(),
        ip: '198.51.100.64',
        category: 'firewall',
        severity: 'warning',
        method: 'GET',
        path: '/?q=1%20UNION%20SELECT%201',
        rule: 'Chèn lệnh cơ sở dữ liệu (SQL Injection)',
        action: 'blocked',
      },
    ],
  };
}

const ALERT_RULES_SUMMARY = [
  { event: 'Tự động chặn một IP', threshold: 'Ngay lập tức', severity: 'KHẨN' },
  { event: 'Tường lửa chặn nhiều yêu cầu đáng ngờ', threshold: 'Từ 20 lần / 5 phút', severity: 'Cảnh báo' },
  { event: 'Lượng truy cập vượt giới hạn', threshold: 'Từ 30 lần / 5 phút', severity: 'Cảnh báo' },
  { event: 'Gọi khu quản trị không có đăng nhập hợp lệ', threshold: 'Từ 10 lần / 5 phút', severity: 'Cảnh báo' },
  { event: 'Tài khoản không đủ quyền cố vào quản trị', threshold: 'Từ 5 lần / 5 phút', severity: 'Cảnh báo' },
  { event: 'Máy chủ gặp lỗi liên tục (5xx)', threshold: 'Từ 5 lần / 5 phút', severity: 'KHẨN' },
  { event: 'Trình duyệt báo nội dung lạ (CSP)', threshold: 'Từ 10 lần / 10 phút', severity: 'Cảnh báo' },
];

function formatTimeShort(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function SecurityAlertsView() {
  const { isCloudAdmin, user } = useSpringTown();
  const [data, setData] = useState<SecurityOverviewData>(() => buildSampleSecurityOverview());
  const [loading, setLoading] = useState(false);
  const [testingAlert, setTestingAlert] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [severityFilter, setSeverityFilter] = useState<'all' | SecuritySeverity>('all');

  const fetchLiveOverview = useCallback(async () => {
    if (!auth.currentUser || !isCloudAdmin) {
      return;
    }
    setLoading(true);
    try {
      const idToken = await auth.currentUser.getIdToken();
      const res = await fetch('/api/security/overview', {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (res.ok) {
        const live = (await res.json()) as SecurityOverviewData;
        setData(live);
      }
    } catch {
      // Keep current snapshot if server is unreachable
    } finally {
      setLoading(false);
    }
  }, [isCloudAdmin]);

  useEffect(() => {
    if (user && isCloudAdmin) {
      void fetchLiveOverview();
    }
  }, [user, isCloudAdmin, fetchLiveOverview]);

  const handleUnblockIp = async (ip: string) => {
    if (data.mode === 'live' && auth.currentUser && isCloudAdmin) {
      try {
        const idToken = await auth.currentUser.getIdToken();
        const res = await fetch('/api/security/unblock', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({ ip }),
        });
        if (res.ok) {
          const json = (await res.json()) as { overview?: SecurityOverviewData };
          if (json.overview) setData(json.overview);
          setStatusMessage(`Đã bỏ chặn địa chỉ IP ${ip} trên tường lửa máy chủ.`);
          return;
        }
      } catch {
        setStatusMessage(`Không thể bỏ chặn IP ${ip}. Vui lòng thử lại.`);
        return;
      }
    }

    // Sample preview interactive state
    const nowIso = new Date().toISOString();
    setData((prev) => {
      const nextBlocked = prev.blockedIps.filter((item) => item.ip !== ip);
      return {
        ...prev,
        stats24h: {
          ...prev.stats24h,
          activeBans: nextBlocked.length,
        },
        blockedIps: nextBlocked,
        recentLogs: [
          {
            id: `unblock-${Date.now()}`,
            timestamp: nowIso,
            ip,
            category: 'admin_action',
            severity: 'info',
            method: 'POST',
            path: '/api/security/unblock',
            rule: `Quản trị viên đã bỏ chặn IP ${ip}`,
            action: 'unblocked',
          },
          ...prev.recentLogs,
        ],
      };
    });
    setStatusMessage(`Đã bỏ chặn địa chỉ IP ${ip} (dữ liệu xem thử).`);
  };

  const handleSendTestAlert = async () => {
    setTestingAlert(true);
    setStatusMessage(null);
    try {
      if (data.mode === 'live' && auth.currentUser && isCloudAdmin) {
        const idToken = await auth.currentUser.getIdToken();
        const res = await fetch('/api/security/test-alert', {
          method: 'POST',
          headers: { Authorization: `Bearer ${idToken}` },
        });
        const json = (await res.json()) as {
          result?: { channels: { telegram: string; webhook: string } };
          overview?: SecurityOverviewData;
          error?: string;
        };
        if (res.ok && json.result) {
          if (json.overview) setData(json.overview);
          const tg = json.result.channels.telegram;
          const wh = json.result.channels.webhook;
          if (tg === 'sent' || wh === 'sent') {
            setStatusMessage(
              `Đã gửi tin nhắn kiểm tra thành công (Telegram: ${tg}, Webhook: ${wh}).`,
            );
          } else {
            setStatusMessage(
              'Đã ghi nhận cảnh báo kiểm tra vào nhật ký máy chủ. Để nhận tin trên Telegram, hãy cấu hình ALERT_TELEGRAM_BOT_TOKEN và ALERT_TELEGRAM_CHAT_ID trong Secrets.',
            );
          }
          return;
        }
        setStatusMessage(json.error || 'Không thể gửi cảnh báo kiểm tra.');
        return;
      }

      // Sample preview interactive test alert
      const nowIso = new Date().toISOString();
      setData((prev) => ({
        ...prev,
        recentLogs: [
          {
            id: `test-alert-${Date.now()}`,
            timestamp: nowIso,
            ip: '192.0.2.1',
            category: 'admin_action',
            severity: 'info',
            method: 'POST',
            path: '/api/security/test-alert',
            rule: 'Gửi thử cảnh báo bảo mật (chế độ xem thử — chưa kết nối bot Telegram thật)',
            action: 'logged',
          },
          ...prev.recentLogs,
        ],
      }));
      setStatusMessage(
        'Đã ghi nhận cảnh báo kiểm tra mẫu. Đăng nhập Quản trị viên trên máy chủ thật và cài Telegram Bot trong Secrets để nhận thông báo tức thì.',
      );
    } finally {
      setTestingAlert(false);
    }
  };

  const activeLayerCount = useMemo(
    () => data.layers.filter((layer) => layer.status === 'active').length,
    [data.layers],
  );

  const filteredLogs = useMemo(() => {
    if (severityFilter === 'all') return data.recentLogs;
    return data.recentLogs.filter((entry) => entry.severity === severityFilter);
  }, [data.recentLogs, severityFilter]);

  return (
    <div className="space-y-5 max-w-6xl">
      {/* Header & Top Action Bar */}
      <div className="bg-white border border-[#E7E1CF] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_1px_2px_rgba(18,32,28,0.04)]">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0E5B45]">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              Trung tâm Bảo mật & Cảnh báo · Vinhomes Mỹ Lâm
            </span>
            <span
              className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                data.mode === 'live'
                  ? 'bg-[#DCFCE7] text-[#166534]'
                  : 'bg-[#FEF3C7] text-[#92400E]'
              }`}
            >
              {data.mode === 'live' ? 'Máy chủ trực tiếp' : 'Dữ liệu mẫu (Xem thử)'}
            </span>
          </div>
          <p className="text-xs text-[#5A6760] leading-relaxed">
            {data.mode === 'live'
              ? 'Đang đồng bộ trực tiếp với tường lửa máy chủ, giới hạn lượt truy cập và kênh cảnh báo Telegram/Webhook.'
              : 'Ở bản xem thử, màn hình hiển thị dữ liệu mẫu minh họa. Các địa chỉ IP mẫu thuộc dải RFC 5737 (192.0.2.x, 198.51.100.x, 203.0.113.x), không phải IP thật.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => void handleSendTestAlert()}
            disabled={testingAlert}
            className="h-10 px-4 rounded-xl bg-[#0B3B2D] hover:bg-[#0E4A39] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" aria-hidden="true" />
            {testingAlert ? 'Đang gửi...' : 'Gửi thử cảnh báo'}
          </button>
          <button
            type="button"
            onClick={() => {
              if (data.mode === 'live') {
                void fetchLiveOverview();
              } else {
                setData(buildSampleSecurityOverview());
                setStatusMessage('Đã làm mới dữ liệu xem thử.');
              }
            }}
            disabled={loading}
            className="h-10 px-3.5 rounded-xl bg-[#F5F2E8] hover:bg-[#EAE4D3] text-[#15241F] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            Làm mới
          </button>
        </div>
      </div>

      {/* Critical TRUST_PROXY Warning (shown when production lacks TRUST_PROXY) */}
      {data.isProduction && !data.trustProxyConfigured && (
        <div
          role="alert"
          className="rounded-2xl border border-[#FCA5A5] bg-[#FEF2F2] p-4 flex items-start gap-3 text-xs text-[#991B1B]"
        >
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-[#DC2626]" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-bold">Chưa đặt biến môi trường TRUST_PROXY</p>
            <p className="leading-relaxed">
              Máy chủ đã tự động tạm tắt cơ chế chặn theo IP để tránh chặn nhầm toàn bộ khách truy
              cập. Hãy đặt <code className="font-mono-tabular font-semibold">TRUST_PROXY=1</code>{' '}
              (chỉ Cloudflare) hoặc <code className="font-mono-tabular font-semibold">2</code>{' '}
              (Cloudflare + Cloud Run / Nginx) rồi khởi động lại máy chủ.
            </p>
          </div>
        </div>
      )}

      {statusMessage && (
        <div
          role="status"
          className="rounded-xl border border-[#CFE0D8] bg-[#EDF5F1] px-4 py-3 text-xs font-medium text-[#0E5B45] flex items-center justify-between gap-3"
        >
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-xs font-bold hover:underline cursor-pointer"
          >
            Đóng
          </button>
        </div>
      )}

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E7E1CF] rounded-2xl p-4 space-y-1">
          <p className="text-xs text-[#6B766F]">Yêu cầu bị chặn (24 giờ)</p>
          <p
            data-testid="security-kpi-blocked"
            className="font-mono-tabular text-2xl font-bold text-[#15241F]"
          >
            {data.stats24h.totalBlocked}
          </p>
          <p className="text-[11px] text-[#5A6760]">
            Tường lửa: {data.stats24h.firewallBlocked} · Giới hạn: {data.stats24h.rateLimited} ·
            Xác thực: {data.stats24h.authDenied}
          </p>
        </div>

        <div className="bg-white border border-[#E7E1CF] rounded-2xl p-4 space-y-1">
          <p className="text-xs text-[#6B766F]">IP đang bị chặn (30 phút)</p>
          <p
            data-testid="security-kpi-bans"
            className="font-mono-tabular text-2xl font-bold text-[#B91C1C]"
          >
            {data.stats24h.activeBans}
          </p>
          <p className="text-[11px] text-[#5A6760]">
            {data.ipBlockingActive
              ? 'Tự chặn sau 5 vi phạm / 10 phút'
              : 'Đang tạm tắt do thiếu TRUST_PROXY'}
          </p>
        </div>

        <div className="bg-white border border-[#E7E1CF] rounded-2xl p-4 space-y-1">
          <p className="text-xs text-[#6B766F]">Lớp bảo vệ đang bật</p>
          <p className="font-mono-tabular text-2xl font-bold text-[#0E5B45]">
            {activeLayerCount}/{data.layers.length}
          </p>
          <p className="text-[11px] text-[#5A6760]">
            AI: tối đa {data.limits.aiPerMinute}/phút · {data.limits.aiPerDay}/ngày
          </p>
        </div>

        <div className="bg-white border border-[#E7E1CF] rounded-2xl p-4 space-y-1">
          <p className="text-xs text-[#6B766F]">Kênh nhận cảnh báo</p>
          <p className="text-base font-bold text-[#15241F] pt-1">
            {data.alertChannels.telegramConfigured
              ? 'Telegram đã bật'
              : data.alertChannels.webhookConfigured
                ? `Webhook (${data.alertChannels.webhookFormat})`
                : 'Chỉ ghi nhật ký máy chủ'}
          </p>
          <p className="text-[11px] text-[#5A6760]">
            Giãn cách nhắc lại: {data.alertChannels.cooldownMinutes} phút
          </p>
        </div>
      </div>

      {/* Blocked IPs & Recent Security Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Active Blocked IPs */}
        <section
          aria-label="Danh sách IP đang bị chặn"
          className="lg:col-span-5 bg-white border border-[#E7E1CF] rounded-2xl p-5 space-y-4 shadow-[0_1px_2px_rgba(18,32,28,0.04)]"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#15241F] flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#B91C1C]" aria-hidden="true" />
                IP đang bị chặn
              </h2>
              <p className="text-[11px] text-[#6B766F] mt-0.5">
                Tự động gỡ sau 30 phút hoặc quản trị viên bỏ chặn thủ công
              </p>
            </div>
            <span className="font-mono-tabular text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#FEF2F2] text-[#B91C1C]">
              {data.blockedIps.length}
            </span>
          </div>

          {data.blockedIps.length === 0 ? (
            <div className="rounded-xl bg-[#F6F9F7] border border-[#DCE8E2] p-6 text-center space-y-1.5">
              <CheckCircle2 className="w-6 h-6 text-[#0E5B45] mx-auto" aria-hidden="true" />
              <p className="text-xs font-semibold text-[#15241F]">
                Hiện không có địa chỉ IP nào bị chặn
              </p>
              <p className="text-[11px] text-[#5A6760]">
                Hệ thống sẽ tự động chặn ngay công cụ quét lỗ hổng hoặc IP vi phạm 5 lần trong 10 phút.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {data.blockedIps.map((item) => (
                <div
                  key={item.ip}
                  className="rounded-xl border border-[#F1E2D0] bg-[#FDFBF7] p-3.5 flex items-start justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <p className="font-mono-tabular text-sm font-bold text-[#15241F]">{item.ip}</p>
                    <p className="text-xs text-[#4B5852] leading-snug">{item.reason}</p>
                    <p className="text-[11px] text-[#6B766F] flex items-center gap-1.5">
                      <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
                      Hết hạn lúc {formatTimeShort(item.expiresAt)} · {item.violations} vi phạm
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Bỏ chặn IP ${item.ip}`}
                    onClick={() => void handleUnblockIp(item.ip)}
                    className="h-8 px-3 rounded-lg border border-[#D8D1BE] bg-white hover:border-[#0E5B45] hover:text-[#0E5B45] text-xs font-semibold text-[#15241F] inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
                  >
                    <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                    Bỏ chặn
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Alert Trigger Reference */}
          <div className="pt-3 border-t border-[#EFEAD9] space-y-2">
            <p className="text-xs font-bold text-[#15241F] flex items-center gap-1.5">
              <BellRing className="w-3.5 h-3.5 text-[#9C7840]" aria-hidden="true" />
              Ngưỡng tự động gửi cảnh báo Telegram / Webhook
            </p>
            <div className="space-y-1.5">
              {ALERT_RULES_SUMMARY.map((rule) => (
                <div
                  key={rule.event}
                  className="flex items-center justify-between gap-2 text-[11px] py-1 border-b border-[#F5F1E5] last:border-0"
                >
                  <span className="text-[#3D4B45]">{rule.event}</span>
                  <span className="font-mono-tabular font-semibold text-[#15241F] shrink-0">
                    {rule.threshold}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Recent Security Event Logs */}
        <section
          aria-label="Nhật ký bảo mật gần đây"
          className="lg:col-span-7 bg-white border border-[#E7E1CF] rounded-2xl p-5 space-y-4 shadow-[0_1px_2px_rgba(18,32,28,0.04)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[#15241F] flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-[#0E5B45]" aria-hidden="true" />
                Nhật ký bảo mật gần đây
              </h2>
              <p className="text-[11px] text-[#6B766F] mt-0.5">
                Không lưu mật khẩu, token hay thông tin cá nhân của khách hàng
              </p>
            </div>

            <div className="inline-flex items-center gap-1 bg-[#F2EEE2] p-1 rounded-xl">
              {(
                [
                  { id: 'all', label: 'Tất cả' },
                  { id: 'urgent', label: 'Khẩn' },
                  { id: 'warning', label: 'Cảnh báo' },
                  { id: 'info', label: 'Thông tin' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSeverityFilter(tab.id)}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-colors cursor-pointer ${
                    severityFilter === tab.id
                      ? 'bg-white text-[#15241F] shadow-xs'
                      : 'text-[#5A6760] hover:text-[#15241F]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-[#F0ECE0] max-h-[420px] overflow-y-auto">
            {filteredLogs.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#6B766F]">
                Chưa có bản ghi nào thuộc mức lọc này.
              </p>
            ) : (
              filteredLogs.map((log) => (
                <div
                  key={log.id}
                  className="py-3 flex flex-wrap items-start justify-between gap-2 text-xs"
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          log.severity === 'urgent'
                            ? 'bg-[#FEE2E2] text-[#991B1B]'
                            : log.severity === 'warning'
                              ? 'bg-[#FEF3C7] text-[#92400E]'
                              : 'bg-[#E6F4EE] text-[#0E5B45]'
                        }`}
                      >
                        {log.severity === 'urgent'
                          ? 'KHẨN'
                          : log.severity === 'warning'
                            ? 'CẢNH BÁO'
                            : 'THÔNG TIN'}
                      </span>
                      <span className="font-mono-tabular font-bold text-[#15241F]">{log.ip}</span>
                      <span className="font-mono-tabular text-[11px] text-[#6B766F] truncate">
                        {log.method} {log.path}
                      </span>
                    </div>
                    <p className="text-[#3D4B45] leading-snug">{log.rule}</p>
                  </div>
                  <span className="font-mono-tabular text-[11px] text-[#6B766F] shrink-0">
                    {formatTimeShort(log.timestamp)}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* 13-Layer Defense Status Table */}
      <section
        aria-label="Tình trạng 13 lớp bảo vệ"
        className="bg-white border border-[#E7E1CF] rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(18,32,28,0.04)]"
      >
        <div className="px-5 py-4 border-b border-[#EFEAD9] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[#15241F]">
              Tình trạng 13 lớp bảo vệ (từ ngoài vào trong)
            </h2>
            <p className="text-[11px] text-[#6B766F] mt-0.5">
              Đối chiếu trực tiếp với tài liệu Bảo mật & Cảnh báo Vinhomes Mỹ Lâm
            </p>
          </div>
          <span className="text-[11px] font-mono-tabular text-[#5A6760]">
            Giới hạn: {data.limits.rateLimitPerMinute} req/phút · API:{' '}
            {data.limits.apiRateLimitPerMinute} req/phút
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF8F2] border-b border-[#EFEAD9] text-[#5A6760]">
                <th className="py-2.5 px-4 font-semibold w-12">#</th>
                <th className="py-2.5 px-4 font-semibold">Lớp bảo vệ</th>
                <th className="py-2.5 px-4 font-semibold">Phạm vi kiểm soát</th>
                <th className="py-2.5 px-4 font-semibold text-right whitespace-nowrap">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2EEE2]">
              {data.layers.map((layer) => (
                <tr key={layer.id} className="hover:bg-[#FCFBF7]">
                  <td className="py-3 px-4 font-mono-tabular font-bold text-[#6B766F]">
                    {String(layer.id).padStart(2, '0')}
                  </td>
                  <td className="py-3 px-4 font-semibold text-[#15241F] whitespace-nowrap">
                    {layer.name}
                  </td>
                  <td className="py-3 px-4 text-[#4B5852] leading-relaxed">{layer.summary}</td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                        layer.status === 'active'
                          ? 'bg-[#DCFCE7] text-[#166534]'
                          : layer.status === 'prod_only'
                            ? 'bg-[#E0F2FE] text-[#075985]'
                            : layer.status === 'paused'
                              ? 'bg-[#FEE2E2] text-[#991B1B]'
                              : 'bg-[#FEF3C7] text-[#92400E]'
                      }`}
                    >
                      {layer.statusLabel}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
