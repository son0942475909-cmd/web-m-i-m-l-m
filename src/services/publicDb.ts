import { getFirestore } from '@firebase/firestore/lite';
import { app, databaseId } from '../firebase';

export const db = getFirestore(app, databaseId);
export {
  collection,
  doc,
  documentId,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  where,
} from '@firebase/firestore/lite';
export { loadPublishedContent } from './publishedContent';
