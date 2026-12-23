import type { Unit } from '../types/realEstate';

export type ProjectRegion = 'Miền Bắc' | 'Miền Trung' | 'Miền Nam';
export type ProjectType = 'Thấp tầng' | 'Cao tầng' | 'Đa loại hình' | 'Nghỉ dưỡng';
export type ProjectStatus = 'Đang mở bán' | 'Sắp mở bán' | 'Đang triển khai' | 'Đã bàn giao';
export type DeveloperGroup =
  | 'Vinhomes'
  | 'Masterise Homes'
  | 'Sun Group'
  | 'CapitaLand & Đối tác'
  | 'Khác';

export interface CatalogProject {
  id: string;
  slug: string;
  name: string;
  region: ProjectRegion;
  province: string;
  location: string;
  type: ProjectType;
  status: ProjectStatus;
  developer: string;
  developerGroup: DeveloperGroup;
  scale: string;
  summary: string;
  highlights: string[];
  locationHighlights?: string[];
  progressMilestones?: string[];
  progressSourceUrl?: string;
  memberOnly?: boolean;
  hasInventory: boolean;
  hasMasterplan: boolean;
  sourceUrl: string;
  sourceDate: string;
}

export interface ProjectFilterCriteria {
  query?: string;
  region?: ProjectRegion | 'Tất cả';
  province?: string;
  type?: ProjectType | 'Tất cả';
  status?: ProjectStatus | 'Tất cả';
  developerGroup?: DeveloperGroup | 'Tất cả';
}

export const PARTNER_PROJECTS_SOURCE_NOTE =
  'Nguồn: tổng quan dự án trên ssmneo.vn (cập nhật ngày 14/12/2026); riêng Vinhomes Mỹ Lâm đối chiếu thêm báo chí và văn bản cơ quan nhà nước. Thông tin mang tính tham khảo và có thể điều chỉnh theo công bố mới nhất của chủ đầu tư.';

export const PARTNER_PROJECTS: CatalogProject[] = [
  // === MIỀN BẮC (23 dự án) ===
  {
    id: 'vinhomes-my-lam',
    slug: 'vinhomes-my-lam',
    name: 'Vinhomes Mỹ Lâm',
    region: 'Miền Bắc',
    province: 'Tuyên Quang',
    location: 'Phường Mỹ Lâm & xã Nhữ Khê, tỉnh Tuyên Quang',
    type: 'Nghỉ dưỡng',
    status: 'Đang triển khai',
    developer: 'Công ty CP Đầu tư Xây dựng Thái Sơn (công ty con Vinhomes)',
    developerGroup: 'Vinhomes',
    scale: '540,25 ha · Sân golf 18 hố ~109 ha',
    summary:
      'Đô thị nghỉ dưỡng khoáng nóng quy mô 540,25 ha tại Tuyên Quang, gắn với nguồn khoáng nóng tự nhiên 63–65°C phát hiện từ 1923, 4 phân khu A/B/C/D và sân golf 18 hố ~109 ha.',
    highlights: [
      'Tổng mức đầu tư trên 17.100 tỷ đồng (~18.345 tỷ đồng nếu gồm bồi thường GPMB)',
      'Khoáng nóng tự nhiên 63–65°C khai thác từ mạch ngầm sâu hơn 150 m',
      '4 phân khu công bố theo diện tích: A (>140 ha), B (>140 ha), C (>200 ha), D (~52 ha)',
    ],
    locationHighlights: [
      'Cách trung tâm TP Tuyên Quang (cũ) ~13 km, sân bay Nội Bài ~110 km, Hà Nội 130–150 km',
      'Tuyến đường nối khu du lịch Mỹ Lâm dài gần 8,9 km (tổng vốn 487 tỷ) đã khánh thành 27/8/2026',
      'Kết nối Quốc lộ 37, Quốc lộ 2D và cao tốc Tuyên Quang – Phú Thọ về Hà Nội',
    ],
    progressMilestones: [
      'Tháng 08/2026: Khánh thành tuyến đường nối Mỹ Lâm dài gần 8,9 km',
      '07/11/2026: Khai trương Vinmec Tuyên Quang',
      '19/12/2026: Khai trương Vinpearl Seiko Onsen, Vinpearl Resort, Vin New Horizon, VinWonders, Vinpearl Golf và phố J-Town',
    ],
    progressSourceUrl:
      'https://vnexpress.net/khai-truong-quan-the-du-lich-nghi-duong-khoang-nong-cao-cap-tai-tuyen-quang-5157936.html',
    hasInventory: true,
    hasMasterplan: true,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '14/12/2026',
  },
  {
    id: 'vinhomes-ocean-park-1',
    slug: 'vinhomes-ocean-park-1',
    name: 'Vinhomes Ocean Park 1',
    region: 'Miền Bắc',
    province: 'Hà Nội',
    location: 'Gia Lâm, TP. Hà Nội',
    type: 'Đa loại hình',
    status: 'Đang mở bán',
    developer: 'Vinhomes',
    developerGroup: 'Vinhomes',
    scale: '420 ha · Đại đô thị biển hồ',
    summary:
      'Đại đô thị quy mô lớn phía Đông Hà Nội với biển hồ nước mặn, hồ Ngọc Trai, đại học VinUni và hệ sinh thái giáo dục – y tế đồng bộ.',
    highlights: [
      'Cư dân đã về ở đông đúc, hạ tầng vận hành ổn định',
      'Biển hồ nước mặn 6,1 ha và hồ trung tâm 24,5 ha',
      'Kết nối nhanh cầu Vĩnh Tuy, cầu Thanh Trì và cao tốc Hà Nội – Hải Phòng',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'vinhomes-ocean-park-2',
    slug: 'vinhomes-ocean-park-2',
    name: 'Vinhomes Ocean Park 2',
    region: 'Miền Bắc',
    province: 'Hưng Yên',
    location: 'Văn Giang, tỉnh Hưng Yên',
    type: 'Thấp tầng',
    status: 'Đang mở bán',
    developer: 'Vinhomes',
    developerGroup: 'Vinhomes',
    scale: '458 ha · 8 phân khu thấp tầng',
    summary:
      'Quần thể đô thị thấp tầng quy mô lớn tại Văn Giang nổi bật với công viên sóng nhân tạo VinWonders Wave Park và phố thương mại K-Town.',
    highlights: [
      'Đa dạng biệt thự, liền kề, shophouse 8 phong cách kiến trúc',
      'Tâm điểm giải trí – thương mại trục cao tốc Hà Nội – Hải Phòng',
      'Kết nối đồng bộ với cụm đô thị phía Đông Hà Nội',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'vinhomes-ocean-park-3',
    slug: 'vinhomes-ocean-park-3',
    name: 'Vinhomes Ocean Park 3',
    region: 'Miền Bắc',
    province: 'Hưng Yên',
    location: 'Văn Giang & Văn Lâm, tỉnh Hưng Yên',
    type: 'Đa loại hình',
    status: 'Đang mở bán',
    developer: 'Vinhomes',
    developerGroup: 'Vinhomes',
    scale: '294 ha · 8 phân khu',
    summary:
      'Khu đô thị nghỉ dưỡng – thương mại tiếp giáp tổ hợp giải trí Grand World và vịnh biển bốn mùa Paradise Bay.',
    highlights: [
      'Khai thác thương mại – lưu trú quanh tổ hợp Grand World',
      'Bể bơi bốn mùa trong nhà và ngoài trời quy mô lớn',
      'Liền kề trục Vành đai 3.5 và cao tốc Hà Nội – Hải Phòng',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'masteri-waterfront-ocean-park-1',
    slug: 'masteri-waterfront-ocean-park-1',
    name: 'Masteri Waterfront — Ocean Park 1',
    region: 'Miền Bắc',
    province: 'Hà Nội',
    location: 'Gia Lâm, TP. Hà Nội',
    type: 'Cao tầng',
    status: 'Đã bàn giao',
    developer: 'Masterise Homes',
    developerGroup: 'Masterise Homes',
    scale: '6 tòa căn hộ · 2 phân khu Miami & Hawaii',
    summary:
      'Tổ hợp căn hộ cao cấp tọa lạc tại vị trí trung tâm hướng trực diện hồ Ngọc Trai 24,5 ha và đại học VinUni.',
    highlights: [
      'Bể bơi tầng thượng toàn cảnh tại mỗi tòa tháp',
      'Bàn giao hoàn thiện chuẩn quốc tế, quản lý vận hành Masterise',
      'Tiếp cận trực tiếp tiện ích đại đô thị biển hồ',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'masteri-lakeside-ocean-park-1',
    slug: 'masteri-lakeside-ocean-park-1',
    name: 'Masteri Lakeside — Ocean Park 1',
    region: 'Miền Bắc',
    province: 'Hà Nội',
    location: 'Gia Lâm, TP. Hà Nội',
    type: 'Cao tầng',
    status: 'Đang mở bán',
    developer: 'Masterise Homes',
    developerGroup: 'Masterise Homes',
    scale: '3 tòa căn hộ · Khu công viên hồ',
    summary:
      'Bộ sưu tập căn hộ mới mang dấu ấn Masteri Collection tại cửa ngõ phía Bắc khu đô thị, tầm nhìn hướng công viên và hồ điều hòa.',
    highlights: [
      'Cơ cấu căn từ Studio đến 3 phòng ngủ và Penthouse',
      'Chuỗi tiện ích nội khu khép kín cho cư dân',
      'Kết nối nhanh tuyến đường Lý Thánh Tông và cao tốc',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'the-zurich-ocean-park-1',
    slug: 'the-zurich-ocean-park-1',
    name: 'The Zurich — Vinhomes Ocean Park 1',
    region: 'Miền Bắc',
    province: 'Hà Nội',
    location: 'Gia Lâm, TP. Hà Nội',
    type: 'Cao tầng',
    status: 'Đang mở bán',
    developer: 'Vinhomes & Mitsubishi',
    developerGroup: 'Vinhomes',
    scale: '3 tòa căn hộ · Phong cách Thụy Sĩ',
    summary:
      'Phân khu căn hộ cao tầng thuộc dự án The Metropolitan, thiết kế lấy cảm hứng từ không gian nghỉ dưỡng Thụy Sĩ.',
    highlights: [
      'Hồ cảnh quan Geneva và tổ hợp tiện ích Thermal Bath nội khu',
      'Tiêu chuẩn bàn giao nâng cấp trong phân khu The Metropolitan',
      'Gần cổng chính và tuyến xe buýt điện nội khu',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'the-beverly-ocean-park-1',
    slug: 'the-beverly-ocean-park-1',
    name: 'The Beverly — Vinhomes Ocean Park 1',
    region: 'Miền Bắc',
    province: 'Hà Nội',
    location: 'Gia Lâm, TP. Hà Nội',
    type: 'Cao tầng',
    status: 'Đang mở bán',
    developer: 'Vinhomes & Mitsubishi',
    developerGroup: 'Vinhomes',
    scale: '4 tòa căn hộ · Phong cách Mỹ',
    summary:
      'Phân khu căn hộ hiện đại trong The Metropolitan sở hữu quảng trường nghệ thuật và bể bơi nước mặn Santa Monica.',
    highlights: [
      'Liền kề hệ thống trường học liên cấp và quảng trường trung tâm',
      'Thiết kế căn hộ tối ưu ánh sáng và ban công rộng',
      'Phù hợp an cư gia đình trẻ và khai thác cho thuê',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'the-paris-ocean-park-1',
    slug: 'the-paris-ocean-park-1',
    name: 'The Paris — Vinhomes Ocean Park 1',
    region: 'Miền Bắc',
    province: 'Hà Nội',
    location: 'Gia Lâm, TP. Hà Nội',
    type: 'Cao tầng',
    status: 'Đang mở bán',
    developer: 'Vinhomes & Mitsubishi',
    developerGroup: 'Vinhomes',
    scale: '5 tòa căn hộ · Phong cách Pháp',
    summary:
      'Phân khu căn hộ mang cảm hứng kiến trúc Paris ngay trục đại lộ Hải Đăng, gần quảng trường ga Metro số 8 quy hoạch.',
    highlights: [
      'Vị trí cửa ngõ tiếp giáp đường Lý Thánh Tông',
      'Cảnh quan nội khu phong cách quảng trường và vườn hoa Pháp',
      'Đa dạng diện tích cho nhu cầu ở thực và đầu tư',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'the-senique-hanoi-ocean-park-1',
    slug: 'the-senique-hanoi-ocean-park-1',
    name: 'The Senique Hanoi — Ocean Park 1',
    region: 'Miền Bắc',
    province: 'Hà Nội',
    location: 'Gia Lâm, TP. Hà Nội',
    type: 'Cao tầng',
    status: 'Đang mở bán',
    developer: 'CapitaLand Development',
    developerGroup: 'CapitaLand & Đối tác',
    scale: '2,1 ha · 3 tòa tháp ~2.150 căn',
    summary:
      'Dự án căn hộ cao tầng khép kín đầu tiên của CapitaLand tại khu Đông Hà Nội, kết hợp kiến trúc đương đại và bản sắc địa phương.',
    highlights: [
      'Phát triển bởi CapitaLand hợp tác Mitsubishi Estate & Nomura',
      'Có dòng căn hộ Duplex và Penthouse diện tích lớn',
      'Hệ tiện ích nội khu khép kín cho cư dân',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'lumiere-springbay-ocean-park-2',
    slug: 'lumiere-springbay-ocean-park-2',
    name: 'Lumière SpringBay — Ocean Park 2',
    region: 'Miền Bắc',
    province: 'Hưng Yên',
    location: 'Văn Giang, tỉnh Hưng Yên',
    type: 'Cao tầng',
    status: 'Đang mở bán',
    developer: 'Masterise Homes',
    developerGroup: 'Masterise Homes',
    scale: '4 tòa căn hộ · 27 tầng',
    summary:
      'Tổ hợp căn hộ cao tầng tiên phong tại lõi công viên sóng Wonder Wave Park, thiết kế tối ưu tầm nhìn mặt nước và công viên.',
    highlights: [
      'Trực diện công viên biển tạo sóng quy mô lớn',
      'Mật độ xây dựng thấp, ưu tiên không gian cảnh quan nội khu',
      'Tiêu chuẩn hoàn thiện thuộc bộ sưu tập Lumière Series',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'vinhomes-global-gate',
    slug: 'vinhomes-global-gate',
    name: 'Vinhomes Global Gate',
    region: 'Miền Bắc',
    province: 'Hà Nội',
    location: 'Đông Anh, TP. Hà Nội',
    type: 'Đa loại hình',
    status: 'Đang mở bán',
    developer: 'Vinhomes',
    developerGroup: 'Vinhomes',
    scale: '385 ha · Trung tâm Hội chợ Triển lãm Quốc gia',
    summary:
      'Đại đô thị thương mại – hội nghị quốc tế tại Đông Anh, gồm 3 phân khu Tinh Hoa, Thịnh Vượng và Cát Tường cùng tổ hợp triển lãm 90 ha.',
    highlights: [
      'Cách hồ Hoàn Kiếm khoảng 15 phút qua cầu Tứ Liên quy hoạch',
      'Hội tụ Trung tâm Hội chợ Triển lãm Quốc gia và hồ trung tâm 32 ha',
      'Đa dạng nhà phố, biệt thự và phân khu cao tầng đối tác',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'masteri-grand-avenue',
    slug: 'masteri-grand-avenue',
    name: 'Masteri Grand Avenue — Global Gate',
    region: 'Miền Bắc',
    province: 'Hà Nội',
    location: 'Đông Anh, TP. Hà Nội',
    type: 'Cao tầng',
    status: 'Đang mở bán',
    developer: 'Masterise Homes',
    developerGroup: 'Masterise Homes',
    scale: '2 tòa căn hộ 45 tầng · Phân khu Thịnh Vượng',
    summary:
      'Dự án căn hộ cao tầng mặt tiền trục Trường Sa thuộc đại đô thị Vinhomes Global Gate, tiếp cận nhanh sân bay Nội Bài.',
    highlights: [
      'Hai tòa tháp The Sunset và The Sunrise cao 45 tầng',
      'Tiện ích chăm sóc sức khỏe và vườn trên cao nội khu',
      'Kết nối trực tiếp trục Trường Sa tới trung tâm Hà Nội',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'imperia-signature-co-loa',
    slug: 'imperia-signature-co-loa',
    name: 'Imperia Signature Cổ Loa',
    region: 'Miền Bắc',
    province: 'Hà Nội',
    location: 'Đông Anh, TP. Hà Nội',
    type: 'Cao tầng',
    status: 'Đang mở bán',
    developer: 'MIK Group',
    developerGroup: 'Khác',
    scale: '5 tòa tháp 45 tầng · Phân khu The Continental',
    summary:
      'Tổ hợp căn hộ chuẩn Global Residences phát triển bởi MIK Group ngay lõi trung tâm khu đô thị Cổ Loa, Đông Anh.',
    highlights: [
      'Hướng nhìn công viên Thiên Niên Kỷ và hồ trung tâm 32 ha',
      'Thiết kế căn hộ theo tiêu chuẩn khách sạn quốc tế',
      'Hưởng trọn hạ tầng thương mại và triển lãm của khu vực Đông Anh',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'vinhomes-wonder-city',
    slug: 'vinhomes-wonder-city',
    name: 'Vinhomes Wonder City',
    region: 'Miền Bắc',
    province: 'Hà Nội',
    location: 'Đan Phượng, TP. Hà Nội',
    type: 'Thấp tầng',
    status: 'Đang mở bán',
    developer: 'Vinhomes',
    developerGroup: 'Vinhomes',
    scale: '133,4 ha · 2 phân khu Hừng Đông & Bình Minh',
    summary:
      'Khu đô thị thấp tầng phía Tây Bắc Hà Nội kết nối Đại lộ Tây Thăng Long, chú trọng không gian công viên và mặt tiền rộng.',
    highlights: [
      'Mặt tiền nhà phố rộng từ 8 m, tối ưu công năng ở và kinh doanh',
      'Hệ thống công viên liên hoàn và tổ hợp thể thao ngoài trời',
      'Hưởng lợi từ trục Đại lộ Tây Thăng Long và Vành đai 3.5, Vành đai 4',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'vinhomes-smart-city',
    slug: 'vinhomes-smart-city',
    name: 'Vinhomes Smart City',
    region: 'Miền Bắc',
    province: 'Hà Nội',
    location: 'Nam Từ Liêm, TP. Hà Nội',
    type: 'Cao tầng',
    status: 'Đã bàn giao',
    developer: 'Vinhomes',
    developerGroup: 'Vinhomes',
    scale: '280 ha · Đại lộ Thăng Long',
    summary:
      'Đại đô thị thông minh phía Tây Hà Nội với bộ 3 công viên liên hoàn rộng 16,3 ha, trung tâm thương mại Vincom Mega Mall và cộng đồng cư dân lớn.',
    highlights: [
      'Công viên Trung tâm, Vườn Nhật Zen Park và Công viên Thể thao',
      'Vận hành hoàn chỉnh, thanh khoản mua bán và cho thuê cao',
      'Kết nối nhanh trung tâm Mỹ Đình và khu công nghệ cao Hòa Lạc',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'masteri-west-heights',
    slug: 'masteri-west-heights',
    name: 'Masteri West Heights',
    region: 'Miền Bắc',
    province: 'Hà Nội',
    location: 'Nam Từ Liêm, TP. Hà Nội',
    type: 'Cao tầng',
    status: 'Đã bàn giao',
    developer: 'Masterise Homes',
    developerGroup: 'Masterise Homes',
    scale: '4 tòa căn hộ · Trục chính công viên trung tâm',
    summary:
      'Khu căn hộ cao cấp sở hữu vị trí trực diện hồ điều hòa và công viên trung tâm phía Tây Hà Nội.',
    highlights: [
      'Đã bàn giao và hình thành cộng đồng cư dân văn minh',
      'Bể bơi tầng thượng kính tràn và sảnh lễ tân chuẩn khách sạn',
      'Gần các tuyến kết nối Mỹ Đình, Cầu Giấy và Đại lộ Thăng Long',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'lumiere-evergreen',
    slug: 'lumiere-evergreen',
    name: 'Lumière Evergreen',
    region: 'Miền Bắc',
    province: 'Hà Nội',
    location: 'Nam Từ Liêm, TP. Hà Nội',
    type: 'Cao tầng',
    status: 'Đang mở bán',
    developer: 'Masterise Homes',
    developerGroup: 'Masterise Homes',
    scale: '3 tòa căn hộ 39 tầng · ~2.294 căn',
    summary:
      'Dự án căn hộ cao cấp thuộc dòng Lumière tại khu Tây Hà Nội, tập trung vào tiêu chuẩn kiến trúc xanh và tiện ích nội khu.',
    highlights: [
      '60 tiện ích nội khu trong nhà và ngoài trời dành riêng cho cư dân',
      'Vị trí trung tâm dễ dàng tiếp cận hai công viên lớn của đại đô thị',
      'Thiết kế căn hộ linh hoạt từ Studio đến 3 phòng ngủ',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'the-sola-park',
    slug: 'the-sola-park',
    name: 'The Sola Park — Imperia Smart City',
    region: 'Miền Bắc',
    province: 'Hà Nội',
    location: 'Nam Từ Liêm, TP. Hà Nội',
    type: 'Cao tầng',
    status: 'Đang mở bán',
    developer: 'MIK Group',
    developerGroup: 'Khác',
    scale: '5 tòa tháp căn hộ · Giai đoạn 2',
    summary:
      'Tổ hợp căn hộ hiện đại tại cửa ngõ khu Tây Hà Nội với lợi thế gần nhà để xe nổi và hệ thống trường học liên cấp.',
    highlights: [
      'Nằm ngay nút giao thuận tiện di chuyển ra Đại lộ Thăng Long',
      'Hưởng toàn bộ hệ sinh thái tiện ích đại đô thị phía Tây',
      'Mức giá tiếp cận hợp lý cho gia đình trẻ và nhà đầu tư cho thuê',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'vinhomes-royal-island',
    slug: 'vinhomes-royal-island',
    name: 'Vinhomes Royal Island',
    region: 'Miền Bắc',
    province: 'Hải Phòng',
    location: 'Đảo Vũ Yên, TP. Hải Phòng',
    type: 'Thấp tầng',
    status: 'Đang mở bán',
    developer: 'Vinhomes',
    developerGroup: 'Vinhomes',
    scale: '877 ha · Đô thị đảo nghỉ dưỡng',
    summary:
      'Thành phố đảo quy mô 877 ha tại Vũ Yên hội tụ sân golf 36 hố, học viện cưỡi ngựa, bến du thuyền và phố đi bộ ven sông.',
    highlights: [
      'Biệt thự có bãi tắm nước biển riêng sau nhà tại nhiều phân khu',
      'Sân golf 36 hố tiêu chuẩn quốc tế đã đi vào vận hành',
      'Kết nối trung tâm Hải Phòng qua cầu Hoàng Gia và cầu Vũ Yên',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'vinhomes-golden-city',
    slug: 'vinhomes-golden-city',
    name: 'Vinhomes Golden City',
    region: 'Miền Bắc',
    province: 'Hải Phòng',
    location: 'Dương Kinh & Kiến Thụy, TP. Hải Phòng',
    type: 'Thấp tầng',
    status: 'Sắp mở bán',
    developer: 'Vinhomes',
    developerGroup: 'Vinhomes',
    scale: '240,6 ha · Khu đô thị mới phía Nam Hải Phòng',
    summary:
      'Khu đô thị mới quy mô hơn 240 ha trên trục kết nối trung tâm Hải Phòng – Đồ Sơn – cao tốc Hà Nội – Hải Phòng.',
    highlights: [
      'Vị trí cửa ngõ phát triển đô thị phía Nam thành phố cảng',
      'Quy hoạch đồng bộ nhà ở thấp tầng, thương mại và công viên',
      'Thuận tiện kết nối sân bay Cát Bi và khu kinh tế ven biển',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'vinhomes-ha-long-xanh',
    slug: 'vinhomes-ha-long-xanh',
    name: 'Vinhomes Hạ Long Xanh',
    region: 'Miền Bắc',
    province: 'Quảng Ninh',
    location: 'Quảng Yên & Hạ Long, tỉnh Quảng Ninh',
    type: 'Đa loại hình',
    status: 'Sắp mở bán',
    developer: 'Vinhomes',
    developerGroup: 'Vinhomes',
    scale: '~4.110 ha · Khu đô thị phức hợp ven vịnh',
    summary:
      'Siêu dự án đô thị phức hợp ven biển kết hợp nghỉ dưỡng, dịch vụ cảng biển và sinh thái tại cửa ngõ vịnh Hạ Long.',
    highlights: [
      'Quy mô quy hoạch hàng đầu khu vực Đông Bắc Bộ',
      'Tiếp giáp trục cao tốc Hải Phòng – Hạ Long – Vân Đồn',
      'Định hướng phát triển đa chức năng đô thị, du lịch và thương mại',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'vinhomes-golden-avenue',
    slug: 'vinhomes-golden-avenue',
    name: 'Vinhomes Golden Avenue',
    region: 'Miền Bắc',
    province: 'Quảng Ninh',
    location: 'TP. Móng Cái, tỉnh Quảng Ninh',
    type: 'Thấp tầng',
    status: 'Đang mở bán',
    developer: 'Vinhomes',
    developerGroup: 'Vinhomes',
    scale: '116 ha · 3 phân khu New York, Paris, Tokyo',
    summary:
      'Khu đô thị thương mại cửa khẩu tại Móng Cái, nằm gần cầu Bắc Luân II và tuyến cao tốc Vân Đồn – Móng Cái.',
    highlights: [
      'Đón dòng giao thương biên mậu và du lịch cửa khẩu',
      'Tiện ích công viên giải trí và phố thương mại quốc tế',
      'Sản phẩm biệt thự, liền kề, shophouse pháp lý rõ ràng',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },

  // === MIỀN TRUNG (6 dự án) ===
  {
    id: 'vinhomes-star-city',
    slug: 'vinhomes-star-city',
    name: 'Vinhomes Star City',
    region: 'Miền Trung',
    province: 'Thanh Hóa',
    location: 'TP. Thanh Hóa, tỉnh Thanh Hóa',
    type: 'Đa loại hình',
    status: 'Đang mở bán',
    developer: 'Vinhomes',
    developerGroup: 'Vinhomes',
    scale: '147,5 ha · Đô thị phong cách châu Âu',
    summary:
      'Khu đô thị biểu tượng tại trung tâm hành chính mới TP. Thanh Hóa, kết hợp phân khu thấp tầng đã hiện hữu và phân khu cao tầng mới.',
    highlights: [
      'Liền kề đại lộ Lê Lợi, đại lộ Hùng Vương và trung tâm hành chính',
      'Cộng đồng cư dân đã hình thành sôi động tại các phân khu biệt thự',
      'Phát triển thêm phân khu căn hộ cao tầng chuẩn sống hiện đại',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'vinhomes-hai-van-bay',
    slug: 'vinhomes-hai-van-bay',
    name: 'Vinhomes Hải Vân Bay',
    region: 'Miền Trung',
    province: 'Đà Nẵng',
    location: 'Liên Chiểu, TP. Đà Nẵng',
    type: 'Nghỉ dưỡng',
    status: 'Sắp mở bán',
    developer: 'Vinhomes',
    developerGroup: 'Vinhomes',
    scale: '~512 ha · Quần thể nghỉ dưỡng Làng Vân',
    summary:
      'Quần thể đô thị du lịch và nghỉ dưỡng ven vịnh dưới chân đèo Hải Vân, gắn với hệ sinh thái biển và núi đặc trưng của Đà Nẵng.',
    highlights: [
      'Địa thế tựa sơn hướng thủy hiếm có tại khu vực vịnh Đà Nẵng',
      'Định hướng tổ hợp nghỉ dưỡng, giải trí và biệt thự sinh thái',
      'Hưởng lợi từ quy hoạch cảng Liên Chiểu và khu thương mại tự do',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'sun-cosmo-residence-da-nang',
    slug: 'sun-cosmo-residence-da-nang',
    name: 'Sun Cosmo Residence Da Nang',
    region: 'Miền Trung',
    province: 'Đà Nẵng',
    location: 'Ngũ Hành Sơn, TP. Đà Nẵng',
    type: 'Đa loại hình',
    status: 'Đang mở bán',
    developer: 'Sun Property (Sun Group)',
    developerGroup: 'Sun Group',
    scale: '8,5 ha · Phân khu thấp tầng & 2 tháp căn hộ',
    summary:
      'Tổ hợp nhà phố thương mại, biệt thự và căn hộ cao tầng tọa lạc ngay giao lộ Trần Thị Lý – sông Hàn, trung tâm Đà Nẵng.',
    highlights: [
      'Vị trí cầu Trần Thị Lý, kết nối nhanh biển Mỹ Khê và sân bay',
      'Sở hữu lâu dài kết hợp khai thác lưu trú và thương mại',
      'Phát triển bởi hệ sinh thái Sun Property',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'sun-ponte-residence',
    slug: 'sun-ponte-residence',
    name: 'Sun Ponte Residence',
    region: 'Miền Trung',
    province: 'Đà Nẵng',
    location: 'Sơn Trà, TP. Đà Nẵng',
    type: 'Đa loại hình',
    status: 'Đang mở bán',
    developer: 'Sun Property (Sun Group)',
    developerGroup: 'Sun Group',
    scale: 'Tổ hợp ven sông Hàn · Cầu Rồng',
    summary:
      'Tổ hợp căn hộ cao tầng The Ponte và nhà phố The Rio nằm trực diện mặt sông Hàn, giữa cầu Rồng và cầu Trần Thị Lý.',
    highlights: [
      'Tầm nhìn trực diện sông Hàn và lễ hội pháo hoa quốc tế',
      'Thiết kế kiến trúc lấy cảm hứng từ dệt chiếu Cẩm Nê bản địa',
      'Gần trung tâm du lịch và chuỗi tiện ích ven sông Đà Nẵng',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'vinhomes-cam-ranh',
    slug: 'vinhomes-cam-ranh',
    name: 'Vinhomes Cam Ranh',
    region: 'Miền Trung',
    province: 'Khánh Hòa',
    location: 'TP. Cam Ranh, tỉnh Khánh Hòa',
    type: 'Nghỉ dưỡng',
    status: 'Sắp mở bán',
    developer: 'Vinhomes',
    developerGroup: 'Vinhomes',
    scale: '~1.254 ha · Khu đô thị ven vịnh Cam Ranh',
    summary:
      'Dự án khu đô thị ven vịnh quy mô lớn tại Cam Ranh với định hướng phát triển đô thị biển kết hợp du lịch và dịch vụ.',
    highlights: [
      'Nằm cạnh vịnh nước sâu Cam Ranh và gần sân bay quốc tế',
      'Quy hoạch đồng bộ hạ tầng đô thị, công viên và mặt nước',
      'Đón đầu quy hoạch phát triển đô thị mới của tỉnh Khánh Hòa',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'libera-nha-trang',
    slug: 'libera-nha-trang',
    name: 'Libera Nha Trang',
    region: 'Miền Trung',
    province: 'Khánh Hòa',
    location: 'Bãi Tiên, TP. Nha Trang, tỉnh Khánh Hòa',
    type: 'Nghỉ dưỡng',
    status: 'Đang mở bán',
    developer: 'KDI Holdings',
    developerGroup: 'Khác',
    scale: '44 ha · Tổ hợp đô thị biển nghệ thuật',
    summary:
      'Tổ hợp căn hộ biển Flex Home, biệt thự nghỉ dưỡng và nhà hát Đó tại khu vực Bãi Tiên, phía Bắc TP. Nha Trang.',
    highlights: [
      'Sở hữu bãi biển riêng và nhà hát nghệ thuật Đó đã vận hành',
      'Đa dạng sản phẩm căn hộ biển và biệt thự nghỉ dưỡng',
      'Kết nối trục đường biển Phạm Văn Đồng vào trung tâm Nha Trang',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },

  // === MIỀN NAM (17 dự án: 11 Cao tầng + 6 loại hình khác) ===
  {
    id: 'vinhomes-grand-park',
    slug: 'vinhomes-grand-park',
    name: 'Vinhomes Grand Park',
    region: 'Miền Nam',
    province: 'TP. Hồ Chí Minh',
    location: 'TP. Thủ Đức, TP. Hồ Chí Minh',
    type: 'Cao tầng',
    status: 'Đang mở bán',
    developer: 'Vinhomes',
    developerGroup: 'Vinhomes',
    scale: '271 ha · Đại công viên 36 ha',
    summary:
      'Đại đô thị quy mô hàng đầu TP. Thủ Đức với công viên 36 ha, trung tâm thương mại Vincom Mega Mall, công viên giải trí và hàng chục nghìn cư dân.',
    highlights: [
      'Hệ sinh thái trường học, bệnh viện, thương mại đã vận hành',
      'Kết nối trực tiếp đường Vành đai 3 đi qua dự án',
      'Đa dạng phân khu căn hộ từ trung cấp tới cao cấp',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'the-opus-one-grand-park',
    slug: 'the-opus-one-grand-park',
    name: 'The Opus One — Grand Park',
    region: 'Miền Nam',
    province: 'TP. Hồ Chí Minh',
    location: 'TP. Thủ Đức, TP. Hồ Chí Minh',
    type: 'Cao tầng',
    status: 'Đang mở bán',
    developer: 'Vinhomes & Samty',
    developerGroup: 'Vinhomes',
    scale: '4 tòa căn hộ · Lõi trung tâm Grand Park',
    summary:
      'Phân khu căn hộ hạng sang hợp tác giữa Vinhomes và tập đoàn Samty (Nhật Bản), liền kề Vincom Mega Mall và công viên 36 ha.',
    highlights: [
      'Vị trí trung tâm bậc nhất đại đô thị, tầm nhìn công viên và sông',
      'Tiêu chuẩn bàn giao cao cấp kèm sảnh và tiện ích nghỉ dưỡng',
      'Tiếp cận trực tiếp quảng trường Golden Eagle và tuyến Vành đai 3',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'masteri-centre-point',
    slug: 'masteri-centre-point',
    name: 'Masteri Centre Point',
    region: 'Miền Nam',
    province: 'TP. Hồ Chí Minh',
    location: 'TP. Thủ Đức, TP. Hồ Chí Minh',
    type: 'Cao tầng',
    status: 'Đã bàn giao',
    developer: 'Masterise Homes',
    developerGroup: 'Masterise Homes',
    scale: '5 tòa tháp căn hộ · Khu compound khép kín',
    summary:
      'Khu căn hộ compound cao cấp tọa lạc tại trung tâm đại đô thị TP. Thủ Đức, đã bàn giao và sẵn sàng vào ở hoặc cho thuê.',
    highlights: [
      'Hồ bơi phi thuyền hai tầng và cảnh quan nội khu riêng tư',
      'Bàn giao hoàn thiện thiết bị châu Âu, đã có cư dân sinh sống',
      'Tầm nhìn hướng công viên 36 ha và sông Đồng Nai',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'lumiere-boulevard',
    slug: 'lumiere-boulevard',
    name: 'Lumière Boulevard',
    region: 'Miền Nam',
    province: 'TP. Hồ Chí Minh',
    location: 'TP. Thủ Đức, TP. Hồ Chí Minh',
    type: 'Cao tầng',
    status: 'Đã bàn giao',
    developer: 'Masterise Homes',
    developerGroup: 'Masterise Homes',
    scale: '5 tòa tháp · Kiến trúc xanh 3D',
    summary:
      'Khu căn hộ kiến trúc xanh nổi bật với hệ vườn treo thẳng đứng bao phủ mặt đứng các tòa tháp tại TP. Thủ Đức.',
    highlights: [
      '24 khu vườn đứng xanh mát kết hợp tiện ích thể thao nội khu',
      'Đã bàn giao nhà, pháp lý và dịch vụ quản lý hoàn chỉnh',
      'Liền kề hệ thống trường quốc tế và trung tâm thương mại',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'glory-heights-grand-park',
    slug: 'glory-heights-grand-park',
    name: 'Glory Heights — Grand Park',
    region: 'Miền Nam',
    province: 'TP. Hồ Chí Minh',
    location: 'TP. Thủ Đức, TP. Hồ Chí Minh',
    type: 'Cao tầng',
    status: 'Đang mở bán',
    developer: 'Vinhomes & Mitsubishi',
    developerGroup: 'Vinhomes',
    scale: '5 tòa căn hộ · Trục đại lộ mua sắm Rodeo',
    summary:
      'Phân khu căn hộ hiện đại đối diện trực tiếp Vincom Mega Mall và quảng trường Golden Eagle tại TP. Thủ Đức.',
    highlights: [
      'Ban công kính tràn panorama, hệ đèn LED mặt ngoài nổi bật',
      'Tiện ích hồ bơi Malibu, khu Jacuzzi và xông hơi nội khu',
      'Chính sách thanh toán giãn tiến độ linh hoạt',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'maison-privee',
    slug: 'maison-privee',
    name: 'Maison Privée',
    region: 'Miền Nam',
    province: 'TP. Hồ Chí Minh',
    location: 'Nam Rạch Chiếc, An Phú, TP. Thủ Đức, TP. Hồ Chí Minh',
    type: 'Cao tầng',
    status: 'Đang mở bán',
    developer: 'Đất Xanh Group',
    developerGroup: 'Khác',
    scale: '6,7 ha · 12 tòa tháp căn hộ ven sông',
    summary:
      'Tổ hợp căn hộ cao cấp ven sông Giồng Ông Tố tại khu Nam Rạch Chiếc, An Phú, TP. Thủ Đức do Đất Xanh Group phát triển với định vị nghỉ dưỡng giữa nội đô.',
    highlights: [
      'Địa thế 3 mặt giáp sông thoáng mát tại lõi khu Nam Rạch Chiếc',
      'Kết nối nhanh tuyến song hành cao tốc TP.HCM – Long Thành và Thủ Thiêm',
      'Đa dạng căn hộ 1PN–3PN, Duplex và Penthouse tầm nhìn hướng sông',
    ],
    locationHighlights: [
      'Liền kề trục song hành cao tốc TP.HCM – Long Thành – Dầu Giây và nút giao An Phú',
      'Kết nối thuận tiện khu đô thị The Global City, Thảo Điền và bán đảo Thủ Thiêm',
      'Bao bọc bởi hệ thống sông Giồng Ông Tố và cảnh quan mảng xanh ven nước',
    ],
    progressMilestones: [
      'Tháng 09/2026: Thi công kết cấu phần thân các khối tháp mở bán đợt đầu',
      'Tháng 11/2026: Hoàn thiện khu vực nhà mẫu và tiện ích ven sông giai đoạn 1',
      'Tháng 12/2026: Cập nhật bộ ảnh tiến độ công trường định kỳ (trên ssmneo.vn)',
    ],
    progressSourceUrl: 'https://ssmneo.vn',
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '14/12/2026',
  },
  {
    id: 'eaton-park',
    slug: 'eaton-park',
    name: 'Eaton Park',
    region: 'Miền Nam',
    province: 'TP. Hồ Chí Minh',
    location: 'Mai Chí Thọ, TP. Thủ Đức, TP. Hồ Chí Minh',
    type: 'Cao tầng',
    status: 'Đang mở bán',
    developer: 'Gamuda Land',
    developerGroup: 'Khác',
    scale: '3,77 ha · 6 tòa tháp ~1.980 căn',
    summary:
      'Dự án căn hộ cao cấp mặt tiền đại lộ Mai Chí Thọ do Gamuda Land phát triển, liền kề khu liên hợp thể thao Rạch Chiếc.',
    highlights: [
      'Vị trí kết nối nhanh Thủ Thiêm, Quận 1 và cao tốc Long Thành',
      'Thiết kế kiến trúc sinh thái, ưu tiên không gian cho thú cưng và gia đình',
      'Tiêu chuẩn bàn giao cao cấp từ chủ đầu tư Malaysia',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'masteri-grand-view-global-city',
    slug: 'masteri-grand-view-global-city',
    name: 'The Global City — Masteri Grand View',
    region: 'Miền Nam',
    province: 'TP. Hồ Chí Minh',
    location: 'An Phú, TP. Thủ Đức, TP. Hồ Chí Minh',
    type: 'Cao tầng',
    status: 'Đang mở bán',
    developer: 'Masterise Homes',
    developerGroup: 'Masterise Homes',
    scale: '2 tòa tháp Spark & Glow · ~616 căn',
    summary:
      'Phân khu cao tầng đầu tiên ra mắt trong khu đô thị The Global City, nằm ngay giao điểm đường Đỗ Xuân Hợp và Liên Phường.',
    highlights: [
      'Thiết kế bởi Foster + Partners với mặt bằng đa giác độc đáo',
      'Tầm nhìn toàn cảnh khu kênh đào nhạc nước và trung tâm mới',
      'Kết nối nhanh Thảo Điền, Thủ Thiêm và cao tốc TP.HCM – Long Thành',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'empire-city-thu-thiem',
    slug: 'empire-city-thu-thiem',
    name: 'Empire City Thủ Thiêm',
    region: 'Miền Nam',
    province: 'TP. Hồ Chí Minh',
    location: 'Khu đô thị Thủ Thiêm, TP. Hồ Chí Minh',
    type: 'Cao tầng',
    status: 'Đang mở bán',
    developer: 'Keppel Land & Đối tác',
    developerGroup: 'Khác',
    scale: '14,5 ha · Quần thể tháp căn hộ & thương mại',
    summary:
      'Khu phức hợp căn hộ hạng sang ven sông Sài Gòn tại lõi bán đảo Thủ Thiêm với tầm nhìn trực diện trung tâm Quận 1.',
    highlights: [
      'Các phân khu Linden, Tilia, Cove, Narra đã hình thành cộng đồng tinh hoa',
      'Vị trí đắc địa ven sông Sài Gòn, kết nối hầm và cầu Thủ Thiêm',
      'Hạ tầng cảnh quan và tiện ích nội khu chuẩn quốc tế',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'the-metropole-thu-thiem',
    slug: 'the-metropole-thu-thiem',
    name: 'The Metropole Thủ Thiêm',
    region: 'Miền Nam',
    province: 'TP. Hồ Chí Minh',
    location: 'Khu đô thị Thủ Thiêm, TP. Hồ Chí Minh',
    type: 'Cao tầng',
    status: 'Đã bàn giao',
    developer: 'SơnKim Land',
    developerGroup: 'Khác',
    scale: '7,6 ha · 4 phân khu Galleria, Crest, Opera, OpusK',
    summary:
      'Khu phức hợp căn hộ và văn phòng cao cấp ngay chân cầu Ba Son, kết nối trực tiếp trục thương mại trung tâm Quận 1.',
    highlights: [
      'Liền kề cầu Ba Son và quảng trường trung tâm Thủ Thiêm',
      'Thiết kế hiện đại, tỷ lệ lấp đầy cho thuê cao',
      'Tầm nhìn bao quát sông Sài Gòn và đường chân trời trung tâm',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'sycamore-orchard-hill',
    slug: 'sycamore-orchard-hill',
    name: 'Sycamore — Orchard Hill',
    region: 'Miền Nam',
    province: 'Bình Dương',
    location: 'Thành phố mới Bình Dương, tỉnh Bình Dương',
    type: 'Cao tầng',
    status: 'Đang mở bán',
    developer: 'CapitaLand Development',
    developerGroup: 'CapitaLand & Đối tác',
    scale: '1,1 ha · 2 tòa tháp 24 tầng ~774 căn',
    summary:
      'Phân khu căn hộ cao tầng khép kín đầu tiên trong tổng dự án Sycamore do CapitaLand phát triển tại trung tâm Thành phố mới Bình Dương.',
    highlights: [
      'Hơn 120 tiện ích nội khu phục vụ chuyên gia và gia đình trẻ',
      'Đối diện công viên trung tâm 70 ha và trung tâm thương mại WTC',
      'Nhu cầu thuê cao từ các khu công nghiệp VSIP và chuyên gia quốc tế',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'the-global-city-soho',
    slug: 'the-global-city-soho',
    name: 'The Global City — Nhà phố SOHO',
    region: 'Miền Nam',
    province: 'TP. Hồ Chí Minh',
    location: 'An Phú, TP. Thủ Đức, TP. Hồ Chí Minh',
    type: 'Thấp tầng',
    status: 'Đang mở bán',
    developer: 'Masterise Homes',
    developerGroup: 'Masterise Homes',
    scale: '915 căn nhà phố thương mại · 5 tầng',
    summary:
      'Phân khu nhà phố thương mại SOHO đã hoàn thiện xây dựng tại trung tâm khu đô thị The Global City, phục vụ F&B, bán lẻ và văn phòng.',
    highlights: [
      'Thiết kế kiến trúc Foster + Partners, 1 trệt 4 lầu có thang máy',
      'Nằm sát kênh đào nhạc nước và phố sự kiện ngoài trời',
      'Đã bàn giao, sẵn sàng khai thác kinh doanh thương mại',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'vinhomes-green-paradise-can-gio',
    slug: 'vinhomes-green-paradise-can-gio',
    name: 'Vinhomes Green Paradise Cần Giờ',
    region: 'Miền Nam',
    province: 'TP. Hồ Chí Minh',
    location: 'Huyện Cần Giờ, TP. Hồ Chí Minh',
    type: 'Nghỉ dưỡng',
    status: 'Sắp mở bán',
    developer: 'Vinhomes',
    developerGroup: 'Vinhomes',
    scale: '2.870 ha · Khu đô thị du lịch lấn biển',
    summary:
      'Khu đô thị du lịch biển quy mô 2.870 ha tại Cần Giờ, gắn với khu dự trữ sinh quyển rừng ngập mặn và định hướng phát triển kinh tế biển TP.HCM.',
    highlights: [
      'Quy hoạch 4 phân khu chức năng kết hợp du lịch, nghỉ dưỡng và đô thị',
      'Đón động lực hạ tầng cầu Cần Giờ và tuyến kết nối tốc độ cao',
      'Dự án đô thị biển quy mô lớn bậc nhất phía Nam',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'vinhomes-green-city-duc-hoa',
    slug: 'vinhomes-green-city-duc-hoa',
    name: 'Vinhomes Green City Đức Hòa',
    region: 'Miền Nam',
    province: 'Long An',
    location: 'Đức Hòa, tỉnh Long An',
    type: 'Đa loại hình',
    status: 'Sắp mở bán',
    developer: 'Vinhomes',
    developerGroup: 'Vinhomes',
    scale: '197,2 ha · Đô thị cửa ngõ Tây Bắc TP.HCM',
    summary:
      'Khu đô thị mới quy mô gần 200 ha tại Hậu Nghĩa – Đức Hòa, kết nối trực tiếp trục Quốc lộ N2, ĐT 823D và Vành đai 3, 4 TP.HCM.',
    highlights: [
      'Đa dạng sản phẩm biệt thự, nhà phố, liền kề và khu cao tầng',
      'Đón xu hướng giãn dân và phát triển công nghiệp Tây Bắc TP.HCM',
      'Hệ thống công viên hồ cảnh quan và trường học đồng bộ',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'eco-retreat-long-an',
    slug: 'eco-retreat-long-an',
    name: 'Eco Retreat Long An',
    region: 'Miền Nam',
    province: 'Long An',
    location: 'Bến Lức, tỉnh Long An',
    type: 'Đa loại hình',
    status: 'Đang mở bán',
    developer: 'Nhà sáng lập Ecopark',
    developerGroup: 'Khác',
    scale: '220 ha · Đô thị sinh thái nghỉ dưỡng',
    summary:
      'Khu đô thị sinh thái phía Tây TP.HCM phát triển theo triết lý rừng trị liệu, mặt nước và chăm sóc sức khỏe toàn diện.',
    highlights: [
      'Cách trung tâm TP.HCM khoảng 30 phút theo cao tốc TP.HCM – Trung Lương',
      'Tỷ lệ lớn diện tích dành cho công viên rừng và mặt nước',
      'Đa dạng biệt thự đảo, nhà phố thương mại và căn hộ sinh thái',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'aqua-city',
    slug: 'aqua-city',
    name: 'Aqua City',
    region: 'Miền Nam',
    province: 'Đồng Nai',
    location: 'TP. Biên Hòa, tỉnh Đồng Nai',
    type: 'Thấp tầng',
    status: 'Đang triển khai',
    developer: 'Novaland',
    developerGroup: 'Khác',
    scale: '~1.000 ha · Đô thị sinh thái ven sông',
    summary:
      'Khu đô thị sinh thái quy mô lớn bao quanh bởi hệ thống sông Đồng Nai, tập trung dòng sản phẩm nhà phố, biệt thự và bến du thuyền.',
    highlights: [
      'Địa thế ven sông dài hàng chục km phía Đông TP.HCM',
      'Kết nối Hương Lộ 2, cầu Vàm Cái Sứt và sân bay quốc tế Long Thành',
      'Nhiều phân khu thấp tầng đã xây dựng và bàn giao một phần',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
  {
    id: 'grand-world-phu-quoc',
    slug: 'grand-world-phu-quoc',
    name: 'Vinhomes Grand World Phú Quốc',
    region: 'Miền Nam',
    province: 'Kiên Giang',
    location: 'Bãi Dài, TP. Phú Quốc, tỉnh Kiên Giang',
    type: 'Nghỉ dưỡng',
    status: 'Đã bàn giao',
    developer: 'Vinhomes',
    developerGroup: 'Vinhomes',
    scale: '85 ha · Quần thể Phú Quốc United Center',
    summary:
      'Tổ hợp du lịch – thương mại – giải trí không ngủ tại Bắc đảo Phú Quốc với hệ thống shop thương mại, condotel và kênh đào Venice.',
    highlights: [
      'Thuộc siêu quần thể Phú Quốc United Center đã vận hành sôi động',
      'Liền kề VinWonders, Vinpearl Safari và sân golf 18 hố',
      'Khai thác lưu trú, F&B và du lịch quanh năm',
    ],
    hasInventory: false,
    hasMasterplan: false,
    sourceUrl: 'https://ssmneo.vn',
    sourceDate: '13/12/2026',
  },
];

/**
 * Strips Vietnamese diacritics and normalizes to lowercase for accentless search
 * (e.g. "my lam" matches "Vinhomes Mỹ Lâm", "da nang" matches "Đà Nẵng").
 */
export function stripVietnameseAccents(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .trim();
}

export function getSortedPartnerProjects(projects: CatalogProject[] = PARTNER_PROJECTS): CatalogProject[] {
  return [...projects].sort((a, b) => {
    if (a.hasInventory !== b.hasInventory) return a.hasInventory ? -1 : 1;
    return 0;
  });
}

export function getDistinctProvinces(projects: CatalogProject[] = PARTNER_PROJECTS): string[] {
  return Array.from(new Set(projects.map((p) => p.province))).sort((a, b) =>
    a.localeCompare(b, 'vi'),
  );
}

export function filterCatalogProjects(
  projects: CatalogProject[],
  criteria: ProjectFilterCriteria,
): CatalogProject[] {
  const normalizedQuery = stripVietnameseAccents(criteria.query ?? '');
  return projects.filter((project) => {
    if (criteria.region && criteria.region !== 'Tất cả' && project.region !== criteria.region) {
      return false;
    }
    if (
      criteria.province &&
      criteria.province !== 'Tất cả' &&
      project.province !== criteria.province
    ) {
      return false;
    }
    if (criteria.type && criteria.type !== 'Tất cả' && project.type !== criteria.type) {
      return false;
    }
    if (criteria.status && criteria.status !== 'Tất cả' && project.status !== criteria.status) {
      return false;
    }
    if (
      criteria.developerGroup &&
      criteria.developerGroup !== 'Tất cả' &&
      project.developerGroup !== criteria.developerGroup
    ) {
      return false;
    }
    if (normalizedQuery.length > 0) {
      const haystack = stripVietnameseAccents(
        `${project.name} ${project.province} ${project.location} ${project.developer} ${project.type} ${project.summary}`,
      );
      if (!haystack.includes(normalizedQuery)) {
        return false;
      }
    }
    return true;
  });
}

/**
 * Returns inventory units belonging to a selected project.
 * Today units without an explicit `projectId` belong to `'vinhomes-my-lam'`.
 * When additional projects open live inventory, set `unit.projectId` on each unit
 * and both Partner Projects and Partner Inventory automatically filter by project.
 */
export function getUnitsForProject(units: Unit[], projectId: string): Unit[] {
  return units.filter((unit) => (unit.projectId ?? 'vinhomes-my-lam') === projectId);
}

export function getProjectLocationHighlights(project: CatalogProject): string[] {
  if (Array.isArray(project.locationHighlights) && project.locationHighlights.length > 0) {
    return project.locationHighlights;
  }
  return [
    `Tọa lạc tại ${project.location}, thuộc khu vực ${project.region}`,
    `Kết nối hạ tầng giao thông trọng điểm của ${project.province} và các trục vùng lân cận`,
    project.highlights[2] ?? project.highlights[0] ?? 'Hưởng trọn hạ tầng tiện ích khu vực',
  ];
}

export function getProjectProgressMilestones(project: CatalogProject): string[] {
  if (Array.isArray(project.progressMilestones) && project.progressMilestones.length > 0) {
    return project.progressMilestones;
  }
  if (project.status === 'Đã bàn giao') {
    return [
      'Tháng 08/2026: Dự án đã bàn giao và đón cộng đồng cư dân về sinh sống ổn định',
      'Tháng 12/2026: Bộ ảnh thực tế vận hành tiện ích & cảnh quan (xem trên ssmneo.vn)',
    ];
  }
  if (project.status === 'Sắp mở bán') {
    return [
      'Tháng 10/2026: Hoàn thiện công tác chuẩn bị mặt bằng và hạ tầng kết nối ban đầu',
      'Tháng 12/2026: Cập nhật ảnh thực tế hiện trường và thông tin ra mắt (trên ssmneo.vn)',
    ];
  }
  return [
    'Tháng 10/2026: Thi công đồng bộ hạ tầng kỹ thuật và kết cấu chính tại công trường',
    'Tháng 12/2026: Cập nhật ảnh tiến độ xây dựng mới nhất tháng 12 (xem trên ssmneo.vn)',
  ];
}

