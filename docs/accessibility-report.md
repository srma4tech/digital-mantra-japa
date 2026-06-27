# Accessibility Report

## Summary

The redesigned UI targets WCAG 2.2 AA for the app shell and primary workflows. It supports keyboard navigation, visible focus states, screen reader labels, dark mode, reduced motion, and large text mode.

## Implemented

- Semantic landmarks: header, main, footer navigation, and modal dialog.
- Mantra Library and Mantra Detail use section/article structures, labelled headings, ordered transcript content, and explicit control labels.
- Skip link to move directly to app content.
- Bottom navigation uses `aria-label` and `aria-current="page"`.
- Japa counter uses `role="button"`, `tabindex="0"`, `aria-disabled`, and an action-focused `aria-label`.
- Japa counter supports click, Enter, and Space.
- Live regions announce timer and counter changes without requiring visual inspection.
- Guide modal uses `role="dialog"`, `aria-modal`, labelled title, described content, Escape close, overlay close, and focus trapping.
- All controls have visible labels or ARIA labels.
- Mantra artwork uses descriptive alt text and lazy image loading.
- Mantra audio controls expose Play, Pause, Resume, Replay, Loop, and Speed as keyboard-accessible controls.
- Audio status is announced through an `aria-live` region.
- Synchronized transcript supports Sanskrit, Hindi, and English.
- Active transcript segment uses `aria-current` and visual highlighting.
- Screen Reader Mode announces active transcript changes through the global live region.
- Voice Announcements can speak "Mala Started", "Mala Completed", and "Daily Goal Achieved".
- Haptic Feedback can be enabled or disabled and respects device support.
- High Contrast Mode provides stronger foreground, background, border, focus, and accent tokens.
- User Reduced Motion Mode disables non-essential motion in addition to OS reduced-motion support.
- Font size supports Normal, Large, and Extra Large modes.
- Dyslexia-friendly mode adjusts font stack, letter spacing, and word spacing.
- Focus states use a high-contrast outline token.
- Dark mode tokens preserve contrast for body text, controls, and active navigation.
- Large text mode is user-controlled and persists locally.
- Reduced motion honors `prefers-reduced-motion: reduce`.

## Data And Privacy

Practice data remains local to the browser. Existing data keys are unchanged. Analytics is opt-in and stored through `analyticsEnabled`.

## Manual Checks

- Keyboard tab order follows visual order in each view.
- The Continue Japa CTA moves focus to the counter.
- Reset confirmation preserves lifetime count.
- Modal focus returns to the triggering button when closed.
- Controls remain at least 44px tall for touch targets.
- Transcript language can be changed during playback.
- Active transcript line remains visible unless Reduced Motion Mode is enabled.
- Screen Reader Mode announces transcript line changes without requiring visual highlighting.
- High Contrast Mode preserves visible focus and active transcript state.

## Remaining Recommendations

- Run automated checks with Lighthouse or axe in Chrome after deployment.
- Add real streak and daily-progress data once the app introduces date-based tracking.
- Consider localized UI strings if Hindi/Sanskrit interface text becomes a future requirement.
- Replace placeholder WAV tones with full studio mantra recordings while preserving the timed transcript shape.
