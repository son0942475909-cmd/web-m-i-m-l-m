import React, { useMemo, useState } from 'react';
import { Calculator, ChevronDown, ChevronUp } from 'lucide-react';
import { calculateFinancialEstimate, formatVndMillion } from '../../utils/financialEstimate';

interface FinancialEstimatorCardProps {
  onApplyToForm: (summary: string) => void;
}

export function FinancialEstimatorCard({ onApplyToForm }: FinancialEstimatorCardProps) {
  const [open, setOpen] = useState(false);
  const [priceBillion, setPriceBillion] = useState(8);
  const [equityPercent, setEquityPercent] = useState(30);
  const [loanYears, setLoanYears] = useState(20);
  const [annualRate, setAnnualRate] = useState(8.5);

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

  const handleApply = () => {
    const summary = `Ước tính tài chính ~${priceBillion} tỷ · vốn ${equityPercent}% · vay ${loanYears} năm (~${formatVndMillion(result.monthlyAnnuityMillion)}/tháng)`;
    onApplyToForm(summary);
  };

  return (
    <div className="rounded-xl border border-white/15 bg-white/5 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-white/5 transition-colors cursor-pointer"
      >
        <span className="flex items-center gap-2.5">
          <Calculator className="w-4 h-4 text-[#D4A373] shrink-0" aria-hidden="true" />
          <span className="text-xs font-semibold text-white">
            Công cụ ước tính tài chính & dòng tiền vay
          </span>
        </span>
        {open ? (
          <ChevronUp className="w-4 h-4 text-white/70 shrink-0" aria-hidden="true" />
        ) : (
          <ChevronDown className="w-4 h-4 text-white/70 shrink-0" aria-hidden="true" />
        )}
      </button>

      {open && (
        <div className="px-4 pb-4 pt-2 border-t border-white/10 space-y-4 text-xs">
          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between text-white/80 mb-1">
                <label htmlFor="est-price">Ngân sách dự kiến</label>
                <span className="font-mono-tabular font-semibold text-[#F1D8B8]">
                  {priceBillion.toLocaleString('vi-VN')} tỷ VNĐ
                </span>
              </div>
              <input
                id="est-price"
                type="range"
                min={3}
                max={30}
                step={0.5}
                value={priceBillion}
                onChange={(e) => setPriceBillion(Number(e.target.value))}
                className="w-full accent-[#D4A373] cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <div className="flex items-center justify-between text-white/80 mb-1">
                  <label htmlFor="est-equity">Vốn tự có</label>
                  <span className="font-mono-tabular font-semibold text-white">
                    {equityPercent}%
                  </span>
                </div>
                <input
                  id="est-equity"
                  type="range"
                  min={10}
                  max={70}
                  step={5}
                  value={equityPercent}
                  onChange={(e) => setEquityPercent(Number(e.target.value))}
                  className="w-full accent-[#D4A373] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-white/80 mb-1">
                  <label htmlFor="est-years">Thời hạn vay</label>
                  <span className="font-mono-tabular font-semibold text-white">
                    {loanYears} năm
                  </span>
                </div>
                <input
                  id="est-years"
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
                <div className="flex items-center justify-between text-white/80 mb-1">
                  <label htmlFor="est-rate">Lãi suất giả định</label>
                  <span className="font-mono-tabular font-semibold text-white">
                    {annualRate.toLocaleString('vi-VN')}%/năm
                  </span>
                </div>
                <input
                  id="est-rate"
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

          <div className="grid grid-cols-2 gap-2.5 rounded-lg bg-black/25 p-3">
            <div>
              <p className="text-[11px] text-white/60">Vốn tự có dự kiến</p>
              <p className="font-mono-tabular text-sm font-bold text-white mt-0.5">
                {formatVndMillion(result.equityMillion)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-white/60">Khoản vay dự kiến</p>
              <p className="font-mono-tabular text-sm font-bold text-white mt-0.5">
                {formatVndMillion(result.loanMillion)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-white/60">Trả góp đều / tháng</p>
              <p className="font-mono-tabular text-sm font-bold text-[#F1D8B8] mt-0.5">
                ~{formatVndMillion(result.monthlyAnnuityMillion)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-white/60">Tháng đầu (giảm dần)</p>
              <p className="font-mono-tabular text-sm font-bold text-white/90 mt-0.5">
                ~{formatVndMillion(result.firstMonthDecliningMillion)}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <p className="text-[11px] text-white/60 leading-relaxed">
              Số liệu chỉ mang tính ước tính tham khảo; chủ đầu tư chưa công bố bảng giá &amp; chính sách vay chính thức.
            </p>
            <button
              type="button"
              onClick={handleApply}
              className="px-3.5 py-2 rounded-lg bg-[#D4A373] hover:bg-[#c89563] text-[#12201C] font-semibold whitespace-nowrap cursor-pointer transition-colors shrink-0"
            >
              Đưa vào form tư vấn
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
