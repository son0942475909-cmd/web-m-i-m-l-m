import { MY_LAM_AMENITIES, type MyLamAmenity } from '../../../data/myLamFacts';
import { MY_LAM_PHOTOS, type PhotoKind } from '../../../data/myLamPhotos';

// These are visit paths, not surveyed coordinates. Keep the hash stable when replacing a render.
export type StopId =
  | 'toan-canh'
  | 'cong-vao'
  | 'vinpearl'
  | 'seiko-onsen'
  | 'vinmec'
  | 'vin-new-horizon'
  | 'vinwonders'
  | 'j-town'
  | 'san-golf'
  | 'cong-vien';

export interface Stop {
  id: StopId;
  parent?: StopId;
  title: string;
  label: string;
  image: string;
  /** Ảnh chụp công trình hay phối cảnh dựng bằng máy tính. */
  visual: PhotoKind;
  alt: string;
  focus: number;
  focusY?: number;
  /** Cảnh flycam 360° gần điểm này nhất; bỏ trống thì mở cảnh đầu tiên. */
  kuula?: string;
  scale?: number;
  contextOnly?: boolean;
  amenity?: MyLamAmenity;
}

// Bốn cảnh flycam trong bộ "Vinhomes Mỹ Lâm - Flycam 360" trên Kuula.
export const KUULA_SCENES = {
  hills: 'Lw2xh',
  jTown: 'Lw2gQ',
  vinwonders: 'Lw2gr',
  golf: 'Lw2x7',
} as const;

export const kuulaUrl = (stop?: Stop) =>
  `https://kuula.co/share/${stop?.kuula ?? KUULA_SCENES.hills}/collection/7dVyd`;

function photo(key: keyof typeof MY_LAM_PHOTOS): Pick<Stop, 'image' | 'visual'> {
  const { src, kind } = MY_LAM_PHOTOS[key];
  return { image: src, visual: kind };
}

export function visualNote(stop: Stop): string {
  if (stop.contextOnly) return 'Phối cảnh minh họa chung';
  if (stop.visual === 'anh-chup') return 'Ảnh: SSM Group · đã chỉnh màu';
  return 'Phối cảnh · SSM Group';
}

function amenity(id: string) {
  const match = MY_LAM_AMENITIES.find((item) => item.id === id);
  if (!match) throw new Error(`Unknown amenity: ${id}`);
  return match;
}

export const stops: Stop[] = [
  {
    id: 'toan-canh',
    title: 'Vinhomes Mỹ Lâm',
    label: 'Toàn cảnh',
    ...photo('overview'),
    alt: 'Phối cảnh toàn khu Mỹ Lâm nhìn từ trên cao, có sân golf, khu biệt thự và khu nghỉ dưỡng',
    focus: 38,
    focusY: 10,
  },
  {
    id: 'cong-vao',
    parent: 'toan-canh',
    title: 'Lối vào khu nghỉ dưỡng',
    label: 'Lối vào',
    ...photo('approachRoad'),
    alt: 'Con đường qua cầu dẫn vào khách sạn Vinpearl',
    focus: 50,
    kuula: KUULA_SCENES.jTown,
  },
  {
    id: 'vinpearl',
    parent: 'cong-vao',
    title: 'Vinpearl Resort Tuyên Quang',
    label: 'Nghỉ dưỡng',
    ...photo('vinpearl'),
    alt: 'Khách sạn Vinpearl năm tầng theo phong cách Nhật Bản giữa vườn cây',
    focus: 58,
    amenity: amenity('am-1'),
    kuula: KUULA_SCENES.jTown,
  },
  {
    id: 'seiko-onsen',
    parent: 'vinpearl',
    title: 'Vinpearl Seiko Onsen',
    label: 'Tắm khoáng',
    ...photo('seikoOnsen'),
    alt: 'Mặt trước tòa nhà Seiko Onsen sáng đèn lúc chiều tối',
    focus: 50,
    amenity: amenity('am-4'),
    kuula: KUULA_SCENES.vinwonders,
  },
  {
    id: 'vinmec',
    parent: 'vinpearl',
    title: 'Vinmec Tuyên Quang',
    label: 'Chăm sóc sức khỏe',
    ...photo('vinmec'),
    alt: 'Phối cảnh mặt trước bệnh viện Vinmec Tuyên Quang',
    focus: 50,
    amenity: amenity('am-5'),
  },
  {
    id: 'vin-new-horizon',
    parent: 'vinpearl',
    title: 'Vin New Horizon',
    label: 'Dưỡng lão',
    ...photo('newHorizon'),
    alt: 'Phòng ăn sáng màu của Vin New Horizon Tuyên Quang',
    focus: 8,
    focusY: 60,
    scale: 1.34,
    amenity: amenity('am-8'),
  },
  {
    id: 'vinwonders',
    parent: 'cong-vao',
    title: 'VinWonders Tuyên Quang',
    label: 'Vui chơi',
    ...photo('vinwonders'),
    alt: 'Công viên VinWonders nhìn từ trên cao, có tháp trò chơi màu đỏ',
    focus: 45,
    amenity: amenity('am-2'),
    kuula: KUULA_SCENES.vinwonders,
  },
  {
    id: 'j-town',
    parent: 'vinwonders',
    title: 'Phố thương mại J-Town',
    label: 'Phố thương mại',
    ...photo('jTown'),
    alt: 'Phố J-Town với hai dãy nhà mái cong kiểu Nhật và ngọn núi phía xa',
    focus: 42,
    amenity: amenity('am-3'),
    kuula: KUULA_SCENES.jTown,
  },
  {
    // Chưa có ảnh chụp sân golf; nút 360° mở đúng cảnh flycam sân golf.
    id: 'san-golf',
    parent: 'cong-vao',
    title: 'Sân golf Vinpearl Golf',
    label: 'Sân golf',
    ...photo('golf'),
    alt: 'Phối cảnh sân golf bên hồ nước và sườn đồi',
    focus: 38,
    focusY: 0,
    amenity: amenity('am-6'),
    kuula: KUULA_SCENES.golf,
  },
  {
    id: 'cong-vien',
    parent: 'san-golf',
    title: 'Công viên & trường học',
    label: 'Công viên & trường học',
    ...photo('park'),
    alt: 'Phối cảnh sân thể thao, đồi cây xanh và khu biệt thự',
    focus: 45,
    amenity: amenity('am-7'),
    contextOnly: true,
  },
];

export const overview = stops[0];
export const gate = stops.find((stop) => stop.id === 'cong-vao')!;
export const tour360Link = '#tham-quan/360';
export const destinations = (stop: Stop) =>
  stops.filter((candidate) => candidate.parent === stop.id);
export const stopLink = (stop: Stop) => '#tham-quan/' + stop.id;
export const findStop = (hash: string) => stops.find((stop) => stopLink(stop) === hash) ?? overview;

export function breadcrumbs(stop: Stop): Stop[] {
  const path = [stop];
  while (path[0].parent) {
    const parent = stops.find((candidate) => candidate.id === path[0].parent);
    if (!parent || path.includes(parent)) break;
    path.unshift(parent);
  }
  return path;
}
