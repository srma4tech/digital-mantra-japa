# Bug Bash Report

## Scope

Modules reviewed:

- Home
- Learn
- Japa
- Progress
- Journal
- Settings
- Content
- Firebase
- Offline
- PWA
- Festival Engine
- Search
- Accessibility
- Export
- Restore

## Automated Verification

| Check | Result |
|---|---|
| `npm test` | Pass |
| Service worker asset existence audit | Pass, 69 assets found |
| `node --check js/ui.js` | Pass |
| `node --check js/content-service.js` | Pass |
| `node --check services/firebase/sync.js` | Pass |
| `node --check service-worker.js` | Pass |
| Content media reference audit | Fail, 40 missing media references |

## Findings

### HIGH: Anonymous auth cannot prove true multi-device restore

- File: `docs/real-world-validation-sprint.md:49`
- File: `services/firebase/sync.js:468`
- Repro: Enable sync on Device A, then open a fresh browser/device and enable anonymous sync.
- Expected: Device B restores Device A practice/journal/achievements.
- Actual: Fresh anonymous auth produces a different UID, so Firestore rules isolate data by user.

### HIGH: Same-day conflict logs can collapse to max instead of additive total

- File: `services/firebase/sync.js:186`
- Repro: Merge local date log `{today: 2}` with remote date log `{today: 3}` without practice events.
- Expected: Total 5 malas for conflict validation.
- Actual: `Math.max` returns 3.

### HIGH: Missing content media references

- File: `js/mantra-library.js:204`
- File: `js/mantra-library.js:212`
- File examples: `content/mantras/ganesh-gayatri.json:52`, `content/mantras/ganesh-gayatri.json:56`
- Repro: Load enriched mantra cards/details.
- Expected: Referenced image/audio exists or is not exposed as available.
- Actual: 20 JPGs and 20 MP3s referenced by JSON are absent.

### MEDIUM: Achievement timestamp merge chooses older timestamp

- File: `services/firebase/sync.js:251`
- File: `services/firebase/sync.js:256`
- Repro: Merge same achievement with local newer timestamp and remote older timestamp.
- Expected: Newer timestamp survives.
- Actual: Earlier `existing` timestamp survives.

### MEDIUM: Offline fallback for uncached runtime assets is incomplete

- File: `service-worker.js:117`
- Repro: Go offline and request a same-origin asset not already in cache.
- Expected: Graceful fallback or placeholder.
- Actual: Fetch rejection can propagate.

### MEDIUM: Reminders are not durable background reminders

- File: `js/notification-service.js:96`
- Repro: Enable reminder, close PWA before scheduled time.
- Expected: Reminder still fires.
- Actual: Page-scoped timer cannot run after app is closed.

### LOW: Fallback static mantra text can display corrupted script text

- File: `js/mantra-library.js:13`
- Repro: Disable content JSON and force static fallback library.
- Expected: Sanskrit/Hindi/Gurmukhi readable.
- Actual: Some fallback strings are mojibake.

## Module Notes

### Home

- Verified quote/reflection/current practice/festival widgets.
- Main caveat: festival image references are valid, but public polish depends on optimizing large images.

### Learn

- Verified search, filters, favorites, detail screen, transcript, and learning sections.
- Main caveat: JSON points to missing mantra-specific JPG/MP3 assets.

### Japa

- Verified tap, keyboard, long press, auto mode, focus mode, progress ring, haptic/voice hooks.
- Main caveat: audio may fall back because metadata points to missing MP3s.

### Progress and Journal

- Verified dashboard, charts, heatmap, reports, goals, achievements, journal storage.
- Main caveat: cloud conflict merge issues can affect synced progress.

### Settings

- Verified cloud status, content status, accessibility preferences, reminder preferences, export/restore access.
- Main caveat: reminders are page-timer based.

### Content and Festival Engine

- Verified JSON load/cache/validation/festival date calculation.
- Main caveat: validation checks schema shape but not existence of referenced image/audio files.

### Firebase

- Verified lazy-loading, optional enablement, retry, status, and local dirty-state behavior by code inspection.
- Main caveat: anonymous auth does not solve cross-device identity.

### Offline and PWA

- Verified app shell precache, navigation fallback, manifest, registration.
- Main caveat: uncached runtime asset failures are not fully caught.

### Accessibility

- Verified landmarks, live regions, dialog focus trap, keyboard counter, reduced motion, large text, high contrast settings.
- Main caveat: no browser/screen-reader automation evidence is present.

### Export and Restore

- Verified JSON/CSV export and allowlisted restore.
- Main caveat: restore overwrites allowed local keys without a preview/dry-run UX, but this is expected from current design.
