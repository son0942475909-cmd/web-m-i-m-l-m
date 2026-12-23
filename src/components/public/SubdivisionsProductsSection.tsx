import { useMemo } from 'react';
import { Info } from 'lucide-react';
import { SUBDIVISIONS } from '../../data/projectData';
import { MY_LAM_SOURCE_SUMMARY } from '../../data/myLamFacts';
import type { SubdivisionId } from '../../types/realEstate';
import { filterUnits } from '../../utils/realEstateLogic';
import { useSpringTown } from '../../services/store';

interface SubdivisionsProductsSectionProps {
  showSubdivisions: boolean;
  showProducts: boolean;
  selectedSubdivision: SubdivisionId | 'ALL';
  setSelectedSubdivision?: (zone: SubdivisionId | 'ALL') => void;
  onSelectInterest?: (label: string) => void;
}

export function SubdivisionsProductsSection({
  showSubdivisions,
  showProducts,
  onSelectInterest,
  selectedSubdivision,
  setSelectedSubdivision,
}: SubdivisionsProductsSectionProps) {
  const { units } = useSpringTown();

  const publicFilteredUnits = useMemo(
    () => filterUnits(units, { subdivision: selectedSubdivision }),
    [units, selectedSubdivision],
  );

  return (
    <>
      {showSubdivisions && (
        <section id="phan-khu" className="max-w-7xl mx-auto px-6 lg:px-10 py-16 lg:py-24">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div className="space-y-3">
              <p className="text-xs font-semibold tracking-[0.14em] text-[#8B6234]">
                QUY HOẠCH 540,25 HA THEO DIỆN TÍCH PHÂN KHU
              </p>
              <h2 className="font-display text-3xl lg:text-5xl font-semibold text-[#12201C] leading-[1.1]">
                4 phân khu theo địa thế tự nhiên
              </h2>
            </div>
            <p className="text-sm text-[#52605A] max-w-md">
              Trang chỉ nêu diện tích từng phân khu đã có nguồn đối chiếu; số lượng căn và cơ cấu
              chi tiết sẽ cập nhật ngay khi chủ đầu tư công bố mở bán.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
            {SUBDIVISIONS.map((zone) => {
              const availableCount = units.filter(
                (u) => u.subdivision === zone.id && u.status === 'Còn hàng',
              ).length;

              return (
                <article
                  key={zone.id}
                  data-testid={`subdivision-card-${zone.id}`}
                  className="bg-white border border-[#DFD7CC] rounded-2xl overflow-hidden flex flex-col justify-between"
                >
                  {/* Illustrative render — lazy-loaded with fixed aspect ratio to avoid layout shift */}
                  <div className="relative aspect-[75/56] sm:aspect-[16/9] overflow-hidden bg-[#EFE9E1]">
                    <img
                      src={zone.image}
                      alt={`Phối cảnh minh họa ${zone.name}`}
                      width={1200}
                      height={896}
                      loading="lazy"
                      decoding="async"
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 hover:scale-[1.03]"
                    />
                    <div
                      className="absolute inset-0 bg-gradient-to-t from-[#0D1915]/55 via-transparent to-transparent pointer-events-none"
                      aria-hidden="true"
                    />
                    <span className="absolute left-4 bottom-3 text-[11px] font-medium text-white/90 bg-black/30 backdrop-blur-sm px-2 py-0.5 rounded-md">
                      Phối cảnh minh họa
                    </span>
                  </div>
                  <div className="px-6 pt-6 pb-5 border-b border-[#EFE9E1] bg-[#FAF7F3] flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4 min-w-0">
                      <div
                        className="w-12 h-12 rounded-xl text-white font-display text-2xl font-bold flex items-center justify-center shrink-0"
                        style={{ backgroundColor: 'var(--accent-primary)' }}
                      >
                        {zone.id}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold tracking-[0.1em] text-[#8B6234]">
                          {zone.positionLabel.toUpperCase()}
                        </p>
                        <h3 className="font-display text-xl lg:text-2xl font-bold text-[#12201C] leading-tight break-words">
                          {zone.name}
                        </h3>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono-tabular text-base font-bold text-[#12201C]">
                        {zone.area}
                      </p>
                      <p className="text-[11px] text-[#52605A]">Số căn chưa công bố</p>
                    </div>
                  </div>

                  <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                    <div className="space-y-2.5">
                      <p className="text-xs font-semibold text-[#1B4332]">{zone.highlight}</p>
                      <p className="text-sm text-[#45544E] leading-relaxed">{zone.description}</p>
                    </div>

                    <div className="pt-4 border-t border-[#EEE8E0] flex flex-wrap items-center justify-between gap-3">
                      {setSelectedSubdivision ? (
                        <span className="text-xs text-[#52605A]">
                          Bảng hàng mẫu:{' '}
                          <strong className="font-mono-tabular text-[#1B4332]">
                            {availableCount} căn mẫu
                          </strong>
                        </span>
                      ) : (
                        <span className="text-xs text-[#52605A]">Giá và số căn: chưa công bố</span>
                      )}

                      <div className="flex flex-wrap items-center gap-4">
                        {setSelectedSubdivision && (
                          <a
                            href="#san-pham"
                            onClick={() => setSelectedSubdivision(zone.id)}
                            className="text-xs font-medium text-[#45544E] hover:text-[#12201C] underline underline-offset-4 whitespace-nowrap"
                          >
                            Xem bảng mẫu
                          </a>
                        )}
                        {onSelectInterest && (
                          <button
                            type="button"
                            onClick={() => onSelectInterest(`${zone.name} (${zone.area})`)}
                            className="text-xs font-semibold text-[#1B4332] hover:opacity-80 whitespace-nowrap cursor-pointer"
                          >
                            Nhận tin mở bán →
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {showProducts && (
        <section id="san-pham" className="bg-white border-y border-[#E2E7E4] py-16 lg:py-24">
          <div className="max-w-7xl mx-auto px-6 lg:px-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
              {/* Left: Transparent Unannounced Status Summary (no unverified product counts) */}
              <div className="lg:col-span-5 space-y-6">
                <div className="space-y-3">
                  <p className="text-xs font-semibold tracking-[0.14em] text-[#8B6234]">
                    TÌNH TRẠNG MỞ BÁN & THÔNG TIN SẢN PHẨM
                  </p>
                  <h2 className="font-display text-3xl lg:text-4xl font-semibold text-[#12201C] leading-[1.12]">
                    Chưa công bố bảng giá & số lượng căn chính thức
                  </h2>
                </div>

                <div className="rounded-2xl border border-[#E5DDD2] bg-[#FAF7F3] p-5 space-y-3.5 text-sm text-[#33413B] leading-relaxed">
                  <div className="flex items-start gap-2.5">
                    <Info className="w-4 h-4 text-[#1B4332] shrink-0 mt-0.5" aria-hidden="true" />
                    <p>
                      Tính đến tháng 12/2026, chủ đầu tư (Công ty CP Đầu tư Xây dựng Thái Sơn) chưa
                      công bố chính thức tổng số lượng căn, cơ cấu từng loại hình và bảng giá bán
                      tại Vinhomes Mỹ Lâm.
                    </p>
                  </div>
                  <p className="text-xs text-[#52605A]">
                    Danh sách này là <strong>bảng hàng mẫu</strong> để minh họa tính năng tra cứu
                    theo phân khu và luồng tư vấn — không phải giỏ hàng mở bán thật.
                  </p>
                </div>

                <div className="divide-y divide-[#E6EBE8] border-y border-[#E6EBE8] text-sm">
                  {SUBDIVISIONS.map((zone) => (
                    <div key={zone.id} className="py-3.5 flex items-center justify-between gap-4">
                      <div>
                        <p className="font-semibold text-[#12201C]">{zone.name}</p>
                        <p className="text-xs text-[#52605A]">{zone.positionLabel}</p>
                      </div>
                      <span className="font-mono-tabular text-sm font-bold text-[#1B4332] shrink-0">
                        {zone.area}
                      </span>
                    </div>
                  ))}
                </div>

                <p className="text-[11px] text-[#687871] leading-relaxed">
                  {MY_LAM_SOURCE_SUMMARY}
                </p>
              </div>

              {/* Right: Interactive Sample Inventory Table (8 sample units clearly marked) */}
              <div className="lg:col-span-7 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold text-[#12201C]">
                      Bảng hàng mẫu · {publicFilteredUnits.length} căn
                    </h3>
                    <p className="text-xs text-[#52605A] mt-0.5">
                      Dữ liệu minh họa, chưa phải bảng hàng mở bán chính thức.
                    </p>
                  </div>

                  {/* Interactive Filter Segmented Control */}
                  <div
                    className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F1F4F2] rounded-lg"
                    role="group"
                    aria-label="Lọc bảng hàng mẫu theo phân khu"
                  >
                    {(['ALL', 'A', 'B', 'C', 'D'] as const).map((zone) => (
                      <button
                        key={zone}
                        type="button"
                        aria-pressed={selectedSubdivision === zone}
                        onClick={() => setSelectedSubdivision?.(zone)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          selectedSubdivision === zone
                            ? 'bg-white text-[#12201C] shadow-sm'
                            : 'text-[#52605A] hover:text-[#12201C]'
                        }`}
                      >
                        {zone === 'ALL' ? 'Tất cả' : `Khu ${zone}`}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-[#E2E7E4] overflow-hidden bg-[#FAFBF9]">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#E2E7E4] bg-white text-xs font-medium text-[#52605A]">
                          <th className="py-3 px-4">Mã mẫu</th>
                          <th className="py-3 px-4">Loại hình tham khảo</th>
                          <th className="py-3 px-4">Trạng thái mẫu</th>
                          {onSelectInterest && <th className="py-3 px-4 text-right">Hỗ trợ</th>}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E6EBE8] text-sm">
                        {publicFilteredUnits.map((unit) => (
                          <tr key={unit.id} className="hover:bg-white transition-colors">
                            <td className="py-3.5 px-4 align-top">
                              <span className="font-mono-tabular font-semibold text-[#12201C]">
                                {unit.code}
                              </span>
                              <span className="block text-xs text-[#52605A]">
                                Phân khu {unit.subdivision}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 align-top">
                              <span className="font-medium text-[#17221E]">{unit.type}</span>
                              <span className="block text-xs text-[#52605A]">{unit.viewType}</span>
                            </td>
                            <td className="py-3.5 px-4 align-top whitespace-nowrap">
                              <span
                                className={`text-xs font-medium ${
                                  unit.status === 'Còn hàng'
                                    ? 'text-[#0F5143]'
                                    : unit.status === 'Đang giữ chỗ'
                                      ? 'text-[#B45309]'
                                      : unit.status === 'Đã đặt cọc'
                                        ? 'text-[#1D4ED8]'
                                        : 'text-[#64748B]'
                                }`}
                              >
                                {unit.status}
                              </span>
                            </td>
                            {onSelectInterest && (
                              <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  disabled={unit.status === 'Đã bán'}
                                  onClick={() =>
                                    onSelectInterest(
                                      `Tư vấn mở bán · Phân khu ${unit.subdivision} (${unit.type} - mẫu ${unit.code})`,
                                    )
                                  }
                                  className={`text-xs font-semibold transition-colors ${
                                    unit.status === 'Đã bán'
                                      ? 'text-[#94A3B8] cursor-not-allowed'
                                      : 'text-[#0F5143] hover:underline underline-offset-4 cursor-pointer'
                                  }`}
                                >
                                  {unit.status === 'Đã bán' ? 'Đã chốt (mẫu)' : 'Tư vấn →'}
                                </button>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
