# Future Platform Architecture

## Cloud Sync

Cloud sync is optional and enabled from Settings. `window.APP_CONFIG.firebase` now contains the Firebase project configuration for `digital-sadhana`.

The sync layer lives in `js/cloud-sync-service.js` and supports:

- Firebase Anonymous Authentication
- Firestore user document sync
- Multi-device restore and push
- User preference sync
- Local dirty-state tracking
- Error-safe startup when Firebase is not configured

## Firebase Setup

The implementation follows Firebase's modular web SDK model. Firebase is dynamically imported only when sync is enabled.

Expected config shape:

```js
window.APP_CONFIG = {
  firebase: {
    apiKey: '...',
    authDomain: '...',
    projectId: '...',
    appId: '...'
  }
};
```

Enable Anonymous Authentication in Firebase Console before using sync.

## Firestore Shape

Each anonymous user writes to:

```text
users/{uid}
```

The document stores `profile`, `practice`, `goals`, `achievements`, `journal`, `preferences`, and `syncMeta`.

## Offline-first Strategy

LocalStorage remains the source of truth while the user practices. Firestore is a backup and multi-device transport layer.

Firestore persistence is initialized with a persistent local cache and multi-tab manager when Firebase is available. If Firebase fails or the user is offline, the app continues locally.

## Conflict Resolution

The current strategy is conservative:

- Local changes set `cloudSyncMeta.dirty = true`.
- If local data is clean and remote data is newer, remote data is applied.
- If local data is dirty, local data wins and is pushed.
- Every synced document includes `deviceId` and `updatedAt` for future conflict UI.

Future upgrade path:

- Per-domain merge policies for journal entries, practice logs, and preferences.
- Conflict review screen for same-field edits across devices.
- Server-side merge validation with Cloud Functions.

## User Preferences Sync

The sync snapshot includes display, accessibility, audio, reminder, and practice preferences.

## Backup And Restore

Manual JSON backup/restore remains available through `js/export-service.js`. Cloud sync uses the same LocalStorage domains as export, keeping backup and multi-device sync aligned.

## Error Logging

`js/error-logging-service.js` stores recent client errors in `localStorage.errorLog`. Cloud sync includes this log in the user sync document for future diagnostics.

## Analytics Dashboard Integration

Existing analytics events continue through `js/analytics.js`. New cloud events:

- `cloud_sync_enabled`
- `cloud_sync_completed`

These can be used in Google Analytics or exported to BigQuery if the Firebase project enables Analytics export.

## Future APIs

`js/platform-api.js` provides stable placeholders for:

- GitaPath integration
- Spiritual content library
- Festival calendar
- Daily quotes

These APIs currently return empty/null local-safe values. Future implementations can read from Firestore, Remote Config, static JSON, or a dedicated content backend without changing UI call sites.
