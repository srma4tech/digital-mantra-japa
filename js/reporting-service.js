import { getAllStats } from './stats.js';
import { getCalendarDays, getPracticeLog, getProgressSnapshot } from './habit-service.js';

const SESSIONS_KEY = 'practiceSessions';
const PENDING_JOURNAL_KEY = 'pendingJournalSessionId';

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

function monthKey(date = new Date()) {
  return dateKey(date).slice(0, 7);
}

export function getPracticeSessions() {
  const sessions = readJSON(SESSIONS_KEY, []);
  return Array.isArray(sessions) ? sessions : [];
}

export function recordPracticeSession({ mantra, durationMs, malas }) {
  if (!durationMs || durationMs < 1000) return null;

  const now = new Date();
  const session = {
    id: `${now.toISOString()}-${Math.random().toString(36).slice(2, 8)}`,
    date: dateKey(now),
    month: monthKey(now),
    mantra,
    durationMs,
    malas: Number(malas || 0),
    createdAt: now.toISOString()
  };

  const sessions = getPracticeSessions();
  sessions.push(session);
  writeJSON(SESSIONS_KEY, sessions);
  localStorage.setItem(PENDING_JOURNAL_KEY, session.id);
  return session;
}

export function getPendingJournalSessionId() {
  return localStorage.getItem(PENDING_JOURNAL_KEY) || '';
}

export function clearPendingJournalSession() {
  localStorage.removeItem(PENDING_JOURNAL_KEY);
}

export function getDashboardMetrics() {
  const stats = getAllStats();
  const sessions = getPracticeSessions();
  const progress = getProgressSnapshot();
  const totalPracticeMsFromStats = Object.values(stats).reduce(
    (total, item) => total + Number(item?.timeMs || 0),
    0
  );
  const totalPracticeMsFromSessions = sessions.reduce(
    (total, session) => total + Number(session.durationMs || 0),
    0
  );

  return {
    totalChants: Number(localStorage.getItem('lifetime')) || 0,
    totalMalas: progress.totalMalas,
    totalSessions: sessions.length,
    totalPracticeMs: Math.max(totalPracticeMsFromStats, totalPracticeMsFromSessions),
    currentStreak: progress.streak.current,
    longestStreak: progress.streak.longest
  };
}

export function getMonthlyReports() {
  const log = getPracticeLog();
  const sessions = getPracticeSessions();
  const reports = {};

  Object.entries(log).forEach(([date, malas]) => {
    const key = date.slice(0, 7);
    reports[key] = reports[key] || { month: key, malas: 0, sessions: 0, durationMs: 0 };
    reports[key].malas += Number(malas || 0);
  });

  sessions.forEach((session) => {
    const key = session.month || String(session.date || '').slice(0, 7);
    if (!key) return;
    reports[key] = reports[key] || { month: key, malas: 0, sessions: 0, durationMs: 0 };
    reports[key].sessions += 1;
    reports[key].durationMs += Number(session.durationMs || 0);
  });

  return Object.values(reports).sort((a, b) => b.month.localeCompare(a.month));
}

export function getChartSeries(days = 14) {
  return getCalendarDays(days).map((day) => ({
    label: day.key.slice(5),
    value: day.malas
  }));
}

export function getHeatmapDays(days = 84) {
  return getCalendarDays(days);
}
