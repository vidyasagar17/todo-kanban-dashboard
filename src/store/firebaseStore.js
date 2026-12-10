import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getFirestore,
  onSnapshot,
  query,
  setDoc,
  where,
} from 'firebase/firestore';

export function createFirebaseStore(config) {
  const app = initializeApp(config);
  const auth = getAuth(app);
  const db = getFirestore(app);

  const list = (snap) => snap.docs.map((d) => ({ ...d.data(), id: d.id }));

  return {
    mode: 'cloud',
    onUser(cb) {
      return onAuthStateChanged(auth, (u) =>
        cb(u ? { uid: u.uid, name: u.displayName?.split(' ')[0] || 'Me' } : null)
      );
    },
    signIn: () => signInWithPopup(auth, new GoogleAuthProvider()),
    signOut: () => signOut(auth),
    watchBoards(cb, onError) {
      // Wait for the server before reporting anything: an empty cache must
      // not be mistaken for "new user", or we'd overwrite their board.
      let synced = false;
      return onSnapshot(
        collection(db, 'boards'),
        { includeMetadataChanges: true },
        (snap) => {
          synced ||= !snap.metadata.fromCache;
          if (synced) cb(Object.fromEntries(snap.docs.map((d) => [d.id, d.data()])));
        },
        onError
      );
    },
    watchDays(since, cb, onError) {
      return onSnapshot(
        query(collection(db, 'days'), where('date', '>=', since)),
        (snap) => cb(list(snap)),
        onError
      );
    },
    watchComments(since, cb, onError) {
      return onSnapshot(
        query(collection(db, 'comments'), where('date', '>=', since)),
        (snap) => cb(list(snap)),
        onError
      );
    },
    saveBoard: (board) => setDoc(doc(db, 'boards', board.uid), board),
    saveDay: (day) => setDoc(doc(db, 'days', `${day.uid}_${day.date}`), day),
    addComment: (comment) => addDoc(collection(db, 'comments'), comment),
    deleteComment: (id) => deleteDoc(doc(db, 'comments', id)),
  };
}
