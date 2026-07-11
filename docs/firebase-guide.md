# Firebase Guide

## Current Architecture

Firebase is optional and lazy-loaded only when Cloud Sync is enabled. LocalStorage remains the runtime source of truth.

## Modules

- `services/firebase/firebase.js`: SDK loading and app initialization
- `services/firebase/auth.js`: anonymous authentication
- `services/firebase/firestore.js`: Firestore document access
- `services/firebase/sync.js`: sync, restore, merge, retry, and status logic

## Firestore Rules

Production rules must restrict each document to its authenticated owner:

```text
match /users/{userId} {
  allow read, write: if request.auth != null && request.auth.uid == userId;
}
```

## Release Checks

- Anonymous Auth enabled
- Firestore enabled
- Rules deployed
- App Check decision documented
- Device A push / Device B restore scenario verified
- Offline dirty-state and reconnect sync verified

## Known Limitation

Anonymous auth is not inherently portable across devices. True multi-device continuity requires preserving the anonymous credential or upgrading to a portable identity provider in a future sprint.
