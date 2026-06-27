# Migration Notes

## Scope

This change adds a metadata-driven Mantra Library, mantra detail screens, local deity artwork, offline audio files, and a reusable audio service.

## Backward Compatibility

Existing practice data is preserved. No existing LocalStorage keys were renamed or removed.

Preserved keys:

- `beads`
- `malas`
- `lifetime`
- `activeMantra`
- `malaGoal`
- `mantras`
- `mantraStats`
- `guideDismissed`
- `analyticsEnabled`
- `theme`
- `activeView`
- `largeText`

New additive keys:

- `selectedMantraId`: currently selected mantra detail screen.
- `loopAudio`: audio loop preference.
- `playbackSpeed`: audio speed preference.
- `transcriptLanguage`: active transcript language.
- `screenReaderMode`: simplified transcript and live segment announcements.
- `voiceAnnouncements`: speech guidance for practice milestones.
- `hapticFeedback`: vibration preference.
- `highContrast`: high contrast display preference.
- `reducedMotion`: user-controlled reduced motion preference.
- `fontSizeMode`: `normal`, `large`, or `extra-large`.
- `dyslexiaMode`: dyslexia-friendly reading preference.
- `sankalpGoals`: daily, weekly, and monthly mala targets.
- `practiceLog`: dated mala completion counts.
- `practiceEvents`: append-only per-mala event ledger for conflict-safe multi-device merge.
- `practiceStreak`: current and longest streak metadata.
- `achievements`: unlocked achievement timestamps.
- `dailyReminder`: reminder enabled state and notification time.
- `practiceSessions`: recorded session history for dashboard/reporting.
- `pendingJournalSessionId`: session awaiting journal reflection.
- `spiritualJournal`: saved mood, notes, and reflections.
- `cloudSyncMeta`: cloud sync enabled/dirty/uid/device metadata.
- `cloudSyncStatus`: latest sync state message.
- `deviceId`: locally generated installation identifier.
- `errorLog`: recent client-side errors.

## Service Worker

The cache name changed from `mantra-japa-v11` to `mantra-japa-v12`.

New offline assets:

- `js/mantra-library.js`
- `js/habit-service.js`
- `js/reporting-service.js`
- `js/journal-service.js`
- `js/export-service.js`
- `js/cloud-sync-service.js`
- `js/error-logging-service.js`
- `js/platform-api.js`
- `services/firebase/firebase.js`
- `services/firebase/auth.js`
- `services/firebase/firestore.js`
- `services/firebase/sync.js`
- `js/notification-service.js`
- `js/transcript-engine.js`
- `js/audio-service.js`
- `js/accessibility-service.js`
- `assets/deities/shiva.svg`
- `assets/deities/krishna.svg`
- `assets/deities/waheguru.svg`
- `assets/audio/om-namah-shivaya.wav`
- `assets/audio/waheguru.wav`
- `assets/audio/hare-krishna.wav`

## Data Model

Library mantras are defined in `js/mantra-library.js`. Adding a mantra should use the same metadata shape and include cache entries for its image and audio asset. Timed transcript entries should include `start`, `end`, and text for `sanskrit`, `hindi`, and `english`.

## User Flow Changes

- The Learn tab now opens the Mantra Library.
- Start Japa from a library card sets the existing `activeMantra` value and opens the Japa tab.
- Custom mantras still work through the existing Japa mantra selector.
