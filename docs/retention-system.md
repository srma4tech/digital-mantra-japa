# Retention System

## Goal System

Daily Sankalp goals are stored in `localStorage.sankalpGoals`.

Shape:

```json
{
  "daily": 1,
  "weekly": 7,
  "monthly": 30
}
```

Goals are edited in the Progress tab. Completion percentages are derived from the dated practice log.

## Streak Engine

Streak data is stored in `localStorage.practiceStreak`.

Shape:

```json
{
  "current": 0,
  "longest": 0,
  "lastPracticeDate": "YYYY-MM-DD"
}
```

A practice day counts when at least one mala is completed on that local calendar date.

## Practice Log

Dated mala completions are stored in `localStorage.practiceLog`.

Shape:

```json
{
  "YYYY-MM-DD": 3
}
```

The calendar uses this log for the last 35 days. Legacy `mantraStats` totals are still used as a fallback for lifetime achievement calculations.

## Achievement Engine

Unlocked achievements are stored in `localStorage.achievements`.

Current achievements:

- First Mala
- 10 Malas
- 100 Malas
- 108 Day Streak
- 1000 Malas

## Notification Service

Reminder preferences are stored in `localStorage.dailyReminder`.

Shape:

```json
{
  "enabled": true,
  "time": "06:00"
}
```

The app requests browser notification permission only when reminders are enabled. Reminders are scheduled while the PWA is open and use the service worker registration when available.

## Analytics Events

New events:

- `sankalp_goals_saved`
- `daily_goal_achieved`
- `achievement_unlocked`
- `daily_reminder_saved`

