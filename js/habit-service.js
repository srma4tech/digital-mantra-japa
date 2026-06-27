const GOALS_KEY = 'sankalpGoals';
const LOG_KEY = 'practiceLog';
const EVENTS_KEY = 'practiceEvents';
const STREAK_KEY = 'practiceStreak';
const ACHIEVEMENTS_KEY = 'achievements';

const DEFAULT_GOALS = {
  daily: 1,
  weekly: 7,
  monthly: 30
};

export const ACHIEVEMENTS = [
  { id: 'first-mala', title: 'First Mala', target: 1, type: 'malas' },
  { id: 'ten-malas', title: '10 Malas', target: 10, type: 'malas' },
  { id: 'hundred-malas', title: '100 Malas', target: 100, type: 'malas' },
  { id: 'streak-108', title: '108 Day Streak', target: 108, type: 'streak' },
  { id: 'thousand-malas', title: '1000 Malas', target: 1000, type: 'malas' }
];

function readJSON(key, fallback) {
  const raw = localStorage.getItem(key);
  if (!raw) return fallback;

  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function dateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function createId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function addDays(date, amount) {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
}

function startOfWeek(date = new Date()) {
  const start = new Date(date);
  const day = start.getDay();
  const offset = day === 0 ? -6 : 1 - day;
  start.setDate(start.getDate() + offset);
  start.setHours(0, 0, 0, 0);
  return start;
}

function startOfMonth(date = new Date()) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function sumRange(log, start, end) {
  let total = 0;
  const cursor = new Date(start);
  cursor.setHours(0, 0, 0, 0);

  while (cursor <= end) {
    total += Number(log[dateKey(cursor)] || 0);
    cursor.setDate(cursor.getDate() + 1);
  }

  return total;
}

function getLegacyTotalMalas() {
  const stats = readJSON('mantraStats', {});
  return Object.values(stats).reduce((total, item) => total + Number(item?.malas || 0), 0);
}

export function getSankalpGoals() {
  return { ...DEFAULT_GOALS, ...readJSON(GOALS_KEY, {}) };
}

export function saveSankalpGoals(nextGoals) {
  const goals = {
    daily: Math.max(1, Number(nextGoals.daily) || DEFAULT_GOALS.daily),
    weekly: Math.max(1, Number(nextGoals.weekly) || DEFAULT_GOALS.weekly),
    monthly: Math.max(1, Number(nextGoals.monthly) || DEFAULT_GOALS.monthly)
  };
  writeJSON(GOALS_KEY, goals);
  return goals;
}

export function getPracticeLog() {
  return readJSON(LOG_KEY, {});
}

export function getPracticeEvents() {
  const events = readJSON(EVENTS_KEY, []);
  return Array.isArray(events) ? events : [];
}

export function buildPracticeLogFromEvents(events) {
  return getPracticeEventsFromValue(events).reduce((log, event) => {
    if (!event?.date) return log;
    log[event.date] = Number(log[event.date] || 0) + 1;
    return log;
  }, {});
}

function getPracticeEventsFromValue(value) {
  return Array.isArray(value) ? value : [];
}

export function getStreak() {
  return {
    current: 0,
    longest: 0,
    lastPracticeDate: '',
    ...readJSON(STREAK_KEY, {})
  };
}

export function getUnlockedAchievements() {
  return readJSON(ACHIEVEMENTS_KEY, {});
}

export function getTotalLoggedMalas() {
  const datedTotal = Object.values(getPracticeLog()).reduce(
    (total, malas) => total + Number(malas || 0),
    0
  );
  return Math.max(datedTotal, getLegacyTotalMalas());
}

export function getProgressSnapshot(date = new Date()) {
  const goals = getSankalpGoals();
  const log = getPracticeLog();
  const today = dateKey(date);
  const weekStart = startOfWeek(date);
  const monthStart = startOfMonth(date);
  const dayEnd = new Date(date);
  dayEnd.setHours(23, 59, 59, 999);

  const daily = Number(log[today] || 0);
  const weekly = sumRange(log, weekStart, dayEnd);
  const monthly = sumRange(log, monthStart, dayEnd);

  return {
    goals,
    daily,
    weekly,
    monthly,
    dailyPercent: Math.min(100, Math.round((daily / goals.daily) * 100)),
    weeklyPercent: Math.min(100, Math.round((weekly / goals.weekly) * 100)),
    monthlyPercent: Math.min(100, Math.round((monthly / goals.monthly) * 100)),
    streak: getStreak(),
    totalMalas: getTotalLoggedMalas()
  };
}

export function getCalendarDays(count = 35, date = new Date()) {
  const log = getPracticeLog();
  const days = [];

  for (let offset = count - 1; offset >= 0; offset--) {
    const day = addDays(date, -offset);
    const key = dateKey(day);
    days.push({
      key,
      label: String(day.getDate()),
      malas: Number(log[key] || 0),
      isToday: key === dateKey(date)
    });
  }

  return days;
}

export function getAchievementStatus() {
  const unlocked = getUnlockedAchievements();
  const totalMalas = getTotalLoggedMalas();
  const streak = getStreak();

  return ACHIEVEMENTS.map((achievement) => {
    const value = achievement.type === 'streak' ? streak.longest : totalMalas;
    return {
      ...achievement,
      value,
      percent: Math.min(100, Math.round((value / achievement.target) * 100)),
      unlockedAt: unlocked[achievement.id] || ''
    };
  });
}

function calculateStreak(log, today = new Date()) {
  let current = 0;
  let cursor = new Date(today);
  cursor.setHours(0, 0, 0, 0);

  while (Number(log[dateKey(cursor)] || 0) > 0) {
    current++;
    cursor = addDays(cursor, -1);
  }

  return current;
}

function unlockAchievements() {
  const unlocked = getUnlockedAchievements();
  const totalMalas = getTotalLoggedMalas();
  const streak = getStreak();
  const newlyUnlocked = [];

  ACHIEVEMENTS.forEach((achievement) => {
    if (unlocked[achievement.id]) return;

    const value = achievement.type === 'streak' ? streak.longest : totalMalas;
    if (value >= achievement.target) {
      unlocked[achievement.id] = new Date().toISOString();
      newlyUnlocked.push(achievement);
    }
  });

  if (newlyUnlocked.length) {
    writeJSON(ACHIEVEMENTS_KEY, unlocked);
  }

  return newlyUnlocked;
}

export function recordPracticeMala(date = new Date()) {
  const log = getPracticeLog();
  const events = getPracticeEvents();
  const today = dateKey(date);
  const before = Number(log[today] || 0);
  const event = {
    id: createId('mala'),
    date: today,
    createdAt: date.toISOString()
  };
  events.push(event);
  log[today] = before + 1;
  writeJSON(EVENTS_KEY, events);
  writeJSON(LOG_KEY, log);

  const current = calculateStreak(log, date);
  const previous = getStreak();
  const streak = {
    current,
    longest: Math.max(previous.longest || 0, current),
    lastPracticeDate: today
  };
  writeJSON(STREAK_KEY, streak);

  const goals = getSankalpGoals();
  const dailyGoalAchieved = before < goals.daily && log[today] >= goals.daily;
  const achievements = unlockAchievements();

  return {
    todayMalas: log[today],
    dailyGoalAchieved,
    streak,
    achievements
  };
}
