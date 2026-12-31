import React, { useCallback, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  BarChart2,
  Bell,
  Briefcase,
  Building2,
  CheckSquare,
  Globe,
  Film,
  Lock,
  LogOut,
  Menu,
  MessageCircle,
  Newspaper,
  Search,
  ShieldAlert,
  Sparkles,
  Tag,
  Users,
  X,
} from 'lucide-react';
import type { AdminTab } from '../../types/realEstate';
import { useSpringTown } from '../../services/store';
import { useModalBehavior } from '../../hooks/useModalBehavior';
import { useResolvedDarkMode } from '../../hooks/useResolvedDarkMode';
import { StaffHomeView } from './StaffHomeView';
import { StaffBusinessHubView } from './StaffBusinessHubView';
import { StaffProjectsMapView } from './StaffProjectsMapView';
import { StaffTasksView } from './StaffTasksView';
import { StaffAIAssistantView } from './StaffAIAssistantView';
import {
  StaffAccountView,
  StaffChatView,
  StaffContentView,
  StaffListingsView,
  StaffNotificationsView,
} from './StaffWorkspaceModules';
import { InventoryView } from './InventoryView';
import { CustomersView } from './CustomersView';
import { WebBuilderView } from './WebBuilderView';
import { SecondaryAdminViews } from './SecondaryAdminViews';
import { StaffToolRibbon } from './StaffToolRibbon';
import { SecurityAlertsView } from './SecurityAlertsView';

const TAB_TITLES: Record<AdminTab, string> = {
  dashboard: 'Trang chủ',
  chat: 'Chat',
  business: 'Kinh doanh',
  content: 'Nội dung',
  account: 'Tài khoản & bảo mật',
  customers: 'Khách hàng',
  project: 'Dự án',
  tasks: 'Công việc',
  'ai-assistant': 'Trợ lý AI bán hàng',
  listings: 'Đăng tin',
  notifications: 'Thông báo',
  inventory: 'Bảng hàng chi tiết',
  appointments: 'Lịch hẹn',
  deals: 'Giao dịch & doanh số',
  news: 'Tin tức dự án',
  media: 'Hình ảnh & video',
  web: 'Web dự án',
  staff: 'Nhân sự & phân quyền',
  settings: 'Cài đặt hệ thống',
  security: 'Bảo mật & cảnh báo',
};

export function AdminLayout() {
  const {
    adminTab,
    setAdminTab,
    navigate,
    notifications,
    listings,
    user,
    currentProfile,
    isCloudAdmin,
    logoutAdmin,
    workspaceTheme,
  } = useSpringTown();

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  useModalBehavior(mobileSidebarOpen, () => setMobileSidebarOpen(false));
  const [focusedLeadId, setFocusedLeadId] = useState<string | null>(null);
  const [quickSearchOpen, setQuickSearchOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');
  const [pendingCustomerQuery, setPendingCustomerQuery] = useState<string | null>(null);
  const clearFocusedLead = useCallback(() => setFocusedLeadId(null), []);
  const clearPendingCustomerQuery = useCallback(() => setPendingCustomerQuery(null), []);

  const unreadNotiCount = notifications.filter((n) => !n.read).length;
  const pendingListingsCount = listings.filter((l) => l.approvalStatus === 'Chờ duyệt').length;
  const displayName = currentProfile?.displayName || user?.displayName || 'Quản lý dự án';
  const initials =
    displayName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0])
      .join('')
      .toUpperCase() || 'QL';

  // Resolves 'auto' (18:00–06:00) and 'system' (prefers-color-scheme) as well as explicit modes.
  const isDarkPreference = useResolvedDarkMode(workspaceTheme);

  const primaryNav: {
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'dashboard', label: 'Trang chủ', icon: BarChart2 },
    { id: 'chat', label: 'Chat', icon: MessageCircle },
    { id: 'business', label: 'Kinh doanh', icon: Briefcase },
    { id: 'content', label: 'Nội dung', icon: Newspaper },
    { id: 'account', label: 'Tài khoản', icon: Lock },
  ];

  const toolsNav: {
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'customers', label: 'Khách hàng', icon: Users },
    { id: 'project', label: 'Dự án', icon: Building2 },
    { id: 'media', label: 'Hình ảnh & video', icon: Film },
    { id: 'tasks', label: 'Công việc', icon: CheckSquare },
    { id: 'ai-assistant', label: 'Trợ lý AI bán hàng', icon: Sparkles },
    {
      id: 'listings',
      label: 'Đăng tin',
      icon: Tag,
      badge: pendingListingsCount > 0 ? pendingListingsCount : undefined,
    },
    {
      id: 'notifications',
      label: 'Thông báo',
      icon: Bell,
      badge: unreadNotiCount > 0 ? unreadNotiCount : undefined,
    },
    { id: 'security', label: 'Bảo mật & cảnh báo', icon: ShieldAlert },
  ];

  const handleOpenCustomer = (leadId: string) => {
    setFocusedLeadId(leadId);
    setAdminTab('customers');
  };

  const handleNavClick = (tabId: AdminTab) => {
    setAdminTab(tabId);
    setMobileSidebarOpen(false);
  };

  const sidebarContent = (
    <div className="h-full flex flex-col bg-[#F9F7F1] border-r border-[#E6DFCE] text-[#15241F]">
      {/* Brand Lockup */}
      <div className="px-4 py-4 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => handleNavClick('dashboard')}
          className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
        >
          <div className="w-9 h-9 rounded-full bg-[#12201C] border border-[#D4A373] text-[#F1D8B8] text-xs font-bold flex items-center justify-center shrink-0">
            ML
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#15241F] leading-tight truncate">
              Vinhomes Mỹ Lâm
            </p>
            <p className="text-[11px] text-[#6B766F] truncate">App quản lý</p>
          </div>
        </button>
        <button
          type="button"
          aria-label="Đóng thanh điều hướng"
          onClick={() => setMobileSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-[#5A6760] hover:bg-[#EFEAD9]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-4" aria-label="Menu ứng dụng nhân viên">
        <ul className="space-y-1">
          {primaryNav.map((item) => {
            const Icon = item.icon;
            const active = adminTab === item.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0E5B45] text-white font-semibold shadow-xs'
                      : 'text-[#2A3832] hover:bg-[#EFEAD9]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </button>
              </li>
            );
          })}
        </ul>

        <div className="border-t border-[#E6DFCE] pt-3">
          <p className="px-3.5 mb-2 text-[11px] font-bold tracking-wider text-[#7A847E]">
            CÔNG CỤ
          </p>
          <ul className="space-y-1">
            {toolsNav.map((item) => {
              const Icon = item.icon;
              const active =
                adminTab === item.id ||
                (item.id === 'project' && adminTab === 'inventory');
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0E5B45] text-white font-semibold shadow-xs'
                        : 'text-[#2A3832] hover:bg-[#EFEAD9]'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {typeof item.badge === 'number' && (
                      <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#DC2626] text-white text-[11px] font-bold font-mono-tabular flex items-center justify-center shrink-0">
                        {item.badge}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>

      {/* Bottom User & Quick Exit Controls */}
      <div className="p-3.5 border-t border-[#E6DFCE] space-y-2.5">
        <button
          type="button"
          onClick={() => handleNavClick('account')}
          className="w-full flex items-center gap-2.5 p-1.5 rounded-xl hover:bg-[#EFEAD9] text-left transition-colors cursor-pointer"
        >
          <div className="w-9 h-9 rounded-full bg-[#D9D3C2] text-[#15241F] text-xs font-bold flex items-center justify-center shrink-0">
            {initials}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#15241F] truncate">{displayName}</p>
            <p className="text-[11px] text-[#6B766F] truncate">
              {isCloudAdmin ? 'Quản lý · Cloud' : 'Quản lý'}
            </p>
          </div>
        </button>

        <div className="space-y-0.5 text-xs">
          <button
            type="button"
            onClick={() => navigate('login')}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[#0E5B45] font-medium hover:bg-[#EDF5F1] transition-colors cursor-pointer"
          >
            <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Đổi vai trò</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('public')}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[#3D4B45] hover:bg-[#EFEAD9] transition-colors cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Xem website</span>
          </button>
          <button
            type="button"
            onClick={() => void logoutAdmin()}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[#C53030] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </div>
    </div>
  );

  const showBackArrow = adminTab !== 'dashboard';

  return (
    <div
      data-admin-theme={isDarkPreference ? 'dark' : 'light'}
      className={`min-h-screen flex ${
        isDarkPreference
          ? 'bg-[#121916] text-[#F1F5F3]'
          : 'bg-gradient-to-b from-[#EDE6D0] via-[#F6F3EA] to-[#F7F5EE] text-[#15241F]'
      }`}
    >
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[236px] shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Menu ứng dụng nhân viên di động"
        >
          <div className="w-64 max-w-[82vw] h-full">{sidebarContent}</div>
          <button
            type="button"
            aria-label="Đóng lớp phủ"
            className="flex-1 bg-black/40"
            onClick={() => setMobileSidebarOpen(false)}
          />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar matching reference screenshots */}
        <header className="sticky top-0 z-30 h-14 px-5 lg:px-8 flex items-center justify-between gap-4 border-b border-[#E3DCC6]/80 bg-[#EDE6D0]/85 backdrop-blur-md">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              aria-label="Mở menu quản trị"
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#15241F] hover:bg-white/60"
            >
              <Menu className="w-5 h-5" />
            </button>

            {showBackArrow && (
              <button
                type="button"
                aria-label="Quay lại Trang chủ"
                onClick={() => setAdminTab('dashboard')}
                className="p-1.5 -ml-1 rounded-lg text-[#0E5B45] hover:bg-white/60 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}

            {/* Top-bar title is a <p>: each view renders its own page heading */}
            <p className="text-base sm:text-lg font-bold text-[#15241F] truncate" aria-live="polite">
              {adminTab === 'dashboard' ? (
                <>
                  <span className="font-normal text-[#4B5852]">Xin chào, </span>
                  {displayName}
                </>
              ) : (
                TAB_TITLES[adminTab]
              )}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              aria-label="Tìm kiếm nhanh"
              onClick={() => setQuickSearchOpen((v) => !v)}
              className="w-9 h-9 rounded-xl text-[#0E5B45] hover:bg-white/70 flex items-center justify-center transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              aria-label="Mở thông báo"
              onClick={() => setAdminTab('notifications')}
              className="relative w-9 h-9 rounded-xl text-[#0E5B45] hover:bg-white/70 flex items-center justify-center transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadNotiCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-bold font-mono-tabular flex items-center justify-center">
                  {unreadNotiCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Optional Quick Jump Search Bar */}
        {quickSearchOpen && (
          <div className="px-5 lg:px-8 pt-3">
            <div className="max-w-xl bg-white border border-[#E7E1CF] rounded-xl p-2 flex items-center gap-2 shadow-sm">
              <Search className="w-4 h-4 text-[#6B766F] ml-2 shrink-0" aria-hidden="true" />
              <input
                type="text"
                autoFocus
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && quickQuery.trim()) {
                    setPendingCustomerQuery(quickQuery.trim());
                    setAdminTab('customers');
                    setQuickSearchOpen(false);
                    setQuickQuery('');
                  } else if (e.key === 'Escape') {
                    setQuickSearchOpen(false);
                  }
                }}
                aria-label="Tìm nhanh khách hàng theo tên, SĐT hoặc nhu cầu"
                placeholder="Gõ tên / SĐT / nhu cầu rồi nhấn Enter để lọc khách hàng..."
                className="flex-1 h-8 text-xs bg-transparent focus:outline-none text-[#15241F]"
              />
              <button
                type="button"
                onClick={() => setQuickSearchOpen(false)}
                aria-label="Đóng tìm kiếm"
                className="p-1 text-[#6B766F] hover:text-[#15241F]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 p-5 lg:p-7 max-w-[1360px] w-full mx-auto">
          {adminTab === 'dashboard' && <StaffHomeView onOpenCustomer={handleOpenCustomer} />}
          {adminTab === 'chat' && <StaffChatView />}
          {adminTab === 'business' && <StaffBusinessHubView />}
          {adminTab === 'content' && <StaffContentView />}
          {adminTab === 'account' && <StaffAccountView />}
          {adminTab === 'project' && <StaffProjectsMapView />}
          {adminTab === 'tasks' && <StaffTasksView />}
          {adminTab === 'ai-assistant' && (
            <StaffAIAssistantView onOpenCustomer={handleOpenCustomer} />
          )}
          {adminTab === 'listings' && <StaffListingsView />}
          {adminTab === 'notifications' && <StaffNotificationsView />}
          {adminTab === 'security' && <SecurityAlertsView />}
          {adminTab === 'customers' && (
            <div className="space-y-4">
              <StaffToolRibbon />
              <CustomersView
                initialSelectedId={focusedLeadId}
                onClearInitial={clearFocusedLead}
                initialQuery={pendingCustomerQuery}
                onClearInitialQuery={clearPendingCustomerQuery}
              />
            </div>
          )}
          {adminTab === 'inventory' && (
            <div className="space-y-4">
              <StaffToolRibbon />
              <InventoryView />
            </div>
          )}
          {adminTab === 'web' && (
            <div className="space-y-4">
              <StaffToolRibbon />
              <WebBuilderView />
            </div>
          )}
          {(adminTab === 'appointments' ||
            adminTab === 'deals' ||
            adminTab === 'news' ||
            adminTab === 'media' ||
            adminTab === 'staff' ||
            adminTab === 'settings') && (
            <div className="space-y-4">
              <StaffToolRibbon />
              <SecondaryAdminViews tab={adminTab} />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
