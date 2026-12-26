import React, { memo, useCallback, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Building2,
  MapPin,
  Menu,
  MessageCircle,
  Moon,
  Phone,
  PhoneCall,
  RotateCcw,
  Search,
  SlidersHorizontal,
  ChevronDown,
  Sun,
  UserRound,
  X,
} from 'lucide-react';
import {
  PARTNER_PROJECTS,
  PARTNER_PROJECTS_SOURCE_NOTE,
  filterCatalogProjects,
  getDistinctProvinces,
  getSortedPartnerProjects,
  type CatalogProject,
  type DeveloperGroup,
  type ProjectRegion,
  type ProjectStatus,
  type ProjectType,
} from '../../data/partnerProjects';
import { usePublicSite } from '../../services/store';
import { usePublicTheme } from '../../hooks/usePublicTheme';
import { getRoleLabel, resolvePortalViewForRole } from '../../utils/realEstateLogic';
import { useModalBehavior } from '../../hooks/useModalBehavior';
import { ProjectDialog } from './ProjectDialog';
import { ProjectInsights } from '../shared/ProjectInsights';
import { ProjectWordmark } from './ProjectHeader';
import { QuickConsultModal } from './QuickConsultModal';
import './project.css';

const REGIONS: (ProjectRegion | 'Tất cả')[] = ['Tất cả', 'Miền Bắc', 'Miền Trung', 'Miền Nam'];
const PROJECT_TYPES: (ProjectType | 'Tất cả')[] = [
  'Tất cả',
  'Thấp tầng',
  'Cao tầng',
  'Đa loại hình',
  'Nghỉ dưỡng',
];
const PROJECT_STATUSES: (ProjectStatus | 'Tất cả')[] = [
  'Tất cả',
  'Đang mở bán',
  'Sắp mở bán',
  'Đang triển khai',
  'Đã bàn giao',
];
const DEVELOPER_GROUPS: (DeveloperGroup | 'Tất cả')[] = [
  'Tất cả',
  'Vinhomes',
  'Masterise Homes',
  'Sun Group',
  'CapitaLand & Đối tác',
  'Khác',
];

function getCleanHotline(raw: string): { display: string; digits: string } {
  const display = raw && /\d/.test(raw) ? raw.trim() : '0355 279 669';
  const digits = display.replace(/\D/g, '') || '0355279669';
  return { display, digits };
}

export const OtherProjectsView = memo(function OtherProjectsView() {
  const { siteConfig, navigate, activeRole } = usePublicSite();

  const filtersButton = useRef<HTMLButtonElement>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [region, setRegion] = useState<ProjectRegion | 'Tất cả'>('Tất cả');
  const [province, setProvince] = useState<string>('Tất cả');
  const [type, setType] = useState<ProjectType | 'Tất cả'>('Tất cả');
  const [status, setStatus] = useState<ProjectStatus | 'Tất cả'>('Tất cả');
  const [developerGroup, setDeveloperGroup] = useState<DeveloperGroup | 'Tất cả'>('Tất cả');
  const [selectedProject, setSelectedProject] = useState<CatalogProject | null>(null);

  const sortedAll = useMemo(() => getSortedPartnerProjects(PARTNER_PROJECTS), []);
  const provinces = useMemo(() => getDistinctProvinces(PARTNER_PROJECTS), []);

  const filteredProjects = useMemo(
    () =>
      filterCatalogProjects(sortedAll, {
        query,
        region,
        province,
        type,
        status,
        developerGroup,
      }),
    [sortedAll, query, region, province, type, status, developerGroup],
  );

  const advancedCount = [province, type, status, developerGroup].filter((value) => value !== 'Tất cả').length;
  const hasActiveFilters =
    query.trim().length > 0 ||
    region !== 'Tất cả' ||
    province !== 'Tất cả' ||
    type !== 'Tất cả' ||
    status !== 'Tất cả' ||
    developerGroup !== 'Tất cả';

  const handleClearFilters = () => {
    setQuery('');
    setRegion('Tất cả');
    setProvince('Tất cả');
    setType('Tất cả');
    setStatus('Tất cả');
    setDeveloperGroup('Tất cả');
  };

  const [consultTarget, setConsultTarget] = useState<{ interest: string; title: string } | null>(
    null,
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuDialogRef = useRef<HTMLDialogElement>(null);

  const closeDetail = useCallback(() => setSelectedProject(null), []);
  const closeConsult = useCallback(() => setConsultTarget(null), []);
  const closeMobileMenu = useCallback(() => menuDialogRef.current?.close(), []);

  useModalBehavior(mobileMenuOpen, closeMobileMenu);

  const handleRequestConsultation = (project: CatalogProject) => {
    setSelectedProject(null);
    setConsultTarget({
      interest: `Dự án ${project.name} (${project.province})`,
      title: project.name,
    });
  };

  const handleGeneralConsultation = () => {
    closeMobileMenu();
    setConsultTarget({ interest: 'Tư vấn danh mục dự án phân phối', title: 'Tư vấn chọn dự án phù hợp' });
  };

  const goToPortal = () => {
    closeMobileMenu();
    navigate(activeRole ? resolvePortalViewForRole(activeRole) : 'login');
  };

  const { display: hotlineDisplay, digits: hotlineDigits } = getCleanHotline(siteConfig.hotline);
  const { mode: themeMode, isNight, toggleDayNight } = usePublicTheme();
  const portalLinkLabel = activeRole ? getRoleLabel(activeRole) : 'Đăng nhập';

  return (
    <div
      className="ml-project min-h-screen flex flex-col text-[#17221E] overflow-x-clip"
      data-public-theme={isNight ? 'dark' : 'light'}
    >
      {/* Unified Deep-Emerald Editorial Header */}
      <header className="ml-header">
        <div className="ml-header-inner">
          <ProjectWordmark onClick={() => navigate('public')} />

          <nav aria-label="Điều hướng danh mục dự án" className="ml-nav">
            <button type="button" onClick={() => navigate('public')}>
              Vinhomes Mỹ Lâm
            </button>
            <span aria-current="page">Dự án khác</span>
            <button type="button" onClick={goToPortal}>
              {portalLinkLabel}
            </button>
          </nav>

          <div className="ml-shortcuts">
            <button
              type="button"
              data-night={isNight}
              onClick={toggleDayNight}
              aria-label={isNight ? 'Chuyển sang Ban ngày' : 'Chuyển sang Ban đêm'}
              className="ml-theme-toggle"
            >
              {isNight ? <Moon size={14} aria-hidden="true" /> : <Sun size={14} aria-hidden="true" />}
              <span className="ml-theme-label">{isNight ? 'Đêm' : 'Ngày'}</span>
              {themeMode === 'auto' && <span className="ml-theme-auto-dot hidden sm:inline">Auto</span>}
            </button>
            <a href={`tel:${hotlineDigits}`} className="ml-hotline">
              <Phone size={16} aria-hidden="true" />
              {hotlineDisplay}
            </a>
            <button
              type="button"
              onClick={handleGeneralConsultation}
              className="ml-header-cta"
            >
              Đăng ký tư vấn
              <ArrowUpRight size={17} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="ml-account"
              aria-label={portalLinkLabel}
              title={portalLinkLabel}
              onClick={goToPortal}
            >
              <UserRound size={20} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                menuDialogRef.current?.showModal();
                setMobileMenuOpen(true);
              }}
              aria-label="Mở menu"
              aria-haspopup="dialog"
              aria-expanded={mobileMenuOpen}
              aria-controls="projects-mobile-menu"
              className="ml-menu-button"
            >
              <Menu size={24} aria-hidden="true" />
            </button>
          </div>
        </div>

        <dialog
          ref={menuDialogRef}
          id="projects-mobile-menu"
          className="ml-menu"
          aria-label="Menu danh mục dự án"
          onClose={() => setMobileMenuOpen(false)}
          onClick={(e) => {
            if (e.target === e.currentTarget) closeMobileMenu();
          }}
        >
          <div className="ml-menu-inner">
            <div className="ml-menu-heading">
              <span>Vinhomes Mỹ Lâm</span>
              <button aria-label="Đóng menu" type="button" onClick={closeMobileMenu}>
                <X aria-hidden="true" />
              </button>
            </div>
            <nav aria-label="Điều hướng danh mục dự án">
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  closeMobileMenu();
                  navigate('public');
                }}
              >
                Vinhomes Mỹ Lâm <ArrowUpRight size={16} aria-hidden="true" />
              </a>
              <a
                href="/du-an"
                aria-current="page"
                onClick={(e) => {
                  e.preventDefault();
                  closeMobileMenu();
                }}
              >
                Dự án khác (đang xem) <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            </nav>
            <button type="button" onClick={handleGeneralConsultation}>
              Đăng ký tư vấn
            </button>
            <button type="button" onClick={goToPortal}>
              {portalLinkLabel}
            </button>
            <a href={`tel:${hotlineDigits}`}>Hotline {hotlineDisplay}</a>
            <a href={`https://zalo.me/${hotlineDigits}`} target="_blank" rel="noopener noreferrer">
              Liên hệ qua Zalo
            </a>
          </div>
        </dialog>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-5 sm:px-6 lg:px-10 py-6 lg:py-14 space-y-4 lg:space-y-8">
        {/* Breadcrumbs + Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 md:gap-4">
          <div className="space-y-2.5">
            <nav aria-label="Đường dẫn trang" className="flex flex-wrap items-center gap-2 text-xs text-[#52605A]">
              <button
                type="button"
                onClick={() => navigate('public')}
                className="inline-flex items-center gap-1.5 font-semibold text-[#1B4332] hover:underline underline-offset-4 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Vinhomes Mỹ Lâm
              </button>
              <span aria-hidden="true" className="text-[#9AA8A1]">/</span>
              <span aria-current="page" className="font-medium text-[#52605A]">
                Danh mục dự án phân phối
              </span>
            </nav>
            <h1 className="font-display text-3xl lg:text-5xl font-semibold text-[#12201C] text-balance leading-[1.1]">
              Danh mục dự án phân phối
            </h1>
            <p className="text-sm text-[#45544E] max-w-2xl">
              Tìm theo tên hoặc địa điểm, có thể nhập không dấu.
            </p>
          </div>

          <div
            className="text-xs font-medium text-[#52605A] md:bg-white md:border md:border-[#DFD7CC] md:rounded-xl md:px-4 md:py-2.5 md:shadow-xs self-start md:self-auto md:shrink-0"
            role="status"
            data-testid="other-projects-count"
          >
            Hiển thị{' '}
            <strong className="font-mono-tabular text-sm text-[#1B4332]">
              {filteredProjects.length}
            </strong>{' '}
            / <span className="font-mono-tabular">{PARTNER_PROJECTS.length}</span> dự án
          </div>
        </div>

        {/* Multi-Facet Search & Filter Bar */}
        <section
          aria-label="Lọc danh mục dự án"
          className="ml-catalog-filter bg-white border border-[#DFD7CC] rounded-2xl p-3 sm:p-5 space-y-3"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            <div className="lg:col-span-5 relative">
              <Search
                className="w-4 h-4 text-[#53665D] absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Tìm kiếm dự án không dấu"
                placeholder="Tên dự án hoặc địa điểm"
                className="w-full h-11 pl-10 pr-3.5 text-sm bg-[#F9F6F2] border border-[#DBD3C8] rounded-xl focus:outline-none focus:border-[#1B4332]"
              />
            </div>

            <div className="ml-regions lg:col-span-7 grid grid-cols-4 sm:flex items-center gap-1 sm:gap-2" role="group" aria-label="Khu vực">
              {REGIONS.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={region === item}
                  onClick={() => setRegion(item)}
                  className={`px-0.5 sm:px-3.5 min-h-11 text-xs font-semibold rounded-xl transition-colors cursor-pointer ${
                    region === item
                      ? 'text-white'
                      : 'bg-[#F4EFEA] text-[#33413B] hover:bg-[#EAE2D9]'
                  }`}
                  style={region === item ? { backgroundColor: 'var(--accent-primary)' } : undefined}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-[#e6ece5] pt-2 lg:hidden">
            <button
              className="flex items-center gap-2 min-h-11 text-sm font-semibold text-[#0c4333]"
              type="button"
              ref={filtersButton}
              aria-expanded={filtersOpen}
              aria-controls="project-filters"
              onClick={() => setFiltersOpen((open) => !open)}
            >
              <SlidersHorizontal size={16} aria-hidden="true" />
              Bộ lọc nâng cao{advancedCount > 0 && ` (${advancedCount})`}
              <ChevronDown size={16} aria-hidden="true" className={filtersOpen ? 'rotate-180' : ''} />
            </button>
            {hasActiveFilters && (
              <button type="button" className="min-h-11 text-xs font-semibold text-[#805c29]" onClick={handleClearFilters}>
                Xóa lọc
              </button>
            )}
          </div>
          <div
            id="project-filters"
            className={`${filtersOpen ? 'grid' : 'hidden'} lg:grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 lg:pt-3 lg:border-t border-[#EEE8E0]`}
          >
            <div>
              <label htmlFor="proj-province" className="block text-[11px] font-semibold text-[#52605A] mb-1">
                Tỉnh / Thành phố
              </label>
              <select
                id="proj-province"
                value={province}
                onChange={(e) => setProvince(e.target.value)}
                className="w-full h-10 px-3 text-xs font-medium bg-[#F9F6F2] border border-[#DBD3C8] rounded-xl focus:outline-none focus:border-[#1B4332]"
              >
                <option value="Tất cả">Tất cả tỉnh/TP</option>
                {provinces.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="proj-type" className="block text-[11px] font-semibold text-[#52605A] mb-1">
                Loại hình
              </label>
              <select
                id="proj-type"
                value={type}
                onChange={(e) => setType(e.target.value as ProjectType | 'Tất cả')}
                className="w-full h-10 px-3 text-xs font-medium bg-[#F9F6F2] border border-[#DBD3C8] rounded-xl focus:outline-none focus:border-[#1B4332]"
              >
                {PROJECT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t === 'Tất cả' ? 'Tất cả loại hình' : t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="proj-status" className="block text-[11px] font-semibold text-[#52605A] mb-1">
                Tình trạng
              </label>
              <select
                id="proj-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ProjectStatus | 'Tất cả')}
                className="w-full h-10 px-3 text-xs font-medium bg-[#F9F6F2] border border-[#DBD3C8] rounded-xl focus:outline-none focus:border-[#1B4332]"
              >
                {PROJECT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st === 'Tất cả' ? 'Tất cả tình trạng' : st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="proj-dev" className="block text-[11px] font-semibold text-[#52605A] mb-1">
                Nhóm chủ đầu tư
              </label>
              <select
                id="proj-dev"
                value={developerGroup}
                onChange={(e) => setDeveloperGroup(e.target.value as DeveloperGroup | 'Tất cả')}
                className="w-full h-10 px-3 text-xs font-medium bg-[#F9F6F2] border border-[#DBD3C8] rounded-xl focus:outline-none focus:border-[#1B4332]"
              >
                {DEVELOPER_GROUPS.map((dev) => (
                  <option key={dev} value={dev}>
                    {dev === 'Tất cả' ? 'Tất cả chủ đầu tư' : dev}
                  </option>
                ))}
              </select>
            </div>

            <div className="hidden lg:flex items-end">
              <button
                type="button"
                onClick={handleClearFilters}
                disabled={!hasActiveFilters}
                className="w-full h-10 px-3 inline-flex items-center justify-center gap-1.5 text-xs font-semibold rounded-xl border border-[#DBD3C8] bg-[#F4EFEA] text-[#17221E] hover:bg-[#EAE2D9] disabled:opacity-45 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Xóa bộ lọc
              </button>
            </div>
            <button
              type="button"
              className="lg:hidden bg-[#113d33] text-sm text-white min-h-11 rounded-xl sm:col-span-2"
              onClick={() => {
                setFiltersOpen(false);
                filtersButton.current?.focus();
              }}
            >
              Xem kết quả ({filteredProjects.length})
            </button>
          </div>
        </section>

        {/* Active Filter Chips for quick one-tap removal */}
        {hasActiveFilters && (
          <div className="flex flex-wrap items-center gap-2" aria-label="Bộ lọc đang áp dụng">
            <span className="text-xs font-medium text-[#52605A]">Đang lọc:</span>
            {query.trim() && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-[#D4DCD7] text-xs font-medium text-[#17221E] hover:border-[#1B4332] cursor-pointer"
              >
                Từ khóa: “{query.trim()}”
                <X className="w-3 h-3 text-[#52605A]" aria-hidden="true" />
              </button>
            )}
            {region !== 'Tất cả' && (
              <button
                type="button"
                onClick={() => setRegion('Tất cả')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EDF4F0] border border-[#C7D9CF] text-xs font-semibold text-[#1B4332] hover:bg-[#E0ECE5] cursor-pointer"
              >
                {region}
                <X className="w-3 h-3" aria-hidden="true" />
              </button>
            )}
            {province !== 'Tất cả' && (
              <button
                type="button"
                onClick={() => setProvince('Tất cả')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-[#D4DCD7] text-xs font-medium text-[#17221E] hover:border-[#1B4332] cursor-pointer"
              >
                {province}
                <X className="w-3 h-3 text-[#52605A]" aria-hidden="true" />
              </button>
            )}
            {type !== 'Tất cả' && (
              <button
                type="button"
                onClick={() => setType('Tất cả')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-[#D4DCD7] text-xs font-medium text-[#17221E] hover:border-[#1B4332] cursor-pointer"
              >
                {type}
                <X className="w-3 h-3 text-[#52605A]" aria-hidden="true" />
              </button>
            )}
            {status !== 'Tất cả' && (
              <button
                type="button"
                onClick={() => setStatus('Tất cả')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-[#D4DCD7] text-xs font-medium text-[#17221E] hover:border-[#1B4332] cursor-pointer"
              >
                {status}
                <X className="w-3 h-3 text-[#52605A]" aria-hidden="true" />
              </button>
            )}
            {developerGroup !== 'Tất cả' && (
              <button
                type="button"
                onClick={() => setDeveloperGroup('Tất cả')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-[#D4DCD7] text-xs font-medium text-[#17221E] hover:border-[#1B4332] cursor-pointer"
              >
                {developerGroup}
                <X className="w-3 h-3 text-[#52605A]" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={handleClearFilters}
              className="text-xs font-semibold text-[#805C29] hover:underline underline-offset-4 ml-1 cursor-pointer"
            >
              Xóa tất cả
            </button>
          </div>
        )}

        {/* Project Cards Grid */}
        {filteredProjects.length === 0 ? (
          <div className="bg-white border border-[#DFD7CC] rounded-2xl p-10 text-center space-y-3">
            <p className="text-base font-semibold text-[#12201C]">
              Không tìm thấy dự án khớp bộ lọc hiện tại
            </p>
            <p className="text-xs text-[#52605A]">
              Thử xóa bộ lọc hoặc nhập từ khóa ngắn hơn (ví dụ: &ldquo;my lam&rdquo;, &ldquo;ocean
              park&rdquo;, &ldquo;da nang&rdquo;).
            </p>
            <button
              type="button"
              onClick={handleClearFilters}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-lg cursor-pointer"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              Xóa bộ lọc
            </button>
          </div>
        ) : (
          <div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
            data-testid="other-projects-grid"
          >
            {filteredProjects.map((project) => (
              <article
                key={project.id}
                className="ml-card bg-white border border-[#E4DFD6] hover:border-[#1B4332] rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                    <span className="text-[#8B6234]">
                      {project.region} · {project.province}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md ${
                        project.hasInventory
                          ? 'bg-[#EDF4F0] text-[#1B4332]'
                          : 'bg-[#F4EFEA] text-[#45544E]'
                      }`}
                    >
                      {project.hasInventory ? 'Có giỏ hàng mẫu' : project.status}
                    </span>
                  </div>

                  <div>
                    <h2 className="text-lg font-bold text-[#12201C] leading-snug">
                      {project.name}
                    </h2>
                    <p className="text-xs text-[#52605A] mt-1 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#8B6234] shrink-0" aria-hidden="true" />
                      <span className="truncate">{project.location}</span>
                    </p>
                  </div>

                  <p className="text-xs text-[#45544E] leading-relaxed line-clamp-3">
                    {project.summary}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#52605A] pt-1">
                    <span className="font-semibold text-[#17221E]">{project.type}</span>
                    <span aria-hidden="true">·</span>
                    <span>{project.developer}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">{project.scale}</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#EEE8E0] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedProject(project)}
                    className="text-xs font-semibold text-[#1B4332] hover:underline underline-offset-4 cursor-pointer"
                  >
                    Xem chi tiết →
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRequestConsultation(project)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  >
                    Đăng ký tư vấn
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        <p className="text-xs text-[#5E6B64] leading-relaxed border-t border-[#DFD7CC] pt-6">
          {PARTNER_PROJECTS_SOURCE_NOTE}
        </p>
      </main>

      {/* Project Detail Modal */}
      {selectedProject && (
        <ProjectDialog
          className="bg-[#0D1915]/60 flex items-center justify-center p-4"
          aria-label={`Chi tiết dự án ${selectedProject.name}`}
          onDismiss={closeDetail}
        >
          <div
            className="bg-white border border-[#DFD7CC] rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[#8B6234]">
                  {selectedProject.region} · {selectedProject.province} · {selectedProject.type}
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#12201C]">
                  {selectedProject.name}
                </h2>
                <p className="text-xs text-[#52605A] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#1B4332]" aria-hidden="true" />
                  {selectedProject.location}
                </p>
              </div>
              <button
                type="button"
                aria-label="Đóng chi tiết dự án"
                onClick={() => setSelectedProject(null)}
                className="p-2 rounded-lg text-[#52605A] hover:bg-[#F4EFEA] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-xl bg-[#F4EFEA] p-3.5">
                <p className="text-[11px] text-[#5E6B64]">Chủ đầu tư</p>
                <p className="text-sm font-semibold text-[#12201C] mt-0.5">
                  {selectedProject.developer}
                </p>
              </div>
              <div className="rounded-xl bg-[#F4EFEA] p-3.5">
                <p className="text-[11px] text-[#5E6B64]">Quy mô</p>
                <p className="text-sm font-semibold text-[#12201C] mt-0.5 font-mono-tabular">
                  {selectedProject.scale}
                </p>
              </div>
              <div className="rounded-xl bg-[#F4EFEA] p-3.5">
                <p className="text-[11px] text-[#5E6B64]">Tình trạng</p>
                <p className="text-sm font-semibold text-[#1B4332] mt-0.5">
                  {selectedProject.status}
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-bold text-[#12201C] flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#1B4332]" aria-hidden="true" />
                Tổng quan dự án
              </h3>
              <p className="text-sm text-[#33413B] leading-relaxed">{selectedProject.summary}</p>
              <ul className="space-y-2 pt-1">
                {selectedProject.highlights.map((item, idx) => (
                  <li key={item} className="text-xs text-[#45544E] flex items-start gap-2.5">
                    <span className="font-mono-tabular font-semibold text-[#8B6234]">
                      0{idx + 1}.
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <ProjectInsights project={selectedProject} showInternal={false} />

            <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[#EEE8E0]">
              <button
                type="button"
                onClick={() => handleRequestConsultation(selectedProject)}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-white cursor-pointer"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                Đăng ký tư vấn dự án này
              </button>
              <a
                href={`tel:${hotlineDigits}`}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#F4EFEA] text-[#12201C] hover:bg-[#EAE2D9] font-mono-tabular"
              >
                <PhoneCall className="w-3.5 h-3.5 text-[#1B4332]" aria-hidden="true" />
                Gọi {hotlineDisplay}
              </a>
              <a
                href={`https://zalo.me/${hotlineDigits}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold border border-[#DBD3C8] text-[#12201C] hover:bg-[#F9F6F2]"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#1B4332]" aria-hidden="true" />
                Chat Zalo
              </a>
              {selectedProject.id === 'vinhomes-my-lam' && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedProject(null);
                    navigate('public');
                  }}
                  className="ml-auto text-xs font-semibold text-[#1B4332] hover:underline cursor-pointer"
                >
                  Xem trang giới thiệu →
                </button>
              )}
            </div>

            <div className="text-[11px] text-[#5E6B64] flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#F0EBE4]">
              <span>
                Nguồn: tổng quan ssmneo.vn (đọc ngày {selectedProject.sourceDate}).
              </span>
              <a
                href={selectedProject.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#1B4332] hover:underline"
              >
                Trang nguồn ssmneo.vn
                <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
              </a>
            </div>
          </div>
        </ProjectDialog>
      )}

      <QuickConsultModal
        interest={consultTarget?.interest ?? null}
        title={consultTarget?.title ?? ''}
        hotlineDisplay={hotlineDisplay}
        hotlineDigits={hotlineDigits}
        onClose={closeConsult}
      />

      {/* Mobile contact bar and desktop shortcuts (unified with main landing page) */}
      <div
        role="region"
        className="ml-contact fixed bottom-0 inset-x-0 z-40 flex items-center justify-center gap-2 bg-white border-t border-[#DFD7CC] p-3 pb-[calc(.75rem+env(safe-area-inset-bottom))] sm:inset-x-auto sm:right-5 sm:bottom-5 sm:flex-col sm:items-end sm:p-0 sm:border-0 sm:bg-transparent"
        aria-label="Liên hệ nhanh Zalo và điện thoại"
      >
        <button
          type="button"
          onClick={handleGeneralConsultation}
          className="sm:hidden flex-1 text-center py-3 rounded-full bg-[#F2DEB9] text-[#143C32] font-semibold text-sm cursor-pointer"
        >
          Nhận tư vấn
        </button>
        <a
          href={`https://zalo.me/${hotlineDigits}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Chat Zalo ${hotlineDisplay}`}
          className="h-11 px-3.5 rounded-full bg-white border border-[#D4A373] text-[#1B4332] shadow-md hover:bg-[#F9F6F2] inline-flex items-center gap-2 text-xs font-bold transition-colors"
        >
          <MessageCircle className="w-4 h-4 text-[#1B4332]" aria-hidden="true" />
          <span>Zalo</span>
        </a>
        <a
          href={`tel:${hotlineDigits}`}
          aria-label={`Gọi hotline ${hotlineDisplay}`}
          className="h-11 px-3.5 rounded-full text-white shadow-md inline-flex items-center gap-2 text-xs font-bold transition-opacity hover:opacity-95"
          style={{ backgroundColor: 'var(--accent-primary)' }}
        >
          <PhoneCall className="w-4 h-4 text-[#D4A373]" aria-hidden="true" />
          <span className="font-mono-tabular">Gọi</span>
        </a>
      </div>
    </div>
  );
});
