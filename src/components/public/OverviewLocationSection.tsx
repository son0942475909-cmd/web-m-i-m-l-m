import React from 'react';
import { MY_LAM_PHOTOS } from '../../data/myLamPhotos';
import {
  MY_LAM_DISTANCES,
  MY_LAM_INVESTMENT_FACTS,
  MY_LAM_ROUTE_DETAILS,
} from '../../data/myLamFacts';

interface OverviewLocationSectionProps {
  showOverview: boolean;
  showLocation: boolean;
}

export function OverviewLocationSection({
  showOverview,
  showLocation,
}: OverviewLocationSectionProps) {
  return (
    <>
      {showOverview && (
        <section id="tong-quan" className="max-w-7xl mx-auto px-6 lg:px-10 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between">
              <div className="space-y-5">
                <p className="text-xs font-semibold tracking-[0.14em] text-[#9C7840]">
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
                    <span className="font-mono-tabular text-xs text-[#9C7840] pt-1">01.</span>
                    <span>
                      {MY_LAM_INVESTMENT_FACTS.hotSpringDepth} —{' '}
                      {MY_LAM_INVESTMENT_FACTS.hotSpringHistory}
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="font-mono-tabular text-xs text-[#9C7840] pt-1">02.</span>
                    <span>
                      Tổng vốn đầu tư: {MY_LAM_INVESTMENT_FACTS.totalCapitalWithCompensation}
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="font-mono-tabular text-xs text-[#9C7840] pt-1">03.</span>
                    <span>{MY_LAM_INVESTMENT_FACTS.totalCapitalExcludingCompensation}</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="font-mono-tabular text-xs text-[#9C7840] pt-1">04.</span>
                    <span>
                      Hiện chưa mở bán chính thức; Vinpearl, Seiko Onsen, VinWonders, sân golf và
                      phố J-Town đã khai trương ngày 19/12/2026
                    </span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="lg:col-span-6 relative rounded-2xl overflow-hidden bg-[#192823] min-h-[340px]">
              <img
                src={MY_LAM_PHOTOS.stonePool.src}
                srcSet={MY_LAM_PHOTOS.stonePool.srcSet}
                sizes="(max-width: 1023px) 100vw, 50vw"
                alt="Bể ngâm khoáng ngoài trời viền đá tự nhiên, phía sau là nhà nghỉ chân mái ngói"
                width={MY_LAM_PHOTOS.stonePool.width}
                height={MY_LAM_PHOTOS.stonePool.height}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0D1915]/70 via-transparent to-transparent pointer-events-none" />
              <div className="absolute bottom-5 left-5 right-5 text-white">
                <p className="text-xs text-white/75">Bể khoáng ngoài trời · Ảnh: SSM Group</p>
                <p className="text-sm font-medium mt-0.5">
                  Vùng suối khoáng nóng tự nhiên 63–65°C tại phường Mỹ Lâm, Tuyên Quang
                </p>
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
            <div className="max-w-3xl space-y-3 mb-12">
              <p className="text-xs font-semibold tracking-[0.14em] text-[#9C7840]">
                Vị trí & hạ tầng kết nối
              </p>
              <h2 className="font-display text-3xl lg:text-5xl font-semibold text-[#12201C] leading-[1.1] text-balance">
                Khu du lịch suối khoáng nóng Mỹ Lâm, Tuyên Quang
              </h2>
              <p className="text-base text-[#45544E]">
                Mặt tiền Quốc lộ 37, phường Mỹ Lâm, tỉnh Tuyên Quang · Phường Mỹ Lâm & xã Nhữ Khê –
                vùng du lịch suối khoáng Mỹ Lâm.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              {/* Connectivity + Distances */}
              <div className="lg:col-span-12 space-y-8">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pb-8 border-b border-[#E6EBE8]">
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

                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-[#2B3A34] leading-relaxed">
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
