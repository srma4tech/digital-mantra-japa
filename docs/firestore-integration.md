# Firestore Integration

## Firebase Project

Project config is defined in `window.APP_CONFIG.firebase` in `index.html`.

The app lazy-loads Firebase from the modular web SDK only when Cloud Sync is enabled. First page load remains LocalStorage-first.

## Modules

Firebase code is split under `services/firebase/`:

- `firebase.js`: `initializeApp`, `getAnalytics`, lazy SDK loading.
- `auth.js`: `getAuth`, `signInAnonymously`, `onAuthStateChanged`.
- `firestore.js`: `getFirestore`, `getDoc`, `setDoc`, `updateDoc`, `serverTimestamp`.
- `sync.js`: LocalStorage migration, sync orchestration, merge logic, cloud restore.

## Firestore Document

User document path:

```text
users/{uid}
```

Shape:

```json
{
  "profile": {
    "createdAt": "ISO timestamp",
    "lastActive": "serverTimestamp",
    "deviceId": "local device id"
  },
  "practice": {
    "lifetimeChants": 0,
    "lifetimeMalas": 0,
    "currentStreak": 0,
    "longestStreak": 0,
    "beads": 0,
    "malas": 0,
    "activeMantra": "",
    "malaGoal": 108,
    "mantraStats": {},
    "practiceLog": {},
    "practiceSessions": []
  },
  "goals": {},
  "achievements": [],
  "journal": [],
  "preferences": {},
  "syncMeta": {
    "version": 1,
    "updatedAt": "serverTimestamp",
    "clientUpdatedAt": "ISO timestamp",
    "lastDeviceId": "local device id"
  }
}
```

## Security Rules

Expected rules:

```txt
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write:
      if request.auth != null
      && request.auth.uid == userId;
    }
  }
}
```

