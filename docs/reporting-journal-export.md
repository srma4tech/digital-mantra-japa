# Reporting, Journal, And Export

## Dashboard

The Progress tab now includes long-term visibility:

- Total chants from `lifetime`
- Total malas from dated practice logs with legacy `mantraStats` fallback
- Total sessions from `practiceSessions`
- Total practice hours from session history and legacy mantra stats
- Current streak and longest streak from `practiceStreak`

## Reporting

`js/reporting-service.js` provides:

- Dashboard metrics
- 14-day chart data
- 84-day heatmap data
- Monthly reports
- Session history
- Pending journal session tracking

Session history is stored in `localStorage.practiceSessions`.

## Spiritual Journal

After a meaningful session ends, the app creates a pending journal prompt. Users can save:

- Mood
- Notes
- Reflections

Journal entries are stored in `localStorage.spiritualJournal`.

## Export And Backup

`js/export-service.js` supports:

- JSON backup export
- CSV session/report export
- JSON backup restore

The JSON export includes all primary practice, habit, session, journal, and reminder data.

