export interface FinancialEstimateInput {
  /** Expected property budget in VND billions (tỷ VNĐ), e.g. 8 => 8,000,000,000 VND */
  propertyPriceBillion: number;
  /** Down payment / own equity ratio in percent (10..90), e.g. 30 */
  equityPercent: number;
  /** Loan term in years (1..30), e.g. 20 */
  loanYears: number;
  /** Annual interest rate in percent (0..25), e.g. 8.5 */
  annualRatePercent: number;
}

export interface FinancialEstimateResult {
  equityMillion: number;
  loanMillion: number;
  /** Fixed monthly payment (annuity / trả góp đều) in VND millions */
  monthlyAnnuityMillion: number;
  /** First-month payment under declining balance (dư nợ giảm dần) in VND millions */
  firstMonthDecliningMillion: number;
  /** Total interest over full loan term (annuity) in VND millions */
  totalInterestMillion: number;
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function calculateFinancialEstimate(
  input: FinancialEstimateInput,
): FinancialEstimateResult {
  const priceBillion = clamp(input.propertyPriceBillion, 1, 100);
  const equityPct = clamp(input.equityPercent, 10, 90);
  const years = Math.round(clamp(input.loanYears, 1, 30));
  const annualRate = clamp(input.annualRatePercent, 0, 25);

  const totalMillion = priceBillion * 1000;
  const equityMillion = totalMillion * (equityPct / 100);
  const loanMillion = Math.max(0, totalMillion - equityMillion);
  const months = years * 12;
  const monthlyRate = annualRate / 100 / 12;

  if (loanMillion <= 0 || months <= 0) {
    return {
      equityMillion,
      loanMillion: 0,
      monthlyAnnuityMillion: 0,
      firstMonthDecliningMillion: 0,
      totalInterestMillion: 0,
    };
  }

  let monthlyAnnuityMillion: number;
  if (monthlyRate === 0) {
    monthlyAnnuityMillion = loanMillion / months;
  } else {
    const factor = Math.pow(1 + monthlyRate, months);
    monthlyAnnuityMillion = (loanMillion * monthlyRate * factor) / (factor - 1);
  }

  const principalPerMonth = loanMillion / months;
  const firstMonthDecliningMillion = principalPerMonth + loanMillion * monthlyRate;
  const totalInterestMillion = Math.max(0, monthlyAnnuityMillion * months - loanMillion);

  return {
    equityMillion: Math.round(equityMillion * 10) / 10,
    loanMillion: Math.round(loanMillion * 10) / 10,
    monthlyAnnuityMillion: Math.round(monthlyAnnuityMillion * 10) / 10,
    firstMonthDecliningMillion: Math.round(firstMonthDecliningMillion * 10) / 10,
    totalInterestMillion: Math.round(totalInterestMillion * 10) / 10,
  };
}

export function formatVndMillion(million: number): string {
  if (million >= 1000) {
    const billion = million / 1000;
    return `${billion.toLocaleString('vi-VN', { maximumFractionDigits: 2 })} tỷ`;
  }
  return `${million.toLocaleString('vi-VN', { maximumFractionDigits: 1 })} triệu`;
}
