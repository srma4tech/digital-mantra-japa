# Failed Verification

## Critical

### No critical runtime crash was found by static inspection or automated checks.

## High

### HIGH-1: Public multi-device restore cannot be verified with anonymous auth alone

- Evidence: `docs/real-world-validation-sprint.md:49` states true Device A to Device B restore cannot pass with anonymous auth alone under per-user Firestore rules.
- Code reference: sync signs in anonymously per browser/device in `services/firebase/sync.js:468`.
- Impact: The stated multi-device continuity goal is not publicly releasable without an account-linking, pairing, import/export, or transfer mechanism.
- Affected modules: Firebase, Restore, Cloud Sync.

### HIGH-2: Conflict merge does not satisfy the explicit "2 malas + 3 malas = 5 malas" requirement for date-only logs

- Evidence: `services/firebase/sync.js:186` merges practice logs with `Math.max`, not additive sum.
- Evidence: `services/firebase/sync.js:356` combines local, remote, and event-derived logs, but date-only legacy logs still collapse to max.
- Impact: Existing users or restored backups that only have `practiceLog` can lose conflict additions in a same-day multi-device conflict.
- Affected modules: Firebase, Progress, Cloud Sync.

### HIGH-3: Content JSON references 40 missing media assets

- Evidence: `js/mantra-library.js:204` resolves JSON image files directly under `assets/images/deities/`.
- Evidence: `js/mantra-library.js:212` resolves JSON audio files directly under `assets/audio/mantras/`.
- Evidence examples: `content/mantras/ganesh-gayatri.json:52`, `content/mantras/ganesh-gayatri.json:56`, `content/mantras/hanuman-chalisa.json:55`, `content/mantras/hanuman-chalisa.json:59`.
- Verification result: 20 missing JPG deity references and 20 missing MP3 mantra references.
- Impact: Learn/Japa media falls back instead of showing referenced mantra-specific media. Audio controls may appear enabled for missing MP3 files.
- Affected modules: Learn, Japa, Content, Offline, Performance.

## Medium

### MEDIUM-1: Achievement timestamp merge keeps older timestamps

- Evidence: `services/firebase/sync.js:251` and `services/firebase/sync.js:256` keep `existing` when `existing <= next`.
- Impact: Does not preserve newest achievement timestamps as required. This is not data loss for unlock existence, but history metadata is wrong.
- Affected modules: Firebase, Achievements, Progress.

### MEDIUM-2: Service worker runtime fetch path has no error fallback for uncached same-origin assets

- Evidence: `service-worker.js:117` fetches uncached same-origin assets and only caches success; no `.catch()` returns placeholder or cached fallback.
- Impact: Missing image/audio/content requests fail while offline unless already cached.
- Affected modules: Offline, PWA, Content.

### MEDIUM-3: Reminder notifications only work while the app is open

- Evidence: `js/notification-service.js:96` uses `window.setTimeout` from the page context.
- Impact: Installed PWA reminders are not durable after the app is closed.
- Affected modules: Settings, Notifications, PWA.

### MEDIUM-4: Browser-level Lighthouse, accessibility, and responsive automation are not complete

- Evidence: `docs/SPRINT_10_REPORT.md:42` lists browser-level Lighthouse, accessibility, and responsive automation as remaining work.
- Impact: Public release targets above 90 cannot be independently certified from this repository state.
- Affected modules: Accessibility, Performance, PWA.

## Low

### LOW-1: Some fallback legacy mantra strings appear encoding-corrupted if content JSON fails

- Evidence: fallback library text is in `js/mantra-library.js:13` through `js/mantra-library.js:175`.
- Impact: Normal content path masks this, but missing content/cache fallback can display unreadable Sanskrit/Gurmukhi strings.
- Affected modules: Content, Learn, Accessibility.

### LOW-2: Service worker install tolerates missing assets silently

- Evidence: `service-worker.js:75` uses `Promise.allSettled(...)`.
- Impact: Install succeeds even if future core assets are missing, making release verification dependent on external checks.
- Affected modules: Offline, PWA.
