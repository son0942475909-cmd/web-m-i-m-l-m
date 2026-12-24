import { photoSrcSet } from '../../data/myLamPhotos';

// Generate small, cacheable WebPs at build time. Never add them to the full-screen
// camera set, where the 800px variant remains the explicit data-saving option.
const thumbs = import.meta.glob<string>('/src/assets/images/my-lam/*-800.webp', {
  eager: true,
  import: 'default',
  query: { w: 192, format: 'webp', quality: 75 },
});
const cards = import.meta.glob<string>('/src/assets/images/my-lam/*-800.webp', {
  eager: true,
  import: 'default',
  query: { w: 480, format: 'webp', quality: 78 },
});

const smallSource = (src: string) => src.replace(/-\d+\.webp$/, '-800.webp');

export function thumbnail(src: string) {
  return thumbs[smallSource(src)] ?? src;
}

export function cardSources(src: string) {
  const card = cards[smallSource(src)];
  const originals = photoSrcSet(src);
  return card && originals ? `${card} 480w, ${originals}` : originals;
}
