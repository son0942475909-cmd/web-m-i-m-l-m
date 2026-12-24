import React, { useMemo, useState } from 'react';
import { photoSrcSet } from '../../data/myLamPhotos';
import { stops, stopLink, viewsAt } from './tour/itinerary';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Clock,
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
  type AmenityStatus,
} from '../../data/myLamFacts';
import { FAQ_TOPICS, filterMyLamFaqs, type FaqTopic } from '../../utils/realEstateLogic';

const AMENITY_STATUS_STYLES: Record<AmenityStatus, string> = {
  'Đã hoạt động': 'bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]',
  'Chờ xác nhận': 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
  'Sắp mở': 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
  'Đang xây': 'bg-[#E0F2FE] text-[#075985] border-[#BAE6FD]',
  'Theo quy hoạch': 'bg-[#F4EFEA] text-[#52605A] border-[#DFD7CC]',
};

interface MyLamInfoSectionsProps {
  showTour?: boolean;
  showAmenities?: boolean;
  showLegal?: boolean;
  showFaq?: boolean;
}

export function MyLamInfoSections({
  showTour = false,
  showAmenities = true,
  showLegal = true,
  showFaq = true,
}: MyLamInfoSectionsProps) {
  const [openFaqIds, setOpenFaqIds] = useState<string[]>(
    MY_LAM_FAQS[0] ? [MY_LAM_FAQS[0].id] : [],
  );
  const [faqQuery, setFaqQuery] = useState('');
  const [faqTopic, setFaqTopic] = useState<FaqTopic>('Tất cả');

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
      {showAmenities && (
        <section
          id="tien-ich"
          data-testid="section-tien-ich"
          className="max-w-7xl mx-auto px-6 lg:px-10 py-16 lg:py-24"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div className="space-y-2.5">
              <p className="text-xs font-semibold tracking-[0.14em] text-[#8B6234]">
                HỆ TIỆN ÍCH QUẦN THỂ SUỐI KHOÁNG MỸ LÂM
              </p>
              <h2 className="font-display text-3xl lg:text-5xl font-semibold text-[#12201C] leading-[1.1]">
                {MY_LAM_AMENITIES.length} tiện ích và tiến độ
              </h2>
            </div>
            <p className="text-sm text-[#52605A] max-w-md">
              Theo thông tin đối chiếu ngày 23/12/2026. Lịch mở cửa có thể thay đổi.
              {showTour && ' Chọn “Tham quan” để xem ảnh từng nơi.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {MY_LAM_AMENITIES.map((item, idx) => {
              const matchedStop = stops.find((stop) => stop.amenity?.id === item.id);
              const scene = showTour ? matchedStop : undefined;
              const angleCount = matchedStop ? viewsAt(matchedStop).length : 0;
              const isWideLast = idx === MY_LAM_AMENITIES.length - 1;
              const focusPos = matchedStop
                ? `${matchedStop.focus}% ${matchedStop.focusY ?? 50}%`
                : '50% 50%';
              const jumpToTour = (event: React.MouseEvent<HTMLAnchorElement>) => {
                if (
                  event.currentTarget.hash === window.location.hash &&
                  !event.ctrlKey &&
                  !event.metaKey &&
                  !event.shiftKey
                ) {
                  const stage = document.getElementById('tham-quan');
                  stage?.focus({ preventScroll: true });
                  stage?.scrollIntoView({ behavior: 'instant' });
                }
              };

              return (
                <article
                  key={item.id}
                  className={`group bg-white border border-[#DFD7CC] rounded-2xl overflow-hidden flex flex-col justify-between transition-colors hover:border-[#1B4332]/45 ${
                    isWideLast ? 'lg:col-span-2' : ''
                  }`}
                >
                  <div>
                    {matchedStop && (
                      <div
                        className={`relative overflow-hidden bg-[#192823] ${
                          isWideLast ? 'aspect-[16/10] lg:aspect-[21/9]' : 'aspect-[16/10]'
                        }`}
                      >
                        {scene ? (
                          <a
                            href={stopLink(scene)}
                            aria-label={`Xem ${scene.title} trong tour tương tác`}
                            onClick={jumpToTour}
                            className="block w-full h-full"
                          >
                            <img
                              src={matchedStop.image}
                              srcSet={photoSrcSet(matchedStop.image)}
                              sizes={
                                isWideLast
                                  ? '(max-width: 1023px) 100vw, 66vw'
                                  : '(max-width: 767px) 100vw, (max-width: 1023px) 50vw, 33vw'
                              }
                              alt={matchedStop.alt}
                              loading="lazy"
                              decoding="async"
                              style={{ objectPosition: focusPos }}
                              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                            />
                          </a>
                        ) : (
                          <img
                            src={matchedStop.image}
                            srcSet={photoSrcSet(matchedStop.image)}
                            sizes={
                              isWideLast
                                ? '(max-width: 1023px) 100vw, 66vw'
                                : '(max-width: 767px) 100vw, (max-width: 1023px) 50vw, 33vw'
                            }
                            alt={matchedStop.alt}
                            loading="lazy"
                            decoding="async"
                            style={{ objectPosition: focusPos }}
                            className="w-full h-full object-cover"
                          />
                        )}
                        <div
                          className="absolute inset-0 bg-gradient-to-t from-[#091C18]/55 via-transparent to-transparent pointer-events-none"
                          aria-hidden="true"
                        />
                        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
                          <span className="font-mono-tabular text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#0C2925]/80 text-[#F4D598] backdrop-blur-sm">
                            0{idx + 1}
                          </span>
                          <span
                            className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-md border whitespace-nowrap ${AMENITY_STATUS_STYLES[item.status]}`}
                          >
                            {item.status}
                          </span>
                        </div>
                        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2 text-[11px] text-white/90 pointer-events-none">
                          <span className="bg-black/35 backdrop-blur-sm px-2 py-0.5 rounded">
                            {matchedStop.visual === 'anh-chup' ? 'Ảnh thực tế' : 'Phối cảnh minh họa'}
                          </span>
                          {angleCount > 1 && (
                            <span className="font-mono-tabular bg-[#0C2925]/80 text-[#F4D598] px-2 py-0.5 rounded backdrop-blur-sm">
                              {angleCount} góc ảnh
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="p-5 sm:p-6 space-y-2.5">
                      <h3 className="text-base font-bold text-[#12201C] leading-snug">{item.name}</h3>
                      <p className="text-sm text-[#45544E] leading-relaxed">{item.summary}</p>
                    </div>
                  </div>

                  <div className="px-5 sm:px-6 pb-5 sm:pb-6 space-y-3">
                    {scene && (
                      <a
                        className="ml-tour-link"
                        href={stopLink(scene)}
                        aria-label={`Tham quan ${scene.title}`}
                        onClick={jumpToTour}
                      >
                        Tham quan{angleCount > 1 ? ` (${angleCount} góc ảnh)` : ''}{' '}
                        <span aria-hidden="true">↗</span>
                      </a>
                    )}
                    <p className="text-[11px] text-[#687871] pt-3 border-t border-[#EFE9E1] leading-relaxed">
                      <span className="font-semibold text-[#8B6234]">Nguồn:</span> {item.sourceNote}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* 2. PHÁP LÝ & TIẾN ĐỘ (#phap-ly) */}
      {showLegal && (
        <section
          id="phap-ly"
          data-testid="section-phap-ly"
          className="bg-white border-y border-[#DFD7CC] py-16 lg:py-24"
        >
          <div className="max-w-7xl mx-auto px-6 lg:px-10 space-y-12">
            <div className="max-w-3xl space-y-2.5">
              <p className="text-xs font-semibold tracking-[0.14em] text-[#8B6234]">
                PHÁP LÝ · TIẾN ĐỘ · MINH BẠCH THÔNG TIN
              </p>
              <h2 className="font-display text-3xl lg:text-5xl font-semibold text-[#12201C] leading-[1.1]">
                Pháp lý & 10 mốc tiến độ dự án
              </h2>
              <p className="text-sm text-[#45544E] leading-relaxed">{MY_LAM_SOURCE_SUMMARY}</p>
            </div>

            {/* 10 Chronological Milestones */}
            <div
              className="grid grid-cols-1 md:grid-cols-2 gap-4"
              data-testid="legal-milestones-list"
            >
              {MY_LAM_LEGAL_MILESTONES.map((ms, idx) => (
                <div
                  key={ms.id}
                  className="rounded-xl border border-[#E5DDD2] bg-[#FAF7F3] p-5 flex items-start gap-4"
                >
                  <div className="w-9 h-9 rounded-lg bg-[#1B4332] text-[#F4EFEA] font-mono-tabular text-xs font-bold flex items-center justify-center shrink-0">
                    {String(idx + 1).padStart(2, '0')}
                  </div>
                  <div className="min-w-0 space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono-tabular text-xs font-bold text-[#8B6234]">
                        {ms.date}
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded ${
                          ms.status === 'Đã thực hiện'
                            ? 'bg-[#DCFCE7] text-[#166534]'
                            : ms.status === 'Sắp diễn ra'
                              ? 'bg-[#FEF3C7] text-[#92400E]'
                              : ms.status === 'Chưa công bố'
                                ? 'bg-[#FEE2E2] text-[#991B1B]'
                                : 'bg-[#EFE9E1] text-[#45544E]'
                        }`}
                      >
                        {ms.status}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-[#12201C] leading-snug">{ms.title}</h3>
                    <p className="text-xs text-[#45544E] leading-relaxed">{ms.detail}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Two Transparency Boxes: Unannounced vs Pre-signing Checklist */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div
                data-testid="unannounced-box"
                className="rounded-2xl border border-[#EADBC8] bg-[#FDF8F1] p-6 space-y-4"
              >
                <div className="flex items-center gap-2.5">
                  <AlertCircle className="w-5 h-5 text-[#9A5B13] shrink-0" aria-hidden="true" />
                  <h3 className="text-base font-bold text-[#12201C]">Thông tin chưa công bố</h3>
                </div>
                <p className="text-xs text-[#52605A]">
                  Tính đến 23/12/2026, chủ đầu tư chưa ban hành văn bản mở bán chính thức cho các
                  mục sau:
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
                className="rounded-2xl border border-[#C7D9CF] bg-[#F2F7F4] p-6 space-y-4"
              >
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="w-5 h-5 text-[#1B4332] shrink-0" aria-hidden="true" />
                  <h3 className="text-base font-bold text-[#12201C]">
                    Cần kiểm tra trước khi ký hoặc chuyển tiền
                  </h3>
                </div>
                <p className="text-xs text-[#52605A]">
                  Danh sách kiểm tra độc lập giúp khách hàng giảm rủi ro pháp lý khi dự án mở bán:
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

            <div className="flex items-center gap-2 text-xs text-[#5E6B64]">
              <FileCheck2 className="w-4 h-4 text-[#1B4332] shrink-0" aria-hidden="true" />
              <span>
                Nguồn đối chiếu: Quyết định 820/QĐ-TTg, 268/QĐ-UBND và thông tin báo chí (cập nhật
                23/12/2026).
              </span>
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
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-28">
              <div className="space-y-3">
                <p className="text-xs font-semibold tracking-[0.14em] text-[#8B6234]">
                  GIẢI ĐÁP THẮC MẮC PHỔ BIẾN
                </p>
                <h2 className="font-display text-3xl lg:text-4xl font-semibold text-[#12201C] leading-[1.12]">
                  Hỏi đáp về Vinhomes Mỹ Lâm
                </h2>
                <p className="text-sm text-[#45544E] leading-relaxed">
                  {MY_LAM_FAQS.length} câu hỏi trọng tâm về quy mô, chủ đầu tư, nguồn khoáng nóng,
                  pháp lý, hạ tầng kết nối và tình trạng mở bán hiện tại.
                </p>
              </div>

              <div className="relative">
                <Search
                  className="w-4 h-4 text-[#687871] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={faqQuery}
                  onChange={(e) => setFaqQuery(e.target.value)}
                  aria-label="Tìm câu hỏi nhanh"
                  placeholder="Tìm nhanh (vd: sân golf, mở bán, 63°C...)"
                  className="w-full h-10 pl-10 pr-9 text-sm bg-white border border-[#DFD7CC] rounded-xl focus:outline-none focus:border-[#1B4332]"
                />
                {faqQuery && (
                  <button
                    type="button"
                    aria-label="Xóa từ khóa tìm kiếm"
                    onClick={() => setFaqQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#687871] hover:text-[#12201C]"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div
                className="flex flex-wrap gap-1.5"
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

              <div className="pt-1 flex items-center gap-2 text-xs font-semibold text-[#1B4332]">
                <HelpCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Chưa thấy câu hỏi của bạn? Để lại yêu cầu ở form bên dưới.</span>
              </div>
            </div>

            <div className="lg:col-span-8 space-y-3">
              <div className="flex items-center justify-between gap-3 text-xs text-[#52605A]">
                <span data-testid="faq-result-count">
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
                <div className="divide-y divide-[#DFD7CC] bg-white border border-[#DFD7CC] rounded-2xl overflow-hidden">
                  {filteredFaqs.map((faq) => {
                    const originalIndex = MY_LAM_FAQS.findIndex((item) => item.id === faq.id);
                    const isOpen = openFaqIds.includes(faq.id);
                    return (
                      <div key={faq.id}>
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() => toggleFaq(faq.id)}
                          className="w-full px-5 sm:px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-[#FAF7F3] transition-colors cursor-pointer"
                        >
                          <span className="flex items-start gap-3 text-sm sm:text-[15px] font-semibold text-[#12201C]">
                            <span className="font-mono-tabular text-xs text-[#8B6234] pt-0.5 shrink-0">
                              {String(originalIndex + 1).padStart(2, '0')}.
                            </span>
                            <span>{faq.question}</span>
                          </span>
                          <ChevronDown
                            className={`w-4 h-4 text-[#52605A] shrink-0 transition-transform ${
                              isOpen ? 'rotate-180 text-[#1B4332]' : ''
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                        {isOpen && (
                          <div className="px-5 sm:px-6 pb-5 pl-12 sm:pl-14 text-sm text-[#45544E] leading-relaxed bg-[#FCFBF9]">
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

