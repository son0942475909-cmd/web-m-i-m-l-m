import { photoSrcSet } from '../../data/myLamPhotos';

const smallSource = (src: string) =>
  src.startsWith('/src/assets/images/my-lam/') ? src.replace(/-\d+\.webp$/, '-800.webp') : src;

export function thumbnail(src: string) {
  return smallSource(src);
}

export function cardSources(src: string) {
  return photoSrcSet(src);
}

