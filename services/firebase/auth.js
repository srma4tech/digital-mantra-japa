import { getFirebaseApp, getFirebaseModules } from './firebase.js';

let authInstance = null;

export async function getFirebaseAuth() {
  if (authInstance) return authInstance;

  const app = await getFirebaseApp();
  const { auth } = await getFirebaseModules();
  authInstance = auth.getAuth(app);
  return authInstance;
}

export async function signInAnonymousUser() {
  const authInstance = await getFirebaseAuth();
  const { auth } = await getFirebaseModules();

  if (authInstance.currentUser) {
    return authInstance.currentUser;
  }

  const credential = await auth.signInAnonymously(authInstance);
  return credential.user;
}

export async function onFirebaseAuthStateChanged(callback) {
  const authInstance = await getFirebaseAuth();
  const { auth } = await getFirebaseModules();
  return auth.onAuthStateChanged(authInstance, callback);
}
