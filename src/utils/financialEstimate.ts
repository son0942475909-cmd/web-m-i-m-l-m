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

export type BuyerGoal = 'nghi-duong' | 'cho-thue' | 'tich-san';

export const BUYER_GOAL_OPTIONS: {
  id: BuyerGoal;
  label: string;
  shortLabel: string;
  hint: string;
}[] = [
  {
    id: 'nghi-duong',
    label: 'Nghỉ dưỡng & Khoáng nóng',
    shortLabel: 'Nghỉ dưỡng',
    hint: 'Ưu tiên yên tĩnh, gần suối khoáng & mặt nước',
  },
  {
    id: 'cho-thue',
    label: 'Đầu tư khai thác lưu trú',
    shortLabel: 'Cho thuê',
    hint: 'Ưu tiên dòng khách du lịch, gần phố J-Town & Onsen',
  },
  {
    id: 'tich-san',
    label: 'Tích sản dài hạn',
    shortLabel: 'Tích sản',
    hint: 'Ưu tiên vị thế hiếm ven hồ hoặc ôm sân golf 18 hố',
  },
];

export interface SubdivisionRecommendation {
  primaryZone: 'A' | 'B' | 'C' | 'D';
  secondaryZone: 'A' | 'B' | 'C' | 'D';
  zoneName: string;
  suggestedTypes: string[];
  matchReason: string;
  equityMillion: number;
}

export function recommendSubdivisionForBuyer(input: {
  goal: BuyerGoal;
  propertyPriceBillion: number;
  equityPercent: number;
}): SubdivisionRecommendation {
  const priceBillion = clamp(input.propertyPriceBillion, 1, 100);
  const equityPct = clamp(input.equityPercent, 10, 90);
  const equityMillion = Math.round(priceBillion * 1000 * (equityPct / 100) * 10) / 10;

  if (input.goal === 'nghi-duong') {
    if (equityMillion >= 4500 || priceBillion >= 14) {
      return {
        primaryZone: 'A',
        secondaryZone: 'B',
        zoneName: 'Phân khu A · Ven hồ',
        suggestedTypes: ['Biệt thự đơn lập ven hồ', 'Biệt thự song lập cảnh quan'],
        matchReason:
          'Mức vốn tự có vững phù hợp quỹ căn ven hồ Tây Bắc yên tĩnh, không gian mặt nước rộng thoáng để nghỉ dưỡng gia đình.',
        equityMillion,
      };
    }
    return {
      primaryZone: 'B',
      secondaryZone: 'A',
      zoneName: 'Phân khu B · Núi rừng',
      suggestedTypes: ['Biệt thự rừng sinh thái', 'Biệt thự khoáng nóng Onsen'],
      matchReason:
        'Địa hình núi rừng phía Nam gắn liền vùng suối khoáng 63–65°C, lý tưởng cho nhu cầu chăm sóc sức khỏe và thư giãn buổi tối.',
      equityMillion,
    };
  }

  if (input.goal === 'cho-thue') {
    if (priceBillion <= 10) {
      return {
        primaryZone: 'D',
        secondaryZone: 'B',
        zoneName: 'Phân khu D · Cửa ngõ QL37',
        suggestedTypes: ['Liền kề thương mại QL37', 'Nhà phố dịch vụ du lịch'],
        matchReason:
          'Vị trí cửa ngõ tiếp giáp Quốc lộ 37 đón trực tiếp lưu lượng khách vào Vinpearl, Seiko Onsen và phố J-Town, tối ưu vốn đầu tư ban đầu.',
        equityMillion,
      };
    }
    return {
      primaryZone: 'B',
      secondaryZone: 'D',
      zoneName: 'Phân khu B · Núi rừng & Onsen',
      suggestedTypes: ['Biệt thự khoáng nóng Onsen', 'Biệt thự nghỉ dưỡng lưu trú'],
      matchReason:
        'Dòng biệt thự nghỉ dưỡng gắn khoáng nóng có công suất khai thác cuối tuần cao quanh năm nhờ tổ hợp Vinpearl & VinWonders đã vận hành.',
      equityMillion,
    };
  }

  // tich-san
  if (priceBillion >= 12) {
    return {
      primaryZone: 'C',
      secondaryZone: 'A',
      zoneName: 'Phân khu C · Đồi & sân golf',
      suggestedTypes: ['Dinh thự sân golf 18 hố', 'Biệt thự đồi panorama'],
      matchReason:
        'Quy mô lớn nhất (>200 ha) ôm trọn sân golf 18 hố (~109 ha) — loại hình tài sản giới hạn, tiềm năng giữ giá và tích sản dài hạn.',
      equityMillion,
    };
  }
  return {
    primaryZone: 'A',
    secondaryZone: 'C',
    zoneName: 'Phân khu A · Ven hồ',
    suggestedTypes: ['Biệt thự song lập ven hồ', 'Biệt thự đơn lập cảnh quan'],
    matchReason:
      'Quỹ sản phẩm bám hồ cảnh quan phía Tây Bắc cân bằng giữa ngân sách dễ tiếp cận và giá trị khan hiếm theo thời gian.',
    equityMillion,
  };
}

export interface PaymentMilestoneBar {
  id: string;
  label: string;
  percent: number;
  amountMillion: number;
  equityMillion: number;
  loanMillion: number;
}

/**
 * Generates a 5-stage illustrative payment schedule summing strictly to 100%
 * of the estimated budget, with equity vs. bank loan split matching equityPercent.
 */
export function buildIllustrativePaymentSchedule(input: {
  propertyPriceBillion: number;
  equityPercent: number;
}): PaymentMilestoneBar[] {
  const priceBillion = clamp(input.propertyPriceBillion, 1, 100);
  const equityPct = clamp(input.equityPercent, 10, 90);
  const totalMillion = Math.round(priceBillion * 1000 * 10) / 10;
  let remainingEquity = Math.round(totalMillion * (equityPct / 100) * 10) / 10;

  const stages = [
    { id: 'dot-1', label: 'Đợt 1 · Đặt cọc', percent: 10 },
    { id: 'dot-2', label: 'Đợt 2 · Ký HĐMB', percent: 15 },
    { id: 'dot-3', label: 'Đợt 3 · Xây dựng', percent: 45 },
    { id: 'dot-4', label: 'Đợt 4 · Bàn giao', percent: 25 },
    { id: 'dot-5', label: 'Đợt 5 · Nhận sổ', percent: 5 },
  ];

  return stages.map((stage, idx) => {
    const isLast = idx === stages.length - 1;
    const amountMillion = isLast
      ? Math.round(
          (totalMillion -
            stages
              .slice(0, -1)
              .reduce((acc, s) => acc + Math.round(totalMillion * (s.percent / 100) * 10) / 10, 0)) *
            10,
        ) / 10
      : Math.round(totalMillion * (stage.percent / 100) * 10) / 10;

    let stageEquity = 0;
    if (isLast) {
      stageEquity = Math.max(0, Math.min(amountMillion, Math.round(remainingEquity * 10) / 10));
    } else if (remainingEquity > 0) {
      stageEquity = Math.min(amountMillion, remainingEquity);
      stageEquity = Math.round(stageEquity * 10) / 10;
    }
    remainingEquity = Math.max(0, Math.round((remainingEquity - stageEquity) * 10) / 10);
    const stageLoan = Math.max(0, Math.round((amountMillion - stageEquity) * 10) / 10);

    return {
      id: stage.id,
      label: stage.label,
      percent: stage.percent,
      amountMillion,
      equityMillion: stageEquity,
      loanMillion: stageLoan,
    };
  });
}

export function formatAdvisorConsultSummary(params: {
  goal: BuyerGoal;
  zone: 'A' | 'B' | 'C' | 'D';
  priceBillion: number;
  equityPercent: number;
  loanYears: number;
  monthlyAnnuityMillion: number;
}): string {
  const goalShort =
    BUYER_GOAL_OPTIONS.find((g) => g.id === params.goal)?.shortLabel ?? 'Tư vấn';
  const raw = `Gợi ý Khu ${params.zone} (${goalShort}) · ${params.priceBillion} tỷ · vốn ${params.equityPercent}% · vay ${params.loanYears}n (~${formatVndMillion(params.monthlyAnnuityMillion)}/th)`;
  return raw.length > 145 ? raw.slice(0, 145) : raw;
}
