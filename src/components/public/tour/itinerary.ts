import { MY_LAM_AMENITIES, type MyLamAmenity } from '../../../data/myLamFacts.ts';
import { MY_LAM_PHOTOS, photoSrcSet, type PhotoKind } from '../../../data/myLamPhotos.ts';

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
  aspect: number;
  /** Ảnh chụp công trình hay phối cảnh dựng bằng máy tính. */
  visual: PhotoKind;
  alt: string;
  focus: number;
  focusY?: number;
  /** Cảnh flycam 360° gần điểm này nhất; bỏ trống thì mở cảnh đầu tiên. */
  kuula?: (typeof KUULA_SCENES)[keyof typeof KUULA_SCENES];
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

export const flycams = [
  { id: KUULA_SCENES.hills, destination: 'cong-vao', label: 'Toàn khu' },
  { id: KUULA_SCENES.jTown, destination: 'j-town', label: 'J-Town' },
  { id: KUULA_SCENES.vinwonders, destination: 'vinwonders', label: 'VinWonders' },
  { id: KUULA_SCENES.golf, destination: 'san-golf', label: 'Sân golf' },
] as const;

export const flycamUrl = (id: NonNullable<Stop['kuula']>) =>
  `https://kuula.co/share/${id}/collection/7dVyd`;
export const kuulaUrl = (stop?: Stop) => flycamUrl(stop?.kuula ?? KUULA_SCENES.hills);

function photo(key: keyof typeof MY_LAM_PHOTOS): Pick<Stop, 'image' | 'aspect' | 'visual'> {
  const { src, kind, width, height } = MY_LAM_PHOTOS[key];
  return { image: src, aspect: width / height, visual: kind };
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
// Extra camera angles stay inside their parent visit, including in shared links.
interface Angle {
  key: keyof typeof MY_LAM_PHOTOS;
  title: string;
  focus?: number;
}
const angles: Partial<Record<StopId, Angle[]>> = {
  'cong-vao': [{ key: 'vinpearlStone', title: 'Bia đá trước Vinpearl' }],
  vinpearl: [
    { key: 'livingRoom', title: 'Phòng khách' },
    { key: 'kingRoom', title: 'Phòng giường lớn' },
    { key: 'twinRoom', title: 'Phòng hai giường' },
  ],
  'seiko-onsen': [
    { key: 'wavePool', title: 'Hồ mái gỗ hình sóng' },
    { key: 'stonePool', title: 'Bể đá ngoài trời' },
    { key: 'bambooPool', title: 'Bể xối ống tre' },
    { key: 'sauna', title: 'Phòng xông hơi' },
    { key: 'tatami', title: 'Phòng chiếu Tatami' },
  ],
  vinwonders: [
    { key: 'redBridge', title: 'Cầu đỏ' },
    { key: 'carousel', title: 'Vòng quay ngựa gỗ' },
  ],
};

export interface TourView extends Pick<Stop, 'image' | 'aspect' | 'focus' | 'focusY' | 'scale' | 'alt' | 'visual'> {
  stop: Stop;
  title: string;
  hash: string;
  walking?: boolean;
}

// Only the opening panorama has AVIF variants. The WebP set also covers older browsers.
const overviewAvif = MY_LAM_PHOTOS.overview.srcSet.replaceAll('.webp', '.avif');
export function cameraAvifSource(view: TourView, saveData: boolean) {
  return !saveData && view.image === overview.image ? overviewAvif : undefined;
}

// A landscape photo fitted with object-fit: cover can be much wider than the screen.
// Use the same candidate for preloading and display, including on tall phones.
export function cameraSource(view: TourView, saveData: boolean, zoomed = false) {
  const srcSet = photoSrcSet(view.image);
  if (saveData && srcSet) return { src: srcSet.split(' ')[0], srcSet: undefined, sizes: undefined };
  const scale = view.scale ?? 1;
  const width = Math.ceil(100 * scale);
  const height = Math.ceil(width * view.aspect);
  const crop = Math.ceil(height * (view.walking ? .81 : .69));
  // The overview is a distant panorama. Limit its initial mobile resolution,
  // then request the full 2000px image on zoom. Ground-level scenes keep their detail.
  const mobile = view.image === overview.image ? 'max(100vw, 65svh)' : `max(${width}vw, ${crop}svh)`;
  const sizes = zoomed ? '2000px'
    : `(max-width: 559px) ${mobile}, (max-width: 720px) and (min-height: 641px) ${mobile}, max(${width}vw, ${height}svh)`;
  return { src: view.image, srcSet, sizes };
}

export const views: TourView[] = stops.flatMap((stop) => [
  { ...stop, stop, hash: stopLink(stop) },
  ...(angles[stop.id] ?? []).map(({ key, title, focus }) => ({
    ...photo(key),
    stop,
    title,
    alt: title + ' · ' + stop.title,
    hash: stopLink(stop) + '/' + key,
    focus: focus ?? 50,
  })),
]);

// Only exterior photographs taken from ground level. These are not GPS waypoints.
const streetPhotos = [
  'approachRoad', 'vinpearlStone', 'vinpearl', 'seikoOnsen', 'redBridge', 'carousel', 'jTown',
] as const;
export const walkViews: TourView[] = streetPhotos.map((key) => {
  const view = views.find((item) => item.image === MY_LAM_PHOTOS[key].src);
  if (!view) throw new Error('Missing street photo: ' + key);
  return { ...view, walking: true, hash: '#tham-quan/di-bo/' + key };
});

const byHash = new Map([...views, ...walkViews].map((view) => [view.hash, view]));
export const findView = (hash: string) => byHash.get(hash) ?? views[0];
export const sequence = (view: TourView) => view.walking ? walkViews : views;
export const switchRoute = (view: TourView) => {
  const other = view.walking ? views : walkViews;
  return other.find((item) => item.image === view.image)
    ?? other.find((item) => item.stop === view.stop)
    ?? other[0];
};
export const findStop = (hash: string) => findView(hash).stop;
export const viewsAt = (stop: Stop) => views.filter((view) => view.stop === stop);
export const mainViews = stops.map((stop) => findView(stopLink(stop)));

// Named searches avoid assigning invented coordinates or panorama IDs to planned sites.
interface TourSources {
  videoId?: string;
  gatePanoId?: string;
}

export function mediaLinks(stop: Stop, sources: TourSources = {}) {
  const videoId = sources.videoId?.trim();
  const panoId = sources.gatePanoId?.trim();
  const place = stop === gate ? 'Vinpearl Resort' : stop.contextOnly ? overview.title : stop.title;
  const query = place.replace(' Tuyên Quang', '').replace(' Mỹ Lâm', '') + ' Mỹ Lâm Tuyên Quang';
  return {
    video: videoId && /^[a-zA-Z0-9_-]{11}$/.test(videoId)
      ? 'https://www.youtube.com/watch?v=' + videoId : undefined,
    streetView: panoId && /^[a-zA-Z0-9_-]+$/.test(panoId)
      ? 'https://www.google.com/maps/@?api=1&map_action=pano&pano=' + panoId : undefined,
    maps: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(query),
    directions: 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(query),
    youtube: 'https://www.youtube.com/results?search_query=' + encodeURIComponent('Giới thiệu ' + query),
  };
}

export function breadcrumbs(stop: Stop): Stop[] {
  const path = [stop];
  while (path[0].parent) {
    const parent = stops.find((candidate) => candidate.id === path[0].parent);
    if (!parent || path.includes(parent)) break;
    path.unshift(parent);
  }
  return path;
}
