# Release Blockers

## Public Release Decision

The application should not be released publicly today.

## Blockers

### High: Multi-device cloud restore is not releasable with anonymous-only identity

- File: `docs/real-world-validation-sprint.md:49`
- File: `services/firebase/sync.js:468`
- Why it blocks release: A public claim of multi-device continuity cannot be met when each fresh device/browser receives a different anonymous UID under user-scoped Firestore rules.
- Required outcome: Add account linking, pairing, transfer code, magic-link style restore, or explicitly remove public multi-device restore claims.

### High: Conflict merge can fail the required additive mala scenario

- File: `services/firebase/sync.js:186`
- File: `services/firebase/sync.js:356`
- Why it blocks release: The required scenario "Device A 2 malas + Device B 3 malas = 5 malas" is not guaranteed for existing date-log data.
- Required outcome: Make conflict resolution additive for independent local/remote practice records or migrate all historical practice into event records before sync.

### High: Metadata references missing media assets

- File: `js/mantra-library.js:204`
- File: `js/mantra-library.js:212`
- File examples: `content/mantras/ganesh-gayatri.json:52`, `content/mantras/ganesh-gayatri.json:56`
- Why it blocks release: Public content appears incomplete; 20 mantra images and 20 mantra audio files referenced by JSON are absent.
- Required outcome: Either supply the referenced assets, update JSON to existing assets, or mark missing audio as unavailable so controls do not imply real audio exists.

### Medium: Public performance/accessibility targets are not independently certified

- File: `docs/SPRINT_10_REPORT.md:42`
- File: `docs/SPRINT_10_REPORT.md:50`
- Why it blocks release if public score claims are made: Lighthouse, browser accessibility, and responsive automation are listed as remaining work, and large image binaries remain a known risk.
- Required outcome: Run and attach browser-level Lighthouse/accessibility/responsive validation, or downgrade public release claims until evidence exists.
