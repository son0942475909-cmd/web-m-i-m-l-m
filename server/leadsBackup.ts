import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface BackupLeadRecord {
  /** Server-generated UUID (never controlled or overwritten by clients). */
  id: string;
  /** Optional client-supplied Firestore document ID for cross-referencing only. */
  clientId?: string;
  fullName: string;
  phone: string;
  source: string;
  interest: string;
  assignee: string;
  createdAt: string;
}

export interface LeadSubmissionInput {
  id?: string;
  fullName?: unknown;
  phone?: unknown;
  interest?: unknown;
  source?: unknown;
  assignee?: unknown;
  honeypot?: unknown;
}

export interface LeadSubmissionResult {
  ok: boolean;
  status: 200 | 400 | 429;
  silentDrop?: boolean;
  error?: string;
  lead?: BackupLeadRecord;
}

const PHONE_REGEX = /^[0-9+\s().-]{9,20}$/;
const ALLOWED_SOURCES = new Set([
  'Web dự án',
  'Facebook',
  'Zalo',
  'Hotline',
  'Giới thiệu',
  'Sự kiện',
  'Đối tác',
]);

const MAX_STORED_LEADS = 500;
const LEAD_WINDOW_MS = 10 * 60_000;
const MAX_LEADS_PER_WINDOW = 5;
const MAX_TRACKED_LEAD_IPS = 2_000;
const DEFAULT_MAX_LOG_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
const DEFAULT_MAX_LOG_FILES = 3; // leads-backup.jsonl, .1, .2

export class PublicLeadVault {
  private readonly leads: BackupLeadRecord[] = [];
  private readonly ipTimestamps = new Map<string, number[]>();
  private readonly logDir: string | null;
  private readonly nowFn: () => number;
  private readonly maxFileBytes: number;
  private readonly maxFiles: number;

  constructor(
    options: {
      logDir?: string;
      nowFn?: () => number;
      maxFileBytes?: number;
      maxFiles?: number;
    } = {},
  ) {
    const cleanDir = (options.logDir ?? '').trim();
    this.logDir = cleanDir ? path.resolve(cleanDir) : null;
    this.nowFn = options.nowFn ?? (() => Date.now());
    this.maxFileBytes =
      typeof options.maxFileBytes === 'number' && options.maxFileBytes > 0
        ? options.maxFileBytes
        : DEFAULT_MAX_LOG_FILE_BYTES;
    this.maxFiles =
      typeof options.maxFiles === 'number' && options.maxFiles >= 1
        ? Math.floor(options.maxFiles)
        : DEFAULT_MAX_LOG_FILES;
  }

  private sweepIpMap(now: number): void {
    if (this.ipTimestamps.size < MAX_TRACKED_LEAD_IPS) return;
    for (const [ip, list] of this.ipTimestamps.entries()) {
      const active = list.filter((ts) => now - ts <= LEAD_WINDOW_MS);
      if (active.length === 0) this.ipTimestamps.delete(ip);
      else this.ipTimestamps.set(ip, active);
    }
    while (this.ipTimestamps.size >= MAX_TRACKED_LEAD_IPS) {
      const oldest = this.ipTimestamps.keys().next().value;
      if (!oldest) break;
      this.ipTimestamps.delete(oldest);
    }
  }

  private rotateLogIfNeeded(target: string, incomingBytes: number): void {
    if (!fs.existsSync(target)) return;
    const stat = fs.statSync(target);
    if (stat.size + incomingBytes <= this.maxFileBytes) return;

    // Keep at most `maxFiles` total files: base file + (maxFiles - 1) numbered rotations (.1 .. .(maxFiles-1))
    const maxRotatedIndex = this.maxFiles - 1;
    if (maxRotatedIndex <= 0) {
      fs.unlinkSync(target);
      return;
    }

    const oldest = `${target}.${maxRotatedIndex}`;
    if (fs.existsSync(oldest)) {
      fs.unlinkSync(oldest);
    }

    for (let i = maxRotatedIndex - 1; i >= 1; i -= 1) {
      const from = `${target}.${i}`;
      const to = `${target}.${i + 1}`;
      if (fs.existsSync(from)) {
        fs.renameSync(from, to);
      }
    }

    fs.renameSync(target, `${target}.1`);
  }

  public submit(ip: string, input: LeadSubmissionInput): LeadSubmissionResult {
    const honeypot = typeof input.honeypot === 'string' ? input.honeypot.trim() : '';
    if (honeypot.length > 0) {
      return { ok: true, status: 200, silentDrop: true };
    }

    const fullName = typeof input.fullName === 'string' ? input.fullName.trim() : '';
    const phone = typeof input.phone === 'string' ? input.phone.trim() : '';
    const interest = typeof input.interest === 'string' ? input.interest.trim() : '';

    if (fullName.length < 2 || fullName.length > 100) {
      return {
        ok: false,
        status: 400,
        error: 'Vui lòng nhập họ và tên từ 2 đến 100 ký tự.',
      };
    }

    const digitCount = phone.replace(/\D/g, '').length;
    if (!PHONE_REGEX.test(phone) || digitCount < 9 || digitCount > 15) {
      return {
        ok: false,
        status: 400,
        error: 'Số điện thoại không hợp lệ (cần từ 9–15 chữ số).',
      };
    }

    if (interest.length < 1 || interest.length > 160) {
      return {
        ok: false,
        status: 400,
        error: 'Vui lòng chọn hoặc nhập dòng sản phẩm quan tâm.',
      };
    }

    const now = this.nowFn();
    this.sweepIpMap(now);
    const cleanIp = ip || 'unknown';
    const recent = (this.ipTimestamps.get(cleanIp) ?? []).filter((ts) => now - ts <= LEAD_WINDOW_MS);
    if (recent.length >= MAX_LEADS_PER_WINDOW) {
      this.ipTimestamps.set(cleanIp, recent);
      return {
        ok: false,
        status: 429,
        error:
          'Thiết bị này đã gửi tối đa số yêu cầu tư vấn trong 10 phút qua. Vui lòng thử lại sau ít phút hoặc gọi hotline.',
      };
    }
    recent.push(now);
    this.ipTimestamps.set(cleanIp, recent);

    const serverId = `lead-${crypto.randomUUID()}`;
    const rawClientId = typeof input.id === 'string' ? input.id.trim() : '';
    const clientId =
      rawClientId && /^[a-zA-Z0-9_-]{3,128}$/.test(rawClientId) ? rawClientId : undefined;

    const rawSource = typeof input.source === 'string' ? input.source.trim() : '';
    const source = ALLOWED_SOURCES.has(rawSource) ? rawSource : 'Web dự án';

    const rawAssignee = typeof input.assignee === 'string' ? input.assignee.trim() : '';
    const assignee = rawAssignee ? rawAssignee.slice(0, 80) : 'Chưa giao';

    const record: BackupLeadRecord = {
      id: serverId,
      ...(clientId ? { clientId } : {}),
      fullName,
      phone,
      source,
      interest,
      assignee,
      createdAt: new Date(now).toISOString(),
    };

    // Append-only: never overwrite an existing record
    this.leads.unshift(record);
    if (this.leads.length > MAX_STORED_LEADS) {
      this.leads.length = MAX_STORED_LEADS;
    }

    if (this.logDir) {
      try {
        fs.mkdirSync(this.logDir, { recursive: true });
        const target = path.resolve(this.logDir, 'leads-backup.jsonl');
        if (target.startsWith(this.logDir + path.sep)) {
          const line = `${JSON.stringify(record)}\n`;
          this.rotateLogIfNeeded(target, Buffer.byteLength(line, 'utf-8'));
          fs.appendFileSync(target, line, 'utf-8');
        }
      } catch {
        // never fail lead capture on optional disk log error
      }
    }

    return { ok: true, status: 200, lead: record };
  }

  public listRecent(limitCount = 100): BackupLeadRecord[] {
    return this.leads.slice(0, Math.max(1, Math.min(MAX_STORED_LEADS, limitCount)));
  }
}
