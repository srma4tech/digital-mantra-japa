# Real-world Validation Sprint

Run this sprint before building any new feature.

## Preconditions

- Deploy latest build with service worker cache `mantra-japa-v12`.
- Confirm Firebase Anonymous Auth is enabled.
- Confirm Firestore security rules restrict `users/{uid}` to the signed-in user.
- Use two separate browser profiles or devices.
- Keep DevTools console open during all tests.

## Scenario 1: Device A Initial Push

Steps:

1. Install PWA on Device A.
2. Enable Cloud Sync.
3. Complete 2 malas.
4. Add journal entry.
5. Tap Force Sync.

Expected:

- Firestore document exists at `users/{uid}`.
- `practice.practiceEvents` contains 2 unique events.
- `practice.practiceLog` reflects 2 malas for the test date.
- `journal` contains the saved entry.
- `syncMeta.lastDeviceId` matches Device A.
- Local `cloudSyncStatus.state` is `synced`.

## Scenario 2: Device B Restore

Steps:

1. Open app on Device B.
2. Enable Cloud Sync.
3. Use same Firebase UID.

Expected for same UID:

- Practice data restored.
- Journal restored.
- Achievements restored.
- LocalStorage keys remain populated.

Note:

Anonymous auth creates a different UID per browser profile/device unless account linking or a pairing/transfer flow is added. True Device A to Device B restore cannot pass with anonymous auth alone under the proposed security rules. This is an architecture blocker for multi-device continuity, not a UI bug.

## Scenario 3: Offline Dirty State

Steps:

1. Disconnect internet.
2. Complete 5 malas.
3. Create journal entry.

Expected offline:

- No runtime errors.
- LocalStorage updates normally.
- `cloudSyncMeta.dirty` is `true`.
- `cloudSyncStatus.state` is `offline`.

Reconnect:

1. Restore internet.
2. Wait for auto sync or tap Force Sync.

Expected:

- Firestore receives 5 new `practiceEvents`.
- Journal entry appears in Firestore.
- Sync state becomes `synced`.

## Scenario 4: Conflict Merge

Steps:

1. Device A completes 2 malas offline or before syncing.
2. Device B completes 3 malas offline or before syncing.
3. Sync both against the same Firebase UID.

Expected:

- Merged `practice.practiceEvents` contains 5 unique events.
- Merged `practice.practiceLog` total for the date is 5.
- Dashboard total malas increases by 5.
- Result is not 2 or 3.

## Pass/Fail Rule

Do not start new feature work until all four scenarios pass or a documented blocker is accepted.
