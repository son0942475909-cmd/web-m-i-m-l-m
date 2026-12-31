import React, { useState } from 'react';
import { CheckCircle2, CloudUpload, Plus } from 'lucide-react';
import { GALLERY_PHOTOS, HEADLINE_METRICS, SUBDIVISIONS } from '../../data/projectData';
import type {
  AdminTab,
  AppointmentStatus,
  DealStage,
  PartnerReferralStatus,
  SubdivisionId,
  UserRole,
} from '../../types/realEstate';
import { useSpringTown } from '../../services/store';
import { VideoManager } from './VideoManager';
import { PARTNER_REFERRAL_STATUS_OPTIONS } from '../../services/firestoreQueryLogic';
import { getRoleLabel } from '../../utils/realEstateLogic';

interface SecondaryAdminViewsProps {
  tab: AdminTab;
}

export function SecondaryAdminViews({ tab }: SecondaryAdminViewsProps) {
  const {
    appointments,
    addAppointment,
    updateAppointmentStatus,
    deals,
    addDeal,
    updateDealStage,
    news,
    toggleNewsPublished,
    addNewsArticle,
    staff,
    accounts,
    approvePartnerAccount,
    updateAccountRole,
    partnerReferrals,
    updatePartnerReferralStatus,
    isCloudAdmin,
    user,
    seedDemoToCloud,
    signInWithGoogle,
    pagination,
    loadMoreCollection,
  } = useSpringTown();

  // Appointment form state
  const [aptTime, setAptTime] = useState('15:00');
  const [aptCustomer, setAptCustomer] = useState('');
  const [aptDetail, setAptDetail] = useState('');
  const [aptZone, setAptZone] = useState<SubdivisionId | 'Tất cả'>('A');

  // Deal form state
  const [dealUnit, setDealUnit] = useState('A-012');
  const [dealCustomer, setDealCustomer] = useState('');
  const [dealValue, setDealValue] = useState('Giữ chỗ ưu tiên');

  // News form state
  const [newsTitle, setNewsTitle] = useState('');
  const [newsSummary, setNewsSummary] = useState('');
  const [newsCategory, setNewsCategory] = useState('Hạ tầng');

  // Cloud sync message
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  if (tab === 'appointments') {
    const handleAddApt = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!aptCustomer.trim() || !aptDetail.trim()) return;
      await addAppointment({
        time: aptTime,
        customerName: aptCustomer.trim(),
        detail: aptDetail.trim(),
        status: 'Hẹn xem dự án',
        subdivision: aptZone,
      });
      setAptCustomer('');
      setAptDetail('');
    };

    return (
      <div className="space-y-6">
        <div>
          <p className="text-xs text-[#52605A]">Kinh doanh · Lịch hẹn</p>
          <h1 className="font-display text-3xl lg:text-4xl font-semibold text-[#12201C] mt-1">
            Lịch hẹn tư vấn & xem dự án
          </h1>
        </div>

        <form
          onSubmit={handleAddApt}
          className="bg-white border border-[#E2E7E4] rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end"
        >
          <div className="lg:col-span-2">
            <label htmlFor="apt-time" className="block text-xs font-semibold mb-1">
              Giờ hẹn
            </label>
            <input
              id="apt-time"
              type="text"
              value={aptTime}
              onChange={(e) => setAptTime(e.target.value)}
              className="w-full h-10 px-3 text-sm font-mono-tabular border border-[#D8DFDB] rounded-lg"
            />
          </div>
          <div className="lg:col-span-3">
            <label htmlFor="apt-cust" className="block text-xs font-semibold mb-1">
              Khách hàng
            </label>
            <input
              id="apt-cust"
              type="text"
              value={aptCustomer}
              onChange={(e) => setAptCustomer(e.target.value)}
              placeholder="Tên khách hàng"
              className="w-full h-10 px-3 text-sm border border-[#D8DFDB] rounded-lg"
            />
          </div>
          <div className="lg:col-span-4">
            <label htmlFor="apt-detail" className="block text-xs font-semibold mb-1">
              Nội dung hẹn
            </label>
            <input
              id="apt-detail"
              type="text"
              value={aptDetail}
              onChange={(e) => setAptDetail(e.target.value)}
              placeholder="Xem nhà mẫu · Phân khu A"
              className="w-full h-10 px-3 text-sm border border-[#D8DFDB] rounded-lg"
            />
          </div>
          <div className="lg:col-span-1">
            <label htmlFor="apt-zone" className="block text-xs font-semibold mb-1">
              Khu
            </label>
            <select
              id="apt-zone"
              value={aptZone}
              onChange={(e) => setAptZone(e.target.value as SubdivisionId | 'Tất cả')}
              className="w-full h-10 px-2 text-sm border border-[#D8DFDB] rounded-lg"
            >
              <option value="A">A</option>
              <option value="B">B</option>
              <option value="C">C</option>
              <option value="D">D</option>
            </select>
          </div>
          <div className="lg:col-span-2">
            <button
              type="submit"
              className="w-full h-10 px-4 text-xs font-semibold text-white rounded-lg inline-flex items-center justify-center gap-1.5"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Thêm lịch
            </button>
          </div>
        </form>

        <div className="bg-white border border-[#E2E7E4] rounded-xl divide-y divide-[#E6EBE8]">
          {appointments.map((apt) => (
            <div
              key={apt.id}
              className="p-4 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4">
                <span className="font-mono-tabular text-sm font-semibold text-[#0F5143] bg-[#EBF3F0] px-2.5 py-1 rounded">
                  {apt.time}
                </span>
                <div>
                  <p className="text-sm font-semibold text-[#12201C]">{apt.customerName}</p>
                  <p className="text-xs text-[#52605A]">
                    {apt.detail} · Phân khu {apt.subdivision}
                  </p>
                </div>
              </div>
              <select
                aria-label={`Trạng thái lịch hẹn ${apt.customerName}`}
                value={apt.status}
                onChange={(e) =>
                  void updateAppointmentStatus(apt.id, e.target.value as AppointmentStatus)
                }
                className="h-8 px-2.5 text-xs font-medium bg-[#FAFBF9] border border-[#D8DFDB] rounded-lg"
              >
                <option value="Hẹn xem dự án">Hẹn xem dự án</option>
                <option value="Gọi tư vấn">Gọi tư vấn</option>
                <option value="Ký đặt cọc">Ký đặt cọc</option>
                <option value="Hoàn thành">Hoàn thành</option>
              </select>
            </div>
          ))}
        </div>
        {pagination.appointments.hasMore && (
          <div className="flex justify-center">
            <button
              type="button"
              disabled={pagination.appointments.loading}
              onClick={() => void loadMoreCollection('appointments')}
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#C4DAD3] bg-white text-[#0F5143] hover:bg-[#EBF3F0] disabled:opacity-60 cursor-pointer"
            >
              {pagination.appointments.loading ? 'Đang tải...' : 'Tải thêm lịch hẹn'}
            </button>
          </div>
        )}
      </div>
    );
  }

  if (tab === 'deals') {
    const handleAddDeal = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!dealCustomer.trim() || !dealUnit.trim()) return;
      await addDeal({
        unitCode: dealUnit.trim().toUpperCase(),
        customerName: dealCustomer.trim(),
        stage: 'Booking',
        valueLabel: dealValue.trim() || 'Booking thiện chí',
        staffName: 'Nhân viên 1',
      });
      setDealCustomer('');
    };

    return (
      <div className="space-y-6">
        <div>
          <p className="text-xs text-[#52605A]">Kinh doanh · Giao dịch</p>
          <h1 className="font-display text-3xl lg:text-4xl font-semibold text-[#12201C] mt-1">
            Tiến độ giao dịch · Booking · Cọc · HĐMB
          </h1>
        </div>

        <form
          onSubmit={handleAddDeal}
          className="bg-white border border-[#E2E7E4] rounded-xl p-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
        >
          <div className="sm:col-span-2">
            <label htmlFor="deal-unit" className="block text-xs font-semibold mb-1">
              Mã căn
            </label>
            <input
              id="deal-unit"
              type="text"
              value={dealUnit}
              onChange={(e) => setDealUnit(e.target.value)}
              className="w-full h-10 px-3 text-sm font-mono-tabular border border-[#D8DFDB] rounded-lg"
            />
          </div>
          <div className="sm:col-span-4">
            <label htmlFor="deal-customer" className="block text-xs font-semibold mb-1">
              Khách hàng
            </label>
            <input
              id="deal-customer"
              type="text"
              value={dealCustomer}
              onChange={(e) => setDealCustomer(e.target.value)}
              placeholder="Họ tên khách giao dịch"
              className="w-full h-10 px-3 text-sm border border-[#D8DFDB] rounded-lg"
            />
          </div>
          <div className="sm:col-span-4">
            <label htmlFor="deal-note" className="block text-xs font-semibold mb-1">
              Ghi chú giao dịch
            </label>
            <input
              id="deal-note"
              type="text"
              value={dealValue}
              onChange={(e) => setDealValue(e.target.value)}
              className="w-full h-10 px-3 text-sm border border-[#D8DFDB] rounded-lg"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              className="w-full h-10 px-4 text-xs font-semibold text-white rounded-lg"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              Tạo giao dịch
            </button>
          </div>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {(['Booking', 'Đặt cọc', 'HĐMB'] as DealStage[]).map((stage) => {
            const stageDeals = deals.filter((d) => d.stage === stage);
            return (
              <div
                key={stage}
                className="bg-white border border-[#E2E7E4] rounded-xl p-5 space-y-4"
              >
                <div className="flex items-center justify-between pb-3 border-b border-[#E6EBE8]">
                  <h2 className="text-sm font-semibold text-[#12201C]">{stage}</h2>
                  <span className="font-mono-tabular text-xs font-semibold text-[#52605A]">
                    {stageDeals.length}
                  </span>
                </div>
                <div className="space-y-3">
                  {stageDeals.map((deal) => (
                    <div
                      key={deal.id}
                      className="p-3.5 rounded-lg border border-[#E6EBE8] bg-[#FAFBF9] space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono-tabular text-xs font-bold text-[#0F5143]">
                          {deal.unitCode}
                        </span>
                        <span className="text-[11px] text-[#687871]">{deal.updatedLabel}</span>
                      </div>
                      <p className="text-sm font-semibold text-[#12201C]">{deal.customerName}</p>
                      <p className="text-xs text-[#52605A]">{deal.valueLabel}</p>
                      <select
                        aria-label={`Chuyển giai đoạn giao dịch ${deal.unitCode}`}
                        value={deal.stage}
                        onChange={(e) =>
                          void updateDealStage(deal.id, e.target.value as DealStage)
                        }
                        className="w-full h-8 px-2 text-xs bg-white border border-[#D8DFDB] rounded"
                      >
                        <option value="Booking">Booking</option>
                        <option value="Đặt cọc">Đặt cọc</option>
                        <option value="HĐMB">HĐMB</option>
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        {pagination.deals.hasMore && (
          <div className="flex justify-center">
            <button
              type="button"
              disabled={pagination.deals.loading}
              onClick={() => void loadMoreCollection('deals')}
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#C4DAD3] bg-white text-[#0F5143] hover:bg-[#EBF3F0] disabled:opacity-60 cursor-pointer"
            >
              {pagination.deals.loading ? 'Đang tải...' : 'Tải thêm giao dịch'}
            </button>
          </div>
        )}
      </div>
    );
  }

  if (tab === 'project') {
    return (
      <div className="space-y-6">
        <div>
          <p className="text-xs text-[#52605A]">Nội dung · Dự án</p>
          <h1 className="font-display text-3xl lg:text-4xl font-semibold text-[#12201C] mt-1">
            Hồ sơ quy hoạch Vinhomes Mỹ Lâm
          </h1>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {HEADLINE_METRICS.map((m) => (
            <div key={m.label} className="bg-white border border-[#E2E7E4] rounded-xl p-5">
              <p className="font-display text-3xl font-semibold text-[#12201C] tabular-nums">
                {m.value}
              </p>
              <p className="text-xs text-[#52605A] mt-1">{m.label}</p>
            </div>
          ))}
        </div>
        <div className="bg-white border border-[#E2E7E4] rounded-xl divide-y divide-[#E6EBE8]">
          {SUBDIVISIONS.map((s) => (
            <div key={s.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#12201C]">
                  Phân khu {s.id} — {s.name}
                </p>
                <p className="text-xs text-[#52605A] mt-0.5">{s.description}</p>
              </div>
              <span className="font-mono-tabular text-xs font-semibold text-[#0F5143]">
                {s.area} · {s.positionLabel}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (tab === 'news') {
    const handleAddNews = async (e: React.FormEvent) => {
      e.preventDefault();
      if (newsTitle.trim().length < 4 || newsSummary.trim().length < 10) return;
      await addNewsArticle({
        title: newsTitle.trim(),
        summary: newsSummary.trim(),
        category: newsCategory,
        dateLabel: new Date().toLocaleDateString('vi-VN'),
        published: true,
      });
      setNewsTitle('');
      setNewsSummary('');
    };

    return (
      <div className="space-y-6">
        <div>
          <p className="text-xs text-[#52605A]">Nội dung · Tin tức</p>
          <h1 className="font-display text-3xl lg:text-4xl font-semibold text-[#12201C] mt-1">
            Tin tức dự án
          </h1>
          <p className="text-xs text-[#52605A] mt-1">
            Bật mục “Tin tức dự án” trong phần Web dự án để hiển thị các bài đã xuất bản ra trang chủ.
          </p>
        </div>

        <form
          onSubmit={handleAddNews}
          className="bg-white border border-[#E2E7E4] rounded-xl p-5 space-y-3"
        >
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <input
              type="text"
              value={newsTitle}
              onChange={(e) => setNewsTitle(e.target.value)}
              placeholder="Tiêu đề bài viết mới..."
              className="md:col-span-3 h-10 px-3 text-sm border border-[#D8DFDB] rounded-lg"
            />
            <select
              value={newsCategory}
              onChange={(e) => setNewsCategory(e.target.value)}
              className="h-10 px-3 text-sm border border-[#D8DFDB] rounded-lg"
            >
              <option value="Hạ tầng">Hạ tầng</option>
              <option value="Quy hoạch">Quy hoạch</option>
              <option value="Nghỉ dưỡng">Nghỉ dưỡng</option>
              <option value="Chính sách">Chính sách</option>
            </select>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={newsSummary}
              onChange={(e) => setNewsSummary(e.target.value)}
              placeholder="Tóm tắt ngắn nội dung (tối thiểu 10 ký tự)..."
              className="flex-1 h-10 px-3 text-sm border border-[#D8DFDB] rounded-lg"
            />
            <button
              type="submit"
              className="h-10 px-5 text-xs font-semibold text-white rounded-lg shrink-0"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              Đăng tin mới
            </button>
          </div>
        </form>

        <div className="bg-white border border-[#E2E7E4] rounded-xl divide-y divide-[#E6EBE8]">
          {news.map((item) => (
            <div key={item.id} className="p-5 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[#52605A]">
                  {item.category} · <span className="font-mono-tabular">{item.dateLabel}</span>
                </p>
                <h2 className="text-sm font-semibold text-[#12201C] mt-1">{item.title}</h2>
                <p className="text-xs text-[#52605A] mt-1">{item.summary}</p>
              </div>
              <button
                type="button"
                onClick={() => void toggleNewsPublished(item.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg shrink-0 ${
                  item.published
                    ? 'bg-[#EBF3F0] text-[#0F5143]'
                    : 'bg-[#F1F5F9] text-[#52605A]'
                }`}
              >
                {item.published ? 'Đang hiển thị' : 'Đang ẩn'}
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (tab === 'media') {
    return (
      <div className="space-y-6">
        <VideoManager />
        <h2 className="font-display text-xl font-semibold text-[#12201C]">
          Thư viện hình ảnh dự án ({GALLERY_PHOTOS.length})
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {GALLERY_PHOTOS.map((photo) => (
            <div
              key={photo.id}
              className="bg-white border border-[#E2E7E4] rounded-xl overflow-hidden"
            >
              <div className="aspect-[16/10] bg-[#192823]">
                <img
                  src={photo.src}
                  srcSet={photo.srcSet}
                  sizes="(max-width: 639px) 100vw, 33vw"
                  loading="lazy"
                  alt={photo.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-4">
                <p className="text-xs text-[#9C7840]">{photo.category}</p>
                <p className="text-sm font-semibold text-[#12201C] mt-0.5">{photo.title}</p>
                <p className="text-xs text-[#52605A] mt-1">{photo.caption}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (tab === 'staff') {
    const adminCount = accounts.filter((a) => a.role === 'admin').length;
    const partnerCount = accounts.filter((a) => a.role === 'partner').length;
    const customerCount = accounts.filter((a) => a.role === 'customer').length;
    const pendingPartnerCount = accounts.filter(
      (a) => a.requestedRole === 'partner' && a.role !== 'partner',
    ).length;

    return (
      <div className="space-y-8">
        <div>
          <p className="text-xs text-[#52605A]">Hệ thống · Nhân sự & phân quyền</p>
          <h1 className="font-display text-3xl lg:text-4xl font-semibold text-[#12201C] mt-1">
            Phân quyền 3 đối tượng & Đội ngũ kinh doanh
          </h1>
          <p className="text-sm text-[#52605A] mt-1">
            Quản lý tài khoản Quản trị viên, Đối tác phân phối F1 và Khách hàng. Chỉ Quản trị viên mới có quyền duyệt nâng cấp Đối tác.
          </p>
        </div>

        {/* 3-Role Summary KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#E2E7E4] rounded-xl p-5">
            <p className="text-xs text-[#52605A]">Quản trị viên</p>
            <p className="font-display text-3xl font-semibold text-[#12201C] tabular-nums mt-1">
              {adminCount}
            </p>
          </div>
          <div className="bg-white border border-[#E2E7E4] rounded-xl p-5">
            <p className="text-xs text-[#52605A]">Đối tác phân phối</p>
            <p className="font-display text-3xl font-semibold text-[#0F5143] tabular-nums mt-1">
              {partnerCount}
            </p>
          </div>
          <div className="bg-white border border-[#E2E7E4] rounded-xl p-5">
            <p className="text-xs text-[#52605A]">Khách hàng</p>
            <p className="font-display text-3xl font-semibold text-[#12201C] tabular-nums mt-1">
              {customerCount}
            </p>
          </div>
          <div className="bg-white border border-[#E2E7E4] rounded-xl p-5">
            <p className="text-xs text-[#52605A]">Chờ duyệt đối tác</p>
            <p
              className={`font-display text-3xl font-semibold tabular-nums mt-1 ${
                pendingPartnerCount > 0 ? 'text-[#9C7840]' : 'text-[#52605A]'
              }`}
            >
              {pendingPartnerCount}
            </p>
          </div>
        </div>

        {/* 3-Role Accounts Table */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#12201C]">
              Tài khoản hệ thống (Quản trị viên · Đối tác · Khách hàng)
            </h2>
            <span className="text-xs text-[#52605A] font-mono-tabular">
              {accounts.length} tài khoản
            </span>
          </div>

          <div className="bg-white border border-[#E2E7E4] rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[720px]">
              <thead>
                <tr className="border-b border-[#E2E7E4] bg-[#FAFBF9] text-xs font-medium text-[#52605A]">
                  <th className="py-3 px-5">Tài khoản</th>
                  <th className="py-3 px-4">Đơn vị / Mã đối tác</th>
                  <th className="py-3 px-4">Vai trò hiện tại</th>
                  <th className="py-3 px-4">Trạng thái duyệt</th>
                  <th className="py-3 px-5 text-right">Phân quyền & duyệt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6EBE8] text-sm">
                {accounts.map((acc) => {
                  const isPendingPartner =
                    acc.requestedRole === 'partner' && acc.role !== 'partner';
                  return (
                    <tr key={acc.uid} className="hover:bg-[#FAFBF9]">
                      <td className="py-3.5 px-5">
                        <p className="font-semibold text-[#12201C]">{acc.displayName}</p>
                        <p className="font-mono-tabular text-xs text-[#52605A]">{acc.email}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#33413B]">
                        {acc.agencyName ? (
                          <div>
                            <p className="font-medium text-[#12201C]">{acc.agencyName}</p>
                            {acc.partnerCode && (
                              <p className="font-mono-tabular text-[11px] text-[#0F5143]">
                                {acc.partnerCode}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-[#687871]">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-block text-xs font-semibold px-2.5 py-1 rounded ${
                            acc.role === 'admin'
                              ? 'bg-[#12201C] text-white'
                              : acc.role === 'partner'
                                ? 'bg-[#EBF3F0] text-[#0F5143]'
                                : 'bg-[#F3F5F4] text-[#33413B]'
                          }`}
                        >
                          {getRoleLabel(acc.role)}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        {isPendingPartner ? (
                          <span className="font-semibold text-[#9C7840]">
                            Yêu cầu cấp quyền Đối tác
                          </span>
                        ) : (
                          <span className="text-[#52605A]">Đang hoạt động</span>
                        )}
                      </td>
                      <td className="py-3.5 px-5">
                        <div className="flex items-center justify-end gap-2">
                          {isPendingPartner && (
                            <button
                              type="button"
                              onClick={() => void approvePartnerAccount(acc.uid)}
                              className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-white rounded-lg transition-colors whitespace-nowrap"
                              style={{ backgroundColor: 'var(--accent-primary)' }}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                              Duyệt đối tác
                            </button>
                          )}
                          <select
                            aria-label={`Phân quyền tài khoản ${acc.displayName}`}
                            value={acc.role}
                            onChange={(e) =>
                              void updateAccountRole(acc.uid, e.target.value as UserRole)
                            }
                            className="h-8 px-2.5 text-xs font-medium bg-[#FAFBF9] border border-[#D8DFDB] rounded-lg"
                          >
                            <option value="admin">Quản trị viên</option>
                            <option value="partner">Đối tác</option>
                            <option value="customer">Khách hàng</option>
                          </select>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {pagination.accounts.hasMore && (
            <div className="flex justify-end">
              <button
                type="button"
                disabled={pagination.accounts.loading}
                onClick={() => void loadMoreCollection('accounts')}
                className="px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-[#C4DAD3] bg-white text-[#0F5143] hover:bg-[#EBF3F0] disabled:opacity-60 cursor-pointer"
              >
                {pagination.accounts.loading ? 'Đang tải...' : 'Tải thêm tài khoản'}
              </button>
            </div>
          )}
        </section>

        {/* Partner Referrals Review */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#12201C]">
              Hồ sơ khách từ Đối tác giới thiệu
            </h2>
            <span className="text-xs text-[#52605A] font-mono-tabular">
              {partnerReferrals.length} hồ sơ
            </span>
          </div>

          <div className="bg-white border border-[#E2E7E4] rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="border-b border-[#E2E7E4] bg-[#FAFBF9] text-xs font-medium text-[#52605A]">
                  <th className="py-3 px-5">Mã căn</th>
                  <th className="py-3 px-4">Khách hàng</th>
                  <th className="py-3 px-4">Đối tác giới thiệu</th>
                  <th className="py-3 px-4">Hoa hồng dự kiến</th>
                  <th className="py-3 px-5 text-right">Trạng thái hồ sơ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6EBE8] text-sm">
                {partnerReferrals.map((ref) => (
                  <tr key={ref.id} className="hover:bg-[#FAFBF9]">
                    <td className="py-3.5 px-5 font-mono-tabular text-xs font-bold text-[#0F5143]">
                      {ref.unitCode}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-[#12201C]">{ref.customerName}</p>
                      <p className="font-mono-tabular text-xs text-[#52605A]">
                        {ref.customerPhone}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#33413B]">
                      <p className="font-medium text-[#12201C]">{ref.partnerName}</p>
                      <p className="text-[11px] text-[#52605A]">
                        {ref.agencyName || 'Đại lý F1'}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 font-mono-tabular text-xs font-semibold text-[#12201C]">
                      {ref.commissionRate}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <select
                        aria-label={`Trạng thái giới thiệu ${ref.customerName}`}
                        value={ref.status}
                        onChange={(e) =>
                          void updatePartnerReferralStatus(
                            ref.id,
                            e.target.value as PartnerReferralStatus,
                          )
                        }
                        className="h-8 px-2.5 text-xs font-medium bg-[#FAFBF9] border border-[#D8DFDB] rounded-lg"
                      >
                        {PARTNER_REFERRAL_STATUS_OPTIONS.map((statusOption) => (
                          <option key={statusOption} value={statusOption}>
                            {statusOption}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pagination.partnerReferrals.hasMore && (
            <div className="flex justify-end">
              <button
                type="button"
                disabled={pagination.partnerReferrals.loading}
                onClick={() => void loadMoreCollection('partnerReferrals')}
                className="px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-[#C4DAD3] bg-white text-[#0F5143] hover:bg-[#EBF3F0] disabled:opacity-60 cursor-pointer"
              >
                {pagination.partnerReferrals.loading ? 'Đang tải...' : 'Tải thêm hồ sơ giới thiệu'}
              </button>
            </div>
          )}
        </section>

        {/* Internal Sales Team */}
        <section className="space-y-3">
          <h2 className="text-base font-semibold text-[#12201C]">
            Đội ngũ kinh doanh nội bộ Vinhomes Mỹ Lâm
          </h2>
          <div className="bg-white border border-[#E2E7E4] rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E7E4] bg-[#FAFBF9] text-xs font-medium text-[#52605A]">
                  <th className="py-3 px-5">Nhân sự</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Vai trò</th>
                  <th className="py-3 px-5 text-right">Khách đang phụ trách</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6EBE8] text-sm">
                {staff.map((m) => (
                  <tr key={m.id}>
                    <td className="py-3.5 px-5 font-semibold text-[#12201C]">{m.name}</td>
                    <td className="py-3.5 px-4 font-mono-tabular text-xs text-[#52605A]">
                      {m.email}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium text-[#0F5143]">{m.role}</td>
                    <td className="py-3.5 px-5 font-mono-tabular text-right font-semibold">
                      {m.activeLeads}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    );
  }

  // Settings tab
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs text-[#52605A]">Hệ thống · Cài đặt</p>
        <h1 className="font-display text-3xl lg:text-4xl font-semibold text-[#12201C] mt-1">
          Đồng bộ dữ liệu & cấu hình Firebase
        </h1>
      </div>

      <div className="bg-white border border-[#E2E7E4] rounded-xl p-6 space-y-4 max-w-2xl">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-[#12201C]">Trạng thái đồng bộ Cloud</h2>
          <p className="text-sm text-[#52605A]">
            {isCloudAdmin
              ? `Đang kết nối Firebase Firestore với tài khoản quản trị ${user?.email}.`
              : 'Đang hoạt động ở chế độ bản xem thử cục bộ. Đăng nhập Google bằng tài khoản quản trị để đồng bộ dữ liệu đa thiết bị lên Firebase Firestore.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          {!isCloudAdmin ? (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="px-4 py-2.5 text-xs font-semibold text-white rounded-lg"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              Đăng nhập Google quản trị
            </button>
          ) : (
            <button
              type="button"
              onClick={async () => {
                const msg = await seedDemoToCloud();
                setSyncMessage(msg);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white rounded-lg"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              <CloudUpload className="w-4 h-4" aria-hidden="true" />
              Đẩy bảng hàng & cấu hình lên Firestore
            </button>
          )}
        </div>

        {syncMessage && (
          <p className="text-xs font-medium text-[#0F5143] pt-1">{syncMessage}</p>
        )}
      </div>
    </div>
  );
}
