/**
 * Layer 11 & 12 visual shield and internal diagonal watermark utilities.
 * Uses safe DOM creation (no untrusted innerHTML) and keeps all overlays
 * strictly scoped so public visitors are never interrupted unnecessarily.
 */

export type ShieldReason = 'screenshot' | 'blur' | 'devtools';

const SHIELD_ID = 'vml-security-shield';
const NOTICE_ID = 'vml-security-notice';
const WATERMARK_ID = 'vml-internal-watermark';

let activeReason: ShieldReason | null = null;
let autoHideTimer: number | null = null;
let noticeTimer: number | null = null;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getShieldCopy(reason: ShieldReason): { title: string; message: string; buttonLabel?: string } {
  if (reason === 'devtools') {
    return {
      title: 'Đã tạm che nội dung bảo vệ hệ thống',
      message:
        'Phát hiện thay đổi kích thước khung kiểm tra trình duyệt. Vui lòng đóng DevTools nếu đang mở để bảo vệ dữ liệu nội bộ.',
      buttonLabel: 'Tiếp tục làm việc',
    };
  }
  if (reason === 'blur') {
    return {
      title: 'Phiên làm việc nội bộ đang tạm che',
      message:
        'Màn hình được tự động che khi bạn chuyển cửa sổ hoặc rời khỏi trang quản trị/đối tác.',
      buttonLabel: 'Tiếp tục làm việc',
    };
  }
  return {
    title: 'Nội dung được bảo vệ',
    message: 'Thao tác chụp hoặc lưu màn hình bị hạn chế nhằm bảo vệ dữ liệu dự án nội bộ.',
  };
}

export function showShield(
  reason: ShieldReason,
  options: { dismissible?: boolean; durationMs?: number; onDismiss?: () => void } = {},
): void {
  if (typeof document === 'undefined') return;

  // DevTools shield has highest priority and should not be downgraded by transient shields
  if (activeReason === 'devtools' && reason !== 'devtools') {
    return;
  }

  activeReason = reason;
  if (autoHideTimer !== null) {
    window.clearTimeout(autoHideTimer);
    autoHideTimer = null;
  }

  let root = document.getElementById(SHIELD_ID);
  if (!root) {
    root = document.createElement('div');
    root.id = SHIELD_ID;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.style.position = 'fixed';
    root.style.inset = '0';
    root.style.zIndex = '2147483646';
    root.style.backgroundColor = 'rgba(13, 25, 21, 0.97)';
    root.style.color = '#F4EFEA';
    root.style.display = 'flex';
    root.style.alignItems = 'center';
    root.style.justifyContent = 'center';
    root.style.padding = '24px';
    root.style.fontFamily = '"Be Vietnam Pro", -apple-system, BlinkMacSystemFont, sans-serif';
    document.body.appendChild(root);
  }

  const copy = getShieldCopy(reason);
  root.replaceChildren();

  const card = document.createElement('div');
  card.style.maxWidth = '420px';
  card.style.width = '100%';
  card.style.textAlign = 'center';
  card.style.padding = '28px 24px';
  card.style.borderRadius = '16px';
  card.style.backgroundColor = '#172923';
  card.style.border = '1px solid rgba(212, 163, 115, 0.35)';

  const badge = document.createElement('p');
  badge.textContent = 'VINHOMES MỸ LÂM · BẢO MẬT';
  badge.style.fontSize = '11px';
  badge.style.letterSpacing = '0.16em';
  badge.style.fontWeight = '700';
  badge.style.color = '#D4A373';
  badge.style.margin = '0 0 10px 0';

  const heading = document.createElement('h2');
  heading.textContent = copy.title;
  heading.style.fontSize = '18px';
  heading.style.fontWeight = '700';
  heading.style.margin = '0 0 8px 0';
  heading.style.color = '#FFFFFF';

  const desc = document.createElement('p');
  desc.textContent = copy.message;
  desc.style.fontSize = '13px';
  desc.style.lineHeight = '1.6';
  desc.style.margin = '0';
  desc.style.color = 'rgba(244, 239, 234, 0.85)';

  card.appendChild(badge);
  card.appendChild(heading);
  card.appendChild(desc);

  if (options.dismissible && copy.buttonLabel) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = copy.buttonLabel;
    btn.style.marginTop = '18px';
    btn.style.padding = '10px 18px';
    btn.style.borderRadius = '10px';
    btn.style.border = 'none';
    btn.style.backgroundColor = '#1B4332';
    btn.style.color = '#FFFFFF';
    btn.style.fontSize = '13px';
    btn.style.fontWeight = '600';
    btn.style.cursor = 'pointer';
    btn.addEventListener('click', () => {
      hideShield(reason);
      options.onDismiss?.();
    });
    card.appendChild(btn);
  }

  root.appendChild(card);

  if (options.durationMs && options.durationMs > 0) {
    autoHideTimer = window.setTimeout(() => {
      hideShield(reason);
    }, options.durationMs);
  }
}

export function hideShield(reason?: ShieldReason): void {
  if (typeof document === 'undefined') return;
  if (reason && activeReason && activeReason !== reason) {
    return;
  }
  activeReason = null;
  if (autoHideTimer !== null) {
    window.clearTimeout(autoHideTimer);
    autoHideTimer = null;
  }
  const existing = document.getElementById(SHIELD_ID);
  if (existing) {
    existing.remove();
  }
}

export function showBriefNotice(message: string): void {
  if (typeof document === 'undefined') return;
  let el = document.getElementById(NOTICE_ID);
  if (!el) {
    el = document.createElement('div');
    el.id = NOTICE_ID;
    el.setAttribute('role', 'status');
    el.style.position = 'fixed';
    el.style.bottom = '20px';
    el.style.left = '50%';
    el.style.transform = 'translateX(-50%)';
    el.style.zIndex = '2147483645';
    el.style.backgroundColor = '#12201C';
    el.style.color = '#F4EFEA';
    el.style.border = '1px solid rgba(212, 163, 115, 0.45)';
    el.style.borderRadius = '10px';
    el.style.padding = '10px 16px';
    el.style.fontSize = '12px';
    el.style.fontWeight = '600';
    el.style.boxShadow = '0 10px 25px rgba(0, 0, 0, 0.25)';
    document.body.appendChild(el);
  }
  el.textContent = message;

  if (noticeTimer !== null) {
    window.clearTimeout(noticeTimer);
  }
  noticeTimer = window.setTimeout(() => {
    document.getElementById(NOTICE_ID)?.remove();
    noticeTimer = null;
  }, 2400);
}

function formatWatermarkTimestamp(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}

export function mountInternalWatermark(viewerEmail: string): void {
  if (typeof document === 'undefined') return;
  const cleanEmail = (viewerEmail || 'noi-bo@vinhomes-mylam').trim().slice(0, 64);
  const stamp = formatWatermarkTimestamp();

  const line1 = escapeXml('Vinhomes Mỹ Lâm · Nội bộ');
  const line2 = escapeXml(`${cleanEmail} · ${stamp}`);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200" viewBox="0 0 320 200"><g transform="rotate(-24 160 100)" fill="#12201C" fill-opacity="0.06" font-family="sans-serif" text-anchor="middle"><text x="160" y="92" font-size="13" font-weight="700" letter-spacing="1.2">${line1}</text><text x="160" y="112" font-size="11" font-weight="500">${line2}</text></g></svg>`;
  const encoded = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

  let layer = document.getElementById(WATERMARK_ID);
  if (!layer) {
    layer = document.createElement('div');
    layer.id = WATERMARK_ID;
    layer.setAttribute('aria-hidden', 'true');
    layer.setAttribute('data-testid', 'internal-watermark-overlay');
    layer.style.position = 'fixed';
    layer.style.inset = '0';
    layer.style.pointerEvents = 'none';
    layer.style.userSelect = 'none';
    layer.style.zIndex = '9990';
    layer.style.backgroundRepeat = 'repeat';
    document.body.appendChild(layer);
  }
  layer.style.backgroundImage = encoded;
}

export function unmountInternalWatermark(): void {
  if (typeof document === 'undefined') return;
  document.getElementById(WATERMARK_ID)?.remove();
}
