import type { SubdivisionId } from '../types/realEstate.ts';

export const MY_LAM_HOME_TITLE = 'Vinhomes Mỹ Lâm | Đô thị nghỉ dưỡng khoáng nóng 540,25 ha tại Tuyên Quang';

export interface MyLamHeadlineStat {
  value: string;
  label: string;
  note: string;
}

export interface MyLamSubdivisionArea {
  id: SubdivisionId;
  name: string;
  areaLabel: string;
  pinAreaLabel: string;
  positionLabel: string;
  highlight: string;
  description: string;
}

export type AmenityStatus = 'Đã hoạt động' | 'Chờ xác nhận' | 'Sắp mở' | 'Đang xây' | 'Theo quy hoạch';

export interface MyLamAmenity {
  id: string;
  name: string;
  shortName: string;
  status: AmenityStatus;
  summary: string;
  sourceNote: string;
}

export interface MyLamLegalMilestone {
  id: string;
  date: string;
  title: string;
  detail: string;
  status: 'Đã thực hiện' | 'Sắp diễn ra' | 'Chưa công bố' | 'Kế hoạch';
}

export interface MyLamFaqItem {
  id: string;
  question: string;
  answer: string;
}

export const MY_LAM_SOURCE_SUMMARY =
  'Tổng hợp từ báo chí và văn bản công khai của cơ quan nhà nước (cập nhật 23/12/2026).';

export const MY_LAM_HEADLINE_STATS: MyLamHeadlineStat[] = [
  {
    value: '540,25 ha',
    label: 'Quy mô dự án',
    note: 'Khu đô thị nghỉ dưỡng Mỹ Lâm – Tuyên Quang',
  },
  {
    value: '~109 ha',
    label: 'Sân golf 18 hố',
    note: 'Hạng mục thể thao nghỉ dưỡng trọng điểm',
  },
  {
    value: '~20.000',
    label: 'Cư dân quy hoạch',
    note: 'Quy mô dân số theo hồ sơ quy hoạch',
  },
  {
    value: '2030',
    label: 'Dự kiến vận hành',
    note: 'Lộ trình hoàn thiện hạ tầng & đô thị',
  },
];

export const MY_LAM_INVESTMENT_FACTS = {
  developer: 'Công ty CP Đầu tư Xây dựng Thái Sơn (công ty con của Vinhomes)',
  totalCapitalWithCompensation:
    'Khoảng 18.345 tỷ đồng gồm bồi thường, hỗ trợ tái định cư (theo thông tin nhà thầu HVC)',
  totalCapitalExcludingCompensation:
    'Một số nguồn báo chí ghi nhận hơn 17.100 tỷ đồng chưa bao gồm khoảng 1.230 tỷ đồng chi phí bồi thường',
  hotSpringTemp: '63–65°C',
  hotSpringDepth: 'Mạch khoáng ngầm sâu hơn 150 m',
  hotSpringHistory: 'Được phát hiện từ năm 1923 tại vùng suối khoáng Mỹ Lâm',
} as const;

export const MY_LAM_DISTANCES = [
  {
    value: '~13 km',
    label: 'Trung tâm TP Tuyên Quang cũ',
    note: 'Di chuyển theo trục Quốc lộ 37 hiện hữu',
  },
  {
    value: '~110 km',
    label: 'Sân bay quốc tế Nội Bài',
    note: 'Kết nối qua trục cao tốc và Quốc lộ hướng Phú Thọ – Tuyên Quang',
  },
  {
    value: '130–150 km',
    label: 'Trung tâm Hà Nội',
    note: 'Tùy tuyến đường lựa chọn (không ước lượng thời gian di chuyển do phụ thuộc lưu lượng)',
  },
] as const;

export const MY_LAM_ROUTE_DETAILS = [
  {
    title: 'Hướng di chuyển chính từ Hà Nội',
    detail:
      'Đi theo cao tốc Nội Bài – Lào Cai hướng Phú Thọ, nhập cao tốc Tuyên Quang – Phú Thọ rồi rẽ theo Quốc lộ 37 tới phường Mỹ Lâm.',
  },
  {
    title: 'Tuyến đường nối khu du lịch Mỹ Lâm (8,9 km)',
    detail:
      'Tuyến đường nối vào Khu du lịch suối khoáng Mỹ Lâm dài gần 8,9 km, tổng vốn đầu tư 487 tỷ đồng, khánh thành sáng 27/8/2026, nối Quốc lộ 37 với Quốc lộ 2D.',
  },
  {
    title: 'Tuyến đường thay thế qua Quốc lộ 2 & Quốc lộ 37',
    detail:
      'Ngoài trục cao tốc, khách có thể đi theo Quốc lộ 2 qua Đoan Hùng – TP Tuyên Quang cũ, sau đó rẽ vào Quốc lộ 37 hướng Mỹ Lâm.',
  },
  {
    title: 'Tình trạng cao tốc Tuyên Quang – Hà Giang',
    detail:
      'Năm 2025 thông xe kỹ thuật đoạn qua Hà Giang (giai đoạn 1); giai đoạn 2 đang triển khai tới cửa khẩu Thanh Thủy.',
  },
] as const;

export const MY_LAM_SUBDIVISIONS: MyLamSubdivisionArea[] = [
  {
    id: 'A',
    name: 'Phân khu A · Ven hồ',
    areaLabel: 'Trên 140 ha',
    pinAreaLabel: '>140 ha',
    positionLabel: 'Phía Tây Bắc · Ven hồ cảnh quan',
    highlight: 'Không gian mặt nước phía Tây Bắc',
    description:
      'Bố trí phía Tây Bắc dự án, bám theo hệ thống hồ và cảnh quan mặt nước. Số lượng căn chi tiết chưa có nguồn chính thức công bố.',
  },
  {
    id: 'B',
    name: 'Phân khu B · Núi rừng',
    areaLabel: 'Trên 140 ha',
    pinAreaLabel: '>140 ha',
    positionLabel: 'Phía Nam · Địa hình núi rừng',
    highlight: 'Không gian cây xanh & địa hình tự nhiên phía Nam',
    description:
      'Nằm ở phía Nam khu đô thị, tiếp giáp địa hình đồi núi và mảng xanh lớn, gần khu vực vùng suối khoáng nóng Mỹ Lâm. Cơ cấu căn cụ thể chờ công bố mở bán.',
  },
  {
    id: 'C',
    name: 'Phân khu C · Trung tâm, đồi & golf',
    areaLabel: 'Trên 200 ha',
    pinAreaLabel: '>200 ha',
    positionLabel: 'Khu trung tâm · Địa thế đồi & sân golf 18 hố',
    highlight: 'Quy mô diện tích lớn nhất, gắn sân golf ~109 ha',
    description:
      'Trải rộng khu vực trung tâm với địa thế đồi cao ôm quanh sân golf 18 hố (~109 ha). Chủ đầu tư chưa công bố bảng hàng chính thức của phân khu này.',
  },
  {
    id: 'D',
    name: 'Phân khu D · Cửa ngõ QL37',
    areaLabel: 'Khoảng 52 ha',
    pinAreaLabel: '~52 ha',
    positionLabel: 'Phía Bắc · Tiếp giáp Quốc lộ 37',
    highlight: 'Cửa ngõ giao thương tiếp giáp Quốc lộ 37',
    description:
      'Tọa lạc phía Bắc tiếp giáp Quốc lộ 37, thuận lợi đón lưu lượng giao thông vào khu du lịch suối khoáng và kết nối các tuyến thương mại.',
  },
];

export const MY_LAM_AMENITIES: MyLamAmenity[] = [
  {
    id: 'am-1',
    shortName: 'Vinpearl Resort',
    name: 'Vinpearl Resort Tuyên Quang (235 phòng)',
    status: 'Đã hoạt động',
    summary:
      'Khách sạn 5 sao 235 phòng theo phong cách Nhật Bản, có khu hội nghị và sự kiện. Khai trương ngày 19/12/2026.',
    sourceNote: 'Báo VnExpress, Dân trí, Thanh Niên ngày 19/12/2026',
  },
  {
    id: 'am-4',
    shortName: 'Seiko Onsen',
    name: 'Khu tắm khoáng Vinpearl Seiko Onsen',
    status: 'Đã hoạt động',
    summary:
      'Khu tắm khoáng nóng kiểu Nhật rộng 3,9 ha với 56 bể tắm và 21 biệt thự có khoáng dẫn tới từng căn. Khai trương ngày 19/12/2026.',
    sourceNote: 'Báo VnExpress, Dân trí, Thanh Niên ngày 19/12/2026',
  },
  {
    id: 'am-2',
    shortName: 'VinWonders',
    name: 'Công viên giải trí VinWonders Tuyên Quang',
    status: 'Đã hoạt động',
    summary:
      'Công viên chủ đề Nhật Bản với 23 trò chơi và trải nghiệm, có đường trượt zipline dài 200 m. Khai trương ngày 19/12/2026.',
    sourceNote: 'Báo VnExpress, Dân trí, Thanh Niên ngày 19/12/2026',
  },
  {
    id: 'am-3',
    shortName: 'Phố J-Town',
    name: 'Phố thương mại J-Town',
    status: 'Đã hoạt động',
    summary:
      'Ba tuyến phố Hoa Anh Đào, Lá Phong Đỏ và Hoa Mơ phục vụ ăn uống, mua sắm, do Vincom Retail vận hành. Khai trương ngày 19/12/2026.',
    sourceNote: 'Báo VnExpress, Dân trí, Thanh Niên ngày 19/12/2026',
  },
  {
    id: 'am-6',
    shortName: 'Vinpearl Golf',
    name: 'Sân golf 18 hố Vinpearl Golf (~109 ha)',
    status: 'Đã hoạt động',
    summary:
      'Sân golf 18 hố trên địa hình đồi chè, thung lũng và mặt nước, có nhà câu lạc bộ phong cách Nhật Bản. Khai trương ngày 19/12/2026.',
    sourceNote: 'Báo VnExpress, Dân trí, Thanh Niên ngày 19/12/2026',
  },
  {
    id: 'am-8',
    shortName: 'Vin New Horizon',
    name: 'Khu dưỡng lão Vin New Horizon',
    status: 'Đã hoạt động',
    summary:
      'Nơi an dưỡng cho người cao tuổi, gồm khách sạn an dưỡng, khu điều dưỡng và chăm sóc trí nhớ, tổng khoảng 240 phòng. Khai trương ngày 19/12/2026.',
    sourceNote: 'Báo VnExpress ngày 19/12/2026',
  },
  {
    id: 'am-5',
    shortName: 'Vinmec',
    name: 'Cơ sở y tế Vinmec Tuyên Quang',
    status: 'Đã hoạt động',
    summary:
      'Bệnh viện đa khoa quốc tế, phục vụ chăm sóc sức khỏe cho khu nghỉ dưỡng và cư dân. Khai trương ngày 07/11/2026.',
    sourceNote: 'Khai trương Vinmec Tuyên Quang (07/11/2026)',
  },
  {
    id: 'am-7',
    shortName: 'Công viên & trường học',
    name: 'Hệ thống công viên, trường học & hạ tầng đô thị',
    status: 'Theo quy hoạch',
    summary:
      'Các công viên chủ đề, mặt nước cảnh quan, trục giao thông nội khu và tiện ích dân sinh cho quy mô khoảng 20.000 cư dân.',
    sourceNote: 'Triển khai theo lộ trình dự án tới giai đoạn 2029–2030',
  },
];

export const MY_LAM_LEGAL_MILESTONES: MyLamLegalMilestone[] = [
  {
    id: 'ms-1',
    date: '10/07/2023',
    title: 'Chấp thuận chủ trương đầu tư (820/QĐ-TTg)',
    detail:
      'Thủ tướng Chính phủ ban hành Quyết định số 820/QĐ-TTg chấp thuận chủ trương đầu tư dự án Khu đô thị nghỉ dưỡng Mỹ Lâm – Tuyên Quang.',
    status: 'Đã thực hiện',
  },
  {
    id: 'ms-2',
    date: '24/07/2024',
    title: 'Chấp thuận nhà đầu tư (268/QĐ-UBND)',
    detail:
      'UBND tỉnh Tuyên Quang ban hành Quyết định số 268/QĐ-UBND chấp thuận nhà đầu tư thực hiện dự án (Công ty CP Đầu tư Xây dựng Thái Sơn).',
    status: 'Đã thực hiện',
  },
  {
    id: 'ms-3',
    date: '17/12/2025',
    title: 'Khởi công xây dựng khu đô thị nghỉ dưỡng',
    detail:
      'Tổ chức lễ khởi công dự án Khu đô thị nghỉ dưỡng Mỹ Lâm – Tuyên Quang quy mô 540,25 ha.',
    status: 'Đã thực hiện',
  },
  {
    id: 'ms-4',
    date: '05/2026',
    title: 'Điều chỉnh cục bộ quy hoạch & triển khai hạ tầng',
    detail:
      'Cập nhật điều chỉnh quy hoạch chi tiết phục vụ phân kỳ đầu tư và khớp nối hạ tầng kỹ thuật khu vực suối khoáng.',
    status: 'Đã thực hiện',
  },
  {
    id: 'ms-5',
    date: '27/08/2026',
    title: 'Khánh thành tuyến đường nối Mỹ Lâm dài 8,9 km (487 tỷ)',
    detail:
      'Tỉnh Tuyên Quang khánh thành tuyến đường kết nối vào Khu du lịch suối khoáng Mỹ Lâm, dài gần 8,9 km, tổng vốn 487 tỷ đồng.',
    status: 'Đã thực hiện',
  },
  {
    id: 'ms-6',
    date: '07/11/2026',
    title: 'Khai trương Vinmec Tuyên Quang',
    detail:
      'Vinmec Tuyên Quang khai trương, phục vụ chăm sóc sức khỏe trong tổ hợp nghỉ dưỡng khoáng nóng.',
    status: 'Đã thực hiện',
  },
  {
    id: 'ms-7',
    date: '11/2026',
    title: 'Vinpearl, VinWonders và J-Town đón những khách đầu tiên',
    detail:
      'Khách sạn nghỉ dưỡng 235 phòng, khu vui chơi VinWonders và phố thương mại J-Town bắt đầu đón khách tham quan, lưu trú.',
    status: 'Đã thực hiện',
  },
  {
    id: 'ms-8',
    date: '19/12/2026',
    title: 'Khai trương quần thể Vinpearl Tuyên Quang và phố J-Town',
    detail:
      'Sáu công trình khai trương cùng ngày: Vinpearl Seiko Onsen, Vinpearl Resort, Vin New Horizon, VinWonders, Vinpearl Golf và phố thương mại J-Town.',
    status: 'Đã thực hiện',
  },
  {
    id: 'ms-9',
    date: 'Chưa công bố',
    title: 'Mở bán chính thức khu thấp tầng & bảng giá',
    detail:
      'Chủ đầu tư chưa công bố thời điểm mở bán, số lượng căn chính thức, bảng giá trần và chính sách bán hàng.',
    status: 'Chưa công bố',
  },
  {
    id: 'ms-10',
    date: '06/2029 – 2030',
    title: 'Mục tiêu hoàn thành xây dựng và đưa vào vận hành đồng bộ',
    detail:
      'Theo tiến độ dự kiến, các hạng mục xây dựng hoàn tất khoảng tháng 6/2029 và hướng tới vận hành toàn khu đô thị vào năm 2030.',
    status: 'Kế hoạch',
  },
];

export const MY_LAM_UNANNOUNCED_ITEMS: string[] = [
  'Số lượng căn chính thức của từng phân khu A, B, C, D và tổng cơ cấu từng dòng sản phẩm.',
  'Bảng giá bán chính thức, đơn giá theo m² và lịch thanh toán từng đợt của chủ đầu tư.',
  'Chính sách chiết khấu, gói hỗ trợ lãi suất ngân hàng và phí quản lý vận hành.',
  'Thời điểm mở bán chính thức, tiêu chuẩn bàn giao chi tiết và hợp đồng mẫu từng phân khu.',
  'Hình thức sở hữu cụ thể cho từng lô đất (ở lâu dài hay thương mại dịch vụ có thời hạn) theo bản đồ quy hoạch duyệt cuối cùng.',
];

export const MY_LAM_BUYER_CHECKLIST: string[] = [
  'Kiểm tra thông báo đủ điều kiện bán nhà ở hình thành trong tương lai của Sở Xây dựng tỉnh Tuyên Quang trước khi ký hợp đồng mua bán.',
  'Xác nhận trực tiếp số tài khoản nhận tiền đứng tên chủ đầu tư (Công ty CP Đầu tư Xây dựng Thái Sơn) hoặc đại lý phân phối có ủy quyền hợp lệ.',
  'Đọc kỹ điều khoản hoàn trả tiền đặt chỗ thiện chí (nếu có), thời hạn hoàn tiền và trách nhiệm các bên trước khi chuyển khoản.',
  'Đối chiếu loại đất, mục đích sử dụng đất và thời hạn sở hữu ghi trên giấy tờ pháp lý của đúng mã căn dự kiến giao dịch.',
  'Không dựa vào bảng giá tin đồn, số liệu infographic chưa được xác nhận hoặc cam kết lợi nhuận miệng ngoài văn bản chính thức.',
];

export const MY_LAM_FAQS: MyLamFaqItem[] = [
  {
    id: 'faq-1',
    question: 'Vinhomes Mỹ Lâm nằm ở đâu và có quy mô bao nhiêu?',
    answer:
      'Dự án tọa lạc tại khu vực phường Mỹ Lâm và xã Nhữ Khê, tỉnh Tuyên Quang (giáp Quốc lộ 37), với tổng quy mô quy hoạch 540,25 ha và dân số dự kiến khoảng 20.000 người. Báo chí nêu cả quần thể rộng gần 650 ha, gồm khu đô thị 540 ha và tổ hợp thể dục thể thao – sân golf khoảng 109 ha.',
  },
  {
    id: 'faq-2',
    question: 'Chủ đầu tư trực tiếp của dự án là đơn vị nào?',
    answer:
      'Nhà đầu tư được UBND tỉnh Tuyên Quang chấp thuận theo Quyết định 268/QĐ-UBND ngày 24/7/2024 là Công ty CP Đầu tư Xây dựng Thái Sơn (công ty con của Vinhomes).',
  },
  {
    id: 'faq-3',
    question: 'Tổng mức đầu tư của dự án là bao nhiêu?',
    answer:
      'Theo thông tin từ nhà thầu HVC, tổng mức đầu tư khoảng 18.345 tỷ đồng đã gồm chi phí bồi thường. Một số bài báo khác ghi nhận hơn 17.100 tỷ đồng chưa bao gồm khoảng 1.230 tỷ đồng chi phí bồi thường, hỗ trợ tái định cư.',
  },
  {
    id: 'faq-4',
    question: 'Nguồn nước khoáng nóng Mỹ Lâm có đặc điểm gì?',
    answer:
      'Mạch khoáng nóng Mỹ Lâm được phát hiện từ năm 1923, khai thác từ mạch ngầm sâu hơn 150 m. Theo thông tin khai trương ngày 19/12/2026, nước có nhiệt độ tự nhiên 63–65°C; trang VinWonders ghi khoảng 67–69°C tại mạch.',
  },
  {
    id: 'faq-5',
    question: 'Dự án có bao nhiêu phân khu và diện tích từng khu ra sao?',
    answer:
      'Theo thông tin quy hoạch tổng hợp, dự án chia thành 4 phân khu chính: Phân khu A trên 140 ha (Tây Bắc, ven hồ), Phân khu B trên 140 ha (Nam, núi rừng), Phân khu C trên 200 ha (trung tâm, đồi & sân golf) và Phân khu D khoảng 52 ha (Bắc, giáp QL37).',
  },
  {
    id: 'faq-6',
    question: 'Vì sao trang chưa ghi tổng số căn của từng phân khu?',
    answer:
      'Báo chí ngày 19/12/2026 nêu toàn dự án có hơn 2.000 biệt thự và hơn 70 công viên, nhưng chưa có công bố chính thức về cơ cấu từng phân khu. Các con số lưu hành trên mạng có sự sai lệch giữa các bản phương án nên trang chỉ nêu diện tích đã có nguồn đối chiếu.',
  },
  {
    id: 'faq-7',
    question: 'Vinhomes Mỹ Lâm đã mở bán và có bảng giá chính thức chưa?',
    answer:
      'Chưa. Tính đến tháng 12/2026, chủ đầu tư chưa công bố ngày mở bán, bảng giá hay chính sách bán hàng chính thức. Trang sẽ cập nhật bảng hàng khi có công bố chính thức.',
  },
  {
    id: 'faq-8',
    question: 'Những tiện ích nào tại Mỹ Lâm đã khai trương?',
    answer:
      'Ngày 19/12/2026, sáu công trình đã khai trương: Vinpearl Seiko Onsen, Vinpearl Resort (235 phòng), Vin New Horizon, VinWonders, Vinpearl Golf và phố thương mại J-Town. Vinmec Tuyên Quang khai trương trước đó, ngày 07/11/2026.',
  },
  {
    id: 'faq-9',
    question: 'Sân golf 18 hố và các hạng mục y tế đang ở giai đoạn nào?',
    answer:
      'Sân golf 18 hố Vinpearl Golf Tuyên Quang nằm trong sáu công trình khai trương ngày 19/12/2026; nên hỏi trước lịch đón khách khi muốn đặt sân. Vinmec Tuyên Quang đã khai trương ngày 07/11/2026.',
  },
  {
    id: 'faq-10',
    question: 'Khoảng cách từ Vinhomes Mỹ Lâm tới TP Tuyên Quang, Nội Bài và Hà Nội là bao xa?',
    answer:
      'Dự án cách trung tâm TP Tuyên Quang cũ khoảng 13 km theo QL37, cách sân bay Nội Bài khoảng 110 km và cách trung tâm Hà Nội khoảng 130–150 km tùy tuyến di chuyển.',
  },
  {
    id: 'faq-11',
    question: 'Hạ tầng giao thông nào đang hỗ trợ kết nối khu vực Mỹ Lâm?',
    answer:
      'Bên cạnh cao tốc Tuyên Quang – Phú Thọ đã thông xe, tuyến đường nối Mỹ Lâm dài gần 8,9 km (vốn 487 tỷ đồng) đã khánh thành sáng 27/8/2026; cao tốc Tuyên Quang – Hà Giang thông xe kỹ thuật đoạn qua Hà Giang năm 2025 và đang triển khai giai đoạn 2.',
  },
  {
    id: 'faq-12',
    question: 'Khi nào dự kiến hoàn thành và vận hành toàn bộ khu đô thị?',
    answer:
      'Theo lộ trình quy hoạch công bố, các hạng mục xây dựng hướng tới hoàn thành khoảng tháng 6/2029 và vận hành đồng bộ toàn khu đô thị vào năm 2030.',
  },
  {
    id: 'faq-13',
    question: 'Người quan tâm nên chuẩn bị và kiểm tra gì trước khi giao dịch?',
    answer:
      'Khách hàng nên đăng ký nhận thông báo mở bán chính thức, đồng thời kiểm tra văn bản đủ điều kiện mở bán của Sở Xây dựng, hợp đồng mẫu, thời hạn sở hữu từng phân khu và chỉ chuyển tiền đúng tài khoản hợp pháp khi có công bố chính thức.',
  },
];
