import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  FileBarChart2,
  Loader2,
  MessageCircleQuestion,
  Mic,
  PhoneCall,
  Radio,
  RefreshCw,
  Send,
  Target,
  TrendingUp,
} from 'lucide-react';
import { auth } from '../../firebase';
import { useSpringTown } from '../../services/store';
import { scoreLeadsForCallPriority } from '../../utils/realEstateLogic';

type AiSubTool =
  | 'call-first'
  | 'at-risk'
  | 'report'
  | 'forecast'
  | 'ask-data'
  | 'effectiveness'
  | 'roleplay'
  | 'sources';

const SUB_TOOLS: {
  id: AiSubTool;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  bg: string;
}[] = [
  { id: 'call-first', label: 'Gọi ai trước', icon: Target, bg: '#EF4444' },
  { id: 'at-risk', label: 'Khách sắp mất', icon: AlertTriangle, bg: '#F59E0B' },
  { id: 'report', label: 'Báo cáo', icon: FileBarChart2, bg: '#2563EB' },
  { id: 'forecast', label: 'Dự báo', icon: TrendingUp, bg: '#22C55E' },
  { id: 'ask-data', label: 'Hỏi dữ liệu', icon: MessageCircleQuestion, bg: '#6366F1' },
  { id: 'effectiveness', label: 'Hiệu quả AI', icon: BarChart3, bg: '#0E5B45' },
  { id: 'roleplay', label: 'Luyện tư vấn', icon: Mic, bg: '#A855F7' },
  { id: 'sources', label: 'Nguồn khách', icon: Radio, bg: '#06B6D4' },
];

interface StaffAIAssistantViewProps {
  onOpenCustomer: (leadId: string) => void;
}

export function StaffAIAssistantView({ onOpenCustomer }: StaffAIAssistantViewProps) {
  const { leads, units, deals, appointments, updateLead, user, currentProfile } = useSpringTown();

  const [activeTool, setActiveTool] = useState<AiSubTool>('call-first');
  const [refreshTick, setRefreshTick] = useState(0);
  const [prompt, setPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiAnswer, setAiAnswer] = useState<string | null>(null);

  const staffName = currentProfile?.displayName || user?.displayName || 'Nhân viên 1';

  const rankedLeads = useMemo(() => {
    void refreshTick;
    return scoreLeadsForCallPriority(leads);
  }, [leads, refreshTick]);

  const atRiskLeads = useMemo(() => rankedLeads.filter((r) => r.atRisk), [rankedLeads]);

  const sourceBreakdown = useMemo(() => {
    const counts = new Map<string, number>();
    for (const l of leads) {
      counts.set(l.source, (counts.get(l.source) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([source, count]) => ({
        source,
        count,
        pct: leads.length > 0 ? Math.round((count / leads.length) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);
  }, [leads]);

  const crmContextSummary = useMemo(() => {
    const availableUnits = units.filter((u) => u.status === 'Còn hàng').length;
    const newLeads = leads.filter((l) => l.status === 'Khách mới').length;
    const unassigned = leads.filter((l) => l.assignee === 'Chưa giao').length;
    return [
      `Dự án: Vinhomes Mỹ Lâm (540 ha, 4 phân khu A/B/C/D, khoáng nóng 63–65°C).`,
      `Quỹ căn mẫu: ${units.length} căn (${availableUnits} căn còn hàng).`,
      `Khách hàng CRM: ${leads.length} khách (${newLeads} khách mới, ${unassigned} chưa giao, ${appointments.length} lịch hẹn, ${deals.length} giao dịch Booking/Cọc/HĐMB).`,
      `Khách ưu tiên hàng đầu: ${rankedLeads
        .slice(0, 3)
        .map((r) => `${r.lead.fullName} (${r.lead.status}, ${r.lead.interest}, phụ trách: ${r.lead.assignee})`)
        .join('; ')}.`,
    ].join('\n');
  }, [units, leads, appointments.length, deals.length, rankedLeads]);

  const handleAskGemini = async (customPrompt?: string) => {
    const text = (customPrompt ?? prompt).trim();
    if (!text) return;
    setPrompt(text);
    setAiLoading(true);
    setAiError(null);
    setAiAnswer(null);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (auth.currentUser) {
        try {
          const idToken = await auth.currentUser.getIdToken();
          headers.Authorization = `Bearer ${idToken}`;
        } catch {
          // continue without token if unavailable
        }
      }
      const res = await fetch('/api/ai/sales-assistant', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          mode: activeTool === 'roleplay' ? 'roleplay' : 'data',
          prompt: text,
          contextSummary: crmContextSummary,
        }),
      });
      const data = (await res.json()) as { answer?: string; error?: string };
      if (!res.ok || !data.answer) {
        setAiError(data.error || 'Không thể nhận phản hồi từ Trợ lý AI.');
      } else {
        setAiAnswer(data.answer);
      }
    } catch {
      setAiError('Không thể kết nối máy chủ Trợ lý AI. Vui lòng thử lại sau.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-5 max-w-5xl">
      {/* 8 AI Tool Tiles matching Screenshot #15 */}
      <div className="bg-white border border-[#E7E1CF] rounded-2xl p-4 shadow-[0_1px_2px_rgba(18,32,28,0.04)] overflow-x-auto">
        <div className="flex items-center gap-4 min-w-max">
          {SUB_TOOLS.map((tool) => {
            const Icon = tool.icon;
            const active = activeTool === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => {
                  setActiveTool(tool.id);
                  setAiError(null);
                  setAiAnswer(null);
                }}
                className="flex flex-col items-center gap-1.5 px-2 py-1 rounded-xl cursor-pointer group"
              >
                <span
                  className={`w-12 h-12 rounded-2xl text-white flex items-center justify-center transition-transform group-hover:scale-105 ${
                    active ? 'ring-2 ring-offset-2 ring-[#0E5B45]' : ''
                  }`}
                  style={{ backgroundColor: tool.bg }}
                >
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </span>
                <span
                  className={`text-xs whitespace-nowrap ${
                    active ? 'font-bold text-[#0E5B45]' : 'font-medium text-[#3D4B45]'
                  }`}
                >
                  {tool.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Status caption bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A6760]">
        <span>
          Phân tích từ <strong className="font-mono-tabular text-[#15241F]">{leads.length}</strong>{' '}
          khách hàng, <strong className="font-mono-tabular text-[#15241F]">{units.length}</strong>{' '}
          căn và <strong className="font-mono-tabular text-[#15241F]">{deals.length}</strong> giao
          dịch đang hoạt động
        </span>
        <button
          type="button"
          onClick={() => setRefreshTick((t) => t + 1)}
          className="inline-flex items-center gap-1 font-semibold text-[#0E5B45] hover:underline cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          Làm mới
        </button>
      </div>

      {/* Panel 1: Gọi ai trước */}
      {activeTool === 'call-first' && (
        <div className="bg-white border border-[#E7E1CF] rounded-2xl divide-y divide-[#F0ECE0] shadow-[0_1px_2px_rgba(18,32,28,0.04)]">
          {rankedLeads.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#5A6760]">
              Bạn chưa có khách đang chăm sóc cần gọi ưu tiên.
            </div>
          ) : (
            rankedLeads.map((item, idx) => (
              <div
                key={item.lead.id}
                className="p-4 sm:p-5 flex flex-wrap items-start justify-between gap-4 hover:bg-[#FAF8F2]"
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <span className="w-7 h-7 rounded-lg bg-[#0E5B45] text-white font-mono-tabular text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    #{idx + 1}
                  </span>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-[#15241F]">{item.lead.fullName}</p>
                      <span className="font-mono-tabular text-xs text-[#5A6760]">
                        {item.lead.phone}
                      </span>
                      <span className="text-xs font-semibold text-[#0E5B45]">
                        · Ưu tiên {item.urgencyScore}/100
                      </span>
                    </div>
                    <p className="text-xs text-[#3D4B45]">{item.reason}</p>
                    <p className="text-xs font-medium text-[#0E5B45]">
                      Gợi ý: {item.suggestedAction}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {item.lead.assignee === 'Chưa giao' && (
                    <button
                      type="button"
                      onClick={() =>
                        void updateLead(item.lead.id, {
                          assignee: staffName,
                          status: 'Đang chăm sóc',
                        })
                      }
                      className="h-9 px-3.5 text-xs font-semibold text-white bg-[#0E5B45] hover:bg-[#0A4937] rounded-xl cursor-pointer whitespace-nowrap"
                    >
                      Nhận khách
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onOpenCustomer(item.lead.id)}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-[#15241F] bg-[#F5F2E8] hover:bg-[#EAE4D3] rounded-xl cursor-pointer whitespace-nowrap"
                  >
                    <PhoneCall className="w-3.5 h-3.5 text-[#0E5B45]" aria-hidden="true" />
                    Mở hồ sơ
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Panel 2: Khách sắp mất */}
      {activeTool === 'at-risk' && (
        <div className="bg-white border border-[#E7E1CF] rounded-2xl divide-y divide-[#F0ECE0] shadow-[0_1px_2px_rgba(18,32,28,0.04)]">
          {atRiskLeads.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#5A6760]">
              Tuyệt vời — hiện không có khách hàng nào có nguy cơ bị bỏ quên.
            </div>
          ) : (
            atRiskLeads.map((item) => (
              <div
                key={item.lead.id}
                className="p-5 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0 flex-1">
                  <p className="text-sm font-bold text-[#15241F]">
                    {item.lead.fullName}{' '}
                    <span className="font-mono-tabular text-xs font-normal text-[#6B766F]">
                      · {item.lead.phone}
                    </span>
                  </p>
                  <p className="text-xs text-[#B45309] font-medium">{item.reason}</p>
                  <p className="text-xs text-[#5A6760]">Quan tâm: {item.lead.interest}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenCustomer(item.lead.id)}
                  className="h-9 px-4 text-xs font-semibold text-white bg-[#D97706] hover:bg-[#B45309] rounded-xl cursor-pointer"
                >
                  Xử lý ngay
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* Panel 3, 4, 6: Báo cáo / Dự báo / Hiệu quả AI */}
      {(activeTool === 'report' || activeTool === 'forecast' || activeTool === 'effectiveness') && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border border-[#E7E1CF] rounded-2xl p-5 space-y-1">
            <p className="text-xs text-[#6B766F]">Khách hàng đang theo dõi</p>
            <p className="font-mono-tabular text-3xl font-bold text-[#15241F]">{leads.length}</p>
            <p className="text-xs text-[#0E5B45]">
              {leads.filter((l) => l.status === 'Hẹn xem dự án').length} khách đã đặt lịch thực địa
            </p>
          </div>
          <div className="bg-white border border-[#E7E1CF] rounded-2xl p-5 space-y-1">
            <p className="text-xs text-[#6B766F]">Dự báo chốt tháng 12/2026</p>
            <p className="font-mono-tabular text-3xl font-bold text-[#0E5B45]">
              {deals.length + Math.max(1, Math.round(appointments.length * 0.5))} giao dịch
            </p>
            <p className="text-xs text-[#5A6760]">
              Dựa trên {deals.length} hồ sơ đang có & tỷ lệ chuyển đổi lịch hẹn
            </p>
          </div>
          <div className="bg-white border border-[#E7E1CF] rounded-2xl p-5 space-y-1">
            <p className="text-xs text-[#6B766F]">Quỹ căn sẵn sàng chốt ngay</p>
            <p className="font-mono-tabular text-3xl font-bold text-[#15241F]">
              {units.filter((u) => u.status === 'Còn hàng').length}/{units.length}
            </p>
            <p className="text-xs text-[#5A6760]">Đồng bộ trực tiếp từ Bảng hàng Vinhomes Mỹ Lâm</p>
          </div>
        </div>
      )}

      {/* Panel 8: Nguồn khách */}
      {activeTool === 'sources' && (
        <div className="bg-white border border-[#E7E1CF] rounded-2xl p-5 space-y-4">
          <h2 className="text-sm font-bold text-[#15241F]">Phân bổ khách hàng theo nguồn kênh</h2>
          <div className="space-y-3">
            {sourceBreakdown.map((item) => (
              <div key={item.source} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#15241F]">{item.source}</span>
                  <span className="font-mono-tabular text-[#5A6760]">
                    {item.count} khách ({item.pct}%)
                  </span>
                </div>
                <div className="h-2 bg-[#F2EFE5] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#0E5B45] rounded-full"
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Panel 5 & 7: Live Gemini-powered Hỏi dữ liệu & Luyện tư vấn */}
      {(activeTool === 'ask-data' || activeTool === 'roleplay') && (
        <div className="bg-white border border-[#E7E1CF] rounded-2xl p-5 space-y-4 shadow-[0_1px_2px_rgba(18,32,28,0.04)]">
          <div>
            <h2 className="text-base font-bold text-[#15241F]">
              {activeTool === 'roleplay'
                ? 'Luyện xử lý tình huống & phản đối của khách hàng'
                : 'Hỏi đáp trực tiếp trên dữ liệu CRM Vinhomes Mỹ Lâm'}
            </h2>
            <p className="text-xs text-[#6B766F] mt-0.5">
              {activeTool === 'roleplay'
                ? 'Nhập câu hỏi khó từ khách để nhận kịch bản tư vấn bám sát ưu thế khoáng nóng & hạ tầng Mỹ Lâm.'
                : 'Đặt câu hỏi về danh sách khách, quỹ căn trống hoặc kế hoạch chăm sóc hôm nay.'}
            </p>
          </div>

          {/* Suggested prompts */}
          <div className="flex flex-wrap gap-2">
            {(activeTool === 'roleplay'
              ? [
                  'Khách chê Mỹ Lâm cách Hà Nội hơi xa (~130km), nên trả lời thế nào?',
                  'Khách băn khoăn chưa có giá chính thức, làm sao thuyết phục booking giữ chỗ?',
                  'So sánh lợi thế đầu tư biệt thự ven hồ Phân khu A và biệt thự rừng Phân khu B.',
                ]
              : [
                  'Tóm tắt tình hình khách mới và việc cần làm gấp trong hôm nay',
                  'Phân khu nào đang còn nhiều căn trống nhất để đẩy tư vấn?',
                  'Đề xuất kế hoạch chốt cọc cho các khách đang hẹn xem dự án',
                ]
            ).map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => void handleAskGemini(suggestion)}
                className="text-left text-xs px-3 py-2 rounded-xl bg-[#F6F3EA] hover:bg-[#ECE6D5] text-[#2A3832] transition-colors cursor-pointer"
              >
                {suggestion}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleAskGemini();
            }}
            className="flex gap-2.5"
          >
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={
                activeTool === 'roleplay'
                  ? 'Nhập câu phản đối của khách hàng...'
                  : 'Nhập câu hỏi về dữ liệu khách hàng, bảng hàng...'
              }
              className="flex-1 h-11 px-4 text-sm bg-[#FAF8F2] border border-[#DDD6C3] rounded-xl focus:outline-none focus:border-[#0E5B45]"
            />
            <button
              type="submit"
              disabled={aiLoading || !prompt.trim()}
              className="h-11 px-5 text-xs font-semibold text-white bg-[#0E5B45] hover:bg-[#0A4937] disabled:opacity-60 rounded-xl inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              {aiLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="w-4 h-4" aria-hidden="true" />
              )}
              Gửi
            </button>
          </form>

          {aiError && (
            <div
              role="alert"
              className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]"
            >
              {aiError}
            </div>
          )}

          {aiAnswer && (
            <div className="p-4 rounded-xl bg-[#F2F7F5] border border-[#CFE0D8] text-sm text-[#15241F] whitespace-pre-line leading-relaxed">
              {aiAnswer}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
