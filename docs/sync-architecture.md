# Sync Architecture

## Principle

LocalStorage remains the runtime source of truth. Firestore is used only for backup, recovery, and multi-device continuity.

## Dirty State

Local sync metadata is stored in `cloudSyncMeta`:

```json
{
  "enabled": true,
  "dirty": true,
  "lastUpdated": "ISO timestamp",
  "lastSyncedAt": "ISO timestamp",
  "lastPulledAt": "ISO timestamp",
  "lastPushedAt": "ISO timestamp",
  "uid": "firebase uid",
  "deviceId": "local device id"
}
```

Any local practice, session, journal, reminder, backup restore, or preference change marks `dirty = true`.

## Sync Rules

When offline:

- Always use LocalStorage.
- Mark local data dirty.
- Retry when online if Cloud Sync is enabled.

When online:

- If local dirty, push LocalStorage snapshot to Firestore.
- If local clean, compare `cloudSyncMeta.lastUpdated` with `syncMeta.clientUpdatedAt`.
- If remote is newer, merge remote into LocalStorage.
- If local is newer, push local snapshot.

## Merge Strategy

`mergePracticeLogs(local, remote)`:

- Legacy date-based mala counts are preserved without duplicate date records.
- New mala completions are merged through `practiceEvents`, an append-only event ledger keyed by event id.
- The aggregate `practiceLog` is rebuilt from merged events and then compared against legacy aggregates so older data is not lost.
- This allows Device A with 2 new mala events and Device B with 3 new mala events to merge to 5 malas.
- Session history is additive by session id.

`mergePracticeEvents(local, remote)`:

- Events are keyed by unique mala event id.
- Unique events from both devices are preserved.
- Matching event ids keep the newest timestamped copy.

`mergeJournalEntries(local, remote)`:

- Entries are keyed by `id` or `sessionId`.
- Newest `updatedAt` wins for the same entry.
- Unique entries from both devices are preserved.

`mergeAchievements(local, remote)`:

- Achievements are keyed by achievement id.
- Earliest unlock timestamp is preserved.
- Unique achievements from both devices are preserved.

## Sync Status States

- Not Connected
- Syncing
- Synced
- Offline
- Sync Error

The Settings page displays status, Firebase UID, last sync, Force Sync, and Restore From Cloud.

## Performance

- Firebase SDK is lazy-loaded only after Cloud Sync is enabled.
- Firestore writes happen only when dirty or forced.
- Firestore reads happen only during enable, force sync, restore, or online retry.
