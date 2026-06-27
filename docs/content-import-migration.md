# Content Import Migration

## Source

Imported from `digital-mantra-japa-content.zip` on 2026-06-27.

## Added Content

- `content/index.json`
- `content/mantras/*.json` with 20 mantra metadata records
- `content/metadata/categories.json`
- `content/metadata/deities.json`
- `content/quotes/daily-quotes.json`
- `content/reflections/daily-reflections.json`

## Runtime Integration

The app now loads the mantra library from `content/index.json` and each referenced mantra metadata file through `initializeMantraLibrary()` in `js/mantra-library.js`.

The existing static JavaScript mantra library remains as a fallback. If the content files cannot be fetched, the app continues to render the original bundled mantras.

## Offline Support

The service worker cache was bumped to `mantra-japa-v13` and pre-caches the imported content JSON files during install.

## Compatibility Notes

- No existing LocalStorage keys were renamed or removed.
- Existing custom mantra behavior is unchanged.
- Existing audio files remain mapped for supported mantras.
- Imported mantra records that reference audio files not present in the repo use the app's fallback tone playback instead of failing.
- Imported image filenames were not present in the ZIP, so deity artwork falls back to existing local assets or the app icon.

## Follow-Up Asset Work

To complete the full content experience, add the referenced JPG and MP3 files under versioned asset paths, then update `js/mantra-library.js` mappings or extend the content model to point to those actual files.
