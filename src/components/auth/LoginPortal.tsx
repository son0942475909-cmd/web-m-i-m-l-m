import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Handshake,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { MY_LAM_PHOTOS, type MyLamPhoto } from '../../data/myLamPhotos';
import { useSpringTown } from '../../services/store';
import type { UserRole } from '../../types/realEstate';
import { getRoleLabel, resolvePortalViewForRole } from '../../utils/realEstateLogic';

interface RoleConfig {
  id: UserRole;
  label: string;
  shortTag: string;
  headline: string;
  subtitle: string;
  heroImage: MyLamPhoto;
  portalName: string;
  demoIdentity: string;
  icon: React.ComponentType<{ className?: string }>;
  highlights: string[];
  securityNote: string;
}

const ROLE_CONFIGS: RoleConfig[] = [
  {
    id: 'customer',
    label: 'Khách hàng',
    shortTag: 'Người mua & Đầu tư',
    headline: 'Không gian chọn căn & theo dõi hồ sơ riêng tư',
    subtitle:
      'Lưu danh sách biệt thự yêu thích, đặt lịch tham quan thực tế khu du lịch suối khoáng Mỹ Lâm và theo dõi tiến độ giữ chỗ minh bạch.',
    heroImage: MY_LAM_PHOTOS.wavePool,
    portalName: 'Cổng Khách hàng',
    demoIdentity: 'Khách mẫu 1 · Tài khoản trải nghiệm',
    icon: UserCheck,
    highlights: [
      'Lưu và so sánh các mã căn thấp tầng tại 4 phân khu A, B, C, D',
      'Đặt lịch tham quan khu du lịch suối khoáng nóng Mỹ Lâm',
      'Theo dõi tiến độ hồ sơ Booking, Đặt cọc và ký HĐMB cá nhân',
    ],
    securityNote:
      'Tài khoản Google đăng ký mới được kích hoạt ngay ở vai trò Khách hàng; dữ liệu yêu thích được bảo vệ riêng tư theo từng tài khoản.',
  },
  {
    id: 'partner',
    label: 'Đối tác',
    shortTag: 'Đại lý F1 & Môi giới',
    headline: 'Cổng phân phối giỏ hàng & ghi nhận khách giới thiệu',
    subtitle:
      'Tra cứu trạng thái quỹ căn và 46 dự án tham khảo theo thời gian thực, gửi thông tin khách hàng giữ chỗ nhanh và theo dõi tiến độ giao dịch.',
    heroImage: MY_LAM_PHOTOS.jTown,
    portalName: 'Cổng Đối tác',
    demoIdentity: 'Đối tác mẫu 1 · Đại lý F1 mẫu (ML-F1-008)',
    icon: Handshake,
    highlights: [
      'Xem sơ đồ dự án & giỏ hàng phân phối liên kết hai chiều theo 46 dự án',
      'Đăng ký khách hàng giới thiệu & khóa quyền ưu tiên giữ chỗ',
      'Theo dõi tiến độ xử lý hồ sơ khách và chính sách hoa hồng theo thông báo chủ đầu tư',
    ],
    securityNote:
      'Đối tác chỉ xem được hồ sơ khách do chính mình giới thiệu. Tài khoản Google đăng ký mới sẽ gửi yêu cầu duyệt đối tác tới Quản trị viên.',
  },
  {
    id: 'admin',
    label: 'Quản trị viên',
    shortTag: 'Điều hành & CRM',
    headline: 'Trung tâm điều hành bảng hàng, CRM & phân quyền',
    subtitle:
      'Quản lý tập trung quỹ căn Vinhomes Mỹ Lâm, chăm sóc khách hàng, phê duyệt tài khoản đối tác và tùy biến trực tiếp Web dự án.',
    heroImage: MY_LAM_PHOTOS.vinpearl,
    portalName: 'Trang Quản trị',
    demoIdentity: 'Quản lý dự án · Quyền điều hành toàn hệ thống',
    icon: ShieldCheck,
    highlights: [
      'Cập nhật bảng hàng, giá bán và lọc trực tiếp trên Mặt bằng tổng',
      'Chăm sóc khách hàng từ Web dự án & Đối tác với Nhật ký chăm sóc',
      'Phê duyệt tài khoản Đối tác và tùy chỉnh giao diện Web dự án trực tiếp',
    ],
    securityNote:
      'Chỉ tài khoản Google nằm trong danh sách quản trị được ủy quyền mới có quyền đọc/ghi toàn bộ dữ liệu CRM trên Cloud.',
  },
];

export function LoginPortal() {
  const {
    signInWithGoogleForRole,
    enterDemoRole,
    demoModeEnabled,
    navigate,
    currentProfile,
    logout,
    authError,
    authNotice,
  } = useSpringTown();

  const [selectedRole, setSelectedRole] = useState<UserRole>('customer');
  const [agencyName, setAgencyName] = useState('');
  const [loadingGoogle, setLoadingGoogle] = useState(false);

  const activeConfig = ROLE_CONFIGS.find((r) => r.id === selectedRole) ?? ROLE_CONFIGS[0];

  const handleGoogleLogin = async () => {
    setLoadingGoogle(true);
    try {
      await signInWithGoogleForRole(selectedRole, agencyName);
    } finally {
      setLoadingGoogle(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4EFEA] text-[#17221E] flex flex-col">
      {/* Clean top bar */}
      <header className="border-b border-[#E2DDD4] bg-[#F4EFEA]/95 backdrop-blur">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate('public')}
            className="inline-flex items-center gap-2 text-xs font-medium text-[#52605A] hover:text-[#12201C] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Về trang web dự án
          </button>

          <button
            type="button"
            onClick={() => navigate('public')}
            className="text-sm tracking-[0.14em] text-[#12201C] whitespace-nowrap cursor-pointer"
          >
            VINHOMES <strong className="font-bold">MỸ LÂM</strong>
          </button>

          <div className="text-xs text-[#687871] hidden sm:block">
            Hệ thống tài khoản 3 đối tượng
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 lg:px-10 py-8 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left Editorial Role Context Panel */}
        <section
          aria-label="Thông tin vai trò đăng nhập"
          className="lg:col-span-5 relative overflow-hidden rounded-2xl border border-[#1E352E] bg-[#12201C] text-white p-7 sm:p-9 flex flex-col justify-between min-h-[360px]"
        >
          <img
            src={activeConfig.heroImage.src}
            srcSet={activeConfig.heroImage.srcSet}
            sizes="(max-width: 1023px) 100vw, 50vw"
            alt={activeConfig.portalName}
            className="absolute inset-0 w-full h-full object-cover opacity-25 transition-opacity duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D1A16] via-[#0F241E]/85 to-[#0F241E]/70" />

          <div className="relative z-10 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.12em] uppercase text-[#C9A86A]">
                <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                {activeConfig.portalName}
              </span>
              <span className="text-[11px] font-mono-tabular text-white/70">
                {activeConfig.shortTag}
              </span>
            </div>

            <div className="space-y-3">
              <h1 className="font-display text-3xl sm:text-4xl font-semibold leading-tight text-white">
                {activeConfig.headline}
              </h1>
              <p className="text-sm text-white/80 leading-relaxed">{activeConfig.subtitle}</p>
            </div>

            <ul className="space-y-3 pt-2 border-t border-white/15">
              {activeConfig.highlights.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-white/90">
                  <CheckCircle2
                    className="w-4 h-4 text-[#C9A86A] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative z-10 pt-6 mt-6 border-t border-white/15">
            <p className="text-xs text-white/70 leading-relaxed">{activeConfig.securityNote}</p>
          </div>
        </section>

        {/* Right 3-Role Login Form & Access Controls */}
        <section
          aria-label="Chọn đối tượng và đăng nhập"
          className="lg:col-span-7 bg-white border border-[#E2E7E4] rounded-2xl p-7 sm:p-10 flex flex-col justify-between space-y-7"
        >
          <div className="space-y-6">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9A743B]">
                Đăng nhập hệ thống · Vinhomes Mỹ Lâm
              </p>
              <h2 className="font-display text-3xl font-semibold text-[#12201C]">
                Chọn đối tượng truy cập
              </h2>
              <p className="text-sm text-[#52605A]">
                Mỗi vai trò có không gian làm việc và phạm vi phân quyền dữ liệu riêng biệt.
              </p>
            </div>

            {/* Active Session Banner if already signed in */}
            {currentProfile && (
              <div className="rounded-xl border border-[#CFE0D9] bg-[#F4F9F6] px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-[#17362D]">
                  <p className="font-semibold">
                    Đang đăng nhập: {currentProfile.displayName} ({getRoleLabel(currentProfile.role)})
                  </p>
                  <p className="text-[#456358] mt-0.5">{currentProfile.email}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => navigate(resolvePortalViewForRole(currentProfile.role))}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  >
                    Vào cổng của tôi
                  </button>
                  <button
                    type="button"
                    onClick={() => void logout()}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium border border-[#D4DCD7] bg-white text-[#33413B] hover:bg-[#F5F8F6] cursor-pointer"
                  >
                    Đăng xuất
                  </button>
                </div>
              </div>
            )}

            {/* 3-Role Selector Tabs */}
            <div
              role="tablist"
              aria-label="Chọn vai trò đăng nhập"
              className="grid grid-cols-1 sm:grid-cols-3 gap-3"
            >
              {ROLE_CONFIGS.map((role) => {
                const Icon = role.icon;
                const isSelected = selectedRole === role.id;
                return (
                  <button
                    key={role.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setSelectedRole(role.id)}
                    className={`text-left rounded-xl border p-4 transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#0F5143] bg-[#F2F7F5] shadow-[0_0_0_1px_#0F5143]'
                        : 'border-[#E2E7E4] bg-[#FAFBF9] hover:border-[#BFCBC5] hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span
                        className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                          isSelected
                            ? 'bg-[#0F5143] text-white'
                            : 'bg-white border border-[#E2E7E4] text-[#45544E]'
                        }`}
                      >
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </span>
                      {isSelected && (
                        <span className="text-[11px] font-semibold text-[#0F5143]">Đang chọn</span>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-[#12201C]">{role.label}</p>
                    <p className="text-xs text-[#52605A] mt-0.5">{role.shortTag}</p>
                  </button>
                );
              })}
            </div>

            {/* Contextual Agency input for Partner registration */}
            {selectedRole === 'partner' && (
              <div className="space-y-1.5">
                <label
                  htmlFor="partner-agency-name"
                  className="block text-xs font-semibold text-[#33413B]"
                >
                  Tên sàn liên kết / đại lý (tùy chọn khi đăng ký Đối tác lần đầu)
                </label>
                <input
                  id="partner-agency-name"
                  type="text"
                  maxLength={120}
                  value={agencyName}
                  onChange={(e) => setAgencyName(e.target.value)}
                  placeholder="Ví dụ: Đại lý F1 mẫu"
                  className="w-full h-11 px-3.5 text-sm bg-[#FAFBF9] border border-[#D4DCD7] rounded-lg focus:outline-none focus:border-[#0F5143]"
                />
              </div>
            )}

            {/* Primary Authentication Actions */}
            <div className="space-y-3 pt-1">
              <button
                type="button"
                disabled={loadingGoogle}
                onClick={handleGoogleLogin}
                className="w-full h-12 px-5 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2.5 transition-opacity hover:opacity-95 disabled:opacity-60 cursor-pointer"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                {loadingGoogle
                  ? 'Đang xác thực với Google...'
                  : `Đăng nhập bằng Google · ${activeConfig.label}`}
              </button>

              {authError && (
                <p
                  role="alert"
                  className="text-xs text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3.5 py-2.5 leading-relaxed"
                >
                  {authError}
                </p>
              )}

              {authNotice && (
                <p
                  role="status"
                  className="text-xs text-[#0F5143] bg-[#F2F7F5] border border-[#CFE0D9] rounded-lg px-3.5 py-2.5 leading-relaxed"
                >
                  {authNotice}
                </p>
              )}
            </div>

            {demoModeEnabled ? (
              <>
                <div className="relative flex items-center py-1">
                  <div className="flex-1 border-t border-[#E6EBE8]" />
                  <span className="px-3 text-xs text-[#687871]">
                    hoặc trải nghiệm nhanh không cần tài khoản
                  </span>
                  <div className="flex-1 border-t border-[#E6EBE8]" />
                </div>

                {/* Instant Demo Preview Entry for Selected Role */}
                <div className="rounded-xl border border-[#E2E7E4] bg-[#FAFBF9] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-[#12201C]">
                      Chế độ xem thử · {activeConfig.portalName}
                    </p>
                    <p className="text-xs text-[#52605A]">{activeConfig.demoIdentity}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => enterDemoRole(selectedRole)}
                    className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg border border-[#12201C] bg-[#12201C] text-white text-xs font-semibold hover:bg-[#243630] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Vào {activeConfig.portalName}
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </>
            ) : (
              <div className="rounded-xl border border-[#DCE6E1] bg-[#F4F8F6] px-4 py-3 text-xs text-[#3B5249] leading-relaxed">
                Chế độ xem thử đã được tắt ở bản vận hành chính thức. Vui lòng sử dụng tài khoản
                Google đã xác minh để truy cập đúng phân quyền.
              </div>
            )}
          </div>

          {/* Quick comparison strip of the 3 roles */}
          <div className="pt-5 border-t border-[#E6EBE8] grid grid-cols-3 gap-3 text-xs">
            <div>
              <p className="font-semibold text-[#12201C]">Khách hàng</p>
              <p className="text-[#687871] mt-0.5">Lưu căn · Đặt lịch · Theo dõi cọc</p>
            </div>
            <div>
              <p className="font-semibold text-[#12201C]">Đối tác</p>
              <p className="text-[#687871] mt-0.5">Giỏ hàng F1 · Giới thiệu khách</p>
            </div>
            <div>
              <p className="font-semibold text-[#12201C]">Quản trị viên</p>
              <p className="text-[#687871] mt-0.5">CRM · Bảng hàng · Duyệt quyền</p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
