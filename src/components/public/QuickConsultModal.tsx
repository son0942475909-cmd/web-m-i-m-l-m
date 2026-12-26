import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Loader2, PhoneCall, X } from 'lucide-react';
import { usePublicSite } from '../../services/store';
import { validateLeadInput } from '../../utils/realEstateLogic';
import {
  evaluateLeadFormSpam,
  readLeadSubmissionTimestamps,
  recordLeadSubmissionTimestamp,
} from '../../utils/clientSecurity';
import { ProjectDialog } from './ProjectDialog';

interface QuickConsultModalProps {
  /** Interest label stored on the lead, e.g. "Dự án Vinhomes Ocean Park (Hà Nội)". */
  interest: string | null;
  /** Visible project / product name in the modal heading. */
  title: string;
  /** Optional exported bullet details from the AI unit & cashflow advisor. */
  details?: string[];
  hotlineDisplay: string;
  hotlineDigits: string;
  onClose: () => void;
}

/**
 * In-place consultation form: captures name + phone without navigating away
 * from the current page (replaces the old navigate('public') + setTimeout scroll).
 * Reuses the same validation, honeypot, min-fill-time and per-device rate limit
 * as the main registration form.
 */
export function QuickConsultModal({
  interest,
  title,
  details,
  hotlineDisplay,
  hotlineDigits,
  onClose,
}: QuickConsultModalProps) {
  const { submitPublicLead } = usePublicSite();
  const isOpen = interest !== null;

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [doneName, setDoneName] = useState<string | null>(null);
  const mountedAtRef = useRef(Date.now());
  const nameInputRef = useRef<HTMLInputElement>(null);


  useEffect(() => {
    if (!isOpen) return;
    mountedAtRef.current = Date.now();
    setErrors({});
    setFormError(null);
    setDoneName(null);
    setHoneypot('');
    const t = window.setTimeout(() => nameInputRef.current?.focus(), 30);
    return () => window.clearTimeout(t);
  }, [isOpen, interest]);

  if (!isOpen || interest === null) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setFormError(null);

    const validation = validateLeadInput({ fullName, phone, interest });
    if (!validation.valid) {
      setErrors(validation.errors);
      if (validation.errors.fullName) nameInputRef.current?.focus();
      else document.getElementById('qc-phone')?.focus();
      return;
    }

    const nowMs = Date.now();
    const spam = evaluateLeadFormSpam({
      honeypot,
      mountedAtMs: mountedAtRef.current,
      submittedAtMs: nowMs,
      recentTimestamps: readLeadSubmissionTimestamps(nowMs),
    });
    if (!spam.allowed) {
      if (spam.silentDrop) {
        setDoneName(fullName.trim() || 'Quý khách');
        return;
      }
      setFormError(spam.reason || 'Yêu cầu gửi quá nhanh, vui lòng thử lại sau giây lát.');
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const created = await submitPublicLead({ fullName, phone, interest });
      recordLeadSubmissionTimestamp(nowMs);
      setDoneName(created.fullName);
      setFullName('');
      setPhone('');
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Không thể gửi đăng ký lúc này. Vui lòng gọi hotline hoặc chat Zalo.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ProjectDialog
      className="bg-[#0D1915]/60 flex items-end sm:items-center justify-center p-0 sm:p-4"
      aria-labelledby="quick-consult-title"
      onDismiss={onClose}
    >
      <div
        className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl border border-[#DFD7CC] shadow-2xl p-6 space-y-5 max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold tracking-[0.12em] text-[#8B6234]">
              ĐĂNG KÝ TƯ VẤN NHANH
            </p>
            <h2 id="quick-consult-title" className="font-display text-xl font-bold text-[#12201C] leading-snug">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng form tư vấn"
            className="p-2 -mr-2 rounded-lg text-[#52605A] hover:bg-[#F4EFEA] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {doneName ? (
          <div className="rounded-xl bg-[#EDF4F0] p-5 text-center space-y-2" role="status">
            <CheckCircle2 className="w-8 h-8 text-[#1B4332] mx-auto" aria-hidden="true" />
            <p className="text-sm font-semibold text-[#12201C]">Cảm ơn {doneName}!</p>
            <p className="text-xs text-[#45544E]">
              Chuyên viên sẽ liên hệ lại trong giờ làm việc. Cần gấp, vui lòng gọi{' '}
              <a href={`tel:${hotlineDigits}`} className="font-semibold text-[#1B4332] underline">
                {hotlineDisplay}
              </a>
              .
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-2 px-4 py-2 rounded-lg text-xs font-semibold text-white cursor-pointer"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              Đóng
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} aria-busy={submitting} noValidate className="space-y-4">
            <div>
              <label htmlFor="qc-name" className="block text-xs font-semibold text-[#33413B] mb-1">
                Họ và tên
              </label>
              <input
                ref={nameInputRef}
                id="qc-name"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                aria-invalid={Boolean(errors.fullName)}
                aria-describedby={errors.fullName ? 'qc-name-err' : undefined}
                className="w-full h-11 px-3.5 text-sm bg-[#F9F6F2] border border-[#DBD3C8] rounded-xl focus:outline-none focus:border-[#1B4332]"
              />
              {errors.fullName && (
                <p id="qc-name-err" className="text-[11px] text-[#B42318] mt-1">
                  {errors.fullName}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="qc-phone" className="block text-xs font-semibold text-[#33413B] mb-1">
                Số điện thoại / Zalo
              </label>
              <input
                id="qc-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={errors.phone ? 'qc-phone-err' : undefined}
                className="w-full h-11 px-3.5 text-sm bg-[#F9F6F2] border border-[#DBD3C8] rounded-xl focus:outline-none focus:border-[#1B4332] font-mono-tabular"
              />
              {errors.phone && (
                <p id="qc-phone-err" className="text-[11px] text-[#B42318] mt-1">
                  {errors.phone}
                </p>
              )}
            </div>

            {/* Hidden honeypot field against automated spam bots */}
            <div className="absolute -left-[9999px] w-px h-px overflow-hidden" aria-hidden="true">
              <label htmlFor="qc-website-trap">Trang web của bạn</label>
              <input
                id="qc-website-trap"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            <div className="text-[11px] text-[#5E6B64] bg-[#F9F6F2] rounded-lg px-3 py-2 space-y-1.5" data-testid="quick-consult-summary">
              <p>
                Quan tâm: <span className="font-semibold text-[#17221E]">{interest}</span>
              </p>
              {details && details.length > 0 && (
                <ul className="space-y-1 pt-1 border-t border-[#E6DFD6] text-[#2B3A34]">
                  {details.map((line) => (
                    <li key={line} className="flex items-start gap-1.5">
                      <span className="text-[#1B4332] font-bold" aria-hidden="true">•</span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {formError && (
              <p className="text-xs text-[#B42318]" role="alert">
                {formError}
              </p>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="submit"
                disabled={submitting}
                className="sm:flex-1 h-11 inline-flex items-center justify-center gap-2 rounded-xl text-sm font-semibold text-white disabled:opacity-60 cursor-pointer"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                {submitting ? 'Đang gửi...' : 'Gửi yêu cầu tư vấn'}
              </button>
              <a
                href={`tel:${hotlineDigits}`}
                className="h-11 px-4 inline-flex items-center justify-center gap-1.5 rounded-xl text-sm font-semibold bg-[#F4EFEA] text-[#12201C] hover:bg-[#EAE2D9]"
              >
                <PhoneCall className="w-4 h-4 text-[#1B4332]" aria-hidden="true" />
                Gọi ngay
              </a>
            </div>
            <p className="text-xs text-[#5B6B64] leading-relaxed">
              Khi bấm gửi, anh/chị đồng ý để đơn vị phân phối liên hệ tư vấn theo{' '}
              <a
                href="/chinh-sach-bao-mat.html"
                target="_blank"
                rel="noopener"
                className="font-semibold text-[#1B4332] underline underline-offset-2"
              >
                Chính sách bảo mật
              </a>
              .
            </p>
          </form>
        )}
      </div>
    </ProjectDialog>
  );
}
