# Digital Mantra Japa

Closed-beta PWA for mantra japa, learning, sankalp tracking, journaling, progress visibility, and optional Firebase cloud backup.

Live app:
https://srma4tech.github.io/digital-mantra-japa/

## Current Status

- Current sprint: Sprint 10 - Production Readiness
- App version: 1.0.0-beta.10
- Completion: about 82% closed-beta ready
- Runtime source of truth: LocalStorage
- Cloud role: optional backup/sync/restore
- Real mantra audio: pending future content integration

## Features

- Mobile-first PWA with offline app shell
- Metadata-driven mantra library
- Dynamic Learn pages from JSON content
- Japa counter with keyboard, tap, long press, auto mode, focus mode, captions, haptics, and progress
- Daily sankalp, streaks, achievements, calendar, heatmap, dashboard, journal
- Export/restore JSON and CSV reports
- Optional anonymous Firebase sync
- Accessibility modes: high contrast, reduced motion, large text, dyslexia-friendly reading, screen reader mode, voice announcements

## Content

Content is loaded from `content/index.json` and detailed mantra JSON files under `content/mantras/`.

Images are organized as:

- `assets/images/deities/`
- `assets/images/festivals/`
- `assets/images/views/`
- `assets/images/general/`

Future audio should be placed under:

- `assets/audio/mantras/`

## Development

Run the static server:

```bash
node dev-server.js
```

Run automated checks:

```bash
npm test
```

## Release Notes

See:

- `PROJECT_STATUS.md`
- `RELEASE_CHECKLIST.md`
- `docs/SPRINT_10_REPORT.md`
- `docs/content-guide.md`
- `docs/deployment-guide.md`
- `docs/firebase-guide.md`
