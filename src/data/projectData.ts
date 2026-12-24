import type {
  Appointment,
  ChatMessage,
  CustomerFavorite,
  Deal,
  Lead,
  NewsArticle,
  PartnerReferral,
  PropertyListing,
  SiteConfig,
  SiteSectionKey,
  StaffMember,
  StaffNotification,
  StaffTask,
  SubdivisionId,
  Unit,
  UserAccountProfile,
} from '../types/realEstate';
import { MY_LAM_PHOTOS } from './myLamPhotos';
import { MY_LAM_HOME_TITLE } from './myLamFacts';

/** Phối cảnh minh họa cũ: chỉ dùng cho phân khu, tin mẫu và nơi chưa có ảnh thật. */
export const PROJECT_IMAGES = {
  heroHotel: '/src/assets/images/hero_resort_hotel_1797145510184.webp',
  lakeVilla: '/src/assets/images/subdivision_lake_villa_1797145510829.webp',
  forestOnsen: '/src/assets/images/subdivision_forest_onsen_1797145511377.webp',
  golfMansion: '/src/assets/images/subdivision_golf_mansion_1797145515140.webp',
  vinwondersNight: '/src/assets/images/gallery_vinwonders_night_1797145514496.webp',
  resortAerial: '/src/assets/images/gallery_resort_aerial_1797145514545.webp',
} as const;

export const HEADLINE_METRICS = [
  { value: '540,25 ha', label: 'Quy mô dự án' },
  { value: '~109 ha', label: 'Sân golf 18 hố' },
  { value: '~20.000', label: 'Cư dân quy hoạch' },
  { value: '2030', label: 'Dự kiến vận hành' },
] as const;

export interface SubdivisionMeta {
  id: SubdivisionId;
  name: string;
  area: string;
  pinAreaLabel: string;
  positionLabel: string;
  highlight: string;
  description: string;
  image: string;
  distribution: {
    available: number;
    reserved: number;
    deposited: number;
    sold: number;
  };
}

export const SUBDIVISIONS: SubdivisionMeta[] = [
  {
    id: 'A',
    name: 'Phân khu A · Ven hồ',
    area: 'Trên 140 ha',
    pinAreaLabel: '>140 ha',
    positionLabel: 'Tây Bắc · ven hồ',
    highlight: 'Không gian mặt nước phía Tây Bắc',
    description:
      'Bố trí phía Tây Bắc dự án, bám theo hệ thống hồ và mặt nước cảnh quan. Số lượng căn chính thức chưa công bố.',
    image: PROJECT_IMAGES.lakeVilla,
    distribution: { available: 46, reserved: 22, deposited: 14, sold: 18 },
  },
  {
    id: 'B',
    name: 'Phân khu B · Núi rừng',
    area: 'Trên 140 ha',
    pinAreaLabel: '>140 ha',
    positionLabel: 'Phía Nam · núi rừng',
    highlight: 'Không gian rừng xanh phía Nam',
    description:
      'Nằm phía Nam dự án, tiếp giáp địa hình núi rừng và gắn với vùng du lịch suối khoáng nóng Mỹ Lâm. Cơ cấu căn chi tiết chờ công bố mở bán.',
    image: PROJECT_IMAGES.forestOnsen,
    distribution: { available: 52, reserved: 19, deposited: 12, sold: 17 },
  },
  {
    id: 'C',
    name: 'Phân khu C · Đồi & sân golf',
    area: 'Trên 200 ha',
    pinAreaLabel: '>200 ha',
    positionLabel: 'Trung tâm · đồi & golf',
    highlight: 'Gắn sân golf 18 hố ~109 ha',
    description:
      'Trải rộng khu vực trung tâm với địa thế đồi cao ôm quanh sân golf 18 hố (~109 ha). Bảng hàng chính thức chưa công bố.',
    image: PROJECT_IMAGES.golfMansion,
    distribution: { available: 38, reserved: 25, deposited: 16, sold: 21 },
  },
  {
    id: 'D',
    name: 'Phân khu D · Giáp QL37',
    area: 'Khoảng 52 ha',
    pinAreaLabel: '~52 ha',
    positionLabel: 'Phía Bắc · giáp QL37',
    highlight: 'Cửa ngõ giao thương Quốc lộ 37',
    description:
      'Tọa lạc phía Bắc tiếp giáp Quốc lộ 37, đóng vai trò cửa ngõ đón khách du lịch vào quần thể suối khoáng nóng Mỹ Lâm.',
    image: PROJECT_IMAGES.resortAerial,
    distribution: { available: 41, reserved: 20, deposited: 15, sold: 24 },
  },
];

export type GalleryCategory = 'Khách sạn' | 'Khoáng nóng' | 'Vui chơi' | 'Phối cảnh';

export const GALLERY_CATEGORIES: GalleryCategory[] = ['Khách sạn', 'Khoáng nóng', 'Vui chơi', 'Phối cảnh'];

export interface GalleryPhoto {
  id: string;
  title: string;
  category: GalleryCategory;
  caption: string;
  src: string;
  srcSet: string;
  width: number;
  height: number;
}

function galleryPhoto(
  key: keyof typeof MY_LAM_PHOTOS,
  title: string,
  category: GalleryCategory,
  caption: string,
): GalleryPhoto {
  const { src, srcSet, width, height } = MY_LAM_PHOTOS[key];
  return { id: `gal-${key}`, title, category, caption, src, srcSet, width, height };
}

export const GALLERY_PHOTOS: GalleryPhoto[] = [
  galleryPhoto('vinpearl', 'Vinpearl Resort Tuyên Quang', 'Khách sạn', 'Khách sạn 235 phòng theo phong cách Nhật Bản.'),
  galleryPhoto('seikoOnsen', 'Vinpearl Seiko Onsen', 'Khoáng nóng', 'Mặt trước khu tắm khoáng lúc chiều tối.'),
  galleryPhoto('vinwonders', 'VinWonders Tuyên Quang', 'Vui chơi', 'Một góc công viên nhìn từ trên cao.'),
  galleryPhoto('jTown', 'Phố thương mại J-Town', 'Vui chơi', 'Dãy nhà phố mái cong kiểu Nhật, nhìn về phía núi.'),
  galleryPhoto('wavePool', 'Hồ nước có mái gỗ hình sóng', 'Khoáng nóng', 'Hồ ngoài trời trong khu tắm khoáng.'),
  galleryPhoto('kingRoom', 'Phòng giường lớn', 'Khách sạn', 'Phòng nghỉ có cửa kính nhìn ra núi.'),
  galleryPhoto('stonePool', 'Bể đá ngoài trời', 'Khoáng nóng', 'Bể ngâm viền đá tự nhiên giữa vườn cây.'),
  galleryPhoto('overview', 'Phối cảnh toàn khu', 'Phối cảnh', 'Hình dựng bằng máy tính, có thể thay đổi khi xây dựng.'),
  galleryPhoto('bambooPool', 'Bể xối ống tre', 'Khoáng nóng', 'Nước chảy qua các ống tre xuống bể đá.'),
  galleryPhoto('vinpearlStone', 'Bia đá trước Vinpearl', 'Khách sạn', 'Bia đá ghi tên khu nghỉ dưỡng ở lối vào.'),
  galleryPhoto('redBridge', 'Cầu đỏ ở VinWonders', 'Vui chơi', 'Cầu cong sơn đỏ dẫn vào khu trò chơi.'),
  galleryPhoto('sauna', 'Phòng xông hơi', 'Khoáng nóng', 'Phòng xông ốp gỗ lượn sóng.'),
  galleryPhoto('carousel', 'Vòng quay ngựa gỗ', 'Vui chơi', 'Một trong các trò chơi ở VinWonders.'),
  galleryPhoto('tatami', 'Phòng trải chiếu Tatami', 'Khoáng nóng', 'Phòng ngồi bệt kiểu Nhật để nghỉ chân.'),
  galleryPhoto('livingRoom', 'Phòng khách trong khách sạn', 'Khách sạn', 'Phòng khách với tranh tường lớn.'),
  galleryPhoto('twinRoom', 'Phòng hai giường', 'Khách sạn', 'Phòng có ban công nhìn ra sườn đồi.'),
  galleryPhoto('vinmec', 'Phối cảnh Vinmec', 'Phối cảnh', 'Hình dựng bằng máy tính của bệnh viện Vinmec.'),
];

export const SECTION_LABELS: Record<SiteSectionKey, string> = {
  header: 'Đầu trang & menu',
  hero: 'Ảnh lớn + ô tìm kiếm',
  metrics: '4 con số nổi bật',
  overview: 'Tổng quan · khoáng nóng',
  location: 'Vị trí & hạ tầng kết nối',
  subdivisions: '4 phân khu (diện tích)',
  amenities: '8 tiện ích & trạng thái',
  legal: 'Pháp lý & 10 mốc tiến độ',
  products: 'Bảng hàng mẫu tham khảo',
  gallery: 'Thư viện ảnh',
  faq: 'Hỏi đáp (13 câu)',
  contact: 'Form nhận tin mở bán',
  news: 'Tin tức dự án',
};

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  // Để trống tới khi có tên miền thật (Quản trị → Web → Tên miền).
  domain: '',
  seoTitle: MY_LAM_HOME_TITLE,
  hotline: '0355 279 669',
  defaultAssignee: 'Nhân viên 1',
  accentTheme: 'forest',
  sectionOrder: [
    'header',
    'hero',
    'metrics',
    'overview',
    'location',
    'subdivisions',
    'amenities',
    'legal',
    'products',
    'gallery',
    'faq',
    'contact',
    'news',
  ],
  // Chưa mở bán: ẩn bảng hàng mẫu (bật lại trong Quản trị → Web khi có giỏ hàng thật).
  hiddenSections: ['news', 'products'],
};

export const SEED_UNITS: Unit[] = [
  {
    id: 'A-012',
    code: 'A-012',
    type: 'Biệt thự song lập',
    lotSpec: 'Lô 9x18 · 3 tầng',
    subdivision: 'A',
    price: '—',
    status: 'Còn hàng',
    viewType: 'View hồ, suối',
  },
  {
    id: 'A-015',
    code: 'A-015',
    type: 'Biệt thự đơn lập',
    lotSpec: 'Lô 12x20 · 3 tầng',
    subdivision: 'A',
    price: '—',
    status: 'Đang giữ chỗ',
    viewType: 'View hồ, suối',
  },
  {
    id: 'D-003',
    code: 'D-003',
    type: 'Liền kề',
    lotSpec: 'Lô 5x16 · 4 tầng',
    subdivision: 'D',
    price: '—',
    status: 'Còn hàng',
    viewType: 'Trục thương mại QL37',
  },
  {
    id: 'B-041',
    code: 'B-041',
    type: 'Biệt thự song lập',
    lotSpec: 'Lô 9x20 · 3 tầng',
    subdivision: 'B',
    price: '—',
    status: 'Đã đặt cọc',
    viewType: 'Giáp rừng, cây xanh',
  },
  {
    id: 'C-002',
    code: 'C-002',
    type: 'Dinh thự VIP',
    lotSpec: 'Lô ~1.000 m²',
    subdivision: 'C',
    price: '—',
    status: 'Còn hàng',
    viewType: 'View sân golf 18 hố',
  },
  {
    id: 'D-018',
    code: 'D-018',
    type: 'Liền kề',
    lotSpec: 'Lô 6x18 · 3 tầng',
    subdivision: 'D',
    price: '—',
    status: 'Đã bán',
    viewType: 'Công viên nội khu',
  },
  {
    id: 'C-077',
    code: 'C-077',
    type: 'Biệt thự đơn lập',
    lotSpec: 'Lô 12x30 · 3 tầng',
    subdivision: 'C',
    price: '—',
    status: 'Đang giữ chỗ',
    viewType: 'View sân golf 18 hố',
  },
  {
    id: 'B-009',
    code: 'B-009',
    type: 'Biệt thự song lập',
    lotSpec: 'Lô 9x18 · 3 tầng',
    subdivision: 'B',
    price: '—',
    status: 'Còn hàng',
    viewType: 'Giáp rừng, cây xanh',
  },
];

export const SEED_LEADS: Lead[] = [
  {
    id: 'lead-1',
    fullName: 'Khách mẫu 1',
    phone: '0900 000 111',
    source: 'Facebook',
    interest: 'Phân khu A · Biệt thự song lập',
    status: 'Khách mới',
    assignee: 'Nhân viên 1',
    nextFollowUp: 'Hôm nay 15:00',
    timeAgoLabel: '5 phút',
    notes: [
      {
        id: 'n-1',
        leadId: 'lead-1',
        timeLabel: '10:05',
        content: 'Khách để lại số trên form web dự án.',
        authorName: 'Hệ thống',
      },
      {
        id: 'n-2',
        leadId: 'lead-1',
        timeLabel: '10:06',
        content: 'Hệ thống giao cho Nhân viên 1.',
        authorName: 'Hệ thống',
      },
      {
        id: 'n-3',
        leadId: 'lead-1',
        timeLabel: '10:20',
        content: 'Gọi lần 1 – khách hẹn gọi lại 15:00.',
        authorName: 'Nhân viên 1',
      },
    ],
  },
  {
    id: 'lead-2',
    fullName: 'Khách mẫu 2',
    phone: '0900 000 222',
    source: 'Web dự án',
    interest: 'Liền kề · Khu D',
    status: 'Khách mới',
    assignee: 'Chưa giao',
    nextFollowUp: '—',
    timeAgoLabel: '12 phút',
    notes: [
      {
        id: 'n-4',
        leadId: 'lead-2',
        timeLabel: '10:12',
        content: 'Đăng ký nhận bảng hàng liền kề trục Quốc lộ 37 Khu D.',
        authorName: 'Hệ thống',
      },
    ],
  },
  {
    id: 'lead-3',
    fullName: 'Khách mẫu 3',
    phone: '0900 000 333',
    source: 'Zalo',
    interest: 'Biệt thự đơn lập',
    status: 'Đang chăm sóc',
    assignee: 'Nhân viên 2',
    nextFollowUp: 'Mai 09:30',
    timeAgoLabel: '1 giờ',
    notes: [
      {
        id: 'n-5',
        leadId: 'lead-3',
        timeLabel: '09:15',
        content: 'Quan tâm biệt thự đơn lập 12x20 khu vực nghỉ dưỡng suối khoáng.',
        authorName: 'Nhân viên 2',
      },
    ],
  },
  {
    id: 'lead-4',
    fullName: 'Khách mẫu 4',
    phone: '0900 000 444',
    source: 'Hotline',
    interest: 'Dinh thự VIP · Phân khu C',
    status: 'Hẹn xem dự án',
    assignee: 'Nhân viên 1',
    nextFollowUp: 'Thứ 7 10:00',
    timeAgoLabel: '3 giờ',
    notes: [
      {
        id: 'n-6',
        leadId: 'lead-4',
        timeLabel: '08:40',
        content: 'Khách đặt lịch tham quan thực địa quỹ căn view sân golf 18 hố cuối tuần.',
        authorName: 'Nhân viên 1',
      },
    ],
  },
  {
    id: 'lead-5',
    fullName: 'Khách mẫu 5',
    phone: '0900 000 555',
    source: 'Giới thiệu',
    interest: 'Phân khu C · View golf',
    status: 'Đang chăm sóc',
    assignee: 'Nhân viên 3',
    nextFollowUp: 'Mai 14:00',
    timeAgoLabel: '5 giờ',
    notes: [
      {
        id: 'n-7',
        leadId: 'lead-5',
        timeLabel: 'Hôm qua',
        content: 'Đã gửi infographic quy hoạch 4 phân khu và tiến độ cao tốc Tuyên Quang – Hà Giang.',
        authorName: 'Nhân viên 3',
      },
    ],
  },
  {
    id: 'lead-6',
    fullName: 'Khách mẫu 6',
    phone: '0900 000 666',
    source: 'Sự kiện',
    interest: 'Phân khu B · Biệt thự trong rừng',
    status: 'Đã chốt',
    assignee: 'Nhân viên 2',
    nextFollowUp: '—',
    timeAgoLabel: '1 ngày',
    notes: [
      {
        id: 'n-8',
        leadId: 'lead-6',
        timeLabel: 'Hôm qua',
        content: 'Hoàn tất thủ tục giữ chỗ căn B-041, chuẩn bị ký thỏa thuận đặt cọc.',
        authorName: 'Nhân viên 2',
      },
    ],
  },
];

export const SEED_APPOINTMENTS: Appointment[] = [
  {
    id: 'apt-1',
    time: '09:00',
    customerName: 'Khách mẫu 1',
    detail: 'Xem nhà mẫu · Phân khu A',
    status: 'Hẹn xem dự án',
    subdivision: 'A',
  },
  {
    id: 'apt-2',
    time: '10:30',
    customerName: 'Khách mẫu 2',
    detail: 'Gọi tư vấn · Biệt thự song lập',
    status: 'Gọi tư vấn',
    subdivision: 'A',
  },
  {
    id: 'apt-3',
    time: '14:00',
    customerName: 'Khách mẫu 3',
    detail: 'Xem dự án · Phân khu C',
    status: 'Hẹn xem dự án',
    subdivision: 'C',
  },
  {
    id: 'apt-4',
    time: '16:30',
    customerName: 'Khách mẫu 4',
    detail: 'Ký hợp đồng đặt cọc',
    status: 'Ký đặt cọc',
    subdivision: 'B',
  },
];

export const SEED_DEALS: Deal[] = [
  {
    id: 'deal-1',
    unitCode: 'A-015',
    customerName: 'Khách mẫu 1',
    stage: 'Booking',
    valueLabel: 'Giữ chỗ thiện chí',
    staffName: 'Nhân viên 1',
    updatedLabel: 'Hôm nay 09:40',
  },
  {
    id: 'deal-2',
    unitCode: 'C-077',
    customerName: 'Khách mẫu 4',
    stage: 'Booking',
    valueLabel: 'Giữ chỗ ưu tiên view golf',
    staffName: 'Nhân viên 1',
    updatedLabel: 'Hôm nay 11:15',
  },
  {
    id: 'deal-3',
    unitCode: 'B-041',
    customerName: 'Khách mẫu 6',
    stage: 'Đặt cọc',
    valueLabel: 'Đã hoàn tất cọc đợt 1',
    staffName: 'Nhân viên 2',
    updatedLabel: 'Hôm qua',
  },
  {
    id: 'deal-4',
    unitCode: 'D-018',
    customerName: 'Khách mẫu 5',
    stage: 'HĐMB',
    valueLabel: 'Đã ký HĐMB chính thức',
    staffName: 'Nhân viên 3',
    updatedLabel: '2 ngày trước',
  },
];

export const SEED_NEWS: NewsArticle[] = [
  {
    id: 'news-1',
    title: '(Bài mẫu) Khánh thành tuyến đường nối khu du lịch Mỹ Lâm dài 8,9 km, tổng vốn 487 tỷ đồng',
    summary:
      'Tuyến đường nối Mỹ Lâm dài gần 8,9 km khánh thành sáng 27/8/2026, nối Quốc lộ 37 với Quốc lộ 2D, tăng kết nối vùng du lịch suối khoáng.',
    dateLabel: '12/12/2026',
    category: 'Hạ tầng',
    published: true,
  },
  {
    id: 'news-2',
    title: 'Khai trương quần thể Vinpearl Tuyên Quang và phố J-Town ngày 19/12/2026',
    summary:
      'Sáu công trình mở cửa cùng ngày: Vinpearl Seiko Onsen, Vinpearl Resort, Vin New Horizon, VinWonders, Vinpearl Golf và phố J-Town (theo VnExpress, Dân trí, Thanh Niên).',
    dateLabel: '19/12/2026',
    category: 'Nghỉ dưỡng',
    published: true,
  },
  {
    id: 'news-3',
    title: '(Bài mẫu) Cập nhật quy hoạch 4 phân khu trên diện tích 540,25 ha tại Vinhomes Mỹ Lâm',
    summary:
      'Quy mô gồm phân khu A (>140 ha), B (>140 ha), C (>200 ha gắn sân golf ~109 ha) và D (~52 ha giáp QL37). Thông tin mở bán chính thức đang chờ chủ đầu tư công bố.',
    dateLabel: '02/12/2026',
    category: 'Quy hoạch',
    published: true,
  },
];

export const SEED_STAFF: StaffMember[] = [
  { id: 'st-1', name: 'Quản lý dự án', email: 'quanly@example.com', role: 'Quản lý', activeLeads: 4 },
  { id: 'st-2', name: 'Nhân viên 1', email: 'nv1@example.com', role: 'Chuyên viên', activeLeads: 12 },
  { id: 'st-3', name: 'Nhân viên 2', email: 'nv2@example.com', role: 'Chuyên viên', activeLeads: 8 },
  { id: 'st-4', name: 'Nhân viên 3', email: 'nv3@example.com', role: 'Chuyên viên', activeLeads: 6 },
];

export const SEED_ACCOUNTS: UserAccountProfile[] = [
  {
    uid: 'admin-demo',
    email: 'quanly@example.com',
    displayName: 'Quản lý dự án',
    phone: '0355 279 669',
    role: 'admin',
    requestedRole: 'none',
    agencyName: 'Vinhomes Mỹ Lâm · Phòng kinh doanh',
    partnerCode: '',
    status: 'active',
  },
  {
    uid: 'partner-demo-1',
    email: 'doitac1@example.com',
    displayName: 'Đối tác mẫu 1',
    phone: '0900 000 268',
    role: 'partner',
    requestedRole: 'none',
    agencyName: 'Đại lý F1 mẫu',
    partnerCode: 'ML-F1-008',
    status: 'active',
  },
  {
    uid: 'partner-pending-1',
    email: 'doitac2@example.com',
    displayName: 'Đối tác mẫu 2',
    phone: '0900 000 900',
    role: 'customer',
    requestedRole: 'partner',
    agencyName: 'Đơn vị phân phối mẫu',
    partnerCode: '',
    status: 'pending',
  },
  {
    uid: 'customer-demo-1',
    email: 'khachhang@example.com',
    displayName: 'Khách hàng mẫu 1',
    phone: '0900 000 678',
    role: 'customer',
    requestedRole: 'none',
    agencyName: '',
    partnerCode: '',
    status: 'active',
  },
];

export const SEED_CUSTOMER_FAVORITES: CustomerFavorite[] = [
  {
    id: 'fav-1',
    userId: 'customer-demo-1',
    unitCode: 'A-012',
    subdivision: 'A',
    unitType: 'Biệt thự song lập',
    note: 'Gần mặt hồ cảnh quan, hướng Đông Nam.',
    createdLabel: 'Hôm nay',
  },
  {
    id: 'fav-2',
    userId: 'customer-demo-1',
    unitCode: 'B-009',
    subdivision: 'B',
    unitType: 'Biệt thự song lập',
    note: 'Khu biệt thự trong rừng gần vùng suối khoáng nóng 63–65°C.',
    createdLabel: 'Hôm qua',
  },
];

export const SEED_PARTNER_REFERRALS: PartnerReferral[] = [
  {
    id: 'ref-1',
    partnerUid: 'partner-demo-1',
    partnerName: 'Đối tác mẫu 1',
    agencyName: 'Đại lý F1 mẫu',
    customerName: 'Khách hàng mẫu 7',
    customerPhone: '0900 000 889',
    unitCode: 'A-015',
    interest: 'Phân khu A · Biệt thự đơn lập ven hồ',
    status: 'Đang chăm sóc',
    commissionRate: '—',
    createdLabel: 'Hôm nay 09:20',
  },
  {
    id: 'ref-2',
    partnerUid: 'partner-demo-1',
    partnerName: 'Đối tác mẫu 1',
    agencyName: 'Đại lý F1 mẫu',
    customerName: 'Khách hàng mẫu 8',
    customerPhone: '0900 000 770',
    unitCode: 'C-002',
    interest: 'Phân khu C · Dinh thự VIP view golf',
    status: 'Đã đặt cọc',
    commissionRate: '—',
    createdLabel: 'Hôm qua',
  },
  {
    id: 'ref-3',
    partnerUid: 'partner-demo-1',
    partnerName: 'Đối tác mẫu 1',
    agencyName: 'Đại lý F1 mẫu',
    customerName: 'Khách hàng mẫu 9',
    customerPhone: '0900 000 511',
    unitCode: 'D-003',
    interest: 'Phân khu D · Liền kề thương mại QL37',
    status: 'Đã chốt',
    commissionRate: '—',
    createdLabel: '3 ngày trước',
  },
];

export const CATALOG_PROJECTS = [
  {
    id: 'vinhomes-my-lam',
    name: 'Vinhomes Mỹ Lâm',
    location: 'Phường Mỹ Lâm, Tuyên Quang',
    hasMasterplan: true,
    primaryCount: 8,
    secondaryCount: 2,
    rentalCount: 1,
    exclusiveCount: 4,
    totalPoolCount: 8,
    mapImage: '',
  },
] as const;

export const SEED_TASKS: StaffTask[] = [
  {
    id: 'task-1',
    title: 'Gọi lại khách quan tâm song lập ven hồ A-012',
    description: 'Gửi bảng tính tiến độ thanh toán và hẹn tham quan khu du lịch suối khoáng Mỹ Lâm.',
    assignee: 'Nhân viên 1',
    dueLabel: 'Hôm nay 15:00',
    status: 'Đang làm',
    priority: 'Cao',
    relatedLeadName: 'Khách mẫu 1',
  },
  {
    id: 'task-2',
    title: 'Gửi hồ sơ khoáng nóng & mặt bằng Phân khu B',
    description: 'Bổ sung tài liệu mạch khoáng 63–65°C và chính sách vay ưu đãi.',
    assignee: 'Nhân viên 2',
    dueLabel: 'Mai 09:30',
    status: 'Chưa xong',
    priority: 'Trung bình',
    relatedLeadName: 'Khách mẫu 3',
  },
  {
    id: 'task-3',
    title: 'Xác nhận xe đón khách tham quan Dinh thự VIP C-002',
    description: 'Chốt khung giờ đón tại trung tâm TP Tuyên Quang và lịch chơi golf.',
    assignee: 'Nhân viên 1',
    dueLabel: 'Hôm qua 17:00',
    status: 'Quá hạn',
    priority: 'Cao',
    relatedLeadName: 'Khách mẫu 4',
  },
  {
    id: 'task-4',
    title: 'Hoàn thiện phiếu đặt cọc căn B-041',
    description: 'Đã đối chiếu CCCD và biên lai chuyển khoản đợt 1.',
    assignee: 'Quản lý dự án',
    dueLabel: 'Đã xong hôm nay',
    status: 'Hoàn thành',
    priority: 'Trung bình',
    relatedLeadName: 'Khách mẫu 5',
  },
];

export const SEED_CHAT_MESSAGES: ChatMessage[] = [
  {
    id: 'msg-1',
    peerId: 'st-2',
    senderName: 'Nhân viên 1',
    isMine: false,
    content: 'Anh ơi căn A-012 khách đang hỏi chính sách chiết khấu thanh toán sớm, mình gửi bản 12/2026 nhé?',
    timeLabel: '09:40',
  },
  {
    id: 'msg-2',
    peerId: 'st-2',
    senderName: 'Quản lý dự án',
    isMine: true,
    content: 'Đúng rồi em, gửi bản cập nhật tháng 12 và báo luôn cuối tuần có xe đón tham quan thực địa suối khoáng.',
    timeLabel: '09:42',
  },
  {
    id: 'msg-3',
    peerId: 'st-3',
    senderName: 'Nhân viên 2',
    isMine: false,
    content: 'Em đã cập nhật lịch hẹn xem biệt thự đơn lập Phân khu B lúc 09:30 sáng mai ạ.',
    timeLabel: '10:15',
  },
];

export const SEED_LISTINGS: PropertyListing[] = [
  {
    id: 'lst-1',
    category: 'Chuyển nhượng',
    projectName: 'Vinhomes Mỹ Lâm',
    subdivision: 'A',
    unitCode: 'A-012',
    title: 'Tin mẫu · Biệt thự song lập ven hồ 162 m² — Phân khu A',
    description:
      'Tin mẫu quỹ căn biệt thự song lập ven hồ Phân khu A, gần khu vực mặt nước cảnh quan.',
    priceLabel: 'Liên hệ',
    areaLabel: '162 m² · 3 tầng',
    bedrooms: 4,
    authorUid: 'admin-demo',
    authorName: 'Quản lý dự án',
    authorRole: 'admin',
    agencyName: 'Vinhomes Mỹ Lâm · Phòng kinh doanh',
    isMine: true,
    approvalStatus: 'Đã duyệt',
    reviewedBy: 'Quản lý dự án',
    createdLabel: 'Hôm nay',
    imageSrc: PROJECT_IMAGES.lakeVilla,
  },
  {
    id: 'lst-partner-1',
    category: 'Chuyển nhượng',
    projectName: 'Vinhomes Mỹ Lâm',
    subdivision: 'C',
    unitCode: 'C-077',
    title: 'Tin mẫu · Biệt thự đơn lập view sân golf 18 hố — Phân khu C',
    description:
      'Tin mẫu quỹ căn đơn lập đồi golf 360 m², tầm nhìn hướng sân golf 18 hố và thung lũng Mỹ Lâm.',
    priceLabel: 'Liên hệ (tin mẫu)',
    areaLabel: '360 m² · 3 tầng',
    bedrooms: 5,
    authorUid: 'partner-demo-1',
    authorName: 'Đối tác mẫu 1',
    authorRole: 'partner',
    agencyName: 'Đại lý F1 mẫu',
    isMine: false,
    approvalStatus: 'Chờ duyệt',
    createdLabel: '35 phút trước',
    imageSrc: PROJECT_IMAGES.golfMansion,
  },
  {
    id: 'lst-2',
    category: 'Chuyển nhượng',
    projectName: 'Vinhomes Mỹ Lâm',
    subdivision: 'D',
    unitCode: 'D-003',
    title: 'Tin mẫu · Liền kề thương mại trục QL37 — Phân khu D',
    description:
      'Tin mẫu nhà phố liền kề 4 tầng tiếp giáp trục Quốc lộ 37 và cửa ngõ khu du lịch suối khoáng Mỹ Lâm.',
    priceLabel: 'Liên hệ',
    areaLabel: '80 m² · 4 tầng',
    bedrooms: 4,
    authorUid: 'partner-demo-1',
    authorName: 'Đối tác mẫu 1',
    authorRole: 'partner',
    agencyName: 'Đại lý F1 mẫu',
    isMine: false,
    approvalStatus: 'Đã duyệt',
    reviewedBy: 'Quản lý dự án',
    createdLabel: 'Hôm qua',
    imageSrc: PROJECT_IMAGES.vinwondersNight,
  },
  {
    id: 'lst-3',
    category: 'Cho thuê',
    projectName: 'Vinhomes Mỹ Lâm',
    subdivision: 'B',
    unitCode: 'B-009',
    title: 'Tin mẫu · Biệt thự trong rừng nghỉ dưỡng — Phân khu B',
    description:
      'Tin mẫu biệt thự thấp tầng giữa không gian cây xanh Phân khu B, gắn với vùng du lịch suối khoáng nóng 63–65°C.',
    priceLabel: 'Liên hệ (tin mẫu)',
    areaLabel: '162 m² · 3 tầng',
    bedrooms: 3,
    authorUid: 'admin-demo',
    authorName: 'Quản lý dự án',
    authorRole: 'admin',
    agencyName: 'Vinhomes Mỹ Lâm · Phòng kinh doanh',
    isMine: true,
    approvalStatus: 'Đã duyệt',
    reviewedBy: 'Quản lý dự án',
    createdLabel: '2 ngày trước',
    imageSrc: PROJECT_IMAGES.forestOnsen,
  },
];

export const SEED_NOTIFICATIONS: StaffNotification[] = [
  {
    id: 'noti-listing-1',
    title: 'Bài đăng mẫu chờ Admin duyệt: C-077 · Đại lý F1 mẫu',
    description:
      'Đối tác mẫu 1 vừa gửi tin mẫu biệt thự đơn lập view sân golf 18 hố cần kiểm duyệt.',
    category: 'Giao dịch',
    timeLabel: '35 phút trước',
    read: false,
    targetTab: 'listings',
  },
  {
    id: 'noti-1',
    title: 'Báo cáo sáng: 2 khách mới cần gọi ưu tiên và 3 lịch hẹn hôm nay',
    description:
      'Khách mẫu 1 (Phân khu A) hẹn gọi lại lúc 15:00; Khách mẫu 2 (Khu D) chưa có nhân viên tiếp nhận.',
    category: 'Báo cáo sáng (AI)',
    timeLabel: '1 giờ trước',
    read: false,
    targetTab: 'customers',
  },
  {
    id: 'noti-2',
    title: 'Khách sắp mất (AI): Khách mẫu 2 đã chờ 12 phút chưa có nhân viên phụ trách',
    description: 'Phân bổ sớm cho chuyên viên trực ca để liên hệ tư vấn kịp thời.',
    category: 'Khách sắp mất (AI)',
    timeLabel: '12 phút trước',
    read: false,
    targetTab: 'ai-assistant',
  },
  {
    id: 'noti-3',
    title: 'Hồ sơ đối tác mẫu chờ phê duyệt tài khoản F1',
    description: 'Đối tác mẫu 2 (Đơn vị phân phối mẫu) vừa gửi yêu cầu cấp quyền Đối tác.',
    category: 'Giao dịch',
    timeLabel: '45 phút trước',
    read: false,
    targetTab: 'staff',
  },
  {
    id: 'noti-4',
    title: 'Đăng nhập bảo mật từ trình duyệt hiện tại',
    description: 'Phiên làm việc được xác thực thành công trên tài khoản Quản lý Vinhomes Mỹ Lâm.',
    category: 'Bảo mật tài khoản',
    timeLabel: 'Hôm nay',
    read: true,
    targetTab: 'account',
  },
];

