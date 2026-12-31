import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDownRight, CheckCircle2, ChevronLeft, ChevronRight, Compass, PhoneCall, MessageCircle, X } from 'lucide-react';
import { cardSources, thumbnail } from './photoDelivery';
import { PHOTO_CREDIT_NOTE } from '../../data/myLamPhotos';
import { GALLERY_CATEGORIES, GALLERY_PHOTOS, type GalleryPhoto } from '../../data/projectData';
import { views as TOUR_VIEWS } from './tour/itinerary';
import { validateLeadInput } from '../../utils/realEstateLogic';
import {
  evaluateLeadFormSpam,
  readLeadSubmissionTimestamps,
  recordLeadSubmissionTimestamp,
} from '../../utils/clientSecurity';
import { usePublicSite } from '../../services/store';
import { ProjectDialog } from './ProjectDialog';
import { FinancialEstimatorCard } from './FinancialEstimatorCard';
import { SmoothImage } from '../shared/SmoothImage';

const GALLERY_FIRST_COUNT = 8;

interface GalleryNewsContactSectionProps {
  showGallery: boolean;
  showTour?: boolean;
  canInquire?: boolean;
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
  showTour,
  canInquire,
  showNews,
  showContact,
}: GalleryNewsContactSectionProps) {
  const {
    news,
    siteConfig,
    selectedInterestPrefill,
    setSelectedInterestPrefill,
    submitPublicLead,
  } = usePublicSite();

  const [galleryFilter, setGalleryFilter] = useState<'Tất cả' | GalleryPhoto['category']>('Tất cả');
  const [showAllPhotos, setShowAllPhotos] = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState<GalleryPhoto | null>(null);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [interest, setInterest] = useState(INTEREST_OPTIONS[0]);
  const selectedPreset = QUICK_NEED_PRESETS.find((preset) => preset.value === interest);
  const [honeypot, setHoneypot] = useState('');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [spamError, setSpamError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedLeadName, setSubmittedLeadName] = useState<string | null>(null);
  const formMountedAtRef = useRef<number>(Date.now());
  const nameInputRef = useRef<HTMLInputElement>(null);
  const contactRef = useRef<HTMLDivElement>(null);

  // On phones the sticky "Nhận tư vấn" bar must not cover the form's submit button.
  useEffect(() => {
    const contact = contactRef.current;
    if (!contact) return;
    const observer = new IntersectionObserver(([entry]) => {
      contact.dataset.visible = String(entry.isIntersecting);
    }, { rootMargin: '-68px 0px -60px' });
    observer.observe(contact);
    return () => observer.disconnect();
  }, [showContact]);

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

  const lightboxIndex = lightboxPhoto
    ? filteredPhotos.findIndex((p) => p.id === lightboxPhoto.id)
    : -1;

  const matchingTourView = lightboxPhoto
    ? TOUR_VIEWS.find((v) => v.image === lightboxPhoto.src)
    : undefined;

  const touchStartXRef = useRef<number | null>(null);
  const activeThumbRef = useRef<HTMLButtonElement | null>(null);

  const stepLightbox = useCallback(
    (delta: number) => {
      if (filteredPhotos.length <= 1 || lightboxIndex < 0) return;
      const nextIndex = (lightboxIndex + delta + filteredPhotos.length) % filteredPhotos.length;
      setLightboxPhoto(filteredPhotos[nextIndex]);
    },
    [filteredPhotos, lightboxIndex],
  );

  useEffect(() => {
    if (!lightboxPhoto) return;
    if (document.activeElement?.closest('[role="tablist"]')) {
      activeThumbRef.current?.focus({ preventScroll: true });
    }
    activeThumbRef.current?.scrollIntoView({
      behavior: 'auto',
      inline: 'center',
      block: 'nearest',
    });
  }, [lightboxPhoto]);

  useEffect(() => {
    if (!lightboxPhoto || filteredPhotos.length <= 1) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        stepLightbox(1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        stepLightbox(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxPhoto, filteredPhotos.length, stepLightbox]);

  const handleInquireFromLightbox = (photo: GalleryPhoto) => {
    setLightboxPhoto(null);
    setSelectedInterestPrefill(`Tư vấn khu vực: ${photo.title}`);
    const form = document.getElementById('tu-van') ?? document.getElementById('dang-ky');
    if (form) {
      if (window.location.hash !== '#tu-van') history.pushState(null, '', '#tu-van');
      requestAnimationFrame(() => {
        form.focus({ preventScroll: true });
        form.scrollIntoView({ behavior: 'instant', block: 'start' });
      });
    }
  };

  const handleOpenInTour = (hash: string) => {
    setLightboxPhoto(null);
    if (window.location.hash !== hash) {
      window.location.hash = hash;
    }
    window.requestAnimationFrame(() => {
      document.getElementById('tham-quan')?.scrollIntoView({ behavior: 'auto', block: 'start' });
    });
  };

  const publishedNews = news.filter((article) => article.published);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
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
              <p className="ml-eyebrow !mb-0">
                Hình ảnh dự án
              </p>
              <h2 className="font-display text-3xl lg:text-5xl font-semibold text-[#12201C] leading-[1.1]">
                Mỹ Lâm qua ảnh
              </h2>
            </div>

            <div
              className="ml-photo-filter flex flex-wrap items-center gap-1 p-1 bg-[#EEF2EF] rounded-xl border border-[#DCE5DF] self-start md:self-auto"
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
                  className={`px-3.5 min-h-10 text-xs font-medium rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                    galleryFilter === cat
                      ? 'bg-white text-[#12201C] shadow-sm font-semibold'
                      : 'text-[#52605A] hover:text-[#12201C]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="ml-gallery grid grid-cols-2 lg:grid-cols-3 gap-3 md:gap-5">
            {visiblePhotos.map((photo, idx) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => setLightboxPhoto(photo)}
                className={`ml-card group flex flex-col text-left rounded-2xl overflow-hidden border border-[#E4DFD6] bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F5143] cursor-pointer ${
                  galleryFilter === 'Tất cả' && idx === 0 ? 'col-span-2' : ''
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
                  <SmoothImage
                    src={photo.src}
                    srcSet={cardSources(photo.src)}
                    sizes={
                      galleryFilter === 'Tất cả' && idx === 0
                        ? '(max-width: 1023px) 100vw, 66vw'
                        : '(max-width: 1023px) 50vw, 33vw'
                    }
                    alt={photo.title}
                    fallbackLabel={photo.title}
                    width={photo.width}
                    height={photo.height}
                    referrerPolicy="no-referrer"
                    wrapperClassName="absolute inset-0 w-full h-full"
                    className={`w-full h-full transition-transform duration-500 ${
                      photo.fit === 'contain'
                        ? 'object-contain bg-[#0E2823] group-hover:scale-[1.02]'
                        : 'object-cover group-hover:scale-[1.04]'
                    }`}
                    style={photo.objectPosition ? { objectPosition: photo.objectPosition } : undefined}
                  />
                </div>
                <div className="ml-gallery-caption w-full p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#12201C] group-hover:text-[#1B4332] transition-colors">
                      {photo.title}
                    </p>
                    <p className="text-xs text-[#52605A] mt-0.5">{photo.caption}</p>
                  </div>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#F5F1EA] text-[#805C29] shrink-0">
                    {photo.category}
                  </span>
                </div>
              </button>
            ))}
          </div>
          <div className="mt-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <p className="text-xs text-[#52605A] max-w-2xl leading-relaxed">{PHOTO_CREDIT_NOTE}</p>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {filteredPhotos.length > GALLERY_FIRST_COUNT && (
                <button
                  type="button"
                  aria-expanded={showAllPhotos}
                  onClick={() => {
                    if (showAllPhotos) {
                      document.getElementById('hinh-anh')?.scrollIntoView({ behavior: 'instant' });
                    }
                    setShowAllPhotos((prev) => !prev);
                  }}
                  className="shrink-0 min-h-11 px-5 rounded-full border border-[#1B4332] text-sm font-semibold text-[#1B4332] hover:bg-[#1B4332] hover:text-white transition-all cursor-pointer"
                >
                  {showAllPhotos
                    ? 'Thu gọn thư viện'
                    : `Xem thêm ${filteredPhotos.length - visiblePhotos.length} ảnh`}
                </button>
              )}
              <a href="#hoi-dap" className="ml-bridge-link min-h-11">
                Hỏi đáp thường gặp
                <ArrowDownRight className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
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
              <p className="text-xs font-semibold tracking-[0.14em] text-[#805C29]">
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
          className="bg-[#10362E] text-white py-10 sm:py-16 lg:py-24"
        >
          <div className="max-w-7xl mx-auto px-6 lg:px-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-[auto_1fr] gap-y-5 lg:gap-x-16 items-start">
              <div className="lg:col-span-5 space-y-4 lg:space-y-5">
                <p className="ml-eyebrow !text-[#F4D598] !mb-0">
                  Đăng ký tư vấn trực tiếp
                </p>
                <h2 className="font-display text-3xl lg:text-5xl font-semibold leading-[1.08] text-balance">
                  Nhận thông tin mở bán chính thức
                </h2>
                <p className="text-sm lg:text-base text-white/80 leading-relaxed">
                  Vinhomes Mỹ Lâm chưa mở bán. Đăng ký để nhận tin về tiến độ, pháp lý hoặc lịch tham quan.
                </p>
                <ol className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2.5 pt-1 text-xs text-white/85">
                  <li className="flex items-start gap-2.5 rounded-xl bg-white/[0.06] border border-white/10 px-3.5 py-2.5">
                    <span className="font-mono-tabular font-bold text-[#F4D598] shrink-0">01</span>
                    <span>Chọn nhu cầu hoặc phân khu anh/chị quan tâm</span>
                  </li>
                  <li className="flex items-start gap-2.5 rounded-xl bg-white/[0.06] border border-white/10 px-3.5 py-2.5">
                    <span className="font-mono-tabular font-bold text-[#F4D598] shrink-0">02</span>
                    <span>Nhận bản tổng hợp quy hoạch, pháp lý &amp; cập nhật mở bán</span>
                  </li>
                  <li className="flex items-start gap-2.5 rounded-xl bg-white/[0.06] border border-white/10 px-3.5 py-2.5">
                    <span className="font-mono-tabular font-bold text-[#F4D598] shrink-0">03</span>
                    <span>Hỗ trợ đặt lịch tham quan thực tế suối khoáng Mỹ Lâm</span>
                  </li>
                </ol>
              </div>

              <div id="tu-van" ref={contactRef} tabIndex={-1} className="lg:col-span-7 lg:col-start-6 lg:row-start-1 lg:row-span-2">
                <div className="bg-white text-[#17221E] rounded-2xl p-6 sm:p-8 shadow-2xl border border-white/20">
                  {submittedLeadName ? (
                    <div
                      className="py-8 text-center space-y-4"
                      role="status"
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
                        onClick={() => {
                          setSubmittedLeadName(null);
                          requestAnimationFrame(() => nameInputRef.current?.focus());
                        }}
                        className="inline-flex items-center px-5 py-2.5 text-xs font-semibold text-[#0F5143] border border-[#C4DAD3] rounded-lg hover:bg-[#EBF3F0] transition-colors"
                      >
                        Đăng ký thêm yêu cầu khác
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmit} aria-busy={submitting} className="space-y-5" noValidate>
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
                        <div className="ml-need-presets flex flex-wrap items-center gap-1.5" role="group" aria-label="Chọn nhanh nhu cầu tư vấn">
                          {QUICK_NEED_PRESETS.map((preset) => {
                            const active = selectedPreset === preset;
                            return (
                              <button
                                key={preset.label}
                                type="button"
                                aria-pressed={active}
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
                            Nhu cầu tư vấn hoặc mã căn
                          </label>
                          <input
                            id="lead-interest"
                            aria-invalid={Boolean(formErrors.interest)}
                            aria-describedby={formErrors.interest ? 'lead-interest-error' : undefined}
                            list="interest-suggestions"
                            type="text"
                            value={selectedPreset?.label ?? interest}
                            title={interest}
                            onChange={(e) => setInterest(e.target.value)}
                            placeholder="Phân khu hoặc mã căn"
                            maxLength={160}
                            className="w-full h-11 px-3.5 text-ellipsis text-sm bg-[#FAFBF9] border border-[#D4DCD7] rounded-lg focus:outline-none focus:border-[#0F5143]"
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
              <div className="lg:col-span-5 space-y-5">
                <div className="pt-4 border-t border-white/15 space-y-3 text-xs text-white/75">
                  <p>Phòng kinh doanh phân phối · Dự án Vinhomes Mỹ Lâm</p>
                  <p>Hỗ trợ tham quan thực tế khu du lịch suối khoáng Mỹ Lâm.</p>
                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <a
                      href={`tel:${(siteConfig.hotline || '0393375000').replace(/\D/g, '') || '0393375000'}`}
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-white font-semibold font-mono-tabular transition-colors"
                    >
                      <PhoneCall className="w-3.5 h-3.5 text-[#D4A373]" aria-hidden="true" />
                      Gọi ngay {siteConfig.hotline && /\d/.test(siteConfig.hotline) ? siteConfig.hotline : '0393 375 000'}
                    </a>
                    <a
                      href={`https://zalo.me/${(siteConfig.hotline || '0393375000').replace(/\D/g, '') || '0393375000'}`}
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
            </div>
          </div>
        </section>
      )}

      {/* Lightbox Modal */}
      {lightboxPhoto && (
        <ProjectDialog
          className="bg-[#0A1210]/94 flex items-center justify-center p-3 sm:p-6"
          aria-label={lightboxPhoto.title}
          onDismiss={() => setLightboxPhoto(null)}
        >
          <div
            className="max-w-5xl w-full bg-[#12201C] rounded-2xl overflow-hidden border border-white/10 shadow-2xl flex flex-col max-h-[92vh]"
          >
            <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 border-b border-white/10 text-white shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[11px] text-[#F4D598] font-medium">
                  {lightboxIndex >= 0 && (
                    <span className="font-mono-tabular" role="status" data-testid="lightbox-counter">
                      {lightboxIndex + 1} / {filteredPhotos.length}
                    </span>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>{lightboxPhoto.category}</span>
                </div>
                <p className="text-sm font-semibold truncate mt-0.5">{lightboxPhoto.title}</p>
                <p className="text-xs text-white/70 truncate">{lightboxPhoto.caption}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {showTour && matchingTourView && (
                  <button
                    type="button"
                    data-testid="lightbox-open-tour"
                    onClick={() => handleOpenInTour(matchingTourView.hash)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold text-white border border-white/15 transition-colors cursor-pointer"
                  >
                    <Compass className="w-3.5 h-3.5 text-[#F4D598]" aria-hidden="true" />
                    <span className="hidden sm:inline">Xem trong tour</span>
                    <span className="sm:hidden">Tour</span>
                  </button>
                )}
                {canInquire && (
                  <button
                    type="button"
                    onClick={() => handleInquireFromLightbox(lightboxPhoto)}
                    className="hidden sm:inline-flex items-center px-3.5 py-2 rounded-full border border-[#F4D598]/45 text-xs font-semibold text-[#F4D598] hover:bg-[#F4D598] hover:text-[#12201C] transition-colors cursor-pointer"
                  >
                    Nhận tư vấn
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Đóng ảnh phóng to"
                  onClick={() => setLightboxPhoto(null)}
                  className="p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div
              className="relative flex-1 min-h-0 overflow-hidden bg-black flex items-center justify-center select-none"
              onTouchStart={(e) => {
                touchStartXRef.current = e.touches[0]?.clientX ?? null;
              }}
              onTouchEnd={(e) => {
                const startX = touchStartXRef.current;
                touchStartXRef.current = null;
                const endX = e.changedTouches[0]?.clientX;
                if (startX === null || endX === undefined) return;
                const deltaX = endX - startX;
                if (Math.abs(deltaX) >= 45) {
                  stepLightbox(deltaX < 0 ? 1 : -1);
                }
              }}
            >
              {filteredPhotos.length > 1 && (
                <button
                  type="button"
                  aria-label="Ảnh trước"
                  onClick={() => stepLightbox(-1)}
                  className="absolute left-3 sm:left-4 z-10 w-10 h-10 rounded-full bg-[#0C2925]/80 hover:bg-[#0C2925] text-white border border-white/20 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                </button>
              )}
              <img
                src={lightboxPhoto.src}
                srcSet={lightboxPhoto.srcSet || undefined}
                sizes="(max-width: 1024px) 100vw, 1024px"
                alt={lightboxPhoto.title}
                referrerPolicy="no-referrer"
                width={lightboxPhoto.width}
                height={lightboxPhoto.height}
                className="w-full h-auto max-h-[60vh] sm:max-h-[66vh] object-contain"
              />
              {filteredPhotos.length > 1 && (
                <button
                  type="button"
                  aria-label="Ảnh tiếp theo"
                  onClick={() => stepLightbox(1)}
                  className="absolute right-3 sm:right-4 z-10 w-10 h-10 rounded-full bg-[#0C2925]/80 hover:bg-[#0C2925] text-white border border-white/20 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" aria-hidden="true" />
                </button>
              )}
            </div>

            {filteredPhotos.length > 1 && (
              <div
                className="border-t border-white/10 bg-[#0D1A17] px-3 sm:px-5 py-2.5 shrink-0"
                data-testid="lightbox-filmstrip"
              >
                <div
                  className="flex items-center gap-2 overflow-x-auto pb-0.5"
                  role="tablist"
                  aria-label="Danh sách ảnh thu nhỏ"
                >
                  {filteredPhotos.map((photo, index) => {
                    const active = photo.id === lightboxPhoto.id;
                    return (
                      <button
                        key={photo.id}
                        ref={active ? activeThumbRef : null}
                        type="button"
                        role="tab"
                        tabIndex={active ? 0 : -1}
                        aria-selected={active}
                        aria-label={`Xem ảnh ${index + 1}: ${photo.title}`}
                        onClick={() => setLightboxPhoto(photo)}
                        className={`relative shrink-0 w-16 sm:w-20 aspect-[16/10] rounded-lg overflow-hidden border transition-all cursor-pointer ${
                          active
                            ? 'border-[#F4D598] ring-2 ring-[#F4D598]/70 opacity-100'
                            : 'border-white/15 opacity-55 hover:opacity-90'
                        }`}
                      >
                        <img
                          src={thumbnail(photo.src)}
                          width={80}
                          height={60}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </ProjectDialog>
      )}
    </>
  );
}
