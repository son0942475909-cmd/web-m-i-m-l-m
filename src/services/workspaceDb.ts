import { getFirestore } from 'firebase/firestore';
import { app, databaseId } from '../firebase';

// This SDK supports live snapshots and queued writes. The public catalogue only needs Lite.
export const db = getFirestore(app, databaseId);
export {
  collection, deleteDoc, doc, getDoc, getDocs, limit, onSnapshot, query,
  serverTimestamp, setDoc, updateDoc, where, writeBatch,
} from 'firebase/firestore';
