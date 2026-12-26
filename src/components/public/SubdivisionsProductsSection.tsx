import { useMemo, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Info, Layers, Map as MapIcon, ScanLine } from 'lucide-react';
import { SUBDIVISIONS } from '../../data/projectData';
import { MY_LAM_SOURCE_SUMMARY } from '../../data/myLamFacts';
import { MY_LAM_PHOTOS } from '../../data/myLamPhotos';
import { OVERVIEW_NIGHT_PHOTO, resolveThemedPhoto } from '../../data/myLamNightPhotos';
import type { SubdivisionId } from '../../types/realEstate';
import { filterUnits } from '../../utils/realEstateLogic';
import { usePublicSite } from '../../services/store';
import { SmoothImage } from '../shared/SmoothImage';
import { KuulaViewer } from './tour/KuulaViewer';
import { stops } from './tour/itinerary';
import { SUBDIVISION_INTERACTIVE_MAP } from './tour/subdivisionTourMap';

interface SubdivisionsProductsSectionProps {
  showSubdivisions: boolean;
  showProducts: boolean;
  selectedSubdivision: SubdivisionId | 'ALL';
  setSelectedSubdivision?: (zone: SubdivisionId | 'ALL') => void;
  onSelectInterest?: (label: string) => void;
  isNight?: boolean;
}

function SubdivisionExplorer({
  onSelectInterest,
  setSelectedSubdivision,
  isNight = false,
}: Pick<SubdivisionsProductsSectionProps, 'onSelectInterest' | 'setSelectedSubdivision' | 'isNight'>) {
  const { units } = usePublicSite();
  const [zone, setZone] = useState(SUBDIVISIONS[0]);
  const [galleryIdx, setGalleryIdx] = useState(0);
  const [mapView, setMapView] = useState<'aerial' | 'schematic'>('aerial');
  const [active360Zone, setActive360Zone] = useState<SubdivisionId | null>(null);

  const meta = SUBDIVISION_INTERACTIVE_MAP[zone.id];
  const available = units.filter((u) => u.subdivision === zone.id && u.status === 'Còn hàng');
  const currentGalleryItem = meta.gallery[galleryIdx] ?? meta.gallery[0];
  const themedGalleryPhoto = resolveThemedPhoto(currentGalleryItem.src, isNight);
  const mapBackground = isNight ? OVERVIEW_NIGHT_PHOTO : MY_LAM_PHOTOS.overview;

  const selectZoneById = (id: SubdivisionId) => {
    const found = SUBDIVISIONS.find((s) => s.id === id);
    if (found) {
      setZone(found);
      setGalleryIdx(0);
    }
  };

  const modalMeta = active360Zone ? SUBDIVISION_INTERACTIVE_MAP[active360Zone] : null;
  const modalStop = modalMeta
    ? stops.find((item) => item.id === modalMeta.stopId) ?? stops[0]
    : null;

  return (
    <section id="phan-khu" className="ml-zones ml-band" aria-labelledby="zone-heading">
      <div className="ml-inner">
        <div className="ml-band-heading">
          <div>
            <p className="ml-eyebrow">Bản đồ phân khu · 540,25 ha</p>
            <h2 id="zone-heading" className="font-display">Chạm vào từng phân khu &amp; xem 360°</h2>
          </div>
          <p>Nhấn trực tiếp vào ghim trên bản đồ mặt bằng để xem diện tích, loại hình sản phẩm, thư viện ảnh và mở ngay Tour 360° tại chỗ.</p>
        </div>

        {/* Accessible horizontal zone tabs */}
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
                onChange={() => selectZoneById(item.id)}
              />
              <span className="ml-zone-letter"><span className="sr-only">Phân khu </span>{item.id}</span>
              <span>
                <strong>{item.name.split(' · ')[1] || item.name}</strong>
                <small>{item.area}</small>
              </span>
            </label>
          ))}
        </fieldset>

        {/* 12-column Interactive Masterplan Map + Rich Detail & Mini Gallery Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* Left: Interactive Masterplan Map with clickable pulsing pins */}
          <div
            data-testid="subdivision-interactive-map"
            className="lg:col-span-7 relative rounded-2xl overflow-hidden border border-white/15 bg-[#0A1F1A] aspect-[16/11] sm:aspect-[16/10] lg:aspect-auto lg:min-h-[470px] shadow-2xl"
          >
            {mapView === 'aerial' ? (
              <SmoothImage
                key={mapBackground.src}
                src={mapBackground.src}
                srcSet={mapBackground.srcSet}
                sizes="(max-width: 1023px) 100vw, 58vw"
                alt="Bản đồ phối cảnh tổng thể 540,25 ha với 4 ghim phân khu"
                fallbackLabel="Mặt bằng tổng thể Vinhomes Mỹ Lâm"
                wrapperClassName="absolute inset-0 w-full h-full"
                className="w-full h-full object-cover object-[42%_48%]"
              />
            ) : (
              <div className="absolute inset-0 bg-[#0D211C]" aria-hidden="true">
                <svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
                  <defs>
                    <pattern id="pubZoneGrid" width="32" height="32" patternUnits="userSpaceOnUse">
                      <path d="M 32 0 L 0 0 0 32" fill="none" stroke="rgba(244,213,152,0.08)" strokeWidth="1" />
                    </pattern>
                  </defs>
                  <rect width="800" height="500" fill="#0D211C" />
                  <rect width="800" height="500" fill="url(#pubZoneGrid)" />
                  <path d="M 40 448 Q 280 412 490 426 T 770 398" fill="none" stroke="#D4A373" strokeWidth="3.5" opacity="0.8" />
                  <text x="530" y="472" fill="rgba(244,213,152,0.8)" fontSize="12" fontFamily="monospace">
                    Trục Quốc lộ 37 (minh họa)
                  </text>
                </svg>
              </div>
            )}

            {/* SVG zone contour highlight overlay */}
            <svg
              viewBox="0 0 800 500"
              preserveAspectRatio="xMidYMid slice"
              className="absolute inset-0 w-full h-full pointer-events-none"
              aria-hidden="true"
            >
              {SUBDIVISIONS.map((sub) => {
                const subMeta = SUBDIVISION_INTERACTIVE_MAP[sub.id];
                const active = sub.id === zone.id;
                return (
                  <path
                    key={sub.id}
                    d={subMeta.contourPath}
                    fill={active ? 'rgba(244, 213, 152, 0.22)' : 'rgba(12, 41, 37, 0.12)'}
                    stroke={active ? '#F4D598' : 'rgba(255, 250, 240, 0.35)'}
                    strokeWidth={active ? '2.5' : '1.2'}
                    strokeDasharray={active ? undefined : '6 5'}
                    className="transition-all duration-300"
                  />
                );
              })}
              {/* Subtle North arrow */}
              <g transform="translate(748, 56)" opacity="0.85">
                <circle cx="0" cy="0" r="16" fill="rgba(8,28,24,0.72)" stroke="#F4D598" strokeWidth="1" />
                <path d="M 0 -10 L 3.5 2 L 0 -1 L -3.5 2 Z" fill="#F4D598" />
                <text x="0" y="11" textAnchor="middle" fill="#FFFAF0" fontSize="8" fontWeight="700">B</text>
              </g>
            </svg>

            {/* Subtle top scrim + view switcher */}
            <div className="absolute top-3.5 left-3.5 right-3.5 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#081C18]/82 border border-[#F4D598]/35 text-[11px] font-semibold text-[#F4D598] backdrop-blur-md">
                <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
                Sơ đồ ghim minh họa · {isNight ? 'Cảnh đêm' : 'Ban ngày'}
              </span>
              <button
                type="button"
                onClick={() => setMapView((v) => (v === 'aerial' ? 'schematic' : 'aerial'))}
                className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-full bg-[#081C18]/82 hover:bg-[#F4D598] text-white hover:text-[#0C2925] border border-white/25 text-[11px] font-semibold backdrop-blur-md transition-colors cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                {mapView === 'aerial' ? 'Xem sơ đồ SVG' : 'Xem phối cảnh'}
              </button>
            </div>

            {/* Interactive Zone Pins */}
            {SUBDIVISIONS.map((sub) => {
              const subMeta = SUBDIVISION_INTERACTIVE_MAP[sub.id];
              const active = sub.id === zone.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  data-testid={`public-zone-pin-${sub.id}`}
                  aria-pressed={active}
                  onClick={() => selectZoneById(sub.id)}
                  style={{ top: subMeta.pinPosition.top, left: subMeta.pinPosition.left }}
                  className="absolute z-10 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1 group cursor-pointer focus-visible:outline-none"
                >
                  <span className="relative inline-flex items-center justify-center">
                    {active && <span className="ml-zone-pin-ring" aria-hidden="true" />}
                    <span
                      className={`relative min-w-[44px] h-11 px-2.5 rounded-full font-display text-base font-bold border-2 shadow-xl flex items-center justify-center transition-all ${
                        active
                          ? 'bg-[#F4D598] text-[#0C2925] border-white scale-110'
                          : 'bg-[#0C2925]/90 text-[#F4D598] border-[#F4D598]/70 group-hover:scale-105 group-hover:bg-[#1B4332]'
                      }`}
                    >
                      {sub.id}
                    </span>
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] sm:text-[11px] font-semibold whitespace-nowrap shadow-md backdrop-blur-sm transition-colors ${
                      active
                        ? 'bg-[#F4D598] text-[#0C2925]'
                        : 'bg-[#081C18]/85 text-[#FFFAF0] border border-white/15'
                    }`}
                  >
                    {sub.pinAreaLabel} · {sub.name.split(' · ')[1]}
                  </span>
                </button>
              );
            })}

            {/* Bottom floating quick-360 pill on map */}
            <div className="absolute bottom-3.5 left-3.5 right-3.5 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
              <span className="px-3 py-1.5 rounded-lg bg-[#081C18]/82 text-[11px] text-[#E4EDE8] backdrop-blur-md border border-white/10">
                Đang chọn: <strong className="text-[#F4D598]">{zone.name}</strong> ({zone.area})
              </span>
              <button
                type="button"
                onClick={() => setActive360Zone(zone.id)}
                className="pointer-events-auto inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-full bg-[#F4D598] hover:bg-[#FAF6EC] text-[#0C2925] text-xs font-bold shadow-lg transition-colors cursor-pointer"
              >
                <ScanLine className="w-3.5 h-3.5" aria-hidden="true" />
                Bay 360° khu {zone.id}
              </button>
            </div>
          </div>

          {/* Right: Subdivision Details, Product Types, Mini Gallery & Actions */}
          <article
            id="zone-details"
            aria-live="polite"
            aria-atomic="true"
            className="lg:col-span-5 flex flex-col justify-between gap-4 rounded-2xl border border-white/15 bg-[#0F2F29]/90 p-5 sm:p-6 shadow-2xl"
          >
            <div key={`detail-${zone.id}`} className="space-y-4 ml-fade-in">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="ml-eyebrow !mb-0">{zone.positionLabel}</p>
                  <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#FFFAF0] leading-tight">
                    {zone.highlight}
                  </h3>
                </div>
                <span className="shrink-0 px-3 py-1.5 rounded-xl bg-[#F4D598]/15 border border-[#F4D598]/40 text-xs font-bold text-[#F4D598] font-mono-tabular">
                  {zone.area}
                </span>
              </div>

              <p className="text-sm leading-relaxed text-[#D3E0DA]">{zone.description}</p>

              {/* Product type orientation chips */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#F4D598]/85">
                  Loại hình sản phẩm định hướng (tham khảo)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {meta.productTypes.map((pType) => (
                    <span
                      key={pType}
                      className="px-2.5 py-1 rounded-lg bg-white/8 border border-white/15 text-xs font-medium text-[#F3EFE6]"
                    >
                      {pType}
                    </span>
                  ))}
                </div>
              </div>

              {/* Interactive Mini Photo Gallery */}
              <div className="space-y-2">
                <div className="relative rounded-xl overflow-hidden border border-white/15 aspect-[16/10] bg-[#081C18]">
                  <SmoothImage
                    key={themedGalleryPhoto.src}
                    src={themedGalleryPhoto.src}
                    srcSet={themedGalleryPhoto.srcSet}
                    sizes="(max-width: 1023px) 92vw, 38vw"
                    alt={currentGalleryItem.caption}
                    fallbackLabel={currentGalleryItem.caption}
                    wrapperClassName="absolute inset-0 w-full h-full"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 px-3 py-2 bg-gradient-to-t from-[#041612]/90 to-transparent text-[11px] text-[#FFFAF0]">
                    {currentGalleryItem.caption}
                    {themedGalleryPhoto.isDedicatedNight ? ' · @nighttime' : ''}
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2" role="group" aria-label={`Ảnh minh họa phân khu ${zone.id}`}>
                  {meta.gallery.map((gItem, idx) => {
                    const thumbPhoto = resolveThemedPhoto(gItem.src, isNight);
                    const activeThumb = idx === galleryIdx;
                    return (
                      <button
                        key={gItem.caption}
                        type="button"
                        aria-pressed={activeThumb}
                        onClick={() => setGalleryIdx(idx)}
                        className={`relative aspect-[16/10] rounded-lg overflow-hidden border transition-all cursor-pointer ${
                          activeThumb
                            ? 'border-[#F4D598] ring-2 ring-[#F4D598]/60 opacity-100'
                            : 'border-white/20 opacity-65 hover:opacity-100'
                        }`}
                      >
                        <SmoothImage
                          src={thumbPhoto.src}
                          alt={gItem.caption}
                          disableSkeleton
                          wrapperClassName="w-full h-full"
                          className="w-full h-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-white/12">
              {setSelectedSubdivision && (
                <a
                  href="#san-pham"
                  onClick={() => setSelectedSubdivision(zone.id)}
                  className="inline-block text-xs underline underline-offset-4 text-[#F4D598] hover:text-white transition-colors"
                >
                  Xem bảng hàng mẫu · {available.length} căn mẫu
                </a>
              )}
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  data-testid="zone-open-360"
                  onClick={() => setActive360Zone(zone.id)}
                  className="flex-1 min-w-[160px] min-h-[46px] px-4 rounded-full bg-white/10 hover:bg-white/20 border border-[#F4D598]/45 text-[#F4D598] text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <ScanLine className="w-4 h-4" aria-hidden="true" />
                  Mở Tour 360° tại chỗ
                </button>
                {onSelectInterest && (
                  <button
                    type="button"
                    onClick={() => onSelectInterest(`${zone.name} (${zone.area})`)}
                    className="ml-zone-inquire !mt-0 flex-1 min-w-[160px] !px-4 !text-xs"
                  >
                    Nhận tin khu {zone.id}
                    <ArrowUpRight aria-hidden="true" size={16} />
                  </button>
                )}
              </div>
              <a href="#tien-ich" className="ml-bridge-link ml-bridge-link--dark w-full justify-center min-h-[40px] !text-xs">
                Tiếp theo: 8 điểm đến tiện ích
                <ArrowDownRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </article>
        </div>
      </div>

      {/* In-place 360° Modal (no page navigation needed) */}
      {modalStop && modalMeta && (
        <KuulaViewer
          stop={modalStop}
          initialSceneId={modalMeta.sceneId}
          contextTitle={modalMeta.tourLabel}
          onClose={() => setActive360Zone(null)}
        />
      )}
    </section>
  );
}

export function SubdivisionsProductsSection({
  showSubdivisions,
  showProducts,
  onSelectInterest,
  selectedSubdivision,
  setSelectedSubdivision,
  isNight = false,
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
          isNight={isNight}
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
