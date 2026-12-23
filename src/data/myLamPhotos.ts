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

export const PHOTO_CREDIT_NOTE =
  'Ảnh do SSM Group cung cấp, đã chỉnh màu và bầu trời nên cảnh quan thực tế có thể khác. Mục “Phối cảnh” là hình dựng bằng máy tính.';
