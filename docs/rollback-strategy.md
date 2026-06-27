# Rollback Strategy

## Immediate Runtime Rollback

Set Firebase config to `null` in `index.html`:

```js
window.APP_CONFIG = {
  gaMeasurementId: 'G-2JVERW7GKF',
  firebase: null
};
```

The app will continue using LocalStorage only.

## Disable Existing Cloud Sync

If a user has already enabled sync, set:

```js
localStorage.setItem('cloudSyncMeta', JSON.stringify({
  enabled: false,
  dirty: true
}));
```

LocalStorage remains intact.

## Preserve User Data

Do not delete these keys during rollback:

- `beads`
- `malas`
- `lifetime`
- `activeMantra`
- `malaGoal`
- `mantras`
- `mantraStats`
- `sankalpGoals`
- `practiceLog`
- `practiceStreak`
- `achievements`
- `practiceSessions`
- `spiritualJournal`
- `theme`
- `fontSizeMode`
- `dailyReminder`

## Service Worker

If a bad sync release is deployed, bump `CACHE_NAME` in `service-worker.js` and deploy the rollback version. The next service worker activation will replace cached assets.

## Recovery

Users can restore a JSON export through the existing Restore Backup control. Firestore should be treated as secondary backup, not the only recovery path.

