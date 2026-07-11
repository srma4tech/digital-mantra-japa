import { getPracticeSessions } from './reporting-service.js';
import { getJournalEntries } from './journal-service.js';

const EXPORT_KEYS = [
  'beads',
  'malas',
  'lifetime',
  'activeMantra',
  'malaGoal',
  'mantras',
  'mantraStats',
  'practiceLog',
  'practiceEvents',
  'practiceStreak',
  'sankalpGoals',
  'achievements',
  'practiceSessions',
  'spiritualJournal',
  'dailyReminder',
  'favoriteMantras',
  'recentMantras',
  'cloudSyncMeta',
  'cloudSyncStatus',
  'errorLog'
];

const ARRAY_KEYS = new Set([
  'practiceEvents',
  'practiceSessions',
  'spiritualJournal',
  'favoriteMantras',
  'recentMantras'
]);

const OBJECT_KEYS = new Set([
  'mantraStats',
  'practiceLog',
  'practiceStreak',
  'sankalpGoals',
  'achievements',
  'dailyReminder',
  'cloudSyncMeta',
  'cloudSyncStatus',
  'errorLog'
]);

const NUMBER_KEYS = new Set(['beads', 'malas', 'lifetime', 'malaGoal']);

function readRawData() {
  return EXPORT_KEYS.reduce((data, key) => {
    const raw = localStorage.getItem(key);
    if (raw === null) return data;

    try {
      data[key] = JSON.parse(raw);
    } catch {
      data[key] = raw;
    }
    return data;
  }, {});
}

function normalizeRestoreValue(key, value) {
  if (NUMBER_KEYS.has(key)) {
    const number = Number(value);
    return Number.isFinite(number) && number >= 0 ? String(number) : null;
  }

  if (ARRAY_KEYS.has(key)) {
    return Array.isArray(value) ? JSON.stringify(value) : null;
  }

  if (OBJECT_KEYS.has(key)) {
    return value && typeof value === 'object' && !Array.isArray(value)
      ? JSON.stringify(value)
      : null;
  }

  if (key === 'mantras') {
    return Array.isArray(value) ? JSON.stringify(value) : null;
  }

  return typeof value === 'string' ? value : JSON.stringify(value);
}

function downloadFile(filename, type, content) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function csvEscape(value) {
  const text = String(value ?? '');
  return `"${text.replaceAll('"', '""')}"`;
}

export function exportJSON() {
  const payload = {
    exportedAt: new Date().toISOString(),
    app: 'Digital Mantra Japa',
    version: 1,
    data: readRawData()
  };
  downloadFile('digital-mantra-japa-backup.json', 'application/json', JSON.stringify(payload, null, 2));
}

export function exportCSV() {
  const sessions = getPracticeSessions();
  const journals = getJournalEntries();
  const rows = [
    ['type', 'date', 'mantra', 'durationMs', 'malas', 'mood', 'notes', 'reflections']
  ];

  sessions.forEach((session) => {
    const journal = journals.find((entry) => entry.sessionId === session.id);
    rows.push([
      'session',
      session.date,
      session.mantra,
      session.durationMs,
      session.malas,
      journal?.mood || '',
      journal?.notes || '',
      journal?.reflections || ''
    ]);
  });

  const csv = rows.map((row) => row.map(csvEscape).join(',')).join('\n');
  downloadFile('digital-mantra-japa-report.csv', 'text/csv', csv);
}

export function restoreBackupFile(file) {
  return file.text().then((text) => {
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error('Backup file is not valid JSON.');
    }

    const data = parsed.data && typeof parsed.data === 'object' ? parsed.data : parsed;
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new Error('Backup file does not contain restorable app data.');
    }

    Object.entries(data).forEach(([key, value]) => {
      if (!EXPORT_KEYS.includes(key)) return;
      const normalized = normalizeRestoreValue(key, value);
      if (normalized === null) return;
      localStorage.setItem(key, normalized);
    });
  });
}

export function getExportKeys() {
  return [...EXPORT_KEYS];
}
