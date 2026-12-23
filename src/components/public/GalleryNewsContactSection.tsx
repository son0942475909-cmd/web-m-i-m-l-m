import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, PhoneCall, MessageCircle, X } from 'lucide-react';
import { PHOTO_CREDIT_NOTE } from '../../data/myLamPhotos';
import { GALLERY_CATEGORIES, GALLERY_PHOTOS, type GalleryPhoto } from '../../data/projectData';
import { validateLeadInput } from '../../utils/realEstateLogic';
import {
  evaluateLeadFormSpam,
  readLeadSubmissionTimestamps,
  recordLeadSubmissionTimestamp,
} from '../../utils/clientSecurity';
import { useSpringTown } from '../../services/store';
import { useModalBehavior } from '../../hooks/useModalBehavior';
import { FinancialEstimatorCard } from './FinancialEstimatorCard';

const GALLERY_FIRST_COUNT = 8;

interface GalleryNewsContactSectionProps {
  showGallery: boolean;
  showNews: boolean;
  showContact: boolean;
}

const INTEREST_OPTIONS = [
  'Nhận thông báo mở bán chính thức Vinhomes Mỹ Lâm',
  'Phân khu A · Ven hồ (trên 140 ha)',
  'Phân khu B · Núi rừng (trên 140 ha)',
  'Phân khu C · Đồi & sân golf (trên 200 ha)',
  'Phân khu D · Giáp QL37 (khoảng 52 ha)',
  'Tư vấn pháp lý, tiến độ & lịch tham quan Mỹ Lâm',
];

const QUICK_NEED_PRESETS = [
  { label: 'Tin mở bán & bảng giá', value: 'Nhận thông báo mở bán chính thức Vinhomes Mỹ Lâm' },
  { label: 'Tham quan thực tế', value: 'Đặt lịch tham quan thực tế suối khoáng & dự án Mỹ Lâm' },
  { label: 'Pháp lý & tiến độ', value: 'Tư vấn pháp lý, quy hoạch & tiến độ Vinhomes Mỹ Lâm' },
  { label: 'Đầu tư nghỉ dưỡng', value: 'Tư vấn phương án đầu tư & khai thác nghỉ dưỡng Mỹ Lâm' },
];

export function GalleryNewsContactSection({
  showGallery,
  showNews,
  showContact,
}: GalleryNewsContactSectionProps) {
  const {
    news,
    siteConfig,
    selectedInterestPrefill,
    setSelectedInterestPrefill,
    submitPublicLead,
  } = useSpringTown();

  const [galleryFilter, setGalleryFilter] = useState<'Tất cả' | GalleryPhoto['category']>('Tất cả');
  const [showAllPhotos, setShowAllPhotos] = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState<GalleryPhoto | null>(null);
  useModalBehavior(lightboxPhoto !== null, () => setLightboxPhoto(null));

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [interest, setInterest] = useState(INTEREST_OPTIONS[0]);
  const [honeypot, setHoneypot] = useState('');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [spamError, setSpamError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedLeadName, setSubmittedLeadName] = useState<string | null>(null);
  const formMountedAtRef = useRef<number>(Date.now());
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (showContact && selectedInterestPrefill) {
      setInterest(selectedInterestPrefill);
      setSubmittedLeadName(null);
      setSelectedInterestPrefill('');
    }
  }, [showContact, selectedInterestPrefill, setSelectedInterestPrefill]);

  const filteredPhotos =
    galleryFilter === 'Tất cả'
      ? GALLERY_PHOTOS
      : GALLERY_PHOTOS.filter((p) => p.category === galleryFilter);

  // 8 ảnh đầu (ảnh thứ nhất chiếm 2 ô) vừa đủ 3 hàng; còn lại chỉ hiện khi bấm.
  const visiblePhotos = showAllPhotos ? filteredPhotos : filteredPhotos.slice(0, GALLERY_FIRST_COUNT);

  const publishedNews = news.filter((article) => article.published);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSpamError(null);

    const validation = validateLeadInput({ fullName, phone, interest });
    if (!validation.valid) {
      setFormErrors(validation.errors);
      const field = validation.errors.fullName ? 'fullname' : validation.errors.phone ? 'phone' : 'interest';
      document.getElementById(`lead-${field}`)?.focus();
      return;
    }

    const nowMs = Date.now();
    const spamCheck = evaluateLeadFormSpam({
      honeypot,
      mountedAtMs: formMountedAtRef.current,
      submittedAtMs: nowMs,
      recentTimestamps: readLeadSubmissionTimestamps(nowMs),
    });

    if (!spamCheck.allowed) {
      if (spamCheck.silentDrop) {
        // Silently discard automated bot submissions without revealing honeypot
        setSubmittedLeadName(fullName.trim() || 'Quý khách');
        setFullName('');
        setPhone('');
        setHoneypot('');
        return;
      }
      setSpamError(spamCheck.reason || 'Yêu cầu gửi quá nhanh, vui lòng thử lại sau giây lát.');
      return;
    }

    setFormErrors({});
    setSubmitting(true);
    try {
      const created = await submitPublicLead({ fullName, phone, interest });
      recordLeadSubmissionTimestamp(nowMs);
      formMountedAtRef.current = Date.now();
      setSubmittedLeadName(created.fullName);
      setFullName('');
      setPhone('');
      setHoneypot('');
      setSelectedInterestPrefill('');
    } catch (err) {
      setSpamError(
        err instanceof Error
          ? err.message
          : 'Không thể gửi đăng ký lúc này. Vui lòng thử lại hoặc liên hệ trực tiếp Hotline/Zalo.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {showGallery && (
        <section id="hinh-anh" className="max-w-7xl mx-auto px-6 lg:px-10 py-16 lg:py-24">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div className="space-y-2.5">
              <p className="text-xs font-semibold tracking-[0.14em] text-[#9C7840]">
                Hình ảnh dự án
              </p>
              <h2 className="font-display text-3xl lg:text-5xl font-semibold text-[#12201C] leading-[1.1]">
                Mỹ Lâm qua ảnh
              </h2>
            </div>

            <div
              className="flex flex-wrap items-center gap-1 p-1 bg-[#EEF2EF] rounded-lg self-start md:self-auto"
              role="group"
              aria-label="Lọc thư viện ảnh"
            >
              {(['Tất cả', ...GALLERY_CATEGORIES] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={galleryFilter === cat}
                  onClick={() => {
                    setGalleryFilter(cat);
                    setShowAllPhotos(false);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    galleryFilter === cat
                      ? 'bg-white text-[#12201C] shadow-sm'
                      : 'text-[#52605A] hover:text-[#12201C]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {visiblePhotos.map((photo, idx) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => setLightboxPhoto(photo)}
                className={`group flex flex-col text-left rounded-2xl overflow-hidden border border-[#E2E7E4] bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F5143] ${
                  galleryFilter === 'Tất cả' && idx === 0 ? 'lg:col-span-2' : ''
                }`}
              >
                <div
                  className={`relative w-full overflow-hidden bg-[#192823] ${
                    galleryFilter !== 'Tất cả' || idx > 1
                      ? 'aspect-[4/3]'
                      : idx === 0
                        ? 'aspect-[16/9]'
                        : // Cao bằng ảnh lớn bên cạnh để không hở khoảng trắng.
                          'aspect-[4/3] lg:aspect-auto lg:flex-1'
                  }`}
                >
                  <img
                    src={photo.src}
                    srcSet={photo.srcSet}
                    sizes={
                      galleryFilter === 'Tất cả' && idx === 0
                        ? '(max-width: 1023px) 100vw, 66vw'
                        : '(max-width: 767px) 100vw, (max-width: 1023px) 50vw, 33vw'
                    }
                    alt={photo.title}
                    width={photo.width}
                    height={photo.height}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="w-full p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#12201C]">{photo.title}</p>
                    <p className="text-xs text-[#52605A] mt-0.5">{photo.caption}</p>
                  </div>
                  <span className="text-xs text-[#9C7840] shrink-0">{photo.category}</span>
                </div>
              </button>
            ))}
          </div>
          <div className="mt-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <p className="text-xs text-[#52605A] max-w-2xl leading-relaxed">{PHOTO_CREDIT_NOTE}</p>
            {filteredPhotos.length > visiblePhotos.length && (
              <button
                type="button"
                onClick={() => setShowAllPhotos(true)}
                className="shrink-0 min-h-11 px-5 rounded-full border border-[#1B4332] text-sm font-semibold text-[#1B4332] hover:bg-[#1B4332] hover:text-white transition-colors"
              >
                Xem thêm {filteredPhotos.length - visiblePhotos.length} ảnh
              </button>
            )}
          </div>
        </section>
      )}

      {/* Optional Project News (controlled via Admin -> Web dự án) */}
      {showNews && publishedNews.length > 0 && (
        <section
          id="tin-tuc"
          data-testid="public-news-section"
          className="bg-white border-t border-[#E2E7E4] py-16 lg:py-20"
        >
          <div className="max-w-7xl mx-auto px-6 lg:px-10">
            <div className="space-y-2 mb-10">
              <p className="text-xs font-semibold tracking-[0.14em] text-[#9C7840]">
                Cập nhật thị trường & tiến độ
              </p>
              <h2 className="font-display text-3xl lg:text-4xl font-semibold text-[#12201C]">
                Tin tức dự án Vinhomes Mỹ Lâm
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {publishedNews.map((article) => (
                <article
                  key={article.id}
                  className="p-6 rounded-xl border border-[#E2E7E4] bg-[#FAFBF9] flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2 text-xs text-[#52605A]">
                      <span>{article.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{article.dateLabel}</span>
                    </div>
                    <h3 className="text-base font-semibold text-[#12201C] leading-snug">
                      {article.title}
                    </h3>
                    <p className="text-sm text-[#45544E] leading-relaxed">{article.summary}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Consultation Form */}
      {showContact && (
        <section
          id="dang-ky"
          className="bg-[#12201C] text-white py-16 lg:py-24"
        >
          <div className="max-w-7xl mx-auto px-6 lg:px-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
              <div className="lg:col-span-5 space-y-5">
                <p className="text-xs font-semibold tracking-[0.14em] text-[#D4A373]">
                  Đăng ký tư vấn trực tiếp
                </p>
                <h2 className="font-display text-3xl lg:text-5xl font-semibold leading-[1.08] text-balance">
                  Nhận thông tin mở bán chính thức
                </h2>
                <p className="text-sm lg:text-base text-white/75 leading-relaxed">
                  Dự án Vinhomes Mỹ Lâm hiện chưa mở bán. Để lại thông tin liên hệ để nhận sớm nhất
                  thông báo mở bán chính thức, tiến độ pháp lý – hạ tầng và lịch tham quan thực tế
                  tại Mỹ Lâm.
                </p>

                <div className="pt-4 border-t border-white/15 space-y-3 text-xs text-white/75">
                  <p>Phòng kinh doanh phân phối · Dự án Vinhomes Mỹ Lâm</p>
                  <p>Hỗ trợ tham quan thực tế khu du lịch suối khoáng Mỹ Lâm.</p>
                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <a
                      href={`tel:${(siteConfig.hotline || '0355279669').replace(/\D/g, '') || '0355279669'}`}
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-white font-semibold font-mono-tabular transition-colors"
                    >
                      <PhoneCall className="w-3.5 h-3.5 text-[#D4A373]" aria-hidden="true" />
                      Gọi ngay {siteConfig.hotline && /\d/.test(siteConfig.hotline) ? siteConfig.hotline : '0355 279 669'}
                    </a>
                    <a
                      href={`https://zalo.me/${(siteConfig.hotline || '0355279669').replace(/\D/g, '') || '0355279669'}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-white/20 hover:bg-white/10 text-white font-semibold transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-[#D4A373]" aria-hidden="true" />
                      Chat Zalo
                    </a>
                  </div>
                </div>

                <FinancialEstimatorCard
                  onApplyToForm={(summary) => {
                    setInterest(summary);
                    setSubmittedLeadName(null);
                    window.setTimeout(() => nameInputRef.current?.focus(), 40);
                  }}
                />
              </div>

              <div id="tu-van" tabIndex={-1} className="lg:col-span-7">
                <div className="bg-white text-[#17221E] rounded-2xl p-6 sm:p-8">
                  {submittedLeadName ? (
                    <div
                      className="py-8 text-center space-y-4"
                      data-testid="lead-confirmation"
                    >
                      <CheckCircle2 className="w-10 h-10 text-[#1B4332] mx-auto" />
                      <h3 className="font-display text-3xl font-semibold text-[#12201C]">
                        Đã tiếp nhận đăng ký tư vấn
                      </h3>
                      <p className="text-sm text-[#45544E] max-w-md mx-auto leading-relaxed">
                        Cảm ơn anh/chị <strong>{submittedLeadName}</strong>. Chuyên viên tư vấn của
                        đơn vị phân phối sẽ gọi điện hoặc nhắn Zalo cho anh/chị theo số điện thoại vừa
                        để lại.
                      </p>
                      <button
                        type="button"
                        onClick={() => setSubmittedLeadName(null)}
                        className="inline-flex items-center px-5 py-2.5 text-xs font-semibold text-[#0F5143] border border-[#C4DAD3] rounded-lg hover:bg-[#EBF3F0] transition-colors"
                      >
                        Đăng ký thêm yêu cầu khác
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                      {/* Hidden honeypot field against automated spam bots */}
                      <div
                        aria-hidden="true"
                        className="absolute -left-[9999px] top-auto w-px h-px overflow-hidden"
                      >
                        <label htmlFor="lead-website-trap">Trang web của bạn</label>
                        <input
                          id="lead-website-trap"
                          name="website"
                          type="text"
                          tabIndex={-1}
                          autoComplete="off"
                          value={honeypot}
                          onChange={(e) => setHoneypot(e.target.value)}
                        />
                      </div>

                      {spamError && (
                        <div
                          role="alert"
                          className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#B91C1C]"
                        >
                          {spamError}
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label
                            htmlFor="lead-fullname"
                            className="block text-xs font-semibold text-[#33413B] mb-1.5"
                          >
                            Họ và tên
                          </label>
                          <input
                            ref={nameInputRef}
                            id="lead-fullname"
                            aria-invalid={Boolean(formErrors.fullName)}
                            aria-describedby={formErrors.fullName ? 'lead-fullname-error' : undefined}
                            type="text"
                            autoComplete="name"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            placeholder="Nguyễn Văn A"
                            maxLength={100}
                            className="w-full h-11 px-3.5 text-sm bg-[#FAFBF9] border border-[#D4DCD7] rounded-lg focus:outline-none focus:border-[#0F5143]"
                          />
                          {formErrors.fullName && (
                            <p id="lead-fullname-error" role="alert" className="text-xs text-[#B91C1C] mt-1">{formErrors.fullName}</p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor="lead-phone"
                            className="block text-xs font-semibold text-[#33413B] mb-1.5"
                          >
                            Số điện thoại
                          </label>
                          <input
                            id="lead-phone"
                            aria-invalid={Boolean(formErrors.phone)}
                            aria-describedby={formErrors.phone ? 'lead-phone-error' : undefined}
                            type="tel"
                            inputMode="tel"
                            autoComplete="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="0900 000 000"
                            maxLength={20}
                            className="w-full h-11 px-3.5 text-sm font-mono-tabular bg-[#FAFBF9] border border-[#D4DCD7] rounded-lg focus:outline-none focus:border-[#0F5143]"
                          />
                          {formErrors.phone && (
                            <p id="lead-phone-error" role="alert" className="text-xs text-[#B91C1C] mt-1">{formErrors.phone}</p>
                          )}
                        </div>
                      </div>

                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Chọn nhanh nhu cầu tư vấn">
                          {QUICK_NEED_PRESETS.map((preset) => {
                            const active = interest === preset.value;
                            return (
                              <button
                                key={preset.label}
                                type="button"
                                onClick={() => setInterest(preset.value)}
                                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                                  active
                                    ? 'bg-[#1B4332] text-white border-[#1B4332]'
                                    : 'bg-[#F4EFEA] text-[#33413B] border-[#E0D8CE] hover:bg-[#EAE2D9]'
                                }`}
                              >
                                {preset.label}
                              </button>
                            );
                          })}
                        </div>

                        <div>
                          <label
                            htmlFor="lead-interest"
                            className="block text-xs font-semibold text-[#33413B] mb-1.5"
                          >
                            Quan tâm phân khu / loại sản phẩm
                          </label>
                          <input
                            id="lead-interest"
                            aria-invalid={Boolean(formErrors.interest)}
                            aria-describedby={formErrors.interest ? 'lead-interest-error' : undefined}
                            list="interest-suggestions"
                            type="text"
                            value={interest}
                            onChange={(e) => setInterest(e.target.value)}
                            placeholder="Chọn hoặc nhập phân khu / mã căn quan tâm"
                            maxLength={160}
                            className="w-full h-11 px-3.5 text-sm bg-[#FAFBF9] border border-[#D4DCD7] rounded-lg focus:outline-none focus:border-[#0F5143]"
                          />
                          <datalist id="interest-suggestions">
                            {INTEREST_OPTIONS.map((opt) => (
                              <option key={opt} value={opt} />
                            ))}
                          </datalist>
                          {formErrors.interest && (
                            <p id="lead-interest-error" role="alert" className="text-xs text-[#B91C1C] mt-1">{formErrors.interest}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                        <p className="text-xs text-[#5B6B64] max-w-xs leading-relaxed">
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
                        <button
                          type="submit"
                          disabled={submitting}
                          className="px-6 py-3 text-sm font-semibold text-white rounded-lg transition-colors whitespace-nowrap disabled:opacity-60"
                          style={{ backgroundColor: 'var(--accent-primary)' }}
                        >
                          {submitting ? 'Đang gửi...' : 'Gửi đăng ký tư vấn'}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Lightbox Modal */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 bg-[#0A1210]/90 flex items-center justify-center p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={lightboxPhoto.title}
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            className="max-w-5xl w-full bg-[#12201C] rounded-2xl overflow-hidden border border-white/10"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 text-white">
              <div>
                <p className="text-sm font-semibold">{lightboxPhoto.title}</p>
                <p className="text-xs text-white/65">{lightboxPhoto.caption}</p>
              </div>
              <button
                type="button"
                aria-label="Đóng ảnh phóng to"
                onClick={() => setLightboxPhoto(null)}
                className="p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="max-h-[75vh] overflow-hidden bg-black flex items-center justify-center">
              <img
                src={lightboxPhoto.src}
                srcSet={lightboxPhoto.srcSet}
                sizes="(max-width: 1024px) 100vw, 1024px"
                alt={lightboxPhoto.title}
                referrerPolicy="no-referrer"
                className="w-full max-h-[75vh] object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
