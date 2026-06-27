const ERROR_LOG_KEY = 'errorLog';
const MAX_ERRORS = 50;

function readErrors() {
  const raw = localStorage.getItem(ERROR_LOG_KEY);
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveErrors(errors) {
  localStorage.setItem(ERROR_LOG_KEY, JSON.stringify(errors.slice(-MAX_ERRORS)));
}

export function logAppError(error, context = {}) {
  const entry = {
    id: `${new Date().toISOString()}-${Math.random().toString(36).slice(2, 8)}`,
    message: error?.message || String(error || 'Unknown error'),
    stack: error?.stack || '',
    context,
    createdAt: new Date().toISOString()
  };

  const errors = readErrors();
  errors.push(entry);
  saveErrors(errors);
  return entry;
}

export function getErrorLog() {
  return readErrors();
}

export function initGlobalErrorLogging() {
  window.addEventListener('error', (event) => {
    logAppError(event.error || event.message, { source: 'window.error' });
  });

  window.addEventListener('unhandledrejection', (event) => {
    logAppError(event.reason, { source: 'unhandledrejection' });
  });
}
