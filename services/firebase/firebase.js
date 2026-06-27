const FIREBASE_VERSION = '10.12.5';

let firebaseApp = null;
let firebaseAnalytics = null;
let modulesPromise = null;

function getFirebaseConfig() {
  return window.APP_CONFIG?.firebase || null;
}

function hasFirebaseConfig() {
  const config = getFirebaseConfig();
  return Boolean(config?.apiKey && config?.projectId && config?.appId);
}

async function loadFirebaseModules() {
  if (!modulesPromise) {
    modulesPromise = Promise.all([
      import(`https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-app.js`),
      import(`https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-analytics.js`),
      import(`https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-auth.js`),
      import(`https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-firestore.js`)
    ]).then(([app, analytics, auth, firestore]) => ({
      app,
      analytics,
      auth,
      firestore
    }));
  }

  return modulesPromise;
}

export function isFirebaseConfigured() {
  return hasFirebaseConfig();
}

export async function getFirebaseModules() {
  if (!hasFirebaseConfig()) {
    throw new Error('Firebase config is missing.');
  }

  return loadFirebaseModules();
}

export async function getFirebaseApp() {
  if (firebaseApp) return firebaseApp;

  const { app } = await getFirebaseModules();
  firebaseApp = app.initializeApp(getFirebaseConfig());
  return firebaseApp;
}

export async function getFirebaseAnalytics() {
  if (firebaseAnalytics) return firebaseAnalytics;

  const app = await getFirebaseApp();
  const { analytics } = await getFirebaseModules();

  if (!analytics.isSupported || !(await analytics.isSupported())) {
    return null;
  }

  firebaseAnalytics = analytics.getAnalytics(app);
  return firebaseAnalytics;
}
