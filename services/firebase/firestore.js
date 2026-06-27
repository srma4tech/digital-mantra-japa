import { getFirebaseApp, getFirebaseModules } from './firebase.js';

let dbInstance = null;

export async function getFirebaseFirestore() {
  if (dbInstance) return dbInstance;

  const app = await getFirebaseApp();
  const { firestore } = await getFirebaseModules();
  dbInstance = firestore.getFirestore(app);
  return dbInstance;
}

async function getUserRef(uid) {
  const db = await getFirebaseFirestore();
  const { firestore } = await getFirebaseModules();
  return firestore.doc(db, 'users', uid);
}

export async function getUserDocument(uid) {
  const { firestore } = await getFirebaseModules();
  const ref = await getUserRef(uid);
  return firestore.getDoc(ref);
}

export async function setUserDocument(uid, data, options = { merge: true }) {
  const { firestore } = await getFirebaseModules();
  const ref = await getUserRef(uid);
  return firestore.setDoc(ref, data, options);
}

export async function updateUserDocument(uid, data) {
  const { firestore } = await getFirebaseModules();
  const ref = await getUserRef(uid);
  return firestore.updateDoc(ref, data);
}

export async function getServerTimestamp() {
  const { firestore } = await getFirebaseModules();
  return firestore.serverTimestamp();
}
