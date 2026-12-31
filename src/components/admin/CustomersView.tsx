import React, { useEffect, useMemo, useState } from 'react';
import { Search, Send } from 'lucide-react';
import type { LeadStatus } from '../../types/realEstate';
import { filterLeads, validateNoteContent } from '../../utils/realEstateLogic';
import { useSpringTown } from '../../services/store';

const LEAD_STATUSES: LeadStatus[] = [
  'Khách mới',
  'Đang chăm sóc',
  'Hẹn xem dự án',
  'Đã chốt',
];

const ASSIGNEES = ['Chưa giao', 'Nhân viên 1', 'Nhân viên 2', 'Nhân viên 3', 'Quản lý dự án'];

interface CustomersViewProps {
  initialSelectedId: string | null;
  onClearInitial: () => void;
  /** Query typed in the Admin top-bar quick search; applied once then cleared. */
  initialQuery?: string | null;
  onClearInitialQuery?: () => void;
}

export function CustomersView({
  initialSelectedId,
  onClearInitial,
  initialQuery = null,
  onClearInitialQuery,
}: CustomersViewProps) {
  const {
    leads,
    updateLead,
    addLeadNote,
    loadLeadNotes,
    loadingLeadNotesId,
    pagination,
    loadMoreCollection,
  } = useSpringTown();

  const [statusFilter, setStatusFilter] = useState<LeadStatus | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLeadId, setSelectedLeadId] = useState<string>(
    initialSelectedId ?? leads[0]?.id ?? '',
  );
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [noteInput, setNoteInput] = useState('');
  const [noteError, setNoteError] = useState<string | null>(null);

  useEffect(() => {
    if (initialSelectedId) {
      setSelectedLeadId(initialSelectedId);
      onClearInitial();
    }
  }, [initialSelectedId, onClearInitial]);

  useEffect(() => {
    if (initialQuery && initialQuery.trim()) {
      setSearchQuery(initialQuery.trim());
      setStatusFilter('ALL');
      onClearInitialQuery?.();
    }
  }, [initialQuery, onClearInitialQuery]);

  const filteredLeads = useMemo(
    () => filterLeads(leads, { status: statusFilter, query: searchQuery }),
    [leads, statusFilter, searchQuery],
  );

  const selectedLead =
    leads.find((l) => l.id === selectedLeadId) ?? filteredLeads[0] ?? leads[0] ?? null;

  useEffect(() => {
    if (selectedLead?.id) {
      void loadLeadNotes(selectedLead.id);
    }
  }, [selectedLead?.id, loadLeadNotes]);

  const toggleCheck = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead) return;
    const check = validateNoteContent(noteInput);
    if (!check.valid) {
      setNoteError(check.error ?? 'Ghi chú không hợp lệ.');
      return;
    }
    setNoteError(null);
    await addLeadNote(selectedLead.id, noteInput);
    setNoteInput('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl lg:text-4xl font-semibold text-[#12201C]">
            Khách hàng ({leads.length})
          </h1>
          <p className="text-xs text-[#52605A] mt-1">
            Theo dõi nguồn đăng ký, phân công chuyên viên và nhật ký chăm sóc
          </p>
        </div>
        {checkedIds.length > 0 && (
          <p className="text-xs font-medium text-[#0F5143]">
            Đang chọn {checkedIds.length} khách hàng
          </p>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#E2E7E4] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative">
          <Search
            className="w-4 h-4 text-[#687871] absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm tên, số điện thoại, phân khu..."
            aria-label="Tìm kiếm khách hàng"
            className="h-9 pl-9 pr-3 text-sm bg-[#FAFBF9] border border-[#D8DFDB] rounded-lg focus:outline-none focus:border-[#0F5143] w-72"
          />
        </div>

        <div
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F1F4F2] rounded-lg"
          role="group"
          aria-label="Lọc trạng thái khách hàng"
        >
          {(['ALL', ...LEAD_STATUSES] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-[#12201C] text-white'
                  : 'text-[#52605A] hover:text-[#12201C]'
              }`}
            >
              {st === 'ALL' ? 'Tất cả' : st}
            </button>
          ))}
        </div>
      </div>

      {/* Split Layout: Customer List + Care Log Detail Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 bg-white border border-[#E2E7E4] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse" data-testid="customers-table">
              <thead>
                <tr className="border-b border-[#E2E7E4] bg-[#FAFBF9] text-xs font-medium text-[#52605A]">
                  <th className="py-3 pl-4 pr-2 w-8">
                    <span className="sr-only">Chọn</span>
                  </th>
                  <th className="py-3 px-3">Khách hàng</th>
                  <th className="py-3 px-3">Nguồn</th>
                  <th className="py-3 px-3">Quan tâm</th>
                  <th className="py-3 px-3">Trạng thái</th>
                  <th className="py-3 px-3">Phụ trách</th>
                  <th className="py-3 px-3">Hẹn tiếp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6EBE8] text-sm">
                {filteredLeads.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-sm text-[#52605A]">
                      Không tìm thấy hồ sơ khách hàng phù hợp.
                    </td>
                  </tr>
                ) : (
                  filteredLeads.map((lead) => {
                    const isSelected = selectedLead?.id === lead.id;
                    return (
                      <tr
                        key={lead.id}
                        className={`transition-colors ${
                          isSelected ? 'bg-[#EBF3F0]/60' : 'hover:bg-[#FAFBF9]'
                        }`}
                      >
                        <td className="py-3.5 pl-4 pr-2 align-top">
                          <input
                            type="checkbox"
                            checked={checkedIds.includes(lead.id)}
                            onChange={() => toggleCheck(lead.id)}
                            aria-label={`Chọn ${lead.fullName}`}
                            className="w-4 h-4 rounded accent-[#0F5143] mt-0.5"
                          />
                        </td>
                        <td className="py-3.5 px-3 align-top whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setSelectedLeadId(lead.id)}
                            className="text-left group"
                          >
                            <p className="font-semibold text-[#12201C] group-hover:text-[#0F5143]">
                              {lead.fullName}
                            </p>
                            <p className="text-xs font-mono-tabular text-[#52605A]">{lead.phone}</p>
                          </button>
                        </td>
                        <td className="py-3.5 px-3 align-top text-xs text-[#45544E] whitespace-nowrap">
                          {lead.source}
                        </td>
                        <td className="py-3.5 px-3 align-top text-xs text-[#17221E] min-w-[140px]">
                          {lead.interest}
                        </td>
                        <td className="py-3.5 px-3 align-top text-xs font-medium text-[#0F5143] whitespace-nowrap">
                          {lead.status}
                        </td>
                        <td className="py-3.5 px-3 align-top text-xs text-[#45544E] whitespace-nowrap">
                          {lead.assignee}
                        </td>
                        <td className="py-3.5 px-3 align-top text-xs font-mono-tabular text-[#52605A] whitespace-nowrap">
                          {lead.nextFollowUp}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          {pagination.leads.hasMore && (
            <div className="px-4 py-3 border-t border-[#E6EBE8] bg-[#FAFBF9] flex items-center justify-between gap-3">
              <span className="text-xs text-[#52605A]">
                Đang hiển thị {leads.length} hồ sơ gần nhất
              </span>
              <button
                type="button"
                disabled={pagination.leads.loading}
                onClick={() => void loadMoreCollection('leads')}
                className="px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-[#C4DAD3] bg-white text-[#0F5143] hover:bg-[#EBF3F0] disabled:opacity-60 cursor-pointer"
              >
                {pagination.leads.loading ? 'Đang tải...' : 'Tải thêm khách hàng'}
              </button>
            </div>
          )}
        </div>

        {/* Customer Detail & Nhật ký chăm sóc Panel */}
        {selectedLead && (
          <section
            className="xl:col-span-4 bg-white border border-[#E2E7E4] rounded-xl p-6 space-y-6"
            aria-label={`Chi tiết khách hàng ${selectedLead.fullName}`}
          >
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#E6EBE8]">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#12201C]">
                  {selectedLead.fullName}
                </h2>
                <p className="text-xs font-mono-tabular text-[#52605A] mt-0.5">
                  {selectedLead.phone} · {selectedLead.source}
                </p>
              </div>
              <select
                aria-label="Cập nhật trạng thái khách hàng"
                value={selectedLead.status}
                onChange={(e) =>
                  void updateLead(selectedLead.id, { status: e.target.value as LeadStatus })
                }
                className="h-8 px-2.5 text-xs font-semibold rounded-md bg-[#EBF3F0] text-[#0F5143] border border-[#C4DAD3]"
              >
                {LEAD_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <p className="text-[#687871] mb-1">Quan tâm</p>
                <p className="font-medium text-[#12201C] text-sm">{selectedLead.interest}</p>
              </div>
              <div>
                <label htmlFor="detail-assignee" className="block text-[#687871] mb-1">
                  Phụ trách
                </label>
                <select
                  id="detail-assignee"
                  value={selectedLead.assignee}
                  onChange={(e) =>
                    void updateLead(selectedLead.id, { assignee: e.target.value })
                  }
                  className="w-full h-9 px-2.5 text-xs font-medium bg-[#FAFBF9] border border-[#D8DFDB] rounded-lg"
                >
                  {ASSIGNEES.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="detail-followup" className="block text-[#687871] mb-1">
                  Hẹn chăm sóc tiếp theo
                </label>
                <input
                  id="detail-followup"
                  type="text"
                  value={selectedLead.nextFollowUp}
                  onChange={(e) =>
                    void updateLead(selectedLead.id, { nextFollowUp: e.target.value })
                  }
                  className="w-full h-9 px-3 text-xs bg-[#FAFBF9] border border-[#D8DFDB] rounded-lg"
                />
              </div>
            </div>

            {/* Care Log Timeline */}
            <div className="pt-4 border-t border-[#E6EBE8] space-y-4">
              <h3 className="text-sm font-semibold text-[#12201C]">Nhật ký chăm sóc</h3>

              <ol className="space-y-3" data-testid="care-notes-list">
                {loadingLeadNotesId === selectedLead.id && selectedLead.notes.length === 0 ? (
                  <li className="text-xs text-[#687871]">Đang tải nhật ký chăm sóc...</li>
                ) : selectedLead.notes.length === 0 ? (
                  <li className="text-xs text-[#687871]">Chưa có ghi chú chăm sóc nào.</li>
                ) : (
                  selectedLead.notes.map((note) => (
                    <li
                      key={note.id}
                      className="flex items-start gap-3 text-xs leading-relaxed"
                    >
                      <span className="font-mono-tabular text-[#0F5143] font-semibold shrink-0 pt-0.5">
                        {note.timeLabel}
                      </span>
                      <div className="flex-1 text-[#2B3A34]">
                        <p>{note.content}</p>
                        <p className="text-[11px] text-[#687871] mt-0.5">{note.authorName}</p>
                      </div>
                    </li>
                  ))
                )}
              </ol>

              <form onSubmit={handleAddNote} className="space-y-2 pt-2">
                <label htmlFor="new-care-note" className="block text-xs font-semibold text-[#33413B]">
                  Ghi chú mới
                </label>
                <div className="flex gap-2">
                  <input
                    id="new-care-note"
                    type="text"
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="Ví dụ: Đã gửi mặt bằng phân khu A qua Zalo..."
                    maxLength={500}
                    className="flex-1 h-10 px-3 text-xs bg-[#FAFBF9] border border-[#D8DFDB] rounded-lg focus:outline-none focus:border-[#0F5143]"
                  />
                  <button
                    type="submit"
                    aria-label="Lưu ghi chú chăm sóc"
                    className="h-10 px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold text-white rounded-lg shrink-0"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  >
                    <Send className="w-3.5 h-3.5" aria-hidden="true" />
                    Lưu
                  </button>
                </div>
                {noteError && <p className="text-xs text-[#B91C1C]">{noteError}</p>}
              </form>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
