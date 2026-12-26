import { MY_LAM_PHOTOS } from './myLamPhotos.ts';

export interface NightPhotoAsset {
  src: string;
  srcSet: string;
  width: number;
  height: number;
}

function nightAsset(name: string, width: number, height: number): NightPhotoAsset {
  const url = (w: number) => `/src/assets/images/night/${name}-${w}.webp`;
  return {
    src: url(width),
    srcSet: `${url(800)} 800w, ${url(width)} ${width}w`,
    width,
    height,
  };
}

/**
 * Phối cảnh ban đêm (@nighttime) đồng bộ góc máy với ảnh ban ngày.
 * Tách khỏi MY_LAM_PHOTOS để giữ nguyên tập 1-1 với danh sách điểm dừng trong itinerary.test.ts.
 */
export const OVERVIEW_NIGHT_PHOTO: NightPhotoAsset = nightAsset('overview-night', 1600, 1066);
export const VINPEARL_NIGHT_PHOTO: NightPhotoAsset = nightAsset('vinpearl-night', 1600, 901);
export const JTOWN_NIGHT_PHOTO: NightPhotoAsset = nightAsset('j-town-night', 1600, 901);
export const GOLF_NIGHT_PHOTO: NightPhotoAsset = nightAsset('golf-night', 1600, 1000);

const VINWONDERS_NIGHT_SRC = '/src/assets/images/gallery_vinwonders_night_1797145514496.webp';

const NIGHT_PHOTO_BY_DAY_SRC = new Map<string, { src: string; srcSet?: string }>([
  [MY_LAM_PHOTOS.overview.src, { src: OVERVIEW_NIGHT_PHOTO.src, srcSet: OVERVIEW_NIGHT_PHOTO.srcSet }],
  [MY_LAM_PHOTOS.vinpearl.src, { src: VINPEARL_NIGHT_PHOTO.src, srcSet: VINPEARL_NIGHT_PHOTO.srcSet }],
  [MY_LAM_PHOTOS.jTown.src, { src: JTOWN_NIGHT_PHOTO.src, srcSet: JTOWN_NIGHT_PHOTO.srcSet }],
  [MY_LAM_PHOTOS.golf.src, { src: GOLF_NIGHT_PHOTO.src, srcSet: GOLF_NIGHT_PHOTO.srcSet }],
  [MY_LAM_PHOTOS.vinwonders.src, { src: VINWONDERS_NIGHT_SRC }],
  // Ảnh Seiko Onsen gốc vốn là ảnh chụp buổi tối lên đèn.
  [MY_LAM_PHOTOS.seikoOnsen.src, { src: MY_LAM_PHOTOS.seikoOnsen.src, srcSet: MY_LAM_PHOTOS.seikoOnsen.srcSet }],
]);

export function resolveThemedPhoto(
  daySrc: string,
  isNight: boolean,
  daySrcSet?: string,
): { src: string; srcSet?: string; isDedicatedNight: boolean } {
  if (!isNight) {
    return { src: daySrc, srcSet: daySrcSet, isDedicatedNight: false };
  }
  const nightMatch = NIGHT_PHOTO_BY_DAY_SRC.get(daySrc);
  if (nightMatch) {
    return { src: nightMatch.src, srcSet: nightMatch.srcSet, isDedicatedNight: true };
  }
  return { src: daySrc, srcSet: daySrcSet, isDedicatedNight: false };
}

export const ALL_NIGHT_ASSET_PATHS = [
  OVERVIEW_NIGHT_PHOTO.src,
  '/src/assets/images/night/overview-night-800.webp',
  VINPEARL_NIGHT_PHOTO.src,
  '/src/assets/images/night/vinpearl-night-800.webp',
  JTOWN_NIGHT_PHOTO.src,
  '/src/assets/images/night/j-town-night-800.webp',
  GOLF_NIGHT_PHOTO.src,
  '/src/assets/images/night/golf-night-800.webp',
  VINWONDERS_NIGHT_SRC,
] as const;
