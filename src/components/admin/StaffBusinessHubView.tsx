import React from 'react';
import {
  Building2,
  Calendar,
  CheckSquare,
  ChevronRight,
  Clock,
  FileText,
  FolderClock,
  Globe,
  MessageSquare,
  PhoneCall,
  Sparkles,
  Table2,
  Tag,
  Trophy,
  UserPlus,
  Users,
} from 'lucide-react';
import { useSpringTown } from '../../services/store';

export function StaffBusinessHubView() {
  const { leads, tasks, deals, accounts, setAdminTab } = useSpringTown();

  const unassignedLeadsCount = leads.filter((l) => l.assignee === 'Chưa giao').length;
  const overdueTasksCount = tasks.filter((t) => t.status === 'Quá hạn').length;
  const pendingDealsCount = deals.filter((d) => d.stage === 'Booking').length;
  const pendingPartnersCount = accounts.filter(
    (a) => a.requestedRole === 'partner' && a.role !== 'partner',
  ).length;

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Top 4 Quick Actions */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: '+ Khách mới',
            icon: UserPlus,
            bg: '#2563EB',
            onClick: () => setAdminTab('customers'),
          },
          {
            label: '+ Lịch hẹn',
            icon: Calendar,
            bg: '#E11D48',
            onClick: () => setAdminTab('appointments'),
          },
          {
            label: '+ Giao việc',
            icon: CheckSquare,
            bg: '#16A34A',
            onClick: () => setAdminTab('tasks'),
          },
          {
            label: '+ Giao dịch',
            icon: Trophy,
            bg: '#D97706',
            onClick: () => setAdminTab('deals'),
          },
        ].map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.label}
              type="button"
              onClick={action.onClick}
              className="bg-white border border-[#E7E1CF] hover:border-[#0E5B45]/40 rounded-2xl py-5 px-4 flex flex-col items-center justify-center gap-2.5 shadow-[0_1px_2px_rgba(18,32,28,0.04)] transition-colors cursor-pointer"
            >
              <span
                className="w-10 h-10 rounded-xl text-white flex items-center justify-center"
                style={{ backgroundColor: action.bg }}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
              </span>
              <span className="text-xs font-semibold text-[#15241F]">{action.label}</span>
            </button>
          );
        })}
      </div>

      {/* Cần xử lý */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-[#15241F]">Cần xử lý</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl">
          {[
            {
              count: unassignedLeadsCount,
              label: 'Khách chưa giao',
              icon: Users,
              bg: '#2563EB',
              tab: 'customers' as const,
            },
            {
              count: overdueTasksCount,
              label: 'Việc quá hạn',
              icon: Clock,
              bg: '#E11D48',
              tab: 'tasks' as const,
            },
            {
              count: pendingDealsCount,
              label: 'Hồ sơ giao dịch chờ',
              icon: FolderClock,
              bg: '#D97706',
              tab: 'deals' as const,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => setAdminTab(item.tab)}
                className="text-left bg-white border border-[#E7E1CF] hover:border-[#0E5B45]/40 rounded-2xl p-4 shadow-[0_1px_2px_rgba(18,32,28,0.04)] space-y-2.5 cursor-pointer"
              >
                <span
                  className="w-8 h-8 rounded-lg text-white inline-flex items-center justify-center"
                  style={{ backgroundColor: item.bg }}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-mono-tabular text-2xl font-bold text-[#15241F]">
                    {item.count}
                  </p>
                  <p className="text-xs text-[#6B766F]">{item.label}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Khách hàng & chăm sóc */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-[#15241F]">Khách hàng & chăm sóc</h2>
        <div className="bg-white border border-[#E7E1CF] rounded-2xl p-5 shadow-[0_1px_2px_rgba(18,32,28,0.04)] flex flex-wrap items-center gap-6">
          {[
            { label: 'Khách hàng', icon: Users, bg: '#22C55E', tab: 'customers' as const },
            { label: 'Lịch hẹn', icon: Calendar, bg: '#F43F5E', tab: 'appointments' as const },
            { label: 'Cuộc gọi', icon: PhoneCall, bg: '#16A34A', tab: 'customers' as const },
            { label: 'Nhật ký chăm sóc', icon: FileText, bg: '#64748B', tab: 'notifications' as const },
            { label: 'Chat nội bộ', icon: MessageSquare, bg: '#0EA5E9', tab: 'chat' as const },
            { label: 'Trợ lý AI', icon: Sparkles, bg: '#9333EA', tab: 'ai-assistant' as const },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => setAdminTab(item.tab)}
                className="flex flex-col items-center gap-2 w-20 text-center group cursor-pointer"
              >
                <span
                  className="w-12 h-12 rounded-2xl text-white flex items-center justify-center transition-transform group-hover:scale-105"
                  style={{ backgroundColor: item.bg }}
                >
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </span>
                <span className="text-xs font-medium text-[#2A3832] leading-tight">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Nhân sự & đội ngũ (3-role RBAC + Partner Approval) */}
      <section>
        <button
          type="button"
          onClick={() => setAdminTab('staff')}
          className="w-full text-left bg-white border border-[#E7E1CF] hover:border-[#0E5B45]/40 rounded-2xl px-5 py-4 flex items-center justify-between gap-4 shadow-[0_1px_2px_rgba(18,32,28,0.04)] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <h2 className="text-base font-bold text-[#15241F]">Nhân sự & phân quyền 3 đối tượng</h2>
            <span className="text-xs font-mono-tabular text-[#6B766F]">{accounts.length} tài khoản</span>
            {pendingPartnersCount > 0 && (
              <span className="text-xs font-semibold text-[#B45309]">
                · {pendingPartnersCount} chờ duyệt đối tác
              </span>
            )}
          </div>
          <ChevronRight className="w-4 h-4 text-[#5A6760]" aria-hidden="true" />
        </button>
      </section>

      {/* Dự án & công cụ bán hàng */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-bold text-[#15241F]">Dự án & công cụ bán hàng</h2>
          <span className="text-xs font-mono-tabular text-[#6B766F]">3</span>
        </div>
        <div className="bg-white border border-[#E7E1CF] rounded-2xl p-5 shadow-[0_1px_2px_rgba(18,32,28,0.04)] flex flex-wrap items-center gap-6">
          {[
            { label: 'Dự án & Mặt bằng', icon: Building2, bg: '#EC4899', tab: 'project' as const },
            { label: 'Bảng hàng chi tiết', icon: Table2, bg: '#0E5B45', tab: 'inventory' as const },
            { label: 'Web dự án', icon: Globe, bg: '#0D9488', tab: 'web' as const },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => setAdminTab(item.tab)}
                className="flex flex-col items-center gap-2 w-24 text-center group cursor-pointer"
              >
                <span
                  className="w-12 h-12 rounded-2xl text-white flex items-center justify-center transition-transform group-hover:scale-105"
                  style={{ backgroundColor: item.bg }}
                >
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </span>
                <span className="text-xs font-medium text-[#2A3832] leading-tight">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Giao dịch & nguồn khách */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-bold text-[#15241F]">Giao dịch & nguồn khách</h2>
          <span className="text-xs font-mono-tabular text-[#6B766F]">3</span>
        </div>
        <div className="bg-white border border-[#E7E1CF] rounded-2xl p-5 shadow-[0_1px_2px_rgba(18,32,28,0.04)] flex flex-wrap items-center gap-6">
          {[
            { label: 'Giao dịch & doanh số', icon: Trophy, bg: '#F59E0B', tab: 'deals' as const },
            { label: 'Đăng tin', icon: Tag, bg: '#EA580C', tab: 'listings' as const },
            { label: 'Phân bổ khách', icon: Users, bg: '#06B6D4', tab: 'customers' as const },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => setAdminTab(item.tab)}
                className="flex flex-col items-center gap-2 w-24 text-center group cursor-pointer"
              >
                <span
                  className="w-12 h-12 rounded-2xl text-white flex items-center justify-center transition-transform group-hover:scale-105"
                  style={{ backgroundColor: item.bg }}
                >
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </span>
                <span className="text-xs font-medium text-[#2A3832] leading-tight">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
