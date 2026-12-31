import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { HEADLINE_METRICS } from '../../data/projectData';
import type { SubdivisionId, UnitStatus, UnitType } from '../../types/realEstate';
import { filterUnits } from '../../utils/realEstateLogic';
import { ProjectTour } from './tour/ProjectTour';
import { usePublicSite } from '../../services/store';

interface HeroSectionProps {
  showZones: boolean;
  showAmenities: boolean;
  /** Ô tìm căn dùng bảng hàng mẫu: ẩn khi quản trị tắt mục "Bảng hàng mẫu tham khảo". */
  showUnitSearch: boolean;
  showVideos: boolean;
  onSelectUnitForInquiry?: (label: string) => void;
  isNight?: boolean;
  onSelectThemeMode?: (mode: 'light' | 'dark') => void;
}

export const HeroSection = React.memo(function HeroSection({
  showZones,
  showAmenities,
  showUnitSearch,
  showVideos,
  onSelectUnitForInquiry,
  isNight = false,
  onSelectThemeMode,
}: HeroSectionProps) {
  const { units } = usePublicSite();
  const [subdivision, setSubdivision] = useState<SubdivisionId | 'ALL'>('ALL');
  const [unitType, setUnitType] = useState<UnitType | 'ALL'>('ALL');
  const [status, setStatus] = useState<UnitStatus | 'ALL'>('Còn hàng');
  const [hasSearched, setHasSearched] = useState(false);

  const matchingUnits = useMemo(
    () => filterUnits(units, { subdivision, type: unitType, status }),
    [units, subdivision, unitType, status],
  );

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setHasSearched(true);
  };

  return (
    <>
      <ProjectTour
        showAmenities={showAmenities}
        showZones={showZones}
        showVideos={showVideos}
        showUnitSearch={showUnitSearch}
        onInquiry={onSelectUnitForInquiry}
        isNight={isNight}
        onSelectThemeMode={onSelectThemeMode}
      />
      {showUnitSearch && (
      <section id="tim-can" tabIndex={-1} className="ml-search">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 py-8">
          <form
            onSubmit={handleSearchSubmit}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end"
            aria-label="Tìm kiếm quỹ căn Vinhomes Mỹ Lâm"
          >
            <div className="lg:col-span-3">
              <label
                htmlFor="hero-filter-subdivision"
                className="block text-xs font-medium text-[#52605A] mb-1.5"
              >
                Phân khu
              </label>
              <select
                id="hero-filter-subdivision"
                value={subdivision}
                onChange={(e) => {
                  setSubdivision(e.target.value as SubdivisionId | 'ALL');
                  setHasSearched(true);
                }}
                className="w-full h-11 px-3 text-base sm:text-sm bg-[#FAFBF9] border border-[#D8DFDB] rounded-lg text-[#17221E] focus:outline-none focus:border-[#0F5143]"
              >
                <option value="ALL">Tất cả 4 phân khu</option>
                <option value="A">Phân khu A · Biệt thự ven hồ</option>
                <option value="B">Phân khu B · Biệt thự trong rừng</option>
                <option value="C">Phân khu C · Biệt thự đồi & golf</option>
                <option value="D">Phân khu D · Khu mở rộng</option>
              </select>
            </div>

            <div className="lg:col-span-4">
              <label
                htmlFor="hero-filter-type"
                className="block text-xs font-medium text-[#52605A] mb-1.5"
              >
                Dòng sản phẩm
              </label>
              <select
                id="hero-filter-type"
                value={unitType}
                onChange={(e) => {
                  setUnitType(e.target.value as UnitType | 'ALL');
                  setHasSearched(true);
                }}
                className="w-full h-11 px-3 text-base sm:text-sm bg-[#FAFBF9] border border-[#D8DFDB] rounded-lg text-[#17221E] focus:outline-none focus:border-[#0F5143]"
              >
                <option value="ALL">Tất cả loại hình (bảng hàng mẫu)</option>
                <option value="Biệt thự song lập">Biệt thự song lập</option>
                <option value="Biệt thự đơn lập">Biệt thự đơn lập</option>
                <option value="Dinh thự VIP">Dinh thự VIP</option>
                <option value="Liền kề">Liền kề</option>
              </select>
            </div>

            <div className="lg:col-span-3">
              <label
                htmlFor="hero-filter-status"
                className="block text-xs font-medium text-[#52605A] mb-1.5"
              >
                Trạng thái quỹ căn
              </label>
              <select
                id="hero-filter-status"
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value as UnitStatus | 'ALL');
                  setHasSearched(true);
                }}
                className="w-full h-11 px-3 text-base sm:text-sm bg-[#FAFBF9] border border-[#D8DFDB] rounded-lg text-[#17221E] focus:outline-none focus:border-[#0F5143]"
              >
                <option value="ALL">Tất cả trạng thái</option>
                <option value="Còn hàng">Còn hàng</option>
                <option value="Đang giữ chỗ">Đang giữ chỗ</option>
                <option value="Đã đặt cọc">Đã đặt cọc</option>
              </select>
            </div>

            <div className="lg:col-span-2">
              <button
                type="submit"
                className="w-full h-11 px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white rounded-lg transition-colors whitespace-nowrap"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                <Search className="w-4 h-4" aria-hidden="true" />
                Tìm căn mẫu
              </button>
            </div>
          </form>

          {hasSearched && (
            <div className="mt-4 pt-4 border-t border-[#E6EBE8]" data-testid="hero-search-results">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <p className="text-xs font-medium text-[#45544E]">
                  Tìm thấy{' '}
                  <span className="font-mono-tabular font-semibold text-[#12201C]">
                    {matchingUnits.length}
                  </span>{' '}
                  mã căn mẫu phù hợp trong bảng hàng
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSubdivision('ALL');
                    setUnitType('ALL');
                    setStatus('ALL');
                    setHasSearched(false);
                  }}
                  className="text-xs text-[#52605A] hover:text-[#12201C] underline underline-offset-4"
                >
                  Đóng kết quả
                </button>
              </div>

              {matchingUnits.length === 0 ? (
                <p className="text-sm text-[#52605A] py-3">
                  Hiện chưa có mã căn mẫu khớp tiêu chí này. Vui lòng để lại thông tin để chuyên
                  viên kiểm tra giỏ hàng trực tiếp.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                  {matchingUnits.slice(0, 4).map((unit) => (
                    <div
                      key={unit.id}
                      className="p-3.5 rounded-lg border border-[#E2E7E4] bg-[#FAFBF9] flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-tabular text-sm font-semibold text-[#12201C]">
                            {unit.code}
                          </span>
                          <span className="text-xs text-[#52605A]">
                            Phân khu {unit.subdivision}
                          </span>
                        </div>
                        <p className="text-sm font-medium text-[#17221E] mt-1">{unit.type}</p>
                        <p className="text-xs text-[#52605A] mt-0.5">
                          {unit.lotSpec} · {unit.viewType}
                        </p>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-[#E6EBE8]">
                        <span className="text-xs font-medium text-[#0F5143]">{unit.status}</span>
                        {onSelectUnitForInquiry && (
                          <button
                            type="button"
                            onClick={() =>
                              onSelectUnitForInquiry(
                                `Mã căn ${unit.code} · Phân khu ${unit.subdivision} (${unit.type})`,
                              )
                            }
                            className="text-xs font-semibold text-[#12201C] hover:underline underline-offset-4 whitespace-nowrap"
                          >
                            Tư vấn →
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>
      )}
    </>
  );
});

export function HeadlineMetrics() {
  const metricNotes = [
    'Đô thị nghỉ dưỡng khoáng nóng',
    'Hạng mục thể thao trọng điểm',
    'Quy mô dân số theo quy hoạch',
    'Lộ trình hoàn thiện hạ tầng',
  ];
  return (
    <section
      aria-label="4 con số nổi bật của Vinhomes Mỹ Lâm"
      className="ml-metrics border-y border-[#D5E2DB]"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-10 py-8 lg:py-11">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-8">
          {HEADLINE_METRICS.map((item, idx) => (
            <div
              key={item.label}
              className={`flex flex-col justify-between ${
                idx > 0 ? 'lg:border-l lg:border-[#C7D9CF] lg:pl-8' : ''
              }`}
            >
              <p className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold tracking-tight text-[#0C2925] tabular-nums leading-none">
                {item.value}
              </p>
              <div className="mt-2.5 space-y-0.5">
                <p className="text-sm font-semibold text-[#17221E]">{item.label}</p>
                <p className="text-xs text-[#52605A] leading-snug hidden sm:block">
                  {metricNotes[idx]}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
