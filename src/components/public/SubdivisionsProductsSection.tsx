import { useMemo, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Info } from 'lucide-react';
import { SUBDIVISIONS } from '../../data/projectData';
import { MY_LAM_SOURCE_SUMMARY } from '../../data/myLamFacts';
import type { SubdivisionId } from '../../types/realEstate';
import { filterUnits } from '../../utils/realEstateLogic';
import { usePublicSite } from '../../services/store';
import { SmoothImage } from '../shared/SmoothImage';

interface SubdivisionsProductsSectionProps {
  showSubdivisions: boolean;
  showProducts: boolean;
  selectedSubdivision: SubdivisionId | 'ALL';
  setSelectedSubdivision?: (zone: SubdivisionId | 'ALL') => void;
  onSelectInterest?: (label: string) => void;
}

function SubdivisionExplorer({
  onSelectInterest,
  setSelectedSubdivision,
}: Pick<SubdivisionsProductsSectionProps, 'onSelectInterest' | 'setSelectedSubdivision'>) {
  const { units } = usePublicSite();
  const [zone, setZone] = useState(SUBDIVISIONS[0]);
  const available = units.filter((u) => u.subdivision === zone.id && u.status === 'Còn hàng');

  return (
    <section id="phan-khu" className="ml-zones ml-band" aria-labelledby="zone-heading">
      <div className="ml-inner">
        <div className="ml-band-heading">
          <div>
            <p className="ml-eyebrow">Quy hoạch · 540,25 ha</p>
            <h2 id="zone-heading" className="font-display">Bốn phân khu giữa đồi, rừng và hồ</h2>
          </div>
          <p>Chọn phân khu để xem địa thế và phối cảnh. Giá bán và số lượng căn chính thức hiện chưa được công bố.</p>
        </div>
        <fieldset className="ml-zone-picker">
          <legend className="sr-only">Chọn phân khu</legend>
          {SUBDIVISIONS.map((item) => (
            <label key={item.id} data-testid={`subdivision-card-${item.id}`}>
              <input
                type="radio"
                className="sr-only"
                name="subdivision"
                value={item.id}
                checked={zone.id === item.id}
                aria-controls="zone-details"
                onChange={() => setZone(item)}
              />
              <span className="ml-zone-letter"><span className="sr-only">Phân khu </span>{item.id}</span>
              <span>
                <strong>{item.name.split(' · ')[1] || item.name}</strong>
                <small>{item.area}</small>
              </span>
            </label>
          ))}
        </fieldset>

        <article className="ml-zone-detail" id="zone-details" aria-live="polite" aria-atomic="true">
          <figure className="ml-photo">
            <SmoothImage
              key={zone.id}
              src={zone.image}
              alt={`Phối cảnh minh họa ${zone.name}`}
              fallbackLabel={`Phối cảnh ${zone.name}`}
              width={1200}
              height={896}
              wrapperClassName="absolute inset-0 w-full h-full"
              className="w-full h-full object-cover"
            />
            <figcaption>Phối cảnh minh họa · {zone.area}</figcaption>
          </figure>
          <div key={`copy-${zone.id}`} className="ml-zone-copy ml-fade-in">
            <p className="ml-eyebrow">{zone.positionLabel}</p>
            <h3>{zone.highlight}</h3>
            <p>{zone.description}</p>
            {setSelectedSubdivision && (
              <a
                href="#san-pham"
                onClick={() => setSelectedSubdivision(zone.id)}
                className="underline underline-offset-4 text-[#F4D598] hover:text-white transition-colors"
              >
                Xem bảng hàng mẫu · {available.length} căn mẫu
              </a>
            )}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {onSelectInterest && (
                <button
                  type="button"
                  onClick={() => onSelectInterest(`${zone.name} (${zone.area})`)}
                  className="ml-zone-inquire !mt-0"
                >
                  Nhận tin mở bán khu {zone.id}
                  <ArrowUpRight aria-hidden="true" size={18} />
                </button>
              )}
              <a href="#tien-ich" className="ml-bridge-link ml-bridge-link--dark min-h-[46px]">
                Xem 8 tiện ích
                <ArrowDownRight className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}

export function SubdivisionsProductsSection({
  showSubdivisions,
  showProducts,
  onSelectInterest,
  selectedSubdivision,
  setSelectedSubdivision,
}: SubdivisionsProductsSectionProps) {
  const { units } = usePublicSite();

  const publicFilteredUnits = useMemo(
    () => filterUnits(units, { subdivision: selectedSubdivision }),
    [units, selectedSubdivision],
  );

  return (
    <>
      {showSubdivisions && (
        <SubdivisionExplorer
          onSelectInterest={onSelectInterest}
          setSelectedSubdivision={setSelectedSubdivision}
        />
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

                <p className="text-[11px] text-[#53665D] leading-relaxed">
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
