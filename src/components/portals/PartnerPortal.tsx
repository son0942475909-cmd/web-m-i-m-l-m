import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Award,
  Building2,
  CheckCircle2,
  ChevronDown,
  Clock,
  ExternalLink,
  Handshake,
  LayoutGrid,
  LogOut,
  Map,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Tag,
  Trash2,
  Users,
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
import { useSpringTown, type ListingMutationPayload } from '../../services/store';
import type {
  ListingApprovalStatus,
  ListingCategory,
  PartnerTab,
  PropertyListing,
  SubdivisionId,
  UnitStatus,
} from '../../types/realEstate';
import {
  calculatePartnerStats,
  filterUnits,
  validatePartnerReferralInput,
} from '../../utils/realEstateLogic';
import { ListingEditorModal } from '../shared/ListingEditorModal';
import { ProjectInsights } from '../shared/ProjectInsights';
import { SchematicProjectMap } from '../shared/SchematicProjectMap';

const REFERRAL_STATUS_STYLES: Record<string, string> = {
  'Mới gửi': 'bg-[#F3F4F6] text-[#374151]',
  'Đã xác nhận': 'bg-[#EDF4F0] text-[#1B4332]',
  'Đang chăm sóc': 'bg-[#FEF7E6] text-[#9A5B13]',
  'Đã đặt cọc': 'bg-[#EFF6FF] text-[#1D4ED8]',
  'Đã chốt': 'bg-[#1B4332] text-white',
};

const PARTNER_LISTING_STATUS_STYLES: Record<ListingApprovalStatus, string> = {
  'Chờ duyệt': 'bg-[#FEF3C7] text-[#92400E] border border-[#F5D688]',
  'Đã duyệt': 'bg-[#EDF4F0] text-[#1B4332] border border-[#BFE0D0]',
  'Từ chối': 'bg-[#FEE2E2] text-[#B91C1C] border border-[#F5B5B5]',
};

const DEFAULT_INTEREST_SUGGESTIONS = [
  'Phân khu A · Biệt thự song lập',
  'Phân khu A · Biệt thự đơn lập',
  'Phân khu B · Biệt thự trong rừng',
  'Phân khu C · Dinh thự VIP',
  'Phân khu D · Liền kề',
];

const REGIONS: (ProjectRegion | 'Tất cả')[] = ['Tất cả', 'Miền Bắc', 'Miền Trung', 'Miền Nam'];

export function PartnerPortal() {
  const {
    currentProfile,
    partnerTab,
    setPartnerTab,
    units,
    partnerReferrals,
    submitPartnerReferral,
    listings,
    addListing,
    updateListing,
    deleteListing,
    navigate,
    logout,
    pagination,
    loadMoreCollection,
  } = useSpringTown();

  // Layer 13: Fetch internal-only projects (15 member projects + featured units + news) from server
  const [internalData, setInternalData] = useState<InternalProjectsPayload | null>(null);
  const [internalError, setInternalError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void fetchInternalProjects('partner').then((res) => {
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

  // Shared active project across "Dự án" and "Giỏ hàng phân phối" tabs (46 public + 15 member-only)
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

  // Partner "Dự án" tab state
  const [mapUnitFilter, setMapUnitFilter] = useState<'available' | 'all'>('all');
  const [mapSubdivisionFilter, setMapSubdivisionFilter] = useState<SubdivisionId | 'Tất cả'>(
    'Tất cả',
  );
  const [mapUnitSearch, setMapUnitSearch] = useState('');
  const [selectedMapUnitId, setSelectedMapUnitId] = useState<string>(units[0]?.id ?? '');
  const [mapPinMode, setMapPinMode] = useState<'planned' | 'available'>('planned');

  // Inventory filters
  const [unitQuery, setUnitQuery] = useState('');
  const [unitSub, setUnitSub] = useState<SubdivisionId | 'ALL'>('ALL');
  const [unitStatus, setUnitStatus] = useState<UnitStatus | 'ALL'>('ALL');

  // Referral registration form
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [unitCode, setUnitCode] = useState('');
  const [interest, setInterest] = useState(DEFAULT_INTEREST_SUGGESTIONS[0]);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  // Partner listings filters & editor modal
  const [listingCatFilter, setListingCatFilter] = useState<ListingCategory | 'Tất cả'>('Tất cả');
  const [listingStatusFilter, setListingStatusFilter] = useState<ListingApprovalStatus | 'Tất cả'>(
    'Tất cả',
  );
  const [listingEditorOpen, setListingEditorOpen] = useState(false);
  const [editingListing, setEditingListing] = useState<PropertyListing | null>(null);
  const [listingNotice, setListingNotice] = useState<string | null>(null);

  // Commission calculator — rate intentionally blank until real policy is issued
  const [calcRateStr, setCalcRateStr] = useState('');
  const [calcValueBillion, setCalcValueBillion] = useState('18');

  const activeProject =
    sortedProjects.find((p) => p.id === selectedProjectId) ?? sortedProjects[0];

  const projectUnits = useMemo(
    () => getUnitsForProject(units, activeProject.id),
    [units, activeProject.id],
  );

  const filteredMapUnits = useMemo(() => {
    const q = mapUnitSearch.trim().toLowerCase();
    return projectUnits.filter((u) => {
      if (mapUnitFilter === 'available' && u.status !== 'Còn hàng') return false;
      if (mapSubdivisionFilter !== 'Tất cả' && u.subdivision !== mapSubdivisionFilter) return false;
      if (
        q &&
        !u.code.toLowerCase().includes(q) &&
        !u.type.toLowerCase().includes(q) &&
        !u.viewType.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [projectUnits, mapUnitFilter, mapSubdivisionFilter, mapUnitSearch]);

  const selectedMapUnit =
    filteredMapUnits.find((u) => u.id === selectedMapUnitId) ?? filteredMapUnits[0] ?? null;

  const filteredCatalogProjects = useMemo(
    () =>
      filterCatalogProjects(sortedProjects, {
        query: projectQuery,
        region: projectRegion,
      }),
    [sortedProjects, projectQuery, projectRegion],
  );

  const isDemoPartner = Boolean(currentProfile?.isDemo);
  const partnerUid = currentProfile?.uid || (isDemoPartner ? 'partner-demo-1' : '');
  const myReferrals = useMemo(() => {
    return partnerReferrals.filter(
      (r) =>
        (partnerUid.length > 0 && r.partnerUid === partnerUid) ||
        (isDemoPartner && r.partnerUid === 'partner-demo-1'),
    );
  }, [partnerReferrals, partnerUid, isDemoPartner]);

  const myListings = useMemo(() => {
    return listings.filter(
      (l) =>
        l.authorUid === partnerUid ||
        (currentProfile?.isDemo && l.authorUid === 'partner-demo-1'),
    );
  }, [listings, partnerUid, currentProfile?.isDemo]);

  const filteredPartnerListings = useMemo(() => {
    return myListings.filter((item) => {
      if (listingCatFilter !== 'Tất cả' && item.category !== listingCatFilter) return false;
      if (listingStatusFilter !== 'Tất cả' && item.approvalStatus !== listingStatusFilter) {
        return false;
      }
      return true;
    });
  }, [myListings, listingCatFilter, listingStatusFilter]);

  const handleSavePartnerListing = async (payload: ListingMutationPayload) => {
    if (editingListing) {
      await updateListing(editingListing.id, payload);
      setListingNotice(
        `Đã cập nhật bài viết ${payload.unitCode} và gửi lại cho Quản trị viên (Admin) phê duyệt.`,
      );
    } else {
      await addListing(payload);
      setListingNotice(
        `Đã gửi bài đăng mới ${payload.unitCode} tới Quản trị viên (Admin) kiểm duyệt.`,
      );
    }
  };

  const stats = useMemo(() => calculatePartnerStats(myReferrals), [myReferrals]);

  const filteredInventoryUnits = useMemo(
    () =>
      filterUnits(projectUnits, {
        subdivision: unitSub,
        status: unitStatus,
        query: unitQuery,
      }),
    [projectUnits, unitSub, unitStatus, unitQuery],
  );

  // Bidirectional helpers between "Dự án", "Giỏ hàng phân phối", and "Khách hàng giới thiệu"
  const handleSelectProject = (projectId: string) => {
    setSelectedProjectId(projectId);
    setMapSubdivisionFilter('Tất cả');
    setMapUnitSearch('');
    setUnitSub('ALL');
    setUnitQuery('');
    setProjectPickerOpen(false);
  };

  const handleOpenUnitInInventory = (code: string) => {
    setUnitQuery(code);
    setUnitSub('ALL');
    setUnitStatus('ALL');
    setPartnerTab('inventory');
  };

  const handleOpenProjectInventory = () => {
    setUnitQuery('');
    setUnitSub('ALL');
    setUnitStatus('ALL');
    setPartnerTab('inventory');
  };

  const handleViewUnitOnMap = (unitId: string, subdivision: SubdivisionId) => {
    setSelectedMapUnitId(unitId);
    setMapSubdivisionFilter(subdivision);
    setMapUnitFilter('all');
    setMapUnitSearch('');
    setPartnerTab('projects');
  };

  const handleHoldForCustomer = (code: string, type: string, subdivision: SubdivisionId) => {
    setUnitCode(code);
    setInterest(`Phân khu ${subdivision} · ${type} (${activeProject.name})`);
    setFormErrors({});
    setFormSuccess(null);
    setPartnerTab('referrals');
  };

  const handleReferProjectInterest = (projectName: string) => {
    setUnitCode('');
    setInterest(`Dự án ${projectName}`);
    setFormErrors({});
    setFormSuccess(null);
    setPartnerTab('referrals');
  };

  const handleReferralSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormSuccess(null);
    const check = validatePartnerReferralInput({
      customerName,
      customerPhone,
      unitCode,
      interest,
    });
    if (!check.valid) {
      setFormErrors(check.errors);
      return;
    }
    setFormErrors({});
    await submitPartnerReferral({
      customerName,
      customerPhone,
      unitCode,
      interest,
    });
    setCustomerName('');
    setCustomerPhone('');
    setUnitCode('');
    setFormSuccess(
      'Đã ghi nhận khách hàng giới thiệu và đồng bộ trực tiếp về phòng kinh doanh Vinhomes Mỹ Lâm.',
    );
  };

  const parsedBillion = Math.max(0, Number.parseFloat(calcValueBillion) || 0);
  const parsedRate = Number.parseFloat(calcRateStr.replace(',', '.'));
  const hasValidCalcRate = Number.isFinite(parsedRate) && parsedRate > 0 && parsedRate <= 25;
  const estimatedCommissionMillion = hasValidCalcRate
    ? Math.round(parsedBillion * 1000 * (parsedRate / 100))
    : null;

  const navItems: {
    id: PartnerTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'overview', label: 'Tổng quan đại lý', icon: LayoutGrid },
    { id: 'projects', label: 'Dự án', icon: Map, badge: sortedProjects.length },
    {
      id: 'inventory',
      label: 'Giỏ hàng phân phối',
      icon: Building2,
      badge: projectUnits.filter((u) => u.status === 'Còn hàng').length,
    },
    { id: 'referrals', label: 'Khách hàng giới thiệu', icon: Users, badge: myReferrals.length },
    { id: 'listings', label: 'Đăng tin & Bài đăng', icon: Tag, badge: myListings.length },
    { id: 'commission', label: 'Chính sách & Hoa hồng', icon: Award },
  ];

  return (
    <div className="min-h-screen bg-[#F4EFEA] text-[#17221E] flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#DFD7CC]">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#1B4332] text-[#D4A373] text-xs font-bold flex items-center justify-center shrink-0">
              ML
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-sm font-bold tracking-[0.1em] text-[#12201C] truncate">
                  VINHOMES MỸ LÂM · ĐỐI TÁC
                </p>
                <span className="hidden md:inline-block text-[11px] font-mono-tabular font-semibold px-2 py-0.5 rounded bg-[#FAF3E6] text-[#8A6122] border border-[#EBD6B0]">
                  {currentProfile?.partnerCode || 'ML-F1-008'}
                </span>
              </div>
              <p className="text-[11px] text-[#52605A] truncate">
                {currentProfile?.displayName || 'Đối tác mẫu 1'} ·{' '}
                {currentProfile?.agencyName || 'Đại lý F1 mẫu'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate('public')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8CFC3] bg-white text-xs font-medium text-[#2B3A34] hover:bg-[#F4EFEA] cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Xem trang web</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('login')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8CFC3] bg-white text-xs font-medium text-[#2B3A34] hover:bg-[#F4EFEA] cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Đổi vai trò</span>
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Đăng xuất</span>
            </button>
          </div>
        </div>

        {/* Sub-navigation tabs */}
        <div className="max-w-7xl mx-auto px-6 lg:px-10 border-t border-[#EFE9E1] flex items-center gap-1 overflow-x-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = partnerTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`partner-tab-${item.id}`}
                onClick={() => setPartnerTab(item.id)}
                className={`inline-flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'border-[#1B4332] text-[#1B4332]'
                    : 'border-transparent text-[#52605A] hover:text-[#12201C]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                {item.label}
                {typeof item.badge === 'number' && (
                  <span className="px-1.5 py-0.5 rounded bg-[#EFE9E1] text-[#12201C] font-mono-tabular text-[11px]">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 lg:px-10 py-8 space-y-6">
        {/* TAB 1: Partner Overview */}
        {partnerTab === 'overview' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#8B6234]">
                  Cổng đối tác phân phối F1 · Vinhomes Mỹ Lâm
                </p>
                <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#12201C] mt-1">
                  {currentProfile?.agencyName || 'Đại lý F1 mẫu'}
                </h1>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setPartnerTab('projects')}
                  className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg text-xs font-semibold text-[#12201C] bg-white border border-[#D8CFC3] hover:bg-[#FAF7F3] cursor-pointer"
                >
                  <Map className="w-4 h-4 text-[#1B4332]" aria-hidden="true" />
                  Xem sơ đồ dự án
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPartnerTab('listings');
                    setEditingListing(null);
                    setListingEditorOpen(true);
                  }}
                  className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg text-xs font-semibold text-[#12201C] bg-white border border-[#D8CFC3] hover:bg-[#FAF7F3] cursor-pointer"
                >
                  <Tag className="w-4 h-4 text-[#1B4332]" aria-hidden="true" />
                  Đăng tin mới
                </button>
                <button
                  type="button"
                  onClick={() => setPartnerTab('referrals')}
                  className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg text-xs font-semibold text-white cursor-pointer"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  Đăng ký khách giới thiệu
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-[#DFD7CC] rounded-xl p-5">
                <p className="text-xs text-[#52605A]">Khách đã giới thiệu</p>
                <p className="font-display text-3xl font-semibold text-[#12201C] mt-1 font-mono-tabular">
                  {stats.totalReferrals}
                </p>
                <p className="text-xs text-[#52605A] mt-1">Ghi nhận bảo vệ nguồn 30 ngày</p>
              </div>
              <div className="bg-white border border-[#DFD7CC] rounded-xl p-5">
                <p className="text-xs text-[#52605A]">Đang chăm sóc</p>
                <p className="font-display text-3xl font-semibold text-[#9A5B13] mt-1 font-mono-tabular">
                  {stats.activeCareCount}
                </p>
                <p className="text-xs text-[#52605A] mt-1">Đang phối hợp tư vấn</p>
              </div>
              <div className="bg-white border border-[#DFD7CC] rounded-xl p-5">
                <p className="text-xs text-[#52605A]">Đã đặt cọc</p>
                <p className="font-display text-3xl font-semibold text-[#1D4ED8] mt-1 font-mono-tabular">
                  {stats.depositedCount}
                </p>
                <p className="text-xs text-[#52605A] mt-1">Chờ hoàn tất HĐMB</p>
              </div>
              <div className="bg-white border border-[#DFD7CC] rounded-xl p-5">
                <p className="text-xs text-[#52605A]">Giao dịch đã chốt</p>
                <p className="font-display text-3xl font-semibold text-[#1B4332] mt-1 font-mono-tabular">
                  {stats.closedDealsCount}
                </p>
                <p className="text-xs text-[#1B4332] mt-1">Đủ điều kiện quyết toán</p>
              </div>
            </div>

            {/* Recent Referrals */}
            <section className="bg-white border border-[#DFD7CC] rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-base font-semibold text-[#12201C]">
                  Hồ sơ khách giới thiệu gần đây (dữ liệu mẫu)
                </h2>
                <button
                  type="button"
                  onClick={() => setPartnerTab('inventory')}
                  className="text-xs font-semibold text-[#1B4332] hover:underline cursor-pointer"
                >
                  Mở giỏ hàng phân phối →
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#EFE9E1] text-[11px] font-semibold uppercase tracking-wider text-[#687871]">
                      <th className="py-2.5 pr-4">Khách hàng</th>
                      <th className="py-2.5 pr-4">Mã căn</th>
                      <th className="py-2.5 pr-4">Nhu cầu</th>
                      <th className="py-2.5 pr-4">Hoa hồng</th>
                      <th className="py-2.5">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3EFE9] text-sm">
                    {myReferrals.slice(0, 5).map((ref) => (
                      <tr key={ref.id}>
                        <td className="py-3 pr-4 whitespace-nowrap">
                          <p className="font-semibold text-[#12201C]">{ref.customerName}</p>
                          <p className="text-xs font-mono-tabular text-[#52605A]">
                            {ref.customerPhone}
                          </p>
                        </td>
                        <td className="py-3 pr-4 font-mono-tabular font-semibold text-[#12201C]">
                          {ref.unitCode || '—'}
                        </td>
                        <td className="py-3 pr-4 text-xs text-[#33413B]">{ref.interest}</td>
                        <td className="py-3 pr-4 font-mono-tabular text-xs font-semibold text-[#8B6234]">
                          {ref.commissionRate}
                        </td>
                        <td className="py-3">
                          <span
                            className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-md ${
                              REFERRAL_STATUS_STYLES[ref.status] ?? 'bg-gray-100 text-gray-700'
                            }`}
                          >
                            {ref.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: Partner Projects (Bidirectionally linked with Giỏ hàng phân phối) */}
        {partnerTab === 'projects' && (
          <div className="space-y-5" data-testid="partner-projects-view">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  data-testid="partner-project-selector"
                  onClick={() => setProjectPickerOpen(true)}
                  className="bg-white border border-[#D8CFC3] hover:border-[#1B4332] rounded-xl px-4 py-2.5 text-left flex items-center justify-between gap-4 min-w-[270px] cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#12201C] truncate">
                      {activeProject.name}
                    </p>
                    <p className="text-[11px] text-[#52605A] truncate">
                      {activeProject.region} · {activeProject.province} · {sortedProjects.length}{' '}
                      dự án
                    </p>
                  </div>
                  <ChevronDown className="w-4 h-4 text-[#52605A] shrink-0" aria-hidden="true" />
                </button>

                {projectUnits.length > 0 && (
                  <div className="inline-flex items-center bg-[#EAE2D9] p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setMapUnitFilter('available')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                        mapUnitFilter === 'available'
                          ? 'bg-white text-[#12201C] shadow-xs'
                          : 'text-[#52605A]'
                      }`}
                    >
                      Còn hàng ({projectUnits.filter((u) => u.status === 'Còn hàng').length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setMapUnitFilter('all')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                        mapUnitFilter === 'all'
                          ? 'bg-white text-[#12201C] shadow-xs'
                          : 'text-[#52605A]'
                      }`}
                    >
                      Tất cả ({projectUnits.length})
                    </button>
                  </div>
                )}
              </div>

              {projectUnits.length > 0 && (
                <button
                  type="button"
                  onClick={handleOpenProjectInventory}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-white cursor-pointer"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Mở giỏ hàng dự án này
                </button>
              )}
            </div>

            {projectUnits.length > 0 ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                {/* Left Unit List (Read-only status for Partners + 2 actions per unit) */}
                <div className="lg:col-span-5 xl:col-span-4 flex flex-col gap-3">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tabular text-xs font-bold text-[#12201C] whitespace-nowrap">
                      {filteredMapUnits.length} căn
                    </span>
                    <div className="relative flex-1">
                      <Search
                        className="w-3.5 h-3.5 text-[#687871] absolute left-3 top-1/2 -translate-y-1/2"
                        aria-hidden="true"
                      />
                      <input
                        type="text"
                        value={mapUnitSearch}
                        onChange={(e) => setMapUnitSearch(e.target.value)}
                        placeholder="Tìm mã căn (VD: A-012)..."
                        className="w-full h-9 pl-8 pr-3 text-xs bg-white border border-[#D8CFC3] rounded-xl focus:outline-none focus:border-[#1B4332]"
                      />
                    </div>
                  </div>

                  {mapSubdivisionFilter !== 'Tất cả' && (
                    <div className="flex items-center justify-between bg-[#EDF4F0] border border-[#C7D9CF] rounded-xl px-3 py-2 text-xs">
                      <span className="font-semibold text-[#1B4332]">
                        Đang lọc: Phân khu {mapSubdivisionFilter}
                      </span>
                      <button
                        type="button"
                        onClick={() => setMapSubdivisionFilter('Tất cả')}
                        className="text-[#1B4332] underline font-semibold cursor-pointer"
                      >
                        Xem tất cả
                      </button>
                    </div>
                  )}

                  <div className="bg-white border border-[#DFD7CC] rounded-2xl divide-y divide-[#F0EBE4] overflow-y-auto max-h-[540px]">
                    {filteredMapUnits.length === 0 ? (
                      <div className="p-6 text-center space-y-2">
                        <p className="text-sm font-semibold text-[#12201C]">
                          Không có căn khớp bộ lọc
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setMapUnitSearch('');
                            setMapSubdivisionFilter('Tất cả');
                            setMapUnitFilter('all');
                          }}
                          className="text-xs font-semibold text-[#1B4332] underline cursor-pointer"
                        >
                          Đặt lại bộ lọc
                        </button>
                      </div>
                    ) : (
                      filteredMapUnits.map((unit) => {
                        const isSelected = selectedMapUnit?.id === unit.id;
                        return (
                          <div
                            key={unit.id}
                            onClick={() => setSelectedMapUnitId(unit.id)}
                            className={`p-3.5 space-y-2.5 transition-colors cursor-pointer ${
                              isSelected ? 'bg-[#EDF4F0]' : 'hover:bg-[#FAF7F3]'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-[#12201C] font-mono-tabular">
                                  {unit.code}{' '}
                                  <span className="font-sans text-xs font-medium text-[#52605A]">
                                    · Phân khu {unit.subdivision}
                                  </span>
                                </p>
                                <p className="text-xs text-[#33413B] truncate">
                                  {unit.type} · {unit.lotSpec}
                                </p>
                                <p className="text-[11px] text-[#687871] truncate">
                                  {unit.viewType}
                                </p>
                              </div>
                              <span
                                className={`text-[11px] font-semibold px-2 py-0.5 rounded-md shrink-0 ${
                                  unit.status === 'Còn hàng'
                                    ? 'bg-[#EDF4F0] text-[#1B4332]'
                                    : 'bg-[#F4EFEA] text-[#52605A]'
                                }`}
                              >
                                {unit.status}
                              </span>
                            </div>

                            <div className="flex items-center gap-2 pt-1">
                              <button
                                type="button"
                                disabled={unit.status === 'Đã bán'}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleHoldForCustomer(unit.code, unit.type, unit.subdivision);
                                }}
                                className="flex-1 py-1.5 px-2.5 rounded-lg text-[11px] font-semibold text-white disabled:opacity-40 cursor-pointer"
                                style={{ backgroundColor: 'var(--accent-primary)' }}
                              >
                                Giữ chỗ cho khách
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenUnitInInventory(unit.code);
                                }}
                                className="flex-1 py-1.5 px-2.5 rounded-lg text-[11px] font-semibold border border-[#D8CFC3] bg-white text-[#12201C] hover:bg-[#F4EFEA] cursor-pointer"
                              >
                                Xem trong giỏ hàng
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Right Schematic Subdivision Map */}
                <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[#45544E]">
                      Chạm vào phân khu A / B / C / D trên sơ đồ để lọc căn bên trái
                    </p>
                    <div className="inline-flex items-center bg-[#EAE2D9] p-0.5 rounded-lg">
                      <button
                        type="button"
                        onClick={() => setMapPinMode('planned')}
                        className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                          mapPinMode === 'planned'
                            ? 'bg-white text-[#12201C] shadow-xs'
                            : 'text-[#52605A]'
                        }`}
                      >
                        Diện tích phân khu
                      </button>
                      <button
                        type="button"
                        onClick={() => setMapPinMode('available')}
                        className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                          mapPinMode === 'available'
                            ? 'bg-white text-[#12201C] shadow-xs'
                            : 'text-[#52605A]'
                        }`}
                      >
                        Còn hàng trong giỏ
                      </button>
                    </div>
                  </div>

                  <SchematicProjectMap
                    projectName={activeProject.name}
                    units={projectUnits}
                    filteredCount={filteredMapUnits.length}
                    modeLabel="Chế độ xem đối tác"
                    subdivisionFilter={mapSubdivisionFilter}
                    onSelectSubdivision={setMapSubdivisionFilter}
                    selectedUnit={selectedMapUnit}
                    pinDisplayMode={mapPinMode}
                    onOpenFullInventory={handleOpenProjectInventory}
                    footerSlot={
                      selectedMapUnit ? (
                        <div className="bg-white/95 backdrop-blur-xs border border-[#DFD7CC] rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-lg">
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#12201C]">
                              <span className="font-mono-tabular text-[#1B4332] mr-2">
                                {selectedMapUnit.code}
                              </span>
                              {selectedMapUnit.type} · Phân khu {selectedMapUnit.subdivision}
                            </p>
                            <p className="text-xs text-[#52605A] truncate">
                              {selectedMapUnit.lotSpec} · {selectedMapUnit.viewType} · Trạng thái:{' '}
                              <strong>{selectedMapUnit.status}</strong> (chỉ xem)
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleOpenUnitInInventory(selectedMapUnit.code)}
                              className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#D8CFC3] bg-white text-[#12201C] hover:bg-[#F4EFEA] cursor-pointer"
                            >
                              Xem trong giỏ hàng
                            </button>
                            <button
                              type="button"
                              disabled={selectedMapUnit.status === 'Đã bán'}
                              onClick={() =>
                                handleHoldForCustomer(
                                  selectedMapUnit.code,
                                  selectedMapUnit.type,
                                  selectedMapUnit.subdivision,
                                )
                              }
                              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white disabled:opacity-40 cursor-pointer"
                              style={{ backgroundColor: 'var(--accent-primary)' }}
                            >
                              Giữ chỗ cho khách
                            </button>
                          </div>
                        </div>
                      ) : null
                    }
                  />
                </div>
              </div>
            ) : (
              /* Project without live inventory yet */
              <div
                data-testid="partner-no-inventory-overview"
                className="bg-white border border-[#DFD7CC] rounded-2xl p-6 sm:p-8 space-y-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-[#8B6234]">
                      {activeProject.region} · {activeProject.province} · {activeProject.type}
                    </p>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#12201C]">
                      {activeProject.name}
                    </h2>
                    <p className="text-xs text-[#52605A] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#1B4332]" aria-hidden="true" />
                      {activeProject.location}
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-lg bg-[#F4EFEA] text-xs font-semibold text-[#52605A]">
                    Dự án chưa mở giỏ hàng trực tuyến
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-xl bg-[#F4EFEA] p-3.5">
                    <p className="text-[11px] text-[#5E6B64]">Chủ đầu tư</p>
                    <p className="text-sm font-semibold text-[#12201C] mt-0.5">
                      {activeProject.developer}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#F4EFEA] p-3.5">
                    <p className="text-[11px] text-[#5E6B64]">Quy mô</p>
                    <p className="text-sm font-semibold text-[#12201C] mt-0.5 font-mono-tabular">
                      {activeProject.scale}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#F4EFEA] p-3.5">
                    <p className="text-[11px] text-[#5E6B64]">Tình trạng</p>
                    <p className="text-sm font-semibold text-[#1B4332] mt-0.5">
                      {activeProject.status}
                    </p>
                  </div>
                </div>

                <p className="text-sm text-[#33413B] leading-relaxed">{activeProject.summary}</p>

                <ul className="space-y-2">
                  {activeProject.highlights.map((h, i) => (
                    <li key={h} className="text-xs text-[#45544E] flex items-start gap-2">
                      <span className="font-mono-tabular font-semibold text-[#8B6234]">
                        0{i + 1}.
                      </span>
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>

                <ProjectInsights
                  project={activeProject}
                  showInternal={true}
                  featuredUnits={internalData?.featuredUnits}
                  projectNews={internalData?.projectNews}
                  updatedDate={internalData?.updatedDate}
                  sourceNote={internalData?.sourceNote}
                  internalError={internalError}
                />

                <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#EFE9E1]">
                  <button
                    type="button"
                    onClick={() => handleReferProjectInterest(activeProject.name)}
                    className="px-5 py-2.5 rounded-xl text-xs font-semibold text-white cursor-pointer"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  >
                    Gửi khách quan tâm dự án này
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectProject('vinhomes-my-lam')}
                    className="px-4 py-2.5 rounded-xl text-xs font-semibold border border-[#D8CFC3] bg-white text-[#12201C] hover:bg-[#F4EFEA] cursor-pointer"
                  >
                    Quay lại Vinhomes Mỹ Lâm (có giỏ hàng)
                  </button>
                  <a
                    href={activeProject.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-[#1B4332] hover:underline"
                  >
                    Xem nguồn ({activeProject.sourceDate})
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            )}

            {projectUnits.length > 0 && (
              <div className="bg-white border border-[#DFD7CC] rounded-2xl p-5">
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
          </div>
        )}

        {/* TAB 3: Live Distribution Inventory (Synced bidirectionally with Dự án tab) */}
        {partnerTab === 'inventory' && (
          <div className="space-y-5" data-testid="partner-inventory-view">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h1 className="font-display text-3xl font-semibold text-[#12201C]">
                  Giỏ hàng phân phối trực tuyến
                </h1>
                <p className="text-sm text-[#52605A] mt-1">
                  Đang xem bảng hàng dự án <strong>{activeProject.name}</strong> — đồng bộ trực
                  tiếp với mục Dự án.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setProjectPickerOpen(true)}
                  className="bg-white border border-[#D8CFC3] hover:border-[#1B4332] rounded-xl px-3.5 py-2 text-left inline-flex items-center gap-2.5 text-xs font-semibold text-[#12201C] cursor-pointer"
                >
                  <span>Dự án: {activeProject.name}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#52605A]" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setPartnerTab('projects')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  <Map className="w-3.5 h-3.5" aria-hidden="true" />
                  Xem sơ đồ dự án
                </button>
              </div>
            </div>

            {projectUnits.length === 0 ? (
              <div className="bg-white border border-[#DFD7CC] rounded-2xl p-8 text-center space-y-3">
                <p className="text-base font-semibold text-[#12201C]">
                  Dự án {activeProject.name} chưa có giỏ hàng trực tuyến
                </p>
                <p className="text-xs text-[#52605A] max-w-md mx-auto">
                  Hiện tại chỉ Vinhomes Mỹ Lâm đang mở giỏ hàng mẫu. Đối tác có thể gửi khách quan
                  tâm dự án này hoặc chuyển lại Vinhomes Mỹ Lâm.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => handleReferProjectInterest(activeProject.name)}
                    className="px-4 py-2 rounded-lg text-xs font-semibold text-white cursor-pointer"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  >
                    Gửi khách quan tâm dự án này
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectProject('vinhomes-my-lam')}
                    className="px-4 py-2 rounded-lg text-xs font-semibold border border-[#D8CFC3] bg-white text-[#12201C] cursor-pointer"
                  >
                    Xem giỏ hàng Vinhomes Mỹ Lâm
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="bg-white border border-[#DFD7CC] rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="relative flex-1 max-w-sm">
                    <Search
                      className="w-4 h-4 text-[#687871] absolute left-3 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={unitQuery}
                      onChange={(e) => setUnitQuery(e.target.value)}
                      placeholder="Tìm mã căn, lô đất, hướng view..."
                      className="w-full h-9 pl-9 pr-3 text-sm bg-[#FAF7F3] border border-[#D8CFC3] rounded-lg focus:outline-none focus:border-[#1B4332]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {(['ALL', 'A', 'B', 'C', 'D'] as const).map((z) => (
                      <button
                        key={z}
                        type="button"
                        onClick={() => setUnitSub(z)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                          unitSub === z
                            ? 'bg-[#12201C] text-white'
                            : 'bg-[#FAF7F3] border border-[#D8CFC3] text-[#33413B]'
                        }`}
                      >
                        {z === 'ALL' ? 'Tất cả' : `Khu ${z}`}
                      </button>
                    ))}
                    <select
                      aria-label="Lọc trạng thái căn"
                      value={unitStatus}
                      onChange={(e) => setUnitStatus(e.target.value as UnitStatus | 'ALL')}
                      className="h-9 px-3 text-xs font-medium bg-[#FAF7F3] border border-[#D8CFC3] rounded-lg"
                    >
                      <option value="ALL">Tất cả trạng thái</option>
                      <option value="Còn hàng">Còn hàng</option>
                      <option value="Đang giữ chỗ">Đang giữ chỗ</option>
                      <option value="Đã đặt cọc">Đã đặt cọc</option>
                      <option value="Đã bán">Đã bán</option>
                    </select>
                  </div>
                </div>

                <div className="bg-white border border-[#DFD7CC] rounded-2xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-[#FAF7F3] border-b border-[#EFE9E1] text-[11px] font-semibold uppercase tracking-wider text-[#687871]">
                          <th className="py-3 px-5">Mã căn</th>
                          <th className="py-3 px-4">Loại hình · Lô</th>
                          <th className="py-3 px-4">Phân khu</th>
                          <th className="py-3 px-4">Giá bán</th>
                          <th className="py-3 px-4">Trạng thái</th>
                          <th className="py-3 px-5 text-right">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F3EFE9] text-sm">
                        {filteredInventoryUnits.map((unit) => (
                          <tr key={unit.id} className="hover:bg-[#FAF7F3]">
                            <td className="py-3.5 px-5 font-mono-tabular font-bold text-[#12201C]">
                              {unit.code}
                            </td>
                            <td className="py-3.5 px-4">
                              <p className="font-medium text-[#17221E]">{unit.type}</p>
                              <p className="text-xs text-[#52605A]">
                                {unit.lotSpec} · {unit.viewType}
                              </p>
                            </td>
                            <td className="py-3.5 px-4 text-xs text-[#33413B]">
                              Phân khu {unit.subdivision}
                            </td>
                            <td className="py-3.5 px-4 font-mono-tabular text-xs font-semibold text-[#12201C]">
                              {unit.price}
                            </td>
                            <td className="py-3.5 px-4 text-xs font-semibold text-[#1B4332]">
                              {unit.status}
                            </td>
                            <td className="py-3.5 px-5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleViewUnitOnMap(unit.id, unit.subdivision)}
                                  className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#D8CFC3] bg-white text-[#12201C] hover:bg-[#F4EFEA] cursor-pointer"
                                >
                                  Xem trên sơ đồ
                                </button>
                                <button
                                  type="button"
                                  disabled={unit.status === 'Đã bán'}
                                  onClick={() =>
                                    handleHoldForCustomer(unit.code, unit.type, unit.subdivision)
                                  }
                                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white disabled:opacity-40 cursor-pointer"
                                  style={{ backgroundColor: 'var(--accent-primary)' }}
                                >
                                  Giữ chỗ cho khách
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB 4: Partner Referrals Registration & List */}
        {partnerTab === 'referrals' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-5 bg-white border border-[#DFD7CC] rounded-2xl p-6 space-y-5">
              <div className="flex items-center gap-2.5">
                <Handshake className="w-5 h-5 text-[#1B4332]" aria-hidden="true" />
                <div>
                  <h1 className="font-display text-2xl font-semibold text-[#12201C]">
                    Đăng ký khách giới thiệu
                  </h1>
                  <p className="text-xs text-[#52605A]">
                    Thông tin khách sẽ được bảo vệ nguồn và chuyển thẳng về CRM Vinhomes Mỹ Lâm.
                  </p>
                </div>
              </div>

              <form onSubmit={handleReferralSubmit} className="space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="ref-customer-name"
                    className="block text-xs font-semibold text-[#33413B] mb-1.5"
                  >
                    Họ và tên khách hàng
                  </label>
                  <input
                    id="ref-customer-name"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Ví dụ: Khách hàng mẫu 10"
                    className="w-full h-10 px-3 text-sm bg-[#FAF7F3] border border-[#D8CFC3] rounded-lg focus:outline-none focus:border-[#1B4332]"
                  />
                  {formErrors.customerName && (
                    <p className="text-xs text-[#B91C1C] mt-1">{formErrors.customerName}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="ref-customer-phone"
                    className="block text-xs font-semibold text-[#33413B] mb-1.5"
                  >
                    Số điện thoại khách hàng
                  </label>
                  <input
                    id="ref-customer-phone"
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="0900 000 655"
                    className="w-full h-10 px-3 text-sm bg-[#FAF7F3] border border-[#D8CFC3] rounded-lg focus:outline-none focus:border-[#1B4332]"
                  />
                  {formErrors.customerPhone && (
                    <p className="text-xs text-[#B91C1C] mt-1">{formErrors.customerPhone}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="ref-unit-code"
                      className="block text-xs font-semibold text-[#33413B] mb-1.5"
                    >
                      Mã căn dự kiến (tùy chọn)
                    </label>
                    <input
                      id="ref-unit-code"
                      type="text"
                      value={unitCode}
                      onChange={(e) => setUnitCode(e.target.value.toUpperCase())}
                      placeholder="Không bắt buộc (VD: A-012)"
                      className="w-full h-10 px-3 text-sm font-mono-tabular bg-[#FAF7F3] border border-[#D8CFC3] rounded-lg focus:outline-none focus:border-[#1B4332]"
                    />
                    {formErrors.unitCode && (
                      <p className="text-xs text-[#B91C1C] mt-1">{formErrors.unitCode}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="ref-interest"
                      className="block text-xs font-semibold text-[#33413B] mb-1.5"
                    >
                      Nhu cầu sản phẩm
                    </label>
                    <input
                      id="ref-interest"
                      list="partner-interest-suggestions"
                      type="text"
                      value={interest}
                      onChange={(e) => setInterest(e.target.value)}
                      placeholder="Nhập hoặc chọn nhu cầu sản phẩm / dự án"
                      className="w-full h-10 px-3 text-sm bg-[#FAF7F3] border border-[#D8CFC3] rounded-lg focus:outline-none focus:border-[#1B4332]"
                    />
                    <datalist id="partner-interest-suggestions">
                      {DEFAULT_INTEREST_SUGGESTIONS.map((opt) => (
                        <option key={opt} value={opt} />
                      ))}
                    </datalist>
                    {formErrors.interest && (
                      <p className="text-xs text-[#B91C1C] mt-1">{formErrors.interest}</p>
                    )}
                  </div>
                </div>

                {formSuccess && (
                  <p
                    role="status"
                    className="text-xs text-[#1B4332] bg-[#EDF4F0] border border-[#C7D9CF] rounded-lg px-3 py-2.5 flex items-start gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{formSuccess}</span>
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full h-10 rounded-lg text-xs font-semibold text-white cursor-pointer"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  Gửi đăng ký khách giới thiệu
                </button>
              </form>
            </section>

            <section className="lg:col-span-7 bg-white border border-[#DFD7CC] rounded-2xl p-6 space-y-4">
              <h2 className="text-base font-semibold text-[#12201C]">
                Danh sách khách hàng đã giới thiệu ({myReferrals.length})
              </h2>
              <div className="divide-y divide-[#F3EFE9]">
                {myReferrals.map((ref) => (
                  <div
                    key={ref.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold text-[#12201C]">{ref.customerName}</p>
                        <span className="text-xs font-mono-tabular text-[#52605A]">
                          {ref.customerPhone}
                        </span>
                        {ref.unitCode && (
                          <span className="text-[11px] font-mono-tabular font-semibold px-2 py-0.5 rounded bg-[#FAF7F3] border border-[#D8CFC3] text-[#12201C]">
                            {ref.unitCode}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#52605A]">
                        {ref.interest} · Hoa hồng{' '}
                        <strong className="text-[#8B6234]">{ref.commissionRate}</strong> ·{' '}
                        {ref.createdLabel}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-semibold px-2.5 py-1 rounded-md self-start sm:self-center whitespace-nowrap ${
                        REFERRAL_STATUS_STYLES[ref.status] ?? 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {ref.status}
                    </span>
                  </div>
                ))}
              </div>
              {pagination.partnerReferrals.hasMore && (
                <div className="pt-2 flex justify-center">
                  <button
                    type="button"
                    disabled={pagination.partnerReferrals.loading}
                    onClick={() => void loadMoreCollection('partnerReferrals')}
                    className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#D8CFC3] bg-white text-[#1B4332] hover:bg-[#EDF4F0] disabled:opacity-60 cursor-pointer"
                  >
                    {pagination.partnerReferrals.loading ? 'Đang tải...' : 'Tải thêm hồ sơ'}
                  </button>
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 5: Partner Listings (Create, Edit Old & New, Track Admin Approval) */}
        {partnerTab === 'listings' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#8B6234]">
                  Đăng tin & Quản lý bài viết đại lý
                </p>
                <h1 className="font-display text-3xl font-semibold text-[#12201C] mt-1">
                  Bài đăng chuyển nhượng & cho thuê
                </h1>
                <p className="text-sm text-[#52605A] mt-1">
                  Đại lý / Đối tác có thể đăng tin mới hoặc chỉnh sửa lại bài viết cũ. Mọi bài đăng
                  và chỉnh sửa sẽ gửi tới Quản trị viên (Admin) phê duyệt trước khi hiển thị.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingListing(null);
                  setListingEditorOpen(true);
                }}
                className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg text-xs font-semibold text-white shrink-0 cursor-pointer"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Đăng tin mới
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-[#DFD7CC] rounded-xl p-4">
                <p className="text-xs text-[#52605A]">Tổng bài đăng của đại lý</p>
                <p className="font-display text-2xl font-semibold text-[#12201C] mt-1 font-mono-tabular">
                  {myListings.length}
                </p>
              </div>
              <div className="bg-white border border-[#DFD7CC] rounded-xl p-4">
                <p className="text-xs text-[#52605A]">Chờ Admin duyệt</p>
                <p className="font-display text-2xl font-semibold text-[#B45309] mt-1 font-mono-tabular">
                  {myListings.filter((l) => l.approvalStatus === 'Chờ duyệt').length}
                </p>
              </div>
              <div className="bg-white border border-[#DFD7CC] rounded-xl p-4">
                <p className="text-xs text-[#52605A]">Đã duyệt hiển thị</p>
                <p className="font-display text-2xl font-semibold text-[#1B4332] mt-1 font-mono-tabular">
                  {myListings.filter((l) => l.approvalStatus === 'Đã duyệt').length}
                </p>
              </div>
              <div className="bg-white border border-[#DFD7CC] rounded-xl p-4">
                <p className="text-xs text-[#52605A]">Từ chối / Cần sửa</p>
                <p className="font-display text-2xl font-semibold text-[#B91C1C] mt-1 font-mono-tabular">
                  {myListings.filter((l) => l.approvalStatus === 'Từ chối').length}
                </p>
              </div>
            </div>

            {listingNotice && (
              <div
                role="status"
                className="rounded-xl bg-[#EDF4F0] border border-[#C7D9CF] px-4 py-3 flex items-center justify-between gap-3 text-xs text-[#1B4332]"
              >
                <span className="inline-flex items-center gap-2 font-medium">
                  <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {listingNotice}
                </span>
                <button
                  type="button"
                  onClick={() => setListingNotice(null)}
                  aria-label="Đóng thông báo bài đăng"
                  className="text-[#1B4332] hover:opacity-70 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['Tất cả', 'Chuyển nhượng', 'Cho thuê'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setListingCatFilter(cat)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      listingCatFilter === cat
                        ? 'bg-[#12201C] text-white'
                        : 'bg-white border border-[#D8CFC3] text-[#33413B]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(['Tất cả', 'Chờ duyệt', 'Đã duyệt', 'Từ chối'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setListingStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                      listingStatusFilter === st
                        ? 'bg-[#1B4332] text-white'
                        : 'bg-white border border-[#D8CFC3] text-[#52605A]'
                    }`}
                  >
                    {st === 'Tất cả' ? 'Mọi trạng thái' : st}
                  </button>
                ))}
              </div>
            </div>

            {filteredPartnerListings.length === 0 ? (
              <div className="bg-white border border-[#DFD7CC] rounded-2xl p-10 text-center space-y-3">
                <p className="text-base font-semibold text-[#12201C]">
                  Chưa có bài viết nào khớp bộ lọc
                </p>
                <p className="text-xs text-[#52605A]">
                  Nhấn &ldquo;Đăng tin mới&rdquo; để gửi tin chuyển nhượng hoặc cho thuê tới Quản
                  trị viên phê duyệt.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredPartnerListings.map((item) => (
                  <article
                    key={item.id}
                    className="bg-white border border-[#DFD7CC] rounded-2xl overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      {item.imageSrc && (
                        <div className="aspect-[16/9] bg-[#12201C] relative">
                          <img
                            src={item.imageSrc}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          <span
                            className={`absolute top-3 left-3 text-[11px] font-bold px-2.5 py-1 rounded-full ${PARTNER_LISTING_STATUS_STYLES[item.approvalStatus]}`}
                          >
                            {item.approvalStatus}
                          </span>
                          <span className="absolute top-3 right-3 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#12201C]/80 text-white">
                            {item.category}
                          </span>
                        </div>
                      )}
                      <div className="p-4 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono-tabular font-bold text-[#1B4332]">
                            {item.unitCode} · Phân khu {item.subdivision}
                          </span>
                          <span className="text-[#52605A] text-[11px]">
                            {item.updatedLabel
                              ? `${item.createdLabel} · ${item.updatedLabel}`
                              : item.createdLabel}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-[#12201C] leading-snug">
                          {item.title}
                        </h3>
                        {item.description && (
                          <p className="text-xs text-[#52605A] leading-relaxed line-clamp-2">
                            {item.description}
                          </p>
                        )}
                        <p className="text-xs text-[#52605A]">
                          {item.areaLabel} · {item.bedrooms} PN
                        </p>
                        <p className="font-mono-tabular text-sm font-bold text-[#1B4332]">
                          {item.priceLabel}
                        </p>

                        {item.approvalStatus === 'Từ chối' && item.reviewNote && (
                          <p className="text-[11px] text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-xl px-3 py-2">
                            <strong>Phản hồi từ Admin:</strong> {item.reviewNote}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="px-4 py-3 border-t border-[#EFE9E1] bg-[#FAF7F3] flex items-center justify-between gap-2">
                      <button
                        type="button"
                        aria-label={`Chỉnh sửa bài ${item.unitCode}`}
                        onClick={() => {
                          setEditingListing(item);
                          setListingEditorOpen(true);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#12201C] bg-white border border-[#D8CFC3] hover:border-[#1B4332] hover:text-[#1B4332] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        Chỉnh sửa bài viết
                      </button>

                      <button
                        type="button"
                        aria-label={`Xóa bài ${item.unitCode}`}
                        onClick={() => void deleteListing(item.id)}
                        className="p-1.5 rounded-lg text-[#687871] hover:text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {pagination.listings.hasMore && (
              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  disabled={pagination.listings.loading}
                  onClick={() => void loadMoreCollection('listings')}
                  className="px-4 py-2 text-xs font-semibold rounded-xl border border-[#D8CFC3] bg-white text-[#1B4332] hover:bg-[#EDF4F0] disabled:opacity-60 cursor-pointer"
                >
                  {pagination.listings.loading ? 'Đang tải...' : 'Tải thêm bài đăng'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 6: Commission Policy & Self-Entered Rate Calculator */}
        {partnerTab === 'commission' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-7 bg-white border border-[#DFD7CC] rounded-2xl p-6 space-y-4">
              <div>
                <h1 className="font-display text-2xl font-semibold text-[#12201C]">
                  Chính sách phí môi giới & thưởng doanh số
                </h1>
                <p className="text-xs text-[#52605A] mt-1">
                  Mức hoa hồng hiện để trống (&ldquo;—&rdquo;) cho tới khi có văn bản chính sách
                  chính thức từ đơn vị phân phối dự án Vinhomes Mỹ Lâm.
                </p>
              </div>

              <p className="text-sm text-[#45544E] border-t border-[#EFE9E1] pt-4">
                Chính sách hoa hồng chính thức đang cập nhật theo công bố đại lý.
              </p>
            </section>

            <section className="lg:col-span-5 bg-white border border-[#DFD7CC] rounded-2xl p-6 space-y-5">
              <div>
                <h2 className="text-base font-semibold text-[#12201C]">
                  Ước tính hoa hồng giao dịch
                </h2>
                <p className="text-xs text-[#52605A] mt-0.5">
                  Tự nhập mức phí (%) theo chính sách khi có thông báo để ước tính nhanh.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="calc-value"
                    className="block text-xs font-semibold text-[#33413B] mb-1.5"
                  >
                    Giá trị sản phẩm dự kiến (tỷ VNĐ)
                  </label>
                  <input
                    id="calc-value"
                    type="number"
                    min="1"
                    max="500"
                    step="0.5"
                    value={calcValueBillion}
                    onChange={(e) => setCalcValueBillion(e.target.value)}
                    className="w-full h-10 px-3 text-sm font-mono-tabular bg-[#FAF7F3] border border-[#D8CFC3] rounded-lg focus:outline-none focus:border-[#1B4332]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="calc-rate"
                    className="block text-xs font-semibold text-[#33413B] mb-1.5"
                  >
                    Mức phí hoa hồng (%) — đối tác tự nhập
                  </label>
                  <input
                    id="calc-rate"
                    type="number"
                    min="0"
                    max="25"
                    step="0.1"
                    value={calcRateStr}
                    onChange={(e) => setCalcRateStr(e.target.value)}
                    placeholder="Nhập mức phí (%) khi có chính sách..."
                    className="w-full h-10 px-3 text-sm font-mono-tabular bg-[#FAF7F3] border border-[#D8CFC3] rounded-lg focus:outline-none focus:border-[#1B4332]"
                  />
                </div>

                <div className="rounded-xl bg-[#12201C] text-white p-5 space-y-1">
                  <p className="text-xs text-white/70">Hoa hồng dự kiến cho đại lý</p>
                  {estimatedCommissionMillion !== null ? (
                    <>
                      <p className="font-display text-3xl font-semibold text-[#D4A373] font-mono-tabular">
                        {estimatedCommissionMillion.toLocaleString('vi-VN')} triệu VNĐ
                      </p>
                      <p className="text-[11px] text-white/65">
                        Tương ứng {parsedRate}% trên giá trị {parsedBillion} tỷ VNĐ
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="font-display text-2xl font-semibold text-[#D4A373] font-mono-tabular">
                        —
                      </p>
                      <p className="text-[11px] text-white/65">
                        Chưa nhập mức phí (%) — điền mức hoa hồng để hệ thống tự động tính.
                      </p>
                    </>
                  )}
                </div>
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Shared 46-Project Picker Modal (synced across Dự án and Giỏ hàng phân phối) */}
      {projectPickerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Chọn dự án trong danh mục 46 dự án"
          onClick={() => setProjectPickerOpen(false)}
        >
          <div
            className="bg-white border border-[#DFD7CC] rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#12201C]">
                  Chọn dự án ({filteredCatalogProjects.length}/{sortedProjects.length})
                </h3>
                <p className="text-[11px] text-[#52605A]">
                  Gồm {PARTNER_PROJECTS.length} dự án công khai &amp;{' '}
                  {internalData?.memberProjects.length ?? 0} dự án chỉ thành viên · tìm không dấu
                </p>
              </div>
              <button
                type="button"
                aria-label="Đóng chọn dự án"
                onClick={() => setProjectPickerOpen(false)}
                className="p-1.5 rounded-lg text-[#52605A] hover:bg-[#F4EFEA] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <input
              type="text"
              value={projectQuery}
              onChange={(e) => setProjectQuery(e.target.value)}
              placeholder="Tìm tên dự án, tỉnh/TP (không dấu)..."
              className="w-full h-10 px-3.5 text-sm bg-[#FAF7F3] border border-[#D8CFC3] rounded-xl focus:outline-none focus:border-[#1B4332]"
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
              {filteredCatalogProjects.map((proj) => {
                const active = proj.id === selectedProjectId;
                const count = getUnitsForProject(units, proj.id).length;
                return (
                  <button
                    key={proj.id}
                    type="button"
                    onClick={() => handleSelectProject(proj.id)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#EDF4F0] border-[#1B4332]'
                        : 'bg-[#FAF7F3] border-[#EAE2D9] hover:border-[#D4A373]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <p className="text-sm font-bold text-[#12201C] truncate">{proj.name}</p>
                        {proj.memberOnly && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#FEF3C7] text-[#92400E] shrink-0">
                            Chỉ thành viên
                          </span>
                        )}
                      </div>
                      <span
                        className={`text-[11px] font-semibold shrink-0 ${
                          count > 0 ? 'text-[#1B4332]' : 'text-[#687871]'
                        }`}
                      >
                        {count > 0 ? `Có giỏ hàng (${count})` : proj.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#52605A] mt-1">
                      {proj.region} · {proj.province} · {proj.type}
                    </p>
                  </button>
                );
              })}
            </div>

            <p className="text-[11px] text-[#687871] pt-1 border-t border-[#EFE9E1]">
              {PARTNER_PROJECTS_SOURCE_NOTE}
            </p>
          </div>
        </div>
      )}

      {/* Shared Create / Edit Listing Modal for Partners & Agents */}
      <ListingEditorModal
        isOpen={listingEditorOpen}
        actorRole="partner"
        initialListing={editingListing}
        onClose={() => {
          setListingEditorOpen(false);
          setEditingListing(null);
        }}
        onSave={handleSavePartnerListing}
      />
    </div>
  );
}
