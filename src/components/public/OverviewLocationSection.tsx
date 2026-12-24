import React, { useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarCheck2,
  Droplets,
  Footprints,
  Landmark,
  MapPin,
  Navigation,
  Route,
  Sparkles,
} from 'lucide-react';
import { MY_LAM_PHOTOS } from '../../data/myLamPhotos';
import {
  MY_LAM_DISTANCES,
  MY_LAM_INVESTMENT_FACTS,
  MY_LAM_ROUTE_DETAILS,
} from '../../data/myLamFacts';
import { cardSources, thumbnail } from './photoDelivery';
import { gate, mediaLinks } from './tour/itinerary';
import { SmoothImage } from '../shared/SmoothImage';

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

const OVERVIEW_PILLARS = [
  {
    icon: Droplets,
    label: 'Mạch khoáng tự nhiên',
    value: `${MY_LAM_INVESTMENT_FACTS.hotSpringDepth} — ${MY_LAM_INVESTMENT_FACTS.hotSpringHistory}`,
  },
  {
    icon: Landmark,
    label: 'Tổng vốn đầu tư (gồm GPMB)',
    value: MY_LAM_INVESTMENT_FACTS.totalCapitalWithCompensation,
  },
  {
    icon: Sparkles,
    label: 'Vốn xây dựng theo báo chí',
    value: MY_LAM_INVESTMENT_FACTS.totalCapitalExcludingCompensation,
  },
  {
    icon: CalendarCheck2,
    label: 'Trạng thái vận hành & mở bán',
    value:
      'Chưa mở bán chính thức; Vinpearl, Seiko Onsen, VinWonders, sân golf và phố J-Town đã khai trương ngày 19/12/2026',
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
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            <div className="lg:col-span-6 flex flex-col justify-between gap-8">
              <div className="space-y-4">
                <p className="ml-eyebrow !mb-0">
                  Tổng quan · Đô thị nghỉ dưỡng khoáng nóng
                </p>
                <h2 className="font-display text-3xl lg:text-5xl font-semibold text-[#12201C] leading-[1.1] text-balance">
                  Vùng suối khoáng nóng <span className="italic font-medium">Mỹ Lâm</span>
                </h2>
                <p className="text-[15px] sm:text-base leading-relaxed text-[#45544E] max-w-xl">
                  Nằm trong vùng quy hoạch Khu du lịch Suối khoáng Mỹ Lâm (540,25 ha), dự án do{' '}
                  <strong className="font-semibold text-[#12201C]">
                    {MY_LAM_INVESTMENT_FACTS.developer}
                  </strong>{' '}
                  làm chủ đầu tư, định hướng đô thị nghỉ dưỡng khoáng nóng gắn với rừng, hồ cảnh
                  quan và sân golf 18 hố (~109 ha).
                </p>
              </div>

              <div className="pt-6 border-t border-[#E4DFD6] space-y-6">
                <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                  <span className="font-display text-5xl lg:text-6xl font-semibold text-[#0F5143] tabular-nums leading-none">
                    {MY_LAM_INVESTMENT_FACTS.hotSpringTemp}
                  </span>
                  <span className="text-sm font-medium text-[#45544E]">
                    khoáng nóng tự nhiên · mạch sâu hơn 150 m · phát hiện từ 1923
                  </span>
                </div>

                {/* Scannable 2x2 Key-Fact Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {OVERVIEW_PILLARS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.label}
                        className="ml-card rounded-xl border border-[#E4DFD6] bg-white p-4 space-y-1.5"
                      >
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#805C29]">
                          <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>{item.label}</span>
                        </div>
                        <p className="text-[13px] leading-relaxed text-[#2B3A34]">{item.value}</p>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-1">
                  <a href="#vi-tri" className="ml-bridge-link">
                    Tiếp theo: Vị trí &amp; hạ tầng kết nối
                    <ArrowDownRight className="w-4 h-4" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col gap-3">
              <div className="relative rounded-2xl overflow-hidden bg-[#192823] aspect-[4/3] sm:aspect-[16/11] border border-[#DFD7CC] shadow-[var(--shadow-card)]">
                <SmoothImage
                  key={currentAngle.key}
                  src={currentPhoto.src}
                  srcSet={cardSources(currentPhoto.src)}
                  sizes="(max-width: 1023px) 100vw, 50vw"
                  alt={currentAngle.alt}
                  fallbackLabel={currentAngle.label}
                  width={currentPhoto.width}
                  height={currentPhoto.height}
                  referrerPolicy="no-referrer"
                  wrapperClassName="absolute inset-0 w-full h-full"
                  className="w-full h-full object-cover object-[65%_62%]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#071916]/88 via-[#071916]/25 to-transparent pointer-events-none" />
                <div
                  key={`caption-${currentAngle.key}`}
                  className="ml-fade-in absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-3 text-white"
                >
                  <div className="max-w-md">
                    <p className="text-[11px] font-medium tracking-wide text-[#F4D598]">
                      0{activeAngleIdx + 1} / 0{HOT_SPRING_ANGLES.length} · Ảnh: SSM Group
                    </p>
                    <p className="text-base font-semibold mt-0.5">{currentAngle.label}</p>
                    <p className="text-xs text-white/85 mt-0.5 leading-relaxed">
                      {currentAngle.caption}
                    </p>
                  </div>
                  {showTour && (
                    <a
                      href={currentAngle.tourHash}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#0C2925]/85 hover:bg-[#F4D598] text-white hover:text-[#0C2925] border border-white/25 text-xs font-semibold transition-all backdrop-blur-sm shrink-0"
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
                          ? 'border-[#1B4332] ring-2 ring-[#1B4332]/25 shadow-sm'
                          : 'border-[#DFD7CC] opacity-85 hover:opacity-100 hover:border-[#B6C5BC]'
                      }`}
                    >
                      <div className="aspect-[16/10] bg-[#192823] overflow-hidden">
                        <SmoothImage
                          src={thumbnail(thumb.src)}
                          alt=""
                          width={thumb.width}
                          height={thumb.height}
                          disableSkeleton
                          wrapperClassName="w-full h-full"
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                      <span
                        className={`block px-2.5 py-1.5 text-[11px] font-medium truncate transition-colors ${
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
          className="bg-white border-y border-[#E4DFD6] py-16 lg:py-24"
        >
          <div className="max-w-7xl mx-auto px-6 lg:px-10">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
              <div className="max-w-3xl space-y-3">
                <p className="ml-eyebrow !mb-0">
                  Vị trí &amp; hạ tầng kết nối
                </p>
                <h2 className="font-display text-3xl lg:text-5xl font-semibold text-[#12201C] leading-[1.1] text-balance">
                  Khu du lịch suối khoáng nóng Mỹ Lâm, Tuyên Quang
                </h2>
                <p className="text-[15px] sm:text-base text-[#45544E] inline-flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-[#805C29] shrink-0 mt-1" aria-hidden="true" />
                  <span>
                    Mặt tiền Quốc lộ 37, phường Mỹ Lâm, tỉnh Tuyên Quang · Phường Mỹ Lâm &amp; xã Nhữ Khê
                    – vùng du lịch suối khoáng Mỹ Lâm.
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {showTour && (
                  <a
                    href="#tham-quan/di-bo/approachRoad"
                    className="inline-flex items-center gap-2 px-4 py-2.5 min-h-11 rounded-full bg-[#1B4332] text-white text-xs font-semibold hover:bg-[#143326] shadow-sm transition-all hover:-translate-y-0.5"
                  >
                    <Footprints className="w-3.5 h-3.5 text-[#F4D598]" aria-hidden="true" />
                    Dạo bộ từ lối vào
                  </a>
                )}
                <a
                  href={gateLinks.directions}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-11 rounded-full border border-[#DFD7CC] bg-[#FAF8F4] text-[#12201C] text-xs font-semibold hover:border-[#1B4332] hover:bg-white transition-all"
                >
                  <Navigation className="w-3.5 h-3.5 text-[#1B4332]" aria-hidden="true" />
                  Chỉ đường Google Maps
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
              <div className="lg:col-span-5 relative rounded-2xl overflow-hidden bg-[#192823] aspect-[4/3] lg:aspect-auto lg:min-h-[320px] border border-[#E4DFD6] shadow-[var(--shadow-card)]">
                <SmoothImage
                  src={MY_LAM_PHOTOS.approachRoad.src}
                  srcSet={cardSources(MY_LAM_PHOTOS.approachRoad.src)}
                  sizes="(max-width: 1023px) 100vw, 40vw"
                  alt="Con đường qua cầu dẫn vào khu nghỉ dưỡng Vinpearl Mỹ Lâm"
                  fallbackLabel="Lối vào khu nghỉ dưỡng Vinpearl Mỹ Lâm"
                  width={MY_LAM_PHOTOS.approachRoad.width}
                  height={MY_LAM_PHOTOS.approachRoad.height}
                  referrerPolicy="no-referrer"
                  wrapperClassName="absolute inset-0 w-full h-full"
                  className="w-full h-full object-cover object-[64%_55%]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#071916]/85 via-[#071916]/15 to-transparent pointer-events-none" />
                <div className="absolute bottom-4 left-4 right-4 text-white">
                  <p className="text-[11px] text-[#F4D598] font-medium">
                    Lối vào khu nghỉ dưỡng · Ảnh: SSM Group
                  </p>
                  <p className="text-sm font-medium mt-0.5 leading-snug">
                    Kết nối trực tiếp tuyến đường nối Mỹ Lâm 8,9 km và Quốc lộ 37
                  </p>
                </div>
              </div>

              {/* Connectivity + Distances */}
              <div className="lg:col-span-7 space-y-6 flex flex-col justify-between">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-6 border-b border-[#E6EBE8]">
                  {MY_LAM_DISTANCES.map((dist) => (
                    <div
                      key={dist.label}
                      className="rounded-xl bg-[#FAF8F4] border border-[#EAE4DB] p-4"
                    >
                      <p className="font-display text-3xl lg:text-4xl font-semibold text-[#0C2925] tabular-nums leading-none">
                        {dist.value}
                      </p>
                      <p className="text-sm font-semibold text-[#17221E] mt-2">{dist.label}</p>
                      <p className="text-xs text-[#52605A] mt-1 leading-relaxed">{dist.note}</p>
                    </div>
                  ))}
                </div>

                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm text-[#2B3A34] leading-relaxed">
                  {MY_LAM_ROUTE_DETAILS.map((route) => (
                    <li
                      key={route.title}
                      className="ml-card rounded-xl border border-[#E4DFD6] bg-[#FAFBF9] p-4 space-y-1.5"
                    >
                      <strong className="flex items-start gap-2 font-semibold text-[#12201C] text-[13px] leading-snug">
                        <Route className="w-3.5 h-3.5 text-[#1B4332] shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{route.title}</span>
                      </strong>
                      <span className="block text-xs text-[#45544E] leading-relaxed pl-5">
                        {route.detail}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="pt-1">
                  <a href="#phan-khu" className="ml-bridge-link">
                    Tiếp theo: Quy hoạch 4 phân khu (540,25 ha)
                    <ArrowDownRight className="w-4 h-4" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}
    </>
  );
}


