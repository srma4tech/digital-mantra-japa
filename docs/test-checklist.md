# Test Checklist

## Existing Japa Flow

- Existing `beads`, `malas`, `lifetime`, `activeMantra`, and `malaGoal` values load correctly.
- Tap counter increments by click.
- Tap counter increments by Enter and Space when focused.
- Lock prevents counting.
- Reset clears current beads and malas only.
- Completed mala records progress in `mantraStats`.
- Completed mala records dated practice in `practiceLog`.
- Completed mala updates daily/weekly/monthly progress percentages.
- Completed mala updates current and longest streak.
- Custom mantra selection still works.

## Habit Formation

- Daily, weekly, and monthly Sankalp goals save to LocalStorage.
- Home screen shows current streak and today's goal progress.
- Progress screen shows percentage complete for daily, weekly, and monthly goals.
- Calendar marks days with mala completions.
- Achievements unlock at First Mala, 10 Malas, 100 Malas, 108 Day Streak, and 1000 Malas.
- Achievement unlock emits an analytics event and accessible announcement.
- Daily reminder can be enabled after notification permission is granted.
- Reminder time persists after reload.

## Reporting And Journal

- Dashboard shows total chants, total malas, total sessions, practice hours, current streak, and longest streak.
- Daily malas chart renders from recent practice log data.
- Practice heatmap renders the last 84 days.
- Monthly reports aggregate malas, sessions, and practice time.
- Ending a meaningful session opens the journal prompt.
- Journal saves mood, notes, and reflections to LocalStorage.
- JSON export downloads a full backup.
- CSV export downloads session/report rows.
- JSON backup restore repopulates supported LocalStorage keys.

## Cloud Platform

- App starts normally before Cloud Sync is enabled.
- Firebase SDK is not loaded before Cloud Sync is enabled.
- Enabling cloud sync with valid Firebase config signs in anonymously.
- Sync Now pushes dirty local data to Firestore.
- Clean local data can pull newer remote data.
- Preference changes mark cloud data dirty.
- Practice/session/journal changes mark cloud data dirty.
- Offline mode continues to record all practice data locally.
- Error log captures unhandled errors.
- Restore From Cloud merges remote data into valid local data.
- Firebase unavailable leaves LocalStorage runtime behavior intact.

## Mantra Library

- Learn tab displays all mantra cards.
- Each card shows mantra name, deity image, description, benefits, Start Japa, and Learn.
- Images use `loading="lazy"` and `decoding="async"`.
- Learn opens the matching detail screen.
- Back to Library returns to the card list.
- Start Japa sets the active mantra and opens the Japa tab.

## Mantra Detail

- Detail screen shows deity image, Sanskrit text, Hindi transliteration, English transliteration, meaning, and audio controls.
- Synchronized transcript shows timed segments.
- Active transcript segment highlights during playback.
- Transcript language can switch between Sanskrit, Hindi, and English during playback.
- Transcript auto-scroll keeps the active line visible when Reduced Motion Mode is off.
- Text remains readable at mobile width and 200% browser zoom.
- Keyboard users can reach every control in visual order.
- Focus states are visible.

## Audio Engine

- Play starts audio.
- Pause stops audio.
- Resume continues audio.
- Replay restarts audio.
- Loop mode persists after reload.
- Playback speed persists after reload.
- Audio buttons update enabled/disabled states.
- Fallback tone plays if an audio file cannot be decoded.

## Offline/PWA

- Service worker installs with `mantra-japa-v6`.
- Library metadata, deity images, and audio files are available offline after first load.
- GitHub Pages relative paths work from the project subpath.
- App remains usable without network after cache installation.

## Accessibility

- Bottom navigation reports current page with `aria-current`.
- Audio status uses an `aria-live` region.
- Global live region announces practice guidance and screen-reader transcript changes.
- Deity images have descriptive alt text.
- Touch targets remain at least 44px high.
- Reduced motion setting removes transitions/animations.
- Font size modes Normal, Large, and Extra Large remain usable across library and detail screens.
- Screen Reader Mode announces active transcript lines.
- Voice Announcements speak Mala Started, Mala Completed, and Daily Goal Achieved when enabled.
- Haptic Feedback can be disabled.
- High Contrast Mode preserves readable text and visible focus.
- Dyslexia-friendly mode increases readable spacing without layout overlap.
