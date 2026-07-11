# Release Checklist

## GitHub Pages

- Confirm target branch is pushed.
- Confirm `index.html`, `manifest.json`, and `service-worker.js` are available at the Pages URL.
- Confirm canonical URL and sitemap match the deployed URL.

## Firebase

- Anonymous Auth enabled.
- Firestore enabled.
- Rules restrict `users/{uid}` to authenticated matching UID.
- App Check decision documented.
- Sync, force sync, and restore manually verified.

## Offline

- First load online.
- Reload offline.
- Open Learn offline.
- Confirm `content/festival.json` is available offline after first load.
- Complete a mala offline.
- Reconnect and verify sync status.

## Manifest / Icons / PWA

- Manifest loads without errors.
- 192 and 512 icons available.
- Install prompt works on supported browsers.
- Theme color matches app shell.
- Service worker cache version bumped for release.

## Lighthouse

- Performance target: 95+
- Accessibility target: 95+
- Best Practices target: 95+
- SEO target: 95+
- PWA installability passes

## Accessibility

- Keyboard-only Japa flow.
- Keyboard-only Settings flow.
- Modal focus trap.
- Reduced motion.
- High contrast.
- Large text.
- Screen reader smoke test.

## Testing

- `npm test` passes.
- Manual checklist in `docs/test-checklist.md` completed.
- Export and restore verified.
- Cloud sync conflict scenario verified.

## Content

- `content/index.json` validates.
- `content/festival.json` validates.
- All referenced mantra JSON files load.
- Missing JSON fallback tested.
- Quotes and reflections load.
- Festival widget shows today's or upcoming festival with days remaining.
- Content version visible in Settings.
- Settings shows validation counts and broken asset fallback count.

## Media

- Deity images available.
- Festival images available.
- Missing image fallback verified.
- Broken image detection appears in Settings after a fallback.
- Real audio intentionally deferred.
- Large images optimized before public release.

## Browser Compatibility

- Chrome Android
- Safari iOS
- Edge desktop
- Chrome desktop
- Firefox desktop

## Versioning

- Update `js/app-version.js`.
- Update `PROJECT_STATUS.md`.
- Update `docs/SPRINT_10_REPORT.md`.

## Deployment

- Commit release changes.
- Push release branch.
- Create PR or merge to Pages branch.
- Verify deployed app after service worker update.
