import {
  collection, doc, getDocs, query, runTransaction, serverTimestamp, where,
  type DocumentData, type Firestore,
} from '@firebase/firestore/lite';
import {
  VIDEO_CATEGORIES, VideoInputError, checkChange, newestFirst, readVideoPost, type VideoChange, type VideoPost,
} from './videoPosts';

// Admin-only reads include hidden posts. Public readers always use published == true.
export async function loadVideoPosts(db: Firestore): Promise<VideoPost[]> {
  const snapshot = await getDocs(
    query(collection(db, 'news'), where('category', 'in', VIDEO_CATEGORIES)),
  );
  return snapshot.docs.flatMap(item => {
    const data = item.data();
    const post = readVideoPost(item.id, data, data.createdAt?.toMillis?.() ?? 0);
    return post ? [post] : [];
  }).sort(newestFirst);
}

function fields(post: VideoPost) {
  const { title, summary, category, dateLabel, published } = post;
  return { title, summary, category, dateLabel, published };
}

// Firestore authorizes every write with isAdmin(). Use a transaction so two
// editors cannot overwrite one another, or publish two forms of the same link.
export async function saveVideoChange(db: Firestore, change: VideoChange) {
  const { previous, next } = change;
  if ([previous, next].some(post => post && !readVideoPost(post.id, fields(post), post.createdMs))) {
    throw new VideoInputError('Dữ liệu video không hợp lệ.');
  }
  await runTransaction(db, async transaction => {
    const before = previous && doc(db, 'news', previous.id);
    const after = next && doc(db, 'news', next.id);
    const records: VideoPost[] = [];
    const current = before && await transaction.get(before);
    if (current?.exists()) {
      const data: DocumentData = current.data();
      const old = readVideoPost(current.id, data, data.createdAt?.toMillis?.() ?? 0);
      if (old) records.push(old);
    }
    checkChange(change, records);
    if (after && after.id !== before?.id && (await transaction.get(after)).exists()) {
      throw new VideoInputError('Video này đã có trong thư viện. Bạn có thể sửa hoặc hiện lại video.');
    }
    if (before && before.id !== after?.id) transaction.delete(before);
    if (after && next) {
      if (before?.id === after.id) transaction.update(after, fields(next));
      else transaction.set(after, { ...fields(next), createdAt: serverTimestamp() });
    }
  });
}
