import type { NewsArticle } from '../types/realEstate';
import { resolveVideo, type VideoSource } from './videoSource.ts';

// Video posts are a separate editorial category in the existing news collection.
// The canonical watch URL is the article summary. No HTML or player URL is stored.
export const VIDEO_CATEGORIES = ['Video ngang', 'Video dọc'] as const;
const DEMO_KEY = 'vml_demo_video_posts_v1';
type ExternalSource = Exclude<VideoSource, { host: 'MP4' }>;
export type VideoPost = NewsArticle & { createdMs: number };
export type VideoDraft = { title: string; url: string; portrait: boolean };
export type VideoChange = { previous?: VideoPost; next?: VideoPost };

export class VideoInputError extends Error {}

export function externalSource(url: string): ExternalSource | null {
  const source = resolveVideo(url);
  if (!source || source.host === 'MP4' || docId(source).length > 128 || source.open.length > 500) return null;
  return source;
}

// Alternate share URLs and Drive resource keys must not create duplicate posts.
function docId(source: ExternalSource) {
  const open = new URL(source.open);
  return source.host === 'YouTube'
    ? 'video-yt-' + open.searchParams.get('v')
    : 'video-drive-' + open.pathname.split('/')[3];
}

function videoCategory(category: unknown) {
  return VIDEO_CATEGORIES.some((label) => label === category);
}

export function createVideoPost(input: VideoDraft, now = new Date()): VideoPost {
  const source = externalSource(input.url);
  if (!source) {
    throw new VideoInputError('Hãy dán liên kết chia sẻ của một video Google Drive hoặc YouTube.');
  }
  const dateLabel = now.toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  const time = now.toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit' });
  const title = input.title.trim() || 'Mỹ Lâm · ' + dateLabel + ' · ' + time;
  if (title.length < 4 || title.length > 160) {
    throw new VideoInputError('Tiêu đề cần từ 4 đến 160 ký tự. Có thể để trống để dùng tên tự động.');
  }
  return {
    id: docId(source), title, summary: source.open, dateLabel,
    category: VIDEO_CATEGORIES[input.portrait ? 1 : 0], published: true, createdMs: now.getTime(),
  };
}

export function readVideoPost(id: string, data: Record<string, unknown>, createdMs: number): VideoPost | null {
  if (!videoCategory(data.category) || typeof data.summary !== 'string' || typeof data.title !== 'string'
    || typeof data.published !== 'boolean' || typeof data.dateLabel !== 'string') return null;
  const source = externalSource(data.summary);
  if (!source || docId(source) !== id ||
    !data.title.trim() || data.title.length < 4 || data.title.length > 160) return null;
  return {
    id, title: data.title, summary: source.open, dateLabel: data.dateLabel,
    category: String(data.category), published: data.published, createdMs,
  };
}

export function newestFirst(a: VideoPost, b: VideoPost) {
  return b.createdMs - a.createdMs || a.id.localeCompare(b.id);
}

export function checkChange(change: VideoChange, posts: VideoPost[]) {
  const { next, previous } = change;
  if (!next && !previous) throw new VideoInputError('Chưa chọn video.');
  if (previous) {
    const found = posts.find(item => item.id === previous.id);
    if (!found || found.summary !== previous.summary || found.published !== previous.published ||
      found.title !== previous.title || found.category !== previous.category) {
      throw new VideoInputError('Video đã được sửa ở nơi khác. Hãy tải lại danh sách.');
    }
  }
  if (next && next.id !== previous?.id && posts.some(item => item.id === next.id)) {
    throw new VideoInputError('Video này đã có trong thư viện. Bạn có thể sửa hoặc hiện lại video.');
  }
}

// Demo changes belong to this browser only. Never use this as a failed-cloud-write fallback.
export function readDemoVideos(): VideoPost[] {
  try {
    const rows = JSON.parse(localStorage.getItem(DEMO_KEY) || '[]');
    if (!Array.isArray(rows)) return [];
    return rows.flatMap(row => {
      if (!row || typeof row.id !== 'string' || !Number.isFinite(row.createdMs)) return [];
      const post = readVideoPost(row.id, row, row.createdMs);
      return post ? [post] : [];
    }).sort(newestFirst);
  } catch {
    return [];
  }
}

export function saveDemoChange(change: VideoChange) {
  const posts = readDemoVideos();
  checkChange(change, posts);
  const result = posts.filter(item => item.id !== change.previous?.id);
  if (change.next) result.unshift(change.next);
  localStorage.setItem(DEMO_KEY, JSON.stringify(result));
  return result.sort(newestFirst);
}
