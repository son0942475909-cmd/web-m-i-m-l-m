export type SubdivisionId = 'A' | 'B' | 'C' | 'D';

export type UnitType =
  | 'Biệt thự song lập'
  | 'Biệt thự đơn lập'
  | 'Dinh thự VIP'
  | 'Liền kề';

export type UnitStatus =
  | 'Còn hàng'
  | 'Đang giữ chỗ'
  | 'Đã đặt cọc'
  | 'Đã bán';

export type LeadStatus =
  | 'Khách mới'
  | 'Đang chăm sóc'
  | 'Hẹn xem dự án'
  | 'Đã chốt';

export type LeadSource =
  | 'Web dự án'
  | 'Facebook'
  | 'Zalo'
  | 'Hotline'
  | 'Giới thiệu'
  | 'Sự kiện'
  | 'Đối tác';

export type UserRole = 'admin' | 'customer' | 'partner';

export type PartnerReferralStatus =
  | 'Mới gửi'
  | 'Đã xác nhận'
  | 'Đang chăm sóc'
  | 'Đã đặt cọc'
  | 'Đã chốt';

export type AppointmentStatus =
  | 'Hẹn xem dự án'
  | 'Gọi tư vấn'
  | 'Ký đặt cọc'
  | 'Hoàn thành';

export type DealStage = 'Booking' | 'Đặt cọc' | 'HĐMB';

export type AccentTheme = 'jade' | 'forest' | 'obsidian' | 'bronze';

export type SiteSectionKey =
  | 'header'
  | 'hero'
  | 'metrics'
  | 'overview'
  | 'location'
  | 'subdivisions'
  | 'amenities'
  | 'legal'
  | 'products'
  | 'gallery'
  | 'faq'
  | 'contact'
  | 'news';

export type AdminTab =
  | 'dashboard'
  | 'chat'
  | 'business'
  | 'content'
  | 'account'
  | 'inventory'
  | 'customers'
  | 'appointments'
  | 'deals'
  | 'project'
  | 'tasks'
  | 'ai-assistant'
  | 'listings'
  | 'notifications'
  | 'news'
  | 'media'
  | 'web'
  | 'staff'
  | 'settings'
  | 'security';

export type CustomerTab = 'overview' | 'favorites' | 'appointments';

export type PartnerTab =
  | 'overview'
  | 'projects'
  | 'inventory'
  | 'referrals'
  | 'listings'
  | 'commission';

export type AppView = 'public' | 'projects' | 'login' | 'admin' | 'customer' | 'partner';

export interface Unit {
  id: string;
  projectId?: string;
  code: string;
  type: UnitType;
  lotSpec: string;
  subdivision: SubdivisionId;
  price: string;
  status: UnitStatus;
  viewType: string;
  updatedAt?: string;
}

export interface LeadNote {
  id: string;
  leadId: string;
  timeLabel: string;
  content: string;
  authorName: string;
  authorUid?: string;
}

export interface Lead {
  id: string;
  fullName: string;
  phone: string;
  source: LeadSource;
  interest: string;
  status: LeadStatus;
  assignee: string;
  nextFollowUp: string;
  timeAgoLabel: string;
  notes: LeadNote[];
}

export interface Appointment {
  id: string;
  time: string;
  customerName: string;
  customerUid?: string;
  detail: string;
  status: AppointmentStatus;
  subdivision: SubdivisionId | 'Tất cả';
}

export interface Deal {
  id: string;
  unitCode: string;
  customerName: string;
  stage: DealStage;
  valueLabel: string;
  staffName: string;
  updatedLabel: string;
}

export interface NewsArticle {
  id: string;
  title: string;
  summary: string;
  dateLabel: string;
  category: string;
  published: boolean;
}

export interface SiteConfig {
  domain: string;
  seoTitle: string;
  hotline: string;
  defaultAssignee: string;
  accentTheme: AccentTheme;
  sectionOrder: SiteSectionKey[];
  hiddenSections: SiteSectionKey[];
}

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  role: 'Quản lý' | 'Chuyên viên' | 'Nội dung';
  activeLeads: number;
}

export interface UserAccountProfile {
  uid: string;
  email: string;
  displayName: string;
  phone: string;
  role: UserRole;
  requestedRole: 'none' | 'partner';
  agencyName: string;
  partnerCode: string;
  status: 'active' | 'pending';
  isDemo?: boolean;
}

export interface CustomerFavorite {
  id: string;
  userId: string;
  unitCode: string;
  subdivision: SubdivisionId;
  unitType: UnitType;
  note: string;
  createdLabel: string;
}

export interface PartnerReferral {
  id: string;
  partnerUid: string;
  partnerName: string;
  agencyName: string;
  customerName: string;
  customerPhone: string;
  unitCode: string;
  interest: string;
  status: PartnerReferralStatus;
  commissionRate: string;
  createdLabel: string;
}

export type TaskStatus = 'Chưa xong' | 'Đang làm' | 'Quá hạn' | 'Hoàn thành';

export interface StaffTask {
  id: string;
  title: string;
  description: string;
  assignee: string;
  dueLabel: string;
  status: TaskStatus;
  priority: 'Cao' | 'Trung bình' | 'Thấp';
  relatedLeadName?: string;
}

export interface ChatMessage {
  id: string;
  peerId: string;
  senderName: string;
  isMine: boolean;
  content: string;
  timeLabel: string;
}

export type ListingCategory = 'Chuyển nhượng' | 'Cho thuê';

export type ListingApprovalStatus = 'Chờ duyệt' | 'Đã duyệt' | 'Từ chối';

export interface PropertyListing {
  id: string;
  category: ListingCategory;
  projectName: string;
  subdivision: SubdivisionId;
  unitCode: string;
  title: string;
  description: string;
  priceLabel: string;
  areaLabel: string;
  bedrooms: number;
  authorUid: string;
  authorName: string;
  authorRole: UserRole;
  agencyName: string;
  isMine: boolean;
  approvalStatus: ListingApprovalStatus;
  reviewNote?: string;
  reviewedBy?: string;
  createdLabel: string;
  updatedLabel?: string;
  imageSrc?: string;
}

export type NotificationCategory =
  | 'Khách sắp mất (AI)'
  | 'Báo cáo sáng (AI)'
  | 'Giao dịch'
  | 'Bảo mật tài khoản';

export interface StaffNotification {
  id: string;
  title: string;
  description: string;
  category: NotificationCategory;
  timeLabel: string;
  read: boolean;
  targetTab?: AdminTab;
}

export type WorkspaceThemeMode = 'auto' | 'system' | 'light' | 'dark';

export interface LeaderboardEntry {
  staffName: string;
  points: number;
  hdmbCount: number;
  depositCount: number;
  bookingCount: number;
}

