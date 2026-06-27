# Responsive Design Validation

## Strategy

The redesign is mobile-first. The app starts with a single-column layout and bottom navigation, then progressively expands the Japa view and desktop navigation treatment at wider breakpoints.

## Breakpoints

- Base: mobile phones, single-column views, fixed bottom navigation.
- `42rem`: tablet and small desktop, Japa view becomes a two-column workspace with controls beside the tap counter.
- `64rem`: desktop, bottom navigation becomes a centered floating navigation rail above the viewport bottom.

## Validated Behaviors

- Header, main content, and navigation fit within `100svh`.
- Main content reserves space for the fixed bottom navigation with `padding-bottom`.
- Tap counter uses `aspect-ratio: 1` and viewport-aware width constraints.
- Buttons and settings rows use stable minimum heights to preserve touch targets.
- Long mantra text uses the Devanagari-capable font stack and remains inside constrained headings.
- Large text mode increases the root font size without changing stored data.
- Reduced motion removes view entrance animation and control transitions.
- Dark mode uses the same layout and maintains visible focus states.

## Recommended Device Pass

Before release, open the app and check:

- 320px wide mobile viewport.
- 390px wide mobile viewport.
- 768px tablet viewport.
- 1024px desktop viewport.
- Browser zoom at 200%.
- System reduced-motion enabled.
- Light and dark modes.

