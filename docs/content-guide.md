# Content Guide

## Index

`content/index.json` is the entry point. Each mantra entry needs:

- `id`
- `title`
- `file`
- `category`
- `deity`

## Mantra JSON

Recommended fields:

- `id`
- `title`
- `deity`
- `category`
- `sanskrit`
- `hindiTransliteration`
- `englishTransliteration`
- `shortMeaning`
- `detailedMeaning`
- `benefits`
- `bestTime`
- `recommendedCounts`
- `transcript`
- `learn`
- `accessibility`
- `seo`

## Images

- Deity images: `assets/images/deities/{slug}.png`
- Festival images: `assets/images/festivals/{slug}.png`
- View images: `assets/images/views/{view}-hero.png`
- General images: `assets/images/general/{slug}.png`

If a WebP version exists next to a PNG/JPG/JFIF file, the app attempts to use it after confirming it loads.

## Festival Calendar

`content/festival.json` drives the Home festival widget and offline festival metadata. Dates must stay in JSON, not JavaScript.

Recommended fields:

- `id`
- `title`
- `date` for year-specific observances, formatted `YYYY-MM-DD`
- `monthDay` for annual fixed observances, formatted `MM-DD`
- `description`
- `relatedDeity`
- `relatedMantraId`
- `tags`
- `image.file`
- `image.alt`

The app automatically determines today's festival, the next upcoming festival, days remaining, related deity, related mantra, image, and description.

## Audio

Real audio is intentionally deferred. Future files should use:

- `assets/audio/mantras/{file}`

## Validation

The app validates content shape at runtime and falls back to cached or static data when content is missing or invalid. Settings shows content version, cached JSON counts, festival count, validation warning/error counts, and broken media fallbacks detected during runtime.
