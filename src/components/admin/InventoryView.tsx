import React, { useMemo, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import type { SubdivisionId, UnitStatus, UnitType } from '../../types/realEstate';
import { filterUnits, validateUnitInput } from '../../utils/realEstateLogic';
import { useSpringTown } from '../../services/store';
import { useModalBehavior } from '../../hooks/useModalBehavior';

const STATUS_OPTIONS: UnitStatus[] = ['Còn hàng', 'Đang giữ chỗ', 'Đã đặt cọc', 'Đã bán'];
const UNIT_TYPES: UnitType[] = [
  'Biệt thự song lập',
  'Biệt thự đơn lập',
  'Dinh thự VIP',
  'Liền kề',
];

export function InventoryView() {
  const {
    units,
    updateUnitStatus,
    updateUnitPrice,
    addUnit,
    pagination,
    loadMoreCollection,
  } = useSpringTown();

  const [subdivision, setSubdivision] = useState<SubdivisionId | 'ALL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<UnitStatus | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [priceDraft, setPriceDraft] = useState('');

  const [showAddModal, setShowAddModal] = useState(false);
  useModalBehavior(showAddModal, () => setShowAddModal(false));
  const [newCode, setNewCode] = useState('');
  const [newType, setNewType] = useState<UnitType>('Biệt thự song lập');
  const [newLotSpec, setNewLotSpec] = useState('Lô 9x18 · 3 tầng');
  const [newSubdivision, setNewSubdivision] = useState<SubdivisionId>('A');
  const [newPrice, setNewPrice] = useState('—');
  const [newView, setNewView] = useState('View hồ, suối');
  const [addErrors, setAddErrors] = useState<Record<string, string>>({});

  const filteredUnits = useMemo(
    () =>
      filterUnits(units, {
        subdivision,
        status: statusFilter,
        query: searchQuery,
      }),
    [units, subdivision, statusFilter, searchQuery],
  );

  const countByZone = (zone: SubdivisionId) =>
    units.filter((u) => u.subdivision === zone).length;

  const availableByZone = (zone: SubdivisionId) =>
    units.filter((u) => u.subdivision === zone && u.status === 'Còn hàng').length;

  const handleSavePrice = async (unitId: string) => {
    await updateUnitPrice(unitId, priceDraft);
    setEditingPriceId(null);
  };

  const handleAddUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateUnitInput({
      code: newCode,
      lotSpec: newLotSpec,
      price: newPrice,
      viewType: newView,
    });
    if (!res.valid) {
      setAddErrors(res.errors);
      return;
    }
    setAddErrors({});
    await addUnit({
      code: newCode,
      type: newType,
      lotSpec: newLotSpec,
      subdivision: newSubdivision,
      price: newPrice,
      status: 'Còn hàng',
      viewType: newView,
    });
    setNewCode('');
    setShowAddModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl lg:text-4xl font-semibold text-[#12201C]">
            Bảng hàng – Vinhomes Mỹ Lâm
          </h1>
          <p className="text-xs text-[#52605A] mt-1">
            Quản lý trạng thái quỹ căn, cập nhật giá và lọc trực tiếp trên mặt bằng tổng
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white rounded-lg transition-colors whitespace-nowrap"
          style={{ backgroundColor: 'var(--accent-primary)' }}
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Thêm mã căn
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white border border-[#E2E7E4] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              className="w-4 h-4 text-[#687871] absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm mã căn, lô đất..."
              aria-label="Tìm mã căn"
              className="h-9 pl-9 pr-3 text-sm bg-[#FAFBF9] border border-[#D8DFDB] rounded-lg focus:outline-none focus:border-[#0F5143] w-56"
            />
          </div>

          <div
            className="inline-flex items-center gap-1 p-1 bg-[#F1F4F2] rounded-lg"
            role="group"
            aria-label="Lọc theo phân khu"
          >
            {(['ALL', 'A', 'B', 'C', 'D'] as const).map((zone) => (
              <button
                key={zone}
                type="button"
                onClick={() => setSubdivision(zone)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  subdivision === zone
                    ? 'bg-[#12201C] text-white'
                    : 'text-[#52605A] hover:text-[#12201C]'
                }`}
              >
                {zone === 'ALL' ? 'Tất cả' : `Khu ${zone}`}
              </button>
            ))}
          </div>
        </div>

        <select
          aria-label="Lọc theo trạng thái căn"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as UnitStatus | 'ALL')}
          className="h-9 px-3 text-xs font-medium bg-[#FAFBF9] border border-[#D8DFDB] rounded-lg text-[#17221E] focus:outline-none focus:border-[#0F5143]"
        >
          <option value="ALL">Tất cả trạng thái</option>
          {STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {/* Main Grid: Inventory Table + Interactive Master Plan */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 bg-white border border-[#E2E7E4] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse" data-testid="inventory-table">
              <thead>
                <tr className="border-b border-[#E2E7E4] bg-[#FAFBF9] text-xs font-medium text-[#52605A]">
                  <th className="py-3 px-5">Mã căn</th>
                  <th className="py-3 px-4">Loại · lô</th>
                  <th className="py-3 px-4">Phân khu</th>
                  <th className="py-3 px-4">Giá</th>
                  <th className="py-3 px-5">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6EBE8] text-sm">
                {filteredUnits.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-sm text-[#52605A]">
                      Không có mã căn nào phù hợp bộ lọc hiện tại.
                    </td>
                  </tr>
                ) : (
                  filteredUnits.map((unit) => (
                    <tr key={unit.id} className="hover:bg-[#FAFBF9] transition-colors">
                      <td className="py-3.5 px-5 font-mono-tabular font-semibold text-[#12201C] whitespace-nowrap">
                        {unit.code}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-[#17221E]">{unit.type}</p>
                        <p className="text-xs text-[#52605A]">{unit.lotSpec}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#45544E] whitespace-nowrap">
                        Phân khu {unit.subdivision}
                      </td>
                      <td className="py-3.5 px-4 font-mono-tabular text-xs whitespace-nowrap">
                        {editingPriceId === unit.id ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={priceDraft}
                              onChange={(e) => setPriceDraft(e.target.value)}
                              aria-label={`Nhập giá cho căn ${unit.code}`}
                              className="w-24 h-7 px-2 text-xs border border-[#0F5143] rounded bg-white"
                            />
                            <button
                              type="button"
                              onClick={() => void handleSavePrice(unit.id)}
                              className="text-xs font-semibold text-[#0F5143]"
                            >
                              Lưu
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPriceId(unit.id);
                              setPriceDraft(unit.price);
                            }}
                            title="Bấm để cập nhật giá"
                            className="text-[#12201C] hover:underline underline-offset-4"
                          >
                            {unit.price}
                          </button>
                        )}
                      </td>
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <select
                          aria-label={`Trạng thái mã căn ${unit.code}`}
                          value={unit.status}
                          onChange={(e) =>
                            void updateUnitStatus(unit.id, e.target.value as UnitStatus)
                          }
                          className={`h-8 px-2.5 text-xs font-semibold rounded-md border focus:outline-none ${
                            unit.status === 'Còn hàng'
                              ? 'bg-[#EBF3F0] text-[#0F5143] border-[#C4DAD3]'
                              : unit.status === 'Đang giữ chỗ'
                                ? 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]'
                                : unit.status === 'Đã đặt cọc'
                                  ? 'bg-[#DBEAFE] text-[#1E40AF] border-[#BFDBFE]'
                                  : 'bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]'
                          }`}
                        >
                          {STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="px-5 py-3 border-t border-[#E6EBE8] bg-[#FAFBF9] flex flex-wrap items-center justify-between gap-3 text-xs text-[#687871]">
            <span>
              Cột Giá để “—” cho tới khi có bảng giá chính thức; bấm trực tiếp vào giá hoặc trạng
              thái để cập nhật.
            </span>
            {pagination.units.hasMore && (
              <button
                type="button"
                disabled={pagination.units.loading}
                onClick={() => void loadMoreCollection('units')}
                className="px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-[#C4DAD3] bg-white text-[#0F5143] hover:bg-[#EBF3F0] disabled:opacity-60 cursor-pointer shrink-0"
              >
                {pagination.units.loading ? 'Đang tải...' : 'Tải thêm mã căn'}
              </button>
            )}
          </div>
        </div>

        {/* Interactive Master Plan SVG ("Mặt bằng tổng — Bấm vào phân khu để lọc") */}
        <section className="xl:col-span-4 bg-white border border-[#E2E7E4] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#12201C]">Mặt bằng tổng</h2>
              <p className="text-xs text-[#52605A]">Bấm vào phân khu để lọc bảng hàng</p>
            </div>
            {subdivision !== 'ALL' && (
              <button
                type="button"
                onClick={() => setSubdivision('ALL')}
                className="text-xs font-semibold text-[#0F5143] hover:underline"
              >
                Hiện tất cả
              </button>
            )}
          </div>

          <svg
            viewBox="0 0 360 320"
            className="w-full h-auto rounded-xl bg-[#EEF3F0] border border-[#DCE4DF]"
            role="img"
            aria-label="Mặt bằng tổng 4 phân khu Vinhomes Mỹ Lâm"
          >
            {/* Zone A: Ven hồ (Top-Left) */}
            <g
              role="button"
              tabIndex={0}
              aria-label="Lọc Phân khu A - Biệt thự ven hồ"
              onClick={() => setSubdivision((prev) => (prev === 'A' ? 'ALL' : 'A'))}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSubdivision((prev) => (prev === 'A' ? 'ALL' : 'A'));
                }
              }}
              className="cursor-pointer outline-none focus:outline-none"
            >
              <path
                d="M 20 20 L 172 20 L 172 110 L 106 130 L 20 144 Z"
                fill={subdivision === 'A' ? '#0F5143' : '#FFFFFF'}
                stroke={subdivision === 'A' ? '#0B3E33' : '#94ABA2'}
                strokeWidth={subdivision === 'A' ? '2.5' : '1.5'}
              />
              <text
                x="36"
                y="54"
                fill={subdivision === 'A' ? '#FFFFFF' : '#12201C'}
                fontSize="13.5"
                fontWeight="700"
              >
                Phân khu A
              </text>
              <text
                x="36"
                y="72"
                fill={subdivision === 'A' ? '#D1EAE3' : '#52605A'}
                fontSize="9.5"
              >
                Biệt thự ven hồ · 804 căn
              </text>
              <text
                x="36"
                y="92"
                fill={subdivision === 'A' ? '#8EF0CE' : '#0F5143'}
                fontSize="9.5"
                fontWeight="600"
              >
                Còn {availableByZone('A')}/{countByZone('A')} mã mẫu
              </text>
            </g>

            {/* Zone B: Trong rừng (Bottom-Left) */}
            <g
              role="button"
              tabIndex={0}
              aria-label="Lọc Phân khu B - Biệt thự trong rừng"
              onClick={() => setSubdivision((prev) => (prev === 'B' ? 'ALL' : 'B'))}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSubdivision((prev) => (prev === 'B' ? 'ALL' : 'B'));
                }
              }}
              className="cursor-pointer outline-none focus:outline-none"
            >
              <path
                d="M 20 160 L 104 190 L 176 202 L 176 300 L 20 300 Z"
                fill={subdivision === 'B' ? '#0F5143' : '#FFFFFF'}
                stroke={subdivision === 'B' ? '#0B3E33' : '#94ABA2'}
                strokeWidth={subdivision === 'B' ? '2.5' : '1.5'}
              />
              <text
                x="36"
                y="238"
                fill={subdivision === 'B' ? '#FFFFFF' : '#12201C'}
                fontSize="13.5"
                fontWeight="700"
              >
                Phân khu B
              </text>
              <text
                x="36"
                y="256"
                fill={subdivision === 'B' ? '#D1EAE3' : '#52605A'}
                fontSize="9.5"
              >
                Trong rừng · 1.235 căn
              </text>
              <text
                x="36"
                y="276"
                fill={subdivision === 'B' ? '#8EF0CE' : '#0F5143'}
                fontSize="9.5"
                fontWeight="600"
              >
                Còn {availableByZone('B')}/{countByZone('B')} mã mẫu
              </text>
            </g>

            {/* Zone C: Đồi & Golf (Top-Right) */}
            <g
              role="button"
              tabIndex={0}
              aria-label="Lọc Phân khu C - Biệt thự đồi & golf"
              onClick={() => setSubdivision((prev) => (prev === 'C' ? 'ALL' : 'C'))}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSubdivision((prev) => (prev === 'C' ? 'ALL' : 'C'));
                }
              }}
              className="cursor-pointer outline-none focus:outline-none"
            >
              <path
                d="M 184 20 L 340 20 L 340 184 L 224 184 L 216 126 L 184 108 Z"
                fill={subdivision === 'C' ? '#0F5143' : '#FFFFFF'}
                stroke={subdivision === 'C' ? '#0B3E33' : '#94ABA2'}
                strokeWidth={subdivision === 'C' ? '2.5' : '1.5'}
              />
              <text
                x="208"
                y="62"
                fill={subdivision === 'C' ? '#FFFFFF' : '#12201C'}
                fontSize="13.5"
                fontWeight="700"
              >
                Phân khu C
              </text>
              <text
                x="208"
                y="80"
                fill={subdivision === 'C' ? '#D1EAE3' : '#52605A'}
                fontSize="9.5"
              >
                Đồi & Golf · 1.155 căn
              </text>
              <text
                x="208"
                y="100"
                fill={subdivision === 'C' ? '#8EF0CE' : '#0F5143'}
                fontSize="9.5"
                fontWeight="600"
              >
                Còn {availableByZone('C')}/{countByZone('C')} mã mẫu
              </text>
            </g>

            {/* Zone D: Khu mở rộng (Bottom-Right) */}
            <g
              role="button"
              tabIndex={0}
              aria-label="Lọc Phân khu D - Khu mở rộng"
              onClick={() => setSubdivision((prev) => (prev === 'D' ? 'ALL' : 'D'))}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSubdivision((prev) => (prev === 'D' ? 'ALL' : 'D'));
                }
              }}
              className="cursor-pointer outline-none focus:outline-none"
            >
              <path
                d="M 188 196 L 340 196 L 340 300 L 188 300 Z"
                fill={subdivision === 'D' ? '#0F5143' : '#FFFFFF'}
                stroke={subdivision === 'D' ? '#0B3E33' : '#94ABA2'}
                strokeWidth={subdivision === 'D' ? '2.5' : '1.5'}
              />
              <text
                x="204"
                y="236"
                fill={subdivision === 'D' ? '#FFFFFF' : '#12201C'}
                fontSize="13.5"
                fontWeight="700"
              >
                Phân khu D
              </text>
              <text
                x="204"
                y="254"
                fill={subdivision === 'D' ? '#D1EAE3' : '#52605A'}
                fontSize="9.5"
              >
                Liền kề · 800 căn
              </text>
              <text
                x="204"
                y="274"
                fill={subdivision === 'D' ? '#8EF0CE' : '#0F5143'}
                fontSize="9.5"
                fontWeight="600"
              >
                Còn {availableByZone('D')}/{countByZone('D')} mã mẫu
              </text>
            </g>

            {/* Central Lake rendered cleanly on top with breathing room */}
            <path
              d="M 114 142 C 132 114, 192 116, 202 150 C 210 176, 174 196, 138 186 C 106 176, 100 162, 114 142 Z"
              fill="#BFE3DA"
              stroke="#68B29F"
              strokeWidth="1.5"
            />
            <text x="156" y="158" textAnchor="middle" fill="#0F5143" fontSize="9.5" fontWeight="600">
              Hồ Mỹ Lâm
            </text>
          </svg>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#52605A]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#0F5143]" /> Còn hàng
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#D97706]" /> Giữ chỗ
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#2563EB]" /> Đã cọc
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#94A3B8]" /> Đã bán
            </span>
          </div>
        </section>
      </div>

      {/* Add Unit Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Thêm mã căn mới vào bảng hàng"
        >
          <div className="bg-white rounded-2xl border border-[#E2E7E4] max-w-md w-full p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#12201C]">Thêm mã căn mới</h2>
              <button
                type="button"
                aria-label="Đóng hộp thoại thêm mã căn"
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-lg text-[#52605A] hover:bg-[#F1F4F2]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddUnit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="new-unit-code" className="block text-xs font-semibold mb-1">
                    Mã căn
                  </label>
                  <input
                    id="new-unit-code"
                    type="text"
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value)}
                    placeholder="A-024"
                    className="w-full h-10 px-3 text-sm font-mono-tabular border border-[#D4DCD7] rounded-lg"
                  />
                  {addErrors.code && (
                    <p className="text-xs text-[#B91C1C] mt-1">{addErrors.code}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="new-unit-zone" className="block text-xs font-semibold mb-1">
                    Phân khu
                  </label>
                  <select
                    id="new-unit-zone"
                    value={newSubdivision}
                    onChange={(e) => setNewSubdivision(e.target.value as SubdivisionId)}
                    className="w-full h-10 px-3 text-sm border border-[#D4DCD7] rounded-lg"
                  >
                    <option value="A">Phân khu A</option>
                    <option value="B">Phân khu B</option>
                    <option value="C">Phân khu C</option>
                    <option value="D">Phân khu D</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="new-unit-type" className="block text-xs font-semibold mb-1">
                  Loại hình
                </label>
                <select
                  id="new-unit-type"
                  value={newType}
                  onChange={(e) => setNewType(e.target.value as UnitType)}
                  className="w-full h-10 px-3 text-sm border border-[#D4DCD7] rounded-lg"
                >
                  {UNIT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="new-unit-lot" className="block text-xs font-semibold mb-1">
                  Thông số lô · tầng
                </label>
                <input
                  id="new-unit-lot"
                  type="text"
                  value={newLotSpec}
                  onChange={(e) => setNewLotSpec(e.target.value)}
                  className="w-full h-10 px-3 text-sm border border-[#D4DCD7] rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="new-unit-view" className="block text-xs font-semibold mb-1">
                    Hướng view
                  </label>
                  <input
                    id="new-unit-view"
                    type="text"
                    value={newView}
                    onChange={(e) => setNewView(e.target.value)}
                    className="w-full h-10 px-3 text-sm border border-[#D4DCD7] rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="new-unit-price" className="block text-xs font-semibold mb-1">
                    Giá niêm yết
                  </label>
                  <input
                    id="new-unit-price"
                    type="text"
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    className="w-full h-10 px-3 text-sm font-mono-tabular border border-[#D4DCD7] rounded-lg"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-xs font-medium text-[#52605A] hover:text-[#12201C]"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold text-white rounded-lg"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  Lưu mã căn
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
