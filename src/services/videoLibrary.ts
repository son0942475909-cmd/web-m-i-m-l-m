import entries from '../data/video-du-an.json';
import { resolveMediaUrl } from '../config/media.ts';
import { resolveVideo, type VideoSource } from './videoSource.ts';
import { externalSource, VIDEO_CATEGORIES, type VideoPost } from './videoPosts.ts';

interface Entry {
  title: string;
  url: string;
  portrait?: boolean;
  duration?: string;
  poster?: string;
  note?: string;
}
export type ProjectVideo = Entry & { source: VideoSource };

// A blank URL leaves the slot hidden, including when both slots are empty.
export const projectVideos = (entries as Entry[]).flatMap<ProjectVideo>((entry) => {
  if (typeof entry?.url !== 'string' || typeof entry.title !== 'string' || !entry.title.trim()) return [];
  const resolvedUrl = resolveMediaUrl(entry.url);
  const source = resolveVideo(resolvedUrl);
  if (!source) return [];
  const poster = entry.poster && /^\/bia-video\/[\w.-]+\.(?:webp|jpe?g|png|avif)$/i.test(entry.poster)
    ? entry.poster : undefined;
  return [{ ...entry, url: resolvedUrl, poster, source }];
});

export function asProjectVideo(post: VideoPost): ProjectVideo {
  const source = externalSource(post.summary);
  if (!source) throw new Error('Liên kết video không hợp lệ.');
  return { source, title: post.title, url: source.open, portrait: post.category === VIDEO_CATEGORIES[1] };
}
