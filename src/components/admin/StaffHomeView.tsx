import React, { useMemo, useState } from 'react';
import {
  Bell,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Circle,
  PhoneCall,
  Plus,
  Target,
  Trophy,
  X,
} from 'lucide-react';
import type { DealStage } from '../../types/realEstate';
import { useSpringTown } from '../../services/store';
import { computeSalesLeaderboard } from '../../utils/realEstateLogic';

interface StaffHomeViewProps {
  onOpenCustomer: (leadId: string) => void;
}

export function StaffHomeView({ onOpenCustomer }: StaffHomeViewProps) {
  const {
    leads,
    appointments,
    deals,
    staff,
    tasks,
    notifications,
    addDeal,
    updateTaskStatus,
    setAdminTab,
    user,
    currentProfile,
  } = useSpringTown();

  const [period, setPeriod] = useState<'Tuần' | 'Tháng' | 'Quý' | 'Năm'>('Tháng');
  const [sourceFilter, setSourceFilter] = useState<'Tất cả' | 'Quảng cáo' | 'Data'>('Tất cả');
  const [dealModalOpen, setDealModalOpen] = useState(false);
  const [newDealUnit, setNewDealUnit] = useState('A-012');
  const [newDealCustomer, setNewDealCustomer] = useState('');
  const [newDealStage, setNewDealStage] = useState<DealStage>('Booking');
  const [newDealNote, setNewDealNote] = useState('Booking thiện chí Phân khu A');

  const displayName = currentProfile?.displayName || user?.displayName || 'Quản lý dự án';

  const leaderboard = useMemo(() => computeSalesLeaderboard(deals, staff), [deals, staff]);

  const myStats = useMemo(() => {
    const found = leaderboard.find(
      (entry) => entry.staffName.toLowerCase() === displayName.toLowerCase(),
    );
    const rank = found ? leaderboard.indexOf(found) + 1 : 0;
    return {
      points: found?.points ?? 0,
      hdmbCount: found?.hdmbCount ?? 0,
      depositCount: found?.depositCount ?? 0,
      bookingCount: found?.bookingCount ?? 0,
      rankLabel: found && found.points > 0 ? `Hạng #${rank}` : 'Chưa xếp hạng',
    };
  }, [leaderboard, displayName]);

  const unreadNotiCount = notifications.filter((n) => !n.read).length;

  const newUnhandledLeads = useMemo(
    () => leads.filter((l) => l.status === 'Khách mới' || l.assignee === 'Chưa giao'),
    [leads],
  );

  const leadsToCareToday = useMemo(
    () =>
      leads
        .filter((l) => l.status !== 'Đã chốt')
        .filter((l) => {
          if (sourceFilter === 'Quảng cáo') {
            return l.source === 'Facebook' || l.source === 'Web dự án';
          }
          if (sourceFilter === 'Data') {
            return l.source === 'Zalo' || l.source === 'Hotline' || l.source === 'Đối tác' || l.source === 'Giới thiệu';
          }
          return true;
        }),
    [leads, sourceFilter],
  );

  const pendingTasks = useMemo(
    () => tasks.filter((t) => t.status !== 'Hoàn thành').slice(0, 4),
    [tasks],
  );

  const adLeadsCount = leads.filter(
    (l) => l.source === 'Facebook' || l.source === 'Web dự án',
  ).length;
  const dataLeadsCount = leads.length - adLeadsCount;

  const closedLeadsCount = leads.filter((l) => l.status === 'Đã chốt').length;
  const closeRate = leads.length > 0 ? Math.round((closedLeadsCount / leads.length) * 100) : 0;

  const totalCalls = leads.reduce((sum, l) => sum + l.notes.length, 0);
  const caredLeadsCount = leads.filter((l) => l.status !== 'Khách mới').length;

  const handleCreateDeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDealCustomer.trim() || !newDealUnit.trim()) return;
    await addDeal({
      unitCode: newDealUnit.trim().toUpperCase(),
      customerName: newDealCustomer.trim(),
      stage: newDealStage,
      valueLabel: newDealNote.trim() || `${newDealStage} · Vinhomes Mỹ Lâm`,
      staffName: displayName,
    });
    setNewDealCustomer('');
    setDealModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Main 2-column grid matching the reference staff home layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left Column */}
        <div className="xl:col-span-7 space-y-5">
          {/* Bảng xếp hạng thi đua */}
          <section className="bg-white border border-[#E7E1CF] rounded-2xl p-5 shadow-[0_1px_2px_rgba(18,32,28,0.04)] space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-[#0E5B45]" aria-hidden="true" />
                <h2 className="text-base font-bold text-[#15241F]">Bảng xếp hạng thi đua</h2>
              </div>
              <button
                type="button"
                onClick={() => setAdminTab('deals')}
                className="text-xs font-semibold text-[#0E5B45] hover:underline inline-flex items-center gap-0.5 cursor-pointer whitespace-nowrap"
              >
                Doanh số <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center bg-[#F4F1E8] p-1 rounded-xl">
                {(['Tuần', 'Tháng', 'Quý', 'Năm'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPeriod(p)}
                    className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                      period === p
                        ? 'bg-white text-[#15241F] shadow-xs'
                        : 'text-[#5A6760] hover:text-[#15241F]'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
              <p className="text-xs text-[#6B766F] font-mono-tabular">
                {period} 12/2026 · Booking +5 · Cọc +10 · HĐMB +15
              </p>
            </div>

            {/* Ranked leaderboard rows */}
            {leaderboard.some((item) => item.points > 0) ? (
              <div className="divide-y divide-[#F0ECE0] border border-[#EFEAD9] rounded-xl overflow-hidden">
                {leaderboard.slice(0, 4).map((entry, idx) => (
                  <div
                    key={entry.staffName}
                    className="px-4 py-2.5 flex items-center justify-between gap-3 bg-white hover:bg-[#FAF8F2]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 font-mono-tabular ${
                          idx === 0
                            ? 'bg-[#C9A45C] text-white'
                            : idx === 1
                              ? 'bg-[#0E5B45] text-white'
                              : 'bg-[#F0ECE0] text-[#4B5852]'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#15241F] truncate">
                          {entry.staffName}
                        </p>
                        <p className="text-[11px] text-[#6B766F] font-mono-tabular">
                          {entry.hdmbCount} HĐMB · {entry.depositCount} cọc · {entry.bookingCount}{' '}
                          booking
                        </p>
                      </div>
                    </div>
                    <span className="font-mono-tabular text-sm font-bold text-[#0E5B45] shrink-0">
                      {entry.points} điểm
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-5 text-center text-sm text-[#6B766F]">
                Chưa có thành tích trong kỳ này. Ghi giao dịch Booking / Cọc / HĐMB để bắt đầu thi đua.
              </div>
            )}

            {/* User summary bar */}
            <div className="bg-[#F6F3EA] border border-[#EAE4D3] rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[#35443E]">
                Của bạn:{' '}
                <strong className="font-mono-tabular text-[#15241F]">
                  {myStats.points} điểm · {myStats.hdmbCount} HĐMB · {myStats.depositCount} cọc ·{' '}
                  {myStats.bookingCount} booking
                </strong>
              </span>
              <span className="font-semibold text-[#0E5B45]">{myStats.rankLabel}</span>
            </div>

            <button
              type="button"
              onClick={() => setDealModalOpen(true)}
              className="w-full h-10 rounded-xl border border-[#DFD8C5] bg-[#FAF8F2] hover:bg-[#F2EDE0] text-sm font-semibold text-[#0E5B45] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Ghi giao dịch mới
            </button>
          </section>

          {/* Notification nudge banner */}
          {unreadNotiCount > 0 && (
            <button
              type="button"
              onClick={() => setAdminTab('notifications')}
              className="w-full text-left bg-white border border-[#E7E1CF] hover:border-[#0E5B45]/40 rounded-2xl p-4 shadow-[0_1px_2px_rgba(18,32,28,0.04)] flex items-center justify-between gap-4 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#EF4444] text-white flex items-center justify-center shrink-0">
                  <Bell className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#15241F]">
                    Bạn có {unreadNotiCount} thông báo chưa đọc
                  </p>
                  <p className="text-xs text-[#6B766F] truncate">
                    Báo cáo sáng AI, cảnh báo khách sắp mất và hồ sơ đối tác chờ duyệt
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#6B766F] shrink-0" aria-hidden="true" />
            </button>
          )}

          {/* Khách cần chăm sóc hôm nay */}
          <section className="bg-white border border-[#E7E1CF] rounded-2xl p-5 shadow-[0_1px_2px_rgba(18,32,28,0.04)] space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-[#0E5B45]" aria-hidden="true" />
                <h2 className="text-base font-bold text-[#15241F]">Khách cần chăm sóc hôm nay</h2>
              </div>
              <button
                type="button"
                onClick={() => setAdminTab('customers')}
                className="text-xs font-semibold text-[#0E5B45] hover:underline inline-flex items-center gap-0.5 cursor-pointer whitespace-nowrap"
              >
                Tất cả <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            {leadsToCareToday.length === 0 ? (
              <p className="text-sm text-[#6B766F] py-2">
                Tuyệt vời — không có khách nào bị bỏ quên trong bộ lọc hiện tại.
              </p>
            ) : (
              <div className="divide-y divide-[#F0ECE0]">
                {leadsToCareToday.slice(0, 4).map((lead) => (
                  <button
                    key={lead.id}
                    type="button"
                    onClick={() => onOpenCustomer(lead.id)}
                    className="w-full py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-left hover:bg-[#FAF8F2] px-2 -mx-2 rounded-lg transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#15241F] truncate">
                        {lead.fullName}{' '}
                        <span className="font-mono-tabular text-xs font-normal text-[#6B766F]">
                          · {lead.phone}
                        </span>
                      </p>
                      <p className="text-xs text-[#5A6760] truncate mt-0.5">
                        {lead.interest} · {lead.source} · Hẹn: {lead.nextFollowUp}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-[#0E5B45] shrink-0">
                      {lead.status}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Source Segmented Filter Strip */}
          <div className="inline-flex items-center gap-2 bg-[#ECE6D5] p-1 rounded-xl">
            {(
              [
                { key: 'Tất cả', label: `Tất cả (${leads.length})` },
                { key: 'Quảng cáo', label: `Quảng cáo (${adLeadsCount})` },
                { key: 'Data', label: `Data (${dataLeadsCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSourceFilter(tab.key)}
                className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  sourceFilter === tab.key
                    ? 'bg-white text-[#15241F] shadow-xs'
                    : 'text-[#54615A] hover:text-[#15241F]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Right Column */}
        <div className="xl:col-span-5 space-y-5">
          {/* Lịch hôm nay */}
          <section className="bg-white border border-[#E7E1CF] rounded-2xl p-5 shadow-[0_1px_2px_rgba(18,32,28,0.04)] space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#0E5B45]" aria-hidden="true" />
                <h2 className="text-base font-bold text-[#15241F]">Lịch hôm nay</h2>
              </div>
              <button
                type="button"
                onClick={() => setAdminTab('appointments')}
                className="text-xs font-semibold text-[#0E5B45] hover:underline inline-flex items-center gap-0.5 cursor-pointer whitespace-nowrap"
              >
                Lịch hẹn <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            {appointments.length === 0 ? (
              <p className="text-sm text-[#6B766F]">
                Hôm nay không có lịch hẹn.{' '}
                <button
                  type="button"
                  onClick={() => setAdminTab('appointments')}
                  className="text-[#0E5B45] font-semibold underline cursor-pointer"
                >
                  + Đặt lịch
                </button>
              </p>
            ) : (
              <div className="space-y-2.5">
                {appointments.slice(0, 3).map((apt) => (
                  <div
                    key={apt.id}
                    className="flex items-center justify-between gap-3 py-2 border-b border-[#F2EFE5] last:border-0"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono-tabular text-xs font-bold text-[#0E5B45] bg-[#EDF5F1] px-2 py-1 rounded-md shrink-0">
                        {apt.time}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#15241F] truncate">
                          {apt.customerName}
                        </p>
                        <p className="text-xs text-[#6B766F] truncate">{apt.detail}</p>
                      </div>
                    </div>
                    <span className="text-[11px] font-medium text-[#5A6760] shrink-0">
                      Khu {apt.subdivision}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => setAdminTab('customers')}
              className="w-full bg-[#F6F3EA] hover:bg-[#EFEAD9] rounded-xl px-3.5 py-2.5 flex items-center justify-between text-xs text-[#35443E] transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <PhoneCall className="w-3.5 h-3.5 text-[#0E5B45]" aria-hidden="true" />
                Hôm nay: <strong className="font-mono-tabular">{totalCalls}</strong> tương tác ·{' '}
                <strong className="font-mono-tabular">{caredLeadsCount}</strong> khách đang chăm sóc
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-[#6B766F]" aria-hidden="true" />
            </button>
          </section>

          {/* Việc của tôi */}
          <section className="bg-white border border-[#E7E1CF] rounded-2xl p-5 shadow-[0_1px_2px_rgba(18,32,28,0.04)] space-y-3.5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-bold text-[#15241F]">Việc của tôi</h2>
              <button
                type="button"
                onClick={() => setAdminTab('tasks')}
                className="text-xs font-semibold text-[#0E5B45] hover:underline inline-flex items-center gap-0.5 cursor-pointer whitespace-nowrap"
              >
                Tất cả <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            {pendingTasks.length === 0 ? (
              <p className="text-sm text-[#6B766F]">Không có công việc tồn đọng.</p>
            ) : (
              <div className="space-y-2.5">
                {pendingTasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex items-start justify-between gap-3 py-1.5 border-b border-[#F2EFE5] last:border-0"
                  >
                    <button
                      type="button"
                      onClick={() => updateTaskStatus(task.id, 'Hoàn thành')}
                      aria-label={`Đánh dấu xong ${task.title}`}
                      className="mt-0.5 text-[#8A948E] hover:text-[#0E5B45] cursor-pointer shrink-0"
                    >
                      <Circle className="w-4 h-4" />
                    </button>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[#15241F] leading-snug">
                        {task.title}
                      </p>
                      <p className="text-xs text-[#6B766F] mt-0.5">
                        {task.assignee} ·{' '}
                        <span
                          className={
                            task.status === 'Quá hạn' ? 'text-[#B91C1C] font-semibold' : ''
                          }
                        >
                          {task.dueLabel}
                        </span>
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* KPI tháng của tôi */}
          <section className="bg-white border border-[#E7E1CF] rounded-2xl p-5 shadow-[0_1px_2px_rgba(18,32,28,0.04)] space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#0E5B45]" aria-hidden="true" />
                <h2 className="text-base font-bold text-[#15241F]">KPI tháng của tôi</h2>
              </div>
              <button
                type="button"
                onClick={() => setAdminTab('ai-assistant')}
                className="text-xs font-semibold text-[#0E5B45] hover:underline inline-flex items-center gap-0.5 cursor-pointer whitespace-nowrap"
              >
                Đánh giá <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {[
                { label: 'Cuộc gọi & ghi chú', value: totalCalls, target: 30 },
                { label: 'Khách được chăm sóc', value: caredLeadsCount, target: 10 },
                { label: 'Lịch hẹn dẫn khách', value: appointments.length, target: 8 },
                { label: 'Khách chốt / Cọc', value: deals.length, target: 6 },
              ].map((kpi) => {
                const pct = Math.min(100, Math.round((kpi.value / kpi.target) * 100));
                return (
                  <div key={kpi.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#5A6760] truncate">{kpi.label}</span>
                      <span className="font-mono-tabular font-bold text-[#15241F]">
                        {kpi.value}/{kpi.target}
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-[#EEEAE0] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#0E5B45] rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <p className="text-xs text-[#6B766F]">
              Tháng 12/2026: tự động tổng hợp từ lịch sử chăm sóc, lịch hẹn và giao dịch thực tế.
            </p>
          </section>
        </div>
      </div>

      {/* Full-width Deep Forest Emerald Action Banner */}
      <button
        type="button"
        onClick={() => setAdminTab('customers')}
        className="w-full text-left rounded-2xl bg-[#0B3B2D] hover:bg-[#0E4A39] text-white px-6 py-4 flex items-center justify-between gap-4 transition-colors cursor-pointer shadow-sm"
      >
        <div className="flex items-center gap-4">
          <span className="font-mono-tabular text-3xl font-bold text-[#E6C97A]">
            {newUnhandledLeads.length}
          </span>
          <div>
            <p className="text-sm sm:text-base font-semibold text-white">
              Khách mới chưa xử lý — chạm để gọi ngay
            </p>
            <p className="text-xs text-white/70">
              Ưu tiên liên hệ trong 15 phút đầu để tăng tỷ lệ chốt hẹn tham quan Mỹ Lâm
            </p>
          </div>
        </div>
        <ChevronRight className="w-5 h-5 text-[#E6C97A] shrink-0" aria-hidden="true" />
      </button>

      {/* 4 KPI Summary Cards Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { value: newUnhandledLeads.length, label: 'Hôm nay' },
          { value: leads.length, label: '7 ngày' },
          { value: leads.length + deals.length, label: 'Tháng này' },
          { value: `${closeRate}%`, label: 'Tỉ lệ chốt' },
        ].map((item) => (
          <div
            key={item.label}
            className="bg-white border border-[#E7E1CF] rounded-2xl py-5 px-4 text-center shadow-[0_1px_2px_rgba(18,32,28,0.04)]"
          >
            <p className="font-mono-tabular text-3xl font-bold text-[#15241F]">{item.value}</p>
            <p className="text-xs text-[#6B766F] mt-1">{item.label}</p>
          </div>
        ))}
      </div>

      {/* Bottom 2-column Activity Log & Analytics Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="bg-white border border-[#E7E1CF] rounded-2xl p-5 shadow-[0_1px_2px_rgba(18,32,28,0.04)] space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#15241F]">Nhật ký chăm sóc gần nhất</h2>
            <button
              type="button"
              onClick={() => setAdminTab('customers')}
              className="text-xs font-semibold text-[#0E5B45] hover:underline cursor-pointer"
            >
              Tất cả &rsaquo;
            </button>
          </div>
          <div className="divide-y divide-[#F2EFE5]">
            {leads.slice(0, 3).map((lead) => {
              const latestNote = lead.notes[lead.notes.length - 1];
              return (
                <div key={lead.id} className="py-2.5 first:pt-0 last:pb-0">
                  <p className="text-xs font-semibold text-[#15241F]">
                    {lead.fullName} ·{' '}
                    <span className="font-normal text-[#6B766F]">
                      {latestNote?.authorName || lead.assignee} ({latestNote?.timeLabel || lead.timeAgoLabel})
                    </span>
                  </p>
                  <p className="text-xs text-[#5A6760] mt-0.5 line-clamp-1">
                    {latestNote?.content || lead.interest}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        <button
          type="button"
          onClick={() => setAdminTab('ai-assistant')}
          className="text-left bg-white border border-[#E7E1CF] hover:border-[#0E5B45]/40 rounded-2xl p-5 shadow-[0_1px_2px_rgba(18,32,28,0.04)] flex items-center justify-between gap-4 transition-colors cursor-pointer"
        >
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-[#15241F]">Thống kê khách hàng & Phân tích AI</h2>
            <p className="text-xs text-[#6B766F]">
              Khách mới theo ngày · tình trạng chăm sóc · theo phân khu A/B/C/D · theo nguồn quảng cáo & đối tác
            </p>
          </div>
          <ChevronRight className="w-5 h-5 text-[#0E5B45] shrink-0" aria-hidden="true" />
        </button>
      </div>

      {/* Quick Deal Recording Modal */}
      {dealModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Ghi giao dịch mới"
        >
          <div className="bg-white border border-[#E7E1CF] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#15241F]">Ghi giao dịch mới</h3>
              <button
                type="button"
                onClick={() => setDealModalOpen(false)}
                aria-label="Đóng"
                className="p-1.5 rounded-lg text-[#5A6760] hover:bg-[#F5F2E8]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateDeal} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="quick-deal-unit" className="block text-xs font-semibold mb-1">
                    Mã căn
                  </label>
                  <input
                    id="quick-deal-unit"
                    type="text"
                    required
                    value={newDealUnit}
                    onChange={(e) => setNewDealUnit(e.target.value)}
                    className="w-full h-10 px-3 text-sm font-mono-tabular border border-[#DDD6C3] rounded-xl"
                  />
                </div>
                <div>
                  <label htmlFor="quick-deal-stage" className="block text-xs font-semibold mb-1">
                    Giai đoạn
                  </label>
                  <select
                    id="quick-deal-stage"
                    value={newDealStage}
                    onChange={(e) => setNewDealStage(e.target.value as DealStage)}
                    className="w-full h-10 px-3 text-sm border border-[#DDD6C3] rounded-xl bg-white"
                  >
                    <option value="Booking">Booking (+5đ)</option>
                    <option value="Đặt cọc">Đặt cọc (+10đ)</option>
                    <option value="HĐMB">HĐMB (+15đ)</option>
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="quick-deal-cust" className="block text-xs font-semibold mb-1">
                  Họ tên khách hàng
                </label>
                <input
                  id="quick-deal-cust"
                  type="text"
                  required
                  value={newDealCustomer}
                  onChange={(e) => setNewDealCustomer(e.target.value)}
                  placeholder="Nguyễn Văn Minh"
                  className="w-full h-10 px-3 text-sm border border-[#DDD6C3] rounded-xl"
                />
              </div>
              <div>
                <label htmlFor="quick-deal-note" className="block text-xs font-semibold mb-1">
                  Ghi chú giao dịch
                </label>
                <input
                  id="quick-deal-note"
                  type="text"
                  value={newDealNote}
                  onChange={(e) => setNewDealNote(e.target.value)}
                  className="w-full h-10 px-3 text-sm border border-[#DDD6C3] rounded-xl"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDealModalOpen(false)}
                  className="h-10 px-4 text-xs font-semibold text-[#5A6760] hover:bg-[#F5F2E8] rounded-xl cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="h-10 px-5 text-xs font-semibold text-white bg-[#0E5B45] hover:bg-[#0B4A38] rounded-xl cursor-pointer"
                >
                  Lưu giao dịch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
