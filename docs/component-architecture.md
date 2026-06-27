# Component Architecture

Digital Mantra Japa is a vanilla JavaScript PWA. The UI is rendered from `js/ui.js`, while state, persistence, statistics, timing, and analytics stay in separate modules.

## App Shell

- `index.html` owns the persistent shell: header, `#tapArea` main region, bottom navigation footer, guide modal root, audio element, and service worker registration.
- `css/styles.css` owns design tokens, responsive layout, dark mode, large text mode, focus states, and reduced motion behavior.
- `service-worker.js` pre-caches the app shell and core assets for GitHub Pages/PWA use.

## UI Views

`js/ui.js` renders five views from the same state object:

- Home: welcome section, current streak placeholder, today's progress placeholder, current session summary, and Continue Japa CTA.
- Japa: circular tap counter, mantra selector, mala goal selector, lock, reset, and stop-after-mala actions.
- Learn: concise practice guidance and guide modal entry point.
- Learn: metadata-driven Mantra Library and Mantra Detail screens.
- Progress: lifetime totals and mantra-wise stats from `mantraStats`.
- Settings: dark mode, large text mode, optional analytics, and guide access.

Bottom navigation is also rendered by `js/ui.js`, with the active view persisted in `localStorage.activeView`.

## State And Persistence

Existing LocalStorage keys are preserved:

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

New UI-only keys:

- `activeView`: remembers the selected bottom navigation tab.
- `largeText`: remembers the large text preference.
- `selectedMantraId`: remembers the currently opened mantra detail screen.
- `loopAudio`: remembers mantra audio loop preference.
- `playbackSpeed`: remembers mantra audio playback speed.

The counter still writes practice progress through `persistState()` and records completed malas through `recordMalaCompletion()`.

## Event Flow

- `js/app.js` bootstraps display preferences, renders the UI, and owns counting behavior.
- Counting is scoped to `#tapButton` click, Enter, and Space events.
- Global action handling remains in `js/app.js` for lock, reset, and stop-after-mala.
- View-specific controls are wired after each render in `js/ui.js`.
- `js/mantra-library.js` owns structured mantra metadata and asset paths.
- `js/audio-service.js` owns audio playback, pause, resume, replay, loop, speed, and fallback tone behavior.
- `js/transcript-engine.js` owns timed transcript lookup, active segment detection, and transcript language normalization.
- `js/accessibility-service.js` owns live-region announcements, optional voice guidance, and haptic feedback.
- `js/habit-service.js` owns sankalp goals, dated practice logs, streaks, progress snapshots, calendar data, and achievements.
- `js/reporting-service.js` owns dashboard metrics, session history, charts, heatmap data, and monthly reports.
- `js/journal-service.js` owns spiritual journal entries.
- `js/export-service.js` owns JSON/CSV export and JSON backup restore.
- `js/cloud-sync-service.js` is the compatibility wrapper for app imports.
- `services/firebase/firebase.js`, `auth.js`, `firestore.js`, and `sync.js` own Firebase anonymous authentication and Firestore sync.
- `js/error-logging-service.js` owns local client error capture.
- `js/platform-api.js` owns future integration boundaries for content and calendar services.
- `js/notification-service.js` owns daily reminder persistence, notification permission, and reminder scheduling.
- `service-worker.js` pre-caches mantra metadata modules, deity images, and audio files for offline use.

## Mantra Metadata Model

Each library item contains:

- `title`
- `deity`
- `image`
- `audio`
- `transcript`
- `meaning`
- `variants`
- `timedTranscript`

## Accessibility System

User preferences are stored additively in LocalStorage:

- `transcriptLanguage`
- `screenReaderMode`
- `voiceAnnouncements`
- `hapticFeedback`
- `highContrast`
- `reducedMotion`
- `fontSizeMode`
- `dyslexiaMode`

The app applies display preferences at startup through `loadDisplayPreferences()` before the first render.
- `shortDescription`
- `benefits`
