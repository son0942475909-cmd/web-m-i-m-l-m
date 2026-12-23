import React from 'react';
import {
  Briefcase,
  Building2,
  Calendar,
  CheckSquare,
  Globe,
  Handshake,
  LayoutGrid,
  Sparkles,
  Table2,
  Tag,
  UserCog,
  Users,
} from 'lucide-react';
import type { AdminTab } from '../../types/realEstate';
import { useSpringTown } from '../../services/store';

interface ToolItem {
  id: AdminTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  bg: string;
}

const TOOLS: ToolItem[] = [
  { id: 'dashboard', label: 'Trang chủ', icon: LayoutGrid, bg: '#2563EB' },
  { id: 'customers', label: 'Khách hàng', icon: Users, bg: '#16A34A' },
  { id: 'staff', label: 'Nhân sự', icon: UserCog, bg: '#6366F1' },
  { id: 'deals', label: 'Giao dịch', icon: Handshake, bg: '#D97706' },
  { id: 'project', label: 'Dự án', icon: Building2, bg: '#9333EA' },
  { id: 'inventory', label: 'Bảng hàng', icon: Table2, bg: '#0F5143' },
  { id: 'listings', label: 'Đăng tin', icon: Tag, bg: '#EA580C' },
  { id: 'tasks', label: 'Công việc', icon: CheckSquare, bg: '#0284C7' },
  { id: 'appointments', label: 'Lịch hẹn', icon: Calendar, bg: '#E11D48' },
  { id: 'ai-assistant', label: 'Trợ lý AI', icon: Sparkles, bg: '#7C3AED' },
  { id: 'web', label: 'Web dự án', icon: Globe, bg: '#0D9488' },
  { id: 'business', label: 'Kinh doanh', icon: Briefcase, bg: '#475569' },
];

export function StaffToolRibbon() {
  const { adminTab, setAdminTab } = useSpringTown();

  return (
    <div
      className="bg-white/95 border border-[#E7E1CF] rounded-2xl px-4 py-3 shadow-[0_1px_2px_rgba(18,32,28,0.04)] overflow-x-auto"
      aria-label="Thanh chuyển nhanh công cụ"
    >
      <div className="flex items-center gap-3 min-w-max">
        {TOOLS.map((tool) => {
          const Icon = tool.icon;
          const active = adminTab === tool.id;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => setAdminTab(tool.id)}
              className={`group flex flex-col items-center gap-1.5 px-2.5 py-1.5 rounded-xl transition-colors cursor-pointer shrink-0 ${
                active ? 'bg-[#EDF5F1]' : 'hover:bg-[#F7F4EA]'
              }`}
            >
              <span
                className={`w-10 h-10 rounded-xl text-white flex items-center justify-center transition-transform group-hover:scale-105 ${
                  active ? 'ring-2 ring-offset-2 ring-[#0E5B45]' : ''
                }`}
                style={{ backgroundColor: tool.bg }}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
              </span>
              <span
                className={`text-[11px] whitespace-nowrap ${
                  active ? 'font-semibold text-[#0E5B45]' : 'font-medium text-[#3D4B45]'
                }`}
              >
                {tool.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
