import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { cardSources } from './photoDelivery';
import { stops, stopLink, viewsAt } from './tour/itinerary';
import { ProjectDialog } from './ProjectDialog';
import { SmoothImage } from '../shared/SmoothImage';
import {
  AlertCircle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Expand,
  FileCheck2,
  HelpCircle,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  MY_LAM_AMENITIES,
  MY_LAM_BUYER_CHECKLIST,
  MY_LAM_FAQS,
  MY_LAM_LEGAL_MILESTONES,
  MY_LAM_SOURCE_SUMMARY,
  MY_LAM_UNANNOUNCED_ITEMS,
} from '../../data/myLamFacts';
import {
  VIN_NEW_HORIZON_LANDSCAPE_GALLERY,
  type VinNewHorizonLandscapeItem,
} from '../../data/myLamPhotos';
import { FAQ_TOPICS, filterMyLamFaqs, type FaqTopic } from '../../utils/realEstateLogic';

function jumpToTour(event: React.MouseEvent<HTMLAnchorElement>) {
  if (event.currentTarget.hash !== window.location.hash || event.ctrlKey ||
      event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const stage = document.getElementById('tham-quan');
  stage?.focus({ preventScroll: true });
  stage?.scrollIntoView({ behavior: 'instant' });
}

function AmenityExplorer({ showTour }: { showTour: boolean }) {
  const [active, setActive] = useState(MY_LAM_AMENITIES[0]);
  const [activeLandscapeIndex, setActiveLandscapeIndex] = useState<number | null>(null);
  const scene = stops.find((stop) => stop.amenity?.id === active.id);
  const angleCount = scene ? viewsAt(scene).length : 0;
  const visit = showTour && scene ? stopLink(scene) : undefined;
  const activeLandscape: VinNewHorizonLandscapeItem | null =
    activeLandscapeIndex !== null ? VIN_NEW_HORIZON_LANDSCAPE_GALLERY[activeLandscapeIndex] ?? null : null;

  const stepLandscape = useCallback((delta: number) => {
    setActiveLandscapeIndex((prev) => {
      if (prev === null) return null;
      const total = VIN_NEW_HORIZON_LANDSCAPE_GALLERY.length;
      return (prev + delta + total) % total;
    });
  }, []);

  useEffect(() => {
    if (activeLandscapeIndex === null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        stepLandscape(1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        stepLandscape(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeLandscapeIndex, stepLandscape]);

  const picture = scene && (
    <SmoothImage
      key={scene.image}
      src={scene.image}
      srcSet={cardSources(scene.image)}
      sizes="(max-width: 760px) 100vw, (max-width: 1330px) 55vw, 720px"
      alt={scene.alt}
      fallbackLabel={active.name}
      width={2000}
      height={Math.round(2000 / scene.aspect)}
      wrapperClassName="absolute inset-0 w-full h-full"
      className="w-full h-full object-cover"
      style={{ objectPosition: `${scene.focus}% ${scene.focusY ?? 50}%` }}
    />
  );

  return (
    <section id="tien-ich" data-testid="section-tien-ich" className="ml-band ml-amenities" aria-labelledby="amenity-heading">
      <div className="ml-inner">
        <div className="ml-band-heading">
          <div>
            <p className="ml-eyebrow">Tiện ích · Mỹ Lâm</p>
            <h2 className="font-display" id="amenity-heading">{MY_LAM_AMENITIES.length} điểm đến trong khu đô thị</h2>
          </div>
          <p>Chọn điểm đến để xem hình ảnh và tình trạng hoạt động. Thông tin đối chiếu ngày 23/12/2026, lịch mở cửa có thể thay đổi.</p>
        </div>

        <div className="ml-amenity-explorer">
          <fieldset className="ml-amenity-picker">
            <legend className="sr-only">Chọn tiện ích</legend>
            {MY_LAM_AMENITIES.map((item, idx) => (
              <label key={item.id}>
                <input
                  type="radio"
                  className="sr-only"
                  name="amenity"
                  value={item.id}
                  checked={active.id === item.id}
                  aria-controls="amenity-details"
                  onChange={() => setActive(item)}
                />
                <span className="ml-item-no" aria-hidden="true">{String(idx + 1).padStart(2, '0')}</span>
                <span>{item.shortName}</span>
                <ArrowRight size={18} aria-hidden="true" />
              </label>
            ))}
          </fieldset>

          <article id="amenity-details" aria-live="polite" aria-atomic="true">
            {scene && (
              <figure className="ml-photo shadow-[var(--shadow-card)]">
                {visit ? (
                  <a
                    href={visit}
                    aria-label={`Xem ${scene.title} trong tour tương tác`}
                    onClick={jumpToTour}
                  >
                    {picture}
                  </a>
                ) : picture}
                <figcaption>
                  {scene.visual === 'anh-chup' ? 'Ảnh chụp · SSM Group' : 'Phối cảnh minh họa'}
                </figcaption>
              </figure>
            )}
            <div key={`facts-${active.id}`} className="ml-amenity-facts ml-fade-in">
              <span className="ml-amenity-status" data-open={active.status === 'Đã hoạt động'}>
                {active.status}
              </span>
              <h3>{active.name}</h3>
              <p>{active.summary}</p>
              <div className="col-span-full flex flex-wrap items-center gap-3 pt-1">
                {visit && scene && (
                  <a className="ml-tour-link !min-h-[44px]" href={visit} onClick={jumpToTour}>
                    Tham quan{angleCount > 1 ? ` · ${angleCount} góc ảnh` : ''}
                    <span className="sr-only"> tại {scene.title}</span>
                    <ArrowUpRight size={18} aria-hidden="true" />
                  </a>
                )}
                {active.id === 'am-8' && (
                  <a href="#canh-quan-new-horizon" className="ml-bridge-link">
                    Xem 6 góc cảnh quan bên dưới
                    <ArrowDownRight className="w-4 h-4" aria-hidden="true" />
                  </a>
                )}
                <a href="#phap-ly" className="ml-bridge-link">
                  Tiếp theo: Pháp lý &amp; tiến độ
                  <ArrowDownRight className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>
              <p className="ml-source">{active.sourceNote}</p>
            </div>
          </article>
        </div>

        {/* Dedicated Vin New Horizon Landscape Showcase */}
        <div
          id="canh-quan-new-horizon"
          data-testid="vin-new-horizon-landscape"
          className="mt-12 pt-10 lg:mt-16 lg:pt-12 border-t border-[#193730]/15 scroll-mt-24"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7 lg:mb-9">
            <div className="space-y-2 max-w-2xl">
              <p className="ml-eyebrow !mb-0">Cảnh quan · Vin New Horizon Tuyên Quang</p>
              <h3 className="font-display text-2xl sm:text-3xl lg:text-4xl font-semibold text-[#12201C] leading-[1.12] text-balance">
                Không gian vườn thiền &amp; dạo bộ dưỡng sinh
              </h3>
              <p className="text-sm text-[#45544E] leading-relaxed">
                Khu lưu trú chăm sóc sức khỏe và nghỉ dưỡng dưỡng lão (~240 phòng) theo kiến trúc Nhật Bản, ôm trọn hồ cảnh quan xanh ngọc, vườn cẩm tú cầu và dãy núi Mỹ Lâm.
              </p>
            </div>
            <a
              href="#hinh-anh"
              className="ml-bridge-link self-start md:self-auto shrink-0 min-h-11"
            >
              Xem toàn bộ thư viện ảnh
              <ArrowDownRight className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 lg:gap-5">
            {VIN_NEW_HORIZON_LANDSCAPE_GALLERY.map((item, idx) => {
              const isLead = idx === 0;
              const isCompanion = idx === 1;
              const spanClass = isLead
                ? 'sm:col-span-2 lg:col-span-4'
                : isCompanion
                  ? 'sm:col-span-2 lg:col-span-2'
                  : 'lg:col-span-3';
              const mediaClass = isLead
                ? 'aspect-[16/9]'
                : isCompanion
                  ? 'aspect-[16/10] lg:aspect-auto lg:flex-1'
                  : 'aspect-[16/10]';

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveLandscapeIndex(idx)}
                  aria-label={`Phóng to ảnh cảnh quan: ${item.title}`}
                  className={`ml-card group flex flex-col text-left rounded-2xl overflow-hidden border border-[#E4DFD6] bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F5143] cursor-pointer ${spanClass}`}
                >
                  <div className={`relative w-full overflow-hidden bg-[#192823] ${mediaClass}`}>
                    <SmoothImage
                      src={item.src}
                      alt={item.title}
                      fallbackLabel={item.title}
                      width={item.width}
                      height={item.height}
                      wrapperClassName="absolute inset-0 w-full h-full"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      style={item.objectPosition ? { objectPosition: item.objectPosition } : undefined}
                    />
                    <span
                      aria-hidden="true"
                      className="absolute top-3 right-3 w-8 h-8 rounded-full bg-[#0C2925]/70 text-white/90 flex items-center justify-center opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity"
                    >
                      <Expand className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <div className="p-4 lg:p-5 space-y-1">
                    <p className="text-[11px] font-medium text-[#805C29] tracking-wide">
                      {item.meta}
                    </p>
                    <p className="text-sm lg:text-[15px] font-semibold text-[#12201C] group-hover:text-[#1B4332] transition-colors">
                      {item.title}
                    </p>
                    <p className="text-xs text-[#52605A] leading-relaxed">
                      {item.caption}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {activeLandscape && activeLandscapeIndex !== null && (
        <ProjectDialog
          className="bg-[#0A1210]/94 flex items-center justify-center p-3 sm:p-6"
          aria-label={activeLandscape.title}
          onDismiss={() => setActiveLandscapeIndex(null)}
        >
          <div
            data-testid="vnh-landscape-lightbox"
            className="max-w-5xl w-full bg-[#12201C] rounded-2xl overflow-hidden border border-white/10 shadow-2xl flex flex-col max-h-[92vh]"
          >
            <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 border-b border-white/10 text-white shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[11px] text-[#F4D598] font-medium">
                  <span className="font-mono-tabular" role="status" data-testid="vnh-lightbox-counter">
                    {activeLandscapeIndex + 1} / {VIN_NEW_HORIZON_LANDSCAPE_GALLERY.length}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{activeLandscape.meta}</span>
                </div>
                <p className="text-sm font-semibold truncate mt-0.5">{activeLandscape.title}</p>
                <p className="text-xs text-white/70 truncate">{activeLandscape.caption}</p>
              </div>
              <button
                type="button"
                aria-label="Đóng ảnh cảnh quan Vin New Horizon"
                onClick={() => setActiveLandscapeIndex(null)}
                className="p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative flex-1 min-h-0 overflow-hidden bg-black flex items-center justify-center select-none">
              <button
                type="button"
                aria-label="Ảnh cảnh quan trước"
                onClick={() => stepLandscape(-1)}
                className="absolute left-3 sm:left-4 z-10 w-10 h-10 rounded-full bg-[#0C2925]/80 hover:bg-[#0C2925] text-white border border-white/20 flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </button>
              <img
                src={activeLandscape.src}
                alt={activeLandscape.title}
                width={activeLandscape.width}
                height={activeLandscape.height}
                className="w-full h-auto max-h-[68vh] object-contain"
              />
              <button
                type="button"
                aria-label="Ảnh cảnh quan tiếp theo"
                onClick={() => stepLandscape(1)}
                className="absolute right-3 sm:right-4 z-10 w-10 h-10 rounded-full bg-[#0C2925]/80 hover:bg-[#0C2925] text-white border border-white/20 flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </ProjectDialog>
      )}
    </section>
  );
}

interface MyLamInfoSectionsProps {
  showTour?: boolean;
  showAmenities?: boolean;
  showLegal?: boolean;
  showFaq?: boolean;
  showContact?: boolean;
}

export function MyLamInfoSections({
  showTour = false,
  showAmenities = true,
  showLegal = true,
  showFaq = true,
  showContact = false,
}: MyLamInfoSectionsProps) {
  const [openFaqIds, setOpenFaqIds] = useState<string[]>(
    MY_LAM_FAQS[0] ? [MY_LAM_FAQS[0].id] : [],
  );
  const [faqQuery, setFaqQuery] = useState('');
  const [faqTopic, setFaqTopic] = useState<FaqTopic>('Tất cả');
  const [legalNoticeTab, setLegalNoticeTab] = useState<'unannounced' | 'checklist'>('unannounced');

  const filteredFaqs = useMemo(
    () => filterMyLamFaqs(MY_LAM_FAQS, { query: faqQuery, topic: faqTopic }),
    [faqQuery, faqTopic],
  );

  const allFilteredOpen =
    filteredFaqs.length > 0 && filteredFaqs.every((item) => openFaqIds.includes(item.id));

  const toggleFaq = (id: string) => {
    setOpenFaqIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleAllFilteredFaqs = () => {
    if (allFilteredOpen) {
      setOpenFaqIds([]);
    } else {
      setOpenFaqIds(filteredFaqs.map((item) => item.id));
    }
  };

  return (
    <>
      {/* 1. TIỆN ÍCH (#tien-ich) */}
      {showAmenities && <AmenityExplorer showTour={showTour} />}

      {/* 2. PHÁP LÝ & TIẾN ĐỘ (#phap-ly) */}
      {showLegal && (
        <section
          id="phap-ly"
          data-testid="section-phap-ly"
          className="ml-band bg-white border-y border-[#E4DFD6]"
          aria-labelledby="legal-heading"
        >
          <div className="ml-inner space-y-8 lg:space-y-12">
            <div className="ml-legal">
              <div>
                <p className="ml-eyebrow">Pháp lý và tiến độ</p>
                <h2 className="font-display text-balance" id="legal-heading">
                  {MY_LAM_LEGAL_MILESTONES.length} mốc phát triển dự án
                </h2>
                <p className="text-sm text-[#45544E] leading-relaxed mt-4">{MY_LAM_SOURCE_SUMMARY}</p>
                <p className="ml-sales-note">
                  <Clock size={18} aria-hidden="true" />
                  Chưa công bố ngày mở bán và bảng giá chính thức.
                </p>
              </div>
              <ol className="ml-timeline" data-testid="legal-milestones-list">
                {MY_LAM_LEGAL_MILESTONES.map((ms) => (
                  <li key={ms.id} data-done={ms.status === 'Đã thực hiện'}>
                    <details>
                      <summary>
                        <span className="ml-date">{ms.date}</span>
                        <span>{ms.title}</span>
                        {ms.status !== ms.date && <small>{ms.status}</small>}
                        <ChevronDown size={16} aria-hidden="true" />
                      </summary>
                      <p className="ml-fade-in">{ms.detail}</p>
                    </details>
                  </li>
                ))}
              </ol>
            </div>

            {/* Mobile progressive disclosure switcher to prevent cognitive overload */}
            <div className="space-y-4">
              <div
                className="lg:hidden grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F2EFE8] border border-[#E4DFD6]"
                role="tablist"
                aria-label="Phân tầng lưu ý pháp lý"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={legalNoticeTab === 'unannounced'}
                  onClick={() => setLegalNoticeTab('unannounced')}
                  className={`min-h-11 px-3 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    legalNoticeTab === 'unannounced'
                      ? 'bg-white text-[#9A5B13] shadow-sm'
                      : 'text-[#52605A]'
                  }`}
                >
                  Chưa công bố ({MY_LAM_UNANNOUNCED_ITEMS.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={legalNoticeTab === 'checklist'}
                  onClick={() => setLegalNoticeTab('checklist')}
                  className={`min-h-11 px-3 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    legalNoticeTab === 'checklist'
                      ? 'bg-white text-[#1B4332] shadow-sm'
                      : 'text-[#52605A]'
                  }`}
                >
                  Checklist trước ký ({MY_LAM_BUYER_CHECKLIST.length})
                </button>
              </div>

              {/* Two Transparency Boxes: Unannounced vs Pre-signing Checklist */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div
                  data-testid="unannounced-box"
                  className={`ml-card rounded-2xl border border-[#EADBC8] bg-[#FDF8F1] p-6 space-y-4 ${
                    legalNoticeTab === 'unannounced' ? 'block' : 'hidden lg:block'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <AlertCircle className="w-5 h-5 text-[#9A5B13] shrink-0" aria-hidden="true" />
                    <h3 className="text-base font-bold text-[#12201C]">Thông tin chưa công bố</h3>
                  </div>
                  <p className="text-xs text-[#52605A]">
                    Tính đến 23/12/2026, chủ đầu tư chưa ban hành văn bản mở bán chính thức cho các
                    mục sau.
                  </p>
                  <ul className="space-y-2.5 text-sm text-[#2B3A34]">
                    {MY_LAM_UNANNOUNCED_ITEMS.map((line) => (
                      <li key={line} className="flex items-start gap-2.5">
                        <Clock
                          className="w-4 h-4 text-[#9A5B13] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div
                  data-testid="buyer-checklist-box"
                  className={`ml-card rounded-2xl border border-[#C7D9CF] bg-[#F2F7F4] p-6 space-y-4 ${
                    legalNoticeTab === 'checklist' ? 'block' : 'hidden lg:block'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <ShieldCheck className="w-5 h-5 text-[#1B4332] shrink-0" aria-hidden="true" />
                    <h3 className="text-base font-bold text-[#12201C]">
                      Cần kiểm tra trước khi ký hoặc chuyển tiền
                    </h3>
                  </div>
                  <p className="text-xs text-[#52605A]">
                    Danh sách kiểm tra độc lập giúp khách hàng giảm rủi ro pháp lý khi dự án mở bán.
                  </p>
                  <ul className="space-y-2.5 text-sm text-[#2B3A34]">
                    {MY_LAM_BUYER_CHECKLIST.map((line) => (
                      <li key={line} className="flex items-start gap-2.5">
                        <CheckCircle2
                          className="w-4 h-4 text-[#1B4332] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <div className="flex items-center gap-2 text-xs text-[#5E6B64]">
                <FileCheck2 className="w-4 h-4 text-[#1B4332] shrink-0" aria-hidden="true" />
                <span>
                  Nguồn đối chiếu: Quyết định 820/QĐ-TTg, 268/QĐ-UBND và thông tin báo chí (cập nhật
                  23/12/2026).
                </span>
              </div>
              <a href="#hinh-anh" className="ml-bridge-link">
                Tiếp theo: Thư viện ảnh thực tế
                <ArrowDownRight className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </section>
      )}

      {/* 3. HỎI ĐÁP (#hoi-dap) */}
      {showFaq && (
        <section
          id="hoi-dap"
          data-testid="section-hoi-dap"
          className="max-w-7xl mx-auto px-6 lg:px-10 py-16 lg:py-24"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
            <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-28">
              <div className="space-y-3">
                <p className="ml-eyebrow !mb-0">
                  Giải đáp thắc mắc phổ biến
                </p>
                <h2 className="font-display text-3xl lg:text-4xl font-semibold text-[#12201C] text-balance leading-[1.12]">
                  Hỏi đáp về Vinhomes Mỹ Lâm
                </h2>
                <p className="text-sm text-[#45544E] leading-relaxed">
                  Tra cứu {MY_LAM_FAQS.length} câu hỏi về dự án, pháp lý, tiện ích và thời điểm mở bán.
                </p>
              </div>

              <div className="relative">
                <Search
                  className="w-4 h-4 text-[#53665D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={faqQuery}
                  onChange={(e) => setFaqQuery(e.target.value)}
                  aria-label="Tìm câu hỏi nhanh"
                  placeholder="Tìm sân golf, mở bán…"
                  className="w-full h-11 pl-10 pr-9 text-base sm:text-sm bg-white border border-[#DFD7CC] rounded-xl focus:outline-none focus:border-[#1B4332]"
                />
                {faqQuery && (
                  <button
                    type="button"
                    aria-label="Xóa từ khóa tìm kiếm"
                    onClick={() => setFaqQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#53665D] hover:text-[#12201C]"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div
                className="ml-faq-topics flex flex-wrap gap-1.5"
                role="group"
                aria-label="Lọc câu hỏi theo chủ đề"
              >
                {FAQ_TOPICS.map((topic) => {
                  const active = faqTopic === topic;
                  return (
                    <button
                      key={topic}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setFaqTopic(topic)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        active
                          ? 'bg-[#1B4332] text-white border-[#1B4332]'
                          : 'bg-white text-[#45544E] border-[#DFD7CC] hover:border-[#1B4332]'
                      }`}
                    >
                      {topic}
                    </button>
                  );
                })}
              </div>

              {showContact && (
                <a href="#tu-van" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#1B4332] hover:underline">
                  <HelpCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  Gửi câu hỏi cho tư vấn viên
                  <ArrowRight size={16} aria-hidden="true" />
                </a>
              )}
            </div>

            <div className="lg:col-span-8 space-y-3">
              <div className="flex items-center justify-between gap-3 text-xs text-[#52605A]">
                <span role="status" data-testid="faq-result-count">
                  Hiển thị <strong className="font-mono-tabular text-[#12201C]">{filteredFaqs.length}</strong> /{' '}
                  <span className="font-mono-tabular">{MY_LAM_FAQS.length}</span> câu hỏi
                </span>
                {filteredFaqs.length > 0 && (
                  <button
                    type="button"
                    onClick={toggleAllFilteredFaqs}
                    className="font-semibold text-[#1B4332] hover:underline underline-offset-4"
                  >
                    {allFilteredOpen ? 'Thu gọn tất cả' : 'Mở tất cả'}
                  </button>
                )}
              </div>

              {filteredFaqs.length === 0 ? (
                <div className="bg-white border border-[#DFD7CC] rounded-2xl p-8 text-center space-y-3">
                  <p className="text-sm font-semibold text-[#12201C]">
                    Không tìm thấy câu hỏi phù hợp với từ khóa hiện tại.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setFaqQuery('');
                      setFaqTopic('Tất cả');
                    }}
                    className="px-4 py-2 rounded-lg text-xs font-semibold text-white"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  >
                    Xóa bộ lọc
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-[#E4DFD6] bg-white border border-[#E4DFD6] rounded-2xl overflow-hidden shadow-[var(--shadow-card)]">
                  {filteredFaqs.map((faq) => {
                    const originalIndex = MY_LAM_FAQS.findIndex((item) => item.id === faq.id);
                    const isOpen = openFaqIds.includes(faq.id);
                    return (
                      <div key={faq.id} className={isOpen ? 'bg-[#FCFBF9]' : ''}>
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() => toggleFaq(faq.id)}
                          className={`w-full px-5 sm:px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-[#FAF7F3] transition-colors cursor-pointer ${
                            isOpen ? 'border-l-[3px] border-l-[#1B4332]' : 'border-l-[3px] border-l-transparent'
                          }`}
                        >
                          <span className="flex items-start gap-3 text-sm sm:text-[15px] font-semibold text-[#12201C]">
                            <span className="font-mono-tabular text-xs text-[#805C29] pt-0.5 shrink-0">
                              {String(originalIndex + 1).padStart(2, '0')}.
                            </span>
                            <span>{faq.question}</span>
                          </span>
                          <ChevronDown
                            className={`w-4 h-4 text-[#52605A] shrink-0 transition-transform duration-200 ${
                              isOpen ? 'rotate-180 text-[#1B4332]' : ''
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                        {isOpen && (
                          <div className="ml-fade-in px-5 sm:px-6 pb-5 pl-12 sm:pl-14 text-sm text-[#45544E] leading-relaxed">
                            {faq.answer}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>
      )}
    </>
  );
}

