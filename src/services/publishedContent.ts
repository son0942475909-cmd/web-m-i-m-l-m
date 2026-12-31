import {
  collection, documentId, endBefore, getDocs, limit, orderBy, query, startAfter, startAt, where,
  type Firestore,
} from '@firebase/firestore/lite';
import type { NewsArticle } from '../types/realEstate';
import { newestFirst, readVideoPost, type VideoPost } from './videoPosts.ts';

const NEWS_LIMIT = 20;

// Keep the original 20-article budget. If the first page is full, skip the
// remaining news-* articles and read only the video-* range in the same index.
export async function loadPublishedContent(db: Firestore, includeVideos: boolean) {
  const published = query(collection(db, 'news'), where('published', '==', true), orderBy(documentId()));
  const first = await getDocs(query(published, limit(NEWS_LIMIT)));
  const docs = first.docs;
  const last = docs.at(-1)?.id;
  if (includeVideos && docs.length === NEWS_LIMIT && last && last < 'video.') {
    const cursor = last < 'video-' ? startAt('video-') : startAfter(last);
    const more = await getDocs(query(published, cursor, endBefore('video.')));
    docs.push(...more.docs);
  }

  const articles: NewsArticle[] = [];
  const clips: VideoPost[] = [];
  for (const item of docs) {
    const data = item.data();
    if (data.published !== true) continue;
    if (item.id.startsWith('video-')) {
      const post = readVideoPost(item.id, data, data.createdAt?.toMillis?.() ?? 0);
      if (includeVideos && post) clips.push(post);
    } else if (articles.length < NEWS_LIMIT) {
      articles.push({
        id: item.id, title: String(data.title ?? ''), summary: String(data.summary ?? ''),
        dateLabel: String(data.dateLabel ?? ''), category: String(data.category ?? 'Dự án'), published: true,
      });
    }
  }
  return { articles, clips: clips.sort(newestFirst) };
}
