# Deployment Guide

## Target

GitHub Pages static hosting.

## Steps

1. Run `npm test`.
2. Verify `service-worker.js` cache version changed for release-impacting asset updates.
3. Commit changes.
4. Push to the configured GitHub Pages branch.
5. Open the deployed URL in a clean browser profile.
6. Verify installability, offline reload, content loading, and Firebase sync.

## Rollback

Revert to the previous commit and push. Users may keep the old service worker until browser update; bump cache version on rollback if immediate refresh is needed.
