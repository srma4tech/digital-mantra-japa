const JOURNAL_KEY = 'spiritualJournal';

function readEntries() {
  const raw = localStorage.getItem(JOURNAL_KEY);
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeEntries(entries) {
  localStorage.setItem(JOURNAL_KEY, JSON.stringify(entries));
}

export function getJournalEntries() {
  return readEntries().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export function getJournalEntryBySession(sessionId) {
  return readEntries().find((entry) => entry.sessionId === sessionId) || null;
}

export function saveJournalEntry({ sessionId, mood, notes, reflections }) {
  const entries = readEntries();
  const existingIndex = entries.findIndex((entry) => entry.sessionId === sessionId);
  const now = new Date().toISOString();
  const entry = {
    id: existingIndex >= 0 ? entries[existingIndex].id : `${now}-${Math.random().toString(36).slice(2, 8)}`,
    sessionId,
    mood: mood || 'peaceful',
    notes: String(notes || '').trim(),
    reflections: String(reflections || '').trim(),
    createdAt: existingIndex >= 0 ? entries[existingIndex].createdAt : now,
    updatedAt: now
  };

  if (existingIndex >= 0) {
    entries[existingIndex] = entry;
  } else {
    entries.push(entry);
  }

  writeEntries(entries);
  return entry;
}
