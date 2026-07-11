# Sprint 9 Content Integration

## Content Contract

The app loads `content/index.json` first. Individual mantra JSON files are loaded lazily by mantra `id` when the user opens Learn or starts Japa.

## Dynamic Media Paths

When content JSON contains:

- `image.file`: resolved from `assets/images/deities/{file}`
- `audio.file`: resolved from `assets/audio/mantras/{file}`

If files are missing, the UI falls back to the existing app placeholder image and disables or degrades audio gracefully.

## Image Folder Structure

- `assets/images/deities/`: deity and spiritual figure artwork, named by deity/content slug.
- `assets/images/festivals/`: festival artwork, named by festival slug.
- `assets/images/views/`: view-level hero images.
- `assets/images/general/`: shared spiritual imagery such as mala, temple, and meditation scenes.

Recent uploads were organized into these folders so future content can be resolved by metadata rather than code changes.

## Runtime Behavior

- LocalStorage remains the runtime source of truth.
- Existing mantra IDs are preserved.
- Existing static mantra definitions remain only as fallback.
- Favorites and recent mantras are saved in `favoriteMantras` and `recentMantras`.
- Content refresh is available from Settings.

## Offline Behavior

The service worker precaches the app shell and content index. Detailed mantra JSON, images, and audio are cached by the runtime cache after first fetch.
