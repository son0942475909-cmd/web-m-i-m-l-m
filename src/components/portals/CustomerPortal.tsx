import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  Home,
  LogOut,
  MapPin,
  RefreshCw,
} from 'lucide-react';
import { useSpringTown } from '../../services/store';
import type { CustomerTab, SubdivisionId } from '../../types/realEstate';
import { filterUnits, validateCustomerVisitInput } from '../../utils/realEstateLogic';

const STATUS_STYLE: Record<string, string> = {
  'Còn hàng': 'bg-[#EDF7F3] text-[#0F5143] border-[#C5E0D6]',
  'Đang giữ chỗ': 'bg-[#FEF7E6] text-[#9A5B13] border-[#F3D8A0]',
  'Đã đặt cọc': 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]',
  'Đã bán': 'bg-[#F3F4F6] text-[#4B5563] border-[#D1D5DB]',
};

export function CustomerPortal() {
  const {
    currentProfile,
    customerTab,
    setCustomerTab,
    units,
    customerFavorites,
    appointments,
    deals,
    toggleFavoriteUnit,
    bookCustomerVisit,
    navigate,
    logout,
    authNotice,
  } = useSpringTown();

  const [subFilter, setSubFilter] = useState<SubdivisionId | 'ALL'>('ALL');
  const [onlySaved, setOnlySaved] = useState(false);

  // Visit booking form state
  const [visitTime, setVisitTime] = useState('09:30 Thứ 7');
  const [visitSubdivision, setVisitSubdivision] = useState<SubdivisionId | 'Tất cả'>('A');
  const [visitDetail, setVisitDetail] = useState('');
  const [visitErrors, setVisitErrors] = useState<Record<string, string>>({});
  const [visitSuccess, setVisitSuccess] = useState<string | null>(null);

  const isDemoSession = Boolean(currentProfile?.isDemo);
  const ownerId = currentProfile?.uid || (isDemoSession ? 'customer-demo-1' : '');
  const myFavorites = useMemo(
    () =>
      customerFavorites.filter(
        (f) =>
          (ownerId.length > 0 && f.userId === ownerId) ||
          (isDemoSession && f.userId === 'customer-demo-1'),
      ),
    [customerFavorites, ownerId, isDemoSession],
  );
  const savedCodes = useMemo(() => new Set(myFavorites.map((f) => f.unitCode)), [myFavorites]);

  const displayedUnits = useMemo(() => {
    const filtered = filterUnits(units, { subdivision: subFilter });
    return onlySaved ? filtered.filter((u) => savedCodes.has(u.code)) : filtered;
  }, [units, subFilter, onlySaved, savedCodes]);

  const myAppointments = useMemo(() => {
    const name = (currentProfile?.displayName || '').trim().toLowerCase();
    const uid = currentProfile?.uid || '';
    if (isDemoSession) {
      const demoMatched = appointments.filter(
        (a) => (name.length > 0 && a.customerName.toLowerCase() === name) || a.customerName === 'Khách mẫu 1',
      );
      return demoMatched.length > 0 ? demoMatched : appointments.slice(0, 2);
    }
    return appointments.filter(
      (a) =>
        (uid.length > 0 && a.customerUid === uid) ||
        (name.length > 0 && a.customerName.trim().toLowerCase() === name),
    );
  }, [appointments, currentProfile?.displayName, currentProfile?.uid, isDemoSession]);

  const activeDeal = useMemo(() => {
    if (isDemoSession) return deals[0] ?? null;
    const name = (currentProfile?.displayName || '').trim().toLowerCase();
    if (!name) return null;
    return deals.find((d) => d.customerName.trim().toLowerCase() === name) ?? null;
  }, [deals, currentProfile?.displayName, isDemoSession]);

  const handleBookFromUnit = (unitCode: string, subdivision: SubdivisionId) => {
    setVisitSubdivision(subdivision);
    setVisitDetail(`Tham quan thực địa & xem vị trí căn ${unitCode} (Phân khu ${subdivision})`);
    setVisitErrors({});
    setVisitSuccess(null);
    setCustomerTab('appointments');
  };

  const handleVisitSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setVisitSuccess(null);
    const check = validateCustomerVisitInput({ time: visitTime, detail: visitDetail });
    if (!check.valid) {
      setVisitErrors(check.errors);
      return;
    }
    setVisitErrors({});
    await bookCustomerVisit({
      time: visitTime,
      subdivision: visitSubdivision,
      detail: visitDetail,
    });
    setVisitDetail('');
    setVisitSuccess(
      'Đã đặt lịch tham quan thành công. Chuyên viên Vinhomes Mỹ Lâm sẽ liên hệ xác nhận.',
    );
  };

  const navItems: { id: CustomerTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }[] = [
    { id: 'overview', label: 'Tổng quan & Hồ sơ', icon: Home },
    { id: 'favorites', label: 'Quỹ căn yêu thích', icon: Bookmark, badge: myFavorites.length },
    { id: 'appointments', label: 'Lịch hẹn của tôi', icon: CalendarDays, badge: myAppointments.length },
  ];

  return (
    <div className="min-h-screen bg-[#FAFBF9] text-[#17221E] flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#E2E7E4]">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-8 h-8 rounded-lg text-white text-xs font-bold flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              KH
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold tracking-[0.1em] text-[#12201C] truncate">
                VINHOMES MỸ LÂM · KHÁCH HÀNG
              </p>
              <p className="text-[11px] text-[#52605A] truncate">
                {currentProfile?.displayName || 'Khách hàng'} · {currentProfile?.email || 'Bản xem thử'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate('public')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D4DCD7] bg-white text-xs font-medium text-[#2B3A34] hover:bg-[#F5F8F6] cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Xem trang web</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('login')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D4DCD7] bg-white text-xs font-medium text-[#2B3A34] hover:bg-[#F5F8F6] cursor-pointer"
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
        <div className="max-w-7xl mx-auto px-6 lg:px-10 border-t border-[#F0F3F1] flex items-center gap-1 overflow-x-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = customerTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setCustomerTab(item.id)}
                className={`inline-flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'border-[#0F5143] text-[#0F5143]'
                    : 'border-transparent text-[#52605A] hover:text-[#12201C]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                {item.label}
                {typeof item.badge === 'number' && (
                  <span className="px-1.5 py-0.5 rounded bg-[#EDF3F0] text-[#12201C] font-mono-tabular text-[11px]">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 lg:px-10 py-8 space-y-6">
        {authNotice && (
          <div
            role="status"
            className="rounded-xl border border-[#CFE0D9] bg-[#F2F7F5] px-4 py-3 text-xs text-[#0F5143]"
          >
            {authNotice}
          </div>
        )}

        {/* TAB 1: Overview */}
        {customerTab === 'overview' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9A743B]">
                  Cổng thông tin khách hàng · Vinhomes Mỹ Lâm
                </p>
                <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#12201C] mt-1">
                  Xin chào, {currentProfile?.displayName || 'Quý khách'}
                </h1>
              </div>
              <button
                type="button"
                onClick={() => setCustomerTab('favorites')}
                className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg text-xs font-semibold text-white cursor-pointer"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                Khám phá quỹ căn
              </button>
            </div>

            {/* 3 KPI Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white border border-[#E2E7E4] rounded-xl p-5">
                <p className="text-xs text-[#52605A]">Mã căn đã lưu quan tâm</p>
                <p className="font-display text-3xl font-semibold text-[#12201C] mt-1 font-mono-tabular">
                  {myFavorites.length}
                </p>
                <p className="text-xs text-[#0F5143] mt-1">Đồng bộ bảng hàng thực tế</p>
              </div>
              <div className="bg-white border border-[#E2E7E4] rounded-xl p-5">
                <p className="text-xs text-[#52605A]">Lịch hẹn tham quan</p>
                <p className="font-display text-3xl font-semibold text-[#12201C] mt-1 font-mono-tabular">
                  {myAppointments.length}
                </p>
                <p className="text-xs text-[#52605A] mt-1">Khu du lịch suối khoáng Mỹ Lâm</p>
              </div>
              <div className="bg-white border border-[#E2E7E4] rounded-xl p-5">
                <p className="text-xs text-[#52605A]">Hồ sơ giữ chỗ gần nhất</p>
                <p className="font-display text-3xl font-semibold text-[#0F5143] mt-1 font-mono-tabular">
                  {activeDeal ? activeDeal.unitCode : 'Chưa có'}
                </p>
                <p className="text-xs text-[#52605A] mt-1">
                  {activeDeal ? `Giai đoạn: ${activeDeal.stage}` : 'Sẵn sàng đăng ký giữ chỗ'}
                </p>
              </div>
            </div>

            {/* Reservation Milestone Progress */}
            <section className="bg-white border border-[#E2E7E4] rounded-2xl p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-[#12201C]">
                    Tiến độ hồ sơ sở hữu bất động sản
                  </h2>
                  <p className="text-xs text-[#52605A] mt-0.5">
                    Minh họa lộ trình chuẩn từ tư vấn chọn căn đến ký Hợp đồng mua bán (HĐMB)
                  </p>
                </div>
                {activeDeal && (
                  <span className="text-xs font-semibold text-[#0F5143] bg-[#EDF7F3] border border-[#C5E0D6] px-3 py-1 rounded-lg self-start">
                    Căn {activeDeal.unitCode} · {activeDeal.stage}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                {[
                  { step: '01', label: 'Đăng ký tư vấn', done: true },
                  { step: '02', label: 'Giữ chỗ (Booking)', done: true },
                  { step: '03', label: 'Thỏa thuận đặt cọc', done: false },
                  { step: '04', label: 'Ký HĐMB chính thức', done: false },
                ].map((stage) => (
                  <div
                    key={stage.step}
                    className={`rounded-xl border p-4 ${
                      stage.done
                        ? 'border-[#B8D7CC] bg-[#F4F9F6]'
                        : 'border-[#E6EBE8] bg-[#FAFBF9]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono-tabular font-semibold text-[#52605A]">
                        Bước {stage.step}
                      </span>
                      {stage.done && (
                        <CheckCircle2 className="w-4 h-4 text-[#0F5143]" aria-hidden="true" />
                      )}
                    </div>
                    <p className="text-sm font-semibold text-[#12201C] mt-2">{stage.label}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Saved Units Preview */}
            <section className="bg-white border border-[#E2E7E4] rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-base font-semibold text-[#12201C]">Mã căn anh/chị đã lưu</h2>
                <button
                  type="button"
                  onClick={() => setCustomerTab('favorites')}
                  className="text-xs font-semibold text-[#0F5143] hover:underline cursor-pointer"
                >
                  Xem toàn bộ bảng hàng →
                </button>
              </div>
              {myFavorites.length === 0 ? (
                <p className="text-sm text-[#52605A] py-4">
                  Chưa có mã căn nào được lưu. Hãy mở tab Quỹ căn yêu thích để chọn căn quan tâm.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {myFavorites.map((fav) => (
                    <div
                      key={fav.id}
                      className="rounded-xl border border-[#E2E7E4] bg-[#FAFBF9] p-4 flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-tabular text-sm font-bold text-[#12201C]">
                            {fav.unitCode}
                          </span>
                          <span className="text-xs text-[#52605A]">· Phân khu {fav.subdivision}</span>
                        </div>
                        <p className="text-xs font-medium text-[#2B3A34]">{fav.unitType}</p>
                        <p className="text-xs text-[#52605A]">{fav.note}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleBookFromUnit(fav.unitCode, fav.subdivision)}
                        className="px-3 py-1.5 rounded-lg border border-[#0F5143] text-xs font-semibold text-[#0F5143] hover:bg-[#0F5143] hover:text-white transition-colors shrink-0 cursor-pointer"
                      >
                        Đặt lịch xem
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 2: Browse & Save Favorite Units */}
        {customerTab === 'favorites' && (
          <div className="space-y-5">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h1 className="font-display text-3xl font-semibold text-[#12201C]">
                  Quỹ căn Vinhomes Mỹ Lâm
                </h1>
                <p className="text-sm text-[#52605A] mt-1">
                  Lưu các mã căn ưng ý để so sánh hoặc đặt lịch tham quan thực tế cùng chuyên viên.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(['ALL', 'A', 'B', 'C', 'D'] as const).map((zone) => (
                  <button
                    key={zone}
                    type="button"
                    onClick={() => setSubFilter(zone)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      subFilter === zone
                        ? 'bg-[#12201C] text-white'
                        : 'bg-white border border-[#D4DCD7] text-[#33413B] hover:bg-[#F5F8F6]'
                    }`}
                  >
                    {zone === 'ALL' ? 'Tất cả' : `Khu ${zone}`}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setOnlySaved((v) => !v)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    onlySaved
                      ? 'bg-[#0F5143] text-white'
                      : 'bg-white border border-[#D4DCD7] text-[#0F5143] hover:bg-[#F2F7F5]'
                  }`}
                >
                  Chỉ xem đã lưu ({myFavorites.length})
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {displayedUnits.map((unit) => {
                const isSaved = savedCodes.has(unit.code);
                return (
                  <article
                    key={unit.id}
                    className="bg-white border border-[#E2E7E4] rounded-xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-tabular text-base font-bold text-[#12201C]">
                          {unit.code}
                        </span>
                        <span
                          className={`text-[11px] font-semibold px-2.5 py-1 rounded-md border ${
                            STATUS_STYLE[unit.status] ?? 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {unit.status}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-[#17221E]">{unit.type}</p>
                      <p className="text-xs text-[#52605A] flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#0F5143] shrink-0" aria-hidden="true" />
                        Phân khu {unit.subdivision} · {unit.lotSpec} · {unit.viewType}
                      </p>
                      <p className="text-xs text-[#687871] font-mono-tabular">
                        Giá tham khảo: <strong className="text-[#12201C]">{unit.price}</strong>
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#F0F3F1] flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => void toggleFavoriteUnit(unit)}
                        aria-label={isSaved ? `Bỏ lưu căn ${unit.code}` : `Lưu căn ${unit.code}`}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          isSaved
                            ? 'bg-[#EDF7F3] text-[#0F5143] border border-[#B8D7CC]'
                            : 'bg-[#FAFBF9] text-[#33413B] border border-[#D4DCD7] hover:bg-white'
                        }`}
                      >
                        <Bookmark
                          className={`w-3.5 h-3.5 ${isSaved ? 'fill-[#0F5143]' : ''}`}
                          aria-hidden="true"
                        />
                        {isSaved ? 'Đã lưu' : 'Lưu căn'}
                      </button>

                      <button
                        type="button"
                        disabled={unit.status === 'Đã bán'}
                        onClick={() => handleBookFromUnit(unit.code, unit.subdivision)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white disabled:opacity-45 cursor-pointer"
                        style={{ backgroundColor: 'var(--accent-primary)' }}
                      >
                        Đặt lịch xem
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: Customer Site Visit Appointments */}
        {customerTab === 'appointments' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-5 bg-white border border-[#E2E7E4] rounded-2xl p-6 space-y-5">
              <div>
                <h1 className="font-display text-2xl font-semibold text-[#12201C]">
                  Đặt lịch tham quan dự án
                </h1>
                <p className="text-xs text-[#52605A] mt-1">
                  Đơn vị phân phối hỗ trợ đón khách tham quan thực địa khu du lịch suối khoáng nóng
                  Mỹ Lâm.
                </p>
              </div>

              <form onSubmit={handleVisitSubmit} className="space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="visit-time"
                    className="block text-xs font-semibold text-[#33413B] mb-1.5"
                  >
                    Khung giờ mong muốn
                  </label>
                  <input
                    id="visit-time"
                    type="text"
                    value={visitTime}
                    onChange={(e) => setVisitTime(e.target.value)}
                    placeholder="Ví dụ: 09:30 Thứ 7"
                    className="w-full h-10 px-3 text-sm bg-[#FAFBF9] border border-[#D4DCD7] rounded-lg focus:outline-none focus:border-[#0F5143]"
                  />
                  {visitErrors.time && (
                    <p className="text-xs text-[#B91C1C] mt-1">{visitErrors.time}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="visit-subdivision"
                    className="block text-xs font-semibold text-[#33413B] mb-1.5"
                  >
                    Phân khu muốn tham quan
                  </label>
                  <select
                    id="visit-subdivision"
                    value={visitSubdivision}
                    onChange={(e) =>
                      setVisitSubdivision(e.target.value as SubdivisionId | 'Tất cả')
                    }
                    className="w-full h-10 px-3 text-sm bg-[#FAFBF9] border border-[#D4DCD7] rounded-lg focus:outline-none focus:border-[#0F5143]"
                  >
                    <option value="A">Phân khu A · Biệt thự ven hồ</option>
                    <option value="B">Phân khu B · Biệt thự trong rừng</option>
                    <option value="C">Phân khu C · Biệt thự đồi & golf</option>
                    <option value="D">Phân khu D · Liền kề thương mại</option>
                    <option value="Tất cả">Tham quan tổng thể cả 4 phân khu</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="visit-detail"
                    className="block text-xs font-semibold text-[#33413B] mb-1.5"
                  >
                    Nội dung yêu cầu
                  </label>
                  <textarea
                    id="visit-detail"
                    rows={3}
                    value={visitDetail}
                    onChange={(e) => setVisitDetail(e.target.value)}
                    placeholder="Ví dụ: Xem biệt thự song lập ven hồ & trải nghiệm khoáng nóng Mỹ Lâm"
                    className="w-full p-3 text-sm bg-[#FAFBF9] border border-[#D4DCD7] rounded-lg focus:outline-none focus:border-[#0F5143]"
                  />
                  {visitErrors.detail && (
                    <p className="text-xs text-[#B91C1C] mt-1">{visitErrors.detail}</p>
                  )}
                </div>

                {visitSuccess && (
                  <p
                    role="status"
                    className="text-xs text-[#0F5143] bg-[#EDF7F3] border border-[#C5E0D6] rounded-lg px-3 py-2.5"
                  >
                    {visitSuccess}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full h-10 rounded-lg text-xs font-semibold text-white cursor-pointer"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  Xác nhận đặt lịch tham quan
                </button>
              </form>
            </section>

            <section className="lg:col-span-7 bg-white border border-[#E2E7E4] rounded-2xl p-6 space-y-4">
              <h2 className="text-base font-semibold text-[#12201C]">
                Danh sách lịch hẹn của anh/chị ({myAppointments.length})
              </h2>
              <div className="divide-y divide-[#EFF2F0]">
                {myAppointments.map((apt) => (
                  <div
                    key={apt.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="space-y-0.5">
                      <p className="text-sm font-semibold text-[#12201C]">{apt.detail}</p>
                      <p className="text-xs text-[#52605A]">
                        Giờ hẹn: <span className="font-mono-tabular font-semibold">{apt.time}</span>{' '}
                        · Phân khu {apt.subdivision}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-[#0F5143] bg-[#EDF7F3] px-2.5 py-1 rounded-md self-start sm:self-center">
                      {apt.status}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
