import React, { useMemo, useState } from 'react';
import {
  Building2,
  Calculator,
  ChevronDown,
  ChevronUp,
  Coins,
  Loader2,
  Send,
  Sparkles,
  SunMedium,
  TrendingUp,
} from 'lucide-react';
import {
  BUYER_GOAL_OPTIONS,
  buildIllustrativePaymentSchedule,
  calculateFinancialEstimate,
  formatAdvisorConsultSummary,
  formatVndMillion,
  recommendSubdivisionForBuyer,
  type BuyerGoal,
} from '../../utils/financialEstimate';

export interface AdvisorConsultPayload {
  interest: string;
  title: string;
  details: string[];
}

interface FinancialEstimatorCardProps {
  onApplyToForm?: (summary: string) => void;
  onOpenQuickConsult?: (payload: AdvisorConsultPayload) => void;
  defaultOpen?: boolean;
  /** Light card styling when rendered inside a white modal dialog. */
  variant?: 'dark' | 'light';
}

const GOAL_ICONS: Record<BuyerGoal, React.ComponentType<{ className?: string }>> = {
  'nghi-duong': SunMedium,
  'cho-thue': Building2,
  'tich-san': TrendingUp,
};

const QUICK_EQUITY_PRESETS = [
  { label: '1,5 tỷ', budget: 5, equityPct: 30 },
  { label: '2,4 tỷ', budget: 8, equityPct: 30 },
  { label: '4 tỷ', budget: 12, equityPct: 35 },
  { label: '6 tỷ', budget: 16, equityPct: 40 },
] as const;

export function FinancialEstimatorCard({
  onApplyToForm,
  onOpenQuickConsult,
  defaultOpen = false,
  variant = 'dark',
}: FinancialEstimatorCardProps) {
  const [open, setOpen] = useState(defaultOpen);
  const [goal, setGoal] = useState<BuyerGoal>('nghi-duong');
  const [priceBillion, setPriceBillion] = useState(8);
  const [equityPercent, setEquityPercent] = useState(30);
  const [loanYears, setLoanYears] = useState(20);
  const [annualRate, setAnnualRate] = useState(8.5);

  const [aiLoading, setAiLoading] = useState(false);
  const [aiAdvice, setAiAdvice] = useState<string | null>(null);
  const [aiSource, setAiSource] = useState<'gemini' | 'fallback' | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const isLight = variant === 'light';

  const result = useMemo(
    () =>
      calculateFinancialEstimate({
        propertyPriceBillion: priceBillion,
        equityPercent,
        loanYears,
        annualRatePercent: annualRate,
      }),
    [priceBillion, equityPercent, loanYears, annualRate],
  );

  const recommendation = useMemo(
    () =>
      recommendSubdivisionForBuyer({
        goal,
        propertyPriceBillion: priceBillion,
        equityPercent,
      }),
    [goal, priceBillion, equityPercent],
  );

  const schedule = useMemo(
    () =>
      buildIllustrativePaymentSchedule({
        propertyPriceBillion: priceBillion,
        equityPercent,
      }),
    [priceBillion, equityPercent],
  );

  const consultSummary = useMemo(
    () =>
      formatAdvisorConsultSummary({
        goal,
        zone: recommendation.primaryZone,
        priceBillion,
        equityPercent,
        loanYears,
        monthlyAnnuityMillion: result.monthlyAnnuityMillion,
      }),
    [goal, recommendation.primaryZone, priceBillion, equityPercent, loanYears, result.monthlyAnnuityMillion],
  );

  const goalLabel = BUYER_GOAL_OPTIONS.find((g) => g.id === goal)?.label ?? 'Nghỉ dưỡng';

  const handleAskAi = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/buyer-advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          goal,
          propertyPriceBillion: priceBillion,
          equityPercent,
          loanYears,
          annualRatePercent: annualRate,
          recommendedZone: recommendation.primaryZone,
        }),
      });
      const data = (await res.json()) as {
        answer?: string;
        source?: 'gemini' | 'fallback';
        error?: string;
      };
      if (!res.ok || !data.answer) {
        setAiError(data.error || 'Chưa nhận được gợi ý lúc này. Vui lòng thử lại.');
      } else {
        setAiAdvice(data.answer);
        setAiSource(data.source ?? 'fallback');
      }
    } catch {
      setAiError('Không thể kết nối trợ lý AI. Vui lòng thử lại sau.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleExportToQuickConsult = () => {
    const details = [
      `Mục tiêu: ${goalLabel}`,
      `Đề xuất ưu tiên: ${recommendation.zoneName} (${recommendation.suggestedTypes[0]})`,
      `Ngân sách dự kiến: ~${priceBillion} tỷ · Vốn tự có: ${formatVndMillion(result.equityMillion)} (${equityPercent}%)`,
      `Vay dự kiến: ${formatVndMillion(result.loanMillion)} / ${loanYears} năm (~${formatVndMillion(result.monthlyAnnuityMillion)}/tháng)`,
    ];
    if (onOpenQuickConsult) {
      onOpenQuickConsult({
        title: `Phương án ${recommendation.zoneName}`,
        interest: consultSummary,
        details,
      });
    } else if (onApplyToForm) {
      onApplyToForm(consultSummary);
    }
  };

  const shellClass = isLight
    ? 'rounded-2xl border border-[#DFD7CC] bg-white text-[#17221E] overflow-hidden'
    : 'rounded-2xl border border-white/15 bg-white/[0.06] text-white overflow-hidden';

  const mutedText = isLight ? 'text-[#52605A]' : 'text-white/75';
  const subtlePanel = isLight
    ? 'rounded-xl bg-[#F8F5EE] border border-[#E6DFD6]'
    : 'rounded-xl bg-black/25 border border-white/10';
  const accentText = isLight ? 'text-[#805C29]' : 'text-[#F4D598]';

  return (
    <div className={shellClass} data-testid="financial-advisor-card">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={`w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
          isLight ? 'hover:bg-[#FAF7F2]' : 'hover:bg-white/5'
        }`}
      >
        <span className="flex items-center gap-2.5">
          <Calculator className={`w-4 h-4 shrink-0 ${accentText}`} aria-hidden="true" />
          <span className="text-xs font-semibold">
            Trợ lý chọn căn, phân khu &amp; dòng tiền vay
          </span>
        </span>
        {open ? (
          <ChevronUp className={`w-4 h-4 shrink-0 ${mutedText}`} aria-hidden="true" />
        ) : (
          <ChevronDown className={`w-4 h-4 shrink-0 ${mutedText}`} aria-hidden="true" />
        )}
      </button>

      {open && (
        <div
          className={`px-4 pb-4 pt-3 border-t space-y-4 text-xs ${
            isLight ? 'border-[#E6DFD6]' : 'border-white/10'
          }`}
        >
          {/* 1. Goal selector */}
          <div className="space-y-2">
            <p className={`font-semibold ${mutedText}`}>1. Nhu cầu của anh/chị</p>
            <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Chọn nhu cầu mua">
              {BUYER_GOAL_OPTIONS.map((opt) => {
                const Icon = GOAL_ICONS[opt.id];
                const active = goal === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`advisor-goal-${opt.id}`}
                    aria-pressed={active}
                    onClick={() => {
                      setGoal(opt.id);
                      setAiAdvice(null);
                    }}
                    className={`flex flex-col items-center gap-1 px-2 py-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                      active
                        ? 'bg-[#F4D598] text-[#0C2925] border-[#F4D598] font-bold shadow-sm'
                        : isLight
                          ? 'bg-[#FAF8F4] text-[#33413B] border-[#DFD7CC] hover:border-[#1B4332]'
                          : 'bg-white/5 text-white/85 border-white/15 hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="text-[11px] leading-tight">{opt.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Quick equity presets + sliders */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={`font-semibold inline-flex items-center gap-1.5 ${mutedText}`}>
                <Coins className="w-3.5 h-3.5" aria-hidden="true" />
                2. Vốn tự có nhanh
              </span>
              <div className="flex flex-wrap gap-1">
                {QUICK_EQUITY_PRESETS.map((preset) => {
                  const selected =
                    priceBillion === preset.budget && equityPercent === preset.equityPct;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setPriceBillion(preset.budget);
                        setEquityPercent(preset.equityPct);
                        setAiAdvice(null);
                      }}
                      className={`px-2 py-1 rounded-md text-[10px] font-semibold border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#1B4332] text-[#F4D598] border-[#1B4332]'
                          : isLight
                            ? 'bg-white text-[#33413B] border-[#DFD7CC]'
                            : 'bg-white/8 text-white/80 border-white/15 hover:bg-white/15'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className={`flex items-center justify-between mb-1 ${mutedText}`}>
                <label htmlFor={`est-price-${variant}`}>Ngân sách dự kiến</label>
                <span className={`font-mono-tabular font-semibold ${accentText}`}>
                  {priceBillion.toLocaleString('vi-VN')} tỷ VNĐ
                </span>
              </div>
              <input
                id={`est-price-${variant}`}
                type="range"
                min={3}
                max={30}
                step={0.5}
                value={priceBillion}
                onChange={(e) => {
                  setPriceBillion(Number(e.target.value));
                  setAiAdvice(null);
                }}
                className="w-full accent-[#D4A373] cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <div className={`flex items-center justify-between mb-1 ${mutedText}`}>
                  <label htmlFor={`est-equity-${variant}`}>Vốn tự có</label>
                  <span className="font-mono-tabular font-semibold">{equityPercent}%</span>
                </div>
                <input
                  id={`est-equity-${variant}`}
                  type="range"
                  min={10}
                  max={70}
                  step={5}
                  value={equityPercent}
                  onChange={(e) => {
                    setEquityPercent(Number(e.target.value));
                    setAiAdvice(null);
                  }}
                  className="w-full accent-[#D4A373] cursor-pointer"
                />
              </div>

              <div>
                <div className={`flex items-center justify-between mb-1 ${mutedText}`}>
                  <label htmlFor={`est-years-${variant}`}>Thời hạn vay</label>
                  <span className="font-mono-tabular font-semibold">{loanYears} năm</span>
                </div>
                <input
                  id={`est-years-${variant}`}
                  type="range"
                  min={5}
                  max={25}
                  step={5}
                  value={loanYears}
                  onChange={(e) => setLoanYears(Number(e.target.value))}
                  className="w-full accent-[#D4A373] cursor-pointer"
                />
              </div>

              <div>
                <div className={`flex items-center justify-between mb-1 ${mutedText}`}>
                  <label htmlFor={`est-rate-${variant}`}>Lãi suất</label>
                  <span className="font-mono-tabular font-semibold">
                    {annualRate.toLocaleString('vi-VN')}%/năm
                  </span>
                </div>
                <input
                  id={`est-rate-${variant}`}
                  type="range"
                  min={5.5}
                  max={12}
                  step={0.5}
                  value={annualRate}
                  onChange={(e) => setAnnualRate(Number(e.target.value))}
                  className="w-full accent-[#D4A373] cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* 3. Subdivision Recommendation + On-demand Gemini Advisor */}
          <div className={`${subtlePanel} p-3 space-y-2.5`} data-testid="advisor-recommendation">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className={`text-[10px] font-semibold uppercase tracking-[0.08em] ${accentText}`}>
                  Đề xuất phân khu phù hợp
                </p>
                <p className="text-sm font-bold mt-0.5">{recommendation.zoneName}</p>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#1F6B55] text-white shrink-0">
                Ưu tiên #{recommendation.primaryZone}
              </span>
            </div>
            <p className={`text-[11px] leading-relaxed ${mutedText}`}>
              {recommendation.matchReason}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {recommendation.suggestedTypes.map((item) => (
                <span
                  key={item}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-medium border ${
                    isLight
                      ? 'bg-white border-[#DFD7CC] text-[#17221E]'
                      : 'bg-white/8 border-white/15 text-white/90'
                  }`}
                >
                  {item}
                </span>
              ))}
            </div>

            <div className="pt-1">
              <button
                type="button"
                data-testid="advisor-ask-ai"
                disabled={aiLoading}
                onClick={() => void handleAskAi()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-[#1B4332] hover:bg-[#143528] text-[#F4D598] border border-[#F4D598]/30 disabled:opacity-60 cursor-pointer transition-colors"
              >
                {aiLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                {aiLoading ? 'Đang phân tích…' : 'Phân tích chuyên sâu bằng AI'}
              </button>
            </div>

            {aiError && <p className="text-[11px] text-[#FCA5A5]">{aiError}</p>}
            {aiAdvice && (
              <div
                data-testid="advisor-ai-result"
                className={`rounded-lg p-2.5 text-[11px] leading-relaxed whitespace-pre-line border ${
                  isLight
                    ? 'bg-[#EDF4F0] border-[#C7D9CF] text-[#17362D]'
                    : 'bg-[#103028] border-[#2C6B57] text-[#E6F2EC]'
                }`}
              >
                <p className={`text-[10px] font-semibold mb-1 ${accentText}`}>
                  {aiSource === 'gemini' ? 'Gợi ý từ Gemini AI' : 'Phân tích tham khảo nhanh'}
                </p>
                {aiAdvice}
              </div>
            )}
          </div>

          {/* 4. Payment Schedule Visual Chart */}
          <div className={`${subtlePanel} p-3 space-y-2.5`} data-testid="payment-schedule-chart">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-semibold">Biểu đồ tiến độ thanh toán minh họa</p>
              <div className="flex items-center gap-3 text-[10px]">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#D4A373]" aria-hidden="true" />
                  Vốn tự có ({equityPercent}%)
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#2D8A68]" aria-hidden="true" />
                  Vay NH ({100 - equityPercent}%)
                </span>
              </div>
            </div>

            <div className="space-y-2">
              {schedule.map((item) => {
                const eqWidth = item.amountMillion > 0 ? (item.equityMillion / item.amountMillion) * 100 : 0;
                const loanWidth = item.amountMillion > 0 ? (item.loanMillion / item.amountMillion) * 100 : 0;
                return (
                  <div key={item.id} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[10px]">
                      <span className={mutedText}>
                        {item.label} ({item.percent}%)
                      </span>
                      <span className="font-mono-tabular font-semibold">
                        {formatVndMillion(item.amountMillion)}
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-black/15">
                      {eqWidth > 0 && (
                        <div
                          className="h-full bg-[#D4A373] transition-all duration-300"
                          style={{ width: `${eqWidth}%` }}
                          title={`Vốn tự có: ${formatVndMillion(item.equityMillion)}`}
                        />
                      )}
                      {loanWidth > 0 && (
                        <div
                          className="h-full bg-[#2D8A68] transition-all duration-300"
                          style={{ width: `${loanWidth}%` }}
                          title={`Vay ngân hàng: ${formatVndMillion(item.loanMillion)}`}
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className={`grid grid-cols-2 gap-2.5 pt-2 border-t ${isLight ? 'border-[#E6DFD6]' : 'border-white/10'}`}>
              <div>
                <p className={`text-[10px] ${mutedText}`}>Trả góp đều / tháng</p>
                <p className={`font-mono-tabular text-sm font-bold mt-0.5 ${accentText}`}>
                  ~{formatVndMillion(result.monthlyAnnuityMillion)}
                </p>
              </div>
              <div>
                <p className={`text-[10px] ${mutedText}`}>Tháng đầu (giảm dần)</p>
                <p className="font-mono-tabular text-sm font-bold mt-0.5">
                  ~{formatVndMillion(result.firstMonthDecliningMillion)}
                </p>
              </div>
            </div>
          </div>

          {/* 5. Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <p className={`text-[10px] leading-relaxed ${mutedText}`}>
              Số liệu chỉ mang tính ước tính tham khảo; chủ đầu tư chưa công bố bảng giá &amp; tiến độ chính thức.
            </p>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {onApplyToForm && (
                <button
                  type="button"
                  onClick={() => onApplyToForm(consultSummary)}
                  className={`px-3 py-2 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    isLight
                      ? 'border-[#1B4332] text-[#1B4332] hover:bg-[#EDF4F0]'
                      : 'border-white/25 text-white hover:bg-white/10'
                  }`}
                >
                  Đưa vào form
                </button>
              )}
              <button
                type="button"
                data-testid="estimator-open-consult"
                onClick={handleExportToQuickConsult}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F4D598] hover:bg-[#ebd090] text-[#0C2925] font-bold text-[11px] whitespace-nowrap cursor-pointer transition-colors"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                Xuất &amp; Nhận tư vấn
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
