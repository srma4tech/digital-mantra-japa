const REMINDER_KEY = 'dailyReminder';

let reminderTimer = null;

function readReminder() {
  const raw = localStorage.getItem(REMINDER_KEY);
  if (!raw) {
    return { enabled: false, time: '06:00' };
  }

  try {
    return { enabled: false, time: '06:00', ...JSON.parse(raw) };
  } catch {
    return { enabled: false, time: '06:00' };
  }
}

function writeReminder(settings) {
  localStorage.setItem(REMINDER_KEY, JSON.stringify(settings));
}

function nextReminderDelay(time) {
  const [hours, minutes] = String(time || '06:00').split(':').map(Number);
  const now = new Date();
  const next = new Date();
  next.setHours(Number.isFinite(hours) ? hours : 6, Number.isFinite(minutes) ? minutes : 0, 0, 0);

  if (next <= now) {
    next.setDate(next.getDate() + 1);
  }

  return next.getTime() - now.getTime();
}

async function showReminderNotification() {
  const title = 'Digital Mantra Japa';
  const options = {
    body: 'Your daily sankalp is waiting.',
    icon: './assets/icons/icon-192.png',
    badge: './assets/icons/favicon-32.png',
    tag: 'daily-sankalp-reminder',
    renotify: false
  };

  if (navigator.serviceWorker?.ready) {
    const registration = await navigator.serviceWorker.ready;
    registration.showNotification?.(title, options);
    return;
  }

  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(title, options);
  }
}

export function getDailyReminder() {
  return readReminder();
}

export async function requestReminderPermission() {
  if (!('Notification' in window)) {
    return 'unsupported';
  }

  if (Notification.permission === 'granted') {
    return 'granted';
  }

  if (Notification.permission === 'denied') {
    return 'denied';
  }

  return Notification.requestPermission();
}

export function saveDailyReminder(settings) {
  const reminder = {
    enabled: Boolean(settings.enabled),
    time: settings.time || '06:00'
  };
  writeReminder(reminder);
  scheduleDailyReminder();
  return reminder;
}

export function scheduleDailyReminder() {
  if (reminderTimer) {
    window.clearTimeout(reminderTimer);
    reminderTimer = null;
  }

  const reminder = readReminder();
  if (!reminder.enabled) return;
  if (!('Notification' in window) || Notification.permission !== 'granted') return;

  reminderTimer = window.setTimeout(async () => {
    await showReminderNotification();
    scheduleDailyReminder();
  }, nextReminderDelay(reminder.time));
}
