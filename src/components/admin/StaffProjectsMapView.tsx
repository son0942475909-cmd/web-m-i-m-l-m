import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
  MapPin,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  PARTNER_PROJECTS,
  PARTNER_PROJECTS_SOURCE_NOTE,
  filterCatalogProjects,
  getSortedPartnerProjects,
  getUnitsForProject,
  type ProjectRegion,
} from '../../data/partnerProjects';
import {
  fetchInternalProjects,
  type InternalProjectsPayload,
} from '../../data/internalProjects';
import type { SubdivisionId, UnitStatus } from '../../types/realEstate';
import { useSpringTown } from '../../services/store';
import { StaffToolRibbon } from './StaffToolRibbon';
import { ProjectInsights } from '../shared/ProjectInsights';
import { SchematicProjectMap } from '../shared/SchematicProjectMap';

const REGIONS: (ProjectRegion | 'Tất cả')[] = ['Tất cả', 'Miền Bắc', 'Miền Trung', 'Miền Nam'];

export function StaffProjectsMapView() {
  const { units, updateUnitStatus, setAdminTab } = useSpringTown();

  const [internalData, setInternalData] = useState<InternalProjectsPayload | null>(null);
  const [internalError, setInternalError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void fetchInternalProjects('admin').then((res) => {
      if (!active) return;
      if (res.ok && res.data) {
        setInternalData(res.data);
        setInternalError(null);
      } else {
        setInternalError(res.error || null);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const sortedProjects = useMemo(
    () =>
      getSortedPartnerProjects([
        ...PARTNER_PROJECTS,
        ...(internalData?.memberProjects ?? []),
      ]),
    [internalData],
  );
  const [selectedProjectId, setSelectedProjectId] = useState<string>(PARTNER_PROJECTS[0].id);
  const [projectPickerOpen, setProjectPickerOpen] = useState(false);
  const [projectQuery, setProjectQuery] = useState('');
  const [projectRegion, setProjectRegion] = useState<ProjectRegion | 'Tất cả'>('Tất cả');
  const [marketMode, setMarketMode] = useState<'Sơ cấp' | 'Thứ cấp' | 'Cho thuê'>('Sơ cấp');
  const [poolFilter, setPoolFilter] = useState<'all' | 'exclusive'>('all');
  const [subdivisionFilter, setSubdivisionFilter] = useState<SubdivisionId | 'Tất cả'>('Tất cả');
  const [unitSearch, setUnitSearch] = useState('');
  const [selectedUnitId, setSelectedUnitId] = useState<string>(units[0]?.id ?? '');
  const [pinDisplayMode, setPinDisplayMode] = useState<'planned' | 'available'>('planned');

  const activeProject =
    sortedProjects.find((p) => p.id === selectedProjectId) ?? sortedProjects[0];

  const projectUnits = useMemo(
    () => getUnitsForProject(units, activeProject.id),
    [units, activeProject.id],
  );

  const filteredUnits = useMemo(() => {
    const q = unitSearch.trim().toLowerCase();
    return projectUnits.filter((u) => {
      if (subdivisionFilter !== 'Tất cả' && u.subdivision !== subdivisionFilter) return false;
      if (poolFilter === 'exclusive' && u.status !== 'Còn hàng') return false;
      if (
        q &&
        !u.code.toLowerCase().includes(q) &&
        !u.type.toLowerCase().includes(q) &&
        !u.viewType.toLowerCase().includes(q) &&
        !`phân khu ${u.subdivision}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [projectUnits, subdivisionFilter, poolFilter, unitSearch]);

  const selectedUnit =
    filteredUnits.find((u) => u.id === selectedUnitId) ?? filteredUnits[0] ?? null;

  const exclusiveCount = projectUnits.filter((u) => u.status === 'Còn hàng').length;

  const filteredCatalog = useMemo(
    () =>
      filterCatalogProjects(sortedProjects, {
        query: projectQuery,
        region: projectRegion,
      }),
    [sortedProjects, projectQuery, projectRegion],
  );

  return (
    <div className="space-y-4">
      <StaffToolRibbon />

      {/* Sub-toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex items-center bg-[#EBE5D5] p-1 rounded-xl">
          {(['Sơ cấp', 'Thứ cấp', 'Cho thuê'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setMarketMode(tab)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                marketMode === tab
                  ? 'bg-white text-[#15241F] shadow-xs'
                  : 'text-[#5A6760] hover:text-[#15241F]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Project Selector Dropdown Trigger (46 projects) */}
        <button
          type="button"
          onClick={() => setProjectPickerOpen(true)}
          className="bg-white border border-[#DFD8C5] hover:border-[#1B4332] rounded-xl px-4 py-2 text-left flex items-center justify-between gap-4 min-w-[260px] cursor-pointer shadow-[0_1px_2px_rgba(18,32,28,0.04)]"
        >
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#15241F] truncate">{activeProject.name}</p>
            <p className="text-[11px] text-[#6B766F] truncate">
              {activeProject.province} · {sortedProjects.length} dự án (chạm để đổi)
            </p>
          </div>
          <ChevronDown className="w-4 h-4 text-[#5A6760] shrink-0" aria-hidden="true" />
        </button>

        {/* Pool filters */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPoolFilter(poolFilter === 'exclusive' ? 'all' : 'exclusive')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-xl border transition-colors cursor-pointer whitespace-nowrap ${
              poolFilter === 'exclusive'
                ? 'bg-[#FFF7ED] border-[#EA580C] text-[#9A3412]'
                : 'bg-white border-[#E5DEC9] text-[#2A3832] hover:bg-[#FAF8F2]'
            }`}
          >
            Còn hàng <span className="font-mono-tabular ml-1">{exclusiveCount}</span>
          </button>
          <button
            type="button"
            onClick={() => setPoolFilter('all')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-xl border transition-colors cursor-pointer whitespace-nowrap ${
              poolFilter === 'all'
                ? 'bg-[#EDF4F0] border-[#1B4332] text-[#1B4332]'
                : 'bg-white border-[#E5DEC9] text-[#2A3832] hover:bg-[#FAF8F2]'
            }`}
          >
            Tất cả bảng hàng mẫu <span className="font-mono-tabular ml-1">{projectUnits.length}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setAdminTab('inventory')}
          className="ml-auto inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1B4332] hover:bg-[#123124] rounded-xl cursor-pointer whitespace-nowrap"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
          Bảng hàng chi tiết
        </button>
      </div>

      {/* Main Content: Either Inventory + Schematic Map OR Overview for projects without inventory */}
      {projectUnits.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Left Unit List */}
          <div className="lg:col-span-5 xl:col-span-4 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <span className="font-mono-tabular text-sm font-bold text-[#15241F] whitespace-nowrap">
                {filteredUnits.length} căn mẫu
              </span>
              <div className="relative flex-1">
                <Search
                  className="w-3.5 h-3.5 text-[#6B766F] absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={unitSearch}
                  onChange={(e) => setUnitSearch(e.target.value)}
                  placeholder="Tìm mã căn, phân khu..."
                  className="w-full h-9 pl-8 pr-3 text-xs bg-white border border-[#E2DBC8] rounded-xl focus:outline-none focus:border-[#1B4332]"
                />
              </div>
            </div>

            {subdivisionFilter !== 'Tất cả' && (
              <div className="flex items-center justify-between bg-[#EDF4F0] border border-[#C7D9CF] rounded-xl px-3 py-2 text-xs">
                <span className="font-semibold text-[#1B4332]">
                  Đang lọc: Phân khu {subdivisionFilter}
                </span>
                <button
                  type="button"
                  onClick={() => setSubdivisionFilter('Tất cả')}
                  className="text-[#1B4332] underline font-semibold cursor-pointer"
                >
                  Xem tất cả
                </button>
              </div>
            )}

            <div className="bg-white border border-[#E7E1CF] rounded-2xl divide-y divide-[#F0ECE0] overflow-y-auto max-h-[560px] shadow-[0_1px_2px_rgba(18,32,28,0.04)]">
              {filteredUnits.length === 0 ? (
                <div className="p-6 text-center space-y-2">
                  <p className="text-sm font-semibold text-[#15241F]">
                    Không có mã căn khớp bộ lọc
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setUnitSearch('');
                      setSubdivisionFilter('Tất cả');
                      setPoolFilter('all');
                    }}
                    className="text-xs font-semibold text-[#1B4332] underline cursor-pointer"
                  >
                    Xóa bộ lọc căn
                  </button>
                </div>
              ) : (
                filteredUnits.map((unit) => {
                  const isSelected = selectedUnit?.id === unit.id;
                  const isAvailable = unit.status === 'Còn hàng';
                  return (
                    <button
                      key={unit.id}
                      type="button"
                      onClick={() => setSelectedUnitId(unit.id)}
                      className={`w-full text-left px-4 py-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        isSelected ? 'bg-[#EDF4F0]' : 'hover:bg-[#FAF8F2]'
                      }`}
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-tabular text-sm font-bold text-[#15241F]">
                            {unit.code}
                          </span>
                          <span
                            className={`text-[11px] font-semibold ${
                              isAvailable ? 'text-[#1B4332]' : 'text-[#8B6234]'
                            }`}
                          >
                            {unit.status}
                          </span>
                        </div>
                        <p className="text-xs text-[#5A6760] truncate">
                          Phân khu {unit.subdivision} · {unit.type} · {unit.lotSpec}
                        </p>
                        <p className="text-[11px] text-[#7A847E] truncate">{unit.viewType}</p>
                      </div>
                      <div className="text-right shrink-0 flex items-center gap-1.5">
                        <p className="font-mono-tabular text-xs font-bold text-[#15241F]">
                          {unit.price === '—' ? 'Liên hệ' : unit.price}
                        </p>
                        <ChevronRight className="w-4 h-4 text-[#8A948E]" aria-hidden="true" />
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Interactive Schematic Map */}
          <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-sm font-bold text-[#15241F]">Sơ đồ phân khu minh họa</span>
                <span className="text-xs text-[#6B766F] ml-2 font-mono-tabular">
                  {activeProject.scale}
                </span>
              </div>
              <div className="inline-flex items-center bg-[#EBE5D5] p-0.5 rounded-lg">
                <button
                  type="button"
                  onClick={() => setPinDisplayMode('planned')}
                  className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                    pinDisplayMode === 'planned'
                      ? 'bg-white text-[#15241F] shadow-xs'
                      : 'text-[#5A6760]'
                  }`}
                >
                  Diện tích phân khu
                </button>
                <button
                  type="button"
                  onClick={() => setPinDisplayMode('available')}
                  className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                    pinDisplayMode === 'available'
                      ? 'bg-white text-[#15241F] shadow-xs'
                      : 'text-[#5A6760]'
                  }`}
                >
                  Giỏ hàng mẫu
                </button>
              </div>
            </div>

            <SchematicProjectMap
              projectName={activeProject.name}
              units={projectUnits}
              filteredCount={filteredUnits.length}
              modeLabel={marketMode}
              subdivisionFilter={subdivisionFilter}
              onSelectSubdivision={setSubdivisionFilter}
              selectedUnit={selectedUnit}
              pinDisplayMode={pinDisplayMode}
              onOpenFullInventory={() => setAdminTab('inventory')}
              footerSlot={
                selectedUnit ? (
                  <div className="bg-white/95 backdrop-blur-xs border border-[#DFD8C5] rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-lg">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#15241F]">
                        <span className="font-mono-tabular text-[#1B4332] mr-2">
                          {selectedUnit.code}
                        </span>
                        {selectedUnit.type} · Phân khu {selectedUnit.subdivision}
                      </p>
                      <p className="text-xs text-[#5A6760] truncate">
                        {selectedUnit.lotSpec} · {selectedUnit.viewType}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        aria-label={`Đổi trạng thái mã căn ${selectedUnit.code}`}
                        value={selectedUnit.status}
                        onChange={(e) =>
                          void updateUnitStatus(selectedUnit.id, e.target.value as UnitStatus)
                        }
                        className="h-8 px-2.5 text-xs font-semibold bg-[#FAF8F2] border border-[#DDD6C3] rounded-lg"
                      >
                        <option value="Còn hàng">Còn hàng</option>
                        <option value="Đang giữ chỗ">Đang giữ chỗ</option>
                        <option value="Đã đặt cọc">Đã đặt cọc</option>
                        <option value="Đã bán">Đã bán</option>
                      </select>
                    </div>
                  </div>
                ) : null
              }
            />
          </div>
        </div>
      ) : (
        <div className="bg-white border border-[#E7E1CF] rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[#8B6234]">
                {activeProject.region} · {activeProject.province} · {activeProject.type}
              </p>
              <h2 className="font-display text-2xl font-bold text-[#15241F]">
                {activeProject.name}
              </h2>
              <p className="text-xs text-[#5A6760] flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#1B4332]" aria-hidden="true" />
                {activeProject.location}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedProjectId('vinhomes-my-lam')}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-[#1B4332] hover:bg-[#123124] cursor-pointer"
            >
              Về giỏ hàng mẫu Vinhomes Mỹ Lâm
            </button>
          </div>

          <p className="text-sm text-[#33413B] leading-relaxed">{activeProject.summary}</p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl bg-[#F4EFEA] p-3.5">
              <p className="text-[11px] text-[#5E6B64]">Chủ đầu tư</p>
              <p className="text-sm font-semibold text-[#15241F] mt-0.5">{activeProject.developer}</p>
            </div>
            <div className="rounded-xl bg-[#F4EFEA] p-3.5">
              <p className="text-[11px] text-[#5E6B64]">Quy mô</p>
              <p className="text-sm font-semibold text-[#15241F] mt-0.5 font-mono-tabular">
                {activeProject.scale}
              </p>
            </div>
            <div className="rounded-xl bg-[#F4EFEA] p-3.5">
              <p className="text-[11px] text-[#5E6B64]">Bảng hàng mẫu</p>
              <p className="text-sm font-semibold text-[#8B6234] mt-0.5">Chưa mở giỏ hàng</p>
            </div>
          </div>

          <ProjectInsights
            project={activeProject}
            showInternal={true}
            featuredUnits={internalData?.featuredUnits}
            projectNews={internalData?.projectNews}
            updatedDate={internalData?.updatedDate}
            sourceNote={internalData?.sourceNote}
            internalError={internalError}
          />

          <div className="text-xs text-[#5E6B64] flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#EFE9E1]">
            <span>{PARTNER_PROJECTS_SOURCE_NOTE}</span>
            <a
              href={activeProject.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-[#1B4332] hover:underline"
            >
              Mở trang nguồn
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      )}

      {projectUnits.length > 0 && (
        <div className="bg-white border border-[#E7E1CF] rounded-2xl p-5">
          <ProjectInsights
            project={activeProject}
            showInternal={true}
            featuredUnits={internalData?.featuredUnits}
            projectNews={internalData?.projectNews}
            updatedDate={internalData?.updatedDate}
            sourceNote={internalData?.sourceNote}
            internalError={internalError}
          />
        </div>
      )}

      {/* 46-Project Switcher Modal */}
      {projectPickerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Chọn dự án trong danh mục 46 dự án"
          onClick={() => setProjectPickerOpen(false)}
        >
          <div
            className="bg-white border border-[#E7E1CF] rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#15241F]">
                  Chọn dự án ({filteredCatalog.length}/{sortedProjects.length})
                </h3>
                <p className="text-[11px] text-[#6B766F]">
                  Gồm {PARTNER_PROJECTS.length} dự án công khai &amp;{' '}
                  {internalData?.memberProjects.length ?? 0} dự án chỉ thành viên · tìm không dấu
                </p>
              </div>
              <button
                type="button"
                aria-label="Đóng chọn dự án"
                onClick={() => setProjectPickerOpen(false)}
                className="p-1.5 rounded-lg text-[#5A6760] hover:bg-[#F5F2E8] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <input
              type="text"
              value={projectQuery}
              onChange={(e) => setProjectQuery(e.target.value)}
              placeholder="Tìm tên dự án, tỉnh/TP (không dấu vẫn ra)..."
              className="w-full h-10 px-3.5 text-sm bg-[#FAF8F2] border border-[#DFD8C5] rounded-xl focus:outline-none focus:border-[#1B4332]"
            />

            <div className="flex flex-wrap items-center gap-1.5">
              {REGIONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setProjectRegion(r)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    projectRegion === r
                      ? 'bg-[#1B4332] text-white'
                      : 'bg-[#F4EFEA] text-[#33413B] hover:bg-[#EAE2D9]'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>

            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {filteredCatalog.map((proj) => {
                const active = proj.id === selectedProjectId;
                const count = getUnitsForProject(units, proj.id).length;
                return (
                  <button
                    key={proj.id}
                    type="button"
                    onClick={() => {
                      setSelectedProjectId(proj.id);
                      setSubdivisionFilter('Tất cả');
                      setProjectPickerOpen(false);
                    }}
                    className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#EDF4F0] border-[#1B4332]'
                        : 'bg-[#FAF8F2] border-[#ECE6D5] hover:border-[#D4A373]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <p className="text-sm font-bold text-[#15241F] truncate">{proj.name}</p>
                        {proj.memberOnly && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#FEF3C7] text-[#92400E] shrink-0">
                            Chỉ thành viên
                          </span>
                        )}
                      </div>
                      <span
                        className={`text-[11px] font-semibold shrink-0 ${
                          count > 0 ? 'text-[#1B4332]' : 'text-[#6B766F]'
                        }`}
                      >
                        {count > 0 ? `Có giỏ hàng mẫu (${count})` : proj.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#5A6760] mt-1">
                      {proj.region} · {proj.province} · {proj.type}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
