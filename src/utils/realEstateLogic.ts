import type {
  AppView,
  Appointment,
  Deal,
  Lead,
  LeadStatus,
  LeaderboardEntry,
  ListingApprovalStatus,
  ListingCategory,
  PartnerReferral,
  PropertyListing,
  SiteConfig,
  SiteSectionKey,
  StaffMember,
  SubdivisionId,
  Unit,
  UnitStatus,
  UnitType,
  UserRole,
} from '../types/realEstate';

export const PHONE_PATTERN = /^[0-9+\s().-]{9,20}$/;
export const UNIT_CODE_PATTERN = /^[A-Z0-9-]+$/;
export const DOC_ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function sanitizeDocId(raw: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  return cleaned.length > 0 ? cleaned : `id-${Date.now()}`;
}

export function validateLeadInput(input: {
  fullName: string;
  phone: string;
  interest: string;
}): ValidationResult {
  const errors: Record<string, string> = {};
  const name = input.fullName.trim();
  const phone = input.phone.trim();
  const interest = input.interest.trim();

  if (name.length < 2 || name.length > 100) {
    errors.fullName = 'Vui lòng nhập họ và tên từ 2 đến 100 ký tự.';
  }
  if (!PHONE_PATTERN.test(phone) || phone.replace(/\D/g, '').length < 9) {
    errors.phone = 'Số điện thoại không hợp lệ (cần từ 9–15 chữ số).';
  }
  if (interest.length < 1 || interest.length > 160) {
    errors.interest = 'Vui lòng chọn hoặc nhập dòng sản phẩm quan tâm.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateUnitInput(input: {
  code: string;
  lotSpec: string;
  price: string;
  viewType: string;
}): ValidationResult {
  const errors: Record<string, string> = {};
  const code = input.code.trim().toUpperCase();
  const lotSpec = input.lotSpec.trim();
  const price = input.price.trim();
  const viewType = input.viewType.trim();

  if (code.length < 2 || code.length > 24 || !UNIT_CODE_PATTERN.test(code)) {
    errors.code = 'Mã căn chỉ gồm chữ in hoa, số và dấu gạch ngang (ví dụ A-024).';
  }
  if (lotSpec.length < 2 || lotSpec.length > 80) {
    errors.lotSpec = 'Thông số lô cần từ 2 đến 80 ký tự.';
  }
  if (price.length < 1 || price.length > 40) {
    errors.price = 'Vui lòng nhập giá hoặc "—" khi chưa công bố.';
  }
  if (viewType.length < 1 || viewType.length > 60) {
    errors.viewType = 'Vui lòng nhập hướng cảnh quan.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateNoteContent(content: string): { valid: boolean; error?: string } {
  const trimmed = content.trim();
  if (trimmed.length < 1) {
    return { valid: false, error: 'Vui lòng nhập nội dung ghi chú chăm sóc.' };
  }
  if (trimmed.length > 500) {
    return { valid: false, error: 'Ghi chú tối đa 500 ký tự.' };
  }
  return { valid: true };
}

export function filterUnits(
  units: Unit[],
  criteria: {
    subdivision?: SubdivisionId | 'ALL';
    type?: UnitType | 'ALL';
    status?: UnitStatus | 'ALL';
    query?: string;
  },
): Unit[] {
  const q = (criteria.query ?? '').trim().toLowerCase();
  return units.filter((unit) => {
    if (criteria.subdivision && criteria.subdivision !== 'ALL' && unit.subdivision !== criteria.subdivision) {
      return false;
    }
    if (criteria.type && criteria.type !== 'ALL' && unit.type !== criteria.type) {
      return false;
    }
    if (criteria.status && criteria.status !== 'ALL' && unit.status !== criteria.status) {
      return false;
    }
    if (q.length > 0) {
      const hay = `${unit.code} ${unit.type} ${unit.lotSpec} ${unit.viewType} phân khu ${unit.subdivision}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function filterLeads(
  leads: Lead[],
  criteria: {
    status?: LeadStatus | 'ALL';
    query?: string;
  },
): Lead[] {
  const q = (criteria.query ?? '').trim().toLowerCase();
  return leads.filter((lead) => {
    if (criteria.status && criteria.status !== 'ALL' && lead.status !== criteria.status) {
      return false;
    }
    if (q.length > 0) {
      const hay = `${lead.fullName} ${lead.phone} ${lead.source} ${lead.interest} ${lead.assignee}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function computeDashboardStats(
  leads: Lead[],
  units: Unit[],
  appointments: Appointment[],
  deals: Deal[],
) {
  const newLeadsCount = leads.filter((l) => l.status === 'Khách mới').length;
  const reservedUnitsCount = units.filter((u) => u.status === 'Đang giữ chỗ').length;
  const availableUnitsCount = units.filter((u) => u.status === 'Còn hàng').length;
  const depositedUnitsCount = units.filter((u) => u.status === 'Đã đặt cọc').length;
  const soldUnitsCount = units.filter((u) => u.status === 'Đã bán').length;
  const todayAppointmentsCount = appointments.length;
  const showHomeAppointments = appointments.filter((a) => a.detail.toLowerCase().includes('nhà mẫu') || a.status === 'Hẹn xem dự án').length;
  const monthlyDealsCount = deals.length;

  return {
    totalLeads: leads.length,
    newLeadsCount,
    reservedUnitsCount,
    availableUnitsCount,
    depositedUnitsCount,
    soldUnitsCount,
    todayAppointmentsCount,
    showHomeAppointments,
    monthlyDealsCount,
  };
}

export function reorderSection(
  order: SiteSectionKey[],
  fromIndex: number,
  toIndex: number,
): SiteSectionKey[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= order.length ||
    toIndex >= order.length ||
    fromIndex === toIndex
  ) {
    return order;
  }
  const next = [...order];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function toggleSectionVisibility(
  hiddenSections: SiteSectionKey[],
  key: SiteSectionKey,
): SiteSectionKey[] {
  if (hiddenSections.includes(key)) {
    return hiddenSections.filter((item) => item !== key);
  }
  return [...hiddenSections, key];
}

export function getVisibleOrderedSections(config: SiteConfig): SiteSectionKey[] {
  return config.sectionOrder.filter((key) => !config.hiddenSections.includes(key));
}

export function resolvePortalViewForRole(role: UserRole): AppView {
  if (role === 'admin') return 'admin';
  if (role === 'partner') return 'partner';
  return 'customer';
}

export function getRoleLabel(role: UserRole): string {
  if (role === 'admin') return 'Quản trị viên';
  if (role === 'partner') return 'Đối tác';
  return 'Khách hàng';
}

export function canAccessView(role: UserRole | null, targetView: AppView): boolean {
  if (targetView === 'public' || targetView === 'projects' || targetView === 'login') return true;
  if (!role) return false;
  if (targetView === 'admin') return role === 'admin';
  if (targetView === 'partner') return role === 'partner' || role === 'admin';
  if (targetView === 'customer') return role === 'customer' || role === 'admin';
  return false;
}

export function validatePartnerReferralInput(input: {
  customerName: string;
  customerPhone: string;
  unitCode: string;
  interest: string;
}): ValidationResult {
  const errors: Record<string, string> = {};
  const name = input.customerName.trim();
  const phone = input.customerPhone.trim();
  const unitCode = input.unitCode.trim().toUpperCase();
  const interest = input.interest.trim();

  if (name.length < 2 || name.length > 100) {
    errors.customerName = 'Vui lòng nhập họ tên khách giới thiệu (2–100 ký tự).';
  }
  if (!PHONE_PATTERN.test(phone) || phone.replace(/\D/g, '').length < 9) {
    errors.customerPhone = 'Số điện thoại khách hàng không hợp lệ (9–15 chữ số).';
  }
  if (unitCode.length > 0 && (unitCode.length > 24 || !UNIT_CODE_PATTERN.test(unitCode))) {
    errors.unitCode = 'Mã căn chỉ gồm chữ in hoa, số và dấu gạch ngang (ví dụ A-012).';
  }
  if (interest.length < 1 || interest.length > 160) {
    errors.interest = 'Vui lòng nhập nhu cầu phân khu hoặc dòng sản phẩm.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateCustomerVisitInput(input: {
  time: string;
  detail: string;
}): ValidationResult {
  const errors: Record<string, string> = {};
  const time = input.time.trim();
  const detail = input.detail.trim();

  if (time.length < 4 || time.length > 20) {
    errors.time = 'Vui lòng chọn hoặc nhập khung giờ tham quan (ví dụ 09:30 Thứ 7).';
  }
  if (detail.length < 2 || detail.length > 160) {
    errors.detail = 'Vui lòng mô tả nội dung muốn tham quan / tư vấn.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function calculatePartnerStats(referrals: PartnerReferral[]) {
  const totalReferrals = referrals.length;
  const activeCareCount = referrals.filter(
    (r) => r.status === 'Mới gửi' || r.status === 'Đã xác nhận' || r.status === 'Đang chăm sóc',
  ).length;
  const depositedCount = referrals.filter((r) => r.status === 'Đã đặt cọc').length;
  const closedDealsCount = referrals.filter((r) => r.status === 'Đã chốt').length;

  return {
    totalReferrals,
    activeCareCount,
    depositedCount,
    closedDealsCount,
  };
}

export function computeSalesLeaderboard(
  deals: Deal[],
  staff: StaffMember[],
): LeaderboardEntry[] {
  const map = new Map<string, LeaderboardEntry>();
  for (const member of staff) {
    map.set(member.name, {
      staffName: member.name,
      points: 0,
      hdmbCount: 0,
      depositCount: 0,
      bookingCount: 0,
    });
  }

  for (const deal of deals) {
    const key = deal.staffName || 'Nhân viên 1';
    const current = map.get(key) ?? {
      staffName: key,
      points: 0,
      hdmbCount: 0,
      depositCount: 0,
      bookingCount: 0,
    };
    if (deal.stage === 'HĐMB') {
      current.hdmbCount += 1;
      current.points += 15;
    } else if (deal.stage === 'Đặt cọc') {
      current.depositCount += 1;
      current.points += 10;
    } else {
      current.bookingCount += 1;
      current.points += 5;
    }
    map.set(key, current);
  }

  return Array.from(map.values()).sort((a, b) => b.points - a.points);
}

export interface LeadPriorityRecommendation {
  lead: Lead;
  urgencyScore: number;
  reason: string;
  suggestedAction: string;
  atRisk: boolean;
}

export function scoreLeadsForCallPriority(leads: Lead[]): LeadPriorityRecommendation[] {
  return leads
    .filter((l) => l.status !== 'Đã chốt')
    .map((lead) => {
      let urgencyScore = 50;
      let reason = 'Khách đang quan tâm sản phẩm thấp tầng Vinhomes Mỹ Lâm.';
      let suggestedAction = 'Gọi xác nhận nhu cầu tài chính và gửi mặt bằng phân khu.';
      let atRisk = false;

      if (lead.assignee === 'Chưa giao') {
        urgencyScore += 42;
        reason = 'Khách mới chưa được phân bổ nhân viên phụ trách — nguy cơ giảm tỷ lệ nghe máy.';
        suggestedAction = 'Nhận khách ngay và gọi trong 5 phút tới.';
        atRisk = true;
      } else if (lead.status === 'Khách mới') {
        urgencyScore += 32;
        reason = `Khách mới từ kênh ${lead.source} (${lead.timeAgoLabel}), còn giữ nhiệt quan tâm cao.`;
        suggestedAction = 'Gọi tư vấn nhanh và gửi bảng hàng mẫu kèm ưu đãi khoáng nóng.';
        atRisk = lead.notes.length <= 1;
      } else if (lead.status === 'Hẹn xem dự án') {
        urgencyScore += 26;
        reason = `Đã có lịch hẹn (${lead.nextFollowUp}) — cần nhắc lịch và xác nhận đón khách.`;
        suggestedAction = 'Gửi vị trí nhà mẫu Mỹ Lâm và xác nhận khung giờ tham quan.';
      } else if (lead.status === 'Đang chăm sóc') {
        urgencyScore += 15;
        reason = `Đang chăm sóc · hẹn kế tiếp: ${lead.nextFollowUp}.`;
        suggestedAction = 'Cập nhật tiến độ cao tốc Tuyên Quang – Hà Giang và quỹ căn đẹp còn trống.';
        if (lead.nextFollowUp === '—') {
          urgencyScore += 14;
          atRisk = true;
          reason = 'Chưa đặt lịch chăm sóc tiếp theo — dễ bị quên khách.';
        }
      }

      if (lead.interest.includes('VIP') || lead.interest.includes('đơn lập')) {
        urgencyScore += 6;
      }

      return {
        lead,
        urgencyScore: Math.min(100, urgencyScore),
        reason,
        suggestedAction,
        atRisk,
      };
    })
    .sort((a, b) => b.urgencyScore - a.urgencyScore);
}

export function validateTaskInput(input: {
  title: string;
  assignee: string;
}): ValidationResult {
  const errors: Record<string, string> = {};
  if (input.title.trim().length < 3 || input.title.trim().length > 140) {
    errors.title = 'Vui lòng nhập tiêu đề công việc (3–140 ký tự).';
  }
  if (input.assignee.trim().length < 2) {
    errors.assignee = 'Vui lòng chọn nhân viên phụ trách.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateListingInput(input: {
  title: string;
  unitCode: string;
  priceLabel: string;
  description?: string;
  areaLabel?: string;
}): ValidationResult {
  const errors: Record<string, string> = {};
  const cleanTitle = input.title.trim();
  const cleanCode = input.unitCode.trim().toUpperCase();
  const cleanPrice = input.priceLabel.trim();
  const cleanDesc = (input.description ?? '').trim();
  const cleanArea = (input.areaLabel ?? '').trim();

  if (cleanTitle.length < 6 || cleanTitle.length > 160) {
    errors.title = 'Tiêu đề bài viết cần từ 6–160 ký tự.';
  }
  if (cleanCode.length < 2 || cleanCode.length > 24 || !UNIT_CODE_PATTERN.test(cleanCode)) {
    errors.unitCode = 'Mã căn chỉ gồm chữ in hoa, số và dấu gạch ngang (ví dụ A-012).';
  }
  if (cleanPrice.length < 2 || cleanPrice.length > 60) {
    errors.priceLabel = 'Vui lòng nhập mức giá (2–60 ký tự) hoặc ghi "Liên hệ".';
  }
  if (cleanArea.length > 80) {
    errors.areaLabel = 'Diện tích / kết cấu tối đa 80 ký tự.';
  }
  if (cleanDesc.length > 1000) {
    errors.description = 'Nội dung bài viết tối đa 1.000 ký tự.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function resolveListingApprovalOnSave(
  actorRole: UserRole | null,
  requestedStatus?: ListingApprovalStatus,
): ListingApprovalStatus {
  if (actorRole === 'admin') {
    return requestedStatus ?? 'Đã duyệt';
  }
  // Partners / Agents always go through Admin approval on both create and edit
  return 'Chờ duyệt';
}

export function canEditListing(
  actorRole: UserRole | null,
  actorUid: string | null,
  listing: PropertyListing,
): boolean {
  if (!actorRole) return false;
  if (actorRole === 'admin') return true;
  if (actorRole === 'partner') {
    return Boolean(actorUid && listing.authorUid === actorUid);
  }
  return false;
}

export function canModerateListing(actorRole: UserRole | null): boolean {
  return actorRole === 'admin';
}

export function filterListings(
  listings: PropertyListing[],
  filters: {
    category: ListingCategory | 'Tất cả';
    onlyMine: boolean;
    subdivision: SubdivisionId | 'Tất cả';
    bedrooms: string;
    approvalStatus?: ListingApprovalStatus | 'Tất cả';
    ownerUid?: string;
  },
): PropertyListing[] {
  return listings.filter((item) => {
    if (filters.category !== 'Tất cả' && item.category !== filters.category) return false;
    if (filters.onlyMine) {
      if (filters.ownerUid) {
        if (item.authorUid !== filters.ownerUid) return false;
      } else if (!item.isMine) {
        return false;
      }
    }
    if (filters.subdivision !== 'Tất cả' && item.subdivision !== filters.subdivision) return false;
    if (filters.bedrooms !== 'Tất cả' && String(item.bedrooms) !== filters.bedrooms) return false;
    if (
      filters.approvalStatus &&
      filters.approvalStatus !== 'Tất cả' &&
      item.approvalStatus !== filters.approvalStatus
    ) {
      return false;
    }
    return true;
  });
}

export type FaqTopic =
  | 'Tất cả'
  | 'Quy mô & phân khu'
  | 'Khoáng nóng & tiện ích'
  | 'Pháp lý & mở bán'
  | 'Hạ tầng';

export const FAQ_TOPICS: readonly FaqTopic[] = [
  'Tất cả',
  'Quy mô & phân khu',
  'Khoáng nóng & tiện ích',
  'Pháp lý & mở bán',
  'Hạ tầng',
];

const FAQ_TOPIC_BY_ID: Record<string, Exclude<FaqTopic, 'Tất cả'>> = {
  'faq-1': 'Quy mô & phân khu',
  'faq-2': 'Quy mô & phân khu',
  'faq-3': 'Quy mô & phân khu',
  'faq-5': 'Quy mô & phân khu',
  'faq-6': 'Quy mô & phân khu',
  'faq-4': 'Khoáng nóng & tiện ích',
  'faq-8': 'Khoáng nóng & tiện ích',
  'faq-9': 'Khoáng nóng & tiện ích',
  'faq-7': 'Pháp lý & mở bán',
  'faq-12': 'Pháp lý & mở bán',
  'faq-13': 'Pháp lý & mở bán',
  'faq-10': 'Hạ tầng',
  'faq-11': 'Hạ tầng',
};

function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export function getFaqTopic(faqId: string): Exclude<FaqTopic, 'Tất cả'> {
  return FAQ_TOPIC_BY_ID[faqId] ?? 'Quy mô & phân khu';
}

export function filterMyLamFaqs<T extends { id: string; question: string; answer: string }>(
  faqs: readonly T[],
  criteria: { query?: string; topic?: FaqTopic },
): T[] {
  const topic = criteria.topic ?? 'Tất cả';
  const q = normalizeSearchText(criteria.query ?? '');
  return faqs.filter((item) => {
    if (topic !== 'Tất cả' && getFaqTopic(item.id) !== topic) return false;
    if (q.length > 0) {
      const hay = normalizeSearchText(`${item.question} ${item.answer}`);
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}
