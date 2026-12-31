/**
 * Ảnh Mỹ Lâm do SSM Group cung cấp (giữ nguyên logo trên ảnh).
 * - 'anh-chup': ảnh chụp công trình, đã chỉnh màu/bầu trời.
 * - 'phoi-canh': hình dựng bằng máy tính, chưa phải ảnh chụp.
 * Tên tệp: /src/assets/images/my-lam/<ten>-<chiều rộng>.webp
 */
export type PhotoKind = 'anh-chup' | 'phoi-canh';

export interface MyLamPhoto {
  /** Bản lớn nhất, dùng khi trình duyệt không đọc được srcSet. */
  src: string;
  srcSet: string;
  width: number;
  height: number;
  kind: PhotoKind;
}

const TOUR_WIDTHS = [800, 1200, 1600, 2000];
const GALLERY_WIDTHS = [800, 1600];

function photo(name: string, widths: number[], height: number, kind: PhotoKind = 'anh-chup'): MyLamPhoto {
  const url = (width: number) => `/src/assets/images/my-lam/${name}-${width}.webp`;
  const largest = widths[widths.length - 1];
  return {
    src: url(largest),
    srcSet: widths.map((width) => `${url(width)} ${width}w`).join(', '),
    width: largest,
    height,
    kind,
  };
}

export const MY_LAM_PHOTOS = {
  overview: photo('toan-canh-phoi-canh', TOUR_WIDTHS, 1333, 'phoi-canh'),
  vinmec: photo('vinmec-phoi-canh', TOUR_WIDTHS, 1124, 'phoi-canh'),
  // Hai hình dưới cắt từ phối cảnh toàn khu.
  golf: photo('san-golf-phoi-canh', TOUR_WIDTHS, 1250, 'phoi-canh'),
  park: photo('cong-vien-phoi-canh', TOUR_WIDTHS, 1250, 'phoi-canh'),
  approachRoad: photo('duong-vao-vinpearl', TOUR_WIDTHS, 1126),
  vinpearl: photo('vinpearl-resort', TOUR_WIDTHS, 1126),
  seikoOnsen: photo('seiko-onsen', TOUR_WIDTHS, 1126),
  vinwonders: photo('vinwonders', TOUR_WIDTHS, 1126),
  jTown: photo('pho-j-town', TOUR_WIDTHS, 1126),
  newHorizon: photo('vin-new-horizon', TOUR_WIDTHS, 1500),
  vinpearlStone: photo('bia-da-vinpearl', GALLERY_WIDTHS, 901),
  wavePool: photo('ho-mai-go-hinh-song', GALLERY_WIDTHS, 901),
  stonePool: photo('be-da-ngoai-troi', GALLERY_WIDTHS, 901),
  bambooPool: photo('be-xoi-ong-tre', GALLERY_WIDTHS, 901),
  sauna: photo('phong-xong-hoi', GALLERY_WIDTHS, 1067),
  tatami: photo('phong-chieu-tatami', GALLERY_WIDTHS, 901),
  redBridge: photo('cau-do-vinwonders', GALLERY_WIDTHS, 900),
  carousel: photo('vong-quay-ngua-go', GALLERY_WIDTHS, 901),
  kingRoom: photo('phong-giuong-lon', GALLERY_WIDTHS, 901),
  twinRoom: photo('phong-hai-giuong', GALLERY_WIDTHS, 1200),
  livingRoom: photo('phong-khach', GALLERY_WIDTHS, 901),
} as const satisfies Record<string, MyLamPhoto>;

const SETS = new Map<string, MyLamPhoto>(Object.values(MY_LAM_PHOTOS).map((item) => [item.src, item]));

/** Các cỡ ảnh của một đường dẫn; ảnh minh họa cũ chỉ có một cỡ nên trả về undefined. */
export const photoSrcSet = (src: string) => SETS.get(src)?.srcSet;

export interface CuratedMediaItem {
  src: string;
  width: number;
  height: number;
  kind: PhotoKind;
  fit?: 'cover' | 'contain';
}

/**
 * Bộ ảnh thực tế & tài liệu chọn lọc bổ sung (tháng 12/2026) lưu tại /public/assets/curated/.
 * Đã loại bỏ ảnh trùng lặp, góc chụp thừa và bảng giá có số điện thoại khác.
 */
export const CURATED_PROJECT_MEDIA = {
  masterplanAnnotated: {
    src: '/assets/curated/T_ng_m_t_b_ng_ph_i_c_nh_Vinhomes_M__L_m_e2458bdd.webp',
    width: 2048,
    height: 1365,
    kind: 'phoi-canh',
    fit: 'contain',
  },
  overviewInfographic: {
    src: '/assets/curated/T_ng_quan_d___n_Vinhomes_M__L_m_c74e9c36.webp',
    width: 1360,
    height: 2137,
    kind: 'phoi-canh',
    fit: 'contain',
  },
  onsenCertificate: {
    src: '/assets/curated/Ch_ng_nh_n_Hi_p_h_i_Onsen_Nh_t_B_n_-_Vinpearl_Seiko_Onsen_90cb80e6.webp',
    width: 1600,
    height: 800,
    kind: 'anh-chup',
    fit: 'contain',
  },
  mineralTemp63: {
    src: '/assets/curated/2aOboRLW994ouwCALKYJR7NzSEpEeKp0aMzajTii_b14c76af.webp',
    width: 1080,
    height: 1080,
    kind: 'phoi-canh',
    fit: 'contain',
  },
  mineralMetasilicic: {
    src: '/assets/curated/2aOboRLW995irpqsv6ehqrp0GcTIo9lQifOME5a4_6214a21d.webp',
    width: 1080,
    height: 1080,
    kind: 'phoi-canh',
    fit: 'contain',
  },
  mineralH2S: {
    src: '/assets/curated/2aOboRLW994fBeQeKV3Y3lrfmiJQ6Zur3TXuI7UG_bc4ff9d6.webp',
    width: 1080,
    height: 1080,
    kind: 'phoi-canh',
    fit: 'contain',
  },
  realOverviewDrone: {
    src: '/assets/curated/H_nh__nh_th_c_t__Vinhomes_M__L_m_51963c71.webp',
    width: 1600,
    height: 900,
    kind: 'anh-chup',
  },
  realSeikoOnsenDrone: {
    src: '/assets/curated/Vinpearl_Seiko_Onsen_-_Vinhomes_M__L_m_231d31a9.webp',
    width: 1600,
    height: 900,
    kind: 'anh-chup',
  },
  realVinpearlResortDrone: {
    src: '/assets/curated/Vinpearl_Resort_Tuy_n_Quang_-_Vinhomes_M__L_m_9ef26b19.webp',
    width: 1600,
    height: 900,
    kind: 'anh-chup',
  },
  realJTownDrone: {
    src: '/assets/curated/Ph__Nh_t_J-Town_-_Vinhomes_M__L_m_71e2a5ed.webp',
    width: 1600,
    height: 900,
    kind: 'anh-chup',
  },
  realNewHorizonDrone: {
    src: '/assets/curated/Vin_New_Horizon_-_Vinhomes_M__L_m_76987ae6.webp',
    width: 1600,
    height: 900,
    kind: 'anh-chup',
  },
  realNewHorizonFacade: {
    src: '/assets/curated/2aOboRM9EnjXojiMdfYgIgc75TMwsymDCZPNvTcG_745512e7.webp',
    width: 1280,
    height: 960,
    kind: 'anh-chup',
  },
  realNewHorizonPanorama: {
    src: '/assets/curated/2aOboRM86LetDqfzPJGbrNtRGMiZHuIhDVBjr6Bs_c193c5b3.webp',
    width: 1600,
    height: 1600,
    kind: 'phoi-canh',
  },
  newHorizonZenGarden: {
    src: '/src/assets/images/vin_new_horizon_zen_garden_1798525458667.webp',
    width: 1376,
    height: 768,
    kind: 'phoi-canh',
  },
  newHorizonWalkway: {
    src: '/src/assets/images/vin_new_horizon_walkway_1798525467740.webp',
    width: 1376,
    height: 768,
    kind: 'phoi-canh',
  },
  newHorizonCourtyardDusk: {
    src: '/src/assets/images/vin_new_horizon_courtyard_dusk_1798525468134.webp',
    width: 1376,
    height: 768,
    kind: 'phoi-canh',
  },
  realGolfDrone: {
    src: '/assets/curated/Vinpearl_Golf_M__L_m_d1b4b78d.webp',
    width: 1600,
    height: 900,
    kind: 'anh-chup',
  },
  realZoneADrone: {
    src: '/assets/curated/Khu_A_Ti_n_C_nh_-_Vinhomes_M__L_m_95b98dee.webp',
    width: 1600,
    height: 900,
    kind: 'anh-chup',
  },
  realZoneBDrone: {
    src: '/assets/curated/Khu_B_R_ng_Ng_c_-_Vinhomes_M__L_m_ee8f217f.webp',
    width: 1600,
    height: 900,
    kind: 'anh-chup',
  },
  realZoneCDrone: {
    src: '/assets/curated/Khu_C___i_Qu__T_c_-_Vinhomes_M__L_m_6bdb1eb5.webp',
    width: 1600,
    height: 900,
    kind: 'anh-chup',
  },
  realZoneDDrone: {
    src: '/assets/curated/Khu_D_H__Su_i_M__-_Vinhomes_M__L_m_bd219809.webp',
    width: 1600,
    height: 1206,
    kind: 'anh-chup',
  },
  realQl37Drone: {
    src: '/assets/curated/Vinhomes_M__L_m_-_Qu_c_l__37_995a220f.webp',
    width: 1600,
    height: 900,
    kind: 'anh-chup',
  },
  vnhTrialStayPackages: {
    src: '/assets/curated/vnh_trial_stay_packages.webp',
    width: 906,
    height: 1192,
    kind: 'phoi-canh',
    fit: 'contain',
  },
  vnhWellnessGym: {
    src: '/assets/curated/vnh_wellness_gym.webp',
    width: 1280,
    height: 720,
    kind: 'anh-chup',
  },
  vnhBentoDining: {
    src: '/assets/curated/vnh_bento_dining.webp',
    width: 960,
    height: 1280,
    kind: 'anh-chup',
  },
  realGolfZoneCPlan: {
    src: '/assets/curated/quy_hoach_golf_khu_c.webp',
    width: 1600,
    height: 900,
    kind: 'phoi-canh',
  },
  realConstructionProgress: {
    src: '/assets/curated/tien_do_xay_dung_my_lam.webp',
    width: 1600,
    height: 900,
    kind: 'anh-chup',
  },
  realMasterplanQl37: {
    src: '/assets/curated/quy_hoach_tong_the_ql37.webp',
    width: 1600,
    height: 900,
    kind: 'phoi-canh',
  },
} as const satisfies Record<string, CuratedMediaItem>;

export interface VinNewHorizonLandscapeItem {
  id: string;
  title: string;
  caption: string;
  meta: string;
  src: string;
  width: number;
  height: number;
  objectPosition?: string;
}

export const VIN_NEW_HORIZON_LANDSCAPE_GALLERY: readonly VinNewHorizonLandscapeItem[] = [
  {
    id: 'vnh-zen-garden',
    title: 'Vườn thiền & hồ cảnh quan trung tâm',
    caption: 'Mặt nước xanh ngọc, cầu gỗ cong và trà đình kiểu Nhật giữa lòng khối kiến trúc chữ U hướng núi Mỹ Lâm.',
    meta: 'Phối cảnh cảnh quan minh họa · Vườn thiền',
    src: CURATED_PROJECT_MEDIA.newHorizonZenGarden.src,
    width: CURATED_PROJECT_MEDIA.newHorizonZenGarden.width,
    height: CURATED_PROJECT_MEDIA.newHorizonZenGarden.height,
  },
  {
    id: 'vnh-facade',
    title: 'Vườn cẩm tú cầu & mặt đứng gỗ Nhật',
    caption: 'Lối dạo lát đá uốn lượn bên thảm cẩm tú cầu, hàng thông xanh và cầu gỗ bắc qua hồ nội khu đã hoàn thiện.',
    meta: 'Ảnh thực tế · Tháng 12/2026',
    src: CURATED_PROJECT_MEDIA.realNewHorizonFacade.src,
    width: CURATED_PROJECT_MEDIA.realNewHorizonFacade.width,
    height: CURATED_PROJECT_MEDIA.realNewHorizonFacade.height,
  },
  {
    id: 'vnh-panorama',
    title: 'Toàn cảnh tựa sơn hướng thủy bên hồ Mỹ Lâm',
    caption: 'Tổ hợp nghỉ dưỡng an dưỡng nép mình giữa dãy núi xanh mù sương và mặt hồ phẳng lặng đón nắng sớm.',
    meta: 'Phối cảnh chính thức · SSM Group',
    src: CURATED_PROJECT_MEDIA.realNewHorizonPanorama.src,
    width: CURATED_PROJECT_MEDIA.realNewHorizonPanorama.width,
    height: CURATED_PROJECT_MEDIA.realNewHorizonPanorama.height,
    objectPosition: '50% 72%',
  },
  {
    id: 'vnh-walkway',
    title: 'Đường dạo bộ dưỡng sinh ven hồ buổi sớm',
    caption: 'Tuyến dạo bộ thoáng rộng với ghế nghỉ gỗ, đèn đá Nhật Bản, hoa cẩm tú cầu và tầm nhìn mở ra hồ nước.',
    meta: 'Phối cảnh cảnh quan minh họa · Đường dạo dưỡng sinh',
    src: CURATED_PROJECT_MEDIA.newHorizonWalkway.src,
    width: CURATED_PROJECT_MEDIA.newHorizonWalkway.width,
    height: CURATED_PROJECT_MEDIA.newHorizonWalkway.height,
  },
  {
    id: 'vnh-dusk',
    title: 'Quảng trường nước & trà đình lúc hoàng hôn',
    caption: 'Ánh đèn ấm từ dãy phòng nghỉ, đèn đá sân vườn và mặt hồ phản chiếu tạo nhịp sống an yên cuối ngày.',
    meta: 'Phối cảnh cảnh quan minh họa · Cảnh quan hoàng hôn',
    src: CURATED_PROJECT_MEDIA.newHorizonCourtyardDusk.src,
    width: CURATED_PROJECT_MEDIA.newHorizonCourtyardDusk.width,
    height: CURATED_PROJECT_MEDIA.newHorizonCourtyardDusk.height,
  },
  {
    id: 'vnh-drone',
    title: 'Toàn cảnh flycam Vin New Horizon từ trên cao',
    caption: 'Tổng thể khu an dưỡng ~240 phòng với hai hồ cảnh quan xanh ngọc, hai trà đình và công viên bao quanh.',
    meta: 'Ảnh thực tế · Tháng 12/2026',
    src: CURATED_PROJECT_MEDIA.realNewHorizonDrone.src,
    width: CURATED_PROJECT_MEDIA.realNewHorizonDrone.width,
    height: CURATED_PROJECT_MEDIA.realNewHorizonDrone.height,
  },
] as const;

export const PHOTO_CREDIT_NOTE =
  'Tổng hợp ảnh flycam thực tế tháng 12/2026, hồ sơ chứng nhận Onsen Nhật Bản, bộ ảnh SSM Group và phối cảnh cảnh quan minh họa Vin New Horizon. Ảnh minh họa có thể điều chỉnh theo triển khai thực tế.';
