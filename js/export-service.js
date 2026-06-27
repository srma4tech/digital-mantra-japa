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
  'cloudSyncMeta',
  'cloudSyncStatus',
  'errorLog'
];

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
    const parsed = JSON.parse(text);
    const data = parsed.data && typeof parsed.data === 'object' ? parsed.data : parsed;

    Object.entries(data).forEach(([key, value]) => {
      if (!EXPORT_KEYS.includes(key)) return;
      localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
    });
  });
}
