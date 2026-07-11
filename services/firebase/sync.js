import { trackEvent } from '../../js/analytics.js';
import { getErrorLog, logAppError } from '../../js/error-logging-service.js';
import {
  buildPracticeLogFromEvents,
  getProgressSnapshot,
  getTotalLoggedMalas
} from '../../js/habit-service.js';
import { signInAnonymousUser } from './auth.js';
import { getFirebaseAnalytics, isFirebaseConfigured } from './firebase.js';
import { getServerTimestamp, getUserDocument, setUserDocument, updateUserDocument } from './firestore.js';

const SYNC_META_KEY = 'cloudSyncMeta';
const SYNC_STATUS_KEY = 'cloudSyncStatus';
const DEVICE_ID_KEY = 'deviceId';
const SYNC_VERSION = 1;

const LOCAL_KEYS = [
  'beads',
  'malas',
  'lifetime',
  'activeMantra',
  'malaGoal',
  'mantras',
  'mantraStats',
  'sankalpGoals',
  'practiceLog',
  'practiceEvents',
  'practiceStreak',
  'achievements',
  'practiceSessions',
  'spiritualJournal',
  'theme',
  'fontSizeMode',
  'dailyReminder',
  'cloudSyncMeta',
  'cloudSyncStatus'
];

const PREFERENCE_KEYS = [
  'mantras',
  'theme',
  'fontSizeMode',
  'dailyReminder',
  'malaGoal',
  'activeMantra',
  'transcriptLanguage',
  'screenReaderMode',
  'voiceAnnouncements',
  'hapticFeedback',
  'highContrast',
  'reducedMotion',
  'dyslexiaMode',
  'loopAudio',
  'playbackSpeed',
  'favoriteMantras',
  'recentMantras'
];

let syncInFlight = null;
const NETWORK_TIMEOUT_MS = 12000;
const RETRY_DELAYS_MS = [0, 700, 1800];

function readJSON(key, fallback) {
  const raw = localStorage.getItem(key);
  if (!raw) return fallback;

  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function readValue(key, fallback = null) {
  const raw = localStorage.getItem(key);
  if (raw === null) return fallback;

  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
}

function writeValue(key, value) {
  if (value === undefined || value === null) return;
  localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
}

function nowISO() {
  return new Date().toISOString();
}

function userSafeErrorMessage(error, fallback = 'Cloud sync is temporarily unavailable.') {
  if (!navigator.onLine) return 'Offline. LocalStorage remains active.';
  const message = String(error?.message || '');
  if (message.includes('permission-denied')) return 'Cloud sync permission was denied. Check Firestore rules.';
  if (message.includes('unavailable') || message.includes('deadline')) return 'Cloud sync service is temporarily unavailable.';
  if (message.includes('timeout')) return 'Cloud sync timed out. Please try again.';
  return fallback;
}

function delay(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function withTimeout(promise, label, timeoutMs = NETWORK_TIMEOUT_MS) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = window.setTimeout(() => reject(new Error(`${label} timeout`)), timeoutMs);
  });
  return Promise.race([promise, timeout]).finally(() => window.clearTimeout(timer));
}

async function retryOperation(label, operation) {
  let lastError;
  for (const wait of RETRY_DELAYS_MS) {
    if (wait) await delay(wait);
    try {
      return await withTimeout(operation(), label);
    } catch (error) {
      lastError = error;
      if (!navigator.onLine) break;
    }
  }
  throw lastError;
}

function getDeviceId() {
  let id = localStorage.getItem(DEVICE_ID_KEY);
  if (!id) {
    id = crypto.randomUUID?.() || `device-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(DEVICE_ID_KEY, id);
  }
  return id;
}

function getSyncMeta() {
  return {
    enabled: false,
    dirty: false,
    lastUpdated: '',
    lastSyncedAt: '',
    lastPulledAt: '',
    lastPushedAt: '',
    uid: '',
    deviceId: getDeviceId(),
    ...readJSON(SYNC_META_KEY, {})
  };
}

function saveSyncMeta(meta) {
  writeJSON(SYNC_META_KEY, meta);
}

function setSyncStatus(state, message, extra = {}) {
  writeJSON(SYNC_STATUS_KEY, {
    state,
    message,
    lastSyncedAt: extra.lastSyncedAt || readJSON(SYNC_STATUS_KEY, {}).lastSyncedAt || '',
    updatedAt: nowISO(),
    ...extra
  });
}

function timestampValue(value) {
  if (!value) return 0;
  if (typeof value === 'string') return Date.parse(value) || 0;
  if (typeof value.toMillis === 'function') return value.toMillis();
  if (typeof value.seconds === 'number') return value.seconds * 1000;
  return 0;
}

function normalizeArray(value) {
  return Array.isArray(value) ? value : [];
}

function normalizeObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

export function mergePracticeLogs(localLog = {}, remoteLog = {}) {
  const merged = { ...normalizeObject(remoteLog) };

  Object.entries(normalizeObject(localLog)).forEach(([date, localCount]) => {
    const remoteCount = Number(merged[date] || 0);
    merged[date] = Math.max(remoteCount, Number(localCount || 0));
  });

  return merged;
}

export function mergePracticeEvents(localEvents = [], remoteEvents = []) {
  const byId = new Map();
  [...normalizeArray(remoteEvents), ...normalizeArray(localEvents)].forEach((event) => {
    if (!event?.id) return;
    const existing = byId.get(event.id);
    if (!existing || timestampValue(event.updatedAt || event.createdAt) >= timestampValue(existing.updatedAt || existing.createdAt)) {
      byId.set(event.id, event);
    }
  });
  return [...byId.values()].sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
}

function mergeSessions(localSessions = [], remoteSessions = []) {
  const byId = new Map();
  [...normalizeArray(remoteSessions), ...normalizeArray(localSessions)].forEach((session) => {
    if (!session?.id) return;
    const existing = byId.get(session.id);
    if (!existing || timestampValue(session.updatedAt || session.createdAt) >= timestampValue(existing.updatedAt || existing.createdAt)) {
      byId.set(session.id, session);
    }
  });
  return [...byId.values()].sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
}

export function mergeJournalEntries(localEntries = [], remoteEntries = []) {
  const byId = new Map();
  [...normalizeArray(remoteEntries), ...normalizeArray(localEntries)].forEach((entry) => {
    if (!entry?.id && !entry?.sessionId) return;
    const key = entry.id || entry.sessionId;
    const existing = byId.get(key);
    if (!existing || timestampValue(entry.updatedAt || entry.createdAt) >= timestampValue(existing.updatedAt || existing.createdAt)) {
      byId.set(key, entry);
    }
  });
  return [...byId.values()].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export function mergeAchievements(localAchievements = {}, remoteAchievements = []) {
  const merged = {};

  if (Array.isArray(remoteAchievements)) {
    remoteAchievements.forEach((achievement) => {
      if (!achievement?.id) return;
      merged[achievement.id] = achievement.unlockedAt || achievement.createdAt || nowISO();
    });
  } else {
    Object.assign(merged, normalizeObject(remoteAchievements));
  }

  if (Array.isArray(localAchievements)) {
    localAchievements.forEach((achievement) => {
      if (!achievement?.id) return;
      const existing = merged[achievement.id];
      const next = achievement.unlockedAt || achievement.createdAt || nowISO();
      merged[achievement.id] = existing && timestampValue(existing) <= timestampValue(next) ? existing : next;
    });
  } else {
    Object.entries(normalizeObject(localAchievements)).forEach(([id, unlockedAt]) => {
      const existing = merged[id];
      merged[id] = existing && timestampValue(existing) <= timestampValue(unlockedAt) ? existing : unlockedAt;
    });
  }

  return merged;
}

function achievementsObjectToArray(value) {
  return Object.entries(normalizeObject(value)).map(([id, unlockedAt]) => ({ id, unlockedAt }));
}

function buildPreferences() {
  return PREFERENCE_KEYS.reduce((preferences, key) => {
    const value = readValue(key);
    if (value !== null) preferences[key] = value;
    return preferences;
  }, {});
}

function applyPreferences(preferences = {}) {
  Object.entries(normalizeObject(preferences)).forEach(([key, value]) => {
    if (!PREFERENCE_KEYS.includes(key)) return;
    writeValue(key, value);
  });
}

function getLocalDocument(existingProfile = {}) {
  const progress = getProgressSnapshot();
  const practiceLog = readValue('practiceLog', {});
  const practiceEvents = readValue('practiceEvents', []);
  const practiceSessions = readValue('practiceSessions', []);
  const achievements = readValue('achievements', {});
  const journal = readValue('spiritualJournal', []);
  const meta = getSyncMeta();

  return {
    profile: {
      createdAt: existingProfile.createdAt || meta.createdAt || nowISO(),
      lastActive: nowISO(),
      deviceId: getDeviceId()
    },
    practice: {
      lifetimeChants: Number(localStorage.getItem('lifetime')) || 0,
      lifetimeMalas: getTotalLoggedMalas(),
      currentStreak: progress.streak.current,
      longestStreak: progress.streak.longest,
      beads: Number(localStorage.getItem('beads')) || 0,
      malas: Number(localStorage.getItem('malas')) || 0,
      activeMantra: localStorage.getItem('activeMantra') || '',
      malaGoal: Number(localStorage.getItem('malaGoal')) || 108,
      mantraStats: readValue('mantraStats', {}),
      practiceLog,
      practiceEvents,
      practiceSessions
    },
    goals: readValue('sankalpGoals', {}),
    achievements: achievementsObjectToArray(achievements),
    journal: normalizeArray(journal),
    preferences: buildPreferences(),
    syncMeta: {
      version: SYNC_VERSION,
      updatedAt: nowISO(),
      clientUpdatedAt: meta.lastUpdated || meta.lastLocalChangeAt || nowISO(),
      lastDeviceId: getDeviceId()
    },
    errorLog: getErrorLog()
  };
}

function applyRemoteDocument(remoteDoc) {
  if (!remoteDoc || typeof remoteDoc !== 'object') return;

  if (remoteDoc.practice) {
    writeValue('lifetime', remoteDoc.practice.lifetimeChants);
    writeValue('beads', remoteDoc.practice.beads);
    writeValue('malas', remoteDoc.practice.malas);
    writeValue('activeMantra', remoteDoc.practice.activeMantra);
    writeValue('malaGoal', remoteDoc.practice.malaGoal);
    writeValue('mantraStats', remoteDoc.practice.mantraStats);
    writeValue('practiceSessions', remoteDoc.practice.practiceSessions);
    writeValue('practiceEvents', remoteDoc.practice.practiceEvents);
    writeValue('practiceLog', remoteDoc.practice.practiceLog);
    writeValue('practiceStreak', {
      current: remoteDoc.practice.currentStreak || 0,
      longest: remoteDoc.practice.longestStreak || 0,
      lastPracticeDate: readJSON('practiceStreak', {}).lastPracticeDate || ''
    });
  }

  writeValue('sankalpGoals', remoteDoc.goals);
  writeValue('achievements', mergeAchievements(readValue('achievements', {}), remoteDoc.achievements));
  writeValue('spiritualJournal', remoteDoc.journal);
  applyPreferences(remoteDoc.preferences);
}

function applyMergedDocument(localDoc, remoteDoc) {
  const localLog = localDoc.practice?.practiceLog || {};
  const remoteLog = remoteDoc.practice?.practiceLog || {};
  const mergedPracticeEvents = mergePracticeEvents(localDoc.practice?.practiceEvents, remoteDoc.practice?.practiceEvents);
  const eventPracticeLog = buildPracticeLogFromEvents(mergedPracticeEvents);
  const mergedPracticeLog = mergePracticeLogs(mergePracticeLogs(localLog, remoteLog), eventPracticeLog);
  const mergedSessions = mergeSessions(localDoc.practice?.practiceSessions, remoteDoc.practice?.practiceSessions);
  const mergedJournal = mergeJournalEntries(localDoc.journal, remoteDoc.journal);
  const mergedAchievements = mergeAchievements(readValue('achievements', {}), remoteDoc.achievements);

  writeValue('practiceLog', mergedPracticeLog);
  writeValue('practiceEvents', mergedPracticeEvents);
  writeValue('practiceSessions', mergedSessions);
  writeValue('spiritualJournal', mergedJournal);
  writeValue('achievements', mergedAchievements);
}

async function pushDocument(uid, documentData) {
  const serverTimestamp = await getServerTimestamp();
  await setUserDocument(uid, {
    ...documentData,
    profile: {
      ...documentData.profile,
      lastActive: serverTimestamp
    },
    syncMeta: {
      ...documentData.syncMeta,
      updatedAt: serverTimestamp
    }
  }, { merge: true });
}

export function getCloudSyncStatus() {
  if (!isFirebaseConfigured()) {
    const stored = readJSON(SYNC_STATUS_KEY, {});
    return {
      state: 'not_connected',
      message: 'Firebase is not configured.',
      lastSyncedAt: stored.lastSyncedAt || '',
      updatedAt: stored.updatedAt || ''
    };
  }

  if (!navigator.onLine) {
    return {
      state: 'offline',
      message: 'Offline. LocalStorage is active.',
      ...readJSON(SYNC_STATUS_KEY, {})
    };
  }

  return {
    state: 'not_connected',
    message: 'Cloud sync is available.',
    ...readJSON(SYNC_STATUS_KEY, {})
  };
}

export function getCloudSyncMeta() {
  return getSyncMeta();
}

export function markCloudDataDirty(reason = 'local_change') {
  const meta = getSyncMeta();
  meta.dirty = true;
  meta.lastUpdated = nowISO();
  meta.lastLocalChangeAt = meta.lastUpdated;
  saveSyncMeta(meta);
  setSyncStatus(navigator.onLine ? 'not_connected' : 'offline', `Local changes pending sync: ${reason}`);
}

export async function enableCloudSync() {
  if (!navigator.onLine) {
    setSyncStatus('offline', 'Offline. Cloud sync will retry when online.');
    return getCloudSyncStatus();
  }

  try {
    setSyncStatus('syncing', 'Signing in anonymously...');
    await getFirebaseAnalytics();
    const user = await retryOperation('Anonymous sign-in', () => signInAnonymousUser());
    const meta = getSyncMeta();
    meta.enabled = true;
    meta.uid = user.uid;
    meta.deviceId = getDeviceId();
    meta.dirty = true;
    meta.lastUpdated = meta.lastUpdated || nowISO();
    saveSyncMeta(meta);
    await updateUserDocument(user.uid, {
      'profile.deviceId': getDeviceId()
    }).catch(() => {});
    trackEvent('cloud_sync_enabled', { auth_type: 'anonymous' });
    return syncNow({ force: true });
  } catch (error) {
    logAppError(error, { area: 'auth', feature: 'enableCloudSync' });
    setSyncStatus('sync_error', userSafeErrorMessage(error, 'Unable to enable cloud sync.'));
    return getCloudSyncStatus();
  }
}

export async function syncNow(options = {}) {
  if (syncInFlight) return syncInFlight;

  syncInFlight = (async () => {
    const meta = getSyncMeta();
    if (!meta.enabled && !options.force) {
      setSyncStatus('not_connected', 'Cloud sync is not enabled.');
      return getCloudSyncStatus();
    }

    if (!navigator.onLine) {
      setSyncStatus('offline', 'Offline. LocalStorage remains active.');
      return getCloudSyncStatus();
    }

    try {
      setSyncStatus('syncing', 'Syncing with Firestore...');
      const user = await retryOperation('Anonymous sign-in', () => signInAnonymousUser());
      const remoteSnapshot = await retryOperation('Firestore read', () => getUserDocument(user.uid));
      const remoteDoc = remoteSnapshot.exists() ? remoteSnapshot.data() : null;
      const localDoc = getLocalDocument(remoteDoc?.profile);
      const remoteUpdatedAt = timestampValue(remoteDoc?.syncMeta?.clientUpdatedAt || remoteDoc?.syncMeta?.updatedAt);
      const localUpdatedAt = timestampValue(meta.lastUpdated || meta.lastLocalChangeAt);

      if (remoteDoc) {
        applyMergedDocument(localDoc, remoteDoc);
      }

      const refreshedLocalDoc = getLocalDocument(remoteDoc?.profile);
      const shouldPush = meta.dirty || !remoteDoc || localUpdatedAt > remoteUpdatedAt;

      if (shouldPush) {
        await retryOperation('Firestore write', () => pushDocument(user.uid, refreshedLocalDoc));
      } else if (remoteDoc) {
        applyRemoteDocument(remoteDoc);
      }

      const syncedAt = nowISO();
      saveSyncMeta({
        ...meta,
        enabled: true,
        dirty: false,
        uid: user.uid,
        deviceId: getDeviceId(),
        lastSyncedAt: syncedAt,
        lastPulledAt: remoteDoc ? syncedAt : meta.lastPulledAt,
        lastPushedAt: shouldPush ? syncedAt : meta.lastPushedAt
      });
      setSyncStatus('synced', 'Synced', { lastSyncedAt: syncedAt });
      trackEvent('cloud_sync_completed', { pushed: shouldPush, pulled: Boolean(remoteDoc && !shouldPush) });
      return getCloudSyncStatus();
    } catch (error) {
      logAppError(error, { area: 'sync', feature: 'syncNow' });
      setSyncStatus('sync_error', userSafeErrorMessage(error));
      return getCloudSyncStatus();
    } finally {
      syncInFlight = null;
    }
  })();

  return syncInFlight;
}

export async function restoreFromCloud() {
  if (!navigator.onLine) {
    setSyncStatus('offline', 'Offline. Restore from cloud is unavailable.');
    return getCloudSyncStatus();
  }

  try {
    setSyncStatus('syncing', 'Restoring from Firestore...');
    const user = await retryOperation('Anonymous sign-in', () => signInAnonymousUser());
    const remoteSnapshot = await retryOperation('Firestore read', () => getUserDocument(user.uid));
    if (!remoteSnapshot.exists()) {
      setSyncStatus('sync_error', 'No cloud backup found.');
      return getCloudSyncStatus();
    }

    const remoteDoc = remoteSnapshot.data();
    const localDoc = getLocalDocument(remoteDoc.profile);
    applyMergedDocument(localDoc, remoteDoc);
    applyRemoteDocument(remoteDoc);

    const syncedAt = nowISO();
    const meta = getSyncMeta();
    saveSyncMeta({
      ...meta,
      enabled: true,
      dirty: false,
      uid: user.uid,
      lastSyncedAt: syncedAt,
      lastPulledAt: syncedAt
    });
    setSyncStatus('synced', 'Restored from cloud.', { lastSyncedAt: syncedAt });
    trackEvent('cloud_restore_completed');
    return getCloudSyncStatus();
  } catch (error) {
    logAppError(error, { area: 'sync', feature: 'restoreFromCloud' });
    setSyncStatus('sync_error', userSafeErrorMessage(error, 'Unable to restore from cloud.'));
    return getCloudSyncStatus();
  }
}

export function initCloudSync() {
  window.addEventListener('online', () => {
    if (getSyncMeta().enabled) {
      syncNow();
    }
  });

  window.addEventListener('offline', () => {
    setSyncStatus('offline', 'Offline. LocalStorage remains active.');
  });

  if (getSyncMeta().enabled) {
    syncNow();
  }
}
