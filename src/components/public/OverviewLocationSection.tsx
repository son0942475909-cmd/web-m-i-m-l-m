import React, { useState } from 'react';
import { ArrowUpRight, Footprints, Navigation } from 'lucide-react';
import { MY_LAM_PHOTOS } from '../../data/myLamPhotos';
import {
  MY_LAM_DISTANCES,
  MY_LAM_INVESTMENT_FACTS,
  MY_LAM_ROUTE_DETAILS,
} from '../../data/myLamFacts';
import { cardSources, thumbnail } from './photoDelivery';
import { gate, mediaLinks } from './tour/itinerary';

const HOT_SPRING_ANGLES = [
  {
    key: 'stonePool' as const,
    label: 'Bể đá ngoài trời',
    caption: 'Bể ngâm viền đá tự nhiên giữa vườn cây · 63–65°C',
    alt: 'Bể ngâm khoáng ngoài trời viền đá tự nhiên, phía sau là nhà nghỉ chân mái ngói',
    tourHash: '#tham-quan/seiko-onsen/stonePool',
  },
  {
    key: 'wavePool' as const,
    label: 'Hồ mái gỗ sóng',
    caption: 'Hồ ngâm khoáng ngoài trời có mái gỗ hình sóng tại Seiko Onsen',
    alt: 'Hồ nước có mái gỗ hình sóng ngoài trời trong khu tắm khoáng Seiko Onsen',
    tourHash: '#tham-quan/seiko-onsen/wavePool',
  },
  {
    key: 'bambooPool' as const,
    label: 'Bể xối ống tre',
    caption: 'Trải nghiệm tắm khoáng kiểu Nhật với nguồn khoáng nóng tự nhiên',
    alt: 'Bể tắm khoáng xối ống tre phong cách Nhật Bản tại Mỹ Lâm',
    tourHash: '#tham-quan/seiko-onsen/bambooPool',
  },
  {
    key: 'sauna' as const,
    label: 'Phòng xông hơi',
    caption: 'Không gian xông hơi gỗ tự nhiên trong tổ hợp Vinpearl Seiko Onsen',
    alt: 'Phòng xông hơi ốp gỗ sáng màu trong khu tắm khoáng Seiko Onsen',
    tourHash: '#tham-quan/seiko-onsen/sauna',
  },
] as const;

interface OverviewLocationSectionProps {
  showOverview: boolean;
  showLocation: boolean;
  showTour: boolean;
}

export function OverviewLocationSection({
  showOverview,
  showLocation,
  showTour,
}: OverviewLocationSectionProps) {
  const [activeAngleIdx, setActiveAngleIdx] = useState(0);
  const currentAngle = HOT_SPRING_ANGLES[activeAngleIdx];
  const currentPhoto = MY_LAM_PHOTOS[currentAngle.key];
  const gateLinks = mediaLinks(gate);

  return (
    <>
      {showOverview && (
        <section id="tong-quan" className="max-w-7xl mx-auto px-6 lg:px-10 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between">
              <div className="space-y-5">
                <p className="text-xs font-semibold tracking-[0.14em] text-[#805C29]">
                  Tổng quan · Đô thị nghỉ dưỡng khoáng nóng
                </p>
                <h2 className="font-display text-3xl lg:text-5xl font-semibold text-[#12201C] leading-[1.1] text-balance">
                  Vùng suối khoáng nóng <span className="italic font-medium">Mỹ Lâm</span>
                </h2>
                <p className="text-base leading-relaxed text-[#45544E] max-w-xl">
                  Nằm trong vùng quy hoạch Khu du lịch Suối khoáng Mỹ Lâm (540,25 ha), dự án do{' '}
                  <strong className="font-semibold text-[#12201C]">
                    {MY_LAM_INVESTMENT_FACTS.developer}
                  </strong>{' '}
                  làm chủ đầu tư, định hướng đô thị nghỉ dưỡng khoáng nóng gắn với rừng, hồ cảnh
                  quan và sân golf 18 hố (~109 ha).
                </p>
              </div>

              <div className="mt-8 pt-8 border-t border-[#E2E7E4]">
                <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 mb-6">
                  <span className="font-display text-5xl lg:text-6xl font-semibold text-[#0F5143] tabular-nums">
                    {MY_LAM_INVESTMENT_FACTS.hotSpringTemp}
                  </span>
                  <span className="text-sm font-medium text-[#45544E]">
                    khoáng nóng tự nhiên · mạch sâu hơn 150 m · phát hiện từ 1923
                  </span>
                </div>

                <ul className="space-y-3.5 text-[15px] text-[#2B3A34]">
                  <li className="flex items-start gap-3">
                    <span className="font-mono-tabular text-xs text-[#805C29] pt-1">01.</span>
                    <span>
                      {MY_LAM_INVESTMENT_FACTS.hotSpringDepth} —{' '}
                      {MY_LAM_INVESTMENT_FACTS.hotSpringHistory}
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="font-mono-tabular text-xs text-[#805C29] pt-1">02.</span>
                    <span>
                      Tổng vốn đầu tư: {MY_LAM_INVESTMENT_FACTS.totalCapitalWithCompensation}
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="font-mono-tabular text-xs text-[#805C29] pt-1">03.</span>
                    <span>{MY_LAM_INVESTMENT_FACTS.totalCapitalExcludingCompensation}</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="font-mono-tabular text-xs text-[#805C29] pt-1">04.</span>
                    <span>
                      Hiện chưa mở bán chính thức; Vinpearl, Seiko Onsen, VinWonders, sân golf và
                      phố J-Town đã khai trương ngày 19/12/2026
                    </span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col gap-3">
              <div className="relative flex-1 rounded-2xl overflow-hidden bg-[#192823] min-h-[340px] lg:min-h-[430px] border border-[#DFD7CC]">
                <img
                  key={currentAngle.key}
                  src={currentPhoto.src}
                  srcSet={cardSources(currentPhoto.src)}
                  sizes="(max-width: 1023px) 100vw, 50vw"
                  alt={currentAngle.alt}
                  width={currentPhoto.width}
                  height={currentPhoto.height}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover object-[65%_62%]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#071916]/85 via-[#071916]/20 to-transparent pointer-events-none" />
                <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-3 text-white">
                  <div className="max-w-md">
                    <p className="text-[11px] font-medium tracking-wide text-[#F4D598]">
                      0{activeAngleIdx + 1} / 0{HOT_SPRING_ANGLES.length} · Ảnh: SSM Group
                    </p>
                    <p className="text-base font-semibold mt-0.5">{currentAngle.label}</p>
                    <p className="text-xs text-white/80 mt-0.5 leading-relaxed">
                      {currentAngle.caption}
                    </p>
                  </div>
                  {showTour && (
                  <a
                      href={currentAngle.tourHash}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#0C2925]/85 hover:bg-[#F4D598] text-white hover:text-[#0C2925] border border-white/25 text-xs font-semibold transition-colors backdrop-blur-sm shrink-0"
                    >
                      Mở trong tour
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                )}
                </div>
              </div>

              <div
                className="grid grid-cols-2 sm:grid-cols-4 gap-2.5"
                role="group"
                aria-label="Chọn góc ảnh khu khoáng nóng Seiko Onsen"
              >
                {HOT_SPRING_ANGLES.map((angle, idx) => {
                  const thumb = MY_LAM_PHOTOS[angle.key];
                  const active = idx === activeAngleIdx;
                  return (
                    <button
                      key={angle.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setActiveAngleIdx(idx)}
                      className={`group relative rounded-xl overflow-hidden border text-left transition-all cursor-pointer ${
                        active
                          ? 'border-[#1B4332] ring-2 ring-[#1B4332]/25'
                          : 'border-[#DFD7CC] opacity-80 hover:opacity-100'
                      }`}
                    >
                      <div className="aspect-[16/10] bg-[#192823] overflow-hidden">
                        <img
                          src={thumbnail(thumb.src)}
                          alt=""
                          width={thumb.width}
                          height={thumb.height}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                      <span
                        className={`block px-2 py-1.5 text-[11px] font-medium truncate ${
                          active ? 'bg-[#1B4332] text-white' : 'bg-white text-[#33413B]'
                        }`}
                      >
                        {angle.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {showLocation && (
        <section
          id="vi-tri"
          className="bg-white border-y border-[#E2E7E4] py-16 lg:py-24"
        >
          <div className="max-w-7xl mx-auto px-6 lg:px-10">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
              <div className="max-w-3xl space-y-3">
                <p className="text-xs font-semibold tracking-[0.14em] text-[#805C29]">
                  Vị trí & hạ tầng kết nối
                </p>
                <h2 className="font-display text-3xl lg:text-5xl font-semibold text-[#12201C] leading-[1.1] text-balance">
                  Khu du lịch suối khoáng nóng Mỹ Lâm, Tuyên Quang
                </h2>
                <p className="text-base text-[#45544E]">
                  Mặt tiền Quốc lộ 37, phường Mỹ Lâm, tỉnh Tuyên Quang · Phường Mỹ Lâm & xã Nhữ Khê
                  – vùng du lịch suối khoáng Mỹ Lâm.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {showTour && (
                  <a
                    href="#tham-quan/di-bo/approachRoad"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#1B4332] text-white text-xs font-semibold hover:bg-[#143326] transition-colors"
                  >
                    <Footprints className="w-3.5 h-3.5 text-[#F4D598]" aria-hidden="true" />
                    Dạo bộ từ lối vào
                  </a>
                )}
                <a
                  href={gateLinks.directions}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-[#DFD7CC] bg-[#FAF7F3] text-[#12201C] text-xs font-semibold hover:border-[#1B4332] transition-colors"
                >
                  <Navigation className="w-3.5 h-3.5 text-[#1B4332]" aria-hidden="true" />
                  Chỉ đường Google Maps
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
              <div className="lg:col-span-5 relative rounded-2xl overflow-hidden bg-[#192823] min-h-[260px] border border-[#E6EBE8]">
                <img
                  src={MY_LAM_PHOTOS.approachRoad.src}
                  srcSet={cardSources(MY_LAM_PHOTOS.approachRoad.src)}
                  sizes="(max-width: 1023px) 100vw, 40vw"
                  alt="Con đường qua cầu dẫn vào khu nghỉ dưỡng Vinpearl Mỹ Lâm"
                  width={MY_LAM_PHOTOS.approachRoad.width}
                  height={MY_LAM_PHOTOS.approachRoad.height}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover object-[64%_55%]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#071916]/80 via-transparent to-transparent pointer-events-none" />
                <div className="absolute bottom-4 left-4 right-4 text-white">
                  <p className="text-[11px] text-[#F4D598] font-medium">
                    Lối vào khu nghỉ dưỡng · Ảnh: SSM Group
                  </p>
                  <p className="text-sm font-medium mt-0.5">
                    Kết nối trực tiếp tuyến đường nối Mỹ Lâm 8,9 km và Quốc lộ 37
                  </p>
                </div>
              </div>

              {/* Connectivity + Distances */}
              <div className="lg:col-span-7 space-y-6 flex flex-col justify-between">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pb-6 border-b border-[#E6EBE8]">
                  {MY_LAM_DISTANCES.map((dist) => (
                    <div key={dist.label}>
                      <p className="font-display text-3xl lg:text-4xl font-semibold text-[#12201C] tabular-nums">
                        {dist.value}
                      </p>
                      <p className="text-sm font-semibold text-[#17221E] mt-1">{dist.label}</p>
                      <p className="text-xs text-[#52605A] mt-0.5 leading-relaxed">{dist.note}</p>
                    </div>
                  ))}
                </div>

                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm text-[#2B3A34] leading-relaxed">
                  {MY_LAM_ROUTE_DETAILS.map((route) => (
                    <li
                      key={route.title}
                      className="rounded-xl border border-[#E6EBE8] bg-[#FAFBF9] p-4"
                    >
                      <strong className="block font-semibold text-[#12201C] mb-1">
                        {route.title}
                      </strong>
                      <span className="text-xs text-[#45544E] leading-relaxed">{route.detail}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>
      )}
    </>
  );
}

